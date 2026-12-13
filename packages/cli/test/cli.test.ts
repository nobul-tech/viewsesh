import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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
const fix = (...seg: string[]) => path.join(ROOT, 'fixtures', 'synthetic', ...seg);
const FIX_CC = fix('claude-code', 'min-main', 'input', 'cc-min-main.jsonl');
const FIX_DIRS = [fix('codex', 'rollout', 'input'), fix('antigravity', 'plain-transcripts', 'input'), fix('cursor-cli', 'plain-transcript', 'input')];
const E = cli.EXIT_CODE;
const HASH_A = 'a'.repeat(64);
const CTX: core.CustodyRuntimeContext = { osUser: 'fixture-user', host: 'fixture-host', runtime: 'node/24.24.0', toolVersion: '0.0.0', buildHash: HASH_A };
const LOCAL_DEPS: cli.LocationCheckDeps = { runMount: () => '/dev/disk3s1 on / (apfs, local)\n', readMountInfo: () => '1 1 0:1 / / rw - ext4 /dev/root rw\n' };

const jlines = <T>(s: string): T[] => (s.trim() ? s.trim().split('\n') : []).map((l) => JSON.parse(l) as T);
const BASE_IO = { stdoutIsTTY: false, stderrIsTTY: false, platform: HOST, flavour: 'release' as const, version: '0.0.0', buildHash: HASH_A };
const SYNTH = { type: 'user', cwd: '/synthetic/viewsesh-fixture/cli', timestamp: '2026-12-01T00:00:00.000Z' };

async function withTempDir(fn: (dir: string) => Promise<void> | void): Promise<void> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cli-'));
  try {
    await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function makeHarness(dir: string, ov: Partial<cli.CliIo> = {}, opts?: { readonly omitVshHome?: boolean; readonly libDir?: string }) {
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
    env: { ...winEnv, ...(opts?.omitVshHome ? {} : { VIEWSESH_HOME: lib }), ...ov.env },
  };
  const run = async (argv: readonly string[], extra?: Partial<cli.CliIo>) => {
    [outParts.length, errParts.length] = [0, 0];
    const code = await cli.runCli(argv, extra ? { ...io, ...extra } : io);
    return { code, out: outParts.join(''), err: errParts.join('') };
  };
  return { io, run, home, lib };
}

function findExt(root: string, ext: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(root)) return out;
  for (const stack = [root]; stack.length > 0; ) {
    for (const ent of fs.readdirSync(stack.pop()!, { withFileTypes: true })) {
      const full = path.join(ent.parentPath, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.isFile() && ent.name.endsWith(ext)) out.push(full);
    }
  }
  return out;
}

function execDb(libDir: string, sql: string, init = false): void {
  if (init) core.LibraryStore.open(path.join(libDir, 'viewsesh.db')).close();
  else fs.mkdirSync(libDir, { recursive: true });
  const db = new DatabaseSync(path.join(libDir, 'viewsesh.db'));
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

function seedHostile(dir: string, libDir: string, sessionId: string, content: string): string {
  const srcFile = path.join(dir, `${sessionId}.jsonl`);
  const rec = { ...SYNTH, uuid: `u-${sessionId}`, sessionId, message: { role: 'user', content } };
  const raw = `${JSON.stringify(rec)}\nnot-json \x1b[31mRAW_ESC\x1b[0m \u202e\u200b\n`;
  fs.writeFileSync(srcFile, raw, 'utf8');
  const store = core.LibraryStore.open(path.join(libDir, 'viewsesh.db'));
  try {
    core.ingestFile(store, srcFile, { context: CTX });
  } finally {
    store.close();
  }
  return raw;
}

test('REQ-CLI-004, REQ-CLI-014, REQ-CLI-021: resolveExitCode and runCli pre-condition, post-condition, and undefinedBehaviour enforce exit-code precedence and usage errors', async () => {
  assert.deepEqual(cli.EXIT_CODE_PRECEDENCE, [0, 2, 3, 6, 5, 4, 1, 7]);
  const inputs: readonly (readonly cli.ExitCode[])[] = [[], [0], [0, 2, 3], [7, 1, 4, 5, 6, 3, 2], [7, 1, 4, 5, 6, 3], [4, 5, 6], [4, 5], [1, 4], [7, 1], [7]];
  assert.deepEqual(
    inputs.map((codes) => cli.resolveExitCode(codes)),
    [0, 0, 0, 2, 3, 6, 5, 4, 1, 7],
  );
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    assert.equal((await h.run(['--version'])).code, E.OK);
    for (const argv of [['unknown-command'], ['ingest'], ['show']] as const) {
      const r = await h.run(argv);
      assert.deepEqual([r.code, r.out, r.err.length > 0], [E.USAGE, '', true]);
    }
  });
});

