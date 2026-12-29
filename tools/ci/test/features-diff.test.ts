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
  const body = writeTmp(t, 'pr.md', '## Test changes\n- F-TST-001: retired feature per D2ffd-001\n');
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
  const body = writeTmp(t, 'pr.md', '## Test changes\n- F-TST-001: renamed test path\n');
  const listed = runCli(['--repo', repo, '--base', base, '--head', tip, '--pr-body-file', body]);
  assert.equal(listed.status, 0, out(listed));
});

test('REQ-BLD-048 deleting docs/features.json fails unless listed under Test changes', (t) => {
  const { repo, base, tip } = makeRange(t, [F1], null);
  const failed = runCli(['--repo', repo, '--base', base, '--head', tip]);
  assertViolation(failed, 'docs/features.json');
  assert.ok(failed.stderr.includes('F-TST-001'), out(failed));
  const body = writeTmp(t, 'pr.md', '## Test changes\n- `docs/features.json`: retired feature registry per D2ffd-001\n');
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
    '## Summary\nTouches F-TST-002 outside section.\n\n## Test changes\n- F-TST-001: removed from docs/features.json per D2ffd-001\n<!-- F-TST-002 -->\n',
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

// REQ-GOV-053: status transitions to superseded/retired, feature deletion citing adopted D*, and Git ref/env hardening.

type GovFeature = Feature & { supersededBy?: string[]; retiredReason?: string };

function govDoc(features: GovFeature[]): string {
  return `${JSON.stringify({ version: 1, features }, null, 2)}\n`;
}

const GOV_DECISIONS_MD = [
  '# viewsesh decision log',
  '',
  '| ID | Decision | Date | By | Source | rationale | superseded_by |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| D7141-050 | Retired legacy rule. | 2026-12-08 | commander | founding prompt | | D1062-003 |',
  '| D8efc-001 | Require rationale on subsequent rows. | 2026-12-25 | commander | review | Captures ruling intent clearly for downstream audits. | |',
  '| D1062-003 | Authorize retirement of obsolete feature entries. | 2026-12-28 | commander | commander ruling | Provides an active adopted decision anchor for feature deletions. | |',
  '',
].join('\n');

test('REQ-GOV-053 status transition to superseded or retired requires Test changes disclosure of at least 10 non-placeholder chars', (t) => {
  for (const [label, transitioned] of [
    ['superseded', { ...F1, status: 'superseded', supersededBy: ['F-TST-002'] } satisfies GovFeature],
    [
      'retired',
      { ...F1, status: 'retired', requirements: ['REQ-TST-001'], retiredReason: 'Retired under D1062-003 after consolidation.' } satisfies GovFeature,
    ],
  ] as const) {
    const repo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]) });
    const base = head(repo);
    newBranch(repo, `feature/${label}`);
    const tip = commitFiles(repo, { 'docs/features.json': govDoc([transitioned, F2]) }, `chore: mark F-TST-001 ${label}`);

    // Missing ## Test changes disclosure must fail exit 1 with sanitized item, reason, owner, and rerun remediation.
    const missing = runCli(['--repo', repo, '--base', base, '--head', tip]);
    assert.equal(missing.status, 1, `${label} missing disclosure: ${out(missing)}`);
    assert.equal(missing.stdout, '', `${label} missing disclosure stdout must be empty: ${out(missing)}`);
    assert.ok(missing.stderr.includes('F-TST-001'), `${label} stderr names F-TST-001: ${out(missing)}`);
    assert.match(missing.stderr, /REQ-GOV-053/, `${label}: ${out(missing)}`);
    assert.match(missing.stderr, new RegExp(`status transitioned to "${label}"`), `${label}: ${out(missing)}`);
    assert.match(missing.stderr, /Test changes/, `${label}: ${out(missing)}`);
    assert.match(missing.stderr, /\b(?:PR author|Feature owner)\b/, `${label}: ${out(missing)}`);
    assert.match(missing.stderr, /re-?run[^\n]*(?:ci:features-diff|pr:preflight)/i, `${label}: ${out(missing)}`);
    assert.equal(missing.stderr.includes(repo), false, `${label}: must not leak temp repo path: ${out(missing)}`);
    assert.doesNotMatch(missing.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: must not leak host path: ${out(missing)}`);

    // Short (< 10 non-whitespace chars) or placeholder reasons must fail exit 1 with sanitized item, reason, owner, and rerun remediation.
    for (const badEntry of ['- F-TST-001: retired', '- F-TST-001: fix later', '- F-TST-001: pending', '- F-TST-001: wip']) {
      const badBody = writeTmp(t, `bad-${label}.md`, `## Test changes\n${badEntry}\n`);
      const badRes = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', badBody]);
      assert.equal(badRes.status, 1, `${label} bad entry "${badEntry}": ${out(badRes)}`);
      assert.equal(badRes.stdout, '', `${label} bad entry "${badEntry}" stdout must be empty: ${out(badRes)}`);
      assert.ok(badRes.stderr.includes('F-TST-001'), `${label} bad entry "${badEntry}" stderr names F-TST-001: ${out(badRes)}`);
      assert.match(badRes.stderr, /REQ-GOV-053/, `${label} bad entry "${badEntry}": ${out(badRes)}`);
      assert.match(badRes.stderr, /at least (?:10 non-whitespace|five) characters/i, `${label} bad entry "${badEntry}": ${out(badRes)}`);
      assert.match(badRes.stderr, /\b(?:PR author|Feature owner)\b/, `${label} bad entry "${badEntry}": ${out(badRes)}`);
      assert.match(badRes.stderr, /re-?run[^\n]*(?:ci:features-diff|pr:preflight)/i, `${label} bad entry "${badEntry}": ${out(badRes)}`);
      assert.equal(badRes.stderr.includes(repo), false, `${label} bad entry "${badEntry}" must not leak temp repo path: ${out(badRes)}`);
      assert.doesNotMatch(
        badRes.stderr,
        /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i,
        `${label} bad entry "${badEntry}" must not leak host path: ${out(badRes)}`,
      );
    }

    // Valid disclosure (>= 10 non-whitespace non-placeholder chars) passes exit 0.
    const okBody = writeTmp(t, `ok-${label}.md`, `## Test changes\n- F-TST-001: transitioned to ${label} under governance consolidation\n`);
    const okRes = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', okBody]);
    assert.equal(okRes.status, 0, `${label} valid disclosure: ${out(okRes)}`);
  }
});

