// `attest commit-msg` hook handler (RFC-0007 v1.10 REQ-HRN-108, REQ-HRN-109; #161, #431).
//
// Invoked via `lefthook.yml` (`name: attest`, `run: npm run attest -- commit-msg "{1}"`)
// or directly via `node tools/agent-hooks/src/attest/commit-msg.ts <file>`.
// Executes the seven-step ordered pipeline of RFC-0007 v1.10:
//   Step 1: CLI parsing (--help exit 0; usage / leading-dash <file> exit 2)
//   Step 2: Descriptor-guarded bounded <= 16 MiB regular non-symlink <file> read (exit 3)
//   Step 3: Two pre-scissors read-only views (a) #-stripped & (b) unstripped pre-tail + empty short-circuit
//   Step 4: Union pre-existing Agent-Attestation validation & strict intersection exit-0 acceptance
//   Step 5: Side-effect-free active-harness detection (antigravity -> codex -> opencode -> generic)
//   Step 6: No-marker author identity check (REQ-HRN-021)
//   Step 7: Ordered guards (7a Signed-off-by union, 7b partial-trailer union, 7c active-branch
//           pre-trim raw env validation, 7d multi-marker / harness-conflict REQ-HRN-071 warnings,
//           7e/7f branch adapters & missing-field recovery, 7g trailers.ts validation & exclusive
//           atomic write with Windows rename retry backoff).

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { formatAgyTrailers } from './agy.ts';
import { readFileBounded } from './bounded-read.ts';
import { type AttestIo, processIo } from './cli.ts';
import { formatCodexTrailers } from './codex.ts';
import { formatOpenCodeTrailers, isValidSessionId } from './opencode.ts';
import {
  ATTEST_HARNESS_RE,
  ATTEST_MODEL_RE,
  CANONICAL_HARNESSES,
  CANONICAL_HARNESS_SET,
  failsPrivacyRedaction,
  hasBodyParagraphs,
  hasKey,
  hasUnsafeTrailerChars,
  MAX_FIELD_LEN,
  parseTrailers,
  sanitizeDiagnosticValue,
  type Trailer,
  trimAsciiSpaces,
  validateAgentAttestation,
  validateAssistedBy,
  validateSubagentDistinctness,
} from './trailers.ts';

const SELF = 'attest commit-msg';
const DEFAULT_AGENT_EMAIL = 'info@nobul.tech';
const MAX_COMMIT_MSG_BYTES = 16_777_216; // 16 MiB inclusive
const SCISSORS_RE = /^# -+ >8 -+$/;
const ALLOWED_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const SAFE_GENERIC_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$/;

const VIEWSESH_AGENT_VARS = [
  'VIEWSESH_AGENT_HARNESS',
  'VIEWSESH_AGENT_MODEL',
  'VIEWSESH_AGENT_SESSION',
  'VIEWSESH_AGENT_EFFORT',
  'VIEWSESH_AGENT_MODE',
  'VIEWSESH_AGENT_ENV',
  'VIEWSESH_AGENT_ROLE',
  'VIEWSESH_AGENT_AGENT',
] as const;

const NO_ECHO_ENV_VARS: ReadonlySet<string> = new Set(['OPENCODE_SESSION_ID', 'VIEWSESH_AGENT_SESSION']);
const SUBAGENT_COLLISION_RE = /REQ-HRN-108: Agent-Attestation role=subagent agent=\S+ collides with Agent-Session\b/;
const WIN_RETRY_CODES: ReadonlySet<string> = new Set(['EPERM', 'EACCES', 'EBUSY']);
const WIN_RETRY_DELAYS_MS = [25, 50, 75, 100, 150] as const; // 5 retries, 400 ms <= 500 ms
const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

export const COMMIT_MSG_USAGE = `Usage: attest commit-msg <file> [--agent-email <address>]
       attest commit-msg --help

Appends RFC-0007 agent provenance trailers (Assisted-by, Agent-Session,
Agent-Attestation) to <file> when an agent harness environment is active,
validates pre-existing trailers idempotently on --amend, leaves human commits
untouched, and rejects unattested agent-identity commits (REQ-HRN-021).

Exit codes: 0 clean, 1 validation or missing-field finding, 2 usage error,
3 I/O or git error.`;

function syncSleepMs(ms: number): void {
  Atomics.wait(SLEEP_BUF, 0, 0, ms);
}

function isCiSet(ci: string | undefined): boolean {
  if (ci === undefined) return false;
  const v = trimAsciiSpaces(ci).toLowerCase();
  return v !== '' && v !== '0' && v !== 'false';
}

function trimAsciiOrUndef(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  return trimmed === '' ? undefined : trimmed;
}

/** Present when non-ASCII-space-empty OR containing any raw disallowed control/bidi/`;` char (Step 5). */
function isEnvVarPresent(raw: string | undefined): boolean {
  if (raw === undefined || raw === '') return false;
  if (hasUnsafeTrailerChars(raw)) return true;
  return trimAsciiSpaces(raw) !== '';
}

