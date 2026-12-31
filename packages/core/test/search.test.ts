import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import * as S from '../src/index.ts';

const ok = (v: unknown, m?: string): void => (m === undefined ? assert.ok(v) : assert.ok(v, m));
const eq = (a: unknown, b: unknown, m?: string): void => (m === undefined ? assert.equal(a, b) : assert.equal(a, b, m));
const deq = (a: unknown, b: unknown, m?: string): void => (m === undefined ? assert.deepEqual(a, b) : assert.deepEqual(a, b, m));
const [DIMS, UTF8] = [8, new TextEncoder()];
const CTX: S.CustodyRuntimeContext = { osUser: 'u', host: 'h', runtime: 'node/24.24.0', toolVersion: '0.1.0', buildHash: 'a'.repeat(64) };
const RANGES: readonly (readonly [number, number])[] = Array.from({ length: DIMS }, () => [-1, 1] as const);
const M = S.SEARCH_METHOD_IDS;

function makeManifest(files: S.ModelManifestEntry['files'] = [], runtimeEpoch = 1, extra?: Partial<S.ModelManifestEntry>): S.ModelManifestEntry {
  const a = { modelRepo: 'onnx-community/granite-embedding-97m-multilingual-r2-ONNX', modelCommit: '536a9f241cb3f02a9c5995a1e708c784bd274859' };
  const b = { licence: 'Apache-2.0', files, tokenizerPath: 'tokenizer.json', quantization: 'int8', dims: DIMS, inputRule: 'record-text-v1' };
  return { ...a, ...b, chunkRule: '512-256-max64', queryTemplate: '{query}', docTemplate: '{doc}', floor: -10, int8Ranges: RANGES, runtimeEpoch, ...extra };
}
function makeStubEmbedder(opts?: { runtimeEpoch?: number; runtimeVersion?: string; onEmbed?: (t: string) => void }): S.SemanticEmbedder {
  const kws = 'database migration encryption certificate latency rollback network unicode'.split(' ');
  const syns: Record<string, string> = { database: 'sqlite|schema|wal', latency: 'slow|timeout|bound', encryption: 'cipher|digest' };
  const meta = { modelId: 'stub-8d', dims: DIMS, runtime: 'onnxruntime-web', runtimeVersion: opts?.runtimeVersion ?? '1.31.1' };
  const tokenize = (t: string) => (t.trim() ? Array.from(t.trim().split(/\s+/), (_, i) => i + 1) : []);
  const embedOne = (text: string): Float32Array => {
    opts?.onEmbed?.(text);
    const [lo, v] = [text.toLowerCase(), new Float32Array(DIMS)];
    for (let d = 0; d < DIMS; d += 1) v[d] = lo.includes(kws[d]!) ? 0.9 : syns[kws[d]!]?.split('|').some((s) => lo.includes(s)) ? 0.85 : -0.25;
    return v.map((x) => x / (Math.hypot(...v) || 1));
  };
  const tail = { tokenizerLib: '@huggingface/tokenizers', tokenizerLibVersion: '0.2.0', runtimeEpoch: opts?.runtimeEpoch ?? 1, int8Ranges: RANGES };
  return { ...meta, ...tail, tokenize, embedOne };
}
async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-search-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
async function use<T extends { close(): void }, R>(r: T, fn: (x: T) => Promise<R> | R): Promise<R> {
  try {
    return await fn(r);
  } finally {
    r.close();
  }
}
const withIndex = <T>(root: string, fn: (i: S.SearchIndex) => Promise<T> | T, onRefused?: (r: string) => void) =>
  use(S.SearchIndex.open(root, onRefused ? { onRefused } : undefined), fn);
const withRoDb = <T>(p: string, fn: (db: DatabaseSync) => T) => use(new DatabaseSync(p, { readOnly: true }), fn);
const hasL = (r: S.SearchResultModel, id: S.LegMethodId) => r.results.some((x) => x.labels.some((l) => l.methodId === id));
const hasS = (r: S.SearchResultModel, k: string) => r.statements.some((s) => s.kind === k);
const getLibTxt = (lib: Seeded) => (r: S.IndexedRecordMeta) => lib.texts.get(r.id) ?? null;
type Seeded = ReturnType<typeof seedLibrary>;
const runSearch = (lib: Seeded, query: string, extra?: Partial<S.SearchQueryOptions>) =>
  S.searchLibrary({ libraryDbPath: lib.dbPath, libraryRoot: lib.root, query, resolveRecordText: getLibTxt(lib), ...extra });
