export type SqliteColumnCell =
  | Readonly<{ name: string; t: 'int'; v: string }>
  | Readonly<{ name: string; t: 'real'; v: string }>
  | Readonly<{ name: string; t: 'text'; v: string }>
  | Readonly<{ name: string; t: 'blob'; v: string }>
  | Readonly<{ name: string; t: 'null'; v: null }>;

export type SqliteTableRow = Readonly<{
  rowid: string;
  withoutRowid: boolean;
  cells: readonly SqliteColumnCell[];
  parseLimitReason?: string;
}>;

export type SqliteTableDump = Readonly<{
  name: string;
  withoutRowid: boolean;
  columns: readonly string[];
  rows: readonly SqliteTableRow[];
}>;

export type SqliteSourceSetBytes = Readonly<{
  db: Uint8Array;
  wal?: Uint8Array;
  shm?: Uint8Array;
  journal?: Uint8Array;
}>;

export type SqliteWorkerOptions = Readonly<{
  timeoutMs?: number;
  maxRows?: number;
  maxOutputBytes?: number;
  maxCellBytes?: number;
  workRoot?: string;
  probeSql?: string;
}>;

export type SqliteWorkerSuccess = Readonly<{
  ok: true;
  sqliteVersion: string;
  tables: readonly SqliteTableDump[];
  totalRows: number;
  workerPid: number;
}>;

export type SqliteWorkerFailureReason = 'quick-check-failed' | 'invalid-sqlite' | 'row-budget' | 'watchdog' | 'output-limit' | 'worker-error';

export type SqliteWorkerFailure = Readonly<{
  ok: false;
  reason: SqliteWorkerFailureReason;
  detail: string;
  timedOut: boolean;
  workerPid: number | null;
}>;

export type SqliteWorkerResult = SqliteWorkerSuccess | SqliteWorkerFailure;

/** Default safety bounds for the isolated foreign-SQLite parse worker (REQ-SEC-059, REQ-SEC-060, REQ-SEC-095, REQ-PRV-072).
 * @pre None; immutable default configuration object.
 * @post Exposes default timeout, row budget, output byte cap, and cell byte cap.
 * @undefinedBehaviour None. */
export const DEFAULT_SQLITE_WORKER_LIMITS = {
  timeoutMs: 60_000,
  maxRows: 10_000_000,
  maxOutputBytes: 64 * 1024 * 1024,
  maxCellBytes: 4 * 1024 * 1024,
} as const;

/** Parses a foreign SQLite source set asynchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable working copy, spawns an isolated child Node process, enforces hardening PRAGMAs, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and resolves to `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export async function parseForeignSqliteInWorker(_input: SqliteSourceSetBytes, _options?: SqliteWorkerOptions): Promise<SqliteWorkerResult> {
  return { ok: false, reason: 'worker-error', detail: 'stub', timedOut: false, workerPid: null };
}

/** Parses a foreign SQLite source set synchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable working copy, spawns an isolated child Node process synchronously, enforces hardening PRAGMAs, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and returns `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export function parseForeignSqliteInWorkerSync(_input: SqliteSourceSetBytes, _options?: SqliteWorkerOptions): SqliteWorkerResult {
  return { ok: false, reason: 'worker-error', detail: 'stub', timedOut: false, workerPid: null };
}
