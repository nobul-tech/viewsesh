// Tests for the local Mac check (RFC-0008, REQ-BLD-240 and REQ-BLD-241;
// D1062-009, D717a-017, D40ff-008): `npm run ci:local-mac-check` clones `main`
// anonymously into a new temporary directory, runs the bootstrap, the unit
// tests and the git-preservation tests there with a temporary HOME and an
// allow-listed environment, and keeps one log file and one status file;
// `--print-launchd` prints the LaunchDaemon that runs it daily as a dedicated
// non-admin account (D2f16-013) and installs nothing.
//
// The module under test loads through a dynamic import inside each test, so a
// missing or broken module shows as an assertion failure. The runs clone a
// throwaway bare repository and run injected `node -e` steps that record what
// they see, so no test reaches the network or runs the real npm scripts. One
// test starts the real entrypoint through npm with `--print-launchd`, which
// only prints.
//
// The first import loads the test-isolation module (REQ-BLD-210), which the npm
// test scripts also preload with --import, so the file gets its temporary HOME
// and loses every GIT_* variable even when started as a bare
// `node --test <file>`, as the red-first check does. Under the npm scripts both
// name the same module URL, which Node evaluates once.

import '../../repo-check/src/test-isolation.ts';
import assert from 'node:assert/strict';
import { type SpawnSyncOptions, spawnSync } from 'node:child_process';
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

/** One stage run: `clone` first, then each step in order. */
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
  /** The account the job runs as (`UserName`); its HOME is `/Users/<user>`. */
  user: string;
  /** The account's own primary group (`GroupName`). */
  group: string;
  repoRoot: string;
  stateDir: string;
  /** The Node, git and python3 folders, in that order; system folders and repeats are dropped before the system folders are added. */
  pathDirs: string[];
  hour: number;
  minute: number;
}

interface LaunchdRender {
  plist: string;
  /** Copy the plist into /Library/LaunchDaemons, then bootstrap it into the system domain. */
  installCommands: string[];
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
  /** Starts every child process `main` starts (shaped like `child_process.spawnSync`); the default is `spawnSync`. */
  spawn?: SpawnLike;
  /** The Node binary for the plist; the default is `process.execPath`. */
  nodePath?: string;
  /** The npm CLI script for the plist; the default is the one that ran the command (`npm_execpath`). */
  npmCliPath?: string;
  /** The git folder for the plist PATH; the default is the first folder on PATH holding `git`. */
  gitDir?: string;
  /** The user ID the run path checks against 0 (root); the default is `process.getuid()` where it exists. */
  uid?: number;
  /** The user name the run path records on the first line of check.log; the default is `os.userInfo().username`. */
  userName?: string;
  /** The group name the run path records beside the user on the first line of check.log; the default is the process's primary group name. */
  groupName?: string;
  /**
   * The checkout the command runs from: its HEAD is the checker's revision on the first line of check.log, and
   * the run path's default state directory is `viewsesh/local-mac-check/` in its common git directory. The
   * default is the checkout that holds the running `tools/ci/src/local-mac-check.ts`.
   */
  checkoutRoot?: string;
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
const SECRET_NAMES = ['GH_TOKEN', 'GITHUB_TOKEN', 'NPM_TOKEN', 'SSH_AUTH_SOCK', 'AWS_SECRET_ACCESS_KEY', 'LC_SECRET_TOKEN', 'LC_TOKEN', 'MY_API_KEY'];
const secretValue = (name: string): string => `viewseshsynthetic-${name.toLowerCase()}-value`;
const PROXY_VALUE = 'http://viewseshsynthetic-proxy.invalid:3128';
const UNLISTED_VALUE = 'viewseshsynthetic-unlisted';
const CONFIG_PARAMETERS_VALUE = "'credential.helper'='store'";
const TEMPLATE_MARKER = 'viewsesh-template-marker';

/**
 * Variables a step may see: the allow-list of REQ-BLD-240, the GITHUB_PATH
 * file the check sets for its stages, and the variables the OS adds to every
 * process.
 */
const ALLOWED_CHILD_KEY =
  /^(?:PATH|HOME|TMPDIR|TEMP|TMP|USERPROFILE|LANG|LANGUAGE|LC_ALL|LC_COLLATE|LC_CTYPE|LC_MESSAGES|LC_MONETARY|LC_NUMERIC|LC_TIME|GIT_CONFIG_NOSYSTEM|GIT_TERMINAL_PROMPT|GITHUB_PATH)$/i;
const OS_ADDED_KEYS: Record<string, string[]> = {
  // libuv copies these into every Windows child environment.
  win32: ['HOMEDRIVE', 'HOMEPATH', 'LOGONSERVER', 'SYSTEMDRIVE', 'SYSTEMROOT', 'USERDOMAIN', 'USERNAME', 'WINDIR'],
  darwin: ['__CF_USER_TEXT_ENCODING'],
};

/**
 * A step body run with `node -e`: appends the step name to the order file,
 * records its working directory, environment, HOME, TMPDIR, the clone's HEAD,
 * git's credential helpers, whether the parent's git template reached the
 * clone and the folder of its GITHUB_PATH file; then appends `addPath`, when
 * given, to that file as a GitHub Actions step would, and exits with the
 * given code.
 */
const CAPTURE_SCRIPT = [
  "const fs = process.getBuiltinModule('node:fs');",
  "const cp = process.getBuiltinModule('node:child_process');",
  "const path = process.getBuiltinModule('node:path');",
  'const [out, order, name, code, addPath] = process.argv.slice(1);',
  "fs.appendFileSync(order, name + '\\n');",
  'const real = (p) => { try { return fs.realpathSync.native(p); } catch { return null; } };',
  "const git = (args) => { const r = cp.spawnSync('git', args, { encoding: 'utf8' }); return { status: r.status, stdout: r.stdout ?? '', error: r.error ? r.error.message : null }; };",
  'fs.writeFileSync(out, JSON.stringify({',
  '  name, env: process.env, cwd: real(process.cwd()),',
  "  home: process.env.HOME ?? null, homeReal: real(process.env.HOME ?? ''), homeExists: fs.existsSync(process.env.HOME ?? ''),",
  "  tmpReal: real(process.env.TMPDIR ?? ''),",
  "  helper: git(['config', '--get-all', 'credential.helper']), head: git(['rev-parse', 'HEAD']),",
  `  templateMarker: fs.existsSync('.git/info/${TEMPLATE_MARKER}'),`,
  '  githubPathDirReal: process.env.GITHUB_PATH ? real(path.dirname(process.env.GITHUB_PATH)) : null,',
  '}));',
  "if (addPath) fs.appendFileSync(process.env.GITHUB_PATH, addPath + '\\n');",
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
  templateMarker: boolean;
  githubPathDirReal: string | null;
}

const STEP_NAMES = ['alpha-step', 'beta-step', 'gamma-step'];

/** Three capture steps; `codes[i]` is the exit code of step i and `addPaths[i]` a folder step i writes to GITHUB_PATH. */
function captureSteps(captureDir: string, codes: number[] = [0, 0, 0], addPaths: string[] = []): Step[] {
  return STEP_NAMES.map((name, i) => {
    const args = ['-e', CAPTURE_SCRIPT, path.join(captureDir, `${name}.json`), path.join(captureDir, 'order.txt'), name, String(codes[i] ?? 0)];
    const add = addPaths[i];
    return { name, command: process.execPath, args: add ? [...args, add] : args };
  });
}

/** The PATH entries a captured step saw, whatever the case of its PATH key. */
function capturedPath(cap: Capture): string[] {
  const key = Object.keys(cap.env).find((k) => k.toUpperCase() === 'PATH');
  return (key ? (cap.env[key] ?? '') : '').split(path.delimiter);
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
  template: string;
  gitTrace: string;
  parentGithubPath: string;
  parentEnv: Env;
}

const toSlashes = (p: string): string => p.replace(/\\/g, '/');

/**
 * The run's directories under one test directory: an empty temporary root,
 * a state directory that does not exist yet, a capture directory for the
 * steps, and a parent HOME whose git configuration names a credential helper
 * and a template directory holding a marker file. The parent environment
 * carries credentials, a proxy, git overrides (GIT_TRACE writes a file beside
 * them if any git process inherits it), a GITHUB_PATH file of its own (never
 * created; the check uses a file inside its temporary directory) and an
 * unlisted variable; none may reach the clone or a step.
 */
function layout(t: TestContext): Layout {
  const base = tempDir(t, 'viewsesh-lmc-');
  const tmpRoot = path.join(base, 'tmp');
  const captureDir = path.join(base, 'capture');
  const parentHome = path.join(base, 'parent-home');
  const template = path.join(parentHome, 'git-template');
  for (const dir of [tmpRoot, captureDir, parentHome, path.join(template, 'info')]) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(template, 'info', TEMPLATE_MARKER), 'parent git template\n');
  fs.writeFileSync(path.join(parentHome, '.gitconfig'), `[credential]\n\thelper = store\n[init]\n\ttemplateDir = ${toSlashes(template)}\n`);
  const gitTrace = path.join(base, 'git-trace.log');
  const parentGithubPath = path.join(base, 'parent-github-path');
  const parentEnv: Env = {
    GITHUB_PATH: parentGithubPath,
    PATH: process.env.PATH ?? '',
    HOME: parentHome,
    LANG: 'en_US.UTF-8',
    LANGUAGE: 'en_US:en',
    LC_ALL: 'en_US.UTF-8',
    LC_CTYPE: 'UTF-8',
    HTTPS_PROXY: PROXY_VALUE,
    VIEWSESH_UNLISTED_SETTING: UNLISTED_VALUE,
    GIT_CONFIG_PARAMETERS: CONFIG_PARAMETERS_VALUE,
    GIT_DIR: path.join(base, 'not-a-repository'),
    GIT_TRACE: gitTrace,
  };
  for (const name of SECRET_NAMES) parentEnv[name] = secretValue(name);
  return { base, tmpRoot, stateDir: path.join(base, 'state'), captureDir, parentHome, template, gitTrace, parentGithubPath, parentEnv };
}

