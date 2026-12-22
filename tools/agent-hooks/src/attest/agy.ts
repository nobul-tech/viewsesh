// Antigravity (agy CLI and Antigravity App 2.0) attestation adapter
// (RFC-0007 v1.4 REQ-HRN-103, REQ-HRN-019, REQ-HRN-024; D40ff-001, D40ff-008;
// research 40ff-1 section 6).
//
// Reads verified `ANTIGRAVITY_*` environment variables and the `SessionStart`
// session file `<git-common-dir>/agent-attestation/<conversationId>.json`,
// accepts `VIEWSESH_AGENT_*` declarations under `self`, excludes internal paths
// and identifiers (`ANTIGRAVITY_APP_DATA_DIR`, `ANTIGRAVITY_TRAJECTORY_ID`,
// `ANTIGRAVITY_PROJECT_ID`, `ANTIGRAVITY_AGENTAPI_EXE`), and validates every
// emitted field against REQ-HRN-024 (no host, user, path, or email).

import fs from 'node:fs';
import path from 'node:path';
import { CANONICAL_HARNESS_SET, hasUnsafeTrailerChars } from './trailers.ts';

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
  /** Injectable file reader (defaults to `fs.readFileSync(filePath, 'utf8')`). */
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

const SAFE_HARNESS_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const SAFE_VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const SAFE_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const EFFORT_SUFFIX_RE = /^.+-(low|medium|high|xhigh|max)$/i;
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const ALLOWED_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);

/** Canonical order for keys listed in `self=...`. */
const SELF_ORDER = ['harness', 'model', 'effort', 'mode', 'env', 'role', 'agent', 'session'] as const;

const REQUIRED_ENV_HINTS: Record<string, string> = {
  harness: 'VIEWSESH_AGENT_HARNESS',
  model: 'VIEWSESH_AGENT_MODEL',
  'Agent-Session': 'VIEWSESH_AGENT_SESSION',
};

/** Returns trimmed value when safe under REQ-HRN-024 (no path, email, whitespace, control/bidi, or trailer delimiter). */
function safeToken(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  if (hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.includes('..') || !SAFE_TOKEN_RE.test(trimmed)) return undefined;
  return trimmed;
}

/** Returns trimmed canonical `<name>/<version>` harness string when safe under REQ-HRN-024 and REQ-HRN-107. */
function safeHarness(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  if (hasUnsafeTrailerChars(raw)) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.includes('..') || !SAFE_HARNESS_RE.test(trimmed)) return undefined;
  const baseName = trimmed.slice(0, trimmed.indexOf('/'));
  if (!CANONICAL_HARNESS_SET.has(baseName)) return undefined;
  return trimmed;
}

/** Maps `ANTIGRAVITY_LS_VERSION` (`cli-<ver>` or `hub-<ver>`) to RFC-0007 `harness`. */
function parseLsVersion(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed.startsWith('cli-')) {
    const ver = trimmed.slice('cli-'.length);
    return SAFE_VERSION_RE.test(ver) && !ver.includes('..') ? `agy/${ver}` : undefined;
  }
  if (trimmed.startsWith('hub-')) {
    const ver = trimmed.slice('hub-'.length);
    return SAFE_VERSION_RE.test(ver) && !ver.includes('..') ? `antigravity-app/${ver}` : undefined;
  }
  return undefined;
}

/** Parses `ANTIGRAVITY_SOURCE_METADATA` JSON safely; returns undefined when absent or invalid. */
function parseSourceMetadata(raw: string | undefined): { conversationId?: string; rootConversationId?: string } | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined;
  const obj = parsed as Record<string, unknown>;
  const conversationId = safeToken(obj.conversationId);
  const rootConversationId = safeToken(obj.rootConversationId);
  if (conversationId === undefined || rootConversationId === undefined) return undefined;
  return { conversationId, rootConversationId };
}

function usableSessionModel(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed === '' || trimmed.toLowerCase() === 'auto' ? undefined : trimmed;
}