test('REQ-CLI-011, REQ-CLI-012, REQ-CLI-028, REQ-CLI-112: runCli pre-condition, post-condition, and undefinedBehaviour print help and version, reject unknown flags, and open zero logs before arg parsing', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    for (const argv of [['--help'], ['ingest', '--help'], ['list', '--help'], ['show', '--help'], ['diagnostics', '--help']] as const) {
      const r = await h.run(argv);
      assert.equal(r.code, E.OK);
      assert.match(r.out, /usage/i);
      if (argv.length > 1) assert.ok(r.out.toLowerCase().includes(argv[0]));
      assert.equal(r.err, '');
    }
    const ver = await h.run(['--version']);
    assert.deepEqual([ver.code, ver.out.trim().includes(cli.CLI_VERSION), ver.err], [E.OK, true, '']);
    for (const argv of [['--bogus-flag'], ['list', '--bogus-flag']] as const) {
      const r = await h.run(argv);
      assert.deepEqual([r.code, r.out, r.err.includes('--bogus-flag')], [E.USAGE, '', true]);
    }
    assert.deepEqual(findExt(dir, '.jsonl'), []);
  });
});

test('REQ-CLI-005, REQ-CLI-023, REQ-UI-026: terminal and JSON formatters pre-condition, post-condition, and undefinedBehaviour escape hostile control, invisible, bidi, and surrogate code points', () => {
  const marked = [0x00, 0x1b, 0x7f, 0x9b, 0x00a0, 0x115f, 0x200b, 0x2028, 0x2029, 0x202e, 0x2066, 0x3164, 0xd800, 0xfe00, 0xfeff, 0xffa0, 0xe0001, 0xe0100];
  for (const cp of marked) assert.equal(cli.isMarkedCodePoint(cp), true, `expected U+${cp.toString(16)} marked`);
  for (const cp of [0x09, 0x0a, 0x20, 0x41, -1, 0x110000, 1.5]) assert.equal(cli.isMarkedCodePoint(cp), false);

  const osc = '\x1b]52;c;YWJj\x07\x1b]8;;https://example.invalid\x1b\\link\x1b]8;;\x1b\\';
  const hostile = `a\x00b\x1b[31mc\x7fd\u009be${osc}\u200b\ufeff\u202e\u2066\u2028\u2029\u00a0\u3164\u{e0001}\ud800\t\nplain`;
  const term = cli.formatTerminalText(hostile);
  const mks = '[U+0000] [U+001B] [U+0007] [U+007F] [U+009B] [U+200B] [U+FEFF] [U+202E] [U+2066] [U+2028] [U+2029] [U+00A0] [U+3164] [U+E0001] [U+D800]';
  for (const m of mks.split(' ')) assert.ok(term.includes(m), `missing marker ${m}`);
  for (const raw of ['\x00', '\x1b', '\x07', '\x7f', '\u009b', '\u200b', '\ufeff', '\u202e', '\u2066', '\u2028', '\u2029', '\u00a0', '\u3164', '\u{e0001}']) {
    assert.equal(term.includes(raw), false);
  }
  assert.equal(cli.formatTerminalText('col1\tcol2\nline2'), 'col1\tcol2\nline2');

  const payload = { v: cli.JSONL_SCHEMA_VERSION, text: hostile };
  const jsonLine = cli.serializeSafeJsonLine(payload);
  assert.ok(jsonLine.endsWith('\n') && !jsonLine.slice(0, -1).includes('\n'));
  const body = jsonLine.slice(0, -1);
  for (let i = 0; i < body.length; ) {
    const cp = body.codePointAt(i)!;
    assert.equal(cli.isMarkedCodePoint(cp), false);
    i += cp > 0xffff ? 2 : 1;
  }
  const lower = body.toLowerCase();
  for (const esc of '\\u001b \\u009b \\u200b \\ufeff \\u202e \\u2066 \\u2028 \\u2029 \\u00a0 \\u3164 \\udb40\\udc01 \\ud800'.split(' ')) {
    assert.ok(lower.includes(esc), `missing JSON escape ${esc}`);
  }
  assert.deepEqual(JSON.parse(jsonLine), payload);
});

test('REQ-CLI-022, REQ-CLI-024, REQ-CLI-025: show --raw pre-condition, post-condition, and undefinedBehaviour refuse TTY with exit 2 and zero bytes, and emit verbatim bytes to a pipe', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const rawPayload = seedHostile(dir, h.lib, 'sess-fixture-raw', 'text\u202e\u200b');
    const tty = await h.run(['show', 'sess-fixture-raw', '--raw'], { stdoutIsTTY: true });
    assert.deepEqual([tty.code, tty.out, tty.err], [E.USAGE, '', '']);
    const pipe = await h.run(['show', 'sess-fixture-raw', '--raw'], { stdoutIsTTY: false });
    assert.deepEqual([pipe.code, pipe.out, pipe.out.includes('[U+001B]'), pipe.out.includes('[U+202E]')], [E.OK, rawPayload, false, false]);
  });
});

