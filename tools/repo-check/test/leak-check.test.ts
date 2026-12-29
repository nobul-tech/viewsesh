// Tests for the leak check (RFC-0008 "Test isolation", REQ-BLD-214 to 217; Design,
// "Test isolation and the leak check"; RFC-0005 REQ-HRN-306 and 307; D65ce-043,
// D65ce-051).
//
// Each CLI test starts Node with the check's default wiring (git from the
// working directory, os.homedir(), os.tmpdir()). The working directory is a
// generated repository or a separate temporary directory for Git errors.
// HOME and the OS temporary directory are separate temporary directories.
// Every fixture lives under os.tmpdir() and is removed after the test.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { REPO_ROOT, fixtureRepo } from './fixture-repo.ts';

const LEAK_CHECK = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'leak-check.ts');
const IS_WINDOWS = process.platform === 'win32';
const IS_ROOT = typeof process.getuid === 'function' && process.getuid() === 0;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTION_RUN_ONE = 'node --import ./tools/repo-check/src/test-isolation.ts --test';

// Lowercase RFC 9562 UUIDs whose first group is not 00000000: real session IDs.
const SESSION_A = '3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f';
const SESSION_B = '8d6e4f20-1c3b-4a59-b7e8-90f1a2b3c4d5';
// A test-pattern UUID: its first group is 00000000.
const TEST_PATTERN = '00000000-0000-4000-8000-000000000216';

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
  repo: string;
  gitDir: string;
  attestation: string;
  home: string;
  tmp: string;
  env: NodeJS.ProcessEnv;
}

// The parents of viewsesh's directories in a home (RFC-0013), created before --before
// so only the files added under viewsesh/ or viewsesh-dev/ are new.
const HOME_PARENTS = [
  ['Library', 'Application Support'],
  ['Library', 'Caches'],
  ['.config'],
  ['.local', 'share'],
  ['.local', 'state'],
  ['.cache'],
  ['AppData', 'Local', 'nobul'],
];

/**
 * A generated repository (`.viewsesh-dev/` and `ignored/` ignored), a temporary HOME
 * and a temporary OS temporary directory, with every watched place already present.
 */