function pushUnique(list: string[], item: string): void {
  if (!list.includes(item)) list.push(item);
}

/** Validates one last-paragraph trailer block carrying `Agent-Attestation` with collect-all deterministic rule mapping (Step 4). */
function validateExistingTrailerBlock(trailers: Trailer[]): string[] {
  const errors: string[] = [];
  if (trailers.some((t) => hasKey(t, 'Signed-off-by'))) {
    errors.push(
      'REQ-HRN-020: commit carries both Agent-Attestation and Signed-off-by; agents never certify the DCO. Remove Signed-off-by and retry (D40ff-008).',
    );
  }
  for (const t of trailers) {
    if (hasKey(t, 'Agent-Attestation')) {
      const err = validateAgentAttestation(t.value);
      if (err !== undefined) {
        errors.push(
          err.startsWith('REQ-HRN-108')
            ? err
            : `REQ-HRN-018: invalid Agent-Attestation trailer (${err}). Fix the Agent-Attestation trailer and retry (D40ff-008).`,
        );
      }
    } else if (hasKey(t, 'Assisted-by')) {
      const err = validateAssistedBy(t.value);
      if (err !== undefined) {
        errors.push(
          err.startsWith('REQ-HRN-108') ? err : `REQ-HRN-018: invalid Assisted-by trailer (${err}). Fix the Assisted-by trailer and retry (D40ff-008).`,
        );
      }
    } else if (hasKey(t, 'Agent-Session')) {
      if (!hasUnsafeTrailerChars(t.value) && trimAsciiSpaces(t.value) === '') {
        errors.push(
          'REQ-HRN-018 (REQ-HRN-109): Agent-Session trailer has an empty value. Supply the full Agent-Session ID or remove the pre-existing trailers so commit-msg can regenerate them, then retry (D40ff-008).',
        );
      }
    }
  }
  errors.push(...validateSubagentDistinctness(trailers, false));
  return errors;
}

type MessageViews = {
  eol: string;
  emptyOrCommentOnly: boolean;
  contentLines: string[];
  tailLines: string[];
  viewAHasBody: boolean;
  viewATrailers: Trailer[];
  viewBHasBody: boolean;
  viewBTrailers: Trailer[];
  viewBLastParaClean: boolean;
};

/**
 * Builds the two pre-scissors read-only views (RFC-0007 v1.10 Step 3):
 * - View (a): `#`-stripped pre-scissors content (matching Git `cleanup=strip`)
 * - View (b): unstripped pre-tail content (`splitCommitMessage`, matching `cleanup=whitespace`)
 */
function buildMessageViews(raw: string): MessageViews {
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  if (raw === '') {
    return {
      eol,
      emptyOrCommentOnly: true,
      contentLines: [],
      tailLines: [],
      viewAHasBody: false,
      viewATrailers: [],
      viewBHasBody: false,
      viewBTrailers: [],
      viewBLastParaClean: false,
    };
  }
  const allLines = raw.replace(/\r\n/g, '\n').split('\n');
  if (allLines.length > 0 && allLines[allLines.length - 1] === '') allLines.pop();

  const scissorsIdx = allLines.findIndex((l) => SCISSORS_RE.test(l));
  const beforeScissors = scissorsIdx === -1 ? allLines : allLines.slice(0, scissorsIdx);
  const scissorsTail = scissorsIdx === -1 ? [] : allLines.slice(scissorsIdx);

  const viewALines = beforeScissors.filter((l) => !l.startsWith('#'));
  const emptyOrCommentOnly = viewALines.every((l) => l.trim() === '');

  let splitAt = beforeScissors.length;
  for (let i = beforeScissors.length - 1; i >= 0; i -= 1) {
    const line = beforeScissors[i];
    if (line.startsWith('#')) {
      splitAt = i;
    } else if (line.trim() !== '') {
      break;
    }
  }
  const contentLines = beforeScissors.slice(0, splitAt);
  while (contentLines.length > 0 && contentLines[contentLines.length - 1].trim() === '') {
    contentLines.pop();
  }
  const trailingComments = beforeScissors.slice(splitAt);
  const tailLines = [...trailingComments, ...scissorsTail];

  if (emptyOrCommentOnly) {
    return {
      eol,
      emptyOrCommentOnly: true,
      contentLines,
      tailLines,
      viewAHasBody: false,
      viewATrailers: [],
      viewBHasBody: false,
      viewBTrailers: [],
      viewBLastParaClean: false,
    };
  }

  const viewAText = `${viewALines.join('\n')}\n`;
  const viewBText = `${contentLines.join('\n')}\n`;

  let lastParaStart = contentLines.length;
  for (let i = contentLines.length - 1; i >= 0; i -= 1) {
    if (contentLines[i].trim() === '') break;
    lastParaStart = i;
  }
  const lastParaLines = contentLines.slice(lastParaStart);
  const viewBLastParaClean = lastParaLines.length > 0 && lastParaLines.every((l) => !l.startsWith('#'));

  return {
    eol,
    emptyOrCommentOnly: false,
    contentLines,
    tailLines,
    viewAHasBody: hasBodyParagraphs(viewAText),
    viewATrailers: parseTrailers(viewAText),
    viewBHasBody: hasBodyParagraphs(viewBText),
    viewBTrailers: parseTrailers(viewBText),
    viewBLastParaClean,
  };
}

