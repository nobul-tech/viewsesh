import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolvePaths } from '../paths/index.ts';

type Ro<T> = Readonly<T>;
type RecU = Record<string, unknown>;
type Str = string;
type Lim = { parseLimitReason?: Str; parseLimitColumn?: Str };
export type SqliteColumnCell = Ro<{ name: Str; t: 'int' | 'real' | 'text' | 'blob'; v: Str }> | Ro<{ name: Str; t: 'null'; v: null }>;
export type SqliteTableRow = Ro<{ rowid: Str; withoutRowid: boolean; cells: readonly SqliteColumnCell[] } & Lim>;
export type SqliteTableDump = Ro<{ name: Str; withoutRowid: boolean; columns: readonly Str[]; rows: readonly SqliteTableRow[] }>;
export type SqliteSourceSetBytes = Ro<{ db: Uint8Array; wal?: Uint8Array; shm?: Uint8Array; journal?: Uint8Array }>;
type OptA = { timeoutMs?: number; maxRows?: number; maxOutputBytes?: number };
export type SqliteWorkerOptions = Ro<OptA & { maxCellBytes?: number; workRoot?: Str; probeSql?: Str }>;
export type SqliteHardeningState = Ro<{ queryOnly: boolean; trustedSchema: boolean; mmapSize: number; cellSizeCheck: boolean }>;
type OkA = { ok: true; sqliteVersion: Str; hardening: SqliteHardeningState };
export type SqliteWorkerSuccess = Ro<OkA & { tables: readonly SqliteTableDump[]; totalRows: number; workerPid: number }>;
export type SqliteWorkerFailureReason = 'quick-check-failed' | 'invalid-sqlite' | 'row-budget' | 'watchdog' | 'output-limit' | 'worker-error';
export type SqliteWorkerFailure = Ro<{ ok: false; reason: SqliteWorkerFailureReason; detail: Str; timedOut: boolean; workerPid: number | null }>;
export type SqliteWorkerResult = SqliteWorkerSuccess | SqliteWorkerFailure;

const L0 = { timeoutMs: 60_000, maxRows: 10_000_000 } as const;
/** Default safety bounds for the isolated foreign-SQLite parse worker (REQ-SEC-059, REQ-SEC-060, REQ-SEC-095, REQ-PRV-072).
 * @pre None; immutable default configuration object.
 * @post Exposes default timeout (60 s), row budget (10,000,000), output byte cap (64 MiB), and cell byte cap (4 MiB).
 * @undefinedBehaviour None. */
export const DEFAULT_SQLITE_WORKER_LIMITS = { ...L0, maxOutputBytes: 64 * 1024 * 1024, maxCellBytes: 4 * 1024 * 1024 } as const;

type WorkerReq = { dbPath: Str; hasSidecars: boolean; maxCellBytes: number; probeSql?: Str };
type NdMsg =
  | { t: 'meta'; sqliteVersion: Str; hardening: SqliteHardeningState; workerPid: number }
  | { t: 'tbl'; name: Str; withoutRowid: boolean; columns: Str[] }
  | ({ t: 'row'; rowid: Str; withoutRowid: boolean; cells: SqliteColumnCell[] } & Lim)
  | { t: 'done' }
  | { t: 'err'; reason: SqliteWorkerFailureReason; detail: Str; workerPid: number };

const WORKER_ENTRY = fileURLToPath(import.meta.url);
const L1 = { length: 268_435_456, sqlLength: 1_000_000, column: 2_000, exprDepth: 100 };
const SQLITE_LIMITS = { ...L1, likePatternLength: 50_000, variableNumber: 999, triggerDepth: 10, attach: 0 };
const ENV_KEYS = ['PATH', 'SystemRoot', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE'];
const cmpByte = (a: Str, b: Str): number => Buffer.compare(Buffer.from(a), Buffer.from(b));
const quoteIdent = (n: Str): Str => `"${n.replaceAll('"', '""')}"`;
const fail = (r: SqliteWorkerFailureReason, d: Str, p: number | null, t = false): SqliteWorkerFailure => ({
  ok: false,
  reason: r,
  detail: d,
  timedOut: t,
  workerPid: p,
});
const cleanupWork = (d: Str): void => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 });
const errStr = (e: unknown): Str => (e instanceof Error ? e.message : String(e));
const minimalEnv = (): NodeJS.ProcessEnv => Object.fromEntries(ENV_KEYS.flatMap((k) => (process.env[k] ? [[k, process.env[k]]] : [])));

