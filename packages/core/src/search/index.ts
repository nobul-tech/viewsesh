// RFC-0012 separate derived search index (index/search.db + index/search.lock), incremental indexer, and read-only bounded search engine.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import { CACHEDIR_TAG_SIGNATURE, hashPath } from '../paths/index.ts';
import { hashBytes } from '../provenance/hash.ts';
import { LibraryStore } from '../store/index.ts';
import * as q from './query.ts';
import * as sem from './semantic.ts';

export * from './query.ts';
export * from './semantic.ts';

type Ro<T> = Readonly<T>;
type SN = string | null;
/** SQLite `application_id` for `index/search.db` (`0x76737263` = ASCII `vsrc`; REQ-SEC-467). @pre None. @post Equals `0x76737263`. @undefinedBehaviour None. */
export const SEARCH_INDEX_APPLICATION_ID = 0x76737263;
/** Current schema `user_version` for `index/search.db`. @pre None. @post Equals 1. @undefinedBehaviour None. */
export const SEARCH_INDEX_SCHEMA_VERSION = 1;
export type SearchIndexPaths = Ro<{ indexDir: string; dbPath: string; lockPath: string; refusedPath: string; cacheDirTagPath: string }>;
export type SearchStatement = Ro<{ kind: string; params: Ro<Record<string, unknown>> }>;
type Leg = 'keyword' | 'semantic';
type GenState = 'building' | 'ready' | 'retired';
type LegSt = 'complete' | 'pending' | 'unavailable' | 'timeout';
export type SearchLegStatus = Ro<{ leg: Leg; state: LegSt; methods: readonly q.LegMethodId[]; reason?: string }>;
type RefA = Ro<{ recordId: bigint; sessionId: bigint; versionId: bigint; rowHash: string; locatorKind: string; locator: string; harness: string }>;
type RefB = Ro<{ sessionNativeId: string; kind: string; role: string; tsRaw: SN; tsUtc: SN; tsPrecision: string; tsZoneSource: string; tsSource: string }>;
type ItemA = Ro<{ group?: 1 | 2; place: number; labels: readonly Ro<{ methodId: q.LegMethodId; text: string }>[]; keywordPlace?: number }>;
type ItemB = Ro<{ semanticPlace?: number; evidence: Ro<Record<string, unknown>>; snippet: q.SearchSnippet; otherVersionCount: number }>;
type ItemExtra = ItemA & ItemB & Ro<{ partial: boolean; approximate: boolean; moreLikeThisAvailable: boolean }>;
export type SearchResultItem = RefA & RefB & ItemExtra;
type GenSum = Ro<{ id: bigint; state: string; examined: number; totalSearchable: number; coveragePercent: number }>;
type ModA = Ro<{ schemaVersion: typeof sem.SEARCH_RESULT_SCHEMA_VERSION; order: 'relevance' | 'newest-first' | 'most-recently-added' }>;
type ModB = Ro<{ scope: 'library' | 'session'; fusionStrategyId?: string; rerankerId?: SN; totalResults: number; offset: number; limit: number }>;
type ModC = Ro<{ incomplete: boolean; incompleteLegs: readonly Leg[]; legs: readonly SearchLegStatus[]; generation?: GenSum }>;
type ModABC = ModA & ModB & ModC;
export type SearchResultModel = ModABC & Ro<{ filters: q.SearchFilters; statements: readonly SearchStatement[]; results: readonly SearchResultItem[] }>;
type LogA = Ro<{ keywordCount: number; semanticCount: number; totalResults: number; keywordMs: number }>;
export type SearchLogEntry = LogA & Ro<{ semanticMs: number; totalMs: number; incomplete: boolean }>;
export type SearchIndexSetAsideReason = 'application-id' | 'schema-version' | 'unexpected-objects' | 'schema-mismatch' | 'corrupt';
export type SearchIndexSetAsideLogEntry = Ro<{ indexPathSha256: string; refusedPathSha256: string; reason: SearchIndexSetAsideReason; bytes: number }>;
type GenA = Ro<{ id: bigint; keyHash: string; modelRepo: string; modelCommit: string; state: GenState; mark: bigint; deletionMark: bigint }>;
export type GenerationInfo = GenA & Ro<{ files: string; runtimeEpoch: number; floor: number; dims: number }>;
type RecA = Ro<{ id: bigint; versionId: bigint; locatorKind: string; locator: string; recordSha256: SN; kind: string; role: string }>;
export type IndexedRecordMeta = RecA & Ro<{ meta: string }>;
type CatchA = Ro<{ libraryDbPath: string; embedder?: sem.SemanticEmbedder; manifest?: sem.ModelManifestEntry }>;
type CatchB = Ro<{ resolveRecordText?: (r: IndexedRecordMeta) => SN; batchMaxVectors?: number; batchMaxMs?: number; maxBatches?: number }>;
export type IndexCatchUpOptions = CatchA & CatchB & Ro<{ nowMs?: () => number; onBindingReset?: (reason: string) => void }>;
type CatchResA = Ro<{ helpersUpdated: boolean; examined: number; embedded: number; batchesCommitted: number; paused: boolean }>;
export type IndexCatchUpResult = CatchResA & Ro<{ generationId: bigint | null; generationState: GenState | null; bindingReset: boolean }>;
type OptA = Ro<{ libraryDbPath: string; libraryRoot: string; query: string; semantic?: boolean; nearSpellings?: boolean }>;
type OptB = Ro<{ order?: 'relevance' | 'newest-first'; sessionId?: bigint; offset?: number; limit?: number; timeoutMs?: number; chunkSize?: number }>;
type OptC = Ro<{ cataloguedFields?: ReadonlySet<string>; embedder?: sem.SemanticEmbedder; manifest?: sem.ModelManifestEntry; registry?: sem.FusionRegistry }>;
type OptD = Ro<{ reranker?: sem.Reranker; resolveRecordText?: (r: IndexedRecordMeta) => SN; nowMs?: () => number }>;
type OptABCD = OptA & OptB & OptC & OptD;
export type SearchQueryOptions = OptABCD & Ro<{ onSearchLog?: (e: SearchLogEntry) => void; onQuerySql?: (s: string, p: readonly unknown[]) => void }>;