/** The parent variables of `layout` that the allow-list drops. */
const DROPPED_NAMES = ['HTTPS_PROXY', 'VIEWSESH_UNLISTED_SETTING', 'GIT_CONFIG_PARAMETERS', 'GIT_DIR', 'GIT_TRACE', ...SECRET_NAMES];

/** The values of the dropped variables, none of which may appear in the log. */
function plantedValues(l: Layout): string[] {
  return DROPPED_NAMES.map((n) => l.parentEnv[n] ?? '').filter((v) => v !== '');
}

/** Sorted repository-style relative paths of every entry under `dir` (empty when absent). */
function listTree(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .map((p) => String(p).split(path.sep).join('/'))
    .sort();
}

/** The top level of the test process's HOME, after checking it is the isolated temporary home. */
function isolatedHomeTop(): string[] {
  const home = os.homedir();
  assert.ok(path.basename(home).startsWith('viewsesh-test-home-'), `the tests run under test-isolation.ts with a temporary HOME (${home})`);
  return fs.readdirSync(home).sort();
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

/** `[name, exitCode]` of each entry of a status file's `steps`. */
function statusSteps(status: Record<string, unknown>): unknown[][] {
  assert.ok(Array.isArray(status.steps), 'the status file lists the stages run');
  return (status.steps as { name?: unknown; exitCode?: unknown }[]).map((s) => [s.name, s.exitCode]);
}

/** The last line of `text` that holds more than white space. */
function lastLine(text: string): string {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  return lines[lines.length - 1] ?? '';
}

const realDir = (dir: string): string => fs.realpathSync.native(dir);
const isInside = (child: string | null, parent: string): boolean => child?.startsWith(parent + path.sep) === true;

const NORMAL_UID = 1001;

/** Runs `main` and collects its exit code and output. */
async function runMain(mod: LocalMacCheckModule, argv: string[], deps: MainDeps): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const exitCode = await mod.main(argv, {
    // A normal user ID unless a test sets one, so the tests pass when the test process itself runs as root.
    uid: NORMAL_UID,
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

/** Asserts that `text` names the stage, the revision (`none` when nothing was cloned), the exit status and the rerun command. */
function assertNamesFailure(text: string, where: string, stage: string, revision: string | null, exitCode: number): void {
  assert.ok(text.includes(stage), `${where} names the failing stage ${stage}:\n${text}`);
  if (revision !== null) assert.ok(text.includes(revision.slice(0, 12)), `${where} names the revision ${revision}:\n${text}`);
  else assert.match(text, /\bnone\b/, `${where} names the revision as none:\n${text}`);
  assert.match(text, new RegExp(`(?:exit|status|code)\\D{0,20}\\b${exitCode}\\b`, 'i'), `${where} names exit status ${exitCode}:\n${text}`);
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
    LANGUAGE: 'en_US:en',
    LC_ALL: 'en_US.UTF-8',
    LC_CTYPE: 'UTF-8',
    GIT_CONFIG_NOSYSTEM: '0',
    GIT_TERMINAL_PROMPT: '1',
    GIT_DIR: '/Users/fixture-user/repo/.git',
    GIT_ASKPASS: '/usr/local/bin/askpass',
    GITHUB_PATH: '/home/fixture-user/work/_temp/_runner_file_commands/add_path',
    HTTPS_PROXY: PROXY_VALUE,
    VIEWSESH_UNLISTED_SETTING: UNLISTED_VALUE,
  };
  for (const name of SECRET_NAMES) parentEnv[name] = secretValue(name);
  for (const platform of ['darwin', 'linux'] as const) {
    const env = mod.buildChildEnv(parentEnv, { home: '/tmp/lmc/home', tmp: '/tmp/lmc/tmp' }, platform);
    assert.deepEqual(
      env,
      {
        PATH: '/opt/node/bin:/usr/bin:/bin',
        LANG: 'en_US.UTF-8',
        LANGUAGE: 'en_US:en',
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
    GITHUB_PATH: 'D:\\a\\_temp\\_runner_file_commands\\add_path',
    HTTPS_PROXY: PROXY_VALUE,
    VIEWSESH_UNLISTED_SETTING: UNLISTED_VALUE,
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

test('REQ-BLD-240 clones main of --repo into a state directory it creates and records its revision and the stages, clone first, in the status file', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev, otherRev } = bareFixture(t);
  const l = layout(t);
  const stateDir = path.join(l.stateDir, 'nested');
  assert.ok(!fs.existsSync(l.stateDir), 'the state directory and its parent are missing before the run');
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    parentEnv: l.parentEnv,
  });
  assert.equal(result.ok, true, 'every stage passed');
  assert.equal(result.failedStep, null);
  assert.equal(result.revision, mainRev, 'the run checked out main, not the bare repository HEAD');
  assert.notEqual(result.revision, otherRev);
  assert.equal(readCapture(l.captureDir, 'alpha-step').head.stdout.trim(), mainRev, 'the steps ran in a clone of main');
  assert.equal(result.statusPath, path.join(stateDir, 'status.json'), 'the status file is status.json in the state directory, which the run created');
  assert.equal(result.logPath, path.join(stateDir, 'check.log'), 'the log file is check.log in the state directory');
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
    statusSteps(status),
    [['clone', 0], ...STEP_NAMES.map((n) => [n, 0])],
    'the status file lists clone first, then each step, with its exit code',
  );
  for (const key of ['startedAt', 'finishedAt']) {
    assert.match(String(status[key]), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/, `${key} is a UTC ISO 8601 time`);
  }
});

interface SpawnCall {
  command: string;
  args: string[];
  env: Record<string, string | undefined> | undefined;
}

test('REQ-BLD-240 the clone runs with exactly the allow-listed environment, an empty credential helper and none of the parent git configuration', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  // Sentinels in this process's own environment as well: a clone started without an env option inherits them,
  // writes the trace file or copies the template marker.
  const processTrace = path.join(l.base, 'process-git-trace.log');
  const saved = { GIT_TRACE: process.env.GIT_TRACE, GIT_CONFIG_PARAMETERS: process.env.GIT_CONFIG_PARAMETERS };
  process.env.GIT_TRACE = processTrace;
  process.env.GIT_CONFIG_PARAMETERS = `'init.templatedir'='${toSlashes(l.template)}'`;
  const calls: SpawnCall[] = [];
  let cli: { exitCode: number; stdout: string; stderr: string };
  try {
    cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
      parentEnv: l.parentEnv,
      tmpRoot: l.tmpRoot,
      steps: captureSteps(l.captureDir),
      spawn: (command, args, options) => {
        const opts = (options ?? {}) as SpawnSyncOptions;
        calls.push({ command, args: [...(args ?? [])], env: opts.env as Record<string, string | undefined> | undefined });
        return spawnSync(command, [...(args ?? [])], opts);
      },
    });
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  assert.equal(cli.exitCode, 0, `the clone and every step passed:\n${cli.stderr}`);
  assert.ok(
    !fs.existsSync(l.gitTrace) && !fs.existsSync(processTrace),
    'no git process inherited a GIT_TRACE, from the parent environment or from this process',
  );
  assert.equal(readCapture(l.captureDir, 'alpha-step').templateMarker, false, 'the clone used no inherited git template directory');
  const clones = calls.filter((c) => c.args.includes('clone'));
  assert.equal(clones.length, 1, `deps.spawn starts the clone once (${calls.map((c) => [c.command, ...c.args].join(' ')).join(' | ')})`);
  const clone = clones[0];
  assert.ok(clone !== undefined && clone.env !== undefined, 'the clone is started with an explicit environment');
  const keys = Object.keys(clone.env);
  assert.deepEqual(
    keys.filter((k) => !ALLOWED_CHILD_KEY.test(k)),
    [],
    `the clone's environment holds allow-listed variables only (${keys.join(', ')})`,
  );
  for (const key of ['HOME', 'GIT_CONFIG_NOSYSTEM', 'GIT_TERMINAL_PROMPT']) assert.ok(key in clone.env, `the clone's environment sets ${key}`);
  assert.notEqual(clone.env.HOME, l.parentHome, 'the clone runs with the temporary HOME');
  assert.ok(
    clone.args.some((a) => /credential\.helper=$/.test(a)),
    `the clone sets an empty credential.helper (${clone.args.join(' ')})`,
  );
  const dashes = clone.args.indexOf('--');
  assert.ok(dashes >= 0 && clone.args[dashes + 1] === bare, `the repository follows -- in the clone command (${clone.args.join(' ')})`);
  for (const call of calls) assert.ok(call.env !== undefined, `every child process gets an explicit environment (${call.command} ${call.args.join(' ')})`);
});

