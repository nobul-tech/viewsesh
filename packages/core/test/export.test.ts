import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import * as core from '../src/index.ts';

const UTF8 = new TextEncoder();
const RUNTIME_APP: core.CustodyRuntimeContext = {
  osUser: 'synth-user',
  host: 'synth-host',
  runtime: 'electron/45.6.2',
  toolVersion: '0.1.0',
  buildHash: 'a'.repeat(64),
};
const RUNTIME_CLI: core.CustodyRuntimeContext = { ...RUNTIME_APP, runtime: 'node/24.24.0' };
const EXPORT_UTC = '2026-12-09T02:10:00.000Z';

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-exp-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function openSeededStore(dir: string): core.LibraryStore {
  const store = core.LibraryStore.open(path.join(dir, 'lib', 'viewsesh.db'));
  const raw = UTF8.encode('{"type":"user","message":{"content":"seed-synthetic"}}\n');
  const stored = store.storeSourceFile({ bytes: raw, format: 'claude-code-jsonl', lineBased: true });
  const sess = store.upsertSession('claude-code', 'seed-01-synthetic');
  const ver = store.ensureTranscriptAndVersion({ sessionId: sess.id, identity: 'claude-code:seed-01:main', fileId: stored.fileId });
  const r1 = { versionId: ver.id, locatorKind: 'line' as const, locator: { line: 1, offset: 0 }, recordSha256: core.hashBytes(raw.slice(0, -1)), seq: 1 };
  const r2 = { kind: 'message', role: 'user', tsRaw: '2026-12-01T10:00:00.123Z', tsUtc: '2026-12-01T10:00:00.123Z', tsPrecision: 'ms' as const };
  store.insertRecord({ ...r1, ...r2, tsZoneSource: 'written', tsSource: 'recorded', adapter: 'claude-code', adapterVersion: '0.1.0' });
  store.appendCustodyEntry({ event: 'ingest-completed', utc: '2026-12-09T01:00:00.000Z', context: RUNTIME_CLI, inputs: {}, outputs: {} });
  return store;
}

async function withStoreDest(fn: (dir: string, dest: string, store: core.LibraryStore) => Promise<void>): Promise<void> {
  await withTempDir(async (dir) => {
    const [store, dest] = [openSeededStore(dir), path.join(dir, 'out')];
    await fs.mkdir(dest, { recursive: true });
    try {
      await fn(dir, dest, store);
    } finally {
      store.close();
    }
  });
}

function makeRecord(o: Partial<core.ExportRecordInput> = {}): core.ExportRecordInput {
  const text = o.contentText ?? 'Hello **world**';
  const bytes = o.bytes ?? UTF8.encode(JSON.stringify({ type: 'user', message: { content: text } }));
  const sha = core.hashBytes(bytes);
  const a = { seq: 1, locator: { line: 1, offset: 0 }, rowHash: core.hashBytes(UTF8.encode(`row:${sha}`)), recordSha256: sha, kind: 'message', role: 'user' };
  const b = {
    model: 'synthetic-model',
    tsRaw: '2026-12-01T10:00:00.123Z',
    tsUtc: '2026-12-01T10:00:00.123Z',
    tsPrecision: 'ms',
    tsZoneSource: 'written',
    tsSource: 'recorded',
  };
  return { ...a, ...b, bytes, contentText: text, contentByteLength: UTF8.encode(text).byteLength, contentLineCount: text.split('\n').length, ...o };
}

function makeSession(id: string, harness: string, ch: string, tsUtc: string | null, records?: core.ExportRecordInput[]): core.ExportSessionInput {
  const rec = makeRecord({ tsRaw: tsUtc, tsUtc, tsPrecision: tsUtc ? 'ms' : 'none', tsZoneSource: tsUtc ? 'written' : 'none' });
  const tr = { identity: `${harness}:${id}:main`, versionKey: { file: ch.repeat(64) }, versionIndex: 1, versionCount: 1, records: records ?? [rec] };
  return { harness, nativeId: id, sessionContentRoot: ch.repeat(64), transcripts: [tr] };
}

const runExp = (
  store: core.LibraryStore,
  destinationDir: string,
  format: core.ExportFormat,
  sessions: readonly core.ExportSessionInput[],
  extra: Partial<core.ExportOptions> = {},
) => core.exportSessions(store, { format, destinationDir, sessions, context: RUNTIME_CLI, exportTimeUtc: EXPORT_UTC, ...extra });

type ZipOracleOut = {
  testzip: string | null;
  entries: { name: string; mode: number; isDir: boolean; comment: string; extraIds: number[]; flagBits: number }[];
};
function runPython(args: readonly string[]): string {
  const cmds: readonly (readonly [string, readonly string[]])[] =
    process.platform === 'win32'
      ? [
          ['py', ['-3', '-I', ...args]],
          ['python', ['-I', ...args]],
        ]
      : [['python3', ['-I', ...args]]];
  for (const [cmd, argv] of cmds) {
    const r = spawnSync(cmd, argv, { encoding: 'utf8' });
    if (r.error === undefined && r.status === 0) return r.stdout;
  }
  throw new Error('Python 3 stdlib oracle could not run');
}

function runPythonZipOracle(zipPath: string): ZipOracleOut {
  const script =
    'import json,struct,sys,zipfile\n' +
    'def xids(b):\n i,r=0,[]\n while i+4<=len(b):\n  h,n=struct.unpack_from("<HH",b,i);r.append(h);i+=4+n\n return r\n' +
    'with zipfile.ZipFile(sys.argv[1],"r") as z:\n' +
    ' print(json.dumps({"testzip":z.testzip(),"entries":[{"name":i.filename,"mode":(i.external_attr>>16)&0o177777,"isDir":i.is_dir(),"comment":i.comment.decode("latin1"),"extraIds":xids(i.extra),"flagBits":i.flag_bits} for i in z.infolist()]}))';
  return JSON.parse(runPython(['-c', script, zipPath])) as ZipOracleOut;
}

