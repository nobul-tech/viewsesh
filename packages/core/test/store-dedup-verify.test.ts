import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import * as Core from '../src/index.ts';

const CTX: Core.CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'c'.repeat(64),
};

const EXPECTED_SCOPE_STATEMENT =
  'viewsesh attests that these bytes match the hashes it recorded at ingest. ' +
  'That shows no change since ingest only when checked against a copy of those hashes kept outside the library. ' +
  'It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data.';

interface AcquisitionRowLike {
  readonly id: bigint;
  readonly started: string;
  readonly rowHash: string;
  readonly method: string;
  readonly root: string;
}

interface OccurrenceRowLike {
  readonly id: bigint;
  readonly acquisitionId: bigint;
  readonly fileId: bigint | null;
  readonly setId: bigint | null;
  readonly rowHash: string;
  readonly path: string;
  readonly outcome: string;
}

interface VersionDetailRowLike extends Core.VersionRow {
  readonly fileSha256: string | null;
  readonly setHash: string | null;
  readonly transcriptIdentity: string;
}

interface VersionRelationRowLike {
  readonly id: bigint;
  readonly rowHash: string;
  readonly a: bigint;
  readonly b: bigint;
  readonly aKey: string;
  readonly bKey: string;
  readonly kind: 'extends' | 'divergent';
  readonly firstDiff: string | null;
}

interface ObservationRowLike {
  readonly id: bigint;
  readonly rowHash: string;
  readonly kind: string;
  readonly recordIds: readonly bigint[];
  readonly fileIds: readonly bigint[];
  readonly detail: Readonly<Record<string, unknown>>;
}

interface ExternalManifestLike {
  readonly v: 1;
  readonly contentRoot: string;
  readonly custodyAnchor: { readonly seq: number; readonly entryHash: string };
  readonly fileHashes: readonly string[];
  readonly recordRowHashes: readonly string[];
}

interface VerifyMismatchLike {
  readonly kind: string;
  readonly id: string;
  readonly detail: string;
}

interface VerifyLibraryResultLike {
  readonly ok: boolean;
  readonly contentRoot: string;
  readonly custodyAnchor: { readonly seq: number; readonly entryHash: string };
  readonly checkedFiles: number;
  readonly checkedRecords: number;
  readonly checkedCustodyEntries: number;
  readonly mismatches: readonly VerifyMismatchLike[];
  readonly statement: string;
  readonly summary: string;
}

interface StoreSourceFileExtended extends Core.StoreSourceFileResult {
  readonly newLineHashes: readonly string[];
  readonly newLineCount: number;
  readonly deduplicatedLineCount: number;
}

interface StoreApi {
  withWriteLock<T>(fn: () => T): T;
  insertAcquisition(input: Record<string, unknown>): AcquisitionRowLike;
  listAcquisitions(): AcquisitionRowLike[];
  insertOccurrence(input: Record<string, unknown>): OccurrenceRowLike;
  listOccurrences(filter?: { readonly acquisitionId?: bigint; readonly fileId?: bigint; readonly setId?: bigint }): OccurrenceRowLike[];
  getVersionsByTranscript(transcriptIdOrIdentity: bigint | string): VersionDetailRowLike[];
  insertVersionRelation(input: Record<string, unknown>): VersionRelationRowLike;
  listVersionRelations(transcriptId?: bigint): VersionRelationRowLike[];
  insertObservation(input: Record<string, unknown>): ObservationRowLike;
  listObservations(filter?: { readonly kind?: string; readonly fileId?: bigint }): ObservationRowLike[];
}

function requireFn<T>(obj: object, name: string): T {
  const val = (obj as Record<string, unknown>)[name];
  assert.equal(typeof val, 'function', `expected ${name} to be a function`);
  return (val as (...args: unknown[]) => unknown).bind(obj) as unknown as T;
}

function withTempDir(fn: (dir: string) => void): void {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-sdv-'));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function writeFileRel(root: string, rel: string, data: Uint8Array | string): string {
  const abs = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, data);
  return abs;
}

function syntheticCcLine(sessionId: string, uuid: string, content: string): string {
  return `${JSON.stringify({
    type: 'user',
    uuid,
    sessionId,
    cwd: '/synthetic/viewsesh-fixture/viewsesh-synthetic-fixture',
    timestamp: '2026-12-10T00:00:00.000Z',
    message: { role: 'user', content },
  })}\n`;
}

function bindStoreApi(store: Core.LibraryStore): StoreApi {
  return {
    withWriteLock: requireFn<StoreApi['withWriteLock']>(store, 'withWriteLock'),
    insertAcquisition: requireFn<StoreApi['insertAcquisition']>(store, 'insertAcquisition'),
    listAcquisitions: requireFn<StoreApi['listAcquisitions']>(store, 'listAcquisitions'),
    insertOccurrence: requireFn<StoreApi['insertOccurrence']>(store, 'insertOccurrence'),
    listOccurrences: requireFn<StoreApi['listOccurrences']>(store, 'listOccurrences'),
    getVersionsByTranscript: requireFn<StoreApi['getVersionsByTranscript']>(store, 'getVersionsByTranscript'),
    insertVersionRelation: requireFn<StoreApi['insertVersionRelation']>(store, 'insertVersionRelation'),
    listVersionRelations: requireFn<StoreApi['listVersionRelations']>(store, 'listVersionRelations'),
    insertObservation: requireFn<StoreApi['insertObservation']>(store, 'insertObservation'),
    listObservations: requireFn<StoreApi['listObservations']>(store, 'listObservations'),
  };
}

