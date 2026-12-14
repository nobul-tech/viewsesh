// Tests for the progress-entry check of tools/repo-check (RFC-0015,
// "Progress entry format", REQ-PRC-080 to 083, and Design "Progress entry
// format check"; D65ce-016, D65ce-026, D40ff-008). Every fixture is a
// synthetic docs/progress.md in a throwaway directory under os.tmpdir(),
// most of them git repositories with their own .git, removed after the test.
//
// The module is loaded inside each test, so while it is missing every test
// fails by an assertion that names it (REQ-BLD-043), not by an import error.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import type * as Progress from '../src/progress.ts';
import { REPO_ROOT, findingsOf, fixtureRepo, git, writeTree } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

type Result = ReturnType<typeof Progress.checkProgress>;

const load = async (): Promise<typeof Progress> =>
  (await import('../src/progress.ts').catch((e: unknown) => assert.fail(`tools/repo-check/src/progress.ts did not load: ${String(e)}`))) as typeof Progress;

const FILE = 'docs/progress.md';
const PULL = 'https://github.com/nobul-tech/viewsesh/pull/';

/** The linked pull request number a checked bullet starts with (REQ-PRC-081). */
const link = (n: number): string => `[#${n}](${PULL}${n})`;

/** One top-level Done bullet; each further line of `text` is a continuation line. */
function bullet(text: string): string {
  const [first, ...rest] = text.split('\n');
  return [`  - ${first}`, ...rest.map((l) => `    ${l}`)].join('\n');
}

// An older entry in the old style: history, left unchecked (REQ-PRC-080).
const OLDER_ENTRY = [
  '## 2026-12-19: session synthetic-a (session commander test)',
  '',
  '- **Done:**',
  '  - #5 (`ABC1234`): Older style. It ran long. It kept going.',
  '    - A nested older detail.',
  '  - PR #6: an older bullet without a link.',
  '- **Blocked:** none.',
  '',
].join('\n');

/**
 * A synthetic progress log, newest entry first, whose newest entry's Done
 * list holds `done`. Its Next and Blocked lists start with pull request
 * references in a malformed style, which the check leaves alone.
 */
function progressLog(done: string[]): string {
  return [
    '# Progress log',
    '',
    'Synthetic log for the progress-entry check tests.',
    '',
    '## 2026-12-20: session synthetic-b (session commander test)',
    '',
    '- **Done:**',
    ...done.map(bullet),
    '- **Next:**',
    '  1. #9 (`abc1234`): Next work. It is listed here. It stays unchecked.',
    '- **Blocked:**',
    '  - #8 (`abc1234`): Waits on review. It is listed here. It stays unchecked.',
    '',
    OLDER_ENTRY,
  ].join('\n');
}

/** The 1-based number of the first line of `text` that contains `needle`. */
function lineOf(text: string, needle: string): number {
  const i = text.split('\n').findIndex((l) => l.includes(needle));
  assert.ok(i >= 0, `fixture holds ${needle}`);
  return i + 1;
}

/** The line of the bullet whose first line is the first line of `text`. */
function bulletLine(log: string, text: string): number {
  return lineOf(log, `  - ${text.split('\n')[0]}`);
}

/**
 * Asserts a `req` finding at docs/progress.md naming `line <line>`, the pull
 * request `#<pr>` and every one of `names`.
 */
function assertBullet(r: Result, req: string, line: number, pr: number, ...names: string[]): void {
  const lineRe = new RegExp(`\\bline ${line}\\b`);
  const prRe = new RegExp(`#${pr}\\b`);
  const hit = r.findings.some(
    (f) => f.req === req && f.path === FILE && lineRe.test(f.message) && prRe.test(f.message) && names.every((n) => f.message.includes(n)),
  );
  const extra = names.length > 0 ? `, ${names.join(', ')}` : '';
  assert.ok(hit, `expected a ${req} finding at ${FILE} naming line ${line}, #${pr}${extra}; got ${JSON.stringify(r.findings)}`);
}

/** Checks a git repository whose one commit holds `log` as docs/progress.md. */
async function checkLog(t: TestContext, log: string): Promise<Result> {
  const { checkProgress } = await load();
  return checkProgress(fixtureRepo(t, { [FILE]: log }));
}

/** A directory outside any git repository, removed after the test. */
function plainDir(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-progress-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  writeTree(dir, files);
  return dir;
}

