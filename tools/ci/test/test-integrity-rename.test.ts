// tools/ci/src/test-integrity.ts over test files a branch renames (RFC-0008 REQ-BLD-045, REQ-BLD-046 and REQ-BLD-047, #548).

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { checkout, cleanEnv, commitAll, commitFiles, fixtureRepo, git, head, newBranch, tempDir, writeFiles } from './git-fixture.ts';

const CLI = path.resolve(import.meta.dirname, '..', 'src', 'test-integrity.ts');
const PKG = '{"type":"module"}\n';
const OLD = 'test/old-suite.test.ts';
const NEW = 'test/new-suite.test.ts';
const OLD_RE = /test\/old-suite\.test\.ts/;
const NEW_RE = /test\/new-suite\.test\.ts/;

// #548: `git log --name-only` prints only the new path of a renamed file, and the gate reads each commit of the
// branch under that path, so before the rename the file looks missing: the old tests are never compared and the
// base copy counts as holding no skip markers. A rename alone changes no test; an edit, removal or assertion drop
// made with or after the rename still does. The fixture files hold four tests of four lines each, so git's default
// 50 % similarity finds the rename even with one test edited or removed.

const HDR = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n";

const TITLES = ['REQ-DEMO-300 first renamed test', 'REQ-DEMO-301 second renamed test', 'REQ-DEMO-302 third renamed test', 'REQ-DEMO-303 fourth renamed test'];

/** A test file of the shared header and one passing test per title (two assertions each), leaving out index `omit`. */
function suite(titles: readonly string[] = TITLES, omit = -1, extra: string[] = []): string {
  const lines = titles.flatMap((title, i) =>
    i === omit ? [] : [`test('${title}', () => {`, `  assert.equal(${i} + 1, ${i + 1});`, `  assert.equal(${i} * 2, ${i * 2});`, '});'],
  );
  return `${HDR}${[...lines, ...extra].join('\n')}\n`;
}

/** The suite with the first test's input changed. */
const EDITED = suite().replace('assert.equal(0 + 1, 1);', 'assert.equal(0 + 2, 2);');
/** The suite with the first test's second assertion removed. */
const LOWERED = suite().replace('  assert.equal(0 * 2, 0);\n', '');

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

function assertPasses(r: SpawnSyncReturns<string>, label: string): void {
  assert.equal(r.status, 0, `expected ${label} to pass: ${r.stdout} ${r.stderr}`);
}

function assertNoViolation(r: SpawnSyncReturns<string>, label: string): void {
  assertPasses(r, label);
  assert.doesNotMatch(r.stderr, /REQ-BLD-04[567]/, `expected no violation line for ${label}: ${r.stderr}`);
}

/** `text` as a regular expression that matches it literally. */
function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The lines of `text` that name `name`. */
function linesNaming(text: string, name: string): string[] {
  return text.split(/\r?\n/).filter((line) => line.includes(name));
}

