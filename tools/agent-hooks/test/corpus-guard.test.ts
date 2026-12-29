// Tests for the corpus guard's rules (G1 to G9 of research 7141-5 section 8.2)
// and its agent-hook mode (RFC-0005 REQ-HRN-007, REQ-HRN-012).
//
// The guard scans this file too, so identities, harness envelope keys and
// the corpus variable are assembled at run time and never appear literally.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

import { main, memoryState, parseAllow, parseDenylist, runHook, scanState, type Finding, type ScanOptions } from '../src/corpus-guard.ts';

const AT = '@';
const SLASH = '/';
const BSL = '\\';
const MAC_HOME = SLASH + 'Users' + SLASH;
const LINUX_HOME = SLASH + 'home' + SLASH;
const MARKER = 'viewsesh-synthetic-fixture';
const MARKER_CWD = '/synthetic/viewsesh-fixture/project';
const CORPUS_VAR = 'VIEWSESH' + '_CORPUS';
const SNAPSHOT_MATCHER = 'toMatch' + 'Snapshot';
const SQLITE_MAGIC = Buffer.from('SQLite format 3\u0000', 'latin1');
const corpEmail = 'alice.smith' + AT + 'corp-mail.io';

function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function ccRecord(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    parentUuid: null,
    isSidechain: false,
    userType: 'external',
    cwd: '/synthetic/project',
    sessionId: 'abc-123',
    gitBranch: 'main',
    type: 'user',
    uuid: 'u-1',
    timestamp: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
}

function ccLine(extra: Record<string, unknown> = {}): string {
  return JSON.stringify(ccRecord(extra));
}

function codexLine(): string {
  return JSON.stringify({ timestamp: '2026-01-01T00:00:00Z', type: 'session_meta', payload: { id: 't-1' } });
}