test('REQ-STO-010, REQ-STO-020, REQ-STO-024, REQ-STO-035, REQ-STO-040, REQ-STO-101, REQ-PRV-009, REQ-PRV-034: store persistence post-condition, pre-condition and undefinedBehaviour record acquisitions, occurrences, relations, observations, line dedup counts, and enforce writer lock', () => {
  withTempDir((dir) => {
    const dbPath = path.join(dir, 'viewsesh.db');
    const store = Core.LibraryStore.open(dbPath);
    try {
      const api = bindStoreApi(store);
      const bytesA = new TextEncoder().encode('line-shared\nline-only-a\n');
      const bytesB = new TextEncoder().encode('line-shared\nline-only-b\n');
      const fA = store.storeSourceFile({ bytes: bytesA, format: 'jsonl', lineBased: true }) as StoreSourceFileExtended;
      const fB = store.storeSourceFile({ bytes: bytesB, format: 'jsonl', lineBased: true }) as StoreSourceFileExtended;
      const fADup = store.storeSourceFile({ bytes: bytesA, format: 'jsonl', lineBased: true }) as StoreSourceFileExtended;

      const splitA = Core.splitLines(bytesA).lines;
      const splitB = Core.splitLines(bytesB).lines;
      assert.deepEqual(fA.newLineHashes, [splitA[0].sha256, splitA[1].sha256]);
      assert.equal(fA.newLineCount, 2);
      assert.equal(fA.deduplicatedLineCount, 0);
      assert.deepEqual(fB.newLineHashes, [splitB[1].sha256]);
      assert.equal(fB.newLineCount, 1);
      assert.equal(fB.deduplicatedLineCount, 1);
      assert.deepEqual(fADup.newLineHashes, []);
      assert.equal(fADup.newLineCount, 0);
      assert.equal(fADup.deduplicatedLineCount, 2);

      const started = store.appendCustodyEntry({
        event: 'ingest-started',
        utc: '2026-12-10T01:00:00.000Z',
        context: CTX,
        inputs: {},
        outputs: { method: 'directory', root: Core.toHex('/synthetic/root') },
      });
      const startedRef = `${started.seq}:${started.entryHash}`;
      const acq = api.insertAcquisition({
        started: startedRef,
        startedUtc: '2026-12-10T01:00:00.000Z',
        method: 'directory',
        host: CTX.host,
        os: 'darwin',
        osVersion: '27.0.0',
        osUser: CTX.osUser,
        root: '/synthetic/root',
        zone: 'UTC',
        custodian: 'unspecified',
        credentialOptIn: false,
        toolVersion: CTX.toolVersion,
        buildHash: CTX.buildHash,
        runtime: CTX.runtime,
        sqlite: '3.50.0',
        zlib: '1.3.1',
        icu: '76.1',
        tzdata: '2026a',
      });
      const expectedAcqHash = Core.hashCanonicalJson({
        v: 1,
        started: startedRef,
        started_utc: '2026-12-10T01:00:00.000Z',
        method: 'directory',
        host: Core.toHex(CTX.host),
        os: Core.toHex('darwin'),
        os_version: Core.toHex('27.0.0'),
        os_user: Core.toHex(CTX.osUser),
        root: Core.toHex('/synthetic/root'),
        zone: 'UTC',
        custodian: Core.toHex('unspecified'),
        credential_opt_in: false,
        tool_version: CTX.toolVersion,
        build_hash: CTX.buildHash,
        runtime: CTX.runtime,
        sqlite: '3.50.0',
        zlib: '1.3.1',
        icu: '76.1',
        tzdata: '2026a',
      });
      assert.equal(typeof acq.id, 'bigint');
      assert.equal(acq.rowHash, expectedAcqHash);
      assert.equal(api.listAcquisitions().length, 1);
      assert.equal(Object.getPrototypeOf(api.listAcquisitions()[0]), Object.prototype);
      assert.throws(() =>
        api.insertAcquisition({
          started: startedRef,
          startedUtc: '2026-12-10T01:00:00.000Z',
          method: 'directory',
          host: 'h',
          os: 'darwin',
          osVersion: '1',
          osUser: 'u',
          root: '/r',
          zone: 'UTC',
          custodian: 'unspecified',
          credentialOptIn: false,
          toolVersion: '0.1.0',
          buildHash: CTX.buildHash,
          runtime: CTX.runtime,
          sqlite: '',
          zlib: '',
          icu: '',
          tzdata: '',
        }),
      );

      const occ = api.insertOccurrence({
        acquisitionId: acq.id,
        fileId: fA.fileId,
        path: 'sub/a.jsonl',
        type: 'file',
        linkCount: 1,
        outcome: 'stored',
        sizeStart: BigInt(bytesA.byteLength),
        sizeEnd: BigInt(bytesA.byteLength),
        hashStart: fA.sha256,
        hashCopy: fA.sha256,
        hashEnd: fA.sha256,
        attempts: 1,
        placeholder: false,
        adapter: 'claude-code',
        adapterVersion: '0.1.0',
      });
      assert.equal(typeof occ.id, 'bigint');
      assert.match(occ.rowHash, Core.SHA256_HEX_RE);
      assert.equal(api.listOccurrences({ acquisitionId: acq.id }).length, 1);
      assert.equal(api.listOccurrences({ fileId: fA.fileId })[0]?.path, 'sub/a.jsonl');
      assert.equal(Object.getPrototypeOf(api.listOccurrences()[0]), Object.prototype);

      const sess = store.upsertSession('claude-code', 'sess-store-1');
      const vA = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: 'claude-code:sess-store-1:main', fileId: fA.fileId });
      const vB = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: 'claude-code:sess-store-1:main', fileId: fB.fileId });
      const versions = api.getVersionsByTranscript('claude-code:sess-store-1:main');
      assert.equal(versions.length, 2);
      assert.deepEqual(
        versions.map((v) => v.fileSha256),
        [fA.sha256, fB.sha256].sort(),
      );

      const rel = api.insertVersionRelation({
        transcriptIdentity: 'claude-code:sess-store-1:main',
        aVersionId: vA.id,
        bVersionId: vB.id,
        kind: 'divergent',
        firstDiff: '12',
      });
      const relDup = api.insertVersionRelation({
        transcriptIdentity: 'claude-code:sess-store-1:main',
        aVersionId: vB.id,
        bVersionId: vA.id,
        kind: 'divergent',
        firstDiff: '12',
      });
      assert.equal(relDup.id, rel.id);
      assert.equal(relDup.rowHash, rel.rowHash);
      assert.equal(api.listVersionRelations(vA.transcriptId).length, 1);
      assert.ok(rel.aKey < rel.bKey);

      const obs = api.insertObservation({ kind: 'no-identity', fileIds: [fA.fileId], detail: {} });
      const obsDup = api.insertObservation({ kind: 'no-identity', fileIds: [fA.fileId], detail: {} });
      assert.equal(obsDup.id, obs.id);
      assert.equal(api.listObservations({ kind: 'no-identity' }).length, 1);
      assert.equal(api.listObservations({ fileId: fA.fileId }).length, 1);

      // Writer lock (STO-4): blocks concurrent writer while allowing lock-free reads
      const store2 = Core.LibraryStore.open(dbPath);
      try {
        api.withWriteLock(() => {
          const api2 = bindStoreApi(store2);
          assert.equal(api2.listAcquisitions().length, 1);
          assert.equal(api2.listOccurrences().length, 1);
          assert.equal(api2.listVersionRelations().length, 1);
          assert.equal(api2.listObservations().length, 1);
          assert.equal(store2.verifyCustodyChain().ok, true);
          assert.throws(() => store2.storeSourceFile({ bytes: new TextEncoder().encode('blocked\n'), format: 'jsonl', lineBased: true }), /lock|busy/i);
        });
        const afterRelease = store2.storeSourceFile({ bytes: new TextEncoder().encode('allowed-after-unlock\n'), format: 'jsonl', lineBased: true });
        assert.equal(afterRelease.deduplicated, false);
      } finally {
        store2.close();
      }
    } finally {
      store.close();
    }
  });
});

