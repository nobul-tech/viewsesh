// Tests for the local Mac check (RFC-0008, REQ-BLD-240 and REQ-BLD-241;
// D1062-009, D717a-017, D40ff-008): `npm run ci:local-mac-check` clones `main`
// anonymously into a new temporary directory, runs the bootstrap, the unit
// tests and the git-preservation tests there with a temporary HOME and an
// allow-listed environment, and keeps one log file and one status file;
// `--print-launchd` prints the LaunchAgent that runs it daily and installs
// nothing.
//
// The module under test loads through a dynamic import inside each test, so a
// missing or broken module shows as an assertion failure. The runs clone a
// throwaway bare repository and run injected `node -e` steps that record what
// they see, so no test reaches the network or runs the real npm scripts.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { commitAll, commitFiles, git, newBranch, REPO_ROOT, tempDir, writeFiles } from './git-fixture.ts';

type Env = Record<string, string | undefined>;

/** One step of the check: a command and its arguments, started without a shell in the clone. */
interface Step {
  name: string;
  command: string;
  args: string[];
}

interface StepResult {
  name: string;
  exitCode: number | null;
  durationMs: number;
}

interface RunResult {
  ok: boolean;
  /** The full commit ID, or null when the clone failed. */
  revision: string | null;
  steps: StepResult[];
  failedStep: string | null;
  logPath: string;
  statusPath: string;
}

interface RunOptions {
  repo: string;
  ref?: string;
  stateDir: string;
  tmpRoot?: string;
  steps?: Step[];
  parentEnv?: Env;
  now?: () => Date;
}

interface LaunchdOptions {
  nodePath: string;
  npmCliPath: string;
  repoRoot: string;
  stateDir: string;
  pathDirs: string[];
  uid: number;
  hour: number;
  minute: number;
}

interface LaunchdRender {
  plist: string;
  installCommand: string;
  removeCommand: string;
}

type SpawnLike = (command: string, args?: readonly string[], options?: object) => unknown;

interface MainDeps {
  parentEnv?: Env;
  steps?: Step[];
  tmpRoot?: string;
  now?: () => Date;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
  spawn?: SpawnLike;
  nodePath?: string;
  npmCliPath?: string;
  repoRoot?: string;
  pathDirs?: string[];
  uid?: number;
}

/** The contract the tests hold `tools/ci/src/local-mac-check.ts` to. */
interface LocalMacCheckModule {
  DEFAULT_REPO: string;
  DEFAULT_STEPS: Step[];
  LAUNCHD_LABEL: string;
  buildChildEnv(parentEnv: Env, dirs: { home: string; tmp: string }, platform?: NodeJS.Platform): Env;
  runLocalMacCheck(options: RunOptions): RunResult | Promise<RunResult>;
  renderLaunchd(options: LaunchdOptions): LaunchdRender;
  main(argv: string[], deps?: MainDeps): number | Promise<number>;
}

const MODULE_URL = new URL('../src/local-mac-check.ts', import.meta.url).href;

/** Loads the module under test; a missing or failing module becomes an assertion failure. */
async function loadModule(): Promise<LocalMacCheckModule> {
  try {
    return (await import(MODULE_URL)) as LocalMacCheckModule;
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    assert.fail(`tools/ci/src/local-mac-check.ts must load and export the local Mac check (REQ-BLD-240, REQ-BLD-241): ${why}`);
  }
}

const LABEL = 'tech.nobul.viewsesh.local-mac-check';
const RERUN = 'npm run ci:local-mac-check';
const SYSTEM_PATH_SUFFIX = ['/usr/bin', '/bin', '/usr/sbin', '/sbin'];

/** Credential-bearing variables placed in the parent environment; none may reach a step. */
const SECRET_NAMES = ['GH_TOKEN', 'GITHUB_TOKEN', 'NPM_TOKEN', 'SSH_AUTH_SOCK', 'AWS_SECRET_ACCESS_KEY', 'MY_API_KEY'];
const secretValue = (name: string): string => `viewseshsynthetic-${name.toLowerCase()}-value`;

/** Variables a step may see: the allow-list of REQ-BLD-240 and the variables the OS adds to every process. */
const ALLOWED_CHILD_KEY = /^(?:PATH|HOME|TMPDIR|TEMP|TMP|USERPROFILE|LANG|LANGUAGE|LC_[A-Z]+|GIT_CONFIG_NOSYSTEM|GIT_TERMINAL_PROMPT)$/i;
const OS_ADDED_KEYS: Record<string, string[]> = {
  // libuv copies these into every Windows child environment.
  win32: ['HOMEDRIVE', 'HOMEPATH', 'LOGONSERVER', 'SYSTEMDRIVE', 'SYSTEMROOT', 'USERDOMAIN', 'USERNAME', 'WINDIR'],
  darwin: ['__CF_USER_TEXT_ENCODING'],
};

