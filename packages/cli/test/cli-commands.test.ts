import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as core from '@viewsesh/core';
import * as cli from '../src/index.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const HOST: core.Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const E = cli.EXIT_CODE;
const HASH_A = 'a'.repeat(64);
const LOCAL_DEPS: cli.LocationCheckDeps = { runMount: () => '/dev/disk3s1 on / (apfs, local)\n', readMountInfo: () => '1 1 0:1 / / rw - ext4 /dev/root rw\n' };
const BASE_IO = { stdoutIsTTY: false, stderrIsTTY: false, platform: HOST, flavour: 'release' as const, version: '0.0.0', buildHash: HASH_A };
const SYNTH = { type: 'user', cwd: '/synthetic/viewsesh-fixture/cli-commands', timestamp: '2026-12-01T10:00:00.000Z' };
const jlines = <T>(s: string): T[] => (s.trim() ? s.trim().split('\n') : []).map((l) => JSON.parse(l) as T);

async function withTempDir(fn: (dir: string) => Promise<void> | void): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cli-cmd-'));
  try {
    await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function makeHarness(dir: string, ov: Partial<cli.CliIo> = {}, opts?: { readonly libDir?: string }) {
  const home = path.join(dir, 'home');
  const lib = opts?.libDir ?? path.join(home, 'lib');
  fs.mkdirSync(home, { recursive: true });
  const [outParts, errParts]: [string[], string[]] = [[], []];
  const winEnv = HOST === 'win32' ? { USERPROFILE: home, LOCALAPPDATA: path.join(home, 'AppData', 'Local') } : {};
  const io: Partial<cli.CliIo> = {
    ...BASE_IO,
    locationDeps: LOCAL_DEPS,
    stdout: (t) => outParts.push(t),
    stderr: (t) => errParts.push(t),
    cwd: dir,
    homedir: home,
    ...ov,
    env: { ...winEnv, VIEWSESH_HOME: lib, ...ov.env },
  };
  const run = async (argv: readonly string[], extra?: Partial<cli.CliIo>) => {
    [outParts.length, errParts.length] = [0, 0];
    const code = await cli.runCli(argv, extra ? { ...io, ...extra } : io);
    return { code, out: outParts.join(''), err: errParts.join('') };
  };
  return { io, run, home, lib };
}

function findTs(root: string): string[] {
  const out: string[] = [];
  for (const stack = [root]; stack.length > 0; ) {
    for (const ent of fs.readdirSync(stack.pop()!, { withFileTypes: true })) {
      const full = path.join(ent.parentPath, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile() && ent.name.endsWith('.ts')) out.push(full);
    }
  }
  return out;
}

function writeSynthSession(
  dir: string,
  name: string,
  sessionId: string,
  lines: readonly { role: 'user' | 'assistant'; ts: string; content: string; model?: string }[],
): string {
  const filePath = path.join(dir, `${name}.jsonl`);
  const toRow = (l: { role: 'user' | 'assistant'; ts: string; content: string; model?: string }, idx: number) => {
    const msg = { role: l.role, content: l.content, ...(l.model ? { model: l.model } : {}) };
    return JSON.stringify({ ...SYNTH, type: l.role, uuid: `u-${sessionId}-${idx + 1}`, sessionId, timestamp: l.ts, message: msg });
  };
  fs.writeFileSync(filePath, `${lines.map(toRow).join('\n')}\n`, 'utf8');
  return filePath;
}

test('REQ-CLI-011, REQ-CLI-028, REQ-STO-029, REQ-SRC-252: root and subcommand --help pre-condition, post-condition, and undefinedBehaviour list all 7 subcommands, name both model sources, omit --reindex from search, and keep packages/cli/src free of node:sqlite and node:crypto imports', async () => {
  const srcDir = path.join(ROOT, 'packages', 'cli', 'src');
  for (const f of findTs(srcDir)) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(txt, /['"]node:sqlite['"]|['"]node:crypto['"]/, `${path.basename(f)} must not import node:sqlite or node:crypto`);
  }
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const rootHelp = await h.run(['--help']);
    assert.equal(rootHelp.code, E.OK);
    assert.equal(rootHelp.err, '');
    for (const cmd of ['ingest', 'list', 'show', 'export', 'search', 'verify', 'diagnostics']) {
      assert.ok(rootHelp.out.includes(cmd), `root --help missing ${cmd}`);
    }
    for (const cmd of ['export', 'search', 'verify'] as const) {
      const r = await h.run([cmd, '--help']);
      assert.equal(r.code, E.OK);
      assert.equal(r.err, '');
      assert.ok(r.out.toLowerCase().includes(cmd));
    }
    const searchHelp = await h.run(['search', '--help']);
    assert.match(searchHelp.out, /mirror/i);
    assert.match(searchHelp.out, /installed app/i);
    assert.equal(searchHelp.out.includes('--reindex'), false);
    const diag = await h.run(['diagnostics']);
    assert.equal(diag.code, E.OK);
    const parsed = JSON.parse(diag.out) as cli.DiagnosticsReport;
    assert.ok(typeof parsed.runtime.sqlite === 'string' && parsed.runtime.sqlite.length > 0);
  });
});

