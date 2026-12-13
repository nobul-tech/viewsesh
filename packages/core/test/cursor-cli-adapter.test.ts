import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { cases as cursorCases } from '../../../fixtures/synthetic/generators/cursor-cli.ts';
import { materializeCase } from '../../../fixtures/synthetic/generators/lib/build.ts';
import {
  CURSOR_CLI_ADAPTER_VERSION,
  CURSOR_CLI_FIELD_CATALOG,
  type CustodyRuntimeContext,
  cursorCliAdapter,
  hashBytes,
  ingestDirectory,
  ingestFile,
  LibraryStore,
  parseCursorCliArtifact,
  parseForeignSqliteInWorkerSync,
  SECRET_PATTERN_LIST_VERSION,
  toHex,
  verifyCursorBlobHash,
  verifyCursorSqliteBlobs,
} from '../src/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const CUR_FIX = path.join(ROOT, 'fixtures/synthetic/cursor-cli');
const UTF8 = new TextEncoder();
const CTX: CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'e'.repeat(64),
};
const ING = { context: CTX } as const;

const mkPlainLine = (role: string, text: string): string =>
  `${JSON.stringify({ role, message: { content: [{ type: 'text', text }], viewsesh_fixture: 'viewsesh-synthetic-fixture' } })}\n`;

function caseSpec(name: string) {
  const s = cursorCases.find((c) => c.name === name);
  assert.ok(s !== undefined, `missing synthetic case cursor-cli/${name}`);
  return s;
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-cur-'));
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
  const made = materializeCase(path.join(CUR_FIX, caseName), root, caseSpec(caseName).builtAtTest ?? []);
  return { root, made };
}

function readTranscriptIdentities(dbPath: string): { identity: string; native_id: string }[] {
  const inspect = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const rows = inspect.prepare('SELECT t.identity, s.native_id FROM transcript t JOIN session s ON s.id = t.session_id ORDER BY t.identity').all() as {
      identity: string;
      native_id: string;
    }[];
    return rows.map((r) => ({ identity: r.identity, native_id: r.native_id }));
  } finally {
    inspect.close();
  }
}

