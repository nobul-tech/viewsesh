// Git trailer parsing and validation for the attest tool
// (RFC-0007 v1.10 REQ-HRN-018, REQ-HRN-024, REQ-HRN-102, REQ-HRN-108).
//
// `parseTrailers` reads trailers from the last paragraph of a commit message
// only, as git reads them (used by `squash-body` and `commit-msg`).
// `parseAllTrailerBlocks` and `parseTrailerBlockParagraphs` implement Option B
// for `check-commit` (REQ-HRN-102), preserving paragraph boundaries for
// per-paragraph subagent distinctness checks (REQ-HRN-108). Pure: no I/O.

/** One trailer line: its key, its raw untrimmed value (after CRLF normalization only), and the whole line. */
export type Trailer = { key: string; value: string; line: string };

/**
 * `Key: value`: a key of letters, digits and hyphens that starts with a
 * letter or digit, a colon, then at least one space. Uses `[\s\S]*` so
 * `U+2028`/`U+2029` and bare `\r` match and reach pre-trim raw validation
 * instead of silently dropping the paragraph (RFC-0007 v1.10 REQ-HRN-108).
 */
const TRAILER_LINE = /^([A-Za-z0-9][A-Za-z0-9-]*): ([\s\S]*)$/;

/** Trims ONLY ASCII spaces (`U+0020`), never hiding `\t`, `\r`, `\n`, `U+FEFF`, `U+2028`, or `U+2029`. */
export function trimAsciiSpaces(value: string): string {
  return value.replace(/^[ ]+|[ ]+$/g, '');
}

