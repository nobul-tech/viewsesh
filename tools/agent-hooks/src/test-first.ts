// PreToolUse test-first gate hook (RFC-0005 REQ-HRN-012, 025, 026, 044, 061 to 064, 273).
//
// Run with Node 26: node tools/agent-hooks/src/test-first.ts --via claude|cursor|agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyDeny, cleanGitEnv, findRepoRoot, gitCommonDir, gitDir, parseJsonObject, sanitizeErrorMessage } from './agy-hook.ts';
import { readFileBounded } from './attest/bounded-read.ts';
import { matchCredentialPath } from './credential-guard.ts';

type GateMode = 'observe' | 'enforce';
type Harness = 'agy' | 'claude' | 'cursor';

const SOURCE_FILE_RE = /^((?:packages|apps|tools)\/[^/]+)\/src\/.+/;
const MAX_PATCH_READ_BYTES = 1024 * 1024;
const WIN_RESERVED_DEVICE_RE = /^(?:CON|NUL|PRN|AUX|COM[1-9]|LPT[1-9])(?:\.|$)/i;
/** A tool name the log may hold as written; any other name logs as "unknown" (REQ-HRN-044). */
const SAFE_TOOL_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
/** Tools that read files in Claude Code, Cursor, the agent CLI 2.x and Antigravity; they never reach the log. */
const READ_TOOL_RE = /^(?:Read|Grep|Glob|LS|NotebookRead|read_file|grep|list_dir|view_file|codebase_search|grep_search|find_by_name|file_search)$/;
// `root` is the checkout that holds the written file (REQ-HRN-061 to 064): a linked worktree's
// root when the file is in one, whatever checkout the payload cwd names.
type ShellTarget = { relPath: string; workspace: string; pattern: string; root: string };

function gitOut(root: string, args: string[]): string | null {
  const r = spawnSync('git', ['-C', root, ...args], { env: cleanGitEnv(), encoding: 'utf8' });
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

function matchGlob(pattern: string, target: string): boolean {
  const [g, m, n] = [pattern.replaceAll('\\', '/'), pattern.length, target.length];
  const memo = new Int8Array((m + 1) * (n + 1));
  const go = (i: number, j: number): boolean => {
    if (i === m) return j === n;
    const k = i * (n + 1) + j;
    if (memo[k] !== 0) return memo[k] === 1;
    const ok =
      (i === 0 || g[i - 1] === '/') && g.startsWith('**/', i)
        ? ((j === 0 || target[j - 1] === '/') && go(i + 3, j)) || (j < n && go(i, j + 1))
        : g[i] === '*'
          ? go(i + (g[i + 1] === '*' ? 2 : 1), j) || (j < n && (g[i + 1] === '*' || target[j] !== '/') && go(i, j + 1))
          : j < n && (g[i] === '?' ? target[j] !== '/' : g[i] === target[j]) && go(i + 1, j + 1);
    memo[k] = ok ? 1 : -1;
    return ok;
  };
  return go(0, 0);
}

function readUtf8(file: string): string | null {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

function readBypassReason(root: string, relPath: string): string | null {
  const text = readUtf8(path.join(root, '.test-first-bypass'));
  if (text === null) return null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const idx = line.indexOf(' -- ');
    if (idx === -1) continue;
    const glob = line.slice(0, idx).trim();
    const reason = line.slice(idx + 4).trim();
    if (glob === '' || reason === '') continue;
    if (matchGlob(glob, relPath)) return reason;
  }
  return null;
}

const REGEX_KEYWORDS = new Set(['return', 'throw', 'case', 'delete', 'void', 'typeof', 'in', 'instanceof', 'new', 'for-of', 'await', 'yield', 'else', 'do']);

function canStartRegex(prev: string): boolean {
  return prev === '${' || prev === 'control)' || '([{,;:?!~=+-*/%&|^<>'.includes(prev) || REGEX_KEYWORDS.has(prev);
}

// Braces and backticks inside a regexp belong to its pattern. A slash in a character class keeps the pattern open.
function regexEnd(s: string, start: number): number {
  let inClass = false;
  for (let i = start + 1; i < s.length && s[i] !== '\n' && s[i] !== '\r'; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '[') inClass = true;
    else if (s[i] === ']') inClass = false;
    else if (s[i] === '/' && !inClass) return i + 1;
  }
  return start + 1;
}