/** Writes `files`, commits everything with `subject` and returns the commit's SHA. */
function commit(dir: string, files: Tree, subject: string): string {
  writeTree(dir, files);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '-m', subject]);
  return git(dir, ['rev-parse', 'HEAD']);
}

/** Collects what runCli writes. */
function capture(): { out: string[]; err: string[]; io: { stdout: (s: string) => void; stderr: (s: string) => void } } {
  const out: string[] = [];
  const err: string[] = [];
  return { out, err, io: { stdout: (s) => out.push(s), stderr: (s) => err.push(s) } };
}

const nonEmptyLines = (chunks: string[]): string[] =>
  chunks
    .join('')
    .split('\n')
    .filter((l) => l.trim() !== '');

// REQ-PRC-080: scope, the missing-file and no-entry failures, the CLI.

test('REQ-PRC-080 a newest entry in the D65ce-016 format passes with no finding and no notice', async (t) => {
  const r = await checkLog(
    t,
    progressLog([
      'Picked up the synthetic handoff and launched two missions.',
      `${link(12)} (\`abc1234\`, synth-12): Added the synthetic widget. It also fixed the gadget.`,
      `${link(13)} (synth-13; squash SHA once merged): Added a synthetic research note\nthat spans two lines.`,
    ]),
  );
  assert.deepEqual(r.findings, []);
  assert.deepEqual(r.notices, []);
});

test('REQ-PRC-080 a missing docs/progress.md fails naming the file and the docs/AGENTS.md format', async (t) => {
  const { checkProgress } = await load();
  const r = checkProgress(fixtureRepo(t, { 'README.md': '# Synthetic\n' }));
  const hits = findingsOf(r, 'REQ-PRC-080');
  assert.ok(
    hits.some((f) => f.path === FILE && f.message.includes(FILE) && f.message.includes('docs/AGENTS.md')),
    `expected a REQ-PRC-080 finding naming ${FILE} and docs/AGENTS.md; got ${JSON.stringify(r.findings)}`,
  );
});

test('REQ-PRC-080 a docs/progress.md with no level-two entry fails naming the file', async (t) => {
  const r = await checkLog(t, '# Progress log\n\nNo entries yet.\n\n### Not an entry\n\n- **Done:**\n  - #3 (`abc1234`): Text.\n');
  assert.ok(
    findingsOf(r, 'REQ-PRC-080').some((f) => f.path === FILE && f.message.includes(FILE) && f.message.includes('docs/AGENTS.md')),
    `expected a REQ-PRC-080 finding naming ${FILE} and docs/AGENTS.md; got ${JSON.stringify(r.findings)}`,
  );
});

test('REQ-PRC-080 only the newest entry is checked, so malformed bullets in an older entry pass', async (t) => {
  const log = progressLog([`${link(14)} (\`abc1234\`, synth-14): Added a synthetic check.`]);
  assert.ok(log.includes('#5 (`ABC1234`)') && log.includes('PR #6'), 'the older entry holds malformed bullets');
  assert.deepEqual((await checkLog(t, log)).findings, []);
});

test('REQ-PRC-080 a Done bullet that cites a pull request after other text, and bullets outside the Done list, stay unchecked', async (t) => {
  const log = progressLog([
    'Recorded D1-001 after #7 merged. It changed one rule. It also changed a guide.',
    'Filed [nobul-tech/aitools#251](https://github.com/nobul-tech/aitools/issues/251). It asks for one change. It names two files.',
  ]);
  assert.ok(log.includes('1. #9 (') && log.includes('  - #8 ('), 'the Next and Blocked lists start with pull request references');
  assert.deepEqual((await checkLog(t, log)).findings, []);
});

test('REQ-PRC-080 the CLI exits 0 on a passing log and 1 with one stderr line per finding, each starting with its requirement', async (t) => {
  const { checkProgress, runCli } = await load();
  const ok = capture();
  const good = fixtureRepo(t, { [FILE]: progressLog([`${link(15)} (\`abc1234\`, synth-15): Added a synthetic flag.`]) });
  assert.equal(runCli(['--root', good], ok.io), 0);
  assert.equal(ok.err.join(''), '');

  const badLog = progressLog([
    '#16 (`abc1234`, synth-16): Added a synthetic guard.',
    `${link(17)} (\`abc1234\`, synth-17): First synthetic sentence. Second synthetic sentence. Third synthetic sentence.`,
  ]);
  const bad = fixtureRepo(t, { [FILE]: badLog });
  const expected = checkProgress(bad).findings;
  assert.ok(expected.length >= 2, `two bullets fail; got ${JSON.stringify(expected)}`);
  const run = capture();
  assert.equal(runCli(['--root', bad], run.io), 1);
  const lines = nonEmptyLines(run.err);
  assert.equal(lines.length, expected.length, `one stderr line per finding; got ${JSON.stringify(lines)}`);
  for (const l of lines) assert.match(l, /^REQ-PRC-08[0-3]\b/);
  assert.ok(
    lines.some((l) => l.includes(`line ${bulletLine(badLog, '#16 (')}`)),
    'a line names the malformed bullet',
  );
});

