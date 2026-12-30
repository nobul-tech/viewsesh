// Shell command tokenization, wrapper unwrapping, cd tracking, compound/hazard
// rejection, strict --help parsing, and repository scope resolution
// (RFC-0042 REQ-HOK-600; D40ff-008, D65ce-071, D8326-015).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { cleanGitEnv } from '../agy-hook.ts';

export const MAX_COMMAND_BYTES = 65_536; // 64 KiB
export const TARGET_REPO = 'nobul-tech/viewsesh';

export interface ShellToken {
  value: string;
  hadQuotes: boolean;
  hasVar: boolean;
  /** True when an unquoted `=` appears after a valid shell identifier prefix (e.g. `FOO=bar` or `FOO="bar"`). */
  isAssignment: boolean;
  assignmentName?: string;
  assignmentValue?: string;
}

export interface ShellSegment {
  tokens: ShellToken[];
  hasRedirection: boolean;
}

export interface TokenizedCommand {
  segments: ShellSegment[];
  operators: string[];
  unbalancedQuote: boolean;
  hasRedirection: boolean;
  hasSubshell: boolean;
  hasProcessSubstitution: boolean;
}

export type ParsedGhShellResult =
  | { kind: 'passthrough' }
  | {
      kind: 'deny';
      operation: 'create' | 'edit';
      repoScope: 'viewsesh' | 'ambiguous';
      ruleId: string;
      reason: string;
    }
  | {
      kind: 'intercept';
      operation: 'create' | 'edit';
      repoScope: 'viewsesh';
      effectiveCwd: string;
      subcommandTokens: ShellToken[];
      positionalUrlSlugs: string[];
    };

const VALUE_TAKING_LONG_FLAGS: ReadonlySet<string> = new Set([
  '--repo',
  '--title',
  '--body',
  '--body-file',
  '--label',
  '--add-label',
  '--remove-label',
  '--milestone',
  '--type',
  '--assignee',
  '--add-assignee',
  '--remove-assignee',
  '--project',
  '--add-project',
  '--remove-project',
  '--template',
  '--recover',
  '--attach',
  '--blocked-by',
  '--blocking',
  '--parent',
  '--add-blocked-by',
  '--remove-blocked-by',
  '--add-blocking',
  '--remove-blocking',
  '--add-sub-issue',
  '--remove-sub-issue',
]);

const VALUE_TAKING_SHORT_FLAGS: ReadonlySet<string> = new Set(['R', 't', 'b', 'F', 'l', 'm', 'a', 'p', 'T']);

const ENV_VALUE_FLAGS: ReadonlySet<string> = new Set(['-u', '--unset', '-C', '--chdir', '-S', '--split-string', '-P']);
const ENV_BOOL_FLAGS: ReadonlySet<string> = new Set(['-i', '-0', '--null', '--ignore-environment', '-']);