const UTF8 = new TextEncoder();
const normSql = (s: string): string => s.replace(/\s+/g, ' ').trim();
const SCHEMA_V1 =
  "CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE generation (id INTEGER PRIMARY KEY AUTOINCREMENT, key_hash TEXT NOT NULL, model_repo TEXT NOT NULL, model_commit TEXT NOT NULL, files TEXT NOT NULL, tokenizer_sha256 TEXT NOT NULL, quantization TEXT NOT NULL, dims INTEGER NOT NULL, input_rule TEXT NOT NULL, chunk_rule TEXT NOT NULL, query_template TEXT NOT NULL, doc_template TEXT NOT NULL, floor REAL NOT NULL, int8_ranges TEXT NOT NULL, runtime_epoch INTEGER NOT NULL, state TEXT NOT NULL CHECK (state IN ('building','ready','retired')), created_utc TEXT NOT NULL, mark INTEGER NOT NULL DEFAULT 0, deletion_mark INTEGER NOT NULL DEFAULT 0);" +
  'CREATE TABLE batch (generation_id INTEGER NOT NULL REFERENCES generation(id) ON DELETE CASCADE, seq INTEGER NOT NULL, mark INTEGER NOT NULL, custody_seq INTEGER NOT NULL, custody_hash TEXT NOT NULL, runtime TEXT NOT NULL, runtime_version TEXT NOT NULL, tokenizer_lib TEXT NOT NULL, tokenizer_lib_version TEXT NOT NULL, threads INTEGER NOT NULL, examined INTEGER NOT NULL, embedded INTEGER NOT NULL, utc TEXT NOT NULL, PRIMARY KEY (generation_id, seq));' +
  'CREATE TABLE text_map (generation_id INTEGER NOT NULL REFERENCES generation(id) ON DELETE CASCADE, record_id INTEGER NOT NULL, text_sha256 TEXT, windows INTEGER NOT NULL, partial INTEGER NOT NULL CHECK (partial IN (0,1)), PRIMARY KEY (generation_id, record_id)); CREATE INDEX idx_text_map_text ON text_map (generation_id, text_sha256);' +
  'CREATE TABLE vector (generation_id INTEGER NOT NULL REFERENCES generation(id) ON DELETE CASCADE, text_sha256 TEXT NOT NULL, window INTEGER NOT NULL, int8 BLOB NOT NULL, PRIMARY KEY (generation_id, text_sha256, window)); CREATE TABLE code_slot (generation_id INTEGER NOT NULL REFERENCES generation(id) ON DELETE CASCADE, text_sha256 TEXT NOT NULL, window INTEGER NOT NULL, code BLOB NOT NULL, PRIMARY KEY (generation_id, text_sha256, window));' +
  'CREATE TABLE term (term TEXT PRIMARY KEY, docs INTEGER NOT NULL, folded TEXT NOT NULL, stem TEXT NOT NULL); CREATE INDEX idx_term_folded ON term (folded, docs DESC, term ASC); CREATE INDEX idx_term_stem ON term (stem, docs DESC, term ASC); CREATE TABLE term_trigram (trigram TEXT NOT NULL, term TEXT NOT NULL, PRIMARY KEY (trigram, term)); CREATE TABLE helper_state (id INTEGER PRIMARY KEY CHECK (id = 1), record_id_max INTEGER NOT NULL, built_utc TEXT NOT NULL);';
const ddlKey = (s: string): readonly [string, string] => {
  const m = /^CREATE (TABLE|INDEX) (\w+)/i.exec(s);
  return [`${m?.[1].toLowerCase()}:${m?.[2]}`, s];
};
const EXPECTED_DDL = new Map(SCHEMA_V1.split(';').map(normSql).filter(Boolean).map(ddlKey));
const GEN_COLS =
  'id, key_hash AS keyHash, model_repo AS modelRepo, model_commit AS modelCommit, files, state, mark, deletion_mark AS deletionMark, runtime_epoch AS runtimeEpoch, floor, dims';
const JOINED_COLS =
  "r.id AS id, r.id AS recordId, r.row_hash AS rowHash, r.version_id AS versionId, r.locator_kind AS locatorKind, r.locator, r.record_sha256 AS recordSha256, r.kind, r.role, r.ts_raw AS tsRaw, r.ts_utc AS tsUtc, r.ts_precision AS tsPrecision, r.ts_zone_source AS tsZoneSource, r.ts_source AS tsSource, r.meta, s.id AS sessionId, s.harness, COALESCE(NULLIF(s.native_id, ''), 'none') AS sessionNativeId, s.native_id AS nativeId";
const JOINED_FROM = 'JOIN version v ON v.id = r.version_id JOIN transcript t ON t.id = v.transcript_id JOIN session s ON s.id = t.session_id';

const pragmaVal = (db: DatabaseSync, name: string): unknown => Object.values(db.prepare(`PRAGMA ${name}`).get() as Record<string, unknown>)[0];
const prepBig = (db: DatabaseSync, sql: string): StatementSync => {
  const s = db.prepare(sql);
  s.setReadBigInts(true);
  return s;
};
const yieldMacrotask = (): Promise<void> => new Promise((r) => setImmediate(r));
const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const mapGen = (r: Record<string, unknown>): GenerationInfo =>
  ({ ...r, runtimeEpoch: Number(r.runtimeEpoch), floor: Number(r.floor), dims: Number(r.dims) }) as GenerationInfo;
const closeLock = (l: DatabaseSync | null, cmd: string): void => {
  if (!l) return;
  try {
    l.exec(cmd);
  } catch {}
  l.close();
};
const openSafeDb = (dbPath: string, readOnly: boolean, setup: (db: DatabaseSync) => void): DatabaseSync => {
  const db = new DatabaseSync(dbPath, { readOnly, defensive: true });
  try {
    (db as { enableDefensive?: (v: boolean) => void }).enableDefensive?.(true);
    setup(db);
    return db;
  } catch (err) {
    db.close();
    throw err;
  }
};
/** Resolves derived search index paths under `<libraryRoot>/index/` (REQ-SRC-040, D7141-116). @pre `libraryRoot` directory. @post Paths without I/O. @undefinedBehaviour None. */
export function resolveSearchIndexPaths(libraryRoot: string): SearchIndexPaths {
  const indexDir = path.join(libraryRoot, 'index');
  const [dbPath, lockPath] = [path.join(indexDir, 'search.db'), path.join(indexDir, 'search.lock')];
  return { indexDir, dbPath, lockPath, refusedPath: path.join(indexDir, 'search.db.refused'), cacheDirTagPath: path.join(indexDir, 'CACHEDIR.TAG') };
}
function validateSearchDb(db: DatabaseSync): SN {
  const [appId, ver] = [Number(pragmaVal(db, 'application_id')), Number(pragmaVal(db, 'user_version'))];
  if (appId !== SEARCH_INDEX_APPLICATION_ID) return `Refused search index: unexpected application_id 0x${appId.toString(16)}`;
  if (ver !== SEARCH_INDEX_SCHEMA_VERSION) return `Refused search index: unexpected user_version ${ver}`;
  const sql = "SELECT type, name, sql FROM sqlite_master WHERE name != 'sqlite_sequence' AND sql IS NOT NULL";
  const rows = db.prepare(sql).all() as Array<{ type: string; name: string; sql: string }>;
  if (rows.some((r) => r.type === 'trigger' || r.type === 'view')) return 'Refused search index: unexpected triggers or views present';
  if (rows.length !== EXPECTED_DDL.size) return 'Refused search index: schema object count mismatch';
  for (const r of rows) if (EXPECTED_DDL.get(`${r.type}:${r.name}`) !== normSql(r.sql)) return `Refused search index: DDL mismatch on ${r.type} ${r.name}`;
  return null;
}
function withReadOnlyLib<T>(p: string, withVocab: boolean, fn: (lib: LibraryStore) => T): T {
  const lib = LibraryStore.openReadOnly(p, withVocab ? { ftsVocabTable: 'v_terms' } : undefined);
  try {
    return fn(lib);
  } finally {
    lib.close();
  }
}
function readLibraryCustody(lib: LibraryStore) {
  const f = lib.queryReadOnly('SELECT entry_hash FROM custody_log WHERE seq = 1')[0] as { entry_hash: string } | undefined;
  const h = lib.queryReadOnly('SELECT seq, entry_hash FROM custody_log ORDER BY seq DESC LIMIT 1')[0] as { seq: number; entry_hash: string } | undefined;
  const maxRecordId = (lib.queryReadOnly('SELECT COALESCE(MAX(id), 0) AS m FROM record', [], true)[0] as { m: bigint }).m;
  return { firstHash: f?.entry_hash ?? '', headSeq: h?.seq ?? 0, headHash: h?.entry_hash ?? '', maxRecordId };
}
function classifySetAsideReason(msg: string): SearchIndexSetAsideReason {
  if (msg.includes('unexpected application_id')) return 'application-id';
  if (msg.includes('unexpected user_version')) return 'schema-version';
  if (msg.includes('unexpected triggers or views')) return 'unexpected-objects';
  if (msg.includes('schema object count mismatch') || msg.includes('DDL mismatch')) return 'schema-mismatch';
  return 'corrupt';
}
function probeAndSetAside(
  libraryRoot: string,
  paths: SearchIndexPaths,
  onRefused?: (reason: string) => void,
  onSetAsideLog?: (entry: SearchIndexSetAsideLogEntry) => void,
): void {
  if (!fs.existsSync(paths.dbPath)) return;
  const bytes = fs.statSync(paths.dbPath).size;
  if (bytes === 0) return;
  try {
    SearchIndex.open(libraryRoot, { readOnly: true }).close();
  } catch (e) {
    fs.rmSync(paths.refusedPath, { force: true });
    fs.renameSync(paths.dbPath, paths.refusedPath);
    for (const s of ['-wal', '-shm']) fs.rmSync(`${paths.dbPath}${s}`, { force: true });
    const msg = e instanceof Error ? e.message : String(e);
    onSetAsideLog?.({ indexPathSha256: hashPath(paths.dbPath), refusedPathSha256: hashPath(paths.refusedPath), reason: classifySetAsideReason(msg), bytes });
    onRefused?.(msg);
  }
}