test('REQ-PRC-080 the CLI exits 1 naming docs/progress.md when the file is missing', async (t) => {
  const { runCli } = await load();
  const run = capture();
  assert.equal(runCli(['--root', fixtureRepo(t, { 'README.md': '# Synthetic\n' })], run.io), 1);
  const lines = nonEmptyLines(run.err);
  assert.ok(lines.length > 0, 'stderr names the finding');
  for (const l of lines) assert.match(l, /^REQ-PRC-080\b/);
  assert.ok(lines.some((l) => l.includes(FILE)));
});

test('REQ-PRC-080 the CLI prints usage for --help and exits 2 on an unknown option or a --root without a value', async () => {
  const { runCli } = await load();
  const help = capture();
  assert.equal(runCli(['--help'], help.io), 0);
  assert.match(help.out.join(''), /--root/);
  assert.equal(runCli(['--bogus'], capture().io), 2);
  assert.equal(runCli(['--root'], capture().io), 2);
});

test('REQ-PRC-080 node tools/repo-check/src/progress.ts runs the check and exits 1 with its findings', (t) => {
  const dir = fixtureRepo(t, { [FILE]: progressLog(['PR #18 (`abc1234`, synth-18): Added a synthetic report.']) });
  const r = spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'progress.ts'), '--root', dir], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.match(r.stderr, /^REQ-PRC-081\b/m, `stderr: ${r.stderr}`);
  assert.equal(r.status, 1);
});

test('REQ-PRC-080 npm run check runs check:progress, which runs tools/repo-check/src/progress.ts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.['check:progress'], 'node tools/repo-check/src/progress.ts');
  assert.match(pkg.scripts?.check ?? '', /npm run check:progress(\s|$)/);
});

test("REQ-PRC-080 the repository's newest progress entry passes", async () => {
  const { checkProgress } = await load();
  assert.deepEqual(checkProgress(REPO_ROOT).findings, []);
});

// REQ-PRC-081: the linked number and the parenthetical.

const FORM_FAILS: Array<[string, string, number]> = [
  ['a bullet starting #<n>', '#21 (`abc1234`, synth-21): Added a synthetic option.', 21],
  ['a bullet starting PR #<n>', 'PR #22 (`abc1234`, synth-22): Added a synthetic option.', 22],
  ['a bullet starting with a bare pull request URL', `${PULL}23 (\`abc1234\`, synth-23): Added a synthetic option.`, 23],
  ['a linked number without the parenthetical', `${link(24)}: Added a synthetic option.`, 24],
  ['a parenthetical with an uppercase SHA', `${link(25)} (\`ABC1234\`, synth-25): Added a synthetic option.`, 25],
  ['a parenthetical with a six-digit SHA', `${link(26)} (\`abc123\`, synth-26): Added a synthetic option.`, 26],
  ['a parenthetical with a SHA outside backticks', `${link(27)} (abc1234, synth-27): Added a synthetic option.`, 27],
  ['a parenthetical with neither a SHA nor squash SHA once merged', `${link(28)} (synth-28): Added a synthetic option.`, 28],
];

for (const [name, text, pr] of FORM_FAILS) {
  test(`REQ-PRC-081 ${name} fails naming the line, the pull request and the expected form`, async (t) => {
    const log = progressLog([`${link(20)} (\`abc1234\`, synth-20): A well-formed synthetic bullet.`, text]);
    const r = await checkLog(t, log);
    assertBullet(r, 'REQ-PRC-081', bulletLine(log, text), pr, link(pr));
    assert.equal(findingsOf(r, 'REQ-PRC-081').length, 1, `only the malformed bullet fails; got ${JSON.stringify(r.findings)}`);
  });
}

