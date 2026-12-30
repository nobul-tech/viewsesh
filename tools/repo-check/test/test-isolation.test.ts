// Tests for the test-isolation module (RFC-0008 "Test isolation", REQ-BLD-210 to 213;
// Design, "Test isolation and the leak check"; D65ce-043).
//
// The module is never imported here: each test starts `node --import <module>` as a
// child process with an explicit environment, so the module runs with its default
// wiring (os.tmpdir(), os.homedir(), git) and a missing module fails an assertion
// on the child's exit status. Every fixture lives in a directory made with
// fs.mkdtempSync under os.tmpdir() and removed after the test.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, git } from './fixture-repo.ts';

const MODULE = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'test-isolation.ts');
const MODULE_URL = pathToFileURL(MODULE).href;
const IMPORT_FLAG = '--import ./tools/repo-check/src/test-isolation.ts';
const HOME_PREFIX = 'viewsesh-test-home-';
const IS_WINDOWS = process.platform === 'win32';
const IS_ROOT = typeof process.getuid === 'function' && process.getuid() === 0;

/** This process's environment without GIT_* (any case), the XDG_*_HOME variables and the test runner's own marker. */
function baseEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (/^GIT_/i.test(key) || /^XDG_(CONFIG|DATA|STATE|CACHE)_HOME$/i.test(key) || key === 'NODE_TEST_CONTEXT') continue;
    env[key] = value;
  }
  return env;
}

interface Sandbox {
  root: string;
  /** The HOME the child is started with (the module replaces it). */
  outerHome: string;
  /** The OS temporary directory of the child (TMPDIR, TEMP, TMP). */
  tmp: string;
  env: NodeJS.ProcessEnv;
}

/** A temporary root holding an outer HOME and the child's temporary directory, removed after the test. */
function sandbox(t: TestContext): Sandbox {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-isolation-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const outerHome = path.join(root, 'outer-home');
  const tmp = path.join(root, 'tmp');
  fs.mkdirSync(outerHome);
  fs.mkdirSync(tmp);
  const env: NodeJS.ProcessEnv = { ...baseEnv(), HOME: outerHome, USERPROFILE: outerHome, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
  return { root, outerHome, tmp, env };
}

// The probe prints what it sees as one JSON line. Unless started as 'leaf', it also
// starts itself again (a grandchild, with its default inherited environment) and
// reports what that one sees. 'lock' makes its HOME unremovable before it exits;
// 'exit5' ends it with process.exit(5).
const PROBE = `import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const mode = process.argv[2] ?? 'plain';
const pick = () =>
  Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(git_|xdg_|home$|userprofile$|appdata$|localappdata$)/i.test(k)));
const home = process.env.HOME ?? '';
const exists = home !== '' && fs.existsSync(home);
const report = {
  env: pick(),
  homedir: os.homedir(),
  homeReal: exists ? fs.realpathSync.native(home) : null,
  homeIsDir: exists && fs.statSync(home).isDirectory(),
  tmpReal: fs.realpathSync.native(os.tmpdir()),
};
if (mode !== 'leaf') {
  const g = spawnSync(process.execPath, [import.meta.filename, 'leaf'], { encoding: 'utf8' });
  report.grandchild = g.status === 0 ? JSON.parse(g.stdout) : { status: g.status, stderr: g.stderr };
}
if (mode === 'lock' && exists) {
  const locked = path.join(home, 'locked');
  fs.mkdirSync(locked);
  fs.writeFileSync(path.join(locked, 'held.txt'), 'held\\n');
  if (process.platform === 'win32') {
    // A file held open and the process's own working directory keep the directory in use.
    fs.openSync(path.join(locked, 'held.txt'), 'r');
    process.chdir(locked);
  } else {
    fs.chmodSync(locked, 0o555);
  }
  report.locked = locked;
}
process.stdout.write(JSON.stringify(report) + '\\n');
if (mode === 'exit5') process.exit(5);
`;

interface ProbeView {
  env: Record<string, string>;
  homedir: string;
  homeReal: string | null;
  homeIsDir: boolean;
  tmpReal: string;
  grandchild?: ProbeView | { status: number | null; stderr: string };
  locked?: string;
}

/** Starts the probe under `node --import <module>` with the sandbox environment plus `extra`. */
function runProbe(s: Sandbox, mode: string, extra: NodeJS.ProcessEnv = {}): SpawnSyncReturns<string> {
  const probe = path.join(s.root, 'probe.mjs');
  fs.writeFileSync(probe, PROBE);
  return spawnSync(process.execPath, ['--import', MODULE_URL, probe, mode], {
    cwd: s.root,
    env: { ...s.env, ...extra },
    encoding: 'utf8',
    timeout: 60_000,
  });
}

/** The probe's report, after asserting the child exited with `status` and printed one. */
function probeView(r: SpawnSyncReturns<string>, status = 0): ProbeView {
  assert.equal(r.status, status, `the child under the test-isolation module exited ${r.status}, expected ${status}:\n${r.stdout}\n${r.stderr}`);
  const line = r.stdout.split('\n').find((l) => l.startsWith('{'));
  assert.ok(line !== undefined, `the probe printed no report:\n${r.stdout}\n${r.stderr}`);
  return JSON.parse(line) as ProbeView;
}

function gitKeys(env: Record<string, string>): string[] {
  return Object.keys(env).filter((k) => /^git_/i.test(k));
}

function xdgHomeKeys(env: Record<string, string>): string[] {
  return Object.keys(env).filter((k) => /^xdg_(config|data|state|cache)_home$/i.test(k));
}

/** Every file under `dir`, as a forward-slash relative path mapped to the SHA-256 of its contents. */
function snapshotTree(dir: string): Map<string, string> {
  const files = (fs.readdirSync(dir, { recursive: true }) as string[]).filter((p) => fs.statSync(path.join(dir, p)).isFile());
  return new Map(
    files.map((p) => [
      p.split(path.sep).join('/'),
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(dir, p)))
        .digest('hex'),
    ]),
  );
}