function prepWorker(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions) {
  const cfg = { ...DEFAULT_SQLITE_WORKER_LIMITS, ...options };
  const plat = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
  const base = cfg.workRoot ?? path.join(resolvePaths({ platform: plat, homedir: os.homedir(), env: process.env, flavour: 'release' }).cache, 'work');
  fs.mkdirSync(base, { recursive: true, ...(process.platform !== 'win32' ? { mode: 0o700 } : {}) });
  const workDir = fs.mkdtempSync(path.join(base, 'viewsesh-sqlite-work-'));
  if (process.platform !== 'win32') fs.chmodSync(workDir, 0o700);
  const dbPath = path.join(workDir, 'source.db');
  const wr = (p: Str, b?: Uint8Array) => (b ? fs.writeFileSync(p, b, { mode: 0o600 }) : undefined);
  wr(dbPath, input.db);
  wr(`${dbPath}-wal`, input.wal);
  wr(`${dbPath}-shm`, input.shm);
  wr(`${dbPath}-journal`, input.journal);
  const probe = cfg.probeSql ? { probeSql: cfg.probeSql } : {};
  return { cfg, workDir, req: { dbPath, hasSidecars: Boolean(input.wal || input.journal), maxCellBytes: cfg.maxCellBytes, ...probe } as WorkerReq };
}

function createCollector(pid: number | null, maxRows: number) {
  const tables: { name: Str; withoutRowid: boolean; columns: Str[]; rows: SqliteTableRow[] }[] = [];
  let [sqliteVersion, workerPid, totalRows, done] = ['', pid ?? 0, 0, false];
  let hardening: SqliteHardeningState = { queryOnly: false, trustedSchema: true, mmapSize: -1, cellSizeCheck: false };
  let failure: SqliteWorkerFailure | null = null;
  const stop = (f: SqliteWorkerFailure): false => {
    failure = f;
    return false;
  };
  const pushLine = (line: Str): boolean => {
    const t = line.trim();
    if (!t || failure) return !failure;
    let m: NdMsg;
    try {
      m = JSON.parse(t) as NdMsg;
    } catch (e) {
      return stop(fail('worker-error', `malformed worker output: ${errStr(e)}`, pid));
    }
    if (m.t === 'meta') [sqliteVersion, hardening, workerPid] = [m.sqliteVersion, m.hardening, m.workerPid];
    else if (m.t === 'tbl') tables.push({ name: m.name, withoutRowid: m.withoutRowid, columns: m.columns, rows: [] });
    else if (m.t === 'row') {
      if (++totalRows > maxRows) return stop(fail('row-budget', `row budget exceeded (${maxRows})`, workerPid || pid));
      const ex = m.parseLimitReason ? { parseLimitReason: m.parseLimitReason, parseLimitColumn: m.parseLimitColumn } : {};
      tables[tables.length - 1]?.rows.push({ rowid: m.rowid, withoutRowid: m.withoutRowid, cells: m.cells, ...ex });
    } else if (m.t === 'done') done = true;
    else return stop(m.t === 'err' ? fail(m.reason, m.detail, m.workerPid || pid) : fail('worker-error', 'unexpected payload', pid));
    return true;
  };
  const ok = (): SqliteWorkerSuccess => ({ ok: true, sqliteVersion, hardening, tables, totalRows, workerPid });
  const finish = (se: Str): SqliteWorkerResult => failure ?? (done ? ok() : fail('worker-error', se.trim() || 'incomplete response', pid));
  return { pushLine, finish };
}

