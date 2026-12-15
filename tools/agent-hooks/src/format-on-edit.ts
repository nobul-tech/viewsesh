// PostToolUse format, lint and decisions/principles reminder hook
// (RFC-0005 REQ-HRN-008, 012, 028, 044, 273).
//
// Run with Node 26: node tools/agent-hooks/src/format-on-edit.ts --via agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyPostOverwrite, findRepoRoot, parseJsonObject, sanitizeErrorMessage } from './agy-hook.ts';

type Harness = 'agy' | 'claude' | 'cursor';

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const rec = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function parseVia(argv: string[]): Harness | null {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = a?.startsWith('--via=') ? a.slice(6) : a === '--via' ? argv[i + 1] : undefined;
    if (v === 'agy' || v === 'claude' || v === 'cursor') return v;
  }
  return null;
}

function detectHarness(via: Harness | null, raw: Record<string, unknown>): Harness {
  if (via !== null) return via;
  if ('cursor_version' in raw || Array.isArray(raw.workspace_roots) || raw.hook_event_name === 'postToolUse' || raw.hook_event_name === 'afterFileEdit') {
    return 'cursor';
  }
  if ('conversationId' in raw || 'rootConversationId' in raw || 'toolCall' in raw) return 'agy';
  return 'claude';
}

export interface FormatOnEditDeps {
  runBiome?: (repoRoot: string, filePath: string) => string[];
  runMarkdownLint?: (repoRoot: string, filePath: string) => string[];
  onFailure?: (tool: 'Biome' | 'Markdown lint', reason: 'missing' | 'failed') => void;
}

const BIOME_EXT_RE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonc|css)$/i;
const MARKDOWN_EXT_RE = /\.md$/i;
const MAX_DIAGNOSTIC_LINES = 20;

function isSkippedByBiome(relPosix: string): boolean {
  if (relPosix === 'package-lock.json') return true;
  if (relPosix.startsWith('fixtures/synthetic/') && !relPosix.startsWith('fixtures/synthetic/generators/')) return true;
  if (relPosix.startsWith('.scratch/') || relPosix.startsWith('.viewsesh-dev/')) return true;
  return false;
}

const HOOK_REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

