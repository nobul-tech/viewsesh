// Git trailer parsing for the attest tool (RFC-0007 v1.4, "Squash merges").
//
// `parseTrailers` reads trailers from the last paragraph of a commit message
// only, as git reads them (used by `squash-body`). `parseAllTrailerBlocks`
// implements Option B for `check-commit` (REQ-HRN-102): collecting trailers
// across every valid trailer-block paragraph after paragraph 0. Pure: no I/O.

/** One trailer line: its key and value as written, and the whole line. */
export type Trailer = { key: string; value: string; line: string };

/**
 * `Key: value`: a key of letters, digits and hyphens that starts with a
 * letter or digit, a colon, then at least one space. `Key:value` with no
 * space, such as a URL, is no trailer line (shared contract v1.2, item J).
 */
const TRAILER_LINE = /^([A-Za-z0-9][A-Za-z0-9-]*): (.*)$/;

/** Splits a commit message into non-empty paragraphs separated by blank or whitespace-only lines. */
function splitParagraphs(message: string): string[][] {
  const paragraphs: string[][] = [];
  let current: string[] = [];
  for (const raw of message.split('\n')) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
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
    trailers.push({ key: m[1], value: m[2].trim(), line });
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
 * line of it is a trailer line. Lines may end in CRLF. `value` is trimmed;
 * `line` is the line as written, without its line ending.
 */
export function parseTrailers(message: string): Trailer[] {
  const paragraphs = splitParagraphs(message);
  if (paragraphs.length < 2) return [];
  return parseParagraphTrailers(paragraphs[paragraphs.length - 1]) ?? [];
}

/**
 * Option B trailer parsing for `check-commit` (RFC-0007 REQ-HRN-102, REQ-HRN-107):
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

/** Closed 8-name canonical harness allow-list (RFC-0007 v1.9 REQ-HRN-107). */
export const CANONICAL_HARNESSES = ['claude-code', 'cursor-cli', 'cursor-ide', 'codex', 'gemini-cli', 'agy', 'antigravity-app', 'copilot'] as const;

export const CANONICAL_HARNESS_SET: ReadonlySet<string> = new Set(CANONICAL_HARNESSES);

const PATH_OR_EMAIL_RE = /(?:@|^[A-Za-z]:\\|^\/|^~\/|\\\\|\/(?:Users|home|var|tmp|etc|opt|private)\/)/;

function isControlOrBidiCode(code: number): boolean {
  return (
    code <= 0x1f ||
    code === 0x7f ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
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

/** True when `value` contains ASCII control chars or Unicode bidi/invisible chars (REQ-HRN-106, REQ-HRN-107). */
export function hasControlOrBidi(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    if (isControlOrBidiCode(value.charCodeAt(i))) return true;
  }
  return false;
}

/** True when a single trailer field value contains `;`, `\r`, `\n`, ASCII control, or Unicode bidi/invisible chars. */
export function hasUnsafeTrailerChars(value: string): boolean {
  return value.includes(';') || hasControlOrBidi(value);
}

/** True when `value` looks like an email address or local filesystem path (REQ-HRN-024, P11). */
export function failsPrivacyRedaction(value: string): boolean {
  return PATH_OR_EMAIL_RE.test(value);
}

/** Sanitizes an untrusted trailer value for diagnostics: strips control/bidi chars and redacts paths/emails (P11, REQ-HRN-024). */
export function sanitizeDiagnosticValue(value: string): string {
  const cleaned = stripControlAndBidi(value).trim();
  if (failsPrivacyRedaction(value) || failsPrivacyRedaction(cleaned)) {
    return '[redacted per REQ-HRN-024]';
  }
  return cleaned.length > 80 ? `${cleaned.slice(0, 80)}...` : cleaned;
}

const ATTEST_PAIR_RE = /^([A-Za-z][A-Za-z0-9_-]*)=([^\s]+)$/;
// Version suffix `/<version>` is optional to keep historical origin/main commits
// (e.g., 60ada6c with `harness=claude-code`) valid under check-commit.
const ATTEST_HARNESS_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._+-]*)?$/;
const ATTEST_MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]*$/;
const ATTEST_OS_RE = /^[A-Za-z0-9]+-[A-Za-z0-9_]+$/;
const ATTEST_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ATTEST_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const ASSISTED_BY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*:[A-Za-z0-9][A-Za-z0-9._:+-]*(?:\s+[A-Za-z0-9][A-Za-z0-9._+-]*)*$/;

/** Parses `;`-separated `key=value` pairs of an `Agent-Attestation` trailer value; returns undefined if malformed. */
export function parseAttestationPairs(value: string): Map<string, string> | undefined {
  const trimmed = value.trim();
  if (trimmed === '' || hasControlOrBidi(value)) return undefined;
  const pairs = new Map<string, string>();
  for (const raw of trimmed.split(';')) {
    const seg = raw.trim();
    if (seg === '') return undefined;
    const match = ATTEST_PAIR_RE.exec(seg);
    if (match === null) return undefined;
    const [, key, val] = match;
    if (pairs.has(key)) return undefined;
    pairs.set(key, val);
  }
  return pairs;
}