test('REQ-GOV-053 feature deletion requires Test changes disclosure citing an adopted active decision ID in docs/decisions.md', (t) => {
  const repo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]), 'docs/decisions.md': GOV_DECISIONS_MD });
  const base = head(repo);
  newBranch(repo, 'feature/delete-feature');
  const tip = commitFiles(repo, { 'docs/features.json': govDoc([F2]) }, 'chore: delete F-TST-001');

  const assertDeletionReport = (r: Run, caseLabel: string): void => {
    assert.equal(r.status, 1, `${caseLabel} must fail: ${out(r)}`);
    assert.equal(r.stdout, '', `${caseLabel} stdout must be empty: ${out(r)}`);
    assert.ok(r.stderr.includes('F-TST-001'), `${caseLabel} stderr names F-TST-001: ${out(r)}`);
    assert.match(r.stderr, /REQ-GOV-053/, `${caseLabel} stderr names REQ-GOV-053: ${out(r)}`);
    assert.match(r.stderr, /active adopted D<sid4>-<nnn> decision ID in docs\/decisions\.md/, `${caseLabel} stderr states deletion reason: ${out(r)}`);
    assert.match(r.stderr, /\b(?:PR author|Feature owner)\b/, `${caseLabel} stderr names owner: ${out(r)}`);
    assert.match(r.stderr, /re-?run[^\n]*(?:ci:features-diff|pr:preflight)/i, `${caseLabel} stderr directs rerun: ${out(r)}`);
    assert.equal(r.stderr.includes(repo), false, `${caseLabel} must not leak temp repo path: ${out(r)}`);
    assert.doesNotMatch(r.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${caseLabel} must not leak host path: ${out(r)}`);
  };

  // Deletion disclosed without any D<sid4>-<nnn> ID fails exit 1.
  const noDecisionBody = writeTmp(t, 'del-no-dec.md', '## Test changes\n- F-TST-001: deleted obsolete feature without citing decision\n');
  const noDecision = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', noDecisionBody]);
  assertDeletionReport(noDecision, 'deletion without D*');

  // Deletion citing a nonexistent synthetic decision ID fails exit 1.
  const missingDecBody = writeTmp(t, 'del-missing-dec.md', '## Test changes\n- F-TST-001: deleted per nonexistent D9999-999\n');
  const missingDec = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', missingDecBody]);
  assertDeletionReport(missingDec, 'deletion citing nonexistent D*');

  // Deletion citing superseded D7141-050 fails exit 1.
  const supersededDecBody = writeTmp(t, 'del-superseded-dec.md', '## Test changes\n- F-TST-001: deleted per superseded D7141-050\n');
  const supersededDec = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', supersededDecBody]);
  assertDeletionReport(supersededDec, 'deletion citing superseded D*');

  // Deletion citing active adopted D1062-003 passes exit 0.
  const okBody = writeTmp(t, 'del-ok-dec.md', '## Test changes\n- F-TST-001: retired and removed per adopted D1062-003\n');
  const okRes = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', okBody]);
  assert.equal(okRes.status, 0, `deletion citing active adopted D1062-003 must pass: ${out(okRes)}`);
});

test('REQ-GOV-053 rejects leading-dash and whitespace/control git refs with exit 2 and strips inherited GIT_* case-insensitively', (t) => {
  const repo = fixtureRepo(t, { 'docs/features.json': govDoc([F1]) });
  const base = head(repo);
  newBranch(repo, 'feature/hardening');
  const tip = commitFiles(repo, { 'README.md': 'unchanged features\n' }, 'docs: touch readme');

  for (const [expectedFlag, args] of [
    ['--base', ['--repo', repo, '--base=-bad', '--head', tip]],
    ['--head', ['--repo', repo, '--base', base, '--head=--output=/tmp/evil']],
    ['--base', ['--repo', repo, '--base', 'main ref', '--head', tip]],
    ['--head', ['--repo', repo, '--base', base, '--head', 'HEAD\nref']],
  ] as const) {
    const r = runCli([...args]);
    assert.equal(r.status, 2, `invalid ref args ${JSON.stringify(args)} must exit 2: ${out(r)}`);
    assert.equal(r.stdout, '', `invalid ref args ${JSON.stringify(args)} stdout must be empty: ${out(r)}`);
    assert.match(r.stderr, new RegExp(`invalid ${expectedFlag} git ref`, 'i'), `stderr names ${expectedFlag} reason: ${out(r)}`);
    assert.match(r.stderr, /Usage:/i, `stderr prints usage remediation: ${out(r)}`);
    assert.equal(r.stderr.includes(repo), false, `stderr must not leak temp repo path: ${out(r)}`);
    assert.doesNotMatch(r.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `stderr must not leak host path: ${out(r)}`);
  }

  const dirtyEnv: Record<string, string | undefined> = {
    ...cleanEnv(),
    GIT_DIR: '/nonexistent-upper-git-dir',
    git_dir: '/nonexistent-lower-git-dir',
    Git_Work_Tree: '/nonexistent-mixed-work-tree',
  };
  const r = spawnSync(process.execPath, [CLI, '--repo', repo, '--base', base, '--head', tip], {
    cwd: REPO_ROOT,
    env: dirtyEnv,
    encoding: 'utf8',
    timeout: 30_000,
  });
  assert.equal(r.error, undefined);
  assert.equal(r.status, 0, `case-insensitive GIT_* stripping must succeed: stdout=${r.stdout} stderr=${r.stderr}`);
});

test('REQ-GOV-053 strips REQ-HRN-108 disallowed code points before checking 10-char and placeholder Test changes disclosures on retirement and deletion', (t) => {
  // 1. Retired and superseded transitions reject disallowed code-point padding while accepting genuine >= 10 visible chars.
  for (const [label, transitioned] of [
    ['superseded', { ...F1, status: 'superseded', supersededBy: ['F-TST-002'] } satisfies GovFeature],
    [
      'retired',
      { ...F1, status: 'retired', requirements: ['REQ-TST-001'], retiredReason: 'Retired under D1062-003 after consolidation.' } satisfies GovFeature,
    ],
  ] as const) {
    const repo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]) });
    const base = head(repo);
    newBranch(repo, `feature/pad-${label}`);
    const tip = commitFiles(repo, { 'docs/features.json': govDoc([transitioned, F2]) }, `chore: transition F-TST-001 to ${label}`);

    // Positive control: genuine >= 10 visible non-whitespace characters pass exit 0.
    const okBody = writeTmp(t, `ok-pad-${label}.md`, `## Test changes\n- F-TST-001: transitioned to ${label} under adopted governance policy\n`);
    const okRes = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', okBody]);
    assert.equal(okRes.status, 0, `${label} positive control: ${out(okRes)}`);

    // Negative controls: disallowed code points (\u200B, \u202E, \uFEFF) must not pad short or placeholder reasons to >= 10 chars.
    const paddedEntries: readonly [string, string][] = [
      ['short plus U+200B', '- F-TST-001: short\u200B\u200B\u200B\u200B\u200B\u200B'],
      ['placeholder none plus U+200B', '- F-TST-001: none\u200B\u200B\u200B\u200B\u200B\u200B'],
      ['placeholder fix later plus U+202E', '- F-TST-001: fix\u202E later\u202E\u202E'],
      ['only disallowed U+FEFF U+200B U+202E', '- F-TST-001: \uFEFF\u200B\u202E\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B'],
    ];
    for (const [caseLabel, entry] of paddedEntries) {
      const badBody = writeTmp(t, `bad-pad-${label}.md`, `## Test changes\n${entry}\n`);
      const badRes = runCli(['--repo', repo, '--base', base, '--head', tip, '--body-file', badBody]);
      assert.equal(badRes.status, 1, `${label} (${caseLabel}) must fail exit 1: ${out(badRes)}`);
      assert.ok(badRes.stderr.includes('F-TST-001'), `${label} (${caseLabel}) stderr must name F-TST-001: ${out(badRes)}`);
      assert.match(badRes.stderr, /REQ-GOV-053/, `${label} (${caseLabel}) stderr must name REQ-GOV-053: ${out(badRes)}`);
    }
  }

  // 2. Feature deletion citing an active 9-char decision ID padded with disallowed code points fails exit 1; genuine >= 10 visible chars pass exit 0.
  const delRepo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]), 'docs/decisions.md': GOV_DECISIONS_MD });
  const delBase = head(delRepo);
  newBranch(delRepo, 'feature/pad-delete');
  const delTip = commitFiles(delRepo, { 'docs/features.json': govDoc([F2]) }, 'chore: delete F-TST-001');

  const delOkBody = writeTmp(t, 'ok-pad-del.md', '## Test changes\n- F-TST-001: retired and deleted under adopted D1062-003\n');
  const delOkRes = runCli(['--repo', delRepo, '--base', delBase, '--head', delTip, '--body-file', delOkBody]);
  assert.equal(delOkRes.status, 0, `deletion positive control: ${out(delOkRes)}`);

  for (const [caseLabel, entry] of [
    ['9-char active D1062-003 plus U+200B', '- F-TST-001: D1062-003\u200B\u200B\u200B'],
    ['9-char active D1062-003 plus U+202E', '- F-TST-001: D1062-003\u202E\u202E'],
  ] as const) {
    const delBadBody = writeTmp(t, 'bad-pad-del.md', `## Test changes\n${entry}\n`);
    const delBadRes = runCli(['--repo', delRepo, '--base', delBase, '--head', delTip, '--body-file', delBadBody]);
    assert.equal(delBadRes.status, 1, `deletion (${caseLabel}) must fail exit 1: ${out(delBadRes)}`);
    assert.ok(delBadRes.stderr.includes('F-TST-001'), `deletion (${caseLabel}) stderr must name F-TST-001: ${out(delBadRes)}`);
    assert.match(delBadRes.stderr, /REQ-GOV-053/, `deletion (${caseLabel}) stderr must name REQ-GOV-053: ${out(delBadRes)}`);
  }
});