test('REQ-EXP-221, REQ-EXP-222, REQ-SEC-261, REQ-CLI-009, REQ-CLI-014, REQ-CLI-018, REQ-CLI-021: viewsesh export pre-condition, post-condition, and undefinedBehaviour write single-session and multi-session zip exports, report secrets on stderr without values, emit JSONL, and enforce exit codes 2 and 4', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const secretVal = 'Bearer ' + 'a'.repeat(24);
    const f1 = writeSynthSession(dir, 'exp-1', 'sess-fixture-exp-1', [
      { role: 'user', ts: '2026-12-01T10:00:00.000Z', content: `Export alpha <script>alert(1)</script> ${secretVal}` },
      { role: 'assistant', ts: '2026-12-01T10:01:00.000Z', content: 'Acknowledged alpha\u202e\x1b[31m' },
    ]);
    const f2 = writeSynthSession(dir, 'exp-2', 'sess-fixture-exp-2', [
      { role: 'user', ts: '2026-12-02T11:00:00.000Z', content: 'Export beta session content' },
    ]);
    assert.equal((await h.run(['ingest', f1])).code, E.OK);
    assert.equal((await h.run(['ingest', f2])).code, E.OK);

    const [outHtml, outMd, outJson, outZip] = ['out-html', 'out-md', 'out-json', 'out-zip'].map((d) => path.join(dir, d)) as [string, string, string, string];
    for (const d of [outHtml, outMd, outJson, outZip]) fs.mkdirSync(d, { recursive: true });

    const singleHtml = await h.run(['export', '--format', 'html', '--session', 'claude-code:sess-fixture-exp-1', '--out', outHtml, '--zone', 'UTC', '--json']);
    assert.equal(singleHtml.code, E.OK);
    assert.ok(singleHtml.err.includes(core.SECRET_PATTERN_LIST_VERSION) && /bearer-token/i.test(singleHtml.err) && !singleHtml.err.includes(secretVal));
    type ExpSess = { custodySeq: number; custodyEntryHash: string; files: { name: string; sha256: string }[] };
    const htmlRows = jlines<{ v: number; type: string; outputPath: string; isZip: boolean; sessions: ExpSess[] }>(singleHtml.out);
    assert.ok(htmlRows.length === 1 && htmlRows[0]!.v === cli.JSONL_SCHEMA_VERSION && !htmlRows[0]!.isZip && fs.existsSync(htmlRows[0]!.outputPath));
    assert.ok(htmlRows[0]!.sessions[0]!.custodySeq >= 1 && /^[0-9a-f]{64}$/.test(htmlRows[0]!.sessions[0]!.custodyEntryHash));
    const f0 = htmlRows[0]!.sessions[0]!.files[0]!;
    assert.ok(htmlRows[0]!.sessions[0]!.files.length >= 2 && f0.name.length > 0 && /^[0-9a-f]{64}$/.test(f0.sha256) && !singleHtml.out.includes('\u202e'));

    const singleMd = await h.run(['export', '--format', 'markdown', '--session', 'claude-code:sess-fixture-exp-1', '--out', outMd, '--full-records', '--json']);
    assert.equal(singleMd.code, E.OK);
    const mdRow = jlines<{ outputPath: string }>(singleMd.out)[0]!;
    const mdFile = fs.readdirSync(mdRow.outputPath).find((n) => n.endsWith('.md'))!;
    assert.ok(fs.readFileSync(path.join(mdRow.outputPath, mdFile), 'utf8').includes(core.EXPORT_ATTESTATION_STATEMENT));

    const singleJson = await h.run(['export', '--format', 'json', '--session', 'claude-code:sess-fixture-exp-2', '--out', outJson]);
    assert.equal(singleJson.code, E.OK);
    assert.equal(jlines<{ type: string }>(singleJson.out)[0]!.type, 'export');

    const zipArgv = ['export', '--format', 'markdown', '--session', 'claude-code:sess-fixture-exp-1', '--session', 'claude-code:sess-fixture-exp-2'];
    const multiZip = await h.run([...zipArgv, '--out', outZip, '--json']);
    assert.equal(multiZip.code, E.OK);
    type ZipRow = { isZip: boolean; outputPath: string; zipSha256: string | null; batchCustodySeq: number | null; sessions: unknown[] };
    const zipRow = jlines<ZipRow>(multiZip.out)[0]!;
    assert.ok(zipRow.isZip && zipRow.outputPath.endsWith('.zip') && fs.existsSync(zipRow.outputPath));
    assert.ok(/^[0-9a-f]{64}$/.test(zipRow.zipSha256 ?? '') && (zipRow.batchCustodySeq ?? 0) >= 1 && zipRow.sessions.length === 2);

    const badOut = path.join(dir, 'missing-dest');
    for (const argv of [
      ['export', '--format', 'html', '--session', 'no-such-session', '--out', outHtml],
      ['export', '--format', 'html', '--session', 'claude-code:sess-fixture-exp-1', '--session', 'claude-code:sess-fixture-exp-1', '--out', outHtml],
      ['export', '--format', 'xml', '--session', 'claude-code:sess-fixture-exp-1', '--out', outHtml],
      ['export', '--format', 'html', '--session', 'claude-code:sess-fixture-exp-1', '--out', badOut],
      ['export', '--format', 'html', '--session', 'claude-code:sess-fixture-exp-1', '--out', outHtml, '--zone', 'Not/A_Zone'],
      ['export', '--format', 'html', '--out', outHtml],
    ] as const) {
      const bad = await h.run(argv);
      assert.equal(bad.code, E.USAGE, `expected exit 2 for ${argv.join(' ')}`);
      assert.equal(bad.out, '');
    }
    assert.equal(fs.existsSync(badOut), false);

    const lockConn = new DatabaseSync(path.join(h.lib, 'viewsesh.lock'));
    try {
      lockConn.exec('BEGIN EXCLUSIVE;');
      const locked = await h.run(['export', '--format', 'json', '--session', 'claude-code:sess-fixture-exp-1', '--out', outJson, '--wait', '0']);
      assert.equal(locked.code, E.LOCK_TIMEOUT);
    } finally {
      lockConn.exec('ROLLBACK;');
      lockConn.close();
    }
  });
});