function antigravityLine(): string {
  return JSON.stringify({ step_index: 3, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-01-01' });
}

function cursorLine(): string {
  return JSON.stringify({ role: 'user', message: { content: [{ type: 'text', text: 'hi' }] } });
}

const ROOT = path.join(os.tmpdir(), 'viewsesh-guard-unit-root');

function opts(extra: Partial<ScanOptions> = {}): ScanOptions {
  return { repoRoot: ROOT, denylist: [], corpusPaths: [], ...extra };
}

function scan(files: Record<string, string | Buffer>, extra: Partial<ScanOptions> = {}): Finding[] {
  return scanState(memoryState(files), opts(extra));
}

function rules(files: Record<string, string | Buffer>, extra: Partial<ScanOptions> = {}): string[] {
  return scan(files, extra).map((f) => f.rule);
}

function manifestFor(files: Record<string, string | Buffer>): string {
  const entries = Object.entries(files).map(([p, content]) => ({
    path: p,
    sha256: sha256(content),
    generator: 'fixtures/synthetic/generators/test.ts',
    synthetic: true,
  }));
  return JSON.stringify({ version: 1, files: entries }, null, 2);
}

// ---------------------------------------------------------------- G1

test('REQ-HRN-029 G1 rejects transcript and database extensions outside fixtures/synthetic/', () => {
  const exts = [
    '.jsonl',
    '.ndjson',
    '.db',
    '.db-wal',
    '.db-shm',
    '.db-journal',
    '.sqlite',
    '.sqlite-wal',
    '.sqlite3',
    '.vscdb',
    '.vscdb-wal',
    '.pb',
    '.jsonl.zst',
  ];
  for (const ext of exts) {
    assert.ok(rules({ [`docs/session${ext}`]: 'x\n' }).includes('G1'), `docs/session${ext} must fail G1`);
  }
});

test('REQ-HRN-029 G1 allows a .jsonl under fixtures/synthetic/ and rejects databases there', () => {
  const fixture = ccLine({ cwd: MARKER_CWD }) + '\n';
  const files = { 'fixtures/synthetic/cc/basic.jsonl': fixture };
  const withManifest = { ...files, 'fixtures/synthetic/MANIFEST.json': manifestFor(files) };
  assert.deepEqual(rules(withManifest), []);
  const db = { 'fixtures/synthetic/cursor/store.db': 'x' };
  assert.ok(rules({ ...db, 'fixtures/synthetic/MANIFEST.json': manifestFor(db) }).includes('G1'));
});

test('REQ-HRN-029 G1 rejects a SQLite database by its header whatever its name', () => {
  const buf = Buffer.concat([SQLITE_MAGIC, Buffer.alloc(100)]);
  assert.ok(rules({ 'docs/notes.txt': buf }).includes('G1'));
  assert.deepEqual(rules({ 'docs/notes.txt': 'SQLite format 3 is a file format.\n' }), []);
});

// ---------------------------------------------------------------- G2

test('REQ-HRN-030 G2 passes an empty fixtures/synthetic/ and a manifest that lists every fixture', () => {
  assert.deepEqual(rules({ 'fixtures/synthetic/README.md': '# Fixtures\n' }), []);
  const files = { 'fixtures/synthetic/cc/a.jsonl': ccLine({ cwd: MARKER_CWD }) + '\n' };
  assert.deepEqual(rules({ ...files, 'fixtures/synthetic/MANIFEST.json': manifestFor(files) }), []);
});

test('REQ-HRN-030 G2 rejects an unlisted fixture, a wrong hash, a missing synthetic flag and a missing file', () => {
  const content = ccLine({ cwd: MARKER_CWD }) + '\n';
  assert.ok(rules({ 'fixtures/synthetic/cc/a.jsonl': content }).includes('G2'), 'unlisted, no manifest');

  const listed = { 'fixtures/synthetic/cc/a.jsonl': content };
  const extra = { ...listed, 'fixtures/synthetic/cc/b.jsonl': content };
  assert.ok(rules({ ...extra, 'fixtures/synthetic/MANIFEST.json': manifestFor(listed) }).includes('G2'), 'unlisted');

  const wrongHash = manifestFor({ 'fixtures/synthetic/cc/a.jsonl': 'other bytes' });
  assert.ok(rules({ ...listed, 'fixtures/synthetic/MANIFEST.json': wrongHash }).includes('G2'), 'hash');

  const noFlag = JSON.stringify({
    version: 1,
    files: [{ path: 'fixtures/synthetic/cc/a.jsonl', sha256: sha256(content), generator: 'g.ts' }],
  });
  assert.ok(rules({ ...listed, 'fixtures/synthetic/MANIFEST.json': noFlag }).includes('G2'), 'synthetic flag');

  const ghost = manifestFor({ ...listed, 'fixtures/synthetic/cc/gone.jsonl': 'x' });
  assert.ok(rules({ ...listed, 'fixtures/synthetic/MANIFEST.json': ghost }).includes('G2'), 'missing file');

  assert.ok(rules({ ...listed, 'fixtures/synthetic/MANIFEST.json': '{ not json' }).includes('G2'), 'bad JSON');
});

// ---------------------------------------------------------------- G3

test('REQ-HRN-031 G3 rejects an unmarked transcript fixture and passes a marked or empty one', () => {
  const unmarked = { 'fixtures/synthetic/cc/a.jsonl': ccLine() + '\n' };
  const r = rules({ ...unmarked, 'fixtures/synthetic/MANIFEST.json': manifestFor(unmarked) });
  assert.ok(r.includes('G3'), 'unmarked fixture');

  const plain = { 'fixtures/synthetic/cursor/t.jsonl': cursorLine() + '\n' };
  assert.ok(rules({ ...plain, 'fixtures/synthetic/MANIFEST.json': manifestFor(plain) }).includes('G3'), 'no marker anywhere');

  const marked = {
    'fixtures/synthetic/cursor/t.jsonl': JSON.stringify({ role: 'user', message: { text: MARKER } }) + '\n',
    'fixtures/synthetic/cc/a.jsonl': ccLine({ cwd: MARKER_CWD }) + '\n',
    'fixtures/synthetic/cc/empty.jsonl': '',
  };
  assert.deepEqual(rules({ ...marked, 'fixtures/synthetic/MANIFEST.json': manifestFor(marked) }), []);
});

// ---------------------------------------------------------------- G4

test('REQ-HRN-032 G4 rejects a harness record in any text file', () => {
  for (const line of [ccLine(), codexLine(), antigravityLine(), cursorLine()]) {
    assert.ok(rules({ 'docs/notes.md': `Example:\n\n${line}\n` }).includes('G4'), line.slice(0, 40));
  }
  const pretty = JSON.stringify(ccRecord(), null, 2);
  assert.ok(rules({ 'docs/example.json': pretty + '\n' }).includes('G4'), 'pretty-printed record');
  const embedded = JSON.stringify({ log: ccLine() });
  assert.ok(rules({ 'src/data.ts': `export const s = ${embedded};\n` }).includes('G4'), 'escaped record');
});

test('REQ-HRN-032 G4 passes marked records and prose that names envelope keys', () => {
  assert.deepEqual(rules({ 'docs/notes.md': ccLine({ cwd: MARKER_CWD }) + '\n' }), []);
  const prose = 'Records carry `sessionId`, `parentUuid`, `uuid`, `cwd` and `gitBranch`.\n';
  assert.deepEqual(rules({ 'docs/notes.md': prose }), []);
  // A field catalog maps each key to statistics, never to a record's value.
  const stats = { count: 3, types: ['str'] };
  const catalog = JSON.stringify({ fields: { sessionId: stats, parentUuid: stats, uuid: stats, cwd: stats, gitBranch: stats } }, null, 2);
  assert.deepEqual(rules({ 'docs/catalog.json': catalog + '\n' }), []);
});

// ---------------------------------------------------------------- G5

test('REQ-HRN-033 G5 rejects home-directory paths and emails outside reserved domains', () => {
  const cases = [
    `cd ${MAC_HOME}alice/repos\n`,
    `path: ${LINUX_HOME}alice/x\n`,
    `C:${BSL}Users${BSL}alice${BSL}repos\n`,
    `C:${SLASH}Users${SLASH}alice${SLASH}repos\n`,
    JSON.stringify({ p: `C:${BSL}Users${BSL}alice${BSL}x` }) + '\n',
    `"${MAC_HOME}alice"\n`,
    `mail ${corpEmail}\n`,
  ];
  for (const c of cases) {
    assert.ok(rules({ 'docs/a.md': c }).includes('G5'), JSON.stringify(c));
  }
});

test('REQ-HRN-033 G5 passes placeholders, the fixture user, reserved domains and URLs', () => {
  const ok = [
    `${MAC_HOME}<name>/repos\n`,
    `a \`${MAC_HOME}...\` path\n`,
    `${MAC_HOME}fixture-user/x\n`,
    `${LINUX_HOME}fixture-user/x\n`,
    `${MAC_HOME}Shared/x\n`,
    `a${AT}example.com b${AT}sub.example.org c${AT}example.net d${AT}host.test e${AT}a.invalid f${AT}x.example\n`,
    `see https://site.io${LINUX_HOME}page and ~/repos/x\n`,
    'import x from "@scope/pkg";\n',
  ];
  for (const c of ok) {
    assert.deepEqual(rules({ 'docs/a.md': c }), [], JSON.stringify(c));
  }
});

test('REQ-HRN-033 G5 rejects Git Bash, WSL, lowercase, escaped, URL-encoded and non-ASCII home paths', () => {
  const cases = [
    `cd ${SLASH}c${MAC_HOME}alice/repos\n`,
    `${SLASH}mnt${SLASH}c${MAC_HOME}alice/x\n`,
    `c:${BSL}users${BSL}alice${BSL}x\n`,
    `${SLASH}users${SLASH}alice${SLASH}x\n`,
    `{"p":"${BSL}${SLASH}Users${BSL}${SLASH}alice${BSL}${SLASH}x"}\n`,
    `file:${SLASH}${SLASH}${SLASH}c%3A${SLASH}Users${SLASH}alice${SLASH}x\n`,
    `${SLASH}var${LINUX_HOME}alice/x\n`,
    `${LINUX_HOME}élodie/x\n`,
  ];
  for (const c of cases) {
    assert.ok(rules({ 'docs/a.md': c }).includes('G5'), JSON.stringify(c));
  }
  for (const c of [`${MAC_HOME}$USER/x\n`, `C:${BSL}Users${BSL}%USERNAME%${BSL}x\n`, `C:${BSL}Users${BSL}<name>${BSL}x\n`]) {
    assert.deepEqual(rules({ 'docs/a.md': c }), [], JSON.stringify(c));
  }
});

test('REQ-HRN-031 REQ-HRN-032 the marker counts only in its designated field', () => {
  const mentions = ccLine({ message: { content: `see ${MARKER} and ${MARKER_CWD}` } });
  assert.ok(rules({ 'docs/notes.md': mentions + '\n' }).includes('G4'), 'Claude Code record that only mentions the marker');
  const cursorMention = JSON.stringify({ role: 'user', message: { text: `the marker is ${MARKER}` } });
  assert.ok(rules({ 'docs/notes.md': cursorMention + '\n' }).includes('G4'), 'marker inside a sentence');
  const fixture = { 'fixtures/synthetic/cursor/t.jsonl': cursorMention + '\n' };
  assert.ok(rules({ ...fixture, 'fixtures/synthetic/MANIFEST.json': manifestFor(fixture) }).includes('G3'));
});

test('REQ-HRN-032 REQ-HRN-033 UTF-16, NUL bytes and a byte-order mark do not hide records or identities', () => {
  const text = `${ccLine()}\nmail ${corpEmail}\n`;
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
  const r16 = rules({ 'docs/x.txt': utf16 });
  assert.ok(r16.includes('G4') && r16.includes('G5'), `UTF-16LE: ${r16}`);
  const nul = Buffer.concat([Buffer.from([0]), Buffer.from(text)]);
  const rNul = rules({ 'docs/x.txt': nul });
  assert.ok(rNul.includes('G4') && rNul.includes('G5'), `NUL prefix: ${rNul}`);
  const bom = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(cursorLine() + '\n')]);
  assert.ok(rules({ 'docs/x.txt': bom }).includes('G4'), 'BOM before a Cursor line');
});

