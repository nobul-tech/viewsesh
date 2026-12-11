// PreToolUse test-first gate hook (RFC-0005 REQ-HRN-012, 044, 061 to 064, 273).
//
// Run with Node 26: node tools/agent-hooks/src/test-first.ts --via agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyDeny, findRepoRoot, gitDir, normalizeAgyInput, sanitizeErrorMessage } from './agy-hook.ts';

type GateMode = 'observe' | 'enforce';

const SOURCE_FILE_RE = /^((?:packages|apps|tools)\/[^/]+)\/src\/.+/;
const REQ_TEST_RE = /\b(?:test|it)\s*\(\s*['"`]REQ-[A-Z]+-\d+/;
const SHELL_WRITE_PATTERNS: readonly { name: string; re: RegExp }[] = [
  { name: 'redirect', re: />>?\s*["']?([^\s"'|;&]+)/g },
  { name: 'tee', re: /\btee(?:\s+-[a-zA-Z]+)*\s+["']?([^\s"'|;&]+)/g },
  { name: 'sed -i', re: /\bsed\s+[^\n|;&]*-i[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
  { name: 'perl -i', re: /\bperl\s+[^\n|;&]*-i[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
  { name: 'cp/mv/install', re: /\b(?:cp|mv|install)\s+[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
  { name: 'patch', re: /\bpatch\s+[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
  { name: 'git apply', re: /\bgit\s+apply\s+[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
  { name: 'git checkout/restore', re: /\bgit\s+(?:checkout|restore)\s+[^\n|;&]*\s+["']?([^\s"'|;&]+)/g },
];

function gitOut(root: string, args: string[]): string | null {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  if (r.error || r.status !== 0) return null;
  return r.stdout;
}

function mergeBaseWithOriginMain(root: string): string | null {
  const out = gitOut(root, ['merge-base', 'HEAD', 'origin/main']);
  if (out === null) return null;
  const sha = out.trim();
  return sha === '' ? null : sha;
}

function readGateMode(root: string, mergeBase: string | null): GateMode {
  if (mergeBase === null) return 'observe';
  const raw = gitOut(root, ['show', `${mergeBase}:agents/gate-modes.json`]);
  if (raw === null) return 'observe';
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === 'object' && (parsed as Record<string, unknown>)['test-first'] === 'enforce') {
      return 'enforce';
    }
  } catch {
    return 'observe';
  }
  return 'observe';
}

function globToRegex(glob: string): RegExp {
  let re = '';
  for (let i = 0; i < glob.length; ) {
    if (glob.startsWith('**/', i)) {
      re += '(?:.*/)?';
      i += 3;
    } else if (glob.startsWith('**', i)) {
      re += '.*';
      i += 2;
    } else if (glob[i] === '*') {
      re += '[^/]*';
      i += 1;
    } else if (glob[i] === '?') {
      re += '[^/]';
      i += 1;
    } else {
      re += glob[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  return new RegExp(`^${re}$`);
}

function readBypassReason(root: string, relPath: string): string | null {
  const bypassFile = path.join(root, '.test-first-bypass');
  if (!fs.existsSync(bypassFile)) return null;
  const text = fs.readFileSync(bypassFile, 'utf8');
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const idx = line.indexOf(' -- ');
    if (idx === -1) continue;
    const glob = line.slice(0, idx).trim();
    const reason = line.slice(idx + 4).trim();
    if (glob === '' || reason === '') continue;
    if (globToRegex(glob).test(relPath)) return reason;
  }
  return null;
}

function workspaceHasReqTest(root: string, workspace: string, mergeBase: string | null): boolean {
  const candidates = new Set<string>();
  const prefix = `${workspace}/test/`;
  const collectPaths = (output: string | null): void => {
    if (output === null) return;
    for (const line of output.split(/\r?\n/)) {
      const p = line.trim();
      if (p.startsWith(prefix) && /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(p)) candidates.add(p);
    }
  };

  if (mergeBase !== null) {
    collectPaths(gitOut(root, ['diff', '--name-only', `${mergeBase}..HEAD`, '--', prefix]));
  }
  collectPaths(gitOut(root, ['diff', '--cached', '--name-only', '--', prefix]));
  collectPaths(gitOut(root, ['diff', '--name-only', '--', prefix]));
  collectPaths(gitOut(root, ['ls-files', '--others', '--exclude-standard', '--', prefix]));

  for (const rel of candidates) {
    const full = path.join(root, ...rel.split('/'));
    if (!fs.existsSync(full)) continue;
    try {
      const content = fs.readFileSync(full, 'utf8');
      if (REQ_TEST_RE.test(content)) return true;
    } catch {
      // Unreadable candidate is ignored.
    }
  }
  return false;
}

function appendLog(root: string, record: Record<string, unknown>): void {
  const gd = gitDir(root);
  if (gd === null) return;
  const logFile = path.join(gd, 'viewsesh', 'test-first.jsonl');
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.appendFileSync(logFile, JSON.stringify(record) + '\n', 'utf8');
}

function targetFromCommand(command: string, base: string, root: string): { relPath: string; workspace: string; pattern: string } | null {
  for (const { name, re } of SHELL_WRITE_PATTERNS) {
    re.lastIndex = 0;
    for (const m of command.matchAll(re)) {
      const raw = m[1];
      if (!raw) continue;
      const rel = path.relative(root, path.resolve(base, raw)).split(path.sep).join('/');
      const src = SOURCE_FILE_RE.exec(rel);
      if (src) return { relPath: rel, workspace: src[1], pattern: name };
    }
  }
  return null;
}

export function runTestFirst(stdin: string, _env: Record<string, string | undefined> = {}): AgyHookResult {
  try {
    const input = normalizeAgyInput(stdin);
    const base = input.cwd !== '' ? input.cwd : process.cwd();
    const root = findRepoRoot(base);

    let relPath = '';
    let workspace = '';
    let toolLabel = input.toolName;

    if (input.toolName === 'run_command') {
      const target = targetFromCommand(input.command, base, root);
      if (target === null) return agyAllow();
      relPath = target.relPath;
      workspace = target.workspace;
      toolLabel = target.pattern;
    } else if (input.filePath !== '') {
      const rel = path.relative(root, path.resolve(base, input.filePath)).split(path.sep).join('/');
      const src = SOURCE_FILE_RE.exec(rel);
      if (src === null) return agyAllow();
      relPath = rel;
      workspace = src[1];
    } else {
      return agyAllow();
    }

    const mergeBase = mergeBaseWithOriginMain(root);
    if (workspaceHasReqTest(root, workspace, mergeBase)) return agyAllow();

    const mode = readGateMode(root, mergeBase);
    const branch = gitOut(root, ['rev-parse', '--abbrev-ref', 'HEAD'])?.trim() ?? '';
    const bypassReason = readBypassReason(root, relPath);

    if (bypassReason !== null) {
      appendLog(root, {
        time: new Date().toISOString(),
        branch,
        path: relPath,
        tool: toolLabel,
        mode,
        decision: 'bypass',
        bypassReason,
      });
      return agyAllow();
    }

    const decision = mode === 'enforce' ? 'deny' : 'allow';
    appendLog(root, {
      time: new Date().toISOString(),
      branch,
      path: relPath,
      tool: toolLabel,
      mode,
      decision,
      bypassReason: null,
    });

    if (mode === 'enforce') {
      return agyDeny(
        `test-first blocked write to ${relPath}: add a requirement-named test (REQ-...) in ${workspace}/test/ first, ` +
          'or add a reasoned entry in .test-first-bypass (<path-glob> -- <reason>) (REQ-HRN-061, REQ-HRN-273).',
      );
    }
    return agyAllow();
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `test-first: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  _argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runTestFirst(readStdin(), env);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`test-first: ${sanitizeErrorMessage(e)}\n`);
    return 0;
  }
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