// REQ-BLD-210 --------------------------------------------------------------------

/** Each `&&`, `||` or `;` separated command of `script` that starts node with `--test`. */
function nodeTestCommands(script: string): string[] {
  return script
    .split(/&&|\|\||;/)
    .map((c) => c.trim())
    .filter((c) => /^node\s/.test(c) && /(^|\s)--test(\s|$)/.test(c));
}

test('REQ-BLD-210 every root package.json script that runs node --test loads the test-isolation module with --import', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const running = Object.entries(pkg.scripts).filter(([, script]) => nodeTestCommands(script).length > 0);
  const names = running.map(([name]) => name);
  for (const required of ['test', 'test:unit']) {
    assert.ok(names.includes(required), `expected the script ${required} to run node --test; found ${names.join(', ')}`);
  }
  const missing = running.filter(([, script]) => nodeTestCommands(script).some((c) => !c.includes(IMPORT_FLAG))).map(([name]) => name);
  assert.deepEqual(missing, [], `REQ-BLD-210: add ${IMPORT_FLAG} before --test in the root package.json scripts: ${missing.join(', ')}`);
});

// REQ-BLD-211 --------------------------------------------------------------------

test('REQ-BLD-211 a process under the test-isolation module holds no variable whose name begins with GIT_ in any case', (t) => {
  const s = sandbox(t);
  const view = probeView(
    runProbe(s, 'plain', {
      GIT_DIR: path.join(s.root, 'elsewhere', '.git'),
      git_work_tree: path.join(s.root, 'elsewhere'),
      GIT_INDEX_FILE: path.join(s.root, 'elsewhere', '.git', 'index'),
      Git_Config_Global: path.join(s.root, 'elsewhere', 'gitconfig'),
    }),
  );
  assert.deepEqual(gitKeys(view.env), []);
});

