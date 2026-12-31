// biome-ignore-all lint/suspicious/noTemplateCurlyInString: workflow fixtures contain literal GitHub Actions expressions.
// Unit and offline environment tests for RFC-0041 workflows and workflow guards:
// - REQ-ISS-012: .github/workflows/issues.yml & checkIssuesWorkflow
// - REQ-ISS-014: .github/workflows/issue-maintenance.yml & checkIssueMaintenanceWorkflow
// - REQ-ISS-015(2)/(4): workflows.ts CONTRACT_SCRIPTS, allowIssues, package.json wiring,
//   and live workflow / producer parity (TC-0041-01, TC-0041-02).

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { parseDocument } from 'yaml';
import { checkWorkflows } from '../src/workflows.ts';
import { assertChecked, assertFinding, assertNoFinding, fixtureRepo, json, REPO_ROOT, type Tree } from './fixture-repo.ts';

const REQ_030 = 'REQ-BLD-030';
const REQ_053 = 'REQ-BLD-053';
const REQ_244 = 'REQ-BLD-244';
const REQ_SEC_160 = 'REQ-SEC-160';
const REQ_SEC_161 = 'REQ-SEC-161';
const REQ_ISS_012 = 'REQ-ISS-012';
const REQ_ISS_014 = 'REQ-ISS-014';

const PKG = 'package.json';
const NODE_VERSION = '.node-version';
const PINS = '.github/tool-pins.json';
const ACTION = '.github/actions/setup-node/action.yml';
const PLATFORMS = '.github/workflows/platforms.yml';
const GATES_WF = '.github/workflows/gates.yml';
const ISSUES_WF = '.github/workflows/issues.yml';
const ISSUE_MAINT_WF = '.github/workflows/issue-maintenance.yml';

const RELEASE = '30.1.2';
const FLOOR = '28.3.4';

function sha(label: string): string {
  return createHash('sha256').update(label).digest('hex');
}

function commit(label: string): string {
  return sha(label).slice(0, 40);
}

const ARCHIVE_ENDINGS: Record<string, string> = {
  'darwin-arm64': 'darwin-arm64.tar.xz',
  'linux-arm64': 'linux-arm64.tar.xz',
  'linux-x64': 'linux-x64.tar.xz',
  'win32-arm64': 'win-arm64.zip',
  'win32-x64': 'win-x64.zip',
};

function makePins(): unknown {
  const release = (r: string) => {
    const archives: Record<string, { file: string; sha256: string }> = {};
    for (const [platform, ending] of Object.entries(ARCHIVE_ENDINGS)) {
      archives[platform] = { file: `node-v${r}-${ending}`, sha256: sha(`node ${r} ${platform}`) };
    }
    return { archives, record: 'docs/engineering/tool-evaluations/node.md', sqlite: '3.60.2' };
  };
  return { actions: {}, node: { floor: FLOOR, releases: { [FLOOR]: release(FLOOR), [RELEASE]: release(RELEASE) } }, tools: {} };
}

function makePkg(): unknown {
  return {
    name: '@viewsesh/repo',
    private: true,
    packageManager: 'npm@12.2.3',
    scripts: {
      test: 'node --test',
      'ci:fetch-tool': 'node tools/ci/src/fetch-tool.ts',
      'check:issue': 'node tools/repo-check/src/issue-lint.ts',
      'audit:issues': 'node tools/repo-check/src/audit-issues.ts',
      'issues:sync': 'node tools/repo-check/src/issues-sync.ts',
      'issue:view': 'node tools/repo-check/src/issue-view.ts',
      'ci:issue-lint': 'node tools/repo-check/src/issue-ci.ts --lint',
      'ci:issue-comment': 'node tools/repo-check/src/issue-ci.ts --comment',
    },
  };
}

function makeSetupAction(): string {
  return [
    'name: Set up the pinned Node and npm',
    'description: Installs pinned Node and npm (test fixture).',
    'runs:',
    '  using: composite',
    '  steps:',
    '    - id: node',
    '      shell: bash',
    '      run: |',
    '        release="$(tr -d \'[:space:]\' < .node-version)"',
    '        pins=.github/tool-pins.json',
    '        echo "$pins sha256 $release"',
    '    - id: npm',
    '      shell: bash',
    '      run: |',
    '        echo "packageManager"',
    '        npm --version',
    '',
  ].join('\n');
}

function makePlatformsYml(): string {
  const checkoutSha = commit('checkout');
  return [
    'name: platforms',
    'on:',
    '  push:',
    '    branches: [main]',
    'permissions: {}',
    'jobs:',
    '  test:',
    '    runs-on: ${{ matrix.os }}',
    '    permissions:',
    '      contents: read',
    '    strategy:',
    '      matrix:',
    '        os: [windows-2025]',
    '    steps:',
    `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
    '        with:',
    '          persist-credentials: false',
    '      - uses: ./.github/actions/setup-node',
    '      - run: npm test',
    '  report-failure:',
    '    needs: [test]',
    "    if: ${{ !cancelled() && needs.test.result != 'success' && github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh' }}",
    '    runs-on: ubuntu-24.04',
    '    permissions:',
    '      contents: read',
    '      issues: write',
    '    steps:',
    `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
    '        with:',
    '          persist-credentials: false',
    '      - uses: ./.github/actions/setup-node',
    '      - run: npm run ci:fetch-tool -- gh',
    '      - run: echo "report"',
    '',
  ].join('\n');
}

