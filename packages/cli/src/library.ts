// Read-only library probing, session/record listing, and safe RFC-0013 diagnostics collection via @viewsesh/core LibraryStore (REQ-CLI-015..018, 110, 111; REQ-LOG-029, 036; REQ-STO-029, 047).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { type BuildFlavour, CURRENT_SCHEMA_VERSION, LibraryStore, type Platform, parseLogFileName, VIEWSESH_APPLICATION_ID } from '@viewsesh/core';
import type { LocationClass, SettingsReadResult } from './location.ts';

type Ro<T> = Readonly<T>;
type P1 = Ro<{ status: 'ok'; schemaVersion: number; applicationId: number; sessionCount: number; recordCount: number }>;
type PRef = Ro<{ status: 'refused'; exitCode: 3 | 4 | 5 | 6; reason: string; applicationId: number | null; userVersion: number | null; dbBytes: number }>;
export type LibraryProbeResult = Ro<{ status: 'missing' }> | (P1 & Ro<{ dbBytes: number; indexBytes: number; logsBytes: number }>) | PRef;
type LS1 = Ro<{ id: string; harness: string; nativeId: string; transcriptCount: number; versionCount: number }>;
export type ListedSession = LS1 & Ro<{ recordCount: number; firstTs: string | null; lastTs: string | null }>;
type SR1 = Ro<{ id: string; seq: number; kind: string; role: string; locatorKind: string; locator: string; recordSha256: string | null }>;
export type ShownRecord = SR1 &
  Ro<{ tsRaw: string | null; tsUtc: string | null; adapter: string; adapterVersion: string; content: string; rawBytes: Uint8Array }>;
type RT1 = Ro<{ viewseshVersion: string; buildHash: string; flavour: BuildFlavour; platform: Platform; arch: string }>;
type RT2 = Ro<{ osRelease: string; node: string; sqlite: string | null; electron: null; chromium: null }>;
type DL1 = Ro<{ status: 'ok' | 'missing' | 'refused' | 'location-refused'; locationClass: LocationClass; pathSha256: string; schemaVersion?: number }>;
type DL2 = Ro<{ applicationId?: number | null; userVersion?: number | null; reason?: string | null; dbBytes?: number; indexBytes?: number }>;
type WarnItem = Ro<{ ts: string; level: string; event: string; errorCode: string | null }>;
type DR1 = Ro<{ v: 1; type: 'diagnostics'; runtime: RT1 & RT2; settings: Ro<Record<string, unknown>> }>;
type DR2 = Ro<{ library: DL1 & DL2 & Ro<{ logsBytes?: number; sessionCount?: number; recordCount?: number }>; recentWarnings: readonly WarnItem[] }>;
export type DiagnosticsReport = DR1 & DR2 & Ro<{ updates: Ro<{ route: 'disabled'; updatesOffPresent: boolean; lastCheck: null }> }>;
type ReadOk = Ro<{ kind: 'ok'; session: ListedSession; records: readonly ShownRecord[] }>;
type ReadRecRes = ReadOk | Ro<{ kind: 'not-found' }> | Ro<{ kind: 'ambiguous'; matches: readonly ListedSession[] }>;
type DiagIn1 = Ro<{ version: string; buildHash: string; flavour: BuildFlavour; platform: Platform; configDir: string; logDir: string }>;
type DiagIn2 = Ro<{ settings: SettingsReadResult; libraryPathSha256: string; locationClass: LocationClass }>;
type DiagIn = DiagIn1 & DiagIn2 & Ro<{ locationRefusalReason: string | null; probe: LibraryProbeResult }>;

const [UTF8_ENC, UTF8_DEC] = [new TextEncoder(), new TextDecoder('utf-8')];
const SLEEP_ARR = new Int32Array(new SharedArrayBuffer(4));
const SESSION_SQL =
  'SELECT CAST(s.id AS TEXT) AS id, s.harness AS harness, s.native_id AS nativeId, COUNT(DISTINCT t.id) AS transcriptCount, COUNT(DISTINCT v.id) AS versionCount, COUNT(r.id) AS recordCount, MIN(r.ts_utc) AS firstTs, MAX(r.ts_utc) AS lastTs FROM session s LEFT JOIN transcript t ON t.session_id = s.id LEFT JOIN version v ON v.transcript_id = t.id LEFT JOIN record r ON r.version_id = v.id GROUP BY s.id ORDER BY s.id ASC';