/**
 * A step body run with `node -e`: appends the step name to the order file,
 * records its working directory, environment, HOME, TMPDIR, the clone's HEAD
 * and git's credential helpers, then exits with the given code.
 */
const CAPTURE_SCRIPT = [
  "const fs = process.getBuiltinModule('node:fs');",
  "const cp = process.getBuiltinModule('node:child_process');",
  'const [out, order, name, code] = process.argv.slice(1);',
  "fs.appendFileSync(order, name + '\\n');",
  'const real = (p) => { try { return fs.realpathSync.native(p); } catch { return null; } };',
  "const git = (args) => { const r = cp.spawnSync('git', args, { encoding: 'utf8' }); return { status: r.status, stdout: r.stdout ?? '', error: r.error ? r.error.message : null }; };",
  'fs.writeFileSync(out, JSON.stringify({',
  '  name, env: process.env, cwd: real(process.cwd()),',
  "  home: process.env.HOME ?? null, homeReal: real(process.env.HOME ?? ''), homeExists: fs.existsSync(process.env.HOME ?? ''),",
  "  tmpReal: real(process.env.TMPDIR ?? ''),",
  "  helper: git(['config', '--get-all', 'credential.helper']), head: git(['rev-parse', 'HEAD']),",
  '}));',
  'process.exitCode = Number(code);',
].join('\n');

interface GitProbe {
  status: number | null;
  stdout: string;
  error: string | null;
}

interface Capture {
  name: string;
  env: Record<string, string>;
  cwd: string | null;
  home: string | null;
  homeReal: string | null;
  homeExists: boolean;
  tmpReal: string | null;
  helper: GitProbe;
  head: GitProbe;
}

const STEP_NAMES = ['alpha-step', 'beta-step', 'gamma-step'];

/** Three capture steps; `codes[i]` is the exit code of step i. */
function captureSteps(captureDir: string, codes: number[] = [0, 0, 0]): Step[] {
  return STEP_NAMES.map((name, i) => ({
    name,
    command: process.execPath,
    args: ['-e', CAPTURE_SCRIPT, path.join(captureDir, `${name}.json`), path.join(captureDir, 'order.txt'), name, String(codes[i] ?? 0)],
  }));
}

function readCapture(captureDir: string, name: string): Capture {
  const file = path.join(captureDir, `${name}.json`);
  assert.ok(fs.existsSync(file), `step ${name} ran and recorded its view (${file})`);
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Capture;
}

/**
 * A bare repository with `main` and a later branch `other`, whose HEAD names
 * `other`, so a clone that ignores the ref checks out the wrong revision.
 */
function bareFixture(t: TestContext): { bare: string; mainRev: string; otherRev: string } {
  const src = tempDir(t, 'viewsesh-lmc-src-');
  git(src, ['init', '-q']);
  writeFiles(src, { 'README.md': 'local Mac check fixture\n' });
  const mainRev = commitAll(src, 'fixture main');
  newBranch(src, 'other');
  const otherRev = commitFiles(src, { 'other.txt': 'other branch\n' }, 'fixture other');
  const holder = tempDir(t, 'viewsesh-lmc-bare-');
  const bare = path.join(holder, 'fixture.git');
  git(holder, ['clone', '-q', '--bare', src, bare]);
  git(bare, ['symbolic-ref', 'HEAD', 'refs/heads/other']);
  return { bare, mainRev, otherRev };
}

interface Layout {
  base: string;
  tmpRoot: string;
  stateDir: string;
  captureDir: string;
  parentHome: string;
  parentEnv: Env;
}

/**
 * The run's directories under one test directory: an empty temporary root,
 * a state directory that does not exist yet, a capture directory for the
 * steps, and a parent HOME whose git configuration names a credential helper.
 * The parent environment carries credentials, git overrides and an unlisted
 * variable that no step may see.
 */
function layout(t: TestContext): Layout {
  const base = tempDir(t, 'viewsesh-lmc-');
  const tmpRoot = path.join(base, 'tmp');
  const captureDir = path.join(base, 'capture');
  const parentHome = path.join(base, 'parent-home');
  for (const dir of [tmpRoot, captureDir, parentHome]) fs.mkdirSync(dir);
  fs.writeFileSync(path.join(parentHome, '.gitconfig'), '[credential]\n\thelper = store\n');
  const parentEnv: Env = {
    PATH: process.env.PATH ?? '',
    HOME: parentHome,
    LANG: 'en_US.UTF-8',
    VIEWSESH_UNLISTED_SETTING: 'viewseshsynthetic-unlisted',
    GIT_CONFIG_PARAMETERS: "'credential.helper'='store'",
    GIT_DIR: path.join(base, 'not-a-repository'),
  };
  for (const name of SECRET_NAMES) parentEnv[name] = secretValue(name);
  return { base, tmpRoot, stateDir: path.join(base, 'state'), captureDir, parentHome, parentEnv };
}

