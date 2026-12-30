// Five-step inline pre-emission validator (REQ-HOK-608), pre-validated static
// fail-open wire builders (REQ-HOK-605, REQ-HOK-608), and native surface reach
// evidence validation (REQ-HOK-607) (RFC-0042; D40ff-008, D8326-024, D1062-005).

import { DISALLOWED_INVISIBLE_BIDI_SET, redactP11, scanP11 } from '../../../repo-check/src/p11.ts';

export const MAX_WIRE_PAYLOAD_BYTES = 7_168;
export const MAX_CURSOR_USER_MESSAGE_BYTES = 200;
export const MAX_COMBINED_OUTPUT_BYTES = 8_192;

export type IssuePreflightHarness = 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
export type IssuePreflightSurface = 'cli' | 'tui' | 'app' | 'desktop';
export type IssuePreflightOperation = 'create' | 'edit' | 'mcp';

export interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface PreEmissionCheckInput {
  harness: IssuePreflightHarness;
  stdout: string;
  stderr: string;
  cursorEvent?: 'preToolUse' | 'beforeShellExecution';
}

export interface PreEmissionValidationResult {
  ok: boolean;
  failedStep?: 1 | 2 | 3 | 4 | 5;
  message?: string;
}

export interface ReachEvidenceRecord {
  harness: IssuePreflightHarness;
  surface: IssuePreflightSurface;
  osArch: string;
  harnessBuild: string;
  gitObjectFormat: 'sha256' | 'sha1';
  deniedInvalidGhIssue: boolean;
  allowedBenignGhView: boolean;
  allowedBenignMcpRead: boolean;
  cursorMcpDenyPrecedenceProof?: boolean;
}

const VALID_HARNESSES: ReadonlySet<string> = new Set(['claude-code', 'cursor', 'antigravity', 'codex', 'opencode']);
const VALID_SURFACES: ReadonlySet<string> = new Set(['cli', 'tui', 'app', 'desktop']);

/** Session-relative shorthand patterns aligned with RFC-0041 REF-0041-05 (D8326-024). */
const SHORTHAND_PATTERNS: readonly RegExp[] = [
  /\bM[0-9a-f]{4}-\d{3}\b/,
  /\bmission\s+[0-9a-f]{4}-\d+\b/i,
  /\bRFI\s+[0-9a-f]{4}-\d+\b/i,
  /\bSession\s+[0-9a-f]{4}\b/i,
  /\bnote\s+[0-9a-f]{4}-\d+\b/i,
  /\bWave\s+[A-Za-z0-9]+\b/,
];

const URL_MASK_RE = /https?:\/\/[^\s"'<>]+/gi;
const WIN_DRIVE_PATH_RE = /(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s"'<>|]+/;
const WIN_UNC_OR_DEVICE_RE = /(?:^|[\s"'([=])(?:\\\\|\/\/)[?.A-Za-z0-9_-]+[\\/][^\s"'<>|]+/;
const POSIX_KNOWN_ROOT_RE =
  /(?:^|[\s"'([=])\/(?:tmp|var|etc|opt|usr|bin|sbin|private|Volumes|System|Library|proc|sys|dev|run|mnt|root|home|Users|cygdrive|nix|srv|boot|lib)(?:\/[^\s"'<>|]*)?(?=$|[\s"'.,;:)\]])/i;
const POSIX_MULTI_SEG_ABS_RE = /(?:^|[\s"'([=])\/[A-Za-z0-9._-]+\/[A-Za-z0-9._/-]+/;

const STATIC_BASE_WARNING =
  'issue-preflight warning: local hook failed open; .github/workflows/issues.yml remains active. ' +
  'Owner: hook maintainer. Fix: inspect issue-preflight logs and wire output. Retest: npm run check.';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Step 1 raw char-code scan (REQ-HOK-608(1)):
 * - permits `\t` (U+0009) and `\n` (U+000A)
 * - rejects NUL (U+0000), CR (U+000D, both bare and in CRLF), all other C0 (U+0001-0008, U+000B-001F),
 *   DEL (U+007F), C1 (U+0080-009F)
 * - rejects lone UTF-16 surrogates (invalid UTF-8)
 * - rejects all 24 RFC-0007 REQ-HRN-108 invisible/directional/line-separator code points (D1062-005).
 */
export function findDisallowedRawCharCode(text: string): string | null {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= text.length) return `U+${code.toString(16).toUpperCase().padStart(4, '0')} (lone high surrogate)`;
      const low = text.charCodeAt(i + 1);
      if (low < 0xdc00 || low > 0xdfff) return `U+${code.toString(16).toUpperCase().padStart(4, '0')} (lone high surrogate)`;
      i += 1;
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      return `U+${code.toString(16).toUpperCase().padStart(4, '0')} (lone low surrogate)`;
    }
    if (DISALLOWED_INVISIBLE_BIDI_SET.has(code)) {
      return `U+${code.toString(16).toUpperCase().padStart(4, '0')} (disallowed invisible/bidi)`;
    }
    if (code !== 0x09 && code !== 0x0a && ((code >= 0x00 && code <= 0x1f) || (code >= 0x7f && code <= 0x9f))) {
      return `U+${code.toString(16).toUpperCase().padStart(4, '0')} (disallowed control)`;
    }
  }
  return null;
}

/** Strips every Step-1-disallowed code unit (CR, NUL, C0/C1, lone surrogates, 24 bidi) from text. */
export function stripDisallowedStep1Chars(text: string): string {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 < text.length) {
        const low = text.charCodeAt(i + 1);
        if (low >= 0xdc00 && low <= 0xdfff) {
          out.push(text.slice(i, i + 2));
          i += 1;
        }
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) continue;
    if (DISALLOWED_INVISIBLE_BIDI_SET.has(code)) continue;
    if (code === 0x0d) continue;
    if (code !== 0x09 && code !== 0x0a && ((code >= 0x00 && code <= 0x1f) || (code >= 0x7f && code <= 0x9f))) continue;
    out.push(text[i]);
  }
  return out.join('');
}

function collectJsonStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectJsonStrings(item, out);
    return;
  }
  if (isPlainObject(value)) {
    for (const v of Object.values(value)) collectJsonStrings(v, out);
  }
}

function validateHarnessStdoutSchema(
  harness: IssuePreflightHarness,
  parsed: unknown,
  cursorEvent: 'preToolUse' | 'beforeShellExecution' | undefined,
): string | null {
  if (!isPlainObject(parsed)) return 'stdout JSON root must be a plain object';
  const keys = Object.keys(parsed).sort();

  if (harness === 'antigravity') {
    if (keys.length !== 2 || keys[0] !== 'decision' || keys[1] !== 'reason') {
      return 'antigravity stdout JSON must contain exact keys decision and reason';
    }
    if (parsed.decision !== 'deny') {
      return 'antigravity stdout JSON must only emit decision: "deny" (allow uses empty stdout)';
    }
    if (typeof parsed.reason !== 'string' || parsed.reason.length === 0) {
      return 'antigravity stdout JSON reason must be a non-empty string';
    }
    return null;
  }

  if (harness === 'cursor') {
    if (cursorEvent === 'preToolUse') {
      return 'cursor PreToolUse wire format must leave stdout empty';
    }
    if (keys.length !== 3 || keys[0] !== 'agent_message' || keys[1] !== 'permission' || keys[2] !== 'user_message') {
      return 'cursor beforeShellExecution stdout JSON must contain exact keys permission, user_message, and agent_message';
    }
    if (parsed.permission !== 'deny') {
      return 'cursor beforeShellExecution stdout JSON permission must be "deny"';
    }
    if (typeof parsed.user_message !== 'string' || parsed.user_message.length === 0) {
      return 'cursor beforeShellExecution user_message must be a non-empty string';
    }
    if (Buffer.byteLength(parsed.user_message, 'utf8') > MAX_CURSOR_USER_MESSAGE_BYTES) {
      return `cursor beforeShellExecution user_message exceeds ${MAX_CURSOR_USER_MESSAGE_BYTES} bytes`;
    }
    if (typeof parsed.agent_message !== 'string' || parsed.agent_message.length === 0) {
      return 'cursor beforeShellExecution agent_message must be a non-empty string';
    }
    return null;
  }

  if (harness === 'codex') {
    if (keys.length === 0) return null;
    for (const k of keys) {
      if (k !== 'hookSpecificOutput' && k !== 'systemMessage') {
        return `codex stdout JSON contains unexpected key "${k}"`;
      }
    }
    if ('systemMessage' in parsed) {
      if (typeof parsed.systemMessage !== 'string' || parsed.systemMessage.length === 0) {
        return 'codex systemMessage must be a non-empty string';
      }
    }
    if ('hookSpecificOutput' in parsed) {
      const hso = parsed.hookSpecificOutput;
      if (!isPlainObject(hso)) return 'codex hookSpecificOutput must be a plain object';
      if (hso.hookEventName !== 'PreToolUse') return 'codex hookSpecificOutput.hookEventName must be "PreToolUse"';
      const hsoKeys = Object.keys(hso);
      for (const hk of hsoKeys) {
        if (hk !== 'hookEventName' && hk !== 'permissionDecision' && hk !== 'permissionDecisionReason' && hk !== 'additionalContext') {
          return `codex hookSpecificOutput contains unexpected key "${hk}"`;
        }
      }
      if ('permissionDecision' in hso) {
        if (hso.permissionDecision !== 'deny') return 'codex permissionDecision must be "deny"';
        if (typeof hso.permissionDecisionReason !== 'string' || hso.permissionDecisionReason.length === 0) {
          return 'codex permissionDecisionReason must be a non-empty string';
        }
      }
    }
    return null;
  }

  if (harness === 'opencode') {
    return null;
  }

  return 'claude-code wire format must leave stdout empty';
}

