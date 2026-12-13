// Read-only library probing, session/record listing, and safe RFC-0013 diagnostics collection (REQ-CLI-015..018, 110, 111; REQ-LOG-029, 036).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { type BuildFlavour, CURRENT_SCHEMA_VERSION, type Platform, parseLogFileName, VIEWSESH_APPLICATION_ID } from '@viewsesh/core';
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
const SESSION_SQL =
  'SELECT CAST(s.id AS TEXT) AS id, s.harness AS harness, s.native_id AS nativeId, COUNT(DISTINCT t.id) AS transcriptCount, COUNT(DISTINCT v.id) AS versionCount, COUNT(r.id) AS recordCount, MIN(r.ts_utc) AS firstTs, MAX(r.ts_utc) AS lastTs FROM session s LEFT JOIN transcript t ON t.session_id = s.id LEFT JOIN version v ON v.transcript_id = t.id LEFT JOIN record r ON r.version_id = v.id GROUP BY s.id ORDER BY s.id ASC';
const REC_SQL =
  'SELECT CAST(r.id AS TEXT) AS id, r.seq AS seq, r.kind AS kind, r.role AS role, r.locator_kind AS locatorKind, r.locator AS locator, r.record_sha256 AS recordSha256, r.ts_raw AS tsRaw, r.ts_utc AS tsUtc, r.adapter AS adapter, r.adapter_version AS adapterVersion, v.file_id AS fileId FROM record r JOIN version v ON v.id = r.version_id JOIN transcript t ON t.id = v.transcript_id WHERE t.session_id = ? ORDER BY r.seq ASC, r.id ASC';
const LINE_SQL = 'SELECT b.data AS data, sl.eol AS eol FROM source_line sl JOIN blob b ON b.sha256 = sl.line_sha256 WHERE sl.file_id = ? AND sl.line_no = ?';
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const tryOr = <T>(fn: () => T, fb: T): T => {
  try {
    return fn();
  } catch {
    return fb;
  }
};
const pragmaNum = (db: DatabaseSync, name: string): number => Number(Object.values(db.prepare('PRAGMA ' + name).get() as Record<string, unknown>)[0]);
const fileBytes = (p: string): number => tryOr(() => fs.statSync(p).size, 0);
function openRoDb(dbPath: string, waitSeconds = 0): DatabaseSync {
  const db = new DatabaseSync(dbPath, { readOnly: true, defensive: true });
  (db as { enableDefensive?: (v: boolean) => void }).enableDefensive?.(true);
  db.exec(
    `PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0; PRAGMA cell_size_check = ON; PRAGMA busy_timeout = ${Math.max(0, Math.round(waitSeconds * 1000))};`,
  );
  return db;
}
/** Checks whether an unknown thrown value represents a SQLite writer/reader lock contention failure (`SQLITE_BUSY` / `SQLITE_LOCKED`).
 * @pre `err` is any thrown value. @post Returns `true` iff error code or message indicates SQLite lock contention. @undefinedBehaviour None. */