test('REQ-BLD-240 a failing clone runs no step, records a null revision and names the clone stage, the revision none, its exit status and the rerun command', async (t) => {
  const mod = await loadModule();
  const l = layout(t);
  const missing = path.join(l.base, 'no-such-repository.git');
  const cli = await runMain(mod, ['--repo', missing, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.equal(cli.exitCode, 1, `the CLI exits 1 when the clone fails:\n${cli.stderr}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no step runs after a failed clone');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed after a failed clone');
  const status = parseJson(path.join(l.stateDir, 'status.json'));
  assert.ok(status !== null, 'the status file records the failure');
  assert.equal(status.ok, false);
  assert.equal(status.failedStep, 'clone');
  assert.equal(status.revision, null, 'no revision was cloned');
  const stages = statusSteps(status);
  assert.equal(stages.length, 1, 'clone is the only stage run');
  const [name, code] = stages[0] ?? [];
  assert.equal(name, 'clone');
  assert.ok(typeof code === 'number' && Number.isInteger(code) && code !== 0, `the clone stage records git's non-zero exit status (${String(code)})`);
  const exitStatus = code as number;
  assertNamesFailure(cli.stderr, 'standard error', 'clone', null, exitStatus);
  assertNamesFailure(lastLine(fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8')), 'the last line of the log', 'clone', null, exitStatus);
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
    [['clone', 0], ...STEP_NAMES.map((n) => [n, 0])],
  );
  for (const s of result.steps) assert.ok(Number.isFinite(s.durationMs) && s.durationMs >= 0, `${s.name} reports a duration`);
  const tmpRootReal = realDir(l.tmpRoot);
  const cwds = STEP_NAMES.map((n) => readCapture(l.captureDir, n).cwd);
  for (const cwd of cwds) assert.ok(isInside(cwd, tmpRootReal), `the step ran inside the run's temporary directory (${cwd})`);
  assert.equal(new Set(cwds).size, 1, 'every step ran in the same clone');
  for (const n of STEP_NAMES) assert.equal(readCapture(l.captureDir, n).head.stdout.trim(), mainRev, `${n} ran at the cloned revision`);
});

test("REQ-BLD-240 every stage gets a GITHUB_PATH file inside the temporary directory, never the parent's", async (t) => {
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
  for (const name of STEP_NAMES) {
    const cap = readCapture(l.captureDir, name);
    assert.ok(cap.env.GITHUB_PATH, `${name} sees a GITHUB_PATH`);
    assert.notEqual(cap.env.GITHUB_PATH, l.parentGithubPath, `${name} does not see the parent GITHUB_PATH`);
    assert.ok(isInside(cap.githubPathDirReal, tmpRootReal), `${name}'s GITHUB_PATH file lies inside the run's temporary directory (${cap.env.GITHUB_PATH})`);
  }
  assert.ok(!fs.existsSync(l.parentGithubPath), 'the parent GITHUB_PATH file is never written');
});

test('REQ-BLD-240 a folder a stage writes to GITHUB_PATH is prepended to PATH for the later stages', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const toolOne = path.join(l.base, 'tool-one');
  const toolTwo = path.join(l.base, 'tool-two');
  const result = await mod.runLocalMacCheck({
    repo: bare,
    stateDir: l.stateDir,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir, [0, 0, 0], [toolOne, toolTwo]),
    parentEnv: l.parentEnv,
  });
  assert.equal(result.ok, true);
  const [alpha, beta, gamma] = STEP_NAMES.map((n) => capturedPath(readCapture(l.captureDir, n)));
  assert.ok(alpha !== undefined && beta !== undefined && gamma !== undefined);
  assert.ok(!alpha.includes(toolOne) && !alpha.includes(toolTwo), 'the first stage sees neither folder');
  assert.deepEqual(beta, [toolOne, ...alpha], "the next stage sees the first stage's folder prepended to PATH");
  assert.deepEqual(
    gamma,
    [toolTwo, toolOne, ...alpha],
    'the third stage sees the newest folder first, then the older one, each once, ahead of the original PATH',
  );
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

test('REQ-BLD-240 child steps see the locale variables and no credential variable, unlisted variable or credential helper', async (t) => {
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
  const values = plantedValues(l);
  for (const name of STEP_NAMES) {
    const cap = readCapture(l.captureDir, name);
    const keys = Object.keys(cap.env);
    for (const dropped of DROPPED_NAMES) {
      assert.ok(!keys.some((k) => k.toUpperCase() === dropped), `${name} does not see ${dropped}`);
    }
    const leaked = Object.entries(cap.env).filter(([, v]) => values.some((s) => v.includes(s)));
    assert.deepEqual(leaked, [], `${name} sees no dropped value under any name`);
    const unexpected = keys.filter((k) => !ALLOWED_CHILD_KEY.test(k) && !osAdded.has(k.toUpperCase()));
    assert.deepEqual(unexpected, [], `${name} sees only allow-listed variables`);
    for (const locale of ['LANG', 'LANGUAGE', 'LC_ALL', 'LC_CTYPE']) {
      assert.equal(cap.env[locale], l.parentEnv[locale], `${name} sees the parent ${locale}`);
    }
    assert.equal(cap.env.GIT_CONFIG_NOSYSTEM, '1', `${name} runs git without the system configuration`);
    assert.equal(cap.env.GIT_TERMINAL_PROMPT, '0', `${name} runs git without terminal prompts`);
    assert.equal(cap.helper.error, null, `git ran inside ${name}: ${cap.helper.error}`);
    assert.ok(cap.helper.status === 0 || cap.helper.status === 1, `git config ran inside ${name} (status ${cap.helper.status})`);
    assert.equal(cap.helper.stdout.trim(), '', `git config --get credential.helper prints nothing inside the clone (${name})`);
  }
});

test('REQ-BLD-240 the log names the dropped parent variables on one line, by name only', async (t) => {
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
  const log = fs.readFileSync(result.logPath, 'utf8');
  const lines = log.split(/\r?\n/).filter((line) => line.includes('HTTPS_PROXY'));
  assert.equal(lines.length, 1, `one log line names the dropped variables:\n${log}`);
  for (const name of DROPPED_NAMES) assert.ok(lines[0]?.includes(name), `the line names the dropped variable ${name}: ${lines[0]}`);
  for (const value of plantedValues(l)) assert.ok(!log.includes(value), `the log holds no value of a dropped variable (${value})`);
});

test('REQ-BLD-240 writes only one log file and one status file outside its temporary directory, across two runs', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const homeBefore = isolatedHomeTop();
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
  assert.deepEqual(isolatedHomeTop(), homeBefore, "the test process's HOME is unchanged");
  assert.deepEqual(listTree(bare), bareBefore, 'the cloned repository is unchanged');
});

test('REQ-BLD-240 a failing step stops the run, exits 1, and standard error and the last log line name the step, revision, exit status and rerun command', async (t) => {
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
  const expected = [
    ['clone', 0],
    ['alpha-step', 0],
    ['beta-step', 7],
  ];
  assert.deepEqual(
    direct.steps.map((s) => [s.name, s.exitCode]),
    expected,
    'the steps after the failing one do not run',
  );
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'gamma-step.json')), 'gamma-step did not run');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed after a failure too');
  const status = parseJson(direct.statusPath);
  assert.ok(status !== null, 'the status file holds one JSON object');
  assert.equal(status.ok, false, 'the status file records the failure');
  assert.equal(status.failedStep, 'beta-step', 'the status file names the failing step');
  assert.equal(status.revision, mainRev);
  assert.deepEqual(statusSteps(status), expected, 'the status file lists the stages run');
  assertNamesFailure(lastLine(fs.readFileSync(direct.logPath, 'utf8')), 'the last line of the log', 'beta-step', mainRev, 7);

  fs.rmSync(path.join(l.captureDir, 'order.txt'), { force: true });
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir, [0, 7, 0]),
  });
  assert.equal(cli.exitCode, 1, 'the CLI exits 1 when a step fails');
  assertNamesFailure(cli.stderr, 'standard error', 'beta-step', mainRev, 7);
  assertNamesFailure(lastLine(fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8')), 'the last line of the log', 'beta-step', mainRev, 7);
  assert.equal(fs.readFileSync(path.join(l.captureDir, 'order.txt'), 'utf8'), 'alpha-step\nbeta-step\n', 'the CLI stops after the failing step');
});

test('REQ-BLD-240 the CLI exits 0 when every step passes and works in the OS temporary directory by default', async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const tmpKeys = ['TMPDIR', 'TEMP', 'TMP'] as const;
  const saved = tmpKeys.map((k) => process.env[k]);
  for (const k of tmpKeys) process.env[k] = l.tmpRoot;
  let cli: { exitCode: number; stdout: string; stderr: string };
  try {
    assert.equal(realDir(os.tmpdir()), realDir(l.tmpRoot), 'the OS temporary directory is the test root for this call');
    cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], { parentEnv: l.parentEnv, steps: captureSteps(l.captureDir) });
  } finally {
    tmpKeys.forEach((k, i) => {
      const v = saved[i];
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
  }
  assert.equal(cli.exitCode, 0, `the CLI exits 0:\n${cli.stdout}\n${cli.stderr}`);
  assert.ok(isInside(readCapture(l.captureDir, 'alpha-step').cwd, realDir(l.tmpRoot)), 'the clone lay in the OS temporary directory');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed');
  const status = parseJson(path.join(l.stateDir, 'status.json'));
  assert.ok(status !== null, 'the status file holds one JSON object');
  assert.deepEqual([status.ok, status.revision], [true, mainRev]);
});