test('REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-037, REQ-ING-038, REQ-PRC-016, REQ-SEC-100, REQ-SEC-102, REQ-SEC-103, REQ-SEC-104, REQ-SEC-105, REQ-SEC-108: Cursor CLI adapter declaration, catalog, matcher, determinism, zero forbidden imports, and pre-condition/post-condition/undefinedBehaviour TSDoc contracts', async () => {
  assert.equal(cursorCliAdapter.name, 'cursor-cli');
  assert.deepEqual([cursorCliAdapter.harness, cursorCliAdapter.version, cursorCliAdapter.retention], ['cursor-cli', CURSOR_CLI_ADAPTER_VERSION, 'unknown']);
  assert.match(cursorCliAdapter.version, /^[1-9]\d*\.\d+\.\d+$|^0\.[1-9]\d*\.\d+$/);
  for (const rule of ['**/store.db', '**/session.sqlite', '**/*.jsonl']) {
    assert.ok(cursorCliAdapter.claimRules.includes(rule), `missing claim rule ${rule}`);
  }
  assert.ok(cursorCliAdapter.credentialNames.includes('unified-install-secret'));
  assert.ok(cursorCliAdapter.nativeHashes.length >= 2);
  assert.ok(CURSOR_CLI_FIELD_CATALOG.length >= 30);
  const sRoles = new Set(['text', 'tool', 'harness', 'none']);
  const rRoles = new Set(['message-text', 'tool-name', 'tool-arguments', 'command-line', 'tool-result', 'command-output', 'other']);
  assert.ok(CURSOR_CLI_FIELD_CATALOG.every((e) => sRoles.has(e.searchRole) && rRoles.has(e.renderRole) && e.tabWidth === 8));
  assert.ok(CURSOR_CLI_FIELD_CATALOG.some((e) => e.path === 'meta.0.blobEncryptionKey' && e.key === true));
  assert.ok(CURSOR_CLI_FIELD_CATALOG.some((e) => e.personal === true));
  assert.equal(cursorCliAdapter.matchJsonlLine?.({ role: 'user', message: { content: [] } }), true);
  assert.equal(cursorCliAdapter.matchJsonlLine?.({ role: 'user', message: {}, extra: 1 }), false);
  assert.equal(cursorCliAdapter.matchJsonlLine?.({ type: 'user', message: {} }), false);

  const sample = UTF8.encode(mkPlainLine('user', 'hello cursor cli'));
  const r1 = parseCursorCliArtifact({ kind: 'jsonl', bytes: sample });
  const r2 = parseCursorCliArtifact({ kind: 'jsonl', bytes: sample });
  assert.deepEqual(r1, r2);
  assert.equal(r1.records.length, 1);

  const vOther = verifyCursorBlobHash('meta', '0', UTF8.encode('abc'));
  assert.equal(vOther.status, 'not-applicable');
  const rawBlob = UTF8.encode('blob-bytes');
  assert.equal(verifyCursorBlobHash('blobs', hashBytes(rawBlob), rawBlob).status, 'verified');
  assert.equal(verifyCursorBlobHash('cursorDiskKV', `agentKv:blob:${hashBytes(rawBlob)}`, rawBlob).status, 'verified');
  assert.equal(verifyCursorBlobHash('blobs', '0'.repeat(64), rawBlob).status, 'failed');

  const adapterSrc = await fs.readFile(path.join(ROOT, 'packages/core/src/adapters/cursor-cli.ts'), 'utf8');
  const forbid =
    /from\s+['"](?:node:)?(?:fs|fs\/promises|process|child_process|worker_threads|cluster|net|tls|http|http2|https|dgram|dns|crypto|sqlite|zlib|electron)['"]/;
  assert.doesNotMatch(adapterSrc, forbid);
  assert.doesNotMatch(adapterSrc, /\b(?:createDecipheriv|privateDecrypt|createRequire|WebSocket)\b/);
  assert.doesNotMatch(adapterSrc, /\b(?:import|fetch)\s*\(/);
  assert.ok(adapterSrc.includes('@pre') && adapterSrc.includes('@post') && adapterSrc.includes('@undefinedBehaviour'));
});

test('REQ-ING-006, REQ-ING-007, REQ-ING-010, REQ-ING-011, REQ-ING-012, REQ-ING-014, REQ-ING-015, REQ-ING-017, REQ-ING-025, REQ-ING-026, REQ-ING-030, REQ-ING-034, REQ-PRV-002, REQ-PRV-006, REQ-PRV-015, REQ-PRV-019, REQ-PRV-028, REQ-PRV-050, REQ-STO-011: 1.x store-2026-05, store-2026-11, and store-2026-11-wal-only fixtures pre-condition/post-condition/undefinedBehaviour verification of sqlite-kv records, timestamps, WAL set handling, sidecar links, and blob hash checks', async () => {
  await withTempDir(async (dir) => {
    // 1. store-2026-05
    const { root: r05, made: m05 } = await materialize(dir, 'store-2026-05');
    assert.equal(m05.length, 1);
    const db05Path = path.join(r05, ...m05[0].split('/'));
    const raw05 = new Uint8Array(await fs.readFile(db05Path));
    const lib05 = path.join(dir, 'lib-05');
    await withStore(lib05, 'viewsesh.db', (store) => {
      const res = ingestDirectory(store, r05, { context: CTX, libraryDir: lib05 });
      assert.equal(res.files.length, 1);
      assert.deepEqual(store.rebuildSourceFile(res.files[0].fileId), raw05);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.length >= 18);
      assert.ok(res.records.every((r) => r.locatorKind === 'sqlite-kv' && r.adapter === 'cursor-cli' && r.adapterVersion === CURSOR_CLI_ADAPTER_VERSION));
      const kinds = new Set(res.records.map((r) => r.kind));
      for (const k of ['message', 'state', 'user-message', 'turn', 'step', 'todo', 'raw', 'meta']) assert.ok(kinds.has(k), `missing kind ${k}`);
      assert.equal(res.records.filter((r) => r.kind === 'state').length, 2);
      assert.equal(res.records.filter((r) => r.kind === 'turn').length, 3);
      assert.equal(res.records.at(-1)?.kind, 'meta');
      const tagRecs = res.records.filter((r) => r.tsSource === 'tag');
      assert.equal(tagRecs.length, 1);
      assert.deepEqual([tagRecs[0].tsPrecision, tagRecs[0].tsZoneSource], ['min', 'written']);
      assert.ok(tagRecs[0].tsUtc !== null);
      const stepRecs = res.records.filter((r) => r.kind === 'step');
      assert.ok(stepRecs.length >= 3 && stepRecs.every((r) => r.tsRaw === null && r.tsPrecision === 'none'));
      assert.ok(res.links.some((l) => l.kind === 'tool-step' && l.method === 'id' && l.resolved === true));
    });
    const ids05 = readTranscriptIdentities(path.join(lib05, 'viewsesh.db'));
    assert.equal(ids05.length, 1);
    assert.match(ids05[0].identity, /^cursor-cli:[0-9a-f-]{36}$/);

    const dump05 = parseForeignSqliteInWorkerSync({ db: raw05 });
    assert.equal(dump05.ok, true);
    const checks05 = verifyCursorSqliteBlobs(dump05);
    assert.ok(checks05.length >= 17 && checks05.every((c) => c.status === 'verified'));

    // 2. store-2026-11 (ms timestamps, UTC-5 <timestamp> tag, sidecars meta.json & prompt_history.json)
    const { root: r11 } = await materialize(dir, 'store-2026-11');
    const lib11 = path.join(dir, 'lib-11');
    let count11 = 0;
    await withStore(lib11, 'viewsesh.db', (store) => {
      const res = ingestDirectory(store, r11, { context: CTX, libraryDir: lib11 });
      assert.equal(res.files.length, 3);
      assert.equal(res.versions.length, 1);
      count11 = res.records.length;
      const um = res.records.find((r) => r.kind === 'user-message');
      assert.ok(um && um.tsPrecision === 'ms' && um.tsZoneSource === 'written' && um.tsSource === 'recorded' && um.tsUtc !== null);
      const steps = res.records.filter((r) => r.kind === 'step');
      assert.ok(steps.length === 3 && steps.every((s) => s.tsPrecision === 'ms' && s.tsZoneSource === 'written' && s.tsUtc !== null));
      const tagRec = res.records.find((r) => r.tsSource === 'tag');
      assert.ok(tagRec?.tsRaw?.includes('UTC-5') && tagRec.tsUtc?.startsWith('2000-01-01T00:01:00'));
      assert.equal(res.observations.filter((o) => o.kind === 'no-identity').length, 2);
      const scLinks = res.links.filter((l) => l.method === 'sidecar-id' && l.resolved === true && typeof l.sidecarSha256 === 'string');
      assert.equal(scLinks.length, 2);
    });

    // 3. store-2026-11-wal-only (full WAL source set vs store.db alone)
    const { root: rWal, made: mWal } = await materialize(dir, 'store-2026-11-wal-only');
    assert.ok(mWal.some((m) => m.endsWith('store.db-wal')) && mWal.some((m) => m.endsWith('store.db-shm')));
    const libWal = path.join(dir, 'lib-wal');
    await withStore(libWal, 'viewsesh.db', (store) => {
      const res = ingestDirectory(store, rWal, { context: CTX, libraryDir: libWal });
      assert.equal(res.versions.length, 1);
      assert.equal(res.records.length, count11);
      assert.ok(res.records.some((r) => r.kind === 'user-message' && r.tsPrecision === 'ms'));
    });
    const loneDb = path.join(rWal, ...mWal.find((m) => m.endsWith('/store.db'))!.split('/'));
    const libAlone = path.join(dir, 'lib-wal-alone');
    await withStore(libAlone, 'viewsesh.db', (store) => {
      const res = ingestFile(store, loneDb, { context: CTX, libraryDir: libAlone });
      assert.deepEqual([res.versions.length, res.records.length], [0, 0]);
      assert.ok(res.observations.some((o) => o.kind === 'no-identity'));
    });
  });
});

test('REQ-ING-005, REQ-ING-006, REQ-ING-007, REQ-ING-010, REQ-ING-012, REQ-ING-014, REQ-ING-015, REQ-ING-017, REQ-ING-025, REQ-ING-026, REQ-ING-030, REQ-ING-031, REQ-ING-034: 2.x session-2x fixture pre-condition/post-condition/undefinedBehaviour verification of ItemTable/cursorDiskKV byte order, microsecond timestamps, uninterpreted fields 52 and 1000, sidecars, and path-id link', async () => {
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'session-2x');
    const sqliteRel = made.find((m) => m.endsWith('session.sqlite'))!;
    const rawDb = new Uint8Array(await fs.readFile(path.join(root, ...sqliteRel.split('/'))));
    const libDir = path.join(dir, 'lib-2x');
    await withStore(libDir, 'viewsesh.db', (store) => {
      const res = ingestDirectory(store, root, { context: CTX, libraryDir: libDir });
      assert.equal(res.versions.length, 2);
      const sqlRecs = res.records.filter((r) => r.locatorKind === 'sqlite-kv');
      const lineRecs = res.records.filter((r) => r.locatorKind === 'line');
      assert.ok(sqlRecs.length >= 20 && lineRecs.length >= 4);
      // ItemTable sorts before cursorDiskKV in UTF-8 byte order ('I' < 'c')
      const itemCount = sqlRecs.filter((r) => r.kind === 'item').length;
      assert.equal(itemCount, 5);
      assert.ok(sqlRecs.slice(0, itemCount).every((r) => r.kind === 'item' && r.role === 'harness'));
      const manifestRec = sqlRecs.find((r) => r.kind === 'item' && r.tsUtc !== null);
      assert.ok(manifestRec && manifestRec.tsPrecision === 'ms' && manifestRec.tsZoneSource === 'written');

      const um = sqlRecs.find((r) => r.kind === 'user-message');
      assert.ok(um && um.tsPrecision === 'µs' && um.tsZoneSource === 'written' && um.tsSource === 'recorded' && um.tsUtc !== null);
      const steps = sqlRecs.filter((r) => r.kind === 'step');
      assert.ok(steps.length === 4 && steps.every((s) => s.tsPrecision === 'µs' && s.tsZoneSource === 'written' && s.tsUtc !== null));

      // Root field 52 and turn field 1000 stay uninterpreted
      const stateRec = sqlRecs.find((r) => r.kind === 'state');
      const turnRec = sqlRecs.find((r) => r.kind === 'turn');
      assert.ok(stateRec && JSON.parse(stateRec.uninterpreted).length > 0);
      assert.ok(turnRec && JSON.parse(turnRec.uninterpreted).length > 0);

      // Tool calls link by id, sidecars link by sidecar-id, plain transcript links by path-id (resolved)
      assert.ok(res.links.filter((l) => l.kind === 'tool-step' && l.method === 'id' && l.resolved === true).length >= 2);
      assert.equal(res.links.filter((l) => l.method === 'sidecar-id' && l.resolved === true && typeof l.sidecarSha256 === 'string').length, 2);
      assert.ok(res.links.some((l) => l.kind === 'store' && l.method === 'path-id' && l.resolved === true && l.to.startsWith('cursor-cli:')));
    });

    const dump2x = parseForeignSqliteInWorkerSync({ db: rawDb });
    assert.equal(dump2x.ok, true);
    const checks = verifyCursorSqliteBlobs(dump2x);
    assert.ok(checks.length >= 15 && checks.every((c) => c.status === 'verified'));
  });
});

