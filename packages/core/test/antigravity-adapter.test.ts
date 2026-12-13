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
  DEFAULT_SQLITE_WORKER_LIMITS,
  hashBytes,
  hashCanonicalJson,
  ingestDirectory,
  LibraryStore,
  parseAntigravityArtifact,
  parseForeignSqliteInWorker,
  parseForeignSqliteInWorkerSync,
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

test('REQ-SEC-059, REQ-SEC-060, REQ-SEC-084, REQ-SEC-085, REQ-SEC-086, REQ-SEC-095, REQ-PRV-006, REQ-PRV-050, REQ-PRV-051, REQ-PRV-072, REQ-PRV-073: isolated foreign-SQLite worker runs in child PID, handles types/WAL/WITHOUT ROWID, enforces quick_check, row budget, output cap, watchdog kill, and cleans up working copies', async () => {
  assert.deepEqual([DEFAULT_SQLITE_WORKER_LIMITS.timeoutMs, DEFAULT_SQLITE_WORKER_LIMITS.maxRows], [60_000, 10_000_000]);
  await withTempDir(async (dir) => {
    const workRoot = path.join(dir, 'work');
    await fs.mkdir(workRoot, { recursive: true });
    const srcDbPath = path.join(dir, 'sample.db');
    const setup = new DatabaseSync(srcDbPath);
    setup.exec(
      "PRAGMA journal_mode = DELETE; CREATE TABLE z_types (i INTEGER, r REAL, t TEXT, b BLOB, n TEXT); INSERT INTO z_types VALUES (9007199254740993, 1.5, 'hi', X'deadbeef', NULL); CREATE TABLE a_pk (k TEXT PRIMARY KEY, v INT) WITHOUT ROWID; INSERT INTO a_pk VALUES ('b', 2), ('a', 1);",
    );
    setup.close();
    const dbBytes = new Uint8Array(await fs.readFile(srcDbPath));
    const statBefore = await fs.stat(srcDbPath);

    const asyncRes = await parseForeignSqliteInWorker({ db: dbBytes }, { workRoot });
    assert.equal(asyncRes.ok, true, `expected worker ok, got ${JSON.stringify(asyncRes)}`);
    assert.notEqual(asyncRes.workerPid, process.pid);
    assert.match(asyncRes.sqliteVersion, /^\d+\.\d+\.\d+/);
    assert.deepEqual(
      asyncRes.tables.map((t) => t.name),
      ['a_pk', 'z_types'],
    );
    assert.equal(asyncRes.tables[0].withoutRowid, true);
    assert.deepEqual(
      asyncRes.tables[0].rows.map((r) => r.cells[0]?.v),
      [toHex('a'), toHex('b')],
    );
    const zCells = asyncRes.tables[1].rows[0].cells;
    assert.deepEqual(zCells, [
      { name: 'i', t: 'int', v: '9007199254740993' },
      { name: 'r', t: 'real', v: '3ff8000000000000' },
      { name: 't', t: 'text', v: toHex('hi') },
      { name: 'b', t: 'blob', v: 'deadbeef' },
      { name: 'n', t: 'null', v: null },
    ]);
    assert.deepEqual(await fs.readdir(workRoot), []);
    const statAfter = await fs.stat(srcDbPath);
    assert.equal(statAfter.mtimeMs, statBefore.mtimeMs);

    const syncRes = parseForeignSqliteInWorkerSync({ db: dbBytes }, { workRoot });
    assert.equal(syncRes.ok, true);
    assert.deepEqual(syncRes.tables, asyncRes.tables);
    assert.deepEqual(await fs.readdir(workRoot), []);

    const corrupt = new Uint8Array(dbBytes);
    corrupt.fill(0xff, 100, Math.min(corrupt.byteLength, 4000));
    const badRes = await parseForeignSqliteInWorker({ db: corrupt }, { workRoot });
    assert.equal(badRes.ok, false);
    assert.ok(badRes.reason === 'quick-check-failed' || badRes.reason === 'invalid-sqlite');
    assert.deepEqual(await fs.readdir(workRoot), []);

    const notSqlite = await parseForeignSqliteInWorker({ db: UTF8.encode('not a sqlite file') }, { workRoot });
    assert.equal(notSqlite.ok, false);
    assert.ok(notSqlite.reason === 'invalid-sqlite' || notSqlite.reason === 'quick-check-failed');

    const budgetRes = await parseForeignSqliteInWorker({ db: dbBytes }, { workRoot, maxRows: 2 });
    assert.equal(budgetRes.ok, false);
    assert.equal(budgetRes.reason, 'row-budget');

    const capRes = await parseForeignSqliteInWorker({ db: dbBytes }, { workRoot, maxOutputBytes: 64 });
    assert.equal(capRes.ok, false);
    assert.equal(capRes.reason, 'output-limit');
    assert.deepEqual(await fs.readdir(workRoot), []);

    const t0 = Date.now();
    const watchdogRes = await parseForeignSqliteInWorker(
      { db: dbBytes },
      {
        workRoot,
        timeoutMs: 400,
        probeSql: 'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT COUNT(*) FROM c',
      },
    );
    const elapsed = Date.now() - t0;
    assert.equal(watchdogRes.ok, false);
    assert.equal(watchdogRes.reason, 'watchdog');
    assert.equal(watchdogRes.timedOut, true);
    assert.ok(elapsed < 5_000, `watchdog took too long: ${elapsed}ms`);
    assert.deepEqual(await fs.readdir(workRoot), []);
  });
});