test('REQ-DED-001, REQ-DED-010, REQ-PRV-012, REQ-PRV-056, REQ-PRV-057: router re-ingest post-condition records new acquisition and occurrence without duplicating blobs, files, versions, or records, and reports secrets only on newly stored lines', () => {
  withTempDir((dir) => {
    const dbPath = path.join(dir, 'lib', 'viewsesh.db');
    const store = Core.LibraryStore.open(dbPath);
    try {
      const api = bindStoreApi(store);
      const token1 = `${'Bea'}${'rer'} ${'0'.repeat(24)}`;
      const token2 = `${'Bea'}${'rer'} ${'1'.repeat(24)}`;
      const line1 = syntheticCcLine('sess-dedup-1', 'u-1', `first message with ${token1}`);
      const line2 = syntheticCcLine('sess-dedup-1', 'u-2', 'second clean message');
      const line3 = syntheticCcLine('sess-dedup-1', 'u-3', 'third clean message');
      const line4 = syntheticCcLine('sess-dedup-1', 'u-4', `fourth message with ${token2}`);

      const dirA = path.join(dir, 'folder-a');
      const dirB = path.join(dir, 'folder-b');
      const dirC = path.join(dir, 'folder-c');
      const dirD = path.join(dir, 'folder-d');
      writeFileRel(dirA, 'chat.jsonl', line1 + line2);
      writeFileRel(dirB, 'nested/chat-copy.jsonl', line1 + line2);
      writeFileRel(dirC, 'chat-grown.jsonl', line1 + line2 + line3);
      writeFileRel(dirD, 'chat-grown-secret.jsonl', line1 + line2 + line3 + line4);

      const r1 = Core.ingestDirectory(store, dirA, { context: CTX });
      assert.equal(store.countBlobs(), 2);
      assert.equal(store.countSourceFiles(), 1);
      assert.equal(api.listAcquisitions().length, 1);
      assert.equal(api.listOccurrences({ fileId: r1.files[0].fileId }).length, 1);
      assert.equal(r1.secretReport.length, 1);
      assert.equal(r1.secretReport[0].total, 1);
      assert.equal(r1.secretReport[0].counts['bearer-token'], 1);

      const blobsBefore = store.countBlobs();
      const filesBefore = store.countSourceFiles();
      const recsBefore = store.getRecordsByVersion(r1.versions[0].id).length;

      const r2 = Core.ingestDirectory(store, dirB, { context: CTX });
      assert.equal(store.countBlobs(), blobsBefore);
      assert.equal(store.countSourceFiles(), filesBefore);
      assert.equal(store.getRecordsByVersion(r1.versions[0].id).length, recsBefore);
      assert.equal(api.listAcquisitions().length, 2);
      const occsForFile = api.listOccurrences({ fileId: r1.files[0].fileId });
      assert.equal(occsForFile.length, 2);
      assert.deepEqual(occsForFile.map((o) => o.path).sort(), ['chat.jsonl', 'nested/chat-copy.jsonl']);
      assert.equal(r2.secretReport.length, 0);

      // Grown file reusing line1 (which had token1) + new clean line3 => 0 newly stored secrets
      const r3 = Core.ingestDirectory(store, dirC, { context: CTX });
      assert.equal(store.countBlobs(), 3);
      assert.equal(r3.secretReport.length, 0);

      // Grown file adding line4 with token2 => exactly 1 newly stored secret
      const r4 = Core.ingestDirectory(store, dirD, { context: CTX });
      assert.equal(store.countBlobs(), 4);
      assert.equal(r4.secretReport.length, 1);
      assert.equal(r4.secretReport[0].total, 1);
      assert.equal(r4.secretReport[0].counts['bearer-token'], 1);
    } finally {
      store.close();
    }
  });
});