// check-refs-allow: REQ-SRC-255 — legacy model-absence test awaiting #379 REQ-SRC-357 stderr-only reconciliation
test('REQ-SRC-090, REQ-SRC-091, REQ-SRC-092, REQ-SRC-095, REQ-SRC-240, REQ-SRC-253, REQ-SRC-254, REQ-SRC-255, REQ-SRC-258, REQ-SRC-259, REQ-SRC-260: viewsesh search pre-condition, post-condition, and undefinedBehaviour run read-only bounded keyword search, escape hostile text, enforce exit codes, and handle --reindex and refused search.db', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const f1 = writeSynthSession(dir, 'src-1', 'sess-fixture-src-1', [
      { role: 'user', ts: '2026-12-01T10:00:00.000Z', content: 'Investigate quantum_ledger migration\x1b[31m\u202e' },
      { role: 'assistant', ts: '2026-12-01T10:05:00.000Z', content: 'Completed rollback verification cleanly' },
    ]);
    const f2 = writeSynthSession(dir, 'src-2', 'sess-fixture-src-2', [
      { role: 'user', ts: '2026-12-02T12:00:00.000Z', content: 'Secondary session mentions quantum_ledger once' },
    ]);
    assert.equal((await h.run(['ingest', f1])).code, E.OK);
    assert.equal((await h.run(['ingest', f2])).code, E.OK);

    const dbPath = path.join(h.lib, 'viewsesh.db');
    const beforeDbSha = core.hashBytes(fs.readFileSync(dbPath));
    const indexDbPath = path.join(h.lib, 'index', 'search.db');

    const termRes = await h.run(['search', 'quantum_ledger', '--no-semantic'], { stdoutIsTTY: true });
    assert.ok(termRes.code === E.OK && termRes.out.includes('quantum_ledger') && termRes.out.includes('[U+001B]') && termRes.out.includes('[U+202E]'));
    assert.ok(!termRes.out.includes('\x1b') && !termRes.out.includes('\u202e') && core.hashBytes(fs.readFileSync(dbPath)) === beforeDbSha);
    assert.equal(fs.existsSync(indexDbPath), false);

    const jsonRes = await h.run(['search', 'quantum_ledger', '--no-semantic', '--limit', '1', '--newest', '--json']);
    assert.ok(jsonRes.code === E.OK && !jsonRes.out.includes('\u202e') && !jsonRes.out.includes('\x1b'));
    const rows = jlines<{ v: number; type: string; totalResults?: number; recordId?: string; harness?: string }>(jsonRes.out);
    assert.ok(rows.length === 2 && rows.every((r) => r.v === cli.JSONL_SCHEMA_VERSION) && rows[0]!.type === 'search-meta' && rows[0]!.totalResults === 2);
    assert.equal(rows[1]!.type, 'search-result');

    const scoped = await h.run(['search', 'quantum_ledger', '--session', 'claude-code:sess-fixture-src-2', '--no-semantic', '--json']);
    assert.ok(scoped.code === E.OK && jlines<{ totalResults?: number }>(scoped.out)[0]!.totalResults === 1);

    const empty = await h.run(['search', 'nonexistent_token_xyz', '--no-semantic']);
    assert.ok(empty.code === E.OK && /no match by/i.test(empty.out));

    const defNoModel = await h.run(['search', 'quantum_ledger']);
    assert.ok(defNoModel.code === E.OK && /semantic/i.test(defNoModel.err));

    const reqSem = await h.run(['search', 'quantum_ledger', '--semantic']);
    assert.ok(reqSem.code === E.UNREADABLE && /model/i.test(reqSem.err));

    for (const argv of [
      ['search'],
      ['search', '   ', '--no-semantic'],
      ['search', 'quantum_ledger', '--limit', '0'],
      ['search', 'quantum_ledger', '--limit', '1001'],
      ['search', 'quantum_ledger', '--semantic', '--no-semantic'],
      ['search', 'quantum_ledger', '--session', 'missing-sess', '--no-semantic'],
    ] as const) {
      assert.equal((await h.run(argv)).code, E.USAGE, `expected exit 2 for ${argv.join(' ')}`);
    }

    const idx = core.SearchIndex.open(h.lib);
    try {
      idx.syncVocabularyHelpers(dbPath);
    } finally {
      idx.close();
    }
    assert.equal(fs.existsSync(indexDbPath), true);

    fs.writeFileSync(indexDbPath, 'corrupt-search-index-bytes', 'utf8');
    const refusedIdx = await h.run(['search', 'quantum_ledger', '--no-semantic']);
    assert.equal(refusedIdx.code, E.OK);
    assert.ok(refusedIdx.out.includes('quantum_ledger'));
    assert.match(refusedIdx.err, /search index/i);
  });
});