/** Manages separate rebuildable `<library>/index/search.db` and exclusive `<library>/index/search.lock` (D7141-116, D7141-126, REQ-SRC-040..074, REQ-SEC-455, 467..471). */
export class SearchIndex {
  readonly #db: DatabaseSync;
  readonly #lockDb: DatabaseSync | null;
  readonly #readOnly: boolean;
  #paused = false;
  private constructor(db: DatabaseSync, lockDb: DatabaseSync | null, readOnly: boolean) {
    [this.#db, this.#lockDb, this.#readOnly] = [db, lockDb, readOnly];
  }
  /** Opens `<libraryRoot>/index/search.db` with defensive mode on and `trusted_schema = OFF`, acquiring `index/search.lock` exclusively for writes and setting aside refused files (REQ-SRC-200, REQ-SEC-455, 467..471). @pre `libraryRoot` directory. @post Opens/initializes DB cleanly. @undefinedBehaviour Throws if lock held or read-only DB invalid. */
  static open(
    libraryRoot: string,
    options?: Ro<{ readOnly?: boolean; onRefused?: (reason: string) => void; onSetAsideLog?: (entry: SearchIndexSetAsideLogEntry) => void }>,
  ): SearchIndex {
    const paths = resolveSearchIndexPaths(libraryRoot);
    if (options?.readOnly === true) {
      const db = openSafeDb(paths.dbPath, true, (d) => {
        d.exec('PRAGMA query_only = ON; PRAGMA trusted_schema = OFF; PRAGMA mmap_size = 0; PRAGMA cell_size_check = ON;');
        const reason = validateSearchDb(d);
        if (reason !== null) throw new Error(reason);
      });
      return new SearchIndex(db, null, true);
    }
    fs.mkdirSync(paths.indexDir, { recursive: true, mode: 0o700 });
    if (!fs.existsSync(paths.cacheDirTagPath)) fs.writeFileSync(paths.cacheDirTagPath, CACHEDIR_TAG_SIGNATURE, { mode: 0o600 });
    let lockDb: DatabaseSync | null = null;
    try {
      lockDb = openSafeDb(paths.lockPath, false, (d) => d.exec('PRAGMA busy_timeout = 0; PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE;'));
      probeAndSetAside(libraryRoot, paths, options?.onRefused, options?.onSetAsideLog);
      const db = openSafeDb(paths.dbPath, false, (d) => {
        d.exec('PRAGMA trusted_schema = OFF; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
        const initSql = `BEGIN IMMEDIATE; PRAGMA application_id = ${SEARCH_INDEX_APPLICATION_ID}; ${SCHEMA_V1} PRAGMA user_version = ${SEARCH_INDEX_SCHEMA_VERSION}; COMMIT;`;
        if (Number(pragmaVal(d, 'user_version')) === 0) d.exec(initSql);
      });
      return new SearchIndex(db, lockDb, false);
    } catch (err) {
      closeLock(lockDb, 'ROLLBACK;');
      throw lockDb ? err : new Error(`Could not acquire exclusive index/search.lock: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  /** Live connection security PRAGMAs from open `search.db` (REQ-SEC-455, REQ-SRC-074). @pre Open. @post Returns PRAGMA states. @undefinedBehaviour Throws if closed. */
  get connectionSecurity() {
    const p = (n: string) => Number(pragmaVal(this.#db, n)) !== 0;
    const journalMode = String(pragmaVal(this.#db, 'journal_mode')).toLowerCase();
    return { trustedSchema: p('trusted_schema'), foreignKeys: p('foreign_keys'), secureDelete: p('secure_delete'), journalMode, queryOnly: p('query_only') };
  }
  /** Whether embedding is paused (`search.indexingPaused`; REQ-SRC-266, D7141-126). @pre None. @post Pause state. @undefinedBehaviour None. */
  get isPaused(): boolean {
    return this.#paused;
  }
  /** Pauses embedding while keeping helpers active (REQ-SRC-266). @pre None. @post `isPaused === true`. @undefinedBehaviour None. */
  pause(): void {
    this.#paused = true;
  }
  /** Resumes embedding from the current generation mark (REQ-SRC-266, D7141-126). @pre None. @post `isPaused === false`. @undefinedBehaviour None. */
  resume(): void {
    this.#paused = false;
  }
  /** Closes `search.db` and releases `index/search.lock` if held (REQ-SRC-200). @pre Open. @post Handles closed. @undefinedBehaviour Later calls throw. */
  close(): void {
    this.#db.close();
    closeLock(this.#lockDb, 'COMMIT;');
  }
  #assertWritable(): void {
    if (this.#readOnly) throw new Error('SearchIndex is open read-only; open writable under index/search.lock.');
  }
  #tx<T>(fn: () => T): T {
    this.#db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      this.#db.exec('COMMIT');
      return out;
    } catch (err) {
      this.#db.exec('ROLLBACK');
      throw err;
    }
  }
  #promoteReady(gen: GenerationInfo): GenerationInfo {
    const sql = "UPDATE generation SET state = CASE WHEN id = ? THEN 'ready' ELSE 'retired' END WHERE id <= ? AND state != 'retired'";
    this.#tx(() => this.#db.prepare(sql).run(gen.id, gen.id));
    return { ...gen, state: 'ready' };
  }
  /** Reads a key from `meta` (REQ-SRC-051). @pre Open. @post String or `null`. @undefinedBehaviour Throws if closed. */
  getMeta(key: string): SN {
    const row = this.#db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined;
    return row ? String(row.value) : null;
  }
  /** Lists all generations ordered by `id DESC` (REQ-SRC-060). @pre Open. @post Plain `GenerationInfo[]`. @undefinedBehaviour Throws if closed. */
  listGenerations(): GenerationInfo[] {
    return (prepBig(this.#db, `SELECT ${GEN_COLS} FROM generation ORDER BY id DESC`).all() as Record<string, unknown>[]).map(mapGen);
  }
  /** Picks answering generation: newest `ready` matching `runtimeEpoch` and bundled `manifest` files, else newest `building` (REQ-SRC-062). @pre Open. @post Generation or `null`. @undefinedBehaviour Throws if closed. */
  getActiveGeneration(runtimeEpoch?: number, manifest?: sem.ModelManifestEntry): GenerationInfo | null {
    const fJson = manifest ? JSON.stringify(manifest.files) : null;
    const gens = this.listGenerations().filter(
      (g) =>
        (runtimeEpoch === undefined || g.runtimeEpoch === runtimeEpoch) &&
        (!manifest || (g.modelRepo === manifest.modelRepo && g.modelCommit === manifest.modelCommit && g.files === fJson)),
    );
    return gens.find((g) => g.state === 'ready') ?? gens.find((g) => g.state === 'building') ?? null;
  }
  /** Rebuilds vocabulary helpers (`term`, `term_trigram`, `helper_state`) atomically from read-only `viewsesh.db` (REQ-SRC-008, 073, 132). @pre Writable index. @post Replaced in one tx. @undefinedBehaviour Throws if read-only. */
  syncVocabularyHelpers(libraryDbPath: string): Ro<{ termCount: number; trigramCount: number; maxRecordId: bigint }> {
    this.#assertWritable();
    const { vocabRows, maxRecordId } = withReadOnlyLib(libraryDbPath, true, (lib) => ({
      vocabRows: lib.queryReadOnly('SELECT term, doc FROM temp.v_terms WHERE doc > 0 ORDER BY term') as Array<{ term: string; doc: number }>,
      maxRecordId: (lib.queryReadOnly('SELECT COALESCE(MAX(id), 0) AS m FROM record', [], true)[0] as { m: bigint }).m,
    }));
    let [termCount, trigramCount] = [0, 0];
    this.#tx(() => {
      this.#db.exec('DELETE FROM term_trigram; DELETE FROM term;');
      const [insTerm, insTri] = [
        this.#db.prepare('INSERT INTO term (term, docs, folded, stem) VALUES (?,?,?,?)'),
        this.#db.prepare('INSERT OR IGNORE INTO term_trigram (trigram, term) VALUES (?,?)'),
      ];
      for (const row of vocabRows) {
        const term = String(row.term);
        if (UTF8.encode(term).byteLength > 63) continue;
        insTerm.run(term, Number(row.doc), q.foldAccents(term), q.porterStem(term));
        termCount += 1;
        for (const tri of q.extractTrigrams(term)) trigramCount += Number(insTri.run(tri, term).changes);
      }
      this.#db.prepare('INSERT OR REPLACE INTO helper_state (id, record_id_max, built_utc) VALUES (1, ?, ?)').run(maxRecordId, new Date().toISOString());
    });
    return { termCount, trigramCount, maxRecordId };
  }
  #insertGeneration(m: sem.ModelManifestEntry, keyHash: string): GenerationInfo {
    const tokSha = m.files.find((f) => f.path === m.tokenizerPath)?.sha256 ?? '';
    const sql =
      'INSERT INTO generation (key_hash, model_repo, model_commit, files, tokenizer_sha256, quantization, dims, input_rule, chunk_rule, query_template, doc_template, floor, int8_ranges, runtime_epoch, state, created_utc, mark, deletion_mark) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
    const a: SQLInputValue[] = [keyHash, m.modelRepo, m.modelCommit, JSON.stringify(m.files), tokSha, m.quantization, m.dims, m.inputRule, m.chunkRule];
    const b: SQLInputValue[] = [m.queryTemplate, m.docTemplate, m.floor, JSON.stringify(m.int8Ranges), m.runtimeEpoch, 'building'];
    const id = BigInt(prepBig(this.#db, sql).run(...a, ...b, new Date().toISOString(), 0n, 0n).lastInsertRowid);
    return mapGen(prepBig(this.#db, `SELECT ${GEN_COLS} FROM generation WHERE id = ?`).get(id) as Record<string, unknown>);
  }
  /** Starts a fresh Reindex generation, retiring prior `building` generations of that key and rebuilding helpers (REQ-SRC-061, 273, 275). @pre Writable index. @post New `building` gen at `mark=0`. @undefinedBehaviour Throws if read-only. */
  reindex(options: Ro<{ libraryDbPath: string; manifest: sem.ModelManifestEntry }>): GenerationInfo {
    this.#assertWritable();
    const keyHash = sem.computeGenerationKey(options.manifest);
    const gen = this.#tx(() => {
      this.#db.prepare("UPDATE generation SET state = 'retired' WHERE key_hash = ? AND state = 'building'").run(keyHash);
      return this.#insertGeneration(options.manifest, keyHash);
    });
    this.syncVocabularyHelpers(options.libraryDbPath);
    return gen;
  }
  /** Runs incremental catch-up: checks custody binding, syncs helpers, and embeds ascending record-ID batches atomically (REQ-SRC-023..025, 044, 046, 051, 061..063, 201, 211..214, 221, 266, 273, 320). @pre Writable index. @post Commits batches atomically. @undefinedBehaviour Throws if read-only. */
  async catchUp(options: IndexCatchUpOptions): Promise<IndexCatchUpResult> {
    this.#assertWritable();
    const [now, qBig] = [options.nowMs ?? (() => Date.now()), (s: string) => prepBig(this.#db, s)];
    const setFirst = (h: string) => this.#db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('first_custody_hash', ?)").run(h);
    const bindingReset = withReadOnlyLib(options.libraryDbPath, false, (lib) => {
      const [custody, storedFirst] = [readLibraryCustody(lib), this.getMeta('first_custody_hash')];
      const maxMark = (qBig('SELECT COALESCE(MAX(mark), 0) AS m FROM generation').get() as { m: bigint }).m;
      const lastB = this.#db.prepare('SELECT custody_seq AS s, custody_hash AS h FROM batch ORDER BY generation_id DESC, seq DESC LIMIT 1').get() as
        | { s: number; h: string }
        | undefined;
      const headOk = !lastB || lib.queryReadOnly('SELECT 1 FROM custody_log WHERE seq = ? AND entry_hash = ? LIMIT 1', [lastB.s, lastB.h]).length > 0;
      if (storedFirst !== null && (storedFirst !== custody.firstHash || !headOk || custody.maxRecordId < maxMark)) {
        this.#tx(() => {
          if (options.manifest) this.#db.prepare('DELETE FROM generation WHERE key_hash != ?').run(sem.computeGenerationKey(options.manifest));
          this.#db.exec("DELETE FROM text_map; DELETE FROM batch; UPDATE generation SET mark = 0, state = 'building' WHERE state != 'retired';");
          setFirst(custody.firstHash);
        });
        const why = storedFirst !== custody.firstHash ? 'first custody hash changed' : !headOk ? 'batch custody head missing' : 'max record id below mark';
        options.onBindingReset?.(why);
        return true;
      }
      if (storedFirst === null) setFirst(custody.firstHash);
      return false;
    });
    this.syncVocabularyHelpers(options.libraryDbPath);
    if (this.#paused || !options.embedder || !options.manifest) {
      const a = this.getActiveGeneration(options.manifest?.runtimeEpoch, options.manifest);
      const z = { helpersUpdated: true, examined: 0, embedded: 0, batchesCommitted: 0, paused: this.#paused, bindingReset };
      return { ...z, generationId: a?.id ?? null, generationState: a?.state ?? null };
    }
    const [embedder, manifest] = [options.embedder, options.manifest];
    const keyHash = sem.computeGenerationKey(manifest);
    const matching = this.listGenerations().filter((g) => g.keyHash === keyHash);
    let target = matching.find((g) => g.state === 'building') ?? matching.find((g) => g.state === 'ready') ?? this.#insertGeneration(manifest, keyHash);
    const [batchMaxVectors, batchMaxMs] = [Math.max(1, options.batchMaxVectors ?? 32), Math.max(1, options.batchMaxMs ?? 2_000)];
    const maxBatches = options.maxBatches ?? Number.POSITIVE_INFINITY;
    let [examined, embedded, batchesCommitted] = [0, 0, 0];
    const recSql =
      'SELECT id, version_id AS versionId, locator_kind AS locatorKind, locator, record_sha256 AS recordSha256, kind, role, meta FROM record WHERE id > ? ORDER BY id ASC LIMIT ?';
    const bSql =
      'INSERT INTO batch (generation_id, seq, mark, custody_seq, custody_hash, runtime, runtime_version, tokenizer_lib, tokenizer_lib_version, threads, examined, embedded, utc) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)';
    const hasVec = this.#db.prepare('SELECT 1 FROM vector WHERE generation_id = ? AND text_sha256 = ? LIMIT 1');
    while (!this.#paused && batchesCommitted < maxBatches) {
      const { pending, custody } = withReadOnlyLib(options.libraryDbPath, false, (rLib) => ({
        pending: rLib.queryReadOnly(recSql, [target.mark, batchMaxVectors], true) as unknown as IndexedRecordMeta[],
        custody: readLibraryCustody(rLib),
      }));
      if (pending.length === 0) {
        if (target.state === 'building') target = this.#promoteReady(target);
        break;
      }
      const [batchStart, seenTexts] = [now(), new Set<string>()];
      const [mapRows, vecRows]: [Array<[bigint, SN, number, number]>, Array<[string, number, Uint8Array, Uint8Array]>] = [[], []];
      let [batchVecs, batchExamined, batchEmbedded, lastId] = [0, 0, 0, target.mark];
      for (const rec of pending) {
        if (this.#paused) break;
        const rawText = options.resolveRecordText?.(rec) ?? null;
        const text = rawText ? q.stripBase64Runs(rawText) : '';
        [lastId, batchExamined] = [rec.id, batchExamined + 1];
        if (!text.trim()) mapRows.push([rec.id, null, 0, 0]);
        else {
          const [textSha, { windows, partial }] = [hashBytes(UTF8.encode(text)), sem.chunkRecordText(text, (t) => embedder.tokenize(t))];
          mapRows.push([rec.id, textSha, windows.length, partial ? 1 : 0]);
          if (!seenTexts.has(textSha) && !hasVec.get(target.id, textSha)) {
            seenTexts.add(textSha);
            for (let w = 0; w < windows.length; w += 1) {
              const fv = await embedder.embedOne(windows[w]);
              await yieldMacrotask();
              const qi = sem.quantizeInt8(fv, manifest.int8Ranges);
              vecRows.push([textSha, w, new Uint8Array(qi.buffer, qi.byteOffset, qi.byteLength), sem.toBinaryCode(fv)]);
              batchVecs += 1;
            }
            batchEmbedded += 1;
          }
        }
        if (batchVecs >= batchMaxVectors || now() - batchStart >= batchMaxMs) break;
      }
      const nextSeq = Number((this.#db.prepare('SELECT COALESCE(MAX(seq), 0) AS s FROM batch WHERE generation_id = ?').get(target.id) as { s: number }).s) + 1;
      const b1: SQLInputValue[] = [target.id, nextSeq, lastId, custody.headSeq, custody.headHash, embedder.runtime, embedder.runtimeVersion];
      const b2: SQLInputValue[] = [embedder.tokenizerLib, embedder.tokenizerLibVersion, 1, batchExamined, batchEmbedded, new Date().toISOString()];
      this.#tx(() => {
        const insMap = qBig('INSERT OR REPLACE INTO text_map (generation_id, record_id, text_sha256, windows, partial) VALUES (?,?,?,?,?)');
        const insVec = qBig('INSERT OR IGNORE INTO vector (generation_id, text_sha256, window, int8) VALUES (?,?,?,?)');
        const insCode = qBig('INSERT OR IGNORE INTO code_slot (generation_id, text_sha256, window, code) VALUES (?,?,?,?)');
        for (const [sha, w, i8, code] of vecRows) [insVec.run(target.id, sha, w, i8), insCode.run(target.id, sha, w, code)];
        for (const m of mapRows) insMap.run(target.id, ...m);
        qBig(bSql).run(...b1, ...b2);
        qBig('UPDATE generation SET mark = ? WHERE id = ?').run(lastId, target.id);
      });
      [examined, embedded, batchesCommitted, target] = [examined + batchExamined, embedded + batchEmbedded, batchesCommitted + 1, { ...target, mark: lastId }];
      if (lastId >= custody.maxRecordId && target.state === 'building') {
        target = this.#promoteReady(target);
        break;
      }
    }
    const base = { helpersUpdated: true, examined, embedded, batchesCommitted, paused: this.#paused };
    return { ...base, generationId: target.id, generationState: target.state, bindingReset };
  }
  /** Deletes `text_map` rows by PK and orphaned `vector`/`code_slot` rows via indexed lookups, advancing `deletion_mark` (REQ-SRC-070..072, 225..227). @pre Writable index. @post Indexed deletes. @undefinedBehaviour Throws if read-only. */
  deleteRecords(generationId: bigint, recordIds: readonly bigint[], newDeletionMark?: bigint): Ro<{ removedMapRows: number; removedVectors: number }> {
    this.#assertWritable();
    let [removedMapRows, removedVectors] = [0, 0];
    this.#tx(() => {
      const qBig = (s: string) => prepBig(this.#db, s);
      const sel = qBig('SELECT text_sha256 FROM text_map WHERE generation_id = ? AND record_id = ?');
      const delM = qBig('DELETE FROM text_map WHERE generation_id = ? AND record_id = ?');
      const ref = qBig('SELECT 1 FROM text_map WHERE generation_id = ? AND text_sha256 = ? LIMIT 1');
      const delV = qBig('DELETE FROM vector WHERE generation_id = ? AND text_sha256 = ?');
      const delC = qBig('DELETE FROM code_slot WHERE generation_id = ? AND text_sha256 = ?');
      for (const recId of recordIds) {
        const row = sel.get(generationId, recId) as { text_sha256: SN } | undefined;
        if (!row) continue;
        removedMapRows += Number(delM.run(generationId, recId).changes);
        if (row.text_sha256 !== null && !ref.get(generationId, row.text_sha256)) {
          removedVectors += Number(delV.run(generationId, row.text_sha256).changes);
          delC.run(generationId, row.text_sha256);
        }
      }
      if (newDeletionMark !== undefined) qBig('UPDATE generation SET deletion_mark = ? WHERE id = ?').run(newDeletionMark, generationId);
    });
    return { removedMapRows, removedVectors };
  }
  /** Removes retired generations and truncates WAL so `secure_delete` wipes freed bytes (REQ-SRC-071, 074, 227). @pre Writable index. @post Retired rows purged. @undefinedBehaviour Throws if read-only. */
  compact(): Ro<{ removedGenerations: number }> {
    this.#assertWritable();
    const removedGenerations = this.#tx(() => Number(this.#db.prepare("DELETE FROM generation WHERE state = 'retired'").run().changes));
    this.#db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    return { removedGenerations };
  }
  /** Suggests up to `limit` (<= 8) vocabulary completions of 4+ chars with no digit by doc count desc (REQ-SRC-008). @pre Open. @post Vocabulary terms. @undefinedBehaviour Throws if closed. */
  suggestCompletions(prefix: string, limit = 8): string[] {
    const clean = q.foldAccents(prefix.trim());
    if (clean.length === 0) return [];
    const sql = "SELECT term FROM term WHERE folded >= ? AND folded < ? AND length(term) >= 4 AND term NOT GLOB '*[0-9]*' ORDER BY docs DESC, term ASC LIMIT ?";
    return (this.#db.prepare(sql).all(clean, `${clean}\uffff`, Math.max(1, Math.min(8, Math.floor(limit)))) as { term: string }[]).map((r) => String(r.term));
  }
  /** @internal */
  _queryHelpers(words: readonly string[], nearSpellings: boolean) {
    const [t1, t2] = [new Map<string, string[]>(), new Map<string, Array<{ term: string; edits: number; docs: number }>>()];
    if (!this.#db.prepare('SELECT id FROM helper_state WHERE id = 1').get()) return { built: false, t1, t2 };
    const exactStmt = this.#db.prepare('SELECT term FROM term WHERE term = ? LIMIT 1');
    const varStmt = this.#db.prepare('SELECT term FROM term WHERE folded = ? OR stem = ? ORDER BY docs DESC, term ASC LIMIT 32');
    const triStmt = this.#db.prepare('SELECT DISTINCT t.term, t.docs, t.folded FROM term_trigram g JOIN term t ON t.term = g.term WHERE g.trigram = ?');
    for (const w of words) {
      const [lo, folded, stem] = [w.toLowerCase(), q.foldAccents(w), q.porterStem(w)];
      const rawVars = (varStmt.all(folded, stem) as { term: string }[]).map((r) => String(r.term));
      if (rawVars.some((t) => t.toLowerCase() !== lo)) t1.set(w, rawVars.some((t) => t.toLowerCase() === lo) ? rawVars : [w, ...rawVars].slice(0, 32));
      if (folded.length >= 4 && !/\d/.test(folded) && (nearSpellings || !exactStmt.get(lo))) {
        const [maxDist, cands] = [folded.length <= 7 ? 1 : 2, new Map<string, { docs: number; folded: string }>()];
        for (const tri of q.extractTrigrams(folded))
          for (const row of triStmt.all(tri) as Array<{ term: string; docs: number; folded: string }>) {
            const term = String(row.term);
            if (term.toLowerCase() !== lo && !/\d/.test(term) && term.length >= 4) cands.set(term, { docs: Number(row.docs), folded: String(row.folded) });
          }
        const scored = [...cands.entries()]
          .map(([term, info]) => ({ term, edits: q.damerauLevenshtein(folded, info.folded), docs: info.docs }))
          .filter((c) => c.edits > 0 && c.edits <= maxDist)
          .sort((a, b) => a.edits - b.edits || b.docs - a.docs || cmpStr(a.term, b.term));
        if (scored.length > 0) t2.set(w, scored.slice(0, 8));
      }
    }
    return { built: true, t1, t2 };
  }
  /** @internal */
  _scanSemantic(gen: GenerationInfo, queryVec: Float32Array, ranges: readonly (readonly [number, number])[], deadlineMs: number, nowMs: () => number) {
    const slotSql = 'SELECT text_sha256, window, code FROM code_slot WHERE generation_id = ? ORDER BY text_sha256 ASC, window ASC';
    const slots = prepBig(this.#db, slotSql).all(gen.id) as Array<{ text_sha256: string; window: bigint; code: Uint8Array }>;
    if (slots.length === 0) return { candidates: [] as Array<{ recordId: bigint; score: number; partial: boolean; window: number }>, timedOut: false };
    const [qCode, k] = [sem.toBinaryCode(queryVec), sem.semanticCandidateCount(slots.length)];
    const scored: Array<{ textSha: string; window: number; dist: number }> = [];
    let timedOut = false;
    for (let i = 0; i < slots.length; i += 1) {
      if (i > 0 && i % 256 === 0 && nowMs() >= deadlineMs) {
        timedOut = true;
        break;
      }
      const s = slots[i];
      scored.push({ textSha: String(s.text_sha256), window: Number(s.window), dist: sem.hammingDistance(qCode, new Uint8Array(s.code)) });
    }
    scored.sort((a, b) => a.dist - b.dist || cmpStr(a.textSha, b.textSha) || a.window - b.window);
    const vecStmt = prepBig(this.#db, 'SELECT int8 FROM vector WHERE generation_id = ? AND text_sha256 = ? AND window = ?');
    const mapStmt = prepBig(this.#db, 'SELECT record_id, partial FROM text_map WHERE generation_id = ? AND text_sha256 = ?');
    const bestByRec = new Map<bigint, { score: number; partial: boolean; window: number }>();
    for (const c of scored.slice(0, k)) {
      const vRow = vecStmt.get(gen.id, c.textSha, c.window) as { int8: Uint8Array } | undefined;
      if (!vRow) continue;
      const sim = sem.dequantizeScore(queryVec, new Int8Array(vRow.int8.buffer, vRow.int8.byteOffset, vRow.int8.byteLength), ranges);
      if (sim >= gen.floor)
        for (const m of mapStmt.all(gen.id, c.textSha) as Array<{ record_id: bigint; partial: bigint }>) {
          const prev = bestByRec.get(m.record_id);
          if (!prev || sim > prev.score) bestByRec.set(m.record_id, { score: sim, partial: m.partial !== 0n, window: c.window });
        }
    }
    return { candidates: [...bestByRec.entries()].map(([recordId, v]) => ({ recordId, ...v })).sort((a, b) => b.score - a.score), timedOut };
  }
}

type JoinedRec = IndexedRecordMeta & RefA & RefB & Ro<{ nativeId: string; score: number }>;
const mapJoined = (r: Record<string, unknown>): JoinedRec => ({ ...r, score: Number(r.score ?? 0) }) as JoinedRec;
function toResultItem(r: JoinedRec, extra: ItemExtra): SearchResultItem {
  const { id: _i, recordSha256: _r, meta: _m, nativeId: _n, score: _s, ...ref } = r;
  return { ...ref, ...extra };
}
type CandExtra = Ro<{ score: number; matchedTier?: 'T0' | 'T1' | 'T2' | 'T2p'; partial?: boolean }>;
function toRawCand(r: JoinedRec, method: q.LegMethodId, evidence: Ro<Record<string, unknown>>, extra: CandExtra): sem.RawLegCandidate {
  const { recordId, sessionId, versionId, rowHash, recordSha256 } = r;
  return { recordId, sessionId, versionId, rowHash, recordSha256, methods: [method], evidence, ...extra };
}
function matchesFieldFilters(metaJson: string, filters: q.SearchFilters): boolean {
  if (!filters.fields?.length) return true;
  try {
    const p = JSON.parse(metaJson) as Record<string, unknown>;
    return filters.fields.every((ff) => {
      const v = p[ff.field];
      return typeof v === 'string' && (ff.prefix ? v.startsWith(ff.value) : v === ff.value || v === hashBytes(UTF8.encode(ff.value)));
    });
  } catch {
    return false;
  }
}
const FILTER_COLS: Ro<Record<'harness' | 'session' | 'kind' | 'role', string>> = {
  harness: 's.harness',
  session: 's.native_id',
  kind: 'r.kind',
  role: 'r.role',
};
function buildFilterWhere(f: q.SearchFilters, sessionId?: bigint): Ro<{ clauses: string[]; params: SQLInputValue[] }> {
  const [clauses, params]: [string[], SQLInputValue[]] = [[], []];
  for (const k of ['harness', 'session', 'kind', 'role'] as const) {
    const vs = f[k];
    if (vs?.length) [clauses.push(`${FILTER_COLS[k]} IN (${vs.map(() => '?').join(',')})`), params.push(...vs)];
  }
  if (f.after) [clauses.push('r.ts_utc >= ?'), params.push(f.after)];
  if (f.before) [clauses.push('r.ts_utc <= ?'), params.push(f.before)];
  if (sessionId !== undefined) [clauses.push('s.id = ?'), params.push(sessionId)];
  return { clauses, params };
}

/** Executes a read-only, 2 s bounded hybrid keyword + semantic search returning a score-free typed `SearchResultModel` and logging only counts and durations (REQ-SRC-002..033, 084, 100..166, 192..194, 233..234, 261..262, 321..339, REQ-SEC-456, 457, 467, 468, 473, and superseded REQ-SEC-472 until #379 reconciles its aggregate logging with REQ-SEC-474). @pre Readable `viewsesh.db`. @post Read-only bounded query, score-free model, count/duration logs only. @undefinedBehaviour Throws if `libraryDbPath` unreadable. */
export async function searchLibrary(options: SearchQueryOptions): Promise<SearchResultModel> {
  const now = options.nowMs ?? (() => Date.now());
  const [startMs, timeoutMs] = [now(), Math.max(1, options.timeoutMs ?? sem.DEFAULT_QUERY_TIMEOUT_MS)];
  const [deadlineMs, offset, limit] = [startMs + timeoutMs, Math.max(0, options.offset ?? 0), Math.max(1, Math.min(1_000, options.limit ?? 20))];
  const [useSemantic, nearSpellings] = [
    options.semantic ?? sem.DEFAULT_SEARCH_SETTINGS.semantic,
    options.nearSpellings ?? sem.DEFAULT_SEARCH_SETTINGS.nearSpellings,
  ];
  const [scope, parsed] = [
    options.sessionId !== undefined ? ('session' as const) : ('library' as const),
    q.parseSearchQuery(options.query, options.cataloguedFields),
  ];
  const [statements, incompleteLegs, legs]: [SearchStatement[], Leg[], SearchLegStatus[]] = [[], [], []];
  const failRef = (kind: string, reason: string) => statements.push({ kind, params: { reason } });
  const mkRes = (o: Partial<SearchResultModel> & Pick<SearchResultModel, 'order' | 'totalResults' | 'results'>): SearchResultModel => ({
    schemaVersion: sem.SEARCH_RESULT_SCHEMA_VERSION,
    scope,
    offset,
    limit,
    incomplete: incompleteLegs.length > 0,
    incompleteLegs,
    legs,
    filters: parsed.ok ? parsed.filters : {},
    statements,
    ...o,
  });
  const log = (kc: number, sc: number, tot: number, kwMs: number, semMs: number): void => {
    const a = { keywordCount: kc, semanticCount: sc, totalResults: tot, keywordMs: Math.max(0, kwMs), semanticMs: Math.max(0, semMs) };
    options.onSearchLog?.({ ...a, totalMs: Math.max(0, now() - startMs), incomplete: incompleteLegs.length > 0 });
  };
  if (!parsed.ok) {
    log(0, 0, 0, 0, 0);
    failRef('query-refused', parsed.reason);
    return mkRes({ order: 'relevance', totalResults: 0, results: [] });
  }
  const lib = LibraryStore.openReadOnly(options.libraryDbPath);
  let sIdx: SearchIndex | null = null;
  try {
    const custody = readLibraryCustody(lib);
    if (fs.existsSync(resolveSearchIndexPaths(options.libraryRoot).dbPath)) {
      try {
        const opened = SearchIndex.open(options.libraryRoot, { readOnly: true });
        const bound = opened.getMeta('first_custody_hash');
        if (bound !== null && bound !== custody.firstHash) {
          failRef('binding-mismatch', 'search index bound to another library snapshot');
          opened.close();
        } else sIdx = opened;
      } catch (err) {
        failRef('search-index-refused', err instanceof Error ? err.message : String(err));
      }
    }
    const [kwStart, recordCache] = [now(), new Map<bigint, JoinedRec>()];
    const [filterWhere, step] = [buildFilterWhere(parsed.filters, options.sessionId), BigInt(Math.max(1, options.chunkSize ?? 10_000))];
    const queryChunks = (ftsMatch: SN): { rows: JoinedRec[]; timedOut: boolean } => {
      const [out, desc] = [[] as JoinedRec[], ftsMatch === null];
      let timedOut = false;
      for (let cur = desc ? custody.maxRecordId : 0n; desc ? cur > 0n : cur < custody.maxRecordId; cur = desc ? cur - step : cur + step) {
        if ((desc ? cur < custody.maxRecordId : cur > 0n) && now() >= deadlineMs) {
          timedOut = true;
          break;
        }
        const [lo, hi] = desc ? [cur > step ? cur - step : 0n, cur] : [cur, cur + step];
        const where = [...(ftsMatch ? ['record_fts MATCH ?'] : []), 'r.id > ?', 'r.id <= ?', ...filterWhere.clauses].join(' AND ');
        const sql = ftsMatch
          ? `SELECT ${JOINED_COLS}, -bm25(record_fts, 2.0, 1.0, 0.5) AS score FROM record_fts JOIN record r ON r.id = record_fts.rowid ${JOINED_FROM} WHERE ${where} ORDER BY score DESC, r.row_hash ASC`
          : `SELECT ${JOINED_COLS}, 0 AS score FROM record r ${JOINED_FROM} WHERE ${where} ORDER BY r.id DESC`;
        const params: SQLInputValue[] = [...(ftsMatch ? [ftsMatch] : []), lo, hi, ...filterWhere.params];
        options.onQuerySql?.(sql, params);
        for (const row of lib.queryReadOnly(sql, params, true)) {
          const jr = mapJoined(row);
          if (matchesFieldFilters(jr.meta, parsed.filters)) [recordCache.set(jr.recordId, jr), out.push(jr)];
        }
      }
      return { rows: out, timedOut };
    };
    if (parsed.filtersOnly) {
      const { rows: out, timedOut } = queryChunks(null);
      if (timedOut) incompleteLegs.push('keyword');
      const results = out.slice(offset, offset + limit).map((r, i) => {
        const a = { place: offset + i + 1, labels: [{ methodId: q.SEARCH_METHOD_IDS.filter, text: 'filter' }], evidence: { filters: parsed.filters } };
        const b = { snippet: q.buildSnippet(options.resolveRecordText?.(r) ?? '', []), otherVersionCount: 0, partial: false, approximate: false };
        return toResultItem(r, { ...a, ...b, moreLikeThisAvailable: false });
      });
      log(out.length, 0, out.length, now() - kwStart, 0);
      legs.push({ leg: 'keyword', state: timedOut ? 'timeout' : 'complete', methods: [q.SEARCH_METHOD_IDS.filter] });
      return mkRes({ order: 'most-recently-added', totalResults: out.length, results });
    }
    const [kwRaw, kwMethods, snipTerms] = [[] as sem.RawLegCandidate[], new Set<q.LegMethodId>([q.SEARCH_METHOD_IDS.exact]), [...parsed.positiveWords]];
    let [kwTimedOut, correctedText]: [boolean, SN] = [false, null];
    const runTier = (match: SN, method: q.LegMethodId, tier: 'T0' | 'T1' | 'T2' | 'T2p', ev: Ro<Record<string, unknown>>): number => {
      if (match === null) return 0;
      const res = queryChunks(match);
      kwTimedOut = kwTimedOut || res.timedOut;
      if (res.rows.length > 0) kwMethods.add(method);
      for (const r of res.rows) kwRaw.push(toRawCand(r, method, ev, { score: r.score, matchedTier: tier }));
      return res.rows.length;
    };
    runTier(parsed.ftsMatch, q.SEARCH_METHOD_IDS.exact, 'T0', { terms: parsed.positiveWords });
    const helpers = sIdx ? sIdx._queryHelpers(parsed.positiveWords, nearSpellings) : null;
    if (!helpers?.built && !statements.some((s) => s.kind === 'search-index-refused' || s.kind === 'binding-mismatch'))
      statements.push({ kind: 'helpers-unavailable', params: {} });
    const runExp = (m: ReadonlyMap<string, readonly string[]>, id: q.LegMethodId, tier: 'T1' | 'T2' | 'T2p', ev: Ro<Record<string, unknown>>, add: string[]) =>
      runTier(q.buildFtsMatchFromTerms(parsed.terms, m, parsed.filters.columns, parsed.positiveGroups), id, tier, ev) > 0 && Boolean(snipTerms.push(...add));
    if (helpers?.built && !kwTimedOut) {
      if (helpers.t1.size > 0) {
        const vars = [...helpers.t1.entries()].flatMap(([w, vs]) => vs.filter((v) => v.toLowerCase() !== w.toLowerCase()));
        runExp(helpers.t1, q.SEARCH_METHOD_IDS.variants, 'T1', { variants: vars }, vars);
      }
      if (helpers.t2.size > 0 && nearSpellings) {
        const exp = new Map([...helpers.t2.entries()].map(([w, cs]) => [w, [w, ...cs.map((c) => c.term)]]));
        const terms = [...helpers.t2.values()].flatMap((c) => c.map((x) => x.term));
        runExp(exp, q.SEARCH_METHOD_IDS.nearSpelling, 'T2p', { spellings: terms }, terms);
      } else if (helpers.t2.size > 0) {
        const bestMap = new Map([...helpers.t2.entries()].map(([w, cs]) => [w, [cs[0].term]]));
        const cWords = parsed.positiveWords.map((w) => bestMap.get(w)?.[0] ?? w);
        const corrected = cWords.join(' ');
        if (kwRaw.length > 0) statements.push({ kind: 'did-you-mean', params: { suggestion: corrected } });
        else if (runExp(bestMap, q.SEARCH_METHOD_IDS.spelling, 'T2', { corrected }, cWords)) {
          correctedText = corrected;
          statements.push({ kind: 'showing-corrected', params: { corrected, original: options.query } });
        }
      }
    }
    const [kwCollapsed, kwMs] = [sem.collapseAndDedupLeg(kwRaw), now() - kwStart];
    if (kwTimedOut) incompleteLegs.push('keyword');
    legs.push({ leg: 'keyword', state: kwTimedOut ? 'timeout' : 'complete', methods: [...kwMethods] });
    let [semCollapsed, semMs, genSummary]: [sem.CollapsedLegEntry[], number, GenSum | undefined] = [[], 0, undefined];
    if (useSemantic) {
      const [semStart, embedder, manifest] = [now(), options.embedder, options.manifest];
      const activeGen = sIdx && embedder && manifest ? sIdx.getActiveGeneration(manifest.runtimeEpoch, manifest) : null;
      if (sIdx && embedder && manifest && activeGen) {
        const cntSql = 'SELECT COUNT(*) AS t, COALESCE(SUM(CASE WHEN id <= ? THEN 1 ELSE 0 END), 0) AS e FROM record';
        const cnt = lib.queryReadOnly(cntSql, [activeGen.mark], true)[0] as Record<string, bigint>;
        const [totalSearchable, examined] = [Number(cnt.t), Number(cnt.e)];
        const cov = totalSearchable > 0 ? Math.min(100, Math.round((examined / totalSearchable) * 100)) : 100;
        genSummary = { id: activeGen.id, state: activeGen.state, examined, totalSearchable, coveragePercent: cov };
        const trunc = sem.truncateQueryTokens(sem.normalizeSemanticQuery(correctedText ?? parsed.positiveWords.join(' ')), (t) => embedder.tokenize(t));
        if (trunc.truncated) statements.push({ kind: 'query-truncated', params: { maxTokens: sem.MAX_QUERY_TOKENS } });
        const scan = sIdx._scanSemantic(activeGen, await embedder.embedOne(trunc.text), manifest.int8Ranges, deadlineMs, now);
        if (scan.timedOut) incompleteLegs.push('semantic');
        const semSql = `SELECT ${JOINED_COLS}, 0 AS score FROM record r ${JOINED_FROM} WHERE ${['r.id = ?', ...filterWhere.clauses].join(' AND ')}`;
        const exSql = 'SELECT 1 FROM record WHERE id = ?';
        const semRaw: sem.RawLegCandidate[] = [];
        let removedByFilter = 0;
        for (const cand of scan.candidates) {
          const row = lib.queryReadOnly(semSql, [cand.recordId, ...filterWhere.params], true)[0];
          const jr = row ? mapJoined(row) : null;
          if (!jr || !matchesFieldFilters(jr.meta, parsed.filters)) {
            if (jr || lib.queryReadOnly(exSql, [cand.recordId], true).length > 0) removedByFilter += 1;
            continue;
          }
          recordCache.set(jr.recordId, jr);
          semRaw.push(toRawCand(jr, q.SEARCH_METHOD_IDS.semantic, { window: cand.window }, { score: cand.score, partial: cand.partial }));
        }
        if (removedByFilter > 0) statements.push({ kind: 'filters-removed-semantic', params: { count: removedByFilter } });
        semCollapsed = sem.collapseAndDedupLeg(semRaw, sem.MAX_SEMANTIC_RESULTS);
        legs.push({ leg: 'semantic', state: scan.timedOut ? 'timeout' : 'complete', methods: [q.SEARCH_METHOD_IDS.semantic] });
      } else legs.push({ leg: 'semantic', state: 'unavailable', methods: [], reason: 'semantic index or embedder unavailable' });
      semMs = now() - semStart;
    }
    const [order, registry, reranker] = [options.order ?? 'relevance', options.registry ?? new sem.FusionRegistry(), options.reranker ?? sem.identityReranker];
    let placements: sem.FusedRecordPlacement[];
    if (order === 'newest-first') {
      const [kwBy, semBy] = [new Map(kwCollapsed.map((e) => [e.rowHash, e])), new Map(semCollapsed.map((e) => [e.rowHash, e]))];
      const tsOf = (h: string) => recordCache.get((kwBy.get(h) ?? semBy.get(h))?.recordId ?? -1n)?.tsUtc ?? '';
      placements = [...new Set([...kwBy.keys(), ...semBy.keys()])]
        .sort((a, b) => cmpStr(tsOf(b), tsOf(a)) || cmpStr(a, b))
        .map((h, i) => {
          const [k, s] = [kwBy.get(h), semBy.get(h)];
          return { rowHash: h, group: 1 as const, place: i + 1, ...(k ? { keywordEntry: k } : {}), ...(s ? { semanticEntry: s } : {}) };
        });
    } else placements = sem.fuseSearchLegs({ keyword: kwCollapsed, semantic: semCollapsed }, { registry, reranker });
    const matchIn = (ts: readonly string[], lo: string) => (ts.some((t) => lo.includes(t.toLowerCase())) ? ts.filter((t) => lo.includes(t.toLowerCase())) : ts);
    const results = placements.slice(offset, offset + limit).flatMap((p) => {
      const [ke, se] = [p.keywordEntry, p.semanticEntry];
      const rec = recordCache.get((ke ?? se)?.recordId ?? -1n);
      if (!rec) return [];
      const [recText, ms] = [options.resolveRecordText?.(rec) ?? '', [...new Set([...(ke?.methods ?? []), ...(se?.methods ?? [])])]];
      const recLo = recText.toLowerCase();
      const labels = ms.map((m) => ({
        methodId: m,
        text:
          m === q.SEARCH_METHOD_IDS.semantic
            ? 'semantic (alpha, approximate)'
            : m === q.SEARCH_METHOD_IDS.variants
              ? `word forms: ${matchIn((ke?.evidence.variants as string[]) ?? [], recLo).join(', ')}`
              : m === q.SEARCH_METHOD_IDS.nearSpelling
                ? `near spellings: ${matchIn((ke?.evidence.spellings as string[]) ?? [], recLo).join(', ')}`
                : m === q.SEARCH_METHOD_IDS.spelling
                  ? `spelling: ${String(ke?.evidence.corrected ?? '')}`
                  : 'exact',
      }));
      const e1 = { ...(order === 'relevance' ? { group: p.group } : {}), place: p.place, labels };
      const e2 = { ...(ke ? { keywordPlace: ke.legRank } : {}), ...(se ? { semanticPlace: se.legRank } : {}) };
      const e3 = { evidence: { ...ke?.evidence, ...se?.evidence }, snippet: q.buildSnippet(recText, snipTerms) };
      const [ovc, partial, approximate] = [Math.max(ke?.otherVersionCount ?? 0, se?.otherVersionCount ?? 0), Boolean(se?.partial), Boolean(se)];
      return [toResultItem(rec, { ...e1, ...e2, ...e3, otherVersionCount: ovc, partial, approximate, moreLikeThisAvailable: useSemantic && approximate })];
    });
    log(kwCollapsed.length, semCollapsed.length, placements.length, kwMs, semMs);
    const fInfo = order === 'relevance' ? { fusionStrategyId: registry.buildStrategyId, ...(reranker.id !== null ? { rerankerId: reranker.id } : {}) } : {};
    return mkRes({ order, totalResults: placements.length, results, ...fInfo, ...(genSummary ? { generation: genSummary } : {}) });
  } finally {
    sIdx?.close();
    lib.close();
  }
}
