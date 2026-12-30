// Antigravity (agy CLI and Antigravity App 2.0) attestation adapter
// (RFC-0007 v1.10 REQ-HRN-103, REQ-HRN-019, REQ-HRN-024, REQ-HRN-108, REQ-HRN-109;
// D40ff-001, D40ff-008; research 40ff-1 section 6).
//
// Reads verified `ANTIGRAVITY_*` environment variables and the `SessionStart`
// session file `<git-common-dir>/agent-attestation/<conversationId>.json` via
// the shared descriptor-based bounded-read helper (<= 65,536 bytes), runs
// pre-trim raw validation before ASCII-space trimming, accepts
// `VIEWSESH_AGENT_*` declarations under `self`, excludes internal paths and
// identifiers (`ANTIGRAVITY_APP_DATA_DIR`, `ANTIGRAVITY_TRAJECTORY_ID`,
// `ANTIGRAVITY_PROJECT_ID`, `ANTIGRAVITY_AGENTAPI_EXE`), and validates every
// emitted trailer through `trailers.ts`.

import path from 'node:path';
import { readFileBounded } from './bounded-read.ts';
import {
  ATTEST_HARNESS_RE,
  hasUnsafeTrailerChars,
  MAX_FIELD_LEN,
  parseTrailers,
  sanitizeDiagnosticValue,
  trimAsciiSpaces,
  validateAgentAttestation,
  validateAssistedBy,
  validateSubagentDistinctness,
} from './trailers.ts';

const MAX_SESSION_FILE_BYTES = 65_536;

export type AgySessionData = {
  modelName?: string;
  rootConversationId?: string;
  conversationId?: string;
};

export type AgyAdapterOptions = {
  env: Record<string, string | undefined>;
  /** Path to git common dir (`git rev-parse --git-common-dir`). */
  gitCommonDir?: string;
  /** Injectable file reader (defaults to descriptor-guarded `readFileBounded`). */
  readFile?: (filePath: string) => string;
  /** Injectable OS string `<platform>-<arch>` (defaults to `${process.platform}-${process.arch}`). */
  os?: string;
};

export type AgyFields = {
  harness?: string;
  model?: string;
  effort?: string;
  mode?: string;
  env: string;
  os: string;
  role: string;
  agent?: string;
  session?: string;
  self: string[];
  warnings?: string[];
};

export type AgyTrailersResult =
  | { ok: true; detected: true; fields: AgyFields; trailers: string[]; warnings?: string[] }
  | { ok: false; detected: true; fields: AgyFields; missing: string[]; error: string; warnings?: string[] }
  | { ok: true; detected: false };

const SAFE_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const SAFE_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$/;
const EFFORT_SUFFIX_RE = /^.+-(low|medium|high|xhigh|max)$/i;
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const ALLOWED_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const AGY_CANONICAL_HARNESS_SET: ReadonlySet<string> = new Set(['agy', 'antigravity-app']);

/** Canonical order for keys listed in `self=...`. */
const SELF_ORDER = ['harness', 'model', 'effort', 'mode', 'env', 'role', 'agent', 'session'] as const;

const REQUIRED_ENV_HINTS: Record<string, string> = {
  harness: 'VIEWSESH_AGENT_HARNESS',
  model: 'VIEWSESH_AGENT_MODEL',
  'Agent-Session': 'VIEWSESH_AGENT_SESSION',
};

const AGY_VIEWSESH_VARS = [
  'VIEWSESH_AGENT_HARNESS',
  'VIEWSESH_AGENT_MODEL',
  'VIEWSESH_AGENT_SESSION',
  'VIEWSESH_AGENT_EFFORT',
  'VIEWSESH_AGENT_MODE',
  'VIEWSESH_AGENT_ENV',
  'VIEWSESH_AGENT_ROLE',
  'VIEWSESH_AGENT_AGENT',
] as const;