/** Reads `<git-common-dir>/agent-attestation/<conversationId>.json` safely (<= 64 KiB, regular non-symlink file); accepts `"modelName"` (preferred) and `"model"`, skipping `"auto"`, and returns sanitized warnings on rejected or malformed files (REQ-HRN-071, REQ-HRN-024). */
function readSessionFile(
  gitCommonDir: string | undefined,
  conversationId: string | undefined,
  customReadFile: ((filePath: string) => string) | undefined,
): { data: AgySessionData; warnings: string[] } {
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
          `attest(agy): warning: skipping ${literalFile} (unreadable session file). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
        );
      }
      return { data: {}, warnings };
    }
  } else {
    let st: fs.Stats;
    try {
      st = fs.lstatSync(target);
    } catch (err) {
      if ((err as { code?: unknown }).code !== 'ENOENT') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (cannot stat session file). Check permissions, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
        );
      }
      return { data: {}, warnings };
    }
    if (st.isSymbolicLink() || !st.isFile()) {
      warnings.push(
        `attest(agy): warning: skipping ${literalFile} (symlink or non-regular file). Replace or remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
      );
      return { data: {}, warnings };
    }
    if (st.size > MAX_SESSION_FILE_BYTES) {
      warnings.push(
        `attest(agy): warning: skipping ${literalFile} (oversized; exceeds 65,536 bytes). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
      );
      return { data: {}, warnings };
    }
    try {
      raw = fs.readFileSync(target, 'utf8');
    } catch (err) {
      if ((err as { code?: unknown }).code !== 'ENOENT') {
        warnings.push(
          `attest(agy): warning: skipping ${literalFile} (unreadable session file). Check permissions, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
        );
      }
      return { data: {}, warnings };
    }
  }

  if (Buffer.byteLength(raw, 'utf8') > MAX_SESSION_FILE_BYTES) {
    warnings.push(
      `attest(agy): warning: skipping ${literalFile} (oversized; exceeds 65,536 bytes). Remove the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
    );
    return { data: {}, warnings };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    warnings.push(
      `attest(agy): warning: skipping ${literalFile} (malformed JSON). Remove or repair the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
    );
    return { data: {}, warnings };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    warnings.push(
      `attest(agy): warning: skipping ${literalFile} (non-object JSON value). Remove or repair the file, start a fresh session, or set VIEWSESH_AGENT_MODEL (REQ-HRN-071, D40ff-008).`,
    );
    return { data: {}, warnings };
  }
  const obj = parsed as Record<string, unknown>;
  return {
    data: {
      modelName: usableSessionModel(obj.modelName) ?? usableSessionModel(obj.model),
      rootConversationId: safeToken(obj.rootConversationId),
      conversationId: safeToken(obj.conversationId),
    },
    warnings,
  };
}

function isCiSet(ci: string | undefined): boolean {
  if (ci === undefined) return false;
  const v = ci.trim().toLowerCase();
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

/**
 * Extracts RFC-0007 attestation fields for Antigravity (App 2.0 and `agy` CLI).
 * Returns `undefined` when `ANTIGRAVITY_AGENT !== '1'`. Omits unavailable keys
 * and records every `VIEWSESH_AGENT_*` fallback/override under `self` (REQ-HRN-019).
 */
export function readAgyFields(opts: AgyAdapterOptions): AgyFields | undefined {
  const { env } = opts;
  if (!isAntigravityEnv(env)) return undefined;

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
  const { data: sessionData, warnings } = readSessionFile(opts.gitCommonDir, conversationId, opts.readFile);
  const metadataRaw = env.ANTIGRAVITY_SOURCE_METADATA;
  const metadata = parseSourceMetadata(metadataRaw);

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
    (metadataRaw === undefined || metadataRaw.trim() === '') &&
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
      agent = declaredAgent;
      selfSet.add('agent');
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
    if (declaredModel !== undefined) {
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

  return warnings.length > 0
    ? { harness, model, effort, mode, env: runEnv, os: osValue, role, agent, session, self, warnings }
    : { harness, model, effort, mode, env: runEnv, os: osValue, role, agent, session, self };
}

/**
 * Formats the three RFC-0007 trailers (`Assisted-by`, `Agent-Session`,
 * `Agent-Attestation`) for Antigravity, or returns an actionable failure
 * listing every missing required field (`harness`, `model`, `Agent-Session`)
 * and recovery steps (REQ-HRN-103, D40ff-008).
 */
export function formatAgyTrailers(opts: AgyAdapterOptions): AgyTrailersResult {
  const fields = readAgyFields(opts);
  if (fields === undefined) return { ok: true, detected: false };

  const missing: string[] = [];
  if (fields.harness === undefined) missing.push('harness');
  if (fields.model === undefined) missing.push('model');
  if (fields.session === undefined) missing.push('Agent-Session');

  if (missing.length > 0) {
    const vars = missing.map((f) => REQUIRED_ENV_HINTS[f]).join(', ');
    const error = `attest(agy): missing required attestation field(s): ${missing.join(', ')} (REQ-HRN-103). Set ${vars} in the environment, or start a fresh session so SessionStart writes <git-common-dir>/agent-attestation/<conversationId>.json, then retry the commit (D40ff-008).`;
    return fields.warnings !== undefined
      ? { ok: false, detected: true, fields, missing, error, warnings: fields.warnings }
      : { ok: false, detected: true, fields, missing, error };
  }

  const harness = fields.harness as string;
  const model = fields.model as string;
  const session = fields.session as string;
  const harnessName = harness.slice(0, harness.indexOf('/'));

  const parts = ['v=1', `harness=${harness}`, `model=${model}`];
  if (fields.effort !== undefined) parts.push(`effort=${fields.effort}`);
  if (fields.mode !== undefined) parts.push(`mode=${fields.mode}`);
  parts.push(`env=${fields.env}`, `os=${fields.os}`, `role=${fields.role}`);
  if (fields.agent !== undefined) parts.push(`agent=${fields.agent}`);
  if (fields.self.length > 0) parts.push(`self=${fields.self.join(',')}`);

  const trailers = [`Assisted-by: ${harnessName}:${model}`, `Agent-Session: ${session}`, `Agent-Attestation: ${parts.join('; ')}`];
  return fields.warnings !== undefined
    ? { ok: true, detected: true, fields, trailers, warnings: fields.warnings }
    : { ok: true, detected: true, fields, trailers };
}