function hasReqTestCall(s: string): boolean {
  // Each template substitution has its own brace depth, including in nested templates.
  const interpolationBraces: number[] = [];
  // A control condition can be followed by a new statement, unlike a call or grouped expression.
  const controlParens: string[] = [];
  for (let i = 0, state = 0, prev = ''; i < s.length; ) {
    const c = s[i];
    const resumeTemplate = c === '}' && interpolationBraces.at(-1) === 0;
    if (/\s/.test(c)) i += 1;
    else if (s.startsWith('//', i)) i = s.indexOf('\n', i + 2) + 1 || s.length;
    else if (s.startsWith('/*', i)) i = s.indexOf('*/', i + 2) === -1 ? s.length : s.indexOf('*/', i + 2) + 2;
    else if (c === '/' && interpolationBraces.length && canStartRegex(prev)) [state, prev, i] = [0, 'regexp', regexEnd(s, i)];
    else if (c === "'" || c === '"' || c === '`' || resumeTemplate) {
      if (resumeTemplate) interpolationBraces.pop();
      const quote = resumeTemplate ? '`' : c;
      let v = '';
      for (i += 1; i < s.length && s[i] !== quote && (quote === '`' || s[i] !== '\n') && !(quote === '`' && s.startsWith('${', i)); ) {
        const esc = s[i] === '\\' && i + 1 < s.length;
        [v, i] = [v + s[esc ? i + 1 : i], i + (esc ? 2 : 1)];
      }
      if (!resumeTemplate && state === 2 && /^REQ-[A-Z]+-\d+(?=$|[^A-Za-z0-9_-])/.test(v.trimStart())) return true;
      const interpolation = quote === '`' && s.startsWith('${', i);
      if (interpolation) interpolationBraces.push(0);
      [state, prev, i] = [0, interpolation ? '${' : quote, i + (interpolation ? 2 : 1)];
    } else if (/[A-Za-z_$]/.test(c)) {
      const start = i;
      while (i < s.length && /[A-Za-z0-9_$]/.test(s[i])) i += 1;
      const word = prev === '.' ? 'property' : s.slice(start, i);
      // Outside a for header, of can be an identifier followed by division.
      const forOf = word === 'of' && controlParens.at(-1) === 'for' && !canStartRegex(prev) && !/^(?:const|let|var)$/.test(prev);
      [state, prev] = [/^(?:test|it|describe)$/.test(word) ? 1 : 0, forOf ? 'for-of' : word];
    } else if ((c === '+' || c === '-') && s[i + 1] === c) {
      [state, prev, i] = [0, c + c, i + 2];
    } else {
      let token = c;
      if (interpolationBraces.length) {
        if (c === '{' || c === '}') interpolationBraces[interpolationBraces.length - 1] += c === '{' ? 1 : -1;
        else if (c === '(') controlParens.push(/^(?:if|while|for|with)$/.test(prev) ? prev : '');
        else if (c === ')' && controlParens.pop()) token = 'control)';
      }
      [state, prev, i] = [state === 1 && c === '(' ? 2 : 0, token, i + 1];
    }
  }
  return false;
}

function workspaceHasReqTest(root: string, workspace: string, mergeBase: string | null): boolean {
  const prefix = `${workspace}/test/`;
  const isTest = (p: string): boolean => p.startsWith(prefix) && /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(p);
  const list = (a: string[]): string[] => (gitOut(root, ['-c', 'core.quotepath=false', ...a, '--', prefix]) ?? '').split(/\r?\n/).filter(isTest);
  const diff = (extra: string[]): string[] => list(['diff', '--name-only', '--diff-filter=AMCR', ...extra]);
  if (mergeBase !== null && diff([`${mergeBase}..HEAD`]).some((r) => hasReqTestCall(gitOut(root, ['show', `HEAD:${r}`]) ?? ''))) return true;
  if (diff(['--cached']).some((r) => hasReqTestCall(gitOut(root, ['show', `:${r}`]) ?? ''))) return true;
  const disk = [...new Set([...diff([]), ...list(['ls-files', '--others', '--exclude-standard'])])];
  return disk.some((rel) => hasReqTestCall(readUtf8(path.join(root, ...rel.split('/'))) ?? ''));
}