const REC_SQL =
  'SELECT CAST(r.id AS TEXT) AS id, r.seq AS seq, r.kind AS kind, r.role AS role, r.locator_kind AS locatorKind, r.locator AS locator, r.record_sha256 AS recordSha256, r.ts_raw AS tsRaw, r.ts_utc AS tsUtc, r.adapter AS adapter, r.adapter_version AS adapterVersion, v.file_id AS fileId FROM record r JOIN version v ON v.id = r.version_id JOIN transcript t ON t.id = v.transcript_id WHERE t.session_id = ? ORDER BY r.seq ASC, r.id ASC';
const LINE_SQL = 'SELECT b.data AS data, sl.eol AS eol FROM source_line sl JOIN blob b ON b.sha256 = sl.line_sha256 WHERE sl.file_id = ? AND sl.line_no = ?';
const LOCK_RE = /SQLITE_BUSY|SQLITE_LOCKED|database is locked|database table is locked|writer lock is busy/i;
const FOREIGN_APP_RE = /application_id\s+0x([0-9a-f]+)/i;
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const tryOr = <T>(fn: () => T, fb: T): T => {
  try {
    return fn();
  } catch {
    return fb;
  }
};
const fileBytes = (p: string): number => tryOr(() => fs.statSync(p).size, 0);
const sleepSync = (ms: number): void => {
  if (ms > 0) Atomics.wait(SLEEP_ARR, 0, 0, ms);
};

/** Checks whether an unknown thrown value (or its `cause` chain) represents a SQLite writer/reader lock contention failure (`SQLITE_BUSY` / `SQLITE_LOCKED` / `withWriteLock`).
 * @pre `err` is any thrown value. @post Returns `true` iff the error code, message, or nested `cause` indicates SQLite lock contention. @undefinedBehaviour None. */
export function isSqliteLockError(err: unknown): boolean {
  for (let cur: unknown = err, depth = 0; cur !== undefined && cur !== null && depth < 6; depth += 1) {
    const code = typeof cur === 'object' && 'code' in cur ? String((cur as { code?: unknown }).code) : '';
    const msg = cur instanceof Error ? cur.message : String(cur);
    if (LOCK_RE.test(`${code} ${msg}`)) return true;
    cur = typeof cur === 'object' && 'cause' in cur ? (cur as { cause?: unknown }).cause : undefined;
  }
  return false;
}

function openReadOnlyWithWait(dbPath: string, waitSeconds: number): LibraryStore {
  const deadline = Date.now() + Math.max(0, Math.round(waitSeconds * 1000));
  for (;;) {
    try {
      return LibraryStore.openReadOnly(dbPath);
    } catch (err) {
      if (!isSqliteLockError(err) || Date.now() >= deadline) throw err;
      sleepSync(Math.min(25, Math.max(1, deadline - Date.now())));
    }
  }
}

function dirBytes(root: string): number {
  if (!fs.existsSync(root)) return 0;
  let total = 0;
  for (const stack = [root]; stack.length > 0; ) {
    const cur = stack.pop();
    if (!cur) continue;
    for (const e of tryOr(() => fs.readdirSync(cur, { withFileTypes: true }), [] as fs.Dirent[])) {
      const full = path.join(cur, e.name);
      if (e.isDirectory()) stack.push(full);
      else if (e.isFile()) total += fileBytes(full);
    }
  }
  return total;
}

const sqliteVersion = (): string | null =>
  tryOr(() => {
    const db = new DatabaseSync(':memory:');
    try {
      return (db.prepare('SELECT sqlite_version() AS v').get() as { v: string } | undefined)?.v ?? null;
    } finally {
      db.close();
    }
  }, null);

function readWarnings(logDir: string): readonly WarnItem[] {
  const out: WarnItem[] = [];
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
  const names = tryOr(() => fs.readdirSync(logDir), [] as string[]).filter((n) => parseLogFileName(n) !== null);
  for (const name of names.sort()) {
    for (const line of tryOr(() => fs.readFileSync(path.join(logDir, name), 'utf8'), '').split('\n')) {
      const rec = line.trim() ? tryOr(() => JSON.parse(line) as Record<string, unknown>, null) : null;
      if (!rec || !['warn', 'error', 'fatal'].includes(String(rec.level)) || typeof rec.ts !== 'string' || typeof rec.event !== 'string') continue;
      const errObj = isObj(rec.attrs) && isObj(rec.attrs.error) ? rec.attrs.error : null;
      out.push({ ts: rec.ts, level: String(rec.level), event: rec.event, errorCode: strOrNull(errObj?.code) });
    }
  }
  return out.slice(-50);
}

