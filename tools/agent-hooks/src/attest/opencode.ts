// OpenCode (V2) attestation adapter for `commit-msg` Branch 3
// (RFC-0007 v1.10 REQ-HRN-108, REQ-HRN-109; #431, D8efc-004).
//
// Pure: no I/O. Validates observed `OPENCODE_SESSION_ID` and declared
// `VIEWSESH_AGENT_*` fields, enforces case-insensitive session/subagent mapping
// without echoing raw session IDs in diagnostics (REQ-HRN-071, P11), and
// validates formatted trailers through `trailers.ts`.

import {
  ATTEST_HARNESS_RE,
  ATTEST_MODEL_RE,
  CANONICAL_HARNESSES,
  CANONICAL_HARNESS_SET,
  failsPrivacyRedaction,
  hasUnsafeTrailerChars,
  MAX_FIELD_LEN,
  parseTrailers,
  sanitizeDiagnosticValue,
  trimAsciiSpaces,
  validateAgentAttestation,
  validateAssistedBy,
  validateSubagentDistinctness,
} from './trailers.ts';

const SELF = 'attest commit-msg';
const ALLOWED_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const SAFE_OPTIONAL_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$/;

/** Valid session ID grammar shared by OpenCode (Branch 3) and generic fallback (Branch 4). */
export const VALID_SESSION_ID_RE = /^[A-Za-z0-9._-]{16,128}$/;

export type OpenCodeTrailersResult = { ok: true; trailers: string[]; warnings: string[] } | { ok: false; error: string; warnings: string[] };

