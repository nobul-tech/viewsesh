// RFC-0000 REQ-GOV-034 tests: decision rows committed before an RFC review
// (TC-0000-02 "Decision commitment" cases P10, N39 and N40; D1062-001,
// D2ffd-002). Each case builds a temporary git repository and runs the
// `npm run check:refs` entry point (tools/repo-check/src/doc-refs.ts) in it
// as a child process; N39 and P10 also read the pinned commit with
// `git show <pinned-sha>:docs/decisions.md`, the source the rfc-reviewer
// Pass 0 instructions name for this check. No reviewer runs here, so the
// Pass 0 observations of P10 and N39 stay with the persisted review reports
// (TC-0000-02 "Proof tags").

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fixtureRepo, git, json, REPO_ROOT, type Tree } from './fixture-repo.ts';

const DOC_REFS_SRC = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'doc-refs.ts');

// A decision ID that no fixture row holds until a case adds it.
const NEW_ID = 'D0a34-001';
const NEW_ROW = `| ${NEW_ID} | Keep the fixture review decision committed before review. | 2026-12-30 | commander | fixture ruling | Lets the review pin a commit that already holds the governing decision. | |`;

const DESIGN_PRINCIPLES = [
  '# viewsesh design principles',
  '',
  'Standalone constitution for every change.',
  '',
  'v1.0 (2026-12-28, M1062-005) establishes standalone governance principles (`D1062-001`).',
  '',
  '## Principles',
  '',
  ...Array.from({ length: 25 }, (_, i) => `- **P${i + 1} Principle ${i + 1}.** Concise standalone repository rule number ${i + 1}.`),
  '',
].join('\n');

function decisionsMd(extraRows: readonly string[] = []): string {
  return [
    '# viewsesh decision log',
    '',
    'v1.0 (2026-12-28, M1062-001) records the fixture decisions.',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
    '| D8efc-001 | Require rationale and all-or-nothing superseded_by on subsequent rows. | 2026-12-26 | commander | governance review | Captures decision intent inline so future maintainers understand why each ruling exists. | |',
    '| D2ffd-002 | Keep design principles standalone without parenthetical decision citation lists. | 2026-12-27 | commander | session log | Preserves always-loaded rule budget while keeping rationale in the decision log. | |',
    '| D1062-001 | Adopt upward-only permanent immutable citations across repository governance. | 2026-12-28 | commander | commander ruling | Prevents churn in historical decision prose while keeping active specifications fresh. | |',
    ...extraRows,
    '',
  ].join('\n');
}

const RFC_PATH = 'rfcs/0000-rfc-process.md';

function rfcCiting(decisionId: string): string {
  return [
    '---',
    'rfc: "0000"',
    'status: Accepted',
    'accepted_date: "2026-12-28"',
    'accepted_by: D1062-001',
    'created: "2026-12-27"',
    'version: "1.0"',
    'target: v0.0',
    'description: "RFC-lite process specification for deterministic decision-commitment testing."',
    'authors:',
    '  - "fixture author"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0000: RFC-lite process',
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-28) initial fixture specification.',
    '',
    '## Summary',
    '',
    'Summary prose for RFC-0000.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    `| REQ-GOV-001 | Requirements shall be written before code (\`D7141-001\`, \`${decisionId}\`). [example] | v0.0 |`,
    '',
  ].join('\n');
}

const RFCS_README = [
  '# RFCs',
  '',
  'Specification index for synthetic fixture testing.',
  '',
  '| RFC | Title | Status |',
  '| --- | --- | --- |',
  '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
  '',
  '## Requirement ID ranges',
  '',
  '| Range | RFC |',
  '| --- | --- |',
  '| `REQ-GOV-001` to `049` | 0000 (process) |',
  '',
].join('\n');

function tree(decisionsRows: readonly string[]): Tree {
  return {
    'package.json': json({ name: '@viewsesh/fixture', version: '0.0.0', private: true, type: 'module' }),
    'docs/design-principles.md': DESIGN_PRINCIPLES,
    'docs/decisions.md': decisionsMd(decisionsRows),
    'rfcs/README.md': RFCS_README,
    [RFC_PATH]: rfcCiting(NEW_ID),
  };
}

interface CheckRefsRun {
  status: number | null;
  stdout: string;
  stderr: string;
}

