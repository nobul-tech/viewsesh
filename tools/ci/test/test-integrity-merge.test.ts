// tools/ci/src/test-integrity.ts over branches that merge `main` (RFC-0008 REQ-BLD-045 and REQ-BLD-046, #264).

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import {
  checkout,
  cleanEnv,
  commitFiles,
  commitMerge,
  fixtureRepo,
  git,
  head,
  mergeExpectingConflict,
  newBranch,
  removeFiles,
  tempDir,
} from './git-fixture.ts';

const CLI = path.resolve(import.meta.dirname, '..', 'src', 'test-integrity.ts');
const PKG = '{"type":"module"}\n';
const ADD_OK = 'export const add = (a: number, b: number): number => a + b;\n';
const ADD_BAD = 'export const add = (a: number, b: number): number => a - b;\n';

function runGate(args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [CLI, ...args], { env: cleanEnv(), encoding: 'utf8' });
}

function writeTempFile(t: TestContext, name: string, content: string): string {
  const file = path.join(tempDir(t, 'viewsesh-ti-'), name);
  fs.writeFileSync(file, content);
  return file;
}

function assertViolation(r: SpawnSyncReturns<string>, reqId: string, detail: RegExp): void {
  assert.equal(r.status, 1, `expected exit 1, got ${r.status}: ${r.stdout} ${r.stderr}`);
  assert.ok(r.stderr.includes(reqId), `expected stderr to cite ${reqId}: ${r.stderr}`);
  assert.match(r.stderr, /Test changes/i, `expected actionable remediation mentioning Test changes: ${r.stderr}`);
  assert.match(r.stderr, detail, `expected stderr to match ${detail}: ${r.stderr}`);
}

// #264: a change that reached the branch only through a merge of `main` is not a change by the pull
// request, while every change the branch made itself, before, inside or after a merge commit, still is.
// Each branch makes at least one commit of its own before the merge, so `main`'s older content sits in
// the branch's first-parent history. The gate gets `main`'s tip as --base and the branch tip as --head.
//
// The gate reports each item it skips for that reason on stdout, one line per item, in these forms:
//   ci:test-integrity: skipped REQ-BLD-045 <file>: test "<title>" changed between <sha7> and the head only
//     through a merge of the base branch, so the change is the base branch's, not this pull request's.
//     Action: none; if this pull request changed the test, list it under "## Test changes".
//   ci:test-integrity: skipped REQ-BLD-046 <file>: assertion count dropped from <n> at <sha7> to <m> only
//     through a merge of the base branch, so the drop is the base branch's, not this pull request's.
//     Action: none; if this pull request lowered it, list it under "## Test changes".
// The tests pin the prefix, the file, the item, the reason and the action, and that each item appears once.

const MERGE_HDR = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n";

/** A test file holding the given test lines after the shared header. */
function testFile(...lines: string[]): string {
  return `${MERGE_HDR}${lines.join('\n')}\n`;
}

/** Merges `main` into the checked-out branch with a merge commit and returns the merge commit's ID. */
function mergeMain(repo: string): string {
  git(repo, ['merge', '--no-ff', '--no-edit', 'main']);
  return head(repo);
}

/** The commit `main` names now, which GitHub passes as the pull request's base. */
function mainTip(repo: string): string {
  return git(repo, ['rev-parse', 'main']);
}

function assertPasses(r: SpawnSyncReturns<string>, label: string): void {
  assert.equal(r.status, 0, `expected ${label} to pass: ${r.stdout} ${r.stderr}`);
}

/** `text` as a regular expression that matches it literally. */
function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The test title as a pattern for its quoted form in a skip line. */
function quotedTitle(title: string): RegExp {
  return new RegExp(`"${literal(title)}"`);
}

/**
 * Asserts that stdout holds exactly one `skipped <req> <file>:` line whose text matches `item`, that the
 * line gives the reason (the change came only through a merge of the base branch) and an action, and
 * that stderr holds no skip line.
 */
function assertSkipped(r: SpawnSyncReturns<string>, req: 'REQ-BLD-045' | 'REQ-BLD-046', file: string, item: RegExp): void {
  const prefix = `ci:test-integrity: skipped ${req} ${file}: `;
  const lines = r.stdout.split(/\r?\n/).filter((line) => line.startsWith(prefix) && item.test(line));
  assert.equal(lines.length, 1, `expected exactly one stdout line starting "${prefix}" and matching ${item}: ${r.stdout}`);
  assert.match(lines[0], /only through a merge of the base branch/, `expected the skip line to give its reason: ${lines[0]}`);
  assert.match(lines[0], /Action: /, `expected the skip line to give an action: ${lines[0]}`);
  assert.doesNotMatch(r.stderr, /\bskipped\b/, `expected the skip report on stdout only: ${r.stderr}`);
}

