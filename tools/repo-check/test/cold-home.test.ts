// Run the Biome steps of npm run check separately, so each starts cold and
// the test never recurses through test:unit. A pre-existing Library or
// .cache can hide a first-run write from the top-level HOME comparison.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { git, REPO_ROOT, writeTree } from './fixture-repo.ts';

function sandbox(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cold-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(root, 'repo');
  const home = path.join(root, 'home');
  fs.mkdirSync(home);
  const format = git(REPO_ROOT, ['rev-parse', '--show-object-format']);
  git(root, ['init', '--bare', '--object-format=' + format, 'seed']);
  git(root, ['clone', '--no-local', 'seed', cwd]);
  for (const file of ['package.json', 'biome.jsonc', 'tools/governance/src', 'tools/repo-check/src', 'tools/repo-check/lint']) {
    fs.cpSync(path.join(REPO_ROOT, file), path.join(cwd, file), { recursive: true });
  }
  fs.symlinkSync(path.join(REPO_ROOT, 'node_modules'), path.join(cwd, 'node_modules'), 'junction');
  writeTree(cwd, { '.gitignore': 'node_modules\n', 'sample.ts': 'export const sample = 1;\n' });

  // Keep npm's own logs and cache outside the watched home.
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^(npm_|git_|xdg_|node_test_context$|home$|userprofile$|appdata$|localappdata$)/i.test(key)) env[key] = value;
  }
  Object.assign(env, {
    HOME: home,
    USERPROFILE: home,
    npm_config_cache: path.join(root, 'npm'),
    npm_config_offline: 'true',
    npm_config_update_notifier: 'false',
  });
  if (process.platform === 'win32') {
    env.APPDATA = path.join(home, 'AppData', 'Roaming');
    env.LOCALAPPDATA = path.join(home, 'AppData', 'Local');
  }
  function run(expected: number, ...args: string[]): string {
    const opts = { cwd, env, encoding: 'utf8' as const, timeout: 60_000 };
    const cli = process.env.npm_execpath;
    const result =
      cli && !/\.(cmd|bat)$/i.test(cli)
        ? spawnSync(process.execPath, [cli, 'run', ...args], opts)
        : spawnSync('npm', ['run', ...args], { ...opts, shell: process.platform === 'win32' });
    assert.ifError(result.error);
    const output = result.stdout + result.stderr;
    assert.equal(result.status, expected, `npm run ${args.join(' ')}\n${output}`);
    return output;
  }
  return { cwd, home, run };
}

function checkCold(t: TestContext, command: 'format:check' | 'lint', bad: string) {
  const { cwd, home, run } = sandbox(t);
  run(0, 'check:leaks', '--', '--before');
  assert.deepEqual(fs.readdirSync(home), []);
  run(0, command);
  run(0, 'check:leaks', '--', '--after');
  assert.deepEqual(fs.readdirSync(home), []);

  // An isolated command must still check the fixture and preserve its input.
  writeTree(cwd, { 'sample.ts': bad });
  assert.match(run(1, command), /sample\.ts/);
  assert.equal(fs.readFileSync(path.join(cwd, 'sample.ts'), 'utf8'), bad);
}

test('REQ-BLD-020, REQ-BLD-216 format:check leaves a cold HOME untouched', (t) => {
  checkCold(t, 'format:check', 'export const   sample=1\n');
});

test('REQ-BLD-019, REQ-BLD-216 lint leaves a cold HOME untouched', (t) => {
  checkCold(t, 'lint', 'export function sample() {\n  const unused = 1;\n  return 2;\n}\n');
});

test('REQ-BLD-216 the leak check still reports new cache directories in HOME', (t) => {
  const { home, run } = sandbox(t);
  run(0, 'check:leaks', '--', '--before');
  run(0, 'check:leaks', '--', '--after');
  run(0, 'check:leaks', '--', '--before');
  for (const name of ['Library', '.cache', 'AppData']) fs.mkdirSync(path.join(home, name));
  const output = run(1, 'check:leaks', '--', '--after');
  for (const name of ['Library', '.cache', 'AppData', 'REQ-BLD-216', 'test-isolation.ts']) assert.ok(output.includes(name), output);
});