test('REQ-BLD-211 HOME names a new viewsesh-test-home- directory directly under the OS temporary directory, and os.homedir() returns it', (t) => {
  const s = sandbox(t);
  const view = probeView(runProbe(s, 'plain'));
  const home = view.env.HOME;
  assert.ok(home !== undefined, 'HOME is set');
  assert.notEqual(home, s.outerHome, 'HOME is replaced, not inherited');
  assert.equal(view.homedir, home, 'os.homedir() returns HOME');
  assert.equal(view.homeIsDir, true, `HOME ${home} is an existing directory while the process runs`);
  assert.ok(view.homeReal !== null);
  assert.ok(path.basename(view.homeReal).startsWith(HOME_PREFIX), `HOME ${home} is named ${HOME_PREFIX}<random>`);
  assert.equal(path.dirname(view.homeReal), view.tmpReal, `HOME ${home} lies directly under os.tmpdir()`);
});

test('REQ-BLD-211 XDG_CONFIG_HOME, XDG_DATA_HOME, XDG_STATE_HOME and XDG_CACHE_HOME are unset under the test-isolation module', (t) => {
  const s = sandbox(t);
  const view = probeView(
    runProbe(s, 'plain', {
      XDG_CONFIG_HOME: path.join(s.outerHome, '.config'),
      XDG_DATA_HOME: path.join(s.outerHome, '.local', 'share'),
      XDG_STATE_HOME: path.join(s.outerHome, '.local', 'state'),
      XDG_CACHE_HOME: path.join(s.outerHome, '.cache'),
    }),
  );
  assert.deepEqual(xdgHomeKeys(view.env), []);
});

// The Windows variables are proved on every OS by calling the module's isolation with the
// platform win32 and a synthetic environment (the Session Commander's ruling of 2026-12-14,
// the pattern of #286); platforms.yml's Windows run proves the default wiring there.
type ApplyIsolation = (home: string, env: NodeJS.ProcessEnv, platform: NodeJS.Platform) => void;

test('REQ-BLD-211 with the platform win32 the isolation points USERPROFILE at the temporary home and APPDATA and LOCALAPPDATA at its AppData Roaming and Local', async () => {
  const mod = (await import(MODULE_URL)) as { applyIsolation?: ApplyIsolation };
  assert.equal(typeof mod.applyIsolation, 'function', 'tools/repo-check/src/test-isolation.ts exports applyIsolation(home, env, platform)');
  const home = 'C:\\Users\\fixture-user\\AppData\\Local\\Temp\\viewsesh-test-home-a1b2c3';
  const real = 'C:\\Users\\fixture-user';
  const env: NodeJS.ProcessEnv = {
    HOME: real,
    USERPROFILE: real,
    APPDATA: `${real}\\AppData\\Roaming`,
    LOCALAPPDATA: `${real}\\AppData\\Local`,
    GIT_DIR: 'C:\\work\\repo\\.git',
    git_work_tree: 'C:\\work\\repo',
    Xdg_Data_Home: `${real}\\xdg`,
    PATH: 'C:\\Windows\\System32',
  };
  mod.applyIsolation?.(home, env, 'win32');
  assert.equal(env.HOME, home);
  assert.equal(env.USERPROFILE, home);
  assert.equal(env.APPDATA, `${home}\\AppData\\Roaming`);
  assert.equal(env.LOCALAPPDATA, `${home}\\AppData\\Local`);
  assert.deepEqual(gitKeys(env as Record<string, string>), []);
  assert.deepEqual(xdgHomeKeys(env as Record<string, string>), []);
  assert.equal(env.PATH, 'C:\\Windows\\System32');
});

test('REQ-BLD-211 a child process started under the test-isolation module inherits its isolated environment', (t) => {
  const s = sandbox(t);
  const view = probeView(runProbe(s, 'plain', { GIT_DIR: path.join(s.root, 'elsewhere', '.git'), XDG_CONFIG_HOME: path.join(s.outerHome, '.config') }));
  const grandchild = view.grandchild;
  assert.ok(grandchild !== undefined && 'env' in grandchild, `the grandchild reported its view: ${JSON.stringify(grandchild)}`);
  assert.ok(view.env.HOME !== undefined && path.basename(view.env.HOME).startsWith(HOME_PREFIX), `the child's HOME ${view.env.HOME} is the temporary home`);
  assert.equal(grandchild.env.HOME, view.env.HOME, 'the grandchild sees the same HOME');
  assert.equal(grandchild.homedir, view.env.HOME, "the grandchild's os.homedir() is the same HOME");
  assert.deepEqual(gitKeys(grandchild.env), []);
  assert.deepEqual(xdgHomeKeys(grandchild.env), []);
});