function validIssuesWorkflow(overrides: Partial<Record<'on' | 'permissions' | 'concurrency' | 'lintJob' | 'commentJob', string>> = {}): string {
  const checkoutSha = commit('checkout');
  const onBlock = overrides.on ?? ['on:', '  issues:', '    types: [opened, edited, labeled, unlabeled, milestoned, demilestoned]'].join('\n');
  const topPerms = overrides.permissions ?? 'permissions: {}';
  const concurrencyBlock =
    overrides.concurrency ?? ['concurrency:', '  group: issues-${{ github.event.issue.number }}', '  cancel-in-progress: false'].join('\n');
  const lintJob =
    overrides.lintJob ??
    [
      '  issue-lint:',
      '    name: issue-lint',
      '    runs-on: ubuntu-24.04',
      '    timeout-minutes: 5',
      '    permissions:',
      '      contents: read',
      '    outputs:',
      '      result_json: ${{ steps.lint.outputs.result_json }}',
      '      should_comment: ${{ steps.lint.outputs.should_comment }}',
      '    steps:',
      `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
      '        with:',
      '          ref: main',
      '          persist-credentials: false',
      '      - uses: ./.github/actions/setup-node',
      '      - id: lint',
      '        name: Lint issue event',
      '        if: ${{ !cancelled() }}',
      '        run: npm run ci:issue-lint',
    ].join('\n');
  const commentJob =
    overrides.commentJob ??
    [
      '  issue-comment:',
      '    name: issue-comment',
      '    needs: [issue-lint]',
      "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
      '    runs-on: ubuntu-24.04',
      '    timeout-minutes: 5',
      '    permissions:',
      '      contents: read',
      '      issues: write',
      '    steps:',
      `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
      '        with:',
      '          ref: main',
      '          persist-credentials: false',
      '      - uses: ./.github/actions/setup-node',
      '      - name: Fetch gh (SHA-256 pinned)',
      '        run: npm run ci:fetch-tool -- gh',
      '      - name: Upsert static lint comment',
      '        env:',
      '          GH_TOKEN: ${{ github.token }}',
      '          GH_REPO: ${{ github.repository }}',
      '          RESULT_JSON: ${{ needs.issue-lint.outputs.result_json }}',
      '        run: npm run ci:issue-comment',
    ].join('\n');
  return ['name: issues', onBlock, topPerms, concurrencyBlock, 'jobs:', lintJob, commentJob, ''].join('\n');
}