/** Sorted repository-style relative paths of every entry under `dir` (empty when absent). */
function listTree(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .map((p) => String(p).split(path.sep).join('/'))
    .sort();
}

/** The JSON object in `file`, or null when the file holds something else. */
function parseJson(file: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const realDir = (dir: string): string => fs.realpathSync.native(dir);
const isInside = (child: string | null, parent: string): boolean => child?.startsWith(parent + path.sep) === true;

/** Runs `main` and collects its exit code and output. */
async function runMain(mod: LocalMacCheckModule, argv: string[], deps: MainDeps): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const exitCode = await mod.main(argv, {
    ...deps,
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
  });
  return { exitCode, stdout, stderr };
}

/** Asserts that `text` names the step, the revision, the exit status and the rerun command. */
function assertNamesFailure(text: string, where: string, step: string, revision: string, exitCode: number): void {
  assert.ok(text.includes(step), `${where} names the failing step ${step}:\n${text}`);
  assert.ok(text.includes(revision.slice(0, 12)), `${where} names the revision ${revision}:\n${text}`);
  assert.match(text, new RegExp(`(?:exit|status|code)\\D{0,20}\\b${exitCode}\\b`, 'i'), `${where} names exit status ${exitCode}`);
  assert.ok(text.includes(RERUN), `${where} names the rerun command ${RERUN}:\n${text}`);
}

// ---------------------------------------------------------------- REQ-BLD-240

test('REQ-BLD-240 buildChildEnv keeps only PATH, locale variables, the temporary HOME and TMPDIR and the git safety switches', async () => {
  const mod = await loadModule();
  const parentEnv: Env = {
    PATH: '/opt/node/bin:/usr/bin:/bin',
    HOME: '/Users/fixture-user',
    TMPDIR: '/var/folders/fixture/T/',
    LANG: 'en_US.UTF-8',
    LC_ALL: 'en_US.UTF-8',
    LC_CTYPE: 'UTF-8',
    GIT_CONFIG_NOSYSTEM: '0',
    GIT_TERMINAL_PROMPT: '1',
    GIT_DIR: '/Users/fixture-user/repo/.git',
    GIT_ASKPASS: '/usr/local/bin/askpass',
    VIEWSESH_UNLISTED_SETTING: 'viewseshsynthetic-unlisted',
  };
  for (const name of SECRET_NAMES) parentEnv[name] = secretValue(name);
  for (const platform of ['darwin', 'linux'] as const) {
    const env = mod.buildChildEnv(parentEnv, { home: '/tmp/lmc/home', tmp: '/tmp/lmc/tmp' }, platform);
    assert.deepEqual(
      env,
      {
        PATH: '/opt/node/bin:/usr/bin:/bin',
        LANG: 'en_US.UTF-8',
        LC_ALL: 'en_US.UTF-8',
        LC_CTYPE: 'UTF-8',
        HOME: '/tmp/lmc/home',
        TMPDIR: '/tmp/lmc/tmp',
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_TERMINAL_PROMPT: '0',
      },
      `${platform}: only the allow-listed variables reach a step`,
    );
  }
  assert.equal(parentEnv.HOME, '/Users/fixture-user', 'buildChildEnv leaves the parent environment unchanged');
});

test('REQ-BLD-240 buildChildEnv on win32 also points USERPROFILE, TEMP and TMP at the temporary directories and keeps the Path value', async () => {
  const mod = await loadModule();
  const parentEnv: Env = {
    Path: 'C:\\Program Files\\nodejs;C:\\Windows\\System32',
    USERPROFILE: 'C:\\Users\\fixture-user',
    TEMP: 'C:\\Users\\fixture-user\\AppData\\Local\\Temp',
    LANG: 'en_US.UTF-8',
    GIT_ASKPASS: 'C:\\askpass.exe',
    VIEWSESH_UNLISTED_SETTING: 'viewseshsynthetic-unlisted',
  };
  for (const name of SECRET_NAMES) parentEnv[name] = secretValue(name);
  const env = mod.buildChildEnv(parentEnv, { home: 'C:\\lmc\\home', tmp: 'C:\\lmc\\tmp' }, 'win32');
  const pathKeys = Object.keys(env).filter((k) => k.toUpperCase() === 'PATH');
  assert.equal(pathKeys.length, 1, 'exactly one PATH variable, in any case');
  const pathKey = pathKeys[0] ?? 'PATH';
  assert.equal(env[pathKey], 'C:\\Program Files\\nodejs;C:\\Windows\\System32');
  const rest = { ...env };
  delete rest[pathKey];
  assert.deepEqual(rest, {
    LANG: 'en_US.UTF-8',
    HOME: 'C:\\lmc\\home',
    USERPROFILE: 'C:\\lmc\\home',
    TMPDIR: 'C:\\lmc\\tmp',
    TEMP: 'C:\\lmc\\tmp',
    TMP: 'C:\\lmc\\tmp',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
  });
});