/** Splits a commit message into non-empty paragraphs separated by blank or whitespace-only lines (normalizing CRLF only). */
function splitParagraphs(message: string): string[][] {
  const paragraphs: string[][] = [];
  let current: string[] = [];
  const normalized = message.replace(/\r\n/g, '\n');
  for (const line of normalized.split('\n')) {
    if (line.trim() === '') {
      if (current.length > 0) paragraphs.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) paragraphs.push(current);
  return paragraphs;
}

/** Parses one paragraph as a trailer block; returns undefined if any line is not a trailer line. */
function parseParagraphTrailers(lines: string[]): Trailer[] | undefined {
  const trailers: Trailer[] = [];
  for (const line of lines) {
    const m = TRAILER_LINE.exec(line);
    if (m === null) return undefined;
    trailers.push({ key: m[1], value: m[2], line });
  }
  return trailers;
}

/** True when the message has at least one non-blank paragraph after the subject paragraph. */
export function hasBodyParagraphs(message: string): boolean {
  return splitParagraphs(message).length >= 2;
}

/**
 * The trailers of a commit message, read from its last paragraph only, as
 * git reads them; the subject line never holds trailers. A paragraph is a
 * run of lines between blank (or whitespace-only) lines; the last one is a
 * trailer block only when the message has more than one paragraph and every
 * line of it is a trailer line. CRLF endings are normalized; `value` retains
 * the raw untrimmed substring after `<Key>: ` so callers run pre-trim raw
 * validation before ASCII-space trimming (REQ-HRN-108).
 */
export function parseTrailers(message: string): Trailer[] {
  const paragraphs = splitParagraphs(message);
  if (paragraphs.length < 2) return [];
  return parseParagraphTrailers(paragraphs[paragraphs.length - 1]) ?? [];
}

/**
 * Option B trailer parsing for `check-commit` (RFC-0007 REQ-HRN-102, REQ-HRN-108):
 * returns each valid trailer-block paragraph after paragraph 0 separately,
 * preserving paragraph boundaries for per-paragraph subagent distinctness checks.
 */
export function parseTrailerBlockParagraphs(message: string): Trailer[][] {
  const paragraphs = splitParagraphs(message);
  if (paragraphs.length < 2) return [];
  const blocks: Trailer[][] = [];
  for (let i = 1; i < paragraphs.length; i++) {
    const block = parseParagraphTrailers(paragraphs[i]);
    if (block !== undefined) blocks.push(block);
  }
  return blocks;
}

/**
 * Option B trailer parsing for `check-commit` (RFC-0007 REQ-HRN-102):
 * collects trailers across every valid trailer-block paragraph after
 * paragraph 0 (the subject paragraph never holds trailers, and any
 * paragraph containing a non-trailer line is skipped).
 */
export function parseAllTrailerBlocks(message: string): Trailer[] {
  return parseTrailerBlockParagraphs(message).flat();
}

/** True when the trailer's key is `key`, compared without regard to case. */
export function hasKey(t: Trailer, key: string): boolean {
  return t.key.toLowerCase() === key.toLowerCase();
}

/**
 * The address of a `Signed-off-by` value: the text inside its last `<` and
 * `>`, lower-cased for comparison; undefined when the value has none.
 */
export function signoffAddress(value: string): string | undefined {
  let address: string | undefined;
  for (const m of value.matchAll(/<([^<>]*)>/g)) address = m[1].trim();
  return address === undefined || address === '' ? undefined : address.toLowerCase();
}

/** What the author rules need from one commit's trailers. */
export type TrailerFacts = {
  /** The commit carries `Agent-Attestation`. */
  attested: boolean;
  /** The commit carries at least one `Signed-off-by`. */
  signedOff: boolean;
  /** The lower-cased addresses of its `Signed-off-by` trailers. */
  signoffAddresses: string[];
};

export function trailerFacts(trailers: Trailer[]): TrailerFacts {
  const signoffs = trailers.filter((t) => hasKey(t, 'Signed-off-by'));
  return {
    attested: trailers.some((t) => hasKey(t, 'Agent-Attestation')),
    signedOff: signoffs.length > 0,
    signoffAddresses: signoffs.map((t) => signoffAddress(t.value)).filter((a): a is string => a !== undefined),
  };
}

/** Closed 9-name canonical harness allow-list (RFC-0007 v1.10 REQ-HRN-108, D8efc-004). */
export const CANONICAL_HARNESSES = ['claude-code', 'cursor-cli', 'cursor-ide', 'codex', 'gemini-cli', 'agy', 'antigravity-app', 'copilot', 'opencode'] as const;

export const CANONICAL_HARNESS_SET: ReadonlySet<string> = new Set(CANONICAL_HARNESSES);

export const MAX_FIELD_LEN = 128;
export const MAX_ASSISTED_BY_LEN = 257;

/**
 * Normative REQ-HRN-024 privacy violation detector across attestation trailers:
 * emails (`@`), POSIX absolute/home paths (`/Users/`, `/home/`, `/var/`, `/tmp/`,
 * `/etc/`, `/opt/`, `/private/`, `/root/`, leading `/` or `~/`), Windows drive or
 * UNC paths (`[A-Za-z]:\`, `[A-Za-z]:/`, `\\`), and `..` path traversal.
 */
const PATH_OR_EMAIL_RE = /(?:@|[A-Za-z]:[\\/]|^\/|(?:^|[\s:=])~\/|\\\\|\.\.|\/(?:Users|home|var|tmp|etc|opt|private|root)\/)/;

function isControlOrBidiCode(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0x061c ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x2028 && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x2069) ||
    code === 0xfeff
  );
}

function stripControlAndBidi(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    if (!isControlOrBidiCode(value.charCodeAt(i))) out += value[i];
  }
  return out;
}

/** True when `value` contains C0/C1 control chars or Unicode directional/invisible chars (REQ-HRN-108, D65ce-015). */
export function hasControlOrBidi(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    if (isControlOrBidiCode(value.charCodeAt(i))) return true;
  }
  return false;
}

/** True when a single trailer field value contains `;`, `\r`, `\n`, C0/C1 control, or Unicode directional/invisible chars. */
export function hasUnsafeTrailerChars(value: string): boolean {
  return value.includes(';') || hasControlOrBidi(value);
}

/** True when `value` violates REQ-HRN-024 privacy checks (email, POSIX/Windows/UNC path, or `..` traversal). */
export function failsPrivacyRedaction(value: string): boolean {
  return PATH_OR_EMAIL_RE.test(value);
}

/** Sanitizes an untrusted trailer value for diagnostics: strips control/bidi chars and redacts REQ-HRN-024 violations (P11). */
export function sanitizeDiagnosticValue(value: string): string {
  const cleaned = trimAsciiSpaces(stripControlAndBidi(value));
  if (failsPrivacyRedaction(value) || failsPrivacyRedaction(cleaned)) {
    return '[redacted per REQ-HRN-024]';
  }
  return cleaned.length > 80 ? `${cleaned.slice(0, 80)}...` : cleaned;
}