// Runs `npm run check:refs -- <file>` as the package script does:
// `node tools/repo-check/src/doc-refs.ts`, rooted at the fixture repository,
// with no inherited GIT_* variables.
function checkRefs(root: string, file: string): CheckRefsRun {
  const env: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(k)) env[k] = v;
  }
  const res = spawnSync(process.execPath, [DOC_REFS_SRC, '--root', root, '--', file], {
    cwd: root,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.ifError(res.error);
  assert.equal(res.signal, null);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

// A test-local model of the comparison the rfc-reviewer Pass 0 instructions
// name for REQ-GOV-034: every `D*` ID the RFC at the pinned commit cites
// must appear in `git show <pinned-sha>:docs/decisions.md`. It shows what the
// pinned commit holds; it runs no reviewer. Returns the cited IDs that
// commit lacks.
function missingAtPinnedCommit(root: string, pinnedSha: string): string[] {
  const rfcAtPin = git(root, ['show', `${pinnedSha}:${RFC_PATH}`]);
  const decisionsAtPin = git(root, ['show', `${pinnedSha}:docs/decisions.md`]);
  const declared = new Set<string>();
  for (const m of decisionsAtPin.matchAll(/^\| (D[0-9a-f]{4}-\d{3}) \|/gm)) declared.add(m[1] as string);
  const cited = new Set<string>();
  for (const m of rfcAtPin.matchAll(/\bD[0-9a-f]{4}-\d{3}\b/g)) cited.add(m[0]);
  return [...cited].filter((id) => !declared.has(id)).sort();
}

test('REQ-GOV-034 N40: check:refs exits 1 naming a cited decision ID absent from docs/decisions.md on disk', (t) => {
  const root = fixtureRepo(t, tree([]));
  const res = checkRefs(root, RFC_PATH);
  assert.equal(res.status, 1, `check:refs must exit 1 when ${RFC_PATH} cites ${NEW_ID} and docs/decisions.md lacks it; stderr=${res.stderr}`);
  assert.match(res.stderr, new RegExp(`\\b${NEW_ID}\\b`), `check:refs must name the missing decision ID ${NEW_ID}; stderr=${res.stderr}`);
  assert.match(res.stderr, /rfcs\/0000-rfc-process\.md/, 'check:refs must name the citing RFC');
  assert.match(res.stderr, /\[nonexistent-id\]/, `check:refs must report the ID as nonexistent; stderr=${res.stderr}`);
});

test('REQ-GOV-034 P10: with the new decision row committed before review and design-principles unchanged, check:refs exits 0 and the pinned commit holds every cited ID', (t) => {
  const root = fixtureRepo(t, tree([NEW_ROW]));
  const pinnedSha = git(root, ['rev-parse', 'HEAD']);
  assert.equal(git(root, ['status', '--porcelain']), '', 'the decision row must be committed, leaving a clean working tree');
  assert.equal(
    git(root, ['show', `${pinnedSha}:docs/design-principles.md`]),
    DESIGN_PRINCIPLES.trimEnd(),
    'docs/design-principles.md stays unchanged: no two-file parity edit is needed',
  );

  const res = checkRefs(root, RFC_PATH);
  assert.equal(res.status, 0, `check:refs must exit 0 once ${NEW_ID} is committed; stderr=${res.stderr}`);
  assert.doesNotMatch(res.stderr, new RegExp(`\\b${NEW_ID}\\b`), 'check:refs must raise no finding naming the committed ID');
  assert.deepEqual(missingAtPinnedCommit(root, pinnedSha), [], 'Pass 0 finds every cited decision ID at the pinned commit');
});

test('REQ-GOV-034 N39: a cited decision ID present only in the working tree passes check:refs but is missing at the pinned commit, which the rfc-reviewer Pass 0 instructions check', (t) => {
  // Pinned commit: the RFC cites NEW_ID while docs/decisions.md lacks it.
  const root = fixtureRepo(t, tree([]));
  const pinnedSha = git(root, ['rev-parse', 'HEAD']);
  // The author adds the row to the working tree without committing it.
  fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), decisionsMd([NEW_ROW]));
  assert.match(git(root, ['status', '--porcelain']), /docs\/decisions\.md/, 'the decision row stays uncommitted');

  const res = checkRefs(root, RFC_PATH);
  assert.equal(res.status, 0, `check:refs reads the working tree and must exit 0; stderr=${res.stderr}`);
  assert.deepEqual(missingAtPinnedCommit(root, pinnedSha), [NEW_ID], 'Pass 0 finds the ID missing at the pinned commit');

  // Committing the row and pinning the new commit clears the Pass 0 finding.
  git(root, ['add', 'docs/decisions.md']);
  git(root, ['commit', '-q', '--no-verify', '-m', 'commit decision row']);
  assert.deepEqual(missingAtPinnedCommit(root, git(root, ['rev-parse', 'HEAD'])), [], 'the rerun at the new pinned commit finds nothing missing');

  // The rfc-reviewer sources direct Pass 0 to this check for REQ-GOV-034.
  for (const rel of ['agents/prompts/rfc-reviewer.md', 'agents/skills/rfc-reviewer/SKILL.md']) {
    const text = fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\s+/g, ' ');
    const at = text.indexOf('git show <pinned-sha>:docs/decisions.md');
    assert.ok(at >= 0, `${rel} must name git show <pinned-sha>:docs/decisions.md`);
    const near = text.slice(Math.max(0, at - 300), at + 300);
    assert.ok(near.includes('REQ-GOV-034'), `${rel} must tie the pinned-commit check to REQ-GOV-034 beside it`);
    assert.ok(text.includes('Pass 0'), `${rel} must assign the check to Pass 0`);
  }
});