test('REQ-DED-002, REQ-DED-003, REQ-DED-004, REQ-DED-011, REQ-STO-018: version relations post-condition persists identical extends and divergent relations for every unordered pair regardless of ingest order', () => {
  withTempDir((dir) => {
    const l1 = syntheticCcLine('sess-order-1', 'u-1', 'hello world');
    const l2 = syntheticCcLine('sess-order-1', 'u-2', 'second turn');
    const l3 = syntheticCcLine('sess-order-1', 'u-3', 'third turn');
    const l2Alt = syntheticCcLine('sess-order-1', 'u-2-alt', 'divergent branch turn');

    const p1 = writeFileRel(dir, 'src/v1.jsonl', l1 + l2);
    const p2 = writeFileRel(dir, 'src/v2.jsonl', l1 + l2 + l3);
    const p3 = writeFileRel(dir, 'src/v3.jsonl', l1 + l2Alt);

    const runOrder = (dbName: string, orderedPaths: readonly string[]): VersionRelationRowLike[] => {
      const s = Core.LibraryStore.open(path.join(dir, dbName, 'viewsesh.db'));
      try {
        const api = bindStoreApi(s);
        for (const fp of orderedPaths) Core.ingestFile(s, fp, { context: CTX });
        const versions = api.getVersionsByTranscript('claude-code:sess-order-1:main');
        assert.equal(versions.length, 3);
        return api.listVersionRelations(versions[0].transcriptId);
      } finally {
        s.close();
      }
    };

    const forward = runOrder('lib-fwd', [p1, p2, p3]);
    const reverse = runOrder('lib-rev', [p3, p2, p1]);
    assert.equal(forward.length, 3);
    assert.equal(reverse.length, 3);

    const norm = (rows: readonly VersionRelationRowLike[]) =>
      rows
        .map((r) => ({ aKey: r.aKey, bKey: r.bKey, kind: r.kind, firstDiff: r.firstDiff, rowHash: r.rowHash }))
        .sort((x, y) => `${x.aKey}:${x.bKey}`.localeCompare(`${y.aKey}:${y.bKey}`));

    assert.deepEqual(norm(forward), norm(reverse));
    const extendsRels = forward.filter((r) => r.kind === 'extends');
    const divRels = forward.filter((r) => r.kind === 'divergent');
    assert.equal(extendsRels.length, 1);
    assert.equal(extendsRels[0].firstDiff, null);
    assert.equal(divRels.length, 2);
    for (const d of divRels) {
      assert.ok(d.aKey < d.bKey);
      assert.ok(d.firstDiff !== null && Number(d.firstDiff) >= Buffer.byteLength(l1, 'utf8'));
    }
  });
});