/** Asserts that no stdout line reports any of `names` (a test title, an ID or a file) as skipped. */
function assertNotSkipped(r: SpawnSyncReturns<string>, ...names: string[]): void {
  const skipLines = r.stdout.split(/\r?\n/).filter((line) => /\bskipped\b/.test(line));
  for (const name of names) {
    const hits = skipLines.filter((line) => line.includes(name));
    assert.deepEqual(hits, [], `${name} is the branch's own change and must not also be reported as skipped: ${r.stdout}`);
  }
}

test('REQ-BLD-045 a passing test main modified is not reported after the branch merges main, also once main advances again', (t) => {
  const v1 = testFile("test('REQ-DEMO-100 main edits', () => { assert.equal(1 + 1, 2); });");
  const v2 = v1.replace('1 + 1, 2', '2 + 2, 4');
  const v3 = v1.replace('1 + 1, 2', '3 + 3, 6');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/main.test.ts': v1 });
  newBranch(repo, 'feature/merge-main');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/main.test.ts': v2 }, 'test: main edits a passing test');
  checkout(repo, 'feature/merge-main');
  const prHead = mergeMain(repo);

  const merged = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertPasses(merged, 'a test only main modified');
  assert.ok(!merged.stderr.includes('REQ-BLD-045'), `main's edit was reported as the branch's: ${merged.stderr}`);
  assertSkipped(merged, 'REQ-BLD-045', 'test/main.test.ts', quotedTitle('REQ-DEMO-100 main edits'));

  checkout(repo, 'main');
  commitFiles(repo, { 'test/main.test.ts': v3 }, 'test: main edits the test again');
  const advanced = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertPasses(advanced, 'a test only main modified, with main advanced after the merge');
  assert.ok(!advanced.stderr.includes('REQ-BLD-045'), `main's edits were reported as the branch's: ${advanced.stderr}`);
  assertSkipped(advanced, 'REQ-BLD-045', 'test/main.test.ts', quotedTitle('REQ-DEMO-100 main edits'));
});

test('REQ-BLD-045 passing test titles main renamed are not reported as removed after the branch merges main', (t) => {
  const before = testFile(
    "test('REQ-DEMO-110 first title before rename', () => { assert.ok(true); });",
    "test('REQ-DEMO-111 second title before rename', () => { assert.ok(true); });",
  );
  const after = before.replaceAll('before rename', 'after rename');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/rename.test.ts': before });
  newBranch(repo, 'feature/merge-rename');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/rename.test.ts': after }, 'test: main renames test titles');
  checkout(repo, 'feature/merge-rename');
  const prHead = mergeMain(repo);

  const r = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertPasses(r, 'titles only main renamed');
  assert.doesNotMatch(r.stderr, /was removed/, `main's renames were reported as removals: ${r.stderr}`);
  assertSkipped(r, 'REQ-BLD-045', 'test/rename.test.ts', quotedTitle('REQ-DEMO-110 first title before rename'));
  assertSkipped(r, 'REQ-BLD-045', 'test/rename.test.ts', quotedTitle('REQ-DEMO-111 second title before rename'));
});

test('REQ-BLD-045 REQ-BLD-046 an assertion main removed is not reported after the branch merges main', (t) => {
  const two = testFile("test('REQ-DEMO-120 main drops an assertion', () => {", '  assert.equal(1 + 1, 2);', '  assert.equal(2 + 2, 4);', '});');
  const one = two.replace('  assert.equal(2 + 2, 4);\n', '');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/count.test.ts': two });
  newBranch(repo, 'feature/merge-drop');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/count.test.ts': one }, 'test: main drops an assertion');
  checkout(repo, 'feature/merge-drop');
  const prHead = mergeMain(repo);

  const r = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assert.ok(!r.stderr.includes('REQ-BLD-046'), `main's assertion drop was reported as the branch's: ${r.stderr}`);
  assert.ok(!r.stderr.includes('REQ-BLD-045'), `main's test edit was reported as the branch's: ${r.stderr}`);
  assertPasses(r, 'an assertion drop only main made');
  assertSkipped(r, 'REQ-BLD-045', 'test/count.test.ts', quotedTitle('REQ-DEMO-120 main drops an assertion'));
  assertSkipped(r, 'REQ-BLD-046', 'test/count.test.ts', /assertion count dropped from 2 at [0-9a-f]{7} to 1 /);
});