function validIssueMaintenanceWorkflow(overrides: Partial<Record<'on' | 'permissions' | 'concurrency' | 'job', string>> = {}): string {
  const checkoutSha = commit('checkout');
  const onBlock = overrides.on ?? ['on:', '  schedule:', "    - cron: '23 7 * * 1'", '  workflow_dispatch:'].join('\n');
  const topPerms = overrides.permissions ?? 'permissions: {}';
  const concurrencyBlock = overrides.concurrency ?? ['concurrency:', '  group: issue-maintenance-${{ github.ref }}', '  cancel-in-progress: false'].join('\n');
  const job =
    overrides.job ??
    [
      '  issue-maintenance:',
      '    name: issue-maintenance',
      "    if: github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'",
      '    runs-on: ubuntu-24.04',
      '    timeout-minutes: 10',
      '    permissions:',
      '      contents: read',
      '      issues: write',
      '    steps:',
      `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
      '        with:',
      '          ref: main',
      '          persist-credentials: false',
      '      - uses: ./.github/actions/setup-node',
      '      - name: Fetch gh (SHA-256 pinned)',
      '        run: npm run ci:fetch-tool -- gh',
      '      - name: Run weekly issue maintenance audit',
      '        env:',
      '          GH_TOKEN: ${{ github.token }}',
      '          GH_REPO: ${{ github.repository }}',
      '        run: npm run audit:issues -- --network --open-maintenance-issue',
    ].join('\n');
  return ['name: issue-maintenance', onBlock, topPerms, concurrencyBlock, 'jobs:', job, ''].join('\n');
}

function baseTree(extra: Tree = {}): Tree {
  return {
    [PKG]: json(makePkg()),
    [NODE_VERSION]: `${RELEASE}\n`,
    [PINS]: json(makePins()),
    [ACTION]: makeSetupAction(),
    [PLATFORMS]: makePlatformsYml(),
    ...extra,
  };
}

function checkTree(t: TestContext, extra: Tree = {}) {
  return checkWorkflows(fixtureRepo(t, baseTree(extra)));
}

test('REQ-ISS-012: checkIssuesWorkflow validates issues.yml security, concurrency, !cancelled() $GITHUB_OUTPUT handoff, ISSUES_LINT_ENABLED and rejects unapproved Actions', (t) => {
  // Valid issues.yml passes every check cleanly.
  const ok = checkTree(t, { [ISSUES_WF]: validIssuesWorkflow() });
  assert.deepEqual(ok.findings, [], `valid issues.yml must pass cleanly; got ${JSON.stringify(ok.findings)}`);
  assertChecked(ok, [ISSUES_WF]);

  // Missing or non-empty top-level permissions fails REQ-ISS-012.
  const badTopPerms = validIssuesWorkflow({ permissions: 'permissions:\n  contents: read' });
  assertFinding(checkTree(t, { [ISSUES_WF]: badTopPerms }), REQ_ISS_012, ISSUES_WF, 'permissions');

  // Missing or wrong concurrency fails REQ-ISS-012.
  const badConc = validIssuesWorkflow({ concurrency: 'concurrency:\n  group: issues-${{ github.ref }}\n  cancel-in-progress: true' });
  assertFinding(checkTree(t, { [ISSUES_WF]: badConc }), REQ_ISS_012, ISSUES_WF, 'concurrency');

  // Unexpected trigger or missing event type fails REQ-ISS-012.
  const extraTrig = validIssuesWorkflow({ on: 'on:\n  issues:\n    types: [opened, edited]\n  workflow_dispatch:' });
  assertFinding(checkTree(t, { [ISSUES_WF]: extraTrig }), REQ_ISS_012, ISSUES_WF, 'workflow_dispatch');
  const missingTypes = validIssuesWorkflow({ on: 'on:\n  issues:\n    types: [opened, edited]' });
  assertFinding(checkTree(t, { [ISSUES_WF]: missingTypes }), REQ_ISS_012, ISSUES_WF, 'demilestoned');

  // ${{ expression inside run: fails REQ-BLD-053.
  const exprInRun = validIssuesWorkflow().replace(
    '        run: npm run ci:issue-lint',
    '        run: npm run ci:issue-lint -- "${{ github.event.issue.title }}"',
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: exprInRun }), REQ_053, ISSUES_WF, 'issue-lint');

  // Unapproved Actions (including upload-artifact / download-artifact) fail REQ-ISS-012.
  for (const action of [`actions/upload-artifact@${commit('upload')}`, `actions/download-artifact@${commit('download')}`]) {
    const withArtifact = validIssuesWorkflow().replace(
      '      - uses: ./.github/actions/setup-node',
      `      - uses: ./.github/actions/setup-node\n      - uses: ${action}`,
    );
    assertFinding(checkTree(t, { [ISSUES_WF]: withArtifact }), REQ_ISS_012, ISSUES_WF, action.split('@')[0]);
  }

  // Secret reference in issues.yml fails REQ-ISS-012 and REQ-SEC-160.
  const withSecret = validIssuesWorkflow().replace(
    '          RESULT_JSON: ${{ needs.issue-lint.outputs.result_json }}',
    '          RESULT_JSON: ${{ needs.issue-lint.outputs.result_json }}\n          API_KEY: ${{ secrets.MY_SECRET }}',
  );
  const secretRes = checkTree(t, { [ISSUES_WF]: withSecret });
  assertFinding(secretRes, REQ_ISS_012, ISSUES_WF, 'secret');
  assertFinding(secretRes, REQ_SEC_160, ISSUES_WF, 'secret');

  // Checkout without ref: main fails REQ-SEC-161 / REQ-ISS-012; missing persist-credentials fails REQ-ISS-012.
  const noRefMain = validIssuesWorkflow().replace('          ref: main\n', '');
  assertFinding(checkTree(t, { [ISSUES_WF]: noRefMain }), REQ_SEC_161, ISSUES_WF, 'ref: main');
  const noPersist = validIssuesWorkflow().replace('          persist-credentials: false\n', '');
  assertFinding(checkTree(t, { [ISSUES_WF]: noPersist }), REQ_ISS_012, ISSUES_WF, 'persist-credentials');

  // Missing !cancelled() on Job 1 lint step fails REQ-ISS-012.
  const noStepNotCancelled = validIssuesWorkflow().replace('        if: ${{ !cancelled() }}\n', '');
  assertFinding(checkTree(t, { [ISSUES_WF]: noStepNotCancelled }), REQ_ISS_012, ISSUES_WF, '!cancelled()');

  // Missing Job 1 outputs (result_json / should_comment) fails REQ-ISS-012.
  const noOutputs = validIssuesWorkflow().replace(
    '    outputs:\n      result_json: ${{ steps.lint.outputs.result_json }}\n      should_comment: ${{ steps.lint.outputs.should_comment }}\n',
    '',
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: noOutputs }), REQ_ISS_012, ISSUES_WF, 'outputs');

  // Missing ISSUES_LINT_ENABLED gate, missing !cancelled() or missing should_comment gate on Job 2 fails REQ-ISS-012.
  const noToggle = validIssuesWorkflow().replace(
    "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
    "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' }}",
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: noToggle }), REQ_ISS_012, ISSUES_WF, 'ISSUES_LINT_ENABLED');

  const noJob2NotCancelled = validIssuesWorkflow().replace(
    "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
    "    if: ${{ needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: noJob2NotCancelled }), REQ_ISS_012, ISSUES_WF, '!cancelled()');

  const noShouldComment = validIssuesWorkflow().replace(
    "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
    "    if: ${{ !cancelled() && vars.ISSUES_LINT_ENABLED != 'false' }}",
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: noShouldComment }), REQ_ISS_012, ISSUES_WF, 'should_comment');

  const orBypass = validIssuesWorkflow().replace(
    "    if: ${{ !cancelled() && needs.issue-lint.outputs.should_comment == 'true' && vars.ISSUES_LINT_ENABLED != 'false' }}",
    "    if: ${{ !cancelled() && (needs.issue-lint.outputs.should_comment == 'true' || vars.ISSUES_LINT_ENABLED != 'false') }}",
  );
  assertFinding(checkTree(t, { [ISSUES_WF]: orBypass }), REQ_ISS_012, ISSUES_WF, 'issue-comment');

  // Missing RESULT_JSON env handoff in Job 2 fails REQ-ISS-012.
  const noResultEnv = validIssuesWorkflow().replace('          RESULT_JSON: ${{ needs.issue-lint.outputs.result_json }}\n', '');
  assertFinding(checkTree(t, { [ISSUES_WF]: noResultEnv }), REQ_ISS_012, ISSUES_WF, 'RESULT_JSON');

  // issues: write on Job 1 (issue-lint) fails both REQ-BLD-244 and REQ-ISS-012.
  const lintWithWrite = validIssuesWorkflow().replace(
    '    permissions:\n      contents: read\n    outputs:',
    '    permissions:\n      contents: read\n      issues: write\n    outputs:',
  );
  const lwRes = checkTree(t, { [ISSUES_WF]: lintWithWrite });
  assertFinding(lwRes, REQ_244, ISSUES_WF, 'issue-lint', 'issues');
  assertFinding(lwRes, REQ_ISS_012, ISSUES_WF, 'issue-lint', 'permissions');
});

// An issues.yml job whose matrix runs-on the check cannot resolve is reported,
// not passed as a job with no runner (REQ-HRN-071).
for (const [what, key, runsOn] of [
  ['an undefined matrix key', 'matrix.target', '    runs-on: ${{ matrix.target }}'],
  [
    'a matrix list holding an expression',
    'matrix.os',
    ['    runs-on: ${{ matrix.os }}', '    strategy:', '      matrix:', "        os: [ubuntu-24.04, '${{ vars.RUNNER }}']"].join('\n'),
  ],
] as const) {
  test(`REQ-HRN-071, REQ-ISS-012: an issues.yml job whose runs-on reads ${what} fails, naming the job and its runs-on`, (t) => {
    const lint = validIssuesWorkflow().replace('    name: issue-lint\n    runs-on: ubuntu-24.04\n', `    name: issue-lint\n${runsOn}\n`);
    assert.notEqual(lint, validIssuesWorkflow(), 'the fixture must replace issue-lint runs-on');
    assertFinding(checkTree(t, { [ISSUES_WF]: lint }), REQ_ISS_012, ISSUES_WF, 'issue-lint', 'runs-on', key);
  });
}

test('REQ-ISS-012 environment: offline checkWorkflows verifies live .github/workflows/issues.yml contract and zero findings', () => {
  const wfPath = path.join(REPO_ROOT, ISSUES_WF);
  assert.equal(fs.existsSync(wfPath), true, `${ISSUES_WF} must exist in the repository`);
  const parsed = parseDocument(fs.readFileSync(wfPath, 'utf8'));
  assert.deepEqual(parsed.errors, [], `${ISSUES_WF} must parse cleanly`);

  type StepDoc = { id?: unknown; uses?: unknown; with?: Record<string, unknown>; if?: unknown; env?: Record<string, unknown>; run?: unknown };
  type JobDoc = { if?: unknown; needs?: unknown; permissions?: Record<string, unknown>; outputs?: Record<string, unknown>; steps?: StepDoc[] };
  const doc = parsed.toJS() as {
    on?: { issues?: { types?: unknown } };
    permissions?: Record<string, unknown>;
    concurrency?: { group?: unknown; 'cancel-in-progress'?: unknown };
    jobs?: Record<string, JobDoc>;
  };

  assert.deepEqual(Object.keys(doc.on ?? {}), ['issues']);
  const types = Array.isArray(doc.on?.issues?.types) ? [...doc.on.issues.types].sort() : [];
  assert.deepEqual(types, ['demilestoned', 'edited', 'labeled', 'milestoned', 'opened', 'unlabeled']);
  assert.deepEqual(doc.permissions, {});
  assert.equal(doc.concurrency?.group, 'issues-${{ github.event.issue.number }}');
  assert.equal(doc.concurrency?.['cancel-in-progress'], false);
  assert.deepEqual(Object.keys(doc.jobs ?? {}).sort(), ['issue-comment', 'issue-lint']);

  const lintJob = doc.jobs?.['issue-lint'];
  assert.ok(lintJob !== undefined);
  assert.deepEqual(lintJob.permissions, { contents: 'read' });
  assert.equal(typeof lintJob.outputs?.result_json, 'string');
  assert.equal(typeof lintJob.outputs?.should_comment, 'string');

  const commentJob = doc.jobs?.['issue-comment'];
  assert.ok(commentJob !== undefined);
  assert.deepEqual(commentJob.permissions, { contents: 'read', issues: 'write' });
  const commentIf = String(commentJob.if ?? '');
  assert.ok(commentIf.includes('!cancelled()'));
  assert.ok(commentIf.includes("needs.issue-lint.outputs.should_comment == 'true'"));
  assert.ok(commentIf.includes("vars.ISSUES_LINT_ENABLED != 'false'"));

  const r = checkWorkflows(REPO_ROOT);
  assertChecked(r, [ISSUES_WF]);
  assert.deepEqual(r.findings, [], `live repo checkWorkflows must have zero findings; got ${JSON.stringify(r.findings)}`);
});

test('REQ-ISS-014: checkIssueMaintenanceWorkflow validates issue-maintenance.yml schedule, main-only gate, zero secrets, zero harness execution and leaves gates.yml intact', (t) => {
  // Valid issue-maintenance.yml passes cleanly.
  const ok = checkTree(t, { [ISSUE_MAINT_WF]: validIssueMaintenanceWorkflow() });
  assert.deepEqual(ok.findings, [], `valid issue-maintenance.yml must pass cleanly; got ${JSON.stringify(ok.findings)}`);
  assertChecked(ok, [ISSUE_MAINT_WF]);

  // Unexpected trigger fails REQ-ISS-014.
  const withPush = validIssueMaintenanceWorkflow({ on: "on:\n  schedule:\n    - cron: '23 7 * * 1'\n  workflow_dispatch:\n  push:\n    branches: [main]" });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: withPush }), REQ_ISS_014, ISSUE_MAINT_WF, 'push');

  // Missing schedule or on-the-hour/daily cron fails REQ-ISS-014.
  const noSchedule = validIssueMaintenanceWorkflow({ on: 'on:\n  workflow_dispatch:' });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: noSchedule }), REQ_ISS_014, ISSUE_MAINT_WF, 'schedule');
  const dailyCron = validIssueMaintenanceWorkflow({ on: "on:\n  schedule:\n    - cron: '23 7 * * *'\n  workflow_dispatch:" });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: dailyCron }), REQ_ISS_014, ISSUE_MAINT_WF, 'cron');
  const onHourCron = validIssueMaintenanceWorkflow({ on: "on:\n  schedule:\n    - cron: '0 7 * * 1'\n  workflow_dispatch:" });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: onHourCron }), REQ_ISS_014, ISSUE_MAINT_WF, 'cron');

  // Non-empty top-level permissions or missing concurrency fails REQ-ISS-014.
  const badPerms = validIssueMaintenanceWorkflow({ permissions: 'permissions:\n  contents: read' });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: badPerms }), REQ_ISS_014, ISSUE_MAINT_WF, 'permissions');
  const badConc = validIssueMaintenanceWorkflow({ concurrency: 'concurrency:\n  group: x\n  cancel-in-progress: true' });
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: badConc }), REQ_ISS_014, ISSUE_MAINT_WF, 'concurrency');

  // Missing main-only if condition or || bypass fails REQ-ISS-014.
  const noMainIf = validIssueMaintenanceWorkflow().replace("    if: github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'\n", '');
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: noMainIf }), REQ_ISS_014, ISSUE_MAINT_WF, 'if');
  const orMainIf = validIssueMaintenanceWorkflow().replace(
    "github.ref == 'refs/heads/main' && github.repository == 'nobul-tech/viewsesh'",
    "github.ref == 'refs/heads/main' || github.repository == 'nobul-tech/viewsesh'",
  );
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: orMainIf }), REQ_ISS_014, ISSUE_MAINT_WF, 'if');

  // Secret reference fails REQ-ISS-014.
  const withSecret = validIssueMaintenanceWorkflow().replace(
    '          GH_REPO: ${{ github.repository }}',
    '          GH_REPO: ${{ github.repository }}\n          SECRET_VAL: ${{ secrets.MY_SECRET }}',
  );
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: withSecret }), REQ_ISS_014, ISSUE_MAINT_WF, 'secret');

  // Missing ref: main or persist-credentials: false fails REQ-ISS-014.
  const noRefMain = validIssueMaintenanceWorkflow().replace('          ref: main\n', '');
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: noRefMain }), REQ_ISS_014, ISSUE_MAINT_WF, 'ref: main');
  const noPersist = validIssueMaintenanceWorkflow().replace('          persist-credentials: false\n', '');
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: noPersist }), REQ_ISS_014, ISSUE_MAINT_WF, 'persist-credentials');

  // Wrong command or AI harness execution fails REQ-ISS-014.
  const wrongCmd = validIssueMaintenanceWorkflow().replace('npm run audit:issues -- --network --open-maintenance-issue', 'npm run audit:issues');
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: wrongCmd }), REQ_ISS_014, ISSUE_MAINT_WF, 'audit:issues');

  const p = makePkg() as { scripts: Record<string, string> };
  p.scripts['harness:eval'] = 'node tools/harness-eval/src/eval.ts';
  const withHarness = validIssueMaintenanceWorkflow().replace(
    '        run: npm run audit:issues -- --network --open-maintenance-issue',
    '        run: |\n          npm run audit:issues -- --network --open-maintenance-issue\n          npm run harness:eval',
  );
  assertFinding(checkTree(t, { [PKG]: json(p), [ISSUE_MAINT_WF]: withHarness }), REQ_ISS_014, ISSUE_MAINT_WF, 'harness');

  // Live .github/workflows/issue-maintenance.yml exists, parses, passes checkWorkflows, and gates.yml stays single-job.
  const liveMaint = path.join(REPO_ROOT, ISSUE_MAINT_WF);
  assert.equal(fs.existsSync(liveMaint), true, `${ISSUE_MAINT_WF} must exist in the repository`);
  const parsedMaint = parseDocument(fs.readFileSync(liveMaint, 'utf8'));
  assert.deepEqual(parsedMaint.errors, [], `${ISSUE_MAINT_WF} must parse cleanly`);
  const parsedGates = parseDocument(fs.readFileSync(path.join(REPO_ROOT, GATES_WF), 'utf8')).toJS() as { jobs?: Record<string, unknown> };
  assert.deepEqual(Object.keys(parsedGates.jobs ?? {}), ['gate-review'], 'gates.yml must keep its single gate-review job intact');

  const repoRes = checkWorkflows(REPO_ROOT);
  assertChecked(repoRes, [ISSUE_MAINT_WF, GATES_WF]);
  assertNoFinding(repoRes, REQ_ISS_014);
});

test('REQ-ISS-015: workflows.ts allows new issue-governance CONTRACT_SCRIPTS and scoped allowIssues, and package.json wires check scripts', (t) => {
  const checkoutSha = commit('checkout');
  const scriptChecksWf = [
    'name: issue-scripts',
    'on:',
    '  workflow_dispatch:',
    'permissions: {}',
    'jobs:',
    '  verify-scripts:',
    '    runs-on: ubuntu-24.04',
    '    permissions:',
    '      contents: read',
    '    steps:',
    `      - uses: actions/checkout@${checkoutSha} # v7.0.1`,
    '        with:',
    '          persist-credentials: false',
    '      - uses: ./.github/actions/setup-node',
    '      - name: Run all six issue-governance contract scripts',
    '        run: |',
    '          npm run check:issue -- --help',
    '          npm run audit:issues',
    '          npm run issues:sync -- --check',
    '          npm run issue:view -- --help',
    '          npm run ci:issue-lint',
    '          npm run ci:issue-comment',
    '',
  ].join('\n');

  const res = checkTree(t, { '.github/workflows/issue-scripts.yml': scriptChecksWf });
  assertNoFinding(res, REQ_030);
  assertChecked(res, ['.github/workflows/issue-scripts.yml']);

  // Extra job with issues: write inside issue-maintenance.yml must fail REQ-BLD-244.
  const extraMaintJob = `${validIssueMaintenanceWorkflow()}  rogue:\n    runs-on: ubuntu-24.04\n    permissions:\n      contents: read\n      issues: write\n    steps:\n      - uses: actions/checkout@${checkoutSha} # v7.0.1\n        with:\n          ref: main\n          persist-credentials: false\n      - uses: ./.github/actions/setup-node\n      - run: npm run audit:issues\n`;
  assertFinding(checkTree(t, { [ISSUE_MAINT_WF]: extraMaintJob }), REQ_244, ISSUE_MAINT_WF, 'rogue', 'issues');

  // Verify root package.json scripts and check wiring.
  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, PKG), 'utf8')) as { scripts?: Record<string, string> };
  const scripts = rootPkg.scripts ?? {};
  for (const name of ['check:issue', 'audit:issues', 'issues:sync', 'issue:view', 'ci:issue-lint', 'ci:issue-comment']) {
    assert.equal(typeof scripts[name], 'string', `package.json scripts.${name} must be defined`);
  }
  const checkScript = scripts.check ?? '';
  assert.ok(checkScript.includes('npm run issues:sync -- --check'), 'package.json scripts.check must run npm run issues:sync -- --check');
  assert.ok(checkScript.includes('npm run audit:issues'), 'package.json scripts.check must run npm run audit:issues');
});