test('REQ-BLD-240 refuses an unknown, repeated or valueless option, a print-only option, a --repo, --ref or --state-dir outside its form, naming the option, with exit 2 before running or writing anything', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const sd = l.stateDir;
  const spawned: string[] = [];
  // Every case names a test state directory, so a wrongly accepted option cannot fall back to the real one,
  // and every refused --repo names an unreachable host or a local path, so none reaches the network.
  const cases: [string[], string][] = [
    [['--repo', bare, '--state-dir', sd, '--state-dri', sd], '--state-dri'],
    [['--repo', bare, '--state-dir', sd, '--dry-run'], '--dry-run'],
    [['--repo', bare, '--state-dir', sd, '--ref'], '--ref'],
    // A trailing --repo without its value, after a valid one, so a wrongly accepted value still names no network repository.
    [['--state-dir', sd, '--repo', bare, '--repo'], '--repo'],
    [['--state-dir', sd, '--repo', bare, '--repo', bare], '--repo'],
    [['--repo', bare, '--state-dir', sd, '--ref', 'main', '--ref', 'main'], '--ref'],
    [['--repo', bare, '--state-dir', sd, '--state-dir', sd], '--state-dir'],
    [['--state-dir', sd, '--repo', '-viewsesh-invalid'], '--repo'],
    [['--state-dir', sd, '--repo', 'http://viewsesh.invalid/nobul-tech/viewsesh.git'], '--repo'],
    [['--state-dir', sd, '--repo', `file://${toSlashes(bare)}`], '--repo'],
    [['--state-dir', sd, '--repo', 'git://viewsesh.invalid/nobul-tech/viewsesh.git'], '--repo'],
    [['--state-dir', sd, '--repo', 'ssh://git@viewsesh.invalid/nobul-tech/viewsesh.git'], '--repo'],
    [['--state-dir', sd, '--repo', 'git@viewsesh.invalid:nobul-tech/viewsesh.git'], '--repo'],
    [['--state-dir', sd, '--repo', 'ext::viewsesh-invalid %S'], '--repo'],
    [['--state-dir', sd, '--repo', 'relative/fixture.git'], '--repo'],
    [['--repo', bare, '--state-dir', sd, '--ref', '-b'], '--ref'],
    [['--repo', bare, '--state-dir', sd, '--ref', '.hidden'], '--ref'],
    [['--repo', bare, '--state-dir', sd, '--ref', 'main;id'], '--ref'],
    [['--repo', bare, '--state-dir', sd, '--ref', 'main~1'], '--ref'],
    [['--repo', bare, '--state-dir', 'relative/state'], '--state-dir'],
    [['--repo', bare, '--state-dir', sd, '--at', '06:05'], '--at'],
    [['--repo', bare, '--state-dir', sd, '--user', 'viewsesh-check'], '--user'],
    [['--repo', bare, '--state-dir', sd, '--group', 'viewsesh-check'], '--group'],
    [['--repo', bare, '--state-dir', sd, '--repo-root', '/Users/viewsesh-check/viewsesh'], '--repo-root'],
    [['--repo', bare, '--state-dir', sd, '--python-dir', '/Users/viewsesh-check/.local/bin'], '--python-dir'],
  ];
  for (const [argv, option] of cases) {
    const cli = await runMain(mod, argv, {
      parentEnv: l.parentEnv,
      tmpRoot: l.tmpRoot,
      steps: captureSteps(l.captureDir),
      spawn: (command, args) => {
        spawned.push([command, ...(args ?? [])].join(' '));
        throw new Error('a refused option starts no process');
      },
    });
    const shown = JSON.stringify(argv);
    assert.equal(cli.exitCode, 2, `${shown} is refused with exit 2:\n${cli.stderr}`);
    assert.ok(cli.stderr.includes(option), `${shown}: the error names ${option}:\n${cli.stderr}`);
    assert.equal(cli.stdout, '', `${shown}: nothing but the error is printed`);
  }
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no step ran');
  assert.deepEqual(listTree(l.tmpRoot), [], 'nothing was cloned');
  assert.ok(!fs.existsSync(l.stateDir), 'nothing was written to the state directory');
});

test('REQ-BLD-240 a state directory that cannot be created stops the run with exit 2 before any stage', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const blocker = path.join(l.base, 'regular-file');
  fs.writeFileSync(blocker, 'a regular file where a directory would go\n');
  const stateDir = path.join(blocker, 'state');
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.equal(cli.exitCode, 2, `an unusable state directory is refused with exit 2:\n${cli.stderr}`);
  assert.match(cli.stderr, /state/i, `the error names the state directory as the cause:\n${cli.stderr}`);
  assert.equal(cli.stdout, '', 'nothing but the error is printed');
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no stage ran');
  assert.deepEqual(listTree(l.tmpRoot), [], 'nothing was cloned');
  assert.equal(fs.readFileSync(blocker, 'utf8'), 'a regular file where a directory would go\n', 'the file in the way is unchanged');
});

/** A temporary checkout with one commit, standing in for the checkout that holds the checker. */
function checkoutFixture(t: TestContext): { root: string; head: string } {
  const root = tempDir(t, 'viewsesh-lmc-checkout-');
  git(root, ['init', '-q']);
  writeFiles(root, { 'README.md': 'checker checkout fixture\n' });
  return { root, head: commitAll(root, 'checker checkout') };
}

test("REQ-BLD-240 the first line of check.log names the checker's own revision and the user the check runs as", async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const checkout = checkoutFixture(t);
  const userName = 'viewsesh-check';
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    userName,
    checkoutRoot: checkout.root,
  });
  assert.equal(cli.exitCode, 0, cli.stderr);
  assert.notEqual(checkout.head, mainRev, 'the checker revision differs from the cloned one');
  const first = fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8').split(/\r?\n/)[0] ?? '';
  assert.ok(first.includes(checkout.head.slice(0, 12)), `the first line names the checker's commit ${checkout.head}: ${first}`);
  assert.match(first, new RegExp(`\\b${userName}\\b`), `the first line names the user ${userName}: ${first}`);
});

/** The first line of the check.log a run of `main` with `deps` writes into a new state directory. */
async function firstLogLine(t: TestContext, mod: LocalMacCheckModule, deps: MainDeps): Promise<string> {
  const { bare } = bareFixture(t);
  const l = layout(t);
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    ...deps,
  });
  assert.equal(cli.exitCode, 0, cli.stderr);
  return fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8').split(/\r?\n/)[0] ?? '';
}

test('REQ-BLD-240 the first line of check.log names the group the check runs as beside the user', async (t) => {
  const mod = await loadModule();
  const first = await firstLogLine(t, mod, { userName: 'viewsesh-check', groupName: 'viewsesh-group', checkoutRoot: checkoutFixture(t).root });
  assert.match(first, /\bviewsesh-check\b/, `the first line names the user: ${first}`);
  assert.match(first, /\bviewsesh-group\b/, `the first line names the group viewsesh-group beside the user: ${first}`);
});

test('REQ-BLD-240 by default the first line of check.log names the HEAD of the checkout holding the checker and the current user', async (t) => {
  const mod = await loadModule();
  // Reads REPO_ROOT's HEAD and writes only under the test's own temporary directories.
  const first = await firstLogLine(t, mod, {});
  const head = git(REPO_ROOT, ['rev-parse', 'HEAD']);
  assert.ok(first.includes(head.slice(0, 12)), `the first line names the HEAD of the checkout holding the checker, ${head}: ${first}`);
  const user = os.userInfo().username;
  assert.match(first, new RegExp(`\\b${user.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`), `the first line names the current user ${user}: ${first}`);
});

test("REQ-BLD-240 by default the first line of check.log names the process's primary group", async (t) => {
  if (process.platform === 'win32') {
    t.skip('win32: a Windows process has no POSIX primary group for `id -gn` to name (REQ-BLD-080)');
    return;
  }
  const mod = await loadModule();
  const id = spawnSync('id', ['-gn'], { encoding: 'utf8' });
  assert.equal(id.status, 0, `id -gn names the primary group: ${id.stderr}`);
  const group = id.stdout.trim();
  const first = await firstLogLine(t, mod, { checkoutRoot: checkoutFixture(t).root });
  assert.match(first, new RegExp(`\\b${group.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`), `the first line names the primary group ${group}: ${first}`);
});

test('REQ-BLD-240 without --state-dir the run writes status.json and check.log under viewsesh/local-mac-check in the common git directory, not in a linked worktree', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const checkout = checkoutFixture(t);
  const worktree = path.join(tempDir(t, 'viewsesh-lmc-worktree-'), 'linked');
  git(checkout.root, ['worktree', 'add', '-q', '-b', 'lmc-linked', worktree]);
  const worktreeHead = git(worktree, ['rev-parse', 'HEAD']);
  const commonGitDir = git(worktree, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  const expectedState = path.join(realDir(commonGitDir), 'viewsesh', 'local-mac-check');
  const worktreeBefore = listTree(worktree);
  const cli = await runMain(mod, ['--repo', bare], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    checkoutRoot: worktree,
  });
  assert.equal(cli.exitCode, 0, `the run passes:\n${cli.stderr}`);
  assert.deepEqual(listTree(expectedState), ['check.log', 'status.json'], `status.json and check.log land in ${expectedState}`);
  const status = parseJson(path.join(expectedState, 'status.json'));
  assert.ok(status !== null && status.ok === true, 'the default status file records success');
  const first = fs.readFileSync(path.join(expectedState, 'check.log'), 'utf8').split(/\r?\n/)[0] ?? '';
  assert.ok(first.includes(worktreeHead.slice(0, 12)), `the first line names the linked worktree's commit ${worktreeHead}: ${first}`);
  assert.deepEqual(listTree(worktree), worktreeBefore, 'nothing is written in the linked worktree');
});

test('REQ-BLD-240 refuses to run as root (uid 0) with exit 2 before any stage', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const spawned: string[] = [];
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    uid: 0,
    userName: 'root',
    spawn: (command, args) => {
      spawned.push([command, ...(args ?? [])].join(' '));
      throw new Error('a run as root starts no process');
    },
  });
  assert.equal(cli.exitCode, 2, `a run as root is refused with exit 2:\n${cli.stderr}`);
  assert.match(cli.stderr, /\broot\b/, `the error says the check does not run as root:\n${cli.stderr}`);
  assert.equal(cli.stdout, '', 'nothing but the error is printed');
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no stage ran');
  assert.deepEqual(listTree(l.tmpRoot), [], 'nothing was cloned');
  assert.ok(!fs.existsSync(l.stateDir), 'nothing was written to the state directory');
});

