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
 * Option B trailer parsing for `check-commit` (RFC-0007 REQ-HRN-102):
 * collects trailers across every valid trailer-block paragraph after
 * paragraph 0 (the subject paragraph never holds trailers, and any
 * paragraph containing a non-trailer line is skipped).
 */
export function parseAllTrailerBlocks(message: string): Trailer[] {
  const paragraphs = splitParagraphs(message);
  if (paragraphs.length < 2) return [];
  const trailers: Trailer[] = [];
  for (let i = 1; i < paragraphs.length; i++) {
    const block = parseParagraphTrailers(paragraphs[i]);
    if (block !== undefined) trailers.push(...block);
  }
  return trailers;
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

const ATTEST_PAIR_RE = /^([A-Za-z][A-Za-z0-9_-]*)=([^\s]+)$/;
// Version suffix `/<version>` is optional to keep historical origin/main commits
// (e.g., 60ada6c with `harness=claude-code`) valid under check-commit.
const ATTEST_HARNESS_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._+-]*)?$/;
const ATTEST_MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:+-]*$/;
const ATTEST_OS_RE = /^[A-Za-z0-9]+-[A-Za-z0-9_]+$/;
const ATTEST_ENVS: ReadonlySet<string> = new Set(['local', 'cloud', 'ci']);
const ATTEST_ROLES: ReadonlySet<string> = new Set(['session', 'subagent']);
const ASSISTED_BY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*:[A-Za-z0-9][A-Za-z0-9._:+-]*(?:\s+[A-Za-z0-9][A-Za-z0-9._+-]*)*$/;

/**
 * Validates one `Agent-Attestation` trailer value against RFC-0007 REQ-HRN-018:
 * `;`-separated `key=value` pairs with all six required keys (`v=1`, `harness`,
 * `model`, `env`, `os`, and `role`). Unknown extension keys are ignored.
 * Returns an error reason, or undefined when valid.
 */
export function validateAgentAttestation(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === '') return 'empty value';
  const pairs = new Map<string, string>();
  for (const raw of trimmed.split(';')) {
    const seg = raw.trim();
    if (seg === '') return 'empty key=value segment';
    const match = ATTEST_PAIR_RE.exec(seg);
    if (match === null) return `invalid key=value pair ${JSON.stringify(seg)}`;
    const [, key, val] = match;
    if (pairs.has(key)) return `duplicate key ${JSON.stringify(key)}`;
    pairs.set(key, val);
  }
  const version = pairs.get('v');
  if (version !== '1') return version === undefined ? 'missing required key v=1' : `unsupported schema version v=${version} (expected v=1)`;
  const harness = pairs.get('harness');
  if (harness === undefined || !ATTEST_HARNESS_RE.test(harness)) return 'missing or invalid required key harness=<name[/version]>';
  const model = pairs.get('model');
  if (model === undefined || !ATTEST_MODEL_RE.test(model)) return 'missing or invalid required key model=<id>';
  const env = pairs.get('env');
  if (env === undefined || !ATTEST_ENVS.has(env)) {
    return env === undefined ? 'missing required key env=<local|cloud|ci>' : `invalid env=${env} (expected local, cloud, or ci)`;
  }
  const os = pairs.get('os');
  if (os === undefined || !ATTEST_OS_RE.test(os)) return 'missing or invalid required key os=<platform>-<arch>';
  const role = pairs.get('role');
  if (role === undefined || !ATTEST_ROLES.has(role)) {
    return role === undefined ? 'missing required key role=<session|subagent>' : `invalid role=${role} (expected session or subagent)`;
  }
  return undefined;
}

/**
 * Validates one `Assisted-by` trailer value against RFC-0007 REQ-HRN-018:
 * `<harness>:<model>` (with optional space-separated tool tokens). Returns an
 * error reason, or undefined when valid.
 */
export function validateAssistedBy(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === '') return 'empty value';
  if (!ASSISTED_BY_RE.test(trimmed)) return `expected "<harness>:<model>" (got ${JSON.stringify(trimmed)})`;
  return undefined;
}