/** Parses a foreign SQLite source set asynchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-061, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable `0o700` working copy under `workRoot` (or RFC-0013 cache `work/`), spawns an isolated child Node process, counts rows in the store process, enforces read-only hardening, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and resolves to `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export async function parseForeignSqliteInWorker(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions): Promise<SqliteWorkerResult> {
  const { cfg, workDir, req } = prepWorker(input, options);
  try {
    return await new Promise<SqliteWorkerResult>((resolve) => {
      const child = spawn(process.execPath, [WORKER_ENTRY], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: minimalEnv() });
      const [pid, collector, errChunks] = [child.pid ?? null, createCollector(child.pid ?? null, cfg.maxRows), [] as Buffer[]];
      let [outBytes, errBytes, buf, timedOut, overCap, overRows, settled] = [0, 0, '', false, false, false, false];
      const finish = (res: SqliteWorkerResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(res);
      };
      const killFor = (flag: 't' | 'c' | 'r') => {
        if (flag === 't') timedOut = true;
        else if (flag === 'c') overCap = true;
        else overRows = true;
        child.kill('SIGKILL');
      };
      const timer = setTimeout(() => killFor('t'), cfg.timeoutMs);
      child.stdout.on('data', (chunk: Buffer) => {
        outBytes += chunk.byteLength;
        if (outBytes > cfg.maxOutputBytes) return killFor('c');
        buf += chunk.toString('utf8');
        for (let nl = buf.indexOf('\n'); nl !== -1; nl = buf.indexOf('\n')) {
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!collector.pushLine(line)) return killFor('r');
        }
      });
      child.stderr.on('data', (c: Buffer) => {
        if (errBytes < 16_384) {
          errBytes += c.byteLength;
          errChunks.push(c);
        }
      });
      child.stdin.on('error', () => {});
      child.on('error', (err) => finish(fail('worker-error', err.message, pid)));
      child.on('close', () => {
        if (timedOut) return finish(fail('watchdog', `watchdog timeout after ${cfg.timeoutMs}ms`, pid, true));
        if (overCap) return finish(fail('output-limit', `output exceeded ${cfg.maxOutputBytes} bytes`, pid));
        if (!overRows && buf.length > 0) collector.pushLine(buf);
        finish(collector.finish(Buffer.concat(errChunks).toString('utf8')));
      });
      child.stdin.end(JSON.stringify(req));
    });
  } finally {
    cleanupWork(workDir);
  }
}

/** Parses a foreign SQLite source set synchronously inside an isolated child Node process holding zero library handle (REQ-SEC-059, REQ-SEC-060, REQ-SEC-061, REQ-SEC-084..086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073).
 * @pre `input.db` contains raw SQLite database bytes with optional `-wal`/`-shm`/`-journal` sibling bytes.
 * @post Rebuilds a disposable `0o700` working copy under `workRoot` (or RFC-0013 cache `work/`), spawns an isolated child Node process synchronously, counts rows in the store process, enforces read-only hardening, `quick_check`, row budget, output cap, and watchdog kill, cleans up the working copy, and returns `SqliteWorkerResult`.
 * @undefinedBehaviour Returns a structured failure result rather than throwing on corrupt databases, row-budget exceedance, output-cap exceedance, or watchdog timeout. */
export function parseForeignSqliteInWorkerSync(input: SqliteSourceSetBytes, options?: SqliteWorkerOptions): SqliteWorkerResult {
  const { cfg, workDir, req } = prepWorker(input, options);
  try {
    const o1 = { input: JSON.stringify(req), timeout: cfg.timeoutMs, maxBuffer: cfg.maxOutputBytes, killSignal: 'SIGKILL' as const };
    const r = spawnSync(process.execPath, [WORKER_ENTRY], { ...o1, windowsHide: true, env: minimalEnv(), encoding: 'utf8' });
    const [pid, code] = [r.pid ?? null, (r.error as NodeJS.ErrnoException | undefined)?.code];
    if (code === 'ENOBUFS') return fail('output-limit', `output exceeded ${cfg.maxOutputBytes} bytes`, pid);
    if (code === 'ETIMEDOUT' || r.signal === 'SIGKILL') return fail('watchdog', `watchdog timeout after ${cfg.timeoutMs}ms`, pid, true);
    if (r.error) return fail('worker-error', r.error.message, pid);
    const collector = createCollector(pid, cfg.maxRows);
    for (const line of (r.stdout ?? '').split('\n')) if (!collector.pushLine(line)) break;
    return collector.finish(r.stderr ?? '');
  } finally {
    cleanupWork(workDir);
  }
}

