import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { cases as agyCases } from '../../../fixtures/synthetic/generators/antigravity.ts';
import { materializeCase } from '../../../fixtures/synthetic/generators/lib/build.ts';
import {
  ANTIGRAVITY_ADAPTER_VERSION,
  ANTIGRAVITY_FIELD_CATALOG,
  antigravityAdapter,
  type CustodyRuntimeContext,
  canonicalJson,
  DEFAULT_SQLITE_WORKER_LIMITS,
  hashBytes,
  hashCanonicalJson,
  ingestDirectory,
  LibraryStore,
  parseAntigravityArtifact,
  parseForeignSqliteInWorker,
  parseForeignSqliteInWorkerSync,
  resolvePaths,
  SECRET_PATTERN_LIST_VERSION,
  toHex,
} from '../src/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const AGY_FIX = path.join(ROOT, 'fixtures/synthetic/antigravity');
const UTF8 = new TextEncoder();
const CTX: CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'd'.repeat(64),
};
const ING = { context: CTX } as const;

const mkLine = (o: Record<string, unknown>): string => `${JSON.stringify({ ...o, viewsesh_fixture: 'viewsesh-synthetic-fixture' })}\n`;

function caseSpec(name: string) {
  const s = agyCases.find((c) => c.name === name);
  assert.ok(s !== undefined, `missing synthetic case antigravity/${name}`);
  return s;
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-agy-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function withStore(dir: string, name: string, fn: (store: LibraryStore) => Promise<void> | void): Promise<void> {
  const store = LibraryStore.open(path.join(dir, name));
  try {
    await fn(store);
  } finally {
    store.close();
  }
}

async function materialize(dir: string, caseName: string): Promise<{ root: string; made: string[] }> {
  const root = path.join(dir, `in-${caseName}`);
  await fs.mkdir(root, { recursive: true });
  const made = materializeCase(path.join(AGY_FIX, caseName), root, caseSpec(caseName).builtAtTest ?? []);
  return { root, made };
}

test('REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-035, REQ-ING-037, REQ-ING-038, REQ-PRC-016, REQ-SEC-100, REQ-SEC-102, REQ-SEC-103, REQ-SEC-104, REQ-SEC-105, REQ-SEC-108: Antigravity adapter declaration, catalog, matcher, determinism, zero forbidden imports, and pre-condition/post-condition/undefinedBehaviour TSDoc contracts', async () => {
  assert.equal(antigravityAdapter.name, 'antigravity');
  assert.deepEqual(
    [antigravityAdapter.harness, antigravityAdapter.version, antigravityAdapter.retention],
    ['antigravity', ANTIGRAVITY_ADAPTER_VERSION, 'unknown'],
  );
  assert.match(antigravityAdapter.version, /^[1-9]\d*\.\d+\.\d+$|^0\.[1-9]\d*\.\d+$/);
  for (const rule of [
    '**/conversations/*.db',
    '**/conversations_precompact/*.db',
    '**/conversations/*.pb',
    '**/implicit/*.pb',
    '**/brain/*/.system_generated/logs/overview.txt',
    '**/annotations/*.pbtxt',
  ]) {
    assert.ok(antigravityAdapter.claimRules.includes(rule), `missing claim rule ${rule}`);
  }
  for (const cred of ['.gemini/config/config.json', 'oauth_creds.json', 'mcp-oauth-tokens.json', 'a2a-oauth-tokens.json']) {
    assert.ok(antigravityAdapter.credentialNames.includes(cred), `missing credential ${cred}`);
  }
  assert.deepEqual(antigravityAdapter.nativeHashes, []);
  assert.ok(ANTIGRAVITY_FIELD_CATALOG.length >= 25);
  const sRoles = new Set(['text', 'tool', 'harness', 'none']);
  const rRoles = new Set(['message-text', 'tool-name', 'tool-arguments', 'command-line', 'tool-result', 'command-output', 'other']);
  assert.ok(ANTIGRAVITY_FIELD_CATALOG.every((e) => sRoles.has(e.searchRole) && rRoles.has(e.renderRole) && e.tabWidth === 8));
  assert.ok(ANTIGRAVITY_FIELD_CATALOG.some((e) => e.personal === true));
  assert.equal(
    antigravityAdapter.matchJsonlLine?.({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: '2000-01-01T00:00:00Z' }),
    true,
  );
  assert.equal(antigravityAdapter.matchJsonlLine?.({ role: 'user', message: 'hi' }), false);

  const sample = UTF8.encode(
    mkLine({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: '2000-01-01T00:00:00Z', content: 'hello' }),
  );
  const r1 = parseAntigravityArtifact({ kind: 'jsonl', bytes: sample });
  const r2 = parseAntigravityArtifact({ kind: 'jsonl', bytes: sample });
  assert.deepEqual(r1, r2);
  assert.equal(r1.records.length, 1);

  const adapterSrc = await fs.readFile(path.join(ROOT, 'packages/core/src/adapters/antigravity.ts'), 'utf8');
  const forbid =
    /from\s+['"](?:node:)?(?:fs|fs\/promises|process|child_process|worker_threads|cluster|net|tls|http|http2|https|dgram|dns|crypto|sqlite|zlib|electron)['"]/;
  assert.doesNotMatch(adapterSrc, forbid);
  assert.doesNotMatch(adapterSrc, /\b(?:createDecipheriv|privateDecrypt|createRequire|WebSocket)\b/);
  assert.doesNotMatch(adapterSrc, /\b(?:import|fetch)\s*\(/);

  const workerSrc = await fs.readFile(path.join(ROOT, 'packages/core/src/ingest/sqlite-worker.ts'), 'utf8');
  for (const src of [adapterSrc, workerSrc]) {
    assert.ok(src.includes('@pre') && src.includes('@post') && src.includes('@undefinedBehaviour'));
  }
});

test('REQ-SEC-059, REQ-SEC-060, REQ-SEC-061, REQ-SEC-084, REQ-SEC-085, REQ-SEC-086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073, REQ-PRV-076: isolated foreign-SQLite worker pre-condition/post-condition/undefinedBehaviour contracts, read-only WAL/hardening, quick_check, row budget, output cap, watchdog rollback, and workRoot placement', async () => {
  assert.deepEqual([DEFAULT_SQLITE_WORKER_LIMITS.timeoutMs, DEFAULT_SQLITE_WORKER_LIMITS.maxRows], [60_000, 10_000_000]);
  await withTempDir(async (dir) => {
    const workRoot = path.join(dir, 'work');
    const srcDbPath = path.join(dir, 'sample.db');
    const setup = new DatabaseSync(srcDbPath);
    setup.exec(
      "PRAGMA page_size = 4096; PRAGMA journal_mode = DELETE; CREATE TABLE z_types (i INTEGER, r REAL, t TEXT, b BLOB, n TEXT); INSERT INTO z_types VALUES (9007199254740993, 1.5, 'hi', X'deadbeef', NULL); CREATE TABLE a_pk (k TEXT PRIMARY KEY, v INT) WITHOUT ROWID; INSERT INTO a_pk VALUES ('b', 2), ('a', 1);",
    );
    setup.close();
    const dbBytes = new Uint8Array(await fs.readFile(srcDbPath));
    const statBefore = await fs.stat(srcDbPath);

    // Async worker + 0700 POSIX workRoot creation + cleanup
    const asyncRes = await parseForeignSqliteInWorker({ db: dbBytes }, { workRoot });
    assert.equal(asyncRes.ok, true, `expected worker ok, got ${JSON.stringify(asyncRes)}`);
    assert.notEqual(asyncRes.workerPid, process.pid);
    assert.match(asyncRes.sqliteVersion, /^\d+\.\d+\.\d+/);
    if (process.platform !== 'win32') assert.equal((await fs.stat(workRoot)).mode & 0o777, 0o700);
    assert.deepEqual(
      asyncRes.tables.map((t) => t.name),
      ['a_pk', 'z_types'],
    );
    assert.equal(asyncRes.tables[0].withoutRowid, true);
    assert.deepEqual(
      asyncRes.tables[0].rows.map((r) => r.cells[0]?.v),
      [toHex('a'), toHex('b')],
    );
    assert.deepEqual(asyncRes.tables[1].rows[0].cells, [
      { name: 'i', t: 'int', v: '9007199254740993' },
      { name: 'r', t: 'real', v: '3ff8000000000000' },
      { name: 't', t: 'text', v: toHex('hi') },
      { name: 'b', t: 'blob', v: 'deadbeef' },
      { name: 'n', t: 'null', v: null },
    ]);
    assert.deepEqual(await fs.readdir(workRoot), []);
    assert.equal((await fs.stat(srcDbPath)).mtimeMs, statBefore.mtimeMs);

    // REQ-SEC-059: read-only, ATTACH limit=0, query_only, trusted_schema=OFF, mmap_size=0, cell_size_check=ON
    const attachBlocked = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot, probeSql: "ATTACH DATABASE ':memory:' AS x" });
    assert.equal(attachBlocked.ok, false);
    const writeBlocked = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot, probeSql: 'CREATE TABLE evil (x INT)' });
    assert.equal(writeBlocked.ok, false);
    const pragmaProbe = parseForeignSqliteInWorkerSync(
      { db: dbBytes },
      {
        workRoot,
        probeSql:
          'SELECT CASE WHEN (SELECT query_only FROM pragma_query_only) = 1 AND (SELECT trusted_schema FROM pragma_trusted_schema) = 0 AND (SELECT mmap_size FROM pragma_mmap_size) = 0 THEN 1 ELSE (SELECT 1/0) END',
      },
    );
    assert.equal(pragmaProbe.ok, true);

    // REQ-SEC-059 + REQ-PRV-006: WAL sidecar (-wal + -shm) opened strictly read-only
    const walDbPath = path.join(dir, 'wal.db');
    const wdb = new DatabaseSync(walDbPath);
    wdb.exec("PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0; CREATE TABLE w (id INTEGER PRIMARY KEY, txt TEXT); INSERT INTO w VALUES (1, 'base');");
    wdb.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    wdb.exec("INSERT INTO w VALUES (2, 'wal-frame');");
    const walBytes = {
      db: new Uint8Array(await fs.readFile(walDbPath)),
      wal: new Uint8Array(await fs.readFile(`${walDbPath}-wal`)),
      shm: new Uint8Array(await fs.readFile(`${walDbPath}-shm`)),
    };
    wdb.close();
    const walRes = parseForeignSqliteInWorkerSync(walBytes, { workRoot });
    assert.equal(walRes.ok, true);
    assert.deepEqual(
      walRes.tables[0]?.rows.map((r) => r.cells[1]?.v),
      [toHex('base'), toHex('wal-frame')],
    );

    // REQ-PRV-050: no-library default uses RFC-0013 cache role work/ (never os.tmpdir)
    const workerSrc = await fs.readFile(path.join(ROOT, 'packages/core/src/ingest/sqlite-worker.ts'), 'utf8');
    assert.doesNotMatch(workerSrc, /os\.tmpdir\(/);
    const platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
    const expectedCacheWork = path.join(resolvePaths({ platform, homedir: os.homedir(), env: process.env, flavour: 'release' }).cache, 'work');
    const defaultRes = parseForeignSqliteInWorkerSync({ db: dbBytes });
    assert.equal(defaultRes.ok, true);
    assert.equal((await fs.stat(expectedCacheWork)).isDirectory(), true);

    // Sync parity, sync ENOBUFS -> output-limit (NOT watchdog), sync row-budget, sync watchdog
    const syncRes = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot });
    assert.equal(syncRes.ok, true);
    assert.deepEqual(syncRes.tables, asyncRes.tables);
    const syncCap = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot, maxOutputBytes: 64 });
    assert.equal(syncCap.ok, false);
    assert.deepEqual([syncCap.reason, syncCap.timedOut], ['output-limit', false]);
    const syncBudget = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot, maxRows: 2 });
    assert.equal(syncBudget.ok, false);
    assert.equal(syncBudget.reason, 'row-budget');

    // REQ-SEC-084 + REQ-SEC-085 + REQ-SEC-086: corrupt B-tree page 2 fails PRAGMA quick_check specifically AND is recorded in LibraryStore
    const qcSrcPath = path.join(dir, 'qc.db');
    const qdb = new DatabaseSync(qcSrcPath);
    qdb.exec('PRAGMA page_size = 4096; CREATE TABLE items(id INTEGER PRIMARY KEY, val TEXT);');
    for (let i = 1; i <= 40; i += 1) qdb.prepare('INSERT INTO items VALUES (?, ?)').run(i, 'x'.repeat(200));
    qdb.close();
    const corrupt = new Uint8Array(await fs.readFile(qcSrcPath));
    corrupt[4096] = 0xfe;
    corrupt[4097] = 0xff;
    corrupt[4098] = 0xff;
    const badRes = await parseForeignSqliteInWorker({ db: corrupt }, { workRoot });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.reason, 'quick-check-failed');
    const notSqlite = await parseForeignSqliteInWorker({ db: UTF8.encode('not a sqlite file') }, { workRoot });
    assert.equal(notSqlite.ok, false);
    assert.equal(notSqlite.reason, 'invalid-sqlite');

    const qcIn = path.join(dir, 'qc-in');
    await fs.mkdir(path.join(qcIn, 'conversations'), { recursive: true });
    await fs.writeFile(path.join(qcIn, 'conversations/corrupt-1.db'), corrupt);
    const libDir = path.join(dir, 'lib-qc');
    await withStore(libDir, 'viewsesh.db', async (store) => {
      const r = ingestDirectory(store, qcIn, { context: CTX, libraryDir: libDir });
      assert.equal(r.files.length, 1);
      assert.deepEqual(store.rebuildSourceFile(r.files[0].fileId), corrupt);
      assert.equal(r.records.length, 0);
      assert.ok(r.observations.some((o) => o.kind === 'no-identity' && o.detail.reason === 'quick-check-failed'));
      assert.deepEqual(await fs.readdir(path.join(libDir, 'work')), []);
    });

    // REQ-PRV-072 + REQ-PRV-073: row-budget failure via ingestDirectory records 'not parsed: row-budget' and 0 records
    const { root: convRoot } = await materialize(dir, 'conversation-db');
    const libBudget = path.join(dir, 'lib-budget');
    await withStore(libBudget, 'viewsesh.db', (store) => {
      const r = ingestDirectory(store, convRoot, { context: CTX, libraryDir: libBudget, sqliteWorker: { maxRows: 3 } });
      assert.deepEqual([r.files.length, r.versions.length, r.records.length], [1, 0, 0]);
      assert.equal(r.occurrences.find((o) => o.relPath.endsWith('.db'))?.outcome, 'not parsed: row-budget');
    });

    // REQ-SEC-095 + REQ-PRV-076: watchdog kills set 1 (stores nothing, logs outputs.watchdog) AND continues to set 2
    const wdIn = path.join(dir, 'wd-in');
    await fs.mkdir(path.join(wdIn, 'conversations'), { recursive: true });
    const convDbFile = path.join(convRoot, 'conversations/44a0047a-4632-5d42-944a-cfcf94e8eec3.db');
    const convBytes = new Uint8Array(await fs.readFile(convDbFile));
    await fs.writeFile(path.join(wdIn, 'conversations/01-hang.db'), dbBytes);
    await fs.writeFile(path.join(wdIn, 'conversations/02-good.db'), convBytes);
    const expectedHangSetHash = hashCanonicalJson([['db', hashBytes(dbBytes)]]);
    const libWd = path.join(dir, 'lib-wd');
    await withStore(libWd, 'viewsesh.db', async (store) => {
      const t0 = Date.now();
      const r = ingestDirectory(store, wdIn, {
        context: CTX,
        libraryDir: libWd,
        sqliteWorker: (rel) =>
          rel.endsWith('01-hang.db')
            ? { timeoutMs: 350, probeSql: 'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT COUNT(*) FROM c' }
            : undefined,
      });
      assert.ok(Date.now() - t0 < 5_000);
      assert.equal(r.files.length, 1);
      assert.equal(r.files[0].sha256, hashBytes(convBytes));
      assert.equal(r.records.length, 24);
      const completed = JSON.parse(r.acquisitionCompleted.entryJson) as { outputs: { watchdog?: string[] } };
      assert.deepEqual(completed.outputs.watchdog, [expectedHangSetHash]);
      assert.deepEqual(await fs.readdir(path.join(libWd, 'work')), []);
    });

    // Async output-limit and async watchdog
    const capRes = await parseForeignSqliteInWorker({ db: dbBytes }, { workRoot, maxOutputBytes: 64 });
    assert.equal(capRes.ok, false);
    assert.equal(capRes.reason, 'output-limit');
    const watchdogRes = await parseForeignSqliteInWorker(
      { db: dbBytes },
      { workRoot, timeoutMs: 350, probeSql: 'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT COUNT(*) FROM c' },
    );
    assert.equal(watchdogRes.ok, false);
    assert.deepEqual([watchdogRes.reason, watchdogRes.timedOut], ['watchdog', true]);
    assert.deepEqual(await fs.readdir(workRoot), []);
  });
});