function mkEntry(id: bigint, rowHash: string, score: number, m: S.LegMethodId, legRank: number, tier?: 'T0' | 'T1' | 'T2' | 'T2p'): S.CollapsedLegEntry {
  const base = { recordId: id, sessionId: 1n, versionId: 1n, rowHash, recordSha256: null, otherVersionCount: 0, legRank, methods: [m] };
  return { ...base, evidence: {}, score, ...(tier ? { matchedTier: tier } : {}) };
}
function seedLibrary(root: string) {
  const dbPath = path.join(root, 'viewsesh.db');
  const [texts, recordIds, store] = [new Map<bigint, string>(), [] as bigint[], S.LibraryStore.open(dbPath)];
  store.appendCustodyEntry({ event: 'library-init', context: CTX, inputs: {}, outputs: { v: 1 } });
  const addV = (h: string, sid: string, tr: string, b: string) => {
    const [s, f] = [store.upsertSession(h, sid), store.storeSourceFile({ bytes: UTF8.encode(b), format: 'jsonl', lineBased: true })];
    return store.ensureTranscriptAndVersion({ sessionId: s.id, identity: tr, fileId: f.fileId });
  };
  const vs = [addV('claude-code', 'sess-claude-1', 'tr-1', 'line1\nline2\n'), addV('codex', 'sess-codex-2', 'tr-2', 'line3\nline4\nline5\n')];
  const [b64, longW, tagHash] = ['Q'.repeat(260), 'z'.repeat(65), S.hashBytes(UTF8.encode('alpha-tag'))];
  const specs = [
    `0|claude-code|user|2026-12-10T10:00:00.000Z|Investigate SQLite schema migration and WAL latency rollback|sqlite3|sys-alpha|opus-4|${tagHash}`,
    `0|claude-code|assistant|2026-12-10T10:05:00.000Z|The café connected cleanly to receive database records ${b64}|grep|sys-beta|opus-4|`,
    `1|codex|user|2026-12-11T12:00:00.000Z|Cipher digest verification can deceive offline archive integrity ${longW}|sha256sum|codex-sys|gpt-5|`,
    '1|codex|assistant|2026-12-12T15:00:00.000Z|Slow timeout bound prevented runaway query execution|bench|codex-sys|gpt-5|',
    '1|codex|tool|2026-12-12T15:01:00.000Z||tool-only-payload|codex-sys|gpt-5|',
    '1|codex|assistant|2026-12-12T15:02:00.000Z|Slow timeout bound prevented runaway query execution|bench2|codex-sys|gpt-5|',
  ];
  specs.forEach((line, idx) => {
    const [vi, ad, role, ts, text, tool, harness, model, th] = line.split('|') as string[];
    const a = { versionId: vs[Number(vi)]!.id, locatorKind: 'line' as const, locator: { line: idx + 1, offset: idx * 32 }, seq: idx + 1 };
    const b = { kind: 'message' as const, role, recordSha256: S.hashBytes(UTF8.encode(text || tool)), tsRaw: ts, tsUtc: ts };
    const c = { tsPrecision: 'ms' as const, tsZoneSource: 'written' as const, tsSource: 'recorded' as const, adapter: ad, adapterVersion: '1.0.0' };
    const meta = th ? { model, tagHash: th } : { model };
    const [rec, cols] = [store.insertRecord({ ...a, ...b, ...c, meta }), S.prepareFtsColumns({ text, tool, harness })];
    store.indexRecordFts(rec.id, cols.text, cols.tool, cols.harness);
    if (text.length > 0) texts.set(rec.id, text);
    recordIds.push(rec.id);
  });
  store.close();
  return { root, dbPath, texts, recordIds };
}

test('REQ-SRC-002, REQ-SRC-102, REQ-SRC-121, REQ-SRC-122, REQ-SRC-123, REQ-SRC-124, REQ-SRC-136: parseSearchQuery pre-condition, post-condition, and undefinedBehaviour escape hostile syntax, strip C0, preserve OR/| groups, parse filters, and refuse empty positive queries', () => {
  const res = S.parseSearchQuery('"exact phrase" -excluded alpha | beta pref* harness:codex in:text unknown:value model:opus*', new Set(['model']));
  ok(res.ok && res.positiveGroups.length === 2);
  if (res.ok) {
    deq([res.filters.harness, res.filters.columns, res.filters.fields], [['codex'], ['text'], [{ field: 'model', value: 'opus', prefix: true }]]);
    const fm = res.ftsMatch ?? '';
    ok(fm.includes('"exact phrase"') && fm.includes('"pref"*') && fm.includes(' OR ') && fm.includes('"unknown:value"'));
    const exp = S.buildFtsMatchFromTerms(res.terms, new Map([['beta', ['beta', 'betas']]]), res.filters.columns, res.positiveGroups);
    ok(exp?.includes(' OR ') && exp.includes('("beta" OR "betas")'));
  }
  const c0 = S.parseSearchQuery('hello\x00\x01\x07world');
  ok(c0.ok && c0.ftsMatch !== null && !c0.ftsMatch.includes('\x00') && c0.ftsMatch.includes('"helloworld"'));
  for (const bad of ['', '   ', '---', '""', '-onlynegated', 'OR | *', '\x00\x01']) ok(!S.parseSearchQuery(bad).ok);
  const emptyRef = S.parseSearchQuery('');
  ok(!emptyRef.ok && emptyRef.reason.length > 0);
  for (const q of ['NEAR(a b, 5)', 'text:foo; DROP TABLE record;--', 'col:{a b} ^boost "unclosed', '*** OR NOT AND || -""', 'foo"bar\'baz\\qux']) {
    const p = S.parseSearchQuery(q);
    ok(typeof p.ok === 'boolean' && (!p.ok || p.ftsMatch === null || !p.ftsMatch.includes('; DROP')));
  }
});

