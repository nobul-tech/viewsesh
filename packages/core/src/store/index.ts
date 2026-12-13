import { AssertionError } from 'node:assert';
import type { SplitLinesResult } from '../provenance/hash.ts';

export const VIEWSESH_APPLICATION_ID = 0x76736573;
export const CURRENT_SCHEMA_VERSION = 1;

export type LocatorKind = 'line' | 'sqlite-row' | 'sqlite-kv' | 'byte-range';
export type TimestampPrecision = 'ns' | 'µs' | 'ms' | 's' | 'min' | 'none';
export type ZoneSource = 'written' | 'none';
export type TimeSource = 'recorded' | 'tag' | 'derived' | 'none';

export interface CustodyRuntimeContext {
  readonly osUser: string | Uint8Array;
  readonly host: string | Uint8Array;
  readonly runtime: string;
  readonly toolVersion: string;
  readonly buildHash: string;
}

export interface SchemaMigration {
  readonly version: number;
  readonly up: (execSql: (sql: string) => void) => void;
}

export interface OpenStoreOptions {
  readonly migrations?: readonly SchemaMigration[];
  readonly confirmMigration?: boolean;
  readonly migrationContext?: CustodyRuntimeContext;
}

export interface StoreSourceFileInput {
  readonly bytes: Uint8Array;
  readonly format: string;
  readonly lineBased: boolean;
  readonly splitter?: (bytes: Uint8Array) => SplitLinesResult;
}

export interface StoreSourceFileResult {
  readonly fileId: bigint;
  readonly sha256: string;
  readonly deduplicated: boolean;
  readonly lineCount: number;
}

export interface SessionRow {
  readonly id: bigint;
  readonly harness: string;
  readonly nativeId: string;
}

export interface VersionRow {
  readonly id: bigint;
  readonly transcriptId: bigint;
  readonly fileId: bigint | null;
  readonly setId: bigint | null;
}

export interface InsertRecordInput {
  readonly versionId: bigint;
  readonly locatorKind: LocatorKind;
  readonly locator: Readonly<Record<string, string | number>>;
  readonly recordSha256: string | null;
  readonly seq: number;
  readonly kind: string;
  readonly role: string;
  readonly naturalKey?: string | null;
  readonly tsRaw?: string | null;
  readonly tsUtc?: string | null;
  readonly tsPrecision: TimestampPrecision;
  readonly tsZoneSource: ZoneSource;
  readonly tsSource: TimeSource;
  readonly harnessVersion?: string | null;
  readonly adapter: string;
  readonly adapterVersion: string;
  readonly uninterpreted?: readonly (readonly [string, string])[];
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface RecordRow {
  readonly id: bigint;
  readonly rowHash: string;
  readonly versionId: bigint;
  readonly locatorKind: LocatorKind;
  readonly locator: string;
  readonly recordSha256: string | null;
  readonly seq: number;
  readonly kind: string;
  readonly role: string;
  readonly naturalKey: string | null;
  readonly tsRaw: string | null;
  readonly tsUtc: string | null;
  readonly tsPrecision: TimestampPrecision;
  readonly tsZoneSource: ZoneSource;
  readonly tsSource: TimeSource;
  readonly harnessVersion: string | null;
  readonly adapter: string;
  readonly adapterVersion: string;
  readonly uninterpreted: string;
  readonly meta: string;
}

export interface AppendCustodyInput {
  readonly event: string;
  readonly utc?: string;
  readonly context: CustodyRuntimeContext;
  readonly inputs: unknown;
  readonly outputs: unknown;
}

export interface CustodyEntryRow {
  readonly seq: number;
  readonly entryJson: string;
  readonly entryHash: string;
}

export interface CustodyVerificationResult {
  readonly ok: boolean;
  readonly count: number;
  readonly headSeq: number;
  readonly headHash: string;
  readonly error?: string;
}

function unimplemented(name: string): never {
  throw new AssertionError({ message: `${name} is not implemented` });
}

/**
 * SQLite-backed library store implementing the frozen RFC-0002 v1 schema, append-only triggers, line deduplication, and hash-chained custody log (REQ-STO-010..047, REQ-STO-101, REQ-PRV-008..084, REQ-SEC-065).
 */
export class LibraryStore {
  /**
   * Opens or initializes a `viewsesh.db` library database with defensive PRAGMAs, version checks, and optional confirmed migrations (REQ-STO-025..027, REQ-STO-034, REQ-STO-042..047, REQ-SEC-065, REQ-PRV-037).
   *
   * @pre `dbPath` points to a writable local path (new or existing viewsesh SQLite database); any `options.migrations` are strictly contiguous starting at `CURRENT_SCHEMA_VERSION + 1`.
   * @post Initializes the frozen RFC-0002 v1 schema (`application_id = 0x76736573`, `user_version = 1`, WAL, FK, `trusted_schema = OFF`, defensive mode), refuses foreign or future-version DBs untouched, and runs migrations only when `confirmMigration: true` (logging each as a `migration` custody entry).
   * @undefinedBehaviour Throws `Error` on foreign `application_id`, future `user_version` (stating a newer viewsesh is needed), unconfirmed older schema version, or non-contiguous migrations without modifying the existing database.
   */
  static open(_dbPath: string, _options?: OpenStoreOptions): LibraryStore {
    return unimplemented('LibraryStore.open');
  }