const AGY_BOUNDED_VARS = [
  'VIEWSESH_AGENT_HARNESS',
  'VIEWSESH_AGENT_MODEL',
  'VIEWSESH_AGENT_SESSION',
  'VIEWSESH_AGENT_EFFORT',
  'VIEWSESH_AGENT_MODE',
  'VIEWSESH_AGENT_AGENT',
] as const;

function trimAsciiOrUndef(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  return trimmed === '' ? undefined : trimmed;
}

/** Returns ASCII-space-trimmed value when safe under REQ-HRN-024 and REQ-HRN-108 (permits `:` in model, <= 128 chars). */
function safeToken(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  if (hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  if (trimmed === '' || trimmed.includes('..') || !SAFE_TOKEN_RE.test(trimmed)) return undefined;
  return trimmed;
}

/** Returns ASCII-space-trimmed Antigravity canonical `<name>[/<version>]` harness string (`agy` or `antigravity-app`) when safe under REQ-HRN-024 and REQ-HRN-108. */
function safeHarness(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  if (hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  if (trimmed === '' || trimmed.length > MAX_FIELD_LEN || trimmed.includes('..') || !ATTEST_HARNESS_RE.test(trimmed)) return undefined;
  const slashIdx = trimmed.indexOf('/');
  const baseName = slashIdx === -1 ? trimmed : trimmed.slice(0, slashIdx);
  if (!AGY_CANONICAL_HARNESS_SET.has(baseName)) return undefined;
  return trimmed;
}

/** Maps `ANTIGRAVITY_LS_VERSION` (`cli-<ver>` or `hub-<ver>`) to RFC-0007 `harness`. */
function parseLsVersion(raw: string | undefined): string | undefined {
  if (raw === undefined || hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  if (trimmed.startsWith('cli-')) {
    const ver = trimmed.slice('cli-'.length);
    const full = `agy/${ver}`;
    return full.length <= MAX_FIELD_LEN && SAFE_VERSION_RE.test(ver) && !ver.includes('..') ? full : undefined;
  }
  if (trimmed.startsWith('hub-')) {
    const ver = trimmed.slice('hub-'.length);
    const full = `antigravity-app/${ver}`;
    return full.length <= MAX_FIELD_LEN && SAFE_VERSION_RE.test(ver) && !ver.includes('..') ? full : undefined;
  }
  return undefined;
}

/** Parses `ANTIGRAVITY_SOURCE_METADATA` JSON safely and records any pre-trim raw unsafe string violations. */
function parseSourceMetadata(raw: string | undefined): {
  metadata?: { conversationId?: string; rootConversationId?: string };
  rawError?: string;
} {
  if (raw === undefined || trimAsciiSpaces(raw) === '') return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
  const obj = parsed as Record<string, unknown>;
  for (const field of ['conversationId', 'rootConversationId'] as const) {
    const val = obj[field];
    if (typeof val === 'string' && hasUnsafeTrailerChars(val)) {
      return {
        rawError: `attest(agy): REQ-HRN-108: ANTIGRAVITY_SOURCE_METADATA.${field} contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(val)}). Start a fresh Antigravity session or set valid VIEWSESH_AGENT_* variables and retry (D40ff-008).`,
      };
    }
  }
  const conversationId = safeToken(obj.conversationId);
  const rootConversationId = safeToken(obj.rootConversationId);
  if (conversationId === undefined || rootConversationId === undefined) return {};
  return { metadata: { conversationId, rootConversationId } };
}

function usableSessionModel(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  if (hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = trimAsciiSpaces(raw);
  return trimmed === '' || trimmed.toLowerCase() === 'auto' ? undefined : trimmed;
}

/**
 * Reads `<git-common-dir>/agent-attestation/<conversationId>.json` safely
 * (<= 65,536 bytes, regular non-symlink file via shared descriptor-guarded helper);
 * accepts `"modelName"` (preferred) and `"model"`, skipping `"auto"`, records
 * pre-trim raw validation errors, and returns sanitized `REQ-HRN-071` warnings
 * on rejected or malformed files.
 */
function readSessionFile(
  gitCommonDir: string | undefined,
  conversationId: string | undefined,
  customReadFile: ((filePath: string) => string) | undefined,
): { data: AgySessionData; warnings: string[]; rawError?: string } {
  const warnings: string[] = [];
  if (gitCommonDir === undefined || gitCommonDir === '' || conversationId === undefined) return { data: {}, warnings };
  const target = sessionFilePath(gitCommonDir, conversationId);
  const literalFile = `<git-common-dir>/agent-attestation/${conversationId}.json`;

  let raw: string;
  if (customReadFile !== undefined) {
    try {
      raw = customReadFile(target);
    } catch (err) {
      if ((err as { code?: unknown }).code !== 'ENOENT') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (unreadable session file). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
        );
      }
      return { data: {}, warnings };
    }
    if (Buffer.byteLength(raw, 'utf8') > MAX_SESSION_FILE_BYTES) {
      warnings.push(
        `attest(agy): warning: skipping ${literalFile} (oversized; exceeds 65536 bytes). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
      );
      return { data: {}, warnings };
    }
  } else {
    const bounded = readFileBounded(target, MAX_SESSION_FILE_BYTES);
    if (!bounded.ok) {
      if (bounded.kind === 'enoent') return { data: {}, warnings };
      if (bounded.kind === 'symlink') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (symlink or non-regular file). Replace or remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
        );
      } else if (bounded.kind === 'non-regular') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (non-regular file). Replace or remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
        );
      } else if (bounded.kind === 'oversized') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (oversized; exceeds 65536 bytes). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
        );
      } else {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (unreadable session file). Check permissions, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
        );
      }
      return { data: {}, warnings };
    }
    raw = bounded.text;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    warnings.push(
      `attest(agy): warning: skipping ${literalFile} (malformed JSON). Remove or repair the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
    );
    return { data: {}, warnings };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    warnings.push(
      `attest(agy): warning: skipping ${literalFile} (non-object JSON value). Remove or repair the file, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
    );
    return { data: {}, warnings };
  }
  const obj = parsed as Record<string, unknown>;
  for (const field of ['modelName', 'model', 'conversationId', 'rootConversationId'] as const) {
    const val = obj[field];
    if (typeof val === 'string' && hasUnsafeTrailerChars(val)) {
      return {
        data: {},
        warnings,
        rawError: `attest(agy): REQ-HRN-108: ${literalFile} field ${JSON.stringify(field)} contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(val)}). Remove or repair ${literalFile} or set VIEWSESH_AGENT_MODEL and retry (D40ff-008).`,
      };
    }
  }
  const rawModelStr =
    typeof obj.modelName === 'string' && trimAsciiSpaces(obj.modelName) !== ''
      ? trimAsciiSpaces(obj.modelName)
      : typeof obj.model === 'string' && trimAsciiSpaces(obj.model) !== ''
        ? trimAsciiSpaces(obj.model)
        : undefined;
  if (rawModelStr !== undefined && rawModelStr.toLowerCase() !== 'auto' && rawModelStr.length > MAX_FIELD_LEN) {
    return {
      data: {},
      warnings,
      rawError: `attest(agy): REQ-HRN-108: ${literalFile} model value exceeds maximum length of ${MAX_FIELD_LEN} characters. Remove or repair ${literalFile} or set VIEWSESH_AGENT_MODEL and retry (D40ff-008).`,
    };
  }
  const chosenModel = usableSessionModel(obj.modelName) ?? usableSessionModel(obj.model);
  if (chosenModel !== undefined && safeToken(chosenModel) === undefined) {
    warnings.push(
      `attest(agy): warning: ignoring invalid model token syntax in ${literalFile} (bare model token without "/" required). Remove or repair ${literalFile}, start a fresh session, or set VIEWSESH_AGENT_MODEL and retry (REQ-HRN-071, D40ff-008).`,
    );
  }
  return {
    data: {
      modelName: chosenModel,
      rootConversationId: safeToken(obj.rootConversationId),
      conversationId: safeToken(obj.conversationId),
    },
    warnings,
  };
}

function isCiSet(ci: string | undefined): boolean {
  if (ci === undefined) return false;
  const v = trimAsciiSpaces(ci).toLowerCase();
  return v !== '' && v !== '0' && v !== 'false';
}

/** Deterministic Antigravity harness presence check (`ANTIGRAVITY_AGENT=1`, REQ-HRN-103). */
export function isAntigravityEnv(env: Record<string, string | undefined>): boolean {
  return env.ANTIGRAVITY_AGENT === '1';
}

/** Path to the `SessionStart` attestation file in the common git directory (RFC-0007). */
export function sessionFilePath(gitCommonDir: string, conversationId: string): string {
  return path.join(gitCommonDir, 'agent-attestation', `${conversationId}.json`);
}

function inspectAgy(opts: AgyAdapterOptions): { fields: AgyFields; rawError?: string } | undefined {
  const { env } = opts;
  if (!isAntigravityEnv(env)) return undefined;

  let rawError: string | undefined;
  for (const key of ['ANTIGRAVITY_LS_VERSION', 'ANTIGRAVITY_CONVERSATION_ID', ...AGY_VIEWSESH_VARS] as const) {
    const val = env[key];
    if (val !== undefined && val !== '' && hasUnsafeTrailerChars(val)) {
      const detail = key === 'VIEWSESH_AGENT_SESSION' ? '' : ` (${sanitizeDiagnosticValue(val)})`;
      rawError = `attest(agy): REQ-HRN-108: ${key} contains disallowed control, semicolon, or bidi/invisible characters${detail}. Fix or clear ${key} (POSIX: unset ${key}; PowerShell: Remove-Item Env:${key}) and retry (D40ff-008).`;
      break;
    }
  }

  const selfSet = new Set<string>();

  // 1. Harness and version (`ANTIGRAVITY_LS_VERSION` -> `VIEWSESH_AGENT_HARNESS` fallback).
  let harness = parseLsVersion(env.ANTIGRAVITY_LS_VERSION);
  if (harness === undefined) {
    const declared = safeHarness(env.VIEWSESH_AGENT_HARNESS);
    if (declared !== undefined) {
      harness = declared;
      selfSet.add('harness');
    }
  }

  // 2. Conversation ID, SessionStart file, and subagent provenance.
  const conversationId = safeToken(env.ANTIGRAVITY_CONVERSATION_ID);
  const { data: sessionData, warnings, rawError: sessionRawErr } = readSessionFile(opts.gitCommonDir, conversationId, opts.readFile);
  if (rawError === undefined && sessionRawErr !== undefined) rawError = sessionRawErr;

  const metadataRaw = env.ANTIGRAVITY_SOURCE_METADATA;
  const { metadata, rawError: metaRawErr } = parseSourceMetadata(metadataRaw);
  if (rawError === undefined && metaRawErr !== undefined) rawError = metaRawErr;

  let role = 'session';
  let roleFromHarness = false;
  let agent: string | undefined;
  let session: string | undefined;

  if (conversationId !== undefined && metadata?.conversationId !== undefined && metadata.rootConversationId !== undefined) {
    roleFromHarness = true;
    if (metadata.conversationId.toLowerCase() !== metadata.rootConversationId.toLowerCase()) {
      role = 'subagent';
      agent = conversationId;
      session = metadata.rootConversationId;
    } else {
      role = 'session';
      session = conversationId;
    }
  } else if (
    (metadataRaw === undefined || trimAsciiSpaces(metadataRaw) === '') &&
    conversationId !== undefined &&
    sessionData.rootConversationId !== undefined &&
    sessionData.rootConversationId.toLowerCase() !== conversationId.toLowerCase()
  ) {
    roleFromHarness = true;
    role = 'subagent';
    agent = conversationId;
    session = sessionData.rootConversationId;
  } else {
    session = conversationId;
  }

  if (!roleFromHarness) {
    const declaredRole = safeToken(env.VIEWSESH_AGENT_ROLE)?.toLowerCase();
    if (declaredRole !== undefined && ALLOWED_ROLES.has(declaredRole)) {
      role = declaredRole;
      selfSet.add('role');
    }
  }

  if (role === 'subagent') {
    const declaredAgent = safeToken(env.VIEWSESH_AGENT_AGENT);
    if (declaredAgent !== undefined) {
      const matchesObserved = agent !== undefined && declaredAgent.toLowerCase() === agent.toLowerCase();
      if (!matchesObserved) {
        agent = declaredAgent;
        selfSet.add('agent');
      }
    }
  }

  if (session === undefined) {
    const declaredSession = safeToken(env.VIEWSESH_AGENT_SESSION);
    if (declaredSession !== undefined) {
      session = declaredSession;
      selfSet.add('session');
    }
  }

  // 3. Model and effort from SessionStart file (`modelName`), omitting `"auto"`.
  let model: string | undefined;
  let effort: string | undefined;
  if (sessionData.modelName !== undefined && sessionData.modelName.toLowerCase() !== 'auto') {
    const safeModel = safeToken(sessionData.modelName);
    if (safeModel !== undefined) {
      model = safeModel;
      const m = EFFORT_SUFFIX_RE.exec(safeModel);
      if (m !== null) effort = m[1].toLowerCase();
    }
  }
  if (model === undefined) {
    const declaredModel = safeToken(env.VIEWSESH_AGENT_MODEL);
    if (declaredModel !== undefined && declaredModel.toLowerCase() !== 'auto') {
      model = declaredModel;
      selfSet.add('model');
    }
  }
  if (effort === undefined) {
    const declaredEffort = safeToken(env.VIEWSESH_AGENT_EFFORT);
    if (declaredEffort !== undefined) {
      effort = declaredEffort;
      selfSet.add('effort');
    }
  }

  // 4. Mode (`VIEWSESH_AGENT_MODE`), env (`CI` / `local`, overridable via `VIEWSESH_AGENT_ENV`), and OS.
  let mode: string | undefined;
  const declaredMode = safeToken(env.VIEWSESH_AGENT_MODE);
  if (declaredMode !== undefined) {
    mode = declaredMode;
    selfSet.add('mode');
  }

  let runEnv = isCiSet(env.CI) ? 'ci' : 'local';
  const declaredEnv = safeToken(env.VIEWSESH_AGENT_ENV)?.toLowerCase();
  if (declaredEnv !== undefined && ALLOWED_ENVS.has(declaredEnv)) {
    runEnv = declaredEnv;
    selfSet.add('env');
  }

  const osValue = safeToken(opts.os) ?? `${process.platform}-${process.arch}`;
  const self = SELF_ORDER.filter((k) => selfSet.has(k));

  const fields: AgyFields =
    warnings.length > 0
      ? { harness, model, effort, mode, env: runEnv, os: osValue, role, agent, session, self, warnings }
      : { harness, model, effort, mode, env: runEnv, os: osValue, role, agent, session, self };

  return { fields, rawError };
}

/**
 * Extracts RFC-0007 attestation fields for Antigravity (App 2.0 and `agy` CLI).
 * Returns `undefined` when `ANTIGRAVITY_AGENT !== '1'`. Omits unavailable keys
 * and records every `VIEWSESH_AGENT_*` fallback/override under `self` (REQ-HRN-019).
 */
export function readAgyFields(opts: AgyAdapterOptions): AgyFields | undefined {
  return inspectAgy(opts)?.fields;
}

/**
 * Formats the three RFC-0007 trailers (`Assisted-by`, `Agent-Session`,
 * `Agent-Attestation`) for Antigravity, enforcing pre-trim raw validation,
 * `role !== subagent` + `VIEWSESH_AGENT_AGENT` rejection (`REQ-HRN-109`),
 * `model=auto` / `> 128`-char bounds, missing-field recovery (`REQ-HRN-103`),
 * and uniform `trailers.ts` validation (`REQ-HRN-108`).
 */
export function formatAgyTrailers(opts: AgyAdapterOptions): AgyTrailersResult {
  const inspected = inspectAgy(opts);
  if (inspected === undefined) return { ok: true, detected: false };

  const { fields, rawError } = inspected;
  const fail = (error: string, missing: string[] = []): AgyTrailersResult =>
    fields.warnings !== undefined
      ? { ok: false, detected: true, fields, missing, error, warnings: fields.warnings }
      : { ok: false, detected: true, fields, missing, error };

  if (rawError !== undefined) {
    return fail(rawError);
  }

  const rawDeclaredAgent = trimAsciiOrUndef(opts.env.VIEWSESH_AGENT_AGENT);
  if (rawDeclaredAgent !== undefined && fields.role !== 'subagent') {
    return fail(
      'attest(agy): REQ-HRN-109: VIEWSESH_AGENT_AGENT is only allowed when role=subagent. Set VIEWSESH_AGENT_ROLE=subagent or clear VIEWSESH_AGENT_AGENT (POSIX: unset VIEWSESH_AGENT_AGENT; PowerShell: Remove-Item Env:VIEWSESH_AGENT_AGENT) and retry (D40ff-008).',
    );
  }

  const rawDeclaredModel = trimAsciiOrUndef(opts.env.VIEWSESH_AGENT_MODEL);
  if (rawDeclaredModel !== undefined && rawDeclaredModel.toLowerCase() === 'auto') {
    return fail(
      'attest(agy): REQ-HRN-108: VIEWSESH_AGENT_MODEL must not be placeholder "auto". Set VIEWSESH_AGENT_MODEL to a bare model token and retry (D40ff-008).',
    );
  }

  for (const key of AGY_BOUNDED_VARS) {
    const trimmed = trimAsciiOrUndef(opts.env[key]);
    if (trimmed !== undefined && trimmed.length > MAX_FIELD_LEN) {
      return fail(
        `attest(agy): REQ-HRN-108: ${key} exceeds maximum length of ${MAX_FIELD_LEN} characters (got ${trimmed.length}). Shorten ${key} and retry (D40ff-008).`,
      );
    }
  }

  const missing: string[] = [];
  if (fields.harness === undefined) missing.push('harness');
  if (fields.model === undefined) missing.push('model');
  if (fields.session === undefined) missing.push('Agent-Session');

  if (missing.length > 0) {
    const vars = missing.map((f) => REQUIRED_ENV_HINTS[f]).join(', ');
    const error =
      `attest(agy): missing required attestation field(s): ${missing.join(', ')} (REQ-HRN-103). ` +
      `Set ${vars} in the environment, or start a fresh session so SessionStart writes <git-common-dir>/agent-attestation/<conversationId>.json, then retry the commit. ` +
      `If committing as a human outside Antigravity, clear ANTIGRAVITY_AGENT (POSIX: unset ANTIGRAVITY_AGENT; PowerShell: Remove-Item Env:ANTIGRAVITY_AGENT) and retry (D40ff-008).`;
    return fail(error, missing);
  }

  const harness = fields.harness as string;
  const model = fields.model as string;
  const session = fields.session as string;
  const slashIdx = harness.indexOf('/');
  const harnessName = slashIdx === -1 ? harness : harness.slice(0, slashIdx);

  const parts = ['v=1', `harness=${harness}`, `model=${model}`];
  if (fields.effort !== undefined) parts.push(`effort=${fields.effort}`);
  if (fields.mode !== undefined) parts.push(`mode=${fields.mode}`);
  parts.push(`env=${fields.env}`, `os=${fields.os}`, `role=${fields.role}`);
  if (fields.agent !== undefined) parts.push(`agent=${fields.agent}`);
  if (fields.self.length > 0) parts.push(`self=${fields.self.join(',')}`);

  const trailers = [`Assisted-by: ${harnessName}:${model}`, `Agent-Session: ${session}`, `Agent-Attestation: ${parts.join('; ')}`];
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
    return fail(`attest(agy): ${validationErrors.join('\n')}`);
  }

  return fields.warnings !== undefined
    ? { ok: true, detected: true, fields, trailers, warnings: fields.warnings }
    : { ok: true, detected: true, fields, trailers };
}