// REQ-BLD-212 --------------------------------------------------------------------

test('REQ-BLD-212 the test-isolation module removes the temporary home when the process exits', (t) => {
  const s = sandbox(t);
  const view = probeView(runProbe(s, 'plain'));
  assert.ok(view.homeReal !== null && path.basename(view.homeReal).startsWith(HOME_PREFIX), `the child had a temporary home: ${view.env.HOME}`);
  assert.equal(fs.existsSync(view.homeReal), false, `the temporary home ${view.homeReal} is gone after the process exits`);
  assert.deepEqual(
    fs.readdirSync(s.tmp).filter((n) => n.startsWith(HOME_PREFIX)),
    [],
    'no temporary home is left in the OS temporary directory',
  );
});

test('REQ-BLD-212 the test-isolation module removes the temporary home when the process ends with process.exit, keeping its exit code', (t) => {
  const s = sandbox(t);
  const view = probeView(runProbe(s, 'exit5'), 5);
  assert.ok(view.homeReal !== null && path.basename(view.homeReal).startsWith(HOME_PREFIX), `the child had a temporary home: ${view.env.HOME}`);
  assert.equal(fs.existsSync(view.homeReal), false, `the temporary home ${view.homeReal} is gone after process.exit(5)`);
});

test('REQ-BLD-212 when the temporary home cannot be removed, the module prints the directory, the error and the action on stderr and keeps the exit code', {
  skip: IS_ROOT ? 'root removes a read-only directory, so the failure cannot be produced' : false,
}, (t) => {
  const s = sandbox(t);
  const r = runProbe(s, 'lock');
  let view: ProbeView | undefined;
  try {
    view = probeView(r, 0);
    assert.ok(view.locked !== undefined && view.env.HOME !== undefined, `the probe made its home unremovable: ${r.stdout}`);
    const home = view.env.HOME;
    const named = r.stderr.includes(home) || (view.homeReal !== null && r.stderr.includes(view.homeReal));
    assert.ok(named, `stderr names the directory ${home}:\n${r.stderr}`);
    assert.match(r.stderr, /\b(EACCES|EPERM|EBUSY|ENOTEMPTY)\b/, 'stderr holds the error');
    assert.match(r.stderr, /\bremove\b/i, 'stderr holds the action to remove the directory by hand');
  } finally {
    if (view?.locked !== undefined && fs.existsSync(view.locked) && !IS_WINDOWS) fs.chmodSync(view.locked, 0o755);
  }
});

// REQ-BLD-213 --------------------------------------------------------------------

const OWN_REPO_VAR = 'VIEWSESH_REQ_BLD_213_OWN_REPO';
const PROBE_FILE = 'viewsesh-req-bld-213-probe.json';

// A test file written the way a suite writes state: it resolves its own repository's
// common git directory with git and writes a file under it.
const GENERATED_TEST = `import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

test('writes under the common git directory of its own repository', () => {
  const own = process.env.${OWN_REPO_VAR};
  assert.ok(own, '${OWN_REPO_VAR} is set');
  const r = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: own, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const dir = path.resolve(own, r.stdout.trim(), 'agent-attestation');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '${PROBE_FILE}'), '{}\\n');
});
`;

