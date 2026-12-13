import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import zlib from 'node:zlib';
import { zstSourceRollout } from '../../../fixtures/synthetic/generators/codex.ts';
import {
  CODEX_ADAPTER_VERSION,
  CODEX_FIELD_CATALOG,
  CODEX_ROLLOUT_TYPES,
  type CustodyRuntimeContext,
  codexAdapter,
  hashBytes,
  ingestDirectory,
  ingestFile,
  LibraryStore,
  parseCodexJsonl,
  SECRET_PATTERN_LIST_VERSION,
} from '../src/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const CODEX_FIX = path.join(ROOT, 'fixtures/synthetic/codex');
const UTF8 = new TextEncoder();
const CTX: CustodyRuntimeContext = {
  osUser: 'fixture-user',
  host: 'fixture-host',
  runtime: 'node/24.24.0',
  toolVersion: '0.1.0',
  buildHash: 'c'.repeat(64),
};
const ING = { adapters: [codexAdapter], context: CTX } as const;

const parseStr = (s: string) => parseCodexJsonl(UTF8.encode(s));

const mkLine = (type: string, payload: Record<string, unknown>, ts: string | null = '2000-01-01T00:00:00.000Z', extra: Record<string, unknown> = {}) => {
  const rec: Record<string, unknown> = {};
  if (ts !== null) rec.timestamp = ts;
  rec.type = type;
  rec.payload = payload;
  Object.assign(rec, extra);
  return `${JSON.stringify(rec)}\n`;
};

const mkMeta = (id: string, sid = id, ts = '2000-01-01T00:00:00.000Z', extra: Record<string, unknown> = {}) =>
  mkLine(
    'session_meta',
    {
      session_id: sid,
      id,
      timestamp: ts,
      cwd: '/synthetic/viewsesh-fixture/test',
      originator: 'fixture-originator',
      cli_version: '0.0.1-fixture',
      source: 'cli',
      model_provider: 'fixture-provider',
      base_instructions: null,
      history_mode: 'legacy',
      ...extra,
    },
    ts,
  );