test('REQ-BLD-045 a test main edited in a file the branch also edited is not reported once merged', (t) => {
  const v1 = testFile(
    "test('REQ-DEMO-135 branch edits this one', () => { assert.equal(1 + 1, 2); });",
    '// These two lines keep the edits of the two tests apart,',
    '// so the merge of main applies both without a conflict.',
    "test('REQ-DEMO-136 main edits this one', () => { assert.equal(3 + 3, 6); });",
  );
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/shared.test.ts': v1 });
  newBranch(repo, 'feature/shared-file');
  commitFiles(repo, { 'test/shared.test.ts': v1.replace('1 + 1, 2', '2 + 2, 4') }, 'test: branch edits one test');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/shared.test.ts': v1.replace('3 + 3, 6', '4 + 4, 8') }, 'test: main edits the other test');
  checkout(repo, 'feature/shared-file');
  const prHead = mergeMain(repo);
  const base = mainTip(repo);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-135 branch edits this one/);
  assert.ok(!fail.stderr.includes('REQ-DEMO-136'), `main's edit in the same file was reported as the branch's: ${fail.stderr}`);
  assertSkipped(fail, 'REQ-BLD-045', 'test/shared.test.ts', quotedTitle('REQ-DEMO-136 main edits this one'));
  assertNotSkipped(fail, 'REQ-DEMO-135');

  const body = writeTempFile(t, 'shared.md', '## Test changes\n\n- `REQ-DEMO-135 branch edits this one`: updated input.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared branch edit alone');
});

test('REQ-BLD-045 an identical edit on the branch and main is reported before the merge and not after it', (t) => {
  const v1 = testFile("test('REQ-DEMO-195 identical edit', () => { assert.equal(1 + 1, 2); });");
  const same = v1.replace('1 + 1, 2', '2 + 2, 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/same.test.ts': v1 });
  const forkPoint = head(repo);
  newBranch(repo, 'feature/identical-edit');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  const preMerge = commitFiles(repo, { 'test/same.test.ts': same }, 'test: branch edits a passing test');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/same.test.ts': same }, 'test: main makes the same edit');
  checkout(repo, 'feature/identical-edit');
  const prHead = mergeMain(repo);

  assertViolation(runGate(['--repo', repo, '--base', forkPoint, '--head', preMerge]), 'REQ-BLD-045', /REQ-DEMO-195 identical edit/);

  const merged = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertPasses(merged, 'an edit main also made, once merged');
  assert.ok(!merged.stderr.includes('REQ-BLD-045'), `an edit identical to main's was reported after the merge: ${merged.stderr}`);
  assertSkipped(merged, 'REQ-BLD-045', 'test/same.test.ts', quotedTitle('REQ-DEMO-195 identical edit'));
});

test('REQ-BLD-045 a branch edit to a passing base test is still reported after the branch merges main, also when main edited another test in the same file', (t) => {
  const v1 = testFile(
    "test('REQ-DEMO-130 branch edits this one', () => { assert.equal(1 + 1, 2); });",
    '// These two lines keep the edits of the two tests apart,',
    '// so the merge of main applies both without a conflict.',
    "test('REQ-DEMO-131 main edits this one', () => { assert.equal(3 + 3, 6); });",
  );
  const branchEdit = v1.replace('1 + 1, 2', '2 + 2, 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/control.test.ts': v1, 'docs/note.txt': 'first\n' });

  newBranch(repo, 'feature/edit-then-merge');
  commitFiles(repo, { 'test/control.test.ts': branchEdit }, 'test: branch edits a passing test');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/edit-then-merge');
  const otherFileHead = mergeMain(repo);
  const otherFileBase = mainTip(repo);
  assertViolation(runGate(['--repo', repo, '--base', otherFileBase, '--head', otherFileHead]), 'REQ-BLD-045', /REQ-DEMO-130 branch edits this one/);
  const byName = writeTempFile(t, 'control-name.md', '## Test changes\n\n- `REQ-DEMO-130 branch edits this one`: updated input.\n');
  assertPasses(runGate(['--repo', repo, '--base', otherFileBase, '--head', otherFileHead, '--pr-body-file', byName]), 'the declared branch edit');

  checkout(repo, 'main');
  newBranch(repo, 'feature/edit-same-file-then-merge');
  commitFiles(repo, { 'test/control.test.ts': branchEdit }, 'test: branch edits a passing test');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/control.test.ts': v1.replace('3 + 3, 6', '4 + 4, 8') }, 'test: main edits the other test');
  checkout(repo, 'feature/edit-same-file-then-merge');
  const sameFileHead = mergeMain(repo);
  const sameFileBase = mainTip(repo);
  assertViolation(runGate(['--repo', repo, '--base', sameFileBase, '--head', sameFileHead]), 'REQ-BLD-045', /REQ-DEMO-130 branch edits this one/);
  const byFile = writeTempFile(t, 'control-file.md', '## Test changes\n\n- `test/control.test.ts`: updated base test input.\n');
  assertPasses(runGate(['--repo', repo, '--base', sameFileBase, '--head', sameFileHead, '--pr-body-file', byFile]), 'the declared file');
});