test('REQ-ISS-015 environment: live workflows, package.json check wiring, and upgraded alert producer contracts pass offline checks', () => {
  const repoRes = checkWorkflows(REPO_ROOT);
  assertChecked(repoRes, [ISSUES_WF, ISSUE_MAINT_WF, PLATFORMS, GATES_WF]);
  assert.deepEqual(repoRes.findings, [], `live repo workflows must pass all guards; got ${JSON.stringify(repoRes.findings)}`);

  const platformsText = fs.readFileSync(path.join(REPO_ROOT, PLATFORMS), 'utf8');
  assert.ok(platformsText.includes('--type Task'), 'platforms.yml report-failure must pass --type Task');
  assert.ok(platformsText.includes('--label automated'), 'platforms.yml report-failure must pass --label automated');
  assert.ok(platformsText.includes('--milestone'), 'platforms.yml report-failure must pass --milestone');
  assert.ok(platformsText.includes('--body-file'), 'platforms.yml report-failure must pass --body-file');
  assert.ok(platformsText.includes('Outcome: platform-failure'), 'platforms.yml report-failure must emit Outcome: platform-failure');
  assert.ok(platformsText.includes('Owner: session commander'), 'platforms.yml report-failure must emit Owner: session commander');
  assert.ok(platformsText.includes('ACTIVE_OPERATIONAL_MILESTONE'), 'platforms.yml report-failure must support ACTIVE_OPERATIONAL_MILESTONE override');
});

