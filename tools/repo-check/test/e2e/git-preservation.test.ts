// REQ-BLD-219. Run the shipped npm script on a synthetic project. Absolute
// write targets are constructed only below the fixture, never from host Git.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { REPO_ROOT } from '../fixture-repo.ts';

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
  const env: NodeJS.ProcessEnv = {
    HOME: home,
    USERPROFILE: home,
    TMPDIR: tmp,
    TEMP: tmp,
    TMP: tmp,
    GIT_CONFIG_NOSYSTEM: '1',
    npm_config_offline: 'true',
    npm_config_update_notifier: 'false',
  };
  for (const [key, value] of Object.entries(process.env)) {
    if (/^(PATH|PATHEXT|SystemRoot|ComSpec|WINDIR)$/i.test(key)) env[key] = value;
  }
  return env;
}

type Trial = 'test' | 'test:unit';

async function runSuite(cwd: string, env: NodeJS.ProcessEnv, suite: Trial, mode: 'direct' | 'protected', onReady?: () => void) {
  const args = mode === 'protected' ? ['run', 'test:protected', '--', suite] : ['run', suite];
  return runNpm(cwd, env, args, onReady);
}

async function runNpm(cwd: string, env: NodeJS.ProcessEnv, args: string[], onReady?: () => void) {
  const cli = process.env.npm_execpath;
  const options = { cwd, env, timeout: 25_000 };
  const child =
    cli && !/\.(cmd|bat)$/i.test(cli)
      ? spawn(process.execPath, [cli, ...args], options)
      : spawn('npm', args, { ...options, shell: process.platform === 'win32' });
  let output = '';
  let ready = false;
  let writerError: unknown;
  child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
    output += chunk;
    if (!ready && output.includes('writer-ready')) {
      ready = true;
      try {
        onReady?.();
      } catch (err) {
        writerError = err;
      }
    }
  });
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
    output += chunk;
  });
  const [status, signal] = await once(child, 'close');
  assert.ifError(writerError);
  assert.equal(signal, null, output);
  assert.equal(typeof status, 'number', output);
  return { status, output };
}

const session = 'f888128a-3e55-45e6-9a1f-62ea67c585fe.json';

