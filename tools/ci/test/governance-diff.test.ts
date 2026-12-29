// Tests for diff-derived five-entity PR governance transition checks (tools/ci/src/governance-diff.ts):
// RFC-0040 REQ-GOV-090, REQ-GOV-091, REQ-GOV-092; RFC-0016 REQ-DLV-065; D2ffd-005, D65ce-063, D40ff-008.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { runGovernanceSync } from '../../governance/src/governance-sync.ts';
import { runTrace } from '../../governance/src/trace.ts';
import { runDocRefs } from '../../repo-check/src/doc-refs.ts';
import { type GovernanceDiffOptions, isGovernanceOrBotListPath, parseGitRange, runCli, runGovernanceDiff } from '../src/governance-diff.ts';

const ALL_GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
  '',
].join('\n');

const BOT_AUTHORS_JSON = JSON.stringify(
  {
    version: 1,
    bots: [
      {
        role: 'dependabot',
        login: 'dependabot[bot]',
        author_name: 'dependabot[bot]',
        author_email: '49699333+dependabot[bot]@users.noreply.github.com',
      },
      {
        role: 'release',
        login: 'viewsesh-bot[bot]',
        author_name: 'viewsesh-bot[bot]',
        author_email: '368325104+viewsesh-bot[bot]@users.noreply.github.com',
        merge_app: true,
      },
    ],
  },
  null,
  2,
);

const GIT_CONFIG = [
  '-c',
  'user.name=viewsesh-test',
  '-c',
  'user.email=info@nobul.tech',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'core.autocrlf=false',
  '-c',
  'core.safecrlf=false',
  '-c',
  'init.defaultBranch=main',
  '-c',
  'core.hooksPath=.git/viewsesh-no-hooks',
];

function cleanGitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(key) && key !== 'NODE_TEST_CONTEXT' && key !== 'GITHUB_EVENT_PATH' && key !== 'GITHUB_ACTOR') {
      env[key] = value;
    }
  }
  return env;
}

function gitRun(cwd: string, args: string[], input?: string): SpawnSyncReturns<string> {
  return spawnSync('git', [...GIT_CONFIG, ...args], { cwd, input, env: cleanGitEnv(), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function git(cwd: string, args: string[], input?: string): string {
  const r = gitRun(cwd, args, input);
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.error?.message ?? ''} ${r.stderr ?? ''}`);
  return r.stdout.trim();
}

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeFiles(dir: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

function makePrinciples(extraP1 = ''): string {
  const lines = [
    '# viewsesh design principles',
    '',
    'Standalone constitution for every change.',
    '',
    'v1.0 (2026-12-28, M1062-005) establishes standalone governance principles (`D1062-002`).',
    '',
    '## Principles',
    '',
  ];
  for (let n = 1; n <= 25; n += 1) {
    const suffix = n === 1 && extraP1 !== '' ? ` ${extraP1}` : '';
    lines.push(`- **P${n} Principle ${n}.** Concise standalone repository rule number ${n}.${suffix}`);
  }
  lines.push('');
  return lines.join('\n');
}

const BASE_DECISION_ROWS: readonly string[] = [
  '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
  '| D7141-050 | Legacy two-file citation rule retained for historical backfill testing. | 2026-12-08 | commander | founding prompt | | |',
  '| D7141-071 | Commander accepts RFCs or delegates compliant calls. | 2026-12-08 | commander | founding prompt | | |',
  '| D7141-076 | RFC-0000 is accepted by the commander. | 2026-12-08 | commander | founding prompt | | |',
  '| D65ce-063 | RFC-0021 is accepted under D7141-071 at v1.1, once v1.1 passes a compliance check. | 2026-12-14 | session commander 65ce | session 65ce delegation | | |',
  '| D8efc-001 | Require rationale and all-or-nothing superseded_by on subsequent rows. | 2026-12-25 | commander | governance review | Captures decision intent inline so future maintainers understand why each ruling exists. | |',
  '| D8efc-003 | Sequence governance work ahead of RFC-0039 and audit Proposed RFC-0035 before reference use. | 2026-12-25 | commander | sequencing review | Orders governance prerequisites before downstream harness and review work begins. | |',
  '| D2ffd-002 | Keep design principles standalone without parenthetical decision citation lists under P20. | 2026-12-27 | commander | governance review | Preserves always-loaded rule headroom while keeping rationale inside the decision log. | |',
  '| D2ffd-004 | Author RFC-0040 with strict inline YAML frontmatter and zero-dependency parsing. | 2026-12-27 | commander | governance review | Keeps RFC headers machine-readable without introducing external YAML dependencies. | |',
  '| D1062-001 | Adopt P25 upward-only permanent immutable citations across repository governance. | 2026-12-28 | commander | commander ruling | Keeps historical decision prose stable while checking active citations cleanly. | |',
  '| D1062-002 | Accept RFC-0001 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes implementation of the sample accepted governance specification. | |',
  '| D1062-003 | Accept RFC-0035 for early trial. | 2026-12-28 | commander | commander ruling | Temporary trial acceptance replaced by the active ruling below. | D1062-004 |',
  '| D1062-004 | Keep feature and RFC transitions anchored to active adopted decisions. | 2026-12-28 | commander | commander ruling | Ensures superseded rulings cannot authorize new transitions after replacement. | |',
  '| D1062-005 | Accept RFC-0045 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes the synthetic RFC-0045 specification on an unconditional schedule. | |',
  '| D1062-006 | Accept RFC-0045 for implementation. | 2026-12-28 | mission agent | subagent note | Unauthorized author value used to verify strict acceptance authority checks. | |',
  '| D1062-007 | Accept RFC-0045 for implementation. | 2026-12-28 | session commander 1062 extra | session note | Non-end-anchored authority value used to verify strict By validation. | |',
];

function makeDecisionsMd(rows: readonly string[] = BASE_DECISION_ROWS): string {
  return [
    '# viewsesh decision log',
    '',
    'v1.0 (2026-12-28, M1062-005) establishes the baseline governance decision log.',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

function makeRfc(spec: {
  rfc: string;
  title: string;
  status: 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';
  acceptedDate?: string;
  acceptedBy?: string;
  created?: string;
  version?: string;
  requires?: string[];
  supersedes?: string[];
  supersededBy?: string[];
  reqRows?: string[];
}): string {
  const fm = ['---', `rfc: "${spec.rfc}"`, `status: ${spec.status}`];
  if (spec.acceptedDate !== undefined) fm.push(`accepted_date: "${spec.acceptedDate}"`);
  if (spec.acceptedBy !== undefined) fm.push(`accepted_by: ${spec.acceptedBy}`);
  fm.push(
    `created: "${spec.created ?? '2026-12-27'}"`,
    `version: "${spec.version ?? '1.0'}"`,
    'target: v0.0',
    `description: "${spec.title} specification for deterministic governance testing."`,
    'authors:',
    '  - "fixture author"',
    `requires: [${(spec.requires ?? []).map((r) => `"${r}"`).join(', ')}]`,
    `supersedes: [${(spec.supersedes ?? []).map((r) => `"${r}"`).join(', ')}]`,
    `superseded_by: [${(spec.supersededBy ?? []).map((r) => `"${r}"`).join(', ')}]`,
    '---',
  );
  return [
    ...fm,
    '',
    `# RFC-${spec.rfc}: ${spec.title}`,
    '',
    'Versions:',
    '',
    `- v${spec.version ?? '1.0'} (2026-12-28) initial fixture specification.`,
    '',
    '## Summary',
    '',
    `Summary prose for RFC-${spec.rfc}.`,
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...(spec.reqRows ?? []),
    '',
  ].join('\n');
}

function makeRfcsReadme(extraRows: readonly string[] = []): string {
  const rows = [
    '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
    '| [0001](0001-sample.md) | Sample governance spec | Accepted |',
    '| [0021](0021-dev-releases.md) | Developer releases | Proposed |',
    '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
    ...extraRows,
  ];
  return [
    '# RFCs',
    '',
    'Specification index for synthetic governance-diff testing.',
    '',
    '| RFC | Title | Status |',
    '| --- | --- | --- |',
    ...rows,
    '',
    '## Requirement ID ranges',
    '',
    'RFC-0039 (`REQ-HOC-001` and up) and RFC-0040 (`REQ-GOV-050` to `149`) are reserved.',
    '',
    '| Range | RFC |',
    '| --- | --- |',
    '| `REQ-GOV-001` to `049` | 0000 (process) |',
    '| `REQ-TST-001` to `099` | 0001 (sample) |',
    '| `REQ-DEV-001` to `099` | 0021 (developer releases) |',
    '| `REQ-PRO-001` to `099` | 0035 (proposed hook) |',
    '| `REQ-HOC-001` and up | 0039 (reserved OpenCode) |',
    '| `REQ-GOV-050` to `149` | 0040 (reserved lifecycle) |',
    '| `REQ-NEW-001` to `099` | 0045 (reserved synthetic spec) |',
    '| `REQ-SYM-001` to `099` | 0046 (reserved symlink test) |',
    '| `REQ-GIT-001` to `099` | 0047 (reserved gitlink test) |',
    '',
  ].join('\n');
}

function makeFeaturesJson(
  features: Array<{
    id: string;
    title: string;
    requirements: string[];
    status: string;
    tests: string[];
    note?: string;
    supersededBy?: string[];
    retiredReason?: string;
  }>,
): string {
  return `${JSON.stringify({ version: 1, features }, null, 2)}\n`;
}

const BASE_FEATURES = [
  {
    id: 'F-GOV-001',
    title: 'Core RFC process',
    requirements: ['REQ-GOV-001'],
    status: 'passing',
    tests: ['tools/sample/test/sample.test.ts'],
  },
  {
    id: 'F-TST-001',
    title: 'Sample governance feature',
    requirements: ['REQ-TST-001'],
    status: 'failing',
    tests: [],
    note: 'Tracked in #101.',
  },
  {
    id: 'F-DEV-001',
    title: 'Developer release workflow',
    requirements: ['REQ-DEV-001'],
    status: 'failing',
    tests: [],
    note: 'Tracked in #173.',
  },
  {
    id: 'F-PRO-001',
    title: 'Proposed hook scaffold',
    requirements: ['REQ-PRO-001'],
    status: 'failing',
    tests: [],
    note: 'Tracked in #314.',
  },
];

function syncGeneratedIndexes(dir: string): void {
  const syncRes = runGovernanceSync({ root: dir });
  assert.equal(syncRes.exitCode, 0, `fixture governance:sync failed:\n${syncRes.stderr}`);
  const traceRes = runTrace({ root: dir, write: true });
  assert.equal(traceRes.exitCode, 0, `fixture trace failed:\n${traceRes.stderr}`);
}

function createGovRepo(t: TestContext): { dir: string; baseSha: string } {
  const dir = tempDir(t, 'viewsesh-gov-diff-');
  git(dir, ['init', '-q', '-b', 'main']);
  writeFiles(dir, {
    'package.json': `${JSON.stringify({ name: '@viewsesh/gov-fixture', version: '0.0.0', private: true, type: 'module', workspaces: ['tools/*'] }, null, 2)}\n`,
    '.gitattributes': ALL_GENERATED_GITATTRIBUTES,
    '.github/bot-authors.json': BOT_AUTHORS_JSON,
    'README.md': '# Fixture repository\n\nFollow P1 and P25 for governance verification.\n',
    'docs/design-principles.md': makePrinciples(),
    'docs/decisions.md': makeDecisionsMd(),
    'docs/features.json': makeFeaturesJson(BASE_FEATURES),
    'rfcs/README.md': makeRfcsReadme(),
    'rfcs/0000-rfc-process.md': makeRfc({
      rfc: '0000',
      title: 'RFC-lite process',
      status: 'Accepted',
      acceptedDate: '2026-12-08',
      acceptedBy: 'D7141-076',
      created: '2026-12-08',
      reqRows: ['| REQ-GOV-001 | Merge shall not auto-accept RFCs (`D7141-076`). [example] | v0.0 |'],
    }),
    'rfcs/0001-sample.md': makeRfc({
      rfc: '0001',
      title: 'Sample governance spec',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      requires: ['0000'],
      reqRows: ['| REQ-TST-001 | The sample tool shall emit clean diagnostics (`D1062-002`). [example] | v0.0 |'],
    }),
    'rfcs/0021-dev-releases.md': makeRfc({
      rfc: '0021',
      title: 'Developer releases',
      status: 'Proposed',
      created: '2026-12-13',
      requires: ['0000'],
      reqRows: ['| REQ-DEV-001 | Developer builds shall run offline (`D7141-071`). [example] | v0.0 |'],
    }),
    'rfcs/0035-proposed-hook.md': makeRfc({
      rfc: '0035',
      title: 'Proposed hook contract',
      status: 'Proposed',
      requires: ['0000'],
      reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
    }),
    'tools/sample/test/sample.test.ts': "import { test } from 'node:test';\ntest('REQ-GOV-001 sample', () => {});\n",
  });
  syncGeneratedIndexes(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '-m', 'chore: base governance fixture']);
  const refsRes = runDocRefs({ root: dir, all: true });
  assert.equal(refsRes.exitCode, 0, `base fixture audit:refs must be clean:\n${refsRes.stderr}`);
  return { dir, baseSha: git(dir, ['rev-parse', 'HEAD']) };
}