test('REQ-ING-003, REQ-ING-006, REQ-ING-007, REQ-ING-011, REQ-ING-014, REQ-ING-017, REQ-ING-033, REQ-PRV-028, REQ-PRV-054: 7141-2 section 7 matrix (compacted-chat, rejected-shell-call, edit, image, duplicate-blob, meta-json-without-store, corrupt-blob, missing-blob) pre-condition/post-condition/undefinedBehaviour verification', async () => {
  await withTempDir(async (dir) => {
    // 1. compacted-chat
    const { root: rComp } = await materialize(dir, 'compacted-chat');
    await withStore(dir, 'comp.db', (store) => {
      const res = ingestDirectory(store, rComp, ING);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.filter((r) => r.kind === 'state').length >= 5);
      assert.ok(res.records.filter((r) => r.kind === 'message').length >= 12);
      assert.ok(res.records.filter((r) => r.kind === 'raw').length >= 2);
    });

    // 2. rejected-shell-call
    const { root: rRej } = await materialize(dir, 'rejected-shell-call');
    await withStore(dir, 'rej.db', (store) => {
      const res = ingestDirectory(store, rRej, ING);
      assert.equal(res.versions.length, 1);
      assert.ok(res.links.some((l) => l.kind === 'tool-step' && l.method === 'id' && l.resolved === true));
    });

    // 3. edit (position link + raw text snapshot)
    const { root: rEdit } = await materialize(dir, 'edit');
    await withStore(dir, 'edit.db', (store) => {
      const res = ingestDirectory(store, rEdit, ING);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.some((r) => r.kind === 'raw' && r.role === 'harness'));
      assert.ok(res.links.some((l) => l.kind === 'tool-step' && l.method === 'position' && l.resolved === true));
    });

    // 4. image (raw JPEG blob)
    const { root: rImg } = await materialize(dir, 'image');
    await withStore(dir, 'img.db', (store) => {
      const res = ingestDirectory(store, rImg, ING);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.some((r) => r.kind === 'raw' && r.role === 'harness'));
    });

    // 5. duplicate-blob (one row -> one record, referenced twice)
    const { root: rDup, made: mDup } = await materialize(dir, 'duplicate-blob');
    const dupBytes = new Uint8Array(await fs.readFile(path.join(rDup, ...mDup[0].split('/'))));
    const dupDump = parseForeignSqliteInWorkerSync({ db: dupBytes });
    assert.equal(dupDump.ok, true);
    const totalRowsDup = dupDump.tables.reduce((n, t) => n + t.rows.length, 0);
    await withStore(dir, 'dup.db', (store) => {
      const res = ingestDirectory(store, rDup, ING);
      assert.equal(res.versions.length, 1);
      assert.equal(res.records.length, totalRowsDup);
    });

    // 6. meta-json-without-store (unclaimed, not opened)
    const { root: rMetaOnly } = await materialize(dir, 'meta-json-without-store');
    await withStore(dir, 'meta-only.db', (store) => {
      const res = ingestDirectory(store, rMetaOnly, ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [0, 0, 0]);
      assert.ok(res.occurrences.some((o) => o.relPath.endsWith('meta.json') && o.outcome === 'not claimed' && o.fileId === null));
    });

    // 7. corrupt-blob (parsed as usual, verifyCursorSqliteBlobs reports 1 failed and rest verified)
    const { root: rCor, made: mCor } = await materialize(dir, 'corrupt-blob');
    const corBytes = new Uint8Array(await fs.readFile(path.join(rCor, ...mCor[0].split('/'))));
    const corDump = parseForeignSqliteInWorkerSync({ db: corBytes });
    assert.equal(corDump.ok, true);
    const corChecks = verifyCursorSqliteBlobs(corDump);
    assert.equal(corChecks.filter((c) => c.status === 'failed').length, 1);
    assert.ok(corChecks.filter((c) => c.status === 'verified').length >= 10);
    await withStore(dir, 'cor.db', (store) => {
      const res = ingestDirectory(store, rCor, ING);
      assert.equal(res.versions.length, 1);
      assert.equal(
        res.records.length,
        corDump.tables.reduce((n, t) => n + t.rows.length, 0),
      );
    });

    // 8. missing-blob (unresolved blob-ref derived link, ingest succeeds)
    const { root: rMiss } = await materialize(dir, 'missing-blob');
    await withStore(dir, 'miss.db', (store) => {
      const res = ingestDirectory(store, rMiss, ING);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.length >= 10);
      assert.ok(res.links.some((l) => l.kind === 'blob-ref' && l.method === 'id' && l.resolved === false));
    });
  });
});