  /**
   * Current `PRAGMA user_version` of the open library database (REQ-STO-025).
   *
   * @pre Store is open.
   * @post Returns the positive integer schema version.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  get schemaVersion(): number {
    return unimplemented('LibraryStore.schemaVersion');
  }

  /**
   * Reads active connection-level security and mode PRAGMAs from the open SQLite handle (REQ-SEC-065, REQ-STO-034).
   *
   * @pre Store is open.
   * @post Returns `{ trustedSchema, foreignKeys, journalMode }` directly from the live `DatabaseSync` connection.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  get connectionSecurity(): {
    readonly trustedSchema: boolean;
    readonly foreignKeys: boolean;
    readonly journalMode: string;
  } {
    return unimplemented('LibraryStore.connectionSecurity');
  }

  /**
   * Closes the underlying SQLite connection.
   *
   * @pre Store is open.
   * @post Releases the SQLite connection cleanly.
   * @undefinedBehaviour Calling methods after `close()` throws a SQLite closed-database error.
   */
  close(): void {
    unimplemented('LibraryStore.close');
  }

  /**
   * Stores a raw source file in `viewsesh.db` (deduplicated per line when `lineBased` or as a single blob otherwise) and rolls back on rebuild hash mismatch (REQ-STO-010, REQ-STO-011, REQ-STO-015, REQ-STO-032, REQ-PRV-007, REQ-PRV-008).
   *
   * @pre Store is open; `input.bytes` holds raw unmodified source bytes.
   * @post Deduplicates identical files and identical lines by SHA-256, verifies byte-for-byte rebuild inside the transaction, and commits atomically; if rebuilt bytes hash differently from `input.bytes`, rolls back all writes and throws.
   * @undefinedBehaviour Throws `Error` on rebuild hash mismatch leaving zero new rows in `blob`, `source_file`, or `source_line`.
   */
  storeSourceFile(_input: StoreSourceFileInput): StoreSourceFileResult {
    return unimplemented('LibraryStore.storeSourceFile');
  }

  /**
   * Rebuilds exact original file bytes for `fileId` from stored `source_file`, `source_line`, and `blob` rows (REQ-STO-011).
   *
   * @pre Store is open; `fileId` references an existing `source_file.id`.
   * @post Returns a `Uint8Array` equal byte-for-byte to the stored source file.
   * @undefinedBehaviour Throws `Error` if `fileId` does not exist or its stored blob bytes are missing or corrupt.
   */
  rebuildSourceFile(_fileId: bigint): Uint8Array {
    return unimplemented('LibraryStore.rebuildSourceFile');
  }

  /**
   * Counts distinct deduplicated `blob` rows currently stored in `viewsesh.db` (REQ-STO-010).
   *
   * @pre Store is open.
   * @post Returns the non-negative count of `blob` rows.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  countBlobs(): number {
    return unimplemented('LibraryStore.countBlobs');
  }

  /**
   * Counts distinct `source_file` rows currently stored in `viewsesh.db` (REQ-STO-015).
   *
   * @pre Store is open.
   * @post Returns the non-negative count of `source_file` rows.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  countSourceFiles(): number {
    return unimplemented('LibraryStore.countSourceFiles');
  }

  /**
   * Inserts or retrieves a session row keyed by `(harness, nativeId)` (RFC-0002 Storage).
   *
   * @pre Store is open; `harness` and `nativeId` are non-empty strings.
   * @post Returns the existing or newly inserted `SessionRow` with a `bigint` `id`.
   * @undefinedBehaviour Throws if called after `close()` or on empty identifiers.
   */
  upsertSession(_harness: string, _nativeId: string): SessionRow {
    return unimplemented('LibraryStore.upsertSession');
  }

  /**
   * Ensures a `transcript` and `version` row exist for either a stored `fileId` or `setId` (REQ-PRV-015, RFC-0002 Storage).
   *
   * @pre Store is open; `sessionId` exists; exactly one of `fileId` or `setId` is provided.
   * @post Returns the existing or newly created `VersionRow` bound to `fileId` or `setId`.
   * @undefinedBehaviour Throws `Error` if neither or both of `fileId` and `setId` are supplied, or on foreign-key violation.
   */
  ensureTranscriptAndVersion(_input: { readonly sessionId: bigint; readonly identity: string; readonly fileId?: bigint; readonly setId?: bigint }): VersionRow {
    return unimplemented('LibraryStore.ensureTranscriptAndVersion');
  }