test('REQ-DED-005, REQ-DED-008, REQ-DED-009, REQ-DED-012: router observations post-condition keeps both differing same-ID records and persists same-id, no-identity, and preserved observations order-independently', () => {
  withTempDir((dir) => {
    const l1 = syntheticCcLine('sess-obs-1', 'shared-uuid-1', 'original text');
    const l1Alt = syntheticCcLine('sess-obs-1', 'shared-uuid-1', 'tampered text');
    const f1 = writeFileRel(dir, 'src/a.jsonl', l1);
    const f2 = writeFileRel(dir, 'src/b.jsonl', l1Alt);
    const unknownFile = writeFileRel(dir, 'src/unmatched.jsonl', '{"unknown":"viewsesh-synthetic-fixture"}\n');
    const pbFile = writeFileRel(dir, 'src/.gemini/antigravity/conversations/00000000-0000-4000-8000-000000000099.pb', new Uint8Array([0x0a, 0x02, 0xca, 0xfe]));

    const ingestPair = (name: string, pair: readonly [string, string]): string[] => {
      const s = Core.LibraryStore.open(path.join(dir, name, 'viewsesh.db'));
      try {
        const api = bindStoreApi(s);
        Core.ingestFile(s, pair[0], { context: CTX });
        Core.ingestFile(s, pair[1], { context: CTX });
        const versions = api.getVersionsByTranscript('claude-code:sess-obs-1:main');
        assert.equal(versions.length, 2);
        assert.equal(s.getRecordsByVersion(versions[0].id).length, 1);
        assert.equal(s.getRecordsByVersion(versions[1].id).length, 1);
        const sameIdObs = api.listObservations({ kind: 'same-id' });
        assert.equal(sameIdObs.length, 1);
        assert.equal(sameIdObs[0].recordIds.length, 2);
        assert.equal(sameIdObs[0].fileIds.length, 2);
        return sameIdObs.map((o) => o.rowHash);
      } finally {
        s.close();
      }
    };

    assert.deepEqual(ingestPair('obs-ab', [f1, f2]), ingestPair('obs-ba', [f2, f1]));

    const s2 = Core.LibraryStore.open(path.join(dir, 'obs-misc', 'viewsesh.db'));
    try {
      const api2 = bindStoreApi(s2);
      const rUnk = Core.ingestFile(s2, unknownFile, { context: CTX });
      assert.equal(rUnk.versions.length, 0);
      assert.equal(api2.listObservations({ kind: 'no-identity', fileId: rUnk.files[0].fileId }).length, 1);

      const rPb = Core.ingestFile(s2, pbFile, { context: CTX });
      assert.equal(rPb.versions.length, 1);
      assert.equal(api2.listObservations({ kind: 'preserved', fileId: rPb.files[0].fileId }).length, 1);
    } finally {
      s2.close();
    }
  });
});

test('REQ-PRV-022, REQ-PRV-024, REQ-PRV-027, REQ-PRV-071, REQ-PRV-083, REQ-PRV-084: verifyLibrary post-condition rebuilds stored files, checks record row hashes and custody chain, verifies external manifest, and emits REQ-PRV-027 statement without admissibility claims', () => {
  withTempDir((dir) => {
    const verifyLibrary = requireFn<(store: Core.LibraryStore, options?: Record<string, unknown>) => VerifyLibraryResultLike>(Core, 'verifyLibrary');
    const exportLibraryManifest = requireFn<(store: Core.LibraryStore, outPath?: string) => ExternalManifestLike>(Core, 'exportLibraryManifest');
    assert.equal((Core as Record<string, unknown>).VERIFICATION_SCOPE_STATEMENT, EXPECTED_SCOPE_STATEMENT);

    const srcA = path.join(dir, 'src-a');
    const f1 = writeFileRel(srcA, 'session-1.jsonl', syntheticCcLine('sess-v-1', 'u-1', 'alpha') + syntheticCcLine('sess-v-1', 'u-2', 'beta'));
    const f2 = writeFileRel(srcA, '.gemini/antigravity/conversations/00000000-0000-4000-8000-000000000042.pb', new Uint8Array([0x08, 0x01, 0x10, 0x02]));

    const store1 = Core.LibraryStore.open(path.join(dir, 'lib1', 'viewsesh.db'));
    const store2 = Core.LibraryStore.open(path.join(dir, 'lib2', 'viewsesh.db'));
    try {
      Core.ingestFile(store1, f1, { context: CTX });
      Core.ingestFile(store1, f2, { context: CTX });
      Core.ingestFile(store2, f2, { context: CTX });
      Core.ingestFile(store2, f1, { context: CTX });

      const manifestPath = path.join(dir, 'external-manifest.json');
      const manifest = exportLibraryManifest(store1, manifestPath);
      assert.equal(fs.existsSync(manifestPath), true);
      assert.match(manifest.contentRoot, Core.SHA256_HEX_RE);
      assert.equal(manifest.fileHashes.length, 2);

      const res1 = verifyLibrary(store1, { externalManifestPath: manifestPath });
      assert.equal(res1.ok, true);
      assert.equal(res1.checkedFiles, 2);
      assert.equal(res1.checkedRecords, 3);
      assert.ok(res1.checkedCustodyEntries >= 4);
      assert.equal(res1.mismatches.length, 0);
      assert.equal(res1.contentRoot, manifest.contentRoot);
      assert.deepEqual(res1.custodyAnchor, manifest.custodyAnchor);
      assert.equal(res1.statement, EXPECTED_SCOPE_STATEMENT);
      assert.doesNotMatch(`${res1.summary} ${res1.statement}`, /\badmissib|\bforensically sound\b/i);

      // Content root is order-independent across separate libraries
      const res2 = verifyLibrary(store2);
      assert.equal(res2.ok, true);
      assert.equal(res2.contentRoot, res1.contentRoot);

      // Mismatched expectRoot and expectLogHead fail cleanly
      const badRoot = verifyLibrary(store1, { expectRoot: 'f'.repeat(64) });
      assert.equal(badRoot.ok, false);
      assert.ok(badRoot.mismatches.some((m) => m.kind === 'manifest-root'));

      const badHead = verifyLibrary(store1, { expectLogHead: { seq: 1, entryHash: 'f'.repeat(64) } });
      assert.equal(badHead.ok, false);
      assert.ok(badHead.mismatches.some((m) => m.kind === 'custody'));
    } finally {
      store1.close();
      store2.close();
    }
  });
});