test('REQ-ING-006, REQ-ING-007, REQ-ING-009, REQ-ING-010, REQ-ING-012, REQ-ING-025, REQ-ING-026, REQ-ING-029, REQ-ING-030, REQ-PRV-015, REQ-PRV-019, REQ-STO-011: conversation-db fixture pre-condition/post-condition/undefinedBehaviour verification of sqlite-row records, protobuf nanosecond timestamps, roles, natural keys, and exact canonical-JSON uninterpreted spans', async () => {
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'conversation-db');
    assert.equal(made.length, 1);
    const cascadeId = '44a0047a-4632-5d42-944a-cfcf94e8eec3';
    const rawDb = new Uint8Array(await fs.readFile(path.join(root, ...made[0].split('/'))));
    const libDir = path.join(dir, 'lib-conv');
    await withStore(libDir, 'viewsesh.db', (store) => {
      const res = ingestDirectory(store, root, { context: CTX, libraryDir: libDir });
      assert.equal(res.files.length, 1);
      assert.deepEqual(store.rebuildSourceFile(res.files[0].fileId), rawDb);
      assert.equal(res.versions.length, 1);
      assert.equal(res.records.length, 24);
      assert.ok(res.records.every((r) => r.locatorKind === 'sqlite-row' && r.adapter === 'antigravity' && r.adapterVersion === ANTIGRAVITY_ADAPTER_VERSION));

      const kindOrder = res.records.map((r) => r.kind);
      assert.deepEqual(kindOrder.slice(0, 2), ['executor-metadata', 'executor-metadata']);
      assert.deepEqual(kindOrder.slice(2, 8), Array(6).fill('gen-metadata'));
      assert.deepEqual(kindOrder.slice(8, 22), Array(14).fill('step'));
      assert.deepEqual(kindOrder.slice(22, 24), ['trajectory-meta', 'trajectory-metadata-blob']);

      const stepRecs = res.records.filter((r) => r.kind === 'step');
      assert.equal(stepRecs.length, 14);
      assert.deepEqual(
        stepRecs.map((r) => r.naturalKey),
        Array.from({ length: 14 }, (_, i) => `${cascadeId}:${i}`),
      );
      assert.deepEqual(
        stepRecs.map((r) => r.role),
        ['user', 'assistant', 'tool', 'harness', 'assistant', 'tool', 'assistant', 'tool', 'assistant', 'user', 'harness', 'assistant', 'tool', 'assistant'],
      );
      assert.ok(stepRecs.every((r) => r.tsPrecision === 'ns' && r.tsZoneSource === 'written' && r.tsSource === 'recorded' && r.tsUtc !== null));
      assert.ok(stepRecs.some((r) => (r.tsUtc ?? '').match(/\.\d{9}Z$/) !== null && !(r.tsUtc ?? '').endsWith('000000Z')));

      const nonSteps = res.records.filter((r) => r.kind !== 'step');
      assert.ok(nonSteps.every((r) => r.role === 'harness' && r.naturalKey === null && r.tsRaw === null && r.tsPrecision === 'none'));
      const firstLoc = JSON.parse(res.records[0].locator) as { table: string; rowid: string };
      assert.deepEqual(firstLoc, { table: toHex('executor_metadata'), rowid: '0' });
    });

    const inspect = new DatabaseSync(path.join(libDir, 'viewsesh.db'), { readOnly: true });
    const row = inspect.prepare('SELECT t.identity, s.native_id FROM transcript t JOIN session s ON s.id = t.session_id').get() as
      | { identity: string; native_id: string }
      | undefined;
    inspect.close();
    assert.deepEqual(row ? { identity: row.identity, native_id: row.native_id } : null, {
      identity: `antigravity:${cascadeId}`,
      native_id: cascadeId,
    });

    // REQ-ING-029: every uninterpreted [offset, length] slices exact hex bytes from the sqlite-row canonical JSON
    const dumped = parseForeignSqliteInWorkerSync({ db: rawDb });
    assert.equal(dumped.ok, true);
    const parsedDirect = parseAntigravityArtifact({ kind: 'sqlite', dump: dumped });
    const firstRow = dumped.tables.find((t) => t.name === 'executor_metadata')!.rows[0];
    assert.equal(parsedDirect.records[0].recordSha256, hashCanonicalJson(firstRow.cells.map((c) => ({ name: toHex(c.name), t: c.t, v: c.v }))));

    let checkedSpans = 0;
    let recIdx = 0;
    for (const tbl of dumped.tables) {
      for (const r of tbl.rows) {
        const rec = parsedDirect.records[recIdx++];
        const rowJson = canonicalJson(r.cells.map((c) => ({ name: toHex(c.name), t: c.t, v: c.v })));
        for (const [offS, lenS] of rec.uninterpreted) {
          const [off, len] = [Number(offS), Number(lenS)];
          assert.ok(off > 0 && len >= 2 && off + len <= rowJson.length, `span out of bounds: ${off}+${len} > ${rowJson.length}`);
          const slice = rowJson.slice(off, off + len);
          assert.match(slice, /^[0-9a-f]+$/, `span did not index hex blob bytes: ${slice}`);
          assert.equal(slice.length % 2, 0);
          checkedSpans += 1;
        }
      }
    }
    assert.ok(checkedSpans > 0, 'expected uninterpreted protobuf spans to be verified against canonical JSON');
  });
});

