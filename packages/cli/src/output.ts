// CLI exit codes, hostile-text escaping, and stream/colour predicates (RFC-0001 REQ-CLI-004..025, REQ-UI-026; RFC-0013 REQ-CLI-100..108).

export const EXIT_CODE = Object.freeze({
  OK: 0,
  FAILURE: 1,
  USAGE: 2,
  UNREADABLE: 3,
  LOCK_TIMEOUT: 4,
  NEEDS_MIGRATE: 5,
  NEWER_VERSION: 6,
  INCOMPLETE_ROOT: 7,
} as const);
export type ExitCode = (typeof EXIT_CODE)[keyof typeof EXIT_CODE];
export const EXIT_CODE_PRECEDENCE: readonly ExitCode[] = Object.freeze([0, 2, 3, 6, 5, 4, 1, 7]);
const CF_OR_ZS_RE = /^[\p{Cf}\p{Zs}]$/u;
const MARKED_SINGLE = new Set([0x115f, 0x1160, 0x2028, 0x2029, 0x3164, 0xfeff, 0xffa0]);

/** Resolves the governing CLI exit code when multiple exit conditions apply (REQ-CLI-004, REQ-CLI-014..021, CLI-1). @pre `codes` holds zero or more `ExitCode` values.
 * @post Returns the first code present in `0, 2, 3, 6, 5, 4, 1, 7` order, or `0` when empty. @undefinedBehaviour None. */
export function resolveExitCode(codes: readonly ExitCode[]): ExitCode {
  if (codes.length === 0) return EXIT_CODE.OK;
  const present = new Set<ExitCode>(codes);
  for (const code of EXIT_CODE_PRECEDENCE) if (present.has(code)) return code;
  return EXIT_CODE.FAILURE;
}
/** Tests whether a Unicode code point must render as a visible marker per RFC-0001 REQ-UI-026 (REQ-UI-026, REQ-UI-027, REQ-CLI-005, REQ-CLI-023).
 * @pre `cp` is an integer code point in `0x0000..0x10FFFF`. @post Returns `true` iff `cp` is in `Cc` (excl. U+0009/U+000A), `Cf`, `Zs` (excl. U+0020), surrogates, or REQ-UI-026 ranges. @undefinedBehaviour Returns `false` for out-of-range or non-integer numbers. */
export function isMarkedCodePoint(cp: number): boolean {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff || cp === 0x09 || cp === 0x0a || cp === 0x20) return false;
  if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f) || (cp >= 0xd800 && cp <= 0xdfff) || MARKED_SINGLE.has(cp)) return true;
  if ((cp >= 0x200b && cp <= 0x200d) || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)) return true;
  if ((cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0000 && cp <= 0xe007f) || (cp >= 0xe0100 && cp <= 0xe01ef)) return true;
  return CF_OR_ZS_RE.test(String.fromCodePoint(cp));
}
/** Escapes control, invisible, bidirectional, and unpaired-surrogate characters as `[U+XXXX]` markers (REQ-CLI-005, REQ-CLI-107, REQ-UI-026, CLI-2).
 * @pre `text` is any string. @post Replaces every `isMarkedCodePoint` code point with `[U+XXXX]` (uppercase hex, >=4 digits), preserving `\t`, `\n`, and printable text. @undefinedBehaviour None. */
export function formatTerminalText(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    const step = cp > 0xffff ? 2 : 1;
    out += isMarkedCodePoint(cp) ? `[U+${cp.toString(16).toUpperCase().padStart(4, '0')}]` : text.slice(i, i + step);
    i += step;
  }
  return out;
}
/** Serializes a value as one UTF-8 JSON Line with every `REQ-UI-026` code point escaped as `\uXXXX` (REQ-CLI-003, REQ-CLI-023, CLI-2).
 * @pre `value` is JSON-serializable. @post Returns one `\n`-terminated JSON line free of literal `REQ-UI-026` code points that `JSON.parse` decodes back to `value`. @undefinedBehaviour Throws `TypeError` for circular or BigInt values. */
export function serializeSafeJsonLine(value: unknown): string {
  const raw = JSON.stringify(value) ?? 'null';
  const hex = (n: number) => `\\u${n.toString(16).padStart(4, '0')}`;
  let out = '';
  for (let i = 0; i < raw.length; ) {
    const cp = raw.codePointAt(i);
    if (cp === undefined) break;
    const step = cp > 0xffff ? 2 : 1;
    out += !isMarkedCodePoint(cp) ? raw.slice(i, i + step) : cp <= 0xffff ? hex(cp) : hex(raw.charCodeAt(i)) + hex(raw.charCodeAt(i + 1));
    i += step;
  }
  return `${out}\n`;
}
/** Evaluates whether ANSI colour is permitted on an output stream (REQ-CLI-106). @pre `opts` supplies TTY state, env, and `--no-color`.
 * @post Returns `true` iff `isTTY`, `NO_COLOR` is unset/empty, `TERM !== 'dumb'`, and `!noColorFlag`. @undefinedBehaviour None. */
export function shouldUseColor(opts: {
  readonly isTTY: boolean;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly noColorFlag: boolean;
}): boolean {
  return opts.isTTY && !opts.noColorFlag && !(opts.env.NO_COLOR && opts.env.NO_COLOR.length > 0) && opts.env.TERM !== 'dumb';
}
/** Evaluates whether interactive progress output is permitted on stderr (REQ-CLI-105). @pre `opts` supplies stderr TTY state and `--quiet`.
 * @post Returns `true` iff `stderrIsTTY` is true and `quiet` is false. @undefinedBehaviour None. */
export function shouldShowProgress(opts: { readonly stderrIsTTY: boolean; readonly quiet: boolean }): boolean {
  return opts.stderrIsTTY && !opts.quiet;
}
/** Writes text or raw verbatim bytes to `process.stdout` inside the RFC-0013 CLI output module (REQ-LOG-030, REQ-CLI-022, CLI-3).
 * @pre `chunk` is a UTF-8 string or raw `Uint8Array`. @post Writes `chunk` directly to `process.stdout` without UTF-8 re-encoding. @undefinedBehaviour None. */
export function writeStdout(chunk: string | Uint8Array): void {
  process.stdout.write(chunk);
}
/** Writes terminal-safe diagnostic/error text to `process.stderr` inside the RFC-0013 CLI output module (REQ-LOG-030, REQ-CLI-101, CLI-3).
 * @pre `text` is already escaped for terminal display or structured JSONL. @post Writes `text` directly to `process.stderr`. @undefinedBehaviour None. */
export function writeStderr(text: string): void {
  process.stderr.write(text);
}
/** Reads default TTY stream flags for `process.stdout` and `process.stderr` (REQ-CLI-024, REQ-CLI-105, REQ-CLI-106).
 * @pre Running in a Node process. @post Returns `{ stdoutIsTTY, stderrIsTTY }` as booleans. @undefinedBehaviour None. */
export function defaultStdioFlags(): { readonly stdoutIsTTY: boolean; readonly stderrIsTTY: boolean } {
  return { stdoutIsTTY: Boolean(process.stdout.isTTY), stderrIsTTY: Boolean(process.stderr.isTTY) };
}