function appendLog(root: string, record: Record<string, unknown>): string | null {
  try {
    const gd = gitDir(root);
    if (gd === null) return null;
    const logFile = path.join(gd, 'viewsesh', 'test-first.jsonl');
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, JSON.stringify(record) + '\n', 'utf8');
    return null;
  } catch (e) {
    const code = (e as { code?: unknown } | null)?.code;
    const detail = typeof code === 'string' && code !== '' ? code : sanitizeErrorMessage(e);
    return (
      `test-first: warning (REQ-HRN-071): failed to append log under .git/viewsesh/ (${detail}). ` +
      'Repair .git/viewsesh/ permissions or path and run `npm run check` to verify.'
    );
  }
}

function isWindowsDevicePath(rawArg: string, resolvedPath: string): boolean {
  for (const candidate of [rawArg, resolvedPath]) {
    if (/^(?:\\\\|\/\/)[.?][\\/]/.test(candidate)) return true;
    const base = path.posix.basename(candidate.replaceAll('\\', '/')).replace(/:$/, '');
    if (WIN_RESERVED_DEVICE_RE.test(base)) return true;
  }
  return false;
}

function pushWarning(warnings: string[], message: string): void {
  if (!warnings.includes(message)) warnings.push(message);
}

function formatDiagnostics(warnings: readonly string[], logErr: string | null = null): string {
  const parts = logErr === null ? warnings : [...warnings, logErr];
  return parts.length === 0 ? '' : `${parts.join('\n')}\n`;
}

function firstSource(paths: readonly string[], base: string, pattern: string): ShellTarget | null {
  for (const raw of paths) {
    if (!raw || raw === '-') continue;
    const abs = path.resolve(base, raw.replaceAll('\\', '/'));
    const root = findRepoRoot(path.dirname(abs));
    const src = SOURCE_FILE_RE.exec(path.relative(root, abs).split(path.sep).join('/'));
    if (src) return { relPath: src[0], workspace: src[1], pattern, root };
  }
  return null;
}

function parseFlags(args: readonly string[], valSpec = ''): [Array<[string, string]>, string[]] {
  const [vals, fl, pos]: [string[], Array<[string, string]>, string[]] = [valSpec ? valSpec.split(' ') : [], [], []];
  for (let i = 0, dd = false; i < args.length; i++) {
    const a = args[i];
    if (!dd && a === '--') dd = true;
    else if (!dd && a.startsWith('-') && a !== '-') {
      const eq = a.startsWith('--') ? a.indexOf('=') : -1;
      fl.push(eq !== -1 ? [a.slice(0, eq), a.slice(eq + 1)] : vals.includes(a) ? [a, args[++i] ?? ''] : [a, '']);
    } else pos.push(a);
  }
  return [fl, pos];
}