/** A child-process result as `spawnSync` returns it, for a spawner that fakes one call. */
function fakeSpawnResult(status: number | null, stdout: string, stderr: string): unknown {
  return { pid: 0, output: [null, stdout, stderr], stdout, stderr, status, signal: null, error: undefined };
}

/**
 * A spawner for `deps.spawn` that records every call and passes it to `spawnSync`, unless `fake` returns a
 * result for it (or throws).
 */
function wrapSpawn(fake: (command: string, args: string[], options: SpawnSyncOptions) => unknown): {
  spawn: MainDeps['spawn'];
  calls: { command: string; args: string[] }[];
} {
  const calls: { command: string; args: string[] }[] = [];
  return {
    calls,
    spawn: (command, args, options) => {
      const list = [...(args ?? [])];
      const opts = (options ?? {}) as SpawnSyncOptions;
      calls.push({ command, args: list });
      const faked = fake(command, list, opts);
      return faked !== undefined ? faked : spawnSync(command, list, opts);
    },
  };
}

/** A step body that replaces the file at argv[1] with a directory, so a later write to it fails. */
const BLOCK_FILE_SCRIPT = [
  "const fs = process.getBuiltinModule('node:fs');",
  'const target = process.argv[1];',
  'fs.rmSync(target, { recursive: true, force: true });',
  'fs.mkdirSync(target);',
].join('\n');

test('REQ-BLD-240 a check.log that cannot be written stops a first run with exit 2 before any stage and leaves an empty status.json', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  fs.mkdirSync(path.join(l.stateDir, 'check.log'), { recursive: true });
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.equal(cli.exitCode, 2, `an unwritable check.log is refused with exit 2:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('check.log'), `the error names check.log:\n${cli.stderr}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no stage ran');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed');
  const statusPath = path.join(l.stateDir, 'status.json');
  assert.ok(fs.existsSync(statusPath), 'the write check leaves status.json behind');
  assert.equal(fs.readFileSync(statusPath, 'utf8'), '', 'status.json is empty, which a reader treats as a failing status');
});

test("REQ-BLD-240 a refused start leaves an earlier run's status.json unchanged", async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const earlier = `${JSON.stringify({ schema: 1, ok: true, revision: 'f'.repeat(40) }, null, 2)}\n`;
  const cases: [string, (l: Layout) => void, MainDeps][] = [
    ['an unwritable check.log', (l) => fs.mkdirSync(path.join(l.stateDir, 'check.log')), {}],
    ['a run as root', () => undefined, { uid: 0 }],
  ];
  for (const [label, prepare, deps] of cases) {
    const l = layout(t);
    fs.mkdirSync(l.stateDir, { recursive: true });
    const statusPath = path.join(l.stateDir, 'status.json');
    fs.writeFileSync(statusPath, earlier);
    prepare(l);
    const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
      parentEnv: l.parentEnv,
      tmpRoot: l.tmpRoot,
      steps: captureSteps(l.captureDir),
      ...deps,
    });
    assert.equal(cli.exitCode, 2, `${label}: the start is refused with exit 2:\n${cli.stderr}`);
    assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), `${label}: no stage ran`);
    assert.equal(fs.readFileSync(statusPath, 'utf8'), earlier, `${label}: the earlier status.json is unchanged`);
  }
});

test('REQ-BLD-240 a status.json that cannot be written stops the run with exit 2 before any stage, and check.log ends in no ok line', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  fs.mkdirSync(path.join(l.stateDir, 'status.json'), { recursive: true });
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
  });
  assert.equal(cli.exitCode, 2, `an unwritable status.json is refused with exit 2:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('status.json'), `the error names status.json:\n${cli.stderr}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no stage ran');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed');
  const logFile = path.join(l.stateDir, 'check.log');
  if (fs.existsSync(logFile)) {
    assert.doesNotMatch(lastLine(fs.readFileSync(logFile, 'utf8')), /\bok\b/, 'check.log does not end in an ok line');
  }
});

test("REQ-BLD-240 a status.json write that fails after the stages reports the cause and the stages' result on standard error and in check.log ahead of the result line, with exit 2", async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const statusPath = path.join(l.stateDir, 'status.json');
  const steps = [...captureSteps(l.captureDir).slice(0, 1), { name: 'block-status', command: process.execPath, args: ['-e', BLOCK_FILE_SCRIPT, statusPath] }];
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], { parentEnv: l.parentEnv, tmpRoot: l.tmpRoot, steps });
  assert.equal(cli.exitCode, 2, `a late status.json write failure exits 2:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('status.json'), `standard error names the status.json write as the cause:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes(mainRev.slice(0, 12)), `standard error carries the stages' result with the revision ${mainRev}:\n${cli.stderr}`);
  const lines = fs
    .readFileSync(path.join(l.stateDir, 'check.log'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '');
  const resultIndex = lines.length - 1;
  const errorIndex = lines.findIndex((line) => line.includes('status.json'));
  assert.ok(errorIndex >= 0 && errorIndex < resultIndex, `check.log names the status.json failure ahead of its last line, the result:\n${lines.join('\n')}`);
  assert.ok((lines[resultIndex] ?? '').includes(mainRev.slice(0, 12)), `the last line of check.log is the result line: ${lines[resultIndex]}`);
});

test('REQ-BLD-240 the checker revision falls back to "unknown (<cause>)" on the first line of check.log when git cannot read it (REQ-HRN-071)', async (t) => {
  const mod = await loadModule();
  const checkout = checkoutFixture(t);
  const { spawn } = wrapSpawn((command, args, options) =>
    command === 'git' && args.join(' ') === 'rev-parse HEAD' && options.cwd === checkout.root
      ? fakeSpawnResult(128, '', 'fatal: synthetic unreadable HEAD')
      : undefined,
  );
  const first = await firstLogLine(t, mod, { checkoutRoot: checkout.root, userName: 'viewsesh-check', groupName: 'viewsesh-check', spawn });
  assert.match(first, /checker revision unknown \(/, `the first line reports the unknown checker revision: ${first}`);
  assert.ok(first.includes('synthetic unreadable HEAD'), `the first line names the cause: ${first}`);
  assert.ok(!first.includes(checkout.head.slice(0, 12)), 'no revision is claimed');
});

test('REQ-BLD-240 the group falls back to "unknown (<cause>)" on the first line of check.log when id -gn fails (REQ-HRN-071)', async (t) => {
  if (process.platform === 'win32') {
    t.skip('win32: the group is the word none there and no id runs (REQ-BLD-080)');
    return;
  }
  const mod = await loadModule();
  const { spawn } = wrapSpawn((command, args) =>
    path.basename(command) === 'id' && args.join(' ') === '-gn' ? fakeSpawnResult(1, '', 'id: synthetic lookup failure') : undefined,
  );
  const first = await firstLogLine(t, mod, { checkoutRoot: checkoutFixture(t).root, userName: 'viewsesh-check', spawn });
  assert.match(first, /group unknown \(/, `the first line reports the unknown group: ${first}`);
  assert.ok(first.includes('synthetic lookup failure'), `the first line names the cause: ${first}`);
});

test('REQ-BLD-240 the primary group is read by starting /usr/bin/id, not an id found on PATH', async (t) => {
  if (process.platform === 'win32') {
    t.skip('win32: the group is the word none there and no id runs (REQ-BLD-080)');
    return;
  }
  const mod = await loadModule();
  const { spawn, calls } = wrapSpawn(() => undefined);
  await firstLogLine(t, mod, { checkoutRoot: checkoutFixture(t).root, userName: 'viewsesh-check', spawn });
  const ids = calls.filter((c) => path.basename(c.command) === 'id');
  assert.equal(ids.length, 1, `id runs once (${calls.map((c) => c.command).join(', ')})`);
  assert.equal(ids[0]?.command, '/usr/bin/id', 'id is started by its absolute path');
  assert.deepEqual(ids[0]?.args, ['-gn']);
});

test('REQ-BLD-240 an empty cloned revision from git rev-parse records revision null and a clone exit status of none, not 0 (REQ-HRN-071)', async (t) => {
  const mod = await loadModule();
  const { bare } = bareFixture(t);
  const l = layout(t);
  const { spawn } = wrapSpawn((command, args, options) =>
    command === 'git' && args.join(' ') === 'rev-parse HEAD' && String(options.cwd ?? '').startsWith(l.tmpRoot) ? fakeSpawnResult(0, '', '') : undefined,
  );
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    checkoutRoot: checkoutFixture(t).root,
    spawn,
  });
  assert.equal(cli.exitCode, 1, `the clone stage fails:\n${cli.stderr}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'order.txt')), 'no later stage runs');
  const status = parseJson(path.join(l.stateDir, 'status.json'));
  assert.ok(status !== null, 'the status file records the failure');
  assert.equal(status.failedStep, 'clone');
  assert.equal(status.revision, null, 'no revision is recorded');
  assert.deepEqual(statusSteps(status), [['clone', null]], 'the clone stage records no exit status, not 0');
  assert.doesNotMatch(cli.stderr, /exit status 0\b/, `the failure line does not claim exit status 0:\n${cli.stderr}`);
  assert.match(cli.stderr, /\bclone\b/, `the failure line names the clone stage:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes(RERUN), `the failure line names the rerun command:\n${cli.stderr}`);
});