test('REQ-HRN-029 G1 rejects compressed transcripts and database backups', () => {
  for (const name of ['docs/s.jsonl.gz', 'docs/s.ndjson.xz', 'docs/state.vscdb.backup']) {
    assert.ok(rules({ [name]: 'x' }).includes('G1'), name);
  }
});

test('REQ-HRN-029 G1 rejects any file in a real-data directory', () => {
  for (const p of ['.viewsesh-dev/library/x.bin', 'apps/desktop/.viewsesh-dev/l', 'corpus/a.txt', '.corpus-out/r.json', '.viewsesh/x', 'notes.viewsesh']) {
    assert.ok(rules({ [p]: 'x\n' }).includes('G1'), p);
  }
  assert.deepEqual(rules({ 'docs/corpus/notes.md': 'x\n' }), [], 'only the root corpus/ is real data');
});

test('REQ-HRN-029 G1 rejects every rotated, archived or copied transcript and database name, not text sources', () => {
  for (const p of ['docs/a.jsonl.7z', 'docs/a.jsonl.1', 'docs/a.ndjson.bak', 'docs/s.db-1', 'docs/state.vscdb.bak2']) {
    assert.ok(rules({ [p]: 'x' }).includes('G1'), p);
  }
  for (const p of ['docs/store.db.sql', 'docs/a.jsonl.md']) {
    assert.deepEqual(rules({ [p]: 'x\n' }), [], p);
  }
});

test('REQ-HRN-034 G6 reports compressed and archive files, whose content cannot be scanned, unless allowed', () => {
  const gzip = Buffer.from([0x1f, 0x8b, 0x08, 0x00, 1, 2, 3, 4]);
  const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4]);
  assert.ok(rules({ 'docs/x.bin': gzip }).includes('G6'));
  assert.ok(rules({ 'docs/y.bin': zip }).includes('G6'));
  assert.deepEqual(rules({ '.guard-allow': 'G6 docs/x.bin * -- reviewed test archive\n', 'docs/x.bin': gzip }), []);
});

test('REQ-HRN-031 REQ-HRN-032 each record needs its own marker', () => {
  const marked = ccRecord({ cwd: MARKER_CWD });
  const real = ccRecord();
  assert.ok(rules({ 'docs/a.json': JSON.stringify([marked, real]) + '\n' }).includes('G4'), 'one-line array');
  assert.ok(rules({ 'docs/b.json': JSON.stringify([marked, real], null, 2) + '\n' }).includes('G4'), 'pretty array');
  const nested = ccRecord({ message: { content: [{ type: 'tool_use', input: { cwd: MARKER_CWD } }] } });
  assert.ok(rules({ 'docs/c.md': JSON.stringify(nested) + '\n' }).includes('G4'), 'marker in a nested object');
  const codex = { timestamp: 't', type: 'response_item', payload: { command: [MARKER] } };
  assert.ok(rules({ 'docs/d.md': JSON.stringify(codex) + '\n' }).includes('G4'), 'marker inside an array');
  assert.deepEqual(rules({ 'docs/e.json': JSON.stringify([marked, marked]) + '\n' }), [], 'all marked');
});

test('REQ-HRN-032 REQ-HRN-033 mixed encodings and UTF-32 do not hide records or identities', () => {
  const text = `${ccLine()}\nmail ${corpEmail}\n`;
  const mixed = Buffer.concat([Buffer.alloc(9000, 0x61), Buffer.from('\n'), Buffer.from(text, 'utf16le')]);
  const rm = rules({ 'docs/m.txt': mixed });
  assert.ok(rm.includes('G4') && rm.includes('G5'), `mixed: ${rm}`);
  const utf32 = Buffer.alloc(text.length * 4);
  for (let i = 0; i < text.length; i++) utf32.writeUInt32LE(text.charCodeAt(i), i * 4);
  const r32 = rules({ 'docs/u.txt': utf32 });
  assert.ok(r32.includes('G4') && r32.includes('G5'), `UTF-32: ${r32}`);
});