test('REQ-BLD-240 clones main of --repo and records its revision in the status file', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev, otherRev } = bareFixture(t);
  const l = layout(t);
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    parentEnv: l.parentEnv,
  });
  assert.equal(result.ok, true, 'every step passed');
  assert.equal(result.failedStep, null);
  assert.equal(result.revision, mainRev, 'the run checked out main, not the bare repository HEAD');
  assert.notEqual(result.revision, otherRev);
  assert.equal(readCapture(l.captureDir, 'alpha-step').head.stdout.trim(), mainRev, 'the steps ran in a clone of main');
  assert.equal(result.statusPath, path.join(l.stateDir, 'status.json'), 'the status file is status.json in the state directory');
  assert.equal(result.logPath, path.join(l.stateDir, 'check.log'), 'the log file is check.log in the state directory');
  const status = parseJson(result.statusPath);
  assert.ok(status !== null, 'the status file holds one JSON object');
  assert.equal(status.schema, 1);
  assert.equal(status.ok, true, 'the status file records success');
  assert.equal(status.repo, bare);
  assert.equal(status.ref, 'main');
  assert.equal(status.revision, mainRev, 'the status file records the full revision');
  assert.equal(status.failedStep, null);
  assert.equal(status.rerun, RERUN);
  assert.deepEqual(
    (Array.isArray(status.steps) ? status.steps : []).map((s: { name?: unknown; exitCode?: unknown }) => [s.name, s.exitCode]),
    STEP_NAMES.map((n) => [n, 0]),
    'the status file lists each step run with its exit code',
  );
  for (const key of ['startedAt', 'finishedAt']) {
    assert.match(String(status[key]), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/, `${key} is a UTC ISO 8601 time`);
  }
});

test('REQ-BLD-240 a failing clone runs no step, records a null revision and names the clone stage and the rerun command', async (t) => {
  const mod = await loadModule();
  const l = layout(t);
  const missing = path.join(l.base, 'no-such-repository.git');
  const cli = await runMain(mod, ['--repo', missing, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.notEqual(cli.exitCode, 0, 'the CLI exits non-zero when the clone fails');
  const output = `${cli.stdout}\n${cli.stderr}`;
  assert.ok(output.includes('clone'), `the output names the clone stage:\n${output}`);
  assert.ok(output.includes(RERUN), `the output names the rerun command:\n${output}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no step runs after a failed clone');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed after a failed clone');
  const status = parseJson(path.join(l.stateDir, 'status.json'));
  assert.ok(status !== null, 'the status file records the failure');
  assert.equal(status.ok, false);
  assert.equal(status.failedStep, 'clone');
  assert.equal(status.revision, null, 'no revision was cloned');
  const log = fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8');
  assert.ok(log.includes('clone') && log.includes(RERUN), `the log names the clone stage and the rerun command:\n${log}`);
});

test('REQ-BLD-240 runs the steps in order with the clone as working directory', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    parentEnv: l.parentEnv,
  });
  assert.equal(fs.readFileSync(path.join(l.captureDir, 'order.txt'), 'utf8'), STEP_NAMES.map((n) => `${n}\n`).join(''), 'steps ran once each, in order');
  assert.deepEqual(
    result.steps.map((s) => [s.name, s.exitCode]),
    STEP_NAMES.map((n) => [n, 0]),
  );
  for (const s of result.steps) assert.ok(Number.isFinite(s.durationMs) && s.durationMs >= 0, `${s.name} reports a duration`);
  const tmpRootReal = realDir(l.tmpRoot);
  const cwds = STEP_NAMES.map((n) => readCapture(l.captureDir, n).cwd);
  for (const cwd of cwds) assert.ok(isInside(cwd, tmpRootReal), `the step ran inside the run's temporary directory (${cwd})`);
  assert.equal(new Set(cwds).size, 1, 'every step ran in the same clone');
  for (const n of STEP_NAMES) assert.equal(readCapture(l.captureDir, n).head.stdout.trim(), mainRev, `${n} ran at the cloned revision`);
});

test('REQ-BLD-240 child steps get a fresh temporary HOME that is removed after the run', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    parentEnv: l.parentEnv,
  });
  assert.equal(result.ok, true);
  const tmpRootReal = realDir(l.tmpRoot);
  const cap = readCapture(l.captureDir, 'alpha-step');
  assert.equal(cap.homeExists, true, 'the child HOME exists while the steps run');
  assert.ok(isInside(cap.homeReal, tmpRootReal), `the child HOME lies inside the run's temporary directory (${cap.homeReal})`);
  assert.notEqual(cap.homeReal, realDir(l.parentHome), 'the child HOME differs from the parent HOME');
  assert.notEqual(cap.homeReal, realDir(os.homedir()), "the child HOME differs from the test process's HOME");
  assert.ok(isInside(cap.tmpReal, tmpRootReal), `TMPDIR lies inside the run's temporary directory (${cap.tmpReal})`);
  assert.ok(cap.home !== null && !fs.existsSync(cap.home), 'the child HOME is gone after the run');
});

