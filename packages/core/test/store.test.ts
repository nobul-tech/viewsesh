import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { capSourceValue, GENESIS_PREV_HASH, hashBytes, hashRecordRow, splitLines, toHex } from '../src/provenance/hash.ts';
import { CURRENT_SCHEMA_VERSION, type CustodyRuntimeContext, LibraryStore, VIEWSESH_APPLICATION_ID } from '../src/store/index.ts';

const CTX: CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'a'.repeat(64),
};

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-store-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('REQ-STO-034, REQ-STO-025, REQ-SEC-065: LibraryStore.open post-condition initializes RFC-0002 v1 schema, defensive mode, PRAGMAs, and refuses foreign DB', async () => {
  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    const store = LibraryStore.open(dbPath);
    assert.equal(store.schemaVersion, CURRENT_SCHEMA_VERSION);
    assert.equal(store.connectionSecurity.trustedSchema, false);
    assert.equal(store.connectionSecurity.foreignKeys, true);
    assert.equal(store.connectionSecurity.journalMode, 'wal');
    store.close();

    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    assert.equal(Number((inspect.prepare('PRAGMA application_id').get() as { application_id: number }).application_id), VIEWSESH_APPLICATION_ID);
    assert.equal(Number((inspect.prepare('PRAGMA user_version').get() as { user_version: number }).user_version), 1);
    const tables = (
      inspect
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'record_fts_%' AND name != 'sqlite_sequence' ORDER BY name")
        .all() as { name: string }[]
    ).map((r) => r.name);
    for (const reqTable of [
      'blob',
      'blob_chunk',
      'source_file',
      'source_set',
      'source_set_member',
      'source_line',
      'acquisition',
      'reparse',
      'occurrence',
      'session',
      'transcript',
      'version',
      'parse',
      'version_relation',
      'record',
      'record_acquisition',
      'observation',
      'record_fts',
      'custody_log',
    ]) {
      assert.ok(tables.includes(reqTable), `missing RFC-0002 table: ${reqTable}`);
    }
    inspect.close();

    let defensiveBlocked = false;
    const migrated = LibraryStore.open(dbPath, {
      confirmMigration: true,
      migrationContext: CTX,
      migrations: [
        {
          version: 2,
          up: (execSql) => {
            execSql('PRAGMA writable_schema = ON');
            try {
              execSql('UPDATE sqlite_schema SET name = name WHERE 0');
            } catch {
              defensiveBlocked = true;
            }
            execSql('CREATE TABLE m2_probe(x INTEGER)');
          },
        },
      ],
    });
    assert.equal(defensiveBlocked, true, 'REQ-SEC-065: defensive mode must block sqlite_schema writes');
    migrated.close();

    const foreignPath = path.join(dir, 'foreign.db');
    const foreign = new DatabaseSync(foreignPath);
    foreign.exec('PRAGMA application_id = 0x12345678; CREATE TABLE x(id INTEGER);');
    foreign.close();
    const before = await fs.readFile(foreignPath);
    assert.throws(() => LibraryStore.open(foreignPath), /foreign|application_id/i);
    assert.deepEqual(await fs.readFile(foreignPath), before);
  });
});

