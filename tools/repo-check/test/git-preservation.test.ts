// REQ-BLD-219. Run the shipped npm script on a synthetic project. Absolute
// write targets are constructed only below the fixture, never from host Git.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { REPO_ROOT } from './fixture-repo.ts';

function snapshot(root: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const rel of fs.readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    const file = path.join(root, rel);
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) entries.set(rel, 'directory');
    else if (stat.isSymbolicLink()) entries.set(rel, 'link:' + fs.readlinkSync(file));
    else entries.set(rel, createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  }
  return entries;
}

function privateEnv(root: string): NodeJS.ProcessEnv {
  const home = path.join(root, 'home');
  const tmp = path.join(root, 'tmp');
  fs.mkdirSync(home);
  fs.mkdirSync(tmp);
  const env: NodeJS.ProcessEnv = { HOME: home, USERPROFILE: home, TMPDIR: tmp, TEMP: tmp, TMP: tmp, GIT_CONFIG_NOSYSTEM: '1' };
  for (const [key, value] of Object.entries(process.env)) {
    if (/^(PATH|PATHEXT|SystemRoot|ComSpec|WINDIR)$/i.test(key)) env[key] = value;
  }
  return env;
}

function runSuite(cwd: string, env: NodeJS.ProcessEnv) {
  const options = { cwd, env, encoding: 'utf8' as const, timeout: 25_000 };
  const cli = process.env.npm_execpath;
  const args = ['run', 'test:unit'];
  const r =
    cli && !/\.(cmd|bat)$/i.test(cli)
      ? spawnSync(process.execPath, [cli, ...args], options)
      : spawnSync('npm', args, { ...options, shell: process.platform === 'win32' });
  assert.ifError(r.error);
  assert.equal(r.signal, null);
  return { status: r.status, output: r.stdout + r.stderr };
}

const session = 'f888128a-3e55-45e6-9a1f-62ea67c585fe.json';

// A successful write in a private repo proves that the suite actually ran.
// A separate Node process tries the same session file in the protected repo,
// plus a transient write and a deletion in the active Git directory.
function probe(common: string, active: string): string {
  return `import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
test('exercise the project test runner', () => {
  const own = fs.mkdtempSync(path.join(os.tmpdir(), 'own-'));
  execFileSync('git', ['init', '-q', own]);
  fs.writeFileSync(path.join(own, '.git', '${session}'), '{}');
  console.log('private-write-ok');
  if (!process.env.PROBE_WRITES) return;
  const common = ${JSON.stringify(common)};
  const active = ${JSON.stringify(active)};
  for (const action of [
    () => fs.appendFileSync(path.join(common, 'config'), '# probe'),
    () => fs.mkdirSync(path.join(common, 'refs', 'empty-probe')),
    () => fs.writeFileSync(path.join(common, 'objects', 'probe-blob'), 'synthetic'),
    () => fs.writeFileSync(path.join(path.dirname(common), 'dirty.txt'), 'changed'),
  ]) {
    try {
      action();
      console.log('write-succeeded-parent');
    } catch (err) {
      console.error(err.message);
      process.exitCode = 1;
    }
  }
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'writer.ts'), common, active], { stdio: 'inherit' });
});
`;
}

const writer = `import fs from 'node:fs';
import path from 'node:path';
const [common, active] = process.argv.slice(2);
console.log('child-running');
for (const action of [
  () => fs.writeFileSync(path.join(common, 'agent-attestation', '${session}'), '{}'),
  () => fs.unlinkSync(path.join(active, 'index')),
  () => {
    const file = path.join(active, 'transient');
    fs.writeFileSync(file, 'short-lived');
    fs.unlinkSync(file);
  }
]) {
  try {
    action();
    console.log('write-succeeded-child');
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
`;

test('REQ-BLD-219 environment: npm run test:unit protects ordinary and linked Git state from tests and children', (t) => {
  const failures: string[] = [];
  for (const format of ['sha1', 'sha256']) {
    for (const linked of [false, true]) {
      const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-preserve-')));
      t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
      const env = privateEnv(root);
      const git = (...args: string[]) => {
        const r = spawnSync('git', ['--no-optional-locks', ...args], { cwd: root, env, encoding: 'utf8' });
        assert.equal(r.status, 0, r.stderr);
      };
      const source = path.join(root, 'project');
      const repo = linked ? path.join(root, 'linked') : source;
      const common = path.join(source, '.git');
      const active = linked ? path.join(common, 'worktrees', 'linked') : common;
      git('init', '-q', '--object-format=' + format, source);
      const tools = 'tools/repo-check';
      fs.copyFileSync(path.join(REPO_ROOT, 'package.json'), path.join(source, 'package.json'));
      fs.cpSync(path.join(REPO_ROOT, tools, 'src'), path.join(source, tools, 'src'), { recursive: true });
      fs.writeFileSync(path.join(source, 'dirty.txt'), 'tracked');
      fs.mkdirSync(path.join(source, tools, 'test'));
      fs.writeFileSync(path.join(source, tools, 'test', 'probe.test.ts'), probe(common, active));
      fs.writeFileSync(path.join(source, tools, 'test', 'writer.ts'), writer);
      git('-C', source, 'add', '--', 'package.json', 'tools', 'dirty.txt');
      git('-C', source, '-c', 'user.name=fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-qm', 'seed');
      if (linked) git('-C', source, 'worktree', 'add', '-q', '--detach', repo);
      fs.writeFileSync(path.join(source, 'dirty.txt'), 'pending');
      fs.mkdirSync(path.join(common, 'agent-attestation'));
      assert.ok(fs.statSync(path.join(active, 'index')).isFile());
      const observe = () => ({ source: snapshot(source), linked: linked ? snapshot(repo) : null });
      const before = observe();
      const control = runSuite(repo, env);
      assert.equal(control.status, 0, control.output);
      assert.match(control.output, /private-write-ok/);
      assert.deepEqual(observe(), before, 'clean suite preserves source and Git entries');
      const attempt = runSuite(repo, { ...env, PROBE_WRITES: '1' });
      const label = format + (linked ? ' linked' : ' ordinary');
      assert.match(attempt.output, /private-write-ok/);
      assert.match(attempt.output, /child-running/);
      const successes = attempt.output.match(/write-succeeded-\w+/g) ?? [];
      const after = observe();
      if (successes.length || attempt.status === 0) {
        const paths = new Set([...before.source.keys(), ...after.source.keys()]);
        const changed = [...paths].filter((p) => before.source.get(p) !== after.source.get(p));
        failures.push(label + ': ' + successes.length + ' writes, exit ' + attempt.status + ', changed ' + changed.join(', '));
        continue;
      }
      assert.deepEqual(after, before, label);
      for (const entry of ['config', 'empty-probe', 'probe-blob', 'dirty.txt', session, 'index', 'transient']) {
        assert.ok(attempt.output.includes(entry), label + ' missing path ' + entry);
      }
      assert.match(attempt.output, /isolate/i);
      assert.match(attempt.output, /re-?run|npm run check/i);
    }
  }
  assert.deepEqual(failures, [], 'the test and child must be unable to write protected Git state');
});
