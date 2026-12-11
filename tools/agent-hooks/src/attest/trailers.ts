// Git trailer parsing for the attest tool (RFC-0007, "Squash merges").
//
// Every trailer test of `squash-body` and `check-commit` reads trailers the
// same way: from the last paragraph of the message only, as git reads them,
// with the key matched without regard to case. Pure: no I/O.

/** One trailer line: its key and value as written, and the whole line. */
export type Trailer = { key: string; value: string; line: string };

/**
 * `Key: value`: a key of letters, digits and hyphens that starts with a
 * letter or digit, a colon, then at least one space. `Key:value` with no
 * space, such as a URL, is no trailer line (shared contract v1.2, item J).
 */
const TRAILER_LINE = /^([A-Za-z0-9][A-Za-z0-9-]*): (.*)$/;

/**
 * The trailers of a commit message, read from its last paragraph only, as
 * git reads them; the subject line never holds trailers. A paragraph is a
 * run of lines between blank (or whitespace-only) lines; the last one is a
 * trailer block only when the message has more than one paragraph and every
 * line of it is a trailer line. Lines may end in CRLF. `value` is trimmed;
 * `line` is the line as written, without its line ending.
 */
export function parseTrailers(message: string): Trailer[] {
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
  if (paragraphs.length < 2) return [];
  const trailers: Trailer[] = [];
  for (const line of paragraphs[paragraphs.length - 1]) {
    const m = TRAILER_LINE.exec(line);
    if (m === null) return [];
    trailers.push({ key: m[1], value: m[2].trim(), line });
  }
  return trailers;
}

/**
 * Option B trailer parsing for `check-commit` (RFC-0007 REQ-HRN-102):
 * collects trailers across every valid trailer-block paragraph after paragraph 0.
 */
export function parseAllTrailerBlocks(message: string): Trailer[] {
  return parseTrailers(message);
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
