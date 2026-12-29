// Unit tests for tools/ci/src/test-integrity.ts (RFC-0008 REQ-BLD-045 to 047):
// exercises the CLI over generated git histories and PR body / event files.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { checkout, cleanEnv, commitFiles, fixtureRepo, head, newBranch, removeFiles, tempDir } from './git-fixture.ts';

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

test('REQ-BLD-045 edited base passing test fails unless listed under Test changes', (t) => {
  const baseTest = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    "test('REQ-DEMO-001 adds', () => { assert.equal(add(1, 2), 3); });",
    '',
  ].join('\n');
  const editedTest = baseTest.replace('add(1, 2), 3', 'add(2, 2), 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_OK, 'test/calc.test.ts': baseTest });
  const base = head(repo);
  newBranch(repo, 'feature/edit-base');
  commitFiles(repo, { 'test/calc.test.ts': editedTest }, 'test: edit passing base test');

  assertViolation(runGate(['--repo', repo, '--base', base]), 'REQ-BLD-045', /test\/calc\.test\.ts/);

  const noneBody = writeTempFile(t, 'none.md', '## Test changes\n\nNone.\n');
  assertViolation(runGate(['--repo', repo, '--base', base, '--pr-body-file', noneBody]), 'REQ-BLD-045', /test\/calc\.test\.ts/);

  const declaredBody = writeTempFile(t, 'declared.md', '## Test changes\n\n- `test/calc.test.ts`: updated base test input.\n');
  const ok = runGate(['--repo', repo, '--base', base, '--pr-body-file', declaredBody]);
  assert.equal(ok.status, 0, `expected declared edit to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-045 removed base passing test and deleted test file fail unless declared via --event-file', (t) => {
  const fileA = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test('REQ-DEMO-001 keep', () => { assert.equal(1 + 1, 2); });",
    "test('REQ-DEMO-002 drop', () => { assert.equal(2 + 2, 4); });",
    '',
  ].join('\n');
  const fileAOnlyKeep = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test('REQ-DEMO-001 keep', () => { assert.equal(1 + 1, 2); assert.equal(3, 3); });",
    '',
  ].join('\n');
  const fileB = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('REQ-DEMO-003 gone', () => { assert.ok(true); });\n";
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/a.test.ts': fileA, 'test/b.test.ts': fileB });
  const base = head(repo);
  newBranch(repo, 'feature/remove-base');
  removeFiles(repo, ['test/b.test.ts']);
  commitFiles(repo, { 'test/a.test.ts': fileAOnlyKeep }, 'test: remove passing tests');

  const fail = runGate(['--repo', repo, '--base', base]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-002 drop/);
  assert.match(fail.stderr, /test\/b\.test\.ts/, `expected deleted file to be named: ${fail.stderr}`);

  const eventFile = writeTempFile(
    t,
    'event.json',
    JSON.stringify({ pull_request: { body: '## Test changes\n\n- test/a.test.ts: dropped duplicate case.\n- test/b.test.ts: retired suite.\n' } }),
  );
  const ok = runGate(['--repo', repo, '--base', base, '--event-file', eventFile]);
  assert.equal(ok.status, 0, `expected declared removal via --event-file to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-045 REQ-BLD-046 test that went red then green then lost an assertion in same PR fails unless listed', (t) => {
  const twoAsserts = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    "test('REQ-DEMO-010 adds', () => {",
    '  assert.equal(add(1, 2), 3);',
    '  assert.equal(add(2, 3), 5);',
    '});',
    '',
  ].join('\n');
  const oneAssert = twoAsserts.replace('  assert.equal(add(2, 3), 5);\n', '');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_BAD });
  const base = head(repo);
  newBranch(repo, 'feature/red-green-weaken');
  commitFiles(repo, { 'test/calc.test.ts': twoAsserts }, 'test: failing red test');
  commitFiles(repo, { 'src/calc.ts': ADD_OK }, 'feat: make test green');
  commitFiles(repo, { 'test/calc.test.ts': oneAssert }, 'test: drop second assertion');

  const fail = runGate(['--repo', repo, '--base', base]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-010 adds/);
  assertViolation(fail, 'REQ-BLD-046', /test\/calc\.test\.ts/);

  const body = writeTempFile(t, 'body.md', '## Test changes\n\n- test/calc.test.ts: simplified assertions.\n');
  const ok = runGate(['--repo', repo, '--base', base, '--pr-body-file', body]);
  assert.equal(ok.status, 0, `expected declared weakening to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-045 editing a still-red test before it ever passes is allowed', (t) => {
  const redV1 = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    "test('REQ-DEMO-011 adds', () => { assert.equal(add(1, 2), 3); });",
    '',
  ].join('\n');
  const redV2 = redV1.replace('add(1, 2), 3', 'add(2, 3), 5');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_BAD });
  const base = head(repo);
  newBranch(repo, 'feature/still-red');
  commitFiles(repo, { 'test/calc.test.ts': redV1 }, 'test: first red test');
  commitFiles(repo, { 'test/calc.test.ts': redV2 }, 'test: refine still-red test');
  commitFiles(repo, { 'src/calc.ts': ADD_OK }, 'feat: implement add');

  const ok = runGate(['--repo', repo, '--base', base]);
  assert.equal(ok.status, 0, `expected still-red edit to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-046 lowered file assertion count fails even with comment and string decoys unless listed', (t) => {
  const baseTest = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test('REQ-DEMO-012 counts', () => {",
    '  assert.equal(1 + 1, 2);',
    '  assert.equal(2 + 2, 4);',
    '});',
    '',
  ].join('\n');
  const weakened = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test('REQ-DEMO-012 counts', () => {",
    '  assert.equal(1 + 1, 2);',
    '  // assert.equal(2 + 2, 4);',
    "  const decoy = 'assert.equal(3, 3) expect(1)';",
    '  void decoy;',
    '});',
    '',
  ].join('\n');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/count.test.ts': baseTest });
  const base = head(repo);
  newBranch(repo, 'feature/drop-asserts');
  commitFiles(repo, { 'test/count.test.ts': weakened }, 'test: drop assertion behind comment');

  assertViolation(runGate(['--repo', repo, '--base', base]), 'REQ-BLD-046', /test\/count\.test\.ts/);

  const body = writeTempFile(t, 'count.md', '## Test changes\n\n- test/count.test.ts: removed redundant assertion.\n');
  const ok = runGate(['--repo', repo, '--base', base, '--pr-body-file', body]);
  assert.equal(ok.status, 0, `expected declared assertion drop to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-047 added .only, .skip, todo, option flags or t.skip/t.todo fail unless listed; comments do not trigger', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  const header = "import assert from 'node:assert/strict';\nimport { it, test } from 'node:test';\n";
  const cases: Array<[string, string]> = [
    ['test-skip', `${header}test.skip('REQ-DEMO-020 s', () => { assert.ok(true); });\n`],
    ['test-only', `${header}test.only('REQ-DEMO-021 o', () => { assert.ok(true); });\n`],
    ['test-todo', `${header}test.todo('REQ-DEMO-022 td');\n`],
    ['it-only', `${header}it.only('REQ-DEMO-023 io', () => { assert.ok(true); });\n`],
    ['opt-skip', `${header}test('REQ-DEMO-024 os', { skip: true }, () => { assert.ok(true); });\n`],
    ['opt-todo', `${header}test('REQ-DEMO-025 ot', { todo: true }, () => { assert.ok(true); });\n`],
    ['ctx-skip', `${header}test('REQ-DEMO-026 cs', (t) => { t.skip(); assert.ok(true); });\n`],
    ['ctx-todo', `${header}test('REQ-DEMO-027 ct', (t) => { t.todo(); assert.ok(true); });\n`],
  ];
  const declared = writeTempFile(t, 'skip.md', '## Test changes\n\n- test/new.test.ts: temporary skip.\n');

  for (const [slug, code] of cases) {
    checkout(repo, 'main');
    newBranch(repo, `feature/${slug}`);
    commitFiles(repo, { 'test/new.test.ts': code }, `test: ${slug}`);
    assertViolation(runGate(['--repo', repo, '--base', base]), 'REQ-BLD-047', /test\/new\.test\.ts/);
    const ok = runGate(['--repo', repo, '--base', base, '--pr-body-file', declared]);
    assert.equal(ok.status, 0, `expected declared ${slug} to pass: ${ok.stdout} ${ok.stderr}`);
  }

  checkout(repo, 'main');
  newBranch(repo, 'feature/clean-comment');
  const clean = `${header}// test.skip('comment')\nconst s = 'it.only test.todo t.skip()';\ntest('REQ-DEMO-028 clean', () => { assert.ok(s.length > 0); });\n`;
  commitFiles(repo, { 'test/clean.test.ts': clean }, 'test: clean test with comment decoys');
  const ok = runGate(['--repo', repo, '--base', base]);
  assert.equal(ok.status, 0, `expected comment/string decoys to pass: ${ok.stdout} ${ok.stderr}`);
});

test('REQ-BLD-045 CLI --help exits 0 and missing --base exits 2', () => {
  const help = runGate(['--help']);
  assert.equal(help.status, 0, `expected --help exit 0: ${help.stderr}`);
  assert.match(help.stdout, /--base/);
  assert.match(help.stdout, /--pr-body-file/);
  assert.match(help.stdout, /--event-file/);

  const bad = runGate([]);
  assert.equal(bad.status, 2, `expected missing --base exit 2, got ${bad.status}: ${bad.stderr}`);
  assert.match(bad.stderr, /--base/);
});

test('REQ-BLD-046 REQ-BLD-047 division does not mask assertions or skips, and skip-swap still fails', (t) => {
  const hdr = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n";
  const baseDiv = `${hdr}test('REQ-DEMO-030 d', () => { const a = 4; assert.equal(a, 4); assert.equal(a, 4); });\n`;
  const repo = fixtureRepo(t, {
    'package.json': PKG,
    'test/div.test.ts': baseDiv,
    'test/swap.test.ts': `${hdr}test.skip('REQ-DEMO-031 a', () => { assert.ok(1); });\ntest('REQ-DEMO-032 b', () => { assert.ok(1); });\n`,
  });
  const base = head(repo);

  newBranch(repo, 'feature/div-ok');
  const withDiv = `${hdr}test('REQ-DEMO-030 d', () => { const a = 4; assert.equal(a / 2, 2); assert.equal(a / 2, 2); });\n`;
  commitFiles(repo, { 'test/div.test.ts': withDiv }, 'test: add division');
  const divDecl = writeTempFile(t, 'div.md', '## Test changes\n- test/div.test.ts: added division.\n');
  const divRes = runGate(['--repo', repo, '--base', base, '--pr-body-file', divDecl]);
  assert.equal(divRes.status, 0, `division must not drop count: ${divRes.stderr}`);
  const divNoDecl = runGate(['--repo', repo, '--base', base]);
  assert.ok(!divNoDecl.stderr.includes('REQ-BLD-046'), `division falsely triggered REQ-BLD-046: ${divNoDecl.stderr}`);

  checkout(repo, 'main');
  newBranch(repo, 'feature/div-skip');
  commitFiles(
    repo,
    { 'test/new.test.ts': `${hdr}const x = 4 / 2; test.skip('REQ-DEMO-033 s', () => { assert.ok(x > 0); }); const y = 6 / 2; void y;\n` },
    'test: skip after div',
  );
  assertViolation(runGate(['--repo', repo, '--base', base]), 'REQ-BLD-047', /test\/new\.test\.ts/);

  checkout(repo, 'main');
  newBranch(repo, 'feature/skip-swap');
  commitFiles(
    repo,
    { 'test/swap.test.ts': `${hdr}test('REQ-DEMO-031 a', () => { assert.ok(1); });\ntest.skip('REQ-DEMO-032 b', () => { assert.ok(1); });\n` },
    'test: swap skips',
  );
  assertViolation(runGate(['--repo', repo, '--base', base]), 'REQ-BLD-047', /test\/swap\.test\.ts/);
});

test('REQ-BLD-045 REQ-BLD-046 uses merge-base when main advances and prints exit-3 remediation on bad ref', (t) => {
  const hdr = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n";
  const baseFile = `${hdr}test('REQ-DEMO-040 a', () => { assert.ok(1); });\n`;
  const repo = fixtureRepo(t, { 'package.json': PKG, 'test/a.test.ts': baseFile });
  newBranch(repo, 'feature/pr');
  const prTip = commitFiles(repo, { 'test/a.test.ts': `${baseFile}test('REQ-DEMO-041 pr', () => { assert.ok(1); });\n` }, 'test: add pr test');
  checkout(repo, 'main');
  const newMain = commitFiles(
    repo,
    { 'test/a.test.ts': `${baseFile}test('REQ-DEMO-042 main', () => { assert.ok(1); assert.ok(2); });\n` },
    'test: advance main',
  );

  const ok = runGate(['--repo', repo, '--base', newMain, '--head', prTip]);
  assert.equal(ok.status, 0, `expected merge-base pass: ${ok.stdout} ${ok.stderr}`);
  const badRef = runGate(['--repo', repo, '--base', 'nonexistent-ref-xyz', '--head', prTip]);
  assert.equal(badRef.status, 3, `expected exit 3: ${badRef.stderr}`);
  assert.match(badRef.stderr, /Remediation/i, badRef.stderr);
});

test('REQ-BLD-045 detects undisclosed edits to passing tests with hash or backslash titles while honoring real SKIP and TODO directives', (t) => {
  const hdr = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { add } from '../src/calc.ts';\n";
  const baseEscaped = [
    hdr,
    "test('REQ-DEMO-050 handles #123 hash in title', () => { assert.equal(add(1, 2), 3); });",
    "test('REQ-DEMO-051 handles # SKIP literal in title', () => { assert.equal(add(1, 2), 3); });",
    "test('REQ-DEMO-052 handles # TODO literal in title', () => { assert.equal(add(1, 2), 3); });",
    "test('REQ-DEMO-053 handles literal \\\\ backslash and \\\\# combo', () => { assert.equal(add(1, 2), 3); });",
    '',
  ].join('\n');
  const editedEscaped = baseEscaped.replaceAll('add(1, 2), 3', 'add(2, 2), 4');
  const repo = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_OK, 'test/escaped.test.ts': baseEscaped });
  const base = head(repo);
  newBranch(repo, 'feature/edit-escaped-titles');
  commitFiles(repo, { 'test/escaped.test.ts': editedEscaped }, 'test: edit passing tests with hash and backslash titles');

  const fail = runGate(['--repo', repo, '--base', base]);
  assertViolation(fail, 'REQ-BLD-045', /REQ-DEMO-050 handles #123 hash in title/);
  assert.ok(fail.stderr.includes('REQ-DEMO-051 handles # SKIP literal in title'), fail.stderr);
  assert.ok(fail.stderr.includes('REQ-DEMO-052 handles # TODO literal in title'), fail.stderr);
  assert.ok(fail.stderr.includes('REQ-DEMO-053 handles literal \\ backslash and \\# combo'), fail.stderr);

  const declaredByName = writeTempFile(
    t,
    'escaped-declared.md',
    [
      '## Test changes',
      '',
      '- `REQ-DEMO-050 handles #123 hash in title`: updated input.',
      '- `REQ-DEMO-051 handles # SKIP literal in title`: updated input.',
      '- `REQ-DEMO-052 handles # TODO literal in title`: updated input.',
      '- `REQ-DEMO-053 handles literal \\ backslash and \\# combo`: updated input.',
      '',
    ].join('\n'),
  );
  const okDeclared = runGate(['--repo', repo, '--base', base, '--pr-body-file', declaredByName]);
  assert.equal(okDeclared.status, 0, `expected declared edits by unescaped title to pass: ${okDeclared.stdout} ${okDeclared.stderr}`);

  // Real TAP # SKIP and # TODO directives (even after escaped # or \) must not be treated as passing tests.
  const baseSkipped = [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "test.skip('REQ-DEMO-054 skipped test with #123 hash', () => { assert.equal(1, 1); });",
    "test.todo('REQ-DEMO-055 todo test with \\\\ backslash', () => { assert.equal(1, 1); });",
    '',
  ].join('\n');
  const editedSkipped = baseSkipped.replaceAll('assert.equal(1, 1)', 'assert.equal(2, 2)');
  const skipRepo = fixtureRepo(t, { 'package.json': PKG, 'test/skipped.test.ts': baseSkipped });
  const skipBase = head(skipRepo);
  newBranch(skipRepo, 'feature/edit-skipped-escaped');
  commitFiles(skipRepo, { 'test/skipped.test.ts': editedSkipped }, 'test: edit already-skipped and todo tests');

  const okSkipped = runGate(['--repo', skipRepo, '--base', skipBase]);
  assert.equal(okSkipped.status, 0, `real SKIP/TODO directives must not count as passing tests: ${okSkipped.stdout} ${okSkipped.stderr}`);
});

test('REQ-BLD-045 REQ-BLD-046 skips redundant test-file re-execution once changed tests and assertion drops are already flagged across multi-commit histories', (t) => {
  // Case 1: base passing test edited after 3 unrelated commits runs only at base (1 run, not 4).
  const countDir1 = tempDir(t, 'viewsesh-ti-count1-');
  const countFile1 = path.join(countDir1, 'runs.txt');
  const baseTest = [
    "import assert from 'node:assert/strict';",
    "import fs from 'node:fs';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    `fs.appendFileSync(${JSON.stringify(countFile1)}, '1\\n');`,
    "test('REQ-DEMO-060 multi-commit base test', () => {",
    '  assert.equal(add(1, 2), 3);',
    '  assert.equal(add(2, 3), 5);',
    '});',
    '',
  ].join('\n');
  const weakenedTest = baseTest.replace('  assert.equal(add(2, 3), 5);\n', '');
  const repo1 = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_OK, 'test/calc.test.ts': baseTest });
  const base1 = head(repo1);
  newBranch(repo1, 'feature/multi-commit-base');
  commitFiles(repo1, { 'src/note1.txt': 'a\n' }, 'chore: unrelated 1');
  commitFiles(repo1, { 'src/note2.txt': 'b\n' }, 'chore: unrelated 2');
  commitFiles(repo1, { 'src/note3.txt': 'c\n' }, 'chore: unrelated 3');
  commitFiles(repo1, { 'test/calc.test.ts': weakenedTest }, 'test: weaken passing base test');

  const fail1 = runGate(['--repo', repo1, '--base', base1]);
  assertViolation(fail1, 'REQ-BLD-045', /REQ-DEMO-060 multi-commit base test/);
  assertViolation(fail1, 'REQ-BLD-046', /assertion count dropped from 2/);
  const runs1 = fs.readFileSync(countFile1, 'utf8').trim().split('\n').filter(Boolean).length;
  assert.equal(runs1, 1, `expected already-flagged base test to run once (at base), got ${runs1} runs`);

  // Case 2: test added RED, turned GREEN at commit 2, untouched at commit 3, modified at commit 4
  // still catches REQ-BLD-045 at commit 2 and skips redundant execution at commit 3 (2 runs, not 3).
  const countDir2 = tempDir(t, 'viewsesh-ti-count2-');
  const countFile2 = path.join(countDir2, 'runs.txt');
  const redGreenTest = [
    "import assert from 'node:assert/strict';",
    "import fs from 'node:fs';",
    "import { test } from 'node:test';",
    "import { add } from '../src/calc.ts';",
    `fs.appendFileSync(${JSON.stringify(countFile2)}, '1\\n');`,
    "test('REQ-DEMO-061 red then green then modified', () => {",
    '  assert.equal(add(1, 2), 3);',
    '});',
    '',
  ].join('\n');
  const modifiedRedGreenTest = redGreenTest.replace('add(1, 2), 3', 'add(2, 2), 4');
  const repo2 = fixtureRepo(t, { 'package.json': PKG, 'src/calc.ts': ADD_BAD });
  const base2 = head(repo2);
  newBranch(repo2, 'feature/multi-commit-red-green');
  commitFiles(repo2, { 'test/calc.test.ts': redGreenTest }, 'test: add failing test');
  const greenSha = commitFiles(repo2, { 'src/calc.ts': ADD_OK }, 'feat: make test pass');
  commitFiles(repo2, { 'src/note.txt': 'unrelated\n' }, 'chore: unrelated');
  commitFiles(repo2, { 'test/calc.test.ts': modifiedRedGreenTest }, 'test: modify passing test');

  const fail2 = runGate(['--repo', repo2, '--base', base2]);
  assertViolation(fail2, 'REQ-BLD-045', new RegExp(`passed at ${greenSha.slice(0, 7)}`));
  const runs2 = fs.readFileSync(countFile2, 'utf8').trim().split('\n').filter(Boolean).length;
  assert.equal(runs2, 2, `expected red->green->unrelated->modified test to run twice (red + first green), got ${runs2} runs`);
});