test("REQ-BLD-240 an internal error starting a stage records ok: false, runs no later stage and reports the error and the stages' result with exit 2 (REQ-HRN-071)", async (t) => {
  const mod = await loadModule();
  const { bare, mainRev } = bareFixture(t);
  const l = layout(t);
  const { spawn } = wrapSpawn((_command, args) => {
    if (args.includes('beta-step')) throw new Error('synthetic spawn failure');
    return undefined;
  });
  const cli = await runMain(mod, ['--repo', bare, '--state-dir', l.stateDir], {
    parentEnv: l.parentEnv,
    tmpRoot: l.tmpRoot,
    steps: captureSteps(l.captureDir),
    checkoutRoot: checkoutFixture(t).root,
    spawn,
  });
  assert.equal(cli.exitCode, 2, `an internal error exits 2:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('synthetic spawn failure') && cli.stderr.includes('beta-step'), `standard error names the stage and the error:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes(RERUN) && cli.stderr.includes(mainRev.slice(0, 12)), `standard error carries the stages' result:\n${cli.stderr}`);
  assert.ok(!fs.existsSync(path.join(l.captureDir, 'gamma-step.json')), 'no later stage runs');
  assert.deepEqual(listTree(l.tmpRoot), [], 'the temporary directory is removed');
  const status = parseJson(path.join(l.stateDir, 'status.json'));
  assert.ok(status !== null, 'the status file is written');
  assert.equal(status.ok, false);
  assert.equal(status.failedStep, 'beta-step');
  assert.doesNotMatch(lastLine(fs.readFileSync(path.join(l.stateDir, 'check.log'), 'utf8')), /: ok\b/, 'check.log does not end in an ok line');
});

test('REQ-BLD-240 default steps after clone are bootstrap, fetch-gitleaks, versions, test and git-preservation, and package.json maps ci:local-mac-check', async () => {
  const mod = await loadModule();
  assert.equal(mod.DEFAULT_REPO, 'https://github.com/nobul-tech/viewsesh.git', 'the default repository is the public HTTPS URL');
  assert.deepEqual(mod.DEFAULT_STEPS, [
    { name: 'bootstrap', command: 'bash', args: ['scripts/bootstrap.sh'] },
    { name: 'fetch-gitleaks', command: 'npm', args: ['run', 'ci:fetch-tool', '--', 'gitleaks'] },
    { name: 'versions', command: 'npm', args: ['run', 'ci:versions'] },
    { name: 'test', command: 'npm', args: ['test'] },
    { name: 'git-preservation', command: 'npm', args: ['run', 'test:git-preservation'] },
  ]);
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.['ci:local-mac-check'], 'node tools/ci/src/local-mac-check.ts');
  for (const script of ['ci:fetch-tool', 'ci:versions', 'test:git-preservation']) {
    assert.ok(pkg.scripts?.[script], `the ${script} script a default step runs exists`);
  }
});

// ---------------------------------------------------------------- REQ-BLD-241

const DAEMON_PLIST = `/Library/LaunchDaemons/${LABEL}.plist`;
const INSTALL_COPY = /^sudo install -m 644 -o root -g wheel \S+ \/Library\/LaunchDaemons\/tech\.nobul\.viewsesh\.local-mac-check\.plist$/;
const INSTALL_LOAD = `sudo launchctl bootstrap system ${DAEMON_PLIST}`;
const REMOVE = `sudo launchctl bootout system/${LABEL}`;

/** Fixed tools and options for --print-launchd; the git and python3 folders differ and every option path is in the accepted form. */
const LAUNCHD_FIXTURE = {
  nodePath: '/opt/homebrew/Cellar/node/26.15.0/bin/node',
  npmCliPath: '/opt/homebrew/lib/node_modules/npm/bin/npm-cli.js',
  gitDir: '/opt/homebrew/bin',
  user: 'fixture-user',
  group: 'fixture-group',
  repoRoot: '/Users/fixture-user/repos/viewsesh',
  stateDir: '/Users/fixture-user/state/local-mac-check',
  pythonDir: '/Users/fixture-user/.local/python/bin',
};

/** A host Node path holding characters XML treats specially; the command reads it from the host and escapes it. */
const ESCAPED_NODE = '/opt/R&D <tools>/node/bin/node';

/** The options that pass LAUNCHD_FIXTURE to `main --print-launchd`. */
const FIXTURE_ARGS = [
  '--user',
  LAUNCHD_FIXTURE.user,
  '--group',
  LAUNCHD_FIXTURE.group,
  '--repo-root',
  LAUNCHD_FIXTURE.repoRoot,
  '--state-dir',
  LAUNCHD_FIXTURE.stateDir,
  '--python-dir',
  LAUNCHD_FIXTURE.pythonDir,
];
const FIXTURE_DEPS: MainDeps = { nodePath: LAUNCHD_FIXTURE.nodePath, npmCliPath: LAUNCHD_FIXTURE.npmCliPath, gitDir: LAUNCHD_FIXTURE.gitDir };
const FIXTURE_PATH = ['/opt/homebrew/Cellar/node/26.15.0/bin', '/opt/homebrew/bin', '/Users/fixture-user/.local/python/bin', ...SYSTEM_PATH_SUFFIX].join(':');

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

/** The unescaped string value of `key`. */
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
const programOf = (plist: string): string[] =>
  [...plistBlock(plist, 'ProgramArguments', 'array').matchAll(/<string>([^<]*)<\/string>/g)].map((m) => unescapeXml(m[1] ?? ''));

interface ExpectedDaemon {
  nodePath: string;
  npmCliPath: string;
  user: string;
  group: string;
  repoRoot: string;
  stateDir: string;
  path: string;
  hour: number;
  minute: number;
}

/** Checks every key REQ-BLD-241 names in a LaunchDaemon plist, and that it sets no launchd log path. */
function assertDaemonPlist(plist: string, e: ExpectedDaemon): void {
  assert.equal(plistString(plist, 'Label'), LABEL);
  assert.equal(plistString(plist, 'UserName'), e.user, 'the job runs as the dedicated account');
  assert.equal(plistString(plist, 'GroupName'), e.group, "the job runs with the account's own group");
  assert.deepEqual(
    programOf(plist),
    [e.nodePath, e.npmCliPath, 'run', 'ci:local-mac-check', '--', '--state-dir', e.stateDir],
    'node runs the npm CLI directly, without a shell, and the state directory travels in the arguments',
  );
  assert.equal(plistString(plist, 'WorkingDirectory'), e.repoRoot);
  const envDict = plistBlock(plist, 'EnvironmentVariables', 'dict');
  assert.deepEqual(keysOf(envDict).sort(), ['HOME', 'PATH'], 'the environment holds PATH and HOME only');
  assert.equal(plistString(envDict, 'PATH'), e.path, 'PATH holds the node, git and python3 folders, each once, then the macOS system folders');
  assert.equal(plistString(envDict, 'HOME'), `/Users/${e.user}`, "HOME is the account's home");
  const cal = plistBlock(plist, 'StartCalendarInterval', 'dict');
  assert.deepEqual(keysOf(cal).sort(), ['Hour', 'Minute'], 'the job runs daily');
  assert.deepEqual([integerOf(cal, 'Hour'), integerOf(cal, 'Minute')], [e.hour, e.minute]);
  assert.ok(!/<key>Standard(?:Out|Error)Path<\/key>/.test(plist), 'the plist sets no StandardOutPath or StandardErrorPath');
}

/** Checks that `text` holds the install, load and unload commands of the system domain, and no user ID or GUI domain. */
function assertDaemonCommands(text: string): void {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  assert.ok(
    lines.some((line) => INSTALL_COPY.test(line)),
    `the output names sudo install -m 644 -o root -g wheel <file> ${DAEMON_PLIST}:\n${text}`,
  );
  assert.ok(lines.includes(INSTALL_LOAD), `the output names ${INSTALL_LOAD}:\n${text}`);
  assert.ok(lines.includes(REMOVE), `the output names ${REMOVE}:\n${text}`);
}

/** A successful print: the plist alone on standard output, exactly the three commands on standard error, no user ID or GUI domain. */
function assertPrintStreams(r: { exitCode: number; stdout: string; stderr: string }): void {
  assert.equal(r.exitCode, 0, `a print exits 0:\n${r.stderr}`);
  assert.equal(r.stdout.trim(), extractPlist(r.stdout).trim(), `standard output holds the plist alone:\n${r.stdout}`);
  const lines = r.stderr
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  assert.equal(lines.length, 3, `standard error holds exactly three command lines:\n${r.stderr}`);
  assert.match(lines[0] ?? '', INSTALL_COPY, 'first the install command');
  assert.equal(lines[1], INSTALL_LOAD, 'then the load command');
  assert.equal(lines[2], REMOVE, 'then the unload command');
  for (const text of [r.stdout, r.stderr]) assert.ok(!/\bgui\//.test(text) && !text.includes('<uid>'), 'no GUI domain or user ID appears');
}

/** A PATH folder holding fake administration commands that leave a marker file when run. */
function fakeAdminTools(t: TestContext): { bin: string; marker: string } {
  const dir = tempDir(t, 'viewsesh-lmc-admin-tools-');
  const bin = path.join(dir, 'bin');
  const marker = path.join(dir, 'admin-tool-ran');
  fs.mkdirSync(bin);
  for (const tool of ['launchctl', 'sudo', 'install', 'sysadminctl', 'dseditgroup', 'dscl']) {
    fs.writeFileSync(path.join(bin, tool), `#!/bin/sh\necho ${tool} >> '${marker}'\n`, { mode: 0o755 });
    fs.writeFileSync(path.join(bin, `${tool}.cmd`), `@echo ${tool}>> "${marker}"\r\n`);
  }
  return { bin, marker };
}

/** The npm CLI script that runs this Node: npm_execpath, the script beside the Node binary, or the target of `npm` on PATH. */
function npmCliScript(): string {
  const candidates: string[] = [];
  if (process.env.npm_execpath) candidates.push(process.env.npm_execpath);
  const nodeDir = path.dirname(process.execPath);
  candidates.push(path.join(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js'), path.join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'));
  for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
    const npm = path.join(dir, 'npm');
    if (fs.existsSync(npm)) candidates.push(fs.realpathSync(npm));
  }
  const hit = candidates.find((c) => /npm-cli\.js$/.test(c) && fs.existsSync(c));
  assert.ok(hit !== undefined, `the npm CLI script of this Node is found (${candidates.join(', ')})`);
  return hit;
}