type ActiveBranch = 'antigravity' | 'codex' | 'opencode' | 'generic';

type HarnessDetection = {
  branch: ActiveBranch | undefined;
  activeVar: string;
  primaryGroups: Array<{ group: ActiveBranch; vars: string[] }>;
};

/** Pure, side-effect-free active harness marker detection (RFC-0007 v1.10 Step 5). */
function detectActiveHarness(env: NodeJS.ProcessEnv): HarnessDetection {
  const hasAgy = env.ANTIGRAVITY_AGENT === '1' || (env.ANTIGRAVITY_AGENT !== undefined && hasUnsafeTrailerChars(env.ANTIGRAVITY_AGENT));
  const hasCodex = isEnvVarPresent(env.CODEX_THREAD_ID);
  const hasOpenCode = isEnvVarPresent(env.OPENCODE_SESSION_ID);
  const genericPrimaryVars = (['CLAUDECODE', 'CURSOR_AGENT', 'CURSOR_CLI', 'GROK_AGENT'] as const).filter((k) => isEnvVarPresent(env[k]));
  const hasGenericPrimary = genericPrimaryVars.length > 0;
  const fallbackVar = VIEWSESH_AGENT_VARS.find((k) => isEnvVarPresent(env[k]));

  const primaryGroups: Array<{ group: ActiveBranch; vars: string[] }> = [];
  if (hasAgy) primaryGroups.push({ group: 'antigravity', vars: ['ANTIGRAVITY_AGENT'] });
  if (hasCodex) primaryGroups.push({ group: 'codex', vars: ['CODEX_THREAD_ID'] });
  if (hasOpenCode) primaryGroups.push({ group: 'opencode', vars: ['OPENCODE_SESSION_ID'] });
  if (hasGenericPrimary) primaryGroups.push({ group: 'generic', vars: [...genericPrimaryVars] });

  if (hasAgy) return { branch: 'antigravity', activeVar: 'ANTIGRAVITY_AGENT', primaryGroups };
  if (hasCodex) return { branch: 'codex', activeVar: 'CODEX_THREAD_ID', primaryGroups };
  if (hasOpenCode) return { branch: 'opencode', activeVar: 'OPENCODE_SESSION_ID', primaryGroups };
  if (hasGenericPrimary) return { branch: 'generic', activeVar: genericPrimaryVars[0], primaryGroups };
  if (fallbackVar !== undefined) return { branch: 'generic', activeVar: fallbackVar, primaryGroups };
  return { branch: undefined, activeVar: '', primaryGroups };
}

/** Step 7c: active-branch pre-trim raw env-var validation binding to `REQ-HRN-108`'s exact disallowed set. */
function validateActiveBranchRawEnv(branch: ActiveBranch, env: NodeJS.ProcessEnv): string | undefined {
  const keys: string[] = [...VIEWSESH_AGENT_VARS];
  if (branch === 'antigravity') {
    keys.push('ANTIGRAVITY_AGENT', 'ANTIGRAVITY_LS_VERSION', 'ANTIGRAVITY_CONVERSATION_ID');
  } else if (branch === 'codex') {
    keys.push('CODEX_THREAD_ID');
  } else if (branch === 'opencode') {
    keys.push('OPENCODE_SESSION_ID');
  } else {
    keys.push('CLAUDECODE', 'CURSOR_AGENT', 'CURSOR_CLI', 'GROK_AGENT');
  }

  for (const key of keys) {
    const val = env[key];
    if (val !== undefined && val !== '' && hasUnsafeTrailerChars(val)) {
      const detail = NO_ECHO_ENV_VARS.has(key) ? '' : ` (${sanitizeDiagnosticValue(val)})`;
      return `${SELF}: REQ-HRN-108: ${key} contains disallowed control, newline, semicolon, or bidi/invisible characters${detail}. Fix or clear ${key} (POSIX: unset ${key}; PowerShell: Remove-Item Env:${key}) and retry (D40ff-008).`;
    }
  }
  return undefined;
}