// REQ-GOV-053, REQ-HRN-071, D40ff-008: undeclared feature retirement/deletion stderr must name owner and direct rerun.

function hasDisallowedCodePointFeatures(line: string): boolean {
  for (let i = 0; i < line.length; ) {
    const cp = line.codePointAt(i);
    if (cp === undefined) break;
    if (
      (cp >= 0x0000 && cp <= 0x001f) ||
      (cp >= 0x007f && cp <= 0x009f) ||
      cp === 0x061c ||
      (cp >= 0x200b && cp <= 0x200f) ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2060 && cp <= 0x2069) ||
      cp === 0xfeff
    ) {
      return true;
    }
    i += cp > 0xffff ? 2 : 1;
  }
  return false;
}

test('REQ-GOV-053 undeclared status retirement or feature deletion stderr names responsible owner and directs rerun', (t) => {
  const ownerRe = /\b(?:PR author|Feature owner|Owner:\s*\S+)\b/i;
  const rerunRe = /\bre-?run(?:ning)?\b[^\n]*(?:ci:features-diff|pr:preflight)/i;

  const assertActionableStderr = (r: Run, repo: string, label: string): void => {
    assert.equal(r.status, 1, `${label}: expected exit 1: ${out(r)}`);
    assert.equal(r.stdout, '', `${label}: stdout must be empty on exit 1: ${out(r)}`);
    assert.match(r.stderr, /REQ-GOV-053/, `${label}: stderr must name REQ-GOV-053: ${out(r)}`);
    assert.ok(r.stderr.includes('F-TST-001'), `${label}: stderr must name F-TST-001: ${out(r)}`);
    assert.match(r.stderr, /## Test changes/, `${label}: stderr must name ## Test changes: ${out(r)}`);
    assert.match(r.stderr, ownerRe, `${label}: stderr must name responsible owner (PR author / Feature owner): ${out(r)}`);
    assert.match(r.stderr, rerunRe, `${label}: stderr must direct re-running ci:features-diff or pr:preflight: ${out(r)}`);
    assert.equal(r.stderr.includes(repo), false, `${label}: P11 stderr must not leak absolute temp repo path: ${out(r)}`);
    assert.doesNotMatch(r.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: P11 stderr must not leak host path: ${out(r)}`);
    for (const line of r.stderr.split('\n')) {
      assert.equal(hasDisallowedCodePointFeatures(line), false, `${label}: stderr must not emit REQ-HRN-108 code points: ${JSON.stringify(line)}`);
    }
  };

  // 1. Undeclared status transition to retired and superseded.
  for (const [label, transitioned] of [
    [
      'undeclared retired transition',
      { ...F1, status: 'retired', requirements: [], retiredReason: 'Retired under D1062-003 after consolidation.' } satisfies GovFeature,
    ],
    ['undeclared superseded transition', { ...F1, status: 'superseded', supersededBy: ['F-TST-002'] } satisfies GovFeature],
  ] as const) {
    const repo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]) });
    const base = head(repo);
    newBranch(repo, 'feature/undeclared-status');
    const tip = commitFiles(repo, { 'docs/features.json': govDoc([transitioned, F2]) }, `chore: ${label}`);
    assertActionableStderr(runCli(['--repo', repo, '--base', base, '--head', tip]), repo, label);
  }

  // 2. Undeclared deletion and deletion citing a superseded decision ID.
  const delRepo = fixtureRepo(t, { 'docs/features.json': govDoc([F1, F2]), 'docs/decisions.md': GOV_DECISIONS_MD });
  const delBase = head(delRepo);
  newBranch(delRepo, 'feature/undeclared-delete');
  const delTip = commitFiles(delRepo, { 'docs/features.json': govDoc([F2]) }, 'chore: delete F-TST-001');
  assertActionableStderr(runCli(['--repo', delRepo, '--base', delBase, '--head', delTip]), delRepo, 'undeclared deletion');

  const supersededBody = writeTmp(t, 'del-superseded-owner-rerun.md', '## Test changes\n- F-TST-001: deleted per superseded D7141-050\n');
  assertActionableStderr(
    runCli(['--repo', delRepo, '--base', delBase, '--head', delTip, '--body-file', supersededBody]),
    delRepo,
    'deletion citing superseded D7141-050',
  );
});