test('REQ-BLD-241 --print-launchd prints on standard output alone a LaunchDaemon plist that runs ci:local-mac-check as the given user and group daily at --at (11:17 by default), with the state directory in its arguments and PATH and HOME only, and the three commands on standard error', async () => {
  const mod = await loadModule();
  assert.equal(mod.LAUNCHD_LABEL, LABEL);
  for (const [at, hour, minute] of [
    ['06:05', 6, 5],
    ['00:00', 0, 0],
    ['23:59', 23, 59],
    [null, 11, 17],
  ] as const) {
    const argv = at === null ? ['--print-launchd', ...FIXTURE_ARGS] : ['--print-launchd', '--at', at, ...FIXTURE_ARGS];
    const r = await runMain(mod, argv, FIXTURE_DEPS);
    assertPrintStreams(r);
    assertDaemonPlist(extractPlist(r.stdout), { ...LAUNCHD_FIXTURE, path: FIXTURE_PATH, hour, minute });
  }
});

test('REQ-BLD-241 --print-launchd derives the group, checkout, state directory, python3 folder and HOME from --user, viewsesh-check by default, and prints under any user', async () => {
  const mod = await loadModule();
  for (const [argv, user, hour, minute, uid] of [
    [['--at', '06:05'], 'viewsesh-check', 6, 5, NORMAL_UID],
    [['--user', 'ci-mac'], 'ci-mac', 11, 17, NORMAL_UID],
    [[], 'viewsesh-check', 11, 17, 0],
  ] as const) {
    const r = await runMain(mod, ['--print-launchd', ...argv], { ...FIXTURE_DEPS, uid });
    assertPrintStreams(r);
    assertDaemonPlist(extractPlist(r.stdout), {
      nodePath: LAUNCHD_FIXTURE.nodePath,
      npmCliPath: LAUNCHD_FIXTURE.npmCliPath,
      user,
      group: user,
      repoRoot: `/Users/${user}/viewsesh`,
      stateDir: `/Users/${user}/viewsesh/.git/viewsesh/local-mac-check`,
      path: ['/opt/homebrew/Cellar/node/26.15.0/bin', '/opt/homebrew/bin', `/Users/${user}/.local/bin`, ...SYSTEM_PATH_SUFFIX].join(':'),
      hour,
      minute,
    });
  }
});

test('REQ-BLD-241 renderLaunchd escapes a host Node path holding XML characters, lists each PATH folder once with the macOS system folders last, and names the system-domain install, load and unload commands', async () => {
  const mod = await loadModule();
  const nodeDir = '/opt/R&D <tools>/node/bin';
  const r = mod.renderLaunchd({
    nodePath: ESCAPED_NODE,
    npmCliPath: LAUNCHD_FIXTURE.npmCliPath,
    user: LAUNCHD_FIXTURE.user,
    group: LAUNCHD_FIXTURE.group,
    repoRoot: LAUNCHD_FIXTURE.repoRoot,
    stateDir: LAUNCHD_FIXTURE.stateDir,
    pathDirs: [nodeDir, '/usr/bin', '/opt/homebrew/bin', '/opt/homebrew/bin'],
    hour: 10,
    minute: 17,
  });
  assertDaemonPlist(r.plist, {
    ...LAUNCHD_FIXTURE,
    nodePath: ESCAPED_NODE,
    path: [nodeDir, '/opt/homebrew/bin', ...SYSTEM_PATH_SUFFIX].join(':'),
    hour: 10,
    minute: 17,
  });
  assert.ok(!r.plist.includes('R&D <tools>'), 'the host Node path is not written raw');
  assert.ok(r.plist.includes('R&amp;D &lt;tools&gt;'), 'the host Node path is written as escaped XML');
  assert.equal(r.installCommands.length, 2, 'two install commands: copy, then bootstrap');
  assert.match(r.installCommands[0] ?? '', INSTALL_COPY);
  assert.equal(r.installCommands[1], INSTALL_LOAD);
  assert.equal(r.removeCommand, REMOVE);
});

/** Open and close tags of `xml` in document order, skipping the XML declaration, the DOCTYPE and self-closing tags. */
function xmlTagsBalanced(xml: string): { ok: boolean; detail: string } {
  const stack: string[] = [];
  for (const m of xml.matchAll(/<(\/?)([A-Za-z][\w.-]*)[^>]*?(\/?)>/g)) {
    const [, closing, name, selfClosing] = m;
    if (selfClosing === '/') continue;
    if (closing === '/') {
      const open = stack.pop();
      if (open !== name) return { ok: false, detail: `</${name}> closes <${open ?? 'nothing'}>` };
    } else {
      stack.push(name ?? '');
    }
  }
  return stack.length === 0 ? { ok: true, detail: '' } : { ok: false, detail: `unclosed <${stack.join('>, <')}>` };
}

test('REQ-BLD-241 the printed plist passes plutil -lint on macOS', async (t) => {
  const mod = await loadModule();
  const r = await runMain(mod, ['--print-launchd', '--at', '06:05', ...FIXTURE_ARGS], { ...FIXTURE_DEPS, nodePath: ESCAPED_NODE });
  assert.equal(r.exitCode, 0, r.stderr);
  const plist = extractPlist(r.stdout);
  // On every OS: an XML property list whose tags nest, rooted at <plist> holding one <dict>.
  assert.match(plist, /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<!DOCTYPE plist PUBLIC /, 'the plist opens with the XML declaration and the plist DOCTYPE');
  assert.match(plist, /<plist version="1\.0">\s*<dict>[\s\S]*<\/dict>\s*<\/plist>$/, 'the root <plist> holds a <dict>');
  const balanced = xmlTagsBalanced(plist);
  assert.ok(balanced.ok, `the plist's tags nest: ${balanced.detail}`);
  // On macOS, where plutil exists (REQ-BLD-080), plutil -lint must accept it too.
  if (process.platform === 'darwin') {
    const lint = spawnSync('plutil', ['-lint', '-'], { input: plist, encoding: 'utf8' });
    assert.equal(lint.status, 0, `plutil -lint accepts the plist: ${lint.stdout}${lint.stderr}`);
  } else {
    t.diagnostic(`${process.platform}: plutil -lint not run; plutil exists on macOS only (REQ-BLD-080)`);
  }
});