async function readSingleRollout(caseName: string): Promise<Uint8Array> {
  const inputDir = path.join(CODEX_FIX, caseName, 'input');
  const ents = await fs.readdir(inputDir, { recursive: true, withFileTypes: true });
  const files = ents.filter((e) => e.isFile() && e.name.endsWith('.jsonl')).map((e) => path.join(e.parentPath, e.name));
  assert.equal(files.length, 1, `expected single rollout file in ${caseName}`);
  return new Uint8Array(await fs.readFile(files[0]));
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-codex-'));
  try {
    await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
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

test('REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-036, REQ-ING-037, REQ-ING-038, REQ-SEC-100, REQ-SEC-103, REQ-SEC-104, REQ-SEC-105, REQ-SEC-108: Codex adapter declaration, field catalog, signature matcher, determinism, and zero forbidden imports', async () => {
  assert.equal(codexAdapter.name, 'codex');
  assert.deepEqual([codexAdapter.harness, codexAdapter.version, codexAdapter.retention], ['codex', CODEX_ADAPTER_VERSION, 'unknown']);
  assert.match(codexAdapter.version, /^\d+\.\d+\.\d+$/);
  assert.ok(codexAdapter.claimRules.includes('**/*.jsonl') && codexAdapter.claimRules.includes('**/rollout-*.jsonl.zst'));
  assert.ok(codexAdapter.credentialNames.includes('auth.json'));
  assert.deepEqual(codexAdapter.nativeHashes, []);
  assert.equal(CODEX_ROLLOUT_TYPES.size, 13);
  assert.ok(CODEX_FIELD_CATALOG.length >= 40);
  const sRoles = new Set(['text', 'tool', 'harness', 'none']);
  const rRoles = new Set(['message-text', 'tool-name', 'tool-arguments', 'command-line', 'tool-result', 'command-output', 'other']);
  assert.ok(CODEX_FIELD_CATALOG.every((e) => sRoles.has(e.searchRole) && rRoles.has(e.renderRole) && Number.isInteger(e.tabWidth) && e.tabWidth > 0));
  assert.ok(CODEX_FIELD_CATALOG.some((e) => e.tabWidth === 8));
  for (const p of ['payload.cwd', 'payload.creator_user_id', 'payload.creator_account_id', 'payload.git.branch', 'payload.git.repository_url']) {
    const entry = CODEX_FIELD_CATALOG.find((e) => e.path === p);
    assert.ok(entry && entry.personal === true, `expected personal-data catalog entry for ${p}`);
  }
  assert.equal(
    codexAdapter.matchJsonlLine?.({ timestamp: '2000-01-01T00:00:00.000Z', type: 'session_meta', payload: { cwd: '/synthetic/viewsesh-fixture/test' } }),
    true,
  );
  assert.equal(
    codexAdapter.matchJsonlLine?.({ timestamp: '2000-01-01T00:00:00.000Z', type: 'unknown_kind', payload: { cwd: '/synthetic/viewsesh-fixture/test' } }),
    false,
  );
  assert.equal(
    codexAdapter.matchJsonlLine?.({ type: 'user', uuid: 'u1', cwd: '/synthetic/viewsesh-fixture/test', message: { role: 'user', content: 'hi' } }),
    false,
  );
  const rolloutBytes = await readSingleRollout('rollout');
  assert.deepEqual(parseCodexJsonl(rolloutBytes), parseCodexJsonl(rolloutBytes));
  const src = await fs.readFile(path.join(ROOT, 'packages/core/src/adapters/codex.ts'), 'utf8');
  const forbid =
    /from\s+['"](?:node:)?(?:fs|fs\/promises|process|child_process|worker_threads|cluster|net|tls|http|http2|https|dgram|dns|crypto|sqlite|zlib|electron)['"]/;
  assert.doesNotMatch(src, forbid);
  assert.doesNotMatch(src, /\b(?:createDecipheriv|privateDecrypt|zstdDecompress|zstdDecompressSync|createRequire|WebSocket)\b/);
  assert.doesNotMatch(src, /\b(?:import|fetch)\s*\(/);
});

test('REQ-ING-006, REQ-ING-007, REQ-ING-012, REQ-ING-014, REQ-ING-027, REQ-PRV-015, REQ-PRV-016, REQ-DED-007, REQ-DED-008: rollout and unknown-role fixtures, unknown rollout types, uninterpreted spans, and no-identity handling', async () => {
  const rolloutBytes = await readSingleRollout('rollout');
  const r = parseCodexJsonl(rolloutBytes);
  assert.equal(r.damaged, false);
  assert.equal(r.identity, 'codex:fcba7421-d0b5-5745-aaa7-50cb88705956');
  assert.equal(r.sessionNativeId, 'fcba7421-d0b5-5745-aaa7-50cb88705956');
  assert.equal(r.records.length, 23);
  const kinds = new Set(r.records.map((x) => x.kind));
  for (const k of [
    'session-meta',
    'dynamic-tools-updated',
    'turn-context',
    'event-msg',
    'response-item',
    'security-risk-score',
    'inter-agent-communication',
    'inter-agent-communication-metadata',
    'token-usage-record',
    'world-state',
    'retained-context',
    'realtime-item',
  ]) {
    assert.ok(kinds.has(k), `missing kind ${k}`);
  }
  const meta = r.records[0];
  const rawLines = Buffer.from(rolloutBytes).toString('utf8').split('\n');
  const line0Bytes = UTF8.encode(rawLines[0]);
  const line1Bytes = UTF8.encode(rawLines[1]);
  assert.deepEqual([r.adapter, r.adapterVersion], ['codex', CODEX_ADAPTER_VERSION]);
  assert.deepEqual(
    [meta.lineNo, meta.byteOffset, meta.recordSha256, meta.kind, meta.role, meta.naturalKey, meta.harnessVersion],
    [1, 0, hashBytes(line0Bytes), 'session-meta', 'harness', 'fcba7421-d0b5-5745-aaa7-50cb88705956', '0.0.1-fixture'],
  );
  assert.ok(r.records.slice(1).every((x) => x.naturalKey === null && x.harnessVersion === null));
  assert.deepEqual([r.records[4].kind, r.records[4].role], ['response-item', 'none']); // developer
  assert.deepEqual([r.records[5].kind, r.records[5].role], ['response-item', 'system']);
  assert.deepEqual([r.records[6].kind, r.records[6].role], ['response-item', 'user']);
  assert.deepEqual([r.records[8].kind, r.records[8].role], ['response-item', 'harness']); // reasoning
  assert.deepEqual([r.records[10].kind, r.records[10].role], ['response-item', 'harness']); // function_call
  assert.deepEqual([r.records[12].kind, r.records[12].role], ['response-item', 'tool']); // function_call_output
  assert.deepEqual([r.records[15].kind, r.records[15].role], ['response-item', 'assistant']);
  assert.deepEqual([r.records[21].kind, r.records[21].role], ['realtime-item', 'harness']);
  assert.equal(r.records[2].model, 'fixture-model');
  assert.ok(r.records[17].usage !== null && Number(r.records[17].usage.total_tokens) === 8821);
  assert.equal(r.records[10].toolCalls[0]?.id, 'call_c0c7de2db3853d5023620b66');
  assert.equal(r.records[12].toolResults[0]?.toolUseId, 'call_c0c7de2db3853d5023620b66');
  assert.ok(r.links.some((l) => l.kind === 'tool-result' && l.method === 'id' && l.to === 'call_c0c7de2db3853d5023620b66' && l.resolved === true));
  const markedLine = r.records[1];
  assert.deepEqual([markedLine.lineNo, markedLine.byteOffset, markedLine.recordSha256], [2, line0Bytes.byteLength + 1, hashBytes(line1Bytes)]);
  const idx = markedLine.uninterpretedPaths.indexOf('viewsesh_fixture');
  assert.ok(idx >= 0, 'viewsesh_fixture top-level key must be uninterpreted');
  const [off, len] = markedLine.uninterpreted[idx].map(Number);
  assert.equal(
    Buffer.from(rawLines[1], 'utf8')
      .subarray(off, off + len)
      .toString('utf8'),
    '"viewsesh-synthetic-fixture"',
  );
  await withTempDir(async (dir) => {
    const rp = path.join(dir, 'rollout-2000-01-01T00-00-00-fcba7421-d0b5-5745-aaa7-50cb88705956.jsonl');
    await fs.writeFile(rp, rolloutBytes);
    await withStore(dir, 'prv015.db', (store) => {
      const ing = ingestFile(store, rp, ING);
      assert.equal(ing.records.length, 23);
      const row0 = ing.records[0];
      assert.deepEqual(
        [row0.locatorKind, JSON.parse(row0.locator), row0.recordSha256, row0.harnessVersion, row0.adapter, row0.adapterVersion],
        ['line', { line: 1, offset: 0 }, meta.recordSha256, '0.0.1-fixture', 'codex', CODEX_ADAPTER_VERSION],
      );
      const row1 = ing.records[1];
      assert.deepEqual(
        [row1.locatorKind, JSON.parse(row1.locator), row1.recordSha256, row1.harnessVersion, row1.adapter, row1.adapterVersion],
        ['line', { line: 2, offset: line0Bytes.byteLength + 1 }, markedLine.recordSha256, null, 'codex', CODEX_ADAPTER_VERSION],
      );
    });
  });

  const unkRole = parseCodexJsonl(await readSingleRollout('unknown-role'));
  assert.equal(unkRole.identity, 'codex:e31f9428-8223-530c-a286-39a9ab3f641d');
  assert.equal(unkRole.records.length, 6);
  assert.deepEqual(
    unkRole.records.slice(2).map((x) => x.role),
    ['none', 'user', 'none', 'assistant'],
  );
  assert.equal((unkRole.records[2].data?.payload as Record<string, unknown>)?.role, 'developer');
  assert.equal((unkRole.records[4].data?.payload as Record<string, unknown>)?.role, 'observer');

  const unkTypeRaw = `${mkMeta('11111111-1111-5111-8111-111111111111')}${mkLine('future_rollout_item', { probe: 42, nested: { k: 'v' } }, '2000-01-01T00:00:01.000Z')}`;
  const unkType = parseStr(unkTypeRaw);
  assert.equal(unkType.records.length, 2);
  assert.deepEqual([unkType.records[1].kind, unkType.records[1].role, unkType.records[1].naturalKey], ['unknown', 'none', null]);
  assert.ok(['type', 'payload.probe', 'payload.nested.k'].every((p) => unkType.records[1].uninterpretedPaths.includes(p)));

  const noMetaStr = mkLine('event_msg', { type: 'context_compacted' });
  const noMeta = parseStr(noMetaStr);
  assert.deepEqual([noMeta.identity, noMeta.sessionNativeId, noMeta.records.length], [null, null, 1]);
  await withTempDir(async (dir) => {
    const fp = path.join(dir, 'rollout-no-meta.jsonl');
    await fs.writeFile(fp, noMetaStr);
    await withStore(dir, 'nometa.db', (store) => {
      const res = ingestFile(store, fp, ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [1, 0, 0]);
      assert.ok(res.observations.some((o) => o.kind === 'no-identity' && o.fileSha256 === res.files[0].sha256));
    });
  });
});

test('REQ-ING-011, REQ-ING-014, REQ-ING-033: compaction preserves all records without merging, and fork fixture resolves fork/child links while keeping orphan unresolved', async () => {
  const comp = parseCodexJsonl(await readSingleRollout('compaction'));
  assert.equal(comp.damaged, false);
  assert.equal(comp.identity, 'codex:03996091-3737-5ab1-889d-15e0e788beff');
  assert.equal(comp.records.length, 17);
  assert.deepEqual([comp.records[11].kind, comp.records[11].role], ['compacted', 'harness']);
  assert.ok(Array.isArray((comp.records[11].data?.payload as Record<string, unknown>)?.replacement_history));
  assert.equal(comp.records.filter((x) => x.kind === 'turn-context').length, 2);
  assert.ok(comp.records.some((x) => x.kind === 'event-msg' && (x.data?.payload as Record<string, unknown>)?.type === 'context_compacted'));

  await withTempDir(async (dir) => {
    const dbPath = path.join(dir, 'fork.db');
    await withStore(dir, 'fork.db', (store) => {
      const res = ingestDirectory(store, path.join(CODEX_FIX, 'fork', 'input'), { context: CTX });
      assert.equal(res.files.length, 4);
      assert.equal(res.versions.length, 4);
      assert.equal(res.records.length, 22);
      const parentId = 'codex:b8403da2-b3bc-5907-b639-793a5c8144ec';
      const forkId = 'codex:d28afdbb-35ca-570d-adff-44eeed5140c2';
      const childId = 'codex:70ca7296-b416-5591-b673-7fc0af4a02ba';
      const orphanId = 'codex:21347fac-e033-5aa9-be97-4d2f1c396740';
      const absentId = 'codex:989ce17b-ea29-5f61-acb8-1194838f5672';
      assert.ok(res.links.some((l) => l.kind === 'fork' && l.method === 'id' && l.from === forkId && l.to === parentId && l.resolved === true));
      assert.ok(res.links.some((l) => l.kind === 'child-thread' && l.method === 'id' && l.from === childId && l.to === parentId && l.resolved === true));
      assert.ok(res.links.some((l) => l.kind === 'fork' && l.method === 'id' && l.from === orphanId && l.to === absentId && l.resolved === false));
    });
    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    const rows = inspect.prepare('SELECT t.identity, s.native_id FROM transcript t JOIN session s ON s.id = t.session_id ORDER BY t.identity').all() as {
      identity: string;
      native_id: string;
    }[];
    inspect.close();
    assert.deepEqual(
      rows.map((x) => ({ identity: x.identity, native_id: x.native_id })),
      [
        { identity: 'codex:21347fac-e033-5aa9-be97-4d2f1c396740', native_id: '21347fac-e033-5aa9-be97-4d2f1c396740' },
        { identity: 'codex:70ca7296-b416-5591-b673-7fc0af4a02ba', native_id: 'b8403da2-b3bc-5907-b639-793a5c8144ec' },
        { identity: 'codex:b8403da2-b3bc-5907-b639-793a5c8144ec', native_id: 'b8403da2-b3bc-5907-b639-793a5c8144ec' },
        { identity: 'codex:d28afdbb-35ca-570d-adff-44eeed5140c2', native_id: 'd28afdbb-35ca-570d-adff-44eeed5140c2' },
      ],
    );
  });
});

test('REQ-ING-020, REQ-ING-036, REQ-DED-009, REQ-STO-011: zst-preserved stored byte-for-byte without decompression and all 5 Codex fixture cases rebuild losslessly', async () => {
  assert.ok(codexAdapter.claimRules.includes('**/rollout-*.jsonl.zst'));
  const src = zstSourceRollout();
  const zstBytes = new Uint8Array(zlib.zstdCompressSync(src.bytes, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 3 } }));
  const zstHash = hashBytes(zstBytes);
  const plainParsed = parseCodexJsonl(new Uint8Array(src.bytes));
  assert.equal(plainParsed.identity, 'codex:a4e8264d-a600-5a15-8c1f-1a3a358e119e');
  assert.equal(plainParsed.records.length, 6);

  await withTempDir(async (dir) => {
    const zstRel = `${src.path}.zst`;
    const zstAbs = path.join(dir, 'zst-in', ...zstRel.split('/'));
    await fs.mkdir(path.dirname(zstAbs), { recursive: true });
    await fs.writeFile(zstAbs, zstBytes);
    const dbPath = path.join(dir, 'zst.db');
    await withStore(dir, 'zst.db', (store) => {
      const res = ingestDirectory(store, path.join(dir, 'zst-in'), ING);
      assert.deepEqual([res.files.length, res.versions.length, res.records.length], [1, 1, 1]);
      assert.equal(res.files[0].sha256, zstHash);
      assert.deepEqual(store.rebuildSourceFile(res.files[0].fileId), zstBytes);
      assert.ok(res.observations.some((o) => o.kind === 'preserved' && o.fileSha256 === zstHash));
      const rec = res.records[0];
      assert.deepEqual([rec.locatorKind, rec.recordSha256, rec.kind, rec.role, rec.adapter], ['byte-range', zstHash, 'preserved', 'none', 'codex']);
      const loc = JSON.parse(rec.locator) as { start: string; length: string };
      assert.deepEqual([Number(loc.start), Number(loc.length)], [0, zstBytes.byteLength]);
    });
    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    const tr = inspect.prepare('SELECT identity FROM transcript').get() as { identity: string } | undefined;
    inspect.close();
    assert.equal(tr?.identity, `preserved:${zstHash}`);

    await withStore(dir, 'rebuild.db', async (store) => {
      const ents = await fs.readdir(CODEX_FIX, { recursive: true, withFileTypes: true });
      const files = ents.filter((e) => e.isFile() && e.name.endsWith('.jsonl')).map((e) => path.join(e.parentPath, e.name));
      assert.equal(files.length, 7);
      for (const f of files.sort()) {
        const raw = new Uint8Array(await fs.readFile(f));
        const stored = store.storeSourceFile({ bytes: raw, format: 'jsonl', lineBased: true });
        assert.equal(hashBytes(store.rebuildSourceFile(stored.fileId)), hashBytes(raw));
      }
    });
  });
});

test('REQ-ING-008, REQ-ING-010, REQ-ING-028, REQ-PRV-019, REQ-PRV-062: lossless numbers, zero type coercion, per-record timestamps, zoneless UTC null, and timestamp inversions', () => {
  const numLine = mkLine(
    'world_state',
    {
      full: true,
      state: {
        big: 'PLACEHOLDER_BIG',
        dec: 'PLACEHOLDER_DEC',
        negZero: 'PLACEHOLDER_NZ',
        inf: 'PLACEHOLDER_INF',
        flag: 'true',
        count: '1',
      },
    },
    '2000-01-01T00:00:02.000Z',
  )
    .replace('"PLACEHOLDER_BIG"', '9223372036854775809')
    .replace('"PLACEHOLDER_DEC"', '0.10')
    .replace('"PLACEHOLDER_NZ"', '-0')
    .replace('"PLACEHOLDER_INF"', '1e400');
  const raw =
    mkMeta('22222222-2222-5222-8222-222222222222', '22222222-2222-5222-8222-222222222222', '2000-01-01T00:00:05.000Z') +
    mkLine('event_msg', { type: 'context_compacted' }, null) +
    numLine +
    mkLine('event_msg', { type: 'user_message', message: 'zoneless' }, '2000-01-01T00:00:10');
  const parsed = parseStr(raw);
  assert.equal(parsed.records.length, 4);
  const timed = parsed.records[0];
  assert.deepEqual(
    [timed.tsRaw, timed.tsUtc, timed.tsPrecision, timed.tsZoneSource, timed.tsSource],
    ['2000-01-01T00:00:05.000Z', '2000-01-01T00:00:05.000Z', 'ms', 'written', 'recorded'],
  );
  const untimed = parsed.records[1];
  assert.deepEqual([untimed.tsRaw, untimed.tsUtc, untimed.tsPrecision, untimed.tsZoneSource, untimed.tsSource], [null, null, 'none', 'none', 'none']);
  const nums = Object.values(parsed.records[2].rawNumbers);
  assert.ok(nums.includes('9223372036854775809') && nums.includes('0.10') && nums.includes('-0') && nums.includes('1e400'));
  const st = (parsed.records[2].data?.payload as { state?: Record<string, unknown> })?.state ?? {};
  assert.strictEqual(st.flag, 'true');
  assert.strictEqual(st.count, '1');
  assert.ok(parsed.timestampInversions.includes(3));
  const zoneless = parsed.records[3];
  assert.deepEqual(
    [zoneless.tsRaw, zoneless.tsUtc, zoneless.tsPrecision, zoneless.tsZoneSource, zoneless.tsSource],
    ['2000-01-01T00:00:10', null, 's', 'none', 'recorded'],
  );
});

test('REQ-PRV-012, REQ-PRV-013, REQ-PRV-014, REQ-PRV-056, REQ-PRV-057, REQ-PRV-059, REQ-PRV-060, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083: hostile inputs, parse limits, prototype safety, duplicate keys, BOM/CRLF, and non-blocking secret flagging', async () => {
  const empty = parseCodexJsonl(new Uint8Array());
  assert.deepEqual([empty.records.length, empty.identity, empty.damaged], [0, null, false]);

  const bad = parseStr(`${mkMeta('33333333-3333-5333-8333-333333333333')}\n{broken json\n${mkLine('event_msg', { type: 'context_compacted' })}`);
  assert.deepEqual([bad.records.length, bad.damaged, bad.records[1]?.kind, bad.records[2]?.kind], [4, true, 'unparsed', 'unparsed']);

  const overHead = mkMeta('44444444-4444-5444-8444-444444444444');
  const overMid = mkLine('event_msg', { type: 'user_message', message: 'x'.repeat(2048) });
  const overLine = `${overHead}${overMid}${mkLine('event_msg', { type: 'context_compacted' })}`;
  const limBytes = parseCodexJsonl(UTF8.encode(overLine), { parseBytes: 512, jsonValues: 1000, nesting: 64 });
  assert.deepEqual([limBytes.records.length, limBytes.damaged, limBytes.records[1]?.kind, limBytes.records[2]?.kind], [3, false, 'unparsed', 'event-msg']);
  assert.deepEqual(
    [limBytes.records[1]?.lineNo, limBytes.records[1]?.byteOffset, limBytes.records[1]?.recordSha256],
    [2, UTF8.encode(overHead).byteLength, hashBytes(UTF8.encode(overMid.slice(0, -1)))],
  );
  assert.ok(limBytes.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 2 && o.detail.reason === 'parseBytes'));

  const deep = parseStr(`${'{"a":'.repeat(300)}1${'}'.repeat(300)}\n`);
  assert.deepEqual([deep.records.length, deep.records[0]?.kind, deep.damaged], [1, 'unparsed', false]);
  assert.ok(deep.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1 && o.detail.reason === 'nesting'));

  const valLim = parseCodexJsonl(UTF8.encode(mkLine('event_msg', { type: 'user_message', items: [1, 2, 3, 4, 5, 6] })), {
    parseBytes: 4096,
    jsonValues: 5,
    nesting: 64,
  });
  assert.deepEqual([valLim.records.length, valLim.records[0]?.kind, valLim.damaged], [1, 'unparsed', false]);
  assert.ok(valLim.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1 && o.detail.reason === 'jsonValues'));

  const proto = parseStr(
    '{"timestamp":"2000-01-01T00:00:00.000Z","type":"event_msg","__proto__":{"polluted":true},"constructor":{"bad":1},"payload":{"type":"context_compacted","cwd":"/synthetic/viewsesh-fixture/test"}}\n',
  );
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

  const dupRaw = '{"timestamp":"2000-01-01T00:00:00.000Z","type":"event_msg","payload":{"cwd":"/synthetic/viewsesh-fixture/test","t":"é","k":1,"k":2}}\n';
  const dup = parseStr(dupRaw);
  const dupObs = dup.observations.filter((o) => o.kind === 'duplicate-key');
  assert.equal(dupObs.length, 1);
  assert.equal(
    dupObs[0].detail.offset,
    Buffer.from('{"timestamp":"2000-01-01T00:00:00.000Z","type":"event_msg","payload":{"cwd":"/synthetic/viewsesh-fixture/test","t":"é","k":1,', 'utf8')
      .byteLength,
  );

  const bomCrlf = Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    Buffer.from(`${mkMeta('55555555-5555-5555-8555-555555555555').trimEnd()}\r\n${mkLine('event_msg', { type: 'context_compacted' }).trimEnd()}`, 'utf8'),
  ]);
  const bomParsed = parseCodexJsonl(new Uint8Array(bomCrlf));
  assert.deepEqual([bomParsed.records.length, bomParsed.damaged, bomParsed.records[0].byteOffset], [2, false, 3]);

  const tokA = ['sk', 'proj', 'a'.repeat(32)].join('-');
  const tokB = ['ghp', 'b'.repeat(36)].join('_');
  await withTempDir(async (dir) => {
    const secDir = path.join(dir, 'sec');
    await fs.mkdir(secDir);
    await fs.writeFile(
      path.join(secDir, 'rollout-2000-01-01T00-00-00-66666666-6666-5666-8666-666666666666.jsonl'),
      `${mkMeta('66666666-6666-5666-8666-666666666666')}${mkLine('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: `${tokA} ${tokB}` }] })}`,
    );
    await withStore(dir, 'sec.db', (store) => {
      const s1 = ingestDirectory(store, secDir, ING);
      assert.equal(s1.records.length, 2);
      assert.ok(s1.secretReport.length === 1 && s1.secretReport[0].total >= 2 && s1.secretReport[0].patternListVersion === SECRET_PATTERN_LIST_VERSION);
      const blob = JSON.stringify(s1.secretReport) + s1.acquisitionCompleted.entryJson;
      assert.ok(s1.acquisitionCompleted.entryJson.includes(SECRET_PATTERN_LIST_VERSION) && !blob.includes(tokA) && !blob.includes(tokB));
      const s2 = ingestDirectory(store, secDir, ING);
      assert.equal(
        s2.secretReport.reduce((n, x) => n + x.total, 0),
        0,
      );
    });
  });
});