test('REQ-CLI-100, REQ-CLI-101, REQ-CLI-102, REQ-CLI-103, REQ-CLI-104, REQ-CLI-105, REQ-CLI-106, REQ-CLI-107, REQ-CLI-108, REQ-CLI-109: stream discipline, flags, colour, progress, stderr escaping, and log-path tail pre-condition, post-condition, and undefinedBehaviour', async () => {
  const [sp, sc] = [cli.shouldShowProgress, cli.shouldUseColor];
  assert.deepEqual(
    [sp({ stderrIsTTY: true, quiet: false }), sp({ stderrIsTTY: false, quiet: false }), sp({ stderrIsTTY: true, quiet: true })],
    [true, false, false],
  );
  const colorInputs = [
    [true, {}, false],
    [true, { NO_COLOR: '' }, false],
    [false, {}, false],
    [true, { NO_COLOR: '1' }, false],
    [true, { TERM: 'dumb' }, false],
    [true, {}, true],
  ] as const;
  assert.deepEqual(
    colorInputs.map(([isTTY, env, noColorFlag]) => sc({ isTTY, env, noColorFlag })),
    [true, true, false, false, false, false],
  );

  await withTempDir(async (dir) => {
    const h = makeHarness(dir, { stderrIsTTY: true });
    const ing = await h.run(['ingest', FIX_CC, '--quiet', '--no-color']);
    assert.deepEqual([ing.code, ing.err], [E.OK, '']);
    const lst = await h.run(['list', '-q', '--no-color', '--json']);
    assert.equal(lst.code, E.OK);
    const first = jlines<{ id: string }>(lst.out)[0]!;
    assert.equal((await h.run(['diagnostics', '--quiet', '--no-color'])).code, E.OK);
    const dbg = await h.run(['show', first.id, '-q', '--debug', '--no-color']);
    assert.equal(dbg.code, E.OK);
    assert.ok(jlines<{ v: number; event: string }>(dbg.err).some((r) => r.v === 1 && typeof r.event === 'string'));

    const miss = await h.run(['ingest', path.join(dir, 'missing\x1b[31m\u202epath'), '-q']);
    assert.deepEqual([miss.code, miss.out], [E.UNREADABLE, '']);
    assert.ok(miss.err.includes('[U+001B]') && miss.err.includes('[U+202E]') && !miss.err.includes('\x1b') && !miss.err.includes('\u202e'));
    assert.doesNotMatch(miss.err, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}|\b(?:INFO|WARN|ERROR|DEBUG)\b|\bpid[=: ]/i);
    const lastLine = miss.err.trim().split('\n').at(-1)!;
    assert.ok(findExt(dir, '.jsonl').some((f) => lastLine.includes(f)));

    const bad = await h.run(['list', '--bad\x1b[31mflag']);
    assert.deepEqual([bad.code, bad.err.includes('[U+001B]'), bad.err.includes('.jsonl')], [E.USAGE, true, false]);
  });
});

