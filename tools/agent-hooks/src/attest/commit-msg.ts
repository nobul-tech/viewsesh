// `attest commit-msg` hook handler (RFC-0007 v1.9 REQ-HRN-106, REQ-HRN-107; #161).
//
// Invoked via `lefthook.yml` (`npm run attest -- commit-msg "{1}"`) or directly
// via `node tools/agent-hooks/src/attest/commit-msg.ts <file>`.
// Detects active agent harness environments, validates pre-existing trailers
// idempotently on `--amend`, appends RFC-0007 trailers atomically before any
// Git scissors line or trailing `#` comment block, leaves human commits
// untouched, and rejects unattested agent-identity commits (REQ-HRN-021).

import fs from 'node:fs';
import path from 'node:path';

import { formatAgyTrailers, isAntigravityEnv } from './agy.ts';
import { type AttestIo, processIo } from './cli.ts';
import { formatCodexTrailers } from './codex.ts';
import {
  CANONICAL_HARNESSES,
  CANONICAL_HARNESS_SET,
  failsPrivacyRedaction,
  hasKey,
  hasUnsafeTrailerChars,
  parseTrailers,
  sanitizeDiagnosticValue,
  type Trailer,
  validateAgentAttestation,
  validateAssistedBy,
  validateSubagentDistinctness,
} from './trailers.ts';

const SELF = 'attest commit-msg';
const DEFAULT_AGENT_EMAIL = 'info@nobul.tech';
const SCISSORS_RE = /^# -+ >8 -+$/;
const ALLOWED_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const SAFE_GENERIC_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]*$/;

export const COMMIT_MSG_USAGE = `Usage: attest commit-msg <file> [--agent-email <address>]
       attest commit-msg --help

Appends RFC-0007 agent provenance trailers (Assisted-by, Agent-Session,
Agent-Attestation) to <file> when an agent harness environment is active,
validates pre-existing trailers idempotently on --amend, leaves human commits
untouched, and rejects unattested agent-identity commits (REQ-HRN-021).

Exit codes: 0 clean, 1 validation or missing-field finding, 2 usage error,
3 I/O or git error.`;

function isCiSet(ci: string | undefined): boolean {
  if (ci === undefined) return false;
  const v = ci.trim().toLowerCase();
  return v !== '' && v !== '0' && v !== 'false';
}

function trimOrUndef(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  return trimmed === '' ? undefined : trimmed;
}

function hasAnyViewseshAgentVar(env: NodeJS.ProcessEnv): boolean {
  for (const [key, val] of Object.entries(env)) {
    if (key.startsWith('VIEWSESH_AGENT_') && trimOrUndef(val) !== undefined) return true;
  }
  return false;
}

/** Validates every `VIEWSESH_AGENT_*` value in `env` for unsafe control, semicolon, or bidi/invisible chars. */
function checkUnsafeEnvVars(env: NodeJS.ProcessEnv, extraKeys: string[] = []): string | undefined {
  const keys = [...Object.keys(env).filter((k) => k.startsWith('VIEWSESH_AGENT_')), ...extraKeys];
  for (const key of keys) {
    const val = env[key];
    if (val !== undefined && val !== '' && hasUnsafeTrailerChars(val)) {
      return `REQ-HRN-106/REQ-HRN-107: ${key} contains disallowed control, newline, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(val)}). Fix ${key} and retry.`;
    }
  }
  return undefined;
}

/** Validates an existing last-paragraph trailer block carrying `Agent-Attestation` against REQ-HRN-018, 020, 024, 107. */
function validateExistingTrailerBlock(trailers: Trailer[]): string[] {
  const errors: string[] = [];
  if (trailers.some((t) => hasKey(t, 'Signed-off-by'))) {
    errors.push('REQ-HRN-020: commit carries both Agent-Attestation and Signed-off-by; agents never certify the DCO. Remove Signed-off-by and retry.');
  }
  for (const t of trailers) {
    if (hasKey(t, 'Agent-Attestation')) {
      const err = validateAgentAttestation(t.value);
      if (err !== undefined) {
        errors.push(`REQ-HRN-018/REQ-HRN-107: invalid Agent-Attestation trailer (${err})`);
      }
    } else if (hasKey(t, 'Assisted-by')) {
      const err = validateAssistedBy(t.value);
      if (err !== undefined) {
        errors.push(`REQ-HRN-018/REQ-HRN-107: invalid Assisted-by trailer (${err})`);
      }
    } else if (hasUnsafeTrailerChars(t.value)) {
      errors.push(
        `REQ-HRN-106/REQ-HRN-107: trailer ${t.key} contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(t.value)})`,
      );
    }
  }
  errors.push(...validateSubagentDistinctness(trailers, false));
  return errors;
}