test('REQ-ING-005, REQ-ING-006, REQ-ING-024, REQ-ING-025, REQ-ING-026, REQ-DED-008: missing-required-table fixture pre-condition/post-condition/undefinedBehaviour handling of 4 invalid sets and extra-table set in byte order', async () => {
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'missing-required-table');
    assert.equal(made.length, 5);
    const libDir = path.join(dir, 'lib-missing');
    await withStore(libDir, 'viewsesh.db', async (store) => {
      const res = ingestDirectory(store, root, { context: CTX, libraryDir: libDir });
      assert.equal(res.files.length, 5);
      assert.equal(res.versions.length, 1);
      assert.equal(res.observations.filter((o) => o.kind === 'no-identity').length, 4);
      assert.equal(res.records.length, 11);
      const extraRecs = res.records.filter((r) => r.kind === 'viewsesh-fixture-extra');
      assert.equal(extraRecs.length, 2);
      assert.ok(extraRecs.every((r) => r.role === 'harness' && r.tsRaw === null && r.locatorKind === 'sqlite-row'));
      assert.deepEqual(
        res.records.slice(-2).map((r) => r.kind),
        ['viewsesh-fixture-extra', 'viewsesh-fixture-extra'],
      );
      const workExists = await fs.stat(path.join(libDir, 'work')).then(
        (s) => s.isDirectory(),
        () => false,
      );
      assert.equal(workExists, true);
    });
  });
});