test('REQ-STO-011, REQ-PRV-015, REQ-PRV-021: verifyLibrary undefinedBehaviour detects tampered blob bytes, tampered record row hash, broken custody chain, and tampered external manifest', () => {
  withTempDir((dir) => {
    const verifyLibrary = requireFn<(store: Core.LibraryStore, options?: Record<string, unknown>) => VerifyLibraryResultLike>(Core, 'verifyLibrary');
    const exportLibraryManifest = requireFn<(store: Core.LibraryStore, outPath?: string) => ExternalManifestLike>(Core, 'exportLibraryManifest');

    const srcFile = writeFileRel(dir, 'src/chat.jsonl', syntheticCcLine('sess-tamper-1', 'u-1', 'immutable bytes'));
    const extraFile = writeFileRel(dir, 'src/extra.jsonl', syntheticCcLine('sess-tamper-2', 'u-2', 'added later'));

    const makeLib = (name: string): { dbPath: string; manifestPath: string } => {
      const dbPath = path.join(dir, name, 'viewsesh.db');
      const manifestPath = path.join(dir, `${name}-manifest.json`);
      const s = Core.LibraryStore.open(dbPath);
      try {
        Core.ingestFile(s, srcFile, { context: CTX });
        exportLibraryManifest(s, manifestPath);
      } finally {
        s.close();
      }
      return { dbPath, manifestPath };
    };

    // Case 1: tampered blob bytes
    const c1 = makeLib('tamper-blob');
    const raw1 = new DatabaseSync(c1.dbPath);
    raw1.exec('DROP TRIGGER blob_no_update');
    raw1.exec("UPDATE blob SET data = CAST('corrupted' AS BLOB)");
    raw1.close();
    const s1 = Core.LibraryStore.open(c1.dbPath);
    try {
      const v1 = verifyLibrary(s1);
      assert.equal(v1.ok, false);
      assert.ok(v1.mismatches.some((m) => m.kind === 'source-file'));
    } finally {
      s1.close();
    }

    // Case 2: tampered record row_hash
    const c2 = makeLib('tamper-rec');
    const raw2 = new DatabaseSync(c2.dbPath);
    raw2.exec('DROP TRIGGER record_no_update');
    raw2.exec(`UPDATE record SET row_hash = '${'e'.repeat(64)}'`);
    raw2.close();
    const s2 = Core.LibraryStore.open(c2.dbPath);
    try {
      const v2 = verifyLibrary(s2);
      assert.equal(v2.ok, false);
      assert.ok(v2.mismatches.some((m) => m.kind === 'record'));
    } finally {
      s2.close();
    }

    // Case 3: tampered custody_log
    const c3 = makeLib('tamper-custody');
    const raw3 = new DatabaseSync(c3.dbPath);
    raw3.exec('DROP TRIGGER custody_log_no_update');
    raw3.exec('UPDATE custody_log SET entry_json = \'{"tampered":true}\' WHERE seq = 1');
    raw3.close();
    const s3 = Core.LibraryStore.open(c3.dbPath);
    try {
      const v3 = verifyLibrary(s3);
      assert.equal(v3.ok, false);
      assert.ok(v3.mismatches.some((m) => m.kind === 'custody'));
    } finally {
      s3.close();
    }

    // Case 4: library mutated after external manifest exported
    const c4 = makeLib('tamper-manifest');
    const s4 = Core.LibraryStore.open(c4.dbPath);
    try {
      Core.ingestFile(s4, extraFile, { context: CTX });
      const v4 = verifyLibrary(s4, { externalManifestPath: c4.manifestPath });
      assert.equal(v4.ok, false);
      assert.ok(v4.mismatches.some((m) => m.kind === 'manifest-root' || m.kind === 'manifest-file'));
    } finally {
      s4.close();
    }
  });
});

