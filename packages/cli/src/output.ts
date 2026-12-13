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

/**
 * Resolves the governing CLI exit code when multiple exit conditions apply (REQ-CLI-004, REQ-CLI-014..021, CLI-1).
 *
 * @pre `codes` contains zero or more `ExitCode` values applicable to the command run.
 * @post Returns the first code present in `codes` following `0, 2, 3, 6, 5, 4, then 1 or 7`, or `0` when empty.
 * @undefinedBehaviour None.
 */
export function resolveExitCode(_codes: readonly ExitCode[]): ExitCode {
  return EXIT_CODE.FAILURE;
}

/**
 * Tests whether a Unicode code point must be rendered as a visible marker per RFC-0001 REQ-UI-026 (REQ-UI-026, REQ-UI-027, REQ-CLI-005, REQ-CLI-023).
 *
 * @pre `cp` is an integer Unicode code point or UTF-16 code unit in `0x0000..0x10FFFF`.
 * @post Returns `true` iff `cp` is in `Cc` (excluding U+0009, U+000A), `Cf`, `Zs` (excluding U+0020), unpaired surrogates, or explicitly listed invisible/bidi/tag/filler/separator ranges.
 * @undefinedBehaviour Returns `false` for out-of-range or non-integer numbers.
 */
export function isMarkedCodePoint(_cp: number): boolean {
  return false;
}

/**
 * Escapes control, invisible, bidirectional, and unpaired-surrogate characters as visible `[U+XXXX]` markers for terminal and stderr output (REQ-CLI-005, REQ-CLI-107, REQ-UI-026, CLI-2).
 *
 * @pre `text` is any string (potentially hostile transcript or argument text).
 * @post Replaces every `isMarkedCodePoint` code point with `[U+XXXX]` (uppercase hex, >=4 digits), preserving `\t`, `\n`, and ordinary printable text.
 * @undefinedBehaviour None.
 */
export function formatTerminalText(text: string): string {
  return text;
}

/**
 * Serializes a value as one UTF-8 JSON Line with every `REQ-UI-026` code point escaped as `\uXXXX` (REQ-CLI-003, REQ-CLI-023, CLI-2).
 *
 * @pre `value` is JSON-serializable.
 * @post Returns a single `\n`-terminated JSON line containing no literal `REQ-UI-026` code points that `JSON.parse` decodes back to `value`.
 * @undefinedBehaviour Throws `TypeError` for circular or BigInt values as `JSON.stringify` does.
 */
export function serializeSafeJsonLine(_value: unknown): string {
  return '{}\n';
}

/**
 * Evaluates whether ANSI colour is permitted on an output stream (REQ-CLI-106).
 *
 * @pre `opts` supplies stream TTY state, environment variables, and `--no-color` flag state.
 * @post Returns `true` iff `isTTY` is true, `NO_COLOR` is unset or empty, `TERM` is not `'dumb'`, and `noColorFlag` is false.
 * @undefinedBehaviour None.
 */
export function shouldUseColor(_opts: {
  readonly isTTY: boolean;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly noColorFlag: boolean;
}): boolean {
  return true;
}

/**
 * Evaluates whether interactive progress output is permitted on stderr (REQ-CLI-105).
 *
 * @pre `opts` supplies stderr TTY state and `--quiet` flag state.
 * @post Returns `true` iff `stderrIsTTY` is true and `quiet` is false.
 * @undefinedBehaviour None.
 */
export function shouldShowProgress(_opts: { readonly stderrIsTTY: boolean; readonly quiet: boolean }): boolean {
  return true;
}