test('REQ-ING-004, REQ-ING-006, REQ-ING-008, REQ-ING-011, REQ-ING-012, REQ-ING-014, REQ-ING-028, REQ-ING-031, REQ-ING-033: plain-transcripts and overview-txt pre-condition/post-condition/undefinedBehaviour routing, rawNumbers precision, non-coerced types, anon identity, and path-id links', async () => {
  await withTempDir(async (dir) => {
    const plainRoot = path.join(AGY_FIX, 'plain-transcripts', 'input');
    const plainDb = path.join(dir, 'plain.db');
    await withStore(dir, 'plain.db', (store) => {
      const res = ingestDirectory(store, plainRoot, ING);
      assert.equal(res.files.length, 4);
      assert.equal(store.countSourceFiles(), 2);
      assert.equal(res.versions.length, 2);
      assert.equal(res.records.length, 28);
      assert.equal(res.relations.length, 1);
      assert.equal(res.relations[0].kind, 'divergent');
      assert.ok(res.links.some((l) => l.method === 'path-id' && l.to === 'antigravity:c5d2eb57-6ab5-54d3-8e15-a586f761b24a' && l.resolved === false));
    });
    const inspect = new DatabaseSync(plainDb, { readOnly: true });
    const tr = inspect.prepare('SELECT identity FROM transcript').all() as { identity: string }[];
    inspect.close();
    assert.equal(tr.length, 1);
    assert.match(tr[0].identity, /^antigravity:anon:[0-9a-f]{64}$/);

    const logsDir = path.join(plainRoot, 'brain/c5d2eb57-6ab5-54d3-8e15-a586f761b24a/.system_generated/logs');
    const plainParsed = parseAntigravityArtifact({ kind: 'jsonl', bytes: new Uint8Array(await fs.readFile(path.join(logsDir, 'transcript.jsonl'))) });
    const fullParsed = parseAntigravityArtifact({ kind: 'jsonl', bytes: new Uint8Array(await fs.readFile(path.join(logsDir, 'transcript_full.jsonl'))) });
    assert.equal(plainParsed.identity, fullParsed.identity);
    const plainArgs = (plainParsed.records[1].data?.tool_calls as { args: Record<string, unknown> }[] | undefined)?.[0]?.args;
    const fullArgs = (fullParsed.records[1].data?.tool_calls as { args: Record<string, unknown> }[] | undefined)?.[0]?.args;
    assert.strictEqual(plainArgs?.Overwrite, 'false');
    assert.strictEqual(fullArgs?.Overwrite, false);

    // REQ-ING-008: preserve exact source text for JSON numbers beyond 2^53
    const bigIntLine =
      '{"step_index":0,"source":"MODEL","type":"PLANNER_RESPONSE","status":"DONE","created_at":"2000-01-01T00:00:00Z","big_id":9007199254740993,"viewsesh_fixture":"viewsesh-synthetic-fixture"}\n';
    const bigParsed = parseAntigravityArtifact({ kind: 'jsonl', bytes: UTF8.encode(bigIntLine) });
    assert.equal(bigParsed.records[0]?.rawNumbers.big_id, '9007199254740993');

    const ovRoot = path.join(AGY_FIX, 'overview-txt', 'input');
    await withStore(dir, 'overview.db', (store) => {
      const res = ingestDirectory(store, ovRoot, ING);
      assert.equal(res.files.length, 1);
      assert.equal(res.versions.length, 1);
      assert.equal(res.records.length, 6);
      assert.deepEqual(
        res.records.map((r) => r.role),
        ['user', 'assistant', 'assistant', 'assistant', 'user', 'assistant'],
      );
    });
  });
});

