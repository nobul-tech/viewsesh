// Throwaway spike 4647-2-drop (mission 7141-65; never merged).
// Question (RFC-0001, "Unresolved questions"): does
// webUtils.getPathForFile return a dropped directory's path?
// Drives Chromium drops through CDP Input.dispatchDragEvent on the
// Electron window, plus setInputFiles on a webkitdirectory input and a
// File built in the page, and prints one DROP-RESULT line per case.
import { test, expect, _electron as electron } from '@playwright/test';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.DROP_FIXTURES || os.tmpdir();
mkdirSync(base, { recursive: true });
const fix = realpathSync(mkdtempSync(path.join(base, 'vs-drop-')));
const UNICODE_NAME = 'Spaced dir ñé 日本 Ω';

function mk(rel, content) {
  const p = path.join(fix, rel);
  if (content === undefined) {
    mkdirSync(p, { recursive: true });
  } else {
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  return p;
}

// Synthetic fixtures only.
mk('dir/a.txt', 'a');
mk('dir/sub/b.txt', 'b');
mk('nested/l1/l2/l3/c.txt', 'c');
mk('empty');
mk(path.join(UNICODE_NAME, 'd.txt'), 'd');
mk('file.txt', 'f');
mk('two1/e.txt', 'e');
mk('two2/g.txt', 'g');
const unreadable = process.platform === 'win32' ? null : mk('unreadable');

function rel(v) {
  const s = JSON.stringify(v);
  const fwd = fix.split(path.sep).join('/');
  return JSON.parse(
    s
      .split(JSON.stringify(fix).slice(1, -1))
      .join('$FIX')
      .split(fwd)
      .join('$FIX'),
  );
}

const cases = [
  { name: 'directory', files: [path.join(fix, 'dir')], dirs: [true] },
  { name: 'nested-directory', files: [path.join(fix, 'nested')], dirs: [true] },
  {
    name: 'inner-directory',
    files: [path.join(fix, 'nested', 'l1', 'l2')],
    dirs: [true],
  },
  { name: 'empty-directory', files: [path.join(fix, 'empty')], dirs: [true] },
  {
    name: 'unicode-spaces-directory',
    files: [path.join(fix, UNICODE_NAME)],
    dirs: [true],
  },
  { name: 'single-file', files: [path.join(fix, 'file.txt')], dirs: [false] },
  {
    name: 'two-directories',
    files: [path.join(fix, 'two1'), path.join(fix, 'two2')],
    dirs: [true, true],
  },
  { name: 'missing-path', files: [path.join(fix, 'missing')], dirs: [null] },
];
if (unreadable) {
  cases.push({ name: 'unreadable-directory', files: [unreadable], dirs: [true] });
}

test('4647-2-drop getPathForFile on dropped directories', async () => {
  test.setTimeout(120_000);
  if (unreadable) chmodSync(unreadable, 0o000);
  const app = await electron.launch({
    args: [path.join(here, 'main.cjs')],
    chromiumSandbox: true,
  });
  const out = { platform: `${process.platform}-${process.arch}`, cases: [] };
  const errors = [];
  try {
    const win = await app.firstWindow();
    await expect(win).toHaveTitle('drop-spike');
    out.versions = await app.evaluate(() => ({
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    }));
    out.webPreferences = await app.evaluate(({ BrowserWindow }) => {
      const p = BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();
      return {
        sandbox: p.sandbox,
        contextIsolation: p.contextIsolation,
        nodeIntegration: p.nodeIntegration,
      };
    });
    out.rendererMetrics = await app.evaluate(({ app: a }) =>
      a
        .getAppMetrics()
        .filter((m) => m.type === 'Tab')
        .map((m) => ({ type: m.type, sandboxed: m.sandboxed })),
    );
    const cdp = await app.context().newCDPSession(win);

    for (const c of cases) {
      const before = await win.evaluate(() => window.__results.length);
      const mainBefore = await app.evaluate(() => globalThis.__dropLog.length);
      const rec = { case: c.name, sent: c.files, expectDir: c.dirs };
      try {
        const data = { items: [], files: c.files, dragOperationsMask: 1 };
        for (const type of ['dragEnter', 'dragOver', 'drop']) {
          await cdp.send('Input.dispatchDragEvent', { type, x: 200, y: 200, data });
        }
        await expect
          .poll(() => win.evaluate(() => window.__results.length), { timeout: 5000 })
          .toBeGreaterThan(before);
        await expect
          .poll(() => app.evaluate(() => globalThis.__dropLog.length), {
            timeout: 5000,
          })
          .toBeGreaterThanOrEqual(mainBefore + 2);
        rec.page = await win.evaluate((i) => window.__results[i], before);
        rec.main = await app.evaluate(
          (_e, i) => globalThis.__dropLog.slice(i),
          mainBefore,
        );
        rec.match = c.files.map((f, i) => {
          const b = rec.page.bridge[i];
          return b ? b.path === f : false;
        });
      } catch (e) {
        rec.error = String((e && e.message) || e).split('\n')[0];
        if (c.name !== 'missing-path') errors.push(`${c.name}: ${rec.error}`);
      }
      out.cases.push(rec);
      console.log(`DROP-RESULT ${JSON.stringify(rel(rec))}`);
    }

    // A File built in the page: REQ-SEC-015 expects an empty path.
    {
      const mainBefore = await app.evaluate(() => globalThis.__dropLog.length);
      const bridge = await win.evaluate(() => window.__newFile());
      const rec = { case: 'new-file-in-page', bridge };
      await expect
        .poll(() => app.evaluate(() => globalThis.__dropLog.length), { timeout: 5000 })
        .toBeGreaterThan(mainBefore);
      rec.main = await app.evaluate((_e, i) => globalThis.__dropLog.slice(i), mainBefore);
      out.cases.push(rec);
      console.log(`DROP-RESULT ${JSON.stringify(rel(rec))}`);
    }

    // For comparison: setInputFiles on the webkitdirectory input.
    {
      const before = await win.evaluate(() => window.__results.length);
      await win.locator('#dir').setInputFiles(path.join(fix, 'dir'));
      await expect
        .poll(() => win.evaluate(() => window.__results.length), { timeout: 5000 })
        .toBeGreaterThan(before);
      const rec = {
        case: 'setInputFiles-webkitdirectory',
        sent: [path.join(fix, 'dir')],
        page: await win.evaluate((i) => window.__results[i], before),
      };
      out.cases.push(rec);
      console.log(`DROP-RESULT ${JSON.stringify(rel(rec))}`);
    }
  } finally {
    if (unreadable) chmodSync(unreadable, 0o755);
    await app.close();
  }
  console.log(
    `DROP-ENV ${JSON.stringify({
      platform: out.platform,
      versions: out.versions,
      webPreferences: out.webPreferences,
      rendererMetrics: out.rendererMetrics,
    })}`,
  );
  if (process.env.DROP_OUT) {
    writeFileSync(process.env.DROP_OUT, `${JSON.stringify(rel(out), null, 2)}\n`);
  }
  expect(errors).toEqual([]);
});