test('REQ-STO-004, REQ-STO-053, REQ-STO-055, REQ-PTH-007: resolveCliPaths and settings handling pre-condition, post-condition, and undefinedBehaviour match core paths without Electron and exit 3 on corrupt or missing library', async () => {
  const pathCases: core.ResolvePathsInput[] = [
    { platform: 'darwin', homedir: '/Users/fixture-user', env: {}, flavour: 'release' },
    { platform: 'win32', homedir: 'C:\\Users\\fixture-user', env: { LOCALAPPDATA: 'C:\\Users\\fixture-user\\AppData\\Local' }, flavour: 'release' },
    { platform: 'linux', homedir: '/home/fixture-user', env: { XDG_CONFIG_HOME: '/srv/cfg', XDG_DATA_HOME: '/srv/data' }, flavour: 'release' },
    { platform: 'linux', homedir: '/home/fixture-user', env: {}, flavour: 'dev', sourceRoot: '/src/viewsesh' },
  ];
  for (const input of pathCases) assert.deepEqual(cli.resolveCliPaths(input), core.resolvePaths(input));
  for (const f of findExt(path.join(ROOT, 'packages', 'cli', 'src'), '.ts')) {
    assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /\bfrom\s+['"]electron['"]|\bimport\(\s*['"]electron['"]\s*\)/);
  }
  await withTempDir(async (dir) => {
    const h = makeHarness(dir, {}, { omitVshHome: true });
    const paths = core.resolvePaths({ platform: HOST, homedir: h.home, env: h.io.env ?? {}, flavour: 'release' });
    assert.deepEqual(cli.readCliSettings(paths.settingsFile), { kind: 'absent' });
    fs.mkdirSync(paths.config, { recursive: true });
    fs.writeFileSync(paths.settingsFile, '{corrupt json', 'utf8');
    assert.equal(cli.readCliSettings(paths.settingsFile).kind, 'error');
    assert.deepEqual(
      [(await h.run(['list'])).code, fs.readFileSync(paths.settingsFile, 'utf8'), (await h.run(['diagnostics'])).code],
      [E.UNREADABLE, '{corrupt json', E.OK],
    );

    const missingLib = path.join(h.home, 'missing-configured-lib');
    fs.writeFileSync(paths.settingsFile, JSON.stringify({ v: 1, library: missingLib, appearance: 'dark', unknownKey: true }), 'utf8');
    const parsed = cli.readCliSettings(paths.settingsFile);
    assert.equal(parsed.kind, 'ok');
    assert.deepEqual([parsed.library, parsed.validSettings.appearance, 'unknownKey' in parsed.validSettings], [missingLib, 'dark', false]);
    assert.deepEqual([(await h.run(['list'])).code, fs.existsSync(missingLib), (await h.run(['diagnostics'])).code], [E.UNREADABLE, false, E.OK]);
  });
});

test('REQ-CLI-015, REQ-CLI-113, REQ-SEC-512, REQ-SEC-513, REQ-SEC-514, REQ-SEC-517, REQ-SEC-531, REQ-SEC-535, REQ-SEC-536: location checks and CLI guards pre-condition, post-condition, and undefinedBehaviour refuse network and unconfirmed synced or unknown paths and warn on confirmed or out-of-profile paths', async () => {
  const id = (p: string) => p;
  const chk = (p: string, platform: core.Platform, homedir: string, env: Record<string, string>, deps: cli.LocationCheckDeps) =>
    cli.checkLibraryLocation(p, { platform, homedir, env, deps });
  const winHome = 'C:\\Users\\fixture-user';
  const macNet = chk(
    '/Volumes/corp/lib',
    'darwin',
    '/Users/fixture-user',
    {},
    { realpath: id, runMount: () => '//srv/share on /Volumes/corp (smbfs, nodev)\n' },
  );
  const linNet = chk(
    '/mnt/nfs/lib',
    'linux',
    '/home/fixture-user',
    {},
    { realpath: id, readMountInfo: () => '35 1 0:30 / /mnt/nfs rw - nfs srv:/export rw\n' },
  );
  const winNet = chk('Y:\\lib', 'win32', winHome, { USERPROFILE: winHome }, { realpath: () => '\\\\filesrv\\share\\lib' });
  const macSync = chk(
    '/Users/fixture-user/Library/CloudStorage/Drive/lib',
    'darwin',
    '/Users/fixture-user',
    {},
    { realpath: id, runMount: LOCAL_DEPS.runMount },
  );
  const winSync = chk(`${winHome}\\OneDrive\\Lib`, 'win32', winHome, { USERPROFILE: winHome, OneDrive: `${winHome}\\OneDrive` }, { realpath: id });
  const fuseMount = () => '40 1 0:35 / /mnt/fuse rw - fuse.custom /dev/fuse rw\n';
  const linUnk = chk('/mnt/fuse/lib', 'linux', '/home/fixture-user', {}, { realpath: id, readMountInfo: fuseMount });
  const winOut = chk('D:\\external\\lib', 'win32', winHome, { USERPROFILE: winHome }, { realpath: id });

  assert.deepEqual(
    [macNet.locationClass, macNet.fsType, linNet.locationClass, linNet.fsType, winNet.locationClass],
    ['network', 'smbfs', 'network', 'nfs', 'network'],
  );
  assert.match(winNet.reason ?? '', /\\\\filesrv\\share/i);
  assert.deepEqual([macSync.locationClass, macSync.syncedConfirmed, macSync.checkedPathSha256], ['synced', false, core.hashPath(macSync.checkedPath)]);
  assert.deepEqual([winSync.locationClass, winSync.checkedPathSha256], ['synced', core.hashPath(winSync.checkedPath.toLowerCase())]);
  assert.deepEqual([linUnk.locationClass, linUnk.fsType, winOut.locationClass, winOut.outsideWindowsProfile], ['unknown', 'fuse.custom', 'local', true]);

  await withTempDir(async (dir) => {
    const netByHost: Record<core.Platform, [cli.LocationCheckDeps, RegExp]> = {
      darwin: [{ runMount: () => '//srv/share on / (smbfs, nodev)\n' }, /smbfs/i],
      linux: [{ readMountInfo: () => '1 1 0:1 / / rw - nfs srv:/export rw\n' }, /nfs/i],
      win32: [{ realpath: () => '\\\\filesrv\\share\\lib' }, /\\\\filesrv\\share/i],
    };
    const [netDeps, netRe] = netByHost[HOST];
    const netH = makeHarness(dir, { locationDeps: netDeps });
    core.LibraryStore.open(path.join(netH.lib, 'viewsesh.db')).close();
    const netRes = await netH.run(['list']);
    assert.equal(netRes.code, E.UNREADABLE);
    assert.match(netRes.err, netRe);

    const syncByHost: Record<core.Platform, [string, Record<string, string>, cli.LocationCheckDeps]> = {
      darwin: [path.join(dir, 'home', 'Library', 'CloudStorage', 'Drive', 'lib'), {}, LOCAL_DEPS],
      win32: [path.join(dir, 'home', 'OneDrive', 'lib'), { OneDrive: path.join(dir, 'home', 'OneDrive') }, LOCAL_DEPS],
      linux: [path.join(dir, 'home', 'fuse-lib'), {}, { readMountInfo: () => '1 1 0:1 / / rw - fuse.custom /dev/fuse rw\n' }],
    };
    const [syncedLib, syncedEnv, syncedDeps] = syncByHost[HOST];
    const syncH = makeHarness(dir, { env: syncedEnv, locationDeps: syncedDeps }, { libDir: syncedLib });
    core.LibraryStore.open(path.join(syncedLib, 'viewsesh.db')).close();
    const paths = core.resolvePaths({ platform: HOST, homedir: syncH.home, env: syncH.io.env ?? {}, flavour: 'release' });

    const refused = await syncH.run(['list']);
    assert.equal(refused.code, E.UNREADABLE);
    assert.match(refused.err, /--allow-synced/);
    assert.match(refused.err, /sync|unknown|corrupt|damage|risk/i);

    const allowed = await syncH.run(['list', '--allow-synced', '--quiet']);
    assert.deepEqual([allowed.code, allowed.err.length > 0, fs.existsSync(paths.settingsFile)], [E.OK, true, false]);

    const checked = cli.checkLibraryLocation(syncedLib, { platform: HOST, homedir: syncH.home, env: syncH.io.env ?? {}, deps: syncedDeps });
    fs.mkdirSync(paths.config, { recursive: true });
    const confirmedRaw = JSON.stringify({ v: 1, confirmedLocations: [checked.checkedPathSha256] });
    fs.writeFileSync(paths.settingsFile, confirmedRaw, 'utf8');
    const confirmed = await syncH.run(['list', '--quiet']);
    assert.deepEqual([confirmed.code, confirmed.err.length > 0, fs.readFileSync(paths.settingsFile, 'utf8')], [E.OK, true, confirmedRaw]);

    if (HOST === 'win32') {
      const outLib = path.join(dir, 'outside-profile-lib');
      core.LibraryStore.open(path.join(outLib, 'viewsesh.db')).close();
      const outRes = await makeHarness(dir, {}, { libDir: outLib }).run(['list', '--quiet']);
      assert.deepEqual([outRes.code, outRes.err.length > 0], [E.OK, true]);
    }
  });
});

test('REQ-CLI-016, REQ-CLI-017, REQ-CLI-018, REQ-CLI-009, REQ-CLI-010: probeLibrary and runCli pre-condition, post-condition, and undefinedBehaviour handle schema version mismatch, migration gating, foreign DBs, and writer-lock timeout', async () => {
  await withTempDir(async (dir) => {
    const [foreignLib, newerLib, v1Lib, lockedLib] = ['foreign', 'newer', 'v1', 'locked'].map((n) => path.join(dir, 'home', n));
    execDb(foreignLib!, 'PRAGMA application_id = 0x12345678; CREATE TABLE x(id INTEGER);');
    const fProbe = cli.probeLibrary(foreignLib!);
    assert.equal(fProbe.status, 'refused');
    assert.deepEqual([fProbe.exitCode, (await makeHarness(dir, {}, { libDir: foreignLib }).run(['list'])).code], [E.UNREADABLE, E.UNREADABLE]);

    execDb(newerLib!, 'PRAGMA user_version = 99;', true);
    const nProbe = cli.probeLibrary(newerLib!);
    assert.equal(nProbe.status, 'refused');
    assert.deepEqual([nProbe.exitCode, nProbe.userVersion], [E.NEWER_VERSION, 99]);
    const newerRes = await makeHarness(dir, {}, { libDir: newerLib }).run(['list']);
    assert.deepEqual([newerRes.code, newerRes.err.length > 0], [E.NEWER_VERSION, true]);

    core.LibraryStore.open(path.join(v1Lib!, 'viewsesh.db')).close();
    const mProbe = cli.probeLibrary(v1Lib!, { targetSchemaVersion: 2 });
    assert.equal(mProbe.status, 'refused');
    assert.equal(mProbe.exitCode, E.NEEDS_MIGRATE);
    const migRes = await makeHarness(dir, { targetSchemaVersion: 2 }, { libDir: v1Lib }).run(['list']);
    assert.equal(migRes.code, E.NEEDS_MIGRATE);
    assert.match(migRes.err, /--migrate/);
    assert.equal((await makeHarness(dir, {}, { libDir: v1Lib }).run(['list', '--migrate'])).code, E.OK);

    const lockedDb = path.join(lockedLib!, 'viewsesh.db');
    core.LibraryStore.open(lockedDb).close();
    const lockConn = new DatabaseSync(lockedDb);
    try {
      lockConn.exec('BEGIN EXCLUSIVE;');
      assert.equal((await makeHarness(dir, {}, { libDir: lockedLib }).run(['ingest', FIX_CC, '--wait', '0'])).code, E.LOCK_TIMEOUT);
    } finally {
      lockConn.exec('ROLLBACK;');
      lockConn.close();
    }
    const unlockedH = makeHarness(dir, {}, { libDir: lockedLib });
    assert.deepEqual(
      [(await unlockedH.run(['ingest', FIX_CC, '--wait', '1'])).code, (await unlockedH.run(['ingest', FIX_CC, '--wait', '-1'])).code],
      [E.OK, E.USAGE],
    );
  });
});

test('REQ-CLI-003, REQ-CLI-007, REQ-CLI-013: ingest, list, and show pre-condition, post-condition, and undefinedBehaviour ingest all four synthetic adapters with custodian, emit versioned JSONL, escape terminal output, and reject bad selectors', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    assert.equal((await h.run(['ingest', FIX_CC, '--custodian', 'Alice Example'])).code, E.OK);
    for (const d of FIX_DIRS) assert.equal((await h.run(['ingest', d])).code, E.OK);

    const inspect = new DatabaseSync(path.join(h.lib, 'viewsesh.db'), { readOnly: true });
    try {
      assert.ok((inspect.prepare('SELECT custodian FROM acquisition').all() as { custodian: string }[]).some((r) => r.custodian === 'Alice Example'));
    } finally {
      inspect.close();
    }

    const sessions = cli.listLibrarySessions(h.lib);
    const harnesses = ['claude-code', 'codex', 'antigravity', 'cursor-cli'];
    assert.ok(sessions.length >= 4 && harnesses.every((k) => sessions.some((s) => s.harness === k)));
    const txtList = await h.run(['list']);
    assert.ok(txtList.code === E.OK && harnesses.every((k) => txtList.out.includes(k)));
    const jsonList = await h.run(['list', '--json']);
    const listed = jlines<{ v: number }>(jsonList.out);
    assert.ok(jsonList.code === E.OK && listed.length === sessions.length && listed.every((r) => r.v === cli.JSONL_SCHEMA_VERSION));

    seedHostile(dir, h.lib, 'sess-fixture-show', 'bidi\u202e\u200btext');
    const shown = cli.readSessionRecords(h.lib, 'sess-fixture-show');
    assert.ok(shown.kind === 'ok' && shown.records.length >= 2);
    const showTty = await h.run(['show', 'sess-fixture-show'], { stdoutIsTTY: true });
    assert.deepEqual(
      [showTty.code, showTty.out.includes('[U+202E]') && showTty.out.includes('[U+001B]'), showTty.out.includes('\x1b') || showTty.out.includes('\u202e')],
      [E.OK, true, false],
    );
    const showJson = await h.run(['show', 'sess-fixture-show', '--json']);
    const recs = jlines<{ v: number }>(showJson.out);
    assert.ok(showJson.code === E.OK && recs.length >= 2 && recs.every((r) => r.v === cli.JSONL_SCHEMA_VERSION) && !showJson.out.includes('\u202e'));

    assert.equal((await h.run(['show', 'no-such-session-id'])).code, E.USAGE);
    execDb(h.lib, "INSERT INTO session (harness, native_id) VALUES ('claude-code', 'dup-native-id'), ('codex', 'dup-native-id');");
    assert.deepEqual([cli.readSessionRecords(h.lib, 'dup-native-id').kind, (await h.run(['show', 'dup-native-id'])).code], ['ambiguous', E.USAGE]);
  });
});