test('REQ-ING-003, REQ-ING-007, REQ-ING-014, REQ-ING-015, REQ-ING-019, REQ-ING-035, REQ-DED-008, REQ-DED-009, REQ-STO-011: pb-preserved, sidecars, and unknown-role fixtures pre-condition/post-condition/undefinedBehaviour verification of opaque .pb preservation, identityless sidecars, unknown roles as none, and resolved path-id links', async () => {
  await withTempDir(async (dir) => {
    const { root: pbRoot, made: pbMade } = await materialize(dir, 'pb-preserved');
    assert.equal(pbMade.length, 2);
    const pbDb = path.join(dir, 'pb.db');
    await withStore(dir, 'pb.db', async (store) => {
      const res = ingestDirectory(store, pbRoot, ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [2, 2, 2]);
      assert.equal(res.observations.filter((o) => o.kind === 'preserved').length, 2);
      for (const rel of pbMade) {
        const raw = new Uint8Array(await fs.readFile(path.join(pbRoot, ...rel.split('/'))));
        const sha = hashBytes(raw);
        const f = res.files.find((x) => x.sha256 === sha)!;
        assert.deepEqual(store.rebuildSourceFile(f.fileId), raw);
        const rec = res.records.find((r) => r.recordSha256 === sha)!;
        assert.deepEqual(
          [rec.locatorKind, rec.kind, rec.role, rec.adapter, rec.adapterVersion],
          ['byte-range', 'preserved', 'none', 'antigravity', ANTIGRAVITY_ADAPTER_VERSION],
        );
        assert.deepEqual(JSON.parse(rec.locator), { start: '0', length: String(raw.byteLength) });
      }
    });
    const inspectPb = new DatabaseSync(pbDb, { readOnly: true });
    const pbTrs = inspectPb.prepare('SELECT identity FROM transcript ORDER BY identity').all() as { identity: string }[];
    inspectPb.close();
    assert.equal(pbTrs.length, 2);
    assert.ok(pbTrs.every((t) => /^preserved:[0-9a-f]{64}$/.test(t.identity)));

    const sideRoot = path.join(AGY_FIX, 'sidecars', 'input');
    await withStore(dir, 'sidecars.db', async (store) => {
      const res = ingestDirectory(store, sideRoot, ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [12, 0, 0]);
      assert.equal(res.observations.filter((o) => o.kind === 'no-identity').length, 12);
      const cursorPath = path.join(sideRoot, 'brain/7bbe83dc-d9f9-5910-97e9-7343ed2ddb52/.system_generated/messages/cursor.json');
      const cursorRaw = new Uint8Array(await fs.readFile(cursorPath));
      const cursorStored = res.files.find((f) => f.sha256 === hashBytes(cursorRaw))!;
      assert.deepEqual(store.rebuildSourceFile(cursorStored.fileId), cursorRaw);
    });

    const { root: unkRoot } = await materialize(dir, 'unknown-role');
    await withStore(dir, 'unk.db', (store) => {
      const res = ingestDirectory(store, unkRoot, ING);
      assert.equal(res.versions.length, 2);
      const dbSteps = res.records.filter((r) => r.locatorKind === 'sqlite-row' && r.kind === 'step');
      assert.deepEqual(
        dbSteps.map((r) => r.role),
        ['user', 'none', 'tool', 'assistant'],
      );
      const lineSteps = res.records.filter((r) => r.locatorKind === 'line' && r.kind === 'step');
      assert.deepEqual(
        lineSteps.map((r) => r.role),
        ['user', 'none', 'tool', 'assistant'],
      );
      assert.ok(res.links.some((l) => l.method === 'path-id' && l.to === 'antigravity:cf8d5dbc-1257-5fb7-8e0a-5ba9a4dea273' && l.resolved === true));
    });
  });
});