test('REQ-STO-026, REQ-STO-027, REQ-STO-042, REQ-STO-044, REQ-STO-046, REQ-STO-047: LibraryStore.open post-condition and undefinedBehaviour gate migrations, leave unconfirmed/future DBs untouched', async () => {
  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    LibraryStore.open(dbPath).close();
    const migrations = [{ version: 2, up: (execSql: (s: string) => void) => execSql('CREATE TABLE v2_ext(id INTEGER PRIMARY KEY)') }];

    const unconfirmedBefore = await fs.readFile(dbPath);
    assert.throws(() => LibraryStore.open(dbPath, { migrations }), /confirm/i);
    assert.deepEqual(await fs.readFile(dbPath), unconfirmedBefore);
    const checkV1 = new DatabaseSync(dbPath, { readOnly: true });
    assert.equal(Number((checkV1.prepare('PRAGMA user_version').get() as { user_version: number }).user_version), 1);
    checkV1.close();
    assert.throws(
      () => LibraryStore.open(dbPath, { confirmMigration: true, migrationContext: CTX, migrations: [{ version: 3, up: () => undefined }] }),
      /contiguous/i,
    );

    const s2 = LibraryStore.open(dbPath, { confirmMigration: true, migrationContext: CTX, migrations });
    assert.equal(s2.schemaVersion, 2);
    const verify = s2.verifyCustodyChain();
    assert.equal(verify.ok, true);
    assert.equal(verify.count, 1);
    s2.close();

    const s2Reopen = LibraryStore.open(dbPath, { migrations });
    assert.equal(s2Reopen.schemaVersion, 2);
    s2Reopen.close();

    const raw = new DatabaseSync(dbPath);
    raw.exec('PRAGMA journal_mode = DELETE; PRAGMA user_version = 99;');
    raw.close();
    const beforeBytes = await fs.readFile(dbPath);
    assert.throws(() => LibraryStore.open(dbPath), /99.*1.*newer viewsesh|newer viewsesh.*99/i);
    assert.deepEqual(await fs.readFile(dbPath), beforeBytes);
    await assert.rejects(() => fs.stat(`${dbPath}-wal`));
  });
});

test('REQ-STO-010, REQ-STO-011, REQ-STO-015, REQ-STO-032, REQ-PRV-008: storeSourceFile post-condition and undefinedBehaviour deduplicate lines, stay order-independent, and roll back on rebuild mismatch', async () => {
  await withTempDir(async (dir) => {
    const fileA = new TextEncoder().encode('shared-line\nonly-a\r\n');
    const fileB = new TextEncoder().encode('shared-line\nonly-b\n');
    const bin = new Uint8Array([0x00, 0xff, 0x0d, 0xfe, 0x42]);

    const s1 = LibraryStore.open(path.join(dir, 'ab.db'));
    const a1 = s1.storeSourceFile({ bytes: fileA, format: 'jsonl', lineBased: true });
    const b1 = s1.storeSourceFile({ bytes: fileB, format: 'jsonl', lineBased: true });
    const a1Dup = s1.storeSourceFile({ bytes: fileA, format: 'jsonl', lineBased: true });
    assert.equal(a1.deduplicated, false);
    assert.equal(a1Dup.deduplicated, true);
    assert.equal(a1Dup.fileId, a1.fileId);
    assert.equal(s1.countBlobs(), 3); // shared-line, only-a, only-b stored once!
    assert.deepEqual(s1.rebuildSourceFile(a1.fileId), fileA);
    assert.deepEqual(s1.rebuildSourceFile(b1.fileId), fileB);

    const binRes = s1.storeSourceFile({ bytes: bin, format: 'pb', lineBased: false });
    assert.equal(s1.countBlobs(), 4);
    assert.deepEqual(s1.rebuildSourceFile(binRes.fileId), bin);

    const badInput = new TextEncoder().encode('line1\rline2\n');
    const blobsBefore = s1.countBlobs();
    const filesBefore = s1.countSourceFiles();
    assert.throws(
      () =>
        s1.storeSourceFile({
          bytes: badInput,
          format: 'jsonl',
          lineBased: true,
          splitter: (raw) => {
            const sp = splitLines(raw);
            return { bom: sp.bom, lines: sp.lines.map((l) => ({ ...l, bytes: new Uint8Array([0x78]) })) };
          },
        }),
      /rebuild.*mismatch/i,
    );
    assert.equal(s1.countBlobs(), blobsBefore);
    assert.equal(s1.countSourceFiles(), filesBefore);
    s1.close();

    const s2 = LibraryStore.open(path.join(dir, 'ba.db'));
    const b2 = s2.storeSourceFile({ bytes: fileB, format: 'jsonl', lineBased: true });
    const a2 = s2.storeSourceFile({ bytes: fileA, format: 'jsonl', lineBased: true });
    assert.equal(s2.countBlobs(), 3);
    assert.equal(s2.countSourceFiles(), 2);
    assert.deepEqual(s2.rebuildSourceFile(a2.fileId), fileA);
    assert.deepEqual(s2.rebuildSourceFile(b2.fileId), fileB);
    s2.close();
  });
});