test('REQ-PRC-081 a SHA of 7 or 40 digits, with or without a mission, and squash SHA once merged pass', async (t) => {
  const r = await checkLog(
    t,
    progressLog([
      `${link(31)} (\`abc1234\`, synth-31): Added a synthetic option.`,
      `${link(32)} (synth-32; squash SHA once merged): Added a synthetic option.`,
      `${link(33)} (\`${'0123456789abcdef'.repeat(2)}01234567\`): Added a synthetic option.`,
      `${link(34)} (\`abc1234\`): Added a synthetic option.`,
    ]),
  );
  assert.deepEqual(r.findings, []);
});

test('REQ-PRC-081 a 64-digit SHA-256 squash SHA passes and a 65-digit one fails', async (t) => {
  const sha256 = '0123456789abcdef'.repeat(4);
  const good = `${link(35)} (\`${sha256}\`, synth-35): Added a synthetic option.`;
  const bad = `${link(36)} (\`${sha256}0\`, synth-36): Added a synthetic option.`;
  const log = progressLog([good, bad]);
  const r = await checkLog(t, log);
  assertBullet(r, 'REQ-PRC-081', bulletLine(log, bad), 36, link(36));
  assert.equal(findingsOf(r, 'REQ-PRC-081').length, 1, `only the 65-digit bullet fails; got ${JSON.stringify(r.findings)}`);
});

// REQ-PRC-082: one or two sentences, no nested bullet.

test('REQ-PRC-082 a three-sentence overview fails naming the line, the pull request and the count', async (t) => {
  const text = `${link(41)} (\`abc1234\`, synth-41): First synthetic sentence. Second synthetic\nsentence! Third synthetic sentence?`;
  const log = progressLog([text]);
  assertBullet(await checkLog(t, log), 'REQ-PRC-082', bulletLine(log, text), 41, '3 sentences');
});

test('REQ-PRC-082 a bullet holding a nested bullet fails naming the line and the pull request', async (t) => {
  const text = `${link(42)} (\`abc1234\`, synth-42): Added a synthetic option.\n- A nested synthetic detail.`;
  const log = progressLog([text]);
  assertBullet(await checkLog(t, log), 'REQ-PRC-082', bulletLine(log, text), 42);
});

const OVERVIEW_PASSES: Array<[string, string]> = [
  ['two sentences', 'Added a synthetic option. It also logs one line.'],
  ['periods inside inline code', 'Moved `a. b. c.` and `x? y! z.` into the tool. It also logs one line.'],
  ['periods inside link targets', 'Added [the note](https://example.test/a.b.c/d.md) and [a file](research/x.y.md). It also logs one line.'],
  ['e.g., i.e., etc. and vs.', 'Added checks, e.g. for pushes, i.e. the slow ones, etc. and fast vs. slow runs. It also logs one line.'],
  ['version numbers such as v1.52', 'Raised the synthetic RFC to v1.52 and the guide to 2.1.3. It also logs one line.'],
];

for (const [name, overview] of OVERVIEW_PASSES) {
  test(`REQ-PRC-082 an overview with ${name} passes`, async (t) => {
    const r = await checkLog(t, progressLog([`${link(43)} (\`abc1234\`, synth-43): ${overview}`]));
    assert.deepEqual(findingsOf(r, 'REQ-PRC-082'), []);
    assert.deepEqual(r.findings, []);
  });
}

// REQ-PRC-083: the squash SHA from the history of HEAD.

test('REQ-PRC-083 a SHA that is not a prefix of the squash commit fails naming the line, the pull request and the seven digits to write', async (t) => {
  const { checkProgress } = await load();
  const dir = fixtureRepo(t, { 'README.md': '# Synthetic\n' });
  const s51 = commit(dir, { 'src/a.txt': 'a\n' }, 'feat: synthetic change (51-a) (#51)');
  const s510 = commit(dir, { 'src/b.txt': 'b\n' }, 'feat: another synthetic change (51-b) (#510)');
  const wrong = (s51[0] === '0' ? '1' : '0') + s51.slice(1, 7);
  const text = `${link(51)} (\`${wrong}\`, synth-51): Added a synthetic option.`;
  const log = progressLog([text, `${link(510)} (\`${s510.slice(0, 7)}\`, synth-510): Added a synthetic option.`]);
  commit(dir, { [FILE]: log }, 'docs: synthetic progress');
  const r = checkProgress(dir);
  assertBullet(r, 'REQ-PRC-083', bulletLine(log, text), 51, s51.slice(0, 7));
  assert.equal(findingsOf(r, 'REQ-PRC-083').length, 1, `only #51 fails; got ${JSON.stringify(r.findings)}`);
  assert.ok(!findingsOf(r, 'REQ-PRC-083')[0].message.includes(s510.slice(0, 7)), 'the digits come from (#51), not (#510)');
});