test('REQ-PRV-024, REQ-PRV-026, REQ-PRV-027, REQ-PRV-078, REQ-PRV-083, REQ-PRV-084, REQ-PRV-088, REQ-CLI-019, REQ-CLI-020, REQ-CLI-021: viewsesh verify pre-condition, post-condition, and undefinedBehaviour check hashes/manifests/anchors, print REQ-PRV-027 wording without admissibility claims, and exit 0, 1, 2, 3, or 7', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const f1 = writeSynthSession(dir, 'ver-1', 'sess-fixture-ver-1', [{ role: 'user', ts: '2026-12-01T10:00:00.000Z', content: 'Verify clean record bytes' }]);
    assert.equal((await h.run(['ingest', f1])).code, E.OK);

    const manifestPath = path.join(dir, 'external-manifest.json');
    const cleanJson = await h.run(['verify', '--write-manifest', manifestPath, '--json']);
    assert.equal(cleanJson.code, E.OK);
    assert.equal(fs.existsSync(manifestPath), true);
    const ver = jlines<{ v: number; type: string; ok: boolean; contentRoot: string; custodyAnchor: string; statement: string; mismatches: unknown[] }>(
      cleanJson.out,
    )[0]!;
    assert.ok(ver.v === cli.JSONL_SCHEMA_VERSION && ver.type === 'verify' && ver.ok && ver.statement === core.VERIFICATION_SCOPE_STATEMENT);
    assert.ok(/^[0-9a-f]{64}$/.test(ver.contentRoot) && /^\d+:[0-9a-f]{64}$/.test(ver.custodyAnchor) && ver.mismatches.length === 0);

    const cleanTxt = await h.run(['verify', '--expect-root', ver.contentRoot, '--expect-log-head', ver.custodyAnchor, '--manifest', manifestPath, '--report']);
    assert.equal(cleanTxt.code, E.OK);
    assert.ok(cleanTxt.out.includes(ver.contentRoot) && cleanTxt.out.includes(ver.custodyAnchor) && cleanTxt.out.includes(core.VERIFICATION_SCOPE_STATEMENT));
    assert.ok(/record the content root and custody anchor outside the machine/i.test(cleanTxt.out));
    assert.doesNotMatch(cleanTxt.out, /\badmissib(?:le|ility)\b|\bforensically sound\b/i);

    const wrongRoot = await h.run(['verify', '--expect-root', '0'.repeat(64), '--json']);
    const wrongRows = jlines<{ ok: boolean; mismatches: unknown[] }>(wrongRoot.out);
    assert.ok(wrongRoot.code === E.FAILURE && !wrongRows[0]!.ok && wrongRows[0]!.mismatches.length >= 1);
    assert.equal((await h.run(['verify', '--expect-log-head', `1:${'f'.repeat(64)}`])).code, E.FAILURE);
    assert.equal((await h.run(['verify', '--expect-root', 'not-hex'])).code, E.USAGE);
    assert.equal((await h.run(['verify', '--expect-log-head', 'bad-head'])).code, E.USAGE);
    assert.equal((await h.run(['verify', '--manifest', path.join(dir, 'no-such-manifest.json')])).code, E.UNREADABLE);

    const tamperLib = path.join(h.home, 'tamper-lib');
    const tamperH = makeHarness(dir, {}, { libDir: tamperLib });
    assert.equal((await tamperH.run(['ingest', f1])).code, E.OK);
    const db = new DatabaseSync(path.join(tamperLib, 'viewsesh.db'));
    try {
      db.exec('DROP TRIGGER blob_no_update;');
      db.prepare("UPDATE blob SET data = CAST('tampered-bytes' AS BLOB) WHERE rowid = (SELECT MIN(rowid) FROM blob)").run();
    } finally {
      db.close();
    }
    const tampered = await tamperH.run(['verify', '--json']);
    assert.equal(tampered.code, E.FAILURE);
    assert.equal(jlines<{ ok: boolean }>(tampered.out)[0]!.ok, false);

    const incLib = path.join(h.home, 'incomplete-lib');
    const incH = makeHarness(dir, {}, { libDir: incLib });
    assert.equal((await incH.run(['ingest', f1])).code, E.OK);
    const incStore = core.LibraryStore.open(path.join(incLib, 'viewsesh.db'));
    try {
      incStore.appendCustodyEntry({
        event: 'ingest-completed',
        context: { osUser: 'u', host: 'h', runtime: 'node/24.24.0', toolVersion: '0.0.0', buildHash: HASH_A },
        inputs: {},
        outputs: { watchdog: ['b'.repeat(64)] },
      });
    } finally {
      incStore.close();
    }
    const incRes = await incH.run(['verify', '--expect-root', ver.contentRoot]);
    assert.equal(incRes.code, E.INCOMPLETE_ROOT);
  });
});

