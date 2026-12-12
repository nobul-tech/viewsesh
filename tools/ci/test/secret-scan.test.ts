// Unit tests for the pure parts of tools/ci/src/secret-scan.ts (RFC-0008
// REQ-BLD-090, REQ-BLD-092): the gitleaks argv of each scan, the command
// line, the range check, the finding lines, the report reader and the child
// environment. The integration tests in integration/secret-scan.test.ts run
// the script with the real gitleaks.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { formatFinding, gitleaksArgs, LOG_OPTS, parseCli, rangeRevisions, readReport, scanEnv } from '../src/secret-scan.ts';

const CONFIG = path.join('repo', '.gitleaks.toml');
const REPORT = path.join('temp', 'report.json');
const REPO = path.join('work', 'repo');

/** Asserts `argv` holds every flag each gitleaks run takes, values right after their flags. */
function assertCommonFlags(argv: string[]): void {
  for (const flag of ['--no-banner', '--redact']) assert.ok(argv.includes(flag), `expected ${flag} in ${argv.join(' ')}`);
  for (const [flag, value] of [
    ['--config', CONFIG],
    ['--report-format', 'json'],
    ['--report-path', REPORT],
  ]) {
    const at = argv.indexOf(flag);
    assert.ok(at >= 0, `expected ${flag} in ${argv.join(' ')}`);
    assert.equal(argv[at + 1], value, `expected ${flag} ${value}`);
  }
}