test('REQ-SRC-007, REQ-SRC-131, REQ-SRC-011: prepareFtsColumns, stripBase64Runs, and buildSnippet post-condition strip 256+ base64 runs, decode invalid UTF-8 unparsed bytes, and cap plain-text snippets at 200 chars', () => {
  const [k255, d256] = ['A'.repeat(255), 'B'.repeat(256)];
  const stripped = S.stripBase64Runs(`pre ${k255} mid ${d256} post`);
  ok(stripped.includes(k255) && !stripped.includes(d256));
  const raw = new Uint8Array([104, 101, 108, 108, 111, 255, 254, 32, 119, 111, 114, 108, 100]);
  const cols = S.prepareFtsColumns({ text: `ok ${d256}`, tool: 'tool text', unparsedBytes: raw });
  ok(!cols.text.includes(d256) && cols.tool === 'tool text' && cols.harness.includes('hello'));
  ok(cols.harness.includes('world') && !cols.harness.includes('\uFFFD'));
  const snip = S.buildSnippet(`${'x'.repeat(120)} <script>alert(1)</script> targetword ${'y'.repeat(180)}`, ['targetword'], 200);
  ok(snip.text.length <= 200 && snip.text.includes('targetword') && snip.ranges.length >= 1);
  eq(snip.text.slice(snip.ranges[0]!.start, snip.ranges[0]!.end).toLowerCase(), 'targetword');
});

test('REQ-SRC-003, REQ-SRC-004, REQ-SRC-005, REQ-SRC-006, REQ-SRC-008, REQ-SRC-100, REQ-SRC-101, REQ-SRC-103, REQ-SRC-104, REQ-SRC-125, REQ-SRC-126, REQ-SRC-127, REQ-SRC-130, REQ-SRC-132, REQ-SRC-133, REQ-SRC-134, REQ-SRC-137, REQ-SRC-138, REQ-SEC-457, REQ-SEC-473: searchLibrary post-condition executes bound FTS5 queries, filters, T1/T2/T2-prime tiers, and vocabulary helpers', async () => {
  ok(S.foldAccents('Café') === 'cafe' && S.porterStem('connected') === S.porterStem('connect') && S.damerauLevenshtein('recieve', 'receive') === 1);
  deq(S.extractTrigrams('receive'), ['rec', 'ece', 'cei', 'eiv', 'ive']);
  await withTempDir(async (dir) => {
    const [lib, seenSql] = [seedLibrary(dir), [] as Array<{ sql: string; params: readonly unknown[] }>];
    const onQuerySql = (sql: string, params: readonly unknown[]) => seenSql.push({ sql, params });
    const refused = await runSearch(lib, '', { semantic: false, onQuerySql });
    ok(hasS(refused, 'query-refused') && seenSql.length === 0);
    const before = await runSearch(lib, 'migration', { semantic: false, onQuerySql });
    ok(before.results.length === 1 && hasS(before, 'helpers-unavailable'));
    ok(seenSql.some((q) => q.sql.includes('record_fts MATCH ?') && q.params.includes('"migration"')));
    await withIndex(lib.root, (idx) => {
      const [v, c] = [idx.syncVocabularyHelpers(lib.dbPath), idx.suggestCompletions('migr', 8)];
      ok(v.termCount > 0 && v.trigramCount > 0 && c.includes('migration') && c.every((x) => x.length >= 4 && !/\d/.test(x)));
      const h = idx._queryHelpers(['connect'], false);
      ok((h.t1.get('connect')?.length ?? 0) <= 32);
    });
    await withRoDb(S.resolveSearchIndexPaths(lib.root).dbPath, (db) => {
      const terms = (db.prepare('SELECT term FROM term').all() as { term: string }[]).map((r) => r.term);
      const triTerms = (db.prepare('SELECT DISTINCT term FROM term_trigram').all() as { term: string }[]).map((r) => r.term);
      ok(!terms.includes('z'.repeat(65)) && !triTerms.includes('wal') && !triTerms.includes('sqlite3'));
    });
    const t1Multi = await runSearch(lib, 'receive connect', { semantic: false });
    ok(t1Multi.results.length === 1 && t1Multi.results[0]!.labels[0]!.text.startsWith('word forms: ') && hasL(t1Multi, M.variants));
    const t1Or = await runSearch(lib, 'cafe | rollback', { semantic: false });
    const [rT0, rT1] = [t1Or.results.find((r) => r.recordId === lib.recordIds[0]), t1Or.results.find((r) => r.recordId === lib.recordIds[1])];
    ok(rT0?.labels.every((l) => l.methodId === M.exact) && rT1?.labels[0]?.methodId === M.variants);
    const [t2a, t2b, t2bad] = [
      await runSearch(lib, 'recieve', { semantic: false }),
      await runSearch(lib, 'migraitno', { semantic: false }),
      await runSearch(lib, 'rxczzve', { semantic: false }),
    ];
    ok(t2a.results.length === 1 && hasS(t2a, 'showing-corrected') && t2b.results.length === 1 && hasS(t2b, 'showing-corrected') && t2bad.results.length === 0);
    ok(hasS(await runSearch(lib, 'migration OR recieve', { semantic: false }), 'did-you-mean'));
    const t2p = await runSearch(lib, 'receive', { semantic: false, nearSpellings: true });
    const [pExact, pNear] = [t2p.results.find((r) => r.recordId === lib.recordIds[1]), t2p.results.find((r) => r.recordId === lib.recordIds[2])];
    ok(pExact?.labels.every((l) => l.methodId === M.exact) && pNear?.labels[0]?.text.startsWith('near spellings: '));
    seenSql.length = 0;
    const fltQ = 'harness:codex session:sess-codex-2 kind:message role:assistant after:2026-12-12T00:00:00.000Z before:2026-12-12T23:59:59.000Z model:gpt-5';
    const flt = await runSearch(lib, fltQ, { semantic: false, cataloguedFields: new Set(['model']), onQuerySql });
    ok(flt.order === 'most-recently-added' && flt.results.length === 2 && flt.results[0]!.recordId > flt.results[1]!.recordId);
    ok(flt.filters.harness?.[0] === 'codex' && seenSql.some((q) => !q.sql.includes("'codex'") && q.params.includes('codex')));
    const hFlt = await runSearch(lib, 'in:tool sqlite3 tagHash:alpha-tag', { semantic: false, cataloguedFields: new Set(['tagHash']) });
    eq(hFlt.results.length, 1);
    const [manifest, embedder] = [makeManifest([], 1), makeStubEmbedder()];
    await withIndex(lib.root, (idx) => idx.catchUp({ libraryDbPath: lib.dbPath, embedder, manifest, resolveRecordText: getLibTxt(lib) }));
    ok(hasS(await runSearch(lib, 'encryption harness:claude-code', { embedder, manifest }), 'filters-removed-semantic'));
  });
});

