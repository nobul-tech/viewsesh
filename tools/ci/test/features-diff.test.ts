// Unit tests for `tools/ci/src/features-diff.ts` (RFC-0008 REQ-BLD-048).
// Spawns the CLI against throwaway git repositories and PR body/event files so
// every check fails by assertion while the implementation does not yet exist.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { checkout, cleanEnv, commitAll, commitFiles, fixtureRepo, head, newBranch, REPO_ROOT, removeFiles, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'features-diff.ts');

interface Feature {
  id: string;
  title: string;
  requirements: string[];
  status: string;
  tests: string[];
  note?: string;
}

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

const F1: Feature = { id: 'F-TST-001', title: 'Alpha', requirements: ['REQ-TST-001'], status: 'failing', tests: ['tools/ci/test/a.test.ts'] };
const F2: Feature = { id: 'F-TST-002', title: 'Beta', requirements: ['REQ-TST-002'], status: 'failing', tests: ['tools/ci/test/b.test.ts'] };

function doc(features: Feature[]): string {
  return JSON.stringify({ version: 1, features }, null, 2) + '\n';
}

function runCli(args: string[]): Run {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env: cleanEnv(), encoding: 'utf8', timeout: 30_000 });
  assert.equal(r.error, undefined, `CLI did not run: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function out(r: Run): string {
  return `status=${r.status}\nstdout=${r.stdout}\nstderr=${r.stderr}`;
}

function writeTmp(t: TestContext, name: string, content: string): string {
  const file = path.join(tempDir(t, 'viewsesh-features-diff-body-'), name);
  fs.writeFileSync(file, content);
  return file;
}

function makeRange(t: TestContext, baseFeatures: Feature[], headFeatures: Feature[] | null): { repo: string; base: string; tip: string } {
  const repo = fixtureRepo(t, { 'docs/features.json': doc(baseFeatures) });
  const base = head(repo);
  newBranch(repo, 'feature/test');
  if (headFeatures === null) {
    removeFiles(repo, ['docs/features.json']);
    return { repo, base, tip: commitAll(repo, 'remove features.json') };
  }
  return { repo, base, tip: commitFiles(repo, { 'docs/features.json': doc(headFeatures) }, 'update features.json') };
}

function assertViolation(r: Run, needle: string): void {
  assert.equal(r.status, 1, out(r));
  assert.match(r.stderr, /REQ-BLD-048/, out(r));
  assert.ok(r.stderr.includes(needle), `expected "${needle}" in stderr; ${out(r)}`);
  assert.match(r.stderr, /Test changes/, out(r));
  assert.match(r.stderr, /Remediation/i, out(r));
}

test('REQ-BLD-048 removed feature fails unless listed under Test changes', (t) => {
  const { repo, base, tip } = makeRange(t, [F1, F2], [F2]);
  assertViolation(runCli(['--repo', repo, '--base', base, '--head', tip]), 'F-TST-001');
  const body = writeTmp(t, 'pr.md', '## Test changes\n- F-TST-001: retired feature\n');
  const listed = runCli(['--repo', repo, '--base', base, '--head', tip, '--pr-body-file', body]);
  assert.equal(listed.status, 0, out(listed));
});

test('REQ-BLD-048 changed requirements IDs fail unless listed under Test changes in event file', (t) => {
  const { repo, base, tip } = makeRange(t, [F1], [{ ...F1, requirements: ['REQ-TST-099'] }]);
  const emptyEvent = writeTmp(t, 'empty-event.json', JSON.stringify({ pull_request: { body: '' } }));
  const failed = runCli(['--repo', repo, '--base', base, '--head', tip, '--event-file', emptyEvent]);
  assertViolation(failed, 'F-TST-001');
  assert.match(failed.stderr, /requirements/i, out(failed));
  const listedEvent = writeTmp(t, 'listed-event.json', JSON.stringify({ pull_request: { body: '## Test changes\n- `F-TST-001`: moved to REQ-TST-099\n' } }));
  const listed = runCli(['--repo', repo, '--base', base, '--head', tip, '--event-file', listedEvent]);
  assert.equal(listed.status, 0, out(listed));
});

test('REQ-BLD-048 changed tests paths fail unless listed under Test changes', (t) => {
  const { repo, base, tip } = makeRange(t, [F1], [{ ...F1, tests: ['tools/ci/test/other.test.ts'] }]);
  const failed = runCli(['--repo', repo, '--base', base, '--head', tip]);
  assertViolation(failed, 'F-TST-001');
  assert.match(failed.stderr, /tests/i, out(failed));
  const body = writeTmp(t, 'pr.md', '### Test changes\n- F-TST-001: renamed test path\n');
  const listed = runCli(['--repo', repo, '--base', base, '--head', tip, '--pr-body-file', body]);
  assert.equal(listed.status, 0, out(listed));
});

test('REQ-BLD-048 deleting docs/features.json fails unless listed under Test changes', (t) => {
  const { repo, base, tip } = makeRange(t, [F1], null);
  const failed = runCli(['--repo', repo, '--base', base, '--head', tip]);
  assertViolation(failed, 'docs/features.json');
  assert.ok(failed.stderr.includes('F-TST-001'), out(failed));
  const body = writeTmp(t, 'pr.md', '## Test changes\n- `docs/features.json`: retired feature registry\n');
  const listed = runCli(['--repo', repo, '--base', base, '--head', tip, '--pr-body-file', body]);
  assert.equal(listed.status, 0, out(listed));
});

test('REQ-BLD-048 adding a feature or editing status, note or title passes without Test changes', (t) => {
  const updated: Feature = { ...F1, title: 'Alpha v2', status: 'passing', note: 'all green' };
  const { repo, base } = makeRange(t, [F1], [updated, F2]);
  const r = runCli(['--repo', repo, '--base', base]);
  assert.equal(r.status, 0, out(r));
});

test('REQ-BLD-048 unlisted second feature still fails when only the first is listed', (t) => {
  const { repo, base, tip } = makeRange(t, [F1, F2], [{ ...F2, tests: ['tools/ci/test/changed.test.ts'] }]);
  const body = writeTmp(
    t,
    'pr.md',
    '## Summary\nTouches F-TST-002 outside section.\n\n## Test changes\n- F-TST-001: removed from docs/features.json\n<!-- F-TST-002 -->\n',
  );
  const failed = runCli(['--repo', repo, '--base', base, '--head', tip, '--pr-body-file', body]);
  assertViolation(failed, 'F-TST-002');
  assert.ok(!failed.stderr.includes('F-TST-001'), `listed feature should not be reported; ${out(failed)}`);
});

test('REQ-BLD-048 --help prints usage and exits 0', () => {
  const r = runCli(['--help']);
  assert.equal(r.status, 0, out(r));
  assert.match(r.stdout, /usage/i, out(r));
  for (const flag of ['--base', '--head', '--repo', '--pr-body-file', '--event-file']) {
    assert.ok(r.stdout.includes(flag), `expected ${flag} in help; ${out(r)}`);
  }
});

test('REQ-BLD-048 invalid CLI usage exits 2', (t) => {
  assert.equal(runCli([]).status, 2);
  assert.equal(runCli(['--base', 'HEAD', '--bogus']).status, 2);
  assert.equal(runCli(['--base', 'HEAD', 'extra']).status, 2);
  const missing = path.join(tempDir(t, 'viewsesh-features-diff-missing-'), 'absent');
  assert.equal(runCli(['--base', 'HEAD', '--repo', missing]).status, 2);
});

test('REQ-BLD-048 malformed features.json or bad ref exits 3', (t) => {
  const repo = fixtureRepo(t, { 'docs/features.json': doc([F1]) });
  const base = head(repo);
  newBranch(repo, 'feature/broken');
  const tip = commitFiles(repo, { 'docs/features.json': '{not-json' }, 'break json');
  assert.equal(runCli(['--repo', repo, '--base', base, '--head', tip]).status, 3);
  assert.equal(runCli(['--repo', repo, '--base', 'nonexistent-ref-xyz', '--head', tip]).status, 3);
});

test('REQ-BLD-048 uses merge-base when main adds features after branch-off and prints exit-3 remediation', (t) => {
  const repo = fixtureRepo(t, { 'docs/features.json': doc([F1]) });
  newBranch(repo, 'feature/unrelated');
  const tip = commitFiles(repo, { 'README.md': 'hello\n' }, 'docs: update readme');
  checkout(repo, 'main');
  const advancedMain = commitFiles(repo, { 'docs/features.json': doc([F1, F2]) }, 'chore: add F2 on main');

  const ok = runCli(['--repo', repo, '--base', advancedMain, '--head', tip]);
  assert.equal(ok.status, 0, out(ok));
  const badRef = runCli(['--repo', repo, '--base', 'nonexistent-ref-xyz', '--head', tip]);
  assert.equal(badRef.status, 3, out(badRef));
  assert.match(badRef.stderr, /Remediation/i, out(badRef));
});