test('REQ-HRN-071, REQ-ISS-012: checkIssuesWorkflow reports malformed non-string on.issues.types entries with reason and remediation without echoing raw values', async (t) => {
  const { scanP11 } = await import('../src/p11.ts');

  const plantedSecret = ['gh', 'p_', 'WorkflowTypesSecret0123456'].join('');
  const plantedEmail = ['al' + 'ice', 'corp-mail.io'].join('@');

  // Clean baseline negative control (REQ-GOV-029).
  const clean = checkTree(t, { [ISSUES_WF]: validIssuesWorkflow() });
  assert.deepEqual(clean.findings, [], `valid issues.yml must produce zero findings; got ${JSON.stringify(clean.findings)}`);
  assertChecked(clean, [ISSUES_WF]);

  const malformedCases: Array<{ label: string; onBlock: string; forbiddenRaw: readonly string[] }> = [
    {
      label: 'numeric entry alongside all 6 valid types',
      onBlock: 'on:\n  issues:\n    types: [opened, edited, labeled, unlabeled, milestoned, demilestoned, 987654]',
      forbiddenRaw: ['987654'],
    },
    {
      label: 'boolean entry alongside all 6 valid types',
      onBlock: 'on:\n  issues:\n    types: [opened, edited, labeled, unlabeled, milestoned, demilestoned, true]',
      forbiddenRaw: [],
    },
    {
      label: 'null entry alongside all 6 valid types',
      onBlock: 'on:\n  issues:\n    types: [opened, edited, labeled, unlabeled, milestoned, demilestoned, null]',
      forbiddenRaw: [],
    },
    {
      label: 'mapping entry containing planted secret and email alongside all 6 valid types',
      onBlock: [
        'on:',
        '  issues:',
        '    types:',
        '      - opened',
        '      - edited',
        '      - labeled',
        '      - unlabeled',
        '      - milestoned',
        '      - demilestoned',
        `      - raw_untrusted_type_key: ${plantedSecret}`,
        `        contact: ${plantedEmail}`,
      ].join('\n'),
      forbiddenRaw: [plantedSecret, plantedEmail, 'raw_untrusted_type_key'],
    },
    {
      label: 'nested sequence entry alongside all 6 valid types',
      onBlock: 'on:\n  issues:\n    types: [opened, edited, labeled, unlabeled, milestoned, demilestoned, [raw_nested_type_sentinel]]',
      forbiddenRaw: ['raw_nested_type_sentinel'],
    },
  ];

  for (const tc of malformedCases) {
    const res = checkTree(t, { [ISSUES_WF]: validIssuesWorkflow({ on: tc.onBlock }) });
    const issueFindings = res.findings.filter((f) => f.req === REQ_ISS_012 && f.path === ISSUES_WF);
    const malformed = issueFindings.find((f) => /on\.issues\.types/.test(f.message) && /non-string|must\s+be\s+a?\s*string/i.test(f.message));
    assert.ok(
      malformed !== undefined,
      `${tc.label}: expected REQ-ISS-012 finding naming on.issues.types and non-string reason; got ${JSON.stringify(res.findings)}`,
    );
    assert.match(
      malformed.message,
      /(?:remove|replace|keep|use|fix|update|include)/i,
      `${tc.label}: finding must include actionable remediation; got "${malformed.message}"`,
    );
    assert.deepEqual(scanP11(malformed.message), [], `${tc.label}: finding message must be P11-clean`);
    for (const raw of tc.forbiddenRaw) {
      assert.equal(malformed.message.includes(raw), false, `${tc.label}: zero-echo violated — finding leaked "${raw}" in "${malformed.message}"`);
    }
  }

  // Combined case: malformed non-string entry + missing required type ('demilestoned') reports BOTH findings without raw echo.
  const combinedOn = [
    'on:',
    '  issues:',
    '    types:',
    '      - opened',
    '      - edited',
    '      - labeled',
    '      - unlabeled',
    '      - milestoned',
    `      - raw_combined_key: ${plantedSecret}`,
  ].join('\n');
  const combinedRes = checkTree(t, { [ISSUES_WF]: validIssuesWorkflow({ on: combinedOn }) });
  assertFinding(combinedRes, REQ_ISS_012, ISSUES_WF, 'demilestoned');
  const combinedMalformed = combinedRes.findings.find(
    (f) => f.req === REQ_ISS_012 && f.path === ISSUES_WF && /on\.issues\.types/.test(f.message) && /non-string|must\s+be\s+a?\s*string/i.test(f.message),
  );
  assert.ok(combinedMalformed !== undefined, `combined case must also report non-string on.issues.types entry; got ${JSON.stringify(combinedRes.findings)}`);
  assert.equal(combinedMalformed.message.includes(plantedSecret), false, 'combined case must not echo planted secret');
  assert.equal(combinedMalformed.message.includes('raw_combined_key'), false, 'combined case must not echo raw object key');
});

