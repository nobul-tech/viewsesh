import a from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import p from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { cases as routerCases } from '../../../fixtures/synthetic/generators/claude-code/router.ts';
import { CLAIM_EXPECTATIONS, claimPatternsCase } from '../../../fixtures/synthetic/generators/codex/claim-patterns.ts';
import * as R from '../src/ingest/router.ts';
import { hashBytes } from '../src/provenance/hash.ts';
import { type CustodyRuntimeContext, LibraryStore } from '../src/store/index.ts';

const CTX: CustodyRuntimeContext = { osUser: 'fixture-user', host: 'fixture-host', runtime: 'node/24.24.0', toolVersion: '0.1.0', buildHash: 'b'.repeat(64) };
const toBytes = (c: string | Buffer): Uint8Array => (typeof c === 'string' ? Buffer.from(c, 'utf8') : new Uint8Array(c));
const ccLine = (uuid: string): string =>
  `${JSON.stringify({ type: 'user', uuid, sessionId: 'sess-fixture-1', cwd: '/synthetic/viewsesh-fixture/test', timestamp: '2026-12-01T00:00:00.000Z', message: { role: 'user', content: 'hi' } })}\n`;

function td(fn: (d: string) => void): void {
  const d = fs.mkdtempSync(p.join(os.tmpdir(), 'viewsesh-router-'));
  try {
    fn(d);
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
}

function ws<T>(dbPath: string, fn: (s: LibraryStore) => T): T {
  const s = LibraryStore.open(dbPath);
  try {
    return fn(s);
  } finally {
    s.close();
  }
}

function wf(root: string, rel: string, data: Uint8Array | string): string {
  const abs = p.join(root, ...rel.split('/'));
  fs.mkdirSync(p.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, data);
  return abs;
}

function fakeStat(k: string, o: Record<string, bigint> = {}): fs.BigIntStats {
  const is = (x: string) => () => k === x;
  const f = { isFile: is('file'), isDirectory: is('dir'), isSymbolicLink: is('symlink'), isFIFO: is('fifo'), isSocket: is('socket') };
  const b = { isBlockDevice: is(''), isCharacterDevice: is(''), size: 10n, mtimeNs: 1_700_000_000_000_000_000n, mode: 0o600n, uid: 1000n, ino: 42n, dev: 7n };
  return { ...f, ...b, nlink: 1n, ...o } as unknown as fs.BigIntStats;
}

function spyFs(ov: Partial<R.AcquisitionFsOps> = {}): { fsOps: R.AcquisitionFsOps; opened: Set<string>; flags: number[]; closed: number[] } {
  const [opened, flags, closed] = [new Set<string>(), [] as number[], [] as number[]];
  const baseA = { lstatSync: (x: string) => fs.lstatSync(x, { bigint: true }), readdirSync: (x: string) => fs.readdirSync(x), readlinkSync: fs.readlinkSync };
  const baseB = { openSync: fs.openSync, fstatSync: (fd: number) => fs.fstatSync(fd, { bigint: true }), readSync: fs.readSync, closeSync: fs.closeSync };
  const openSync: R.AcquisitionFsOps['openSync'] = (x, f) => {
    opened.add(p.resolve(x));
    flags.push(f);
    return (ov.openSync ?? fs.openSync)(x, f);
  };
  const closeSync: R.AcquisitionFsOps['closeSync'] = (fd) => {
    closed.push(fd);
    (ov.closeSync ?? fs.closeSync)(fd);
  };
  return { fsOps: { ...baseA, ...baseB, ...ov, openSync, closeSync }, opened, flags, closed };
}

test('REQ-ING-003, REQ-ING-015, REQ-SEC-101, REQ-SEC-106, REQ-SEC-107, REQ-PRV-011, REQ-PRV-054, REQ-PRV-033: all claim patterns, zero excluded/unclaimed opens, and opt-in credential raw storage', () => {
  a.ok(CLAIM_EXPECTATIONS.length >= 89);
  td((d) => {
    const spec = claimPatternsCase();
    for (const f of spec.files) wf(d, f.path, f.content);
    for (const b of spec.builtAtTest ?? []) wf(d, b.path, b.build());
    const [root, sibs] = [p.join(d, 'input'), new Map<string, Set<string>>()];
    for (const e of CLAIM_EXPECTATIONS)
      sibs.set(p.posix.dirname(e.path), (sibs.get(p.posix.dirname(e.path)) ?? new Set<string>()).add(p.posix.basename(e.path)));
    for (const e of CLAIM_EXPECTATIONS) {
      const dec = R.classifyPath(e.path, p.join(root, ...e.path.split('/')), sibs.get(p.posix.dirname(e.path)));
      a.deepEqual([dec.outcome, dec.rule], [e.outcome, e.rule], `claim mismatch for ${e.path}`);
    }
    const spy = spyFs();
    const res = ws(p.join(d, 'lib1', 'viewsesh.db'), (s) => R.ingestDirectory(s, root, { context: CTX, fsOps: spy.fsOps }));
    a.ok(res.occurrences.length >= CLAIM_EXPECTATIONS.length);
    const byRel = new Map(res.occurrences.map((o) => [o.relPath, o]));
    for (const e of CLAIM_EXPECTATIONS) {
      const occ = byRel.get(e.path);
      a.ok(occ, `missing occurrence for ${e.path}`);
      if (e.outcome === 'excluded (credential list)' || e.outcome === 'not claimed') {
        a.deepEqual([spy.opened.has(p.resolve(root, ...e.path.split('/'))), occ.fileId, occ.fileSha256], [false, null, null], e.path);
      }
    }
    const sc = byRel.get(CLAIM_EXPECTATIONS.find((e) => e.rule === '**/subagents/workflows/*/journal.jsonl')!.path);
    a.ok(sc && sc.fileId !== null && sc.fileSha256 !== null && !res.versions.some((v) => v.fileId === sc.fileId));
    a.ok(res.observations.some((o) => o.kind === 'no-identity' && o.fileSha256 === sc.fileSha256));
    const [optRoot, raw] = [p.join(d, 'opt'), Buffer.from(ccLine('u-opt-1'), 'utf8')];
    const envJsonl = wf(optRoot, '.claude/projects/-synthetic-viewsesh-fixture/.env.x.jsonl', raw);
    const spyOff = spyFs();
    const rOff = ws(p.join(d, 'lib2', 'viewsesh.db'), (s) => R.ingestDirectory(s, optRoot, { context: CTX, fsOps: spyOff.fsOps }));
    a.deepEqual([rOff.files.length, spyOff.opened.has(p.resolve(envJsonl))], [0, false]);
    const noParse = { name: 'claude-code', version: '0.1.0', harness: 'claude-code', parseBytes: () => a.fail('no') } as unknown as R.IngestAdapter;
    ws(p.join(d, 'lib3', 'viewsesh.db'), (s) => {
      const rOn = R.ingestDirectory(s, optRoot, { context: CTX, credentialOptIn: true, adapters: [noParse] });
      a.deepEqual([rOn.files.length, rOn.records.length, rOn.versions.length], [1, 0, 0]);
      a.deepEqual(s.rebuildSourceFile(rOn.files[0].fileId), new Uint8Array(raw));
      a.ok(rOn.observations.some((o) => o.kind === 'no-identity' && o.fileSha256 === rOn.files[0].sha256));
    });
  });
});

test('REQ-ING-004, REQ-ING-022, REQ-ING-023: routeJsonlBytes and ingestFile cover all 5 router fixture cases, 64-line window, and parse-limit skip', () => {
  a.deepEqual([R.JSONL_ROUTER_WINDOW, R.DEFAULT_PARSE_LIMITS.parseBytes], [64, 4 * 1024 * 1024]);
  const byName = new Map(routerCases.map((c) => [c.name, c]));
  const one = byName.get('one-per-signature')!;
  for (const h of ['codex', 'antigravity', 'cursor-cli', 'claude-code']) {
    a.deepEqual(R.routeJsonlBytes(toBytes(one.files.find((x) => x.path === `input/${h}.jsonl`)!.content)), { adapter: h, matchedLine: 1, linesTested: 1 });
  }
  const get = (n: string) => toBytes(byName.get(n)!.files[0].content);
  const [line65, overLim] = [get('unknown-then-claude-code'), new Uint8Array(byName.get('first-line-over-parse-limit')!.builtAtTest![0].build())];
  const over64 = new Uint8Array(Buffer.from(`${'{"a":"' + 'x'.repeat(40) + '"}\n'.repeat(64)}${ccLine('u-65')}`, 'utf8'));
  const tiny = { limits: { parseBytes: 32, jsonValues: 1000, nesting: 32 } };
  a.deepEqual(R.routeJsonlBytes(get('other-harness-role-message')), { adapter: 'cursor-cli', matchedLine: 1, linesTested: 1 });
  a.deepEqual(R.routeJsonlBytes(get('unknown-63-then-claude-code')), { adapter: 'claude-code', matchedLine: 64, linesTested: 64 });
  a.deepEqual(R.routeJsonlBytes(line65), { adapter: null, matchedLine: null, linesTested: 64 });
  a.deepEqual(R.routeJsonlBytes(overLim), { adapter: 'claude-code', matchedLine: 2, linesTested: 2 });
  a.deepEqual(R.routeJsonlBytes(over64, tiny), { adapter: null, matchedLine: null, linesTested: 64 });
  const deepSkip = new Uint8Array(Buffer.from(`{"type":"user","a":[[[[[[1]]]]]]}\n${ccLine('u-ok')}`, 'utf8'));
  const valSkip = new Uint8Array(Buffer.from(`{"type":"user","a":[1,2,3,4,5,6,7,8,9,10,11]}\n${ccLine('u-ok2')}`, 'utf8'));
  a.deepEqual(R.routeJsonlBytes(deepSkip, { limits: { parseBytes: 4096, jsonValues: 1000, nesting: 4 } }), {
    adapter: 'claude-code',
    matchedLine: 2,
    linesTested: 2,
  });
  a.deepEqual(R.routeJsonlBytes(valSkip, { limits: { parseBytes: 4096, jsonValues: 10, nesting: 64 } }), {
    adapter: 'claude-code',
    matchedLine: 2,
    linesTested: 2,
  });
  td((d) => {
    const fp = wf(d, 'unknown-then-claude-code.jsonl', line65);
    const res = ws(p.join(d, 'lib', 'viewsesh.db'), (s) => R.ingestFile(s, fp, { context: CTX }));
    a.deepEqual([res.files.length, res.versions.length, res.records.length], [1, 0, 0]);
    a.ok(res.observations.some((o) => o.kind === 'no-identity' && o.fileSha256 === res.files[0].sha256));
  });
});

test('REQ-PRV-001, REQ-PRV-031, REQ-ING-002, REQ-SEC-053: deterministic sorted traversal, pre-read ingest-started, source tree untouched, and libraryDir excluded', () => {
  td((d) => {
    const [src, files] = [p.join(d, 'src'), ['z.jsonl', 'a.jsonl', 'sub/m.jsonl']];
    for (const f of files) wf(src, f, Buffer.from(`{"n":"${f}"}\n`, 'utf8'));
    const libDir = p.join(src, 'lib');
    const s1 = LibraryStore.open(p.join(libDir, 'viewsesh.db'));
    wf(libDir, 'inside-lib.jsonl', '{"x":1}\n');
    const statOf = (f: string) => {
      const abs = p.join(src, ...f.split('/'));
      const st = fs.lstatSync(abs, { bigint: true });
      return [f, st.size, st.mtimeNs, hashBytes(fs.readFileSync(abs))];
    };
    const before = files.map(statOf);
    const w1 = R.walkSourceTree(src, { libraryDir: libDir }).map((e) => e.relPath);
    const w2 = R.walkSourceTree(src, { libraryDir: libDir, fsOps: spyFs({ readdirSync: (x) => fs.readdirSync(x).reverse() }).fsOps }).map((e) => e.relPath);
    a.ok(w1.includes('a.jsonl') && w1.indexOf('a.jsonl') < w1.indexOf('sub/m.jsonl') && w1.indexOf('sub/m.jsonl') < w1.indexOf('z.jsonl'));
    a.deepEqual(w1, w2);
    a.ok(!w1.some((r) => r === 'lib' || r.startsWith('lib/')));
    let custAtFirstRead = -1;
    const spy = spyFs({
      readdirSync: (x) => {
        if (custAtFirstRead === -1) custAtFirstRead = s1.verifyCustodyChain().count;
        return fs.readdirSync(x);
      },
    });
    const r1 = R.ingestDirectory(s1, src, { context: CTX, libraryDir: libDir, fsOps: spy.fsOps });
    const startObj = JSON.parse(r1.acquisitionStarted.entryJson) as { event?: string; outputs?: { method?: string; root?: string } };
    a.deepEqual(
      [custAtFirstRead, startObj.event, startObj.outputs?.method, startObj.outputs?.root],
      [1, 'ingest-started', 'directory', Buffer.from(p.resolve(src), 'utf8').toString('hex')],
    );
    const libFileSpy = spyFs();
    const rf = R.ingestFile(s1, p.join(libDir, 'inside-lib.jsonl'), { context: CTX, libraryDir: libDir, fsOps: libFileSpy.fsOps });
    a.deepEqual([libFileSpy.opened.size, rf.files.length, rf.occurrences[0]?.fileId], [0, 0, null]);
    a.ok(rf.occurrences[0]?.reason?.includes('library'));
    s1.close();
    a.ok(r1.files.length === 3 && ![...spy.opened].some((x) => x.startsWith(p.resolve(libDir))));
    a.deepEqual(files.map(statOf), before);
    const r2 = ws(p.join(d, 'lib2', 'viewsesh.db'), (s) => R.ingestDirectory(s, src, { context: CTX, libraryDir: libDir }));
    const sig = (r: R.IngestResult) => [r.files.map((f) => f.sha256), r.occurrences.map((o) => [o.relPath, o.outcome, o.fileSha256])];
    a.deepEqual(sig(r2), sig(r1));
  });
});

test('REQ-SEC-050, REQ-SEC-051, REQ-SEC-052, REQ-SEC-069, REQ-SEC-070, REQ-SEC-071, REQ-SEC-076: symlinks not followed, FIFO/socket skipped, and depth > 64 stopped', () => {
  td((d) => {
    const [src, outside] = [p.join(d, 'src'), p.join(d, 'outside')];
    wf(src, 'ok.jsonl', '{"k":1}\n');
    wf(outside, 'secret.jsonl', '{"k":2}\n');
    const virt = new Map<string, { stat: fs.BigIntStats; target?: string }>([
      [p.join(src, 'in-link.jsonl'), { stat: fakeStat('symlink'), target: './ok.jsonl' }],
      [p.join(src, 'out-link.jsonl'), { stat: fakeStat('symlink'), target: p.join(outside, 'secret.jsonl') }],
      [p.join(src, 'out-dir'), { stat: fakeStat('symlink'), target: outside }],
      [p.join(src, 'pipe.jsonl'), { stat: fakeStat('fifo') }],
      [p.join(src, 'sock.jsonl'), { stat: fakeStat('socket') }],
    ]);
    const names = ['ok.jsonl', 'in-link.jsonl', 'out-link.jsonl', 'out-dir', 'pipe.jsonl', 'sock.jsonl'];
    const spy = spyFs({
      readdirSync: (x) => (p.resolve(x) === p.resolve(src) ? names : fs.readdirSync(x)),
      lstatSync: (x) => virt.get(p.resolve(x))?.stat ?? fs.lstatSync(x, { bigint: true }),
      readlinkSync: (x) => virt.get(p.resolve(x))?.target ?? fs.readlinkSync(x),
    });
    const w = new Map(R.walkSourceTree(src, { fsOps: spy.fsOps }).map((e) => [e.relPath, e]));
    a.deepEqual([w.get('in-link.jsonl')?.type, w.get('in-link.jsonl')?.outsideRoot, w.get('in-link.jsonl')?.linkTarget], ['symlink', false, './ok.jsonl']);
    a.deepEqual([w.get('out-link.jsonl')?.outsideRoot, w.get('out-dir')?.outsideRoot, w.get('pipe.jsonl')?.type], [true, true, 'other']);
    a.ok(w.get('pipe.jsonl')?.skipReason && w.get('sock.jsonl')?.type === 'other');
    const res = ws(p.join(d, 'lib', 'viewsesh.db'), (s) => R.ingestDirectory(s, src, { context: CTX, fsOps: spy.fsOps }));
    a.equal(res.files.length, 1);
    const o = new Map(res.occurrences.map((x) => [x.relPath, x]));
    for (const k of names.slice(1)) a.deepEqual([spy.opened.has(p.resolve(src, k)), o.get(k)?.fileId], [false, null], k);
    a.ok(!spy.opened.has(p.resolve(outside, 'secret.jsonl')) && o.get('in-link.jsonl')?.linkTarget === './ok.jsonl');
    a.ok(`${o.get('out-link.jsonl')?.outcome} ${o.get('out-link.jsonl')?.reason}`.includes('outside root, not followed'));
    a.ok(`${o.get('out-dir')?.outcome} ${o.get('out-dir')?.reason}`.includes('outside root, not followed'));
    a.ok(o.get('pipe.jsonl')?.reason && o.get('sock.jsonl')?.reason);
    const deepRoot = p.join(d, 'deep');
    const deepOps = spyFs({
      readdirSync: (x) => ((x === deepRoot ? 0 : p.relative(deepRoot, x).split(p.sep).length) < 70 ? ['d'] : ['deep.jsonl']),
      lstatSync: (x) => (p.basename(x) === 'deep.jsonl' ? fakeStat('file') : fakeStat('dir')),
    }).fsOps;
    const dw = R.walkSourceTree(deepRoot, { fsOps: deepOps });
    a.ok(dw.length > 0 && !dw.some((e) => e.relPath.endsWith('deep.jsonl')) && dw.every((e) => e.relPath.split('/').length <= 64));
  });
});

test('REQ-SEC-063, REQ-SEC-072, REQ-SEC-073, REQ-SEC-057, REQ-SEC-081: O_NOFOLLOW/O_NONBLOCK, TOCTOU swap rejection, and unreadable file continuation', () => {
  td((d) => {
    const [src, raw] = [p.join(d, 'src'), Buffer.from('{"ok":true}\n', 'utf8')];
    const [good, toctou, bad] = [wf(src, 'c-good.jsonl', raw), wf(src, 'a-toctou.jsonl', '{"s":1}\n'), wf(src, 'b-unreadable.jsonl', '{"d":1}\n')];
    const st = fs.lstatSync(good, { bigint: true });
    const okSpy = spyFs();
    const okRead = R.readFileSafely(good, { dev: st.dev, ino: st.ino, size: st.size }, okSpy.fsOps);
    a.deepEqual([okRead.ok, okRead.bytes], [true, new Uint8Array(raw)]);
    if (process.platform !== 'win32') {
      const f = okSpy.flags[0] ?? 0;
      if (fs.constants.O_NOFOLLOW) a.notEqual(f & fs.constants.O_NOFOLLOW, 0);
      if (fs.constants.O_NONBLOCK) a.notEqual(f & fs.constants.O_NONBLOCK, 0);
    }
    const swapSpy = spyFs({ fstatSync: () => fakeStat('file', { dev: st.dev, ino: st.ino + 1n, size: st.size }) });
    a.deepEqual(R.readFileSafely(good, { dev: st.dev, ino: st.ino, size: st.size }, swapSpy.fsOps), { ok: false, reason: 'changed during read' });
    a.equal(swapSpy.closed.length, 1);
    const fdPaths = new Map<number, string>();
    const mixedSpy = spyFs({
      openSync: (x, f) => {
        if (p.resolve(x) === p.resolve(bad)) throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
        const fd = fs.openSync(x, f);
        fdPaths.set(fd, p.resolve(x));
        return fd;
      },
      fstatSync: (fd) => {
        const s = fs.fstatSync(fd, { bigint: true });
        return fdPaths.get(fd) === p.resolve(toctou) ? fakeStat('file', { dev: s.dev, ino: s.ino + 99n, size: s.size }) : s;
      },
    });
    ws(p.join(d, 'lib', 'viewsesh.db'), (s) => {
      const res = R.ingestDirectory(s, src, { context: CTX, fsOps: mixedSpy.fsOps });
      a.equal(res.files.length, 1);
      a.deepEqual(s.rebuildSourceFile(res.files[0].fileId), new Uint8Array(raw));
      const o = new Map(res.occurrences.map((x) => [x.relPath, x]));
      a.ok(o.get('a-toctou.jsonl')?.fileId === null && o.get('a-toctou.jsonl')?.reason?.includes('changed during read'));
      a.ok(o.get('b-unreadable.jsonl')?.fileId === null && o.get('b-unreadable.jsonl')?.reason?.includes('EACCES'));
    });
  });
});

test('REQ-SEC-078, REQ-SEC-079, REQ-SEC-080: entry cap stores nothing with ingest-failed custody log, and .pb/.jsonl.zst preserved byte-for-byte', () => {
  td((d) => {
    const capDir = p.join(d, 'cap');
    for (let i = 0; i < 5; i += 1) wf(capDir, `f${i}.jsonl`, `{"i":${i}}\n`);
    const spy = spyFs();
    ws(p.join(d, 'lib-cap', 'viewsesh.db'), (sCap) => {
      const r = R.ingestDirectory(sCap, capDir, { context: CTX, entryCap: 3, fsOps: spy.fsOps });
      a.deepEqual([r.entryCapExceeded, spy.opened.size, r.files.length, sCap.countSourceFiles()], [true, 0, 0, 0]);
      const done = JSON.parse(r.acquisitionCompleted.entryJson) as { event?: string; outputs?: Record<string, unknown> };
      const vals = Object.values(done.outputs ?? {});
      a.ok(done.event === 'ingest-failed' && (vals.includes(3) || vals.includes('3')) && vals.some((v) => Number(v) >= 5) && sCap.verifyCustodyChain().ok);
    });
    const pDir = p.join(d, 'preserved');
    const [pb, zst] = [new Uint8Array([0x0a, 0x04, 0xde, 0xad, 0xbe, 0xef]), new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x00, 0x01, 0x02])];
    wf(pDir, '.gemini/antigravity/conversations/00000000-0000-4000-8000-000000000001.pb', pb);
    wf(pDir, '.codex/sessions/2026/12/01/rollout-2026-12-01T00-00-00-00000000-0000-4000-8000-000000000002.jsonl.zst', zst);
    const [dbPath, exp] = [p.join(d, 'lib-pres', 'viewsesh.db'), { [hashBytes(pb)]: pb, [hashBytes(zst)]: zst } as Record<string, Uint8Array>];
    const pres = ws(dbPath, (s) => {
      const r = R.ingestDirectory(s, pDir, { context: CTX });
      a.deepEqual([r.files.length, r.versions.length, r.records.length], [2, 2, 2]);
      for (const f of r.files) a.deepEqual(s.rebuildSourceFile(f.fileId), exp[f.sha256]);
      return r;
    });
    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    for (const f of pres.files) {
      const orig = exp[f.sha256]!;
      a.ok(pres.observations.some((o) => o.kind === 'preserved' && o.fileSha256 === f.sha256));
      const ver = pres.versions.find((v) => v.fileId === f.fileId)!;
      const tr = inspect.prepare('SELECT identity FROM transcript WHERE id = ?').get(ver.transcriptId) as { identity: string } | undefined;
      const rec = pres.records.find((r) => r.versionId === ver.id)!;
      const loc = JSON.parse(rec.locator) as { start: string | number; length: string | number };
      a.deepEqual(
        [tr?.identity, rec.locatorKind, rec.recordSha256, Number(loc.start), Number(loc.length)],
        [`preserved:${f.sha256}`, 'byte-range', f.sha256, 0, orig.byteLength],
      );
    }
    inspect.close();
  });
});

