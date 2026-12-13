import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import type { LineEol, SplitLinesResult } from '../provenance/hash.ts';
import * as hash from '../provenance/hash.ts';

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

type Ro<T> = Readonly<T>;
type SN = string | null;
type BN = bigint | null;
type DecVal = bigint | number | string | null;
type EntryKind = 'file' | 'dir' | 'symlink' | 'other';
type RelKind = 'extends' | 'divergent';

type SSF1 = Ro<{ fileId: bigint; sha256: string; deduplicated: boolean; lineCount: number }>;
export type StoreSourceFileResult = SSF1 & Ro<{ newLineHashes: readonly string[]; newLineCount: number; deduplicatedLineCount: number }>;
export type SourceFileRow = Ro<{ id: bigint; sha256: string; size: number; format: string; lineBased: boolean; lineCount: number; bom: boolean }>;
export type VersionDetailRow = VersionRow & Ro<{ fileSha256: SN; setHash: SN; transcriptIdentity: string }>;
type AcqReq = Ro<{ started: string; startedUtc: string; method: string; root: string; toolVersion: string; buildHash: string; runtime: string }>;
type AcqOpt1 = Ro<{ os?: string; osVersion?: string; zone?: string; custodian?: string; credentialOptIn?: boolean }>;
type AcqOpt2 = Ro<{ sqlite?: string; zlib?: string; icu?: string; tzdata?: string }>;
export type InsertAcquisitionInput = AcqReq & AcqOpt1 & AcqOpt2 & Ro<{ host: string | Uint8Array; osUser: string | Uint8Array }>;
type AcqF1 = Ro<{ id: bigint; rowHash: string; host: string; os: string; osVersion: string; osUser: string; zone: string; custodian: string }>;
export type AcquisitionRow = AcqReq & AcqF1 & Ro<{ credentialOptIn: boolean; sqlite: string; zlib: string; icu: string; tzdata: string }>;
type OccBase = Ro<{ acquisitionId: bigint; path: string; type: EntryKind; outcome: string }>;
type OccI1 = Ro<{ fileId?: BN; setId?: BN; linkTarget?: SN; linkCount?: number | bigint; fsType?: SN; reason?: SN; reasonIsOsError?: boolean }>;
type OccI2 = Ro<{ sizeStart?: DecVal; sizeEnd?: DecVal; hashStart?: SN; hashCopy?: SN; hashEnd?: SN; attempts?: number }>;
type OccI3 = Ro<{ flag?: 'live' | 'grew' | 'shrank' | null; mtime?: DecVal; ctime?: DecVal; btime?: DecVal; atime?: DecVal; owner?: SN }>;
type OccI4 = Ro<{ mode?: DecVal; osFileId?: DecVal; osVolumeId?: DecVal; xattrs?: readonly (readonly [string, string])[] | null }>;
export type InsertOccurrenceInput = OccBase & OccI1 & OccI2 & OccI3 & OccI4 & Ro<{ placeholder?: boolean; adapter?: SN; adapterVersion?: SN }>;
type OccO1 = Ro<{ id: bigint; fileId: BN; setId: BN; rowHash: string; linkTarget: SN; linkCount: string; fsType: SN; reason: SN }>;
type OccO2 = Ro<{ sizeStart: SN; sizeEnd: SN; hashStart: SN; hashCopy: SN; hashEnd: SN; attempts: number; flag: SN; mtime: SN; ctime: SN }>;
type OccO3 = Ro<{ btime: SN; atime: SN; owner: SN; mode: SN; osFileId: SN; osVolumeId: SN; xattrs: SN; placeholder: boolean; adapter: SN }>;
export type OccurrenceRow = OccBase & OccO1 & OccO2 & OccO3 & Ro<{ adapterVersion: SN }>;
export type InsertVersionRelationInput = Ro<{ transcriptIdentity?: string; aVersionId: bigint; bVersionId: bigint; kind: RelKind; firstDiff?: SN }>;
export type VersionRelationRow = Ro<{ id: bigint; rowHash: string; a: bigint; b: bigint; aKey: string; bKey: string; kind: RelKind; firstDiff: SN }>;
export type InsertObservationInput = Ro<{ kind: string; recordIds?: readonly bigint[]; fileIds?: readonly bigint[]; detail: Ro<Record<string, unknown>> }>;
type ObsA = Ro<{ id: bigint; rowHash: string; kind: string; recordIds: readonly bigint[]; fileIds: readonly bigint[] }>;
export type ObservationRow = ObsA & Ro<{ detail: Ro<Record<string, unknown>> }>;
export type RecordWithSourceRow = RecordRow & Ro<{ fileSha256: SN; setHash: SN }>;
type MSV1 = Ro<{ sessionId: bigint; transcriptId: bigint; identity: string; versionId: bigint; fileId: BN; fileSha256: SN }>;
export type ManifestSessionVersion = MSV1 & Ro<{ fileSize: number | null; setId: BN; setHash: SN }>;
type SetMem = Ro<{ setId: bigint; fileId: bigint; role: string; sha256: string; size: number }>;
type MD1 = Ro<{ sessionVersions: readonly ManifestSessionVersion[]; setMembers: readonly SetMem[]; unassignedFiles: readonly string[] }>;
export type ManifestData = MD1 & Ro<{ acquisitionHashes: readonly string[]; occurrenceHashes: readonly string[] }>;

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

interface RecordBase {
  readonly versionId: bigint;
  readonly locatorKind: LocatorKind;
  readonly recordSha256: string | null;
  readonly seq: number;
  readonly kind: string;
  readonly role: string;
  readonly tsPrecision: TimestampPrecision;
  readonly tsZoneSource: ZoneSource;
  readonly tsSource: TimeSource;
  readonly adapter: string;
  readonly adapterVersion: string;
}