test('REQ-HRN-033 G5 rejects UNC, WSL share, URL-encoded, remote, double-escaped, Cygwin and APFS home paths', () => {
  const cases = [
    `${BSL}${BSL}wsl.localhost${BSL}Ubuntu${BSL}home${BSL}alice${BSL}x\n`,
    `${BSL}${BSL}wsl$${BSL}Ubuntu${BSL}home${BSL}alice\n`,
    `${BSL}${BSL}host${BSL}c$${BSL}Users${BSL}alice${BSL}x\n`,
    `file%3A%2F%2F%2F${'Users'}%2F${'alice'}%2Fx\n`,
    `vscode-remote:${SLASH}${SLASH}wsl%2Bubuntu${LINUX_HOME}alice/x\n`,
    `"${BSL}${BSL}${BSL}${SLASH}Users${BSL}${BSL}${BSL}${SLASH}alice"\n`,
    `${SLASH}cygdrive${SLASH}c${MAC_HOME}alice/x\n`,
    `${SLASH}System${SLASH}Volumes${SLASH}Data${MAC_HOME}alice/x\n`,
  ];
  for (const c of cases) {
    assert.ok(rules({ 'docs/a.md': c }).includes('G5'), JSON.stringify(c));
  }
});

test('REQ-HRN-032 every record is found and judged, however it is wrapped', () => {
  const marked = ccRecord({ cwd: MARKER_CWD });
  const real = ccRecord();
  const cases: Record<string, string> = {
    'nested array': JSON.stringify([[real]]),
    'array of JSON Lines strings': JSON.stringify([JSON.stringify(real)]),
    'marked envelope with real children': JSON.stringify({ ...marked, children: [real, real] }),
    'fenced pretty array': '```json\n' + JSON.stringify([marked, real], null, 2) + '\n```',
    'two objects on one line': `${JSON.stringify(marked)} ${JSON.stringify(real)}`,
    'code literal': `const x = [${JSON.stringify(marked)}, ${JSON.stringify(real)}];`,
  };
  for (const [name, text] of Object.entries(cases)) {
    assert.ok(rules({ 'docs/a.md': text + '\n' }).includes('G4'), name);
  }
  const fixture = { 'fixtures/synthetic/cc/a.json': JSON.stringify({ ...marked, children: [real] }) + '\n' };
  assert.ok(rules({ ...fixture, 'fixtures/synthetic/MANIFEST.json': manifestFor(fixture) }).includes('G3'), 'fixture envelope');
  assert.deepEqual(rules({ 'docs/b.md': `const y = [${JSON.stringify(marked)}, ${JSON.stringify(marked)}];\n` }), [], 'all marked');
});

test('REQ-HRN-032 REQ-HRN-033 UTF-16 followed by other bytes, or a stray BOM, hides nothing', () => {
  const text = `${ccLine()}\nmail ${corpEmail}\n`;
  const utf16ThenUtf8 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('header\n', 'utf16le'), Buffer.from(text)]);
  const r1 = rules({ 'docs/a.txt': utf16ThenUtf8 });
  assert.ok(r1.includes('G4') && r1.includes('G5'), `UTF-16 then UTF-8: ${r1}`);
  const strayBom = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text)]);
  const r2 = rules({ 'docs/b.txt': strayBom });
  assert.ok(r2.includes('G4') && r2.includes('G5'), `stray BOM: ${r2}`);
});

test('REQ-HRN-035 REQ-HRN-039 a non-ASCII denylist term in a path is found and hidden', () => {
  const term = 'mattér-42';
  const findings = scan({ [`docs/${term}/a.md`]: 'x\n' }, { denylist: parseDenylist(term) });
  assert.ok(
    findings.some((f) => f.rule === 'G7'),
    'G7 on the path',
  );
  for (const f of findings) assert.ok(!f.file.includes(term), 'path hidden');
});

test('REQ-HRN-029 REQ-HRN-034 more names, real-data forms and compression headers', () => {
  for (const p of ['docs/conv.pb.bak', 'Corpus/a.txt', 'data/x.viewsesh/a.bin']) {
    assert.ok(rules({ [p]: 'x' }).includes('G1'), p);
  }
  for (const p of ['src/claude.jsonl.mts', 'src/app.db.js', 'config/app.db.yaml']) {
    assert.deepEqual(rules({ [p]: 'x\n' }), [], p);
  }
  const zlib = Buffer.from([0x78, 0x9c, 1, 2, 3]);
  const lz4 = Buffer.from([0x04, 0x22, 0x4d, 0x18, 1]);
  const emptyZip = Buffer.from([0x50, 0x4b, 0x05, 0x06, 0]);
  for (const [name, b] of [
    ['zlib', zlib],
    ['lz4', lz4],
    ['empty zip', emptyZip],
  ] as const) {
    assert.ok(rules({ 'docs/x.bin': b }).includes('G6'), name);
  }
  assert.deepEqual(rules({ 'docs/names.md': 'BZhang wrote this.\n' }), [], 'BZh followed by text is not bzip2');
});

test('REQ-HRN-033 G5 rejects WSL URIs, /Volumes, deep UNC paths, double encoding and encoded emails', () => {
  const cases = [
    `${SLASH}${SLASH}wsl.localhost${SLASH}Ubuntu${LINUX_HOME}alice/x\n`,
    `file:${SLASH}${SLASH}wsl.localhost${SLASH}Ubuntu${LINUX_HOME}alice/x\n`,
    `${SLASH}Volumes${SLASH}Disk${MAC_HOME}alice/x\n`,
    `${BSL}${BSL}host${BSL}share${BSL}a${BSL}b${BSL}Users${BSL}alice\n`,
    `file%253A%252F%252F%252F${'Users'}%252F${'alice'}%252Fx\n`,
    `mailto:${'alice.smith'}%40${'corp-mail.io'}\n`,
  ];
  for (const c of cases) {
    assert.ok(rules({ 'docs/a.md': c }).includes('G5'), JSON.stringify(c));
  }
});

test('REQ-HRN-032 a nested catalog that maps envelope keys to statistics is not a record', () => {
  const stats = { count: 3, types: ['str'] };
  const catalog = {
    harnesses: {
      claude: { fields: { sessionId: stats, uuid: stats, cwd: stats } },
      cursor: { fields: { role: stats, message: stats } },
      codex: { fields: { timestamp: stats, type: stats, payload: stats } },
    },
  };
  assert.deepEqual(rules({ 'docs/catalog.json': JSON.stringify(catalog, null, 2) + '\n' }), []);
  // Longer than one 400-line block, so blocks are judged as windows that do not parse whole.
  const big: Record<string, unknown> = {};
  for (let i = 0; i < 120; i++) big[`h${i}`] = { sessionId: stats, cwd: stats, uuid: stats };
  assert.deepEqual(rules({ 'docs/big-catalog.json': JSON.stringify(big, null, 2) + '\n' }), [], 'windowed catalog');
});