function hasDisallowedStep5Token(text: string): string | null {
  for (const re of SHORTHAND_PATTERNS) {
    if (re.test(text)) return 'session-relative shorthand detected (D8326-024)';
  }
  const maskedUrls = text.replace(URL_MASK_RE, '<url>');
  if (WIN_DRIVE_PATH_RE.test(maskedUrls)) return 'non-repo Windows absolute path detected';
  if (WIN_UNC_OR_DEVICE_RE.test(maskedUrls)) return 'non-repo UNC or device path detected';
  if (POSIX_KNOWN_ROOT_RE.test(maskedUrls)) return 'non-repo POSIX absolute path detected';
  if (POSIX_MULTI_SEG_ABS_RE.test(maskedUrls)) return 'non-repo POSIX absolute path detected';
  return null;
}

/**
 * Five-step inline pre-emission validator (RFC-0042 REQ-HOK-608):
 * 1) Valid UTF-8 permitting LF/TAB; rejects NUL, CR/CRLF, other C0, C1, lone surrogates, and all 24 REQ-HRN-108 chars.
 * 2) Valid JSON matching the active harness output schema when stdout is non-empty.
 * 3) Combined serialized UTF-8 byte length <= 8,192 bytes.
 * 4) Shared P11 check (`scanP11`) detecting zero home paths, non-allow-listed emails, secrets, or transcript envelopes.
 * 5) Permanent IDs only (zero D8326-024 shorthand) and safe repo-relative / `<scratch>/<basename>` / `<body-file>` tokens only.
 */
export function validatePreEmission(input: PreEmissionCheckInput): PreEmissionValidationResult {
  // Parse stdout JSON upfront (if non-empty) so Step 1/4/5 also inspect unescaped JSON string values (e.g. `\r`, `C:\\temp\\...`).
  let parsedStdout: unknown;
  let stdoutParsedOk = false;
  const jsonStrings: string[] = [];

  if (input.stdout !== '') {
    try {
      parsedStdout = JSON.parse(input.stdout);
      stdoutParsedOk = true;
      collectJsonStrings(parsedStdout, jsonStrings);
    } catch {
      stdoutParsedOk = false;
    }
  }

  // Step 1: raw UTF-8 + C0/C1/CR/lone-surrogate/24-bidi across raw streams and parsed JSON string values.
  for (const text of [input.stdout, input.stderr, ...jsonStrings]) {
    const bad = findDisallowedRawCharCode(text);
    if (bad !== null) {
      return {
        ok: false,
        failedStep: 1,
        message: `REQ-HOK-608 step 1 failed (${bad}). Owner: hook maintainer. Fix: sanitize hook output before emission. Retest: npm run check.`,
      };
    }
  }

  // Step 2: active harness JSON schema validation when stdout is non-empty.
  if (input.stdout !== '') {
    if (input.harness === 'claude-code' || (input.harness === 'cursor' && input.cursorEvent === 'preToolUse')) {
      return {
        ok: false,
        failedStep: 2,
        message: `REQ-HOK-608 step 2 failed (${input.harness} must leave stdout empty). Owner: hook maintainer. Fix: emit denial on stderr. Retest: npm run check.`,
      };
    }
    if (!stdoutParsedOk) {
      return {
        ok: false,
        failedStep: 2,
        message: 'REQ-HOK-608 step 2 failed (stdout is not valid JSON). Owner: hook maintainer. Fix: serialize valid harness JSON. Retest: npm run check.',
      };
    }
    const schemaErr = validateHarnessStdoutSchema(input.harness, parsedStdout, input.cursorEvent);
    if (schemaErr !== null) {
      return {
        ok: false,
        failedStep: 2,
        message: `REQ-HOK-608 step 2 failed (${schemaErr}). Owner: hook maintainer. Fix: conform to RFC-0042 wire schema. Retest: npm run check.`,
      };
    }
  }

  // Step 3: combined serialized UTF-8 byte length <= 8,192 bytes.
  const totalBytes = Buffer.byteLength(input.stdout, 'utf8') + Buffer.byteLength(input.stderr, 'utf8');
  if (totalBytes > MAX_COMBINED_OUTPUT_BYTES) {
    return {
      ok: false,
      failedStep: 3,
      message: `REQ-HOK-608 step 3 failed (combined output ${totalBytes} bytes exceeds ${MAX_COMBINED_OUTPUT_BYTES} bytes). Owner: hook maintainer. Fix: bound formatted wire payload <= 7,168 bytes. Retest: npm run check.`,
    };
  }

  // Step 4: shared P11 redaction check across raw streams and parsed JSON string values.
  for (const text of [input.stdout, input.stderr, ...jsonStrings]) {
    if (text === '') continue;
    const p11Findings = scanP11(text);
    if (p11Findings.length > 0) {
      return {
        ok: false,
        failedStep: 4,
        message: `REQ-HOK-608 step 4 failed (P11 ${p11Findings[0].kind} detected). Owner: hook maintainer. Fix: redact P11 fields via shared helper before emission. Retest: npm run check.`,
      };
    }
  }

  // Step 5: permanent IDs (zero D8326-024 shorthand) and safe path tokens only.
  for (const text of [input.stdout, input.stderr, ...jsonStrings]) {
    if (text === '') continue;
    const step5Err = hasDisallowedStep5Token(text);
    if (step5Err !== null) {
      return {
        ok: false,
        failedStep: 5,
        message: `REQ-HOK-608 step 5 failed (${step5Err}). Owner: hook maintainer. Fix: emit permanent IDs and repo-relative, <scratch>/<basename>, or <body-file> tokens only. Retest: npm run check.`,
      };
    }
  }

  return { ok: true };
}