const ATTEST_PAIR_RE = /^([A-Za-z][A-Za-z0-9_-]*)=([^\s]+)$/;
// Version suffix `/<version>` is optional to keep historical origin/main commits
// (e.g., 60ada6c with `harness=claude-code`) and v0.0 bootstrap valid under check-commit.
export const ATTEST_HARNESS_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._+-]*)?$/;
export const ATTEST_MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$/;
const ATTEST_OS_RE = /^[A-Za-z0-9]+-[A-Za-z0-9_]+$/;
const ATTEST_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ATTEST_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const ASSISTED_TOOL_TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;

const REGENERATE_REMEDY =
  'Regenerate trailers via commit-msg, npm run attest -- agy-trailers, or npm run attest -- codex-trailers, amend the commit, and re-run';

/** Parses `"; "`-separated `key=value` pairs of an `Agent-Attestation` trailer value; returns undefined if malformed. */
export function parseAttestationPairs(value: string): Map<string, string> | undefined {
  if (hasControlOrBidi(value)) return undefined;
  const trimmed = trimAsciiSpaces(value);
  if (trimmed === '') return undefined;
  const pairs = new Map<string, string>();
  for (const raw of trimmed.split('; ')) {
    const seg = trimAsciiSpaces(raw);
    if (seg === '' || seg.includes(';')) return undefined;
    const match = ATTEST_PAIR_RE.exec(seg);
    if (match === null) return undefined;
    const [, key, val] = match;
    if (pairs.has(key)) return undefined;
    pairs.set(key, val);
  }
  return pairs;
}

/**
 * Validates one `Agent-Attestation` trailer value against RFC-0007 REQ-HRN-018,
 * REQ-HRN-024, and REQ-HRN-108: pre-trim raw safe chars, `;`-separated
 * `key=value` pairs with all six required keys (`v=1`, canonical 9-name
 * `harness`, bare non-`"auto"` `model`, `env`, `os`, and `role`), `<= 128`-char
 * bounds, `REQ-HRN-024` privacy across every key value, and `agent=` restricted
 * to `role=subagent`. Returns an error reason, or undefined when valid.
 */