test('REQ-STO-029, REQ-SRC-040, REQ-SRC-043, REQ-SRC-111, REQ-SRC-175, REQ-SRC-180, REQ-SRC-196, REQ-SRC-198, REQ-SRC-200, REQ-SRC-261, REQ-SRC-262, REQ-SEC-455, REQ-SEC-467, REQ-SEC-468, REQ-SEC-469, REQ-SEC-470, REQ-SEC-471: SearchIndex post-condition and undefinedBehaviour enforce Store-only library reads, defensive search.db, exclusive search.lock, rebuildability, and tampered-index refusal', async () => {
  await withTempDir(async (dir) => {
    const [lib, paths, manifest] = [seedLibrary(dir), S.resolveSearchIndexPaths(dir), makeManifest([], 1)];
    const beforeBytes = await fs.readFile(lib.dbPath);
    await use(new DatabaseSync(path.join(dir, 'viewsesh.lock')), async (libLock) => {
      libLock.exec('PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE;');
      await withIndex(lib.root, async (idx) => {
        const s = idx.connectionSecurity;
        ok(!s.trustedSchema && s.foreignKeys && s.secureDelete && s.journalMode === 'wal');
        eq(await fs.readFile(paths.cacheDirTagPath, 'utf8'), S.CACHEDIR_TAG_SIGNATURE);
        assert.throws(() => S.SearchIndex.open(lib.root), /search\.lock|locked|busy/i);
        await idx.catchUp({ libraryDbPath: lib.dbPath, embedder: makeStubEmbedder(), manifest, resolveRecordText: getLibTxt(lib) });
        eq((await runSearch(lib, 'migration', { semantic: false })).results.length, 1);
      });
      libLock.exec('COMMIT;');
    });
    deq(await fs.readFile(lib.dbPath), beforeBytes);
    await withRoDb(paths.dbPath, (db) => {
      eq(Number((db.prepare('PRAGMA application_id').get() as { application_id: number }).application_id), S.SEARCH_INDEX_APPLICATION_ID);
      const rows = db.prepare('SELECT name, sql FROM sqlite_master WHERE sql IS NOT NULL').all() as Array<{ name: string; sql: string }>;
      ok(!rows.some((r) => r.name === 'source_line' || r.name === 'blob' || /\bscore\b/i.test(r.sql)));
    });
    const origHashes = (await runSearch(lib, 'encryption', { embedder: makeStubEmbedder(), manifest })).results.map((r) => r.rowHash);
    await Promise.all([paths.dbPath, `${paths.dbPath}-wal`, `${paths.dbPath}-shm`].map((p) => fs.rm(p, { force: true })));
    await withIndex(lib.root, (idx) => idx.catchUp({ libraryDbPath: lib.dbPath, embedder: makeStubEmbedder(), manifest, resolveRecordText: getLibTxt(lib) }));
    const rebuilt = await runSearch(lib, 'encryption', { embedder: makeStubEmbedder(), manifest });
    deq(
      rebuilt.results.map((r) => r.rowHash),
      origHashes,
    );
    await use(new DatabaseSync(paths.dbPath), (b) => b.exec('CREATE VIEW rogue_v AS SELECT 1;'));
    assert.throws(() => S.SearchIndex.open(lib.root, { readOnly: true }), /views|refused/i);
    await use(new DatabaseSync(paths.dbPath), (b) => b.exec('DROP VIEW rogue_v; DROP INDEX idx_term_stem;'));
    assert.throws(() => S.SearchIndex.open(lib.root, { readOnly: true }), /mismatch|refused/i);
    await Promise.all([paths.dbPath, `${paths.dbPath}-wal`, `${paths.dbPath}-shm`].map((p) => fs.rm(p, { force: true })));
    await use(new DatabaseSync(paths.dbPath), (b) => b.exec('PRAGMA application_id = 0x11223344; CREATE TABLE rogue(x INTEGER);'));
    const [fb, refused] = [await runSearch(lib, 'migration', { semantic: false }), [] as string[]];
    ok(fb.results.length === 1 && hasS(fb, 'search-index-refused'));
    const chk = async (rb: S.SearchIndex) => ok(refused.length === 1 && (await fs.stat(paths.refusedPath)).size > 0 && !rb.connectionSecurity.trustedSchema);
    await withIndex(lib.root, chk, (r) => refused.push(r));
  });
});

