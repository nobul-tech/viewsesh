import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type Ro<T> = Readonly<T>;
export type SqliteColumnCell = Ro<{ name: string; t: 'int' | 'real' | 'text' | 'blob'; v: string }> | Ro<{ name: string; t: 'null'; v: null }>;
export type SqliteTableRow = Ro<{
  rowid: string;
  withoutRowid: boolean;
  cells: readonly SqliteColumnCell[];
  parseLimitReason?: string;
  parseLimitColumn?: string;
}>;
export type SqliteTableDump = Ro<{ name: string; withoutRowid: boolean; columns: readonly string[]; rows: readonly SqliteTableRow[] }>;
export type SqliteSourceSetBytes = Ro<{ db: Uint8Array; wal?: Uint8Array; shm?: Uint8Array; journal?: Uint8Array }>;
export type SqliteWorkerOptions = Ro<{
  timeoutMs?: number;
  maxRows?: number;
  maxOutputBytes?: number;
  maxCellBytes?: number;
  workRoot?: string;
  probeSql?: string;
}>;
export type SqliteWorkerSuccess = Ro<{ ok: true; sqliteVersion: string; tables: readonly SqliteTableDump[]; totalRows: number; workerPid: number }>;
export type SqliteWorkerFailureReason = 'quick-check-failed' | 'invalid-sqlite' | 'row-budget' | 'watchdog' | 'output-limit' | 'worker-error';
export type SqliteWorkerFailure = Ro<{ ok: false; reason: SqliteWorkerFailureReason; detail: string; timedOut: boolean; workerPid: number | null }>;
export type SqliteWorkerResult = SqliteWorkerSuccess | SqliteWorkerFailure;

/** Default safety bounds for the isolated foreign-SQLite parse worker (REQ-SEC-059, REQ-SEC-060, REQ-SEC-095, REQ-PRV-072).
 * @pre None; immutable default configuration object.
 * @post Exposes default timeout (60 s), row budget (10,000,000), output byte cap (64 MiB), and cell byte cap (4 MiB).
 * @undefinedBehaviour None. */
export const DEFAULT_SQLITE_WORKER_LIMITS = {
  timeoutMs: 60_000,
  maxRows: 10_000_000,
  maxOutputBytes: 64 * 1024 * 1024,
  maxCellBytes: 4 * 1024 * 1024,
} as const;

type WorkerRequest = { dbPath: string; hasSidecars: boolean; maxRows: number; maxCellBytes: number; probeSql?: string };
const WORKER_ENTRY = fileURLToPath(import.meta.url);
const SQLITE_LIMITS = {
  length: 268_435_456,
  sqlLength: 1_000_000,
  column: 2_000,
  exprDepth: 100,
  likePatternLength: 50_000,
  variableNumber: 999,
  triggerDepth: 10,
  attach: 0,
};
const cmpByte = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const quoteIdent = (name: string): string => `"${name.replaceAll('"', '""')}"`;
const fail = (reason: SqliteWorkerFailureReason, detail: string, workerPid: number | null, timedOut = false): SqliteWorkerFailure => ({
  ok: false,
  reason,
  detail,
  timedOut,
  workerPid,
});

function minimalEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const k of ['PATH', 'SystemRoot', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE']) if (process.env[k]) env[k] = process.env[k];
  return env;
}

function prepWorker(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions) {
  const cfg = { ...DEFAULT_SQLITE_WORKER_LIMITS, ...options };
  const base = cfg.workRoot ?? os.tmpdir();
  fs.mkdirSync(base, { recursive: true });
  const workDir = fs.mkdtempSync(path.join(base, 'viewsesh-sqlite-work-'));
  if (process.platform !== 'win32') fs.chmodSync(workDir, 0o700);
  const dbPath = path.join(workDir, 'source.db');
  const wr = (p: string, b: Uint8Array) => fs.writeFileSync(p, b, { mode: 0o600 });
  wr(dbPath, input.db);
  if (input.wal) wr(`${dbPath}-wal`, input.wal);
  if (input.shm) wr(`${dbPath}-shm`, input.shm);
  if (input.journal) wr(`${dbPath}-journal`, input.journal);
  const req: WorkerRequest = {
    dbPath,
    hasSidecars: Boolean(input.wal || input.journal),
    maxRows: cfg.maxRows,
    maxCellBytes: cfg.maxCellBytes,
    ...(cfg.probeSql ? { probeSql: cfg.probeSql } : {}),
  };
  return { cfg, workDir, req };
}

function cleanupWorkingCopy(workDir: string): void {
  fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 });
}

function parseWorkerStdout(stdout: string, stderr: string, pid: number | null): SqliteWorkerResult {
  const trimmed = stdout.trim();
  if (!trimmed) return fail('worker-error', stderr.trim() || 'empty worker response', pid);
  try {
    const parsed = JSON.parse(trimmed) as SqliteWorkerResult;
    if (typeof parsed === 'object' && parsed !== null && typeof parsed.ok === 'boolean') return parsed;
  } catch (err) {
    return fail('worker-error', `malformed worker output: ${err instanceof Error ? err.message : String(err)}`, pid);
  }
  return fail('worker-error', 'unexpected worker payload', pid);
}