  /**
   * Creates a `source_set` and binds member files for SQLite/multi-file provenance sources (REQ-PRV-015).
   *
   * @pre Store is open; `setHash` matches `SHA256_HEX_RE`; every member `fileId` exists in `source_file`.
   * @post Returns the existing or newly created `source_set.id` as a `bigint`.
   * @undefinedBehaviour Throws on invalid `setHash` or foreign-key violation.
   */
  ensureSourceSet(_setHash: string, _members: readonly { readonly role: 'db' | 'wal' | 'shm' | 'journal'; readonly fileId: bigint }[]): bigint {
    return unimplemented('LibraryStore.ensureSourceSet');
  }

  /**
   * Inserts a parsed record row with its frozen RFC-0002 v1 `row_hash` using `setReadBigInts(true)` (REQ-PRV-015, REQ-PRV-029, REQ-STO-014, REQ-STO-101).
   *
   * @pre Store is open; `input.versionId` exists in `version`; `(versionId, locator, adapter, adapterVersion)` is unique.
   * @post Persists the record in a transaction using `stmt.setReadBigInts(true)`, caps `naturalKey >= 64` bytes to SHA-256, computes RFC-0002 v1 `rowHash`, and returns the `RecordRow` with `bigint` `id`.
   * @undefinedBehaviour Throws on duplicate locator key, missing `versionId`, or invalid canonical JSON values.
   */
  insertRecord(_input: InsertRecordInput): RecordRow {
    return unimplemented('LibraryStore.insertRecord');
  }

  /**
   * Reads all persisted records for `versionId` ordered by `seq ASC, id ASC` (REQ-PRV-015).
   *
   * @pre Store is open.
   * @post Returns ordered `RecordRow[]` with `bigint` IDs.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  getRecordsByVersion(_versionId: bigint): RecordRow[] {
    return unimplemented('LibraryStore.getRecordsByVersion');
  }

  /**
   * Appends a hash-chained RFC-0002 custody entry inside a `BEGIN IMMEDIATE` transaction (REQ-PRV-020, REQ-PRV-021).
   *
   * @pre Store is open; `input.event` is non-empty; `input.inputs`/`outputs` satisfy `canonicalJson`.
   * @post Chains `prev_hash` from the current head (or 64-zero genesis for `seq = 1`), stores exact RFC-0002 JSON with `os_user`/`host`/`runtime`/`tool_version`/`build_hash`, and returns the stored `CustodyEntryRow`.
   * @undefinedBehaviour Throws if the database is read-only, closed, or `inputs`/`outputs` fail canonical serialization.
   */
  appendCustodyEntry(_input: AppendCustodyInput): CustodyEntryRow {
    return unimplemented('LibraryStore.appendCustodyEntry');
  }

  /**
   * Verifies custody chain integrity from entry 1 through head and checks an optional historical or head anchor (REQ-PRV-021, REQ-PRV-084).
   *
   * @pre Store is open.
   * @post Returns `{ ok: true, count, headSeq, headHash }` iff every entry `1..N` has contiguous `seq`, valid `prev_hash`, matching `entry_hash`, and (when `anchor` is provided) entry `anchor.seq` exists in the verified chain with `entryHash === anchor.entryHash`.
   * @undefinedBehaviour Returns `{ ok: false, ..., error }` on any tamper, gap, reorder, or missing/mismatched anchor without mutating the database.
   */
  verifyCustodyChain(_anchor?: { readonly seq: number; readonly entryHash: string }): CustodyVerificationResult {
    return unimplemented('LibraryStore.verifyCustodyChain');
  }

  /**
   * Indexes a record's text, tool, and harness into contentless-delete `record_fts` using `setReadBigInts(true)` (REQ-STO-101, RFC-0002 Storage).
   *
   * @pre Store is open; `recordId` is a positive `bigint`.
   * @post Inserts the `record_fts` row keyed by `recordId` without altering evidence tables.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  indexRecordFts(_recordId: bigint, _text: string, _tool: string, _harness: string): void {
    unimplemented('LibraryStore.indexRecordFts');
  }

  /**
   * Removes an entry from contentless-delete `record_fts` by `recordId` using `setReadBigInts(true)` (REQ-STO-101, REQ-STO-016).
   *
   * @pre Store is open; `recordId` is a positive `bigint`.
   * @post Deletes the matching `record_fts` row without altering append-only evidence tables.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  deleteRecordFts(_recordId: bigint): void {
    unimplemented('LibraryStore.deleteRecordFts');
  }
}