test('REQ-ING-005, REQ-ING-006, REQ-ING-007, REQ-ING-009, REQ-ING-024, REQ-ING-025, REQ-ING-026, REQ-ING-027, REQ-ING-029, REQ-DED-008, REQ-SEC-102, REQ-SEC-109: missing-required-table, extra-table, unknown-fields, protobuf-shapes, and meta-encryption-key fixtures pre-condition/post-condition/undefinedBehaviour verification', async () => {
  await withTempDir(async (dir) => {
    // 1. missing-required-table (6 invalid sets -> 0 records, 6 no-identity observations)
    const { root: rMissTbl } = await materialize(dir, 'missing-required-table');
    await withStore(dir, 'miss-tbl.db', (store) => {
      const res = ingestDirectory(store, rMissTbl, ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [6, 0, 0]);
      assert.equal(res.observations.filter((o) => o.kind === 'no-identity').length, 6);
    });

    // 2. extra-table (table byte order: blobs, fixture_extra, fixture_extra_norowid, meta; WITHOUT ROWID in PK order)
    const { root: rExtra, made: mExtra } = await materialize(dir, 'extra-table');
    const extraBytes = new Uint8Array(await fs.readFile(path.join(rExtra, ...mExtra[0].split('/'))));
    const extraDump = parseForeignSqliteInWorkerSync({ db: extraBytes });
    assert.equal(extraDump.ok, true);
    const extraParsed = parseCursorCliArtifact({ kind: 'sqlite', dump: extraDump });
    assert.equal(extraParsed.records.filter((r) => r.locatorKind === 'sqlite-row').length, 5);
    const tableOrder = [...new Set(extraParsed.records.map((r) => Buffer.from(String(r.locator?.table ?? ''), 'hex').toString('utf8')))];
    assert.deepEqual(tableOrder, ['blobs', 'fixture_extra', 'fixture_extra_norowid', 'meta']);
    const noRowidRecs = extraParsed.records.filter((r) => r.locator?.table === toHex('fixture_extra_norowid'));
    assert.equal(noRowidRecs.length, 3);
    assert.ok(noRowidRecs.every((r) => r.locatorKind === 'sqlite-row' && r.kind === 'unknown' && r.role === 'none' && r.uninterpreted.length > 0));
    const noRowidKeys = extraDump.tables
      .find((t) => t.name === 'fixture_extra_norowid')!
      .rows.map((r) => Buffer.from(r.cells[0].v ?? '', 'hex').toString('utf8'));
    assert.deepEqual(noRowidKeys, ['amet', 'labore', 'tempor']);

    // 3. unknown-fields (root 9001/9002, UserMessage 9003, JSON fixtureUnknownKey, meta fixtureUnknownMetaKey, unknown-type blob -> raw)
    const { root: rUnk, made: mUnk } = await materialize(dir, 'unknown-fields');
    const unkDump = parseForeignSqliteInWorkerSync({ db: new Uint8Array(await fs.readFile(path.join(rUnk, ...mUnk[0].split('/')))) });
    assert.equal(unkDump.ok, true);
    const unkParsed = parseCursorCliArtifact({ kind: 'sqlite', dump: unkDump });
    const stateRec = unkParsed.records.findLast((r) => r.kind === 'state')!;
    assert.ok(stateRec.uninterpretedPaths.includes('state.9001') && stateRec.uninterpretedPaths.includes('state.9002'));
    const umRec = unkParsed.records.find((r) => r.kind === 'user-message')!;
    assert.ok(umRec.uninterpretedPaths.includes('user_message.9003'));
    const msgWithUnk = unkParsed.records.find((r) => r.kind === 'message' && r.uninterpretedPaths.includes('fixtureUnknownKey'));
    assert.ok(msgWithUnk !== undefined && msgWithUnk.uninterpreted.length >= 1);
    const metaRec = unkParsed.records.find((r) => r.kind === 'meta')!;
    assert.ok(metaRec.uninterpretedPaths.includes('meta.0.fixtureUnknownMetaKey') && metaRec.uninterpreted.length >= 1);
    const rawBlobRec = unkParsed.records.find((r) => r.kind === 'raw' && r.role === 'harness' && r.uninterpreted.length >= 2);
    assert.ok(rawBlobRec !== undefined);

    // 4. protobuf-shapes (UserMessage.text stays string, field 1099 & ThinkingMessage 77 uninterpreted, truncated step reported)
    const { root: rPb, made: mPb } = await materialize(dir, 'protobuf-shapes');
    const pbDump = parseForeignSqliteInWorkerSync({ db: new Uint8Array(await fs.readFile(path.join(rPb, ...mPb[0].split('/')))) });
    assert.equal(pbDump.ok, true);
    const pbParsed = parseCursorCliArtifact({ kind: 'sqlite', dump: pbDump });
    const pbUm = pbParsed.records.find((r) => r.kind === 'user-message')!;
    assert.equal(typeof pbUm.data?.text, 'string');
    assert.ok(String(pbUm.data?.text).startsWith('J '));
    assert.ok(pbUm.uninterpretedPaths.includes('user_message.1099'));
    const pbThink = pbParsed.records.find((r) => r.kind === 'step' && r.uninterpretedPaths.includes('step.thinking_message.77'));
    assert.ok(pbThink !== undefined && pbThink.uninterpreted.length >= 1);
    const pbTrunc = pbParsed.records.find((r) => r.uninterpretedPaths.includes('step.truncated'));
    assert.ok(pbTrunc !== undefined && pbTrunc.uninterpreted.length >= 1 && pbParsed.damaged === true);

    // 5. meta-encryption-key (blobEncryptionKey counted under field ID, value never leaked)
    const { root: rKey } = await materialize(dir, 'meta-encryption-key');
    const synthKey = 'deadbeef'.repeat(8);
    await withStore(dir, 'key.db', (store) => {
      const res = ingestDirectory(store, rKey, ING);
      assert.equal(res.versions.length, 1);
      assert.equal(res.secretReport.length, 1);
      assert.equal(res.secretReport[0].counts['meta.0.blobEncryptionKey'], 1);
      const serialized = JSON.stringify(res.secretReport) + res.acquisitionCompleted.entryJson;
      assert.ok(!serialized.includes(synthKey), 'blobEncryptionKey value must never be printed in secret report or custody log');
    });
  });
});