test('REQ-BLD-045 a passing base test or test file the branch removed is still reported after a merge of main, also when removed after the merge', (t) => {
  const keep = testFile(
    "test('REQ-DEMO-140 stays', () => { assert.ok(true); });",
    "test('REQ-DEMO-141 removed before the merge', () => { assert.ok(true); });",
  );
  const late = testFile(
    "test('REQ-DEMO-143 removed after the merge', () => { assert.ok(true); });",
    "test('REQ-DEMO-144 also stays', () => { assert.ok(true); });",
  );
  const repo = fixtureRepo(t, {
    'package.json': PKG,
    'test/keep.test.ts': keep,
    'test/gone.test.ts': testFile("test('REQ-DEMO-142 whole file deleted', () => { assert.ok(true); });"),
    'test/late.test.ts': late,
    'docs/note.txt': 'first\n',
  });
  newBranch(repo, 'feature/remove-around-merge');
  removeFiles(repo, ['test/gone.test.ts']);
  commitFiles(repo, { 'test/keep.test.ts': testFile("test('REQ-DEMO-140 stays', () => { assert.ok(true); });") }, 'test: branch removes passing tests');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/remove-around-merge');
  mergeMain(repo);
  const prHead = commitFiles(
    repo,
    { 'test/late.test.ts': testFile("test('REQ-DEMO-144 also stays', () => { assert.ok(true); });") },
    'test: branch removes a test after the merge',
  );
  const base = mainTip(repo);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-141 removed before the merge/);
  assert.match(fail.stderr, /test\/gone\.test\.ts/, `expected the deleted file to be named: ${fail.stderr}`);
  assert.match(fail.stderr, /REQ-DEMO-143 removed after the merge/, `expected the removal after the merge to be named: ${fail.stderr}`);

  const body = writeTempFile(
    t,
    'removed.md',
    [
      '## Test changes',
      '',
      '- `test/keep.test.ts`: retired a duplicate case before the merge.',
      '- `test/gone.test.ts`: retired suite.',
      '- `test/late.test.ts`: retired a duplicate case after the merge.',
      '',
    ].join('\n'),
  );
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared removals');
});

test('REQ-BLD-045 an evil merge that edits or removes a passing test inside its own conflict resolution is still reported', (t) => {
  const v1 = testFile(
    "test('REQ-DEMO-150 edited in the merge', () => { assert.equal(1 + 1, 2); });",
    "test('REQ-DEMO-151 removed in the merge', () => { assert.equal(2 + 2, 4); });",
  );
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/evil.test.ts': v1, 'docs/note.txt': 'first\n' });
  newBranch(repo, 'feature/evil-merge');
  commitFiles(repo, { 'docs/note.txt': 'branch\n' }, 'docs: branch edits the note');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits the note');
  checkout(repo, 'feature/evil-merge');
  mergeExpectingConflict(repo, 'main', 'docs/note.txt');
  const prHead = commitMerge(repo, {
    'docs/note.txt': 'branch and main\n',
    'test/evil.test.ts': testFile("test('REQ-DEMO-150 edited in the merge', () => { assert.equal(3 + 3, 6); });"),
  });
  const base = mainTip(repo);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-150 edited in the merge/);
  assert.match(fail.stderr, /REQ-DEMO-151 removed in the merge/, `expected the test removed in the merge to be named: ${fail.stderr}`);
  assertNotSkipped(fail, 'REQ-DEMO-150', 'REQ-DEMO-151');

  const body = writeTempFile(t, 'evil.md', '## Test changes\n\n- `test/evil.test.ts`: reworked suite during the merge.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared merge-resolution edit');
});