function sandbox(t: TestContext): Sandbox {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-leak-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const repo = fixtureRepo(t, { '.gitignore': '.viewsesh-dev/\nignored/\n', 'README.md': '# leak-check fixture\n' });
  const gitDir = path.join(repo, '.git');
  const attestation = path.join(gitDir, 'agent-attestation');
  const home = path.join(root, 'home');
  const tmp = path.join(root, 'tmp');
  for (const dir of [home, tmp, attestation, path.join(gitDir, 'viewsesh'), path.join(repo, '.viewsesh-dev'), path.join(repo, 'ignored')]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  for (const parts of HOME_PARENTS) fs.mkdirSync(path.join(home, ...parts), { recursive: true });
  // CI is set by default, as on a runner; the "with CI unset" tests remove it
  // and prove the check behaves the same on a developer's machine (REQ-BLD-216).
  const env: NodeJS.ProcessEnv = { ...baseEnv(), CI: 'true', HOME: home, USERPROFILE: home, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
  if (IS_WINDOWS) {
    env.APPDATA = path.join(home, 'AppData', 'Roaming');
    env.LOCALAPPDATA = path.join(home, 'AppData', 'Local');
  }
  return { repo, gitDir, attestation, home, tmp, env };
}

/** Writes `content` to `file`, making its directory. Returns `file`. */
function put(file: string, content = 'x\n'): string {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

interface Run {
  status: number | null;
  /** stdout and stderr joined. */
  out: string;
}

/** Runs `node leak-check.ts <args>` in `cwd` (the sandbox repository by default). */
function leak(s: Sandbox, args: string[], cwd = s.repo): Run {
  const r = spawnSync(process.execPath, [LEAK_CHECK, ...args], { cwd, env: s.env, encoding: 'utf8', timeout: 60_000 });
  return { status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? String(r.error) : ''}` };
}

function before(s: Sandbox, cwd = s.repo): void {
  const r = leak(s, ['--before'], cwd);
  assert.equal(r.status, 0, `check:leaks --before exited ${r.status}:\n${r.out}`);
}

/** The state file the contract names: <tmp>/viewsesh-leak-check/<first 16 hex of SHA-256(real root path)>.json. */
function statePath(tmp: string, root: string): string {
  const hex = crypto.createHash('sha256').update(fs.realpathSync.native(root), 'utf8').digest('hex').slice(0, 16);
  return path.join(tmp, 'viewsesh-leak-check', `${hex}.json`);
}

function assertExit(r: Run, status: number): void {
  assert.equal(r.status, status, `check:leaks exited ${r.status}, expected ${status}:\n${r.out}`);
}

function assertNames(r: Run, ...names: string[]): void {
  for (const name of names) assert.ok(r.out.includes(name), `expected the output to name ${name}:\n${r.out}`);
}

function assertOmits(r: Run, ...names: string[]): void {
  for (const name of names) assert.ok(!r.out.includes(name), `expected the output to leave out ${name}:\n${r.out}`);
}

/** Asserts `--after` failed naming `file` (by base name), the requirement and the REQ-BLD-216 action. */
function assertLeakReported(r: Run, file: string, req: RegExp = /REQ-BLD-216/): void {
  assertExit(r, 1);
  assertNames(r, path.basename(file), ACTION_RUN_ONE, 'npm run check');
  assert.match(r.out, req, `expected the output to name the requirement:\n${r.out}`);
}

/** Runs --before, adds the file `add` returns, runs --after and asserts it reports that file. */
function assertAddedFileFails(t: TestContext, add: (s: Sandbox) => string, req?: RegExp): void {
  const s = sandbox(t);
  before(s);
  const file = add(s);
  assertLeakReported(leak(s, ['--after']), file, req);
}

function setMtimeDaysAgo(file: string, days: number): void {
  const when = new Date(Date.now() - days * DAY_MS);
  fs.utimesSync(file, when, when);
}

// REQ-BLD-214 --------------------------------------------------------------------

test('REQ-BLD-214 npm run check runs check:leaks -- --before first and check:leaks -- --after last', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const steps = (pkg.scripts.check ?? '').split('&&').map((step) => step.trim());
  assert.equal(steps[0], 'npm run check:leaks -- --before', `the first step of check is ${steps[0]}`);
  assert.equal(steps.at(-1), 'npm run check:leaks -- --after', `the last step of check is ${steps.at(-1)}`);
  assert.equal(pkg.scripts['check:leaks'], 'node tools/repo-check/src/leak-check.ts');
});

// REQ-BLD-215 --------------------------------------------------------------------

test('REQ-BLD-215 check:leaks --before records the existing paths in a state file under the OS temporary directory named for the repository root', (t) => {
  const s = sandbox(t);
  put(path.join(s.repo, 'existing-untracked.txt'));
  put(path.join(s.home, '.existing-home-entry'));
  before(s);
  const state = statePath(s.tmp, s.repo);
  assert.equal(fs.existsSync(state), true, `the state file ${state} exists after --before`);
  const text = fs.readFileSync(state, 'utf8');
  assert.doesNotThrow(() => JSON.parse(text), 'the state file is JSON');
  assert.ok(text.includes('existing-untracked.txt'), 'the state records the existing untracked file');
  assert.ok(text.includes('.existing-home-entry'), 'the state records the existing home entry');
});

test('REQ-BLD-215 check:leaks --help exits 0 and names --before and --after', (t) => {
  const s = sandbox(t);
  const r = leak(s, ['--help']);
  assertExit(r, 0);
  assertNames(r, '--before', '--after');
});

// REQ-BLD-216: a clean run ------------------------------------------------------

test('REQ-BLD-216 check:leaks --after with nothing added since --before exits 0 and removes its state file', (t) => {
  const s = sandbox(t);
  put(path.join(s.repo, 'existing-untracked.txt'));
  put(path.join(s.repo, '.viewsesh-dev', 'library', 'existing.db'));
  put(path.join(s.gitDir, 'viewsesh', 'harness-eval', 'status.json'), '{}\n');
  put(path.join(s.attestation, `${SESSION_A}.json`), '{}\n');
  put(path.join(s.home, '.existing-home-entry'));
  put(path.join(s.home, '.config', 'viewsesh', 'existing.json'), '{}\n');
  before(s);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  const state = statePath(s.tmp, s.repo);
  assert.equal(fs.existsSync(state), false, `--after removed its state file ${state}`);
});

// REQ-BLD-216: an added path in each watched place fails ------------------------

test('REQ-BLD-216 an untracked file added to the working tree fails check:leaks --after, named with the action', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.repo, 'leak-untracked.txt')));
});

test("REQ-BLD-216 a file added to the repository's .viewsesh-dev fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.repo, '.viewsesh-dev', 'library', 'leak-dev-library.db')));
});

test('REQ-BLD-216 a file added to the top level of the common git directory fails check:leaks --after, named with the action', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.gitDir, 'leak-git-top.json'), '{}\n'));
});

test('REQ-BLD-216 a misnamed file added to agent-attestation fails check:leaks --after, named with the action', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.attestation, 'leak-attestation.json'), '{}\n'), /REQ-BLD-216|REQ-HRN-306/);
});

test('REQ-BLD-216 a file added under the common git directory viewsesh fails check:leaks --after, named with the action', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.gitDir, 'viewsesh', 'harness-eval', 'leak-status.json'), '{}\n'));
});

test('REQ-BLD-216 an entry added to the top level of HOME fails check:leaks --after, named with the action', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, '.leak-home-entry')));
});

test("REQ-BLD-216 a file added to HOME's Library/Application Support/viewsesh fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, 'Library', 'Application Support', 'viewsesh', 'leak-mac-support.db')));
});

test("REQ-BLD-216 a file added to HOME's Library/Caches/viewsesh-dev fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, 'Library', 'Caches', 'viewsesh-dev', 'leak-mac-cache.bin')));
});

test("REQ-BLD-216 a file added to HOME's .config/viewsesh fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, '.config', 'viewsesh', 'leak-linux-config.json'), '{}\n'));
});

test("REQ-BLD-216 a file added to HOME's .local/share/viewsesh fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, '.local', 'share', 'viewsesh', 'leak-linux-data.db')));
});

test("REQ-BLD-216 a file added to HOME's .local/state/viewsesh-dev fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, '.local', 'state', 'viewsesh-dev', 'leak-linux-state.log')));
});

test("REQ-BLD-216 a file added to HOME's .cache/viewsesh fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, '.cache', 'viewsesh', 'leak-linux-cache.bin')));
});

test("REQ-BLD-216 a file added to HOME's AppData/Local/nobul/viewsesh fails check:leaks --after, named with the action", (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, 'AppData', 'Local', 'nobul', 'viewsesh', 'leak-windows-local.db')));
});

test('REQ-BLD-216 a test-pattern <UUID>.json added to agent-attestation fails check:leaks --after', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.attestation, `${TEST_PATTERN}.json`), '{}\n'), /REQ-BLD-216|REQ-HRN-306/);
});

// REQ-BLD-216: HOME's places fail with or without CI ----------------------------

/** A sandbox whose child environment has no CI variable: a developer's machine. */
function localSandbox(t: TestContext): Sandbox {
  const s = sandbox(t);
  delete s.env.CI;
  return s;
}

test('REQ-BLD-216 with CI unset, an entry added to the top level of HOME fails check:leaks --after', (t) => {
  const s = localSandbox(t);
  before(s);
  const file = put(path.join(s.home, '.local-home-entry'));
  assertLeakReported(leak(s, ['--after']), file);
});

test("REQ-BLD-216 with CI unset, a file added to HOME's .cache/viewsesh fails check:leaks --after", (t) => {
  const s = localSandbox(t);
  before(s);
  const file = put(path.join(s.home, '.cache', 'viewsesh', 'local-cache.bin'));
  assertLeakReported(leak(s, ['--after']), file);
});

test('REQ-BLD-216 with CI unset, an untracked file added to the working tree fails check:leaks --after', (t) => {
  const s = localSandbox(t);
  before(s);
  const file = put(path.join(s.repo, 'local-untracked.txt'));
  assertLeakReported(leak(s, ['--after']), file);
});

test('REQ-BLD-215, REQ-BLD-216 check:leaks records and compares XDG and LOCALAPPDATA paths outside HOME with and without CI', (t) => {
  for (const s of [sandbox(t), localSandbox(t)]) {
    const dirs: string[] = [];
    for (const key of ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME', 'LOCALAPPDATA']) {
      const base = path.join(s.tmp, key);
      s.env[key] = base;
      const parent = key === 'LOCALAPPDATA' ? path.join(base, 'nobul') : base;
      for (const app of ['viewsesh', 'viewsesh-dev']) dirs.push(path.join(parent, app, 'nested'));
    }
    const existing = dirs.map((dir) => put(path.join(dir, 'existing.txt')));
    before(s);
    const state = JSON.parse(fs.readFileSync(statePath(s.tmp, s.repo), 'utf8')) as { listings: Record<string, string[]> };
    const recorded = Object.values(state.listings).flat();
    for (const file of existing) assert.ok(recorded.includes(file), `missing from --before: ${file}`);
    put(path.join(s.tmp, 'LOCALAPPDATA', 'viewsesh', 'outside-nobul.txt'));
    assertExit(leak(s, ['--after']), 0);

    before(s);
    const added = dirs.map((dir) => put(path.join(dir, 'new.txt')));
    const r = leak(s, ['--after']);
    assertExit(r, 1);
    assertNames(r, 'REQ-BLD-216', ...added, ACTION_RUN_ONE, 'npm run check');
    assertOmits(r, 'existing.txt', 'outside-nobul.txt');
  }
});

// REQ-BLD-218: the named exclusions report without failing ----------------------

/** --before, add the file, --after exits 0 and names the file and the exclusion entry. */
function assertExcluded(t: TestContext, entry: string, add: (s: Sandbox) => string): void {
  for (const s of [sandbox(t), localSandbox(t)]) {
    before(s);
    const file = add(s);
    const r = leak(s, ['--after']);
    assertExit(r, 0);
    assertNames(r, path.basename(file), entry, 'REQ-BLD-218');
  }
}

test('REQ-BLD-218 a product log file added to logs/ in a viewsesh directory is reported as exclusion LEAK-X1 and passes', (t) => {
  assertExcluded(t, 'LEAK-X1', (s) =>
    put(path.join(s.home, 'Library', 'Application Support', 'viewsesh', 'logs', 'viewsesh-2026-12-14-cli-51616.jsonl'), '{}\n'),
  );
});

test('REQ-BLD-218 a file in a SQLite work directory under a viewsesh cache is reported as exclusion LEAK-X2 and passes', (t) => {
  assertExcluded(t, 'LEAK-X2', (s) => put(path.join(s.home, 'Library', 'Caches', 'viewsesh', 'work', 'viewsesh-sqlite-work-Ie2kes', 'source.db')));
});

test('REQ-BLD-218 a file in logs/ not named like a product log still fails check:leaks --after', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.home, 'Library', 'Application Support', 'viewsesh', 'logs', 'leak-not-a-log.jsonl')));
});

test('REQ-BLD-218 a product-log name outside a viewsesh directory still fails check:leaks --after', (t) => {
  assertAddedFileFails(t, (s) => put(path.join(s.repo, '.viewsesh-dev', 'viewsesh-2026-12-14-cli-51616.jsonl'), '{}\n'));
});

// REQ-BLD-216: what passes ------------------------------------------------------

test('REQ-BLD-216 a new <UUID>.json session file in agent-attestation is reported as a session started during the run and passes', (t) => {
  const s = sandbox(t);
  before(s);
  put(path.join(s.attestation, `${SESSION_B}.json`), '{}\n');
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertNames(r, `${SESSION_B}.json`, 'REQ-BLD-216');
  assert.match(r.out, /session/i, `expected the output to report a session:\n${r.out}`);
});

test('REQ-BLD-216 new git names ORIG_HEAD and index.lock in the common git directory pass check:leaks --after', (t) => {
  const s = sandbox(t);
  before(s);
  put(path.join(s.gitDir, 'ORIG_HEAD'), '0000000000000000000000000000000000000000000000000000000000000000\n');
  put(path.join(s.gitDir, 'index.lock'), '');
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, 'ORIG_HEAD', 'index.lock');
});

test('REQ-BLD-216 a new ignored file in the working tree passes check:leaks --after', (t) => {
  const s = sandbox(t);
  before(s);
  put(path.join(s.repo, 'ignored', 'leak-ignored.txt'));
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, 'leak-ignored.txt');
});

test('REQ-BLD-216 new .DS_Store and ._x files in the working tree, the common git directory and HOME pass check:leaks --after', (t) => {
  const s = sandbox(t);
  before(s);
  for (const dir of [s.repo, s.gitDir, s.home, path.join(s.home, '.config', 'viewsesh')]) {
    put(path.join(dir, '.DS_Store'));
    put(path.join(dir, '._x'));
  }
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, '.DS_Store', '._x');
});

// Compare calls to the shared predicate in the real child, without replacing
// its implementation. Only the two files in agent-attestation change.
test('REQ-BLD-235, REQ-HRN-306 the leak check uses the shared metadata predicate in agent-attestation', (t) => {
  const s = sandbox(t);
  function callsAfter(): number {
    const coverage = fs.mkdtempSync(path.join(s.tmp, 'coverage-'));
    const r = leak({ ...s, env: { ...s.env, NODE_V8_COVERAGE: coverage } }, ['--after']);
    assertExit(r, 0);
    assertOmits(r, '.DS_Store', '._probe.json', 'REQ-HRN-306');
    const url = new URL('../../governance/src/macos-metadata.ts', import.meta.url).href;
    type Script = { url: string; functions: { functionName: string; ranges: { count: number }[] }[] };
    for (const file of fs.readdirSync(coverage)) {
      const { result } = JSON.parse(fs.readFileSync(path.join(coverage, file), 'utf8')) as { result: Script[] };
      const shared = result.find((script) => script.url === url);
      if (shared) return shared.functions.find((fn) => fn.functionName === 'isMacosMetadata')?.ranges[0].count ?? 0;
    }
    return 0;
  }
  before(s);
  const clean = callsAfter();
  before(s);
  put(path.join(s.attestation, '.DS_Store'));
  put(path.join(s.attestation, '._probe.json'));
  assert.ok(callsAfter() >= clean + 2, 'pass both added files through macos-metadata.ts');
});

// REQ-BLD-217 --------------------------------------------------------------------

// The validator's diagnostics support REQ-HRN-071 and REQ-HRN-073. The
// reviewer and compliance verifier themselves require separate behavioural tests.
test('REQ-BLD-217 invalid check:leaks arguments report the count or position and remedy without echoing input', (t) => {
  const s = sandbox(t);
  for (const args of [['--probe-MARKER81'], [], ['--before', '--after']]) {
    const r = leak(s, args);
    assertExit(r, 2);
    assertOmits(r, 'MARKER81');
    assertNames(r, '--before', '--after', '--help');
    assert.match(r.out, /expect|exactly one|invalid|requires?|unknown/i);
    assert.match(r.out, /(?:run|use|see).*--help/i);
    assert.match(r.out, new RegExp(`\\b${args.length}\\b`), r.out);
  }
});

function rejectState(s: Sandbox, content: string, reason: RegExp): void {
  const file = put(statePath(s.tmp, s.repo), content);
  const r = leak(s, ['--after']);
  assertExit(r, 2);
  assertNames(r, path.basename(file), 'REQ-BLD-217', '--before', 'npm run check');
  assertOmits(r, 'MARKER81');
  assert.match(r.out, reason, r.out);
}

test('REQ-BLD-217 invalid JSON reports the state file and recovery without a parser excerpt', (t) => {
  const s = sandbox(t);
  before(s);
  rejectState(s, 'MARKER81 invalid state', /\bJSON\b/);
});

test('REQ-BLD-217 foreign state reports a root mismatch and recovery without the foreign root', (t) => {
  const s = sandbox(t);
  before(s);
  const state = JSON.parse(fs.readFileSync(statePath(s.tmp, s.repo), 'utf8'));
  rejectState(s, JSON.stringify({ ...state, root: path.join(s.tmp, 'MARKER81') }), /mismatch|another|different|foreign|does not match/i);
});

test('REQ-BLD-217 state requires all watched listings as a record of string arrays', (t) => {
  const s = sandbox(t);
  // Keep every listing empty: accepting a broken snapshot would silently pass.
  const emptyHome = fs.mkdtempSync(path.join(s.tmp, 'empty-'));
  s.env.HOME = emptyHome;
  s.env.USERPROFILE = emptyHome;
  if (IS_WINDOWS) {
    s.env.APPDATA = path.join(emptyHome, 'AppData', 'Roaming');
    s.env.LOCALAPPDATA = path.join(emptyHome, 'AppData', 'Local');
  }
  before(s);
  const state = JSON.parse(fs.readFileSync(statePath(s.tmp, s.repo), 'utf8')) as { root: string; listings: Record<string, string[]> };
  function reject(listings: unknown): void {
    rejectState(s, JSON.stringify({ ...state, listings }), /listing|shape|format|missing|invalid/i);
  }
  reject([]);
  reject({});
  reject({ ...state.listings, 'working tree': 'MARKER81' });
  reject({ ...state.listings, 'working tree': [1] });
  for (const key of Object.keys(state.listings)) {
    const partial = { ...state.listings };
    delete partial[key];
    reject(partial);
  }
});

test('REQ-BLD-217 check:leaks --after with no state file exits 2 naming the state file and the action', (t) => {
  const s = sandbox(t);
  const r = leak(s, ['--after']);
  assertExit(r, 2);
  assertNames(r, path.basename(statePath(s.tmp, s.repo)), '--before', 'npm run check');
});

test('REQ-BLD-217 check:leaks --after with an unreadable state file exits 2 naming the state file', (t) => {
  const s = sandbox(t);
  const state = put(statePath(s.tmp, s.repo), 'not json\n');
  const r = leak(s, ['--after']);
  assertExit(r, 2);
  assertNames(r, path.basename(state));
});

test('REQ-BLD-217 check:leaks --after with a state file recorded for another repository root exits 2', (t) => {
  const s = sandbox(t);
  const other = fixtureRepo(t, { 'README.md': '# another root\n' });
  before(s, other);
  const otherState = statePath(s.tmp, other);
  assert.equal(fs.existsSync(otherState), true, `--before in the other repository wrote ${otherState}`);
  const state = statePath(s.tmp, s.repo);
  fs.copyFileSync(otherState, state);
  const r = leak(s, ['--after']);
  assertExit(r, 2);
  assertNames(r, path.basename(state));
});

test('REQ-BLD-217 check:leaks reports the path, Git failure and remedy in both modes outside a repository', (t) => {
  const s = sandbox(t);
  const cwd = fs.mkdtempSync(path.join(s.tmp, 'outside-repo-'));
  for (const mode of ['--before', '--after']) {
    const r = leak(s, [mode], cwd);
    assertExit(r, 3);
    assertNames(r, 'REQ-BLD-217', mode, path.basename(cwd), 'git rev-parse');
    assert.match(r.out, /git rev-parse[^\n]*failed/i);
    assert.match(r.out, /Action:[^\n]*readable[^\n]*writable[^\n]*npm run check/);
  }
});

// Deny HOME in the CLI process even on Windows and as root, where chmod
// cannot reliably prevent a read. Git still runs against the fixture.
function assertRestrictedRead(s: Sandbox, mode: '--before' | '--after'): void {
  // Windows TEMP can use a short path. Resolve .git from the same path we grant.
  const cwd = fs.realpathSync.native(s.repo);
  const args = [
    '--permission',
    '--allow-child-process',
    '--allow-fs-read=' + REPO_ROOT,
    '--allow-fs-read=' + cwd,
    '--allow-fs-read=' + s.tmp,
    '--allow-fs-write=' + s.tmp,
    LEAK_CHECK,
    mode,
  ];
  const r = spawnSync(process.execPath, args, { cwd, env: s.env, encoding: 'utf8', timeout: 60_000 });
  assert.ifError(r.error);
  assert.equal(r.status, 3, r.stderr);
  assert.ok(r.stderr.includes(mode) && r.stderr.includes(s.home), r.stderr);
  assert.match(r.stderr, /REQ-BLD-217[^\n]*--allow-fs-read/, r.stderr);
  assert.match(r.stderr, /Action:[^\n]*readable[^\n]*writable[^\n]*npm run check/, r.stderr);
}

test('REQ-BLD-217 check:leaks --before exits 3 naming the path, the error and the action when a watched directory cannot be read', (t) => {
  const s = sandbox(t);
  assertRestrictedRead(s, '--before');
  if (!IS_WINDOWS && !IS_ROOT) {
    fs.chmodSync(s.attestation, 0o000);
    try {
      const r = leak(s, ['--before']);
      assertExit(r, 3);
      assertNames(r, 'agent-attestation');
      assert.match(r.out, /\b(EACCES|EPERM)\b/, `expected the output to hold the error:\n${r.out}`);
      assert.match(r.out, /Action:[^\n]*readable[^\n]*npm run check/, `expected the output to hold the action:\n${r.out}`);
    } finally {
      fs.chmodSync(s.attestation, 0o755);
    }
  }
});

test('REQ-BLD-217 check:leaks --after exits 3 naming the path, the error and the action when a watched directory cannot be read', (t) => {
  const s = sandbox(t);
  before(s);
  assertRestrictedRead(s, '--after');
  if (!IS_WINDOWS && !IS_ROOT) {
    fs.chmodSync(s.attestation, 0o000);
    try {
      const r = leak(s, ['--after']);
      assertExit(r, 3);
      assertNames(r, 'agent-attestation');
      assert.match(r.out, /\b(EACCES|EPERM)\b/, `expected the output to hold the error:\n${r.out}`);
      assert.match(r.out, /Action:[^\n]*readable[^\n]*npm run check/, `expected the output to hold the action:\n${r.out}`);
    } finally {
      fs.chmodSync(s.attestation, 0o755);
    }
  }
});

// REQ-HRN-306 --------------------------------------------------------------------

test('REQ-HRN-306, REQ-BLD-215 existing metadata in agent-attestation stays out of the snapshot and the report', (t) => {
  const s = sandbox(t);
  const names = ['.DS_Store', '._probe.json'];
  for (const name of names) put(path.join(s.attestation, name));
  before(s);
  const text = fs.readFileSync(statePath(s.tmp, s.repo), 'utf8');
  for (const name of names) assert.ok(!text.includes(name), `metadata in --before state: ${name}`);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, ...names, 'REQ-HRN-306');
  for (const name of names) assert.ok(fs.existsSync(path.join(s.attestation, name)));
});

const MISNAMED = ['probe.json', 'measure.json', `${SESSION_A}.stop.json`, `${SESSION_B.toUpperCase()}.JSON`, '00000000-0000-4000-8000-000000000010.json'];

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Asserts `--after` exited 1 naming each misnamed file with REQ-HRN-306 and a command that removes it. */
function assertMisnamedReported(r: Run, names: string[]): void {
  assertExit(r, 1);
  assert.match(r.out, /REQ-HRN-306/, `expected the output to name REQ-HRN-306:\n${r.out}`);
  for (const name of names) {
    const removal = new RegExp(`\\b(rm|Remove-Item|del)\\b[^\\n]*${escapeRegExp(name)}`);
    assert.match(r.out, removal, `expected a command that removes ${name}:\n${r.out}`);
  }
}

test('REQ-HRN-306 misnamed files in agent-attestation before --before fail check:leaks --after, each named with a command that removes it', (t) => {
  const s = sandbox(t);
  for (const name of MISNAMED) put(path.join(s.attestation, name), '{}\n');
  before(s);
  assertMisnamedReported(leak(s, ['--after']), MISNAMED);
});

test('REQ-HRN-306 misnamed files added to agent-attestation after --before fail check:leaks --after, each named with a command that removes it', (t) => {
  const s = sandbox(t);
  before(s);
  for (const name of MISNAMED) put(path.join(s.attestation, name), '{}\n');
  assertMisnamedReported(leak(s, ['--after']), MISNAMED);
});

test('REQ-HRN-306 real <UUID>.json session files in agent-attestation pass check:leaks --after', (t) => {
  const s = sandbox(t);
  put(path.join(s.attestation, `${SESSION_A}.json`), '{}\n');
  put(path.join(s.attestation, `${SESSION_B}.json`), '{}\n');
  before(s);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, 'REQ-HRN-306');
});

// REQ-HRN-307 --------------------------------------------------------------------

/** A lowercase, non-test-pattern UUID numbered `n`. */
function sessionId(n: number): string {
  return `5e1d0c2b-9a8f-4e7d-8c6b-${n.toString(16).padStart(12, '0')}`;
}

test('REQ-HRN-307 session files last modified more than 30 days before are reported by name without failing or being deleted', (t) => {
  const s = sandbox(t);
  const old = [1, 2, 3].map((n) => put(path.join(s.attestation, `${sessionId(n)}.json`), '{}\n'));
  for (const file of old) setMtimeDaysAgo(file, 31);
  put(path.join(s.attestation, `${SESSION_A}.json`), '{}\n');
  before(s);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertNames(r, 'REQ-HRN-307', ...old.map((f) => path.basename(f)));
  assertOmits(r, `${SESSION_A}.json`);
  for (const file of old) assert.equal(fs.existsSync(file), true, `${file} is still there`);
});

test('REQ-HRN-307 the old session files report gives their count and the names of ten of them', (t) => {
  const s = sandbox(t);
  const old = Array.from({ length: 12 }, (_, i) => put(path.join(s.attestation, `${sessionId(i + 1)}.json`), '{}\n'));
  for (const file of old) setMtimeDaysAgo(file, 31);
  before(s);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertNames(r, 'REQ-HRN-307');
  assert.match(r.out, /\b12\b/, `expected the output to give the count 12:\n${r.out}`);
  const named = old.filter((f) => r.out.includes(path.basename(f)));
  assert.equal(named.length, 10, `expected ten of the twelve names; got ${named.length}:\n${r.out}`);
  for (const file of old) assert.equal(fs.existsSync(file), true, `${file} is still there`);
});

test('REQ-HRN-307 a session file last modified 29 days before is not reported', (t) => {
  const s = sandbox(t);
  const recent = put(path.join(s.attestation, `${sessionId(29)}.json`), '{}\n');
  setMtimeDaysAgo(recent, 29);
  before(s);
  const r = leak(s, ['--after']);
  assertExit(r, 0);
  assertOmits(r, path.basename(recent));
});