/** Probes an existing library directory read-only via `LibraryStore.openReadOnly` to check `application_id`, `user_version`, lock state, and counts (REQ-CLI-015..018, REQ-CLI-111, REQ-STO-029, REQ-STO-047).
 * @pre `libraryDir` is a candidate library directory path. @post Never creates or mutates `viewsesh.db`; returns `'missing'`, `'ok'`, or `'refused'` with exit code `3 | 4 | 5 | 6`. @undefinedBehaviour None; SQLite/fs errors map to `'refused'`. */
export function probeLibrary(libraryDir: string, options?: Ro<{ migrate?: boolean; waitSeconds?: number; targetSchemaVersion?: number }>): LibraryProbeResult {
  const dbPath = path.join(libraryDir, 'viewsesh.db');
  if (!fs.existsSync(dbPath)) return { status: 'missing' };
  const [dbBytes, target, wait] = [fileBytes(dbPath), options?.targetSchemaVersion ?? CURRENT_SCHEMA_VERSION, options?.waitSeconds ?? 0];
  const ref = (exitCode: 3 | 4 | 5 | 6, reason: string, applicationId: number | null, userVersion: number | null): PRef => ({
    status: 'refused',
    exitCode,
    reason,
    applicationId,
    userVersion,
    dbBytes,
  });
  let store: LibraryStore | null = null;
  try {
    store = openReadOnlyWithWait(dbPath, wait);
    const verRow = store.queryReadOnly('PRAGMA user_version')[0];
    const ver = verRow ? Number(Object.values(verRow)[0]) : 0;
    const appId = VIEWSESH_APPLICATION_ID;
    if (ver > target) return ref(6, `Library schema version ${ver} exceeds build schema version ${target}; install a newer viewsesh`, appId, ver);
    if (ver > 0 && ver < target && options?.migrate !== true) {
      return ref(5, `Library schema version ${ver} is older than build schema version ${target}; pass --migrate to upgrade`, appId, ver);
    }
    if (ver <= 0) return ref(3, 'Uninitialized library database', appId, ver);
    const cnt = (t: 'session' | 'record') => Number((store?.queryReadOnly(`SELECT COUNT(*) AS n FROM ${t}`)[0] as { n?: unknown } | undefined)?.n ?? 0);
    const p1 = { status: 'ok' as const, schemaVersion: ver, applicationId: appId, sessionCount: cnt('session'), recordCount: cnt('record') };
    return { ...p1, dbBytes, indexBytes: dirBytes(path.join(libraryDir, 'index')), logsBytes: dirBytes(path.join(libraryDir, 'logs')) };
  } catch (err) {
    if (isSqliteLockError(err)) {
      return ref(4, `Another viewsesh process is writing to the library (lock timeout after ${wait}s); retry or pass --wait <seconds>`, null, null);
    }
    const msg = err instanceof Error ? err.message : String(err);
    const foreignMatch = FOREIGN_APP_RE.exec(msg);
    if (foreignMatch) return ref(3, msg, Number.parseInt(foreignMatch[1] ?? '0', 16), null);
    return ref(3, 'Library database cannot be read', null, null);
  } finally {
    store?.close();
  }
}

/** Lists all sessions stored in a verified library in deterministic order via `LibraryStore.openReadOnly` (REQ-CLI-001, REQ-CLI-003, REQ-STO-029).
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`. @post Opens `viewsesh.db` read-only through `LibraryStore` and returns sessions ordered by `id ASC`. @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt. */
export function listLibrarySessions(libraryDir: string): ListedSession[] {
  const store = LibraryStore.openReadOnly(path.join(libraryDir, 'viewsesh.db'));
  try {
    return store.queryReadOnly(SESSION_SQL).map((r) => {
      const a = { id: String(r.id), harness: String(r.harness), nativeId: String(r.nativeId), transcriptCount: Number(r.transcriptCount) };
      const b = { versionCount: Number(r.versionCount), recordCount: Number(r.recordCount), firstTs: strOrNull(r.firstTs), lastTs: strOrNull(r.lastTs) };
      return { ...a, ...b };
    });
  } finally {
    store.close();
  }
}