test('REQ-DED-002, REQ-DED-003, REQ-DED-004, REQ-DED-008, REQ-DED-010, REQ-DED-011, REQ-DED-012, REQ-PRV-022, REQ-PRV-034, REQ-PRV-056, REQ-PRV-071: post-condition verifies custodyRoot, unassignedFiles, pairwise 3-version same-id with >=64B naturalKey, SQLite set relations, occurrence v1 rowHash, and re-ingest custody/secret_counts', () => {
  withTempDir((dir) => {
    type ExtRes = VerifyLibraryResultLike & { custodyRoot?: string; unassignedFiles?: readonly string[] };
    type ExtMan = ExternalManifestLike & { custodyRoot?: string; unassignedFiles?: readonly string[] };
    const verifyLib = requireFn<(s: Core.LibraryStore, o?: Record<string, unknown>) => ExtRes>(Core, 'verifyLibrary');
    const exportMan = requireFn<(s: Core.LibraryStore, p?: string) => ExtMan>(Core, 'exportLibraryManifest');

    // 1. 3-version pairwise same-id order/batching independence + >=64B naturalKey + custodyRoot + unassignedFiles
    const [longId, vDir] = ['u'.repeat(70), path.join(dir, 'v3')];
    const p1 = writeFileRel(vDir, 'a.jsonl', syntheticCcLine('sess-3v', longId, 'body-one'));
    const p2 = writeFileRel(vDir, 'b.jsonl', syntheticCcLine('sess-3v', longId, 'body-two'));
    const p3 = writeFileRel(vDir, 'c.jsonl', syntheticCcLine('sess-3v', longId, 'body-three'));
    const unk = writeFileRel(dir, 'unassigned.jsonl', '{"unknown":"viewsesh-synthetic-fixture"}\n');
    const run3 = (name: string, fn: (s: Core.LibraryStore) => void) => {
      const s = Core.LibraryStore.open(path.join(dir, name, 'viewsesh.db'));
      try {
        fn(s);
        const [obs, vr] = [bindStoreApi(s).listObservations({ kind: 'same-id' }), verifyLib(s)];
        return { obs, root: vr.contentRoot, custodyRoot: vr.custodyRoot, unassignedFiles: vr.unassignedFiles };
      } finally {
        s.close();
      }
    };
    const rFwd = run3('s-fwd', (s) => {
      for (const f of [p1, p2, p3, unk]) Core.ingestFile(s, f, { context: CTX });
    });
    const rRev = run3('s-rev', (s) => {
      for (const f of [unk, p3, p2, p1]) Core.ingestFile(s, f, { context: CTX });
    });
    const rDir = run3('s-dir', (s) => {
      Core.ingestDirectory(s, vDir, { context: CTX });
      Core.ingestFile(s, unk, { context: CTX });
    });
    const sortedHashes = (r: { obs: ObservationRowLike[] }) => r.obs.map((o) => o.rowHash).sort();
    assert.equal(rFwd.obs.length, 3);
    assert.deepEqual(sortedHashes(rFwd), sortedHashes(rRev));
    assert.deepEqual(sortedHashes(rFwd), sortedHashes(rDir));
    assert.equal(rFwd.obs[0].detail.natural_key, Core.capSourceValue(longId));
    assert.deepEqual([rFwd.root, rFwd.root], [rRev.root, rDir.root]);
    assert.match(rFwd.custodyRoot ?? '', Core.SHA256_HEX_RE);
    assert.deepEqual(rFwd.unassignedFiles, [Core.hashBytes(fs.readFileSync(unk))]);

    // 2. Occurrence v1 rowHash (null absent fields + hex OS error) + REQ-PRV-056 secret_counts + REQ-DED-010 custody entries
    const sMeta = Core.LibraryStore.open(path.join(dir, 'meta', 'viewsesh.db'));
    try {
      const [api, tok, secDir] = [bindStoreApi(sMeta), `${'Bea'}${'rer'} ${'2'.repeat(24)}`, path.join(dir, 'sec-dir')];
      writeFileRel(secDir, 's.jsonl', syntheticCcLine('sess-sec', 'u-s1', `tok ${tok}`));
      const ing1 = Core.ingestDirectory(sMeta, secDir, { context: CTX });
      const cust1 = sMeta.verifyCustodyChain().count;
      const done1 = JSON.parse(ing1.acquisitionCompleted.entryJson) as { outputs: { secret_counts: Record<string, { total: number }> } };
      assert.equal(done1.outputs.secret_counts[ing1.files[0].sha256]?.total, 1);
      assert.equal(ing1.acquisitionCompleted.entryJson.includes(tok), false);
      const ing2 = Core.ingestDirectory(sMeta, secDir, { context: CTX });
      assert.equal(sMeta.verifyCustodyChain().count, cust1 + 2);
      assert.deepEqual((JSON.parse(ing2.acquisitionCompleted.entryJson) as { outputs: { secret_counts: unknown } }).outputs.secret_counts, {});
      const [acq, osErr] = [api.listAcquisitions()[0], 'EACCES: permission denied \u00e9'];
      const occIn = {
        acquisitionId: acq.id,
        path: 'bad.jsonl',
        type: 'file',
        linkCount: 1,
        outcome: 'unreadable',
        reason: osErr,
        reasonIsOsError: true,
        attempts: 0,
      };
      const occ = api.insertOccurrence({ ...occIn, placeholder: false });
      const h1 = { v: 1, acquisition: acq.started, file: null, set: null, path: Core.toHex('bad.jsonl'), type: 'file', link_target: null, link_count: '1' };
      const h2 = { fs_type: null, outcome: 'unreadable', reason: Core.toHex(osErr), size_start: null, size_end: null, hash_start: null, hash_copy: null };
      const h3 = { hash_end: null, attempts: 0, flag: null, mtime: null, ctime: null, btime: null, atime: null, owner: null, mode: null, os_file_id: null };
      const h4 = { os_volume_id: null, xattrs: null, placeholder: false, adapter: null, adapter_version: null };
      assert.equal(occ.rowHash, Core.hashCanonicalJson({ ...h1, ...h2, ...h3, ...h4 }));
      const man = exportMan(sMeta);
      assert.match(man.custodyRoot ?? '', Core.SHA256_HEX_RE);
      assert.equal(verifyLib(sMeta, { externalManifest: { ...man, custodyRoot: '0'.repeat(64) } }).ok, false);
    } finally {
      sMeta.close();
    }

    // 3. SQLite source_set extends/divergent relations, same-id, and parsed observations across ingest orders
    const mkDb = (rel: string, rows: [number, string, string][]) => {
      const fp = path.join(dir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(fp), { recursive: true });
      const db = new DatabaseSync(fp);
      db.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, nk TEXT, body TEXT)');
      for (const [id, nk, body] of rows) db.prepare('INSERT INTO items (id, nk, body) VALUES (?, ?, ?)').run(id, nk, body);
      db.close();
      return fp;
    };
    const [d1, d2, d3] = [
      mkDb('sq1/store.db', [
        [1, 'k1', 'alpha'],
        [2, 'k2', 'beta'],
      ]),
      mkDb('sq2/store.db', [
        [1, 'k1', 'alpha'],
        [2, 'k2', 'beta'],
        [3, 'k3', 'gamma'],
      ]),
      mkDb('sq3/store.db', [
        [1, 'k1', 'alpha'],
        [2, 'k2', 'BETA-ALT'],
      ]),
    ];
    const b1 = { byteOffset: 0, kind: 'message', role: 'user' as const, tsRaw: null, tsUtc: null, tsPrecision: 'none' as const };
    const b2 = { tsZoneSource: 'none' as const, tsSource: 'none' as const, harnessVersion: null, sessionId: 'sq-sess', agentId: null, isSidechain: false };
    const b3 = { parentUuid: null, logicalParentUuid: null, messageId: null, requestId: null, requestRef: null, model: null, usage: null };
    const b4 = { rawNumbers: {}, data: null, toolCalls: [], toolResults: [], uninterpreted: [], uninterpretedPaths: [], locatorKind: 'sqlite-row' as const };
    const fakeSetAdapter: Core.IngestAdapter = {
      ...Core.cursorCliAdapter,
      parseSqliteDump: (dump) => {
        const recs: Core.ParsedRecord[] = (dump.tables.find((t) => t.name === 'items')?.rows ?? []).map((row, idx) => {
          const [id, nk, body] = [row.cells[0].v ?? '', row.cells[1].v ?? '', row.cells[2].v ?? ''];
          const sha = Core.hashBytes(new TextEncoder().encode(`${id}:${nk}:${body}`));
          const loc = { table: Core.toHex('items'), rowid: id };
          return { ...b1, ...b2, ...b3, ...b4, lineNo: idx + 1, recordSha256: sha, naturalKey: nk, locator: loc };
        });
        const r1 = { adapter: 'cursor-cli', adapterVersion: '0.1.0', harness: 'cursor-cli', identity: 'cursor-cli:sq-sess', sessionNativeId: 'sq-sess' };
        const r2 = {
          mixedSessionIds: false,
          damaged: false,
          records: recs,
          observations: [{ kind: 'duplicate-key' as const, detail: { offset: '0', length: '1' } }],
        };
        return { ...r1, ...r2, links: [], timestampInversions: [], secrets: { patternListVersion: '1.0.0', counts: {}, total: 0 } };
      },
    };
    const runSets = (name: string, ordered: string[]) => {
      const s = Core.LibraryStore.open(path.join(dir, name, 'viewsesh.db'));
      try {
        for (const fp of ordered) Core.ingestFile(s, fp, { context: CTX, adapters: [fakeSetAdapter] });
        const api = bindStoreApi(s);
        return { rels: api.listVersionRelations(), sameId: api.listObservations({ kind: 'same-id' }), dupObs: api.listObservations({ kind: 'duplicate-key' }) };
      } finally {
        s.close();
      }
    };
    const [sqFwd, sqRev] = [runSets('sq-fwd', [d1, d2, d3]), runSets('sq-rev', [d3, d2, d1])];
    const sig = (rows: VersionRelationRowLike[]) => rows.map((r) => [r.aKey, r.bKey, r.kind, r.firstDiff, r.rowHash]);
    assert.equal(sqFwd.rels.length, 3);
    assert.deepEqual(sig(sqFwd.rels), sig(sqRev.rels));
    assert.equal(sqFwd.rels.filter((r) => r.kind === 'extends').length, 1);
    assert.equal(
      sqFwd.rels.filter((r) => r.kind === 'divergent').every((r) => r.firstDiff?.includes('"rowid":"2"') === true),
      true,
    );
    assert.ok(sqFwd.sameId.length >= 1 && sqFwd.dupObs.length >= 1);
  });
});
