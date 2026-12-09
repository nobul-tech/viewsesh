// Integration tests for `npm run ci:secret-scan` and `npm run secret-scan`
// (tools/ci/src/secret-scan.ts), RFC-0008 REQ-BLD-090 and REQ-BLD-092 and
// their Test plan rows. Each test builds a throwaway git repository with a
// fake token planted where the row says, then runs the script as a child of
// this test's Node, with the real gitleaks the pins name (or the one on
// PATH). The tokens are built at run time (git-fixture.ts), so no file of
// this repository holds one; a run's output is checked for the token text,
// and failure messages show `<token>` in its place.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { before, test } from 'node:test';
import { findTool } from '../../src/pins.ts';
import {
  checkout,
  cleanEnv,
  commitAll,
  commitFiles,
  commitMerge,
  fakeToken,
  fixtureRepo,
  git,
  head,
  mergeExpectingConflict,
  newBranch,
  REPO_ROOT,
  removeFiles,
  tempDir,
  tokenLine,
  writeFiles,
} from '../git-fixture.ts';

const SCRIPT = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'secret-scan.ts');
const FETCH_COMMAND = 'npm run ci:fetch-tool -- gitleaks';
const GITLEAKS = findTool('gitleaks');

before(() => {
  assert.ok(GITLEAKS !== undefined, `these tests run the real gitleaks, which is not installed: run \`${FETCH_COMMAND}\` first`);
});