test('REQ-HRN-032 the record search is linear in the text, even with unclosed brackets', () => {
  const text = '{"' + 'sessionId":' + '['.repeat(64 * 1024) + '\n';
  const t0 = Date.now();
  scan({ 'docs/a.txt': text });
  assert.ok(Date.now() - t0 < 1000, `took ${Date.now() - t0} ms`);
});

test('REQ-HRN-032 a record nested past the depth limit fails closed', () => {
  let deep: unknown = ccRecord();
  for (let i = 0; i < 15; i++) deep = [deep];
  assert.ok(rules({ 'docs/a.json': JSON.stringify(deep) + '\n' }).includes('G4'), 'arrays');
  let wrapped: unknown = ccRecord();
  for (let i = 0; i < 8; i++) wrapped = [JSON.stringify(wrapped)];
  assert.ok(rules({ 'docs/b.json': JSON.stringify(wrapped) + '\n' }).includes('G4'), 'strings');
});

test('REQ-HRN-031 a marked UTF-16 fixture passes G3', () => {
  const body = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(ccLine({ cwd: MARKER_CWD }) + '\n', 'utf16le')]);
  const files = { 'fixtures/synthetic/cc/u16.jsonl': body };
  assert.deepEqual(rules({ ...files, 'fixtures/synthetic/MANIFEST.json': manifestFor(files) }), []);
});

test('REQ-HRN-029 REQ-HRN-034 generated protobuf sources pass; zlib and legacy lz4 headers are G6', () => {
  for (const p of ['src/x.pb.go', 'src/x.pb.h', 'src/x.pb.cc', 'src/x_pb2.py']) {
    assert.deepEqual(rules({ [p]: 'x\n' }), [], p);
  }
  assert.ok(rules({ 'docs/z.bin': Buffer.from([0x78, 0x5e, 1, 2]) }).includes('G6'), 'zlib 78 5e');
  assert.ok(rules({ 'docs/l.bin': Buffer.from([0x02, 0x21, 0x4c, 0x18, 1]) }).includes('G6'), 'legacy lz4');
});

test('REQ-HRN-032 a stray quote before a record with an unbalanced bracket in a string hides nothing', () => {
  const prose = 'The marker looks like `"cwd": "' + MARKER_CWD + '"`, a 6" tall example: ';
  const real = JSON.stringify(ccRecord({ message: { content: 'if (ok) {' } }));
  assert.ok(rules({ 'docs/a.md': prose + real + '\n' }).includes('G4'));
});

test('REQ-HRN-032 when the parse budget runs out, the rest fails closed', () => {
  let text = `${JSON.stringify(ccRecord({ cwd: MARKER_CWD }))} ${JSON.stringify(ccRecord())}`;
  for (let i = 0; i < 24; i++) text = `[x${'y'.repeat(16 * 1024)} ${text} z]`;
  assert.ok(rules({ 'docs/a.txt': text + '\n' }).includes('G4'));
});

test('REQ-HRN-034 text that starts with x^ is not zlib', () => {
  assert.deepEqual(rules({ 'docs/math.md': 'x^2 + y^2 = r^2\n' }), []);
});

test('REQ-HRN-034 every real zlib stream is G6, at every compression level', () => {
  // Streams of 1 to 20 records, as a compressed transcript would hold (code review 1ff1-10, N1).
  const rec = (i: number): string =>
    JSON.stringify(
      ccRecord({
        cwd: `/srv/app${i}`,
        sessionId: `s-${i * 7919}`,
        uuid: `u-${i}`,
        message: { role: 'user', content: `request ${i} about ${'abcdefghij'.slice(i % 10)}` },
      }),
    );
  for (let i = 0; i < 400; i++) {
    const lines = Array.from({ length: 1 + (i % 20) }, (_, k) => rec(i * 31 + k)).join('\n') + '\n';
    for (const level of [1, 2, 6, 9]) {
      const stream = deflateSync(Buffer.from(lines), { level });
      assert.ok(rules({ 'docs/z.bin': stream }).includes('G6'), `level ${level}, stream ${i}`);
    }
  }
});

// ---------------------------------------------------------------- allowlist

test('REQ-HRN-038 .guard-allow exempts listed values and files, each with a reason', () => {
  const allow = [
    '# rule  path       value              reason',
    `G5      **         ${corpEmail}        -- test identity`,
    'G4      docs/catalog.json  *          -- key names only',
    '',
  ].join('\n');
  const files = {
    '.guard-allow': allow,
    'docs/a.md': `mail ${corpEmail.toUpperCase()}\n`,
    'docs/catalog.json': ccLine() + '\n',
  };
  assert.deepEqual(rules(files), []);
});

test('REQ-HRN-038 .guard-allow rejects an entry without a reason or for a rule that cannot be allowed', () => {
  const parsed = parseAllow(`G5 ** ${corpEmail}\nG1 ** *  -- no\nG9 docs/** * -- no\n`);
  assert.equal(parsed.errors.length, 3);
  assert.ok(rules({ '.guard-allow': `G5 ** ${corpEmail}\n`, 'docs/a.md': 'x\n' }).includes('ALLOW'));
});

// ---------------------------------------------------------------- G6

test('REQ-HRN-034 G6 rejects files over 1 MiB and fixtures over 256 KiB unless allowed', () => {
  const big = Buffer.alloc(1024 * 1024 + 1, 0x61);
  assert.ok(rules({ 'docs/big.txt': big }).includes('G6'));
  assert.deepEqual(rules({ 'docs/limit.txt': Buffer.alloc(1024 * 1024, 0x61) }), []);
  const fixture = { 'fixtures/synthetic/cc/big.json': Buffer.alloc(256 * 1024 + 1, 0x61) };
  assert.ok(rules({ ...fixture, 'fixtures/synthetic/MANIFEST.json': manifestFor(fixture) }).includes('G6'));
  const allowed = { '.guard-allow': 'G6 docs/big.txt * -- generated test data\n', 'docs/big.txt': big };
  assert.deepEqual(rules(allowed), []);
});