/** Formats trailers for Claude Code, Cursor CLI, or generic `VIEWSESH_AGENT_*` environments (Branch 4). */
function formatGenericTrailers(env: NodeJS.ProcessEnv, activeVar: string): { ok: true; trailers: string[] } | { ok: false; error: string } {
  const harness = trimAsciiOrUndef(env.VIEWSESH_AGENT_HARNESS);
  const model = trimAsciiOrUndef(env.VIEWSESH_AGENT_MODEL);
  const session = trimAsciiOrUndef(env.VIEWSESH_AGENT_SESSION);
  const effort = trimAsciiOrUndef(env.VIEWSESH_AGENT_EFFORT);
  const mode = trimAsciiOrUndef(env.VIEWSESH_AGENT_MODE);
  const declaredEnv = trimAsciiOrUndef(env.VIEWSESH_AGENT_ENV)?.toLowerCase();
  const declaredRole = trimAsciiOrUndef(env.VIEWSESH_AGENT_ROLE)?.toLowerCase();
  const agent = trimAsciiOrUndef(env.VIEWSESH_AGENT_AGENT);

  const role = declaredRole ?? 'session';
  if (!ALLOWED_ROLES.has(role)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-109: invalid VIEWSESH_AGENT_ROLE (${sanitizeDiagnosticValue(role)}); expected session or subagent. Fix VIEWSESH_AGENT_ROLE and retry (D40ff-008).`,
    };
  }
  if (agent !== undefined && role !== 'subagent') {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-109: VIEWSESH_AGENT_AGENT is only allowed when role=subagent. Set VIEWSESH_AGENT_ROLE=subagent or clear VIEWSESH_AGENT_AGENT (POSIX: unset VIEWSESH_AGENT_AGENT; PowerShell: Remove-Item Env:VIEWSESH_AGENT_AGENT) and retry (D40ff-008).`,
    };
  }

  const missing: string[] = [];
  if (harness === undefined) missing.push('harness (VIEWSESH_AGENT_HARNESS)');
  if (model === undefined) missing.push('model (VIEWSESH_AGENT_MODEL)');
  if (session === undefined) missing.push('Agent-Session (VIEWSESH_AGENT_SESSION)');
  if (missing.length > 0) {
    return {
      ok: false,
      error: `${SELF}: missing required attestation field(s): ${missing.join(', ')} (REQ-HRN-109). Set VIEWSESH_AGENT_HARNESS, VIEWSESH_AGENT_MODEL, and VIEWSESH_AGENT_SESSION (or supply pre-formatted trailers until #177 lands) and retry. If committing as a human outside the detected harness, clear ${activeVar} (POSIX: unset ${activeVar}; PowerShell: Remove-Item Env:${activeVar}) and retry (D40ff-008).`,
    };
  }

  const h = harness as string;
  const m = model as string;
  const s = session as string;

  if (!isValidSessionId(s)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-109: VIEWSESH_AGENT_SESSION is invalid (expected 16-128 characters matching ^[A-Za-z0-9._-]{16,128}$ with no ".." or private path/email). Set VIEWSESH_AGENT_SESSION to a valid full session ID (or clear it via POSIX: unset VIEWSESH_AGENT_SESSION; PowerShell: Remove-Item Env:VIEWSESH_AGENT_SESSION) and retry (D40ff-008).`,
    };
  }

  for (const [label, val] of [
    ['VIEWSESH_AGENT_HARNESS', h],
    ['VIEWSESH_AGENT_MODEL', m],
    ['VIEWSESH_AGENT_EFFORT', effort],
    ['VIEWSESH_AGENT_MODE', mode],
    ['VIEWSESH_AGENT_AGENT', agent],
  ] as const) {
    if (val !== undefined && failsPrivacyRedaction(val)) {
      return {
        ok: false,
        error: `${SELF}: REQ-HRN-108 (REQ-HRN-024): ${label} failed privacy check (${sanitizeDiagnosticValue(val)}). Provide a non-PII value and retry (D40ff-008).`,
      };
    }
    if (val !== undefined && val.length > MAX_FIELD_LEN) {
      return {
        ok: false,
        error: `${SELF}: REQ-HRN-108: ${label} exceeds maximum length of ${MAX_FIELD_LEN} characters (got ${val.length}). Shorten ${label} and retry (D40ff-008).`,
      };
    }
  }

  const runEnv = declaredEnv ?? (isCiSet(env.CI) ? 'ci' : 'local');
  if (!ALLOWED_ENVS.has(runEnv)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-109: invalid VIEWSESH_AGENT_ENV (${sanitizeDiagnosticValue(runEnv)}); expected local, cloud, or ci. Fix VIEWSESH_AGENT_ENV and retry (D40ff-008).`,
    };
  }
  if (effort !== undefined && !SAFE_GENERIC_TOKEN_RE.test(effort)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-108: invalid VIEWSESH_AGENT_EFFORT (${sanitizeDiagnosticValue(effort)}). Fix or clear VIEWSESH_AGENT_EFFORT and retry (D40ff-008).`,
    };
  }
  if (mode !== undefined && !SAFE_GENERIC_TOKEN_RE.test(mode)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-108: invalid VIEWSESH_AGENT_MODE (${sanitizeDiagnosticValue(mode)}). Fix or clear VIEWSESH_AGENT_MODE and retry (D40ff-008).`,
    };
  }
  if (agent !== undefined && !SAFE_GENERIC_TOKEN_RE.test(agent)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-108: invalid VIEWSESH_AGENT_AGENT (${sanitizeDiagnosticValue(agent)}). Fix or clear VIEWSESH_AGENT_AGENT and retry (D40ff-008).`,
    };
  }

  const slashIdx = h.indexOf('/');
  const baseHarness = slashIdx === -1 ? h : h.slice(0, slashIdx);
  if (!ATTEST_HARNESS_RE.test(h) || !CANONICAL_HARNESS_SET.has(baseHarness)) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-108: non-canonical or invalid harness ${sanitizeDiagnosticValue(h)}; allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. Set VIEWSESH_AGENT_HARNESS to a canonical harness and retry (D40ff-008).`,
    };
  }
  if (!ATTEST_MODEL_RE.test(m) || m.toLowerCase() === 'auto') {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-108: invalid VIEWSESH_AGENT_MODEL ${sanitizeDiagnosticValue(m)} (expected bare non-"auto" model token matching ^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$ without "/"). Set bare VIEWSESH_AGENT_MODEL and retry (D40ff-008).`,
    };
  }

  const selfKeys: string[] = ['harness', 'model'];
  const parts: string[] = ['v=1', `harness=${h}`, `model=${m}`];
  if (effort !== undefined) {
    parts.push(`effort=${effort}`);
    selfKeys.push('effort');
  }
  if (mode !== undefined) {
    parts.push(`mode=${mode}`);
    selfKeys.push('mode');
  }
  parts.push(`env=${runEnv}`);
  if (declaredEnv !== undefined) selfKeys.push('env');
  parts.push(`os=${process.platform}-${process.arch}`);
  parts.push(`role=${role}`);
  if (declaredRole !== undefined) selfKeys.push('role');
  if (agent !== undefined) {
    parts.push(`agent=${agent}`);
    selfKeys.push('agent');
  }
  selfKeys.push('session');
  parts.push(`self=${selfKeys.join(',')}`);

  const trailers = [`Assisted-by: ${baseHarness}:${m}`, `Agent-Session: ${s}`, `Agent-Attestation: ${parts.join('; ')}`];
  return { ok: true, trailers };
}

/** Splits `commit-msg` args into the message file path and optional `--agent-email` (Step 1). */
function parseCommitMsgArgs(args: string[]): { help: true } | { help: false; file: string; agentEmail: string } | { error: string } {
  const positional: string[] = [];
  let agentEmail: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg.startsWith('-')) {
      const eq = arg.indexOf('=');
      const name = eq === -1 ? arg : arg.slice(0, eq);
      if (name !== '--agent-email') return { error: `unknown option or leading-dash path ${JSON.stringify(name)}` };
      if (agentEmail !== undefined) return { error: '--agent-email given twice' };
      let val: string;
      if (eq !== -1) {
        val = arg.slice(eq + 1);
      } else {
        if (i + 1 >= args.length) return { error: '--agent-email needs a value' };
        val = args[++i];
      }
      if (val === '') return { error: '--agent-email needs a non-empty value' };
      agentEmail = val;
      continue;
    }
    positional.push(arg);
  }
  if (positional.length === 0) return { error: 'missing commit message <file>' };
  if (positional.length > 1) return { error: `one <file> only, got ${positional.length} arguments` };
  return { help: false, file: positional[0], agentEmail: agentEmail ?? DEFAULT_AGENT_EMAIL };
}

/** Writes `data` atomically via an exclusive temporary file + rename in the same directory when real fs is available. */
function writeCommitMsgFile(io: AttestIo, filePath: string, data: string): void {
  if (io.atomicWriteDeps !== undefined) {
    atomicWriteFile(filePath, data, io.atomicWriteDeps);
    return;
  }
  if (io.writeFileAtomic !== undefined) {
    io.writeFileAtomic(filePath, data);
    return;
  }
  if (io.useRealFs === true) {
    atomicWriteFile(filePath, data);
    return;
  }
  io.writeFile(filePath, data);
}

/** Runs `attest commit-msg <file> [--agent-email <address>]`; returns exit code 0, 1, 2, or 3. */
export function runCommitMsg(args: string[], io: AttestIo): number {
  // Step 1: CLI parsing
  const parsedArgs = parseCommitMsgArgs(args);
  if ('error' in parsedArgs) {
    io.err(
      `${SELF}: ${parsedArgs.error}. Run "npm run attest -- commit-msg --help" and re-run with a valid commit message path (D40ff-008).\n\n${COMMIT_MSG_USAGE}`,
    );
    return 2;
  }
  if (parsedArgs.help) {
    io.out(COMMIT_MSG_USAGE);
    return 0;
  }

  const filePath = parsedArgs.file;
  const agentEmail = parsedArgs.agentEmail;

  // Step 2: Bounded descriptor-based `<file>` read (<= 16 MiB)
  let raw: string;
  if (io.useRealFs === true) {
    const bounded = readFileBounded(filePath, MAX_COMMIT_MSG_BYTES);
    if (!bounded.ok) {
      const reason =
        bounded.kind === 'symlink'
          ? 'symlink is not allowed'
          : bounded.kind === 'non-regular'
            ? 'non-regular file is not allowed'
            : bounded.kind === 'oversized'
              ? `size exceeds 16 MiB (${MAX_COMMIT_MSG_BYTES} bytes)`
              : bounded.message;
      io.err(`${SELF}: cannot read commit message file (${reason}). Commit without -v or repair <file> and Git state, then retry (D40ff-008).`);
      return 3;
    }
    raw = bounded.text;
  } else {
    try {
      raw = io.readFile(filePath);
    } catch (e) {
      io.err(`${SELF}: cannot read commit message file: ${(e as Error).message}. Repair <file> or Git state and retry (D40ff-008).`);
      return 3;
    }
    if (Buffer.byteLength(raw, 'utf8') > MAX_COMMIT_MSG_BYTES) {
      io.err(
        `${SELF}: cannot read commit message file (size exceeds 16 MiB / ${MAX_COMMIT_MSG_BYTES} bytes). Commit without -v or reduce the commit message size and retry (D40ff-008).`,
      );
      return 3;
    }
  }

  // Step 3: Two pre-scissors read-only views + empty/comment-only short-circuit
  const views = buildMessageViews(raw);
  if (views.emptyOrCommentOnly) {
    return 0;
  }

  // Step 4: Pre-existing Agent-Attestation validation (union entry, collect-all, strict intersection exit-0)
  const viewAHasAttest = views.viewATrailers.some((t) => hasKey(t, 'Agent-Attestation'));
  const viewBHasAttest = views.viewBTrailers.some((t) => hasKey(t, 'Agent-Attestation'));
  if (viewAHasAttest || viewBHasAttest) {
    const errors: string[] = [];
    if (views.viewATrailers.some((t) => hasKey(t, 'Signed-off-by')) || views.viewBTrailers.some((t) => hasKey(t, 'Signed-off-by'))) {
      pushUnique(
        errors,
        'REQ-HRN-020: commit carries both Agent-Attestation and Signed-off-by; agents never certify the DCO. Remove Signed-off-by and retry (D40ff-008).',
      );
    }
    if (viewAHasAttest) {
      for (const e of validateExistingTrailerBlock(views.viewATrailers)) pushUnique(errors, e);
    }
    if (viewBHasAttest) {
      for (const e of validateExistingTrailerBlock(views.viewBTrailers)) pushUnique(errors, e);
    }
    const intersectionValid = views.viewAHasBody && views.viewBHasBody && viewAHasAttest && viewBHasAttest && views.viewBLastParaClean;
    if (!intersectionValid) {
      pushUnique(
        errors,
        'REQ-HRN-018: Agent-Attestation appears in only one Git cleanup view (for example a "#"-prefixed subject line or an inline "#" comment inside the trailer block). Use a non-"#"-prefixed subject line and a blank-line-separated trailer block without inline "#" lines, then retry (D40ff-008).',
      );
    }
    if (errors.length > 0) {
      io.err(`${SELF}: ${errors.join('\n')}`);
      return 1;
    }
    return 0;
  }

  // Step 5: Pure side-effect-free active-harness marker detection
  const env = io.env ?? {};
  const detection = detectActiveHarness(env);

  // Step 6: No active harness marker
  if (detection.branch === undefined) {
    let authorEmail = trimAsciiOrUndef(env.GIT_AUTHOR_EMAIL) ?? '';
    if (authorEmail === '') {
      const cfg = io.runGit(['config', 'user.email'], io.cwd);
      if (cfg.status === 0) authorEmail = cfg.stdout.trim();
    }
    if (authorEmail.toLowerCase() !== agentEmail.toLowerCase()) {
      return 0;
    }
    io.err(
      `${SELF}: REQ-HRN-021: commit by agent identity ${agentEmail} lacks Agent-Attestation and no active harness marker was detected. Commit under your own address with "git commit -s" (Signed-off-by) or supply valid agent provenance via VIEWSESH_AGENT_* or a supported harness session and retry (D40ff-008).`,
    );
    return 1;
  }

  const { branch, activeVar, primaryGroups } = detection;

  // Step 7a: Signed-off-by guard FIRST across the union of both views (before env validation, <id>.json I/O, or missing-field checks)
  const unionTrailers = [...views.viewATrailers, ...views.viewBTrailers];
  if (unionTrailers.some((t) => hasKey(t, 'Signed-off-by'))) {
    io.err(
      `${SELF}: REQ-HRN-020: commit already carries Signed-off-by while ${activeVar} is set; agents never certify the DCO and cannot append Agent-Attestation alongside Signed-off-by. ` +
        'Agent: remove Signed-off-by and retry. ' +
        `Human committing from an inherited harness shell: clear ${activeVar} (POSIX: unset ${activeVar}; PowerShell: Remove-Item Env:${activeVar}) or bypass only the attest job for one commit ` +
        `(POSIX: LEFTHOOK_EXCLUDE=attest git commit -s; PowerShell: try { $env:LEFTHOOK_EXCLUDE='attest'; git commit -s } finally { Remove-Item Env:LEFTHOOK_EXCLUDE -ErrorAction SilentlyContinue }) while keeping git commit -s (D7141-065, D40ff-008).`,
    );
    return 1;
  }

  // Step 7b: Partial-trailer guard across the union of both views
  if (unionTrailers.some((t) => hasKey(t, 'Assisted-by') || hasKey(t, 'Agent-Session'))) {
    io.err(
      `${SELF}: REQ-HRN-109: commit carries partial attestation trailers (Assisted-by or Agent-Session without Agent-Attestation). Remove the partial trailers so commit-msg can append a complete triple, or supply a complete valid Agent-Attestation trailer block, and retry (D40ff-008).`,
    );
    return 1;
  }

  // Step 7c: Active-branch pre-trim raw env-var validation
  const rawEnvErr = validateActiveBranchRawEnv(branch, env);
  if (rawEnvErr !== undefined) {
    io.err(rawEnvErr);
    return 1;
  }

  // Step 7d: Multi-marker and Branch 1-2 harness-conflict REQ-HRN-071 warnings (var names only; zero raw values)
  if (primaryGroups.length >= 2) {
    const overriddenVars = primaryGroups.slice(1).flatMap((g) => g.vars);
    const posixUnset = overriddenVars.map((v) => `unset ${v}`).join(' ');
    const psRemove = overriddenVars.map((v) => `Remove-Item Env:${v}`).join('; ');
    io.err(
      `${SELF}: warning (REQ-HRN-071): multiple primary harness markers are present (${activeVar} takes precedence over ${overriddenVars.join(', ')}). Clear inherited parent-shell variables (POSIX: ${posixUnset}; PowerShell: ${psRemove}) to avoid ambiguous provenance.`,
    );
  }
  if (branch === 'antigravity' || branch === 'codex') {
    const declaredHarness = trimAsciiOrUndef(env.VIEWSESH_AGENT_HARNESS);
    if (declaredHarness !== undefined) {
      const slashIdx = declaredHarness.indexOf('/');
      const base = slashIdx === -1 ? declaredHarness : declaredHarness.slice(0, slashIdx);
      if (CANONICAL_HARNESS_SET.has(base)) {
        const mismatch = branch === 'antigravity' ? base !== 'agy' && base !== 'antigravity-app' : base !== 'codex';
        if (mismatch) {
          io.err(
            `${SELF}: warning (REQ-HRN-071): VIEWSESH_AGENT_HARNESS conflicts with active ${activeVar}; ${activeVar} takes precedence. Clear VIEWSESH_AGENT_HARNESS (POSIX: unset VIEWSESH_AGENT_HARNESS; PowerShell: Remove-Item Env:VIEWSESH_AGENT_HARNESS) to avoid mismatched provenance.`,
          );
        }
      }
    }
  }

  // Step 7e & 7f: Branch adapter execution and missing-field recovery
  let trailersToAppend: string[];

  if (branch === 'antigravity') {
    const commonDirRun = io.runGit(['rev-parse', '--git-common-dir'], io.cwd);
    if (commonDirRun.status !== 0) {
      io.err(`${SELF}: git rev-parse --git-common-dir failed (exit ${commonDirRun.status}): ${commonDirRun.stderr.trim()}`);
      return 3;
    }
    const resolvedCommonDir = path.resolve(io.cwd, commonDirRun.stdout.trim());
    const res = formatAgyTrailers({
      env,
      gitCommonDir: resolvedCommonDir,
      ...(io.useRealFs === true ? {} : { readFile: (p) => io.readFile(p) }),
    });
    if ('warnings' in res && res.warnings !== undefined) {
      for (const w of res.warnings) io.err(w);
    }
    if (!res.ok) {
      io.err(res.error);
      return 1;
    }
    if (!res.detected) return 0;
    trailersToAppend = res.trailers;
  } else if (branch === 'codex') {
    const codexRole = trimAsciiOrUndef(env.VIEWSESH_AGENT_ROLE)?.toLowerCase() ?? 'session';
    if (trimAsciiOrUndef(env.VIEWSESH_AGENT_AGENT) !== undefined && codexRole !== 'subagent') {
      io.err(
        `${SELF}: REQ-HRN-109: VIEWSESH_AGENT_AGENT is only allowed when role=subagent. Set VIEWSESH_AGENT_ROLE=subagent or clear VIEWSESH_AGENT_AGENT (POSIX: unset VIEWSESH_AGENT_AGENT; PowerShell: Remove-Item Env:VIEWSESH_AGENT_AGENT) and retry (D40ff-008).`,
      );
      return 1;
    }
    const codexEnv: NodeJS.ProcessEnv = { ...env };
    for (const key of ['CODEX_THREAD_ID', ...VIEWSESH_AGENT_VARS] as const) {
      const trimmed = trimAsciiOrUndef(env[key]);
      if (trimmed === undefined) delete codexEnv[key];
      else codexEnv[key] = trimmed;
    }
    const res = formatCodexTrailers(codexEnv);
    if (!res.ok) {
      io.err(
        `${SELF}: REQ-HRN-109: ${res.error} Set VIEWSESH_AGENT_HARNESS and VIEWSESH_AGENT_MODEL or run "npm run attest -- codex-trailers" and retry. If committing as a human outside Codex, clear CODEX_THREAD_ID (POSIX: unset CODEX_THREAD_ID; PowerShell: Remove-Item Env:CODEX_THREAD_ID) and retry (D40ff-008).`,
      );
      return 1;
    }
    if (res.warning !== undefined) {
      io.err(`${SELF}: warning (REQ-HRN-071): ${res.warning}`);
    }
    trailersToAppend = res.block.split('\n');
  } else if (branch === 'opencode') {
    const res = formatOpenCodeTrailers(env);
    for (const w of res.warnings) io.err(w);
    if (!res.ok) {
      const errMsg = SUBAGENT_COLLISION_RE.test(res.error)
        ? `${SELF}: REQ-HRN-108: Agent-Attestation role=subagent agent collides with Agent-Session (session ID omitted per REQ-HRN-071). Set VIEWSESH_AGENT_SESSION to the root session ID and VIEWSESH_AGENT_AGENT to a distinct subagent or mission ID, and retry (D40ff-008).`
        : res.error;
      io.err(errMsg);
      return 1;
    }
    trailersToAppend = res.trailers;
  } else {
    const res = formatGenericTrailers(env, activeVar);
    if (!res.ok) {
      io.err(res.error);
      return 1;
    }
    trailersToAppend = res.trailers;
  }

  // Step 7g: Uniform trailers.ts validation and strict-intersection atomic append
  const checkErrors = validateExistingTrailerBlock(parseTrailers(`subject\n\n${trailersToAppend.join('\n')}\n`));
  if (checkErrors.length > 0) {
    io.err(`${SELF}: ${checkErrors.join('\n')}`);
    return 1;
  }

  const lastParaIsValidTrailerInBoth =
    views.viewAHasBody && views.viewBHasBody && views.viewATrailers.length > 0 && views.viewBTrailers.length > 0 && views.viewBLastParaClean;
  const outLines = lastParaIsValidTrailerInBoth ? [...views.contentLines, ...trailersToAppend] : [...views.contentLines, '', ...trailersToAppend];
  if (views.tailLines.length > 0) outLines.push(...views.tailLines);
  const finalText = `${outLines.join(views.eol)}${views.eol}`;

  try {
    writeCommitMsgFile(io, filePath, finalText);
  } catch (e) {
    io.err(`${SELF}: cannot write commit message file: ${(e as Error).message}. Check directory permissions and retry (D40ff-008).`);
    return 3;
  }
  return 0;
}

/** Optional injectable dependencies for testing `atomicWriteFile` retry and cleanup branches deterministically. */
export type AtomicWriteDeps = {
  writeFileSync?: (filePath: string, data: string, options: { encoding: 'utf8'; flag: 'wx' }) => void;
  renameSync?: (oldPath: string, newPath: string) => void;
  unlinkSync?: (filePath: string) => void;
  platform?: NodeJS.Platform;
  sleepMs?: (ms: number) => void;
};

/**
 * Atomic exclusive temp-file (`flag: 'wx'`) + rename in the same directory,
 * with up to 5 Windows transient `EPERM`/`EACCES`/`EBUSY` retries totaling
 * <= 500 ms and temp-file cleanup on caught error (RFC-0007 v1.10 Step 7g).
 */
export function atomicWriteFile(filePath: string, data: string, deps?: AtomicWriteDeps): void {
  const writeFileSync = deps?.writeFileSync ?? ((p: string, d: string, opts: { encoding: 'utf8'; flag: 'wx' }) => fs.writeFileSync(p, d, opts));
  const renameSync = deps?.renameSync ?? fs.renameSync;
  const unlinkSync = deps?.unlinkSync ?? fs.unlinkSync;
  const platform = deps?.platform ?? process.platform;
  const sleepMs = deps?.sleepMs ?? syncSleepMs;

  const dir = path.dirname(filePath);
  const suffix = crypto.randomBytes(8).toString('hex');
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.tmp.${process.pid}.${suffix}`);
  try {
    writeFileSync(tmpPath, data, { encoding: 'utf8', flag: 'wx' });
    for (let attempt = 0; ; attempt += 1) {
      try {
        renameSync(tmpPath, filePath);
        return;
      } catch (err) {
        const code = (err as { code?: unknown } | null)?.code;
        if (platform === 'win32' && typeof code === 'string' && WIN_RETRY_CODES.has(code) && attempt < WIN_RETRY_DELAYS_MS.length) {
          sleepMs(WIN_RETRY_DELAYS_MS[attempt]);
          continue;
        }
        throw err;
      }
    }
  } catch (e) {
    try {
      unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error if temp file was never created or already removed.
    }
    throw e;
  }
}

if (import.meta.main) {
  process.exitCode = runCommitMsg(process.argv.slice(2), processIo(process.cwd()));
}