test('REQ-SRC-020, REQ-SRC-021, REQ-SRC-023, REQ-SRC-024, REQ-SRC-025, REQ-SRC-026, REQ-SRC-044, REQ-SRC-046, REQ-SRC-051, REQ-SRC-060, REQ-SRC-061, REQ-SRC-062, REQ-SRC-063, REQ-SRC-119, REQ-SRC-155, REQ-SRC-156, REQ-SRC-157, REQ-SRC-160, REQ-SRC-162, REQ-SRC-163, REQ-SRC-164, REQ-SRC-166, REQ-SRC-192, REQ-SRC-193, REQ-SRC-194, REQ-SRC-201, REQ-SRC-211, REQ-SRC-212, REQ-SRC-213, REQ-SRC-214, REQ-SRC-221, REQ-SRC-266, REQ-SRC-273, REQ-SRC-275, REQ-SRC-320, REQ-SRC-321, REQ-SRC-322, REQ-SRC-323, REQ-SRC-324, REQ-SEC-454, REQ-SEC-465: modular semantic indexing post-condition, Pause/Resume/Reindex, binding reset, and alpha query toggle work end-to-end', async () => {
  const [sc, ch, nq, emb] = [S.semanticCandidateCount, S.chunkRecordText, S.normalizeSemanticQuery, makeStubEmbedder()];
  const [tok, subTok] = [(t: string) => emb.tokenize(t), (t: string) => Array.from({ length: Math.ceil(t.length / 4) }, (_, i) => i + 1)];
  ok(S.DEFAULT_SEARCH_SETTINGS.semantic && S.DEFAULT_QUERY_TIMEOUT_MS === 2_000 && S.MAX_RECORD_WINDOWS === 64 && S.MAX_SEMANTIC_RESULTS === 200);
  ok(sc(1_000) === 400 && sc(20_000) === 400 && sc(1_900_000) === 1_000 && sc(50_000) === Math.ceil(400 * (50_000 / 20_000) ** (2 / 3)));
  ok(nq('DATABASE MIGRATION') === 'database migration' && nq('Database Migration') === 'Database Migration');
  const [tr, wh, subW] = [S.truncateQueryTokens('a'.repeat(1_000), subTok), ch('w '.repeat(20_000), tok), ch('abcd'.repeat(600), subTok)];
  ok(tr.truncated && tr.tokenCount <= 128 && ch('w '.repeat(512), tok).windows.length === 1 && subW.windows.every((w) => subTok(w).length <= 256));
  let maxSeenBytes = 0;
  const spyTok = (s: string) => {
    maxSeenBytes = Math.max(maxSeenBytes, UTF8.encode(s).byteLength);
    return tok(s);
  };
  const [bigRes, clamped] = [ch('a '.repeat(600_000), spyTok), S.quantizeInt8(new Float32Array([99, -99, 0, 0, 0, 0, 0, 0]), RANGES)];
  ok(bigRes.partial && maxSeenBytes <= S.MAX_RECORD_TOKENIZE_BYTES && wh.windows.length === 64 && wh.partial && clamped[0] === 127 && clamped[1] === -127);
  const [vDb, vEnc] = [emb.embedOne('database schema') as Float32Array, emb.embedOne('encryption') as Float32Array];
  const qInt8 = S.quantizeInt8(vDb, RANGES);
  ok(S.hammingDistance(S.toBinaryCode(vDb), S.toBinaryCode(vDb)) === 0 && S.dequantizeScore(vDb, qInt8, RANGES) > S.dequantizeScore(vEnc, qInt8, RANGES));
  await withTempDir(async (dir) => {
    const [lib, manifest, embeddedInputs] = [seedLibrary(dir), makeManifest([], 1), [] as string[]];
    await fs.copyFile(lib.dbPath, path.join(dir, 'pre-diverge.db'));
    await use(S.LibraryStore.open(lib.dbPath), (s) => s.appendCustodyEntry({ event: 'extra-step', context: CTX, inputs: {}, outputs: {} }));
    const spyEmbedder = makeStubEmbedder({ onEmbed: (t) => embeddedInputs.push(t) });
    const catchOpts = { libraryDbPath: lib.dbPath, embedder: spyEmbedder, manifest, resolveRecordText: getLibTxt(lib), batchMaxVectors: 2 };
    let newGenId = 0n;
    await withIndex(lib.root, async (idx) => {
      idx.pause();
      const pr = await idx.catchUp(catchOpts);
      ok(pr.paused && pr.helpersUpdated && pr.embedded === 0);
      idx.resume();
      let failOnce = 0;
      const flaky = { ...spyEmbedder, embedOne: (t: string) => (++failOnce === 2 ? Promise.reject(new Error('crash')) : spyEmbedder.embedOne(t)) };
      await assert.rejects(() => idx.catchUp({ ...catchOpts, embedder: flaky, batchMaxVectors: 1 }), /crash/);
      const r1 = await idx.catchUp(catchOpts);
      ok(r1.batchesCommitted >= 2 && r1.generationState === 'ready' && idx.getMeta('first_custody_hash') !== null);
      ok(!embeddedInputs.some((t) => t.includes('tool-only-payload') || t.includes('Q'.repeat(32))));
      const rReuse = await idx.catchUp({ ...catchOpts, embedder: makeStubEmbedder({ runtimeVersion: '1.32.0' }) });
      ok(rReuse.generationId === r1.generationId && rReuse.embedded === 0);
      eq(idx.getActiveGeneration(99, manifest), null);
      eq(idx.getActiveGeneration(1, makeManifest([], 1, { modelRepo: 'other/model' })), null);
      const [oldGen, newGen] = [idx.getActiveGeneration(1, manifest)!, idx.reindex({ libraryDbPath: lib.dbPath, manifest })];
      newGenId = newGen.id;
      ok(newGen.id !== oldGen.id && idx.getActiveGeneration(1, manifest)?.id === oldGen.id);
      const r2 = await idx.catchUp(catchOpts);
      ok(r2.generationId === newGen.id && r2.generationState === 'ready' && r2.embedded === 4);
      eq(idx.listGenerations().find((g) => g.id === oldGen.id)?.state, 'retired');
    });
    await withRoDb(S.resolveSearchIndexPaths(lib.root).dbPath, (db) => {
      const gSql = 'SELECT model_repo, quantization, dims, runtime_epoch, state FROM generation ORDER BY id DESC LIMIT 1';
      const bSql = 'SELECT custody_seq, custody_hash, runtime, tokenizer_lib, threads FROM batch ORDER BY generation_id DESC, seq DESC LIMIT 1';
      const [g, b] = [db.prepare(gSql).get() as Record<string, unknown>, db.prepare(bSql).get() as Record<string, unknown>];
      ok(g.quantization === 'int8' && Number(g.dims) === DIMS && Number(b.custody_seq) >= 2 && String(b.custody_hash).length === 64 && b.threads === 1);
      eq(Number((db.prepare('SELECT COUNT(*) AS n FROM vector WHERE generation_id = (SELECT MAX(id) FROM generation)').get() as { n: number }).n), 4);
    });
    const [queryInputs, qSpy] = [[] as string[], makeStubEmbedder({ onEmbed: (t) => queryInputs.push(t) })];
    const semOn = await runSearch(lib, 'encryption', { embedder: qSpy, manifest });
    ok(hasL(semOn, M.semantic) && semOn.results[0]!.approximate && semOn.generation?.coveragePercent === 100);
    const cap200 = S.collapseAndDedupLeg(
      Array.from({ length: 205 }, (_, i) => mkEntry(BigInt(i + 1), `${i}`.padStart(64, '0'), 1 - i * 0.001, M.semantic, i + 1)),
      S.MAX_SEMANTIC_RESULTS,
    );
    eq(cap200.length, 200);
    queryInputs.length = 0;
    await runSearch(lib, 'recieve', { embedder: qSpy, manifest });
    const semOff = await runSearch(lib, 'encryption', { semantic: false, embedder: qSpy, manifest });
    ok(queryInputs.includes('receive') && semOff.results.length === 0 && semOff.generation === undefined);
    const mFloor = makeManifest([], 1, { docTemplate: 'v2:{doc}', floor: 0.999 });
    await withIndex(lib.root, async (idxF) => ok((await idxF.catchUp({ ...catchOpts, manifest: mFloor })).generationId !== newGenId));
    eq((await runSearch(lib, 'encryption', { embedder: qSpy, manifest: mFloor })).results.length, 0);
    await fs.mkdir(path.join(dir, 'other'), { recursive: true });
    const otherLib = seedLibrary(path.join(dir, 'other'));
    const mmOpts = { libraryDbPath: otherLib.dbPath, libraryRoot: lib.root, query: 'migration', embedder: qSpy, manifest: mFloor };
    const mm = await S.searchLibrary({ ...mmOpts, resolveRecordText: getLibTxt(otherLib) });
    ok(mm.results.length === 1 && hasS(mm, 'binding-mismatch') && !hasL(mm, M.semantic) && mm.legs.find((l) => l.leg === 'semantic')?.state === 'unavailable');
    await fs.copyFile(path.join(dir, 'pre-diverge.db'), lib.dbPath);
    const resets: string[] = [];
    const onBindingReset = (r: string) => resets.push(r);
    await withIndex(lib.root, async (idx2) => {
      const rr = await idx2.catchUp({ ...catchOpts, manifest: mFloor, onBindingReset });
      ok(rr.bindingReset && rr.embedded === 0 && rr.generationState === 'ready' && resets[0]?.includes('custody head'));
    });
  });
});