export function validateAgentAttestation(value: string): string | undefined {
  if (hasControlOrBidi(value)) {
    return `REQ-HRN-108: contains disallowed control or bidi/invisible characters (${sanitizeDiagnosticValue(value)}). Strip disallowed characters, ${REGENERATE_REMEDY}`;
  }
  const trimmed = trimAsciiSpaces(value);
  if (trimmed === '') return 'empty value';
  const pairs = new Map<string, string>();
  for (const raw of trimmed.split('; ')) {
    const seg = trimAsciiSpaces(raw);
    if (seg === '') return 'empty key=value segment';
    if (seg.includes(';')) {
      return `REQ-HRN-108: contains disallowed semicolon inside Agent-Attestation key=value segment (${sanitizeDiagnosticValue(seg)}). Strip disallowed characters, ${REGENERATE_REMEDY}`;
    }
    const match = ATTEST_PAIR_RE.exec(seg);
    if (match === null) return `invalid key=value pair ${JSON.stringify(sanitizeDiagnosticValue(seg))}`;
    const [, key, val] = match;
    if (pairs.has(key)) return `duplicate key ${JSON.stringify(key)}`;
    if (failsPrivacyRedaction(val)) {
      return `REQ-HRN-108 (REQ-HRN-024): key ${JSON.stringify(key)} contains a disallowed path, email, or traversal value (${sanitizeDiagnosticValue(val)}). Remove private values, ${REGENERATE_REMEDY}`;
    }
    if (val.length > MAX_FIELD_LEN) {
      return `REQ-HRN-108: key ${JSON.stringify(key)} exceeds maximum length of ${MAX_FIELD_LEN} characters (got ${val.length}). Shorten the field value, ${REGENERATE_REMEDY}`;
    }
    pairs.set(key, val);
  }
  const version = pairs.get('v');
  if (version !== '1') {
    return version === undefined ? 'missing required key v=1' : `unsupported schema version v=${sanitizeDiagnosticValue(version)} (expected v=1)`;
  }
  const harness = pairs.get('harness');
  if (harness === undefined || harness === '') return 'missing or invalid required key harness=<name[/version]>';
  const slashIdx = harness.indexOf('/');
  const baseHarness = slashIdx === -1 ? harness : harness.slice(0, slashIdx);
  if (!ATTEST_HARNESS_RE.test(harness) || !CANONICAL_HARNESS_SET.has(baseHarness)) {
    return `REQ-HRN-108: non-canonical or invalid harness ${sanitizeDiagnosticValue(harness)}; allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. ${REGENERATE_REMEDY}`;
  }
  const model = pairs.get('model');
  if (model === undefined) return 'missing or invalid required key model=<id>';
  if (!ATTEST_MODEL_RE.test(model) || model.toLowerCase() === 'auto') {
    return `REQ-HRN-108: invalid model ${sanitizeDiagnosticValue(model)} (expected bare non-"auto" model token matching ^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$ without "/"). Pass a bare non-"auto" model without "/", ${REGENERATE_REMEDY}`;
  }
  const env = pairs.get('env');
  if (env === undefined || !ATTEST_ENVS.has(env)) {
    return env === undefined ? 'missing required key env=<local|cloud|ci>' : `invalid env=${sanitizeDiagnosticValue(env)} (expected local, cloud, or ci)`;
  }
  const os = pairs.get('os');
  if (os === undefined || !ATTEST_OS_RE.test(os)) return 'missing or invalid required key os=<platform>-<arch>';
  const role = pairs.get('role');
  if (role === undefined || !ATTEST_ROLES.has(role)) {
    return role === undefined ? 'missing required key role=<session|subagent>' : `invalid role=${sanitizeDiagnosticValue(role)} (expected session or subagent)`;
  }
  if (pairs.has('agent') && role !== 'subagent') {
    return `REQ-HRN-108: agent= is only allowed when role=subagent (got role=${role}). Remove agent= when role=session, ${REGENERATE_REMEDY}`;
  }
  return undefined;
}

/**
 * Validates one `Assisted-by` trailer value against RFC-0007 REQ-HRN-018,
 * REQ-HRN-024, and REQ-HRN-108: pre-trim raw safe chars, `<= 257` chars total,
 * `REQ-HRN-024` privacy, bare 9-name canonical `<harness>:<model>` (no
 * `/<version>`, bare non-`"auto"` model `<= 128` chars, optional space-separated
 * tool tokens). Returns an error reason, or undefined when valid.
 */