test("REQ-PRC-083 a bullet giving its squash commit's SHA, seven digits or all forty, passes", async (t) => {
  const { checkProgress } = await load();
  const dir = fixtureRepo(t, { 'README.md': '# Synthetic\n' });
  const s52 = commit(dir, { 'src/a.txt': 'a\n' }, 'feat: synthetic change (#52)');
  const s53 = commit(dir, { 'src/b.txt': 'b\n' }, 'feat: another synthetic change (#53)');
  const log = progressLog([`${link(52)} (\`${s52.slice(0, 7)}\`, synth-52): Added a synthetic option.`, `${link(53)} (\`${s53}\`): Added a synthetic option.`]);
  commit(dir, { [FILE]: log }, 'docs: synthetic progress');
  const r = checkProgress(dir);
  assert.deepEqual(r.findings, []);
  assert.deepEqual(r.notices, []);
});

/** A repository whose last change to docs/progress.md is the squash commit of #54, listing #54 as squash SHA once merged. */
function mergedRepo(t: TestContext): { dir: string; sha: string; log: string; text: string } {
  const dir = fixtureRepo(t, { [FILE]: progressLog(['Synthetic setup work.']), 'README.md': '# Synthetic\n' });
  const text = `${link(54)} (synth-54; squash SHA once merged): Added a synthetic option.`;
  const log = progressLog(['Synthetic setup work.', text]);
  const sha = commit(dir, { [FILE]: log, 'src/c.txt': 'c\n' }, 'feat: synthetic option and its progress entry (54) (#54)');
  return { dir, sha, log, text };
}

test("REQ-PRC-083 squash SHA once merged passes while the pull request's squash commit is the last change to docs/progress.md", async (t) => {
  const { checkProgress } = await load();
  const { dir } = mergedRepo(t);
  commit(dir, { 'src/d.txt': 'd\n' }, 'chore: unrelated synthetic change (#55)');
  const r = checkProgress(dir);
  assert.deepEqual(r.findings, []);
  assert.deepEqual(r.notices, []);
});

test('REQ-PRC-083 squash SHA once merged fails once a later commit changes docs/progress.md, naming the seven digits to write', async (t) => {
  const { checkProgress } = await load();
  const { dir, sha, log, text } = mergedRepo(t);
  commit(dir, { [FILE]: `${log}Synthetic later turn.\n` }, 'docs: synthetic progress for the next turn');
  assertBullet(checkProgress(dir), 'REQ-PRC-083', bulletLine(log, text), 54, sha.slice(0, 7));
});

test('REQ-PRC-083 squash SHA once merged fails once an uncommitted edit changes docs/progress.md', async (t) => {
  const { checkProgress } = await load();
  const { dir, sha, log, text } = mergedRepo(t);
  writeTree(dir, { [FILE]: `${log}Synthetic later turn, not committed yet.\n` });
  assertBullet(checkProgress(dir), 'REQ-PRC-083', bulletLine(log, text), 54, sha.slice(0, 7));
});

test('REQ-PRC-083 a branch that merged origin/main after a squash commit and then edits docs/progress.md fails on the stale bullet', async (t) => {
  const { checkProgress } = await load();
  const dir = fixtureRepo(t, { [FILE]: progressLog(['Synthetic setup work.']), 'README.md': '# Synthetic\n' });
  git(dir, ['checkout', '-q', '-b', 'side']);
  commit(dir, { 'src/side.txt': 's\n' }, 'feat: synthetic side work');
  git(dir, ['checkout', '-q', 'main']);
  const text = `${link(61)} (synth-61; squash SHA once merged): Added a synthetic option.`;
  const log = progressLog(['Synthetic setup work.', text]);
  const s61 = commit(dir, { [FILE]: log, 'src/m.txt': 'm\n' }, 'feat: synthetic option and its progress entry (#61)');
  git(dir, ['update-ref', 'refs/remotes/origin/main', s61]);
  git(dir, ['checkout', '-q', 'side']);
  git(dir, ['merge', '-q', '--no-edit', '--no-verify', 'main']);
  commit(dir, { [FILE]: `${log}Synthetic later turn on the side branch.\n` }, 'docs: synthetic progress on the side branch');
  assertBullet(checkProgress(dir), 'REQ-PRC-083', bulletLine(log, text), 61, s61.slice(0, 7));
});

