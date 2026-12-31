// CodeQL Action pin values shared by `ci:dependency-gate` and `ci:pin-bump`: the bare bundle version read from upstream
// `src/defaults.json`, the release tag form of the pinned major line, and the rejected-value form every upstream-derived
// string takes when a line prints it outside a validated form (RFC-0008 REQ-BLD-270, REQ-BLD-271, REQ-BLD-273; D2f16-010).

/** The prefix upstream stores on `bundleVersion` and on the bundle Release tag (`codeql-bundle-v<X.Y.Z>`). */
export const BUNDLE_PREFIX = 'codeql-bundle-v';
/** `<X.Y.Z>` with no digit group of two or more digits starting with 0, and nothing before or after it. */
export const BARE_VERSION_RE = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
/** A release tag of the CodeQL Action: `v<X.Y.Z>` with REQ-BLD-270's digit groups (REQ-BLD-273 (a)). */
export const RELEASE_TAG_RE = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
/** A git object SHA as REQ-BLD-273 (b) accepts it. */
export const OBJECT_SHA_RE = /^[0-9a-f]{40}$/;
/** A GitHub security advisory identifier as REQ-BLD-273 (d) accepts it. */
export const GHSA_RE = /^GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}$/;

/**
 * The bare `<X.Y.Z>` of an upstream `bundleVersion` (REQ-BLD-270): one leading `codeql-bundle-v` is stripped and a bare value
 * passes unchanged; anything that is not a string, or whose stripped text is not exactly `<X.Y.Z>`, yields undefined.
 */
export function bareBundleVersion(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const stripped = raw.startsWith(BUNDLE_PREFIX) ? raw.slice(BUNDLE_PREFIX.length) : raw;
  return BARE_VERSION_RE.test(stripped) ? stripped : undefined;
}

/** The numeric `[X, Y, Z]` of a `<X.Y.Z>` or `v<X.Y.Z>` in REQ-BLD-270's digit form, or undefined. */
export function versionParts(text: string): [number, number, number] | undefined {
  const m = BARE_VERSION_RE.exec(text.startsWith('v') ? text.slice(1) : text);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
}

/** Numeric version order of two `[X, Y, Z]` triples: negative, zero or positive. */
export const compareParts = (a: [number, number, number], b: [number, number, number]): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * REQ-BLD-270's rejected-value form: the bare word `absent` for a missing value; otherwise `JSON.stringify` of the first 80 Unicode
 * code points of the string (of the value's own `JSON.stringify` text when it is not a string), with every UTF-16 code unit outside
 * U+0020 to U+007E and each `#`, vertical bar and backtick then written as a lowercase `\uXXXX` escape. The cut comes before the
 * escaping, so no escape sequence is cut and the literal may be longer than 80 characters.
 */
export function rejectedForm(value: unknown): string {
  if (value === undefined) return 'absent';
  const text = typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
  return JSON.stringify(Array.from(text).slice(0, 80).join('')).replace(/[^\x20-\x7e]|[#|`]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}