test('REQ-HRN-071, REQ-ISS-014: checkIssueMaintenanceWorkflow reports malformed non-object on.schedule entries with reason and remediation without echoing raw values', async (t) => {
  const { scanP11 } = await import('../src/p11.ts');

  const plantedSecret = ['gh', 'p_', 'MaintScheduleSecret0123456'].join('');
  const plantedEmail = ['bo' + 'b', 'corp-mail.io'].join('@');

  // Clean baseline negative control (REQ-GOV-029).
  const clean = checkTree(t, { [ISSUE_MAINT_WF]: validIssueMaintenanceWorkflow() });
  assert.deepEqual(clean.findings, [], `valid issue-maintenance.yml must produce zero findings; got ${JSON.stringify(clean.findings)}`);
  assertChecked(clean, [ISSUE_MAINT_WF]);

  const malformedCases: Array<{ label: string; onBlock: string; forbiddenRaw: readonly string[] }> = [
    {
      label: 'string scalar containing planted secret and email alongside valid cron object',
      onBlock: `on:\n  schedule:\n    - cron: '23 7 * * 1'\n    - '${plantedSecret} ${plantedEmail}'\n  workflow_dispatch:`,
      forbiddenRaw: [plantedSecret, plantedEmail],
    },
    {
      label: 'numeric scalar alongside valid cron object',
      onBlock: "on:\n  schedule:\n    - cron: '23 7 * * 1'\n    - 987654\n  workflow_dispatch:",
      forbiddenRaw: ['987654'],
    },
    {
      label: 'boolean scalar alongside valid cron object',
      onBlock: "on:\n  schedule:\n    - cron: '23 7 * * 1'\n    - false\n  workflow_dispatch:",
      forbiddenRaw: [],
    },
    {
      label: 'null entry alongside valid cron object',
      onBlock: "on:\n  schedule:\n    - cron: '23 7 * * 1'\n    - null\n  workflow_dispatch:",
      forbiddenRaw: [],
    },
    {
      label: 'nested sequence entry alongside valid cron object',
      onBlock: "on:\n  schedule:\n    - cron: '23 7 * * 1'\n    - [raw_nested_sched_sentinel]\n  workflow_dispatch:",
      forbiddenRaw: ['raw_nested_sched_sentinel'],
    },
  ];

  for (const tc of malformedCases) {
    const res = checkTree(t, { [ISSUE_MAINT_WF]: validIssueMaintenanceWorkflow({ on: tc.onBlock }) });
    const maintFindings = res.findings.filter((f) => f.req === REQ_ISS_014 && f.path === ISSUE_MAINT_WF);
    const malformed = maintFindings.find((f) => /on\.schedule|\bschedule\b/i.test(f.message) && /non-object|must\s+be\s+an?\s+object/i.test(f.message));
    assert.ok(
      malformed !== undefined,
      `${tc.label}: expected REQ-ISS-014 finding naming on.schedule and non-object reason; got ${JSON.stringify(res.findings)}`,
    );
    assert.match(
      malformed.message,
      /(?:remove|replace|use|set|fix|update|add)/i,
      `${tc.label}: finding must include actionable remediation; got "${malformed.message}"`,
    );
    assert.match(malformed.message, /\bcron\b/i, `${tc.label}: finding remediation must reference cron object shape; got "${malformed.message}"`);
    assert.deepEqual(scanP11(malformed.message), [], `${tc.label}: finding message must be P11-clean`);
    for (const raw of tc.forbiddenRaw) {
      assert.equal(malformed.message.includes(raw), false, `${tc.label}: zero-echo violated — finding leaked "${raw}" in "${malformed.message}"`);
    }
  }

  // Combined case: invalid on-the-hour cron AND non-object scalar entry reports BOTH findings without echoing raw scalar.
  const combinedOn = `on:\n  schedule:\n    - cron: '0 7 * * 1'\n    - '${plantedSecret}'\n  workflow_dispatch:`;
  const combinedRes = checkTree(t, { [ISSUE_MAINT_WF]: validIssueMaintenanceWorkflow({ on: combinedOn }) });
  const badCron = combinedRes.findings.find((f) => f.req === REQ_ISS_014 && f.path === ISSUE_MAINT_WF && /0 7 \* \* 1/.test(f.message));
  const combinedMalformed = combinedRes.findings.find(
    (f) =>
      f.req === REQ_ISS_014 &&
      f.path === ISSUE_MAINT_WF &&
      /on\.schedule|\bschedule\b/i.test(f.message) &&
      /non-object|must\s+be\s+an?\s+object/i.test(f.message),
  );
  assert.ok(badCron !== undefined, `combined case must preserve bad-cron finding; got ${JSON.stringify(combinedRes.findings)}`);
  assert.ok(combinedMalformed !== undefined, `combined case must report non-object on.schedule entry; got ${JSON.stringify(combinedRes.findings)}`);
  assert.equal(combinedMalformed.message.includes(plantedSecret), false, 'combined case must not echo planted secret');
});