test('REQ-SRC-070, REQ-SRC-071, REQ-SRC-072, REQ-SRC-073, REQ-SRC-074, REQ-SRC-225, REQ-SRC-226, REQ-SRC-227: SearchIndex deletion-readiness post-condition uses indexed deletes, reference-counted vectors, secure_delete wiping, and 0-doc vocabulary pruning', async () => {
  await withTempDir(async (dir) => {
    const [lib, manifest, sentinel] = [seedLibrary(dir), makeManifest([], 1), new Float32Array([0.91, -0.73, 0.55, -0.37, 0.19, -0.83, 0.67, -0.49])];
    const [sInt8, embedOne] = [S.quantizeInt8(sentinel, RANGES), (t: string) => (t.includes('rollback') ? sentinel : new Float32Array(DIMS).fill(0.1))];
    await withIndex(lib.root, async (idx) => {
      const emb1 = { ...makeStubEmbedder(), embedOne };
      const caught = await idx.catchUp({ libraryDbPath: lib.dbPath, embedder: emb1, manifest, resolveRecordText: getLibTxt(lib) });
      const [genId, del] = [caught.generationId!, idx.deleteRecords(caught.generationId!, [lib.recordIds[0]!], lib.recordIds[0]!)];
      ok(genId > 0n && del.removedMapRows === 1 && del.removedVectors === 1 && idx.getActiveGeneration(1, manifest)?.deletionMark === lib.recordIds[0]!);
      idx.compact();
    });
    const dbPath = S.resolveSearchIndexPaths(lib.root).dbPath;
    eq((await fs.readFile(dbPath)).includes(Buffer.from(sInt8.buffer, sInt8.byteOffset, sInt8.byteLength)), false);
    const qListSql =
      "SELECT text_sha256 FROM text_map WHERE generation_id = 1 AND record_id = 1;SELECT 1 FROM text_map WHERE generation_id = 1 AND text_sha256 = 'aa' LIMIT 1;DELETE FROM vector WHERE generation_id = 1 AND text_sha256 = 'aa';DELETE FROM code_slot WHERE generation_id = 1 AND text_sha256 = 'aa'";
    await withRoDb(dbPath, (ro) => {
      for (const q of qListSql.split(';')) {
        const plan = (ro.prepare(`EXPLAIN QUERY PLAN ${q}`).all() as { detail: string }[]).map((r) => r.detail).join(' ');
        ok(plan.includes('SEARCH') && !plan.includes('SCAN'), `expected indexed SEARCH plan for ${q}, got: ${plan}`);
      }
    });
    await use(S.LibraryStore.open(lib.dbPath), (s) => s.deleteRecordFts(lib.recordIds[0]!));
    await withIndex(lib.root, (i) => [i.syncVocabularyHelpers(lib.dbPath), eq(i.suggestCompletions('rollback', 8).includes('rollback'), false)]);
  });
});