test('REQ-ING-006, REQ-ING-007, REQ-ING-009, REQ-ING-010, REQ-ING-012, REQ-ING-025, REQ-ING-026, REQ-ING-029, REQ-ING-030, REQ-PRV-015, REQ-PRV-019, REQ-STO-011: conversation-db fixture yields exact sqlite-row records, protobuf nanosecond timestamps, roles, natural keys, uninterpreted fields, and end-to-end storage', async () => {
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'conversation-db');
    assert.equal(made.length, 1);
    const cascadeId = '44a0047a-4632-5d42-944a-cfcf94e8eec3';
    const rawDb = new Uint8Array(await fs.readFile(path.join(root, ...made[0].split('/'))));
    const dbPath = path.join(dir, 'conv.db');
    await withStore(dir, 'conv.db', (store) => {
      const res = ingestDirectory(store, root, ING);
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
      assert.ok(stepRecs.some((r) => (JSON.parse(r.uninterpreted) as unknown[]).length > 0));

      const nonSteps = res.records.filter((r) => r.kind !== 'step');
      assert.ok(nonSteps.every((r) => r.role === 'harness' && r.naturalKey === null && r.tsRaw === null && r.tsPrecision === 'none'));
      const firstLoc = JSON.parse(res.records[0].locator) as { table: string; rowid: string };
      assert.deepEqual(firstLoc, { table: toHex('executor_metadata'), rowid: '0' });
    });

    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    const row = inspect.prepare('SELECT t.identity, s.native_id FROM transcript t JOIN session s ON s.id = t.session_id').get() as
      | { identity: string; native_id: string }
      | undefined;
    inspect.close();
    assert.deepEqual(row ? { identity: row.identity, native_id: row.native_id } : null, {
      identity: `antigravity:${cascadeId}`,
      native_id: cascadeId,
    });

    const dumped = parseForeignSqliteInWorkerSync({ db: rawDb });
    assert.equal(dumped.ok, true);
    const firstRow = dumped.tables.find((t) => t.name === 'executor_metadata')!.rows[0];
    const expectedHash = hashCanonicalJson(firstRow.cells.map((c) => ({ name: toHex(c.name), t: c.t, v: c.v })));
    const parsedDirect = parseAntigravityArtifact({ kind: 'sqlite', dump: dumped });
    assert.equal(parsedDirect.records[0].recordSha256, expectedHash);
  });
});

test('REQ-ING-005, REQ-ING-006, REQ-ING-024, REQ-ING-025, REQ-ING-026, REQ-DED-008: missing-required-table fixture yields zero records and no-identity for 4 invalid sets while ingesting extra-table set in byte order', async () => {
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'missing-required-table');
    assert.equal(made.length, 5);
    await withStore(dir, 'missing.db', (store) => {
      const res = ingestDirectory(store, root, ING);
      assert.equal(res.files.length, 5);
      assert.equal(res.versions.length, 1);
      const noIdObs = res.observations.filter((o) => o.kind === 'no-identity');
      assert.equal(noIdObs.length, 4);
      assert.equal(res.records.length, 11);
      const extraRecs = res.records.filter((r) => r.kind === 'viewsesh-fixture-extra');
      assert.equal(extraRecs.length, 2);
      assert.ok(extraRecs.every((r) => r.role === 'harness' && r.tsRaw === null && r.locatorKind === 'sqlite-row'));
      assert.deepEqual(
        res.records.slice(-2).map((r) => r.kind),
        ['viewsesh-fixture-extra', 'viewsesh-fixture-extra'],
      );
    });
  });
});

test('REQ-ING-004, REQ-ING-006, REQ-ING-008, REQ-ING-011, REQ-ING-012, REQ-ING-014, REQ-ING-028, REQ-ING-031, REQ-ING-033: plain-transcripts and overview-txt route to antigravity, preserve types and step_index gaps, assign anon identity, and report divergent versions and path-id links', async () => {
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

test('REQ-ING-003, REQ-ING-007, REQ-ING-014, REQ-ING-015, REQ-ING-019, REQ-ING-034, REQ-ING-035, REQ-DED-008, REQ-DED-009, REQ-STO-011: pb-preserved, sidecars, and unknown-role fixtures verify opaque .pb preservation, identityless sidecars, unknown roles as none, and resolved path-id links', async () => {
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

test('REQ-PRV-012, REQ-PRV-014, REQ-PRV-056, REQ-PRV-057, REQ-PRV-059, REQ-PRV-060, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083: hostile JSONL inputs, parse limits, prototype safety, duplicate keys, BOM/CRLF, and non-blocking secret flagging', async () => {
  const empty = parseAntigravityArtifact({ kind: 'jsonl', bytes: new Uint8Array() });
  assert.deepEqual([empty.records.length, empty.identity, empty.damaged], [0, null, false]);

  const good0 = mkLine({ step_index: 0, source: 'USER_EXPLICIT', type: 'USER_INPUT', status: 'DONE', created_at: '2000-01-01T00:00:00Z', content: 'hi' });
  const good2 = mkLine({ step_index: 2, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2000-01-01T00:00:02Z', content: 'ok' });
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