/** Parses a foreign SQLite source set asynchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable working copy, spawns an isolated child Node process, enforces hardening PRAGMAs, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and resolves to `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export async function parseForeignSqliteInWorker(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions): Promise<SqliteWorkerResult> {
  const { cfg, workDir, req } = prepWorker(input, options);
  try {
    return await new Promise<SqliteWorkerResult>((resolve) => {
      const child = spawn(process.execPath, [WORKER_ENTRY], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: minimalEnv() });
      const pid = child.pid ?? null;
      const [outChunks, errChunks]: [Buffer[], Buffer[]] = [[], []];
      let [outBytes, errBytes, timedOut, overCap, settled] = [0, 0, false, false, false];
      const finish = (res: SqliteWorkerResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      };
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, cfg.timeoutMs);
      child.stdout.on('data', (chunk: Buffer) => {
        outBytes += chunk.byteLength;
        if (outBytes > cfg.maxOutputBytes) {
          overCap = true;
          child.kill('SIGKILL');
        } else outChunks.push(chunk);
      });
      child.stderr.on('data', (chunk: Buffer) => {
        if (errBytes < 16_384) {
          errBytes += chunk.byteLength;
          errChunks.push(chunk);
        }
      });
      child.stdin.on('error', () => {});
      child.on('error', (err) => finish(fail('worker-error', err.message, pid)));
      child.on('close', () => {
        if (timedOut) return finish(fail('watchdog', `watchdog timeout after ${cfg.timeoutMs}ms`, pid, true));
        if (overCap) return finish(fail('output-limit', `output exceeded ${cfg.maxOutputBytes} bytes`, pid));
        finish(parseWorkerStdout(Buffer.concat(outChunks).toString('utf8'), Buffer.concat(errChunks).toString('utf8'), pid));
      });
      child.stdin.end(JSON.stringify(req));
    });
  } finally {
    cleanupWorkingCopy(workDir);
  }
}

/** Parses a foreign SQLite source set synchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable working copy, spawns an isolated child Node process synchronously, enforces hardening PRAGMAs, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and returns `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export function parseForeignSqliteInWorkerSync(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions): SqliteWorkerResult {
  const { cfg, workDir, req } = prepWorker(input, options);
  try {
    const r = spawnSync(process.execPath, [WORKER_ENTRY], {
      input: JSON.stringify(req),
      timeout: cfg.timeoutMs,
      maxBuffer: cfg.maxOutputBytes,
      killSignal: 'SIGKILL',
      windowsHide: true,
      env: minimalEnv(),
      encoding: 'utf8',
    });
    const pid = r.pid ?? null;
    const code = (r.error as NodeJS.ErrnoException | undefined)?.code;
    if (code === 'ETIMEDOUT' || r.signal === 'SIGKILL') return fail('watchdog', `watchdog timeout after ${cfg.timeoutMs}ms`, pid, true);
    if (code === 'ENOBUFS') return fail('output-limit', `output exceeded ${cfg.maxOutputBytes} bytes`, pid);
    return r.error ? fail('worker-error', r.error.message, pid) : parseWorkerStdout(r.stdout ?? '', r.stderr ?? '', pid);
  } finally {
    cleanupWorkingCopy(workDir);
  }
}

function encodeCell(name: string, val: unknown, maxCellBytes: number): { cell: SqliteColumnCell; overLimit: boolean } {
  if (val === null || val === undefined) return { cell: { name, t: 'null', v: null }, overLimit: false };
  if (typeof val === 'bigint') return { cell: { name, t: 'int', v: val.toString() }, overLimit: false };
  if (typeof val === 'number') {
    const buf = Buffer.allocUnsafe(8);
    buf.writeDoubleBE(val, 0);
    return { cell: { name, t: 'real', v: buf.toString('hex') }, overLimit: false };
  }
  const [t, buf]: ['blob' | 'text', Buffer] =
    val instanceof Uint8Array ? ['blob', Buffer.from(val.buffer, val.byteOffset, val.byteLength)] : ['text', Buffer.from(String(val), 'utf8')];
  return { cell: { name, t, v: buf.toString('hex') }, overLimit: buf.byteLength > maxCellBytes };
}

async function runIsolatedWorker(): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  const rawReq = Buffer.concat(chunks).toString('utf8').trim();
  if (!rawReq) process.exit(1);
  const req = JSON.parse(rawReq) as WorkerRequest;
  const emit = (res: SqliteWorkerResult) => process.stdout.write(`${JSON.stringify(res)}\n`);
  const { DatabaseSync } = await import('node:sqlite');
  const target = req.hasSidecars ? req.dbPath : `${pathToFileURL(req.dbPath).href}?mode=ro&immutable=1`;
  let db: InstanceType<typeof DatabaseSync> | null = null;
  try {
    db = new DatabaseSync(target, {
      readOnly: !req.hasSidecars,
      defensive: true,
      allowExtension: false,
      enableForeignKeyConstraints: false,
      limits: SQLITE_LIMITS,
    });
    (db as { enableDefensive?: (v: boolean) => void }).enableDefensive?.(true);
    db.exec('PRAGMA query_only = ON; PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0; PRAGMA cell_size_check = ON;');
    const qcRows = db.prepare('PRAGMA quick_check').all() as Record<string, unknown>[];
    if (qcRows.length !== 1 || String(Object.values(qcRows[0] ?? {})[0] ?? '').toLowerCase() !== 'ok') {
      emit(fail('quick-check-failed', qcRows.map((r) => String(Object.values(r)[0] ?? '')).join('; ') || 'quick_check failed', process.pid));
      return;
    }
    if (req.probeSql) db.prepare(req.probeSql).all();
    const verRow = db.prepare('SELECT sqlite_version() AS v').get() as { v: string };
    const rawTables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as {
      name: string;
      sql: string | null;
    }[];
    const sortedTables = rawTables.map((t) => ({ name: String(t.name), sql: t.sql ?? '' })).sort((a, b) => cmpByte(a.name, b.name));
    const tables: SqliteTableDump[] = [];
    let totalRows = 0;
    for (const tbl of sortedTables) {
      const qName = quoteIdent(tbl.name);
      const cols = (db.prepare(`PRAGMA table_info(${qName})`).all() as Record<string, unknown>[]).map((r) => ({ name: String(r.name), pk: Number(r.pk ?? 0) }));
      const colNames = cols.map((c) => c.name);
      if (colNames.length === 0) continue;
      const lower = new Set(colNames.map((c) => c.toLowerCase()));
      let withoutRowid = /\bwithout\s+rowid\b/i.test(tbl.sql);
      let ridAlias = withoutRowid ? null : (['rowid', '_rowid_', 'oid'].find((c) => !lower.has(c)) ?? null);
      if (ridAlias !== null) {
        try {
          db.prepare(`SELECT ${ridAlias} FROM ${qName} LIMIT 0`).all();
        } catch {
          [withoutRowid, ridAlias] = [true, null];
        }
      } else withoutRowid = true;
      let ridKey = `__v_rid_${colNames.length}`;
      while (colNames.includes(ridKey)) ridKey += '_';
      const selectCols = colNames.map(quoteIdent).join(', ');
      const pkOrder = cols.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk);
      const selectSql =
        !withoutRowid && ridAlias
          ? `SELECT ${ridAlias} AS ${quoteIdent(ridKey)}, ${selectCols} FROM ${qName} ORDER BY ${ridAlias} ASC`
          : `SELECT ${selectCols} FROM ${qName}${pkOrder.length ? ` ORDER BY ${pkOrder.map((c) => `${quoteIdent(c.name)} ASC`).join(', ')}` : ''}`;
      const stmt = db.prepare(selectSql);
      stmt.setReadBigInts(true);
      const rows: SqliteTableRow[] = [];
      let pkSeq = 0;
      for (const rawRow of stmt.iterate() as Iterable<Record<string, unknown>>) {
        if (++totalRows > req.maxRows) {
          emit(fail('row-budget', `row budget exceeded (${req.maxRows})`, process.pid));
          return;
        }
        pkSeq += 1;
        let overLimit = false;
        const cells = colNames.map((cn) => {
          const enc = encodeCell(cn, rawRow[cn], req.maxCellBytes);
          overLimit ||= enc.overLimit;
          return enc.cell;
        });
        const ridVal = !withoutRowid && ridAlias ? rawRow[ridKey] : BigInt(pkSeq);
        const rowid = typeof ridVal === 'bigint' ? ridVal.toString() : String(ridVal ?? pkSeq);
        rows.push(overLimit ? { rowid, withoutRowid, cells, parseLimitReason: 'parseBytes' } : { rowid, withoutRowid, cells });
      }
      tables.push({ name: tbl.name, withoutRowid, columns: colNames, rows });
    }
    emit({ ok: true, sqliteVersion: String(verRow.v), tables, totalRows, workerPid: process.pid });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    emit(fail(/not a database|malformed|corrupt|unable to open/i.test(msg) ? 'invalid-sqlite' : 'worker-error', msg, process.pid));
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore close errors during worker teardown.
    }
  }
}

const isEntry =
  process.argv[1] !== undefined &&
  (process.platform === 'win32' ? path.resolve(process.argv[1]).toLowerCase() === WORKER_ENTRY.toLowerCase() : path.resolve(process.argv[1]) === WORKER_ENTRY);
if (isEntry) {
  runIsolatedWorker().catch((err: unknown) => {
    process.stdout.write(`${JSON.stringify(fail('worker-error', err instanceof Error ? err.message : String(err), process.pid))}\n`);
  });
}