test('REQ-PRC-083 a branch that leaves docs/progress.md alone prints a notice for a stale bullet, fails nothing and exits 0', async (t) => {
  const { checkProgress, runCli } = await load();
  const { dir, sha, log, text } = mergedRepo(t);
  commit(dir, { [FILE]: `${log}Synthetic later turn on main.\n` }, 'docs: synthetic progress for the next turn (#62)');
  git(dir, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  git(dir, ['checkout', '-q', '-b', 'unrelated']);
  commit(dir, { 'src/u.txt': 'u\n' }, 'feat: unrelated synthetic work');
  const r = checkProgress(dir);
  assert.deepEqual(findingsOf(r, 'REQ-PRC-083'), []);
  const lineRe = new RegExp(`\\bline ${bulletLine(log, text)}\\b`);
  assert.ok(
    r.notices.some((n) => n.includes('REQ-PRC-083') && lineRe.test(n) && n.includes('#54') && n.includes(sha.slice(0, 7))),
    `expected a REQ-PRC-083 notice naming the line, #54 and ${sha.slice(0, 7)}; got ${JSON.stringify(r.notices)}`,
  );
  const run = capture();
  assert.equal(runCli(['--root', dir], run.io), 0);
});

test('REQ-PRC-083 a shallow clone prints a notice naming the requirement and runs REQ-PRC-080 to 082', async (t) => {
  const { checkProgress } = await load();
  const src = fixtureRepo(t, { 'README.md': '# Synthetic\n' });
  const s56 = commit(src, { 'src/a.txt': 'a\n' }, 'feat: synthetic change (#56)');
  const malformed = '#57 (`abc1234`, synth-57): Added a synthetic option.';
  const wrong = (s56[0] === '0' ? '1' : '0') + s56.slice(1, 7);
  const log = progressLog([`${link(56)} (\`${wrong}\`, synth-56): Added a synthetic option.`, malformed]);
  commit(src, { [FILE]: log }, 'docs: synthetic progress');
  const parent = plainDir(t, {});
  const clone = path.join(parent, 'clone');
  git(parent, ['clone', '-q', '--depth', '1', pathToFileURL(src).href, clone]);
  assert.equal(git(clone, ['rev-parse', '--is-shallow-repository']), 'true', 'the fixture clone is shallow');

  const r = checkProgress(clone);
  assert.ok(
    r.notices.some((n) => n.includes('REQ-PRC-083') && n.includes('shallow')),
    `expected a notice naming REQ-PRC-083 and shallow; got ${JSON.stringify(r.notices)}`,
  );
  assert.deepEqual(findingsOf(r, 'REQ-PRC-083'), []);
  assertBullet(r, 'REQ-PRC-081', bulletLine(log, malformed), 57);
});

test('REQ-PRC-083 outside a git repository the check prints a notice naming the requirement and runs REQ-PRC-080 to 082', async (t) => {
  const { checkProgress } = await load();
  const text = `${link(58)} (\`abc1234\`, synth-58): First synthetic sentence. Second synthetic sentence. Third synthetic sentence.`;
  const log = progressLog([text]);
  const r = checkProgress(plainDir(t, { [FILE]: log }));
  assert.ok(
    r.notices.some((n) => n.includes('REQ-PRC-083') && n.includes('git')),
    `expected a notice naming REQ-PRC-083 and git; got ${JSON.stringify(r.notices)}`,
  );
  assert.deepEqual(findingsOf(r, 'REQ-PRC-083'), []);
  assertBullet(r, 'REQ-PRC-082', bulletLine(log, text), 58, '3 sentences');
});

test('REQ-PRC-083 the CLI prints the skipped-history notice on stderr and keeps exit 0', async (t) => {
  const { runCli } = await load();
  const dir = plainDir(t, { [FILE]: progressLog([`${link(59)} (\`abc1234\`, synth-59): Added a synthetic option.`]) });
  const run = capture();
  assert.equal(runCli(['--root', dir], run.io), 0);
  assert.match(run.err.join(''), /REQ-PRC-083/);
});