test('REQ-BLD-240 child steps see no credential variable, unlisted variable or credential helper', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    parentEnv: l.parentEnv,
  });
  assert.equal(result.ok, true);
  const osAdded = new Set(OS_ADDED_KEYS[process.platform] ?? []);
  const secretValues = SECRET_NAMES.map(secretValue);
  for (const name of STEP_NAMES) {
    const cap = readCapture(l.captureDir, name);
    const keys = Object.keys(cap.env);
    for (const secret of SECRET_NAMES) {
      assert.ok(!keys.some((k) => k.toUpperCase() === secret), `${name} does not see ${secret}`);
    }
    const leaked = Object.entries(cap.env).filter(([, v]) => secretValues.some((s) => v.includes(s)));
    assert.deepEqual(leaked, [], `${name} sees no credential value under any name`);
    const unexpected = keys.filter((k) => !ALLOWED_CHILD_KEY.test(k) && !osAdded.has(k.toUpperCase()));
    assert.deepEqual(unexpected, [], `${name} sees only allow-listed variables`);
    assert.equal(cap.env.GIT_CONFIG_NOSYSTEM, '1', `${name} runs git without the system configuration`);
    assert.equal(cap.env.GIT_TERMINAL_PROMPT, '0', `${name} runs git without terminal prompts`);
    assert.equal(cap.helper.error, null, `git ran inside ${name}: ${cap.helper.error}`);
    assert.ok(cap.helper.status === 0 || cap.helper.status === 1, `git config ran inside ${name} (status ${cap.helper.status})`);
    assert.equal(cap.helper.stdout.trim(), '', `git config --get credential.helper prints nothing inside the clone (${name})`);
  }
});

test('REQ-BLD-240 writes only one log file and one status file outside its temporary directory, across two runs', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const homeBefore = listTree(os.homedir());
  const parentHomeBefore = listTree(l.parentHome);
  const bareBefore = listTree(bare);
  const results: RunResult[] = [];
  for (let i = 0; i < 2; i++) {
    results.push(
      await mod.runLocalMacCheck({
        repo: bare,
        stateDir: l.stateDir,
        tmpRoot: l.tmpRoot,
        steps: captureSteps(l.captureDir),
        parentEnv: l.parentEnv,
      }),
    );
  }
  for (const r of results) assert.equal(r.ok, true);
  const [first, second] = results;
  assert.ok(first !== undefined && second !== undefined);
  assert.equal(path.dirname(first.logPath), l.stateDir, 'the log file sits in the state directory');
  assert.equal(path.dirname(first.statusPath), l.stateDir, 'the status file sits in the state directory');
  assert.notEqual(first.logPath, first.statusPath);
  assert.deepEqual([second.logPath, second.statusPath], [first.logPath, first.statusPath], 'a second run reuses the same two files');
  assert.deepEqual(
    listTree(l.stateDir),
    [path.basename(first.logPath), path.basename(first.statusPath)].sort(),
    'the state directory holds the log and the status file only',
  );
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed after each run');
  assert.deepEqual(fs.readdirSync(l.base).sort(), ['capture', 'parent-home', 'state', 'tmp'], 'nothing else appears beside them');
  assert.deepEqual(listTree(l.parentHome), parentHomeBefore, 'the parent HOME is unchanged');
  assert.deepEqual(listTree(os.homedir()), homeBefore, "the test process's HOME is unchanged");
  assert.deepEqual(listTree(bare), bareBefore, 'the cloned repository is unchanged');
});