const ISSUE_URL_RE = /^https?:\/\/github\.com\/([^/\s]+)\/([^/\s]+)\/issues\/([1-9]\d*)(?:[/?#].*)?$/i;
const VAR_REF_RE = /\$(?:[A-Za-z_][A-Za-z0-9_:]*|\{[^}]*\})/;

function baseCommandName(raw: string): string {
  const parts = raw.split(/[\\/]/);
  return parts[parts.length - 1] ?? '';
}

function isGhExecutable(raw: string): boolean {
  return /^gh(?:\.exe)?$/i.test(baseCommandName(raw));
}

function isCdExecutable(raw: string): boolean {
  return /^(?:cd|chdir|set-location|sl)$/i.test(baseCommandName(raw));
}

function makeDenyReason(defect: string): string {
  return (
    `issue-preflight (REQ-HOK-600): ${defect}. ` +
    'Owner: author. Fix: run a single gh issue command with --body-file <body-file> (or literal cd <dir> && gh issue ...) targeting one explicit repository. ' +
    'Retest: npm run check:issue.'
  );
}

/**
 * Quote-aware non-executing shell tokenizer (REQ-HOK-600).
 * Tracks control operators, redirections, subshells, process substitution,
 * variable references outside single quotes, and unbalanced quotes.
 */
export function tokenizeShellCommand(cmd: string): TokenizedCommand {
  const segments: ShellSegment[] = [{ tokens: [], hasRedirection: false }];
  const operators: string[] = [];

  let unbalancedQuote = false;
  let hasRedirection = false;
  let hasSubshell = false;
  let hasProcessSubstitution = false;

  let cur = '';
  let hasTok = false;
  let hadQuotes = false;
  let tokHasVar = false;
  let assignName: string | undefined;
  let assignPrefixDone = false;
  let quote: '' | "'" | '"' = '';

  const flushToken = (): void => {
    if (!hasTok) return;
    const tok: ShellToken = {
      value: cur,
      hadQuotes,
      hasVar: tokHasVar,
      isAssignment: assignName !== undefined,
      ...(assignName !== undefined ? { assignmentName: assignName, assignmentValue: cur.slice(assignName.length + 1) } : {}),
    };
    segments[segments.length - 1].tokens.push(tok);
    cur = '';
    hasTok = false;
    hadQuotes = false;
    tokHasVar = false;
    assignName = undefined;
    assignPrefixDone = false;
  };

  const pushOperator = (op: string): void => {
    flushToken();
    operators.push(op);
    segments.push({ tokens: [], hasRedirection: false });
  };

  const markVarIfPresent = (idx: number): void => {
    if (cmd[idx] !== '$') return;
    const next = cmd[idx + 1] ?? '';
    if (next === '(') {
      hasSubshell = true;
      return;
    }
    if (/[A-Za-z_{]/.test(next)) {
      tokHasVar = true;
    }
  };

  for (let i = 0; i < cmd.length; ) {
    const c = cmd[i];
    const next = cmd[i + 1] ?? '';

    if (quote === "'") {
      if (c === "'") {
        quote = '';
        i += 1;
      } else {
        cur += c;
        i += 1;
      }
      continue;
    }

    if (quote === '"') {
      if (c === '"') {
        quote = '';
        i += 1;
      } else if (c === '\\' && i + 1 < cmd.length) {
        // Preserve leading Windows extended/device namespace `\\?\` or `\\.\`.
        const isWinNsStart = next === '\\' && cur === '' && (cmd[i + 2] === '?' || cmd[i + 2] === '.') && cmd[i + 3] === '\\';
        if (!isWinNsStart && (next === '"' || next === '\\' || next === '$' || next === '`')) {
          cur += next;
          i += 2;
        } else {
          cur += c;
          i += 1;
        }
      } else if (c === '`') {
        hasSubshell = true;
        cur += c;
        i += 1;
      } else if (c === '$') {
        markVarIfPresent(i);
        cur += c;
        i += 1;
      } else {
        cur += c;
        i += 1;
      }
      continue;
    }

    // Unquoted mode
    if (c === "'" || c === '"') {
      hasTok = true;
      hadQuotes = true;
      assignPrefixDone = true;
      quote = c;
      i += 1;
      continue;
    }

    if (c === ' ' || c === '\t' || c === '\r') {
      flushToken();
      i += 1;
      continue;
    }

    if (c === '\n') {
      pushOperator('\n');
      i += 1;
      continue;
    }

    if (c === '#' && !hasTok) {
      const nl = cmd.indexOf('\n', i + 1);
      i = nl === -1 ? cmd.length : nl;
      continue;
    }

    // Process substitution: <(...) or >(...)
    if ((c === '<' || c === '>') && next === '(') {
      hasProcessSubstitution = true;
      flushToken();
      cur += c + next;
      hasTok = true;
      i += 2;
      continue;
    }

    // Subshell grouping: ( or ) or `
    if (c === '(' || c === ')') {
      hasSubshell = true;
      flushToken();
      i += 1;
      continue;
    }
    if (c === '`') {
      hasSubshell = true;
      hasTok = true;
      cur += c;
      i += 1;
      continue;
    }

    // Control operators: &&, ||, |&, ;, |, & (not &>)
    if (c === '&' && next === '&') {
      pushOperator('&&');
      i += 2;
      continue;
    }
    if (c === '|' && next === '|') {
      pushOperator('||');
      i += 2;
      continue;
    }
    if (c === '|' && next === '&') {
      pushOperator('|&');
      i += 2;
      continue;
    }
    if (c === ';' || c === '|') {
      pushOperator(c);
      i += 1;
      continue;
    }
    if (c === '&' && next !== '>') {
      pushOperator('&');
      i += 1;
      continue;
    }

    // Output/input redirections: >, >>, >|, &>, &>>, fd>, <, <<
    if (c === '>' || (c === '&' && next === '>') || (!hasTok && c >= '0' && c <= '9' && next === '>')) {
      hasRedirection = true;
      segments[segments.length - 1].hasRedirection = true;
      flushToken();
      i += c === '>' ? 1 : 2;
      if (cmd[i] === '>' || cmd[i] === '|' || cmd[i] === '&') i += 1;
      continue;
    }
    if (c === '<') {
      hasRedirection = true;
      segments[segments.length - 1].hasRedirection = true;
      flushToken();
      i += next === '<' || next === '&' ? 2 : 1;
      continue;
    }

    // Backslash escape outside quotes
    if (c === '\\' && i + 1 < cmd.length && /[\s"'\\|&;<>()$`#]/.test(next)) {
      const isWinNsStart = next === '\\' && cur === '' && (cmd[i + 2] === '?' || cmd[i + 2] === '.') && cmd[i + 3] === '\\';
      if (!isWinNsStart) {
        hasTok = true;
        assignPrefixDone = true;
        cur += next;
        i += 2;
        continue;
      }
    }

    if (c === '$') {
      markVarIfPresent(i);
    }

    if (c === '=' && !assignPrefixDone && /^[A-Za-z_][A-Za-z0-9_]*$/.test(cur)) {
      assignName = cur;
      assignPrefixDone = true;
    }

    hasTok = true;
    cur += c;
    i += 1;
  }

  if (quote !== '') {
    unbalancedQuote = true;
  }
  flushToken();

  // Drop trailing empty segment caused by trailing newline/semicolon only if no operator was meaningful?
  // Keep empty segments after explicit operators like `;` so `gh ...;` is still seen as compound.
  while (segments.length > 1 && segments[segments.length - 1].tokens.length === 0 && operators[operators.length - 1] === '\n') {
    segments.pop();
    operators.pop();
  }
  while (segments.length > 1 && segments[0].tokens.length === 0 && operators[0] === '\n') {
    segments.shift();
    operators.shift();
  }

  return { segments, operators, unbalancedQuote, hasRedirection, hasSubshell, hasProcessSubstitution };
}

interface UnwrappedSegment {
  program: string;
  args: ShellToken[];
  inlineEnv: Map<string, { value: string; hasVar: boolean }>;
  isQueryOnly: boolean;
}

function unwrapSegment(tokens: readonly ShellToken[]): UnwrappedSegment {
  const inlineEnv = new Map<string, { value: string; hasVar: boolean }>();
  let idx = 0;

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (tok.isAssignment && tok.assignmentName !== undefined) {
      inlineEnv.set(tok.assignmentName, { value: tok.assignmentValue ?? '', hasVar: tok.hasVar });
      idx += 1;
      continue;
    }

    const base = baseCommandName(tok.value).toLowerCase();
    if (base === 'env') {
      idx += 1;
      while (idx < tokens.length) {
        const arg = tokens[idx];
        if (arg.value === '--') {
          idx += 1;
          break;
        }
        if (arg.isAssignment && arg.assignmentName !== undefined) {
          inlineEnv.set(arg.assignmentName, { value: arg.assignmentValue ?? '', hasVar: arg.hasVar });
          idx += 1;
          continue;
        }
        if (ENV_BOOL_FLAGS.has(arg.value)) {
          idx += 1;
          continue;
        }
        if (ENV_VALUE_FLAGS.has(arg.value)) {
          idx += 2;
          continue;
        }
        if (arg.value.startsWith('--unset=') || arg.value.startsWith('--chdir=') || arg.value.startsWith('--split-string=')) {
          idx += 1;
          continue;
        }
        break;
      }
      continue;
    }

    if (base === 'command') {
      idx += 1;
      let queryOnly = false;
      while (idx < tokens.length && tokens[idx].value.startsWith('-')) {
        const f = tokens[idx].value;
        idx += 1;
        if (f === '--') break;
        if (f === '-v' || f === '-V') queryOnly = true;
      }
      if (queryOnly) {
        return { program: '', args: [], inlineEnv, isQueryOnly: true };
      }
      continue;
    }

    if (base === 'exec') {
      idx += 1;
      while (idx < tokens.length && tokens[idx].value.startsWith('-')) {
        const f = tokens[idx].value;
        idx += 1;
        if (f === '--') break;
        if (f === '-a') idx += 1;
      }
      continue;
    }

    break;
  }

  if (idx >= tokens.length) {
    return { program: '', args: [], inlineEnv, isQueryOnly: false };
  }
  return {
    program: tokens[idx].value,
    args: tokens.slice(idx + 1),
    inlineEnv,
    isQueryOnly: false,
  };
}

interface ParsedGhInvocation {
  operation: 'create' | 'edit';
  subcommandTokens: ShellToken[];
  preRepoTokens: Array<{ value: string; hasVar: boolean; missing: boolean }>;
  isTopLevelHelp: boolean;
}

function inspectGhSegment(unwrapped: UnwrappedSegment): ParsedGhInvocation | null {
  if (unwrapped.isQueryOnly || !isGhExecutable(unwrapped.program)) return null;
  const args = unwrapped.args;
  const preRepoTokens: Array<{ value: string; hasVar: boolean; missing: boolean }> = [];

  let i = 0;
  // Parse global flags before `issue`.
  while (i < args.length) {
    const t = args[i];
    const v = t.value;
    if (v === '--help' || v === '-h' || v === '--help=true' || v === '-h=true') {
      return { operation: 'create', subcommandTokens: [], preRepoTokens, isTopLevelHelp: true };
    }
    if (v === '-R' || v === '--repo') {
      const next = args[i + 1];
      if (next === undefined) {
        preRepoTokens.push({ value: '', hasVar: false, missing: true });
        i += 1;
      } else {
        preRepoTokens.push({ value: next.value, hasVar: next.hasVar, missing: false });
        i += 2;
      }
      continue;
    }
    if (v.startsWith('--repo=')) {
      preRepoTokens.push({ value: v.slice('--repo='.length), hasVar: t.hasVar, missing: false });
      i += 1;
      continue;
    }
    if (v.startsWith('-R') && v.length > 2) {
      preRepoTokens.push({ value: v.slice(2), hasVar: t.hasVar, missing: false });
      i += 1;
      continue;
    }
    if (v.startsWith('-')) {
      i += 1;
      continue;
    }
    break;
  }

  if (i >= args.length || args[i].value !== 'issue') return null;
  i += 1;

  // Parse flags between `issue` and `create|new|edit`.
  while (i < args.length) {
    const t = args[i];
    const v = t.value;
    if (v === '--help' || v === '-h' || v === '--help=true' || v === '-h=true') {
      return { operation: 'create', subcommandTokens: [], preRepoTokens, isTopLevelHelp: true };
    }
    if (v === '-R' || v === '--repo') {
      const next = args[i + 1];
      if (next === undefined) {
        preRepoTokens.push({ value: '', hasVar: false, missing: true });
        i += 1;
      } else {
        preRepoTokens.push({ value: next.value, hasVar: next.hasVar, missing: false });
        i += 2;
      }
      continue;
    }
    if (v.startsWith('--repo=')) {
      preRepoTokens.push({ value: v.slice('--repo='.length), hasVar: t.hasVar, missing: false });
      i += 1;
      continue;
    }
    if (v.startsWith('-R') && v.length > 2) {
      preRepoTokens.push({ value: v.slice(2), hasVar: t.hasVar, missing: false });
      i += 1;
      continue;
    }
    if (v.startsWith('-')) {
      i += 1;
      continue;
    }
    break;
  }

  if (i >= args.length) return null;
  const sub = args[i].value;
  if (sub !== 'create' && sub !== 'new' && sub !== 'edit') return null;
  const operation: 'create' | 'edit' = sub === 'edit' ? 'edit' : 'create';
  return {
    operation,
    subcommandTokens: args.slice(i + 1),
    preRepoTokens,
    isTopLevelHelp: false,
  };
}

interface SubcommandScan {
  hasValidHelpFlag: boolean;
  repoTokens: Array<{ value: string; hasVar: boolean; missing: boolean }>;
  positionalTokens: ShellToken[];
}

/**
 * Scans subcommand tokens before `--` to detect:
 * - strict `--help`/`-h` (bare or `=true`, never as a flag value and never after `--`);
 * - all `-R`/`--repo` occurrences;
 * - all positional arguments (for GitHub issue URL repo checks).
 */
function scanSubcommandMeta(tokens: readonly ShellToken[]): SubcommandScan {
  let hasValidHelpFlag = false;
  const repoTokens: Array<{ value: string; hasVar: boolean; missing: boolean }> = [];
  const positionalTokens: ShellToken[] = [];
  let afterDoubleDash = false;

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const v = t.value;

    if (afterDoubleDash) {
      positionalTokens.push(t);
      continue;
    }

    if (v === '--') {
      afterDoubleDash = true;
      continue;
    }

    if (v === '--help' || v === '-h' || v === '--help=true' || v === '-h=true') {
      hasValidHelpFlag = true;
      continue;
    }
    if (v === '--help=false' || v === '-h=false') {
      continue;
    }

    if (v === '-R' || v === '--repo') {
      const next = tokens[i + 1];
      if (next === undefined) {
        repoTokens.push({ value: '', hasVar: false, missing: true });
      } else {
        repoTokens.push({ value: next.value, hasVar: next.hasVar, missing: false });
        i += 1;
      }
      continue;
    }
    if (v.startsWith('--repo=')) {
      repoTokens.push({ value: v.slice('--repo='.length), hasVar: t.hasVar, missing: false });
      continue;
    }
    if (v.startsWith('-R') && v.length > 2) {
      repoTokens.push({ value: v.slice(2), hasVar: t.hasVar, missing: false });
      continue;
    }

    if (v.startsWith('--')) {
      const eq = v.indexOf('=');
      if (eq === -1 && VALUE_TAKING_LONG_FLAGS.has(v)) {
        i += 1; // Consume option value so e.g. `--title --help` is NOT parsed as `--help`.
      }
      continue;
    }

    if (v.startsWith('-') && v.length >= 2) {
      const shortChar = v[1];
      if (VALUE_TAKING_SHORT_FLAGS.has(shortChar)) {
        if (v.length === 2 && !t.hadQuotes) {
          i += 1; // Consume separate short-option value (e.g. `-t -h`).
        }
      }
      continue;
    }

    positionalTokens.push(t);
  }

  return { hasValidHelpFlag, repoTokens, positionalTokens };
}

export function normalizeRepoSpec(raw: string): { ok: true; slug: string } | { ok: false } {
  const trimmed = raw.trim();
  if (trimmed === '' || VAR_REF_RE.test(trimmed)) return { ok: false };

  const ghUrl = /^(?:https?:\/\/|ssh:\/\/git@)?github\.com[:/]([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/i.exec(trimmed);
  if (ghUrl !== null) {
    return { ok: true, slug: `${ghUrl[1]}/${ghUrl[2]}`.toLowerCase() };
  }

  const ghSsh = /^git@github\.com:([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/i.exec(trimmed);
  if (ghSsh !== null) {
    return { ok: true, slug: `${ghSsh[1]}/${ghSsh[2]}`.toLowerCase() };
  }

  const shortSlug = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?$/.exec(trimmed);
  if (shortSlug !== null) {
    return { ok: true, slug: `${shortSlug[1]}/${shortSlug[2]}`.toLowerCase() };
  }

  // Other git hosts (e.g. GHE or GitLab) are verified foreign targets.
  const otherHost = /^(?:https?:\/\/|ssh:\/\/git@)([^/\s]+)\/([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/i.exec(trimmed);
  if (otherHost !== null) {
    return { ok: true, slug: `${otherHost[1]}/${otherHost[2]}/${otherHost[3]}`.toLowerCase() };
  }

  const otherSsh = /^git@([^:\s]+):([^/\s]+)\/([^/\s#?]+?)(?:\.git)?\/?$/i.exec(trimmed);
  if (otherSsh !== null) {
    return { ok: true, slug: `${otherSsh[1]}/${otherSsh[2]}/${otherSsh[3]}`.toLowerCase() };
  }

  return { ok: false };
}

function resolveOriginSlugFromCwd(cwd: string, env: Readonly<Record<string, string | undefined>>): { ok: true; slug: string } | { ok: false } {
  if (!cwd || !fs.existsSync(cwd)) return { ok: false };
  const gitEnv = cleanGitEnv(env as NodeJS.ProcessEnv);
  const commonRes = spawnSync('git', ['-C', cwd, 'rev-parse', '--git-common-dir'], { env: gitEnv, encoding: 'utf8' });
  if (commonRes.error || commonRes.status !== 0 || commonRes.stdout.trim() === '') return { ok: false };

  const originRes = spawnSync('git', ['-C', cwd, 'remote', 'get-url', 'origin'], { env: gitEnv, encoding: 'utf8' });
  if (originRes.error || originRes.status !== 0) return { ok: false };
  return normalizeRepoSpec(originRes.stdout.trim());
}

interface ParsedCdSegment {
  ok: boolean;
  targetDir?: string;
  hasVar: boolean;
}

function parseCdSegment(seg: ShellSegment): ParsedCdSegment {
  if (seg.hasRedirection) return { ok: false, hasVar: false };
  const unwrapped = unwrapSegment(seg.tokens);
  if (unwrapped.isQueryOnly || !isCdExecutable(unwrapped.program)) return { ok: false, hasVar: false };

  const args = unwrapped.args;
  let i = 0;
  while (i < args.length) {
    const v = args[i].value;
    if (v === '--') {
      i += 1;
      break;
    }
    if (/^-(?:path|literalpath|l|p)$/i.test(v)) {
      i += 1;
      continue;
    }
    break;
  }

  const remaining = args.slice(i);
  if (remaining.length !== 1) {
    // Bare `cd` (to $HOME) or extra arguments cannot be resolved statically.
    return { ok: true, hasVar: true };
  }
  const dirTok = remaining[0];
  if (dirTok.hasVar || dirTok.value === '-' || dirTok.value.startsWith('~') || VAR_REF_RE.test(dirTok.value)) {
    return { ok: true, hasVar: true };
  }
  return { ok: true, targetDir: dirTok.value, hasVar: false };
}

/**
 * Parses and validates shell command structure, wrappers, `cd` tracking,
 * `--help` strictness, and repository scope (REQ-HOK-600).
 */
export function parseGhIssueShellCommand(command: string, cwd: string, env: Readonly<Record<string, string | undefined>>): ParsedGhShellResult {
  const cmdBytes = Buffer.byteLength(command, 'utf8');
  if (cmdBytes > MAX_COMMAND_BYTES) {
    if (!/\bgh(?:\.exe)?\b/i.test(command)) return { kind: 'passthrough' };
    const op: 'create' | 'edit' = /\bissue\s+edit\b/i.test(command.slice(0, 2048)) ? 'edit' : 'create';
    return {
      kind: 'deny',
      operation: op,
      repoScope: 'ambiguous',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason(`command length (${cmdBytes} bytes) exceeds the ${MAX_COMMAND_BYTES}-byte limit; move issue body text into --body-file`),
    };
  }

  if (command.trim() === '') return { kind: 'passthrough' };

  const tokenized = tokenizeShellCommand(command);

  // Locate any segment targeting `gh issue create|new|edit` (or `gh --help` / `gh issue --help`).
  let ghIndex = -1;
  let ghParsed: ParsedGhInvocation | null = null;
  let ghUnwrapped: UnwrappedSegment | null = null;
  let ghMutationCount = 0;

  for (let i = 0; i < tokenized.segments.length; i += 1) {
    const seg = tokenized.segments[i];
    if (seg.tokens.length === 0) continue;
    const unwrapped = unwrapSegment(seg.tokens);
    const inspected = inspectGhSegment(unwrapped);
    if (inspected !== null) {
      if (inspected.isTopLevelHelp) {
        if (
          tokenized.segments.length === 1 &&
          !tokenized.unbalancedQuote &&
          !tokenized.hasRedirection &&
          !tokenized.hasSubshell &&
          !tokenized.hasProcessSubstitution
        ) {
          return { kind: 'passthrough' };
        }
        continue;
      }
      ghMutationCount += 1;
      if (ghIndex === -1) {
        ghIndex = i;
        ghParsed = inspected;
        ghUnwrapped = unwrapped;
      }
    }
  }

  if (ghParsed === null || ghUnwrapped === null) {
    return { kind: 'passthrough' };
  }

  const operation = ghParsed.operation;

  // Check unbalanced quotes, process substitution, subshells, and redirections.
  if (tokenized.unbalancedQuote) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('command contains unbalanced quotes'),
    };
  }
  if (tokenized.hasProcessSubstitution) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('process substitution (<(...) or >(...)) is not allowed with gh issue commands'),
    };
  }
  if (tokenized.hasSubshell) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('subshell expansion ($(...), backticks, or (...)) is not allowed with gh issue commands'),
    };
  }
  if (tokenized.hasRedirection) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('shell I/O redirection is not allowed with gh issue commands'),
    };
  }

  // Compound command check: allow strictly single `gh issue ...` or `cd <dir> && gh issue ...`.
  let effectiveCwd = cwd;
  let cdHasVar = false;

  if (tokenized.segments.length === 1) {
    // Single command OK.
  } else if (tokenized.segments.length === 2 && ghMutationCount === 1 && ghIndex === 1 && tokenized.operators[0] === '&&') {
    const cdCheck = parseCdSegment(tokenized.segments[0]);
    if (!cdCheck.ok) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'viewsesh',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('compound shell chain combining gh issue with a non-cd command is not allowed'),
      };
    }
    if (cdCheck.hasVar) {
      cdHasVar = true;
    } else if (cdCheck.targetDir !== undefined) {
      effectiveCwd = path.resolve(cwd, cdCheck.targetDir);
    }
  } else {
    return {
      kind: 'deny',
      operation,
      repoScope: 'viewsesh',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('compound shell chain or pipeline with gh issue is not allowed'),
    };
  }

  // Scan subcommand tokens for strict --help/-h, all -R/--repo flags, and positional URLs.
  const meta = scanSubcommandMeta(ghParsed.subcommandTokens);
  if (meta.hasValidHelpFlag) {
    return { kind: 'passthrough' };
  }

  // Repository scope resolution & conflict checks (D65ce-071, D8326-015).
  const allRepoFlags = [...ghParsed.preRepoTokens, ...meta.repoTokens];
  const repoFlagSlugs = new Set<string>();
  for (const rf of allRepoFlags) {
    if (rf.missing || rf.hasVar) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('ambiguous or variable-expanded -R/--repo target (D8326-015)'),
      };
    }
    const norm = normalizeRepoSpec(rf.value);
    if (!norm.ok) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('invalid or ambiguous -R/--repo target (D8326-015)'),
      };
    }
    repoFlagSlugs.add(norm.slug);
  }

  if (repoFlagSlugs.size > 1) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'ambiguous',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('repeated conflicting -R/--repo flags (D8326-015)'),
    };
  }

  // Inline GH_REPO takes precedence over inherited env.GH_REPO.
  let ghRepoSlug: string | null = null;
  const inlineGhRepo = ghUnwrapped.inlineEnv.get('GH_REPO');
  if (inlineGhRepo !== undefined) {
    if (inlineGhRepo.hasVar) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('variable-expanded inline GH_REPO target (D8326-015)'),
      };
    }
    if (inlineGhRepo.value.trim() !== '') {
      const norm = normalizeRepoSpec(inlineGhRepo.value);
      if (!norm.ok) {
        return {
          kind: 'deny',
          operation,
          repoScope: 'ambiguous',
          ruleId: 'REQ-HOK-600',
          reason: makeDenyReason('invalid or ambiguous inline GH_REPO target (D8326-015)'),
        };
      }
      ghRepoSlug = norm.slug;
    }
  } else if (typeof env.GH_REPO === 'string' && env.GH_REPO.trim() !== '') {
    const norm = normalizeRepoSpec(env.GH_REPO);
    if (!norm.ok) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('invalid or ambiguous inherited GH_REPO target (D8326-015)'),
      };
    }
    ghRepoSlug = norm.slug;
  }

  // Inspect all positional GitHub issue URLs.
  const urlSlugs = new Set<string>();
  for (const pos of meta.positionalTokens) {
    if (/^https?:\/\//i.test(pos.value)) {
      if (pos.hasVar || VAR_REF_RE.test(pos.value)) {
        return {
          kind: 'deny',
          operation,
          repoScope: 'ambiguous',
          ruleId: 'REQ-HOK-600',
          reason: makeDenyReason('variable-expanded positional issue URL target (D8326-015)'),
        };
      }
      const m = ISSUE_URL_RE.exec(pos.value);
      if (m !== null) {
        urlSlugs.add(`${m[1]}/${m[2]}`.toLowerCase());
      }
    }
  }

  // Mixed multi-repo positional URLs whenever any target is viewsesh.
  if (urlSlugs.size > 1 && urlSlugs.has(TARGET_REPO)) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'ambiguous',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('mixed multi-repo positional issue URLs including viewsesh (D8326-015)'),
    };
  }

  const explicitSlug: string | null = repoFlagSlugs.size === 1 ? ([...repoFlagSlugs][0] ?? null) : ghRepoSlug;

  // Conflicting -R/GH_REPO vs positional URL repo.
  if (explicitSlug !== null && urlSlugs.size > 0) {
    for (const uSlug of urlSlugs) {
      if (uSlug !== explicitSlug) {
        return {
          kind: 'deny',
          operation,
          repoScope: 'ambiguous',
          ruleId: 'REQ-HOK-600',
          reason: makeDenyReason('conflicting -R/GH_REPO and positional issue URL repository targets (D8326-015)'),
        };
      }
    }
  }

  // Determine final repository target.
  let resolvedSlug: string | null = null;
  let reliedOnCwd = false;

  if (urlSlugs.size > 0) {
    resolvedSlug = urlSlugs.has(TARGET_REPO) ? TARGET_REPO : ([...urlSlugs][0] ?? null);
  } else if (explicitSlug !== null) {
    resolvedSlug = explicitSlug;
  } else {
    reliedOnCwd = true;
    if (cdHasVar) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('variable-expanded cd target prevents static repository resolution (D8326-015)'),
      };
    }
    const cwdRepo = resolveOriginSlugFromCwd(effectiveCwd, env);
    if (!cwdRepo.ok) {
      return {
        kind: 'deny',
        operation,
        repoScope: 'ambiguous',
        ruleId: 'REQ-HOK-600',
        reason: makeDenyReason('could not determine target repository from cwd git origin, -R, GH_REPO, or issue URL (D8326-015)'),
      };
    }
    resolvedSlug = cwdRepo.slug;
  }

  if (resolvedSlug !== TARGET_REPO) {
    // Verified foreign repository: pass through with zero decision scope and zero log write (D65ce-071, D8326-015).
    return { kind: 'passthrough' };
  }

  // Even if -R/URL explicitly named viewsesh, a variable-expanded cd makes relative --body-file resolution ambiguous.
  if (cdHasVar && !reliedOnCwd) {
    return {
      kind: 'deny',
      operation,
      repoScope: 'ambiguous',
      ruleId: 'REQ-HOK-600',
      reason: makeDenyReason('variable-expanded cd target prevents static working directory resolution (D8326-015)'),
    };
  }

  return {
    kind: 'intercept',
    operation,
    repoScope: 'viewsesh',
    effectiveCwd,
    subcommandTokens: ghParsed.subcommandTokens,
    positionalUrlSlugs: [...urlSlugs],
  };
}