export function isSqliteLockError(err: unknown): boolean {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
  return /SQLITE_BUSY|SQLITE_LOCKED|database is locked|database table is locked/i.test(`${code} ${err instanceof Error ? err.message : String(err)}`);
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

/** Probes an existing library directory read-only to check `application_id`, `user_version`, lock state, and counts (REQ-CLI-015..018, REQ-CLI-111).
 * @pre `libraryDir` is a candidate library directory path. @post Never creates or mutates `viewsesh.db`; returns `'missing'`, `'ok'`, or `'refused'` with exit code `3 | 4 | 5 | 6`. @undefinedBehaviour None; SQLite/fs errors map to `'refused'`. */
export function probeLibrary(libraryDir: string, options?: Ro<{ migrate?: boolean; waitSeconds?: number; targetSchemaVersion?: number }>): LibraryProbeResult {
  const dbPath = path.join(libraryDir, 'viewsesh.db');
  if (!fs.existsSync(dbPath)) return { status: 'missing' };
  const [dbBytes, target] = [fileBytes(dbPath), options?.targetSchemaVersion ?? CURRENT_SCHEMA_VERSION];
  const ref = (exitCode: 3 | 4 | 5 | 6, reason: string, applicationId: number | null, userVersion: number | null): PRef => {
    const a = { status: 'refused' as const, exitCode, reason };
    return { ...a, applicationId, userVersion, dbBytes };
  };
  let db: DatabaseSync | null = null;
  try {
    db = openRoDb(dbPath, options?.waitSeconds ?? 0);
    const [appId, ver] = [pragmaNum(db, 'application_id'), pragmaNum(db, 'user_version')];
    if (appId !== VIEWSESH_APPLICATION_ID) return ref(3, `Foreign SQLite database (application_id 0x${appId.toString(16)})`, appId, ver);
    if (ver > target) return ref(6, `Library schema version ${ver} requires a newer viewsesh`, appId, ver);
    if (ver > 0 && ver < target && options?.migrate !== true) return ref(5, `Library schema version ${ver} requires --migrate to upgrade`, appId, ver);
    if (ver <= 0) return ref(3, 'Uninitialized library database', appId, ver);
    const cnt = (d: DatabaseSync, t: string) => Number((d.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n);
    const p1 = { status: 'ok' as const, schemaVersion: ver, applicationId: appId, sessionCount: cnt(db, 'session'), recordCount: cnt(db, 'record') };
    return { ...p1, dbBytes, indexBytes: dirBytes(path.join(libraryDir, 'index')), logsBytes: dirBytes(path.join(libraryDir, 'logs')) };
  } catch (err) {
    return isSqliteLockError(err) ? ref(4, 'Library database is locked', null, null) : ref(3, 'Library database cannot be read', null, null);
  } finally {
    db?.close();
  }
}

/** Lists all sessions stored in a verified library in deterministic order (REQ-CLI-001, REQ-CLI-003).
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`. @post Opens `viewsesh.db` read-only with defensive PRAGMAs and returns sessions ordered by `id ASC`. @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt. */
export function listLibrarySessions(libraryDir: string): ListedSession[] {
  const db = openRoDb(path.join(libraryDir, 'viewsesh.db'));
  try {
    return (db.prepare(SESSION_SQL).all() as Record<string, unknown>[]).map((r) => {
      const a = { id: String(r.id), harness: String(r.harness), nativeId: String(r.nativeId), transcriptCount: Number(r.transcriptCount) };
      const b = { versionCount: Number(r.versionCount), recordCount: Number(r.recordCount), firstTs: strOrNull(r.firstTs), lastTs: strOrNull(r.lastTs) };
      return { ...a, ...b };
    });
  } finally {
    db.close();
  }
}

/** Reads ordered records and stored source bytes for a single session selector (REQ-CLI-001, REQ-CLI-003, REQ-CLI-014, REQ-CLI-022).
 * @pre `libraryDir` holds an openable v1 `viewsesh.db`; `selector` matches numeric `id`, `native_id`, or `<harness>:<native_id>`. @post Returns `'ok'` with records ordered by `seq ASC, id ASC`, `'not-found'`, or `'ambiguous'`. @undefinedBehaviour Throws if `viewsesh.db` is unreadable or corrupt. */
export function readSessionRecords(libraryDir: string, selector: string): ReadRecRes {
  const matches = listLibrarySessions(libraryDir).filter((s) => s.id === selector || `${s.harness}:${s.nativeId}` === selector || s.nativeId === selector);
  if (matches.length !== 1) return matches.length === 0 ? { kind: 'not-found' } : { kind: 'ambiguous', matches };
  const session = matches[0];
  if (!session) return { kind: 'not-found' };
  const db = openRoDb(path.join(libraryDir, 'viewsesh.db'));
  try {
    const [lineStmt, blobStmt] = [db.prepare(LINE_SQL), db.prepare('SELECT data FROM blob WHERE sha256 = ?')];
    const records: ShownRecord[] = (db.prepare(REC_SQL).all(Number(session.id)) as Record<string, unknown>[]).map((r) => {
      const [locator, locatorKind] = [String(r.locator), String(r.locatorKind)];
      let [lineBytes, rawBytes]: [Uint8Array, Uint8Array] = [new Uint8Array(0), new Uint8Array(0)];
      if (locatorKind === 'line' && typeof r.fileId === 'number') {
        const locLine = tryOr(() => (JSON.parse(locator) as { line?: unknown }).line, undefined);
        const lr = lineStmt.get(r.fileId, typeof locLine === 'number' ? locLine : Number(r.seq)) as { data: Uint8Array; eol: string } | undefined;
        if (lr?.data) {
          lineBytes = new Uint8Array(lr.data);
          rawBytes = new Uint8Array(Buffer.concat([lineBytes, UTF8_ENC.encode(lr.eol)]));
        }
      } else if (typeof r.recordSha256 === 'string') {
        const br = blobStmt.get(r.recordSha256) as { data: Uint8Array | null } | undefined;
        if (br?.data) lineBytes = rawBytes = new Uint8Array(br.data);
      }
      const a = { id: String(r.id), seq: Number(r.seq), kind: String(r.kind), role: String(r.role), locatorKind, locator };
      const b = { recordSha256: strOrNull(r.recordSha256), tsRaw: strOrNull(r.tsRaw), tsUtc: strOrNull(r.tsUtc) };
      return { ...a, ...b, adapter: String(r.adapter), adapterVersion: String(r.adapterVersion), content: UTF8_DEC.decode(lineBytes), rawBytes };
    });
    return { kind: 'ok', session, records };
  } finally {
    db.close();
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
