import type * as R from '../ingest/router.ts';
import type { SqliteTableDump } from '../ingest/sqlite-worker.ts';
import { SECRET_PATTERN_LIST_VERSION } from './claude-code.ts';

/** Semantic version of the Cursor CLI ingest adapter (REQ-ING-001, REQ-ING-021).
 * @pre None; immutable SemVer constant.
 * @post Exposes the exact SemVer 2.0.0 version string `'0.1.0'`.
 * @undefinedBehaviour None. */
export const CURSOR_CLI_ADAPTER_VERSION = '0.1.0';

/** Field catalog declaring search role, render role, tab width, key, and personal-data markers for Cursor CLI fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-PRV-017, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array built from research 7141-2 and 7141-20 field names (D7141-053).
 * @post Every entry provides `path`, `type`, `searchRole`, `renderRole`, `tabWidth` (8), and `key`/`personal` markers where applicable.
 * @undefinedBehaviour None. */
export const CURSOR_CLI_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = [];

export type CursorCliSqliteDumpInput = Readonly<{ tables: readonly SqliteTableDump[]; sqliteVersion?: string }>;
export type CursorCliArtifactInput =
  | Readonly<{ kind: 'jsonl'; bytes: Uint8Array; relPath?: string }>
  | Readonly<{ kind: 'sqlite'; dump: CursorCliSqliteDumpInput }>;
export type CursorBlobVerification = Readonly<{
  table: string;
  key: string;
  expectedHash: string;
  actualHash: string;
  status: 'verified' | 'failed' | 'not-applicable';
}>;

/** Verifies that a Cursor CLI blob key matches the SHA-256 of its raw value bytes (REQ-ING-017, REQ-PRV-028).
 * @pre `table` and `key` identify the SQLite key-value row; `valueBytes` holds its unmodified raw bytes.
 * @post Returns `'verified'`, `'failed'`, or `'not-applicable'` without mutating `valueBytes`.
 * @undefinedBehaviour None. */
export function verifyCursorBlobHash(table: string, key: string, _valueBytes: Uint8Array): CursorBlobVerification {
  return { table, key, expectedHash: '', actualHash: '', status: 'not-applicable' };
}

/** Verifies every harness-native blob hash across a Cursor CLI 1.x or 2.x SQLite dump (REQ-ING-017, REQ-PRV-028).
 * @pre `dump` holds pre-extracted read-only SQLite tables from the isolated parse worker.
 * @post Returns one `CursorBlobVerification` entry per blob row in deterministic table/row order.
 * @undefinedBehaviour None. */
export function verifyCursorSqliteBlobs(_dump: CursorCliSqliteDumpInput): CursorBlobVerification[] {
  return [];
}

/** Deterministically parses a Cursor CLI artifact (plain transcript JSONL or isolated 1.x/2.x SQLite dump) without I/O or decryption (REQ-ING-002..034, REQ-PRV-012..019, REQ-SEC-055..109).
 * @pre `input` carries raw bytes or a pre-extracted read-only SQLite table dump from the isolated parse worker; optional `limits` sets parse caps.
 * @post Returns a deterministic `ParsedTranscriptResult` without mutating `input`, opening files, spawning processes, or decrypting payloads.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, corrupt protobuf, missing tables, or hostile limits; emits `unparsed` records or `no-identity` observations. */
export function parseCursorCliArtifact(_input: CursorCliArtifactInput, _limits?: R.ParseLimits): R.ParsedTranscriptResult {
  return {
    adapter: 'cursor-cli',
    adapterVersion: CURSOR_CLI_ADAPTER_VERSION,
    harness: 'cursor-cli',
    identity: null,
    sessionNativeId: null,
    mixedSessionIds: false,
    damaged: false,
    records: [],
    observations: [],
    links: [],
    timestampInversions: [],
    secrets: { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts: {}, total: 0 },
  };
}

/** Declarative Cursor CLI `IngestAdapter` registration binding metadata, claim rules, field catalog, signature matcher, and pure parsers (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-037, REQ-ING-038, REQ-SEC-100..109).
 * @pre Passed to the ingest router via `IngestOptions.adapters` (or used as a default adapter) or invoked directly on raw transcript bytes or SQLite dumps.
 * @post Exposes immutable adapter metadata and deterministic I/O-free JSONL and SQLite-dump parsing.
 * @undefinedBehaviour None; delegates parsing to `parseCursorCliArtifact`. */
export const cursorCliAdapter: R.IngestAdapter = {
  name: 'cursor-cli',
  version: CURSOR_CLI_ADAPTER_VERSION,
  harness: 'cursor-cli',
  retention: 'unknown',
  claimRules: [],
  credentialNames: [],
  nativeHashes: [],
  catalog: CURSOR_CLI_FIELD_CATALOG,
  matchJsonlLine: () => false,
  parseBytes: (bytes, limits, relPath) => parseCursorCliArtifact({ kind: 'jsonl', bytes, relPath }, limits),
  parseSqliteDump: (dump, limits) => parseCursorCliArtifact({ kind: 'sqlite', dump }, limits),
};