/**
 * Validates one `Agent-Attestation` trailer value against RFC-0007 REQ-HRN-018
 * and REQ-HRN-107: `;`-separated `key=value` pairs with all six required keys
 * (`v=1`, canonical `harness`, `model`, `env`, `os`, and `role`), rejecting
 * control/bidi chars and non-canonical harnesses. Unknown extension keys are
 * ignored. Returns an error reason, or undefined when valid.
 */
export function validateAgentAttestation(value: string): string | undefined {
  if (hasControlOrBidi(value)) {
    return `REQ-HRN-107: contains disallowed control or bidi/invisible characters (${sanitizeDiagnosticValue(value)})`;
  }
  const trimmed = value.trim();
  if (trimmed === '') return 'empty value';
  const pairs = new Map<string, string>();
  for (const raw of trimmed.split(';')) {
    const seg = raw.trim();
    if (seg === '') return 'empty key=value segment';
    const match = ATTEST_PAIR_RE.exec(seg);
    if (match === null) return `invalid key=value pair ${JSON.stringify(sanitizeDiagnosticValue(seg))}`;
    const [, key, val] = match;
    if (pairs.has(key)) return `duplicate key ${JSON.stringify(key)}`;
    pairs.set(key, val);
  }
  const version = pairs.get('v');
  if (version !== '1')
    return version === undefined ? 'missing required key v=1' : `unsupported schema version v=${sanitizeDiagnosticValue(version)} (expected v=1)`;
  const harness = pairs.get('harness');
  if (harness === undefined || harness === '') return 'missing or invalid required key harness=<name[/version]>';
  const slashIdx = harness.indexOf('/');
  const baseHarness = slashIdx === -1 ? harness : harness.slice(0, slashIdx);
  if (!ATTEST_HARNESS_RE.test(harness) || !CANONICAL_HARNESS_SET.has(baseHarness)) {
    return `REQ-HRN-107: non-canonical or invalid harness ${sanitizeDiagnosticValue(harness)}; allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}. Regenerate trailers via commit-msg, npm run attest -- agy-trailers, or npm run attest -- codex-trailers and re-run`;
  }
  const model = pairs.get('model');
  if (model === undefined || !ATTEST_MODEL_RE.test(model)) return 'missing or invalid required key model=<id>';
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
  return undefined;
}

/**
 * Validates one `Assisted-by` trailer value against RFC-0007 REQ-HRN-018 and
 * REQ-HRN-107: bare canonical `<harness>:<model>` (no `/<version>`, optional
 * space-separated tool tokens). Returns an error reason, or undefined when valid.
 */
export function validateAssistedBy(value: string): string | undefined {
  if (hasUnsafeTrailerChars(value)) {
    return `REQ-HRN-107: contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(value)})`;
  }
  const trimmed = value.trim();
  if (trimmed === '') return 'empty value';
  const firstToken = trimmed.split(/\s+/)[0] ?? '';
  const colonIdx = firstToken.indexOf(':');
  if (colonIdx > 0) {
    const prefix = firstToken.slice(0, colonIdx);
    if (prefix.includes('/') || !CANONICAL_HARNESS_SET.has(prefix)) {
      return `REQ-HRN-107: non-canonical Assisted-by harness prefix ${sanitizeDiagnosticValue(prefix)} (bare canonical name without /<version> required); allowed canonical harnesses: ${CANONICAL_HARNESSES.join(', ')}`;
    }
  }
  if (!ASSISTED_BY_RE.test(trimmed)) return `expected "<harness>:<model>" (got ${JSON.stringify(sanitizeDiagnosticValue(trimmed))})`;
  return undefined;
}

/**
 * Validates RFC-0007 REQ-HRN-107 per-paragraph subagent distinctness and safe
 * `Agent-Session` values. When `singleSessionParagraphOnly` is true (`check-commit`),
 * flattened multi-`Agent-Session` paragraphs skip the cross-session collision check.
 */
export function validateSubagentDistinctness(trailers: Trailer[], singleSessionParagraphOnly: boolean): string[] {
  const findings: string[] = [];
  const sessions = new Set<string>();
  for (const t of trailers) {
    if (!hasKey(t, 'Agent-Session')) continue;
    if (hasUnsafeTrailerChars(t.value)) {
      findings.push(
        `REQ-HRN-107: Agent-Session contains disallowed control, semicolon, or bidi/invisible characters (${sanitizeDiagnosticValue(t.value)}). Regenerate trailers via commit-msg, npm run attest -- agy-trailers, or npm run attest -- codex-trailers and re-run`,
      );
      continue;
    }
    const norm = t.value.trim().toLowerCase();
    if (norm !== '') sessions.add(norm);
  }
  if (sessions.size === 0) return findings;
  if (singleSessionParagraphOnly && sessions.size !== 1) return findings;

  for (const t of trailers) {
    if (!hasKey(t, 'Agent-Attestation')) continue;
    const pairs = parseAttestationPairs(t.value);
    if (pairs === undefined) continue;
    if (pairs.get('role') !== 'subagent') continue;
    const agent = pairs.get('agent')?.trim();
    if (agent === undefined || agent === '') continue;
    if (sessions.has(agent.toLowerCase())) {
      findings.push(
        `REQ-HRN-107: Agent-Attestation role=subagent agent=${sanitizeDiagnosticValue(agent)} collides with Agent-Session. Set Agent-Session to the root session ID and agent to the distinct subagent or mission ID, amend the commit, and re-run`,
      );
    }
  }
  return findings;
}