test("REQ-BLD-213 under a git hook's GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE a test's write lands in its own repository and leaves the other unchanged", (t) => {
  const s = sandbox(t);
  const sentinel = path.join(s.root, 'sentinel');
  const own = path.join(s.root, 'own');
  fs.mkdirSync(sentinel);
  fs.mkdirSync(own);
  git(sentinel, ['init', '-q']);
  git(own, ['init', '-q']);
  const sentinelGit = path.join(sentinel, '.git');
  const generated = path.join(s.root, 'generated', 'isolation.test.mjs');
  fs.mkdirSync(path.dirname(generated));
  fs.writeFileSync(generated, GENERATED_TEST);
  // The variables git exports to a hook such as lefthook's pre-push, naming the sentinel.
  const env: NodeJS.ProcessEnv = {
    ...s.env,
    GIT_DIR: sentinelGit,
    GIT_WORK_TREE: sentinel,
    GIT_INDEX_FILE: path.join(sentinelGit, 'index'),
    [OWN_REPO_VAR]: own,
  };
  const sentinelProbe = path.join(sentinelGit, 'agent-attestation', PROBE_FILE);
  const ownProbe = path.join(own, '.git', 'agent-attestation', PROBE_FILE);

  // Control: without the module the hook variables send the write to the sentinel (note 65ce-16, defect 2).
  const control = spawnSync(process.execPath, ['--test', generated], { cwd: sentinel, env, encoding: 'utf8', timeout: 60_000 });
  assert.equal(control.status, 0, `the generated test failed without the module:\n${control.stdout}\n${control.stderr}`);
  assert.equal(fs.existsSync(sentinelProbe), true, 'without the module the write reaches the sentinel repository');
  fs.rmSync(path.dirname(sentinelProbe), { recursive: true, force: true });
  const before = snapshotTree(sentinelGit);

  const r = spawnSync(process.execPath, ['--import', MODULE_URL, '--test', generated], { cwd: sentinel, env, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.status, 0, `the generated test failed under the test-isolation module:\n${r.stdout}\n${r.stderr}`);
  assert.equal(fs.existsSync(ownProbe), true, `the write landed in the test's own repository at ${ownProbe}`);
  assert.equal(fs.existsSync(sentinelProbe), false, 'the write left the sentinel repository alone');
  assert.deepEqual(snapshotTree(sentinelGit), before, "the sentinel repository's git directory is byte-identical");
});

// REQ-ISS-015(2): VIEWSESH_HOOK_LOG_DIR isolation ---------------------------------

test('REQ-ISS-015 test-isolation sets VIEWSESH_HOOK_LOG_DIR inside the temporary home on POSIX and win32 and overwrites any inherited value', async (t) => {
  const mod = (await import(MODULE_URL)) as { applyIsolation?: ApplyIsolation };
  assert.equal(typeof mod.applyIsolation, 'function');

  const posixHome = '/tmp/viewsesh-test-home-abc123';
  const posixEnv: NodeJS.ProcessEnv = { HOME: '/var/tmp/outer', VIEWSESH_HOOK_LOG_DIR: '/var/tmp/outer-logs' };
  mod.applyIsolation?.(posixHome, posixEnv, 'linux');
  assert.equal(typeof posixEnv.VIEWSESH_HOOK_LOG_DIR, 'string', 'applyIsolation sets VIEWSESH_HOOK_LOG_DIR on POSIX');
  assert.ok(
    posixEnv.VIEWSESH_HOOK_LOG_DIR!.startsWith(`${posixHome}/`),
    `expected POSIX VIEWSESH_HOOK_LOG_DIR inside ${posixHome}, got ${posixEnv.VIEWSESH_HOOK_LOG_DIR}`,
  );
  assert.notEqual(posixEnv.VIEWSESH_HOOK_LOG_DIR, '/var/tmp/outer-logs');

  const winHome = 'C:\\Users\\fixture-user\\AppData\\Local\\Temp\\viewsesh-test-home-def456';
  const winEnv: NodeJS.ProcessEnv = { HOME: 'C:\\Users\\fixture-user', viewsesh_hook_log_dir: 'C:\\outside\\logs' };
  mod.applyIsolation?.(winHome, winEnv, 'win32');
  assert.equal(typeof winEnv.VIEWSESH_HOOK_LOG_DIR, 'string', 'applyIsolation sets VIEWSESH_HOOK_LOG_DIR on win32');
  assert.ok(
    winEnv.VIEWSESH_HOOK_LOG_DIR!.startsWith(`${winHome}\\`),
    `expected win32 VIEWSESH_HOOK_LOG_DIR inside ${winHome}, got ${winEnv.VIEWSESH_HOOK_LOG_DIR}`,
  );
  assert.equal(winEnv.viewsesh_hook_log_dir, undefined, 'mixed-case inherited viewsesh_hook_log_dir is cleared');

  const s = sandbox(t);
  const probeScript = path.join(s.root, 'hook-log-probe.mjs');
  fs.writeFileSync(
    probeScript,
    "process.stdout.write(JSON.stringify({ home: process.env.HOME ?? '', hookLogDir: process.env.VIEWSESH_HOOK_LOG_DIR ?? '' }) + '\\n');\n",
    'utf8',
  );
  const r = spawnSync(process.execPath, ['--import', MODULE_URL, probeScript], {
    cwd: s.root,
    env: { ...s.env, VIEWSESH_HOOK_LOG_DIR: path.join(s.outerHome, 'leaked-hook-logs') },
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.equal(r.status, 0, `probe exited ${r.status}: ${r.stderr}`);
  const parsed = JSON.parse(r.stdout.trim()) as { home: string; hookLogDir: string };
  assert.ok(parsed.hookLogDir.length > 0, 'child process receives VIEWSESH_HOOK_LOG_DIR');
  const rel = path.relative(parsed.home, parsed.hookLogDir);
  assert.ok(rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel), `expected ${parsed.hookLogDir} inside ${parsed.home}`);
});

// REQ-BLD-211: VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT isolation ------------------

test('REQ-BLD-211: applyIsolation removes inherited VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT regardless of case on POSIX, win32, and isolated child processes', async (t) => {
  const mod = (await import(MODULE_URL)) as { applyIsolation?: ApplyIsolation };
  assert.equal(typeof mod.applyIsolation, 'function', 'test-isolation.ts must export applyIsolation');

  const lintScriptKeys = (envObj: Record<string, string | undefined>): string[] =>
    Object.keys(envObj).filter((k) => /^viewsesh_issue_preflight_lint_script$/i.test(k));

  // 1) Direct POSIX ('linux' and 'darwin') casing and blank-value removal with unrelated-key preservation control.
  const posixHome = '/tmp/viewsesh-test-home-lint-posix';
  const linuxEnv: NodeJS.ProcessEnv = {
    HOME: '/var/tmp/outer',
    PATH: '/usr/bin',
    VIEWSESH_UNRELATED_KEEP: 'keep-posix',
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: '/var/tmp/hijack-upper.mjs',
    viewsesh_issue_preflight_lint_script: '/var/tmp/hijack-lower.mjs',
    Viewsesh_Issue_Preflight_Lint_Script: '/var/tmp/hijack-mixed.mjs',
  };
  mod.applyIsolation?.(posixHome, linuxEnv, 'linux');
  assert.deepEqual(lintScriptKeys(linuxEnv), [], 'applyIsolation must strip every case variant of VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT on linux');
  assert.equal(linuxEnv.PATH, '/usr/bin', 'applyIsolation must preserve PATH on linux');
  assert.equal(linuxEnv.VIEWSESH_UNRELATED_KEEP, 'keep-posix', 'applyIsolation must preserve unrelated VIEWSESH_* variables on linux');

  const darwinEnv: NodeJS.ProcessEnv = {
    HOME: '/var/tmp/outer',
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: '   ',
    VIEWSESH_UNRELATED_KEEP: 'keep-darwin',
  };
  mod.applyIsolation?.(posixHome, darwinEnv, 'darwin');
  assert.deepEqual(lintScriptKeys(darwinEnv), [], 'applyIsolation must strip blank inherited VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT on darwin');
  assert.equal(darwinEnv.VIEWSESH_UNRELATED_KEEP, 'keep-darwin');

  // 2) Direct win32 casing removal with unrelated-key preservation control.
  const winHome = 'C:\\Users\\fixture-user\\AppData\\Local\\Temp\\viewsesh-test-home-lint-win';
  const winEnv: NodeJS.ProcessEnv = {
    HOME: 'C:\\Users\\fixture-user',
    PATH: 'C:\\Windows\\System32',
    VIEWSESH_UNRELATED_KEEP: 'keep-win32',
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: 'C:\\hijack\\lint-upper.mjs',
    viewsesh_issue_preflight_lint_script: 'C:\\hijack\\lint-lower.mjs',
    Viewsesh_Issue_Preflight_Lint_Script: '   ',
  };
  mod.applyIsolation?.(winHome, winEnv, 'win32');
  assert.deepEqual(lintScriptKeys(winEnv), [], 'applyIsolation must strip every case variant of VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT on win32');
  assert.equal(winEnv.PATH, 'C:\\Windows\\System32', 'applyIsolation must preserve PATH on win32');
  assert.equal(winEnv.VIEWSESH_UNRELATED_KEEP, 'keep-win32', 'applyIsolation must preserve unrelated VIEWSESH_* variables on win32');

  // 3) Live child and grandchild subprocess check with paired unisolated negative control (REQ-GOV-029).
  const s = sandbox(t);
  const probeScript = path.join(s.root, 'lint-script-isolation-probe.mjs');
  fs.writeFileSync(
    probeScript,
    [
      "import { spawnSync } from 'node:child_process';",
      'const mode = process.argv[2] ?? "parent";',
      'const keys = Object.keys(process.env).filter((k) => /^viewsesh_issue_preflight_lint_script$/i.test(k));',
      'const report = { keys, keep: process.env.VIEWSESH_UNRELATED_KEEP ?? "" };',
      'if (mode === "parent") {',
      '  const g = spawnSync(process.execPath, [import.meta.filename, "leaf"], { encoding: "utf8" });',
      '  report.grandchild = g.status === 0 ? JSON.parse(g.stdout) : { status: g.status, stderr: g.stderr };',
      '}',
      'process.stdout.write(JSON.stringify(report) + "\\n");',
    ].join('\n'),
    'utf8',
  );
  const inheritedEnv: NodeJS.ProcessEnv = {
    ...Object.fromEntries(Object.entries(s.env).filter(([k]) => !/^viewsesh_issue_preflight_lint_script$/i.test(k))),
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: path.join(s.outerHome, 'hijack-lint.mjs'),
    VIEWSESH_UNRELATED_KEEP: 'keep-subproc',
  };

  // Control: without --import test-isolation.ts, the probe observes the inherited variable.
  const control = spawnSync(process.execPath, [probeScript, 'leaf'], { cwd: s.root, env: inheritedEnv, encoding: 'utf8', timeout: 60_000 });
  assert.equal(control.status, 0, `control probe exited ${control.status}: ${control.stderr}`);
  const controlReport = JSON.parse(control.stdout.trim()) as { keys: string[]; keep: string };
  assert.equal(controlReport.keys.length, 1, 'unisolated control must observe inherited VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT');

  // Isolated child and grandchild under --import test-isolation.ts observe zero matching keys while keeping unrelated vars.
  const isolated = spawnSync(process.execPath, ['--import', MODULE_URL, probeScript, 'parent'], {
    cwd: s.root,
    env: inheritedEnv,
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.equal(isolated.status, 0, `isolated probe exited ${isolated.status}: ${isolated.stderr}`);
  const isolatedReport = JSON.parse(isolated.stdout.trim()) as {
    keys: string[];
    keep: string;
    grandchild?: { keys: string[]; keep: string };
  };
  assert.deepEqual(isolatedReport.keys, [], 'isolated child must not inherit VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT');
  assert.equal(isolatedReport.keep, 'keep-subproc', 'isolated child must keep unrelated variables');
  assert.ok(isolatedReport.grandchild !== undefined, 'grandchild report must be present');
  assert.deepEqual(isolatedReport.grandchild.keys, [], 'isolated grandchild must not inherit VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT');
  assert.equal(isolatedReport.grandchild.keep, 'keep-subproc', 'isolated grandchild must keep unrelated variables');
});