test('REQ-SRC-012, REQ-SRC-030, REQ-SRC-031, REQ-SRC-033, REQ-SRC-144, REQ-SRC-145, REQ-SRC-327, REQ-SRC-328, REQ-SRC-329, REQ-SRC-330, REQ-SRC-331, REQ-SRC-332, REQ-SRC-335, REQ-SRC-336, REQ-SRC-356: collapseAndDedupLeg, FusionRegistry, and fuseSearchLegs post-condition enforce exact-first grouping, deterministic RRF k=60, and non-relevance bypass', async () => {
  const recHash = S.hashBytes(UTF8.encode('dup-line'));
  const a1 = { recordId: 2n, sessionId: 1n, versionId: 20n, rowHash: 'b'.repeat(64), recordSha256: recHash, evidence: { terms: ['foo'] } };
  const a2 = { recordId: 1n, sessionId: 1n, versionId: 10n, rowHash: 'a'.repeat(64), recordSha256: recHash, evidence: { terms: ['foos'] } };
  const e1 = { ...a1, methods: [M.exact], score: 10, matchedTier: 'T0' as const };
  const col = S.collapseAndDedupLeg([e1, { ...a2, methods: [M.variants], score: 5, matchedTier: 'T1' }]);
  ok(col.length === 1 && col[0]!.versionId === 10n && col[0]!.otherVersionCount === 1 && col[0]!.matchedTier === 'T0' && col[0]!.legRank === 1);
  deq(col[0]!.methods, [M.exact]);
  const [t0Hash, t1Hash, semHash] = ['1'.repeat(64), '2'.repeat(64), '3'.repeat(64)];
  const kw = [mkEntry(1n, t0Hash, 8, M.exact, 1, 'T0'), mkEntry(2n, t1Hash, 4, M.variants, 2, 'T1')];
  const sem = [mkEntry(3n, semHash, 0.99, M.semantic, 1), mkEntry(2n, t1Hash, 0.91, M.semantic, 2)];
  const reg = new S.FusionRegistry();
  ok(reg.buildStrategyId === S.SEARCH_FUSION_RRF_V1_ID && reg.get().id === S.rrfV1Strategy.id);
  let fuseCalls = 0;
  const spyFuse = (g: readonly string[]) => {
    fuseCalls += 1;
    return [...g].sort();
  };
  reg.register({ id: 'eval-alt-v1', fuse: spyFuse });
  const runA = S.fuseSearchLegs({ keyword: kw, semantic: sem }, { registry: reg, reranker: S.identityReranker });
  deq(runA, S.fuseSearchLegs({ keyword: kw, semantic: sem }, { registry: reg, reranker: S.identityReranker }));
  ok(reg.listIds().includes('eval-alt-v1') && S.SEARCH_RESULT_SCHEMA_VERSION === 1);
  ok(runA[0]!.rowHash === t0Hash && runA[0]!.group === 1 && runA[1]!.rowHash === t1Hash && runA[1]!.group === 2 && runA[2]!.rowHash === semHash);
  await withTempDir(async (dir) => {
    const lib = seedLibrary(dir);
    const spyReg = { buildStrategyId: 'spy-v1', get: () => ({ id: 'spy-v1', fuse: spyFuse }) } as unknown as S.FusionRegistry;
    fuseCalls = 0;
    await runSearch(lib, 'migration', { semantic: false, order: 'newest-first', registry: spyReg });
    await runSearch(lib, 'harness:codex', { semantic: false, registry: spyReg });
    eq(fuseCalls, 0);
  });
});