test('REQ-PRV-015, REQ-STO-101: insertRecord post-condition persists RFC-0002 provenance for file/set versions and handles >2^53 rowids via setReadBigInts', async () => {
  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    const store = LibraryStore.open(dbPath);
    const f = store.storeSourceFile({ bytes: new TextEncoder().encode('{"a":1}\n'), format: 'jsonl', lineBased: true });
    const session = store.upsertSession('claude-code', 'sess-1');
    const verFile = store.ensureTranscriptAndVersion({ sessionId: session.id, identity: 'tr-1', fileId: f.fileId });
    const setId = store.ensureSourceSet(hashBytes(new TextEncoder().encode('set')), [{ role: 'db', fileId: f.fileId }]);
    const verSet = store.ensureTranscriptAndVersion({ sessionId: session.id, identity: 'tr-set', setId });
    assert.equal(verSet.setId, setId);

    const longKey = 'k'.repeat(70);
    const recHash = hashBytes(new TextEncoder().encode('{"a":1}'));
    const r1 = store.insertRecord({
      versionId: verFile.id,
      locatorKind: 'line',
      locator: { line: 1, offset: 0 },
      recordSha256: recHash,
      seq: 1,
      kind: 'message',
      role: 'user',
      naturalKey: longKey,
      tsRaw: '2026-12-12T00:00:00Z',
      tsUtc: '2026-12-12T00:00:00.000Z',
      tsPrecision: 's',
      tsZoneSource: 'written',
      tsSource: 'recorded',
      harnessVersion: '2.1.0',
      adapter: 'claude-code',
      adapterVersion: '0.1.0',
    });
    const r2 = store.insertRecord({
      versionId: verSet.id,
      locatorKind: 'sqlite-row',
      locator: { table: toHex('steps'), rowid: '1' },
      recordSha256: recHash,
      seq: 1,
      kind: 'message',
      role: 'assistant',
      naturalKey: 'short-key',
      tsPrecision: 'none',
      tsZoneSource: 'none',
      tsSource: 'none',
      harnessVersion: null,
      adapter: 'antigravity',
      adapterVersion: '0.1.0',
    });

    assert.equal(r1.naturalKey, capSourceValue(longKey));
    assert.equal(r1.harnessVersion, '2.1.0');
    assert.equal(r2.harnessVersion, null);
    assert.equal(
      r1.rowHash,
      hashRecordRow({
        v: 1,
        source: { file: f.sha256 },
        locator: { line: 1, offset: 0 },
        seq: 1,
        record: recHash,
        kind: 'message',
        role: 'user',
        natural_key: capSourceValue(longKey),
        ts_raw: toHex('2026-12-12T00:00:00Z'),
        ts_utc: '2026-12-12T00:00:00.000Z',
        ts_precision: 's',
        ts_zone_source: 'written',
        ts_source: 'recorded',
        harness_version: toHex('2.1.0'),
        adapter: 'claude-code',
        adapter_version: '0.1.0',
        uninterpreted: [],
      }),
    );
    const persisted = store.getRecordsByVersion(verFile.id);
    assert.equal(persisted.length, 1);
    assert.equal(persisted[0]?.id, r1.id);
    assert.equal(persisted[0]?.rowHash, r1.rowHash);
    assert.equal(persisted[0]?.harnessVersion, '2.1.0');
    assert.equal(persisted[0]?.tsZoneSource, 'written');
    assert.equal(persisted[0]?.tsPrecision, 's');
    assert.equal(persisted[0]?.naturalKey, capSourceValue(longKey));
    assert.equal(persisted[0]?.adapter, 'claude-code');
    assert.equal(persisted[0]?.adapterVersion, '0.1.0');

    // REQ-STO-101: force AUTOINCREMENT past 2^53 and prove setReadBigInts(true) succeeds on Node 24/26
    store.close();
    const bump = new DatabaseSync(dbPath);
    bump.exec("UPDATE sqlite_sequence SET seq = 9007199254740995 WHERE name = 'record'");
    bump.close();

    const reopened = LibraryStore.open(dbPath);
    const bigRec = reopened.insertRecord({
      versionId: verFile.id,
      locatorKind: 'line',
      locator: { line: 2, offset: 8 },
      recordSha256: recHash,
      seq: 2,
      kind: 'message',
      role: 'assistant',
      tsPrecision: 'none',
      tsZoneSource: 'none',
      tsSource: 'none',
      adapter: 'claude-code',
      adapterVersion: '0.1.0',
    });
    assert.equal(bigRec.id, 9007199254740996n);
    reopened.indexRecordFts(bigRec.id, 'searchable text', 'bash', 'claude-code');
    reopened.deleteRecordFts(bigRec.id);
    const afterFtsDel = reopened.insertRecord({
      versionId: verFile.id,
      locatorKind: 'line',
      locator: { line: 3, offset: 16 },
      recordSha256: recHash,
      seq: 3,
      kind: 'message',
      role: 'user',
      tsPrecision: 'none',
      tsZoneSource: 'none',
      tsSource: 'none',
      adapter: 'claude-code',
      adapterVersion: '0.1.0',
    });
    assert.equal(afterFtsDel.id, 9007199254740997n);
    reopened.close();
  });
});