test('REQ-BLD-240 a failing step stops the run and the output and log name the step, revision, exit status and rerun command', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const direct = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir, [0, 7, 0]),
    parentEnv: l.parentEnv,
  });
  assert.equal(direct.ok, false);
  assert.equal(direct.failedStep, 'beta-step');
  assert.equal(direct.revision, mainRev);
  assert.deepEqual(
    direct.steps.map((s) => [s.name, s.exitCode]),
    [
      ['alpha-step', 0],
      ['beta-step', 7],
    ],
    'the steps after the failing one do not run',
  );
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'gamma-step.json')), 'gamma-step did not run');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed after a failure too');
  const status = JSON.parse(fs.readFileSync(direct.statusPath, 'utf8')) as { ok?: unknown; failedStep?: unknown; revision?: unknown };
  assert.equal(status.ok, false, 'the status file records the failure');
  assert.equal(status.failedStep, 'beta-step', 'the status file names the failing step');
  assert.equal(status.revision, mainRev);
  assertNamesFailure(fs.readFileSync(direct.logPath, 'utf8'), 'the log', 'beta-step', mainRev, 7);

  fs.rmSync(path.join(l.captureDir, 'order.txt'), { force: true });
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir, [0, 7, 0]),
  });
  assert.notEqual(cli.exitCode, 0, 'the CLI exits non-zero when a step fails');
  assertNamesFailure(`${cli.stdout}\n${cli.stderr}`, 'the CLI output', 'beta-step', mainRev, 7);
  assert.equal(fs.readFileSync(path.join(l.captureDir, 'order.txt'), 'utf8'), 'alpha-step\nbeta-step\n', 'the CLI stops after the failing step');
});

test('REQ-BLD-240 the CLI exits 0 when every step passes', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.equal(cli.exitCode, 0, `the CLI exits 0:\n${cli.stdout}\n${cli.stderr}`);
  const files = listTree(l.stateDir);
  assert.equal(files.length, 2, `the state directory holds the log and the status file (${files.join(', ')})`);
  const statuses = files.map((f) => parseJson(path.join(l.stateDir, f))).filter((s) => s !== null && 'revision' in s);
  assert.equal(statuses.length, 1, 'exactly one of them is the JSON status file');
  assert.deepEqual([statuses[0]?.ok, statuses[0]?.revision], [true, mainRev]);
});

test('REQ-BLD-240 default steps are bootstrap, npm test and test:git-preservation, and package.json maps ci:local-mac-check', async () => {
  const mod = await loadModule();
  assert.equal(mod.DEFAULT_REPO, 'https://github.com/nobul-tech/viewsesh.git', 'the default repository is the public HTTPS URL');
  assert.deepEqual(mod.DEFAULT_STEPS, [
    { name: 'bootstrap', command: 'bash', args: ['scripts/bootstrap.sh'] },
    { name: 'test', command: 'npm', args: ['test'] },
    { name: 'git-preservation', command: 'npm', args: ['run', 'test:git-preservation'] },
  ]);
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.['ci:local-mac-check'], 'node tools/ci/src/local-mac-check.ts');
  assert.ok(pkg.scripts?.['test:git-preservation'], 'the git-preservation script the default steps run exists');
});

// ---------------------------------------------------------------- REQ-BLD-241

const LAUNCHD_FIXTURE = {
  nodePath: '/opt/homebrew/Cellar/node/26.15.0/bin/node',
  npmCliPath: '/opt/homebrew/lib/node_modules/npm/bin/npm-cli.js',
  repoRoot: '/Users/fixture-user/repos/R&D <viewsesh>',
  stateDir: '/Users/fixture-user/Library/Logs/viewsesh local&check',
  pathDirs: ['/opt/homebrew/Cellar/node/26.15.0/bin', '/usr/bin', '/opt/homebrew/bin'],
  uid: 501,
};

const unescapeXml = (s: string): string =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/** The plist document in `text`. */
function extractPlist(text: string): string {
  const m = /<\?xml[\s\S]*?<\/plist>/.exec(text);
  assert.ok(m !== null, `the output holds a plist:\n${text}`);
  return m[0];
}

/** The unescaped string value of top-level `key`. */
function plistString(plist: string, key: string): string {
  const m = new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(plist);
  assert.ok(m !== null, `the plist has a string ${key}`);
  return unescapeXml(m[1] ?? '');
}

/** The inner XML of the dict or array that follows `key`. */
function plistBlock(plist: string, key: string, kind: 'dict' | 'array'): string {
  const m = new RegExp(`<key>${key}</key>\\s*<${kind}>([\\s\\S]*?)</${kind}>`).exec(plist);
  assert.ok(m !== null, `the plist has a ${kind} ${key}`);
  return m[1] ?? '';
}

const keysOf = (dict: string): string[] => [...dict.matchAll(/<key>([^<]*)<\/key>/g)].map((m) => m[1] ?? '');
const integerOf = (dict: string, key: string): number | null => {
  const m = new RegExp(`<key>${key}</key>\\s*<integer>(\\d+)</integer>`).exec(dict);
  return m ? Number(m[1]) : null;
};
const toSlashes = (p: string): string => p.replace(/\\/g, '/');