test('REQ-HRN-034 an allowed large file is still scanned, and one too large to scan is never allowed', () => {
  const allow = 'G6 docs/** * -- large test data\n';
  const record = Buffer.from(ccLine() + '\n');
  const big = Buffer.concat([Buffer.alloc(17 * 1024 * 1024, 0x61), Buffer.from('\n'), record]);
  assert.deepEqual(rules({ '.guard-allow': allow, 'docs/big.txt': big }), ['G4']);
  const huge = Buffer.alloc(64 * 1024 * 1024 + 1, 0x61);
  assert.deepEqual(rules({ '.guard-allow': allow, 'docs/huge.txt': huge }), ['G6']);
});

// ---------------------------------------------------------------- G7

test('REQ-HRN-035 G7 rejects local denylist terms in content and paths, case-insensitively', () => {
  const denylist = parseDenylist('# client names\n\nAcme Widgets\n  matter-42  \n');
  assert.deepEqual(denylist, ['acme widgets', 'matter-42']);
  assert.ok(rules({ 'docs/a.md': 'Notes for ACME widgets.\n' }, { denylist }).includes('G7'));
  const findings = scan({ 'docs/Matter-42/plan.md': 'x\n' }, { denylist });
  assert.ok(findings.some((f) => f.rule === 'G7'));
  for (const f of findings) {
    assert.ok(!f.file.toLowerCase().includes('matter-42'), 'path holding a term is hidden');
  }
  assert.deepEqual(rules({ 'docs/a.md': 'nothing here\n' }, { denylist }), []);
});

// ---------------------------------------------------------------- G8

test('REQ-HRN-036 G8 rejects the corpus path in content and files inside the corpus', () => {
  const corpus = path.join(os.tmpdir(), 'viewsesh-guard-corpus-dir');
  assert.ok(rules({ 'docs/a.md': `read ${corpus}/x\n` }, { corpusPaths: [corpus] }).includes('G8'));
  const inside = { repoRoot: path.join(corpus, 'repo'), corpusPaths: [corpus] };
  assert.ok(rules({ 'docs/a.md': 'x\n' }, inside).includes('G8'));
  assert.deepEqual(rules({ 'docs/a.md': 'x\n' }, { corpusPaths: [corpus] }), []);
});

// ---------------------------------------------------------------- G9

test('REQ-HRN-037 G9 rejects the corpus variable in workflows and snapshots in corpus-tier tests', () => {
  assert.ok(rules({ '.github/workflows/ci.yml': `env:\n  ${CORPUS_VAR}: /data\n` }).includes('G9'));
  const corpusTest = `test('x', () => { expect(v).${SNAPSHOT_MATCHER}(); });\n`;
  assert.ok(rules({ 'packages/core/test/ingest.corpus.test.ts': corpusTest }).includes('G9'));
  assert.deepEqual(rules({ 'packages/core/test/ingest.test.ts': corpusTest }), []);
});

// ---------------------------------------------------------------- output

test('REQ-HRN-039 findings carry file, line, rule, hash prefix and offset, never the matched text', () => {
  const content = `line one\nmail ${corpEmail} here\n`;
  const [f] = scan({ 'docs/a.md': content });
  assert.equal(f.rule, 'G5');
  assert.equal(f.file, 'docs/a.md');
  assert.equal(f.line, 2);
  assert.equal(f.offset, Buffer.byteLength('line one\nmail '));
  assert.equal(f.sha, sha256(corpEmail).slice(0, 12));
  assert.ok(!JSON.stringify(f).includes(corpEmail));
});

test('REQ-HRN-039 a path holding a denylist term is hidden in every finding, G2 included', () => {
  const denylist = ['matter-42'];
  const findings = scan({ 'fixtures/synthetic/matter-42/a.jsonl': ccLine({ cwd: MARKER_CWD }) + '\n' }, { denylist });
  assert.ok(
    findings.some((f) => f.rule === 'G2'),
    'unlisted fixture',
  );
  for (const f of findings) assert.ok(!f.file.includes('matter-42'), `${f.rule} shows the path`);
});

// ---------------------------------------------------------------- hook mode

function hookRoot(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-guard-hook-'));
  fs.mkdirSync(path.join(dir, '.git'));
  return dir;
}

function claudeWrite(root: string, rel: string, content: string): string {
  return JSON.stringify({
    session_id: 's',
    hook_event_name: 'PreToolUse',
    cwd: root,
    tool_name: 'Write',
    tool_input: { file_path: path.join(root, rel), content },
  });
}

test('REQ-HRN-007 the hook blocks a transcript-shaped write outside fixtures/synthetic/ and states the reason', () => {
  const root = hookRoot();
  const r = runHook(claudeWrite(root, 'notes/session.md', ccLine() + '\n'), {});
  assert.equal(r.exitCode, 2);
  assert.match(r.stderr, /G4/);
  assert.match(r.stderr, /REQ-HRN-007/);
  assert.match(r.stderr, /notes\/session\.md/);

  const byPath = runHook(claudeWrite(root, 'logs/a.jsonl', 'plain\n'), {});
  assert.equal(byPath.exitCode, 2);
  assert.match(byPath.stderr, /G1/);
});

test('REQ-HRN-007 the hook checks Edit and Cursor input and answers Cursor with a deny', () => {
  const root = hookRoot();
  const edit = JSON.stringify({
    hook_event_name: 'PreToolUse',
    cwd: root,
    tool_name: 'Edit',
    tool_input: { file_path: path.join(root, 'src/a.ts'), old_string: 'x', new_string: codexLine() },
  });
  assert.equal(runHook(edit, {}).exitCode, 2);

  const cursor = JSON.stringify({
    hook_event_name: 'preToolUse',
    cursor_version: '3.0.0',
    cwd: root,
    tool_name: 'Write',
    tool_input: { file_path: path.join(root, 'docs/x.md'), content: antigravityLine() },
  });
  const r = runHook(cursor, {});
  assert.equal(r.exitCode, 2);
  const out = JSON.parse(r.stdout);
  assert.equal(out.permission, 'deny');
  assert.match(out.agent_message, /REQ-HRN-007/);

  for (const ti of [
    { file_path: path.join(root, 'src/b.ts'), edits: [{ old_string: 'a', new_string: ccLine() }] },
    { file_path: path.join(root, 'src/c.ts'), contents: cursorLine() },
    { path: path.join(root, 'src/d.ts'), content: codexLine() },
  ]) {
    const input = JSON.stringify({ hook_event_name: 'PreToolUse', cwd: root, tool_name: 'MultiEdit', tool_input: ti });
    assert.equal(runHook(input, {}).exitCode, 2, JSON.stringify(Object.keys(ti)));
  }
});