export interface InsertRecordInput extends RecordBase {
  readonly locator: Readonly<Record<string, string | number>>;
  readonly naturalKey?: string | null;
  readonly tsRaw?: string | null;
  readonly tsUtc?: string | null;
  readonly harnessVersion?: string | null;
  readonly uninterpreted?: readonly (readonly [string, string])[];
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface RecordRow extends RecordBase {
  readonly id: bigint;
  readonly rowHash: string;
  readonly locator: string;
  readonly naturalKey: string | null;
  readonly tsRaw: string | null;
  readonly tsUtc: string | null;
  readonly harnessVersion: string | null;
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

const SCHEMA_V1_SQL = `CREATE TABLE blob (sha256 TEXT PRIMARY KEY, size INTEGER NOT NULL, codec TEXT NOT NULL CHECK (codec IN ('none','br')), data BLOB); CREATE TABLE blob_chunk (sha256 TEXT NOT NULL REFERENCES blob(sha256), n INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (sha256, n)); CREATE TABLE source_file (id INTEGER PRIMARY KEY AUTOINCREMENT, sha256 TEXT NOT NULL UNIQUE, size INTEGER NOT NULL, format TEXT NOT NULL, line_based INTEGER NOT NULL CHECK (line_based IN (0,1)), line_count INTEGER NOT NULL, bom INTEGER NOT NULL CHECK (bom IN (0,1)));
CREATE TABLE source_set (id INTEGER PRIMARY KEY AUTOINCREMENT, set_hash TEXT NOT NULL UNIQUE CHECK (length(set_hash) = 64 AND set_hash NOT GLOB '*[^0-9a-f]*')); CREATE TABLE source_set_member (set_id INTEGER NOT NULL REFERENCES source_set(id), role TEXT NOT NULL CHECK (role IN ('db','wal','shm','journal')), file_id INTEGER NOT NULL REFERENCES source_file(id), PRIMARY KEY (set_id, role)); CREATE TABLE source_line (file_id INTEGER NOT NULL REFERENCES source_file(id), line_no INTEGER NOT NULL, byte_offset INTEGER NOT NULL, line_sha256 TEXT NOT NULL REFERENCES blob(sha256), eol TEXT NOT NULL CHECK (eol IN ('', char(10), char(13)||char(10))), PRIMARY KEY (file_id, line_no));
CREATE TABLE acquisition (id INTEGER PRIMARY KEY AUTOINCREMENT, started TEXT NOT NULL UNIQUE, row_hash TEXT NOT NULL, started_utc TEXT NOT NULL, method TEXT NOT NULL, host TEXT NOT NULL, os TEXT NOT NULL, os_version TEXT NOT NULL, os_user TEXT NOT NULL, root TEXT NOT NULL, zone TEXT NOT NULL, custodian TEXT NOT NULL, credential_opt_in INTEGER NOT NULL CHECK (credential_opt_in IN (0,1)), tool_version TEXT NOT NULL, build_hash TEXT NOT NULL, runtime TEXT NOT NULL, sqlite TEXT NOT NULL, zlib TEXT NOT NULL, icu TEXT NOT NULL, tzdata TEXT NOT NULL); CREATE TABLE reparse (id INTEGER PRIMARY KEY AUTOINCREMENT, started TEXT NOT NULL UNIQUE, row_hash TEXT NOT NULL, started_utc TEXT NOT NULL, adapter TEXT NOT NULL, adapter_version TEXT NOT NULL, host TEXT NOT NULL, os TEXT NOT NULL, os_version TEXT NOT NULL, os_user TEXT NOT NULL, zone TEXT NOT NULL, tool_version TEXT NOT NULL, build_hash TEXT NOT NULL, runtime TEXT NOT NULL, sqlite TEXT NOT NULL, zlib TEXT NOT NULL, icu TEXT NOT NULL, tzdata TEXT NOT NULL);
CREATE TABLE occurrence (id INTEGER PRIMARY KEY AUTOINCREMENT, acquisition_id INTEGER NOT NULL REFERENCES acquisition(id), file_id INTEGER REFERENCES source_file(id), set_id INTEGER REFERENCES source_set(id), row_hash TEXT NOT NULL, path TEXT NOT NULL, type TEXT NOT NULL CHECK (type IN ('file','dir','symlink','other')), link_target TEXT, link_count TEXT NOT NULL, fs_type TEXT, outcome TEXT NOT NULL, reason TEXT, size_start TEXT, size_end TEXT, hash_start TEXT, hash_copy TEXT, hash_end TEXT, attempts INTEGER NOT NULL, flag TEXT, mtime TEXT, ctime TEXT, btime TEXT, atime TEXT, owner TEXT, mode TEXT, os_file_id TEXT, os_volume_id TEXT, xattrs TEXT, placeholder INTEGER NOT NULL CHECK (placeholder IN (0,1)), adapter TEXT, adapter_version TEXT); CREATE TABLE session (id INTEGER PRIMARY KEY AUTOINCREMENT, harness TEXT NOT NULL CHECK (length(harness) > 0), native_id TEXT NOT NULL CHECK (length(native_id) > 0), UNIQUE (harness, native_id)); CREATE TABLE transcript (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL REFERENCES session(id), identity TEXT NOT NULL UNIQUE, parent_transcript_id INTEGER REFERENCES transcript(id));
CREATE TABLE version (id INTEGER PRIMARY KEY AUTOINCREMENT, transcript_id INTEGER NOT NULL REFERENCES transcript(id), file_id INTEGER UNIQUE REFERENCES source_file(id), set_id INTEGER UNIQUE REFERENCES source_set(id), CHECK ((file_id IS NULL) <> (set_id IS NULL))); CREATE TABLE parse (id INTEGER PRIMARY KEY AUTOINCREMENT, version_id INTEGER NOT NULL REFERENCES version(id), adapter TEXT NOT NULL, adapter_version TEXT NOT NULL, run TEXT NOT NULL, limits TEXT NOT NULL, engine TEXT, damaged INTEGER NOT NULL CHECK (damaged IN (0,1)), UNIQUE (version_id, adapter, adapter_version)); CREATE TABLE version_relation (id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash TEXT NOT NULL, a INTEGER NOT NULL REFERENCES version(id), b INTEGER NOT NULL REFERENCES version(id), kind TEXT NOT NULL CHECK (kind IN ('extends','divergent')), first_diff TEXT); CREATE TABLE record_acquisition (record_id INTEGER NOT NULL REFERENCES record(id), acquisition_id INTEGER NOT NULL REFERENCES acquisition(id), by TEXT NOT NULL, row_hash TEXT NOT NULL, PRIMARY KEY (record_id, by));
CREATE TABLE record (id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash TEXT NOT NULL, version_id INTEGER NOT NULL REFERENCES version(id), locator_kind TEXT NOT NULL CHECK (locator_kind IN ('line','sqlite-row','sqlite-kv','byte-range')), locator TEXT NOT NULL, record_sha256 TEXT, seq INTEGER NOT NULL, kind TEXT NOT NULL, role TEXT NOT NULL, natural_key TEXT, ts_raw TEXT, ts_utc TEXT, ts_precision TEXT NOT NULL, ts_zone_source TEXT NOT NULL, ts_source TEXT NOT NULL, harness_version TEXT, adapter TEXT NOT NULL, adapter_version TEXT NOT NULL, uninterpreted TEXT NOT NULL, meta TEXT NOT NULL, UNIQUE (version_id, locator, adapter, adapter_version)); CREATE TABLE observation (id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash TEXT NOT NULL, kind TEXT NOT NULL, record_ids TEXT NOT NULL, file_ids TEXT NOT NULL, detail TEXT NOT NULL); CREATE VIRTUAL TABLE record_fts USING fts5(text, tool, harness, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0'); CREATE TABLE custody_log (seq INTEGER PRIMARY KEY, entry_json TEXT NOT NULL, entry_hash TEXT NOT NULL);`;

const TRIGGERS_V1_SQL =
  'blob blob_chunk source_file source_set source_set_member source_line acquisition reparse occurrence session transcript version parse version_relation record record_acquisition observation custody_log'
    .split(' ')
    .map(
      (t) =>
        `CREATE TRIGGER ${t}_no_update BEFORE UPDATE ON ${t} BEGIN SELECT RAISE(ABORT,'append-only table'); END;` +
        `CREATE TRIGGER ${t}_no_delete BEFORE DELETE ON ${t} BEGIN SELECT RAISE(ABORT,'append-only table'); END;`,
    )
    .join('');

const UTF8 = new TextEncoder();
const UTF8_DEC = new TextDecoder();
const asStr = (v: string | Uint8Array): string => (typeof v === 'string' ? v : UTF8_DEC.decode(v));
const optDec = (v: bigint | number | string | null | undefined): string | null => (v === null || v === undefined ? null : String(v));
const cmpLex = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const plain = <T extends object>(r: T): T => ({ ...r });
const ACQ_INS =
  'INSERT INTO acquisition (started,row_hash,started_utc,method,host,os,os_version,os_user,root,zone,custodian,credential_opt_in,tool_version,build_hash,runtime,sqlite,zlib,icu,tzdata) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
const OCC_INS =
  'INSERT INTO occurrence (acquisition_id,file_id,set_id,row_hash,path,type,link_target,link_count,fs_type,outcome,reason,size_start,size_end,hash_start,hash_copy,hash_end,attempts,flag,mtime,ctime,btime,atime,owner,mode,os_file_id,os_volume_id,xattrs,placeholder,adapter,adapter_version) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
const OBS_COLS = 'id,row_hash AS rowHash,kind,record_ids AS recordIds,file_ids AS fileIds,detail';
type RawObsRow = { id: bigint; rowHash: string; kind: string; recordIds: string; fileIds: string; detail: string };
const parseIds = (j: string): bigint[] => (JSON.parse(j) as string[]).map(BigInt);
const parseObs = (r: RawObsRow): ObservationRow => ({ ...r, recordIds: parseIds(r.recordIds), fileIds: parseIds(r.fileIds), detail: JSON.parse(r.detail) });
const colStrs = (db: DatabaseSync, sql: string): string[] => (db.prepare(sql).all() as Record<string, string>[]).map((r) => Object.values(r)[0]);
const ACQ_COLS =
  'id,started,row_hash AS rowHash,started_utc AS startedUtc,method,host,os,os_version AS osVersion,os_user AS osUser,root,zone,custodian,credential_opt_in AS credentialOptIn,tool_version AS toolVersion,build_hash AS buildHash,runtime,sqlite,zlib,icu,tzdata';
const OCC_COLS =
  'id,acquisition_id AS acquisitionId,file_id AS fileId,set_id AS setId,row_hash AS rowHash,path,type,link_target AS linkTarget,link_count AS linkCount,fs_type AS fsType,outcome,reason,size_start AS sizeStart,size_end AS sizeEnd,hash_start AS hashStart,hash_copy AS hashCopy,hash_end AS hashEnd,attempts,flag,mtime,ctime,btime,atime,owner,mode,os_file_id AS osFileId,os_volume_id AS osVolumeId,xattrs,placeholder,adapter,adapter_version AS adapterVersion';
const RECORD_COLS =
  'id,row_hash AS rowHash,version_id AS versionId,locator_kind AS locatorKind,locator,record_sha256 AS recordSha256,seq,kind,role,natural_key AS naturalKey,ts_raw AS tsRaw,ts_utc AS tsUtc,ts_precision AS tsPrecision,ts_zone_source AS tsZoneSource,ts_source AS tsSource,harness_version AS harnessVersion,adapter,adapter_version AS adapterVersion,uninterpreted,meta';
const RECORD_INSERT_SQL =
  'INSERT INTO record (row_hash,version_id,locator_kind,locator,record_sha256,seq,kind,role,natural_key,ts_raw,ts_utc,ts_precision,ts_zone_source,ts_source,harness_version,adapter,adapter_version,uninterpreted,meta) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';

const enableDefensive = (db: DatabaseSync): void => {
  (db as { enableDefensive?: (v: boolean) => void }).enableDefensive?.(true);
};
const pragma = (db: DatabaseSync, name: string): unknown => Object.values(db.prepare('PRAGMA ' + name).get() as Record<string, unknown>)[0];

/**
 * SQLite-backed library store implementing the frozen RFC-0002 v1 schema, append-only triggers, line deduplication, and hash-chained custody log (REQ-STO-010..047, REQ-STO-101, REQ-PRV-008..084, REQ-SEC-065).
 */
export class LibraryStore {
  readonly #db: DatabaseSync;
  readonly #lockPath: string | null;
  readonly #readOnly: boolean;
  #lockDepth = 0;

  private constructor(db: DatabaseSync, lockPath: string | null, readOnly = false) {
    this.#db = db;
    this.#lockPath = lockPath;
    this.#readOnly = readOnly;
  }

  #big(sql: string): StatementSync {
    const stmt = this.#db.prepare(sql);
    stmt.setReadBigInts(true);
    return stmt;
  }

  #all<T extends object>(sql: string, ...p: SQLInputValue[]): T[] {
    return (this.#big(sql).all(...p) as T[]).map(plain);
  }

  /** Acquires `viewsesh.lock` (`BEGIN EXCLUSIVE`, busy timeout 0) for `fn`, supporting re-entrant nesting (REQ-STO-020, REQ-STO-029, REQ-STO-035, REQ-STO-049).
   * @pre Store is open. @post Holds exclusive writer lock across `fn` and releases on exit while readers stay lock-free. @undefinedBehaviour Throws `Error` immediately on lock contention or propagates `fn` errors after release. */
  withWriteLock<T>(fn: () => T): T {
    if (this.#lockPath === null) return fn();
    if (this.#lockDepth > 0) {
      this.#lockDepth += 1;
      try {
        return fn();
      } finally {
        this.#lockDepth -= 1;
      }
    }
    const lockDb = new DatabaseSync(this.#lockPath, { defensive: true });
    enableDefensive(lockDb);
    try {
      lockDb.exec('PRAGMA trusted_schema = OFF; PRAGMA busy_timeout = 0; BEGIN EXCLUSIVE;');
    } catch (err) {
      lockDb.close();
      throw new Error('Library writer lock is busy: another viewsesh process is writing', { cause: err });
    }
    this.#lockDepth = 1;
    try {
      return fn();
    } finally {
      this.#lockDepth = 0;
      try {
        lockDb.exec('ROLLBACK');
      } finally {
        lockDb.close();
      }
    }
  }

  #tx<T>(fn: () => T): T {
    return this.withWriteLock(() => {
      this.#db.exec('BEGIN IMMEDIATE');
      try {
        const result = fn();
        this.#db.exec('COMMIT');
        return result;
      } catch (err) {
        this.#db.exec('ROLLBACK');
        throw err;
      }
    });
  }

  #insertCustodyRow(input: AppendCustodyInput): CustodyEntryRow {
    const head = this.#db.prepare('SELECT seq, entry_hash FROM custody_log ORDER BY seq DESC LIMIT 1').get() as { seq: number; entry_hash: string } | undefined;
    const seq = head ? head.seq + 1 : 1;
    const utc = input.utc ?? new Date().toISOString();
    const prevHash = head ? head.entry_hash : hash.GENESIS_PREV_HASH;
    const built = hash.buildCustodyEntry({ seq, utc, event: input.event, ...input.context, inputs: input.inputs, outputs: input.outputs, prevHash });
    this.#big('INSERT INTO custody_log (seq, entry_json, entry_hash) VALUES (?, ?, ?)').run(seq, built.entryJson, built.entryHash);
    return { seq, ...built };
  }

  /**
   * Opens or initializes a `viewsesh.db` library database with defensive PRAGMAs, version checks, and optional confirmed migrations (REQ-STO-025..027, REQ-STO-034, REQ-STO-042, REQ-STO-044, REQ-STO-046, REQ-STO-047, REQ-SEC-065, REQ-PTH-029, REQ-SEC-500).
   *
   * @pre `dbPath` points to a writable local path (new or existing viewsesh SQLite database); any `options.migrations` are strictly contiguous starting at `CURRENT_SCHEMA_VERSION + 1`.
   * @post Initializes the frozen RFC-0002 v1 schema (`application_id = 0x76736573`, `user_version = 1`, WAL, FK, `trusted_schema = OFF`, defensive mode), refuses foreign or future-version DBs untouched, and runs migrations only when `confirmMigration: true` (logging each as a `migration` custody entry).
   * @undefinedBehaviour Throws `Error` on foreign `application_id`, future `user_version` (stating a newer viewsesh is needed), unconfirmed older schema version, or non-contiguous migrations without modifying the existing database.
   */
  static open(dbPath: string, options?: OpenStoreOptions): LibraryStore {
    const migrations = options?.migrations ?? [];
    let expected = CURRENT_SCHEMA_VERSION + 1;
    for (const m of migrations) {
      if (m.version !== expected) throw new Error(`Migrations must be contiguous: expected ${expected}, got ${m.version}`);
      expected += 1;
    }
    const maxVersion = expected - 1;
    if (fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0) {
      const probe = new DatabaseSync(dbPath, { readOnly: true, defensive: true });
      try {
        enableDefensive(probe);
        probe.exec('PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0; PRAGMA cell_size_check = ON;');
        const appId = Number(pragma(probe, 'application_id'));
        if (appId !== VIEWSESH_APPLICATION_ID) throw new Error(`Refusing foreign SQLite database: application_id 0x${appId.toString(16)}`);
        const cur = Number(pragma(probe, 'user_version'));
        if (cur > maxVersion) throw new Error(`Library schema version ${cur} exceeds supported version ${maxVersion}; needs a newer viewsesh`);
        if (cur < maxVersion && options?.confirmMigration !== true) {
          throw new Error(`Library schema version ${cur} requires confirmation to migrate to ${maxVersion}`);
        }
        if (cur < maxVersion && !options?.migrationContext) {
          throw new Error('migrationContext is required to confirm migrations');
        }
      } finally {
        probe.close();
      }
    }
    fs.mkdirSync(path.dirname(dbPath), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(dbPath, { defensive: true });
    try {
      enableDefensive(db);
      db.exec('PRAGMA trusted_schema = OFF; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
      const lockPath =
        dbPath === ':memory:'
          ? null
          : path.join(path.dirname(dbPath), path.basename(dbPath) === 'viewsesh.db' ? 'viewsesh.lock' : `${path.basename(dbPath)}.lock`);
      const store = new LibraryStore(db, lockPath);
      let ver = store.schemaVersion;
      if (ver === 0) {
        store.#tx(() => {
          db.exec(`PRAGMA application_id = ${VIEWSESH_APPLICATION_ID};${SCHEMA_V1_SQL}${TRIGGERS_V1_SQL}PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
        });
        ver = CURRENT_SCHEMA_VERSION;
      }
      if (ver < maxVersion && options?.confirmMigration === true) {
        const ctx = options.migrationContext;
        if (!ctx) throw new Error('migrationContext is required to confirm migrations');
        for (const m of migrations) {
          if (m.version <= ver) continue;
          const prev = ver;
          store.#tx(() => {
            m.up((sql) => db.exec(sql));
            db.exec(`PRAGMA user_version = ${m.version};`);
            const io = { from_version: prev, to_version: m.version };
            store.#insertCustodyRow({ event: 'migration', context: ctx, inputs: io, outputs: io });
          });
          ver = m.version;
        }
      }
      return store;
    } catch (err) {
      db.close();
      throw err;
    }
  }

  /**
   * Current `PRAGMA user_version` of the open library database (REQ-STO-025).
   *
   * @pre Store is open.
   * @post Returns the positive integer schema version.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  get schemaVersion(): number {
    return Number(pragma(this.#db, 'user_version'));
  }

  /**
   * Reads active connection-level security and mode PRAGMAs from the open SQLite handle (REQ-SEC-065, REQ-STO-034).
   *
   * @pre Store is open.
   * @post Returns `{ trustedSchema, foreignKeys, journalMode }` directly from the live `DatabaseSync` connection.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  get connectionSecurity(): { readonly trustedSchema: boolean; readonly foreignKeys: boolean; readonly journalMode: string } {
    return {
      trustedSchema: Number(pragma(this.#db, 'trusted_schema')) !== 0,
      foreignKeys: Number(pragma(this.#db, 'foreign_keys')) !== 0,
      journalMode: String(pragma(this.#db, 'journal_mode')).toLowerCase(),
    };
  }

  /**
   * Closes the underlying SQLite connection (REQ-STO-029).
   *
   * @pre Store is open.
   * @post Releases the SQLite connection cleanly.
   * @undefinedBehaviour Calling methods after `close()` throws a SQLite closed-database error.
   */
  close(): void {
    this.#db.close();
  }

  /**
   * Stores a raw source file in `viewsesh.db` (deduplicated per line when `lineBased` or as a single blob otherwise) and rolls back on rebuild hash mismatch (REQ-STO-010, REQ-STO-011, REQ-STO-015, REQ-STO-032, REQ-PRV-007, REQ-PRV-008).
   *
   * @pre Store is open; `input.bytes` holds raw unmodified source bytes.
   * @post Deduplicates identical files and identical lines by SHA-256, verifies byte-for-byte rebuild inside the transaction, and commits atomically; if rebuilt bytes hash differently from `input.bytes`, rolls back all writes and throws.
   * @undefinedBehaviour Throws `Error` on rebuild hash mismatch leaving zero new rows in `blob`, `source_file`, or `source_line`.
   */
  storeSourceFile(input: StoreSourceFileInput): StoreSourceFileResult {
    const sha256 = hash.hashBytes(input.bytes);
    return this.#tx(() => {
      const existing = this.#big('SELECT id, line_count FROM source_file WHERE sha256 = ?').get(sha256) as { id: bigint; line_count: bigint } | undefined;
      if (existing) {
        const lc = Number(existing.line_count);
        return { fileId: existing.id, sha256, deduplicated: true, lineCount: lc, newLineHashes: [], newLineCount: 0, deduplicatedLineCount: lc };
      }
      const split = input.lineBased ? (input.splitter ?? hash.splitLines)(input.bytes) : null;
      const lineCount = split ? split.lines.length : 0;
      const insBlob = this.#big("INSERT OR IGNORE INTO blob (sha256, size, codec, data) VALUES (?, ?, 'none', ?)");
      const insFile = this.#big('INSERT INTO source_file (sha256, size, format, line_based, line_count, bom) VALUES (?, ?, ?, ?, ?, ?)');
      const fileId = BigInt(insFile.run(sha256, input.bytes.byteLength, input.format, split ? 1 : 0, lineCount, split?.bom ? 1 : 0).lastInsertRowid);
      const newLineHashes: string[] = [];
      let [newLineCount, deduplicatedLineCount] = [0, 0];
      if (split) {
        const insLine = this.#big('INSERT INTO source_line (file_id, line_no, byte_offset, line_sha256, eol) VALUES (?, ?, ?, ?, ?)');
        for (const l of split.lines) {
          const lh = hash.hashBytes(l.bytes);
          if (BigInt(insBlob.run(lh, l.bytes.byteLength, l.bytes).changes) > 0n) {
            newLineHashes.push(lh);
            newLineCount += 1;
          } else deduplicatedLineCount += 1;
          insLine.run(fileId, l.lineNo, l.byteOffset, lh, l.eol);
        }
      } else {
        insBlob.run(sha256, input.bytes.byteLength, input.bytes);
      }
      if (hash.hashBytes(this.rebuildSourceFile(fileId)) !== sha256) throw new Error(`Source file rebuild hash mismatch for ${sha256}`);
      return { fileId, sha256, deduplicated: false, lineCount, newLineHashes, newLineCount, deduplicatedLineCount };
    });
  }

  /**
   * Rebuilds exact original file bytes for `fileId` from stored `source_file`, `source_line`, and `blob` rows (REQ-STO-011).
   *
   * @pre Store is open; `fileId` references an existing `source_file.id`.
   * @post Returns a `Uint8Array` equal byte-for-byte to the stored source file.
   * @undefinedBehaviour Throws `Error` if `fileId` does not exist or its stored blob bytes are missing or corrupt.
   */
  rebuildSourceFile(fileId: bigint): Uint8Array {
    type FileMeta = { sha256: string; line_based: bigint; bom: bigint };
    const file = this.#big('SELECT sha256, line_based, bom FROM source_file WHERE id = ?').get(fileId) as FileMeta | undefined;
    if (!file) throw new Error(`source_file not found: ${fileId}`);
    if (file.line_based === 0n) {
      const row = this.#db.prepare('SELECT data FROM blob WHERE sha256 = ?').get(file.sha256) as { data: Uint8Array | null } | undefined;
      if (!row?.data) throw new Error(`blob data missing for ${file.sha256}`);
      return new Uint8Array(row.data);
    }
    const sql = 'SELECT b.data, sl.eol FROM source_line sl JOIN blob b ON b.sha256 = sl.line_sha256 WHERE sl.file_id = ? ORDER BY sl.line_no';
    const rows = this.#db.prepare(sql).all(fileId) as { data: Uint8Array; eol: LineEol }[];
    return hash.rebuildFromLines(
      file.bom !== 0n,
      rows.map((r) => ({ bytes: new Uint8Array(r.data), eol: r.eol })),
    );
  }

  /**
   * Counts distinct deduplicated `blob` rows currently stored in `viewsesh.db` (REQ-STO-010).
   *
   * @pre Store is open.
   * @post Returns the non-negative count of `blob` rows.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  countBlobs(): number {
    return Number((this.#db.prepare('SELECT COUNT(*) AS n FROM blob').get() as { n: number }).n);
  }

  /**
   * Counts distinct `source_file` rows currently stored in `viewsesh.db` (REQ-STO-015).
   *
   * @pre Store is open.
   * @post Returns the non-negative count of `source_file` rows.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  countSourceFiles(): number {
    return Number((this.#db.prepare('SELECT COUNT(*) AS n FROM source_file').get() as { n: number }).n);
  }

  /**
   * Inserts or retrieves a session row keyed by `(harness, nativeId)` (REQ-STO-016, RFC-0002 Storage).
   *
   * @pre Store is open; `harness` and `nativeId` are non-empty strings.
   * @post Returns the existing or newly inserted `SessionRow` with a `bigint` `id`.
   * @undefinedBehaviour Throws if called after `close()` or on empty identifiers.
   */
  upsertSession(harness: string, nativeId: string): SessionRow {
    return this.#tx(() => {
      const sel = this.#big('SELECT id, harness, native_id AS nativeId FROM session WHERE harness = ? AND native_id = ?');
      const row = sel.get(harness, nativeId) as SessionRow | undefined;
      if (row) return row;
      const id = BigInt(this.#big('INSERT INTO session (harness, native_id) VALUES (?, ?)').run(harness, nativeId).lastInsertRowid);
      return { id, harness, nativeId };
    });
  }

  /**
   * Ensures a `transcript` and `version` row exist for either a stored `fileId` or `setId` (REQ-PRV-015, RFC-0002 Storage).
   *
   * @pre Store is open; `sessionId` exists; exactly one of `fileId` or `setId` is provided.
   * @post Returns the existing or newly created `VersionRow` bound to `fileId` or `setId`.
   * @undefinedBehaviour Throws `Error` if neither or both of `fileId` and `setId` are supplied, or on foreign-key violation.
   */
  ensureTranscriptAndVersion(input: { readonly sessionId: bigint; readonly identity: string; readonly fileId?: bigint; readonly setId?: bigint }): VersionRow {
    return this.#tx(() => {
      const tr = this.#big('SELECT id FROM transcript WHERE identity = ?').get(input.identity) as { id: bigint } | undefined;
      const insTr = () => BigInt(this.#big('INSERT INTO transcript (session_id, identity) VALUES (?, ?)').run(input.sessionId, input.identity).lastInsertRowid);
      const transcriptId = tr ? tr.id : insTr();
      const [f, s] = [input.fileId ?? null, input.setId ?? null];
      const selVer = this.#big('SELECT id, transcript_id AS transcriptId, file_id AS fileId, set_id AS setId FROM version WHERE file_id IS ? AND set_id IS ?');
      const ver = selVer.get(f, s) as VersionRow | undefined;
      if (ver) return ver;
      const id = BigInt(this.#big('INSERT INTO version (transcript_id, file_id, set_id) VALUES (?, ?, ?)').run(transcriptId, f, s).lastInsertRowid);
      return { id, transcriptId, fileId: f, setId: s };
    });
  }

  /**
   * Creates a `source_set` and binds member files for SQLite/multi-file provenance sources (REQ-PRV-015).
   *
   * @pre Store is open; `setHash` matches `SHA256_HEX_RE`; every member `fileId` exists in `source_file`.
   * @post Returns the existing or newly created `source_set.id` as a `bigint`.
   * @undefinedBehaviour Throws on invalid `setHash` or foreign-key violation.
   */
  ensureSourceSet(setHash: string, members: readonly { readonly role: 'db' | 'wal' | 'shm' | 'journal'; readonly fileId: bigint }[]): bigint {
    return this.#tx(() => {
      const existing = this.#big('SELECT id FROM source_set WHERE set_hash = ?').get(setHash) as { id: bigint } | undefined;
      if (existing) return existing.id;
      const setId = BigInt(this.#big('INSERT INTO source_set (set_hash) VALUES (?)').run(setHash).lastInsertRowid);
      const ins = this.#big('INSERT INTO source_set_member (set_id, role, file_id) VALUES (?, ?, ?)');
      for (const m of members) ins.run(setId, m.role, m.fileId);
      return setId;
    });
  }

  /**
   * Inserts a parsed record row with its frozen RFC-0002 v1 `row_hash` using `setReadBigInts(true)` (REQ-PRV-015, REQ-STO-101).
   *
   * @pre Store is open; `input.versionId` exists in `version`; `(versionId, locator, adapter, adapterVersion)` is unique.
   * @post Persists the record in a transaction using `stmt.setReadBigInts(true)`, caps `naturalKey >= 64` bytes to SHA-256, computes RFC-0002 v1 `rowHash`, and returns the `RecordRow` with `bigint` `id`.
   * @undefinedBehaviour Throws on duplicate locator key, missing `versionId`, or invalid canonical JSON values.
   */
  insertRecord(input: InsertRecordInput): RecordRow {
    return this.#tx(() => {
      const verSql =
        'SELECT sf.sha256 AS file_sha, ss.set_hash AS set_hash FROM version v LEFT JOIN source_file sf ON sf.id = v.file_id LEFT JOIN source_set ss ON ss.id = v.set_id WHERE v.id = ?';
      const ver = this.#db.prepare(verSql).get(input.versionId) as { file_sha: string | null; set_hash: string | null } | undefined;
      if (!ver) throw new Error(`version not found: ${input.versionId}`);
      const source = ver.file_sha !== null ? { file: ver.file_sha } : { set: ver.set_hash as string };
      const rawKey = input.naturalKey ?? null;
      const naturalKey = rawKey !== null && UTF8.encode(rawKey).byteLength >= 64 ? hash.capSourceValue(rawKey) : rawKey;
      const [tsRaw, tsUtc, harnessVersion, uninterp] = [input.tsRaw ?? null, input.tsUtc ?? null, input.harnessVersion ?? null, input.uninterpreted ?? []];
      const [locator, uninterpreted, meta] = [hash.canonicalJson(input.locator), hash.canonicalJson(uninterp), hash.canonicalJson(input.meta ?? {})];
      const hex = (s: string | null): string | null => (s !== null ? hash.toHex(s) : null);
      const f1 = { v: 1 as const, source, locator: input.locator, seq: input.seq, record: input.recordSha256, kind: input.kind, role: input.role };
      const f2 = { natural_key: rawKey !== null ? hash.capSourceValue(rawKey) : null, ts_raw: hex(tsRaw), ts_utc: tsUtc };
      const f3 = { ts_precision: input.tsPrecision, ts_zone_source: input.tsZoneSource, ts_source: input.tsSource, adapter: input.adapter };
      const f4 = { harness_version: hex(harnessVersion), adapter_version: input.adapterVersion, uninterpreted: uninterp };
      const rowHash = hash.hashRecordRow({ ...f1, ...f2, ...f3, ...f4 });
      const p1: SQLInputValue[] = [rowHash, input.versionId, input.locatorKind, locator, input.recordSha256, input.seq, input.kind, input.role];
      const p2: SQLInputValue[] = [naturalKey, tsRaw, tsUtc, input.tsPrecision, input.tsZoneSource, input.tsSource, harnessVersion];
      const p3: SQLInputValue[] = [input.adapter, input.adapterVersion, uninterpreted, meta];
      const id = BigInt(this.#big(RECORD_INSERT_SQL).run(...p1, ...p2, ...p3).lastInsertRowid);
      return { ...input, id, rowHash, locator, naturalKey, tsRaw, tsUtc, harnessVersion, uninterpreted, meta };
    });
  }

  /**
   * Reads all persisted records for `versionId` ordered by `seq ASC, id ASC` (REQ-PRV-015).
   *
   * @pre Store is open.
   * @post Returns ordered `RecordRow[]` with `bigint` IDs.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  getRecordsByVersion(versionId: bigint): RecordRow[] {
    const rows = this.#big(`SELECT ${RECORD_COLS} FROM record WHERE version_id = ? ORDER BY seq ASC, id ASC`).all(versionId) as Record<string, unknown>[];
    return rows.map((r) => ({ ...(r as unknown as RecordRow), seq: Number(r.seq as bigint) }));
  }

  /**
   * Appends a hash-chained RFC-0002 custody entry inside a `BEGIN IMMEDIATE` transaction (REQ-PRV-020, REQ-PRV-021).
   *
   * @pre Store is open; `input.event` is non-empty; `input.inputs`/`outputs` satisfy `canonicalJson`.
   * @post Chains `prev_hash` from the current head (or 64-zero genesis for `seq = 1`), stores exact RFC-0002 JSON with `os_user`/`host`/`runtime`/`tool_version`/`build_hash`, and returns the stored `CustodyEntryRow`.
   * @undefinedBehaviour Throws if the database is read-only, closed, or `inputs`/`outputs` fail canonical serialization.
   */
  appendCustodyEntry(input: AppendCustodyInput): CustodyEntryRow {
    return this.#tx(() => this.#insertCustodyRow(input));
  }

  /**
   * Appends one or more hash-chained custody entries in a single `BEGIN IMMEDIATE` transaction after verifying an optional expected head anchor (REQ-PRV-020, REQ-PRV-021, REQ-SEC-259).
   *
   * @pre Store is open; `entries` is non-empty; every entry's `inputs`/`outputs` satisfy `canonicalJson`.
   * @post Verifies the live custody head matches `expectedHead` (if supplied) inside `BEGIN IMMEDIATE`, appends every entry in order chaining `prev_hash`, and commits atomically; rolls back all entries on any mismatch or error.
   * @undefinedBehaviour Throws `Error` if `entries` is empty, `expectedHead` differs from the live custody head, or serialization fails, leaving `custody_log` unchanged.
   */
  appendCustodyBatch(entries: readonly AppendCustodyInput[], expectedHead?: { readonly seq: number; readonly entryHash: string }): CustodyEntryRow[] {
    if (entries.length === 0) throw new RangeError('appendCustodyBatch requires at least one entry');
    return this.#tx(() => {
      if (expectedHead !== undefined) {
        const head = this.#db.prepare('SELECT seq, entry_hash FROM custody_log ORDER BY seq DESC LIMIT 1').get() as
          | { seq: number; entry_hash: string }
          | undefined;
        const [curSeq, curHash] = [head?.seq ?? 0, head?.entry_hash ?? hash.GENESIS_PREV_HASH];
        if (curSeq !== expectedHead.seq || curHash !== expectedHead.entryHash) {
          throw new Error(`Custody log head moved: expected ${expectedHead.seq}:${expectedHead.entryHash}, found ${curSeq}:${curHash}`);
        }
      }
      return entries.map((e) => this.#insertCustodyRow(e));
    });
  }

  /**
   * Verifies custody chain integrity from entry 1 through head and checks an optional historical or head anchor (REQ-PRV-021, REQ-PRV-084).
   *
   * @pre Store is open.
   * @post Returns `{ ok: true, count, headSeq, headHash }` iff every entry `1..N` has contiguous `seq`, valid `prev_hash`, matching `entry_hash`, and (when `anchor` is provided) entry `anchor.seq` exists in the verified chain with `entryHash === anchor.entryHash`.
   * @undefinedBehaviour Returns `{ ok: false, ..., error }` on any tamper, gap, reorder, or missing/mismatched anchor without mutating the database.
   */
  verifyCustodyChain(anchor?: { readonly seq: number; readonly entryHash: string }): CustodyVerificationResult {
    type Row = { seq: number; entry_json: string; entry_hash: string };
    const rows = this.#db.prepare('SELECT seq, entry_json, entry_hash FROM custody_log ORDER BY seq ASC').all() as Row[];
    let [prevHash, headSeq, anchorMatched] = [hash.GENESIS_PREV_HASH, 0, anchor === undefined];
    const fail = (error: string, s = headSeq, h = prevHash): CustodyVerificationResult => ({ ok: false, count: rows.length, headSeq: s, headHash: h, error });
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const expectedSeq = i + 1;
      let parsed: { seq?: unknown; prev_hash?: unknown } | null = null;
      try {
        parsed = JSON.parse(row.entry_json) as { seq?: unknown; prev_hash?: unknown };
      } catch {
        parsed = null;
      }
      const bad = row.seq !== expectedSeq || hash.hashBytes(UTF8.encode(row.entry_json)) !== row.entry_hash;
      if (bad || parsed?.seq !== expectedSeq || parsed?.prev_hash !== prevHash) return fail(`Custody integrity failure at seq ${row.seq}`);
      if (anchor && row.seq === anchor.seq) {
        if (row.entry_hash !== anchor.entryHash) return fail(`Anchor hash mismatch at seq ${anchor.seq}`, row.seq, row.entry_hash);
        anchorMatched = true;
      }
      [headSeq, prevHash] = [row.seq, row.entry_hash];
    }
    return anchorMatched ? { ok: true, count: rows.length, headSeq, headHash: prevHash } : fail(`Anchor seq ${anchor?.seq} not found`);
  }

  /**
   * Indexes a record's text, tool, and harness into contentless-delete `record_fts` using `setReadBigInts(true)` (REQ-STO-101, RFC-0002 Storage).
   *
   * @pre Store is open; `recordId` is a positive `bigint`.
   * @post Inserts the `record_fts` row keyed by `recordId` without altering evidence tables.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  indexRecordFts(recordId: bigint, text: string, tool: string, harness: string): void {
    this.withWriteLock(() => {
      this.#big('INSERT INTO record_fts (rowid, text, tool, harness) VALUES (?, ?, ?, ?)').run(recordId, text, tool, harness);
    });
  }

  /** Opens an existing `viewsesh.db` strictly read-only with defensive mode, `trusted_schema = OFF`, and `query_only = ON` without touching `viewsesh.lock` (REQ-STO-029, 049, REQ-SRC-043, 111, 198). @pre Existing viewsesh DB. @post Read-only `LibraryStore` validated against `VIEWSESH_APPLICATION_ID`. @undefinedBehaviour Throws on missing/foreign DB. */
  static openReadOnly(dbPath: string, options?: { readonly ftsVocabTable?: 'v_terms' }): LibraryStore {
    const db = new DatabaseSync(dbPath, { readOnly: true, defensive: true });
    try {
      enableDefensive(db);
      db.exec('PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0;');
      const appId = Number(pragma(db, 'application_id'));
      if (appId !== VIEWSESH_APPLICATION_ID) throw new Error(`Refusing foreign SQLite database: application_id 0x${appId.toString(16)}`);
      if (options?.ftsVocabTable === 'v_terms') db.exec('CREATE VIRTUAL TABLE temp.v_terms USING fts5vocab(main, record_fts, row);');
      db.exec('PRAGMA query_only = ON;');
      return new LibraryStore(db, null, true);
    } catch (err) {
      db.close();
      throw err;
    }
  }
  /** Executes a parameterized read-only SQL query against a `LibraryStore.openReadOnly` handle (REQ-STO-029, REQ-SRC-043). @pre Read-only handle. @post Plain-object rows. @undefinedBehaviour Throws on writable/closed handle or write SQL. */
  queryReadOnly(sql: string, params: readonly SQLInputValue[] = [], readBigInts = false): Record<string, unknown>[] {
    if (!this.#readOnly) throw new Error('queryReadOnly requires a handle opened with LibraryStore.openReadOnly.');
    const stmt = readBigInts ? this.#big(sql) : this.#db.prepare(sql);
    return (stmt.all(...params) as Record<string, unknown>[]).map((r) => ({ ...r }));
  }

  /**
   * Removes an entry from contentless-delete `record_fts` by `recordId` using `setReadBigInts(true)` (REQ-STO-101, REQ-STO-016).
   *
   * @pre Store is open; `recordId` is a positive `bigint`.
   * @post Deletes the matching `record_fts` row without altering append-only evidence tables.
   * @undefinedBehaviour Throws if called after `close()`.
   */
  deleteRecordFts(recordId: bigint): void {
    this.withWriteLock(() => {
      this.#big('DELETE FROM record_fts WHERE rowid = ?').run(recordId);
    });
  }

  /** Inserts an RFC-0002 v1 `acquisition` row under the writer lock with its canonical `row_hash` (REQ-PRV-009, REQ-STO-020, REQ-STO-101).
   * @pre Store is open; `input.started` uniquely names the custody anchor. @post Appends one immutable `acquisition` row and returns `AcquisitionRow`. @undefinedBehaviour Throws on duplicate `started`, busy lock, or closed DB. */
  insertAcquisition(input: InsertAcquisitionInput): AcquisitionRow {
    const [osName, osVersion, zone, custodian] = [input.os ?? process.platform, input.osVersion ?? '', input.zone ?? 'UTC', input.custodian ?? 'unspecified'];
    const [cred, sqlite, zlib, icu, tzdata] = [Boolean(input.credentialOptIn), input.sqlite ?? '', input.zlib ?? '', input.icu ?? '', input.tzdata ?? ''];
    const f1 = { v: 1, started: input.started, started_utc: input.startedUtc, method: input.method, host: hash.toHex(input.host), os: hash.toHex(osName) };
    const f2 = { os_version: hash.toHex(osVersion), os_user: hash.toHex(input.osUser), root: hash.toHex(input.root), zone, custodian: hash.toHex(custodian) };
    const f3 = { credential_opt_in: cred, tool_version: input.toolVersion, build_hash: input.buildHash, runtime: input.runtime };
    const [rowHash, host, osUser] = [hash.hashCanonicalJson({ ...f1, ...f2, ...f3, sqlite, zlib, icu, tzdata }), asStr(input.host), asStr(input.osUser)];
    const r1 = { started: input.started, rowHash, startedUtc: input.startedUtc, method: input.method, host, os: osName, osVersion, osUser };
    const r2 = { root: input.root, zone, custodian, credentialOptIn: cred, toolVersion: input.toolVersion, buildHash: input.buildHash, runtime: input.runtime };
    return this.#tx(() => {
      const p1: SQLInputValue[] = [r1.started, rowHash, r1.startedUtc, r1.method, host, osName, osVersion, osUser, r2.root, zone, custodian];
      const p2: SQLInputValue[] = [cred ? 1 : 0, r2.toolVersion, r2.buildHash, r2.runtime, sqlite, zlib, icu, tzdata];
      return { id: BigInt(this.#big(ACQ_INS).run(...p1, ...p2).lastInsertRowid), ...r1, ...r2, sqlite, zlib, icu, tzdata };
    });
  }

  /** Lists all persisted `acquisition` rows in ascending `id` order without taking the writer lock (REQ-STO-024, REQ-PRV-009).
   * @pre Store is open. @post Returns plain `AcquisitionRow[]` with `bigint` IDs and boolean `credentialOptIn`. @undefinedBehaviour Throws if closed. */
  listAcquisitions(): AcquisitionRow[] {
    const map = (r: Record<string, unknown>) => ({ ...(r as unknown as AcquisitionRow), credentialOptIn: r.credentialOptIn !== 0n });
    return this.#all<Record<string, unknown>>(`SELECT ${ACQ_COLS} FROM acquisition ORDER BY id ASC`).map(map);
  }
  /** Inserts an RFC-0002 v1 `occurrence` row under the writer lock with its canonical `row_hash` (REQ-PRV-010, REQ-PRV-034, REQ-DED-010, REQ-STO-020, REQ-STO-101).
   * @pre Store is open; `acquisitionId` and any non-null `fileId`/`setId` exist. @post Appends one immutable `occurrence` row and returns `OccurrenceRow`. @undefinedBehaviour Throws on unknown IDs, FK error, busy lock, or closed DB. */
  insertOccurrence(input: InsertOccurrenceInput): OccurrenceRow {
    return this.#tx(() => {
      const acq = this.#big('SELECT started FROM acquisition WHERE id = ?').get(input.acquisitionId) as { started: string } | undefined;
      if (!acq) throw new Error(`acquisition not found: ${input.acquisitionId}`);
      const [fileId, setId] = [input.fileId ?? null, input.setId ?? null];
      const fRow = fileId !== null ? (this.#db.prepare('SELECT sha256 FROM source_file WHERE id = ?').get(fileId) as { sha256: string } | undefined) : null;
      const sRow = setId !== null ? (this.#db.prepare('SELECT set_hash FROM source_set WHERE id = ?').get(setId) as { set_hash: string } | undefined) : null;
      const [linkTarget, linkCount, fsType, reason] = [input.linkTarget ?? null, String(input.linkCount ?? 0), input.fsType ?? null, input.reason ?? null];
      const [sizeStart, sizeEnd, attempts, flag] = [optDec(input.sizeStart), optDec(input.sizeEnd), input.attempts ?? 1, input.flag ?? null];
      const [hashStart, hashCopy, hashEnd] = [input.hashStart ?? null, input.hashCopy ?? null, input.hashEnd ?? null];
      const [mtime, ctime, btime, atime] = [optDec(input.mtime), optDec(input.ctime), optDec(input.btime), optDec(input.atime)];
      const [owner, mode, osFileId, osVolumeId] = [input.owner ?? null, optDec(input.mode), optDec(input.osFileId), optDec(input.osVolumeId)];
      const sortedX = input.xattrs ? [...input.xattrs].map(([k, v]) => [hash.toHex(k), v] as const).sort((a, b) => cmpLex(a[0], b[0])) : null;
      const [xattrs, placeholder] = [sortedX ? hash.canonicalJson(sortedX) : null, Boolean(input.placeholder)];
      const [adapter, av, ltHex] = [input.adapter ?? null, input.adapterVersion ?? null, linkTarget !== null ? hash.toHex(linkTarget) : null];
      const hReas = reason !== null && (input.reasonIsOsError === true || !/^[\x20-\x7e]*$/.test(reason)) ? hash.toHex(reason) : reason;
      const h1 = { v: 1, acquisition: acq.started, file: fRow?.sha256 ?? null, set: sRow?.set_hash ?? null, path: hash.toHex(input.path), type: input.type };
      const h2 = { link_target: ltHex, link_count: linkCount, fs_type: fsType, outcome: input.outcome, reason: hReas };
      const h3 = { size_start: sizeStart, size_end: sizeEnd, hash_start: hashStart, hash_copy: hashCopy, hash_end: hashEnd, attempts, flag };
      const h4 = { mtime, ctime, btime, atime, owner, mode, os_file_id: osFileId, os_volume_id: osVolumeId, xattrs: sortedX, placeholder };
      const rowHash = hash.hashCanonicalJson({ ...h1, ...h2, ...h3, ...h4, adapter, adapter_version: av });
      const p1: SQLInputValue[] = [input.acquisitionId, fileId, setId, rowHash, input.path, input.type, linkTarget, linkCount, fsType, input.outcome, reason];
      const p2: SQLInputValue[] = [sizeStart, sizeEnd, hashStart, hashCopy, hashEnd, attempts, flag, mtime, ctime, btime, atime];
      const p3: SQLInputValue[] = [owner, mode, osFileId, osVolumeId, xattrs, placeholder ? 1 : 0, adapter, av];
      const id = BigInt(this.#big(OCC_INS).run(...p1, ...p2, ...p3).lastInsertRowid);
      const r1 = { id, acquisitionId: input.acquisitionId, fileId, setId, rowHash, path: input.path, type: input.type, linkTarget, linkCount, fsType };
      const r2 = { outcome: input.outcome, reason, sizeStart, sizeEnd, hashStart, hashCopy, hashEnd, attempts, flag, mtime, ctime, btime, atime };
      return { ...r1, ...r2, owner, mode, osFileId, osVolumeId, xattrs, placeholder, adapter, adapterVersion: av };
    });
  }

  /** Lists persisted `occurrence` rows optionally filtered by `acquisitionId`, `fileId`, or `setId` without taking the writer lock (REQ-STO-024, REQ-PRV-010, REQ-DED-010).
   * @pre Store is open. @post Returns matching plain `OccurrenceRow[]` ordered by `id ASC`. @undefinedBehaviour Throws if closed. */
  listOccurrences(filter?: { readonly acquisitionId?: bigint; readonly fileId?: bigint; readonly setId?: bigint }): OccurrenceRow[] {
    const f = filter ?? {};
    const cols: [string, bigint | undefined][] = [
      ['acquisition_id', f.acquisitionId],
      ['file_id', f.fileId],
      ['set_id', f.setId],
    ];
    const pairs = cols.filter((x): x is [string, bigint] => x[1] !== undefined);
    const where = pairs.length > 0 ? ` WHERE ${pairs.map((x) => `${x[0]} = ?`).join(' AND ')}` : '';
    const sql = `SELECT ${OCC_COLS} FROM occurrence${where} ORDER BY id ASC`;
    const b = (r: Record<string, unknown>) => ({ attempts: Number(r.attempts as bigint), placeholder: r.placeholder !== 0n });
    return this.#all<Record<string, unknown>>(sql, ...pairs.map((x) => x[1])).map((r) => ({ ...(r as unknown as OccurrenceRow), ...b(r) }));
  }
  /** Returns all stored versions of a transcript (by `transcriptId` or `identity`) ordered by content hash without taking the writer lock (REQ-STO-018, REQ-STO-024).
   * @pre Store is open. @post Returns plain `VersionDetailRow[]` with `fileSha256`, `setHash`, and `transcriptIdentity`. @undefinedBehaviour Throws if closed. */
  getVersionsByTranscript(transcriptIdOrIdentity: bigint | string): VersionDetailRow[] {
    const col = typeof transcriptIdOrIdentity === 'bigint' ? 'v.transcript_id = ?' : 't.identity = ?';
    const sql = `SELECT v.id,v.transcript_id AS transcriptId,v.file_id AS fileId,v.set_id AS setId,sf.sha256 AS fileSha256,ss.set_hash AS setHash,t.identity AS transcriptIdentity FROM version v JOIN transcript t ON t.id = v.transcript_id LEFT JOIN source_file sf ON sf.id = v.file_id LEFT JOIN source_set ss ON ss.id = v.set_id WHERE ${col} ORDER BY COALESCE(sf.sha256, ss.set_hash) ASC, v.id ASC`;
    return this.#all<VersionDetailRow>(sql, transcriptIdOrIdentity);
  }
  /** Persists an order-independent RFC-0002 v1 `version_relation` row under the writer lock idempotently (REQ-DED-002..004, REQ-DED-011, REQ-STO-020, REQ-STO-101).
   * @pre Store is open; both version IDs exist. @post Normalizes `divergent` pairs (`a < b`), computes v1 `rowHash`, and inserts once. @undefinedBehaviour Throws on missing version, busy lock, or closed DB. */
  insertVersionRelation(input: InsertVersionRelationInput): VersionRelationRow {
    return this.#tx(() => {
      type VInfo = { id: bigint; identity: string; fileSha: SN; setHash: SN };
      type VR = { id: bigint; rowHash: string; a: bigint; b: bigint; kind: RelKind; firstDiff: SN };
      const q =
        'SELECT v.id,t.identity,sf.sha256 AS fileSha,ss.set_hash AS setHash FROM version v JOIN transcript t ON t.id = v.transcript_id LEFT JOIN source_file sf ON sf.id = v.file_id LEFT JOIN source_set ss ON ss.id = v.set_id WHERE v.id = ?';
      const [rA, rB] = [this.#big(q).get(input.aVersionId) as VInfo | undefined, this.#big(q).get(input.bVersionId) as VInfo | undefined];
      if (!rA || !rB) throw new Error(`version not found for relation: ${input.aVersionId}, ${input.bVersionId}`);
      const kStr = (v: VInfo) => (v.fileSha ?? v.setHash) as string;
      const kObj = (v: VInfo) => (v.fileSha !== null ? { file: v.fileSha } : { set: v.setHash as string });
      const [va, vb] = input.kind === 'divergent' && kStr(rB) < kStr(rA) ? [rB, rA] : [rA, rB];
      const [aKey, bKey, firstDiff] = [kStr(va), kStr(vb), input.firstDiff ?? null];
      const form = { v: 1, transcript: input.transcriptIdentity ?? va.identity, a: kObj(va), b: kObj(vb), kind: input.kind, first_diff: firstDiff };
      const rowHash = hash.hashCanonicalJson(form);
      const selSql = 'SELECT id,row_hash AS rowHash,a,b,kind,first_diff AS firstDiff FROM version_relation WHERE row_hash = ?';
      const existing = this.#big(selSql).get(rowHash) as VR | undefined;
      if (existing) return plain({ ...existing, aKey, bKey });
      const ins = this.#big('INSERT INTO version_relation (row_hash,a,b,kind,first_diff) VALUES (?,?,?,?,?)');
      const id = BigInt(ins.run(rowHash, va.id, vb.id, input.kind, firstDiff).lastInsertRowid);
      return { id, rowHash, a: va.id, b: vb.id, aKey, bKey, kind: input.kind, firstDiff };
    });
  }

  /** Lists persisted `version_relation` rows (optionally for one `transcriptId`) without taking the writer lock (REQ-DED-004, REQ-DED-011, REQ-STO-024).
   * @pre Store is open. @post Returns plain `VersionRelationRow[]` ordered by `(aKey, bKey, id)`. @undefinedBehaviour Throws if closed. */
  listVersionRelations(transcriptId?: bigint): VersionRelationRow[] {
    const where = transcriptId !== undefined ? ' WHERE va.transcript_id = ?' : '';
    const sql = `SELECT vr.id,vr.row_hash AS rowHash,vr.a,vr.b,COALESCE(sfa.sha256,ssa.set_hash) AS aKey,COALESCE(sfb.sha256,ssb.set_hash) AS bKey,vr.kind,vr.first_diff AS firstDiff FROM version_relation vr JOIN version va ON va.id = vr.a JOIN version vb ON vb.id = vr.b LEFT JOIN source_file sfa ON sfa.id = va.file_id LEFT JOIN source_set ssa ON ssa.id = va.set_id LEFT JOIN source_file sfb ON sfb.id = vb.file_id LEFT JOIN source_set ssb ON ssb.id = vb.set_id${where} ORDER BY aKey ASC, bKey ASC, vr.id ASC`;
    return transcriptId !== undefined ? this.#all<VersionRelationRow>(sql, transcriptId) : this.#all<VersionRelationRow>(sql);
  }

  /** Persists an order-independent RFC-0002 v1 `observation` row under the writer lock idempotently (REQ-DED-008, REQ-DED-009, REQ-DED-012, REQ-STO-020, REQ-STO-101).
   * @pre Store is open; referenced IDs exist; `detail` is valid canonical JSON. @post Deduplicates by v1 `rowHash` over sorted record/file hashes. @undefinedBehaviour Throws on missing ID, bad `detail`, busy lock, or closed DB. */
  insertObservation(input: InsertObservationInput): ObservationRow {
    return this.#tx(() => {
      const cmpBig = (a: bigint, b: bigint) => (a < b ? -1 : a > b ? 1 : 0);
      const [recIds, fileIds] = [[...new Set(input.recordIds ?? [])].sort(cmpBig), [...new Set(input.fileIds ?? [])].sort(cmpBig)];
      const getVal = (sql: string, id: bigint, label: string) => {
        const row = this.#db.prepare(sql).get(id) as Record<string, string> | undefined;
        if (!row) throw new Error(`${label} not found for observation: ${id}`);
        return Object.values(row)[0];
      };
      const recHashes = recIds.map((id) => getVal('SELECT row_hash FROM record WHERE id = ?', id, 'record')).sort(cmpLex);
      const fileHashes = fileIds.map((id) => getVal('SELECT sha256 FROM source_file WHERE id = ?', id, 'source_file')).sort(cmpLex);
      const rowHash = hash.hashCanonicalJson({ v: 1, kind: input.kind, records: recHashes, files: fileHashes, detail: input.detail });
      const existing = this.#big(`SELECT ${OBS_COLS} FROM observation WHERE row_hash = ?`).get(rowHash) as RawObsRow | undefined;
      if (existing) return parseObs(existing);
      const [recJson, fileJson, detJson] = [hash.canonicalJson(recIds.map(String)), hash.canonicalJson(fileIds.map(String)), hash.canonicalJson(input.detail)];
      const ins = this.#big('INSERT INTO observation (row_hash,kind,record_ids,file_ids,detail) VALUES (?,?,?,?,?)');
      const id = BigInt(ins.run(rowHash, input.kind, recJson, fileJson, detJson).lastInsertRowid);
      return { id, rowHash, kind: input.kind, recordIds: recIds, fileIds, detail: { ...input.detail } };
    });
  }

  /** Lists persisted `observation` rows optionally filtered by `kind` or `fileId` without taking the writer lock (REQ-DED-008, REQ-DED-009, REQ-DED-012, REQ-STO-024).
   * @pre Store is open. @post Returns matching plain `ObservationRow[]` ordered by `id ASC`. @undefinedBehaviour Throws if closed. */
  listObservations(filter?: { readonly kind?: string; readonly fileId?: bigint }): ObservationRow[] {
    const sql = `SELECT ${OBS_COLS} FROM observation${filter?.kind !== undefined ? ' WHERE kind = ?' : ''} ORDER BY id ASC`;
    const rows = (filter?.kind !== undefined ? this.#all<RawObsRow>(sql, filter.kind) : this.#all<RawObsRow>(sql)).map(parseObs);
    return filter?.fileId !== undefined ? rows.filter((o) => o.fileIds.includes(filter.fileId as bigint)) : rows;
  }
  /** Lists all stored `source_file` metadata rows without taking the writer lock for offline verification (REQ-STO-011, REQ-STO-024).
   * @pre Store is open. @post Returns plain `SourceFileRow[]` ordered by `id ASC`. @undefinedBehaviour Throws if closed. */
  listSourceFiles(): SourceFileRow[] {
    const sql = 'SELECT id,sha256,size,format,line_based AS lineBased,line_count AS lineCount,bom FROM source_file ORDER BY id ASC';
    const b = (r: Record<string, unknown>) => ({
      size: Number(r.size as bigint),
      lineBased: r.lineBased !== 0n,
      lineCount: Number(r.lineCount as bigint),
      bom: r.bom !== 0n,
    });
    return this.#all<Record<string, unknown>>(sql).map((r) => ({ ...(r as unknown as SourceFileRow), ...b(r) }));
  }
  /** Lists all stored `record` rows joined with their source file/set hashes without taking the writer lock (REQ-PRV-015, REQ-STO-024).
   * @pre Store is open. @post Returns plain `RecordWithSourceRow[]` ordered by `id ASC`. @undefinedBehaviour Throws if closed. */
  listAllRecords(): RecordWithSourceRow[] {
    const sql = `SELECT ${RECORD_COLS.replace(/(^|,)/g, '$1r.')},sf.sha256 AS fileSha256,ss.set_hash AS setHash FROM record r JOIN version v ON v.id = r.version_id LEFT JOIN source_file sf ON sf.id = v.file_id LEFT JOIN source_set ss ON ss.id = v.set_id ORDER BY r.id ASC`;
    return this.#all<Record<string, unknown>>(sql).map((r) => ({ ...(r as unknown as RecordWithSourceRow), seq: Number(r.seq as bigint) }));
  }
  /** Reads lock-free session versions, source-set members, unassigned files, and custody hashes for RFC-0002 manifests (REQ-PRV-022, REQ-DED-008, REQ-STO-024).
   * @pre Store is open. @post Returns sorted plain `ManifestData` without modifying the DB or taking the writer lock. @undefinedBehaviour Throws if closed. */
  listManifestData(): ManifestData {
    const svSql =
      'SELECT t.session_id AS sessionId,t.id AS transcriptId,t.identity,v.id AS versionId,v.file_id AS fileId,sf.sha256 AS fileSha256,sf.size AS fileSize,v.set_id AS setId,ss.set_hash AS setHash FROM version v JOIN transcript t ON t.id = v.transcript_id LEFT JOIN source_file sf ON sf.id = v.file_id LEFT JOIN source_set ss ON ss.id = v.set_id ORDER BY t.session_id ASC,t.identity ASC,COALESCE(sf.sha256,ss.set_hash) ASC';
    const smSql =
      'SELECT sm.set_id AS setId,sm.file_id AS fileId,sm.role,sf.sha256,sf.size FROM source_set_member sm JOIN source_file sf ON sf.id = sm.file_id ORDER BY sm.set_id ASC,sm.role ASC';
    const uaSql =
      'SELECT sha256 FROM source_file WHERE id NOT IN (SELECT file_id FROM version WHERE file_id IS NOT NULL) AND id NOT IN (SELECT sm.file_id FROM source_set_member sm JOIN version v ON v.set_id = sm.set_id) ORDER BY sha256 ASC';
    const [toN, num] = [(v: unknown) => (v === null ? null : Number(v as bigint)), (v: unknown) => Number(v as bigint)];
    const sessionVersions = this.#all<Record<string, unknown>>(svSql).map((r) => ({ ...(r as unknown as ManifestSessionVersion), fileSize: toN(r.fileSize) }));
    const setMembers = this.#all<Record<string, unknown>>(smSql).map((r) => ({ ...(r as unknown as ManifestData['setMembers'][number]), size: num(r.size) }));
    const [unassignedFiles, acquisitionHashes] = [colStrs(this.#db, uaSql), colStrs(this.#db, 'SELECT row_hash FROM acquisition ORDER BY row_hash ASC')];
    const occurrenceHashes = colStrs(this.#db, 'SELECT row_hash FROM occurrence ORDER BY row_hash ASC');
    return { sessionVersions, setMembers, unassignedFiles, acquisitionHashes, occurrenceHashes };
  }
}
