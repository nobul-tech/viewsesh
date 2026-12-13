import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { cases as byteCases } from '../../../fixtures/synthetic/generators/claude-code/bytes.ts';
import {
  CLAUDE_CODE_ADAPTER_VERSION,
  CLAUDE_CODE_FIELD_CATALOG,
  CLAUDE_CODE_TYPES,
  claudeCodeAdapter,
  computeSplitUsage,
  parseClaudeCodeJsonl,
  SECRET_PATTERN_LIST_VERSION,
  scanSecrets,
  verifyClaudeApiBlobHash,
} from '../src/adapters/claude-code.ts';
import { ingestDirectory } from '../src/ingest/router.ts';
import { hashBytes, SHA256_HEX_RE } from '../src/provenance/hash.ts';
import { type CustodyRuntimeContext, LibraryStore } from '../src/store/index.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const CC_FIX = path.join(ROOT, 'fixtures/synthetic/claude-code');
const UTF8 = new TextEncoder();
const CTX: CustodyRuntimeContext = { osUser: 'fixture-user', host: 'fixture-host', runtime: 'node/24.24.0', toolVersion: '0.1.0', buildHash: 'a'.repeat(64) };
const ING = { adapters: [claudeCodeAdapter], context: CTX } as const;
const readFix = async (c: string, f = `cc-${c}.jsonl`) => new Uint8Array(await fs.readFile(path.join(CC_FIX, c, 'input', f)));
const parseFix = async (c: string) => parseClaudeCodeJsonl(await readFix(c));
const parseStr = (s: string) => parseClaudeCodeJsonl(UTF8.encode(s));
const mkCc = (uuid: string, sid: string, msg: string, ts = '2026-06-01T12:00:00.000Z') =>
  `{"type":"user","uuid":"${uuid}","parentUuid":null,"isSidechain":false,"sessionId":"${sid}","timestamp":"${ts}","version":"2.1.339","cwd":"/synthetic/viewsesh-fixture/test","message":{"role":"user","content":"${msg}"}}\n`;

function builtCase(name: string): Uint8Array {
  const spec = byteCases.find((c) => c.name === name);
  assert.ok(spec?.builtAtTest?.[0], `missing builtAtTest spec for ${name}`);
  return new Uint8Array(spec.builtAtTest[0].build());
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'viewsesh-cc-'));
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