test('REQ-CLI-110, REQ-CLI-111, REQ-LOG-029, REQ-LOG-036: diagnostics pre-condition, post-condition, and undefinedBehaviour exit 0 across missing, valid, and refused libraries with allow-listed fields, valid settings, hashed paths, and zero record content', async () => {
  await withTempDir(async (dir) => {
    const missRes = await makeHarness(dir).run(['diagnostics']);
    assert.equal(missRes.code, E.OK);
    const missDiag = JSON.parse(missRes.out) as cli.DiagnosticsReport;
    assert.deepEqual(Object.keys(missDiag).sort(), ['library', 'recentWarnings', 'runtime', 'settings', 'type', 'updates', 'v']);
    assert.deepEqual([missDiag.library.status, missDiag.runtime.osRelease.length > 0, typeof missDiag.runtime.sqlite], ['missing', true, 'string']);

    const [validLib, newerLib, sentinel] = [path.join(dir, 'home', 'diag-lib'), path.join(dir, 'home', 'diag-newer'), 'SENTINEL_DIAG_RECORD_TEXT'];
    seedHostile(dir, validLib, 'sess-fixture-diag', sentinel);
    const validH = makeHarness(dir, {}, { libDir: validLib });
    const paths = core.resolvePaths({ platform: HOST, homedir: validH.home, env: validH.io.env ?? {}, flavour: 'release' });
    fs.mkdirSync(paths.config, { recursive: true });
    fs.writeFileSync(
      paths.settingsFile,
      JSON.stringify({ v: 1, library: validLib, displayZone: 'UTC', updates: 'off', appearance: 'invalid-theme', zoom: 9999, unknownExtra: 'drop-me' }),
      'utf8',
    );
    const validRes = await validH.run(['diagnostics']);
    assert.equal(validRes.code, E.OK);
    const validDiag = JSON.parse(validRes.out) as cli.DiagnosticsReport;
    assert.deepEqual(
      [validDiag.library.status, validDiag.library.schemaVersion, validDiag.settings.displayZone, validDiag.settings.updates],
      ['ok', core.CURRENT_SCHEMA_VERSION, 'UTC', 'off'],
    );
    assert.match(validDiag.library.pathSha256, /^[0-9a-f]{64}$/);
    assert.ok((validDiag.library.sessionCount ?? 0) >= 1 && (validDiag.library.recordCount ?? 0) >= 1);
    for (const omitted of ['appearance', 'zoom', 'unknownExtra', 'library']) assert.equal(omitted in validDiag.settings, false);
    assert.equal(validRes.out.includes(validLib) || validRes.out.includes(validH.home) || validRes.out.includes(sentinel), false);

    execDb(newerLib, 'PRAGMA user_version = 99;', true);
    const newerRes = await makeHarness(dir, {}, { libDir: newerLib }).run(['diagnostics']);
    assert.equal(newerRes.code, E.OK);
    const newerDiag = JSON.parse(newerRes.out) as cli.DiagnosticsReport;
    assert.deepEqual([newerDiag.library.status, newerDiag.library.userVersion, newerDiag.library.applicationId], ['refused', 99, core.VIEWSESH_APPLICATION_ID]);
    assert.equal(newerRes.out.includes(newerLib), false);

    const direct = cli.collectDiagnostics({
      ...BASE_IO,
      configDir: paths.config,
      logDir: path.join(paths.state, 'logs'),
      settings: cli.readCliSettings(paths.settingsFile),
      libraryPathSha256: core.hashPath(validLib),
      locationClass: 'network',
      locationRefusalReason: 'smbfs refused',
      probe: { status: 'missing' },
    });
    assert.deepEqual([direct.library.status, direct.library.pathSha256], ['location-refused', core.hashPath(validLib)]);
  });
});