/** Checks every element REQ-BLD-241 names in `plist`, rendered for LAUNCHD_FIXTURE at hour:minute. */
function assertLaunchdPlist(plist: string, hour: number, minute: number): void {
  assert.equal(plistString(plist, 'Label'), LABEL);
  const program = [...plistBlock(plist, 'ProgramArguments', 'array').matchAll(/<string>([^<]*)<\/string>/g)].map((m) => unescapeXml(m[1] ?? ''));
  assert.deepEqual(
    program,
    [LAUNCHD_FIXTURE.nodePath, LAUNCHD_FIXTURE.npmCliPath, 'run', 'ci:local-mac-check'],
    'node runs the npm CLI directly, without a shell',
  );
  assert.equal(plistString(plist, 'WorkingDirectory'), LAUNCHD_FIXTURE.repoRoot);
  const cal = plistBlock(plist, 'StartCalendarInterval', 'dict');
  assert.deepEqual(keysOf(cal).sort(), ['Hour', 'Minute'], 'the job runs daily');
  assert.deepEqual([integerOf(cal, 'Hour'), integerOf(cal, 'Minute')], [hour, minute]);
  const envDict = plistBlock(plist, 'EnvironmentVariables', 'dict');
  assert.deepEqual(keysOf(envDict), ['PATH'], 'the environment holds PATH only');
  const pathValue = plistString(envDict, 'PATH').split(':');
  assert.deepEqual(pathValue.slice(-SYSTEM_PATH_SUFFIX.length), SYSTEM_PATH_SUFFIX, `PATH ends with /usr/bin:/bin:/usr/sbin:/sbin (${pathValue.join(':')})`);
  const head = pathValue.slice(0, -SYSTEM_PATH_SUFFIX.length);
  const node = head.indexOf('/opt/homebrew/Cellar/node/26.15.0/bin');
  const brew = head.indexOf('/opt/homebrew/bin');
  assert.ok(node >= 0 && brew > node, `PATH keeps the given tool directories in order before the system directories (${pathValue.join(':')})`);
  assert.ok(!pathValue.includes(''), 'PATH has no empty entry');
  for (const key of ['StandardOutPath', 'StandardErrorPath']) {
    const p = toSlashes(plistString(plist, key));
    assert.ok(p.startsWith(`${LAUNCHD_FIXTURE.stateDir}/`), `${key} lies in the state directory (${p})`);
  }
}