test('REQ-PRV-012, REQ-PRV-014, REQ-PRV-056, REQ-PRV-057, REQ-PRV-059, REQ-PRV-060, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083: hostile JSONL and SQLite/protobuf parse limits, pre-condition/post-condition/undefinedBehaviour contracts, prototype safety, duplicate keys, BOM/CRLF, and custody secret counts', async () => {
  const empty = parseAntigravityArtifact({ kind: 'jsonl', bytes: new Uint8Array() });
  assert.deepEqual([empty.records.length, empty.identity, empty.damaged], [0, null, false]);

  const good0 = mkLine({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: '2000-01-01T00:00:00Z', content: 'hi' });
  const good2 = mkLine({ step_index: 2, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2000-01-01T00:00:02Z', content: 'ok' });
  // UTF-8 BOM + CRLF handling
  const bomCrlf = parseAntigravityArtifact({ kind: 'jsonl', bytes: UTF8.encode(`\ufeff${good0.trimEnd()}\r\n${good2.trimEnd()}\r\n`) });
  assert.deepEqual([bomCrlf.records.length, bomCrlf.damaged, bomCrlf.records[0]?.role, bomCrlf.records[1]?.role], [2, false, 'user', 'assistant']);

  const bad = parseAntigravityArtifact({ kind: 'jsonl', bytes: UTF8.encode(`${good0}\n{broken\n${good2}`) });
  assert.deepEqual([bad.records.length, bad.damaged, bad.records[1]?.kind, bad.records[2]?.kind], [4, true, 'unparsed', 'unparsed']);

  const big = mkLine({
    step_index: 1,
    source: 'MODEL',
    type: 'PLANNER_RESPONSE',
    status: 'DONE',
    created_at: '2000-01-01T00:00:01Z',
    content: 'x'.repeat(2048),
  });
  const limBytes = parseAntigravityArtifact(
    { kind: 'jsonl', bytes: UTF8.encode(`${good0}${big}${good2}`) },
    { parseBytes: 512, jsonValues: 1000, nesting: 64 },
  );
  assert.deepEqual([limBytes.records.length, limBytes.damaged, limBytes.records[1]?.kind, limBytes.records[2]?.kind], [3, false, 'unparsed', 'step']);
  assert.ok(limBytes.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 2 && o.detail.reason === 'parseBytes'));

  const deep = parseAntigravityArtifact({ kind: 'jsonl', bytes: UTF8.encode(`${'{"a":'.repeat(300)}1${'}'.repeat(300)}\n`) });
  assert.deepEqual([deep.records.length, deep.records[0]?.kind, deep.damaged], [1, 'unparsed', false]);
  assert.ok(deep.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1 && o.detail.reason === 'nesting'));

  // REQ-SEC-055 + REQ-SEC-077 + REQ-PRV-074: SQLite cell byte limit and protobuf field limit leave records 'unparsed' with role 'none' and name offending column
  const protoBlobHex = '08011002180320042805'; // 5 varint fields
  const limitDump = {
    tables: [
      {
        name: 'gen_metadata',
        withoutRowid: false,
        columns: ['idx', 'data'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            cells: [
              { name: 'idx', t: 'int' as const, v: '0' },
              { name: 'data', t: 'blob' as const, v: protoBlobHex },
            ],
          },
        ],
      },
      {
        name: 'steps',
        withoutRowid: false,
        columns: ['idx', 'step_type', 'metadata', 'step_payload'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            parseLimitReason: 'parseBytes',
            parseLimitColumn: 'step_payload',
            cells: [
              { name: 'idx', t: 'int' as const, v: '0' },
              { name: 'step_payload', t: 'blob' as const, v: '0801' },
            ],
          },
          {
            rowid: '2',
            withoutRowid: false,
            cells: [
              { name: 'idx', t: 'int' as const, v: '1' },
              { name: 'step_type', t: 'int' as const, v: '2' },
              { name: 'metadata', t: 'blob' as const, v: protoBlobHex },
              { name: 'step_payload', t: 'blob' as const, v: '0801' },
            ],
          },
        ],
      },
      {
        name: 'trajectory_meta',
        withoutRowid: false,
        columns: ['cascade_id'],
        rows: [{ rowid: '1', withoutRowid: false, cells: [{ name: 'cascade_id', t: 'text' as const, v: toHex('lim-cid') }] }],
      },
    ],
  };
  const sqlLim = parseAntigravityArtifact({ kind: 'sqlite', dump: limitDump }, { parseBytes: 4096, jsonValues: 2, nesting: 64 });
  assert.deepEqual(
    [sqlLim.records[0]?.kind, sqlLim.records[0]?.role, sqlLim.records[1]?.kind, sqlLim.records[1]?.role, sqlLim.records[2]?.kind, sqlLim.records[2]?.role],
    ['unparsed', 'none', 'unparsed', 'none', 'unparsed', 'none'],
  );
  assert.ok(sqlLim.observations.some((o) => o.kind === 'parse-limit' && o.detail.column === 'gen_metadata.data'));
  assert.ok(sqlLim.observations.some((o) => o.kind === 'parse-limit' && o.detail.column === 'step_payload'));
  assert.ok(sqlLim.observations.some((o) => o.kind === 'parse-limit' && o.detail.column === 'steps.metadata'));

  const proto = parseAntigravityArtifact({
    kind: 'jsonl',
    bytes: UTF8.encode(
      '{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":"2000-01-01T00:00:00Z","__proto__":{"polluted":true},"constructor":{"bad":1},"viewsesh_fixture":"viewsesh-synthetic-fixture"}\n',
    ),
  });
  assert.equal(proto.records.length, 1);
  assert.deepEqual(
    [
      Object.getPrototypeOf(proto.records[0].data),
      Object.hasOwn(proto.records[0].data ?? {}, '__proto__'),
      Object.hasOwn(proto.records[0].data ?? {}, 'constructor'),
      ({} as { polluted?: unknown }).polluted,
    ],
    [null, true, true, undefined],
  );

  const dup = parseAntigravityArtifact({
    kind: 'jsonl',
    bytes: UTF8.encode(
      '{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","status":"DONE","created_at":"2000-01-01T00:00:00Z","k":"é","k":"b","viewsesh_fixture":"viewsesh-synthetic-fixture"}\n',
    ),
  });
  assert.equal(dup.observations.filter((o) => o.kind === 'duplicate-key').length, 1);

  const tokA = ['sk', 'ant', 'api03', 'a'.repeat(32)].join('-');
  const tokB = ['ghp', 'b'.repeat(36)].join('_');
  await withTempDir(async (dir) => {
    const secDir = path.join(dir, 'sec');
    const logs = path.join(secDir, 'brain/11111111-1111-5111-8111-111111111111/.system_generated/logs');
    await fs.mkdir(logs, { recursive: true });
    await fs.writeFile(
      path.join(logs, 'transcript.jsonl'),
      mkLine({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: '2000-01-01T00:00:00Z', content: `${tokA} ${tokB}` }),
    );
    await withStore(dir, 'sec.db', (store) => {
      const s1 = ingestDirectory(store, secDir, ING);
      assert.equal(s1.records.length, 1);
      assert.ok(s1.secretReport.length === 1 && s1.secretReport[0].total >= 2 && s1.secretReport[0].patternListVersion === SECRET_PATTERN_LIST_VERSION);
      const entry = JSON.parse(s1.acquisitionCompleted.entryJson) as {
        outputs: { secret_counts?: Record<string, { total: number; counts: Record<string, number> }> };
      };
      assert.deepEqual(entry.outputs.secret_counts?.[s1.secretReport[0].fileSha256], {
        total: s1.secretReport[0].total,
        counts: s1.secretReport[0].counts,
      });
      const blob = JSON.stringify(s1.secretReport) + s1.acquisitionCompleted.entryJson;
      assert.ok(!blob.includes(tokA) && !blob.includes(tokB));
      const s2 = ingestDirectory(store, secDir, ING);
      assert.equal(
        s2.secretReport.reduce((n, x) => n + x.total, 0),
        0,
      );
    });
  });
});