test('REQ-CLI-006: package metadata, source imports, and bin.ts subprocess pre-condition, post-condition, and undefinedBehaviour satisfy floor Node compatibility with zero external, Electron, or network dependencies', () => {
  const pins = JSON.parse(fs.readFileSync(path.join(ROOT, '.github', 'tool-pins.json'), 'utf8')) as { node: { floor: string } };
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages', 'cli', 'package.json'), 'utf8')) as Record<string, Record<string, string> | undefined>;
  assert.deepEqual(
    [pkg.engines?.node, Object.keys(pkg.dependencies ?? {}), Object.keys(pkg.devDependencies ?? {}).length],
    [`>=${pins.node.floor}`, ['@viewsesh/core'], 0],
  );
  const bannedRe = /\bfrom\s+['"](?:electron|node:(?:http|https|http2|net|tls|dgram|dns(?:\/promises)?)|http|https|http2|net|tls|dgram|dns|undici)['"]/;
  for (const f of findExt(path.join(ROOT, 'packages', 'cli', 'src'), '.ts')) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), bannedRe);
  const binPath = path.join(ROOT, 'packages', 'cli', 'src', 'bin.ts');
  const ver = spawnSync(process.execPath, [binPath, '--version'], { cwd: ROOT, encoding: 'utf8' });
  assert.deepEqual([ver.status, ver.stdout.trim().includes(cli.CLI_VERSION), ver.stderr], [E.OK, true, '']);
  const help = spawnSync(process.execPath, [binPath, '--help'], { cwd: ROOT, encoding: 'utf8' });
  assert.deepEqual([help.status, /usage/i.test(help.stdout), help.stderr], [E.OK, true, '']);
});