function makePrBody(opts: { decisionRollout?: string; reviewAfter?: string } = {}): string {
  const lines = [
    '## Summary',
    '',
    'Synthetic governance transition pull request.',
    '',
    'Depends on: none',
    'Agent-Session: 893905db-e5cc-48d2-b2c4-38739ec640ff',
    '',
    '## Requirements',
    '',
    '- RFC-0040 REQ-GOV-090..092',
    '',
    '## Tests',
    '',
    '- node --test tools/ci/test/governance-diff.test.ts',
    '',
    '## Test changes',
    '',
    'None',
    '',
    '## Review after',
    '',
    opts.reviewAfter ?? 'None',
    '',
    '## Evidence',
    '',
    'Local synthetic checks pass.',
    '',
    '## AI assistance',
    '',
    'None',
    '',
  ];
  if (opts.decisionRollout !== undefined) {
    lines.push('## Decision rollout', '', opts.decisionRollout, '');
  }
  return lines.join('\n');
}

function commitBranch(dir: string, branch: string, baseSha: string, mutate: () => void, message: string): string {
  git(dir, ['checkout', '-q', '-B', branch, baseSha]);
  mutate();
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-m', message]);
  return git(dir, ['rev-parse', 'HEAD']);
}

function runDiff(options: GovernanceDiffOptions) {
  return runGovernanceDiff(options);
}

// REQ-GOV-090: split-endpoint parsing & path classification.

test('REQ-GOV-090 parseGitRange validates split endpoints and isGovernanceOrBotListPath classifies governance and bot-list paths', () => {
  assert.deepEqual(parseGitRange('main..HEAD'), { base: 'main', head: 'HEAD', dots: '..' });
  assert.deepEqual(parseGitRange('origin/main...feature/gov-check'), { base: 'origin/main', head: 'feature/gov-check', dots: '...' });

  for (const invalid of [
    '',
    'main',
    'main..--output=/tmp/evil',
    '--base..HEAD',
    'main...--upload-pack=evil',
    'a..b..c',
    'a...b..c',
    '..HEAD',
    'main..',
    'main ..HEAD',
    'main..HEAD ',
    'main..\x00HEAD',
    'main..\nHEAD',
  ]) {
    assert.equal(parseGitRange(invalid), null, `expected invalid range to return null: ${JSON.stringify(invalid)}`);
  }

  for (const govPath of [
    'docs/design-principles.md',
    'docs/decisions.md',
    'rfcs/0040-governance-lifecycle.md',
    'docs/features.json',
    '.github/bot-authors.json',
  ]) {
    assert.equal(isGovernanceOrBotListPath(govPath), true, `expected governance/bot-list path: ${govPath}`);
  }
  for (const other of ['README.md', 'rfcs/README.md', 'rfcs/TEMPLATE.md', 'docs/progress.md', 'tools/ci/src/pr-metadata.ts']) {
    assert.equal(isGovernanceOrBotListPath(other), false, `expected non-governance path: ${other}`);
  }
});

// REQ-GOV-090 environment: disposable-repo merge-base normalization, Decision rollout, stale indexes, check:refs --diff, and CLI.

test('REQ-GOV-090 environment: runGovernanceDiff validates split endpoints, normalizes behind-main two-dot ranges, enforces Decision rollout, stale indexes, and check:refs diff', (t) => {
  const { dir, baseSha } = createGovRepo(t);

  // 1. Split-endpoint invalid range exits 2.
  const invalidRange = runDiff({ root: dir, range: 'main..--output=/tmp/evil', prBody: makePrBody() });
  assert.equal(invalidRange.ok, false);
  assert.equal(invalidRange.exitCode, 2);

  // 2. mergeBase === head is a clean no-op.
  const noop = runDiff({ root: dir, range: `${baseSha}..${baseSha}`, prBody: makePrBody() });
  assert.equal(noop.ok, true);
  assert.equal(noop.exitCode, 0);
  assert.equal(noop.governanceChanged, false);

  // 3. Behind-main two-dot range: branch edits README.md while main later edits docs/decisions.md; merge-base normalization sees zero governance edits.
  const featureSha = commitBranch(
    dir,
    'feature/readme-only',
    baseSha,
    () => {
      writeFiles(dir, { 'README.md': '# Fixture repository\n\nFollow P1 and P25 for updated documentation.\n' });
    },
    'docs: update readme',
  );
  const advancedMain = commitBranch(
    dir,
    'main',
    baseSha,
    () => {
      const extra =
        '| D1062-020 | Record main-only operational note. | 2026-12-28 | commander | main commit | Ensures two-dot ranges behind main normalize through merge-base cleanly. | |';
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, extra]) });
      syncGeneratedIndexes(dir);
    },
    'docs: advance main decisions',
  );
  git(dir, ['checkout', '-q', 'feature/readme-only']);
  const behindMain = runDiff({ root: dir, range: `${advancedMain}..${featureSha}`, prBody: makePrBody() });
  assert.equal(behindMain.ok, true, `behind-main non-governance branch must pass: ${behindMain.stderr}`);
  assert.equal(behindMain.exitCode, 0);
  assert.equal(behindMain.governanceChanged, false);

  // 4. Three-dot range editing docs/decisions.md cleanly: passes with substantive or None-with-reason Decision rollout; fails without it (and without raw PR echo).
  const newRow =
    '| D1062-021 | Keep governance tests isolated to temporary directories. | 2026-12-28 | commander | governance review | Prevents disposable repository tests from touching the real checkout. | |';
  const decHead = commitBranch(
    dir,
    'feature/decision-add',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, newRow]) });
      syncGeneratedIndexes(dir);
    },
    'docs: add D1062-021',
  );
  const missingRollout = runDiff({
    root: dir,
    range: `${baseSha}...${decHead}`,
    prBody: `${makePrBody()}\n### Decision Rollout: synthetic-private-sentinel\n\nNone\n`,
  });
  assert.equal(missingRollout.ok, false);
  assert.equal(missingRollout.exitCode, 1);
  assert.ok(missingRollout.findings.some((f) => f.req === 'REQ-DLV-065' || f.req === 'REQ-GOV-090'));
  assert.doesNotMatch(missingRollout.stderr, /synthetic-private-sentinel/, 'P11: diagnostics must not echo raw PR text');
  assert.match(missingRollout.stderr, /pr:preflight/);

  const validRolloutNone = runDiff({
    root: dir,
    range: `${baseSha}...${decHead}`,
    prBody: makePrBody({ decisionRollout: 'None \u2014 records test isolation ruling with zero unimplemented code obligations.' }),
  });
  assert.equal(validRolloutNone.ok, true, validRolloutNone.stderr);
  assert.equal(validRolloutNone.exitCode, 0);
  assert.equal(validRolloutNone.governanceChanged, true);

  const validRolloutSubstantive = runDiff({
    root: dir,
    range: `${baseSha}...${decHead}`,
    prBody: makePrBody({ decisionRollout: '- D1062-021 -> tools/ci/test/governance-diff.test.ts, owner: ci maintainer, v0.0, #424' }),
  });
  assert.equal(validRolloutSubstantive.ok, true, validRolloutSubstantive.stderr);
  assert.equal(validRolloutSubstantive.exitCode, 0);

  // 5. Stale governance:sync index fails exit 1.
  const staleSyncHead = commitBranch(
    dir,
    'feature/stale-sync',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/design-principles.md': makePrinciples().replace('**P1 Principle 1.**', '**P1 Updated principle title.**') });
    },
    'docs: edit principles without governance:sync',
  );
  const staleSync = runDiff({ root: dir, range: `${baseSha}..${staleSyncHead}`, prBody: makePrBody() });
  assert.equal(staleSync.ok, false);
  assert.equal(staleSync.exitCode, 1);
  assert.match(staleSync.stderr, /governance:sync/);

  // 6. Stale docs/traceability.md fails exit 1.
  const staleTraceHead = commitBranch(
    dir,
    'feature/stale-trace',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0035-proposed-hook.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Proposed',
          requires: ['0000'],
          reqRows: [
            '| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |',
            '| REQ-PRO-002 | Hook checks shall emit actionable diagnostics (`D8efc-003`). [example] | v0.0 |',
          ],
        }),
      });
      const syncOnly = runGovernanceSync({ root: dir });
      assert.equal(syncOnly.exitCode, 0, syncOnly.stderr);
    },
    'docs: add REQ-PRO-002 without npm run trace',
  );
  const staleTrace = runDiff({ root: dir, range: `${baseSha}..${staleTraceHead}`, prBody: makePrBody() });
  assert.equal(staleTrace.ok, false);
  assert.equal(staleTrace.exitCode, 1);
  assert.match(staleTrace.stderr, /trace/i);

  // 7. Targeted check:refs --diff failure exits 1.
  const badRefHead = commitBranch(
    dir,
    'feature/bad-ref',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/design-principles.md': makePrinciples('References REQ-FAKE-999 illegally.') });
      syncGeneratedIndexes(dir);
    },
    'docs: cite nonexistent REQ-FAKE-999',
  );
  const badRef = runDiff({ root: dir, range: `${baseSha}..${badRefHead}`, prBody: makePrBody() });
  assert.equal(badRef.ok, false);
  assert.equal(badRef.exitCode, 1);
  assert.match(badRef.stderr, /check:refs|REQ-FAKE-999/);

  // 8. runCli handles --help (exit 0) and invalid split endpoint (exit 2).
  let helpOut = '';
  const helpCode = runCli(['--help'], {
    stdout: (s) => {
      helpOut += s;
    },
  });
  assert.equal(helpCode, 0);
  assert.match(helpOut, /Usage:/i);

  const bodyPath = path.join(tempDir(t, 'viewsesh-gov-cli-body-'), 'pr-body.md');
  fs.writeFileSync(bodyPath, makePrBody(), 'utf8');
  const cliBadRange = runCli(['--root', dir, '--range', 'main..--output=/tmp/evil', '--body-file', bodyPath], { stderr: () => {} });
  assert.equal(cliBadRange, 2);
});