type Env = Record<string, string | undefined>;

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the script with `args` from the repository root, as npm runs it. */
function scan(args: string[], env: Env = cleanEnv()): Run {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: REPO_ROOT, env, encoding: 'utf8', timeout: 120_000 });
  assert.equal(r.error, undefined, `the script did not run: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** The run's exit code and output for a failure message, each token replaced by `<token>`. */
function describeRun(r: Run, tokens: string[] = []): string {
  let text = `status ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`;
  for (const token of tokens) text = text.split(token).join('<token>');
  return text;
}

/** Asserts the token text appears in neither stdout nor stderr (gitleaks `--redact`). */
function assertRedacted(r: Run, token: string): void {
  assert.equal(r.stdout.includes(token), false, 'the token text is absent from stdout');
  assert.equal(r.stderr.includes(token), false, 'the token text is absent from stderr');
}

/** Asserts a clean result: exit 0, `no secrets found` on stderr, no finding line on stdout. */
function assertClean(r: Run, tokens: string[] = []): void {
  assert.equal(r.status, 0, describeRun(r, tokens));
  assert.ok(r.stderr.includes('no secrets found'), `expected "no secrets found" on stderr; ${describeRun(r, tokens)}`);
  assert.equal(r.stdout.trim(), '', `expected no finding on stdout; ${describeRun(r, tokens)}`);
}

/** Asserts gitleaks itself finds a secret in `target`, so a passing scan is not vacuous. */
function assertGitleaksFinds(repo: string, target: string): void {
  const r = spawnSync(GITLEAKS as string, ['dir', '--no-banner', '--redact', '--config', path.join(repo, '.gitleaks.toml'), target], {
    env: cleanEnv(),
    encoding: 'utf8',
  });
  assert.equal(r.status, 1, `precondition: gitleaks finds the planted token in ${target} (exit ${r.status})`);
}

/** The number of worktrees `git worktree list` shows for `repo`. */
function worktreeCount(repo: string): number {
  return git(repo, ['worktree', 'list', '--porcelain'])
    .split('\n')
    .filter((line) => line.startsWith('worktree ')).length;
}

/** The environment with TMPDIR, TEMP and TMP all set to `dir`, so os.tmpdir() of the child is `dir`. */
function envWithTemp(dir: string): Env {
  return { ...cleanEnv(), TMPDIR: dir, TEMP: dir, TMP: dir };
}

/** The environment with no gitleaks: an empty tools directory and a PATH of one empty directory. */
function envWithoutGitleaks(t: TestContext): Env {
  const dir = tempDir(t, 'viewsesh-no-gitleaks-');
  const tools = path.join(dir, 'tools');
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(tools);
  fs.mkdirSync(bin);
  const env = cleanEnv();
  for (const key of Object.keys(env)) {
    if (key.toUpperCase() === 'PATH') delete env[key];
  }
  env.VIEWSESH_TOOLS_DIR = tools;
  env.PATH = bin;
  if (process.platform === 'win32') env.Path = bin;
  return env;
}

/**
 * A repository whose `config/creds.env`, holding a token, is committed in
 * `start`; `end` adds a clean file. The range `start..end` leaves the token
 * out, so only the scan of the tree at `end` can find it.
 */
function trackedTokenRepo(t: TestContext, attributes?: string): { repo: string; start: string; end: string; token: string } {
  const repo = fixtureRepo(t);
  const token = fakeToken();
  const files: Record<string, string> = { 'config/creds.env': tokenLine(token) };
  if (attributes !== undefined) files['.gitattributes'] = attributes;
  const start = commitFiles(repo, files, 'add the credentials file');
  const end = commitFiles(repo, { 'docs/readme.txt': 'clean\n' }, 'add a clean file');
  return { repo, start, end, token };
}

test("REQ-BLD-090 a token added only in a merge commit's conflict resolution, then removed, exits 1 naming the file and the merge commit", (t) => {
  const repo = fixtureRepo(t, { 'notes.txt': 'base\n' });
  const base = head(repo);
  newBranch(repo, 'side');
  commitFiles(repo, { 'notes.txt': 'side\n' }, 'side change');
  checkout(repo, 'main');
  commitFiles(repo, { 'notes.txt': 'main\n' }, 'main change');
  mergeExpectingConflict(repo, 'side', 'notes.txt');
  const token = fakeToken();
  const merge = commitMerge(repo, { 'notes.txt': `resolved\n${tokenLine(token)}` });
  const end = commitFiles(repo, { 'notes.txt': 'resolved\n' }, 'remove the token');

  const r = scan([`${base}..${end}`, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.ok(r.stdout.includes(`github-pat notes.txt:2 (commit ${merge.slice(0, 12)})`), `expected the merge's finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a token added and removed by ordinary commits inside the range exits 1, naming the file and the commit that added it', (t) => {
  const repo = fixtureRepo(t);
  const base = head(repo);
  const token = fakeToken();
  const added = commitFiles(repo, { 'leak.env': tokenLine(token) }, 'add a token');
  removeFiles(repo, ['leak.env']);
  const end = commitFiles(repo, { 'clean.txt': 'clean\n' }, 'remove the token');

  const r = scan([`${base}..${end}`, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.ok(r.stdout.includes(`github-pat leak.env:1 (commit ${added.slice(0, 12)})`), `expected the finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a token in a tracked file committed before the range exits 1 through the scan of the tree', (t) => {
  const { repo, start, end, token } = trackedTokenRepo(t);
  const r = scan([`${start}..${end}`, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.match(r.stdout, /^github-pat [^\n]*creds\.env:1$/m, `expected the tree's finding, with no commit, on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a tracked file under a generated export-ignore attribute is still scanned', (t) => {
  const { repo, start, end, token } = trackedTokenRepo(t, 'config/creds.env export-ignore\n');
  assert.equal(
    git(repo, ['check-attr', 'export-ignore', '--', 'config/creds.env']),
    'config/creds.env: export-ignore: set',
    'precondition: the attribute is set',
  );
  const r = scan([`${start}..${end}`, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.match(r.stdout, /^github-pat [^\n]*creds\.env:1$/m, `expected the tree's finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a token only in an ignored, untracked file, with a clean range, exits 0 and reports no secrets found', (t) => {
  const repo = fixtureRepo(t, { '.gitignore': 'local/\n' });
  const base = head(repo);
  const end = commitFiles(repo, { 'docs/readme.txt': 'clean\n' }, 'add a clean file');
  const token = fakeToken();
  writeFiles(repo, { 'local/secret.env': tokenLine(token) });
  assert.equal(git(repo, ['status', '--porcelain']), '', 'precondition: the token file is ignored and untracked');
  assertGitleaksFinds(repo, path.join(repo, 'local', 'secret.env'));

  const r = scan([`${base}..${end}`, '--repo', repo]);
  assertClean(r, [token]);
  assertRedacted(r, token);
});

test('REQ-BLD-090 one revision as the range scans the whole history up to it', (t) => {
  const repo = fixtureRepo(t);
  const token = fakeToken();
  const added = commitFiles(repo, { 'leak.env': tokenLine(token) }, 'add a token');
  removeFiles(repo, ['leak.env']);
  commitAll(repo, 'remove the token');
  const end = commitFiles(repo, { 'clean.txt': 'clean\n' }, 'add a clean file');

  const r = scan([end, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.ok(r.stdout.includes(`github-pat leak.env:1 (commit ${added.slice(0, 12)})`), `expected the finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a range scan leaves no worktree in the repository, no change in its working tree and no temporary directory', (t) => {
  const { repo, start, end, token } = trackedTokenRepo(t);
  const temp = tempDir(t, 'viewsesh-scan-temp-');

  const found = scan([`${start}..${end}`, '--repo', repo], envWithTemp(temp));
  assert.equal(found.status, 1, describeRun(found, [token]));
  assert.equal(worktreeCount(repo), 1, 'only the repository itself is a worktree after a scan with a finding');
  assert.deepEqual(fs.readdirSync(temp), [], 'no temporary file or directory is left after a scan with a finding');

  removeFiles(repo, ['config/creds.env']);
  const clean = commitAll(repo, 'remove the credentials file');
  const passed = scan([`${end}..${clean}`, '--repo', repo], envWithTemp(temp));
  assertClean(passed, [token]);
  assert.equal(worktreeCount(repo), 1, 'only the repository itself is a worktree after a clean scan');
  assert.deepEqual(fs.readdirSync(temp), [], 'no temporary file or directory is left after a clean scan');
  assert.equal(git(repo, ['status', '--porcelain']), '', 'the working tree is unchanged');
});

test('REQ-BLD-090 no range and no --staged prints usage on stderr and exits 2', (t) => {
  const repo = fixtureRepo(t);
  const r = scan(['--repo', repo]);
  assert.equal(r.status, 2, describeRun(r));
  assert.match(r.stderr, /usage/i);
});

test('REQ-BLD-090 a range together with --staged exits 2', (t) => {
  const repo = fixtureRepo(t);
  const r = scan(['--staged', 'HEAD', '--repo', repo]);
  assert.equal(r.status, 2, describeRun(r));
});

test('REQ-BLD-090 a symmetric-difference range (a...b) exits 2', (t) => {
  const repo = fixtureRepo(t);
  const first = head(repo);
  const second = commitFiles(repo, { 'clean.txt': 'clean\n' }, 'add a clean file');
  const r = scan([`${first}...${second}`, '--repo', repo]);
  assert.equal(r.status, 2, describeRun(r));
});

test('REQ-BLD-090 a repository without .gitleaks.toml exits 2 naming the file, for a range and for --staged', (t) => {
  const repo = fixtureRepo(t);
  removeFiles(repo, ['.gitleaks.toml']);
  const end = commitAll(repo, 'remove the configuration');
  for (const args of [[end], ['--staged']]) {
    const r = scan([...args, '--repo', repo]);
    assert.equal(r.status, 2, `${args.join(' ')}: ${describeRun(r)}`);
    assert.ok(r.stderr.includes('.gitleaks.toml'), `${args.join(' ')}: expected stderr to name .gitleaks.toml; ${describeRun(r)}`);
  }
});

test('REQ-BLD-090 --help prints usage on stdout and exits 0', () => {
  const r = scan(['--help']);
  assert.equal(r.status, 0, describeRun(r));
  assert.match(r.stdout, /usage/i);
  for (const option of ['--staged', '--repo']) assert.ok(r.stdout.includes(option), `expected the usage to name ${option}; ${describeRun(r)}`);
});

test('REQ-BLD-090 with no gitleaks installed, a range scan exits 3 and names the command that fetches it', (t) => {
  const repo = fixtureRepo(t);
  const r = scan([head(repo), '--repo', repo], envWithoutGitleaks(t));
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes(FETCH_COMMAND), `expected stderr to name ${FETCH_COMMAND}; ${describeRun(r)}`);
});

test('REQ-BLD-092 --staged with a staged token exits 1, naming the file, redacted', (t) => {
  const repo = fixtureRepo(t);
  const token = fakeToken();
  writeFiles(repo, { 'staged.env': tokenLine(token) });
  git(repo, ['add', 'staged.env']);

  const r = scan(['--staged', '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.match(r.stdout, /^github-pat staged\.env:1$/m, `expected the staged finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-092 --staged with a clean stage exits 0 and reports no secrets found, while an unstaged token stays out of the scan', (t) => {
  const repo = fixtureRepo(t);
  writeFiles(repo, { 'clean.txt': 'clean\n' });
  git(repo, ['add', 'clean.txt']);
  const token = fakeToken();
  writeFiles(repo, { 'unstaged.env': tokenLine(token) });
  assertGitleaksFinds(repo, path.join(repo, 'unstaged.env'));

  const r = scan(['--staged', '--repo', repo]);
  assertClean(r, [token]);
  assertRedacted(r, token);
});

test('REQ-BLD-092 with no gitleaks installed, --staged exits 3 and names the command that fetches it', (t) => {
  const repo = fixtureRepo(t);
  writeFiles(repo, { 'clean.txt': 'clean\n' });
  git(repo, ['add', 'clean.txt']);
  const r = scan(['--staged', '--repo', repo], envWithoutGitleaks(t));
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes(FETCH_COMMAND), `expected stderr to name ${FETCH_COMMAND}; ${describeRun(r)}`);
});