test('REQ-ING-039, REQ-ING-040: .DS_Store and ._* files at any depth are never claimed or opened and are recorded as skipped (os-metadata), while near misses stay claimed', () => {
  // AppleDouble header (magic 0x00051607, version 0x00020000) and a junk .DS_Store body: bytes a claim rule would otherwise read.
  const appleDouble = new Uint8Array([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00, 0x4d, 0x61, 0x63, 0x20]);
  const dsStore = new Uint8Array([0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31]);
  // Each of these names matches a claim rule or the credential list once its `._` prefix is ignored, or sits nested at depth.
  const meta = [
    '.DS_Store',
    'projects/deep/nested/.DS_Store',
    '._s.jsonl',
    'conversations/._c.db',
    'conversations/._c.pb',
    'subagents/._a.meta.json',
    'keys/._k.pem',
    'projects/deep/nested/._t.jsonl',
  ];
  // The names match files only: a directory named `._d` is walked, and the transcript inside it is claimed.
  const nearMisses = ['x._y.jsonl', 'a.DS_Store.jsonl', '._d/inner.jsonl'];
  td((d) => {
    const src = p.join(d, 'src');
    for (const rel of meta) wf(src, rel, rel.endsWith('.DS_Store') ? dsStore : appleDouble);
    for (const [i, rel] of nearMisses.entries()) wf(src, rel, ccLine(`u-near-${i}`));
    const spy = spyFs();
    const dbPath = p.join(d, 'lib', 'viewsesh.db');
    const res = ws(dbPath, (s) => R.ingestDirectory(s, src, { context: CTX, credentialOptIn: true, fsOps: spy.fsOps }));
    const byRel = new Map(res.occurrences.map((o) => [o.relPath, o]));
    for (const rel of meta) {
      const occ = byRel.get(rel);
      a.ok(occ, `missing occurrence for ${rel}`);
      a.equal(spy.opened.has(p.resolve(src, ...rel.split('/'))), false, `${rel} was opened`);
      a.deepEqual([occ.type, occ.outcome, occ.reason, occ.adapter, occ.fileId, occ.fileSha256], ['file', 'skipped', 'os-metadata', null, null, null], rel);
    }
    for (const rel of nearMisses) {
      const occ = byRel.get(rel);
      a.ok(spy.opened.has(p.resolve(src, ...rel.split('/'))), `${rel} was not opened`);
      a.ok(occ && occ.outcome === 'stored' && occ.fileSha256 !== null && occ.adapter === 'claude-code', `${rel} was not claimed`);
    }
    a.deepEqual([byRel.get('._d')?.type, byRel.get('._d')?.outcome], ['dir', 'directory']);
    const inspect = new DatabaseSync(dbPath, { readOnly: true });
    const rows = inspect.prepare('SELECT path, outcome, reason, file_id FROM occurrence').all() as {
      path: string;
      outcome: string;
      reason: string | null;
      file_id: number | null;
    }[];
    inspect.close();
    for (const rel of meta)
      a.deepEqual(
        rows.filter((r) => r.path === rel).map((r) => [r.outcome, r.reason, r.file_id]),
        [['skipped', 'os-metadata', null]],
        rel,
      );
    const fileSpy = spyFs();
    const one = ws(p.join(d, 'lib-file', 'viewsesh.db'), (s) => R.ingestFile(s, p.join(src, '._s.jsonl'), { context: CTX, fsOps: fileSpy.fsOps }));
    a.deepEqual(
      [fileSpy.opened.size, one.files.length, one.occurrences.map((o) => [o.relPath, o.outcome, o.reason])],
      [0, 0, [['._s.jsonl', 'skipped', 'os-metadata']]],
    );
  });
});