// REQ-GOV-091: zero merge auto-acceptance/auto-supersession across both status A and status M RFCs.

test('REQ-GOV-091 rejects status A and status M Accepted/Implemented RFCs on missing, superseded, non-acceptance, bad-authority, or bad-date accepted_by', (t) => {
  const { dir, baseSha } = createGovRepo(t);

  const expectRejected = (label: string, branch: string, mutate: () => void, prBody = makePrBody()) => {
    const headSha = commitBranch(dir, branch, baseSha, mutate, `test: ${label}`);
    const res = runDiff({ root: dir, range: `${baseSha}..${headSha}`, prBody });
    assert.equal(res.ok, false, `${label}: expected ok=false, got stdout=${res.stdout} stderr=${res.stderr}`);
    assert.equal(res.exitCode, 1, `${label}: expected exit 1, got ${res.exitCode}`);
    assert.ok(
      res.findings.some((f) => f.req === 'REQ-GOV-091'),
      `${label}: expected REQ-GOV-091 finding, got ${JSON.stringify(res.findings)}`,
    );
  };

  // Status M (promoting Proposed RFC-0035): missing accepted_date/accepted_by.
  expectRejected('status M missing accepted_by', 'm-missing-by', () => {
    writeFiles(dir, {
      'rfcs/0035-proposed-hook.md': makeRfc({
        rfc: '0035',
        title: 'Proposed hook contract',
        status: 'Accepted',
        requires: ['0000'],
        reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme().replace(
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
      ),
    });
  });

  // Status M: superseded accepted_by (D1062-003 superseded by D1062-004).
  expectRejected('status M superseded accepted_by', 'm-superseded-by', () => {
    writeFiles(dir, {
      'rfcs/0035-proposed-hook.md': makeRfc({
        rfc: '0035',
        title: 'Proposed hook contract',
        status: 'Accepted',
        acceptedDate: '2026-12-28',
        acceptedBy: 'D1062-003',
        requires: ['0000'],
        reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme().replace(
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
      ),
    });
    syncGeneratedIndexes(dir);
  });

  // Status M: nonexistent accepted_by.
  expectRejected('status M absent accepted_by', 'm-absent-by', () => {
    writeFiles(dir, {
      'rfcs/0035-proposed-hook.md': makeRfc({
        rfc: '0035',
        title: 'Proposed hook contract',
        status: 'Accepted',
        acceptedDate: '2026-12-28',
        acceptedBy: 'D9999-999',
        requires: ['0000'],
        reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme().replace(
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
      ),
    });
  });

  // Status M: live mergeBase row D8efc-003 attempting to self-accept RFC-0035 (non-acceptance scoping row!).
  expectRejected('status M D8efc-003 self-accept RFC-0035', 'm-d8efc-003', () => {
    writeFiles(dir, {
      'rfcs/0035-proposed-hook.md': makeRfc({
        rfc: '0035',
        title: 'Proposed hook contract',
        status: 'Accepted',
        acceptedDate: '2026-12-25',
        acceptedBy: 'D8efc-003',
        requires: ['0000'],
        reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme().replace(
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
        '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
      ),
    });
    syncGeneratedIndexes(dir);
  });

  // Status A: new RFC-0039 added at Accepted citing D8efc-003 (non-acceptance scoping row!).
  expectRejected('status A D8efc-003 self-accept RFC-0039', 'a-d8efc-003', () => {
    writeFiles(dir, {
      'rfcs/0039-harness-opencode.md': makeRfc({
        rfc: '0039',
        title: 'OpenCode harness',
        status: 'Accepted',
        acceptedDate: '2026-12-25',
        acceptedBy: 'D8efc-003',
        requires: ['0000'],
        reqRows: ['| REQ-HOC-001 | OpenCode harness shall emit clean hooks (`D8efc-003`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme(['| [0039](0039-harness-opencode.md) | OpenCode harness | Accepted |']),
      'docs/features.json': makeFeaturesJson([
        ...BASE_FEATURES,
        { id: 'F-HOC-001', title: 'OpenCode harness', requirements: ['REQ-HOC-001'], status: 'failing', tests: [], note: 'Tracked in #431.' },
      ]),
    });
    syncGeneratedIndexes(dir);
  });

  // Status A: new RFC-0040 added at Accepted citing D2ffd-004 (authoring/scoping row, NOT acceptance) and D2ffd-002 (unrelated policy row).
  for (const [label, decisionId] of [
    ['status A D2ffd-004 non-acceptance', 'D2ffd-004'],
    ['status A D2ffd-002 unrelated policy', 'D2ffd-002'],
  ] as const) {
    expectRejected(label, `a-${decisionId.toLowerCase()}`, () => {
      writeFiles(dir, {
        'rfcs/0040-governance-lifecycle.md': makeRfc({
          rfc: '0040',
          title: 'Unified governance lifecycle',
          status: 'Accepted',
          acceptedDate: '2026-12-27',
          acceptedBy: decisionId,
          requires: ['0000'],
          reqRows: ['| REQ-GOV-050 | Principles stay standalone (`D2ffd-002`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme(['| [0040](0040-governance-lifecycle.md) | Unified governance lifecycle | Accepted |']),
        'docs/features.json': makeFeaturesJson([
          ...BASE_FEATURES,
          { id: 'F-GOV-050', title: 'Unified governance', requirements: ['REQ-GOV-050'], status: 'failing', tests: [], note: 'Tracked in #424.' },
        ]),
      });
      syncGeneratedIndexes(dir);
    });
  }

  // Status A (Implemented): unauthorized By ("mission agent") and non-end-anchored By ("session commander 1062 extra").
  for (const [label, decisionId] of [
    ['status A Implemented unauthorized By', 'D1062-006'],
    ['status A Implemented non-end-anchored By', 'D1062-007'],
  ] as const) {
    expectRejected(label, `a-by-${decisionId.toLowerCase()}`, () => {
      writeFiles(dir, {
        'rfcs/0045-new-spec.md': makeRfc({
          rfc: '0045',
          title: 'Synthetic new spec',
          status: 'Implemented',
          acceptedDate: '2026-12-28',
          acceptedBy: decisionId,
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall validate inputs (`D1062-005`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme(['| [0045](0045-new-spec.md) | Synthetic new spec | Implemented |']),
        'docs/features.json': makeFeaturesJson([
          ...BASE_FEATURES,
          { id: 'F-NEW-001', title: 'Synthetic new feature', requirements: ['REQ-NEW-001'], status: 'failing', tests: [], note: 'Tracked in #424.' },
        ]),
        'tools/sample/test/new.test.ts': "import { test } from 'node:test';\ntest('REQ-NEW-001 sample', () => {});\n",
      });
      syncGeneratedIndexes(dir);
    });
  }

  // Status A: unconditional Date mismatch (D1062-005 date 2026-12-28 vs accepted_date 2026-12-29).
  expectRejected('status A unconditional Date mismatch', 'a-date-mismatch', () => {
    writeFiles(dir, {
      'rfcs/0045-new-spec.md': makeRfc({
        rfc: '0045',
        title: 'Synthetic new spec',
        status: 'Accepted',
        acceptedDate: '2026-12-29',
        acceptedBy: 'D1062-005',
        requires: ['0000'],
        reqRows: ['| REQ-NEW-001 | Synthetic spec shall validate inputs (`D1062-005`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme(['| [0045](0045-new-spec.md) | Synthetic new spec | Accepted |']),
      'docs/features.json': makeFeaturesJson([
        ...BASE_FEATURES,
        { id: 'F-NEW-001', title: 'Synthetic new feature', requirements: ['REQ-NEW-001'], status: 'failing', tests: [], note: 'Tracked in #424.' },
      ]),
    });
    syncGeneratedIndexes(dir);
  });

  // Status M: conditional acceptance (D65ce-063 date 2026-12-14) with backdated accepted_date 2026-12-13 < decision.date.
  expectRejected('status M conditional backdated accepted_date', 'm-cond-backdate', () => {
    writeFiles(dir, {
      'rfcs/0021-dev-releases.md': makeRfc({
        rfc: '0021',
        title: 'Developer releases',
        status: 'Accepted',
        acceptedDate: '2026-12-13',
        acceptedBy: 'D65ce-063',
        created: '2026-12-13',
        requires: ['0000'],
        reqRows: ['| REQ-DEV-001 | Developer builds shall run offline (`D7141-071`). [example] | v0.0 |'],
      }),
      'rfcs/README.md': makeRfcsReadme().replace(
        '| [0021](0021-dev-releases.md) | Developer releases | Proposed |',
        '| [0021](0021-dev-releases.md) | Developer releases | Accepted |',
      ),
    });
    syncGeneratedIndexes(dir);
  });
});

test('REQ-GOV-091 accepts valid unconditional and conditional RFC-0021/D65ce-063 acceptances, emits auditNotices for same-PR accepted_by, and checks Superseded by targets', (t) => {
  const { dir, baseSha } = createGovRepo(t);

  // 1. Valid unconditional acceptance (Date === accepted_date, existing at mergeBase) passes with zero auditNotices.
  const uncondHead = commitBranch(
    dir,
    'ok-uncond',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0045-new-spec.md': makeRfc({
          rfc: '0045',
          title: 'Synthetic new spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-005',
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall validate inputs (`D1062-005`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme(['| [0045](0045-new-spec.md) | Synthetic new spec | Accepted |']),
        'docs/features.json': makeFeaturesJson([
          ...BASE_FEATURES,
          { id: 'F-NEW-001', title: 'Synthetic new feature', requirements: ['REQ-NEW-001'], status: 'failing', tests: [], note: 'Tracked in #424.' },
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: add Accepted RFC-0045',
  );
  const uncondRes = runDiff({ root: dir, range: `${baseSha}..${uncondHead}`, prBody: makePrBody() });
  assert.equal(uncondRes.ok, true, uncondRes.stderr);
  assert.equal(uncondRes.exitCode, 0);
  assert.equal(uncondRes.governanceChanged, true);
  assert.equal(uncondRes.auditNotices.length, 0);

  // 2. Valid conditional acceptance (RFC-0021 / D65ce-063: decision 2026-12-14, accepted_date 2026-12-15 >= 2026-12-14, By: session commander 65ce).
  const condHead = commitBranch(
    dir,
    'ok-cond',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0021-dev-releases.md': makeRfc({
          rfc: '0021',
          title: 'Developer releases',
          status: 'Accepted',
          acceptedDate: '2026-12-15',
          acceptedBy: 'D65ce-063',
          created: '2026-12-13',
          requires: ['0000'],
          reqRows: ['| REQ-DEV-001 | Developer builds shall run offline (`D7141-071`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0021](0021-dev-releases.md) | Developer releases | Proposed |',
          '| [0021](0021-dev-releases.md) | Developer releases | Accepted |',
        ),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: fulfill conditional acceptance of RFC-0021',
  );
  const condRes = runDiff({ root: dir, range: `${baseSha}..${condHead}`, prBody: makePrBody() });
  assert.equal(condRes.ok, true, condRes.stderr);
  assert.equal(condRes.exitCode, 0);
  assert.equal(condRes.governanceChanged, true);

  // 3. Same-PR accepted_by absent from mergeBase passes WITH explicit auditNotices entry.
  const samePrHead = commitBranch(
    dir,
    'ok-same-pr-decision',
    baseSha,
    () => {
      const acceptRow =
        '| D1062-030 | Accept RFC-0035 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes RFC-0035 after review convergence. | |';
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, acceptRow]),
        'rfcs/0035-proposed-hook.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-030',
          requires: ['0000'],
          reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D1062-030`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
        ),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: accept RFC-0035 with D1062-030 in same PR',
  );
  const samePrRes = runDiff({
    root: dir,
    range: `${baseSha}..${samePrHead}`,
    prBody: makePrBody({ decisionRollout: '- D1062-030 -> rfcs/0035-proposed-hook.md, F-PRO-001, owner: harness maintainer, v0.0, #314' }),
  });
  assert.equal(samePrRes.ok, true, samePrRes.stderr);
  assert.equal(samePrRes.exitCode, 0);
  assert.ok(
    samePrRes.auditNotices.some((n) => n.decisionId === 'D1062-030'),
    `expected audit notice for same-PR accepted_by D1062-030, got ${JSON.stringify(samePrRes.auditNotices)}`,
  );

  // 4. Superseded by on Accepted requirement targeting undefined or Proposed ID fails exit 1 with sanitized report.
  for (const [label, targetId, reasonRe] of [
    ['undefined successor', 'REQ-FAKE-999', /does not exist in any head RFC/i],
    ['Proposed RFC successor', 'REQ-PRO-001', /RFC-0035 \(status Proposed; must be Accepted or Implemented\)/i],
  ] as const) {
    const badSupHead = commitBranch(
      dir,
      `bad-sup-${targetId.toLowerCase()}`,
      baseSha,
      () => {
        writeFiles(dir, {
          'rfcs/0001-sample.md': makeRfc({
            rfc: '0001',
            title: 'Sample governance spec',
            status: 'Accepted',
            acceptedDate: '2026-12-28',
            acceptedBy: 'D1062-002',
            requires: ['0000'],
            reqRows: [`| REQ-TST-001 | Superseded by ${targetId} (v1.1). The sample tool shall emit clean diagnostics (\`D1062-002\`). [example] | v0.0 |`],
          }),
        });
        syncGeneratedIndexes(dir);
      },
      `docs: supersede REQ-TST-001 with ${label}`,
    );
    const badSupRes = runDiff({ root: dir, range: `${baseSha}..${badSupHead}`, prBody: makePrBody() });
    assert.equal(badSupRes.ok, false, `${label}: expected failure`);
    assert.equal(badSupRes.exitCode, 1, `${label}: expected exit 1`);
    assert.equal(badSupRes.stdout, '', `${label}: stdout must be empty on exit 1`);
    const supFinding = badSupRes.findings.find((f) => f.req === 'REQ-GOV-091' && f.entity === 'REQ-TST-001');
    assert.ok(supFinding !== undefined, `${label}: expected REQ-GOV-091 finding for REQ-TST-001, got ${JSON.stringify(badSupRes.findings)}`);
    assert.equal(supFinding.file, 'rfcs/0001-sample.md', `${label}: finding file must be rfcs/0001-sample.md`);
    assert.ok(supFinding.defect.includes(targetId), `${label}: defect must name ${targetId}`);
    assert.match(supFinding.defect, reasonRe, `${label}: defect must state reason`);
    assert.ok(supFinding.owner.length > 0, `${label}: finding must name owner`);
    assert.match(supFinding.action, /pr:preflight/, `${label}: action must direct re-running pr:preflight`);
    assert.match(badSupRes.stderr, /REQ-GOV-091/, `${label}: stderr must name REQ-GOV-091`);
    assert.ok(badSupRes.stderr.includes('rfcs/0001-sample.md'), `${label}: stderr must name file`);
    assert.ok(badSupRes.stderr.includes(targetId), `${label}: stderr must name ${targetId}`);
    assert.match(badSupRes.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.equal(badSupRes.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(badSupRes.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
  }

  // 5. Superseded by pointing to a fresh ID added to an already-Accepted RFC in the same PR passes.
  const okSupHead = commitBranch(
    dir,
    'ok-sup-same-pr',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0001-sample.md': makeRfc({
          rfc: '0001',
          title: 'Sample governance spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-002',
          version: '1.1',
          requires: ['0000'],
          reqRows: [
            '| REQ-TST-001 | Superseded by REQ-TST-002 (v1.1). The sample tool shall emit clean diagnostics (`D1062-002`). [example] | v0.0 |',
            '| REQ-TST-002 | The sample tool shall emit sanitized structured diagnostics (`D1062-002`). [example] | v0.0 |',
          ],
        }),
        'docs/features.json': makeFeaturesJson([
          BASE_FEATURES[0]!,
          { id: 'F-TST-001', title: 'Sample governance feature', requirements: ['REQ-TST-002'], status: 'failing', tests: [], note: 'Tracked in #101.' },
          BASE_FEATURES[2]!,
          BASE_FEATURES[3]!,
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: supersede REQ-TST-001 with fresh REQ-TST-002 in Accepted RFC-0001',
  );
  const okSupRes = runDiff({ root: dir, range: `${baseSha}..${okSupHead}`, prBody: makePrBody() });
  assert.equal(okSupRes.ok, true, okSupRes.stderr);
  assert.equal(okSupRes.exitCode, 0);
});

// REQ-GOV-092 environment: all 7 PR transition edge cases in real disposable git repos.

test('REQ-GOV-092 environment: edge case 1 paired D+A RFC move preserves transition validation without dropping checks', (t) => {
  const { dir, baseSha } = createGovRepo(t);

  // Paired D+A move that also illegally promotes RFC-0035 to Accepted via non-acceptance D8efc-003 must still fail.
  const badMoveHead = commitBranch(
    dir,
    'edge1-bad-move',
    baseSha,
    () => {
      fs.unlinkSync(path.join(dir, 'rfcs', '0035-proposed-hook.md'));
      writeFiles(dir, {
        'rfcs/0035-hook-renamed.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Accepted',
          acceptedDate: '2026-12-25',
          acceptedBy: 'D8efc-003',
          requires: ['0000'],
          reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
          '| [0035](0035-hook-renamed.md) | Proposed hook contract | Accepted |',
        ),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: move and illegally promote RFC-0035',
  );
  const badMove = runDiff({ root: dir, range: `${baseSha}..${badMoveHead}`, prBody: makePrBody() });
  assert.equal(badMove.ok, false);
  assert.equal(badMove.exitCode, 1);

  // Paired D+A move keeping Proposed status passes without falsely triggering RFC retirement.
  const okMoveHead = commitBranch(
    dir,
    'edge1-ok-move',
    baseSha,
    () => {
      fs.unlinkSync(path.join(dir, 'rfcs', '0035-proposed-hook.md'));
      writeFiles(dir, {
        'rfcs/0035-hook-renamed.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Proposed',
          requires: ['0000'],
          reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
          '| [0035](0035-hook-renamed.md) | Proposed hook contract | Proposed |',
        ),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: rename RFC-0035 slug keeping Proposed status',
  );
  const okMove = runDiff({ root: dir, range: `${baseSha}..${okMoveHead}`, prBody: makePrBody() });
  assert.equal(okMove.ok, true, okMove.stderr);
  assert.equal(okMove.exitCode, 0);
  assert.equal(okMove.governanceChanged, true);
});

test('REQ-GOV-092 environment: edge case 2 hard-fails decision tamper, deletion, cleared cells, duplicate IDs, mode 120000/160000 on A and T, and undisclosed RFC retirement', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const rolloutBody = makePrBody({ decisionRollout: 'None \u2014 synthetic edge-case negative control for tamper detection.' });

  const expectEdge2Fail = (label: string, branch: string, expected: { entity: string; reasonRe: RegExp }, mutate: () => void, prBody = rolloutBody) => {
    const headSha = commitBranch(dir, branch, baseSha, mutate, `test: ${label}`);
    const res = runDiff({ root: dir, range: `${baseSha}..${headSha}`, prBody });
    assert.equal(res.ok, false, `${label}: expected failure`);
    assert.equal(res.exitCode, 1, `${label}: expected exit 1, got ${res.exitCode}`);
    assert.equal(res.stdout, '', `${label}: stdout must be empty on exit 1`);
    const finding = res.findings.find((f) => f.req === 'REQ-GOV-092' && f.file === 'docs/decisions.md' && f.entity === expected.entity);
    assert.ok(finding !== undefined, `${label}: expected REQ-GOV-092 finding for ${expected.entity}, got ${JSON.stringify(res.findings)}`);
    assert.match(finding.defect, expected.reasonRe, `${label}: defect must state reason, got ${JSON.stringify(finding.defect)}`);
    assert.ok(finding.owner.length > 0, `${label}: finding must name owner`);
    assert.match(finding.action, /pr:preflight/, `${label}: action must direct re-running pr:preflight`);
    assert.match(res.stderr, /REQ-GOV-092/, `${label}: stderr must name REQ-GOV-092`);
    assert.ok(res.stderr.includes('docs/decisions.md'), `${label}: stderr must name docs/decisions.md`);
    assert.ok(res.stderr.includes(expected.entity), `${label}: stderr must name ${expected.entity}`);
    assert.match(res.stderr, expected.reasonRe, `${label}: stderr must state reason`);
    assert.match(res.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.equal(res.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
  };

  // (a) Deleting a pre-existing decision row.
  expectEdge2Fail('delete decision row', 'edge2-del-row', { entity: 'D7141-001', reasonRe: /deleted from docs\/decisions\.md/i }, () => {
    writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd(BASE_DECISION_ROWS.filter((r) => !r.startsWith('| D7141-001 |'))) });
    syncGeneratedIndexes(dir);
  });

  // (b) In-place mutation of Decision, Date, By, or Source on pre-existing row.
  expectEdge2Fail('mutate Decision cell', 'edge2-mut-decision', { entity: 'D7141-001', reasonRe: /immutable column\(s\):.*Decision/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(BASE_DECISION_ROWS.map((r) => (r.startsWith('| D7141-001 |') ? r.replace('MIT license.', 'Apache license.') : r))),
    });
    syncGeneratedIndexes(dir);
  });
  expectEdge2Fail('mutate Date cell', 'edge2-mut-date', { entity: 'D7141-001', reasonRe: /immutable column\(s\):.*Date/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(BASE_DECISION_ROWS.map((r) => (r.startsWith('| D7141-001 |') ? r.replace('2026-12-08', '2026-12-09') : r))),
    });
    syncGeneratedIndexes(dir);
  });
  expectEdge2Fail('mutate By cell', 'edge2-mut-by', { entity: 'D7141-001', reasonRe: /immutable column\(s\):.*By/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(BASE_DECISION_ROWS.map((r) => (r.startsWith('| D7141-001 |') ? r.replace('| commander |', '| maintainer |') : r))),
    });
    syncGeneratedIndexes(dir);
  });
  expectEdge2Fail('mutate Source cell', 'edge2-mut-source', { entity: 'D7141-001', reasonRe: /immutable column\(s\):.*Source/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(
        BASE_DECISION_ROWS.map((r) => (r.startsWith('| D7141-001 |') ? r.replace('| founding prompt |', '| altered source |') : r)),
      ),
    });
    syncGeneratedIndexes(dir);
  });

  // (c) Clearing already-populated superseded_by or modifying non-blank rationale on pre-existing rows.
  expectEdge2Fail('clear populated superseded_by', 'edge2-clear-sup', { entity: 'D1062-003', reasonRe: /immutable column\(s\):.*superseded_by/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(BASE_DECISION_ROWS.map((r) => (r.startsWith('| D1062-003 |') ? r.replace('| D1062-004 |', '| |') : r))),
    });
    syncGeneratedIndexes(dir);
  });
  expectEdge2Fail('modify non-blank rationale', 'edge2-mut-rat', { entity: 'D8efc-001', reasonRe: /immutable column\(s\):.*rationale/i }, () => {
    writeFiles(dir, {
      'docs/decisions.md': makeDecisionsMd(
        BASE_DECISION_ROWS.map((r) =>
          r.startsWith('| D8efc-001 |')
            ? r.replace(
                'Captures decision intent inline so future maintainers understand why each ruling exists.',
                'Rewritten rationale sentence to tamper with history.',
              )
            : r,
        ),
      ),
    });
    syncGeneratedIndexes(dir);
  });

  // (d) Duplicate D<sid4>-<nnn> append-shadowing.
  expectEdge2Fail('duplicate ID append-shadowing', 'edge2-dup-id', { entity: 'D8efc-003', reasonRe: /Duplicate decision ID D8efc-003/i }, () => {
    const shadow =
      '| D8efc-003 | Accept RFC-0035 for implementation. | 2026-12-28 | commander | shadowed row | Attempts to shadow an existing decision ID by appending a duplicate row. | |';
    writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, shadow]) });
  });

  // (e) Git mode 120000 (symlink) and 160000 (gitlink) across BOTH status A and status T on governance paths.
  const blobSha = git(dir, ['hash-object', '-w', '--stdin'], 'docs/design-principles.md');
  const stageSpecialAndCheck = (label: string, branch: string, mode: '120000' | '160000', objSha: string, relPath: string, replaceExisting: boolean) => {
    git(dir, ['checkout', '-q', '-f', '-B', branch, baseSha]);
    if (replaceExisting) {
      git(dir, ['rm', '-q', '--cached', relPath]);
    }
    git(dir, ['update-index', '--add', '--cacheinfo', `${mode},${objSha},${relPath}`]);
    git(dir, ['commit', '-q', '--no-verify', '-m', `test: ${label}`]);
    const headSha = git(dir, ['rev-parse', 'HEAD']);
    const res = runDiff({ root: dir, range: `${baseSha}..${headSha}`, prBody: rolloutBody });
    const expectedStatus = replaceExisting ? 'T' : 'A';
    assert.equal(res.ok, false, `${label}: expected mode ${mode} on ${relPath} to fail`);
    assert.equal(res.exitCode, 1, `${label}: expected exit 1, got ${res.exitCode}`);
    assert.equal(res.stdout, '', `${label}: stdout must be empty on exit 1`);
    const modeFinding = res.findings.find((f) => f.req === 'REQ-GOV-092' && f.file === relPath);
    assert.ok(modeFinding !== undefined, `${label}: expected REQ-GOV-092 finding for ${relPath}, got ${JSON.stringify(res.findings)}`);
    assert.match(modeFinding.defect, new RegExp(`disallowed Git mode ${mode}.*status ${expectedStatus}`, 'i'), `${label}: defect must name mode and status`);
    assert.ok(modeFinding.owner.length > 0, `${label}: finding must name owner`);
    assert.match(modeFinding.action, /regular tracked file.*pr:preflight/i, `${label}: action must direct replacing with regular tracked file and rerunning`);
    assert.match(res.stderr, /REQ-GOV-092/, `${label}: stderr must name REQ-GOV-092`);
    assert.ok(res.stderr.includes(relPath), `${label}: stderr must name ${relPath}`);
    assert.match(res.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.equal(res.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
    git(dir, ['checkout', '-q', '-f', baseSha]);
  };

  stageSpecialAndCheck('mode 120000 status A', 'edge2-sym-a', '120000', blobSha, 'rfcs/0046-symlink.md', false);
  stageSpecialAndCheck('mode 120000 status T', 'edge2-sym-t', '120000', blobSha, 'docs/design-principles.md', true);
  stageSpecialAndCheck('mode 160000 status A', 'edge2-gitlink-a', '160000', baseSha, 'rfcs/0047-gitlink.md', false);
  stageSpecialAndCheck('mode 160000 status T', 'edge2-gitlink-t', '160000', baseSha, 'docs/decisions.md', true);

  // (f) RFC retirement (Rejected, Superseded, or deleted RFC without paired A) requires ## Review after disclosure.
  const retireHead = commitBranch(
    dir,
    'edge2-retire-rfc',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0035-proposed-hook.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Rejected',
          requires: ['0000'],
          reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Rejected |',
        ),
        'docs/features.json': makeFeaturesJson([
          BASE_FEATURES[0]!,
          BASE_FEATURES[1]!,
          BASE_FEATURES[2]!,
          {
            id: 'F-PRO-001',
            title: 'Proposed hook scaffold',
            requirements: [],
            status: 'retired',
            tests: [],
            retiredReason: 'Retired under D1062-004 after RFC rejection.',
          },
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: reject RFC-0035',
  );
  const assertRetirementReport = (res: ReturnType<typeof runGovernanceDiff>, label: string, reasonRe: RegExp): void => {
    assert.equal(res.ok, false, `${label}: expected failure`);
    assert.equal(res.exitCode, 1, `${label}: expected exit 1`);
    assert.equal(res.stdout, '', `${label}: stdout must be empty on exit 1`);
    const finding = res.findings.find((f) => f.req === 'REQ-GOV-092' && f.file === 'rfcs/0035-proposed-hook.md' && f.entity === 'RFC-0035');
    assert.ok(finding !== undefined, `${label}: expected REQ-GOV-092 finding for RFC-0035, got ${JSON.stringify(res.findings)}`);
    assert.match(finding.defect, reasonRe, `${label}: defect must state retirement reason`);
    assert.match(finding.defect, /## Review after/, `${label}: defect must name ## Review after`);
    assert.ok(finding.owner.length > 0, `${label}: finding must name owner`);
    assert.match(finding.action, /## Review after.*pr:preflight/i, `${label}: action must direct documenting under ## Review after and rerunning`);
    assert.match(res.stderr, /REQ-GOV-092/, `${label}: stderr must name REQ-GOV-092`);
    assert.ok(res.stderr.includes('rfcs/0035-proposed-hook.md'), `${label}: stderr must name RFC file`);
    assert.ok(res.stderr.includes('RFC-0035'), `${label}: stderr must name RFC-0035`);
    assert.match(res.stderr, /## Review after/, `${label}: stderr must name ## Review after`);
    assert.match(res.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.equal(res.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
  };

  const retireNoDisclosure = runDiff({ root: dir, range: `${baseSha}..${retireHead}`, prBody: makePrBody({ reviewAfter: 'None' }) });
  assertRetirementReport(retireNoDisclosure, 'RFC Rejected without Review after', /transition to Rejected/i);

  const retireDisclosed = runDiff({
    root: dir,
    range: `${baseSha}..${retireHead}`,
    prBody: makePrBody({ reviewAfter: '- rfcs/0035-proposed-hook.md: Proposed -> Rejected per D1062-004' }),
  });
  assert.equal(retireDisclosed.ok, true, retireDisclosed.stderr);
  assert.equal(retireDisclosed.exitCode, 0);

  const supRetireHead = commitBranch(
    dir,
    'edge2-superseded-rfc',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0001-sample.md': makeRfc({
          rfc: '0001',
          title: 'Sample governance spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-002',
          requires: ['0000'],
          supersedes: ['0035'],
          reqRows: ['| REQ-TST-001 | The sample tool shall emit clean diagnostics (`D1062-002`). [example] | v0.0 |'],
        }),
        'rfcs/0035-proposed-hook.md': makeRfc({
          rfc: '0035',
          title: 'Proposed hook contract',
          status: 'Superseded',
          requires: ['0000'],
          supersededBy: ['0001'],
          reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme().replace(
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
          '| [0035](0035-proposed-hook.md) | Proposed hook contract | Superseded |',
        ),
        'docs/features.json': makeFeaturesJson([
          BASE_FEATURES[0]!,
          BASE_FEATURES[1]!,
          BASE_FEATURES[2]!,
          {
            id: 'F-PRO-001',
            title: 'Proposed hook scaffold',
            requirements: [],
            status: 'retired',
            tests: [],
            retiredReason: 'Retired under D1062-004 after RFC supersession.',
          },
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: mark RFC-0035 Superseded',
  );
  const supNoDisclosure = runDiff({ root: dir, range: `${baseSha}..${supRetireHead}`, prBody: makePrBody({ reviewAfter: 'None' }) });
  assertRetirementReport(supNoDisclosure, 'RFC Superseded without Review after', /transition to Superseded/i);

  const delRfcHead = commitBranch(
    dir,
    'edge2-deleted-rfc',
    baseSha,
    () => {
      fs.unlinkSync(path.join(dir, 'rfcs', '0035-proposed-hook.md'));
      writeFiles(dir, {
        'rfcs/README.md': makeRfcsReadme().replace('| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |\n', ''),
        'docs/features.json': makeFeaturesJson([
          BASE_FEATURES[0]!,
          BASE_FEATURES[1]!,
          BASE_FEATURES[2]!,
          {
            id: 'F-PRO-001',
            title: 'Proposed hook scaffold',
            requirements: [],
            status: 'retired',
            tests: [],
            retiredReason: 'Retired under D1062-004 after RFC deletion.',
          },
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: delete RFC-0035',
  );
  const delNoDisclosure = runDiff({ root: dir, range: `${baseSha}..${delRfcHead}`, prBody: makePrBody({ reviewAfter: 'None' }) });
  assertRetirementReport(delNoDisclosure, 'RFC deleted without Review after', /Deleted RFC-0035/i);
});

test('REQ-GOV-092 environment: edge case 3 allows superseded_by-only backfill on pre-D8efc-001 decision row with grandfathered blank rationale', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const backfillHead = commitBranch(
    dir,
    'edge3-backfill',
    baseSha,
    () => {
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd(
          BASE_DECISION_ROWS.map((r) =>
            r.startsWith('| D7141-050 |')
              ? '| D7141-050 | Legacy two-file citation rule retained for historical backfill testing. | 2026-12-08 | commander | founding prompt | | D2ffd-002 |'
              : r,
          ),
        ),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: backfill superseded_by on D7141-050',
  );
  const res = runDiff({
    root: dir,
    range: `${baseSha}..${backfillHead}`,
    prBody: makePrBody({ decisionRollout: 'None \u2014 historical superseded_by backfill on pre-D8efc-001 row D7141-050.' }),
  });
  assert.equal(res.ok, true, res.stderr);
  assert.equal(res.exitCode, 0);
  assert.equal(res.governanceChanged, true);
});

test('REQ-GOV-092 environment: edge case 4 validates atomic multi-entity PR against head tree', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const atomicHead = commitBranch(
    dir,
    'edge4-atomic',
    baseSha,
    () => {
      const acceptRow =
        '| D1062-040 | Accept RFC-0045 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes RFC-0045 atomically with its feature and synced indexes. | |';
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, acceptRow]),
        'rfcs/0045-atomic.md': makeRfc({
          rfc: '0045',
          title: 'Atomic multi-entity spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-040',
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Atomic checks shall validate all five entities (`D1062-040`). [example] | v0.0 |'],
        }),
        'rfcs/README.md': makeRfcsReadme(['| [0045](0045-atomic.md) | Atomic multi-entity spec | Accepted |']),
        'docs/features.json': makeFeaturesJson([
          ...BASE_FEATURES,
          { id: 'F-NEW-001', title: 'Atomic multi-entity feature', requirements: ['REQ-NEW-001'], status: 'failing', tests: [], note: 'Tracked in #424.' },
        ]),
      });
      syncGeneratedIndexes(dir);
    },
    'feat: atomic decision + Accepted RFC + feature + synced indexes',
  );
  const res = runDiff({
    root: dir,
    range: `${baseSha}..${atomicHead}`,
    prBody: makePrBody({ decisionRollout: '- D1062-040 -> rfcs/0045-atomic.md, REQ-NEW-001, F-NEW-001, owner: governance maintainer, v0.0, #424' }),
  });
  assert.equal(res.ok, true, res.stderr);
  assert.equal(res.exitCode, 0);
  assert.equal(res.governanceChanged, true);
  assert.ok(res.auditNotices.some((n) => n.decisionId === 'D1062-040'));
});

test('REQ-GOV-092 environment: edge case 5 exits 3 fail-closed on shallow clone naming git fetch --unshallow', (t) => {
  const { dir: originDir, baseSha } = createGovRepo(t);
  commitBranch(
    originDir,
    'feature/shallow-branch',
    baseSha,
    () => {
      writeFiles(originDir, { 'README.md': '# Feature branch change\n' });
    },
    'docs: feature commit',
  );
  git(originDir, ['checkout', '-q', 'main']);
  writeFiles(originDir, { 'README.md': '# Main commit 2\n' });
  git(originDir, ['add', 'README.md']);
  git(originDir, ['commit', '-q', '--no-verify', '-m', 'docs: main 2']);
  writeFiles(originDir, { 'README.md': '# Main commit 3\n' });
  git(originDir, ['add', 'README.md']);
  git(originDir, ['commit', '-q', '--no-verify', '-m', 'docs: main 3']);

  const shallowParent = tempDir(t, 'viewsesh-shallow-clone-');
  const shallowDir = path.join(shallowParent, 'repo');
  const originUrl = pathToFileURL(originDir).href;
  git(shallowParent, ['clone', '--depth', '1', '--no-local', originUrl, shallowDir]);
  git(shallowDir, ['fetch', '--depth', '1', 'origin', 'feature/shallow-branch:refs/heads/feature/shallow-branch']);
  git(shallowDir, ['checkout', '-q', 'feature/shallow-branch']);
  assert.equal(fs.existsSync(path.join(shallowDir, '.git', 'shallow')), true, 'shallow clone must create .git/shallow');

  const res = runDiff({ root: shallowDir, range: 'main..feature/shallow-branch', prBody: makePrBody() });
  assert.equal(res.ok, false);
  assert.equal(res.exitCode, 3);
  assert.match(res.stderr, /git fetch --unshallow/);
});

test('REQ-GOV-092 environment: edge case 6 reads .github/bot-authors.json from mergeBase and revokes bot exemption on governance or bot-list edits', (t) => {
  const { dir, baseSha } = createGovRepo(t);

  // (a) Allow-listed bot editing non-governance file stays exempt.
  const nonGovHead = commitBranch(
    dir,
    'edge6-bot-nongov',
    baseSha,
    () => {
      writeFiles(dir, { 'README.md': '# Bot non-governance bump\n' });
    },
    'chore(deps): bot readme update',
  );
  const botNonGov = runDiff({ root: dir, range: `${baseSha}..${nonGovHead}`, prBody: 'Bot PR.', prAuthorLogin: 'dependabot[bot]' });
  assert.equal(botNonGov.ok, true);
  assert.equal(botNonGov.exitCode, 0);
  assert.equal(botNonGov.botExemptRevoked, false);
  assert.equal(botNonGov.governanceChanged, false);

  // (b) Bot self-adding to .github/bot-authors.json revokes bot exemption.
  const selfAddHead = commitBranch(
    dir,
    'edge6-bot-self-add',
    baseSha,
    () => {
      const tampered = JSON.parse(BOT_AUTHORS_JSON) as { version: number; bots: Array<Record<string, unknown>> };
      tampered.bots.push({
        role: 'dependabot',
        login: 'rogue-bot[bot]',
        author_name: 'rogue-bot[bot]',
        author_email: 'rogue-bot@example.com',
      });
      writeFiles(dir, { '.github/bot-authors.json': `${JSON.stringify(tampered, null, 2)}\n` });
    },
    'chore: add rogue-bot to bot-authors.json',
  );
  const selfAdd = runDiff({ root: dir, range: `${baseSha}..${selfAddHead}`, prBody: 'Bot self-add.', prAuthorLogin: 'rogue-bot[bot]' });
  assert.equal(selfAdd.botExemptRevoked, true);
  assert.equal(selfAdd.governanceChanged, true);

  // (c) Allow-listed bot editing docs/decisions.md without Decision rollout fails exit 1 with botExemptRevoked=true.
  const botDecHead = commitBranch(
    dir,
    'edge6-bot-decisions',
    baseSha,
    () => {
      const extra =
        '| D1062-050 | Bot governance edit must be checked. | 2026-12-28 | commander | governance test | Verifies allow-listed bots cannot bypass governance transition gates. | |';
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, extra]) });
      syncGeneratedIndexes(dir);
    },
    'chore: bot edit to decisions.md',
  );
  const botDec = runDiff({ root: dir, range: `${baseSha}..${botDecHead}`, prBody: 'Bot PR without rollout.', prAuthorLogin: 'dependabot[bot]' });
  assert.equal(botDec.ok, false);
  assert.equal(botDec.exitCode, 1);
  assert.equal(botDec.botExemptRevoked, true);
  assert.equal(botDec.governanceChanged, true);
});

test('REQ-GOV-092 environment: edge case 7 runs identical governance checks on Draft PRs with zero relaxation', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const decHead = commitBranch(
    dir,
    'edge7-draft',
    baseSha,
    () => {
      const extra =
        '| D1062-060 | Draft PRs run identical governance checks. | 2026-12-28 | commander | governance test | Ensures draft pull requests receive full transition validation without relaxation. | |';
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, extra]) });
      syncGeneratedIndexes(dir);
    },
    'docs: add decision on draft PR',
  );
  const readyRes = runDiff({ root: dir, range: `${baseSha}..${decHead}`, prBody: makePrBody(), draft: false });
  const draftRes = runDiff({ root: dir, range: `${baseSha}..${decHead}`, prBody: makePrBody(), draft: true });
  assert.equal(readyRes.ok, false);
  assert.equal(readyRes.exitCode, 1);
  assert.equal(draftRes.ok, false);
  assert.equal(draftRes.exitCode, 1);
  assert.deepEqual(
    draftRes.findings.map((f) => f.req),
    readyRes.findings.map((f) => f.req),
  );
});

test('REQ-GOV-091 rejects promoting an RFC mentioned only inside a parenthetical of a commander acceptance row while still authorizing the target RFC', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const parenDecisions = [
    ...BASE_DECISION_ROWS,
    '| D1062-081 | Accept RFC-0040 (superseding RFC-0035) v1.9. | 2026-12-28 | commander | commander ruling | Authorizes RFC-0040 while noting separate RFC-0035 context in parentheses. | |',
    '| D1062-082 | RFC-0040 (superseding RFC-0035) is accepted for implementation. | 2026-12-28 | commander | commander ruling | Authorizes RFC-0040 in passive form while noting separate RFC-0035 context in parentheses. | |',
    '| D1062-083 | Accept RFC-0001 and RFC-0040 (superseding RFC-0035) v1.9. | 2026-12-28 | commander | commander ruling | Authorizes RFC-0001 and RFC-0040 in a list while noting RFC-0035 in parentheses. | |',
  ];
  const extendedBase = commitBranch(
    dir,
    'main',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd(parenDecisions) });
      syncGeneratedIndexes(dir);
    },
    'docs: add parenthetical RFC acceptance decisions',
  );

  // Positive controls: each decision row still authorizes promoting RFC-0040 to Accepted.
  for (const [label, decisionId] of [
    ['active lead RFC-0040', 'D1062-081'],
    ['passive RFC-0040', 'D1062-082'],
    ['multi-RFC list RFC-0040', 'D1062-083'],
  ] as const) {
    const okHead = commitBranch(
      dir,
      `paren-ok-${decisionId.toLowerCase()}`,
      extendedBase,
      () => {
        writeFiles(dir, {
          'rfcs/0040-governance-lifecycle.md': makeRfc({
            rfc: '0040',
            title: 'Unified governance lifecycle',
            status: 'Accepted',
            acceptedDate: '2026-12-28',
            acceptedBy: decisionId,
            requires: ['0000'],
            reqRows: ['| REQ-GOV-050 | Principles stay standalone (`D2ffd-002`). [example] | v0.0 |'],
          }),
          'rfcs/README.md': makeRfcsReadme(['| [0040](0040-governance-lifecycle.md) | Unified governance lifecycle | Accepted |']),
          'docs/features.json': makeFeaturesJson([
            ...BASE_FEATURES,
            { id: 'F-GOV-050', title: 'Unified governance', requirements: ['REQ-GOV-050'], status: 'failing', tests: [], note: 'Tracked in #424.' },
          ]),
        });
        syncGeneratedIndexes(dir);
      },
      `docs: accept RFC-0040 via ${decisionId}`,
    );
    const okRes = runDiff({ root: dir, range: `${extendedBase}..${okHead}`, prBody: makePrBody() });
    assert.equal(okRes.ok, true, `${label}: expected ok=true, got stderr=${okRes.stderr}`);
    assert.equal(okRes.exitCode, 0, `${label}: expected exit 0`);
  }

  // Negative controls: RFC-0035 inside parenthetical text must NOT authorize promoting RFC-0035 to Accepted.
  for (const [label, decisionId] of [
    ['active lead parenthetical RFC-0035', 'D1062-081'],
    ['passive parenthetical RFC-0035', 'D1062-082'],
    ['multi-RFC list parenthetical RFC-0035', 'D1062-083'],
  ] as const) {
    const badHead = commitBranch(
      dir,
      `paren-bad-${decisionId.toLowerCase()}`,
      extendedBase,
      () => {
        writeFiles(dir, {
          'rfcs/0035-proposed-hook.md': makeRfc({
            rfc: '0035',
            title: 'Proposed hook contract',
            status: 'Accepted',
            acceptedDate: '2026-12-28',
            acceptedBy: decisionId,
            requires: ['0000'],
            reqRows: ['| REQ-PRO-001 | Hook checks shall validate payloads (`D8efc-003`). [example] | v0.0 |'],
          }),
          'rfcs/README.md': makeRfcsReadme().replace(
            '| [0035](0035-proposed-hook.md) | Proposed hook contract | Proposed |',
            '| [0035](0035-proposed-hook.md) | Proposed hook contract | Accepted |',
          ),
        });
        syncGeneratedIndexes(dir);
      },
      `docs: attempt to promote RFC-0035 via parenthetical ${decisionId}`,
    );
    const badRes = runDiff({ root: dir, range: `${extendedBase}..${badHead}`, prBody: makePrBody() });
    assert.equal(badRes.ok, false, `${label}: parenthetical RFC-0035 mention must not authorize acceptance`);
    assert.equal(badRes.exitCode, 1, `${label}: expected exit 1, got ${badRes.exitCode}`);
    assert.ok(
      badRes.findings.some((f) => f.req === 'REQ-GOV-091' && f.entity === 'RFC-0035'),
      `${label}: expected REQ-GOV-091 finding for RFC-0035, got ${JSON.stringify(badRes.findings)}`,
    );
    assert.match(badRes.stderr, /\bRFC-0035\b/, `${label}: diagnostic must name RFC-0035`);
    assert.match(badRes.stderr, /\baccepted_by\b/, `${label}: diagnostic must name accepted_by`);
    assert.match(badRes.stderr, new RegExp(`\\b${decisionId}\\b`), `${label}: diagnostic must name ${decisionId}`);
    assert.equal(badRes.stderr.includes(dir), false, `${label}: P11 diagnostic must not leak absolute temp root`);
    assert.doesNotMatch(badRes.stderr, /\/Users\/|\/home\/|[A-Za-z]:\\Users\\/i, `${label}: P11 diagnostic must not leak host home path`);
  }
});

// REQ-GOV-090, REQ-GOV-091, REQ-DLV-065, REQ-HRN-071, P11: sanitized findings/auditNotices/botAuthorsPath and changed decision IDs + review rerun.

function hasDisallowedCodePointInline(line: string): boolean {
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

function assertSanitizedValue(value: string, label: string, forbidden: readonly string[]): void {
  for (const token of forbidden) {
    assert.equal(value.includes(token), false, `${label}: must not echo raw token "${token}" in ${JSON.stringify(value)}`);
  }
  assert.doesNotMatch(value, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: must not leak host path in ${JSON.stringify(value)}`);
  assert.doesNotMatch(value, /leak-user@example\.invalid/i, `${label}: must not leak synthetic email in ${JSON.stringify(value)}`);
  for (const line of value.split('\n')) {
    assert.equal(hasDisallowedCodePointInline(line), false, `${label}: must not emit REQ-HRN-108 disallowed code points in ${JSON.stringify(line)}`);
  }
}

function assertSanitizedGovResult(res: ReturnType<typeof runGovernanceDiff>, label: string, forbidden: readonly string[]): void {
  for (const [idx, finding] of res.findings.entries()) {
    assertSanitizedValue(finding.req, `${label} findings[${idx}].req`, forbidden);
    assertSanitizedValue(finding.file, `${label} findings[${idx}].file`, forbidden);
    if (finding.entity !== undefined) assertSanitizedValue(finding.entity, `${label} findings[${idx}].entity`, forbidden);
    assertSanitizedValue(finding.defect, `${label} findings[${idx}].defect`, forbidden);
    assertSanitizedValue(finding.owner, `${label} findings[${idx}].owner`, forbidden);
    assertSanitizedValue(finding.action, `${label} findings[${idx}].action`, forbidden);
  }
  for (const [idx, notice] of res.auditNotices.entries()) {
    assertSanitizedValue(notice.req, `${label} auditNotices[${idx}].req`, forbidden);
    assertSanitizedValue(notice.file, `${label} auditNotices[${idx}].file`, forbidden);
    assertSanitizedValue(notice.decisionId, `${label} auditNotices[${idx}].decisionId`, forbidden);
    assertSanitizedValue(notice.message, `${label} auditNotices[${idx}].message`, forbidden);
  }
  assertSanitizedValue(res.stderr, `${label} stderr`, forbidden);
  assertSanitizedValue(res.stdout, `${label} stdout`, forbidden);
}

test('REQ-GOV-090 REQ-GOV-091 sanitizes findings, auditNotices, and malformed botAuthorsPath host paths without echoing raw untrusted values', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const hostileEmail = 'leak-user@example.invalid';
  const hostilePath = '/Users/fixture-user/private';
  const hostileControls = '\u202E\u200B\u001B';

  // 1. Hostile decision.by must not leak raw field values, emails, host paths, or REQ-HRN-108 code points into findings[] or stderr.
  const hostileByVal = `hostile-by-sentinel ${hostileEmail} ${hostilePath} ${hostileControls}`;
  const hostileByHead = commitBranch(
    dir,
    'p11-hostile-decision-by',
    baseSha,
    () => {
      const row = `| D1062-095 | Accept RFC-0045 for implementation. | 2026-12-28 | ${hostileByVal} | governance test | Verifies hostile By values stay redacted across structured findings and stderr. | |`;
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, row]),
        'rfcs/0045-hostile-by.md': makeRfc({
          rfc: '0045',
          title: 'Hostile decision By spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-095',
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall sanitize diagnostics (`D1062-005`). [example] | v0.0 |'],
        }),
      });
    },
    'test: hostile decision.by payload',
  );
  const hostileByRes = runDiff({
    root: dir,
    range: `${baseSha}..${hostileByHead}`,
    prBody: makePrBody({ decisionRollout: '- D1062-095 -> rfcs/0045-hostile-by.md, owner: ci maintainer, v0.0, #424' }),
  });
  assert.equal(hostileByRes.ok, false);
  assert.equal(hostileByRes.exitCode, 1);
  const byFinding = hostileByRes.findings.find((f) => f.req === 'REQ-GOV-091' && f.entity === 'RFC-0045');
  assert.ok(byFinding !== undefined, `expected REQ-GOV-091 finding for RFC-0045, got ${JSON.stringify(hostileByRes.findings)}`);
  assert.match(byFinding.defect, /\bD1062-095\b/);
  assert.match(byFinding.action, /pr:preflight/);
  assertSanitizedGovResult(hostileByRes, 'hostile decision.by', ['hostile-by-sentinel', hostileEmail, hostilePath, dir]);

  // 2. Hostile headMeta.acceptedBy must not leak into findings[] or stderr.
  const hostileAccByVal = `hostile-accby-sentinel ${hostileEmail} ${hostilePath} ${hostileControls}`;
  const hostileAccByHead = commitBranch(
    dir,
    'p11-hostile-accepted-by',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0045-hostile-accby.md': makeRfc({
          rfc: '0045',
          title: 'Hostile accepted_by spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: `"${hostileAccByVal}"`,
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall sanitize accepted_by (`D1062-005`). [example] | v0.0 |'],
        }),
      });
    },
    'test: hostile headMeta.acceptedBy payload',
  );
  const hostileAccByRes = runDiff({ root: dir, range: `${baseSha}..${hostileAccByHead}`, prBody: makePrBody() });
  assert.equal(hostileAccByRes.ok, false);
  assert.equal(hostileAccByRes.exitCode, 1);
  const accByFinding = hostileAccByRes.findings.find((f) => f.req === 'REQ-GOV-091' && f.entity === 'RFC-0045');
  assert.ok(accByFinding !== undefined, `expected REQ-GOV-091 finding for RFC-0045, got ${JSON.stringify(hostileAccByRes.findings)}`);
  assert.match(accByFinding.defect, /\baccepted_by\b/);
  assert.match(accByFinding.action, /pr:preflight/);
  assertSanitizedGovResult(hostileAccByRes, 'hostile headMeta.acceptedBy', ['hostile-accby-sentinel', hostileEmail, hostilePath, dir]);

  // 3. Hostile headMeta.acceptedDate must not leak into findings[] or stderr.
  const hostileDateVal = `2026-12-29 hostile-date-sentinel ${hostileEmail} ${hostilePath} ${hostileControls}`;
  const hostileDateHead = commitBranch(
    dir,
    'p11-hostile-accepted-date',
    baseSha,
    () => {
      writeFiles(dir, {
        'rfcs/0045-hostile-date.md': makeRfc({
          rfc: '0045',
          title: 'Hostile accepted_date spec',
          status: 'Accepted',
          acceptedDate: hostileDateVal,
          acceptedBy: 'D1062-005',
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall sanitize accepted_date (`D1062-005`). [example] | v0.0 |'],
        }),
      });
    },
    'test: hostile headMeta.acceptedDate payload',
  );
  const hostileDateRes = runDiff({ root: dir, range: `${baseSha}..${hostileDateHead}`, prBody: makePrBody() });
  assert.equal(hostileDateRes.ok, false);
  assert.equal(hostileDateRes.exitCode, 1);
  const dateFinding = hostileDateRes.findings.find((f) => f.req === 'REQ-GOV-091' && f.entity === 'RFC-0045');
  assert.ok(dateFinding !== undefined, `expected REQ-GOV-091 finding for RFC-0045, got ${JSON.stringify(hostileDateRes.findings)}`);
  assert.match(dateFinding.defect, /\baccepted_date\b/);
  assert.match(dateFinding.action, /pr:preflight/);
  assertSanitizedGovResult(hostileDateRes, 'hostile headMeta.acceptedDate', ['hostile-date-sentinel', hostileEmail, hostilePath, dir]);

  // 4. Same-PR hostile decision identifier matching accepted_by must not leak unsanitized data into auditNotices[] or findings[].
  const hostileNoticeId = `hostile-notice-sentinel ${hostileEmail} ${hostilePath} ${hostileControls}`;
  const hostileNoticeHead = commitBranch(
    dir,
    'p11-hostile-audit-notice',
    baseSha,
    () => {
      const row = `| ${hostileNoticeId} | Accept RFC-0045 for implementation. | 2026-12-28 | commander | governance test | Verifies same-PR auditNotices stay sanitized against hostile decision IDs. | |`;
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, row]),
        'rfcs/0045-hostile-notice.md': makeRfc({
          rfc: '0045',
          title: 'Hostile audit notice spec',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: `"${hostileNoticeId}"`,
          requires: ['0000'],
          reqRows: ['| REQ-NEW-001 | Synthetic spec shall sanitize audit notices (`D1062-005`). [example] | v0.0 |'],
        }),
      });
    },
    'test: hostile auditNotices payload',
  );
  const hostileNoticeRes = runDiff({
    root: dir,
    range: `${baseSha}..${hostileNoticeHead}`,
    prBody: makePrBody({ decisionRollout: 'None \u2014 synthetic negative control for auditNotices sanitization.' }),
  });
  assert.equal(hostileNoticeRes.ok, false);
  assert.equal(hostileNoticeRes.exitCode, 1);
  assertSanitizedGovResult(hostileNoticeRes, 'hostile auditNotices', ['hostile-notice-sentinel', hostileEmail, hostilePath, dir]);

  // 5. Malformed external botAuthorsPath at an absolute host path must redact the host path and hostile payload in exit-3 stderr.
  const readmeHead = commitBranch(
    dir,
    'p11-malformed-bot-authors',
    baseSha,
    () => {
      writeFiles(dir, { 'README.md': '# Fixture repository\n\nFollow P1 and P25 clearly.\n' });
    },
    'docs: update readme for bot-authors path check',
  );
  const badBotDir = tempDir(t, 'viewsesh-gov-bot-host-');
  const badBotJson = path.join(badBotDir, 'malformed-bot-authors.json');
  fs.writeFileSync(badBotJson, `${hostileControls} ${hostileEmail} ${hostilePath} {not-json`, 'utf8');
  const badBotSchema = path.join(badBotDir, 'invalid-bot-schema.json');
  fs.writeFileSync(badBotSchema, '{"version": 1}\n', 'utf8');

  for (const [label, botFile] of [
    ['malformed JSON botAuthorsPath', badBotJson],
    ['invalid schema botAuthorsPath', badBotSchema],
  ] as const) {
    const botRes = runDiff({
      root: dir,
      range: `${baseSha}..${readmeHead}`,
      prBody: makePrBody(),
      prAuthorLogin: 'nobul-jose',
      botAuthorsPath: botFile,
    });
    assert.equal(botRes.ok, false, `${label}: expected ok=false`);
    assert.equal(botRes.exitCode, 3, `${label}: expected exit 3, got ${botRes.exitCode}`);
    assert.match(botRes.stderr, /malformed bot allow-list/i, `${label}: expected malformed bot allow-list diagnostic`);
    assertSanitizedGovResult(botRes, label, [badBotDir, botFile, hostileEmail, hostilePath, dir]);
  }
});

test('REQ-DLV-065 names changed decision IDs in entity and defect, handles non-row prose edits safely, and directs review and pr:preflight rerun', (t) => {
  const { dir, baseSha } = createGovRepo(t);
  const reviewRerunRe = /re-?run(?:ning)?\b[^.\n]*\breview\b|\breview\s+re-?run\b/i;

  // 1. Single newly added decision row without valid ## Decision rollout.
  const singleRow =
    '| D1062-098 | Require changed decision identifiers in rollout diagnostics. | 2026-12-28 | commander | governance review | Ensures missing Decision rollout errors name the exact decision requiring rollout accounting. | |';
  const singleHead = commitBranch(
    dir,
    'dlv065-single-decision',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd([...BASE_DECISION_ROWS, singleRow]) });
      syncGeneratedIndexes(dir);
    },
    'docs: add D1062-098',
  );
  for (const [label, prBody] of [
    ['missing Decision rollout', makePrBody()],
    ['bare None Decision rollout', makePrBody({ decisionRollout: 'None' })],
  ] as const) {
    const res = runDiff({ root: dir, range: `${baseSha}..${singleHead}`, prBody });
    assert.equal(res.ok, false, `${label}: expected failure`);
    assert.equal(res.exitCode, 1, `${label}: expected exit 1`);
    const finding = res.findings.find((f) => f.req === 'REQ-DLV-065');
    assert.ok(finding !== undefined, `${label}: expected REQ-DLV-065 finding, got ${JSON.stringify(res.findings)}`);
    assert.equal(finding.file, 'docs/decisions.md');
    assert.ok(
      typeof finding.entity === 'string' && finding.entity.includes('D1062-098'),
      `${label}: entity must name D1062-098, got ${JSON.stringify(finding)}`,
    );
    assert.ok(finding.defect.includes('D1062-098'), `${label}: defect must name D1062-098, got ${JSON.stringify(finding)}`);
    assert.match(finding.defect, /## Decision rollout/, `${label}: defect must name ## Decision rollout`);
    assert.match(finding.action, /## Decision rollout/, `${label}: action must direct completing ## Decision rollout`);
    assert.match(finding.action, reviewRerunRe, `${label}: action must direct re-running review, got ${JSON.stringify(finding.action)}`);
    assert.match(finding.action, /npm run pr:preflight/, `${label}: action must direct re-running npm run pr:preflight`);
    assert.ok(res.stderr.includes('D1062-098'), `${label}: stderr must name D1062-098`);
    assert.match(res.stderr, reviewRerunRe, `${label}: stderr must direct re-running review`);
  }

  // 2. Multiple changed decision rows (one backfilled superseded_by row plus one added row).
  const replacementRow =
    '| D1062-099 | Replace legacy citation row cleanly for multi-row rollout diagnostics. | 2026-12-28 | commander | governance review | Verifies both modified and added decision IDs appear together in Decision rollout diagnostics. | |';
  const multiRows = [
    ...BASE_DECISION_ROWS.map((r) =>
      r.startsWith('| D7141-050 |')
        ? '| D7141-050 | Legacy two-file citation rule retained for historical backfill testing. | 2026-12-08 | commander | founding prompt | | D1062-099 |'
        : r,
    ),
    replacementRow,
  ];
  const multiHead = commitBranch(
    dir,
    'dlv065-multi-decisions',
    baseSha,
    () => {
      writeFiles(dir, { 'docs/decisions.md': makeDecisionsMd(multiRows) });
      syncGeneratedIndexes(dir);
    },
    'docs: backfill D7141-050 and add D1062-099',
  );
  // Positive control confirms the multi-row edit is otherwise valid.
  const multiOk = runDiff({
    root: dir,
    range: `${baseSha}..${multiHead}`,
    prBody: makePrBody({ decisionRollout: '- D7141-050, D1062-099 -> docs/decisions.md, owner: ci maintainer, v0.0, #424' }),
  });
  assert.equal(multiOk.ok, true, `multi-row positive control must pass:\n${multiOk.stderr}`);

  const multiRes = runDiff({ root: dir, range: `${baseSha}..${multiHead}`, prBody: makePrBody() });
  assert.equal(multiRes.ok, false);
  assert.equal(multiRes.exitCode, 1);
  const multiFinding = multiRes.findings.find((f) => f.req === 'REQ-DLV-065');
  assert.ok(multiFinding !== undefined, `expected REQ-DLV-065 finding, got ${JSON.stringify(multiRes.findings)}`);
  assert.ok(
    typeof multiFinding.entity === 'string' && multiFinding.entity.includes('D7141-050') && multiFinding.entity.includes('D1062-099'),
    `multi-row entity must name both D7141-050 and D1062-099, got ${JSON.stringify(multiFinding)}`,
  );
  assert.ok(
    multiFinding.defect.includes('D7141-050') && multiFinding.defect.includes('D1062-099'),
    `multi-row defect must name both D7141-050 and D1062-099, got ${JSON.stringify(multiFinding)}`,
  );
  assert.match(multiFinding.action, /## Decision rollout/);
  assert.match(multiFinding.action, reviewRerunRe);
  assert.match(multiFinding.action, /npm run pr:preflight/);
  assert.ok(multiRes.stderr.includes('D7141-050') && multiRes.stderr.includes('D1062-099'));

  // 3. Non-row prose-only edit to docs/decisions.md (zero added/modified D<sid4>-<nnn> rows) uses a safe non-row fallback.
  const proseHead = commitBranch(
    dir,
    'dlv065-prose-only',
    baseSha,
    () => {
      writeFiles(dir, {
        'docs/decisions.md': makeDecisionsMd().replace('baseline governance decision log.', 'baseline governance decision log for audits.'),
      });
      syncGeneratedIndexes(dir);
    },
    'docs: edit non-row prose in decisions.md',
  );
  const proseRes = runDiff({ root: dir, range: `${baseSha}..${proseHead}`, prBody: makePrBody() });
  assert.equal(proseRes.ok, false);
  assert.equal(proseRes.exitCode, 1);
  const proseFinding = proseRes.findings.find((f) => f.req === 'REQ-DLV-065');
  assert.ok(proseFinding !== undefined, `expected REQ-DLV-065 finding, got ${JSON.stringify(proseRes.findings)}`);
  assert.equal(proseFinding.file, 'docs/decisions.md');
  assert.ok(typeof proseFinding.entity === 'string' && proseFinding.entity.trim().length > 0, `prose-only finding must set a safe non-row fallback entity`);
  assert.doesNotMatch(proseFinding.entity, /\bD[0-9a-f]{4}-\d{3}\b/, 'prose-only fallback entity must not claim an unchanged decision ID');
  assert.doesNotMatch(proseFinding.defect, /\bD[0-9a-f]{4}-\d{3}\b/, 'prose-only fallback defect must not claim an unchanged decision ID');
  assert.match(proseFinding.defect, /## Decision rollout/);
  assert.match(proseFinding.action, /## Decision rollout/);
  assert.match(proseFinding.action, reviewRerunRe);
  assert.match(proseFinding.action, /npm run pr:preflight/);
});