test('REQ-ING-001, REQ-ING-002, REQ-ING-037, REQ-ING-038, REQ-SEC-100, REQ-SEC-102, REQ-SEC-103, REQ-SEC-108: adapter declaration, 30 types, field catalog, determinism, and zero forbidden imports', async () => {
  assert.equal(claudeCodeAdapter.name, 'claude-code');
  assert.deepEqual([claudeCodeAdapter.harness, claudeCodeAdapter.version], ['claude-code', CLAUDE_CODE_ADAPTER_VERSION]);
  assert.match(claudeCodeAdapter.version, /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/);
  assert.ok(
    claudeCodeAdapter.retention.length > 0 && claudeCodeAdapter.claimRules.includes('**/subagents/**/*.meta.json') && claudeCodeAdapter.nativeHashes.length > 0,
  );
  assert.equal(CLAUDE_CODE_TYPES.size, 30);
  for (const t of ['user', 'assistant', 'attachment', 'system', 'progress', 'api-request', 'api-request-blob', 'continued-in', 'derived-from', 'cost-state']) {
    assert.ok(CLAUDE_CODE_TYPES.has(t), `missing Claude Code type: ${t}`);
  }
  assert.ok(CLAUDE_CODE_FIELD_CATALOG.length > 0);
  const sRoles = new Set(['text', 'tool', 'harness', 'none']);
  const rRoles = new Set(['message-text', 'tool-name', 'tool-arguments', 'command-line', 'tool-result', 'command-output', 'other']);
  assert.ok(CLAUDE_CODE_FIELD_CATALOG.every((e) => sRoles.has(e.searchRole) && rRoles.has(e.renderRole) && Number.isInteger(e.tabWidth) && e.tabWidth > 0));
  assert.ok(CLAUDE_CODE_FIELD_CATALOG.some((e) => e.personal === true) && CLAUDE_CODE_FIELD_CATALOG.some((e) => e.key === true));
  assert.ok(CLAUDE_CODE_FIELD_CATALOG.some((e) => e.tabWidth === 8));
  const minBytes = await readFix('min-main');
  assert.deepEqual(parseClaudeCodeJsonl(minBytes), parseClaudeCodeJsonl(minBytes));
  const src = await fs.readFile(path.join(ROOT, 'packages/core/src/adapters/claude-code.ts'), 'utf8');
  const forbid =
    /from\s+['"](?:node:)?(?:fs|fs\/promises|process|child_process|worker_threads|cluster|net|tls|http|http2|https|dgram|dns|crypto|sqlite|electron)['"]/;
  assert.doesNotMatch(src, forbid);
  assert.doesNotMatch(src, /\b(?:createDecipheriv|privateDecrypt)\b/);
});

test('REQ-ING-006, REQ-ING-007, REQ-ING-027, REQ-PRV-016: record mapping across min-main, meta-records, attachments, system-subtypes, progress-era, and unknown-type', async () => {
  const min = await parseFix('min-main');
  assert.equal(min.records.length, 2);
  const [m0, m1] = min.records;
  assert.deepEqual([min.damaged, m0.kind, m0.role, m0.parentUuid, m0.harnessVersion], [false, 'user', 'user', null, '2.1.339']);
  assert.deepEqual([m1.kind, m1.role, m1.parentUuid, min.identity], ['assistant', 'assistant', m0.naturalKey, `claude-code:${min.sessionNativeId}:main`]);
  const meta = await parseFix('meta-records');
  assert.equal(meta.records.length, 22);
  const metaOnly = meta.records.filter((r) => r.kind !== 'user' && r.kind !== 'assistant');
  assert.ok(!meta.damaged && metaOnly.length === 20 && metaOnly.every((r) => r.role === 'harness' && r.naturalKey === null));
  const att = await parseFix('attachments');
  assert.equal(att.records.length, 44);
  assert.equal(att.records.filter((r) => r.kind === 'attachment' && r.role === 'harness' && r.naturalKey !== null).length, 42);
  const sys = await parseFix('system-subtypes');
  assert.equal(sys.records.length, 12);
  assert.equal(sys.records.filter((r) => r.kind === 'system' && r.role === 'harness').length, 9);
  const apiErr = sys.records.find((r) => r.data?.subtype === 'api_error');
  assert.ok(apiErr && Object.values(apiErr.rawNumbers).includes('512.5'));
  const prog = await parseFix('progress-era');
  assert.equal(prog.records.length, 19);
  assert.ok(prog.records.every((r) => r.harnessVersion === '2.1.56'));
  assert.ok(prog.records.some((r) => r.kind === 'progress' && r.role === 'harness') && prog.records.some((r) => r.kind === 'user' && r.role === 'tool'));
  const unk = await parseFix('unknown-type');
  assert.equal(unk.records.length, 3);
  assert.deepEqual([unk.records[1].kind, unk.records[1].role, unk.records[1].naturalKey], ['unknown', 'none', null]);
  assert.ok(['futureField', 'horizon.depth', 'type'].every((p) => unk.records[1].uninterpretedPaths.includes(p)));
  const rawExt = '{"type":"user","uuid":"u-ext","sessionId":"s-ext","x_future":{"k":1}}\n';
  const extRec = parseStr(rawExt).records[0];
  assert.ok(extRec.kind === 'user' && extRec.uninterpretedPaths.includes('x_future'));
  const [extOff, extLen] = extRec.uninterpreted[extRec.uninterpretedPaths.indexOf('x_future')].map(Number);
  assert.equal(
    Buffer.from(rawExt, 'utf8')
      .subarray(extOff, extOff + extLen)
      .toString('utf8'),
    '{"k":1}',
  );
});

test('REQ-ING-008, REQ-ING-028: json-numbers preserves exact number tokens and polymorphic preserves source types without coercion', async () => {
  const num = await parseFix('json-numbers');
  assert.equal(num.records.length, 4);
  assert.ok(Object.values(num.records[1].rawNumbers).includes('0.10'));
  const callIn = (num.records[1].data?.message as { content?: { input?: Record<string, unknown> }[] })?.content?.[0]?.input ?? {};
  assert.strictEqual(callIn.run_in_background, 'true');
  const resNums = Object.values(num.records[2].rawNumbers);
  assert.ok(resNums.includes('1e400') && resNums.includes('9223372036854775809') && resNums.includes('-0'));
  const poly = await parseFix('polymorphic');
  assert.equal(poly.records.length, 8);
  const bg = (i: number) => (poly.records[i].data?.message as { content?: { input?: Record<string, unknown> }[] })?.content?.[0]?.input?.run_in_background;
  assert.strictEqual(bg(1), true);
  assert.strictEqual(bg(3), 'true');
  assert.equal(typeof poly.records[2].data?.toolUseResult, 'string');
  assert.equal(Array.isArray(poly.records[4].data?.toolUseResult), true);
  assert.equal(typeof poly.records[6].data?.toolUseResult === 'object' && !Array.isArray(poly.records[6].data?.toolUseResult), true);
  assert.strictEqual((poly.records[1].data?.message as { stop_sequence?: unknown })?.stop_sequence, null);
  assert.strictEqual((poly.records[7].data?.message as { stop_sequence?: unknown })?.stop_sequence, '');
});

test('REQ-ING-010, REQ-ING-011, REQ-PRV-019, REQ-PRV-062: timestamps stay per-record, untimed never borrows neighbor, zoneless gives null UTC, and inversions flag without reordering', async () => {
  const inv = await parseFix('ts-inversion');
  assert.equal(inv.records.length, 5);
  assert.deepEqual([inv.records[0].tsZoneSource, inv.records[0].tsSource, inv.records[0].tsPrecision], ['written', 'recorded', 'ms']);
  assert.ok((inv.records[2].tsUtc ?? '') > (inv.records[3].tsUtc ?? '') && inv.timestampInversions.includes(4));
  const unt = await parseFix('untimed-beside-timed');
  assert.equal(unt.records.length, 4);
  const u1 = unt.records[1];
  assert.deepEqual([u1.tsRaw, u1.tsUtc, u1.tsPrecision, u1.tsZoneSource, u1.tsSource], [null, null, 'none', 'none', 'none']);
  assert.ok(unt.timestampInversions.includes(3));
  const z = parseStr(mkCc('11111111-1111-5111-8111-111111111111', '22222222-2222-5222-8222-222222222222', 'hi', '2026-06-01T12:00:00'));
  assert.equal(z.records.length, 1);
  const z0 = z.records[0];
  assert.deepEqual([z0.tsRaw, z0.tsUtc, z0.tsZoneSource, z0.tsSource], ['2026-06-01T12:00:00', null, 'none', 'recorded']);
});

test('REQ-ING-012, REQ-ING-013, REQ-ING-032, REQ-DED-007: dominant sessionId, byte-order tie-break, per-record sessionId preservation, and legacy subagent identity', async () => {
  const mix = await parseFix('mixed-session');
  assert.equal(mix.records.length, 6);
  assert.deepEqual([mix.identity, mix.mixedSessionIds], ['claude-code:473d27ca-036a-500d-b876-70ecff0328f2:ad51da949cf865cb0', true]);
  assert.deepEqual([mix.records[0].sessionId, mix.records[5].sessionId], ['473d27ca-036a-500d-b876-70ecff0328f2', '4b112bd1-88c0-5ef3-915f-dc0cef77765d']);
  const tie = await parseFix('mixed-session-tie');
  assert.equal(tie.records.length, 4);
  assert.deepEqual([tie.identity, tie.mixedSessionIds], ['claude-code:35edc3f6-3001-5529-83c1-0896c8bd6077:a2588a8aad137d6f4', true]);
  assert.deepEqual([tie.records[0].sessionId, tie.records[2].sessionId], ['9b8278d0-f461-581f-9064-2e493ab5d123', '35edc3f6-3001-5529-83c1-0896c8bd6077']);
  await withTempDir((dir) =>
    withStore(dir, 'legacy.db', (store) => {
      const res = ingestDirectory(store, path.join(CC_FIX, 'legacy-subagent-names/input/cc-legacy-subagent-names'), ING);
      assert.equal(res.occurrences.filter((o) => o.relPath.endsWith('.jsonl')).length, 5);
      const tIds = new Set(res.versions.map((v) => v.transcriptId)).size;
      assert.deepEqual([store.countSourceFiles(), tIds, res.files.filter((f) => f.deduplicated).length], [4, 4, 1]);
    }),
  );
});

test('REQ-ING-014, REQ-ING-015, REQ-ING-033, REQ-ING-034: subagent sidecar-id and path-id links, resumed, compaction, dangling-parent, and tool-roundtrip', async () => {
  const rt = await parseFix('tool-roundtrip');
  assert.equal(rt.records.length, 5);
  assert.equal(rt.records[3].role, 'tool');
  assert.ok(rt.links.some((l) => l.method === 'id' && l.resolved && l.to === rt.records[0].naturalKey));
  assert.ok(rt.links.some((l) => l.method === 'id' && l.resolved && (l.to === rt.records[2].toolCalls[0]?.id || l.to === rt.records[2].naturalKey)));
  const comp = await parseFix('compaction');
  assert.equal(comp.records.length, 8);
  assert.deepEqual([comp.records[4].parentUuid, comp.records[4].logicalParentUuid], [null, comp.records[3].naturalKey]);
  assert.ok(comp.links.some((l) => l.method === 'id' && l.resolved && l.to === comp.records[3].naturalKey));
  const dang = await parseFix('dangling-parent');
  assert.equal(dang.records.length, 8);
  assert.equal(dang.damaged, false);
  assert.ok(dang.links.some((l) => l.method === 'id' && !l.resolved && l.to === '6d46763f-70a0-5f45-9d61-d0a90da50a7b'));
  assert.ok(dang.links.some((l) => l.method === 'id' && !l.resolved && l.to === 'f0f29aa3-5a4a-5550-b97c-bac12dcd5631'));
  await withTempDir(async (dir) => {
    await withStore(dir, 'resumed.db', (s1) => {
      const res = ingestDirectory(s1, path.join(CC_FIX, 'resumed/input/cc-resumed'), ING);
      assert.equal(new Set(res.versions.map((v) => v.transcriptId)).size, 2);
      assert.ok(res.links.some((l) => l.method === 'id' && l.to.includes('ec3746ad-d697-5ee4-9247-94f3858769eb')));
      assert.ok(res.links.some((l) => l.method === 'id' && l.to.includes('218408c0-1718-5208-b95c-3c5df10c940b')));
    });
    await withStore(dir, 'subagent.db', (s2) => {
      const sub = ingestDirectory(s2, path.join(CC_FIX, 'subagent/input/cc-subagent'), ING);
      assert.equal(new Set(sub.versions.map((v) => v.transcriptId)).size, 4);
      assert.equal(sub.observations.filter((o) => o.kind === 'no-identity').length, 5);
      assert.ok(sub.links.some((l) => l.method === 'sidecar-id' && SHA256_HEX_RE.test(l.sidecarSha256 ?? '')));
      assert.ok(sub.links.some((l) => l.method === 'path-id' && SHA256_HEX_RE.test(l.sidecarSha256 ?? '')) && sub.links.some((l) => l.method === 'id'));
    });
  });
});

test('REQ-ING-016, REQ-PRV-028, REQ-PRV-038: api-log verifies all 4 blobs, api-log-tampered fails tampered blob only, and split-usage uses usage-last-of-group', async () => {
  const ok = await parseFix('api-log');
  assert.equal(ok.records.length, 12);
  const blobs = ok.records.filter((r) => r.kind === 'api-request-blob');
  assert.equal(blobs.length, 4);
  for (const b of blobs) {
    const v = verifyClaudeApiBlobHash(b);
    assert.deepEqual([v.status, v.actualHash], ['verified', v.expectedHash]);
  }
  assert.equal(verifyClaudeApiBlobHash(ok.records[0]).status, 'not-applicable');
  const bad = await parseFix('api-log-tampered');
  assert.equal(bad.records.length, 12);
  const badChecks = bad.records.filter((r) => r.kind === 'api-request-blob').map(verifyClaudeApiBlobHash);
  assert.equal(badChecks.filter((c) => c.status === 'verified').length, 3);
  const failed = badChecks.find((c) => c.status === 'failed');
  assert.ok(!bad.damaged && failed && failed.lineNo === 5 && failed.actualHash !== failed.expectedHash);
  const sp = await parseFix('split-usage');
  assert.equal(sp.records.length, 6);
  const total = computeSplitUsage(sp.records);
  assert.deepEqual([total.method, total.messageGroups], ['usage-last-of-group', 2]);
  const out = (i: number) => Number((sp.records[i].usage as Record<string, unknown>).output_tokens);
  assert.equal(total.outputTokens, out(3) + out(5));
});

test('REQ-PRV-013, REQ-PRV-014, REQ-PRV-059, REQ-PRV-060, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083: damaged files, parse limits, hostile JSON, and byte-for-byte rebuild across all fixtures', async () => {
  const brk = await parseFix('broken-record');
  assert.equal(brk.records.length, 8);
  assert.deepEqual([brk.damaged, brk.records.filter((r) => r.kind === 'unparsed').map((r) => r.lineNo)], [true, [3, 4, 6]]);
  const [trunc, emp, mid, bom] = await Promise.all([parseFix('truncated-tail'), parseFix('empty'), parseFix('empty-middle-line'), parseFix('crlf-bom')]);
  assert.deepEqual([trunc.records.length, trunc.damaged, trunc.records[3]?.kind], [4, true, 'unparsed']);
  assert.deepEqual([emp.records.length, emp.identity], [0, null]);
  assert.deepEqual([mid.records.length, mid.damaged, mid.records[2]?.kind], [5, true, 'unparsed']);
  assert.deepEqual([bom.records.length, bom.damaged, bom.records[0]?.byteOffset], [4, false, 3]);
  const [huge, over] = [parseClaudeCodeJsonl(builtCase('huge-line')), parseClaudeCodeJsonl(builtCase('over-parse-limit'))];
  assert.deepEqual([huge.records.length, huge.damaged, huge.observations.filter((o) => o.kind === 'parse-limit').length], [3, false, 0]);
  assert.deepEqual([over.records.length, over.damaged, over.records[2]?.kind, over.records[2]?.role], [4, false, 'unparsed', 'none']);
  assert.ok(over.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 3));
  const protoLine =
    '{"type":"user","cwd":"/synthetic/viewsesh-fixture/test","sessionId":"s-p","__proto__":{"polluted":true},"constructor":{"bad":1},"message":{"role":"user","content":"x"}}\n';
  const proto = parseStr(protoLine);
  assert.equal(proto.records.length, 1);
  const pd = proto.records[0].data;
  assert.deepEqual([Object.getPrototypeOf(pd), Object.hasOwn(pd ?? {}, '__proto__'), ({} as { polluted?: unknown }).polluted], [null, true, undefined]);
  const dup = parseStr(
    '{"type":"user","cwd":"/synthetic/viewsesh-fixture/test","sessionId":"s-a","sessionId":"s-b","message":{"role":"user","content":"x"}}\n',
  );
  assert.ok(
    dup.observations.some((o) => o.kind === 'duplicate-key' && o.lineNo === 1 && typeof o.detail.offset === 'number' && typeof o.detail.length === 'number'),
  );
  const mbDup = '{"t":"é","k":1,"k":2,"k":3}\n';
  const mbObs = parseStr(mbDup).observations.filter((o) => o.kind === 'duplicate-key');
  assert.deepEqual(
    mbObs.map((o) => o.detail.offset),
    [Buffer.from('{"t":"é","k":1,', 'utf8').byteLength, Buffer.from('{"t":"é","k":1,"k":2,', 'utf8').byteLength],
  );
  const deep = parseStr('{"a":'.repeat(1000) + '1' + '}'.repeat(1000) + '\n');
  assert.deepEqual([deep.records.length, deep.records[0]?.kind, deep.damaged], [1, 'unparsed', false]);
  assert.ok(deep.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1));
  const valLim = parseClaudeCodeJsonl(Buffer.from('{"type":"user","a":[1,2,3,4,5,6]}\n', 'utf8'), { parseBytes: 4096, jsonValues: 5, nesting: 64 });
  assert.deepEqual([valLim.records.length, valLim.records[0]?.kind, valLim.damaged], [1, 'unparsed', false]);
  assert.ok(valLim.observations.some((o) => o.kind === 'parse-limit' && o.lineNo === 1 && o.detail.reason === 'jsonValues'));
  await withTempDir((dir) =>
    withStore(dir, 'rebuild.db', async (store) => {
      const ents = await fs.readdir(CC_FIX, { recursive: true, withFileTypes: true });
      const files = ents.filter((e) => e.isFile() && e.parentPath.includes(`${path.sep}input`)).map((e) => path.join(e.parentPath, e.name));
      const payloads: Uint8Array[] = [builtCase('huge-line'), builtCase('over-parse-limit')];
      for (const f of files.sort()) payloads.push(new Uint8Array(await fs.readFile(f)));
      assert.ok(payloads.length >= 45);
      for (const bytes of payloads) {
        const stored = store.storeSourceFile({ bytes, format: 'jsonl', lineBased: true });
        assert.equal(hashBytes(store.rebuildSourceFile(stored.fileId)), hashBytes(bytes));
      }
    }),
  );
});