test('REQ-ING-004, REQ-ING-007, REQ-ING-008, REQ-ING-012, REQ-ING-014, REQ-ING-028, REQ-ING-031, REQ-ING-033: plain-transcript, plain-transcript-beside-store, and unknown-role fixtures plus JSON number precision and non-coercion pre-condition/post-condition/undefinedBehaviour verification', async () => {
  await withTempDir(async (dir) => {
    // 1. plain-transcript (alone)
    const { root: rPlain } = await materialize(dir, 'plain-transcript');
    await withStore(dir, 'plain.db', (store) => {
      const res = ingestDirectory(store, rPlain, ING);
      assert.equal(res.files.length, 1);
      assert.equal(res.versions.length, 1);
      assert.ok(res.records.length >= 5);
      assert.ok(res.records.every((r) => r.kind === 'message' && r.tsRaw === null && r.tsPrecision === 'none'));
      assert.ok(res.records.some((r) => r.role === 'user') && res.records.some((r) => r.role === 'assistant'));
      assert.ok(res.links.every((l) => l.resolved === false));
    });
    const plainIds = readTranscriptIdentities(path.join(dir, 'plain.db'));
    assert.equal(plainIds.length, 1);
    assert.match(plainIds[0].identity, /^cursor-cli:anon:[0-9a-f]{64}$/);

    // 2. plain-transcript-beside-store (path-id link resolves to store)
    const { root: rBeside } = await materialize(dir, 'plain-transcript-beside-store');
    await withStore(dir, 'beside.db', (store) => {
      const res = ingestDirectory(store, rBeside, ING);
      assert.equal(res.versions.length, 2);
      assert.ok(res.links.some((l) => l.kind === 'store' && l.method === 'path-id' && l.resolved === true && l.to.startsWith('cursor-cli:')));
    });

    // 3. unknown-role (store JSON "observer" -> role none; plain transcript "developer" -> role none)
    const { root: rUnkRole } = await materialize(dir, 'unknown-role');
    await withStore(dir, 'unk-role.db', (store) => {
      const res = ingestDirectory(store, rUnkRole, ING);
      assert.equal(res.versions.length, 2);
      const kvMsgs = res.records.filter((r) => r.locatorKind === 'sqlite-kv' && r.kind === 'message');
      assert.ok(
        kvMsgs.some((r) => r.role === 'none'),
        'expected store.db message with role observer to map to role none',
      );
      const lineMsgs = res.records.filter((r) => r.locatorKind === 'line' && r.kind === 'message');
      assert.equal(lineMsgs.at(-1)?.role, 'none');
    });

    // 4. REQ-ING-008 + REQ-ING-028: rawNumbers precision > 2^53 and non-coerced string types
    const numLine =
      '{"role":"user","message":{"content":[{"type":"text","text":"ok"}],"big":9007199254740993,"flag":"true","numStr":"1","viewsesh_fixture":"viewsesh-synthetic-fixture"}}\n';
    const parsedNum = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(numLine) });
    assert.equal(parsedNum.records[0]?.rawNumbers['message.big'], '9007199254740993');
    const msgObj = parsedNum.records[0]?.data?.message as Record<string, unknown> | undefined;
    assert.strictEqual(msgObj?.flag, 'true');
    assert.strictEqual(msgObj?.numStr, '1');
  });
});

