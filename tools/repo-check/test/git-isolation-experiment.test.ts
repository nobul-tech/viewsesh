// Experiments for #300 and #301 extend the proposed REQ-BLD-215 and REQ-BLD-216.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { snapshot } from './isolation-study/compare.ts';

const driver = fileURLToPath(new URL('./isolation-study/driver.ts', import.meta.url));

test('Experiment #300 #301 compare Git state and attributed writes across object formats', { timeout: 300_000 }, (t) => {
  const temp = realpathSync(tmpdir());
  for (let dir = temp; ; dir = dirname(dir)) {
    assert(!existsSync(join(dir, '.git')), 'Choose a temporary directory outside any checkout');
    if (dirname(dir) === dir) break;
  }
  const observed = [];
  const expected = [];
  for (const format of ['sha1', 'sha256']) {
    const cwd = mkdtempSync(join(temp, 'git-isolation-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 5 }));
    const home = join(cwd, 'home');
    mkdirSync(home);
    // Only pass the OS variables needed by Git. Strip NODE_TEST_CONTEXT, GIT_* and XDG_*.
    const env = {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      ComSpec: process.env.ComSpec,
      HOME: home,
      USERPROFILE: home,
      APPDATA: join(home, 'AppData', 'Roaming'),
      LOCALAPPDATA: join(home, 'AppData', 'Local'),
      TEMP: cwd,
      TMP: cwd,
      TMPDIR: cwd,
    };
    const child = spawnSync(process.execPath, [driver, format], { cwd, env, encoding: 'utf8', timeout: 140_000 });
    assert.equal(child.status, 0, child.error?.message ?? child.stderr);
    const lines = child.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 16, format);
    for (const line of lines) {
      const { name, expected: want, actual } = JSON.parse(line);
      t.diagnostic(format + ' ' + JSON.stringify({ name, violation: want.attributed, ...actual }));
      assert.ok(actual.watcher === null || typeof actual.watcher === 'boolean', name);
      assert.equal(typeof actual.metadata, 'boolean', name);
      const { porcelain, entries, contents, attributed } = actual;
      observed.push({ format, name, porcelain, entries, contents, attributed, metadata: want.metadata === undefined ? undefined : actual.metadata });
      expected.push({ format, name, metadata: undefined, ...want });
    }
  }
  const missing = !existsSync(new URL('./isolation-study/compare.ts', import.meta.url));
  assert.deepEqual(observed, expected, missing ? 'compare.ts is absent. The clean baseline missed the seeded changes.' : 'Unexpected observation');
});

// REQ-HRN-071 and REQ-HRN-073 require a diagnostic naming the rejected item, reason and recovery action.
test('Experiment #300 #301 explain how to replace an unsupported fixture link', (t) => {
  const temp = realpathSync(tmpdir());
  for (let dir = temp; ; dir = dirname(dir)) {
    assert(!existsSync(join(dir, '.git')), 'Choose a temporary directory outside any checkout');
    if (dirname(dir) === dir) break;
  }
  const root = mkdtempSync(join(temp, 'git-isolation-link-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const target = join(root, 'target');
  mkdirSync(target);
  symlinkSync(target, join(root, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => snapshot('entries', { root, git: () => assert.fail('Entry enumeration needs no Git commands') }), {
    message: 'Unsupported fixture entry "linked". Links and special files are unsupported. Regenerate the fixture using only regular files and directories.',
  });
});

for (const scenario of ['matching directory', 'different directory', 'linked .git'] as const) {
  test('Experiment #300 private Git directory check for ' + scenario, async (t) => {
    const temp = realpathSync(tmpdir());
    for (let dir = temp; ; dir = dirname(dir)) {
      assert(!existsSync(join(dir, '.git')), 'Choose a temporary directory outside any checkout');
      if (dirname(dir) === dir) break;
    }
    const base = mkdtempSync(join(temp, 'git-isolation-private-'));
    t.after(() => rmSync(base, { recursive: true, force: true, maxRetries: 5 }));
    const root = join(base, 'fixture');
    const expected = join(root, '.git');
    const other = join(base, 'other');
    mkdirSync(root);
    mkdirSync(other);
    if (scenario === 'linked .git') symlinkSync(other, expected, process.platform === 'win32' ? 'junction' : 'dir');
    else mkdirSync(expected);

    const { assertPrivateGitDirectory } = await import(new URL('./isolation-study/benchmark.ts', import.meta.url).href);
    assert.equal(typeof assertPrivateGitDirectory, 'function', 'Missing private Git directory check');
    if (scenario === 'matching directory') {
      assert.doesNotThrow(() => assertPrivateGitDirectory(root, realpathSync.native(expected)));
    } else {
      assert.throws(() => assertPrivateGitDirectory(root, other), {
        message:
          'Invalid fixture Git directory .git. Expected a private directory matching Git’s reported path. Regenerate the fixture in a fresh temporary directory.',
      });
    }
  });
}