test('REQ-BLD-045 a branch edit kept over a conflicting main edit of the same passing test is still reported', (t) => {
  const v1 = testFile("test('REQ-DEMO-160 both sides edit', () => { assert.equal(1 + 1, 2); });");
  const branchSide = v1.replace('1 + 1, 2', '2 + 2, 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/both.test.ts': v1 });
  newBranch(repo, 'feature/conflict-branch-side');
  commitFiles(repo, { 'test/both.test.ts': branchSide }, 'test: branch edits a passing test');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/both.test.ts': v1.replace('1 + 1, 2', '3 + 3, 6') }, 'test: main edits the same test differently');
  checkout(repo, 'feature/conflict-branch-side');
  mergeExpectingConflict(repo, 'main', 'test/both.test.ts');
  const prHead = commitMerge(repo, { 'test/both.test.ts': branchSide });
  const base = mainTip(repo);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-160 both sides edit/);
  assertNotSkipped(fail, 'REQ-DEMO-160');
  const body = writeTempFile(t, 'both.md', '## Test changes\n\n- `REQ-DEMO-160 both sides edit`: kept the branch input over main.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared conflict resolution');
});

test('REQ-BLD-046 a branch that lowers the assertion count of a test file is still reported after it merges main', (t) => {
  const two = testFile("test('REQ-DEMO-170 branch drops an assertion', () => {", '  assert.equal(1 + 1, 2);', '  assert.equal(2 + 2, 4);', '});');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/lower.test.ts': two, 'docs/note.txt': 'first\n' });
  newBranch(repo, 'feature/lower-then-merge');
  commitFiles(repo, { 'test/lower.test.ts': two.replace('  assert.equal(2 + 2, 4);\n', '') }, 'test: branch drops an assertion');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/lower-then-merge');
  const prHead = mergeMain(repo);
  const base = mainTip(repo);

  assertViolation(runGate(['--repo', repo, '--base', base, '--head', prHead]), 'REQ-BLD-046', /test\/lower\.test\.ts/);
  const body = writeTempFile(t, 'lower.md', '## Test changes\n\n- `test/lower.test.ts`: removed redundant assertion.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared assertion drop');
});

test('REQ-BLD-045 a test the branch added and turned green before merging main is still reported when modified after the merge', (t) => {
  const added = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    "test('REQ-DEMO-180 added red then green', () => { assert.equal(add(1, 2), 3); });",
    '',
  ].join('\n');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_BAD, 'docs/note.txt': 'first\n' });
  newBranch(repo, 'feature/green-merge-modify');
  commitFiles(repo, { 'test/calc.test.ts': added }, 'test: add failing test');
  commitFiles(repo, { 'src/calc.ts': ADD_OK }, 'feat: make test pass');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/green-merge-modify');
  mergeMain(repo);
  const prHead = commitFiles(repo, { 'test/calc.test.ts': added.replace('add(1, 2), 3', 'add(2, 2), 4') }, 'test: modify passing test after the merge');
  const base = mainTip(repo);

  assertViolation(runGate(['--repo', repo, '--base', base, '--head', prHead]), 'REQ-BLD-045', /REQ-DEMO-180 added red then green/);
  const body = writeTempFile(t, 'green.md', '## Test changes\n\n- `REQ-DEMO-180 added red then green`: updated input.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared edit after the merge');
});

test('REQ-BLD-045 without a merge commit a passing test edited and later reverted to its base content is still reported', (t) => {
  const v1 = testFile("test('REQ-DEMO-190 edited then reverted', () => { assert.equal(1 + 1, 2); });");
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/revert.test.ts': v1 });
  const base = head(repo);
  newBranch(repo, 'feature/edit-then-revert');
  commitFiles(repo, { 'test/revert.test.ts': v1.replace('1 + 1, 2', '2 + 2, 4') }, 'test: edit a passing test');
  const prHead = commitFiles(repo, { 'test/revert.test.ts': v1 }, 'test: revert the edit');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-190 edited then reverted/);
  assert.doesNotMatch(fail.stdout, /\bskipped\b/, `a branch without a merge commit has nothing to skip: ${fail.stdout}`);
});

// Changes the branch made only in commits before its merge of `main`: the walk must cover the history
// before the merge, and a merge commit must not hide what the branch did on its own before it.

