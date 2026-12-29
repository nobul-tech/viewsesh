// PreToolUse test-first gate hook (RFC-0005 REQ-HRN-012, 025, 026, 044, 061 to 064, 273).
//
// Run with Node 26: node tools/agent-hooks/src/test-first.ts --via claude|cursor|agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyDeny, cleanGitEnv, findRepoRoot, gitCommonDir, gitDir, parseJsonObject, sanitizeErrorMessage } from './agy-hook.ts';
import { readFileBounded } from './attest/bounded-read.ts';
import {
  expandDirTokenRawCandidates,
  expandTokenPathCandidates,
  expandWordVariants,
  extractNestedInterpreterCommands,
  makeLiteralToken,
  matchCredentialPath,
  parseCommandSegments,
  pickDirToken,
  resolveCdTransition,
  resolveExpandedDirCandidates,
  resolvePathSymlinkAware,
  resolvePopdTransition,
  type ShellToken,
  sliceAfterPrefix,
  sliceShellToken,
  unwrapCommandArgs,
} from './credential-guard.ts';

type GateMode = 'observe' | 'enforce';
type Harness = 'agy' | 'claude' | 'cursor';

const SOURCE_FILE_RE = /^((?:packages|apps|tools)\/[^/]+)\/src\/.+/;
const MAX_PATCH_READ_BYTES = 1024 * 1024;
const WIN_RESERVED_DEVICE_RE = /^(?:CON|NUL|PRN|AUX|COM[1-9]|LPT[1-9])(?:\.|$)/i;
const WIN_BACKSLASH_DEVICE_RE = /^(?:\\\\[.?]|\\\?\?)[\\/]/;
const WIN_FWD_DEVICE_RE = /^(?:\/\/[.?]|\/\?\?)\//;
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
    if (WIN_BACKSLASH_DEVICE_RE.test(candidate)) return true;
    if (process.platform === 'win32' && WIN_FWD_DEVICE_RE.test(candidate)) return true;
    const base = path.posix.basename(candidate.replaceAll('\\', '/')).replace(/:.*$/, '');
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

function matchSourcePath(absPath: string, pattern: string): ShellTarget | null {
  const root = findRepoRoot(path.dirname(absPath));
  const src = SOURCE_FILE_RE.exec(path.relative(root, absPath).split(path.sep).join('/'));
  return src ? { relPath: src[0], workspace: src[1], pattern, root } : null;
}

function firstSource(paths: readonly string[], base: string, pattern: string, warnings: string[]): ShellTarget | null {
  for (const raw of paths) {
    if (!raw || raw === '-') continue;
    const abs = path.resolve(base, raw.replaceAll('\\', '/'));
    const lexHit = matchSourcePath(abs, pattern);
    if (lexHit !== null) return lexHit;
    try {
      const resolved = resolvePathSymlinkAware(raw, base, { followFinalSymlink: true });
      if (resolved !== '') {
        const resolvedAbs = path.resolve(base, process.platform === 'win32' ? resolved.replaceAll('/', '\\') : resolved);
        const resHit = matchSourcePath(resolvedAbs, pattern);
        if (resHit !== null) return resHit;
      }
    } catch {
      pushWarning(
        warnings,
        'test-first: warning (REQ-HRN-071): skipped write target after symlink resolution exceeded the safety limit. Pass a regular repository path and run `npm run check` to verify.',
      );
    }
  }
  return null;
}

function toOsPath(p: string): string {
  return process.platform === 'win32' ? p.replaceAll('/', '\\') : p;
}

function firstSourceAcrossBases(paths: readonly string[], bases: readonly string[], pattern: string, warnings: string[]): ShellTarget | null {
  for (const base of bases) {
    const hit = firstSource(paths, toOsPath(base), pattern, warnings);
    if (hit !== null) return hit;
  }
  return null;
}