// check-refs-allow: REQ-SEC-472 — legacy aggregate search-log test awaiting #379 REQ-SEC-474 search.completed reconciliation
test('REQ-SRC-084, REQ-SRC-233, REQ-SRC-234, REQ-SRC-337, REQ-SRC-338, REQ-SRC-339, REQ-SEC-456, REQ-SEC-472: searchLibrary post-condition enforces 2 s query timeout bound, typed score-free result models, and count/duration-only search logs', async () => {
  await withTempDir(async (dir) => {
    const [lib, logs] = [seedLibrary(dir), [] as S.SearchLogEntry[]];
    let tick = 0;
    const nowMs = () => (++tick <= 2 ? 0 : 2_500);
    const b = await runSearch(lib, 'migration', { semantic: false, timeoutMs: 2_000, chunkSize: 1, nowMs, onSearchLog: (e) => logs.push(e) });
    const f = b.results[0]!;
    ok(b.schemaVersion === 1 && b.rerankerId === undefined && b.incomplete && b.incompleteLegs.includes('keyword') && f.recordId > 0n && logs.length === 1);
    ok(f.versionId > 0n && f.rowHash.length === 64 && f.locator.length > 0 && !/migration|SQLite/.test(JSON.stringify(logs[0])));
    deq(Object.keys(logs[0]!).sort(), ['incomplete', 'keywordCount', 'keywordMs', 'semanticCount', 'semanticMs', 'totalMs', 'totalResults']);
    for (const r of b.results) eq(JSON.stringify(r, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)).includes('"score"'), false);
  });
});

test('REQ-SEC-450, REQ-SEC-452, REQ-SEC-453, REQ-SEC-458, REQ-SEC-464: verifyModelBundle post-condition and undefinedBehaviour verify SHA-256 sizes offline, reject tampered/missing/extra/traversal files, and confirm zero network, crypto, or native-addon use', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error('Network call forbidden under REQ-SEC-464');
  }) as typeof fetch;
  try {
    await withTempDir(async (dir) => {
      const [mDir, wB, tB] = [path.join(dir, 'model'), UTF8.encode('synthetic-onnx-weights-v1'), UTF8.encode('{"version":"1.0"}')];
      await fs.mkdir(mDir, { recursive: true });
      await Promise.all([fs.writeFile(path.join(mDir, 'model.onnx'), wB), fs.writeFile(path.join(mDir, 'tokenizer.json'), tB)]);
      const f1 = { path: 'model.onnx', size: wB.byteLength, sha256: S.hashBytes(wB) };
      const manifest = makeManifest([f1, { path: 'tokenizer.json', size: tB.byteLength, sha256: S.hashBytes(tB) }]);
      const v = await S.verifyModelBundle(mDir, manifest);
      ok(/^[0-9a-f]{64}$/.test(S.computeGenerationKey(manifest)) && v.ok && v.checkedFiles === 2);
      await fs.writeFile(path.join(mDir, 'extra.bin'), 'unexpected');
      eq((await S.verifyModelBundle(mDir, manifest)).ok, false);
      await Promise.all([fs.rm(path.join(mDir, 'extra.bin')), fs.writeFile(path.join(mDir, 'model.onnx'), UTF8.encode('synthetic-onnx-weights-v2'))]);
      const trav = makeManifest([{ path: '../x', size: 1, sha256: '0'.repeat(64) }]);
      ok(!(await S.verifyModelBundle(mDir, manifest)).ok && !(await S.verifyModelBundle(mDir, trav)).ok);
      await fs.rm(path.join(mDir, 'model.onnx'));
      eq((await S.verifyModelBundle(mDir, manifest)).ok, false);
    });
  } finally {
    globalThis.fetch = origFetch;
  }
  const dir = path.resolve(import.meta.dirname, '..', 'src', 'search');
  const banned = 'node:crypto node:http node:https node:net node:tls node:dns onnxruntime-node @huggingface/transformers fetch( WebSocket'.split(' ');
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.ts'));
  ok(files.length >= 3);
  for (const f of files) {
    const content = await fs.readFile(path.join(dir, f), 'utf8');
    for (const bad of banned) eq(content.includes(bad), false, `${f} must not reference ${bad}`);
  }
});