test('REQ-BLD-241 --print-launchd prints the install, load and unload commands and installs, loads or writes nothing', async (t) => {
  const mod = await loadModule();
  const { bin, marker } = fakeAdminTools(t);
  const parentHome = tempDir(t, 'viewsesh-lmc-print-home-');
  const stateParent = tempDir(t, 'viewsesh-lmc-print-state-');
  // --print-launchd takes POSIX paths only; on Windows a drive path is out of form, so a rooted POSIX path stands in.
  const stateDir = process.platform === 'win32' ? '/viewsesh-lmc-print-state/state' : path.join(stateParent, 'state');
  const spawned: string[] = [];
  const homeBefore = isolatedHomeTop();
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${savedPath ?? ''}`;
  let r: { exitCode: number; stdout: string; stderr: string };
  try {
    r = await runMain(mod, ['--print-launchd', '--at', '06:05', '--user', 'fixture-user', '--repo-root', LAUNCHD_FIXTURE.repoRoot, '--state-dir', stateDir], {
      ...FIXTURE_DEPS,
      parentEnv: { PATH: process.env.PATH, HOME: parentHome },
      spawn: (command, args) => {
        spawned.push([command, ...(args ?? [])].join(' '));
        throw new Error('--print-launchd starts no process');
      },
    });
  } finally {
    process.env.PATH = savedPath;
  }
  assertPrintStreams(r);
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(marker), 'launchctl, sudo, install, sysadminctl, dseditgroup and dscl do not run');
  for (const home of [parentHome, os.homedir()]) {
    assert.ok(!fs.existsSync(path.join(home, 'Library')), `nothing is written under ${home}/Library`);
  }
  assert.deepEqual(isolatedHomeTop(), homeBefore, "the test process's HOME is unchanged");
  assert.deepEqual(listTree(parentHome), [], 'the parent HOME is unchanged');
  assert.deepEqual(listTree(stateParent), [], 'printing writes nothing, not even the state directory');
  assert.ok(!fs.existsSync(stateDir), 'the state directory is not created');
});

test('REQ-BLD-241 --print-launchd refuses an invalid or repeated --at, an invalid --user or --group, root or an underscore account, a directory outside the absolute-path form, an unknown option or a run option (--repo, --ref) with a message naming it', async (t) => {
  const mod = await loadModule();
  const { bin, marker } = fakeAdminTools(t);
  const spawned: string[] = [];
  const savedPath = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${savedPath ?? ''}`;
  const run = (argv: string[]) =>
    runMain(mod, ['--print-launchd', ...argv], {
      ...FIXTURE_DEPS,
      spawn: (command, args) => {
        spawned.push([command, ...(args ?? [])].join(' '));
        throw new Error('a refused option starts no process');
      },
    });
  try {
    // Each refusal: exit 2, nothing on standard output, and an error naming the option and, where the
    // option has one, its expected form (HH:MM, a short name, an absolute path).
    const refusals: [string[], string, RegExp | null][] = [
      ...['25:00', '12:60', '7:05', '7:5', '0705', 'noon', ''].map((v): [string[], string, RegExp] => [['--at', v], '--at', /HH:MM/]),
      [['--at'], '--at', /HH:MM/],
      [['--at', '06:05', '--at', '07:00'], '--at', null],
      [['--user', 'fixture-user', '--user', 'ci-mac'], '--user', null],
      ...['--user', '--group'].flatMap((option) =>
        ['Root', 'Fixture-User', '1fixture', 'a b', 'fixture/user', '../x', 'a'.repeat(33), ''].map((v): [string[], string, RegExp] => [
          [option, v],
          option,
          /short name|\[a-z/i,
        ]),
      ),
      // root (by its own rule) and names starting with _ (the macOS system accounts and groups).
      ...['--user', '--group'].flatMap((option) => ['root', '_www', '_viewsesh'].map((v): [string[], string, null] => [[option, v], option, null])),
      [['--att', '06:05'], '--att', null],
      [['--repo', 'https://example.invalid/viewsesh.git'], '--repo', null],
      [['--ref', 'main'], '--ref', null],
    ];
    for (const option of ['--repo-root', '--state-dir', '--python-dir']) {
      for (const v of ['relative/dir', './dir', '', '/a:/tmp/b', '/Users/fixture-user/R&D', '/Users/fixture-user/a<b', '/Users/fixture-user/with space']) {
        refusals.push([[option, v], option, /absolute/i]);
      }
    }
    for (const [argv, option, form] of refusals) {
      const r = await run(argv);
      const shown = JSON.stringify(argv);
      assert.equal(r.exitCode, 2, `${shown} is refused with exit 2:\n${r.stderr}`);
      assert.ok(r.stderr.includes(option), `${shown}: the message names ${option}:\n${r.stderr}`);
      if (form !== null) assert.match(r.stderr, form, `${shown}: the message names the expected form`);
      assert.equal(r.stdout, '', `${shown}: nothing but the error is printed`);
    }
  } finally {
    process.env.PATH = savedPath;
  }
  assert.deepEqual(spawned, [], 'no process starts');
  assert.ok(!fs.existsSync(marker), 'no administration command runs');
});

test('REQ-BLD-241 --print-launchd refuses the shared groups staff, admin, wheel and everyone for --group with exit 2 naming the option', async () => {
  const mod = await loadModule();
  const spawned: string[] = [];
  for (const group of ['staff', 'admin', 'wheel', 'everyone']) {
    const r = await runMain(mod, ['--print-launchd', '--group', group], {
      ...FIXTURE_DEPS,
      spawn: (command, args) => {
        spawned.push([command, ...(args ?? [])].join(' '));
        throw new Error('a refused --group starts no process');
      },
    });
    assert.equal(r.exitCode, 2, `--group ${group} is refused with exit 2:\n${r.stderr}`);
    assert.ok(r.stderr.includes('--group'), `--group ${group}: the message names --group:\n${r.stderr}`);
    assert.equal(r.stdout, '', `--group ${group}: nothing but the error is printed`);
  }
  assert.deepEqual(spawned, [], 'no process starts');
});

test('REQ-BLD-241 --print-launchd with git found in /usr/bin lists /usr/bin once, in the system part of PATH after the python3 folder', async () => {
  const mod = await loadModule();
  const r = await runMain(mod, ['--print-launchd'], { nodePath: LAUNCHD_FIXTURE.nodePath, npmCliPath: LAUNCHD_FIXTURE.npmCliPath, gitDir: '/usr/bin' });
  assertPrintStreams(r);
  const printed = plistString(plistBlock(extractPlist(r.stdout), 'EnvironmentVariables', 'dict'), 'PATH');
  assert.equal(
    printed,
    ['/opt/homebrew/Cellar/node/26.15.0/bin', '/Users/viewsesh-check/.local/bin', ...SYSTEM_PATH_SUFFIX].join(':'),
    'the python3 folder precedes /usr/bin, which appears only among the system folders',
  );
  const entries = printed.split(':');
  assert.equal(entries.filter((e) => e === '/usr/bin').length, 1, '/usr/bin appears once');
  assert.ok(entries.indexOf('/Users/viewsesh-check/.local/bin') < entries.indexOf('/usr/bin'), 'a python3 in /usr/bin cannot shadow the pinned python3 folder');
});

test('REQ-BLD-241 --print-launchd with npm_execpath unset and no npm CLI path refuses with exit 2 naming npm_execpath (REQ-HRN-071)', async () => {
  const mod = await loadModule();
  const r = await runMain(mod, ['--print-launchd'], {
    parentEnv: { PATH: process.env.PATH ?? '' },
    nodePath: LAUNCHD_FIXTURE.nodePath,
    gitDir: LAUNCHD_FIXTURE.gitDir,
  });
  assert.equal(r.exitCode, 2, `a print without the npm CLI script is refused with exit 2:\n${r.stderr}`);
  assert.ok(r.stderr.includes('npm_execpath'), `the error names npm_execpath:\n${r.stderr}`);
  assert.equal(r.stdout, '', 'no plist is printed');
});

test('REQ-BLD-241 --print-launchd with no git on PATH and no git folder refuses with exit 2 naming git and PATH (REQ-HRN-071)', async (t) => {
  const mod = await loadModule();
  const emptyBin = tempDir(t, 'viewsesh-lmc-no-git-');
  const r = await runMain(mod, ['--print-launchd'], {
    parentEnv: { PATH: emptyBin },
    nodePath: LAUNCHD_FIXTURE.nodePath,
    npmCliPath: LAUNCHD_FIXTURE.npmCliPath,
  });
  assert.equal(r.exitCode, 2, `a print without a git folder is refused with exit 2:\n${r.stderr}`);
  assert.match(r.stderr, /\bgit\b/, `the error names git:\n${r.stderr}`);
  assert.match(r.stderr, /\bPATH\b/, `the error names PATH:\n${r.stderr}`);
  assert.equal(r.stdout, '', 'no plist is printed');
});

/** The first folder on `pathValue` (this process's PATH by default) that holds `tool`, or undefined. */
function folderOnPath(tool: string, pathValue: string = process.env.PATH ?? ''): string | undefined {
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  return pathValue
    .split(path.delimiter)
    .filter(Boolean)
    .find((dir) => exts.some((ext) => fs.existsSync(path.join(dir, tool + ext))));
}

/**
 * On macOS and Linux, a new folder holding a `git` shim that runs the real
 * git, put ahead of PATH, so the git folder the printed PATH must name is
 * known and lies outside the system folders. Windows keeps PATH as it is.
 */
function gitShimPath(t: TestContext): string {
  const current = process.env.PATH ?? '';
  if (process.platform === 'win32') return current;
  const realGitDir = folderOnPath('git', current);
  assert.ok(realGitDir !== undefined, 'git is on PATH');
  const gitDir = path.join(tempDir(t, 'viewsesh-lmc-shims-'), 'git-bin');
  fs.mkdirSync(gitDir);
  fs.writeFileSync(path.join(gitDir, 'git'), `#!/bin/sh\nexec '${path.join(realGitDir, 'git')}' "$@"\n`, { mode: 0o755 });
  return [gitDir, current].join(path.delimiter);
}

test('REQ-BLD-241 npm run ci:local-mac-check -- --print-launchd fills in the printing Node, npm CLI and git folder and the viewsesh-check defaults', (t) => {
  const npmCli = npmCliScript();
  const childPath = gitShimPath(t);
  const r = spawnSync(process.execPath, [npmCli, 'run', '--silent', 'ci:local-mac-check', '--', '--print-launchd'], {
    cwd: REPO_ROOT,
    env: { ...process.env, PATH: childPath },
    encoding: 'utf8',
    timeout: 30_000,
  });
  assert.equal(r.status, 0, `npm run ci:local-mac-check -- --print-launchd exits 0: ${r.error?.message ?? ''}\n${r.stdout}\n${r.stderr}`);
  const plist = extractPlist(r.stdout);
  const program = programOf(plist);
  assert.equal(realDir(program[0] ?? ''), realDir(process.execPath), 'ProgramArguments starts with the printing Node');
  assert.equal(realDir(program[1] ?? ''), realDir(npmCli), 'then the npm CLI script that ran the command');
  const user = 'viewsesh-check';
  const stateDir = `/Users/${user}/viewsesh/.git/viewsesh/local-mac-check`;
  assert.deepEqual(program.slice(2), ['run', 'ci:local-mac-check', '--', '--state-dir', stateDir]);
  const toolDirs = [path.dirname(process.execPath), folderOnPath('git', childPath), `/Users/${user}/.local/bin`].filter(
    (d): d is string => d !== undefined && !SYSTEM_PATH_SUFFIX.includes(d),
  );
  assertDaemonPlist(plist, {
    nodePath: program[0] ?? '',
    npmCliPath: program[1] ?? '',
    user,
    group: user,
    repoRoot: `/Users/${user}/viewsesh`,
    stateDir,
    path: [...new Set(toolDirs), ...SYSTEM_PATH_SUFFIX].join(':'),
    hour: 11,
    minute: 17,
  });
  assert.equal(r.stdout.trim(), plist.trim(), 'standard output holds the plist alone');
  assertDaemonCommands(r.stderr);
});