/** Asserts that `name` appears on exactly one stderr violation line, so a renamed file reports it once. */
function assertReportedOnce(r: SpawnSyncReturns<string>, name: string): void {
  const lines = linesNaming(r.stderr, name);
  assert.equal(lines.length, 1, `expected exactly one stderr line naming "${name}": ${r.stderr}`);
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

/** Renames `from` to `to` with `git mv`, writes `content` under `to` when given, and commits. */
function renameCommit(repo: string, from: string, to: string, message: string, content?: string): string {
  git(repo, ['mv', from, to]);
  if (content !== undefined) writeFiles(repo, { [to]: content });
  return commitAll(repo, message);
}

/** A repository on `main` holding the four-test suite at the old path, and a new branch checked out. */
function renameRepo(t: TestContext, branch: string, content = suite()): { repo: string; base: string } {
  const repo = fixtureRepo(t, { 'package.json': PKG, [OLD]: content, 'docs/note.txt': 'first\n' });
  const base = head(repo);
  newBranch(repo, branch);
  return { repo, base };
}

test('REQ-BLD-045 a passing test edited in the commit that renames its file is reported and accepted when listed by title, old path or new path', (t) => {
  const { repo, base } = renameRepo(t, 'feature/rename-and-edit');
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite and edit a passing test', EDITED);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(literal(TITLES[0])));
  assert.doesNotMatch(fail.stderr, /was removed/, `the rename was reported as removing tests: ${fail.stderr}`);
  assertReportedOnce(fail, TITLES[0]);

  const byTitle = writeTempFile(t, 'title.md', `## Test changes\n\n- \`${TITLES[0]}\`: updated input.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byTitle]), 'the edit listed by title');
  const byOld = writeTempFile(t, 'old.md', `## Test changes\n\n- \`${OLD}\`: renamed and updated input.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byOld]), 'the edit listed by the old path');
  const byNew = writeTempFile(t, 'new.md', `## Test changes\n\n- \`${NEW}\`: renamed and updated input.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byNew]), 'the edit listed by the new path');
});

test('REQ-BLD-045 a passing test removed in the commit that renames its file is reported', (t) => {
  const { repo, base } = renameRepo(t, 'feature/rename-and-remove');
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite and remove a passing test', suite(TITLES, 1));

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(`${literal(TITLES[1])}.*was removed`));
});

test('REQ-BLD-046 an assertion count lowered in the commit that renames its file is reported', (t) => {
  const { repo, base } = renameRepo(t, 'feature/rename-and-lower');
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite and drop an assertion', LOWERED);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-046', new RegExp(`REQ-BLD-046 (?:${OLD_RE.source}|${NEW_RE.source}): assertion count dropped`));

  const byOld = writeTempFile(t, 'old.md', `## Test changes\n\n- \`${OLD}\`: renamed and removed a redundant assertion.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byOld]), 'the drop listed by the old path');
  const byNew = writeTempFile(t, 'new.md', `## Test changes\n\n- \`${NEW}\`: renamed and removed a redundant assertion.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byNew]), 'the drop listed by the new path');
});

test('REQ-BLD-045 a passing test edited after a later commit renamed its file is reported', (t) => {
  const { repo, base } = renameRepo(t, 'feature/rename-later-then-edit');
  commitFiles(repo, { 'docs/note.txt': 'branch\n' }, 'docs: unrelated branch work');
  renameCommit(repo, OLD, NEW, 'test: rename the suite');
  const prHead = commitFiles(repo, { [NEW]: EDITED }, 'test: edit a passing test under the new path');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(literal(TITLES[0])));
  assert.doesNotMatch(fail.stderr, /was removed/, `the rename was reported as removing tests: ${fail.stderr}`);
});

test('REQ-BLD-045 a passing test edited before a later commit renamed its file is reported as modified, not as removed', (t) => {
  const { repo, base } = renameRepo(t, 'feature/edit-then-rename');
  commitFiles(repo, { [OLD]: EDITED }, 'test: edit a passing test under the old path');
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(`${literal(TITLES[0])}.*was modified`));
  assert.doesNotMatch(fail.stderr, /was removed/, `the renamed file's tests were reported as removed: ${fail.stderr}`);
  assertReportedOnce(fail, TITLES[0]);
});

test('REQ-BLD-045 REQ-BLD-046 REQ-BLD-047 a rename that changes no test passes', (t) => {
  const { repo, base } = renameRepo(t, 'feature/pure-rename');
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite');

  assertNoViolation(runGate(['--repo', repo, '--base', base, '--head', prHead]), 'a rename with no test change');
});

test('REQ-BLD-047 a rename of a file that already held a skip marker at the base passes', (t) => {
  const skipped = suite(TITLES, -1, ["test.skip('REQ-DEMO-304 skipped at the base', () => {", '  assert.ok(true);', '});']);
  const { repo, base } = renameRepo(t, 'feature/rename-skipped', skipped);
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename a suite holding a skipped test');

  assertNoViolation(runGate(['--repo', repo, '--base', base, '--head', prHead]), 'a rename of a file already holding a skip marker');
});

test('REQ-BLD-047 a skip marker added in the commit that renames its file is reported and accepted when listed', (t) => {
  const added = 'REQ-DEMO-305 skipped with the rename';
  const { repo, base } = renameRepo(t, 'feature/rename-and-skip');
  const withSkip = suite(TITLES, -1, [`test.skip('${added}', () => {`, '  assert.ok(true);', '});']);
  const prHead = renameCommit(repo, OLD, NEW, 'test: rename the suite and add a skipped test', withSkip);

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-047', new RegExp(literal(added)));

  const byTitle = writeTempFile(t, 'skip-title.md', `## Test changes\n\n- \`${added}\`: placeholder for a planned case.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byTitle]), 'the skip listed by title');
  const byNew = writeTempFile(t, 'skip-new.md', `## Test changes\n\n- \`${NEW}\`: renamed and added a planned skipped case.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byNew]), 'the skip listed by the new path');
});

test('REQ-BLD-045 a rename and test edit that reached the branch only through a merge of main is skipped with its stdout line', (t) => {
  const { repo } = renameRepo(t, 'feature/merge-main-rename');
  commitFiles(repo, { 'src/feature.txt': 'branch work\n' }, 'feat: unrelated branch work');
  checkout(repo, 'main');
  renameCommit(repo, OLD, NEW, 'test: main renames the suite and edits a passing test', EDITED);
  checkout(repo, 'feature/merge-main-rename');
  git(repo, ['merge', '--no-ff', '--no-edit', 'main']);
  const prHead = head(repo);

  const r = runGate(['--repo', repo, '--base', git(repo, ['rev-parse', 'main']), '--head', prHead]);
  assertNoViolation(r, "main's rename and edit, once merged");
  assert.deepEqual(linesNaming(r.stderr, TITLES[0]), [], `main's edit was reported on stderr: ${r.stderr}`);
  assertSkipped(r, 'REQ-BLD-045', NEW, new RegExp(`"${literal(TITLES[0])}"`));
  const oldSkips = r.stdout.split(/\r?\n/).filter((line) => line.startsWith(`ci:test-integrity: skipped REQ-BLD-045 ${OLD}: `));
  assert.deepEqual(oldSkips, [], `expected no skip line under the old path: ${r.stdout}`);
});

/** A second test file, different from the suite, whose one passing test the branch retires. */
const OTHER = 'REQ-DEMO-500 other file test';
const OTHER_FILE = `${HDR}${[`test('${OTHER}', () => {`, "  assert.equal('a'.repeat(3), 'aaa');", "  assert.equal(['x', 'y'].join('-'), 'x-y');", '  assert.ok(Number.isInteger(7));', '});'].join('\n')}\n`;

test('REQ-BLD-045 a rename onto the path of a test file deleted earlier on the branch reports the deleted file tests once and not the moved ones', (t) => {
  const other = OTHER;
  const otherFile = OTHER_FILE;
  const repo = fixtureRepo(t, { 'package.json': PKG, [OLD]: suite(), [NEW]: otherFile, 'docs/note.txt': 'first\n' });
  const base = head(repo);
  newBranch(repo, 'feature/rename-onto-deleted-path');
  git(repo, ['rm', '-q', NEW]);
  commitAll(repo, 'test: delete the other suite');
  const prHead = renameCommit(repo, OLD, NEW, 'test: move the suite onto the freed path');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(`${literal(other)}.*was removed`));
  assertReportedOnce(fail, other);
  for (const title of TITLES) assert.deepEqual(linesNaming(fail.stderr, title), [], `the moved test "${title}" was reported: ${fail.stderr}`);

  const byNew = writeTempFile(t, 'freed.md', `## Test changes\n\n- \`${NEW}\`: retired the other suite and moved this one onto its path.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byNew]), 'the retired suite listed by its path');
});

test('REQ-BLD-045 a test file the branch renamed twice and deleted is reported as removed, not skipped, when another file is renamed onto its last path', (t) => {
  const MID = 'test/mid-suite.test.ts';
  const TARGET = 'test/target.test.ts';
  const repo = fixtureRepo(t, { 'package.json': PKG, [OLD]: suite(), [NEW]: OTHER_FILE, 'docs/note.txt': 'first\n' });
  const base = head(repo);
  newBranch(repo, 'feature/earlier-occupant-of-target');
  renameCommit(repo, NEW, MID, 'test: move the other suite to a middle path');
  renameCommit(repo, MID, TARGET, 'test: move the other suite to the target path');
  git(repo, ['rm', '-q', TARGET]);
  commitAll(repo, 'test: delete the other suite');
  const prHead = renameCommit(repo, OLD, TARGET, 'test: move the suite onto the target path');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assertViolation(fail, 'REQ-BLD-045', new RegExp(`${literal(OTHER)}.*was removed`));
  assertReportedOnce(fail, OTHER);
  for (const title of TITLES) assert.deepEqual(linesNaming(fail.stderr, title), [], `the moved test "${title}" was reported: ${fail.stderr}`);
  assert.doesNotMatch(fail.stdout, /\bskipped\b/, `the branch's own removal was reported as a base-branch change: ${fail.stdout}`);

  const byTarget = writeTempFile(t, 'target.md', `## Test changes\n\n- \`${TARGET}\`: retired the other suite and moved this one onto its path.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byTarget]), 'the retired suite listed by the target path');
});

test('REQ-BLD-045 a test file renamed to a name outside the test pattern reports each passing test as removed', (t) => {
  const { repo, base } = renameRepo(t, 'feature/rename-to-non-test');
  const prHead = renameCommit(repo, OLD, 'test/old-suite.fixture.ts', 'test: rename the suite to a fixture name');

  const fail = runGate(['--repo', repo, '--base', base, '--head', prHead]);
  assert.equal(fail.status, 1, `expected exit 1, got ${fail.status}: ${fail.stdout} ${fail.stderr}`);
  for (const title of TITLES) {
    assertViolation(fail, 'REQ-BLD-045', new RegExp(`REQ-BLD-045 ${OLD_RE.source}: .*"${literal(title)}".*was removed`));
  }

  const byOld = writeTempFile(t, 'non-test.md', `## Test changes\n\n- \`${OLD}\`: moved the suite out of the test pattern on purpose.\n`);
  assertPasses(runGate(['--repo', repo, '--base', base, '--head', prHead, '--pr-body-file', byOld]), 'the move listed by the old path');
});