export function validateAssistedBy(value: string): string | undefined {
  if (hasUnsafeTrailerChars(value)) {
    return `REQ-HRN-108: contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(value)}). Strip disallowed characters, ${REGENERATE_REMEDY}`;
  }
  const trimmed = trimAsciiSpaces(value);
  if (trimmed === '') return 'empty value';
  if (trimmed.length > MAX_ASSISTED_BY_LEN) {
    return `REQ-HRN-108: Assisted-by exceeds maximum length of ${MAX_ASSISTED_BY_LEN} characters (got ${trimmed.length}). Shorten the value, ${REGENERATE_REMEDY}`;
  }
  if (failsPrivacyRedaction(trimmed)) {
    return `REQ-HRN-108 (REQ-HRN-024): Assisted-by contains a disallowed path, email, or traversal value (${sanitizeDiagnosticValue(trimmed)}). Remove private values, ${REGENERATE_REMEDY}`;
  }
  const tokens = trimmed.split(/[ ]+/);
  const firstToken = tokens[0] ?? '';
  const colonIdx = firstToken.indexOf(':');
  if (colonIdx <= 0) {
    return `expected "<harness>:<model>" (got ${JSON.stringify(sanitizeDiagnosticValue(trimmed))})`;
  }
  const prefix = firstToken.slice(0, colonIdx);
  const modelPart = firstToken.slice(colonIdx + 1);
  if (prefix.includes('/') || !CANONICAL_HARNESS_SET.has(prefix)) {
    return `REQ-HRN-108: non-canonical Assisted-by harness prefix ${sanitizeDiagnosticValue(prefix)} (bare canonical name without /<version> required); allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. ${REGENERATE_REMEDY}`;
  }
  if (modelPart === '') {
    return `expected "<harness>:<model>" (got ${JSON.stringify(sanitizeDiagnosticValue(trimmed))})`;
  }
  if (failsPrivacyRedaction(modelPart)) {
    return `REQ-HRN-108 (REQ-HRN-024): Assisted-by model contains a disallowed path, email, or traversal value (${sanitizeDiagnosticValue(modelPart)}). Remove private values, ${REGENERATE_REMEDY}`;
  }
  if (modelPart.length > MAX_FIELD_LEN) {
    return `REQ-HRN-108: Assisted-by model exceeds maximum length of ${MAX_FIELD_LEN} characters (got ${modelPart.length}). Shorten the model value, ${REGENERATE_REMEDY}`;
  }
  if (!ATTEST_MODEL_RE.test(modelPart) || modelPart.toLowerCase() === 'auto') {
    return `REQ-HRN-108: invalid Assisted-by model ${sanitizeDiagnosticValue(modelPart)} (expected bare non-"auto" model token matching ^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$ without "/"). Pass a bare non-"auto" model without "/", ${REGENERATE_REMEDY}`;
  }
  for (const tok of tokens.slice(1)) {
    if (failsPrivacyRedaction(tok)) {
      return `REQ-HRN-108 (REQ-HRN-024): Assisted-by tool token contains a disallowed path, email, or traversal value (${sanitizeDiagnosticValue(tok)}). Remove private values, ${REGENERATE_REMEDY}`;
    }
    if (!ASSISTED_TOOL_TOKEN_RE.test(tok)) {
      return `expected "<harness>:<model>" (got ${JSON.stringify(sanitizeDiagnosticValue(trimmed))})`;
    }
  }
  return undefined;
}

/**
 * Validates RFC-0007 REQ-HRN-108 `Agent-Session` raw safe chars, `REQ-HRN-024`
 * privacy, `<= 128`-char bound, and per-paragraph subagent distinctness. When
 * `singleSessionParagraphOnly` is true (`check-commit`), flattened
 * multi-`Agent-Session` paragraphs skip the cross-session collision check.
 */
export function validateSubagentDistinctness(trailers: Trailer[], singleSessionParagraphOnly: boolean): string[] {
  const findings: string[] = [];
  const sessions = new Set<string>();
  for (const t of trailers) {
    if (!hasKey(t, 'Agent-Session')) continue;
    if (hasUnsafeTrailerChars(t.value)) {
      findings.push(
        `REQ-HRN-108: Agent-Session contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(t.value)}). Strip disallowed characters, ${REGENERATE_REMEDY}`,
      );
      continue;
    }
    const trimmed = trimAsciiSpaces(t.value);
    if (failsPrivacyRedaction(trimmed)) {
      findings.push(
        `REQ-HRN-108 (REQ-HRN-024): Agent-Session contains a disallowed path, email, or traversal value (${sanitizeDiagnosticValue(trimmed)}). Remove private values, ${REGENERATE_REMEDY}`,
      );
      continue;
    }
    if (trimmed.length > MAX_FIELD_LEN) {
      findings.push(
        `REQ-HRN-108: Agent-Session exceeds maximum length of ${MAX_FIELD_LEN} characters (got ${trimmed.length}). Shorten the value, ${REGENERATE_REMEDY}`,
      );
      continue;
    }
    const norm = trimmed.toLowerCase();
    if (norm !== '') sessions.add(norm);
  }
  if (sessions.size === 0) return findings;
  if (singleSessionParagraphOnly && sessions.size !== 1) return findings;

  for (const t of trailers) {
    if (!hasKey(t, 'Agent-Attestation')) continue;
    const pairs = parseAttestationPairs(t.value);
    if (pairs === undefined) continue;
    if (pairs.get('role') !== 'subagent') continue;
    const agent = pairs.get('agent');
    if (agent === undefined || agent === '') continue;
    if (sessions.has(agent.toLowerCase())) {
      findings.push(
        `REQ-HRN-108: Agent-Attestation role=subagent agent=${sanitizeDiagnosticValue(agent)} collides with Agent-Session. Set Agent-Session to the root session ID and agent to the distinct subagent or mission ID, amend the commit, and re-run`,
      );
    }
  }
  return findings;
}