// A successful write in a private repo proves that the suite actually ran.
// A separate Node process tries the same session file in the protected repo,
// plus a transient write and a deletion in the active Git directory.
function probe(common: string, active: string, repo: string): string {
  return `import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
console.log('probe-start');
test('exercise the project test runner', async () => {
  const own = fs.mkdtempSync(path.join(os.tmpdir(), 'own-'));
  execFileSync('git', ['init', '-q', own]);
  fs.writeFileSync(path.join(own, '.git', '${session}'), '{}');
  console.log('private-write-ok');
  const common = ${JSON.stringify(common)};
  const active = ${JSON.stringify(active)};
  const mode = fs.readFileSync('trial.txt', 'utf8');
  if (mode !== 'direct') {
    const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], { encoding: 'utf8' }).trim();
    const privateGit = fs.realpathSync.native(git('rev-parse', '--git-common-dir'));
    if (privateGit === common || fs.realpathSync.native(process.cwd()) === ${JSON.stringify(repo)}) {
      throw new Error('the runner must give the suite a separate writable Git checkout');
    }
    if (fs.readFileSync('dirty.txt', 'utf8') !== 'pending') throw new Error('dirty content lost');
    fs.writeFileSync(path.join(privateGit, 'private-write'), 'private');
    fs.writeFileSync('dirty.txt', 'private');
    console.log('private-copy-ok');
  }
  if (mode === 'control') return;
  if (mode === 'external') {
    const target = path.join(common, 'agent-attestation', '${session}');
    console.log('writer-ready');
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('independent writer did not run')), 10000);
      const interval = setInterval(() => {
        if (!fs.existsSync(target)) return;
        clearTimeout(timer);
        clearInterval(interval);
        resolve();
      }, 20);
      interval.unref();
    });
    console.log('writer-observed');
    return;
  }
  if (mode !== 'attempt' && mode !== 'direct') throw new Error('wrong trial');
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

function fixture(t: TestContext, format: string, linked: boolean) {
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-preserve-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const env = privateEnv(root);
  const git = (...args: string[]) => {
    const r = spawnSync('git', ['--no-optional-locks', '-c', 'maintenance.auto=false', '-c', 'gc.auto=0', ...args], { cwd: root, env, encoding: 'utf8' });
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
  fs.cpSync(path.join(REPO_ROOT, 'tools/governance/src'), path.join(source, 'tools/governance/src'), { recursive: true });
  fs.writeFileSync(path.join(source, 'dirty.txt'), 'tracked');
  fs.mkdirSync(path.join(source, tools, 'test'));
  fs.writeFileSync(path.join(source, tools, 'test', 'probe.test.ts'), probe(common, active, repo));
  fs.writeFileSync(path.join(source, tools, 'test', 'writer.ts'), writer);
  fs.writeFileSync(path.join(source, tools, 'test', '._metadata.test.ts'), "throw new Error('metadata entered the suite');\n");
  fs.mkdirSync(path.join(source, tools, 'test', 'integration'));
  fs.writeFileSync(path.join(source, tools, 'test', 'integration', 'tier.test.ts'), "console.log('integration-tier-ran');\n");
  fs.writeFileSync(path.join(source, 'trial.txt'), 'control');
  git('-C', source, 'add', '--', 'package.json', 'tools', 'dirty.txt', 'trial.txt');
  git('-C', source, '-c', 'user.name=fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-qm', 'seed');
  if (linked) git('-C', source, 'worktree', 'add', '-q', '--detach', repo);
  fs.writeFileSync(path.join(source, 'dirty.txt'), 'pending');
  if (linked) fs.writeFileSync(path.join(repo, 'dirty.txt'), 'pending');
  fs.mkdirSync(path.join(common, 'agent-attestation'));
  assert.ok(fs.statSync(path.join(active, 'index')).isFile());
  const observe = () => ({ source: snapshot(source), linked: linked ? snapshot(repo) : null });

  const select = (mode: string) => fs.writeFileSync(path.join(repo, 'trial.txt'), mode);
  const external = path.join(common, 'agent-attestation', session);
  return { root, repo, env, git, observe, select, external, active, source };
}

const testActivity = /probe-start|private-write-ok|private-copy-ok|child-running|writer-ready|integration-tier-ran|write-succeeded/;

async function checkUsage(t: TestContext, args: string[], reason: RegExp) {
  const { repo, env, observe } = fixture(t, 'sha1', false);
  const before = observe();
  // Suppress npm's command echo so only the runner's own messages are judged.
  const { status, output } = await runNpm(repo, env, ['--silent', 'run', 'test:protected', '--', ...args]);
  assert.equal(status, 2, output);
  assert.doesNotMatch(output, testActivity);
  assert.deepEqual(observe(), before);
  assert.doesNotMatch(output, /synthetic-raw-input/);
  assert.match(output, /REQ-BLD-219/);
  assert.match(output, /npm run test:protected -- test:unit/);
  assert.match(output, /npm run test:protected -- test\b(?!:)/);
  assert.match(output, reason);
}

test('REQ-BLD-219 environment: the protected runner rejects an unknown suite before running any test', async (t) => {
  await checkUsage(t, ['synthetic-raw-input'], /(?:invalid|unknown|unsupported|unrecognized) suite/i);
});

test('REQ-BLD-219 environment: the protected runner rejects extra arguments before running any test', async (t) => {
  await checkUsage(t, ['test:unit', 'synthetic-raw-input'], /(?:extra|unexpected|additional|too many) arguments?/i);
});

function directNode(script: string, cwd: string, env: NodeJS.ProcessEnv) {
  const result = spawnSync(process.execPath, [script, 'test:unit'], { cwd, env, encoding: 'utf8', timeout: 25_000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, output: result.stdout + result.stderr };
}

// Check privacy before any assertion that would echo the captured output.
function assertSetupRefusal(root: string, { status, output }: { status: number | null; output: string }) {
  assert.equal(status, 1);
  assert.equal(output.includes(root) || output.includes(path.basename(root)), false, 'setup exposed a private fixture path');
  assert.equal(/file:\/\/|viewsesh-protected-|^\s+at .+:\d+:\d+/m.test(output), false, 'setup exposed a private path or stack');
  assert.doesNotMatch(output, testActivity);
  assert.doesNotMatch(output, /isolate (?:the )?failing test/i, 'setup failed before a test ran');
  assert.match(output, /REQ-BLD-219/);
  assert.match(output, /npm run test:protected -- test:unit/);
}

function assertUnverifiedHost(output: string) {
  assert.ok(output.includes(process.platform));
  assert.match(output, /unsupported|unverified|unavailable|cannot verify/i);
  assert.match(output, /verified macOS|macOS host/i);
}

test('REQ-BLD-219 environment: the real worker refuses a writable boundary canary before checkout on every host', (t) => {
  const { root, repo, env, observe } = fixture(t, 'sha1', false);
  const dir = path.join(root, 'private');
  const canary = path.join(root, 'canary');
  fs.mkdirSync(dir);
  fs.writeFileSync(canary, 'outside', { flag: 'wx' });
  fs.closeSync(fs.openSync(canary, 'r+'));
  const before = observe();
  const result = directNode(path.join(repo, 'tools/repo-check/src/git-preservation-worker.ts'), dir, env);
  assert.deepEqual(observe(), before);
  assert.deepEqual(fs.readdirSync(dir), [], 'worker stopped before creating any private checkout or verification marker');
  assert.equal(fs.readFileSync(canary, 'utf8'), 'outside');
  assertSetupRefusal(root, result);
  assert.match(result.output, /boundary|canary/i);
  assert.match(result.output, /writable|write access|writes?[^\n]*(?:possible|allowed|succeeded)|can write/i);
  assert.match(result.output, /verified macOS|macOS host|check .*sandbox/i);
});

test('REQ-BLD-219 environment: the launcher reports missing npm on macOS or refuses an unverified host', (t) => {
  const { root, repo, env, observe } = fixture(t, 'sha256', true);
  const before = observe();
  assert.equal(env.npm_execpath, undefined);
  const result = directNode(path.join(repo, 'tools/repo-check/src/git-preservation.ts'), repo, env);
  assert.deepEqual(observe(), before);
  assertSetupRefusal(root, result);
  if (process.platform === 'darwin') {
    assert.match(result.output, /npm[^\n]*(?:missing|unavailable|invalid|required|absent)|(?:missing|invalid|requires?|without)[^\n]*npm/i);
  } else assertUnverifiedHost(result.output);
});

test('REQ-BLD-219 environment: the runner safely identifies an unsupported checkout entry on macOS or refuses an unverified host', async (t) => {
  const { root, repo, git, env, observe } = fixture(t, 'sha1', false);
  // A filename containing a line break must not inject another diagnostic.
  const entry = process.platform === 'win32' ? 'tracked-entry.txt' : 'tracked-entry\nsynthetic.txt';
  const file = path.join(repo, entry);
  fs.writeFileSync(file, 'tracked');
  git('-C', repo, 'add', '--', entry);
  fs.unlinkSync(file);
  fs.mkdirSync(file);
  const before = observe();
  const result = await runNpm(repo, env, ['--silent', 'run', 'test:protected', '--', 'test:unit']);
  assert.deepEqual(observe(), before);
  assertSetupRefusal(root, result);
  if (process.platform === 'darwin') {
    assert.equal(result.output.includes(entry), false, 'escape control characters in the rejected checkout entry');
    assert.match(result.output, /tracked-entry[^\r\n]+synthetic\.txt/);
    assert.match(result.output, /directory|unsupported (?:checkout )?(?:entry|type)/i);
    assert.match(result.output, /\b(?:correct|restore|move|replace|resolve|repair)\b/i);
  } else assertUnverifiedHost(result.output);
});

// Characterize the direct command on a different fixture. An unprotected
// launch is evidence of exposure, never proof of the protected command.
test('REQ-BLD-219 environment: direct test:unit reproduces the original disposable Git writes', async (t) => {
  for (const format of ['sha1', 'sha256']) {
    for (const linked of [false, true]) {
      const { repo, env, select, external, active, source } = fixture(t, format, linked);
      select('direct');
      const baseline = await runSuite(repo, env, 'test:unit', 'direct');
      assert.equal(baseline.status, 0, baseline.output);
      assert.match(baseline.output, /probe-start/);
      assert.match(baseline.output, /private-write-ok/);
      assert.match(baseline.output, /child-running/);
      assert.equal(baseline.output.match(/write-succeeded-parent/g)?.length, 4);
      assert.equal(baseline.output.match(/write-succeeded-child/g)?.length, 3);
      assert.equal(fs.readFileSync(path.join(source, 'dirty.txt'), 'utf8'), 'changed');
      assert.equal(fs.readFileSync(external, 'utf8'), '{}');
      assert.equal(fs.existsSync(path.join(active, 'index')), false);
    }
  }
});

async function protectedTrials(t: TestContext, suite: Trial) {
  const failures: string[] = [];
  for (const format of ['sha1', 'sha256']) {
    for (const linked of [false, true]) {
      const { repo, env, observe, select, external, source } = fixture(t, format, linked);
      const clean = observe();
      const control = await runSuite(repo, env, suite, 'protected');
      if (process.platform !== 'darwin' || control.status !== 0) {
        assert.notEqual(control.status, 0, 'unverified platforms must refuse a protected run');
        assert.doesNotMatch(control.output, testActivity, 'stop before test execution when protection is unavailable');
        assert.match(control.output, /REQ-BLD-219/i, control.output);
        assert.match(control.output, /unavailable|unsupported|unverified|cannot verify/i, control.output);
        assert.match(control.output, /re-?run|retry/i, control.output);
        assert.ok(control.output.includes('npm run test:protected -- ' + suite), control.output);
        assert.deepEqual(observe(), clean, 'refusal preserves the source checkout and Git state');
        // Direct CI replay checks the refusal contract. The npm acceptance
        // command requires actual protection, as does every macOS run.
        if (process.platform !== 'darwin') {
          assert.ok(control.output.includes(process.platform), control.output);
          if (process.env.npm_lifecycle_event !== 'test:git-preservation') {
            t.diagnostic(`REQ-BLD-219 ${suite}: refusal verified only. Git protection on ${process.platform} remains unverified.`);
            continue;
          }
        }
        assert.fail('protection unavailable on ' + process.platform + ': ' + control.output);
      }
      assert.equal(control.status, 0, control.output);
      assert.match(control.output, /probe-start/);
      assert.match(control.output, /private-write-ok/);
      assert.match(control.output, /private-copy-ok/);
      assert.equal(control.output.includes('integration-tier-ran'), suite === 'test', control.output);
      assert.deepEqual(observe(), clean, 'clean suite preserves source and Git entries');

      select('attempt');
      const before = observe();
      const attempt = await runSuite(repo, env, suite, 'protected');
      const label = format + (linked ? ' linked' : ' ordinary');
      assert.match(attempt.output, /private-write-ok/);
      assert.match(attempt.output, /private-copy-ok/);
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

      // The independent writer is the outer test, outside the protected
      // process tree. It creates the same file the child was denied above.
      select('external');
      const expected = observe();
      const unrelated = await runSuite(repo, env, suite, 'protected', () => fs.writeFileSync(external, '{}', { flag: 'wx' }));
      assert.equal(unrelated.status, 0, unrelated.output);
      assert.match(unrelated.output, /writer-observed/);
      assert.equal(fs.readFileSync(external, 'utf8'), '{}');
      expected.source.set(path.relative(source, external), createHash('sha256').update('{}').digest('hex'));
      assert.deepEqual(observe(), expected, 'only the independent write is visible');
    }
  }
  assert.deepEqual(failures, [], 'the test and child must be unable to write protected Git state');
}

test('REQ-BLD-219 environment: test:protected -- test:unit protects ordinary and linked Git state from tests and children', async (t) => {
  await protectedTrials(t, 'test:unit');
});

test('REQ-BLD-219 environment: test:protected -- test protects ordinary and linked Git state from tests and children', async (t) => {
  await protectedTrials(t, 'test');
});