test('global --library flag pre-condition, post-condition, and undefinedBehaviour overrides library directory across commands', async () => {
  await withTempDir(async (dir) => {
    const h = makeHarness(dir);
    const customLib = path.join(h.home, 'explicit-lib');
    assert.equal((await h.run(['ingest', FIX_CC, '--library', customLib])).code, E.OK);
    assert.equal(fs.existsSync(path.join(customLib, 'viewsesh.db')), true);
    assert.equal(fs.existsSync(path.join(h.lib, 'viewsesh.db')), false);
    const listed = await h.run(['list', `--library=${customLib}`, '--json']);
    assert.equal(listed.code, E.OK);
    const rows = jlines<{ id: string }>(listed.out);
    assert.ok(rows.length >= 1);
    assert.equal((await h.run(['show', rows[0]!.id, '--library', customLib])).code, E.OK);
    const diag = await h.run(['diagnostics', '--library', customLib]);
    assert.deepEqual([diag.code, (JSON.parse(diag.out) as cli.DiagnosticsReport).library.status], [E.OK, 'ok']);
    assert.equal((await h.run(['list', '--library'])).code, E.USAGE);
  });
});

test('REQ-CLI-021, REQ-CLI-022, REQ-CLI-018, REQ-CLI-009, REQ-LOG-036, REQ-STO-021, REQ-STO-036, REQ-SEC-531: runCli precedence, zoom step schema, default wait lock refusal, raw binary fidelity, and CLI boundary guards pre-condition, post-condition, and undefinedBehaviour', async () => {
  await withTempDir(async (dir) => {
    const [newerLib, migLib, lockLib, binLib] = ['p-newer', 'p-mig', 'p-lock', 'p-bin'].map((n) => path.join(dir, 'home', n));
    execDb(newerLib!, 'PRAGMA user_version = 99;', true);
    const missing = path.join(dir, 'does-not-exist.jsonl');
    const pNewer = cli.probeLibrary(newerLib!);
    assert.equal(pNewer.status, 'refused');
    assert.ok(pNewer.reason.includes('99') && pNewer.reason.includes(String(core.CURRENT_SCHEMA_VERSION)));
    assert.equal((await makeHarness(dir, {}, { libDir: newerLib }).run(['ingest', missing])).code, E.UNREADABLE);

    core.LibraryStore.open(path.join(migLib!, 'viewsesh.db')).close();
    assert.equal((await makeHarness(dir, { targetSchemaVersion: 2 }, { libDir: migLib }).run(['ingest', missing])).code, E.UNREADABLE);

    const lockDbPath = path.join(lockLib!, 'viewsesh.db');
    core.LibraryStore.open(lockDbPath).close();
    const beforeDb = fs.readFileSync(lockDbPath);
    const lockConn = new DatabaseSync(path.join(lockLib!, 'viewsesh.lock'));
    try {
      lockConn.exec('BEGIN EXCLUSIVE;');
      assert.equal((await makeHarness(dir, {}, { libDir: lockLib }).run(['ingest', missing])).code, E.UNREADABLE);
      const locked = await makeHarness(dir, {}, { libDir: lockLib }).run(['ingest', FIX_CC]);
      assert.equal(locked.code, E.LOCK_TIMEOUT);
      assert.match(locked.err, /another viewsesh process is writing/i);
      assert.match(locked.err, /--wait/);
      assert.deepEqual(fs.readFileSync(lockDbPath), beforeDb);
    } finally {
      lockConn.exec('ROLLBACK;');
      lockConn.close();
    }

    const sFile = path.join(dir, 'settings-zoom.json');
    fs.writeFileSync(sFile, JSON.stringify({ v: 1, zoom: 73, band: { fields: [''] } }), 'utf8');
    const badZoom = cli.readCliSettings(sFile);
    assert.equal(badZoom.kind, 'ok');
    assert.deepEqual(['zoom' in badZoom.validSettings, 'band' in badZoom.validSettings], [false, false]);
    fs.writeFileSync(sFile, JSON.stringify({ v: 1, zoom: 125, band: { fields: ['model', 'ts_utc'] } }), 'utf8');
    const okZoom = cli.readCliSettings(sFile);
    assert.equal(okZoom.kind, 'ok');
    assert.deepEqual([okZoom.validSettings.zoom, (okZoom.validSettings.band as { fields?: string[] })?.fields], [125, ['model', 'ts_utc']]);

    const rawFile = path.join(dir, 'bin-raw.jsonl');
    const hdr = Buffer.from(`${JSON.stringify({ ...SYNTH, uuid: 'u-bin', sessionId: 'sess-fixture-bin', message: { role: 'user', content: 'ok' } })}\n`);
    const rawBytes = Buffer.concat([hdr, Buffer.from([0xff, 0xfe, 0x80, 0x0a])]);
    fs.writeFileSync(rawFile, rawBytes);
    const bStore = core.LibraryStore.open(path.join(binLib!, 'viewsesh.db'));
    try {
      core.ingestFile(bStore, rawFile, { context: CTX });
    } finally {
      bStore.close();
    }
    const binPath = path.join(ROOT, 'packages', 'cli', 'src', 'bin.ts');
    const rawSub = spawnSync(process.execPath, [binPath, 'show', 'sess-fixture-bin', '--raw', '--library', binLib!], { encoding: null });
    assert.equal(rawSub.status, E.OK);
    assert.deepEqual(new Uint8Array(rawSub.stdout), new Uint8Array(rawBytes));

    const winHome = 'C:\\Users\\fixture-user';
    const noopLogFs: core.LoggerFsOps = {
      mkdir: async () => undefined,
      open: async () => ({ write: async () => undefined, sync: async () => undefined, close: async () => undefined }),
      readdir: async () => [],
      stat: async () => ({ size: 0, mtimeMs: 0, isFile: () => true }),
      unlink: async () => undefined,
    };
    const outRes = await makeHarness(
      dir,
      {
        platform: 'win32',
        homedir: winHome,
        env: { USERPROFILE: winHome, VIEWSESH_HOME: binLib! },
        locationDeps: { realpath: (p) => p },
        loggerFsOps: noopLogFs,
      },
      { libDir: binLib },
    ).run(['list', '--quiet']);
    assert.deepEqual([outRes.code, /user profile|ACL/i.test(outRes.err)], [E.OK, true]);

    assert.equal(typeof (core as Record<string, unknown>).readPathInputs, 'function');
    const srcFiles = findExt(path.join(ROOT, 'packages', 'cli', 'src'), '.ts');
    for (const f of srcFiles) {
      const txt = fs.readFileSync(f, 'utf8');
      const base = path.basename(f);
      assert.equal(txt.includes('new DatabaseSync(') && !txt.includes("new DatabaseSync(':memory:')"), false, `${base} opens non-memory sqlite`);
      if (base !== 'output.ts') assert.doesNotMatch(txt, /process\.std(?:out|err)\.write|console\./);
      assert.doesNotMatch(txt, /\b(?:homedir|tmpdir)\s*\(/);
      if (base !== 'output.ts' && base !== 'location.ts') assert.doesNotMatch(txt, /\bprocess\.env\b/);
    }
    assert.doesNotMatch(fs.readFileSync(binPath, 'utf8'), /^\s*import\s+/m);
  });
});