function resolveBiomeConfig(repoRoot: string): { biomeBin: string; configPath: string | null } | null {
  const localBin = path.join(repoRoot, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
  const fallbackBin = path.join(HOOK_REPO_ROOT, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
  const biomeBin = fs.existsSync(localBin) ? localBin : fs.existsSync(fallbackBin) ? fallbackBin : null;
  if (biomeBin === null) return null;
  const localCfg = path.join(repoRoot, 'biome.jsonc');
  const fallbackCfg = path.join(HOOK_REPO_ROOT, 'biome.jsonc');
  const configPath = fs.existsSync(localCfg) ? localCfg : fs.existsSync(fallbackCfg) ? fallbackCfg : null;
  return { biomeBin, configPath };
}

function defaultRunBiome(repoRoot: string, filePath: string, onFailure?: FormatOnEditDeps['onFailure']): string[] {
  const resolved = resolveBiomeConfig(repoRoot);
  if (resolved === null) {
    onFailure?.('Biome', 'missing');
    return [];
  }
  const { biomeBin, configPath } = resolved;
  const common = ['--colors=off', '--no-errors-on-unmatched', ...(configPath !== null ? [`--config-path=${configPath}`] : [])];

  const format = spawnSync(process.execPath, [biomeBin, 'format', '--write', ...common, filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });

  if (format.status !== 0) onFailure?.('Biome', 'failed');
  const lint = spawnSync(process.execPath, [biomeBin, 'lint', `--max-diagnostics=${MAX_DIAGNOSTIC_LINES}`, ...common, filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });
  if (lint.status !== 0) onFailure?.('Biome', 'failed');
  if (lint.status === 0 || lint.status === null) return [];
  const raw = `${lint.stdout ?? ''}\n${lint.stderr ?? ''}`;
  return raw
    .split(/\r?\n/)
    .map((l) => sanitizeErrorMessage(l))
    .filter((l) => l !== '' && l !== 'unexpected error')
    .slice(0, MAX_DIAGNOSTIC_LINES);
}

function defaultRunMarkdownLint(repoRoot: string, filePath: string, onFailure?: FormatOnEditDeps['onFailure']): string[] {
  const localBin = path.join(repoRoot, 'node_modules', 'markdownlint-cli2', 'markdownlint-cli2-bin.mjs');
  const fallbackBin = path.join(HOOK_REPO_ROOT, 'node_modules', 'markdownlint-cli2', 'markdownlint-cli2-bin.mjs');
  const bin = fs.existsSync(localBin) ? localBin : fs.existsSync(fallbackBin) ? fallbackBin : null;
  if (bin === null) {
    onFailure?.('Markdown lint', 'missing');
    return [];
  }
  const localCfg = path.join(repoRoot, '.markdownlint-cli2.jsonc');
  const fallbackCfg = path.join(HOOK_REPO_ROOT, '.markdownlint-cli2.jsonc');
  const configPath = fs.existsSync(localCfg) ? localCfg : fs.existsSync(fallbackCfg) ? fallbackCfg : null;
  const rel = path.relative(repoRoot, filePath);
  const outside = rel === '' || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
  const target = outside ? `:${path.basename(filePath)}` : `:${rel.replaceAll('\\', '/')}`;
  const r = spawnSync(process.execPath, [bin, ...(configPath !== null ? ['--config', configPath] : []), target], {
    cwd: outside ? path.dirname(filePath) : repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });
  if (r.status !== 0) onFailure?.('Markdown lint', 'failed');
  if (r.status === 0 || r.status === null) return [];
  const raw = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
  return raw
    .split(/\r?\n/)
    .map((l) => sanitizeErrorMessage(l))
    .filter((l) => l !== '' && l !== 'unexpected error')
    .slice(0, MAX_DIAGNOSTIC_LINES);
}

export function runFormatOnEdit(stdin: string, env: Record<string, string | undefined> = {}, deps: FormatOnEditDeps = {}, argv: string[] = []): AgyHookResult {
  try {
    const raw = parseJsonObject(stdin);
    const via = parseVia(argv);
    if (via === 'claude' && 'cursor_version' in raw) return agyAllow();
    const harness = detectHarness(via, raw);
    const args = rec(rec(raw.toolCall).args);
    const ti = rec(raw.tool_input);
    const ti2 = rec(raw.toolInput);
    const filePath =
      str(args.Path) || str(args.path) || str(args.file_path) || str(ti.file_path) || str(ti.path) || str(ti2.file_path) || str(ti2.path) || str(raw.file_path);
    if (filePath === '') return agyAllow();

    const roots = Array.isArray(raw.workspace_roots) ? raw.workspace_roots : [];
    const base = str(raw.cwd) || str(roots[0]) || str(raw.workspaceRoot) || str(env.CLAUDE_PROJECT_DIR) || str(env.CURSOR_PROJECT_DIR) || process.cwd();
    const repoRoot = findRepoRoot(base);
    const absPath = path.resolve(base, filePath);
    const rel = path.relative(repoRoot, absPath);
    const insideRepo = rel !== '' && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
    const relPosix = insideRepo ? rel.split(path.sep).join('/') : '';

    const notes: string[] = [];
    if (fs.existsSync(absPath)) {
      if (BIOME_EXT_RE.test(absPath) && (!insideRepo || !isSkippedByBiome(relPosix))) {
        const biomeFn = deps.runBiome ?? defaultRunBiome;
        const findings = biomeFn(repoRoot, absPath, deps.onFailure);
        if (findings.length > 0) {
          notes.push(`Biome lint findings (${relPosix || path.basename(absPath)}):\n${findings.join('\n')}`);
        }
      } else if (MARKDOWN_EXT_RE.test(absPath)) {
        const mdFn = deps.runMarkdownLint ?? defaultRunMarkdownLint;
        const findings = mdFn(repoRoot, absPath, deps.onFailure);
        if (findings.length > 0) {
          notes.push(`Markdown lint findings (${relPosix || path.basename(absPath)}):\n${findings.join('\n')}`);
        }
      }
    }

    if (relPosix === 'docs/decisions.md') {
      notes.push(
        'Reminder (REQ-HRN-028, D7141-050): docs/decisions.md changed. Check docs/design-principles.md in the same change so every decision is cited by a principle.',
      );
    } else if (relPosix === 'docs/design-principles.md') {
      notes.push(
        'Reminder (REQ-HRN-028, D7141-050): docs/design-principles.md changed. Check docs/decisions.md in the same change so every principle cites its settled decisions.',
      );
    }

    if (notes.length === 0) return agyAllow();
    const joined = notes.join('\n\n');
    if (harness === 'agy') return agyPostOverwrite(str(raw.result), joined);
    if (harness === 'cursor') return { exitCode: 0, stdout: `${JSON.stringify({ additional_context: joined })}\n`, stderr: '' };
    return { exitCode: 0, stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: joined } })}\n`, stderr: '' };
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `format-on-edit: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runFormatOnEdit(readStdin(), env, {}, argv);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`format-on-edit: ${sanitizeErrorMessage(e)}\n`);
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