/** Reads ordered records and stored source bytes for a single session selector via `LibraryStore.openReadOnly` (REQ-CLI-001, REQ-CLI-003, REQ-CLI-014, REQ-CLI-022, REQ-STO-029).
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`; `selector` matches numeric `id`, `native_id`, or `<harness>:<native_id>`. @post Returns `'ok'` with records ordered by `seq ASC, id ASC`, `'not-found'`, or `'ambiguous'`. @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt. */
export function readSessionRecords(libraryDir: string, selector: string): ReadRecRes {
  const matches = listLibrarySessions(libraryDir).filter((s) => s.id === selector || `${s.harness}:${s.nativeId}` === selector || s.nativeId === selector);
  if (matches.length !== 1) return matches.length === 0 ? { kind: 'not-found' } : { kind: 'ambiguous', matches };
  const session = matches[0];
  if (!session) return { kind: 'not-found' };
  const store = LibraryStore.openReadOnly(path.join(libraryDir, 'viewsesh.db'));
  try {
    const records: ShownRecord[] = store.queryReadOnly(REC_SQL, [Number(session.id)]).map((r) => {
      const [locator, locatorKind] = [String(r.locator), String(r.locatorKind)];
      let [lineBytes, rawBytes]: [Uint8Array, Uint8Array] = [new Uint8Array(0), new Uint8Array(0)];
      if (locatorKind === 'line' && typeof r.fileId === 'number') {
        const locLine = tryOr(() => (JSON.parse(locator) as { line?: unknown }).line, undefined);
        const lr = store.queryReadOnly(LINE_SQL, [r.fileId, typeof locLine === 'number' ? locLine : Number(r.seq)])[0] as
          | { data?: Uint8Array; eol?: string }
          | undefined;
        if (lr?.data) {
          lineBytes = new Uint8Array(lr.data);
          rawBytes = new Uint8Array(Buffer.concat([lineBytes, UTF8_ENC.encode(lr.eol ?? '')]));
        }
      } else if (typeof r.recordSha256 === 'string') {
        const br = store.queryReadOnly('SELECT data FROM blob WHERE sha256 = ?', [r.recordSha256])[0] as { data?: Uint8Array | null } | undefined;
        if (br?.data) lineBytes = rawBytes = new Uint8Array(br.data);
      }
      const a = { id: String(r.id), seq: Number(r.seq), kind: String(r.kind), role: String(r.role), locatorKind, locator };
      const b = { recordSha256: strOrNull(r.recordSha256), tsRaw: strOrNull(r.tsRaw), tsUtc: strOrNull(r.tsUtc) };
      return { ...a, ...b, adapter: String(r.adapter), adapterVersion: String(r.adapterVersion), content: UTF8_DEC.decode(lineBytes), rawBytes };
    });
    return { kind: 'ok', session, records };
  } finally {
    store.close();
  }
}

/** Collects safe RFC-0013 diagnostics with runtime versions, valid settings, path-hashed library metadata, and recent warnings with zero raw paths or record content (REQ-LOG-029, REQ-LOG-036, REQ-CLI-110, REQ-CLI-111).
 * @pre Caller supplies resolved paths, settings read result, location metadata, and probe result. @post Returns a `DiagnosticsReport` holding only RFC-0013 allow-listed fields. @undefinedBehaviour Never throws on missing/unreadable libraries or logs. */
export function collectDiagnostics(input: DiagIn): DiagnosticsReport {
  const [base, p] = [{ locationClass: input.locationClass, pathSha256: input.libraryPathSha256 }, input.probe];
  const library: DiagnosticsReport['library'] =
    input.locationClass === 'network' || input.locationRefusalReason !== null
      ? { status: 'location-refused', ...base, reason: input.locationRefusalReason }
      : p.status === 'missing'
        ? { status: 'missing', ...base }
        : p.status === 'refused'
          ? { status: 'refused', ...base, applicationId: p.applicationId, userVersion: p.userVersion, reason: p.reason }
          : { ...p, ...base };
  const rt1 = { viewseshVersion: input.version, buildHash: input.buildHash, flavour: input.flavour, platform: input.platform, arch: process.arch };
  const rt2 = { osRelease: os.release(), node: process.versions.node, sqlite: sqliteVersion(), electron: null, chromium: null };
  const updates = { route: 'disabled' as const, updatesOffPresent: fs.existsSync(path.join(input.configDir, 'updates-off')), lastCheck: null };
  const settings = input.settings.kind === 'ok' ? { ...input.settings.validSettings } : {};
  return { v: 1, type: 'diagnostics', runtime: { ...rt1, ...rt2 }, settings, library, updates, recentWarnings: readWarnings(input.logDir) };
}
