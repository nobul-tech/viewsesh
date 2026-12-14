// Tests of the fixture generator core: seeded values, case rendering, the
// manifest, and the committed tree (fixtures/synthetic/README.md rules 1, 2
// and 4; RFC-0005 REQ-HRN-030 and 031; RFC-0008 REQ-BLD-006).
//
// Run: node --test "fixtures/**/test/*.test.ts"

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { memoryState, scanState } from '../../../../tools/agent-hooks/src/corpus-guard.ts';
import { isMacosMetadata } from '../../../../tools/repo-check/src/macos-metadata.ts';
import { renderCase, type CaseSpec } from '../lib/case.ts';
import { jsonl, RawLine } from '../lib/jsonl.ts';
import { encode, sqlBlob, sqlText, varint, zigzag } from '../lib/protobuf.ts';
import { buildManifest, MANIFEST_PATH } from '../lib/manifest.ts';
import { Rng } from '../lib/rng.ts';
import { EMAIL, FIXTURE_ROOT, isoAt, MARKER, USER, uuidV5, fixtureUuid, words } from '../lib/values.ts';
import { checkTree, collect, writeTree } from '../generate.ts';
import { materializeCase } from '../lib/build.ts';

const SYNTH = fileURLToPath(new URL('../../', import.meta.url));
const REPO = path.resolve(SYNTH, '..', '..');

function sha256(b: Buffer | string): string {
  return createHash('sha256').update(b).digest('hex');
}

function tmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-fixture-test-'));
}

const sample: CaseSpec = {
  harness: 'core',
  name: 'sample',
  generator: 'fixtures/synthetic/generators/test/core.test.ts',
  requirements: ['REQ-HRN-030'],
  purpose: 'A sample case for the core tests.',
  expected: 'Nothing: this case is never written to the repository.',
  files: [{ path: 'input/a.txt', content: 'alpha\n' }],
};

describe('rng (README rule 4: values from the seed)', () => {
  it('REQ-BLD-006: the byte stream is SHA-256 of the length-prefixed seed and a counter', () => {
    const seed = 'core/sample';
    const block0 = createHash('sha256').update(`${seed.length}:${seed}:0`).digest();
    const block1 = createHash('sha256').update(`${seed.length}:${seed}:1`).digest();
    assert.deepEqual(new Rng(seed).bytes(40), Buffer.concat([block0, block1]).subarray(0, 40));
  });

  it('REQ-BLD-006: reads in pieces give the same stream as one read', () => {
    const a = new Rng('x');
    const b = new Rng('x');
    assert.deepEqual(Buffer.concat([a.bytes(7), a.bytes(33), a.bytes(1)]), b.bytes(41));
  });

  it('int stays in range and pick and hex are deterministic', () => {
    const r = new Rng('ints');
    for (let i = 0; i < 1000; i++) {
      const v = r.int(7);
      assert.ok(Number.isInteger(v) && v >= 0 && v < 7);
    }
    assert.equal(new Rng('h').hex(5), new Rng('h').bytes(3).toString('hex').slice(0, 5));
    assert.equal(new Rng('p').pick(['a', 'b', 'c']), new Rng('p').pick(['a', 'b', 'c']));
    assert.throws(() => r.int(0), RangeError);
  });

  it('fork gives an independent stream named by its label', () => {
    assert.deepEqual(new Rng('s').fork('a').bytes(8), new Rng('s/a').bytes(8));
  });
});

describe('reserved values (README rule 4)', () => {
  it('uuidV5 matches the RFC 4122 vector Python gives for python.org', () => {
    assert.equal(uuidV5('python.org', '6ba7b810-9dad-11d1-80b4-00c04fd430c8'), '886313e1-3b8a-5372-9b90-0c9aee199e5d');
  });

  it('fixture UUIDs come from the fixed namespace and the seed', () => {
    const ns = uuidV5('viewsesh-synthetic-fixture', '6ba7b810-9dad-11d1-80b4-00c04fd430c8');
    assert.equal(ns, '45d57ebd-e53b-5c45-806c-68d00b6c13ec');
    assert.equal(fixtureUuid('core/sample', 'session'), uuidV5('core/sample/session', ns));
  });

  it('timestamps count from the fixed epoch, in UTC with milliseconds', () => {
    assert.equal(isoAt(0), '2000-01-01T00:00:00.000Z');
    assert.equal(isoAt(1500), '2000-01-01T00:00:01.500Z');
  });

  it('names, paths and addresses are the reserved ones', () => {
    assert.equal(MARKER, 'viewsesh-synthetic-fixture');
    assert.equal(FIXTURE_ROOT, '/synthetic/viewsesh-fixture');
    assert.equal(USER, 'fixture-user');
    assert.ok(EMAIL.endsWith('@example.com'));
  });

  it('words come from the lorem vocabulary only', () => {
    const w = words(new Rng('w'), 50).split(' ');
    assert.equal(w.length, 50);
    for (const x of w) assert.match(x, /^[a-z]+$/);
  });
});