test('REQ-BLD-045 REQ-BLD-046 a test the branch added, turned green and then weakened before merging main is still reported', (t) => {
  const added = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    "test('REQ-DEMO-200 weakened before the merge', () => {",
    '  assert.equal(add(1, 2), 3);',
    '  assert.equal(add(2, 3), 5);',
    '});',
    '',
  ].join('\n');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_BAD, 'docs/note.txt': 'first\n' });
  newBranch(repo, 'feature/weaken-before-merge');
  commitFiles(repo, { 'test/early.test.ts': added }, 'test: add failing test');
  commitFiles(repo, { 'src/calc.ts': ADD_OK }, 'feat: make test pass');
  commitFiles(repo, { 'test/early.test.ts': added.replace('  assert.equal(add(2, 3), 5);\n', '') }, 'test: drop an assertion before the merge');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/weaken-before-merge');
  const prHead = mergeMain(repo);
  const base = mainTip(repo);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-200 weakened before the merge/);
  assertViolation(fail, 'REQ-BLD-046', /test\/early\.test\.ts/);
  assertNotSkipped(fail, 'REQ-DEMO-200', 'test/early.test.ts');
  const body = writeTempFile(t, 'early.md', '## Test changes\n\n- `test/early.test.ts`: removed a redundant assertion.\n');
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', body]), 'the declared weakening');
});

test('REQ-BLD-045 a passing base test the branch edited and reverted before merging main is still reported', (t) => {
  const v1 = testFile("test('REQ-DEMO-210 edited then reverted before the merge', () => { assert.equal(1 + 1, 2); });");
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/revert-merge.test.ts': v1, 'docs/note.txt': 'first\n' });
  newBranch(repo, 'feature/revert-then-merge');
  commitFiles(repo, { 'test/revert-merge.test.ts': v1.replace('1 + 1, 2', '2 + 2, 4') }, 'test: edit a passing test');
  commitFiles(repo, { 'test/revert-merge.test.ts': v1 }, 'test: revert the edit');
  checkout(repo, 'main');
  commitFiles(repo, { 'docs/note.txt': 'main\n' }, 'docs: main edits another file');
  checkout(repo, 'feature/revert-then-merge');
  const prHead = mergeMain(repo);

  const fail = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-210 edited then reverted before the merge/);
  assertNotSkipped(fail, 'REQ-DEMO-210');
});

test('REQ-BLD-045 the passing tests of a test file main deleted are not reported as removed after the branch merges main', (t) => {
  const retired = testFile("test('REQ-DEMO-220 retired by main', () => { assert.ok(true); });");
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/retired.test.ts': retired });
  newBranch(repo, 'feature/merge-file-delete');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  checkout(repo, 'main');
  removeFiles(repo, ['test/retired.test.ts']);
  commitFiles(repo, { 'docs/note.txt': 'main retires a suite\n' }, 'test: main deletes a test file');
  checkout(repo, 'feature/merge-file-delete');
  const prHead = mergeMain(repo);

  const r = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertPasses(r, 'a test file only main deleted');
  assert.doesNotMatch(r.stderr, /was removed/, `main's deletion was reported as the branch's: ${r.stderr}`);
  assertSkipped(r, 'REQ-BLD-045', 'test/retired.test.ts', quotedTitle('REQ-DEMO-220 retired by main'));
});

test('REQ-BLD-045 a branch edit the merge replaces with main side is reported and never also listed as skipped', (t) => {
  const v1 = testFile("test('REQ-DEMO-230 edit dropped in the merge', () => { assert.equal(1 + 1, 2); });");
  const mainSide = v1.replace('1 + 1, 2', '2 + 2, 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/dropped.test.ts': v1 });
  newBranch(repo, 'feature/edit-dropped-in-merge');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  commitFiles(repo, { 'test/dropped.test.ts': v1.replace('1 + 1, 2', '3 + 3, 6') }, 'test: branch edits a passing test');
  checkout(repo, 'main');
  commitFiles(repo, { 'test/dropped.test.ts': mainSide }, 'test: main edits the same test differently');
  checkout(repo, 'feature/edit-dropped-in-merge');
  mergeExpectingConflict(repo, 'main', 'test/dropped.test.ts');
  const prHead = commitMerge(repo, { 'test/dropped.test.ts': mainSide });

  // The test is main's at the unrelated commit and the branch's own at the edit, so one run meets both cases.
  const fail = runGate(['--repo', repo, '--base', mainTip(repo), '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-230 edit dropped in the merge/);
  assertNotSkipped(fail, 'REQ-DEMO-230');
});