function harnessForVia(via: 'claude' | 'cursor' | 'agy' | 'codex'): IssuePreflightHarness {
  if (via === 'claude') return 'claude-code';
  if (via === 'agy') return 'antigravity';
  return via;
}

/**
 * Builds a pre-validated static fail-open warning in the harness's Warn-allow wire format
 * (REQ-HOK-605, REQ-HOK-608).
 */
export function staticFailOpenWire(via: 'claude' | 'cursor' | 'agy' | 'codex', detail?: string): WireResponse {
  let msg = STATIC_BASE_WARNING;
  if (typeof detail === 'string' && detail.trim() !== '') {
    const cleanDetail = stripDisallowedStep1Chars(redactP11(detail)).replace(/\s+/g, ' ').trim().slice(0, 140);
    if (cleanDetail !== '') {
      const candidate =
        `issue-preflight warning (${cleanDetail}): local hook failed open; .github/workflows/issues.yml remains active. ` +
        'Owner: hook maintainer. Fix: inspect issue-preflight logs and configuration. Retest: npm run check.';
      const probeWire: WireResponse =
        via === 'codex'
          ? { exitCode: 0, stdout: `${JSON.stringify({ systemMessage: candidate })}\n`, stderr: '' }
          : { exitCode: 0, stdout: '', stderr: `${candidate}\n` };
      if (validatePreEmission({ harness: harnessForVia(via), stdout: probeWire.stdout, stderr: probeWire.stderr }).ok) {
        msg = candidate;
      }
    }
  }

  if (via === 'codex') {
    return { exitCode: 0, stdout: `${JSON.stringify({ systemMessage: msg })}\n`, stderr: '' };
  }
  return { exitCode: 0, stdout: '', stderr: `${msg}\n` };
}

/**
 * Validates native surface reach proof records required before activating `enforce`
 * mode on a harness surface (RFC-0042 REQ-HOK-607; D65ce-038, D65ce-053).
 */
export function validateReachEvidence(record: unknown): { ok: boolean; errors: string[] } {
  if (!isPlainObject(record)) {
    return { ok: false, errors: ['reach evidence record must be a plain object'] };
  }
  const errors: string[] = [];

  if (typeof record.harness !== 'string' || !VALID_HARNESSES.has(record.harness)) {
    errors.push('harness must be one of claude-code, cursor, antigravity, codex, opencode');
  }
  if (typeof record.surface !== 'string' || !VALID_SURFACES.has(record.surface)) {
    errors.push('surface must be one of cli, tui, app, desktop');
  }
  if (typeof record.osArch !== 'string' || record.osArch.trim() === '') {
    errors.push('osArch must be a non-empty string');
  }
  if (typeof record.harnessBuild !== 'string' || record.harnessBuild.trim() === '') {
    errors.push('harnessBuild must be a non-empty string');
  }
  if (record.gitObjectFormat !== 'sha256' && record.gitObjectFormat !== 'sha1') {
    errors.push('gitObjectFormat must be "sha256" or "sha1" (D65ce-053)');
  }
  if (record.deniedInvalidGhIssue !== true) {
    errors.push('deniedInvalidGhIssue must be true');
  }
  if (record.allowedBenignGhView !== true) {
    errors.push('allowedBenignGhView must be true');
  }
  if (record.allowedBenignMcpRead !== true) {
    errors.push('allowedBenignMcpRead must be true');
  }
  if (record.harness === 'cursor' && record.cursorMcpDenyPrecedenceProof !== true) {
    errors.push('cursor reach evidence requires cursorMcpDenyPrecedenceProof: true (#275 precedence proof)');
  }

  return { ok: errors.length === 0, errors };
}