function classifyDirResolutionWarning(err: unknown, context: 'dir' | 'git-c' | 'patch-d' | 'write'): string {
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('directory candidate')) {
    if (context === 'git-c') {
      return 'test-first: warning (REQ-HRN-071): skipped git -C target after directory candidate expansion exceeded the 16-item safety limit. Pass a regular repository path and run `npm run check` to verify.';
    }
    if (context === 'patch-d') {
      return 'test-first: warning (REQ-HRN-071): skipped patch directory target after directory candidate expansion exceeded the 16-item safety limit. Pass a regular repository directory and run `npm run check` to verify.';
    }
    return 'test-first: warning (REQ-HRN-071): skipped directory change after directory candidate expansion exceeded the 16-item safety limit. Pass a regular repository directory and run `npm run check` to verify.';
  }
  if (msg.includes('brace expansion') || msg.includes('parameter expansion')) {
    if (context === 'git-c') {
      return 'test-first: warning (REQ-HRN-071): skipped git -C target after shell expansion exceeded the safety limit. Pass a regular repository path and run `npm run check` to verify.';
    }
    if (context === 'patch-d') {
      return 'test-first: warning (REQ-HRN-071): skipped patch directory target after shell expansion exceeded the safety limit. Pass a regular repository directory and run `npm run check` to verify.';
    }
    if (context === 'write') {
      return 'test-first: warning (REQ-HRN-071): skipped write target after shell expansion exceeded the safety limit. Pass a regular repository path and run `npm run check` to verify.';
    }
    return 'test-first: warning (REQ-HRN-071): skipped directory change after shell expansion exceeded the safety limit. Pass a regular repository directory and run `npm run check` to verify.';
  }
  if (context === 'git-c') {
    return 'test-first: warning (REQ-HRN-071): skipped git -C target after symlink resolution exceeded the safety limit (REQ-SEC-164). Pass a regular repository path and run `npm run check` to verify.';
  }
  if (context === 'patch-d') {
    return 'test-first: warning (REQ-HRN-071): skipped patch directory target after symlink resolution exceeded the safety limit (REQ-SEC-164). Pass a regular repository directory and run `npm run check` to verify.';
  }
  if (context === 'write') {
    return 'test-first: warning (REQ-HRN-071): skipped write target after symlink resolution exceeded the safety limit (REQ-SEC-164). Pass a regular repository path and run `npm run check` to verify.';
  }
  return 'test-first: warning (REQ-HRN-071): skipped directory change after symlink resolution exceeded the safety limit. Pass a regular repository directory and run `npm run check` to verify.';
}

const EMPTY_TOKEN = makeLiteralToken('');

function parseTokenFlags(tokens: readonly ShellToken[], valSpec = ''): [Array<[string, ShellToken]>, ShellToken[]] {
  const vals = valSpec ? valSpec.split(' ') : [];
  const shortValChars = new Set(vals.filter((v) => v.length === 2 && v.startsWith('-')).map((v) => v[1]));
  const fl: Array<[string, ShellToken]> = [];
  const pos: ShellToken[] = [];

  const processShortFlagString = (a: string, tok: ShellToken | null, getNext: () => ShellToken | undefined): boolean => {
    let matchedVal = false;
    let stoppedNonOption = false;
    for (let k = 1; k < a.length; k++) {
      const ch = a[k];
      if (!/[A-Za-z0-9]/.test(ch)) {
        stoppedNonOption = true;
        break;
      }
      if (shortValChars.has(ch)) {
        const flag = `-${ch}`;
        if (k + 1 < a.length) {
          if (tok !== null) {
            const prefix = a.slice(0, k + 1);
            fl.push([flag, sliceAfterPrefix(tok, k + 1, prefix)]);
          } else {
            fl.push([flag, makeLiteralToken(a.slice(k + 1))]);
          }
        } else {
          fl.push([flag, getNext() ?? EMPTY_TOKEN]);
        }
        matchedVal = true;
        break;
      }
      fl.push([`-${ch}`, EMPTY_TOKEN]);
    }
    if (!matchedVal && stoppedNonOption && a.length > 2) {
      fl.push([a, EMPTY_TOKEN]);
    }
    return !stoppedNonOption || matchedVal;
  };

  for (let i = 0, dd = false; i < tokens.length; i++) {
    const tok = tokens[i];
    const a = tok.posix;
    if (!dd && a === '--') {
      dd = true;
      continue;
    }
    if (!dd && a.startsWith('-') && a !== '-') {
      if (a.startsWith('--')) {
        const eq = a.indexOf('=');
        if (eq !== -1) {
          const rawEq = tok.raw.indexOf('=');
          fl.push([a.slice(0, eq), sliceShellToken(tok, eq + 1, rawEq !== -1 ? rawEq + 1 : eq + 1)]);
        } else if (vals.includes(a)) {
          fl.push([a, tokens[++i] ?? EMPTY_TOKEN]);
        } else if (tok.hasUnquotedBrace || a.includes('${')) {
          const variants = expandWordVariants(tok);
          const matchedLong = variants.find((v) => v.startsWith('--'));
          if (matchedLong !== undefined) {
            const mEq = matchedLong.indexOf('=');
            if (mEq !== -1) {
              fl.push([matchedLong.slice(0, mEq), makeLiteralToken(matchedLong.slice(mEq + 1))]);
            } else if (vals.includes(matchedLong)) {
              fl.push([matchedLong, tokens[++i] ?? EMPTY_TOKEN]);
            } else {
              fl.push([matchedLong, EMPTY_TOKEN]);
            }
          } else {
            fl.push([a, EMPTY_TOKEN]);
          }
        } else {
          fl.push([a, EMPTY_TOKEN]);
        }
      } else {
        const firstChar = a[1];
        if (!/[A-Za-z0-9]/.test(firstChar) && (tok.hasUnquotedBrace || a.includes('${'))) {
          const variants = expandWordVariants(tok);
          const flagVar = variants.find((v) => v.startsWith('-') && v.length > 1 && /[A-Za-z0-9-]/.test(v[1]));
          if (flagVar !== undefined) {
            if (flagVar === '--') {
              dd = true;
            } else if (flagVar.startsWith('--')) {
              const mEq = flagVar.indexOf('=');
              if (mEq !== -1) fl.push([flagVar.slice(0, mEq), makeLiteralToken(flagVar.slice(mEq + 1))]);
              else if (vals.includes(flagVar)) fl.push([flagVar, tokens[++i] ?? EMPTY_TOKEN]);
              else fl.push([flagVar, EMPTY_TOKEN]);
            } else {
              processShortFlagString(flagVar, null, () => tokens[++i]);
            }
            continue;
          }
        }
        processShortFlagString(a, tok, () => tokens[++i]);
      }
    } else if (!dd && (tok.hasUnquotedBrace || a.includes('${'))) {
      const variants = expandWordVariants(tok);
      const flagVar = variants.find((v) => v.startsWith('-') && v !== '-');
      if (flagVar !== undefined) {
        if (flagVar === '--') {
          dd = true;
        } else if (flagVar.startsWith('--')) {
          const mEq = flagVar.indexOf('=');
          if (mEq !== -1) fl.push([flagVar.slice(0, mEq), makeLiteralToken(flagVar.slice(mEq + 1))]);
          else if (vals.includes(flagVar)) fl.push([flagVar, tokens[++i] ?? EMPTY_TOKEN]);
          else fl.push([flagVar, EMPTY_TOKEN]);
        } else {
          processShortFlagString(flagVar, null, () => tokens[++i]);
        }
      } else {
        pos.push(tok);
      }
    } else {
      pos.push(tok);
    }
  }
  return [fl, pos];
}