/** A PATH directory holding fake launchctl commands that leave a marker file when run. */
function fakeLaunchctl(t: TestContext): { bin: string; marker: string } {
  const dir = tempDir(t, 'viewsesh-lmc-launchctl-');
  const bin = path.join(dir, 'bin');
  const marker = path.join(dir, 'launchctl-ran');
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'launchctl'), `#!/bin/sh\necho ran > '${marker}'\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'launchctl.cmd'), `@echo ran> "${marker}"\r\n`);
  return { bin, marker };
}

test('REQ-BLD-241 --print-launchd prints the LaunchAgent plist with label, daily time from --at (11:17 by default), program, working directory, PATH-only environment and log paths in the state directory', async () => {
  const mod = await loadModule();
  assert.equal(mod.LAUNCHD_LABEL, LABEL);
  for (const [at, hour, minute] of [
    ['06:05', 6, 5],
    ['00:00', 0, 0],
    ['23:59', 23, 59],
  ] as const) {
    const r = await runMain(mod, ['--print-launchd', '--at', at, '--state-dir', LAUNCHD_FIXTURE.stateDir], {
      ...LAUNCHD_FIXTURE,
      pathDirs: [...LAUNCHD_FIXTURE.pathDirs],
    });
    assert.equal(r.exitCode, 0, `--print-launchd --at ${at} exits 0:\n${r.stderr}`);
    assertLaunchdPlist(extractPlist(r.stdout), hour, minute);
  }
  const byDefault = await runMain(mod, ['--print-launchd', '--state-dir', LAUNCHD_FIXTURE.stateDir], {
    ...LAUNCHD_FIXTURE,
    pathDirs: [...LAUNCHD_FIXTURE.pathDirs],
  });
  assert.equal(byDefault.exitCode, 0, byDefault.stderr);
  assertLaunchdPlist(extractPlist(byDefault.stdout), 11, 17);
});

test('REQ-BLD-241 renderLaunchd escapes XML and keeps the macOS system directories at the end of PATH', async () => {
  const mod = await loadModule();
  const r = mod.renderLaunchd({ ...LAUNCHD_FIXTURE, pathDirs: [...LAUNCHD_FIXTURE.pathDirs], hour: 10, minute: 17 });
  assertLaunchdPlist(r.plist, 10, 17);
  assert.ok(!r.plist.includes('R&D <viewsesh>'), 'special characters in paths are escaped');
  assert.ok(r.plist.includes('R&amp;D &lt;viewsesh&gt;'), 'the working directory is written as escaped XML');
  assert.match(r.installCommand, /^launchctl bootstrap gui\/501 \S*tech\.nobul\.viewsesh\.local-mac-check\.plist$/);
  assert.equal(r.removeCommand, `launchctl bootout gui/501/${LABEL}`);
});

test('REQ-BLD-241 the printed plist passes plutil -lint on macOS', async (t) => {
  if (process.platform !== 'darwin') {
    t.skip(`${process.platform}: plutil exists on macOS only (REQ-BLD-080)`);
    return;
  }
  const mod = await loadModule();
  const r = await runMain(mod, ['--print-launchd', '--at', '06:05', '--state-dir', LAUNCHD_FIXTURE.stateDir], {
    ...LAUNCHD_FIXTURE,
    pathDirs: [...LAUNCHD_FIXTURE.pathDirs],
  });
  assert.equal(r.exitCode, 0, r.stderr);
  const lint = spawnSync('plutil', ['-lint', '-'], { input: extractPlist(r.stdout), encoding: 'utf8' });
  assert.equal(lint.status, 0, `plutil -lint accepts the plist: ${lint.stdout}${lint.stderr}`);
});

test('REQ-BLD-241 --print-launchd prints the install and remove commands and installs, loads or writes nothing', async (t) => {
  const mod = await loadModule();
  const { bin, marker } = fakeLaunchctl(t);
  const parentHome = tempDir(t, 'viewsesh-lmc-print-home-');
  const stateParent = tempDir(t, 'viewsesh-lmc-print-state-');
  const stateDir = path.join(stateParent, 'state');
  const spawned: string[] = [];
  const homeBefore = listTree(os.homedir());
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${savedPath ?? ''}`;
  let r: { exitCode: number; stdout: string; stderr: string };
  try {
    r = await runMain(mod, ['--print-launchd', '--at', '06:05', '--state-dir', stateDir], {
      ...LAUNCHD_FIXTURE,
      pathDirs: [...LAUNCHD_FIXTURE.pathDirs],
      parentEnv: { PATH: process.env.PATH, HOME: parentHome },
      spawn: (command, args) => {
        spawned.push([command, ...(args ?? [])].join(' '));
        throw new Error('--print-launchd starts no process');
      },
    });
  } finally {
    process.env.PATH = savedPath;
  }
  assert.equal(r.exitCode, 0, r.stderr);
  assert.match(r.stdout, /launchctl bootstrap gui\/501 \S*tech\.nobul\.viewsesh\.local-mac-check\.plist/, 'the output names the install command');
  assert.ok(r.stdout.includes(`launchctl bootout gui/501/${LABEL}`), 'the output names the remove command');
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(marker), 'launchctl does not run');
  for (const home of [parentHome, os.homedir()]) {
    assert.ok(!fs.existsSync(path.join(home, 'Library', 'LaunchAgents')), `nothing is written under ${home}/Library/LaunchAgents`);
  }
  assert.deepEqual(listTree(os.homedir()), homeBefore, "the test process's HOME is unchanged");
  assert.deepEqual(listTree(parentHome), [], 'the parent HOME is unchanged');
  assert.deepEqual(listTree(stateParent), [], 'printing writes nothing, not even the state directory');
});

test('REQ-BLD-241 --print-launchd rejects an invalid --at with a message naming HH:MM', async (t) => {
  const mod = await loadModule();
  const { bin, marker } = fakeLaunchctl(t);
  const spawned: string[] = [];
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${savedPath ?? ''}`;
  try {
    for (const argv of [['--at', '25:00'], ['--at', '12:60'], ['--at', '7:05'], ['--at', '0705'], ['--at', 'noon'], ['--at', ''], ['--at']]) {
      const r = await runMain(mod, ['--print-launchd', '--state-dir', LAUNCHD_FIXTURE.stateDir, ...argv], {
        ...LAUNCHD_FIXTURE,
        pathDirs: [...LAUNCHD_FIXTURE.pathDirs],
        spawn: (command, args) => {
          spawned.push([command, ...(args ?? [])].join(' '));
          throw new Error('an invalid --at starts no process');
        },
      });
      const shown = JSON.stringify(argv);
      assert.notEqual(r.exitCode, 0, `${shown} is rejected`);
      assert.match(r.stderr, /HH:MM/, `${shown}: the message names the HH:MM format`);
      assert.equal(r.stdout, '', `${shown}: nothing but the error is printed`);
    }
  } finally {
    process.env.PATH = savedPath;
  }
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(marker), 'launchctl does not run');
});