/** Literal arguments, output redirections and input redirections, by shell segment. */
export function parseShellSegments(cmd: string): Array<[string[], string[], string[]]> {
  const segs: Array<[string[], string[], string[]]> = [[[], [], []]];
  let [cur, hasTok, bucket, quote] = ['', false, 0, ''];
  const flush = (end = false): void => {
    if (hasTok) segs[segs.length - 1][bucket].push(cur);
    if (hasTok || end) [cur, hasTok, bucket] = ['', false, 0];
    if (end && segs[segs.length - 1].some((a) => a.length > 0)) segs.push([[], [], []]);
  };
  for (let i = 0; i < cmd.length; ) {
    const c = cmd[i];
    if (quote !== '' && c === quote) [quote, i] = ['', i + 1];
    else if (quote === '' && (c === "'" || c === '"')) [hasTok, quote, i] = [true, c, i + 1];
    else if (quote === '' && (/[ \t\r\n;|]/.test(c) || (c === '&' && cmd[i + 1] !== '>') || (c === '#' && !hasTok))) {
      const sep = !/[ \t\r]/.test(c);
      flush(sep);
      i = c === '#' ? cmd.indexOf('\n', i) + 1 || cmd.length : i + (sep && /[|&]/.test(c) && (cmd[i + 1] === c || (c === '|' && cmd[i + 1] === '&')) ? 2 : 1);
    } else if (quote === '' && (c === '>' || (c === '&' && cmd[i + 1] === '>') || (!hasTok && c >= '0' && c <= '9' && cmd[i + 1] === '>'))) {
      flush();
      i += c === '>' ? 1 : 2;
      if (cmd[i] === '&' && cmd[i + 1] !== '>') while (i < cmd.length && !/[\s;|&<>]/.test(cmd[i])) i += 1;
      else [bucket, i] = [1, i + (cmd[i] === '>' || cmd[i] === '|' ? 1 : 0)];
    } else if (quote === '' && c === '<') {
      flush();
      i += cmd[i + 1] === '<' || cmd[i + 1] === '&' ? (cmd[i + 2] === '<' || cmd[i + 2] === '-' ? 3 : 2) : 1;
      if (cmd[i - 1] === '<' && cmd[i - 2] !== '<') bucket = 2;
    } else {
      const esc = quote !== "'" && c === '\\' && i + 1 < cmd.length && (quote === '' ? /[\s"'\\|&;<>()$`#]/.test(cmd[i + 1]) : '"\\$`'.includes(cmd[i + 1]));
      [hasTok, cur, i] = [true, cur + cmd[esc ? i + 1 : i], i + (esc ? 2 : 1)];
    }
  }
  flush(true);
  return segs;
}

function targetFromCommand(
  command: string,
  base: string,
  env: Record<string, string | undefined>,
  warnings: string[],
  canReadPatch?: (file: string) => boolean,
): ShellTarget | null {
  for (const [args, redirOut, redirIn] of parseShellSegments(command)) {
    let found = firstSource(redirOut, base, 'redirect');
    if (found) return found;
    const i0 = args.findIndex((a) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(a));
    let effBase = base;
    let [cmd, rest] = [i0 < 0 ? '' : path.basename(args[i0].replaceAll('\\', '/')).replace(/\.exe$/i, ''), i0 < 0 ? [] : args.slice(i0 + 1)];
    if (cmd === 'git') {
      let i = 0;
      while (i < rest.length && rest[i].startsWith('-')) {
        if (rest[i] === '-C') effBase = path.resolve(effBase, rest[i + 1] ?? '');
        i += /^(?:-[Cc]|--(?:git-dir|work-tree|namespace))$/.test(rest[i]) ? 2 : 1;
      }
      [cmd, rest] = [`git ${rest[i] ?? ''}`, rest.slice(i + 1)];
    }
    if (cmd === 'tee') found = firstSource(parseFlags(rest)[1], effBase, 'tee');
    else if (cmd === 'sed') {
      const [fl, pos] = parseFlags(rest, '-e -f --expression --file');
      if (fl.some(([f]) => /^--in-place$|^-(?![ef-])[^-]*i/.test(f))) found = firstSource(pos, effBase, 'sed -i');
    } else if (cmd === 'perl') {
      let [inP, hasE, i] = [false, false, 0];
      while (i < rest.length && rest[i].startsWith('-') && rest[i] !== '-') {
        const a = rest[i++];
        if (a === '--') break;
        const [ei, ii] = a.startsWith('--') ? [-1, -1] : [a.search(/[eE]/), a.indexOf('i')];
        if (a === '-I' || a === '-M' || a === '-m') i += 1;
        else {
          if (ii !== -1 && (ei === -1 || ii < ei)) inP = true;
          if (ei !== -1) [hasE, i] = [true, i + (ei === a.length - 1 ? 1 : 0)];
        }
      }
      if (inP) found = firstSource(rest.slice(hasE ? i : i + 1), effBase, 'perl -i');
    } else if (cmd === 'cp' || cmd === 'mv' || cmd === 'install') {
      const [fl, pos] = parseFlags(rest, cmd === 'install' ? '-t --target-directory -m -o -g -S -Z' : '-t --target-directory -S --suffix');
      const tDir = fl.find(([f]) => f === '-t' || f === '--target-directory')?.[1] ?? '';
      const [dst, srcs] = tDir !== '' ? [tDir, pos] : pos.length >= 2 ? [pos[pos.length - 1], pos.slice(0, -1)] : ['', []];
      const out = dst !== '' ? [dst, ...srcs.map((s) => path.join(dst, path.basename(s)))] : [];
      found = firstSource(cmd === 'mv' ? [...out, ...pos] : out, effBase, cmd);
    } else if (cmd === 'patch' || cmd === 'git apply') {
      const isPatch = cmd === 'patch';
      const [fl, pos] = parseFlags(rest, isPatch ? '-i --input -d --directory -p --strip -o -r -B -Y -z -F -V' : '--include --directory -p');
      if (!fl.some(([f]) => (isPatch ? f === '--dry-run' : /^--(?:check|stat|summary|numstat)$/.test(f)))) {
        const dir = fl.find(([f]) => f === '-d' || f === '--directory')?.[1] ?? '';
        const pf = fl.find(([f]) => f === '-p' || f === '--strip' || /^-p\d+$/.test(f));
        const strip = pf ? Number(pf[1] || pf[0].slice(2)) || 0 : isPatch ? null : 1;
        const paths = isPatch ? [...pos] : fl.filter(([f]) => f === '--include').map(([, v]) => v);
        for (const f of [...redirIn, ...(isPatch ? fl.filter(([f]) => f === '-i' || f === '--input').map(([, v]) => v) : []), ...pos]) {
          if (!f || f === '-') continue;
          const file = path.resolve(effBase, f);
          if (isWindowsDevicePath(f, file)) {
            pushWarning(
              warnings,
              'test-first: warning (REQ-HRN-071): skipped Windows device patch path without reading it. Pass a regular repository patch file and run `npm run check` to verify.',
            );
            continue;
          }
          let credMatch: string | null = null;
          try {
            credMatch = matchCredentialPath(f, env, effBase) ?? matchCredentialPath(file, env, effBase);
          } catch {
            pushWarning(
              warnings,
              'test-first: warning (REQ-HRN-071): skipped patch path after symlink resolution exceeded the safety limit (REQ-SEC-164). Pass a regular repository patch file and run `npm run check` to verify.',
            );
            continue;
          }
          if (credMatch !== null) {
            pushWarning(
              warnings,
              'test-first: warning (REQ-HRN-071): skipped credential-matched patch path without reading it (REQ-SEC-164). Pass a non-credential patch file and run `npm run check` to verify.',
            );
            continue;
          }
          if (canReadPatch && !canReadPatch(file)) {
            pushWarning(
              warnings,
              'test-first: warning (REQ-HRN-071): skipped disallowed patch path without reading it. Pass an allowed regular patch file and run `npm run check` to verify.',
            );
            continue;
          }
          const bounded = readFileBounded(file, MAX_PATCH_READ_BYTES);
          if (!bounded.ok) {
            if (bounded.kind !== 'enoent') {
              const ioCode = /^([A-Z0-9_]+):/.exec(bounded.message)?.[1] ?? 'I/O error';
              const reason =
                bounded.kind === 'symlink'
                  ? 'symlink patch path'
                  : bounded.kind === 'non-regular'
                    ? 'non-regular patch file'
                    : bounded.kind === 'oversized'
                      ? `oversized patch file (exceeds ${MAX_PATCH_READ_BYTES} bytes / 1 MiB)`
                      : `unreadable patch file (${ioCode})`;
              pushWarning(
                warnings,
                `test-first: warning (REQ-HRN-071): skipped ${reason} without reading it. Pass a regular patch file within 1 MiB and run \`npm run check\` to verify.`,
              );
            }
            continue;
          }
          for (const line of bounded.text.split(/\r?\n/)) {
            const p = line.startsWith('+++ ') || line.startsWith('--- ') ? line.slice(4).split('\t')[0].trim().replace(/^"|"$/g, '') : '';
            if (p === '' || p === '/dev/null') continue;
            const pts = p.replaceAll('\\', '/').split('/');
            paths.push(strip !== null && pts.length > strip ? pts.slice(strip).join('/') : p);
            if (strip === null && (pts[0] === 'a' || pts[0] === 'b')) paths.push(pts.slice(1).join('/'));
          }
        }
        found = firstSource(paths, dir === '' ? effBase : path.resolve(effBase, dir), cmd);
      }
    } else if (cmd === 'git checkout' || cmd === 'git restore') {
      const [fl, pos] = parseFlags(rest, '-s --source --conflict -t --track --pathspec-from-file');
      const hasF = (s: string, l: string): boolean => fl.some(([f]) => f === l || (!f.startsWith('--') && f.includes(s)));
      const ok = cmd === 'git checkout' ? !fl.some(([f]) => f === '-b' || f === '-B' || f === '--orphan') : !hasF('S', '--staged') || hasF('W', '--worktree');
      if (ok) found = firstSource(pos, effBase, cmd);
    }
    if (found) return found;
  }
  return null;
}

