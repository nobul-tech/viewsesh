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
import { pathToFileURL } from 'node:url';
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
  gitRun,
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

// Added by the code writer (305f-15-6-scan-code): the failure paths of
// contract 2.4 and the brief, and the environment rules of each mode.

test('REQ-BLD-090 a token added in the range that stays in the tree is reported by both scans', (t) => {
  const repo = fixtureRepo(t);
  const base = head(repo);
  const token = fakeToken();
  const added = commitFiles(repo, { 'keep.env': tokenLine(token) }, 'add a token');
  const end = commitFiles(repo, { 'clean.txt': 'clean\n' }, 'add a clean file');

  const r = scan([`${base}..${end}`, '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.ok(r.stdout.includes(`github-pat keep.env:1 (commit ${added.slice(0, 12)})`), `expected the history's finding; ${describeRun(r, [token])}`);
  assert.match(r.stdout, /^github-pat [^\n]*keep\.env:1$/m, `expected the tree's finding, with no commit; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 an unknown revision at the end of the range exits 3 naming git rev-parse and its error, and leaves no temporary directory', (t) => {
  const repo = fixtureRepo(t);
  const temp = tempDir(t, 'viewsesh-scan-temp-');
  const r = scan([`${head(repo)}..no-such-branch`, '--repo', repo], envWithTemp(temp));
  assert.equal(r.status, 3, describeRun(r));
  const named = r.stderr.split('\n').find((line) => line.includes('rev-parse --verify no-such-branch^{commit} failed: '));
  assert.ok(named !== undefined, `expected stderr to name the git rev-parse command; ${describeRun(r)}`);
  assert.doesNotMatch(named, /failed: exit /, `expected git's own error text after the command; ${describeRun(r)}`);
  assert.deepEqual(fs.readdirSync(temp), [], 'no temporary file or directory is left');
  assert.equal(worktreeCount(repo), 1, 'no worktree is left');
});

test('REQ-BLD-090 an unknown revision at the start of the range exits 3 naming git rev-parse, where gitleaks alone would report a clean history', (t) => {
  const repo = fixtureRepo(t);
  const r = scan([`no-such-base..${head(repo)}`, '--repo', repo]);
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes('rev-parse --verify no-such-base^{commit} failed: '), `expected stderr to name the git rev-parse command; ${describeRun(r)}`);
  assert.equal(r.stderr.includes('no secrets found'), false, describeRun(r));
});

test('REQ-BLD-090 a branch named like a tracked file is scanned by its commit, where git log would stop on the ambiguous name', (t) => {
  const repo = fixtureRepo(t, { notes: 'a file whose name is also a branch\n' });
  const token = fakeToken();
  const added = commitFiles(repo, { 'leak.env': tokenLine(token) }, 'add a token');
  removeFiles(repo, ['leak.env']);
  commitAll(repo, 'remove the token');
  git(repo, ['branch', 'notes']);

  const r = scan(['notes', '--repo', repo]);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.ok(r.stdout.includes(`github-pat leak.env:1 (commit ${added.slice(0, 12)})`), `expected the finding on stdout; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

test('REQ-BLD-090 a failed git worktree add (a tracked blob missing) exits 3 naming the command, and leaves no worktree and no temporary directory', (t) => {
  const repo = fixtureRepo(t, { 'config/settings.txt': 'clean\n' });
  const start = head(repo);
  const end = commitFiles(repo, { 'docs/readme.txt': 'clean\n' }, 'add a clean file');
  // The blob exists only before the range, so the history scan never reads it; the checkout of the tree does.
  const blob = git(repo, ['rev-parse', `${end}:config/settings.txt`]);
  const object = path.join(repo, '.git', 'objects', blob.slice(0, 2), blob.slice(2));
  fs.chmodSync(object, 0o666);
  fs.rmSync(object);
  const temp = tempDir(t, 'viewsesh-scan-temp-');

  const r = scan([`${start}..${end}`, '--repo', repo], envWithTemp(temp));
  assert.equal(r.status, 3, describeRun(r));
  const named = r.stderr.split('\n').find((line) => line.includes(`worktree add --detach `) && line.includes(' failed: '));
  assert.ok(named !== undefined, `expected stderr to name the git worktree add command; ${describeRun(r)}`);
  assert.doesNotMatch(named, /failed: exit /, `expected git's own error text after the command; ${describeRun(r)}`);
  assert.deepEqual(fs.readdirSync(temp), [], 'no temporary file or directory is left');
  assert.equal(worktreeCount(repo), 1, 'no worktree is left');
});

test('REQ-BLD-090 a range scan removes GIT_* variables from git and gitleaks, so a caller GIT_REPLACE_REF_BASE swaps in no other commit', (t) => {
  const repo = fixtureRepo(t);
  const base = head(repo);
  // A commit holding a token, kept only as the replacement of the clean end
  // commit under a ref base that git reads only when GIT_REPLACE_REF_BASE names it.
  newBranch(repo, 'swap');
  const token = fakeToken();
  const swap = commitFiles(repo, { 'swap.env': tokenLine(token) }, 'the replacement');
  checkout(repo, 'main');
  const end = commitFiles(repo, { 'clean.txt': 'clean\n' }, 'add a clean file');
  git(repo, ['update-ref', `refs/viewsesh-swap/${end}`, swap]);
  git(repo, ['branch', '-D', 'swap']);
  const replaced = spawnSync('git', ['log', '-p', `${base}..${end}`], {
    cwd: repo,
    env: { ...cleanEnv(), GIT_REPLACE_REF_BASE: 'refs/viewsesh-swap/' },
    encoding: 'utf8',
  });
  assert.ok(replaced.stdout.includes('swap.env'), 'precondition: with GIT_REPLACE_REF_BASE set, git log shows the replacement');

  const r = scan([`${base}..${end}`, '--repo', repo], { ...cleanEnv(), GIT_REPLACE_REF_BASE: 'refs/viewsesh-swap/' });
  assertClean(r, [token]);
  assertRedacted(r, token);
});

test('REQ-BLD-090 an unreadable pins file exits 3 naming the file', (t) => {
  // A copy of the script beside a broken .github/tool-pins.json, three levels above its src directory.
  const root = tempDir(t, 'viewsesh-broken-pins-');
  const src = path.join(root, 'tools', 'ci', 'src');
  fs.mkdirSync(src, { recursive: true });
  for (const file of ['secret-scan.ts', 'pins.ts']) fs.copyFileSync(path.join(REPO_ROOT, 'tools', 'ci', 'src', file), path.join(src, file));
  fs.writeFileSync(path.join(root, 'package.json'), '{ "type": "module" }\n');
  fs.mkdirSync(path.join(root, '.github'));
  const pins = path.join(root, '.github', 'tool-pins.json');
  fs.writeFileSync(pins, 'not json\n');
  const repo = fixtureRepo(t);

  const r = spawnSync(process.execPath, [path.join(src, 'secret-scan.ts'), '--staged', '--repo', repo], { cwd: root, env: cleanEnv(), encoding: 'utf8' });
  assert.equal(r.status, 3, describeRun({ status: r.status, stdout: r.stdout, stderr: r.stderr }));
  assert.ok(r.stderr.includes(pins), `expected stderr to name ${pins}: ${r.stderr}`);
});

test('REQ-BLD-092 --staged scans the index that GIT_INDEX_FILE names, as a pre-commit hook may set it', (t) => {
  const repo = fixtureRepo(t);
  const token = fakeToken();
  writeFiles(repo, { 'hooked.env': tokenLine(token) });
  const index = path.join(repo, '.git', 'viewsesh-alt-index');
  fs.copyFileSync(path.join(repo, '.git', 'index'), index);
  const env = { ...cleanEnv(), GIT_INDEX_FILE: index };
  const added = spawnSync('git', ['-c', 'core.autocrlf=false', 'add', 'hooked.env'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(added.status, 0, `precondition: git add into the alternate index: ${added.stderr}`);
  assert.equal(gitRun(repo, ['diff', '--cached', '--name-only']).stdout.trim(), '', 'precondition: the default index stages nothing');

  const r = scan(['--staged', '--repo', repo], env);
  assert.equal(r.status, 1, describeRun(r, [token]));
  assert.match(r.stdout, /^github-pat hooked\.env:1$/m, `expected the finding from the alternate index; ${describeRun(r, [token])}`);
  assertRedacted(r, token);
});

/** What the stand-in gitleaks does for one subcommand: its exit code and the report it writes. */
interface FakeStep {
  exit: number;
  report: 'none' | 'empty' | 'finding';
  /** Removes the `.git` file of the scanned directory, so `git worktree remove` of that worktree fails. */
  breakWorktree?: boolean;
}

// Preloaded into every Node process of the scan. Run as gitleaks, Node takes
// the subcommand (`git` or `dir`) for its script, so argv[1] ends in a plan
// key: the module then writes the report the plan gives for that subcommand
// and exits with the plan's code before Node looks for the script. The scan
// script itself, whose argv[1] is secret-scan.ts, goes on as usual.
const FAKE_GITLEAKS_MODULE = `import fs from 'node:fs';
import path from 'node:path';
const plan = JSON.parse(process.env.VIEWSESH_FAKE_GITLEAKS);
const step = Object.hasOwn(plan, path.basename(process.argv[1] ?? '')) ? plan[path.basename(process.argv[1])] : undefined;
if (step !== undefined) {
  const report = process.argv[process.argv.indexOf('--report-path') + 1];
  if (step.report === 'empty') fs.writeFileSync(report, '[]');
  if (step.report === 'finding') fs.writeFileSync(report, JSON.stringify([{ RuleID: 'fake-rule', File: 'fake.env', StartLine: 3, Commit: '0123456789abcdef' }]));
  if (step.breakWorktree === true) fs.rmSync(path.join(process.argv.at(-1), '.git'));
  process.stderr.write('stand-in gitleaks failed on purpose\\n');
  process.exit(step.exit);
}
`;

/**
 * The environment of a scan whose gitleaks is a stand-in that follows `plan`:
 * this test's Node under the name gitleaks, first on PATH, with an empty
 * tools directory, and the module above preloaded through NODE_OPTIONS. On
 * macOS and Linux the name is a symbolic link, so a Node that loads its
 * libraries relative to its own path (Homebrew's) still finds them; on
 * Windows, where links need a privilege, it is a hard link or a copy of the
 * self-contained node.exe.
 */
function envWithFakeGitleaks(t: TestContext, plan: Record<string, FakeStep>): Env {
  const dir = tempDir(t, 'viewsesh-fake-gitleaks-');
  const bin = path.join(dir, 'bin');
  const tools = path.join(dir, 'tools');
  fs.mkdirSync(bin);
  fs.mkdirSync(tools);
  if (process.platform === 'win32') {
    const fake = path.join(bin, 'gitleaks.exe');
    try {
      fs.linkSync(process.execPath, fake);
    } catch {
      fs.copyFileSync(process.execPath, fake);
    }
  } else {
    fs.symlinkSync(process.execPath, path.join(bin, 'gitleaks'));
  }
  const preload = path.join(dir, 'fake-gitleaks.mjs');
  fs.writeFileSync(preload, FAKE_GITLEAKS_MODULE);
  const env = cleanEnv();
  const key = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  env[key] = [bin, env[key] ?? ''].join(path.delimiter);
  env.VIEWSESH_TOOLS_DIR = tools;
  env.VIEWSESH_FAKE_GITLEAKS = JSON.stringify(plan);
  env.NODE_OPTIONS = `--import="${pathToFileURL(preload).href}"`;
  return env;
}

test('REQ-BLD-090 a gitleaks run that writes no report exits 3 and says so', (t) => {
  const repo = fixtureRepo(t);
  const r = scan([head(repo), '--repo', repo], envWithFakeGitleaks(t, { git: { exit: 2, report: 'none' }, dir: { exit: 0, report: 'empty' } }));
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes('gitleaks git wrote no report'), `expected the missing report named; ${describeRun(r)}`);
  assert.ok(r.stderr.includes('stand-in gitleaks failed on purpose'), `expected gitleaks' own error text; ${describeRun(r)}`);
  assert.ok(!r.stderr.includes('no secrets found'), describeRun(r));
});

test('REQ-BLD-092 a gitleaks run that exits non-zero with an empty report exits 3 and says so', (t) => {
  const repo = fixtureRepo(t);
  const r = scan(['--staged', '--repo', repo], envWithFakeGitleaks(t, { git: { exit: 2, report: 'empty' } }));
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes('gitleaks git exited 2 with no finding'), `expected the failure named; ${describeRun(r)}`);
});

test('REQ-BLD-090 a finding in one scan and a failure in the other exit 1, printing the finding and the failure', (t) => {
  const repo = fixtureRepo(t);
  const r = scan([head(repo), '--repo', repo], envWithFakeGitleaks(t, { git: { exit: 1, report: 'finding' }, dir: { exit: 2, report: 'none' } }));
  assert.equal(r.status, 1, describeRun(r));
  assert.equal(r.stdout, 'fake-rule fake.env:3 (commit 0123456789ab)\n', describeRun(r));
  assert.ok(r.stderr.includes('gitleaks dir wrote no report'), `expected the tree scan's failure named; ${describeRun(r)}`);
});

test('REQ-BLD-090 a failed git worktree remove exits 3, names the command and how to prune the worktree, and leaves no temporary directory', (t) => {
  const repo = fixtureRepo(t);
  const temp = tempDir(t, 'viewsesh-scan-temp-');
  const env = {
    ...envWithFakeGitleaks(t, { git: { exit: 0, report: 'empty' }, dir: { exit: 0, report: 'empty', breakWorktree: true } }),
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
  };
  const r = scan([head(repo), '--repo', repo], env);
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes('worktree remove --force '), `expected the git worktree remove command named; ${describeRun(r)}`);
  assert.ok(r.stderr.includes(`git -C ${repo} worktree prune`), `expected the prune command named; ${describeRun(r)}`);
  assert.deepEqual(fs.readdirSync(temp), [], 'no temporary file or directory is left');
  git(repo, ['worktree', 'prune']);
  assert.equal(worktreeCount(repo), 1, 'the prune the message names removes the leftover worktree');
});

test('REQ-BLD-090 the stand-in gitleaks with clean reports gives exit 0, so the failure tests above test the script', (t) => {
  const repo = fixtureRepo(t);
  const r = scan([head(repo), '--repo', repo], envWithFakeGitleaks(t, { git: { exit: 0, report: 'empty' }, dir: { exit: 0, report: 'empty' } }));
  assertClean(r);
});