describe('JSON Lines bytes', () => {
  it('writes one record per line, raw lines as given, and the chosen line ending and BOM', () => {
    assert.equal(jsonl([{ a: 1 }, new RawLine('{"b":'), { c: 'x' }]).toString('utf8'), '{"a":1}\n{"b":\n{"c":"x"}\n');
    assert.equal(jsonl([{ a: 1 }], { eol: '\r\n', bom: true }).toString('latin1'), '\xEF\xBB\xBF{"a":1}\r\n');
    assert.equal(jsonl([{ a: 1 }, { a: 2 }], { finalNewline: false }).toString('utf8'), '{"a":1}\n{"a":2}');
    assert.equal(jsonl([]).length, 0);
  });
});

describe('protobuf wire format', () => {
  it('encodes the varint examples of the protobuf encoding guide', () => {
    assert.equal(varint(1).toString('hex'), '01');
    assert.equal(varint(150).toString('hex'), '9601');
    assert.equal(varint(-2).toString('hex'), 'feffffffffffffffff01');
    assert.equal(zigzag(-1), 1n);
    assert.equal(zigzag(1), 2n);
    assert.equal(zigzag(-2), 3n);
  });

  it('encodes fields in order: varint, LEN string, nested message, fixed64 and fixed32', () => {
    // Field 1 = 150 is 08 96 01; field 2 = "testing" is 12 07 74 65 73 74 69 6e 67 (encoding guide).
    assert.equal(encode([{ no: 1, varint: 150 }]).toString('hex'), '089601');
    assert.equal(encode([{ no: 2, bytes: 'testing' }]).toString('hex'), '120774657374696e67');
    assert.equal(encode([{ no: 3, message: [{ no: 1, varint: 150 }] }]).toString('hex'), '1a03089601');
    assert.equal(
      encode([
        { no: 4, fixed64: 1n },
        { no: 5, fixed32: 1 },
      ]).toString('hex'),
      '2101000000000000002d01000000',
    );
    assert.equal(encode([{ no: 6, sint: -1 }]).toString('hex'), '3001');
  });

  it('writes SQL blob and text literals', () => {
    assert.equal(sqlBlob(Buffer.from([0x0a, 0xff])), "X'0AFF'");
    assert.equal(sqlText("it's"), "'it''s'");
  });
});

describe('case rendering', () => {
  it('writes the inputs and a case.json placeholder for the expected records', () => {
    const files = renderCase(sample);
    assert.deepEqual([...files.keys()].sort(), ['core/sample/case.json', 'core/sample/input/a.txt']);
    const meta = JSON.parse(files.get('core/sample/case.json')!.toString('utf8'));
    assert.equal(meta.synthetic, true);
    assert.equal(meta.generator, sample.generator);
    assert.deepEqual(meta.inputs, ['input/a.txt']);
    assert.equal(meta.expected.status, 'pending-adapter');
  });

  it('rejects paths outside input/, absolute paths, backslashes and ..', () => {
    for (const p of ['a.txt', '/input/a.txt', 'input\\a.txt', 'input/../a.txt', 'input/./a.txt', 'input//a.txt']) {
      assert.throws(() => renderCase({ ...sample, files: [{ path: p, content: '' }] }), Error, p);
    }
  });

  it('rejects duplicate paths and bad harness or case names', () => {
    assert.throws(() => renderCase({ ...sample, files: [sample.files[0], sample.files[0]] }));
    assert.throws(() => renderCase({ ...sample, name: 'Bad Name' }));
    assert.throws(() => renderCase({ ...sample, harness: '../x' }));
  });
});

describe('manifest (REQ-HRN-030)', () => {
  it('REQ-HRN-030: lists every file with its SHA-256, size, generator, case and synthetic: true', () => {
    const files = renderCase(sample);
    const m = JSON.parse(buildManifest([sample]));
    assert.equal(m.files.length, files.size);
    for (const e of m.files) {
      const bytes = files.get(e.path.slice('fixtures/synthetic/'.length))!;
      assert.equal(e.sha256, sha256(bytes));
      assert.equal(e.bytes, bytes.length);
      assert.equal(e.synthetic, true);
      assert.equal(e.generator, sample.generator);
      assert.equal(e.case, 'core/sample');
    }
    const paths = m.files.map((e: { path: string }) => e.path);
    assert.deepEqual(paths, [...paths].sort());
  });

  it('is the same text for the same cases in any order', () => {
    const other: CaseSpec = { ...sample, name: 'other' };
    assert.equal(buildManifest([sample, other]), buildManifest([other, sample]));
  });
});