type DirId = { dev: bigint; ino: bigint };
type SameCommonDirDeps = { platform?: string; realpath?: (p: string) => string; stat?: (p: string) => DirId };

/**
 * True when two git common dir paths name one directory (issue #229). Each is resolved with the native realpath; on win32
 * the strings compare without regard to letter case, separator or a trailing separator; otherwise equal `dev` and `ino`
 * from `stat` decide, which covers an 8.3 short name and its long form. A path that cannot be resolved is not the same.
 */
export function sameCommonDir(a: string, b: string, deps: SameCommonDirDeps = {}): boolean {
  const platform = deps.platform ?? process.platform;
  const realpath = deps.realpath ?? fs.realpathSync.native;
  const stat = deps.stat ?? ((p: string): DirId => fs.statSync(p, { bigint: true }));
  try {
    const [ra, rb] = [realpath(a), realpath(b)];
    const key = (p: string): string => (platform === 'win32' ? p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase() : p);
    if (key(ra) === key(rb)) return true;
    const [sa, sb] = [stat(ra), stat(rb)];
    if (sa.ino === 0n || sb.ino === 0n) return false;
    return sa.dev === sb.dev && sa.ino === sb.ino;
  } catch {
    return false;
  }
}

/** True when `a` and `b` belong to one repository: the same git common dir, which a repository shares with its worktrees. */
function sameRepository(a: string, b: string): boolean {
  const common = (dir: string): string | null => {
    const c = gitCommonDir(dir);
    return c === null ? null : path.resolve(dir, c);
  };
  const [ca, cb] = [common(a), common(b)];
  return ca !== null && cb !== null && sameCommonDir(ca, cb);
}

