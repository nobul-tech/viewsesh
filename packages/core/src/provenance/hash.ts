import { AssertionError } from 'node:assert';

/**
 * Lowercase 64-character SHA-256 hex pattern (RFC-0002 Hash definitions).
 */
export const SHA256_HEX_RE = /^[0-9a-f]{64}$/;

/**
 * Genesis `prev_hash` for custody log entry 1: 64 ASCII zeros (REQ-PRV-021).
 */
export const GENESIS_PREV_HASH = '0'.repeat(64);

export type LineEol = '' | '\n' | '\r\n';

export interface LineEntry {
  readonly lineNo: number;
  readonly byteOffset: number;
  readonly bytes: Uint8Array;
  readonly sha256: string;
  readonly eol: LineEol;
}

export interface SplitLinesResult {
  readonly bom: boolean;
  readonly lines: LineEntry[];
}

export interface RecordRowFormV1 {
  readonly v: 1;
  readonly source: { readonly file: string } | { readonly set: string };
  readonly locator: Readonly<Record<string, string | number>>;
  readonly seq: number;
  readonly record: string | null;
  readonly kind: string;
  readonly role: string;
  readonly natural_key: string | null;
  readonly ts_raw: string | null;
  readonly ts_utc: string | null;
  readonly ts_precision: string;
  readonly ts_zone_source: string;
  readonly ts_source: string;
  readonly harness_version: string | null;
  readonly adapter: string;
  readonly adapter_version: string;
  readonly uninterpreted: readonly (readonly [string, string])[];
}

export interface CustodyEntryInput {
  readonly seq: number;
  readonly utc: string;
  readonly event: string;
  readonly osUser: string | Uint8Array;
  readonly host: string | Uint8Array;
  readonly runtime: string;
  readonly toolVersion: string;
  readonly buildHash: string;
  readonly inputs: unknown;
  readonly outputs: unknown;
  readonly prevHash: string;
}

export interface BuiltCustodyEntry {
  readonly entryJson: string;
  readonly entryHash: string;
}

function unimplemented(name: string): never {
  throw new AssertionError({ message: `${name} is not implemented` });
}

/**
 * Encodes UTF-8 text or raw bytes as lowercase hex (RFC-0002 Row forms v1).
 *
 * @pre `input` is a `Uint8Array` or JavaScript string.
 * @post Returns lowercase hexadecimal characters encoding the raw bytes (UTF-8 for strings) without mutating `input`.
 * @undefinedBehaviour None; strings with lone surrogates follow UTF-8 replacement semantics unless passed as raw bytes.
 */
export function toHex(_input: Uint8Array | string): string {
  return unimplemented('toHex');
}

/**
 * Computes raw-byte SHA-256 hex digest without normalization (REQ-PRV-007).
 *
 * @pre `data` is a `Uint8Array` of raw bytes.
 * @post Returns a 64-character lowercase hex SHA-256 digest without mutating `data`.
 * @undefinedBehaviour None.
 */
export function hashBytes(_data: Uint8Array): string {
  return unimplemented('hashBytes');
}

/**
 * Streams a file read-only and computes its raw-byte SHA-256 hex digest (REQ-PRV-007).
 *
 * @pre `filePath` names an existing readable regular file.
 * @post Returns a 64-character lowercase hex SHA-256 digest leaving the source file unchanged.
 * @undefinedBehaviour Rejects with the underlying Node filesystem error if `filePath` cannot be read.
 */
export async function hashFileStream(_filePath: string): Promise<string> {
  return unimplemented('hashFileStream');
}

/**
 * Serializes a value to RFC-0002 canonical JSON with sorted keys and no whitespace (REQ-PRV-029).
 *
 * @pre `value` contains only `null`, booleans, safe integers within ±2^53, strings, arrays, and plain objects.
 * @post Returns deterministic compact JSON with UTF-16 code-unit sorted object keys matching Python `json.dumps(sort_keys=True, separators=(",", ":"))`.
 * @undefinedBehaviour Throws `RangeError` for non-safe-integer numbers (floats, `NaN`, `Infinity`, `|n| > 2^53`) and `TypeError` for `undefined`, `bigint`, functions, symbols, or unsupported values.
 */