function encodeCell(name: Str, val: unknown, maxCellBytes: number): { cell: SqliteColumnCell; overLimit: boolean } {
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
  const req = JSON.parse(rawReq) as WorkerReq;
  const emit = (msg: NdMsg) => process.stdout.write(`${JSON.stringify(msg)}\n`);
  const emitErr = (reason: SqliteWorkerFailureReason, detail: Str) => emit({ t: 'err', reason, detail, workerPid: process.pid });
  const { DatabaseSync } = await import('node:sqlite');
  const target = req.hasSidecars ? req.dbPath : `${pathToFileURL(req.dbPath).href}?mode=ro&immutable=1`;
  let db: InstanceType<typeof DatabaseSync> | null = null;
  try {
    const conn = new DatabaseSync(target, {
      readOnly: true,
      defensive: true,
      allowExtension: false,
      enableForeignKeyConstraints: false,
      limits: SQLITE_LIMITS,
    });
    db = conn;
    (conn as { enableDefensive?: (v: boolean) => void }).enableDefensive?.(true);
    conn.exec('PRAGMA query_only = ON; PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0; PRAGMA cell_size_check = ON;');
    const pv = (n: Str) => Number(Object.values((conn.prepare(`PRAGMA ${n}`).get() as RecU) ?? {})[0] ?? 0);
    const hardening: SqliteHardeningState = Object.assign(
      { queryOnly: pv('query_only') === 1, trustedSchema: pv('trusted_schema') !== 0 },
      { mmapSize: pv('mmap_size'), cellSizeCheck: pv('cell_size_check') === 1 },
    );
    try {
      const qcRows = db.prepare('PRAGMA quick_check').all() as RecU[];
      if (qcRows.length !== 1 || String(Object.values(qcRows[0] ?? {})[0] ?? '').toLowerCase() !== 'ok') {
        return void emitErr('quick-check-failed', qcRows.map((r) => String(Object.values(r)[0] ?? '')).join('; ') || 'quick_check failed');
      }
    } catch (err) {
      const msg = errStr(err);
      return void emitErr(/not a database/i.test(msg) ? 'invalid-sqlite' : 'quick-check-failed', msg);
    }
    if (req.probeSql) db.prepare(req.probeSql).all();
    const verRow = db.prepare('SELECT sqlite_version() AS v').get() as { v: Str };
    emit({ t: 'meta', sqliteVersion: String(verRow.v), hardening, workerPid: process.pid });
    // SQLite's own tables are those whose names start `sqlite_` (any case); `_` is escaped, since LIKE reads it as any character (REQ-ING-006).
    const rawTables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'").all() as RecU[];
    for (const tbl of rawTables.map((t) => ({ name: String(t.name) })).sort((a, b) => cmpByte(a.name, b.name))) {
      const qName = quoteIdent(tbl.name);
      const cols = (db.prepare(`PRAGMA table_info(${qName})`).all() as RecU[]).map((r) => ({ name: String(r.name), pk: Number(r.pk ?? 0) }));
      const colNames = cols.map((c) => c.name);
      if (colNames.length === 0) continue;
      const lower = new Set(colNames.map((c) => c.toLowerCase()));
      // A table is WITHOUT ROWID when SQLite refuses its rowid; the words in its CREATE text, which a name or a default may hold, do not decide it (REQ-ING-026).
      let withoutRowid = false;
      let ridAlias = ['rowid', '_rowid_', 'oid'].find((c) => !lower.has(c)) ?? null;
      if (ridAlias !== null) {
        try {
          db.prepare(`SELECT ${ridAlias} FROM ${qName} LIMIT 0`).all();
        } catch {
          [withoutRowid, ridAlias] = [true, null];
        }
      } else withoutRowid = true;
      let ridKey = `__v_rid_${colNames.length}`;
      while (colNames.includes(ridKey)) ridKey += '_';
      const [selectCols, pkOrder] = [colNames.map(quoteIdent).join(', '), cols.filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk)];
      const pkSql = pkOrder.length ? ` ORDER BY ${pkOrder.map((c) => `${quoteIdent(c.name)} ASC`).join(', ')}` : '';
      const q =
        !withoutRowid && ridAlias
          ? `SELECT ${ridAlias} AS ${quoteIdent(ridKey)}, ${selectCols} FROM ${qName} ORDER BY ${ridAlias} ASC`
          : `SELECT ${selectCols} FROM ${qName}${pkSql}`;
      emit({ t: 'tbl', name: tbl.name, withoutRowid, columns: colNames });
      const stmt = db.prepare(q);
      stmt.setReadBigInts(true);
      let pkSeq = 0;
      for (const rawRow of stmt.iterate() as Iterable<RecU>) {
        pkSeq += 1;
        let limitCol: Str | undefined;
        const cells = colNames.map((cn) => {
          const enc = encodeCell(cn, rawRow[cn], req.maxCellBytes);
          if (enc.overLimit && limitCol === undefined) limitCol = cn;
          return enc.cell;
        });
        const ridVal = !withoutRowid && ridAlias ? rawRow[ridKey] : BigInt(pkSeq);
        const lim = limitCol ? { parseLimitReason: 'parseBytes', parseLimitColumn: limitCol } : {};
        emit({ t: 'row', rowid: typeof ridVal === 'bigint' ? ridVal.toString() : String(ridVal ?? pkSeq), withoutRowid, cells, ...lim });
      }
    }
    emit({ t: 'done' });
  } catch (err) {
    const msg = errStr(err);
    emitErr(/not a database|malformed|corrupt|unable to open/i.test(msg) ? 'invalid-sqlite' : 'worker-error', msg);
  } finally {
    try {
      db?.close();
    } catch {}
  }
}
const arg1 = process.argv[1];
const sameEntry = (a: Str) => (process.platform === 'win32' ? path.resolve(a).toLowerCase() === WORKER_ENTRY.toLowerCase() : path.resolve(a) === WORKER_ENTRY);
if (arg1 !== undefined && sameEntry(arg1)) {
  runIsolatedWorker().catch((err: unknown) =>
    process.stdout.write(`${JSON.stringify({ t: 'err', reason: 'worker-error', detail: errStr(err), workerPid: process.pid })}\n`),
  );
}
