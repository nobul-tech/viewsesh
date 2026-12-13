// Unit tests for RFC-0001 Electron security shell, preload drop bridge, and core isolation (F-SEC-001, REQ-STO-*, REQ-BLD-075).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { resolveLogDirectory } from '@viewsesh/core/logging';
import { APP_ID, hashPath, type Platform, PRODUCT_NAME, resolvePaths } from '@viewsesh/core/paths';
import { bootstrapMainProcess, type MainBootstrapDeps, updateSettingsFile } from '../src/main/index.ts';
import * as ipc from '../src/main/ipc-guard.ts';
import * as sec from '../src/main/security.ts';
import { attachWindowNavigationGuards, createBrowserWindowOptions } from '../src/main/window-menu.ts';
import { exposePreloadBridge } from '../src/preload/index.ts';
import * as C from '../src/shared/ipc-contracts.ts';

const EXPECTED_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const noop = (): void => {};
const walkTs = (dir: string): string[] =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((d) => (d.isDirectory() ? walkTs(path.join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [path.join(dir, d.name)] : []))
    : [];
async function withTmp<T>(prefix: string, fn: (tmp: string) => Promise<T> | T): Promise<T> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return await fn(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const boot = (tmp: string, overrides: Partial<MainBootstrapDeps> = {}) =>
  bootstrapMainProcess({
    platform: HOST_PLATFORM,
    homedir: tmp,
    env: {},
    argv: ['viewsesh'],
    flavour: 'release',
    rendererRootDir: tmp,
    appVersion: '0.1.0',
    buildHash: 'b'.repeat(64),
    globalTarget: {},
    app: { setPath: noop, exit: noop },
    menu: { setApplicationMenu: noop },
    protocol: { registerSchemesAsPrivileged: noop, handle: noop },
    session: { setPermissionRequestHandler: noop, setPermissionCheckHandler: noop, webRequest: { onBeforeRequest: noop } },
    shell: { openExternal: noop, openPath: () => '', showItemInFolder: noop },
    crashReporter: { start: noop },
    createMainWindow: noop,
    ...overrides,
  });

test('REQ-SEC-001 BrowserWindow options lock contextIsolation, sandbox, no nodeIntegration, webSecurity, no webviewTag, and no spellcheck', () => {
  const badPrefs = {
    contextIsolation: false,
    sandbox: false,
    nodeIntegration: true,
    webSecurity: false,
    allowRunningInsecureContent: true,
    webviewTag: true,
    spellcheck: true,
  };
  const wp = createBrowserWindowOptions('/app/preload.mjs', 'main', { webPreferences: badPrefs }).webPreferences;
  assert.deepEqual(
    [wp.contextIsolation, wp.sandbox, wp.nodeIntegration, wp.webSecurity, wp.allowRunningInsecureContent, wp.webviewTag, wp.spellcheck, wp.preload],
    [true, true, false, true, false, false, false, '/app/preload.mjs'],
  );
});

test('REQ-SEC-004 app:// protocol handler sends exact strict Content-Security-Policy header on 200 and 404 responses', () =>
  withTmp('viewsesh-sec004-', (tmp) => {
    fs.writeFileSync(path.join(tmp, 'index.html'), '<!doctype html><title>viewsesh</title>');
    assert.equal(sec.APP_CSP, EXPECTED_CSP);
    const handle = sec.createAppProtocolHandler(tmp);
    const [okResp, missResp] = [handle({ url: `${C.APP_ORIGIN}/index.html` }), handle({ url: `${C.APP_ORIGIN}/missing.html` })];
    assert.deepEqual([okResp.status, okResp.headers['Content-Security-Policy']], [200, EXPECTED_CSP]);
    assert.deepEqual([missResp.status, missResp.headers['Content-Security-Policy']], [404, EXPECTED_CSP]);
  }));

test('REQ-SEC-005 window navigation guards block will-navigate, will-redirect, will-attach-webview, and setWindowOpenHandler', () => {
  const listeners = new Map<string, (ev: { preventDefault(): void }) => void>();
  const openHandlers: Array<(details: { url: string }) => { action: 'deny' | 'allow' }> = [];
  attachWindowNavigationGuards({ on: (ev, fn) => listeners.set(ev, fn), setWindowOpenHandler: (fn) => void openHandlers.push(fn) });
  for (const name of ['will-navigate', 'will-redirect', 'will-attach-webview']) {
    const fn = listeners.get(name);
    assert.ok(fn);
    const hits: boolean[] = [];
    fn({ preventDefault: () => void hits.push(true) });
    assert.deepEqual(hits, [true]);
  }
  assert.equal(openHandlers.length, 1);
  assert.deepEqual(openHandlers[0]!({ url: 'https://example.com' }), { action: 'deny' });
});

test('REQ-SEC-006 app:// handler serves only real files inside packaged renderer dir and rejects traversal, encoded separators, absolute paths, and escaping symlinks', () =>
  withTmp('viewsesh-sec006-', (base) => {
    const [root, outside] = [path.join(base, 'renderer'), path.join(base, 'secret.txt')];
    fs.mkdirSync(root);
    fs.writeFileSync(path.join(root, 'index.html'), 'ok');
    fs.writeFileSync(outside, 'secret');
    fs.symlinkSync(outside, path.join(root, 'escape.txt'));
    assert.equal(sec.resolveAppAssetPath(`${C.APP_ORIGIN}/index.html`, root).ok, true);
    const badRel = ['/../secret.txt', '/%2e%2e/secret.txt', '/%2e%2e%2fsecret.txt', '/..%5csecret.txt', '/escape.txt', '//etc/passwd'];
    const badUrls = [
      ...badRel.map((p) => `${C.APP_ORIGIN}${p}`),
      'app://other-host/index.html',
      'app://viewsesh:8080/index.html',
      'https://viewsesh/index.html',
    ];
    for (const url of badUrls) assert.equal(sec.resolveAppAssetPath(url, root).ok, false, `must reject ${url}`);
  }));

test('REQ-SEC-022 app:// scheme registration disables bypassCSP', () => {
  const calls: Array<ReadonlyArray<{ scheme: string; privileges: Record<string, boolean> }>> = [];
  sec.registerAppProtocol({ registerSchemesAsPrivileged: (s) => void calls.push(s), handle: noop }, os.tmpdir());
  assert.equal(sec.APP_SCHEME_PRIVILEGES.bypassCSP, false);
  const priv = calls[0]?.[0]?.privileges;
  assert.deepEqual([calls[0]?.length, calls[0]?.[0]?.scheme, priv?.bypassCSP, priv?.standard, priv?.secure], [1, 'app', false, true, true]);
});

test('REQ-SEC-002 IPC sender guard enforces main-frame app://viewsesh origin and export-window channel allow-list', () => {
  const reg = new Map<number, 'main' | 'export'>([
    [1, 'main'],
    [2, 'export'],
  ]);
  const mf = { url: `${C.APP_ORIGIN}/index.html`, parent: null };
  const badOrigin = { url: 'https://evil.example', parent: null };
  const subFrame = { url: `${C.APP_ORIGIN}/sub`, parent: mf };
  const ch = C.IPC_CHANNELS;
  const cases: Array<[number, { url: string; parent: unknown }, string, boolean]> = [
    [1, mf, ch.INGEST_START, true],
    [2, mf, ch.RENDER_PAGE, true],
    [2, mf, ch.LOG_RELAY, true],
    [2, mf, ch.DROP_RESOLVE, false],
    [2, mf, ch.SETTINGS_SET, false],
    [99, mf, ch.RENDER_PAGE, false],
    [1, badOrigin, ch.RENDER_PAGE, false],
    [1, subFrame, ch.RENDER_PAGE, false],
  ];
  for (const [id, frame, channel, exp] of cases) assert.equal(ipc.verifyIpcSender({ sender: { id, mainFrame: mf }, senderFrame: frame }, reg, channel).ok, exp);
});

test('REQ-SEC-007 REQ-SEC-023 REQ-SEC-024 REQ-SEC-025 path token registry binds single-use tokens to window and logs rejected paths only as SHA-256', async () => {
  const logged: Array<{ sha: string; reason: string }> = [];
  const logSink: ipc.IpcSecurityLogSink = { logPathRejected: (sha, reason) => logged.push({ sha, reason }) };
  let clock = 1_000;
  const tokens = ipc.createPathTokenRegistry({ ttlMs: 5_000, now: () => clock, logSink });
  const tok = tokens.issue(1, '/var/data/transcripts', 'drop');
  assert.match(tok, /^[0-9a-f]{32}$/);
  assert.deepEqual(tokens.consume(2, tok, ['drop']), { ok: false, reason: 'wrong-window' });
  assert.deepEqual(tokens.consume(1, tok, ['drop']), { ok: true, path: '/var/data/transcripts', kind: 'drop' });
  assert.deepEqual(tokens.consume(1, tok, ['drop']), { ok: false, reason: 'reused-token' });
  const rawPath = '/etc/shadow';
  assert.deepEqual(tokens.consume(1, rawPath), { ok: false, reason: 'invalid-path' });
  assert.ok(logged.some((l) => l.sha === hashPath(rawPath) && l.reason === 'invalid-path') && !JSON.stringify(logged).includes(rawPath));
  const expTok = tokens.issue(1, '/var/data/exp', 'folder-dialog');
  clock += 10_000;
  assert.deepEqual(tokens.consume(1, expTok), { ok: false, reason: 'missing-token' });
  const handlers = new Map<string, (e: ipc.IpcEventLike, ...a: unknown[]) => Promise<unknown> | unknown>();
  ipc.createGuardedIpcRouter({ handle: (ch, fn) => handlers.set(ch, fn) }, new Map([[1, 'main']]), logSink).register(
    C.IPC_CHANNELS.DROP_RESOLVE,
    (args) => (Array.isArray(args[0]) ? { ok: true, value: args[0] as string[] } : { ok: false, reason: 'bad' }),
    (ctx, paths) => paths.map((p) => tokens.issue(ctx.windowId, p, 'drop')),
  );
  const mf = { url: `${C.APP_ORIGIN}/index.html`, parent: null };
  const issued = (await handlers.get(C.IPC_CHANNELS.DROP_RESOLVE)!({ sender: { id: 1, mainFrame: mf }, senderFrame: mf }, ['/tmp/drop'])) as string[];
  assert.equal(issued.length, 1);
  assert.match(issued[0]!, /^[0-9a-f]{32}$/);
});

test('REQ-SEC-015 REQ-SEC-026 REQ-SEC-027 REQ-SEC-028 REQ-SEC-401 preload bridge accepts only File objects, discards empty webUtils results, and rejects raw path strings', async () => {
  const exposed: Array<{ key: string; api: C.PreloadBridgeApi }> = [];
  const invoked: Array<{ channel: string; args: unknown[] }> = [];
  class FakeFile {}
  const [realFile, syntheticFile] = [new FakeFile(), new FakeFile()];
  exposePreloadBridge({
    contextBridge: { exposeInMainWorld: (key, api) => void exposed.push({ key, api: api as C.PreloadBridgeApi }) },
    ipcRenderer: {
      invoke: async (channel, ...args) => {
        invoked.push({ channel, args });
        return channel === C.IPC_CHANNELS.DROP_RESOLVE ? ['a'.repeat(32)] : { ok: true };
      },
      on: noop,
      removeListener: noop,
    },
    webUtils: { getPathForFile: (f) => (f === realFile ? '/tmp/dropped-dir' : '') },
    isFile: (v) => v instanceof FakeFile,
  });
  const entry = exposed[0];
  assert.ok(entry && entry.key === 'viewsesh' && Object.isFrozen(entry.api) && !('ipcRenderer' in entry.api));
  await assert.rejects(() => entry.api.resolveDroppedFiles(['/etc/passwd']), /File/);
  assert.deepEqual(await entry.api.resolveDroppedFiles([realFile, syntheticFile]), ['a'.repeat(32)]);
  assert.deepEqual(invoked[0], { channel: C.IPC_CHANNELS.DROP_RESOLVE, args: [['/tmp/dropped-dir']] });
  await assert.rejects(() => entry.api.startIngest('/tmp/raw-path'), /token/i);
  await assert.rejects(() => entry.api.setLibraryLocation('C:\\raw\\path'), /token/i);
  await assert.rejects(() => entry.api.startExport('../escape', {}), /token/i);
  await entry.api.startIngest('a'.repeat(32), 'custodian');
  assert.equal(invoked.at(-1)?.channel, C.IPC_CHANNELS.INGEST_START);
});

test('REQ-SEC-003 REQ-SEC-030 REQ-SEC-031 session hardener denies all permissions and cancels non-app/data/blob requests logging only scheme and hashes', () =>
  withTmp('viewsesh-sec031-', async (tmp) => {
    const permReqs: Array<(wc: unknown, perm: string, cb: (g: boolean) => void) => void> = [];
    const permChecks: Array<(wc: unknown, perm: string) => boolean> = [];
    const beforeReqs: Array<(d: { url: string }, cb: (r: { cancel: boolean }) => void) => void> = [];
    const blocked: sec.NetworkBlockLogEntry[] = [];
    const res = await boot(tmp, {
      session: {
        setPermissionRequestHandler: (fn) => void permReqs.push(fn),
        setPermissionCheckHandler: (fn) => void permChecks.push(fn),
        webRequest: { onBeforeRequest: (fn) => void beforeReqs.push(fn) },
      },
      onNetworkBlocked: (e) => blocked.push(e),
    });
    assert.ok(res.logger && permReqs[0] && permChecks[0] && beforeReqs[0]);
    const grants: boolean[] = [];
    permReqs[0]({}, 'notifications', (g) => void grants.push(g));
    assert.deepEqual([grants, permChecks[0]({}, 'media')], [[false], false]);
    const checkUrl = (url: string): boolean => {
      const out: boolean[] = [];
      beforeReqs[0]!({ url }, (r) => void out.push(r.cancel));
      return out[0] ?? false;
    };
    const urls = [
      `${C.APP_ORIGIN}/index.html`,
      'data:image/png;base64,AA==',
      `blob:${C.APP_ORIGIN}/123`,
      'https://evil.example/leak?token=secret',
      'file:///etc/passwd',
    ];
    assert.deepEqual(urls.map(checkUrl), [false, false, false, true, true]);
    assert.deepEqual(
      [blocked.length, res.blockedRequests?.length, blocked[0]?.scheme, blocked[0]?.host_sha256, blocked[0]?.url_sha256],
      [2, 2, 'https:', hashPath('evil.example'), hashPath('https://evil.example/leak?token=secret')],
    );
    assert.equal(JSON.stringify(blocked).includes('evil.example'), false);
  }));

test('REQ-SEC-008 shell guard blocks transcript-derived targets from openExternal and openPath', () =>
  withTmp('viewsesh-sec008-', async (tmp) => {
    for (const file of walkTs(path.resolve(import.meta.dirname, '..', 'src')))
      assert.equal(/\.\s*(?:openExternal|openPath)\s*\(/.test(fs.readFileSync(file, 'utf8')), false, `${file} must never call openExternal/openPath`);
    const rawCalls: string[] = [];
    const res = await boot(tmp, {
      shell: {
        openExternal: (u) => void rawCalls.push(u),
        openPath: (p) => {
          rawCalls.push(p);
          return '';
        },
        showItemInFolder: noop,
      },
    });
    assert.ok(res.shell);
    assert.throws(() => res.shell!.openExternal('https://evil.example/from-transcript'), /REQ-SEC-008/);
    assert.throws(() => res.shell!.openPath('/tmp/transcript-file'), /REQ-SEC-008/);
    assert.deepEqual(rawCalls, []);
  }));

test('REQ-SEC-012 REQ-SEC-033 IPC page validator enforces 256 KiB per-field cap, 4 MiB page cap, and 1 MiB field window cap', () => {
  assert.equal(ipc.validateIpcPageCaps({ records: [{ content: 'a'.repeat(1024) }] }).ok, true);
  assert.equal(ipc.validateIpcPageCaps({ records: [{ content: 'a'.repeat(C.MAX_IPC_FIELD_BYTES + 1) }] }).ok, false);
  const bigRecords = Array.from({ length: 17 }, () => ({ content: 'a'.repeat(C.MAX_IPC_FIELD_BYTES) }));
  assert.ok(17 * C.MAX_IPC_FIELD_BYTES > C.MAX_IPC_PAGE_BYTES && !ipc.validateIpcPageCaps({ records: bigRecords }).ok);
  assert.equal(ipc.validateFieldWindowRequest({ recordHash: 'a'.repeat(64), field: 'content', offset: 0, length: C.MAX_FIELD_WINDOW_BYTES }).ok, true);
  assert.equal(ipc.validateFieldWindowRequest({ recordHash: 'a'.repeat(64), field: 'content', offset: 0, length: C.MAX_FIELD_WINDOW_BYTES + 1 }).ok, false);
  assert.equal(ipc.validateFieldWindowRequest({ recordHash: 'a'.repeat(64), field: 'content', offset: -1, length: 64 }).ok, false);
});

test('REQ-SEC-017 REQ-SEC-029 GUI mode ignores argv paths while --cli mode keeps CLI arguments', () =>
  withTmp('viewsesh-sec017-', async (tmp) => {
    const appEvents = new Map<string, (ev: { preventDefault(): void }, ...args: unknown[]) => void>();
    const res = await boot(tmp, {
      argv: ['viewsesh', '/tmp/transcript-folder'],
      app: { setPath: noop, exit: noop, on: (ev, fn) => void appEvents.set(ev, fn) },
    });
    assert.deepEqual(res.launchArgs, []);
    const [openFile, secondInst] = [appEvents.get('open-file'), appEvents.get('second-instance')];
    assert.ok(openFile && secondInst);
    const prevented: boolean[] = [];
    openFile({ preventDefault: () => void prevented.push(true) }, '/tmp/dropped-via-os.jsonl');
    assert.deepEqual(prevented, [true]);
    assert.doesNotThrow(() => secondInst({ preventDefault: noop }, ['viewsesh', '/tmp/second-instance-path']));
    const cliEnv = { VIEWSESH_HOME: '/h', VIEWSESH_DATA_DIR: '/d', TRANSCRIPT_PATH: '/evil', ELECTRON_RUN_AS_NODE: '1' };
    assert.deepEqual(sec.resolveCliLaunchInputs(['viewsesh', '--cli', 'ingest', '/tmp/t'], cliEnv, '/s'), {
      argv: ['ingest', '/tmp/t'],
      env: { VIEWSESH_HOME: '/h', VIEWSESH_DATA_DIR: '/d' },
      settingsLibraryPath: '/s',
    });
  }));

test('REQ-SEC-019 release builds exit on forbidden debugging switches before opening window or library', async () => {
  for (const flag of ['--remote-debugging-port=9222', '--remote-debugging-pipe', '--inspect', '--inspect-brk=0', '--js-flags=--expose-gc']) {
    assert.ok(sec.hasForbiddenDebugSwitch(['viewsesh', flag], 'release'));
    assert.equal(sec.hasForbiddenDebugSwitch(['viewsesh', flag], 'dev'), null);
  }
  const [exits, wins]: [number[], boolean[]] = [[], []];
  const res = await boot(os.tmpdir(), {
    argv: ['viewsesh', '--inspect-brk'],
    app: { setPath: noop, exit: (c) => void exits.push(c) },
    createMainWindow: () => void wins.push(true),
  });
  assert.deepEqual([res.exited, exits, wins], [true, [1], []]);
});

test('REQ-SEC-032 network global blocker replaces fetch, WebSocket, and EventSource with throwing logged guards', () =>
  withTmp('viewsesh-sec032-', async (tmp) => {
    const blocked: string[] = [];
    const fakeGlobal: Record<string, unknown> = { fetch: noop, WebSocket: noop, EventSource: noop };
    const res = await boot(tmp, { globalTarget: fakeGlobal, onNetworkGlobalBlocked: (n) => blocked.push(n) });
    const names = ['fetch', 'WebSocket', 'EventSource'];
    for (const name of names) assert.throws(() => (fakeGlobal[name] as () => void)(), /REQ-SEC-032/);
    assert.deepEqual(blocked, names);
    assert.deepEqual(res.blockedGlobals, names);
  }));

test('REQ-BLD-075 REQ-STO-001 REQ-STO-003 REQ-STO-004 REQ-STO-006 REQ-STO-007 REQ-STO-008 REQ-STO-009 REQ-STO-054 REQ-STO-055 REQ-STO-056 REQ-SEC-020 main/preload/renderer isolate sqlite/crypto, use core paths, atomic settings, and unstarted crashReporter', () =>
  withTmp('viewsesh-sto-', async (tmp) => {
    assert.deepEqual([PRODUCT_NAME, APP_ID], ['viewsesh', 'tech.nobul.viewsesh']);
    for (const file of walkTs(path.resolve(import.meta.dirname, '..', 'src'))) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/['"](?:node:)?(?:sqlite|crypto)['"]/.test(src), false, `${file} must not import sqlite/crypto`);
      assert.equal(/from\s+['"]@viewsesh\/core['"]/.test(src), false, `${file} must import @viewsesh/core subpaths`);
    }
    const crashHits: boolean[] = [];
    const crash = { start: () => void crashHits.push(true) };
    assert.equal(sec.configureCrashReporter(crash, 'release'), false);
    const [ops, setPaths] = [[] as string[], new Map<string, string>()];
    const relRes = await boot(tmp, {
      env: { VIEWSESH_DATA_DIR: path.join(tmp, 'must-be-ignored-in-release') },
      mkdir: async (dir, o) => {
        ops.push(`mkdir:${dir}:${o.mode.toString(8)}`);
        await fs.promises.mkdir(dir, o);
      },
      app: {
        setPath: (k, v) => {
          ops.push(`setPath:${k}`);
          setPaths.set(k, v);
        },
        exit: noop,
      },
      crashReporter: crash,
    });
    assert.ok(!relRes.exited && relRes.paths);
    const [cfgDir, sessDir] = [relRes.paths.config, path.join(relRes.paths.cache, 'chromium')];
    assert.deepEqual(
      [relRes.paths.defaultLibrary.includes('must-be-ignored'), setPaths.get('userData'), setPaths.get('sessionData'), relRes.logDirectory, crashHits],
      [false, cfgDir, sessDir, path.join(relRes.paths.state, 'logs'), []],
    );
    assert.deepEqual(ops.slice(0, 4), [`mkdir:${cfgDir}:700`, `mkdir:${sessDir}:700`, 'setPath:userData', 'setPath:sessionData']);
    const [settingsFile, chosenLib, envHome, testData] = [
      path.join(cfgDir, 'settings.json'),
      path.join(tmp, 'chosen-lib'),
      path.join(tmp, 'env-home'),
      path.join(tmp, 'test-data'),
    ];
    fs.writeFileSync(settingsFile, JSON.stringify({ v: 1, futureKey: 'keep-me', appearance: 'system' }));
    const updated = await updateSettingsFile(settingsFile, { appearance: 'dark', library: chosenLib });
    const persisted = JSON.parse(fs.readFileSync(settingsFile, 'utf8')) as Record<string, unknown>;
    assert.deepEqual([updated.futureKey, updated.appearance, persisted.futureKey, persisted.appearance], ['keep-me', 'dark', 'keep-me', 'dark']);
    assert.equal((await boot(tmp)).paths?.defaultLibrary, chosenLib);
    assert.equal((await boot(tmp, { env: { VIEWSESH_HOME: envHome } })).paths?.defaultLibrary, envHome);
    assert.equal((await boot(tmp, { flavour: 'dev', sourceRoot: tmp })).paths?.defaultLibrary, path.join(tmp, '.viewsesh-dev'));
    assert.equal((await boot(tmp, { flavour: 'test', sourceRoot: tmp, env: { VIEWSESH_DATA_DIR: testData } })).paths?.defaultLibrary, testData);
    const winRoot = 'C:\\Users\\fixture-user\\AppData\\Local\\nobul\\viewsesh';
    const winPaths = resolvePaths({ platform: 'win32', homedir: 'C:\\Users\\fixture-user', env: {}, flavour: 'release' });
    assert.deepEqual(
      [
        winPaths.config,
        winPaths.defaultLibrary,
        path.win32.join(winPaths.cache, 'chromium'),
        resolveLogDirectory({ kind: 'state', stateDir: winPaths.state }, 'win32'),
      ],
      [winRoot, `${winRoot}\\library`, `${winRoot}\\cache\\chromium`, `${winRoot}\\logs`],
    );
  }));