test('REQ-EXP-205, REQ-EXP-207, REQ-EXP-214, REQ-EXP-217, REQ-EXP-221, REQ-UI-052, REQ-SEC-261, REQ-CLI-012, REQ-CLI-014, REQ-CLI-021, REQ-SRC-090, REQ-SRC-091, REQ-SRC-092, REQ-SRC-134, REQ-SRC-239, REQ-SRC-254, REQ-SRC-258, REQ-PRV-026: review compliance pre-condition, post-condition, and undefinedBehaviour prove lineBytes export hashes, extends-default and shown-version/pre-reparse selectors, export error reporting, read-only search operators/context/helpers/settings, and full verify --report fields', async () => {
  assert.ok(typeof cli.computeSessionContentRoots === 'function' && typeof cli.runExportCommand === 'function');
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const baseLines = [
      { role: 'user' as const, ts: '2026-12-01T10:00:00.000Z', content: 'First prompt context alpha' },
      { role: 'assistant' as const, ts: '2026-12-01T10:01:00.000Z', content: 'Target keyword hyperion_token here', model: 'synth-model-alpha' },
      { role: 'user' as const, ts: '2026-12-01T10:02:00.000Z', content: 'Followup context omega' },
    ];
    const v1 = writeSynthSession(dir, 'rev-v1', 'sess-fixture-rev-1', baseLines);
    const v2 = writeSynthSession(dir, 'rev-v2', 'sess-fixture-rev-1', [
      ...baseLines,
      { role: 'assistant', ts: '2026-12-01T10:03:00.000Z', content: 'Extra version two record', model: 'synth-model-alpha' },
    ]);
    const d1 = writeSynthSession(dir, 'div-1', 'sess-fixture-div-1', [{ role: 'user', ts: '2026-12-01T11:00:00.000Z', content: 'Divergent branch A' }]);
    const d2 = writeSynthSession(dir, 'div-2', 'sess-fixture-div-1', [
      { role: 'user', ts: '2026-12-01T11:00:00.000Z', content: 'Divergent branch B' },
      { role: 'assistant', ts: '2026-12-01T11:01:00.000Z', content: 'Extra divergent line B2' },
    ]);
    for (const f of [v1, v2, d1, d2]) assert.equal((await h.run(['ingest', f])).code, E.OK);

    const mk = (n: string) => {
      fs.mkdirSync(path.join(dir, n), { recursive: true });
      return path.join(dir, n);
    };
    const dbPath = path.join(h.lib, 'viewsesh.db');
    const [outDir, outDef, outDiv, outPre, outFail] = [mk('rev-out'), mk('rev-def'), mk('rev-div'), mk('rev-pre'), mk('rev-fail')];
    const ro = core.LibraryStore.openReadOnly(dbPath);
    let [sessRoot, trIdentity, v1Sha, v2Sha] = ['', '', '', ''];
    try {
      const [roots, md] = [cli.computeSessionContentRoots(ro), ro.listManifestData()];
      const revSv = md.sessionVersions.find((sv) => sv.identity.includes('sess-fixture-rev-1'))!;
      [sessRoot, trIdentity] = [roots.get(revSv.sessionId)!, revSv.identity];
      [v1Sha, v2Sha] = [core.hashBytes(fs.readFileSync(v1)), core.hashBytes(fs.readFileSync(v2))];
    } finally {
      ro.close();
    }

    const oldRoot = 'c'.repeat(64);
    const rw = core.LibraryStore.open(dbPath);
    try {
      rw.appendCustodyEntry({
        event: 'reparse-completed',
        context: { osUser: 'u', host: 'h', runtime: 'node/24.24.0', toolVersion: '0.0.0', buildHash: HASH_A },
        inputs: {},
        outputs: { before_roots: { 'claude-code:sess-fixture-rev-1': oldRoot } },
      });
    } finally {
      rw.close();
    }

    type DataDoc = { records: { record: string; bytes: { utf8?: string; base64?: string } }[] };
    const readJsonRecs = (expOut: string) => {
      const p = jlines<{ outputPath: string }>(expOut)[0]!.outputPath;
      const f = fs.readdirSync(p).find((n) => n.endsWith('.json') && !n.endsWith('.custody.json'))!;
      return (JSON.parse(fs.readFileSync(path.join(p, f), 'utf8')) as DataDoc).records;
    };
    const defExp = await h.run(['export', '--format', 'json', '--session', sessRoot.slice(0, 12), '--out', outDef, '--json']);
    assert.ok(defExp.code === E.OK && readJsonRecs(defExp.out).length === 4);
    const divExp = await h.run(['export', '--format', 'json', '--session', 'claude-code:sess-fixture-div-1', '--out', outDiv, '--json']);
    assert.ok(divExp.code === E.OK && readJsonRecs(divExp.out).length === 1);

    const sArg = ['export', '--format', 'markdown', '--session', sessRoot.slice(0, 12), '--shown-version', `${trIdentity}=${v1Sha.slice(0, 8)}`];
    const expMd = await h.run([...sArg, '--out', outDir, '--json']);
    assert.ok(expMd.code === E.OK && /host.*OS user.*chosen root.*custodian.*source paths/i.test(expMd.err));
    const expRow = jlines<{ outputPath: string }>(expMd.out)[0]!;
    const mdText = fs.readFileSync(path.join(expRow.outputPath, fs.readdirSync(expRow.outputPath).find((n) => n.endsWith('.md'))!), 'utf8');
    assert.ok(!mdText.includes('hash-mismatch') && mdText.includes('synth-model-alpha') && mdText.includes('line'));
    const dataFiles = fs.readdirSync(path.join(expRow.outputPath, 'data'));
    assert.ok(dataFiles.some((n) => n.endsWith('.custody.json')));
    const dataName = dataFiles.find((n) => n.endsWith('.json') && !n.endsWith('.custody.json'))!;
    const dataDoc = JSON.parse(fs.readFileSync(path.join(expRow.outputPath, 'data', dataName), 'utf8')) as DataDoc;
    assert.equal(dataDoc.records.length, 3);
    for (const r of dataDoc.records) {
      const b = r.bytes.utf8 !== undefined ? new TextEncoder().encode(r.bytes.utf8) : Buffer.from(r.bytes.base64 ?? '', 'base64');
      assert.equal(core.hashBytes(b), r.record);
    }

    assert.equal((await h.run(['export', '--format', 'json', '--session', oldRoot, '--out', outPre])).code, E.OK);

    const beforeOut = fs.readdirSync(outDir);
    for (const bad of [
      ['export', '--session', sessRoot.slice(0, 12), '--out', outDir],
      ['export', '--format', 'html', '--session', sessRoot.slice(0, 12), 'extra-pos', '--out', outDir],
      ['export', '--format', 'html', '--session', sessRoot.slice(0, 12), '--shown-version', `${trIdentity}=deadbeef`, '--out', outDir],
      [
        'export',
        '--format',
        'html',
        '--session',
        sessRoot.slice(0, 12),
        '--shown-version',
        'bad-no-eq',
        '--out',
        outDir,
        '--library',
        path.join(dir, 'no-lib'),
      ],
    ] as const) {
      assert.equal((await h.run(bad)).code, E.USAGE, `expected exit 2 for ${bad.join(' ')}`);
    }
    assert.deepEqual(fs.readdirSync(outDir), beforeOut);
    assert.ok(v2Sha.length === 64);

    const custodyCount = () => {
      const s = core.LibraryStore.openReadOnly(dbPath);
      const n = Number(s.queryReadOnly('SELECT COUNT(*) AS n FROM custody_log')[0]!.n);
      s.close();
      return n;
    };
    const [beforeCust, errLogs, failEvents]: [number, string[], { partialPathHashes: readonly string[] }[]] = [custodyCount(), [], []];
    const rejectCode = (msg: string, code: string) => Promise.reject(Object.assign(new Error(msg), { code }));
    const failFs: core.ExportFsOps = {
      mkdir: async (d, o) => void (await fs.promises.mkdir(d, o)),
      rename: async (a, b) => fs.promises.rename(a, b),
      rm: async () => rejectCode('busy', 'EBUSY'),
      writeStream: async () => rejectCode('disk-full', 'ENOSPC'),
      exists: async (t) => fs.existsSync(t),
      isDirectory: async (t) => fs.existsSync(t) && fs.statSync(t).isDirectory(),
    };
    const e1 = { libraryDir: h.lib, cwd: dir, platform: HOST, format: 'json' as const, selectors: ['claude-code:sess-fixture-rev-1'], outDir: outFail };
    const e2 = { shownVersions: [] as string[], fullRecords: false, zone: 'UTC', waitSeconds: 0, json: true, fsOps: failFs };
    const e3 = { context: { osUser: 'u', host: 'h', runtime: 'node/24.24.0', toolVersion: '0.0.0', buildHash: HASH_A }, now: () => new Date() };
    const directFail = await cli.runExportCommand({
      ...e1,
      ...e2,
      ...e3,
      stdout: () => undefined,
      writeErr: (m) => errLogs.push(m),
      onFailureLog: (e) => failEvents.push(e),
    });
    assert.ok(directFail === E.FAILURE && custodyCount() === beforeCust && failEvents.length === 1 && failEvents[0]!.partialPathHashes.length > 0);
    assert.ok(errLogs.some((m) => m.includes('partial path hashes:')));

    assert.equal((await h.run(['search', 'hyperion_token', '--reindex'])).code, E.USAGE);
    assert.equal((await h.run(['search', 'hyperion_token', '--context', '0', '--no-semantic'])).code, E.USAGE);
    assert.equal((await h.run(['search', 'hyperion_token', '--context', '11', '--no-semantic'])).code, E.USAGE);
    assert.equal((await h.run(['search', 'hyperion_token', '--semantic', '--model-dir', path.join(dir, 'no-model')])).code, E.UNREADABLE);

    const plainCtx = await h.run(['search', 'harness:claude-code role:assistant hyperion_token', '--context', '1', '--no-semantic']);
    assert.equal(plainCtx.code, E.OK);
    assert.ok(plainCtx.out.includes('\tassistant\tassistant\t') && plainCtx.out.includes('zone='));
    assert.ok(/First prompt context alpha/.test(plainCtx.out) && /Followup context omega/.test(plainCtx.out));
    assert.ok(/result\(s\) by/i.test(plainCtx.out) && /Filters applied/i.test(plainCtx.out));
    assert.match(plainCtx.out, /Word forms and spelling suggestions are not yet available/i);

    const fieldHit = await h.run(['search', 'model:synth-model-alpha hyperion_token', '--no-semantic', '--json']);
    assert.ok(fieldHit.code === E.OK && (jlines<{ totalResults?: number }>(fieldHit.out)[0]!.totalResults ?? 0) >= 1);
    const fieldMiss = await h.run(['search', 'model:other-model hyperion_token', '--no-semantic', '--json']);
    assert.ok(fieldMiss.code === E.OK && jlines<{ totalResults?: number }>(fieldMiss.out)[0]!.totalResults === 0);

    const jsonCtx = await h.run(['search', 'harness:claude-code hyperion_token', '--context', '1', '--near-spellings', '--no-semantic', '--json']);
    assert.equal(jsonCtx.code, E.OK);
    const jRows = jlines<Record<string, unknown>>(jsonCtx.out);
    assert.ok('fusionStrategyId' in jRows[0]! && 'tsPrecision' in jRows[1]! && 'evidence' in jRows[1]! && 'moreLikeThisAvailable' in jRows[1]!);

    const paths = core.resolvePaths({ platform: HOST, homedir: h.home, env: h.io.env ?? {}, flavour: 'release' });
    fs.mkdirSync(paths.config, { recursive: true });
    fs.writeFileSync(paths.settingsFile, JSON.stringify({ v: 1, search: { semantic: false } }), 'utf8');
    const semOff = await h.run(['search', 'hyperion_token']);
    assert.ok(semOff.code === E.OK && semOff.out.includes('hyperion_token') && !/semantic/i.test(semOff.err));

    fs.writeFileSync(paths.settingsFile, JSON.stringify({ v: 1, search: { semantic: true } }), 'utf8');
    const semOn = await h.run(['search', 'hyperion_token']);
    assert.ok(semOn.code === E.OK && semOn.out.includes('hyperion_token') && /semantic/i.test(semOn.err));

    const rep = await h.run(['verify', '--report']);
    assert.equal(rep.code, E.OK);
    assert.ok(rep.out.includes(v1Sha) && rep.out.includes(v2Sha));
    for (const pat of [/Algorithm: SHA-256/, /Place:/, /Runtime:/, /Verified at:/, /Result: match/]) assert.match(rep.out, pat);
  });
});