test('REQ-HRN-007 the hook allows marked fixtures, ordinary files and paths outside the repository', () => {
  const root = hookRoot();
  const fixture = runHook(claudeWrite(root, 'fixtures/synthetic/cc/a.jsonl', ccLine({ cwd: MARKER_CWD }) + '\n'), {});
  assert.equal(fixture.exitCode, 0, fixture.stderr);
  assert.equal(runHook(claudeWrite(root, 'docs/a.md', '# Title\n\nText.\n'), {}).exitCode, 0);
  const outside = JSON.stringify({
    hook_event_name: 'PreToolUse',
    cwd: root,
    tool_name: 'Write',
    tool_input: { file_path: path.join(os.tmpdir(), 'elsewhere', 'a.jsonl'), content: ccLine() },
  });
  assert.equal(runHook(outside, {}).exitCode, 0);
  const smallEdit = JSON.stringify({
    hook_event_name: 'PreToolUse',
    cwd: root,
    tool_name: 'Edit',
    tool_input: { file_path: path.join(root, 'fixtures/synthetic/cc/a.jsonl'), old_string: '"text":"hi"', new_string: '"text":"hello"' },
  });
  assert.equal(runHook(smallEdit, {}).exitCode, 0, 'an edit fragment of a fixture is not a whole fixture');
});

// Seeded generator: the hook never allows a generated transcript outside
// fixtures/synthetic/ (RFC-0005 test plan, property layer).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('REQ-HRN-007 property: no generated transcript is written outside fixtures/synthetic/', () => {
  const rand = mulberry32(20261209);
  const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  const word = (): string => Math.floor(rand() * 2 ** 32).toString(36);
  const dirs = ['', 'docs/', 'src/', 'notes/deep/', 'fixtures/', 'fixtures/synth/', 'fixtures/synthetic-x/', '.scratch/'];
  const exts = ['.jsonl', '.json', '.md', '.txt', '.ts', '.log', ''];
  const records: Array<() => Record<string, unknown>> = [
    () => ccRecord({ sessionId: word(), uuid: word(), cwd: '/w/' + word() }),
    () => ({ timestamp: word(), type: 'response_item', payload: { id: word() } }),
    () => ({ step_index: Math.floor(rand() * 99), source: 'USER', type: word(), status: 'DONE', created_at: word() }),
    () => ({ role: pick(['user', 'assistant']), message: { content: [{ type: 'text', text: word() }] } }),
  ];
  const root = hookRoot();
  for (let i = 0; i < 300; i++) {
    const make = pick(records);
    const n = 1 + Math.floor(rand() * 4);
    // How the record is wrapped: plain JSON Lines, pretty-printed, nested in an
    // array, as a JSON string, inside a marked envelope, or in a Markdown fence.
    const wrap = pick(['lines', 'pretty', 'nested', 'string', 'envelope', 'fence']);
    const markedEnvelope = ccRecord({ cwd: MARKER_CWD });
    const body =
      wrap === 'pretty'
        ? JSON.stringify(make(), null, 2) + '\n'
        : wrap === 'nested'
          ? JSON.stringify([[make()]]) + '\n'
          : wrap === 'string'
            ? JSON.stringify([JSON.stringify(make())]) + '\n'
            : wrap === 'envelope'
              ? JSON.stringify({ ...markedEnvelope, children: [make()] }) + '\n'
              : wrap === 'fence'
                ? '```json\n' + JSON.stringify([markedEnvelope, make()], null, 2) + '\n```\n'
                : Array.from({ length: n }, () => JSON.stringify(make())).join('\n') + '\n';
    const rel = pick(dirs) + word() + pick(exts);
    const kind = pick(['claude-write', 'claude-edit', 'cursor-write']);
    const input =
      kind === 'claude-edit'
        ? { hook_event_name: 'PreToolUse', cwd: root, tool_name: 'Edit', tool_input: { file_path: path.join(root, rel), old_string: 'a', new_string: body } }
        : kind === 'cursor-write'
          ? {
              hook_event_name: 'preToolUse',
              cursor_version: '3',
              cwd: root,
              tool_name: 'Write',
              tool_input: { file_path: path.join(root, rel), content: body },
            }
          : { hook_event_name: 'PreToolUse', cwd: root, tool_name: 'Write', tool_input: { file_path: path.join(root, rel), content: body } };
    const r = runHook(JSON.stringify(input), {});
    assert.equal(r.exitCode, 2, `case ${i}: ${kind} ${wrap} ${rel} was allowed`);
  }
});

test('REQ-HRN-012 the hook fails closed on input it cannot read', () => {
  for (const bad of ['', '{ not json', JSON.stringify({ tool_name: 'Write' }), JSON.stringify({ tool_input: { file_path: 7 } })]) {
    const r = runHook(bad, {});
    assert.equal(r.exitCode, 2, `input ${JSON.stringify(bad)}`);
    assert.equal(JSON.parse(r.stdout).permission, 'deny');
  }
});