/** A new empty directory under os.tmpdir(), removed after the test. */
function tempDir(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-secret-scan-unit-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('REQ-BLD-090 the range scan runs gitleaks git with the common flags, one --log-opts argument holding the merge options and the range, then the repository', () => {
  const argv = gitleaksArgs('git-range', { config: CONFIG, reportPath: REPORT, target: REPO, range: 'abc..def' });
  assert.equal(argv[0], 'git');
  assertCommonFlags(argv);
  const logOpts = argv.filter((a) => a.startsWith('--log-opts'));
  assert.deepEqual(logOpts, ['--log-opts=--full-history --diff-merges=first-parent abc..def']);
  assert.equal(LOG_OPTS, '--full-history --diff-merges=first-parent');
  assert.equal(argv.at(-1), REPO);
  assert.equal(argv.includes('--staged'), false);
});

test('REQ-BLD-090 the range scan needs a range', () => {
  assert.throws(() => gitleaksArgs('git-range', { config: CONFIG, reportPath: REPORT, target: REPO }), /needs a range/);
});

test('REQ-BLD-090 the tree scan runs gitleaks dir with the common flags, then the directory, and no log options', () => {
  const tree = path.join('temp', 'tree');
  const argv = gitleaksArgs('dir', { config: CONFIG, reportPath: REPORT, target: tree, range: 'ignored' });
  assert.equal(argv[0], 'dir');
  assertCommonFlags(argv);
  assert.equal(argv.at(-1), tree);
  assert.equal(
    argv.some((a) => a.startsWith('--log-opts') || a === 'ignored'),
    false,
  );
  assert.equal(argv.length, 10);
});

test('REQ-BLD-092 the staged scan runs gitleaks git --staged with the common flags, then the repository, and no log options', () => {
  const argv = gitleaksArgs('staged', { config: CONFIG, reportPath: REPORT, target: REPO, range: 'ignored' });
  assert.deepEqual(argv.slice(0, 2), ['git', '--staged']);
  assertCommonFlags(argv);
  assert.equal(argv.at(-1), REPO);
  assert.equal(
    argv.some((a) => a.startsWith('--log-opts') || a === 'ignored'),
    false,
  );
  assert.equal(argv.length, 11);
});

test('REQ-BLD-090 rangeRevisions returns both revisions of <a>..<b>, or the one revision', () => {
  assert.deepEqual(rangeRevisions('abc..def'), ['abc', 'def']);
  assert.deepEqual(rangeRevisions('HEAD~2..HEAD'), ['HEAD~2', 'HEAD']);
  assert.deepEqual(rangeRevisions('HEAD'), ['HEAD']);
  assert.deepEqual(rangeRevisions('refs/heads/main'), ['refs/heads/main']);
});

test('REQ-BLD-090 rangeRevisions rejects ranges of another shape, whitespace and leading dashes', () => {
  for (const range of ['a...b', 'a..', '..b', '..', 'a..b..c', '', 'a b', 'a..b c', 'a\tb', '--all', 'a..--output=x', '-x..b']) {
    assert.equal(rangeRevisions(range), undefined, `expected ${JSON.stringify(range)} to be rejected`);
  }
});

test('REQ-BLD-090 parseCli reads a range, resolves --repo against the working directory and defaults it to that directory', () => {
  const cwd = path.resolve('somewhere');
  assert.deepEqual(parseCli(['a..b', '--repo', 'repo'], cwd), { kind: 'range', repo: path.join(cwd, 'repo'), range: 'a..b', revisions: ['a', 'b'] });
  assert.deepEqual(parseCli(['HEAD'], cwd), { kind: 'range', repo: cwd, range: 'HEAD', revisions: ['HEAD'] });
  const absolute = path.resolve('elsewhere', 'repo');
  assert.deepEqual(parseCli(['--repo', absolute, 'HEAD'], cwd), { kind: 'range', repo: absolute, range: 'HEAD', revisions: ['HEAD'] });
});

test('REQ-BLD-092 parseCli reads --staged, with and without --repo', () => {
  const cwd = path.resolve('somewhere');
  assert.deepEqual(parseCli(['--staged'], cwd), { kind: 'staged', repo: cwd });
  assert.deepEqual(parseCli(['--staged', '--repo', 'repo'], cwd), { kind: 'staged', repo: path.join(cwd, 'repo') });
});

test('REQ-BLD-090 parseCli reads --help before anything else', () => {
  assert.deepEqual(parseCli(['--help'], '.'), { kind: 'help' });
  assert.deepEqual(parseCli(['a...b', '--help'], '.'), { kind: 'help' });
});

test('REQ-BLD-090 parseCli returns a usage error for no range, two ranges, a range with --staged, a bad range, an unknown option or --repo without a value', () => {
  for (const argv of [[], ['a..b', 'c..d'], ['--staged', 'HEAD'], ['a...b'], ['--all'], ['HEAD', '--verbose'], ['HEAD', '--repo']]) {
    const cli = parseCli(argv, '.');
    assert.equal(cli.kind, 'usage', `expected a usage error for ${JSON.stringify(argv)}`);
    assert.ok(cli.kind === 'usage' && cli.message.length > 0, 'the usage error says what is wrong');
  }
});

test('REQ-BLD-090 formatFinding prints the rule, file and line, and the first 12 characters of a commit when there is one', () => {
  assert.equal(
    formatFinding({ RuleID: 'github-pat', File: 'a/b.env', StartLine: 4, Commit: '0123456789abcdef0123' }),
    'github-pat a/b.env:4 (commit 0123456789ab)',
  );
  assert.equal(formatFinding({ RuleID: 'github-pat', File: 'a/b.env', StartLine: 4 }), 'github-pat a/b.env:4');
  assert.equal(formatFinding({ RuleID: 'github-pat', File: 'a/b.env', StartLine: 4, Commit: '' }), 'github-pat a/b.env:4');
});

test('REQ-BLD-090 readReport returns the findings of a JSON array, and undefined for a missing file, text that is no JSON, or JSON that is no array', (t) => {
  const dir = tempDir(t);
  const write = (name: string, text: string): string => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, text);
    return file;
  };
  const finding = { RuleID: 'r', File: 'f', StartLine: 1, Commit: '' };
  assert.deepEqual(readReport(write('one.json', JSON.stringify([finding]))), [finding]);
  assert.deepEqual(readReport(write('none.json', '[]')), []);
  assert.equal(readReport(path.join(dir, 'missing.json')), undefined);
  assert.equal(readReport(write('text.json', 'not json')), undefined);
  assert.equal(readReport(write('object.json', '{"findings":[]}')), undefined);
});

test('REQ-BLD-090 scanEnv removes every GIT_ variable for a range scan and keeps the rest', () => {
  const env = { GIT_DIR: 'x', GIT_INDEX_FILE: 'y', PATH: 'p', GITHUB_SHA: 'z' };
  assert.deepEqual(scanEnv(env, false), { PATH: 'p', GITHUB_SHA: 'z' });
  assert.deepEqual(env, { GIT_DIR: 'x', GIT_INDEX_FILE: 'y', PATH: 'p', GITHUB_SHA: 'z' }, 'the given environment is left as it is');
});

test('REQ-BLD-092 scanEnv keeps the environment as it is for a staged scan, GIT_INDEX_FILE included', () => {
  const env = { GIT_INDEX_FILE: 'y', PATH: 'p' };
  assert.deepEqual(scanEnv(env, true), { GIT_INDEX_FILE: 'y', PATH: 'p' });
});