test('REQ-STO-016: append-only SQLite triggers post-condition blocks UPDATE and DELETE on all 18 non-FTS tables', async () => {
  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    const store = LibraryStore.open(dbPath);
    store.storeSourceFile({ bytes: new TextEncoder().encode('hello\n'), format: 'jsonl', lineBased: true });
    store.appendCustodyEntry({ event: 'ingest-started', context: CTX, inputs: {}, outputs: {} });
    store.close();

    const raw = new DatabaseSync(dbPath);
    const triggers = (raw.prepare("SELECT name FROM sqlite_master WHERE type='trigger' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
    assert.equal(triggers.length, 36); // 18 tables x (BEFORE UPDATE + BEFORE DELETE)
    assert.throws(() => raw.exec("UPDATE blob SET codec = 'br'"), /append-only/i);
    assert.throws(() => raw.exec('DELETE FROM blob'), /append-only/i);
    assert.throws(() => raw.exec("UPDATE custody_log SET entry_hash = '0'"), /append-only/i);
    assert.throws(() => raw.exec('DELETE FROM custody_log'), /append-only/i);
    raw.close();
  });
});

test('REQ-PRV-021, REQ-PRV-084: custody_log post-condition chains from genesis, validates historical anchors, and detects tampering', async () => {
  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    const store = LibraryStore.open(dbPath);
    assert.deepEqual(store.verifyCustodyChain(), { ok: true, count: 0, headSeq: 0, headHash: GENESIS_PREV_HASH });

    const e1 = store.appendCustodyEntry({ event: 'ingest-started', context: CTX, inputs: { n: 1 }, outputs: {} });
    const e2 = store.appendCustodyEntry({ event: 'ingest-completed', context: CTX, inputs: { n: 1 }, outputs: { ok: true } });
    const e3 = store.appendCustodyEntry({ event: 'verify', context: CTX, inputs: {}, outputs: { ok: true } });

    assert.equal(JSON.parse(e1.entryJson).prev_hash, GENESIS_PREV_HASH);
    assert.equal(JSON.parse(e2.entryJson).prev_hash, e1.entryHash);
    assert.equal(store.verifyCustodyChain({ seq: 3, entryHash: e3.entryHash }).ok, true);
    assert.equal(store.verifyCustodyChain({ seq: 1, entryHash: e1.entryHash }).ok, true); // valid historical anchor!
    assert.equal(store.verifyCustodyChain({ seq: 2, entryHash: 'f'.repeat(64) }).ok, false);
    assert.equal(store.verifyCustodyChain({ seq: 9, entryHash: e3.entryHash }).ok, false);
    store.close();

    const tamper = new DatabaseSync(dbPath);
    tamper.exec('DROP TRIGGER custody_log_no_update');
    tamper.exec('UPDATE custody_log SET entry_json = \'{"tampered":true}\' WHERE seq = 2');
    tamper.close();

    const after = LibraryStore.open(dbPath);
    assert.equal(after.verifyCustodyChain().ok, false);
    after.close();
  });
});