async function extractZip(zipPath: string, outDir: string): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  runPython(['-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zipPath, outDir]);
  return outDir;
}

function makeBaseFs(): core.ExportFsOps {
  return {
    mkdir: async (d, o) => void (await fs.mkdir(d, o)),
    writeStream: async (f, chunks, m) => {
      const fh = await fs.open(f, 'wx', m);
      let n = 0;
      try {
        for (const ch of chunks) {
          const b = typeof ch === 'string' ? UTF8.encode(ch) : ch;
          n += b.byteLength;
          await fh.writeFile(b);
        }
        return n;
      } finally {
        await fh.close();
      }
    },
    rename: async (a, b) => void (await fs.rename(a, b)),
    rm: async (t) => void (await fs.rm(t, { recursive: true, force: true, maxRetries: 5 })),
    exists: (t) =>
      fs.access(t).then(
        () => true,
        () => false,
      ),
    isDirectory: (t) =>
      fs.stat(t).then(
        (s) => s.isDirectory(),
        () => false,
      ),
    chmod: async (t, mode) => void (await fs.chmod(t, mode)),
    modeOf: (t) =>
      fs.stat(t).then(
        (s) => s.mode & 0o777,
        () => null,
      ),
  };
}

test('REQ-EXP-203, REQ-EXP-204: single-session folder, multi-session zip, and -2..-99 collision handling', async () => {
  assert.equal(core.formatUtcStamp(EXPORT_UTC), '20261209T021000Z');
  await withStoreDest(async (dir, dest, store) => {
    const [s1, s2] = [makeSession('sess-1', 'claude-code', '1', '2026-12-01T10:00:00.000Z'), makeSession('sess-2', 'codex', '2', '2026-12-01T11:00:00.000Z')];
    const r1 = await runExp(store, dest, 'markdown', [s1]);
    assert.equal(r1.isZip, false);
    assert.equal(r1.folderName, 'viewsesh-export-20261209T021000Z');
    assert.equal((await fs.stat(r1.outputPath)).isDirectory(), true);
    const r2 = await runExp(store, dest, 'markdown', [s1, s2]);
    assert.equal(r2.isZip, true);
    assert.equal(r2.folderName, 'viewsesh-export-20261209T021000Z-2');
    assert.equal((await fs.stat(r2.outputPath)).isFile(), true);
    await assert.rejects(() => fs.stat(path.join(dest, r2.folderName)));
    await fs.writeFile(path.join(dest, 'viewsesh-export-20261209T021000Z-3.partial'), 'x');
    const r3 = await runExp(store, dest, 'json', [s1]);
    assert.equal(r3.folderName, 'viewsesh-export-20261209T021000Z-4');
    const fullDest = path.join(dir, 'full');
    await fs.mkdir(path.join(fullDest, 'viewsesh-export-20261209T021000Z'), { recursive: true });
    for (let n = 2; n <= 99; n += 1) await fs.writeFile(path.join(fullDest, `viewsesh-export-20261209T021000Z-${n}.zip`), '');
    await assert.rejects(() => runExp(store, fullDest, 'json', [s1]));
  });
});

test('REQ-EXP-205, REQ-EXP-208: deterministic transcript order (multi-parent, cycles, unparsed) and session stems', () => {
  const mkT = (id: string, seqs: number[], parentLinks?: { parentIdentity: string; spawnSeq: number }[]): core.ExportTranscriptInput => ({
    identity: id,
    versionKey: { file: core.hashBytes(UTF8.encode(id)) },
    versionIndex: 1,
    versionCount: 1,
    parentLinks,
    records: seqs.map((seq) => makeRecord({ seq, locator: { line: seq, offset: seq }, kind: seq === 99 ? 'unparsed' : 'message' })),
  });
  const ordered = core.orderTranscripts([
    mkT('cyc-b', [1], [{ parentIdentity: 'cyc-a', spawnSeq: 1 }]),
    mkT(
      'child-multi',
      [1],
      [
        { parentIdentity: 'root-a', spawnSeq: 5 },
        { parentIdentity: 'root-b', spawnSeq: 5 },
      ],
    ),
    mkT('child-2', [1], [{ parentIdentity: 'root-a', spawnSeq: 2 }]),
    mkT('root-b', [1, 5]),
    mkT('cyc-a', [1], [{ parentIdentity: 'cyc-b', spawnSeq: 1 }]),
    mkT('child-1', [1], [{ parentIdentity: 'root-a', spawnSeq: 1 }]),
    mkT('root-a', [1, 2, 99]),
  ]);
  assert.deepEqual(
    ordered.map((t) => t.identity),
    ['root-a', 'child-1', 'child-2', 'root-b', 'child-multi', 'cyc-a', 'cyc-b'],
  );
  const stemmed = core.orderAndStemSessions([
    makeSession('none', 'claude-code', '0', null),
    makeSession('tie-b', 'codex', 'b', '2026-12-01T10:00:00.000Z'),
    makeSession('tie-a', 'claude-code', 'a', '2026-12-01T10:00:00.000Z'),
    makeSession('early', 'cursor-cli', '9', '2026-12-01T09:00:00.000Z'),
  ]);
  assert.deepEqual(
    stemmed.map((s) => s.stem),
    ['0001-cursor-cli-999999999999', '0002-claude-code-aaaaaaaaaaaa', '0003-codex-bbbbbbbbbbbb', '0004-claude-code-000000000000'],
  );
});

test('REQ-EXP-206, REQ-EXP-207, REQ-EXP-209, REQ-EXP-210, REQ-EXP-211, REQ-EXP-226, REQ-EXP-021: sidecars, batch custody, indexes, and zero DB output', async () => {
  await withStoreDest(async (dir, dest, store) => {
    assert.throws(() => store.appendCustodyBatch([]), RangeError);
    const [blobsBefore, filesBefore, headBefore] = [store.countBlobs(), store.countSourceFiles(), store.verifyCustodyChain()];
    const [s1, s2] = [makeSession('s-one', 'claude-code', 'a', '2026-12-01T10:00:00.000Z'), makeSession('s-two', 'codex', 'b', '2026-12-01T11:00:00.000Z')];
    const res = await runExp(store, dest, 'markdown', [s1, s2]);
    assert.equal(res.isZip, true);
    assert.match(res.zipSha256 ?? '', core.SHA256_HEX_RE);
    assert.equal(res.indexFile, 'index.md');
    assert.match(res.indexSha256 ?? '', core.SHA256_HEX_RE);
    assert.equal(res.sessions.length, 2);
    assert.equal(res.setAnchor.seq, headBefore.headSeq);
    assert.equal(res.sessions[0]?.custodySeq, headBefore.headSeq + 1);
    assert.equal(res.sessions[1]?.custodySeq, headBefore.headSeq + 2);
    assert.equal(res.batchCustodySeq, headBefore.headSeq + 3);
    assert.equal(store.countBlobs(), blobsBefore);
    assert.equal(store.countSourceFiles(), filesBefore);
    const after = store.verifyCustodyChain({ seq: res.batchCustodySeq!, entryHash: res.batchCustodyEntryHash! });
    assert.equal(after.ok, true);
    assert.equal(after.count, headBefore.count + 3);
    const roDb = new DatabaseSync(path.join(dir, 'lib', 'viewsesh.db'), { readOnly: true });
    try {
      const row = roDb.prepare('SELECT entry_json FROM custody_log WHERE seq = ?').get(res.batchCustodySeq!) as { entry_json: string };
      const bEntry = JSON.parse(row.entry_json) as {
        event: string;
        outputs: { exports: { seq: number; entry_hash: string }[]; index: { name: string; hash: string }; container: { name: string; hash: string } };
      };
      assert.equal(bEntry.event, 'export-batch');
      assert.equal(bEntry.outputs.exports.length, 2);
      assert.equal(bEntry.outputs.index.hash, res.indexSha256);
      assert.equal(bEntry.outputs.container.hash, res.zipSha256);
    } finally {
      roDb.close();
    }
    const exMd = await extractZip(res.outputPath, path.join(dir, 'ex-md'));
    const data1 = JSON.parse(await fs.readFile(path.join(exMd, res.folderName, res.sessions[0]!.dataFile), 'utf8')) as {
      manifest: {
        v: number;
        scope: string;
        content: {
          adapters: { name: string; version: string }[];
          incomplete: unknown[];
          files: unknown[];
          sets: unknown[];
          transcripts: { identity: string; versions: { key: unknown; adapter: unknown; limits: unknown; engine: unknown; records: string[] }[] }[];
          relations: unknown[];
          observations: unknown[];
        };
        custody: { anchor: { seq: number; entry_hash: string } };
      };
    };
    assert.equal(data1.manifest.v, 1);
    assert.equal(data1.manifest.scope, 'export');
    assert.equal(data1.manifest.content.adapters.length, 1);
    assert.ok(Array.isArray(data1.manifest.content.incomplete) && Array.isArray(data1.manifest.content.files) && Array.isArray(data1.manifest.content.sets));
    assert.ok(Array.isArray(data1.manifest.content.relations) && Array.isArray(data1.manifest.content.observations));
    assert.equal(data1.manifest.content.transcripts[0]?.versions[0]?.records.length, 1);
    assert.equal(data1.manifest.custody.anchor.seq, res.setAnchor.seq);
    const idxMd = await fs.readFile(path.join(exMd, res.folderName, 'index.md'), 'utf8');
    assert.ok(idxMd.includes('time_range (derived: min-max-parsed-ts):') && idxMd.includes('2026-12-01T10:00:00.000Z'));
    assert.ok(idxMd.includes(res.sessions[0]!.sessionContentRoot) && idxMd.includes(res.sessions[0]!.exportContentRoot));
    const sc2 = JSON.parse(await fs.readFile(path.join(exMd, res.folderName, res.sessions[1]!.custodyFile), 'utf8')) as {
      set_chain: { seq: number; entry_hash: string }[];
    };
    assert.equal(sc2.set_chain.length, 1);
    assert.equal(sc2.set_chain[0]?.seq, res.sessions[0]!.custodySeq);
    assert.equal(sc2.set_chain[0]?.entry_hash, res.sessions[0]!.custodyEntryHash);
    const jZip = await runExp(store, dest, 'json', [s1, s2], { exportTimeUtc: '2026-12-09T02:10:30.000Z' });
    const exJson = await extractZip(jZip.outputPath, path.join(dir, 'ex-json'));
    const idxJson = JSON.parse(await fs.readFile(path.join(exJson, jZip.folderName, 'index.json'), 'utf8')) as {
      sessions: { time_range_derived: { first: string; method: string }; export_entry_seq: number }[];
    };
    assert.equal(idxJson.sessions.length, 2);
    assert.equal(idxJson.sessions[0]?.time_range_derived.method, 'min-max-parsed-ts');
    assert.equal(idxJson.sessions[0]?.export_entry_seq, jZip.sessions[0]!.custodySeq);
    const single = await runExp(store, dest, 'markdown', [s1], { exportTimeUtc: '2026-12-09T02:11:00.000Z' });
    const sidecar = JSON.parse(await fs.readFile(path.join(single.outputPath, single.sessions[0]!.custodyFile), 'utf8')) as {
      entry: { event: string; seq: number; outputs: { files: { hash: string; first_page: null; last_page: null }[] } };
      set_chain: unknown[];
    };
    assert.equal(sidecar.entry.event, 'export');
    assert.equal(sidecar.entry.seq, single.sessions[0]!.custodySeq);
    assert.equal(
      sidecar.entry.outputs.files.every((f) => core.SHA256_HEX_RE.test(f.hash) && f.first_page === null && f.last_page === null),
      true,
    );
    assert.deepEqual(sidecar.set_chain, []);
    const multiTr: core.ExportSessionInput = {
      harness: 'claude-code',
      nativeId: 'multi-tr',
      sessionContentRoot: '7'.repeat(64),
      transcripts: [
        {
          identity: 'child-a',
          versionKey: { file: '1'.repeat(64) },
          versionIndex: 1,
          versionCount: 1,
          parentLinks: [{ parentIdentity: 'root-b', spawnSeq: 1 }],
          records: [makeRecord({ seq: 1, contentText: 'child-body' })],
        },
        {
          identity: 'root-b',
          versionKey: { file: '2'.repeat(64) },
          versionIndex: 1,
          versionCount: 1,
          records: [makeRecord({ seq: 1, contentText: 'root-body' })],
        },
      ],
    };
    const mtRes = await runExp(store, dest, 'markdown', [multiTr], { exportTimeUtc: '2026-12-09T02:11:30.000Z' });
    const mtData = JSON.parse(await fs.readFile(path.join(mtRes.outputPath, mtRes.sessions[0]!.dataFile), 'utf8')) as {
      manifest: { content: { transcripts: { identity: string }[] } };
    };
    assert.deepEqual(
      mtData.manifest.content.transcripts.map((t) => t.identity),
      ['child-a', 'root-b'],
    );
    const mtMd = await fs.readFile(path.join(mtRes.outputPath, mtRes.sessions[0]!.sessionFile), 'utf8');
    assert.ok(mtMd.indexOf('` root-b `') < mtMd.indexOf('` child-a `'));
  });
});

test('REQ-EXP-212, REQ-EXP-213, REQ-EXP-214, REQ-EXP-215, REQ-EXP-218, REQ-EXP-219, REQ-PRV-027: Markdown layout, provenance, ms time, locators, attestation', async () => {
  assert.equal(core.MARKDOWN_EXPORT_METHOD, 'markdown-export-v1');
  assert.equal(core.CONTENT_RENDERER_VERSION, '1');
  assert.deepEqual(core.TEXT_RENDERER_TRANSFORMATIONS, ['json-unescape', 'code-point-marker', 'invalid-byte-marker']);
  assert.ok(core.CONTENT_RENDERER_TRANSFORMATIONS.includes('markdown'));
  assert.equal(
    core.EXPORT_ATTESTATION_STATEMENT,
    'viewsesh attests that these bytes match the hashes it recorded at ingest. That shows no change since ingest only when checked against a copy of those hashes kept outside the library. It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data.',
  );
  await withStoreDest(async (_dir, dest, store) => {
    const rec = makeRecord({
      locator: { line: 1, key: 'hostile `https://evil.example`' },
      contentText: 'Print numbers\n\n```python\nfor n in range(1, 3):\n\tprint(n)\n```',
      markers: ['custom-note'],
    });
    const minRec = makeRecord({
      seq: 2,
      locator: { line: 2, offset: 50 },
      tsRaw: '2026-12-01T10:05Z',
      tsUtc: '2026-12-01T10:05:00.000Z',
      tsPrecision: 'min',
      contentText: 'minute precision',
    });
    const secInvRec = makeRecord({
      seq: 3,
      locator: { line: 3, offset: 70 },
      tsRaw: '2026-12-01T10:02:05Z',
      tsUtc: '2026-12-01T10:02:05.000Z',
      tsPrecision: 's',
      recordSha256: '0'.repeat(64),
      contentText: 'inverted and hash mismatch',
    });
    const emptyRec = makeRecord({
      seq: 4,
      locator: { line: 4, offset: 90 },
      tsRaw: null,
      tsUtc: null,
      tsPrecision: 'none',
      tsZoneSource: 'none',
      contentText: null,
      contentByteLength: 0,
      contentLineCount: 0,
      kind: 'unparsed',
      role: 'none',
    });
    const s1 = makeSession('md-sess', 'claude-code', 'c', '2026-12-01T10:00:00.123Z', [rec, minRec, secInvRec, emptyRec]);
    const res = await runExp(store, dest, 'markdown', [s1], { zone: 'UTC', tzdataVersion: '2026a', icuVersion: '77.1', fullRecords: true });
    const mdBytes = await fs.readFile(path.join(res.outputPath, res.sessions[0]!.sessionFile));
    assert.notDeepEqual(Array.from(mdBytes.slice(0, 3)), [0xef, 0xbb, 0xbf]);
    const md = new TextDecoder('utf-8', { fatal: true }).decode(mdBytes);
    assert.equal(md.includes('\r'), false);
    assert.ok(md.startsWith('---\nformat: "viewsesh-markdown-export"\nmethod: "markdown-export-v1"\n'));
    assert.ok(md.includes('\n# Session 1 of 1:') && md.includes('\n## Transcript 1 of 1:') && md.includes('Version 1 of 1; 4 records.'));
    assert.ok(
      md.includes('`` hostile `https://evil.example` ``') && md.includes('10:00:00.123 UTC') && md.includes('(` ms `, zone ` written `, ` recorded `)'),
    );
    assert.ok(md.includes('- time as written (asserted by writer): ') && md.includes('` 2026-12-01 10:05 UTC `') && md.includes('` 2026-12-01 10:02:05 UTC `'));
    assert.equal(md.includes('10:02:05.000') || md.includes('10:05:00'), false);
    assert.ok(md.includes('- markers: ` custom-note `') && md.includes('` inversion `') && md.includes('hash-mismatch (stored '));
    const sec4 = md.split('\n### 4.')[1] ?? '';
    assert.ok(sec4.includes('` unparsed `') && !sec4.includes('` inversion `'));
    assert.ok(md.includes('- model (asserted by writer): ` synthetic-model `'));
    assert.ok(
      md.includes(`custody_anchor: "log seq ${res.setAnchor.seq} (before this export set)"`) && md.includes(`export_entry_seq: ${res.sessions[0]!.custodySeq}`),
    );
    assert.ok(md.includes(`data_file_sha256: "${res.sessions[0]!.files[1]!.sha256}"`) && md.includes('{"type":"user"'));
    assert.ok(md.includes('- locator range: ') && md.includes('` line 4, offset 90 `'));
    assert.ok(md.includes(`- record hash: \` ${rec.recordSha256} \``) && md.includes('tzdata: "2026a"') && md.includes('icu: "77.1"'));
    assert.ok(md.includes('[not shown:') && md.includes('\n## About this export\n') && md.includes(core.EXPORT_ATTESTATION_STATEMENT));
    for (const bad of ['authentic', 'verified evidence', 'admissible', 'forensically sound']) assert.equal(md.toLowerCase().includes(bad), false);
    const resDef = await runExp(store, dest, 'markdown', [s1], { exportTimeUtc: '2026-12-09T02:10:15.000Z', fullRecords: false });
    const mdDef = await fs.readFile(path.join(resDef.outputPath, resDef.sessions[0]!.sessionFile), 'utf8');
    const [sec1 = '', secLast = ''] = [mdDef.split('\n### 2.')[0] ?? '', mdDef.split('\n### 4.')[1] ?? ''];
    assert.equal(sec1.includes('{"type":"user"'), false);
    assert.ok(secLast.includes('{"type":"user"'));
  });
});

test('REQ-EXP-216, REQ-EXP-005, REQ-EXP-006, REQ-EXP-007, REQ-SEC-256: allow-listed HTML export, 64 MiB chunking, CSP, provenance, and script-free index.html', async () => {
  assert.equal(core.EXPORT_HTML_DATA_BLOCK_MAX_BYTES, 64 * 1024 * 1024);
  assert.ok(
    core.HTML_ALLOWLIST_TAGS.has('p') &&
      core.HTML_ALLOWLIST_TAGS.has('pre') &&
      !core.HTML_ALLOWLIST_TAGS.has('script') &&
      !core.HTML_ALLOWLIST_TAGS.has('a') &&
      !core.HTML_ALLOWLIST_TAGS.has('img'),
  );
  assert.equal(
    core.buildSessionHtmlCsp('SCRHASH', 'STLHASH'),
    "default-src 'none'; script-src 'sha256-SCRHASH'; style-src 'sha256-STLHASH'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'",
  );
  assert.equal(
    core.buildIndexHtmlCsp('STLHASH'),
    "default-src 'none'; style-src 'sha256-STLHASH'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'",
  );
  const hostile = '# Title\n\n<script>alert(1)</script><img src="https://evil.example/x" onerror="alert(2)"> [click](javascript:alert(3)) & </script>\u2028';
  const safeHtml = core.renderContentToSafeHtml(hostile);
  const safeParts = safeHtml.split('<').slice(1);
  assert.equal(
    safeParts.every((s) => {
      const gt = s.indexOf('>');
      if (gt < 1) return false;
      const raw = s.slice(0, gt);
      const name = raw.startsWith('/') ? raw.slice(1) : raw;
      return /^[a-z][a-z0-9]*$/i.test(name) && core.HTML_ALLOWLIST_TAGS.has(name.toLowerCase());
    }),
    true,
  );
  assert.equal(safeHtml.includes('<script') || safeHtml.includes('<img') || safeHtml.includes('<a '), false);
  assert.ok(safeHtml.includes('<h4>Title</h4>') && safeHtml.includes('&lt;script&gt;') && core.escapeHtml('<a&"\'>').includes('&lt;a&amp;&quot;&#39;&gt;'));
  assert.ok(core.renderContentToSafeHtml(`${'> '.repeat(35)}deep`).includes('[nesting limit exceeded: &gt;32 levels]'));
  await withStoreDest(async (dir, dest, store) => {
    const rec2 = makeRecord({ seq: 2, locator: { line: 9, offset: 42 }, contentText: 'tail', markers: ['html-note'] });
    const s1 = makeSession('html-1</script>\u2028', 'claude-code', 'd', '2026-12-01T10:00:00.123Z', [makeRecord({ contentText: hostile }), rec2]);
    const r1 = await runExp(store, dest, 'html', [s1], { tzdataVersion: '2026a', icuVersion: '77.1', htmlDataBlockMaxBytes: 400 });
    const html = await fs.readFile(path.join(r1.outputPath, r1.sessions[0]!.sessionFile), 'utf8');
    assert.ok(
      html.includes("default-src 'none'; script-src 'sha256-") && html.includes('id="viewsesh-export-data-0"') && html.includes('id="viewsesh-export-data-1"'),
    );
    assert.ok(
      html.includes('Version 1 of 1') && html.includes('"form":"formatted"') && html.includes('model (asserted by writer): <code>synthetic-model</code>'),
    );
    assert.ok(
      html.includes('markers: <code>html-note</code>') &&
        html.includes('"transcript":"claude-code:html-1') &&
        html.includes('"locator":{"line":9,"offset":42}'),
    );
    assert.ok(html.includes('"markers":["html-note"]') && html.includes('"seq":2') && html.includes('"model":"synthetic-model"'));
    assert.ok(html.includes('\\u003c/script\\u003e') && html.includes('[not shown:') && html.includes(`log seq ${r1.setAnchor.seq} (before this export set)`));
    assert.ok(html.includes(`export entry seq: ${r1.sessions[0]!.custodySeq}`) && html.includes(r1.sessions[0]!.files[1]!.sha256));
    assert.equal(html.includes('<img src="https://evil.example'), false);
    assert.ok(html.includes('10:00:00.123 UTC') && html.includes('"ts_precision":"ms"') && html.includes('"ts_zone_source":"written"'));
    assert.ok(html.includes('locator range: <code>line 1, offset 0</code> to <code>line 9, offset 42</code>'));
    assert.ok(html.includes('tzdata 2026a, icu 77.1') && html.includes('\\u2028') && html.includes(core.EXPORT_ATTESTATION_STATEMENT));
    const s2 = makeSession('html-2', 'codex', 'e', '2026-12-01T11:00:00.000Z');
    const r2 = await runExp(store, dest, 'html', [s1, s2], { exportTimeUtc: '2026-12-09T02:12:00.000Z' });
    const exDir = await extractZip(r2.outputPath, path.join(dir, 'extracted'));
    const idxHtml = await fs.readFile(path.join(exDir, r2.folderName, 'index.html'), 'utf8');
    assert.equal(idxHtml.includes('<script') || idxHtml.includes('script-src'), false);
    assert.ok(idxHtml.includes("default-src 'none'; style-src 'sha256-") && idxHtml.includes(`href="${r2.sessions[0]!.sessionFile}"`));
    assert.ok(
      idxHtml.includes('time_range derived:') && idxHtml.includes(r2.sessions[0]!.sessionContentRoot) && idxHtml.includes(r2.sessions[0]!.exportContentRoot),
    );
  });
});

test('REQ-EXP-217, REQ-SEC-255: JSON data file round-trips valid UTF-8, invalid bytes, lone-surrogate nativeId, and escapes control chars', async () => {
  const sample = '<>&\b\f\r\u2028\u2029\u0000\u001b\u200b\u202e\ufeff';
  const escaped = core.escapeExportJson({ msg: sample });
  assert.equal(
    escaped.includes('<') || escaped.includes('>') || escaped.includes('&') || escaped.includes('\\b') || escaped.includes('\\f') || escaped.includes('\\r'),
    false,
  );
  for (const seq of ['\\u003c', '\\u003e', '\\u0026', '\\u0008', '\\u000c', '\\u000d', '\\u2028', '\\u2029', '\\u001b', '\\u200b', '\\u202e', '\\ufeff'])
    assert.ok(escaped.includes(seq), `missing ${seq}`);
  assert.equal((JSON.parse(escaped) as { msg: string }).msg, sample);
  await withStoreDest(async (_dir, dest, store) => {
    const [validBytes, invalidBytes] = [UTF8.encode('{"msg":"<script>&\u202e"}'), new Uint8Array([0x7b, 0xff, 0xfe, 0x00, 0x7d])];
    const s1 = makeSession('lone-\ud800-id', 'claude-code', 'f', '2026-12-01T10:00:00.000Z', [
      makeRecord({ seq: 1, bytes: validBytes }),
      makeRecord({ seq: 2, locator: { line: 2, offset: 30 }, bytes: invalidBytes }),
    ]);
    const res = await runExp(store, dest, 'json', [s1]);
    const rawJson = await fs.readFile(path.join(res.outputPath, res.sessions[0]!.sessionFile), 'utf8');
    assert.equal(rawJson.includes('<') || rawJson.includes('\u202e'), false);
    const parsed = JSON.parse(rawJson) as { session: { native_id: { hex: string; text?: string } }; records: { bytes: { utf8?: string; base64?: string } }[] };
    assert.equal('text' in parsed.session.native_id, false);
    assert.ok(parsed.session.native_id.hex.length > 0);
    assert.deepEqual(UTF8.encode(parsed.records[0]!.bytes.utf8!), validBytes);
    assert.deepEqual(new Uint8Array(Buffer.from(parsed.records[1]!.bytes.base64!, 'base64')), invalidBytes);
  });
});

test('REQ-EXP-220: byte-identical session, data, and index files across different runtimes (app vs CLI)', async () => {
  await withTempDir(async (dir) => {
    const [storeA, storeB, outA, outB] = [
      openSeededStore(path.join(dir, 'a')),
      openSeededStore(path.join(dir, 'b')),
      path.join(dir, 'out-a'),
      path.join(dir, 'out-b'),
    ];
    await fs.mkdir(outA, { recursive: true });
    await fs.mkdir(outB, { recursive: true });
    try {
      const [s1, s2] = [makeSession('det-1', 'claude-code', '1', '2026-12-01T10:00:00.000Z'), makeSession('det-2', 'codex', '2', '2026-12-01T11:00:00.000Z')];
      const opts = { tzdataVersion: '2026a', icuVersion: '77.1' };
      const rApp = await runExp(storeA, outA, 'markdown', [s1], { ...opts, context: RUNTIME_APP });
      const rCli = await runExp(storeB, outB, 'markdown', [s1], { ...opts, context: RUNTIME_CLI });
      assert.equal(rApp.sessions.length, 1);
      assert.equal(rCli.sessions.length, 1);
      assert.deepEqual(
        await fs.readFile(path.join(rApp.outputPath, rApp.sessions[0]!.sessionFile)),
        await fs.readFile(path.join(rCli.outputPath, rCli.sessions[0]!.sessionFile)),
      );
      assert.deepEqual(
        await fs.readFile(path.join(rApp.outputPath, rApp.sessions[0]!.dataFile)),
        await fs.readFile(path.join(rCli.outputPath, rCli.sessions[0]!.dataFile)),
      );
      const cA = JSON.parse(await fs.readFile(path.join(rApp.outputPath, rApp.sessions[0]!.custodyFile), 'utf8')).entry as Record<string, unknown>;
      const cB = JSON.parse(await fs.readFile(path.join(rCli.outputPath, rCli.sessions[0]!.custodyFile), 'utf8')).entry as Record<string, unknown>;
      assert.notEqual(cA.runtime, cB.runtime);
      assert.deepEqual({ ...cA, runtime: 'x' }, { ...cB, runtime: 'x' });
      const mApp = await runExp(storeA, outA, 'markdown', [s1, s2], { ...opts, exportTimeUtc: '2026-12-09T02:13:00.000Z', context: RUNTIME_APP });
      const mCli = await runExp(storeB, outB, 'markdown', [s1, s2], { ...opts, exportTimeUtc: '2026-12-09T02:13:00.000Z', context: RUNTIME_CLI });
      assert.equal(mApp.indexSha256, mCli.indexSha256);
    } finally {
      storeA.close();
      storeB.close();
    }
  });
});

test('REQ-SEC-250, REQ-SEC-251: sanitized export names, final-filename <=100 check, and Python zipfile oracle (including Zip64)', async () => {
  assert.throws(() => core.sanitizeExportSegment('../evil'));
  assert.throws(() => core.sanitizeExportSegment('CON'));
  assert.throws(() => core.sanitizeExportSegment('a\0b'));
  assert.equal(core.sanitizeExportSegment('claude-code'), 'claude-code');
  assert.throws(() => core.validateZipEntryName('../escape.txt', 'viewsesh-export-20261209T021000Z'));
  assert.throws(() => core.validateZipEntryName('viewsesh-export-20261209T021000Z/a\\b', 'viewsesh-export-20261209T021000Z'));
  await withStoreDest(async (dir, dest, store) => {
    await assert.rejects(() => runExp(store, dest, 'markdown', [makeSession('ok', 'a'.repeat(75), '3', '2026-12-01T10:00:00.000Z')]));
    const [s1, s2] = [
      makeSession('../CON/evil:\0\u202e', 'claude-code', '3', '2026-12-01T10:00:00.000Z'),
      makeSession('..\\NUL\\LPT1', 'codex', '4', '2026-12-01T11:00:00.000Z'),
    ];
    const res = await runExp(store, dest, 'markdown', [s1, s2], { zip64Threshold: 64 });
    const oracle = runPythonZipOracle(res.outputPath);
    assert.equal(oracle.testzip, null);
    assert.ok(oracle.entries.length >= 7);
    const seenLower = new Set<string>();
    for (const e of oracle.entries) {
      assert.equal(e.isDir, false);
      assert.equal(e.comment, '');
      assert.equal(
        e.extraIds.every((id) => id === 1),
        true,
      );
      assert.equal(e.flagBits & 0x800, 0);
      assert.equal(e.mode, 0o100600);
      assert.ok(e.name.startsWith(`${res.folderName}/`));
      for (const seg of e.name.split('/')) assert.match(seg, core.EXPORT_NAME_COMPONENT_RE);
      assert.equal(seenLower.has(e.name.toLowerCase()), false);
      seenLower.add(e.name.toLowerCase());
    }
    const [fa, fb, z64Path] = [path.join(dir, 'a.txt'), path.join(dir, 'b.txt'), path.join(dir, 'z64.zip')];
    await fs.writeFile(fa, 'alpha');
    await fs.writeFile(fb, 'beta');
    const entries = [
      { name: 'viewsesh-export-20261209T021000Z/a.txt', filePath: fa },
      { name: 'viewsesh-export-20261209T021000Z/b.txt', filePath: fb },
    ];
    const sz = await core.writeDeterministicZipStream(z64Path, entries, {
      exportFolderName: 'viewsesh-export-20261209T021000Z',
      utcStamp: '20261209T021000Z',
      zip64EntryThreshold: 1,
    });
    assert.ok(sz > 0);
    assert.equal(runPythonZipOracle(z64Path).testzip, null);
  });
});

test('REQ-SEC-252, REQ-SEC-253, REQ-SEC-254, REQ-SEC-264: front matter grammar, hostile Markdown, Setext H2, embedded URLs, and byte-range markers', async () => {
  for (const cp of [0x00, 0x1b, 0x200b, 0x202e, 0x2066, 0xfeff, 0x00a0, 0xe0041]) assert.equal(core.isMarkedCodePoint(cp), true);
  for (const cp of [0x09, 0x0a, 0x20]) assert.equal(core.isMarkedCodePoint(cp), false);
  const bad = core.renderBytesWithMarkers(new Uint8Array([0x61, 0xff, 0xff, 0xff, 0x00, 0x62]));
  assert.equal(bad.validUtf8, false);
  assert.equal(bad.text.includes('\ufffd'), false);
  assert.ok(bad.text.includes('[0xFF x3 bytes 1..4]') && bad.text.includes('[U+0000]'));
  assert.ok(core.renderStringWithMarkers('a\u202e\u202eb').includes('[U+202E x2 bytes 1..7]'));
  assert.ok(core.MARKDOWN_ALLOWED_LANGUAGES.has('python') && !core.MARKDOWN_ALLOWED_LANGUAGES.has('mermaid') && !core.MARKDOWN_ALLOWED_LANGUAGES.has('math'));
  assert.equal(core.formatCodeSpan(''), '` [empty] `');
  assert.equal(core.formatCodeSpan('   '), '` [U+0020 x3] `');
  assert.equal(core.formatCodeSpan('\t'), '` \t `');
  assert.ok(core.formatCodeSpan('```tick```').startsWith('```` ') && core.formatCodeSpan('line1\nline2').includes('[U+000A]'));
  const fenced = core.formatFencedBlock('````\n\tindented', 'mermaid', 4);
  assert.ok(fenced.includes('`````text\n') && fenced.includes('    indented'));
  const hostileMd = [
    '# Forged H1',
    'Forged Setext H1',
    '===',
    'Forged Setext H2',
    '---',
    '',
    '---',
    '1. ordered item',
    '- [x] task item',
    'Visit (https://evil.example/x), "www.evil.example", user@evil.example, 192.0.2.1:8080, evil.com/path, and example.fr/a.',
    'Embedded url=https://evil.example/x src="https://evil.example/a" see:www.evil.example mailto=user@evil.example //evil.example/x foo/https://evil.com a+https://evil.com bar|https://evil.com foo/www.evil.com evil.online/x evil.site evil.wiki evil.law evil.software evil.google evil.website xn--d1acufc.xn--p1ai',
    '<script>alert(1)</script> and &#x202E; and &#x110000;',
    '<div>',
    'multi-line hostile html',
    '</div>',
    '[click](javascript:alert(1)) ![pic](https://evil.example/a.png)',
    '```mermaid',
    'graph TD; A-->B',
    '```',
  ].join('\n');
  const quoted = core.renderContentToMarkdownQuote(hostileMd);
  assert.ok(
    quoted
      .split('\n')
      .slice(0, -1)
      .every((l) => l.startsWith('>')),
  );
  assert.equal(quoted.includes('\n> # ') || quoted.includes('\n> ---') || quoted.includes('```mermaid'), false);
  const exp = [
    '> #### ',
    '> #### Forged Setext H1',
    '> ##### Forged Setext H2',
    '>\n> ***',
    '\\(` https://evil.example/x `\\)',
    '\\"` www.evil.example `\\"',
    '` user@evil.example `',
    '` 192.0.2.1:8080 `',
    '` evil.com/path `',
    '` example.fr/a `',
    'url\\=` https://evil.example/x `',
    'src\\=\\"` https://evil.example/a `\\"',
    'see\\:` www.evil.example `',
    'mailto\\=` user@evil.example `',
    '` //evil.example/x `',
    'foo\\/` https://evil.com `',
    'a\\+` https://evil.com `',
    'bar\\|` https://evil.com `',
    'foo\\/` www.evil.com `',
    '` evil.online/x `',
    '` evil.site `',
    '` evil.wiki `',
    '` evil.law `',
    '` evil.software `',
    '` evil.google `',
    '` evil.website `',
    '` xn--d1acufc.xn--p1ai `',
    '` <script> `',
    '> ```text\n> <div>\n> multi-line hostile html\n> </div>\n> ```',
    '\\&\\#x202E\\;',
    'javascript:alert(1)',
  ];
  for (const s of exp) assert.ok(quoted.includes(s), `missing ${s}`);
  assert.ok(core.escapeMarkdownText('a*b_c').includes('\\*'));
  assert.ok(core.renderContentToMarkdownQuote('> '.repeat(35) + 'deep').includes('```text'));
  await withStoreDest(async (_dir, dest, store) => {
    const s1 = makeSession('hostile-frontmatter-sentinel', 'claude-code', '8', '2026-12-01T10:00:00.000Z');
    const res = await runExp(store, dest, 'markdown', [s1], { context: { ...RUNTIME_CLI, buildHash: 'bad"hash\nline' } });
    const md = await fs.readFile(path.join(res.outputPath, res.sessions[0]!.sessionFile), 'utf8');
    const fm = md.split('\n---\n', 2)[0]?.replace(/^---\n/, '') ?? '';
    assert.equal(fm.includes('hostile-frontmatter-sentinel'), false);
    for (const line of fm.split('\n')) {
      const m = /^[a-z0-9_]+: (true|false|\d+|"([A-Za-z0-9 ._:/()+-]+)")$/.exec(line);
      assert.ok(m, `REQ-SEC-253 violation in front matter line: ${line}`);
    }
  });
});

test('REQ-SEC-258, REQ-SEC-259, REQ-SEC-260, REQ-SEC-265: atomic rollback, hashed failure logs, streaming, head-move, and OS permissions', async () => {
  assert.equal(core.EXPORT_PEAK_MEMORY_BUDGET_BYTES, 512 * 1024 * 1024);
  await withStoreDest(async (dir, dest, store) => {
    const baseFs = makeBaseFs();
    const bigPayload = 'x'.repeat(256 * 1024);
    const bigRecs = Array.from({ length: 8 }, (_, i) => makeRecord({ seq: i + 1, locator: { line: i + 1, offset: i * 260000 }, contentText: bigPayload }));
    const [bigS1, bigS2] = [
      makeSession('big-1', 'claude-code', '6', '2026-12-01T10:00:00.000Z', bigRecs),
      makeSession('big-2', 'codex', '7', '2026-12-01T11:00:00.000Z'),
    ];
    let maxChunks = 0;
    const heapBefore = process.memoryUsage().heapUsed;
    const streamRes = await runExp(store, dest, 'json', [bigS1, bigS2], {
      fsOps: {
        ...baseFs,
        writeStream: async (f, chunks, m) => {
          let count = 0;
          function* countChunks(): Generator<Uint8Array | string> {
            for (const ch of chunks) {
              count += 1;
              yield ch;
            }
          }
          const sz = await baseFs.writeStream(f, countChunks(), m);
          if (count > maxChunks) maxChunks = count;
          return sz;
        },
      },
    });
    assert.ok(maxChunks >= 10, `expected streamed multi-chunk write, saw ${maxChunks}`);
    assert.ok(process.memoryUsage().heapUsed - heapBefore < core.EXPORT_PEAK_MEMORY_BUDGET_BYTES);
    assert.equal(runPythonZipOracle(streamRes.outputPath).testzip, null);
    const s1 = makeSession('sec-1', 'claude-code', '5', '2026-12-01T10:00:00.000Z');
    const head0 = store.verifyCustodyChain();
    const logs: { stage: string; errorCode: string; partialPathHashes: readonly string[] }[] = [];
    let writes = 0;
    await assert.rejects(() =>
      runExp(store, dest, 'markdown', [s1], {
        exportTimeUtc: '2026-12-09T02:14:00.000Z',
        onFailureLog: (e) => logs.push(e),
        fsOps: { ...baseFs, writeStream: async (f, c, m) => (++writes === 2 ? Promise.reject(new Error('injected')) : baseFs.writeStream(f, c, m)) },
      }),
    );
    assert.equal(store.verifyCustodyChain().count, head0.count);
    assert.equal(logs.at(-1)?.partialPathHashes.length, 0);
    const rmLogs: { stage: string; errorCode: string; partialPathHashes: readonly string[] }[] = [];
    const stuckPartial = path.join(dest, 'viewsesh-export-20261209T021430Z.partial');
    await assert.rejects(
      () =>
        runExp(store, dest, 'json', [s1], {
          exportTimeUtc: '2026-12-09T02:14:30.000Z',
          onFailureLog: (e) => rmLogs.push(e),
          fsOps: { ...baseFs, writeStream: async () => Promise.reject(new Error('io-boom')), rm: async () => Promise.reject(new Error('rm-denied')) },
        }),
      new RegExp(stuckPartial.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    );
    assert.deepEqual(rmLogs.at(-1)?.partialPathHashes, [core.hashPath(stuckPartial)]);
    assert.equal(JSON.stringify(rmLogs).includes(dest), false);
    await fs.rm(stuckPartial, { recursive: true, force: true });
    await assert.rejects(() =>
      runExp(store, dest, 'json', [s1], {
        exportTimeUtc: '2026-12-09T02:14:40.000Z',
        fsOps: {
          ...baseFs,
          writeStream: async (f, c, m) => {
            const sz = await baseFs.writeStream(f, c, m);
            if (f.endsWith('.custody.json'))
              store.appendCustodyEntry({ event: 'verify', utc: EXPORT_UTC, context: RUNTIME_CLI, inputs: {}, outputs: { result: 'ok' } });
            return sz;
          },
        },
      }),
    );
    const headCur = store.verifyCustodyChain();
    assert.throws(
      () =>
        store.appendCustodyBatch([{ event: 'verify', utc: EXPORT_UTC, context: RUNTIME_CLI, inputs: {}, outputs: { result: 'ok' } }], {
          seq: headCur.headSeq + 99,
          entryHash: '0'.repeat(64),
        }),
      /Custody log head moved/,
    );
    assert.equal(store.verifyCustodyChain().count, headCur.count);
    const ac = new AbortController();
    await assert.rejects(
      () =>
        runExp(store, dest, 'markdown', [s1], {
          exportTimeUtc: '2026-12-09T02:14:20.000Z',
          signal: ac.signal,
          fsOps: {
            ...baseFs,
            mkdir: async (d, o) => {
              await baseFs.mkdir(d, o);
              ac.abort();
            },
          },
        }),
      /Export cancelled/,
    );
    assert.equal(store.verifyCustodyChain().count, headCur.count);
    const headBeforeZipRm = store.verifyCustodyChain();
    const s2z = makeSession('sec-2z', 'codex', '9', '2026-12-01T11:00:00.000Z');
    await assert.rejects(
      () =>
        runExp(store, dest, 'json', [s1, s2z], {
          exportTimeUtc: '2026-12-09T02:15:30.000Z',
          fsOps: { ...baseFs, rm: async () => Promise.reject(new Error('rm-folder-fail')) },
        }),
      (e: unknown) => e instanceof Error && e.message.includes('.partial') && !e.message.includes('.zip.partial'),
    );
    assert.equal(store.verifyCustodyChain().count, headBeforeZipRm.count + 3);
    const headBeforeRename = store.verifyCustodyChain();
    await assert.rejects(
      () =>
        runExp(store, dest, 'json', [s1], {
          exportTimeUtc: '2026-12-09T02:15:00.000Z',
          fsOps: { ...baseFs, rename: async () => Promise.reject(new Error('rename-fail')) },
        }),
      /\.partial/,
    );
    assert.equal(store.verifyCustodyChain().count, headBeforeRename.count + 1);
    const permDest = path.join(dir, 'perm');
    await fs.mkdir(permDest, { recursive: true });
    assert.equal((await runExp(store, permDest, 'json', [s1], { exportTimeUtc: '2026-12-09T02:16:00.000Z', platform: 'win32' })).permissions, null);
    const notices1: string[] = [];
    const enotsupRes = await runExp(store, permDest, 'json', [s1], {
      exportTimeUtc: '2026-12-09T02:16:30.000Z',
      platform: 'linux',
      onNotice: (m) => notices1.push(m),
      fsOps: { ...baseFs, chmod: async () => Promise.reject(Object.assign(new Error('enotsup'), { code: 'ENOTSUP' })) },
    });
    assert.equal(enotsupRes.permissions, 'not supported');
    assert.equal(notices1.length, 1);
    assert.equal(enotsupRes.permissionsNotice, notices1[0]);
    const scEnotsup = JSON.parse(await fs.readFile(path.join(enotsupRes.outputPath, enotsupRes.sessions[0]!.custodyFile), 'utf8')) as {
      entry: { outputs: { permissions: string } };
    };
    assert.equal(scEnotsup.entry.outputs.permissions, 'not supported');
    const notices2: string[] = [];
    const noopRes = await runExp(store, permDest, 'json', [s1], {
      exportTimeUtc: '2026-12-09T02:16:45.000Z',
      platform: 'linux',
      onNotice: (m) => notices2.push(m),
      fsOps: { ...baseFs, chmod: async () => undefined, modeOf: async () => 0o755 },
    });
    assert.equal(noopRes.permissions, 'not supported');
    assert.equal(notices2.length, 1);
    const scNoop = JSON.parse(await fs.readFile(path.join(noopRes.outputPath, noopRes.sessions[0]!.custodyFile), 'utf8')) as {
      entry: { outputs: { permissions: string } };
    };
    assert.equal(scNoop.entry.outputs.permissions, 'not supported');
    const posixRes = await runExp(store, permDest, 'json', [s1], { exportTimeUtc: '2026-12-09T02:17:00.000Z', platform: 'linux' });
    if (process.platform !== 'win32') {
      assert.equal(posixRes.permissions, 'owner-only');
      assert.equal((await fs.stat(posixRes.outputPath)).mode & 0o777, 0o700);
      assert.equal((await fs.stat(path.join(posixRes.outputPath, posixRes.sessions[0]!.sessionFile))).mode & 0o777, 0o600);
    }
  });
});