/** True when `value` satisfies the RFC-0007 v1.10 session ID grammar without `..` or privacy violations. */
export function isValidSessionId(value: string): boolean {
  return !hasUnsafeTrailerChars(value) && VALID_SESSION_ID_RE.test(value) && !value.includes('..') && !failsPrivacyRedaction(value);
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

const OPENCODE_ENV_VARS = [
  'OPENCODE_SESSION_ID',
  'VIEWSESH_AGENT_HARNESS',
  'VIEWSESH_AGENT_MODEL',
  'VIEWSESH_AGENT_SESSION',
  'VIEWSESH_AGENT_EFFORT',
  'VIEWSESH_AGENT_MODE',
  'VIEWSESH_AGENT_ENV',
  'VIEWSESH_AGENT_ROLE',
  'VIEWSESH_AGENT_AGENT',
] as const;

const NO_ECHO_VARS: ReadonlySet<string> = new Set(['OPENCODE_SESSION_ID', 'VIEWSESH_AGENT_SESSION']);

/**
 * Formats the three RFC-0007 trailers (`Assisted-by`, `Agent-Session`,
 * `Agent-Attestation`) for OpenCode (`OPENCODE_SESSION_ID`), returning
 * sanitized warnings (`REQ-HRN-071`) and actionable cross-OS recovery on error.
 */
export function formatOpenCodeTrailers(env: Record<string, string | undefined>, osValue = `${process.platform}-${process.arch}`): OpenCodeTrailersResult {
  const warnings: string[] = [];

  for (const key of OPENCODE_ENV_VARS) {
    const raw = env[key];
    if (raw !== undefined && raw !== '' && hasUnsafeTrailerChars(raw)) {
      const detail = NO_ECHO_VARS.has(key) ? '' : ` (${sanitizeDiagnosticValue(raw)})`;
      return {
        ok: false,
        warnings,
        error: `${SELF}: REQ-HRN-108: ${key} contains disallowed control, semicolon, or bidi/invisible characters${detail}. Fix or clear ${key} (POSIX: unset ${key}; PowerShell: Remove-Item Env:${key}) and retry (D40ff-008).`,
      };
    }
  }

  const observedSession = trimAsciiOrUndef(env.OPENCODE_SESSION_ID);
  if (observedSession === undefined || !isValidSessionId(observedSession)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-109: OPENCODE_SESSION_ID is invalid (expected 16-128 characters matching ^[A-Za-z0-9._-]{16,128}$ with no ".." or private path/email). Run inside a valid OpenCode session or clear OPENCODE_SESSION_ID (POSIX: unset OPENCODE_SESSION_ID; PowerShell: Remove-Item Env:OPENCODE_SESSION_ID) and retry (D40ff-008).`,
    };
  }

  const harness = trimAsciiOrUndef(env.VIEWSESH_AGENT_HARNESS);
  const model = trimAsciiOrUndef(env.VIEWSESH_AGENT_MODEL);
  const declaredSession = trimAsciiOrUndef(env.VIEWSESH_AGENT_SESSION);
  const effort = trimAsciiOrUndef(env.VIEWSESH_AGENT_EFFORT);
  const mode = trimAsciiOrUndef(env.VIEWSESH_AGENT_MODE);
  const declaredEnv = trimAsciiOrUndef(env.VIEWSESH_AGENT_ENV)?.toLowerCase();
  const declaredRole = trimAsciiOrUndef(env.VIEWSESH_AGENT_ROLE)?.toLowerCase();
  const declaredAgent = trimAsciiOrUndef(env.VIEWSESH_AGENT_AGENT);

  const role = declaredRole ?? 'session';
  if (!ALLOWED_ROLES.has(role)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-109: invalid VIEWSESH_AGENT_ROLE (${sanitizeDiagnosticValue(role)}); expected session or subagent. Fix VIEWSESH_AGENT_ROLE and retry (D40ff-008).`,
    };
  }

  if (declaredAgent !== undefined && role !== 'subagent') {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-109: VIEWSESH_AGENT_AGENT is only allowed when role=subagent. Set VIEWSESH_AGENT_ROLE=subagent or clear VIEWSESH_AGENT_AGENT (POSIX: unset VIEWSESH_AGENT_AGENT; PowerShell: Remove-Item Env:VIEWSESH_AGENT_AGENT) and retry (D40ff-008).`,
    };
  }

  const missing: string[] = [];
  if (harness === undefined) missing.push('harness (VIEWSESH_AGENT_HARNESS)');
  if (model === undefined) missing.push('model (VIEWSESH_AGENT_MODEL)');
  if (missing.length > 0) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: missing required OpenCode attestation field(s): ${missing.join(', ')} (REQ-HRN-109). Set VIEWSESH_AGENT_HARNESS (opencode or opencode/<version>) and bare VIEWSESH_AGENT_MODEL (without <provider>/ prefix, never "auto"), or pre-format valid RFC-0007 trailers until queued RFC-0039 session capture lands under #431, and retry. If committing as a human outside OpenCode, clear OPENCODE_SESSION_ID (POSIX: unset OPENCODE_SESSION_ID; PowerShell: Remove-Item Env:OPENCODE_SESSION_ID) and retry (D40ff-008).`,
    };
  }

  const h = harness as string;
  const m = model as string;

  if (failsPrivacyRedaction(h)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-108 (REQ-HRN-024): VIEWSESH_AGENT_HARNESS failed privacy check (${sanitizeDiagnosticValue(h)}). Set VIEWSESH_AGENT_HARNESS=opencode or opencode/<version> and retry (D40ff-008).`,
    };
  }
  const slashIdx = h.indexOf('/');
  const baseHarness = slashIdx === -1 ? h : h.slice(0, slashIdx);
  if (h.length > MAX_FIELD_LEN || !ATTEST_HARNESS_RE.test(h) || !CANONICAL_HARNESS_SET.has(baseHarness)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-108: malformed or non-canonical VIEWSESH_AGENT_HARNESS ${sanitizeDiagnosticValue(h)}; allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. Set VIEWSESH_AGENT_HARNESS=opencode or opencode/<version> and retry (D40ff-008).`,
    };
  }
  if (baseHarness !== 'opencode') {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-109: OPENCODE_SESSION_ID is active, so VIEWSESH_AGENT_HARNESS must use base name "opencode" (got ${sanitizeDiagnosticValue(h)}). Set VIEWSESH_AGENT_HARNESS=opencode or opencode/<version>, or clear OPENCODE_SESSION_ID (POSIX: unset OPENCODE_SESSION_ID; PowerShell: Remove-Item Env:OPENCODE_SESSION_ID) and retry (D40ff-008).`,
    };
  }

  if (failsPrivacyRedaction(m)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-108 (REQ-HRN-024): VIEWSESH_AGENT_MODEL failed privacy check (${sanitizeDiagnosticValue(m)}). Set bare VIEWSESH_AGENT_MODEL without "/" and retry (D40ff-008).`,
    };
  }
  if (m.length > MAX_FIELD_LEN || !ATTEST_MODEL_RE.test(m) || m.toLowerCase() === 'auto') {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-108: invalid VIEWSESH_AGENT_MODEL ${sanitizeDiagnosticValue(m)} (expected bare non-"auto" model token matching ^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$ without "/"). Set bare VIEWSESH_AGENT_MODEL and retry (D40ff-008).`,
    };
  }

  const runEnv = declaredEnv ?? (isCiSet(env.CI) ? 'ci' : 'local');
  if (!ALLOWED_ENVS.has(runEnv)) {
    return {
      ok: false,
      warnings,
      error: `${SELF}: REQ-HRN-109: invalid VIEWSESH_AGENT_ENV (${sanitizeDiagnosticValue(runEnv)}); expected local, cloud, or ci. Fix VIEWSESH_AGENT_ENV and retry (D40ff-008).`,
    };
  }

  for (const [label, val] of [
    ['VIEWSESH_AGENT_EFFORT', effort],
    ['VIEWSESH_AGENT_MODE', mode],
    ['VIEWSESH_AGENT_AGENT', declaredAgent],
  ] as const) {
    if (val === undefined) continue;
    if (failsPrivacyRedaction(val)) {
      return {
        ok: false,
        warnings,
        error: `${SELF}: REQ-HRN-108 (REQ-HRN-024): ${label} failed privacy check (${sanitizeDiagnosticValue(val)}). Provide a non-PII value and retry (D40ff-008).`,
      };
    }
    if (val.length > MAX_FIELD_LEN || !SAFE_OPTIONAL_TOKEN_RE.test(val)) {
      return {
        ok: false,
        warnings,
        error: `${SELF}: REQ-HRN-108: invalid ${label} (${sanitizeDiagnosticValue(val)}). Fix or clear ${label} and retry (D40ff-008).`,
      };
    }
  }

  let finalSession: string;
  let sessionSelf = false;
  let finalAgent: string | undefined;
  let agentSelf = false;

  if (role === 'session') {
    finalSession = observedSession;
    if (declaredSession !== undefined && declaredSession.toLowerCase() !== observedSession.toLowerCase()) {
      warnings.push(
        `${SELF}: warning (REQ-HRN-071): VIEWSESH_AGENT_SESSION differs from observed OPENCODE_SESSION_ID; observed OPENCODE_SESSION_ID overrides declared VIEWSESH_AGENT_SESSION for role=session. Clear or match VIEWSESH_AGENT_SESSION (POSIX: unset VIEWSESH_AGENT_SESSION; PowerShell: Remove-Item Env:VIEWSESH_AGENT_SESSION).`,
      );
    }
  } else {
    if (declaredSession !== undefined) {
      if (!isValidSessionId(declaredSession)) {
        return {
          ok: false,
          warnings,
          error: `${SELF}: REQ-HRN-109: VIEWSESH_AGENT_SESSION is invalid for role=subagent (expected 16-128 characters matching ^[A-Za-z0-9._-]{16,128}$ with no ".." or private path/email). Set VIEWSESH_AGENT_SESSION to a valid root session ID (or clear it via POSIX: unset VIEWSESH_AGENT_SESSION; PowerShell: Remove-Item Env:VIEWSESH_AGENT_SESSION) and retry (D40ff-008).`,
        };
      }
      if (declaredSession.toLowerCase() !== observedSession.toLowerCase()) {
        finalSession = declaredSession;
        sessionSelf = true;
        if (declaredAgent !== undefined) {
          finalAgent = declaredAgent;
          agentSelf = true;
        } else {
          finalAgent = observedSession;
          agentSelf = false;
        }
      } else {
        finalSession = observedSession;
        if (declaredAgent !== undefined) {
          finalAgent = declaredAgent;
          agentSelf = true;
        }
      }
    } else {
      finalSession = observedSession;
      if (declaredAgent !== undefined) {
        finalAgent = declaredAgent;
        agentSelf = true;
      }
    }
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
  parts.push(`os=${osValue}`);
  parts.push(`role=${role}`);
  if (declaredRole !== undefined) selfKeys.push('role');
  if (finalAgent !== undefined) {
    parts.push(`agent=${finalAgent}`);
    if (agentSelf) selfKeys.push('agent');
  }
  if (sessionSelf) selfKeys.push('session');
  parts.push(`self=${selfKeys.join(',')}`);

  const trailers = [`Assisted-by: opencode:${m}`, `Agent-Session: ${finalSession}`, `Agent-Attestation: ${parts.join('; ')}`];
  const parsed = parseTrailers(`subject\n\n${trailers.join('\n')}\n`);
  const validationErrors: string[] = [];
  for (const t of parsed) {
    if (t.key === 'Agent-Attestation') {
      const err = validateAgentAttestation(t.value);
      if (err !== undefined) validationErrors.push(err);
    } else if (t.key === 'Assisted-by') {
      const err = validateAssistedBy(t.value);
      if (err !== undefined) validationErrors.push(err);
    }
  }
  validationErrors.push(...validateSubagentDistinctness(parsed, false));
  if (validationErrors.length > 0) {
    return { ok: false, warnings, error: `${SELF}: ${validationErrors.join('\n')}` };
  }

  return { ok: true, trailers, warnings };
}