export function canonicalJson(_value: unknown): string {
  return unimplemented('canonicalJson');
}

/**
 * Computes the SHA-256 hex digest of `canonicalJson(value)` (REQ-PRV-029).
 *
 * @pre `value` satisfies `canonicalJson` pre-conditions.
 * @post Returns the 64-character lowercase hex SHA-256 digest of the UTF-8 canonical JSON bytes.
 * @undefinedBehaviour Propagates `RangeError` or `TypeError` from `canonicalJson`.
 */
export function hashCanonicalJson(_value: unknown): string {
  return unimplemented('hashCanonicalJson');
}

/**
 * Encodes a source value as hex when under 64 raw bytes or SHA-256 hex when 64 bytes or more (REQ-STO-014, REQ-STO-033).
 *
 * @pre `input` is a `Uint8Array` or string.
 * @post Returns lowercase hex of raw bytes if `byteLength < 64`, else 64-char SHA-256 hex digest of those bytes.
 * @undefinedBehaviour None.
 */
export function capSourceValue(_input: Uint8Array | string): string {
  return unimplemented('capSourceValue');
}

/**
 * Splits raw bytes into RFC-0002 BOM flag and deduplicable line entries with offsets and hashes (REQ-STO-010, REQ-STO-011).
 *
 * @pre `bytes` is a `Uint8Array` of raw file bytes.
 * @post Preserves leading UTF-8 BOM (`0xEF 0xBB 0xBF`) in `bom`, splits only on `\r\n` and `\n` (keeping lone `\r` inside line bytes), computes 1-based `lineNo`, 0-based `byteOffset`, and per-line SHA-256 without mutating `bytes`.
 * @undefinedBehaviour None.
 */
export function splitLines(_bytes: Uint8Array): SplitLinesResult {
  return unimplemented('splitLines');
}

/**
 * Rebuilds exact original file bytes from a BOM flag and ordered line entries (REQ-STO-011).
 *
 * @pre `lines` entries hold raw line bytes and valid `LineEol` endings (`''`, `'\n'`, `'\r\n'`).
 * @post Returns a new `Uint8Array` equal byte-for-byte to the original input passed to `splitLines`.
 * @undefinedBehaviour None.
 */
export function rebuildFromLines(_bom: boolean, _lines: readonly Pick<LineEntry, 'bytes' | 'eol'>[]): Uint8Array {
  return unimplemented('rebuildFromLines');
}

/**
 * Computes the frozen RFC-0002 v1 `record` row hash (REQ-PRV-029).
 *
 * @pre `form` conforms to RFC-0002 Row forms (v1) with `v === 1` and safe integer `seq >= 1`.
 * @post Returns the 64-character lowercase hex SHA-256 digest of the canonical v1 `record` form.
 * @undefinedBehaviour Throws `RangeError` if `seq` is not a positive safe integer or `canonicalJson` rejects any field.
 */
export function hashRecordRow(_form: RecordRowFormV1): string {
  return unimplemented('hashRecordRow');
}

/**
 * Builds an RFC-0002 canonical custody log JSON entry and its SHA-256 `entry_hash` (REQ-PRV-020, REQ-PRV-021).
 *
 * @pre `input.seq` is a positive safe integer, `input.prevHash` matches `SHA256_HEX_RE`, and `inputs`/`outputs` satisfy `canonicalJson`.
 * @post Returns `{ entryJson, entryHash }` containing `{ v: 1, seq, utc, event, os_user, host, runtime, tool_version, build_hash, inputs, outputs, prev_hash }` with `os_user` and `host` hex-encoded and `entryHash === hashBytes(utf8(entryJson))`.
 * @undefinedBehaviour Throws `RangeError` on invalid `seq` or `prevHash` and propagates `canonicalJson` errors.
 */
export function buildCustodyEntry(_input: CustodyEntryInput): BuiltCustodyEntry {
  return unimplemented('buildCustodyEntry');
}