describe('the committed tree (README rules 1 and 2; REQ-BLD-006)', () => {
  it('REQ-BLD-006: every committed fixture and MANIFEST.json equal the generators output byte for byte', () => {
    const problems = checkTree(SYNTH, collect());
    assert.deepEqual(problems, []);
  });

  it('REQ-HRN-030, REQ-HRN-031: the generated tree passes the corpus guard with no finding', () => {
    const files: Record<string, Buffer> = {};
    for (const [p, b] of collect().files) files[`fixtures/synthetic/${p}`] = b;
    files[MANIFEST_PATH] = Buffer.from(collect().manifest, 'utf8');
    const findings = scanState(memoryState(files), { repoRoot: REPO, denylist: [], corpusPaths: [] });
    assert.deepEqual(
      findings.map((f) => `${f.rule} ${f.file}:${f.line} ${f.reason}`),
      [],
    );
  });

  it('REQ-BLD-006: every fixture path, committed or built at test time, fits a Windows checkout', () => {
    // Windows paths stop at 259 characters unless core.longpaths is set. A bound of 210 from the
    // repository root leaves 49 for the clone directory (a GitHub runner's D:\a\viewsesh\viewsesh\ is 23).
    const m = JSON.parse(collect().manifest) as { files: { path: string }[]; builtAtTest: { path: string }[] };
    const long = [...m.files, ...m.builtAtTest].map((e) => e.path).filter((p) => p.length > 210);
    assert.deepEqual(long, []);
  });

  it('REQ-HRN-030: every requirement ID named by a synthetic case is active and not superseded in rfcs/', () => {
    const active = new Set<string>();
    const superseded = new Set<string>();
    const rfcDir = path.join(REPO, 'rfcs');
    for (const entry of fs.readdirSync(rfcDir)) {
      if (!entry.endsWith('.md') || entry === 'README.md' || isMacosMetadata(entry)) continue;
      for (const line of fs.readFileSync(path.join(rfcDir, entry), 'utf8').split('\n')) {
        const m = /^\|\s*`?(REQ-[A-Z]+-\d+)`?\s*\|\s*(.*?)\s*\|/.exec(line);
        if (m === null) continue;
        if (/^Superseded\b/i.test(m[2])) superseded.add(m[1]);
        else active.add(m[1]);
      }
    }
    const bad: string[] = [];
    for (const [p, b] of collect().files) {
      if (!p.endsWith('/case.json')) continue;
      const meta = JSON.parse(b.toString('utf8')) as { case: string; requirements: string[] };
      for (const r of meta.requirements) {
        if (superseded.has(r)) bad.push(`${meta.case}: superseded ${r}`);
        else if (!active.has(r)) bad.push(`${meta.case}: unknown ${r}`);
      }
    }
    assert.deepEqual(bad, []);
  });

  it('writeTree then checkTree round-trips in an empty directory', () => {
    const dir = tmp();
    try {
      const out = collect();
      writeTree(dir, out);
      assert.deepEqual(checkTree(dir, out), []);
      fs.writeFileSync(path.join(dir, 'stale.txt'), 'x');
      assert.deepEqual(checkTree(dir, out), ['stale file not made by any generator: stale.txt']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('generate.ts command line', () => {
  const script = fileURLToPath(new URL('../generate.ts', import.meta.url));
  const run = (args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

  it('--check exits 0 on the committed tree', () => {
    const r = run(['--check']);
    assert.equal(r.status, 0, r.stderr);
  });

  it('--check exits 1 and names each difference; a write then makes the tree match', () => {
    const dir = tmp();
    try {
      fs.writeFileSync(path.join(dir, 'stale.txt'), 'x');
      const r = run(['--check', '--root', dir]);
      assert.equal(r.status, 1);
      assert.match(r.stderr, /missing: MANIFEST\.json/);
      assert.match(r.stderr, /stale file not made by any generator: stale\.txt/);
      fs.rmSync(path.join(dir, 'stale.txt'));
      assert.equal(run(['--root', dir]).status, 0);
      assert.equal(run(['--check', '--root', dir]).status, 0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--help exits 0 and an unknown argument exits 2', () => {
    assert.equal(run(['--help']).status, 0);
    assert.equal(run(['--bogus']).status, 2);
  });
});

describe('test-time building (README rule 5)', () => {
  it('builds each .sql source into a SQLite database and copies the other inputs', () => {
    const caseDir = tmp();
    const out = tmp();
    try {
      fs.mkdirSync(path.join(caseDir, 'input', 'd'), { recursive: true });
      fs.writeFileSync(path.join(caseDir, 'input', 'd', 'store.db.sql'), "CREATE TABLE t (k TEXT);\nINSERT INTO t VALUES ('a');\n");
      fs.writeFileSync(path.join(caseDir, 'input', 'd', 'meta.json'), '{}\n');
      const built = materializeCase(caseDir, out);
      assert.deepEqual(built, ['d/meta.json', 'd/store.db']);
      const head = fs
        .readFileSync(path.join(out, 'd', 'store.db'))
        .subarray(0, 16)
        .toString('latin1');
      assert.equal(head, 'SQLite format 3\0');
      assert.equal(fs.existsSync(path.join(out, 'd', 'store.db.sql')), false);
    } finally {
      fs.rmSync(caseDir, { recursive: true, force: true });
      fs.rmSync(out, { recursive: true, force: true });
    }
  });
});