test('REQ-HRN-025 corpus-guard --hook --via claude steps aside on cursor_version while --via cursor and agent CLI 2.x payloads still block', () => {
  const root = hookRoot();
  const invoke = (argv: string[], stdin: string) => {
    const [out, err]: [string[], string[]] = [[], []];
    const code = main(
      argv,
      {},
      () => stdin,
      (s) => void out.push(s),
      (s) => void err.push(s),
    );
    return { code, stdout: out.join(''), stderr: err.join('') };
  };
  const cursorPayload = JSON.stringify({
    hook_event_name: 'preToolUse',
    cursor_version: '3.0.0',
    workspace_roots: [root],
    tool_name: 'Write',
    tool_input: { file_path: 'docs/cursor-leak.md', content: ccLine() },
  });
  const claude = invoke(['--hook', '--via', 'claude'], cursorPayload);
  assert.deepEqual(claude, { code: 0, stdout: '', stderr: '' });

  const cursor = invoke(['--hook', '--via', 'cursor'], cursorPayload);
  assert.equal(cursor.code, 2);
  assert.equal(JSON.parse(cursor.stdout).permission, 'deny');
  assert.match(cursor.stderr, /REQ-HRN-007/);

  const envPayload = JSON.stringify({
    hook_event_name: 'preToolUse',
    cursor_version: '3.0.0',
    tool_name: 'Write',
    tool_input: { file_path: 'docs/env-leak.md', content: codexLine() },
  });
  const envRes = runHook(envPayload, { CURSOR_PROJECT_DIR: root });
  assert.equal(envRes.exitCode, 2);
  assert.match(envRes.stderr, /REQ-HRN-007/);

  const cli2Payload = JSON.stringify({
    hookEventName: 'PreToolUse',
    workspaceRoot: root,
    toolName: 'Write',
    toolInput: { filePath: 'docs/cli2-leak.md', content: antigravityLine() },
  });
  const cli2Res = runHook(cli2Payload, {});
  assert.equal(cli2Res.exitCode, 2);
  assert.match(cli2Res.stderr, /REQ-HRN-007/);
});

test('REQ-HRN-039 hook messages never contain the blocked content', () => {
  const root = hookRoot();
  const secretish = 'zq' + 'x'.repeat(10) + '-sentinel';
  const r = runHook(claudeWrite(root, 'notes/a.md', ccLine({ sessionId: secretish }) + '\n'), {});
  assert.equal(r.exitCode, 2);
  assert.ok(!r.stderr.includes(secretish));
  assert.ok(!r.stdout.includes(secretish));
});

test('REQ-HRN-026 corpus-guard inspects camelCase edits[].newString and lists --via claude|cursor|agy in USAGE', () => {
  const root = hookRoot();
  const camelEdits = JSON.stringify({
    hookEventName: 'PreToolUse',
    workspaceRoot: root,
    toolName: 'MultiEdit',
    toolInput: { filePath: 'src/camel.ts', edits: [{ oldString: 'a', newString: ccLine() }] },
  });
  const res = runHook(camelEdits, {});
  assert.equal(res.exitCode, 2, 'camelCase edits[].newString must block transcript-shaped content');
  assert.equal(JSON.parse(res.stdout).permission, 'deny');
  assert.match(res.stderr, /REQ-HRN-007/);

  const helpOut: string[] = [];
  const helpErr: string[] = [];
  const code = main(
    ['--help'],
    {},
    () => '',
    (s) => void helpOut.push(s),
    (s) => void helpErr.push(s),
  );
  assert.equal(code, 0);
  assert.equal(helpErr.join(''), '');
  assert.match(helpOut.join(''), /--via claude\|cursor\|agy/);
});

test('REQ-HRN-012 REQ-HRN-044 runHook and CLI error handlers sanitize malformed stdin and internal errors without leaking raw stdin, home paths, or emails', () => {
  const shortMacHome = MAC_HOME + 'al';
  const shortWinHome = 'C:' + SLASH + 'Users' + SLASH + 'b';
  const shortEmail = 'al' + AT + 'corp.io';
  const rawToken = 'tok91827';
  const fullMacHome = MAC_HOME + 'alice';
  const fullWinHome = 'C:' + BSL + 'Users' + BSL + 'bob';

  const invokeMain = (argv: string[], reader: () => string) => {
    const out: string[] = [];
    const err: string[] = [];
    const exitCode = main(
      argv,
      {},
      reader,
      (s) => void out.push(s),
      (s) => void err.push(s),
    );
    return { exitCode, stdout: out.join(''), stderr: err.join('') };
  };

  for (const [label, badStdin, forbidden] of [
    ['leading macOS home path', shortMacHome, shortMacHome],
    ['leading Windows home path', shortWinHome, shortWinHome],
    ['leading email', shortEmail, shortEmail],
    ['leading raw token', rawToken, rawToken],
  ] as const) {
    const direct = runHook(badStdin, {});
    assert.equal(direct.exitCode, 2, `runHook ${label}: expected exit 2`);
    assert.ok(direct.stdout.length > 0, `runHook ${label}: expected deny JSON`);
    const parsedDirect = JSON.parse(direct.stdout) as Record<string, unknown>;
    assert.equal(parsedDirect.permission, 'deny', `runHook ${label}: expected deny`);
    assert.match(direct.stderr, /REQ-HRN-012/, `runHook ${label}: must cite REQ-HRN-012`);
    assert.equal(direct.stdout.includes(forbidden), false, `runHook ${label}: stdout must not leak raw stdin (${direct.stdout})`);
    assert.equal(direct.stderr.includes(forbidden), false, `runHook ${label}: stderr must not leak raw stdin (${direct.stderr})`);

    const viaMain = invokeMain(['--hook'], () => badStdin);
    assert.equal(viaMain.exitCode, 2, `main(--hook) ${label}: expected exit 2`);
    assert.ok(viaMain.stdout.length > 0, `main(--hook) ${label}: expected deny JSON`);
    assert.equal((JSON.parse(viaMain.stdout) as Record<string, unknown>).permission, 'deny');
    assert.match(viaMain.stderr, /REQ-HRN-012/);
    assert.equal(viaMain.stdout.includes(forbidden), false, `main(--hook) ${label}: stdout must not leak raw stdin`);
    assert.equal(viaMain.stderr.includes(forbidden), false, `main(--hook) ${label}: stderr must not leak raw stdin`);
  }

  // CLI internal error catch sanitizes planted macOS/Windows home paths and emails (exit 3)
  const cliErr = invokeMain(['--pre-push'], () => {
    throw new Error(`internal failure at ${fullMacHome}/file and ${fullWinHome}${BSL}file for ${corpEmail}`);
  });
  assert.equal(cliErr.exitCode, 3, 'CLI internal error must fail closed with exit 3');
  assert.match(cliErr.stderr, /REQ-HRN-012/);
  assert.equal(cliErr.stderr.includes(fullMacHome), false, `CLI stderr must not leak macOS home path: ${cliErr.stderr}`);
  assert.equal(cliErr.stderr.includes(fullWinHome), false, `CLI stderr must not leak Windows home path: ${cliErr.stderr}`);
  assert.equal(cliErr.stderr.includes(corpEmail), false, `CLI stderr must not leak email: ${cliErr.stderr}`);
});