test('REQ-PRV-012, REQ-PRV-014, REQ-PRV-056, REQ-PRV-057, REQ-PRV-059, REQ-PRV-060, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083: hostile JSONL and SQLite/protobuf parse limits, pre-condition/post-condition/undefinedBehaviour contracts, prototype safety, duplicate keys, BOM/CRLF, and custody secret counts', async () => {
  const empty = parseCursorCliArtifact({ kind: 'jsonl', bytes: new Uint8Array() });
  assert.deepEqual([empty.records.length, empty.identity, empty.damaged], [0, null, false]);

  const g0 = mkPlainLine('user', 'first');
  const g1 = mkPlainLine('assistant', 'second');
  const bomCrlf = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(`\ufeff${g0.trimEnd()}\r\n${g1.trimEnd()}\r\n`) });
  assert.deepEqual([bomCrlf.records.length, bomCrlf.damaged, bomCrlf.records[0]?.role, bomCrlf.records[1]?.role], [2, false, 'user', 'assistant']);

  const bad = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(`${g0}\n{broken\n${g1}`) });
  assert.deepEqual([bad.records.length, bad.damaged, bad.records[1]?.kind, bad.records[2]?.kind], [4, true, 'unparsed', 'unparsed']);

  const big = mkPlainLine('assistant', 'x'.repeat(2048));
  const limBytes = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(`${g0}${big}${g1}`) }, { parseBytes: 512, jsonValues: 1000, nesting: 64 });
  assert.deepEqual([limBytes.records.length, limBytes.damaged, limBytes.records[1]?.kind, limBytes.records[2]?.kind], [3, false, 'unparsed', 'message']);
  assert.ok(limBytes.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 2 && o.detail.reason === 'parseBytes'));

  const deep = parseCursorCliArtifact({
    kind: 'jsonl',
    bytes: UTF8.encode(`${'{"role":"user","message":'.repeat(1)}${'{"a":'.repeat(270)}1${'}'.repeat(271)}\n`),
  });
  assert.deepEqual([deep.records.length, deep.records[0]?.kind, deep.damaged], [1, 'unparsed', false]);
  assert.ok(deep.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1 && o.detail.reason === 'nesting'));

  // Hostile SQLite cell byte limit & protobuf field count limit
  const metaHex = toHex(
    JSON.stringify({ agentId: 'hostile-agent-1', latestRootBlobId: '0'.repeat(64), name: 't', mode: 'default', isRunEverything: false, createdAt: 1000 }),
  );
  const proto12Hex = '080110021803200428053006380740084809500a580b600c';
  const limDump = {
    tables: [
      {
        name: 'blobs',
        withoutRowid: false,
        columns: ['id', 'data'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            parseLimitReason: 'parseBytes',
            parseLimitColumn: 'data',
            cells: [
              { name: 'id', t: 'text' as const, v: toHex('a'.repeat(64)) },
              { name: 'data', t: 'blob' as const, v: '0801' },
            ],
          },
          {
            rowid: '2',
            withoutRowid: false,
            cells: [
              { name: 'id', t: 'text' as const, v: toHex('b'.repeat(64)) },
              { name: 'data', t: 'blob' as const, v: proto12Hex },
            ],
          },
        ],
      },
      {
        name: 'meta',
        withoutRowid: false,
        columns: ['key', 'value'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            cells: [
              { name: 'key', t: 'text' as const, v: toHex('0') },
              { name: 'value', t: 'text' as const, v: toHex(metaHex) },
            ],
          },
        ],
      },
    ],
  };
  const sqlLim = parseCursorCliArtifact({ kind: 'sqlite', dump: limDump }, { parseBytes: 4096, jsonValues: 10, nesting: 64 });
  assert.deepEqual(
    [sqlLim.records[0]?.kind, sqlLim.records[0]?.role, sqlLim.records[1]?.kind, sqlLim.records[1]?.role],
    ['unparsed', 'none', 'unparsed', 'none'],
  );
  assert.ok(sqlLim.observations.some((o) => o.kind === 'parse-limit' && o.detail.column === 'data'));
  assert.ok(sqlLim.observations.some((o) => o.kind === 'parse-limit' && o.detail.reason === 'jsonValues'));

  // Null-prototype & duplicate keys
  const protoLine =
    '{"role":"user","message":{"__proto__":{"polluted":true},"constructor":{"bad":1},"k":"a","k":"b","viewsesh_fixture":"viewsesh-synthetic-fixture"}}\n';
  const protoRes = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(protoLine) });
  const pMsg = protoRes.records[0]?.data?.message as Record<string, unknown> | undefined;
  assert.deepEqual(
    [
      Object.getPrototypeOf(protoRes.records[0]?.data),
      Object.getPrototypeOf(pMsg),
      Object.hasOwn(pMsg ?? {}, '__proto__'),
      ({} as { polluted?: unknown }).polluted,
    ],
    [null, null, true, undefined],
  );
  assert.equal(protoRes.observations.filter((o) => o.kind === 'duplicate-key').length, 1);

  // Non-blocking secret counts in custody log without leaking values
  const tokA = ['sk', 'ant', 'api03', 'c'.repeat(32)].join('-');
  const tokB = ['ghp', 'd'.repeat(36)].join('_');
  await withTempDir(async (dir) => {
    const secDir = path.join(dir, 'sec');
    const trDir = path.join(secDir, 'projects/synthetic-viewsesh-fixture/agent-transcripts/22222222-2222-5222-8222-222222222222');
    await fs.mkdir(trDir, { recursive: true });
    await fs.writeFile(path.join(trDir, '22222222-2222-5222-8222-222222222222.jsonl'), mkPlainLine('user', `${tokA} ${tokB}`));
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

test('REQ-ING-007, REQ-ING-014, REQ-PRV-074, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082: review hardening pre-condition/post-condition/undefinedBehaviour contracts for user-only tag timestamps, extra-table sqlite-row parse limits, nested protobuf field limits, identity-row size guard, null-prototype truncated steps, subagents path-id links, and constructor own-property preservation', async () => {
  const metaJson = JSON.stringify({
    agentId: 'hardening-agent-1',
    latestRootBlobId: '0'.repeat(64),
    name: 't',
    mode: 'default',
    isRunEverything: false,
    createdAt: 1000,
  });
  const metaHex = toHex(metaJson);
  const asstWithTag = JSON.stringify({
    role: 'assistant',
    content: [{ type: 'text', text: '<timestamp>Saturday, January 1, 2000, 12:01 AM (UTC+0)</timestamp> quoted' }],
    viewsesh_fixture: 'viewsesh-synthetic-fixture',
  });
  // Outer field 1 (len-delimited) wrapping 12 varint fields (24 bytes = 0x18) -> nested jsonValues limit > 10
  const nestedProto12Hex = '0a18080110021803200428053006380740084809500a580b600c';
  const dump = {
    tables: [
      {
        name: 'blobs',
        withoutRowid: false,
        columns: ['id', 'data'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            cells: [
              { name: 'id', t: 'text' as const, v: toHex('1'.repeat(64)) },
              { name: 'data', t: 'blob' as const, v: toHex(asstWithTag) },
            ],
          },
          {
            rowid: '2',
            withoutRowid: false,
            cells: [
              { name: 'id', t: 'text' as const, v: toHex('2'.repeat(64)) },
              { name: 'data', t: 'blob' as const, v: nestedProto12Hex },
            ],
          },
        ],
      },
      {
        name: 'extra_unknown',
        withoutRowid: false,
        columns: ['k', 'v'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            parseLimitReason: 'parseBytes',
            parseLimitColumn: 'v',
            cells: [
              { name: 'k', t: 'text' as const, v: toHex('r1') },
              { name: 'v', t: 'text' as const, v: toHex('short') },
            ],
          },
          {
            rowid: '2',
            withoutRowid: false,
            cells: [
              { name: 'k', t: 'text' as const, v: toHex('r2') },
              { name: 'v', t: 'text' as const, v: toHex('z'.repeat(600)) },
            ],
          },
        ],
      },
      {
        name: 'meta',
        withoutRowid: false,
        columns: ['key', 'value'],
        rows: [
          {
            rowid: '1',
            withoutRowid: false,
            cells: [
              { name: 'key', t: 'text' as const, v: toHex('0') },
              { name: 'value', t: 'text' as const, v: toHex(metaHex) },
            ],
          },
        ],
      },
    ],
  };
  const res = parseCursorCliArtifact({ kind: 'sqlite', dump }, { parseBytes: 512, jsonValues: 10, nesting: 64 });
  const asstRec = res.records[0];
  assert.deepEqual([asstRec?.kind, asstRec?.role, asstRec?.tsRaw, asstRec?.tsSource], ['message', 'assistant', null, 'none']);
  const nestedRec = res.records[1];
  assert.deepEqual([nestedRec?.kind, nestedRec?.role], ['unparsed', 'none']);
  assert.ok(res.observations.some((o) => o.kind === 'parse-limit' && o.detail.reason === 'jsonValues'));
  const [ex1, ex2] = [res.records[2], res.records[3]];
  assert.deepEqual(
    [ex1?.kind, ex1?.role, ex1?.locatorKind, ex2?.kind, ex2?.role, ex2?.locatorKind],
    ['unparsed', 'none', 'sqlite-row', 'unparsed', 'none', 'sqlite-row'],
  );
  assert.equal(res.observations.filter((o) => o.kind === 'parse-limit' && o.detail.table === 'extra_unknown').length, 2);

  // Identity row exceeding parseBytes yields no-identity without decoding
  const idLim = parseCursorCliArtifact({ kind: 'sqlite', dump }, { parseBytes: 32, jsonValues: 100, nesting: 64 });
  assert.deepEqual([idLim.identity, idLim.records.length], [null, 0]);
  assert.ok(idLim.observations.some((o) => o.kind === 'no-identity' && o.detail.reason === 'parse-limit'));

  // REQ-SEC-058: truncated protobuf step data uses null prototype
  await withTempDir(async (dir) => {
    const { root, made } = await materialize(dir, 'protobuf-shapes');
    const pbDump = parseForeignSqliteInWorkerSync({ db: new Uint8Array(await fs.readFile(path.join(root, ...made[0].split('/')))) });
    assert.equal(pbDump.ok, true);
    const pbParsed = parseCursorCliArtifact({ kind: 'sqlite', dump: pbDump });
    const pbTrunc = pbParsed.records.find((r) => r.uninterpretedPaths.includes('step.truncated'));
    assert.ok(pbTrunc?.data !== null && pbTrunc?.data !== undefined);
    assert.equal(Object.getPrototypeOf(pbTrunc.data), null);
  });

  // REQ-ING-014: subagents/<subId>.jsonl path-id link (nested under agent-transcripts and standalone)
  const subBytes = UTF8.encode(mkPlainLine('user', 'subagent turn'));
  const nestedSub = parseCursorCliArtifact({
    kind: 'jsonl',
    bytes: subBytes,
    relPath: 'projects/p/agent-transcripts/parent-111/subagents/sub-222.jsonl',
  });
  assert.ok(nestedSub.links.some((l) => l.method === 'path-id' && l.to === 'cursor-cli:parent-111'));
  assert.ok(nestedSub.links.some((l) => l.method === 'path-id' && l.to === 'cursor-cli:sub-222'));
  const loneSub = parseCursorCliArtifact({ kind: 'jsonl', bytes: subBytes, relPath: 'subagents/sub-333.jsonl' });
  assert.ok(loneSub.links.some((l) => l.method === 'path-id' && l.to === 'cursor-cli:sub-333'));

  // REQ-SEC-082: constructor preserved as own data property
  const ctorLine = '{"role":"user","message":{"constructor":{"bad":1},"viewsesh_fixture":"viewsesh-synthetic-fixture"}}\n';
  const ctorRes = parseCursorCliArtifact({ kind: 'jsonl', bytes: UTF8.encode(ctorLine) });
  const cMsg = ctorRes.records[0]?.data?.message as Record<string, unknown> | undefined;
  assert.equal(Object.hasOwn(cMsg ?? {}, 'constructor'), true);
  assert.deepEqual(cMsg?.constructor, Object.assign(Object.create(null), { bad: 1 }));
});