test('REQ-DED-001, REQ-DED-005, REQ-PRV-056, REQ-PRV-057: grown/divergent relations, re-ingest dedup, same-id dual storage, and non-blocking secret report', async () => {
  const tokA = ['sk', 'ant', 'api03', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6'].join('-');
  const tokB = ['ghp', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('_');
  const scan = scanSecrets(`${tokA} ${tokB}`);
  assert.ok(scan.total >= 2 && scan.patternListVersion === SECRET_PATTERN_LIST_VERSION);
  assert.ok(!JSON.stringify(scan).includes(tokA) && !JSON.stringify(scan).includes(tokB));
  await withTempDir(async (dir) => {
    const grownDir = path.join(CC_FIX, 'grown-copies/input/cc-grown-copies');
    const revDir = path.join(dir, 'grown-rev');
    await fs.mkdir(revDir);
    const names = (await fs.readdir(grownDir)).sort();
    for (let i = 0; i < 3; i += 1) await fs.copyFile(path.join(grownDir, names[i]), path.join(revDir, `${3 - i}.jsonl`));
    let g1Rels: string[] = [];
    await withStore(dir, 'grown1.db', (s1) => {
      const g1 = ingestDirectory(s1, grownDir, ING);
      assert.deepEqual([g1.versions.length, g1.relations.filter((r) => r.kind === 'extends').length, s1.countBlobs()], [3, 3, 12]);
      g1Rels = g1.relations.map((r) => `${r.a}:${r.b}:${r.kind}`).sort();
      const before = s1.verifyCustodyChain().count;
      const re = ingestDirectory(s1, grownDir, ING);
      assert.ok(re.files.every((f) => f.deduplicated));
      assert.deepEqual(
        [s1.countBlobs(), s1.countSourceFiles(), re.versions.length, re.records.length, s1.verifyCustodyChain().count],
        [12, 3, 0, 0, before + 2],
      );
    });
    await withStore(dir, 'grown2.db', (s2) => {
      const g2 = ingestDirectory(s2, revDir, ING);
      assert.equal(s2.countBlobs(), 12);
      assert.deepEqual(g2.relations.map((r) => `${r.a}:${r.b}:${r.kind}`).sort(), g1Rels);
    });
    await withStore(dir, 'div.db', (s3) => {
      const div = ingestDirectory(s3, path.join(CC_FIX, 'divergent-copies/input/cc-divergent-copies'), ING);
      assert.deepEqual([div.versions.length, div.relations.length, div.relations[0]?.kind, div.relations[0]?.firstDiff], [2, 1, 'divergent', 2417]);
    });
    await withStore(dir, 'misc.db', async (s4) => {
      const [sameDir, secDir] = [path.join(dir, 'same-id'), path.join(dir, 'secrets')];
      await Promise.all([fs.mkdir(sameDir), fs.mkdir(secDir)]);
      await fs.writeFile(path.join(sameDir, 'a.jsonl'), mkCc('33333333-3333-5333-8333-333333333333', '44444444-4444-5444-8444-444444444444', 'alpha'));
      await fs.writeFile(path.join(sameDir, 'b.jsonl'), mkCc('33333333-3333-5333-8333-333333333333', '44444444-4444-5444-8444-444444444444', 'beta'));
      const sameRes = ingestDirectory(s4, sameDir, ING);
      assert.equal(
        sameRes.versions.reduce((n, v) => n + s4.getRecordsByVersion(v.id).length, 0),
        2,
      );
      assert.ok(
        sameRes.observations.some((o) => o.kind === 'same-id' && o.lineNo === 1 && o.detail.first_line === 1 && typeof o.detail.first_file === 'string'),
      );
      await fs.writeFile(path.join(secDir, 's.jsonl'), mkCc('55555555-5555-5555-8555-555555555555', '66666666-6666-5666-8666-666666666666', `${tokA} ${tokB}`));
      const sec1 = ingestDirectory(s4, secDir, ING);
      assert.equal(sec1.records.length, 1);
      assert.ok(sec1.secretReport.length === 1 && sec1.secretReport[0].total >= 2 && sec1.secretReport[0].patternListVersion === SECRET_PATTERN_LIST_VERSION);
      const secText = JSON.stringify(sec1.secretReport) + sec1.acquisitionCompleted.entryJson;
      assert.ok(sec1.acquisitionCompleted.entryJson.includes(SECRET_PATTERN_LIST_VERSION) && !secText.includes(tokA) && !secText.includes(tokB));
      const sec2 = ingestDirectory(s4, secDir, ING);
      assert.equal(
        sec2.secretReport.reduce((n, x) => n + x.total, 0),
        0,
      );
    });
  });
});
