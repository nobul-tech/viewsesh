// Unit tests for RFC-0011 UI security, appearance theme source, and isolated zoom (F-SEC-350, REQ-UI-228, REQ-UI-232).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { resolveLogDirectory } from '@viewsesh/core/logging';
import { hashPath, type Platform } from '@viewsesh/core/paths';
import { bootstrapMainProcess } from '../src/main/index.ts';
import { type IpcSecurityLogSink, validateSettingsChange, verifyIpcSender } from '../src/main/ipc-guard.ts';
import * as wm from '../src/main/window-menu.ts';
import { APP_ORIGIN, IPC_CHANNELS, type ZoomStep } from '../src/shared/ipc-contracts.ts';

const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
const noop = (): void => {};
const walkMenu = (items: readonly wm.MenuItemSpec[], visit: (item: wm.MenuItemSpec) => void): void => {
  for (const item of items) {
    visit(item);
    if (item.submenu) walkMenu(item.submenu, visit);
  }
};
function makeShellSpy() {
  const calls: Array<{ method: string; arg: string }> = [];
  const shell: wm.ShellLike = {
    openExternal: (arg) => void calls.push({ method: 'openExternal', arg }),
    openPath: (arg) => {
      calls.push({ method: 'openPath', arg });
      return '';
    },
    showItemInFolder: (arg) => void calls.push({ method: 'showItemInFolder', arg }),
  };
  return { shell, calls };
}
async function withTmp<T>(prefix: string, fn: (tmp: string) => Promise<T> | T): Promise<T> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return await fn(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('REQ-SEC-350 release application menu is set before first window, omits forbidden roles, and opens no URL or window', () =>
  withTmp('viewsesh-sec350-', async (tmp) => {
    for (const platform of ['darwin', 'win32', 'linux'] as readonly Platform[]) {
      const [{ shell, calls }, commands] = [makeShellSpy(), [] as string[]];
      const menu = wm.buildApplicationMenuTemplate({
        platform,
        flavour: 'release',
        onCommand: (id) => commands.push(id),
        shell,
        getLogDirectory: () => '/tmp/no-logs',
        listDir: () => [],
      });
      assert.ok(menu.length >= 5, `${platform}: expected full top-level application menu`);
      if (platform !== 'darwin') {
        const topLabels = menu.map((m) => m.label ?? '');
        for (const expected of ['&File', '&Edit', '&View', '&Window', '&Help']) assert.ok(topLabels.includes(expected), `${platform}: missing ${expected}`);
      }
      walkMenu(menu, (item) => {
        if (item.role) {
          assert.equal(wm.FORBIDDEN_RELEASE_MENU_ROLES.has(item.role), false, `${platform}: forbidden ${item.role}`);
          assert.ok(!['reload', 'forceReload', 'toggleDevTools', 'services', 'about'].includes(item.role), `${platform}: forbidden ${item.role}`);
        }
        if (item.id !== 'help.show-logs-folder' && item.click) item.click();
      });
      assert.ok(commands.includes('help.methodology') && commands.includes('help.about'));
      assert.deepEqual(calls, []);
    }
    const order: string[] = [];
    await bootstrapMainProcess({
      platform: HOST_PLATFORM,
      homedir: tmp,
      env: {},
      argv: ['viewsesh'],
      flavour: 'release',
      rendererRootDir: tmp,
      appVersion: '0.1.0',
      buildHash: 'a'.repeat(64),
      globalTarget: {},
      app: { setPath: noop, exit: noop },
      menu: { setApplicationMenu: () => order.push('menu') },
      protocol: { registerSchemesAsPrivileged: noop, handle: noop },
      session: { setPermissionRequestHandler: noop, setPermissionCheckHandler: noop, webRequest: { onBeforeRequest: noop } },
      shell: makeShellSpy().shell,
      crashReporter: { start: noop },
      createMainWindow: () => order.push('window'),
    });
    assert.deepEqual(order, ['menu', 'window']);
  }));

test('REQ-SEC-353 Help > Show Logs Folder is the sole menu item calling shell.showItemInFolder with newest log file', () =>
  withTmp('viewsesh-sec353-', (tmp) => {
    const logDir = resolveLogDirectory({ kind: 'state', stateDir: tmp }, HOST_PLATFORM);
    fs.mkdirSync(logDir, { recursive: true });
    const newerSeq = 'viewsesh-2026-12-13-main-200-2.jsonl';
    for (const f of ['viewsesh-2026-12-10-main-100.jsonl', 'viewsesh-2026-12-13-main-200.jsonl', newerSeq, 'decoy.txt'])
      fs.writeFileSync(path.join(logDir, f), '\n');
    const { shell, calls } = makeShellSpy();
    const menu = wm.buildApplicationMenuTemplate({ platform: HOST_PLATFORM, flavour: 'release', onCommand: noop, shell, getLogDirectory: () => logDir });
    const found: boolean[] = [];
    walkMenu(menu, (item) => {
      if (item.id === 'help.show-logs-folder') found.push(true);
      item.click?.();
    });
    assert.deepEqual([found, calls], [[true], [{ method: 'showItemInFolder', arg: path.join(logDir, newerSeq) }]]);
  }));

test('REQ-SEC-351 OS chrome window titles and menu labels reject transcript-derived bytes, paths, and control/bidi characters', () => {
  assert.equal(wm.formatSafeWindowTitle(), 'viewsesh');
  assert.equal(wm.formatSafeWindowTitle({ harness: 'claude-code', contentRootPrefix: 'a1b2c3d4e5f6' }), 'claude-code a1b2c3d4e5f6 - viewsesh');
  for (const hostile of ['claude\u202Ecode', 'cursor\u2066cli', 'codex\u200Bname', 'esc\u001B[31m', 'path/with/slash', 'win\\backslash', 'null\u0000byte']) {
    assert.throws(() => wm.formatSafeWindowTitle({ harness: hostile, contentRootPrefix: 'a1b2c3d4e5f6' }));
    assert.throws(() => wm.assertSafeOsChromeText(hostile));
  }
  assert.throws(() => wm.formatSafeWindowTitle({ harness: 'claude-code', contentRootPrefix: 'not-hex-1234' }));
  assert.throws(() => wm.formatSafeWindowTitle({ harness: 'claude-code', contentRootPrefix: 'a1b2c3d4e5f600' }));
  for (const platform of ['darwin', 'win32', 'linux'] as const) {
    const menu = wm.buildApplicationMenuTemplate({
      platform,
      flavour: 'release',
      onCommand: noop,
      shell: makeShellSpy().shell,
      getLogDirectory: () => '/tmp/logs',
      listDir: () => [],
    });
    walkMenu(menu, (item) => {
      if (item.label) assert.doesNotThrow(() => wm.assertSafeOsChromeText(item.label!));
    });
  }
});

test('REQ-SEC-352 settings IPC validates allowed keys, rejects paths and non-empty confirmedLocations, logs rejections, and enforces frame origin', () => {
  const [pathRejects, invalidIpcs]: [Array<{ sha: string; reason: string }>, Array<{ channel: string; reason: string }>] = [[], []];
  const logSink: IpcSecurityLogSink = {
    logPathRejected: (sha, reason) => pathRejects.push({ sha, reason }),
    logInvalidIpc: (channel, reason) => invalidIpcs.push({ channel, reason }),
  };
  const validJson =
    '[["confirmedLocations",[]],["appearance","dark"],["zoom",125],["panes.library",false],["panes.detail",true],["panes.statusBar",false],["displayZone","UTC"],["displayZone","America/New_York"],["band.on",true],["band.fields",["harness","content-root"]],["band.edge","bottom"],["band.density","compact"],["updates","notify"],["search.semantic",true],["search.nearSpellings",false],["search.indexingPaused",true],["search.indexWorkers",2],["search.indexWorkers",null]]';
  for (const [key, value] of JSON.parse(validJson) as Array<[string, unknown]>)
    assert.equal(validateSettingsChange({ key, value }, logSink).ok, true, `expected valid ${key}`);
  const badPath = '/tmp/evil/library';
  const badJson =
    '[["confirmedLocations",["not-a-hash"]],["appearance","neon"],["zoom",99],["displayZone","../etc/passwd"],["displayZone","Invalid/Zone_Name"],["band.fields",["../secret"]],["search.indexWorkers",0],["search.indexWorkers",5],["unknownKey",true],["__proto__","pollute"]]';
  const bad: Array<[string, unknown]> = [['library', badPath], ['confirmedLocations', ['a'.repeat(64)]], ...(JSON.parse(badJson) as Array<[string, unknown]>)];
  for (const [key, value] of bad) assert.equal(validateSettingsChange({ key, value }, logSink).ok, false, `expected rejected ${key}`);
  assert.ok(pathRejects.some((e) => e.sha === hashPath(badPath)));
  assert.equal(JSON.stringify(pathRejects).includes(badPath), false);
  assert.ok(invalidIpcs.length >= bad.length - 1);
  assert.equal(
    verifyIpcSender({ sender: { id: 1 }, senderFrame: { url: `${APP_ORIGIN}/index.html`, parent: {} } }, new Map([[1, 'main']]), IPC_CHANNELS.SETTINGS_SET).ok,
    false,
  );
});

test('REQ-UI-228 Appearance setting updates nativeTheme.themeSource to system, light, or dark', () => {
  const theme = { themeSource: 'system' as 'system' | 'light' | 'dark' };
  for (const next of ['dark', 'light', 'system'] as const) {
    wm.applyAppearanceTheme(theme, next);
    assert.equal(theme.themeSource, next);
  }
});

test('REQ-UI-232 zoom commands step through Design Zoom steps 50% to 400% for main window only and never export window', () => {
  const [factors, exportFactors]: [number[], number[]] = [[], []];
  const [mainWc, exportWc] = [
    { on: noop, setWindowOpenHandler: noop, setZoomFactor: (f: number) => factors.push(f) },
    { on: noop, setWindowOpenHandler: noop, setZoomFactor: (f: number) => exportFactors.push(f) },
  ];
  let cur: ZoomStep = 100;
  const walkedUp: number[] = [cur];
  for (let i = 0; i < 8; i += 1) {
    cur = wm.stepWindowZoom(cur, 'in', 'main', mainWc);
    walkedUp.push(cur);
  }
  assert.deepEqual(walkedUp, [100, 110, 125, 150, 175, 200, 250, 300, 400]);
  assert.deepEqual(
    [wm.stepWindowZoom(400, 'in', 'main', mainWc), wm.stepWindowZoom(400, 'actual', 'main', mainWc), wm.stepWindowZoom(50, 'out', 'main', mainWc)],
    [400, 100, 50],
  );
  assert.ok(factors.includes(4));
  assert.deepEqual([wm.stepWindowZoom(100, 'in', 'export', exportWc), exportFactors], [100, []]);
});