/** Literal arguments, output redirections and input redirections, by shell segment. */
export function parseShellSegments(cmd: string): Array<[string[], string[], string[]]> {
  const segs: Array<[string[], string[], string[]]> = [];
  for (const entry of parseCommandSegments(cmd)) {
    if (entry.kind !== 'segment') continue;
    const args: string[] = [];
    const redirOut: string[] = [];
    const redirIn: string[] = [];
    for (const tok of entry.tokens) {
      const val = pickDirToken(tok);
      if (tok.role === 'redir-out') redirOut.push(val);
      else if (tok.role === 'redir-in') redirIn.push(val);
      else if (tok.role === 'arg') args.push(val);
    }
    if (args.length > 0 || redirOut.length > 0 || redirIn.length > 0) {
      segs.push([args, redirOut, redirIn]);
    }
  }
  return segs.length > 0 ? segs : [[[], [], []]];
}

const MAX_NESTED_CMD_DEPTH = 32;

function isEnoentPath(filePath: string): boolean {
  try {
    fs.lstatSync(filePath);
    return false;
  } catch (err) {
    return (err as NodeJS.ErrnoException | null)?.code === 'ENOENT';
  }
}

function targetFromCommand(
  command: string,
  cwdInput: string | readonly string[],
  env: Record<string, string | undefined>,
  warnings: string[],
  canReadPatch?: (file: string) => boolean,
  depth = 0,
  inheritedCdPath?: string,
): ShellTarget | null {
  if (depth > MAX_NESTED_CMD_DEPTH) {
    pushWarning(
      warnings,
      'test-first: warning (REQ-HRN-071): skipped nested command after recursion exceeded the safety limit. Pass a regular repository command and run `npm run check` to verify.',
    );
    return null;
  }

  const initialBases = typeof cwdInput === 'string' ? [cwdInput] : cwdInput.length > 0 ? [...new Set(cwdInput)] : [''];
  let currentCwds = [...initialBases];
  let prevCwds: string[] = [];
  let shellCdPath = inheritedCdPath ?? env.CDPATH ?? '';
  const dirStack: string[][] = [];
  const subshellStack: Array<{ cwds: string[]; prev: string[]; stack: string[][]; skipAnd: boolean; cdPath: string }> = [];
  let skipAndChain = false;

  const expandWriteTokens = (toks: readonly ShellToken[], prev: readonly string[], bases: readonly string[]): string[] => {
    const out: string[] = [];
    for (const tok of toks) {
      try {
        for (const p of expandTokenPathCandidates(tok, prev, bases, env, dirStack)) {
          out.push(p);
        }
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
      }
    }
    return out;
  };

  for (const entry of parseCommandSegments(command)) {
    if (entry.kind === 'push-subshell') {
      subshellStack.push({
        cwds: [...currentCwds],
        prev: [...prevCwds],
        stack: dirStack.map((d) => [...d]),
        skipAnd: skipAndChain,
        cdPath: shellCdPath,
      });
      continue;
    }
    if (entry.kind === 'pop-subshell') {
      const saved = subshellStack.pop();
      if (saved !== undefined) {
        currentCwds = saved.cwds;
        prevCwds = saved.prev;
        shellCdPath = saved.cdPath;
        dirStack.length = 0;
        dirStack.push(...saved.stack);
        skipAndChain = saved.skipAnd;
      }
      continue;
    }

    const { tokens, separator, nestedCommands } = entry;
    if (skipAndChain) {
      if (separator !== '&&') skipAndChain = false;
      continue;
    }

    const redirOutTokens = tokens.filter((t) => t.role === 'redir-out');
    const redirOutPaths = expandWriteTokens(redirOutTokens, prevCwds, currentCwds);
    let found = firstSourceAcrossBases(redirOutPaths, currentCwds, 'redirect', warnings);
    if (found) return found;

    for (const nestedCmd of nestedCommands) {
      const nestedFound = targetFromCommand(nestedCmd, currentCwds, env, warnings, canReadPatch, depth + 1, shellCdPath);
      if (nestedFound) return nestedFound;
    }

    const argTokens = tokens.filter((t) => t.role === 'arg');
    const redirInTokens = tokens.filter((t) => t.role === 'redir-in');
    const hereStringTokens = tokens.filter((t) => t.role === 'here-string');
    let unwrapped: ReturnType<typeof unwrapCommandArgs>;
    try {
      unwrapped = unwrapCommandArgs(argTokens);
    } catch (err) {
      pushWarning(warnings, classifyDirResolutionWarning(err, 'dir'));
      continue;
    }
    const { cmdToken, cmdLowers, rest: unwrappedRest, wrapperDirs, wrapperCommands, inlineCdPath } = unwrapped;
    const activeCdPath = inlineCdPath ?? shellCdPath;
    if (cmdToken === null && inlineCdPath !== null && separator !== '|' && separator !== '|&') {
      shellCdPath = inlineCdPath;
    }

    let effBases = [...currentCwds];
    let invalidWrapperDir = false;
    for (const dirTok of wrapperDirs) {
      try {
        const res = resolveExpandedDirCandidates(dirTok, effBases, prevCwds, env, dirStack, true);
        if (res.credentialHit !== null) {
          pushWarning(
            warnings,
            'test-first: warning (REQ-HRN-071): skipped credential-matched command directory without reading it (REQ-SEC-164). Pass a non-credential repository path and run `npm run check` to verify.',
          );
          invalidWrapperDir = true;
          break;
        }
        effBases = res.dirs;
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'dir'));
        invalidWrapperDir = true;
        break;
      }
    }
    if (invalidWrapperDir) continue;

    for (const wrapperCmd of wrapperCommands) {
      const nestedFound = targetFromCommand(wrapperCmd, effBases, env, warnings, canReadPatch, depth + 1, activeCdPath);
      if (nestedFound) return nestedFound;
    }
    if (cmdToken === null) continue;

    let activeCmds = new Set<string>(cmdLowers);
    let rest = unwrappedRest;

    let nestedInterpCmds: string[] = [];
    try {
      nestedInterpCmds = extractNestedInterpreterCommands(cmdLowers, rest, hereStringTokens);
    } catch (err) {
      pushWarning(warnings, classifyDirResolutionWarning(err, 'dir'));
    }
    for (const nestedCmd of nestedInterpCmds) {
      const nestedFound = targetFromCommand(nestedCmd, effBases, env, warnings, canReadPatch, depth + 1, activeCdPath);
      if (nestedFound) return nestedFound;
    }

    let invalidGitBase = false;
    if (activeCmds.has('git')) {
      let i = 0;
      while (i < rest.length) {
        const cur = rest[i];
        const arg = pickDirToken(cur);
        let flagVariants: string[];
        try {
          flagVariants = cur.hasUnquotedBrace || arg.includes('${') ? [...new Set([arg, ...expandWordVariants(cur)])] : [arg];
        } catch (err) {
          pushWarning(warnings, classifyDirResolutionWarning(err, 'git-c'));
          invalidGitBase = true;
          break;
        }
        if (!flagVariants.some((v) => v.startsWith('-'))) break;
        const attachedC = arg.startsWith('-C') && arg.length > 2;
        const expandedAttachedC = !attachedC ? flagVariants.find((v) => v.startsWith('-C') && v.length > 2) : undefined;
        if (arg === '-C' || flagVariants.includes('-C') || attachedC || expandedAttachedC !== undefined) {
          const dirTok = attachedC
            ? sliceAfterPrefix(cur, 2, '-C')
            : expandedAttachedC !== undefined
              ? makeLiteralToken(expandedAttachedC.slice(2))
              : rest[i + 1];
          if (dirTok !== undefined) {
            try {
              const res = resolveExpandedDirCandidates(dirTok, effBases, prevCwds, env, dirStack, true);
              if (res.credentialHit !== null) {
                pushWarning(
                  warnings,
                  'test-first: warning (REQ-HRN-071): skipped credential-matched git -C target without reading it (REQ-SEC-164). Pass a non-credential repository path and run `npm run check` to verify.',
                );
                invalidGitBase = true;
                break;
              }
              effBases = res.dirs;
            } catch (err) {
              pushWarning(warnings, classifyDirResolutionWarning(err, 'git-c'));
              invalidGitBase = true;
              break;
            }
          }
          i += attachedC || expandedAttachedC !== undefined ? 1 : 2;
          continue;
        }
        i += flagVariants.some((v) => /^(?:-c|--(?:git-dir|work-tree|namespace|super-prefix|config-env))$/.test(v)) ? 2 : 1;
      }
      if (invalidGitBase) continue;
      const subTok = rest[i];
      let subNames: string[] = [];
      if (subTok !== undefined) {
        try {
          subNames = expandWordVariants(subTok);
        } catch (err) {
          pushWarning(warnings, classifyDirResolutionWarning(err, 'git-c'));
          continue;
        }
      }
      activeCmds = new Set(subNames.map((s) => `git ${s.toLowerCase()}`));
      rest = rest.slice(i + 1);
    }

    if (activeCmds.has('tee')) {
      let pos: ShellToken[];
      try {
        pos = parseTokenFlags(rest)[1];
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
        continue;
      }
      const targets = expandWriteTokens(pos, prevCwds, effBases);
      found = firstSourceAcrossBases(targets, effBases, 'tee', warnings);
    } else if (activeCmds.has('sed')) {
      let fl: Array<[string, ShellToken]>;
      let pos: ShellToken[];
      try {
        [fl, pos] = parseTokenFlags(rest, '-e -f --expression --file');
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
        continue;
      }
      if (fl.some(([f]) => /^--in-place$|^-(?![ef-])[^-]*i/.test(f))) {
        found = firstSourceAcrossBases(expandWriteTokens(pos, prevCwds, effBases), effBases, 'sed -i', warnings);
      }
    } else if (activeCmds.has('perl')) {
      let [inP, hasE, i] = [false, false, 0];
      let flagErr = false;
      while (i < rest.length) {
        const cur = rest[i];
        let variants: string[];
        try {
          variants = cur.hasUnquotedBrace || cur.posix.includes('${') ? expandWordVariants(cur) : [cur.posix];
        } catch (err) {
          pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
          flagErr = true;
          break;
        }
        const a = variants.find((v) => v.startsWith('-') && v !== '-');
        if (a === undefined) break;
        i += 1;
        if (a === '--') break;
        const [ei, ii] = a.startsWith('--') ? [-1, -1] : [a.search(/[eE]/), a.indexOf('i')];
        if (a === '-I' || a === '-M' || a === '-m') i += 1;
        else {
          if (ii !== -1 && (ei === -1 || ii < ei)) inP = true;
          if (ei !== -1) [hasE, i] = [true, i + (ei === a.length - 1 ? 1 : 0)];
        }
      }
      if (flagErr) continue;
      if (inP) {
        found = firstSourceAcrossBases(expandWriteTokens(rest.slice(hasE ? i : i + 1), prevCwds, effBases), effBases, 'perl -i', warnings);
      }
    } else if (activeCmds.has('cp') || activeCmds.has('mv') || activeCmds.has('install')) {
      const isInstall = activeCmds.has('install');
      const isMv = activeCmds.has('mv');
      const patternName = isMv ? 'mv' : isInstall ? 'install' : 'cp';
      let fl: Array<[string, ShellToken]>;
      let pos: ShellToken[];
      try {
        [fl, pos] = parseTokenFlags(rest, isInstall ? '-t --target-directory -m -o -g -S -Z' : '-t --target-directory -S --suffix');
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
        continue;
      }
      const tDirTok = fl.find(([f]) => f === '-t' || f === '--target-directory')?.[1];
      const dstTokens = tDirTok ? [tDirTok] : pos.length >= 2 ? [pos[pos.length - 1]] : [];
      const srcTokens = tDirTok ? pos : pos.length >= 2 ? pos.slice(0, -1) : [];
      const out: string[] = [];
      const expandedSrcs = expandWriteTokens(srcTokens, prevCwds, effBases);
      for (const dst of expandWriteTokens(dstTokens, prevCwds, effBases)) {
        if (dst === '') continue;
        out.push(dst);
        for (const s of expandedSrcs) {
          if (s !== '') out.push(path.join(dst, path.basename(s)));
        }
      }
      const mvTargets = isMv ? [...out, ...expandWriteTokens(pos, prevCwds, effBases)] : out;
      found = firstSourceAcrossBases(mvTargets, effBases, patternName, warnings);
    } else if (activeCmds.has('patch') || activeCmds.has('git apply')) {
      const isPatch = activeCmds.has('patch');
      const patternName = isPatch ? 'patch' : 'git apply';
      let fl: Array<[string, ShellToken]>;
      let pos: ShellToken[];
      try {
        [fl, pos] = parseTokenFlags(rest, isPatch ? '-i --input -d --directory -p --strip -o --output -r -B -Y -z -F -V -D -g' : '--include --directory -p');
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
        continue;
      }
      if (!fl.some(([f]) => (isPatch ? f === '--dry-run' : /^--(?:check|stat|summary|numstat)$/.test(f)))) {
        const dirFlags = fl.filter(([f]) => (isPatch ? f === '-d' || f === '--directory' : f === '--directory')).map(([, v]) => v);
        const applyBasesSet = new Set<string>();
        let invalidDir = false;
        if (dirFlags.length === 0) {
          for (const b of effBases) {
            const osBase = toOsPath(b);
            applyBasesSet.add(isPatch ? osBase : findRepoRoot(osBase));
          }
        } else if (isPatch) {
          let cumulativeBases = [...effBases];
          for (const dTok of dirFlags) {
            if (dTok.posix === '' && dTok.raw === '') continue;
            try {
              const res = resolveExpandedDirCandidates(dTok, cumulativeBases, prevCwds, env, dirStack, false);
              cumulativeBases = res.dirs;
            } catch (err) {
              pushWarning(warnings, classifyDirResolutionWarning(err, 'patch-d'));
              invalidDir = true;
              break;
            }
          }
          if (!invalidDir) {
            for (const b of cumulativeBases) applyBasesSet.add(toOsPath(b));
            if (dirFlags.length > 1) {
              const lastDirTok = dirFlags[dirFlags.length - 1];
              if (lastDirTok.posix !== '' || lastDirTok.raw !== '') {
                try {
                  const lastRes = resolveExpandedDirCandidates(lastDirTok, effBases, prevCwds, env, dirStack, false);
                  for (const b of lastRes.dirs) applyBasesSet.add(toOsPath(b));
                } catch (err) {
                  pushWarning(warnings, classifyDirResolutionWarning(err, 'patch-d'));
                  invalidDir = true;
                }
              }
            }
          }
        } else {
          // Real `git apply` uses the last --directory flag.
          const lastDirTok = dirFlags[dirFlags.length - 1];
          if (lastDirTok.posix !== '' || lastDirTok.raw !== '') {
            try {
              const res = resolveExpandedDirCandidates(lastDirTok, effBases, prevCwds, env, dirStack, false);
              for (const b of res.dirs) applyBasesSet.add(toOsPath(b));
            } catch (err) {
              pushWarning(warnings, classifyDirResolutionWarning(err, 'patch-d'));
              invalidDir = true;
            }
          }
        }
        if (invalidDir) continue;
        const applyBases = [...applyBasesSet];

        const outputTokens = isPatch ? fl.filter(([f]) => f === '-o' || f === '--output').map(([, v]) => v) : [];
        const outputTargets = expandWriteTokens(outputTokens, prevCwds, effBases).filter((v) => v !== '');
        if (outputTargets.length > 0) {
          const outBases = [...new Set([...effBases, ...applyBases])];
          found = firstSourceAcrossBases(outputTargets, outBases, patternName, warnings);
          if (found) return found;
        }

        const pf = fl.find(([f]) => f === '-p' || f === '--strip' || /^-p\d+$/.test(f));
        const strip = pf ? Number(pf[1].posix || pf[0].slice(2)) || 0 : isPatch ? null : 1;
        const paths = isPatch
          ? [...expandWriteTokens(pos, prevCwds, effBases), ...outputTargets]
          : expandWriteTokens(
              fl.filter(([f]) => f === '--include').map(([, v]) => v),
              prevCwds,
              effBases,
            );
        const patchReadBasesForArgs = isPatch ? [...new Set([...effBases, ...applyBases])] : effBases;
        const patchFileEntries: Array<{ tok: ShellToken; readBases: readonly string[] }> = [
          ...redirInTokens.map((tok) => ({ tok, readBases: effBases })),
          ...(isPatch ? fl.filter(([f]) => f === '-i' || f === '--input').map(([, tok]) => ({ tok, readBases: patchReadBasesForArgs })) : []),
          ...pos.map((tok) => ({ tok, readBases: patchReadBasesForArgs })),
        ];
        for (const { tok, readBases } of patchFileEntries) {
          if (tok.posix === '' && tok.raw === '') continue;
          let expandedFiles: string[];
          try {
            expandedFiles = expandDirTokenRawCandidates(tok, prevCwds, effBases, env, dirStack);
          } catch (err) {
            pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
            continue;
          }
          for (const f of expandedFiles) {
            if (!f || f === '-') continue;
            if (isWindowsDevicePath(f, f)) {
              pushWarning(
                warnings,
                'test-first: warning (REQ-HRN-071): skipped Windows device patch path without reading it. Pass a regular repository patch file and run `npm run check` to verify.',
              );
              continue;
            }
            const resolvedFileSet = new Set<string>();
            let skipFile = false;
            try {
              if (readBases.some((b) => matchCredentialPath(f, env, b) !== null)) {
                pushWarning(
                  warnings,
                  'test-first: warning (REQ-HRN-071): skipped credential-matched patch path without reading it (REQ-SEC-164). Pass a non-credential patch file and run `npm run check` to verify.',
                );
                continue;
              }
              for (const b of readBases) {
                const resolvedFile = resolvePathSymlinkAware(f, b, { followFinalSymlink: false });
                if (resolvedFile !== '') resolvedFileSet.add(toOsPath(resolvedFile));
              }
            } catch {
              pushWarning(
                warnings,
                'test-first: warning (REQ-HRN-071): skipped patch path after symlink resolution exceeded the safety limit (REQ-SEC-164). Pass a regular repository patch file and run `npm run check` to verify.',
              );
              skipFile = true;
            }
            if (skipFile) continue;
            const candidateFiles = [...resolvedFileSet];
            for (const file of candidateFiles) {
              if (isWindowsDevicePath(f, file)) {
                pushWarning(
                  warnings,
                  'test-first: warning (REQ-HRN-071): skipped Windows device patch path without reading it. Pass a regular repository patch file and run `npm run check` to verify.',
                );
                continue;
              }
              if (canReadPatch) {
                if ((candidateFiles.length > 1 || expandedFiles.length > 1) && isEnoentPath(file)) continue;
                if (!canReadPatch(file)) {
                  pushWarning(
                    warnings,
                    'test-first: warning (REQ-HRN-071): skipped disallowed patch path without reading it. Pass an allowed regular patch file and run `npm run check` to verify.',
                  );
                  continue;
                }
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
                if (strip === null && (pts[0] === 'a' || pts[0] === 'b') && pts.length > 1) paths.push(pts.slice(1).join('/'));
                paths.push(strip !== null && pts.length > strip ? pts.slice(strip).join('/') : p);
              }
            }
          }
        }
        found = firstSourceAcrossBases(paths, applyBases, patternName, warnings);
      }
    } else if (activeCmds.has('git checkout') || activeCmds.has('git restore')) {
      const isCheckout = activeCmds.has('git checkout');
      let fl: Array<[string, ShellToken]>;
      let pos: ShellToken[];
      try {
        [fl, pos] = parseTokenFlags(rest, '-s --source --conflict -t --track --pathspec-from-file');
      } catch (err) {
        pushWarning(warnings, classifyDirResolutionWarning(err, 'write'));
        continue;
      }
      const hasF = (s: string, l: string): boolean => fl.some(([f]) => f === l || (!f.startsWith('--') && f.includes(s)));
      const ok = isCheckout ? !fl.some(([f]) => f === '-b' || f === '-B' || f === '--orphan') : !hasF('S', '--staged') || hasF('W', '--worktree');
      if (ok) {
        found = firstSourceAcrossBases(expandWriteTokens(pos, prevCwds, effBases), effBases, isCheckout ? 'git checkout' : 'git restore', warnings);
      }
    } else if (separator !== '|' && separator !== '|&') {
      if (activeCmds.has('export') || activeCmds.has('typeset') || activeCmds.has('declare') || activeCmds.has('local')) {
        for (const tok of rest) {
          if (tok.posix.startsWith('CDPATH=')) shellCdPath = pickDirToken(tok).slice('CDPATH='.length);
        }
      } else if (activeCmds.has('unset')) {
        for (const tok of rest) {
          if (tok.posix === 'CDPATH') shellCdPath = '';
        }
      } else if (activeCmds.has('popd') || activeCmds.has('pop-location')) {
        try {
          const popTransition = resolvePopdTransition(activeCmds.has('popd') ? rest : [], dirStack.length);
          if (popTransition.kind === 'pop-and-set') {
            const popped = dirStack.pop();
            if (popped !== undefined) {
              prevCwds = currentCwds;
              currentCwds = popped;
            }
          } else if (popTransition.kind === 'remove-stack-index' && popTransition.stackIndex !== undefined) {
            dirStack.splice(popTransition.stackIndex, 1);
          }
        } catch (err) {
          pushWarning(warnings, classifyDirResolutionWarning(err, 'dir'));
          if (separator === '&&') skipAndChain = true;
        }
      } else {
        try {
          const transition = resolveCdTransition(cmdLowers, rest, effBases, prevCwds, env, activeCdPath, dirStack);
          if (transition.kind === 'swap-prev') {
            if (prevCwds.length > 0) {
              const next = prevCwds;
              prevCwds = currentCwds;
              currentCwds = next;
            }
          } else if (transition.kind === 'swap-top') {
            const top = dirStack.pop();
            if (top !== undefined) {
              dirStack.push(currentCwds);
              prevCwds = currentCwds;
              currentCwds = top;
            }
          } else if (transition.kind === 'rotate-stack' && transition.rotateIndex !== undefined) {
            const dirs = [currentCwds, ...[...dirStack].reverse()];
            const r = transition.rotateIndex;
            if (r > 0 && r < dirs.length) {
              const rotated = [...dirs.slice(r), ...dirs.slice(0, r)];
              prevCwds = currentCwds;
              currentCwds = rotated[0];
              dirStack.length = 0;
              dirStack.push(...rotated.slice(1).reverse());
            }
          } else if (transition.kind === 'rotate-stack-only' && transition.rotateIndex !== undefined) {
            if (dirStack.length > 1) {
              const stackTopFirst = [...dirStack].reverse();
              const r = transition.rotateIndex % stackTopFirst.length;
              if (r > 0) {
                const rotated = [...stackTopFirst.slice(r), ...stackTopFirst.slice(0, r)];
                dirStack.length = 0;
                dirStack.push(...rotated.reverse());
              }
            }
          } else if (transition.kind === 'push-stack-only' && transition.nextCwds !== undefined) {
            dirStack.push(transition.nextCwds);
          } else if (transition.kind === 'push-and-set' && transition.nextCwds !== undefined) {
            dirStack.push(currentCwds);
            prevCwds = currentCwds;
            currentCwds = transition.nextCwds;
          } else if (transition.kind === 'set' && transition.nextCwds !== undefined) {
            prevCwds = currentCwds;
            currentCwds = transition.nextCwds;
          }
        } catch (err) {
          pushWarning(warnings, classifyDirResolutionWarning(err, 'dir'));
          if (separator === '&&') skipAndChain = true;
        }
      }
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
          : firstSource([rawArg], base, toolName, warnings)
        : null;
    if (target === null) return { exitCode: 0, stdout: '', stderr: formatDiagnostics(warnings) };
    const { relPath, workspace, pattern: toolLabel, root } = target;
    // A write into another repository than the session's is left alone, so its .git stays untouched (D65ce-071).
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