/** Formats trailers for Claude Code, Cursor CLI, or generic `VIEWSESH_AGENT_*` environments. */
function formatGenericTrailers(env: NodeJS.ProcessEnv): { ok: true; trailers: string[] } | { ok: false; error: string } {
  const unsafe = checkUnsafeEnvVars(env);
  if (unsafe !== undefined) return { ok: false, error: unsafe };

  const harness = trimOrUndef(env.VIEWSESH_AGENT_HARNESS);
  const model = trimOrUndef(env.VIEWSESH_AGENT_MODEL);
  const session = trimOrUndef(env.VIEWSESH_AGENT_SESSION);
  const effort = trimOrUndef(env.VIEWSESH_AGENT_EFFORT);
  const mode = trimOrUndef(env.VIEWSESH_AGENT_MODE);
  const declaredEnv = trimOrUndef(env.VIEWSESH_AGENT_ENV)?.toLowerCase();
  const declaredRole = trimOrUndef(env.VIEWSESH_AGENT_ROLE)?.toLowerCase();
  const agent = trimOrUndef(env.VIEWSESH_AGENT_AGENT);

  const missing: string[] = [];
  if (harness === undefined) missing.push('harness (VIEWSESH_AGENT_HARNESS)');
  if (model === undefined) missing.push('model (VIEWSESH_AGENT_MODEL)');
  if (session === undefined) missing.push('Agent-Session (VIEWSESH_AGENT_SESSION)');
  if (missing.length > 0) {
    return {
      ok: false,
      error: `${SELF}: missing required attestation field(s): ${missing.join(', ')} (REQ-HRN-106). Set VIEWSESH_AGENT_HARNESS, VIEWSESH_AGENT_MODEL, and VIEWSESH_AGENT_SESSION (or pre-format trailers until #177 lands) and retry (D40ff-008).`,
    };
  }

  for (const [label, val] of [
    ['VIEWSESH_AGENT_HARNESS', harness],
    ['VIEWSESH_AGENT_MODEL', model],
    ['VIEWSESH_AGENT_SESSION', session],
    ['VIEWSESH_AGENT_EFFORT', effort],
    ['VIEWSESH_AGENT_MODE', mode],
    ['VIEWSESH_AGENT_AGENT', agent],
  ] as const) {
    if (val !== undefined && failsPrivacyRedaction(val)) {
      return {
        ok: false,
        error: `${SELF}: REQ-HRN-024: ${label} failed privacy check (${sanitizeDiagnosticValue(val)}). Provide a non-PII value and retry.`,
      };
    }
  }

  const runEnv = declaredEnv ?? (isCiSet(env.CI) ? 'ci' : 'local');
  if (!ALLOWED_ENVS.has(runEnv)) {
    return {
      ok: false,
      error: `${SELF}: invalid VIEWSESH_AGENT_ENV (${sanitizeDiagnosticValue(runEnv)}); expected local, cloud, or ci.`,
    };
  }
  const role = declaredRole ?? 'session';
  if (!ALLOWED_ROLES.has(role)) {
    return {
      ok: false,
      error: `${SELF}: invalid VIEWSESH_AGENT_ROLE (${sanitizeDiagnosticValue(role)}); expected session or subagent.`,
    };
  }
  if (effort !== undefined && !SAFE_GENERIC_TOKEN_RE.test(effort)) {
    return { ok: false, error: `${SELF}: invalid VIEWSESH_AGENT_EFFORT (${sanitizeDiagnosticValue(effort)}).` };
  }
  if (mode !== undefined && !SAFE_GENERIC_TOKEN_RE.test(mode)) {
    return { ok: false, error: `${SELF}: invalid VIEWSESH_AGENT_MODE (${sanitizeDiagnosticValue(mode)}).` };
  }
  if (agent !== undefined && !SAFE_GENERIC_TOKEN_RE.test(agent)) {
    return { ok: false, error: `${SELF}: invalid VIEWSESH_AGENT_AGENT (${sanitizeDiagnosticValue(agent)}).` };
  }

  const h = harness as string;
  const m = model as string;
  const s = session as string;
  const slashIdx = h.indexOf('/');
  const baseHarness = slashIdx === -1 ? h : h.slice(0, slashIdx);
  if (!CANONICAL_HARNESS_SET.has(baseHarness) || h.endsWith('/')) {
    return {
      ok: false,
      error: `${SELF}: REQ-HRN-107: non-canonical harness ${sanitizeDiagnosticValue(h)}; allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. Set VIEWSESH_AGENT_HARNESS to a canonical harness and retry.`,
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
  parts.push(`self=${selfKeys.join(',')}`);

  const trailers = [`Assisted-by: ${baseHarness}:${m}`, `Agent-Session: ${s}`, `Agent-Attestation: ${parts.join('; ')}`];
  const parsed = parseTrailers(`subject\n\n${trailers.join('\n')}\n`);
  const validationErrors = validateExistingTrailerBlock(parsed);
  if (validationErrors.length > 0) {
    return { ok: false, error: `${SELF}: ${validationErrors.join('\n')}` };
  }
  return { ok: true, trailers };
}

/** Splits `commit-msg` args into the message file path and optional `--agent-email`. */
function parseCommitMsgArgs(args: string[]): { help: true } | { help: false; file: string; agentEmail: string } | { error: string } {
  const positional: string[] = [];
  let agentEmail: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg.startsWith('-')) {
      const eq = arg.indexOf('=');
      const name = eq === -1 ? arg : arg.slice(0, eq);
      if (name !== '--agent-email') return { error: `unknown option ${JSON.stringify(name)}` };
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

/** Splits commit message text into non-comment content lines, trailing comment/scissors lines, and detected EOL. */
function splitCommitMessage(raw: string): { contentLines: string[]; tailLines: string[]; eol: string } {
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  if (raw === '') return { contentLines: [], tailLines: [], eol };
  const allLines = raw.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (allLines.length > 0 && allLines[allLines.length - 1] === '') allLines.pop();

  const scissorsIdx = allLines.findIndex((l) => SCISSORS_RE.test(l));
  const beforeScissors = scissorsIdx === -1 ? allLines : allLines.slice(0, scissorsIdx);
  const scissorsTail = scissorsIdx === -1 ? [] : allLines.slice(scissorsIdx);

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
  return { contentLines, tailLines: [...trailingComments, ...scissorsTail], eol };
}

/** Writes `data` atomically via a temporary file + rename in the same directory when real fs is available. */
function writeCommitMsgFile(io: AttestIo, filePath: string, data: string): void {
  if (io.writeFileAtomic !== undefined) {
    io.writeFileAtomic(filePath, data);
    return;
  }
  io.writeFile(filePath, data);
}

/** Runs `attest commit-msg <file> [--agent-email <address>]`; returns exit code 0, 1, 2, or 3. */
export function runCommitMsg(args: string[], io: AttestIo): number {
  const parsedArgs = parseCommitMsgArgs(args);
  if ('error' in parsedArgs) {
    io.err(`${SELF}: ${parsedArgs.error}\n\n${COMMIT_MSG_USAGE}`);
    return 2;
  }
  if (parsedArgs.help) {
    io.out(COMMIT_MSG_USAGE);
    return 0;
  }

  const filePath = parsedArgs.file;
  const agentEmail = parsedArgs.agentEmail;
  let raw: string;
  try {
    raw = io.readFile(filePath);
  } catch (e) {
    io.err(`${SELF}: cannot read commit message file: ${(e as Error).message}`);
    return 3;
  }

  const { contentLines, tailLines, eol } = splitCommitMessage(raw);
  if (contentLines.length === 0 || contentLines.every((l) => l.trim() === '' || l.startsWith('#'))) {
    return 0;
  }

  const contentText = `${contentLines.join('\n')}\n`;
  const existingTrailers = parseTrailers(contentText);
  const hasExistingAttestation = existingTrailers.some((t) => hasKey(t, 'Agent-Attestation'));

  if (hasExistingAttestation) {
    const errors = validateExistingTrailerBlock(existingTrailers);
    if (errors.length > 0) {
      io.err(`${SELF}: ${errors.join('\n')}`);
      return 1;
    }
    return 0;
  }

  const env = io.env ?? {};
  const isAgy = isAntigravityEnv(env);
  const isCodex = trimOrUndef(env.CODEX_THREAD_ID) !== undefined;
  const isGeneric =
    trimOrUndef(env.CLAUDECODE) !== undefined ||
    trimOrUndef(env.CURSOR_AGENT) !== undefined ||
    trimOrUndef(env.CURSOR_CLI) !== undefined ||
    hasAnyViewseshAgentVar(env);

  if (!isAgy && !isCodex && !isGeneric) {
    let authorEmail = trimOrUndef(env.GIT_AUTHOR_EMAIL) ?? '';
    if (authorEmail === '') {
      const cfg = io.runGit(['config', 'user.email'], io.cwd);
      if (cfg.status === 0) authorEmail = cfg.stdout.trim();
    }
    if (authorEmail.toLowerCase() !== agentEmail.toLowerCase()) {
      return 0;
    }
    io.err(
      `${SELF}: REQ-HRN-021: commit by agent identity ${agentEmail} lacks Agent-Attestation and no active harness marker was detected. Commit under your own address with "git commit -s" (Signed-off-by) or supply valid agent provenance via VIEWSESH_AGENT_* or a supported harness session (D40ff-008).`,
    );
    return 1;
  }

  if (existingTrailers.some((t) => hasKey(t, 'Signed-off-by'))) {
    io.err(
      `${SELF}: REQ-HRN-020: commit already carries Signed-off-by; agents never certify the DCO and cannot append Agent-Attestation alongside Signed-off-by. Remove Signed-off-by and retry (D40ff-008).`,
    );
    return 1;
  }

  let trailersToAppend: string[];

  if (isAgy) {
    const unsafe = checkUnsafeEnvVars(env, ['ANTIGRAVITY_LS_VERSION', 'ANTIGRAVITY_CONVERSATION_ID']);
    if (unsafe !== undefined) {
      io.err(`${SELF}: ${unsafe}`);
      return 1;
    }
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
    const checkErrors = validateExistingTrailerBlock(parseTrailers(`subject\n\n${res.trailers.join('\n')}\n`));
    if (checkErrors.length > 0) {
      io.err(`${SELF}: ${checkErrors.join('\n')}`);
      return 1;
    }
    trailersToAppend = res.trailers;
  } else if (isCodex) {
    const unsafe = checkUnsafeEnvVars(env, ['CODEX_THREAD_ID']);
    if (unsafe !== undefined) {
      io.err(`${SELF}: ${unsafe}`);
      return 1;
    }
    const res = formatCodexTrailers(env);
    if (!res.ok) {
      io.err(`${SELF}: ${res.error} Set VIEWSESH_AGENT_HARNESS and VIEWSESH_AGENT_MODEL or run "npm run attest -- codex-trailers" and retry (D40ff-008).`);
      return 1;
    }
    trailersToAppend = res.block.split('\n');
    const checkErrors = validateExistingTrailerBlock(parseTrailers(`subject\n\n${res.block}\n`));
    if (checkErrors.length > 0) {
      io.err(`${SELF}: ${checkErrors.join('\n')}`);
      return 1;
    }
  } else {
    const res = formatGenericTrailers(env);
    if (!res.ok) {
      io.err(res.error);
      return 1;
    }
    trailersToAppend = res.trailers;
  }

  const lastParaIsTrailerBlock = existingTrailers.length > 0;
  const outLines = lastParaIsTrailerBlock ? [...contentLines, ...trailersToAppend] : [...contentLines, '', ...trailersToAppend];
  if (tailLines.length > 0) outLines.push(...tailLines);
  const finalText = `${outLines.join(eol)}${eol}`;

  try {
    writeCommitMsgFile(io, filePath, finalText);
  } catch (e) {
    io.err(`${SELF}: cannot write commit message file: ${(e as Error).message}`);
    return 3;
  }
  return 0;
}

/** Atomic temp-file + rename write in the same directory. */
export function atomicWriteFile(filePath: string, data: string): void {
  const dir = path.dirname(filePath);
  const tmpPath = path.join(dir, `.${path.basename(filePath)}.tmp.${process.pid}.${Date.now()}`);
  try {
    fs.writeFileSync(tmpPath, data, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (e) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    throw e;
  }
}

if (import.meta.main) {
  process.exitCode = runCommitMsg(process.argv.slice(2), processIo(process.cwd()));
}