function parseVia(argv: string[]): Harness | null {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = a?.startsWith('--via=') ? a.slice(6) : a === '--via' ? argv[i + 1] : undefined;
    if (v === 'agy' || v === 'claude' || v === 'cursor') return v;
  }
  return null;
}

export function runTestFirst(
  stdin: string,
  env: Record<string, string | undefined> = {},
  argv: string[] = [],
  canReadPatch?: (file: string) => boolean,
): AgyHookResult {
  try {
    const raw = parseJsonObject(stdin);
    const via = parseVia(argv);
    if (via === 'claude' && 'cursor_version' in raw) return agyAllow();
    const str = (v: unknown): string => (typeof v === 'string' ? v : '');
    const rec = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
    const [tc, event] = [rec(raw.toolCall), str(raw.hook_event_name) || str(raw.hookEventName)];
    const [isAgy, ws0] = [via === 'agy' || (via === null && Object.keys(tc).length > 0), Array.isArray(raw.workspace_roots) ? str(raw.workspace_roots[0]) : ''];
    const [toolName, ta] = [isAgy ? str(tc.name) : str(raw.tool_name) || str(raw.toolName), isAgy ? rec(tc.args) : rec(raw.tool_input ?? raw.toolInput)];
    const base = str(raw.cwd) || str(raw.workspaceRoot) || ws0 || env.CLAUDE_PROJECT_DIR || env.CURSOR_PROJECT_DIR || process.cwd();
    const isShell = /^(?:Bash|PowerShell|Shell|run_terminal_command|run_command)$/.test(toolName) || event === 'beforeShellExecution';
    // `write` and `search_replace` are the agent CLI 2.x names for Write and StrReplace (aitools tool-ops-grok-build.md).
    const isFile = /^(?:Write|Edit|MultiEdit|write_file|edit_file|write|search_replace)$/.test(toolName);
    const isRead = READ_TOOL_RE.test(toolName);
    const rawArg = isShell ? str(ta.CommandLine) || str(ta.command) || str(raw.command) : str(ta.Path) || str(ta.path) || str(ta.file_path) || str(ta.filePath);
    const warnings: string[] = [];
    const target =
      isShell || isFile || (!isRead && toolName !== '')
        ? isShell
          ? targetFromCommand(rawArg, base, env, warnings, canReadPatch)
          : firstSource([rawArg], base, toolName)
        : null;
    if (target === null) return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings) };
    const { relPath, workspace, pattern: toolLabel, root } = target;
    // A write into another repository than the session's is left alone, so its .git stays untouched (RFI 65ce-17-r3-1).
    if (!sameRepository(base, root)) return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings) };

    const mergeBase = mergeBaseWithOriginMain(root);
    if (!isShell && !isFile) {
      // RFC-0005 "Test-first hook" names the writes it sees; an unknown tool naming a source file is logged and allowed.
      const unknown = { branch: gitOut(root, ['rev-parse', '--abbrev-ref', 'HEAD'])?.trim() ?? '', mode: readGateMode(root, mergeBase) };
      const tool = SAFE_TOOL_RE.test(toolLabel) ? toolLabel : 'unknown';
      const logErr = appendLog(root, { time: new Date().toISOString(), ...unknown, path: relPath, tool, decision: 'unknown-tool', bypassReason: null });
      return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings, logErr) };
    }
    if (workspaceHasReqTest(root, workspace, mergeBase)) return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings) };

    const mode = readGateMode(root, mergeBase);
    const branch = gitOut(root, ['rev-parse', '--abbrev-ref', 'HEAD'])?.trim() ?? '';
    const bypassReason = readBypassReason(root, relPath);

    if (bypassReason !== null) {
      const logErr = appendLog(root, {
        time: new Date().toISOString(),
        branch,
        path: relPath,
        tool: toolLabel,
        mode,
        decision: 'bypass',
        bypassReason,
      });
      return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings, logErr) };
    }

    const decision = mode === 'enforce' ? 'deny' : 'allow';
    const logErr = appendLog(root, {
      time: new Date().toISOString(),
      branch,
      path: relPath,
      tool: toolLabel,
      mode,
      decision,
      bypassReason: null,
    });
    const diag = formatDiagnostics(warnings, logErr);

    if (mode === 'enforce') {
      const reason =
        `test-first blocked write to ${relPath}: add a requirement-named test (REQ-...) in ${workspace}/test/ first, ` +
        'or add a reasoned entry in .test-first-bypass (<path-glob> -- <reason>) (REQ-HRN-061, REQ-HRN-287).';
      return isAgy
        ? { ...agyDeny(reason), stderr: diag }
        : { exitCode: 2, stdout: JSON.stringify({ permission: 'deny', user_message: reason, agent_message: reason }) + '\n', stderr: `${reason}\n${diag}` };
    }
    return { exitCode: 0, stdout: '', stderr: diag };
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `test-first: ${sanitizeErrorMessage(e)}\n` };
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
    const res = runTestFirst(readStdin(), env, argv);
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
