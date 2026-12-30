// Unit, property, ReDoS and offline CLI environment tests for the shared
// zero-yaml GitHub issue linter (RFC-0041 REQ-ISS-003 to REQ-ISS-011, REQ-ISS-013;
// TC-0041-01, TC-0041-02; D2ffd-005, D2ffd-006, D1062-005).
//
// Sensitive test inputs are assembled dynamically at runtime so pre-commit
// corpus-guard and secret-scan stay clean with zero .guard-allow additions.
// Uses an existence-guarded dynamic import so commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and commit 2 passes without modifying this file.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from './fixture-repo.ts';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from './prop-seed.ts';

const LINT_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'issue-lint.ts');
const CI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'issue-ci.ts');
const AUDIT_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'audit-issues.ts');
const REF_REL = 'docs/engineering/rfcs/0041-github-issue-governance-reference.md';

interface IssueLintFinding {
  ruleId: string;
  severity: 'error' | 'warning';
  line: number | null;
  found: string;
  fix: string;
  retest: string;
  issueNumber?: number;
}

interface IssueLintResult {
  schemaVersion: 1;
  status: 'pass' | 'fail';
  exitCode: number;
  profile: 1 | 2 | 3 | 4 | 5;
  authorClass: 'internal' | 'external';
  findings: IssueLintFinding[];
  stderrNotices: string[];
}

interface IssueLintInput {
  mode: 'create' | 'edit' | 'edit-title' | 'actions';
  root?: string;
  body?: string;
  priorBody?: string;
  title?: string;
  priorTitle?: string;
  type?: string | null;
  milestone?: string | null;
  milestoneDueOn?: string | null;
  labels?: readonly string[];
  blockedBy?: readonly number[];
  blocking?: readonly number[];
  parent?: number;
  subIssues?: readonly number[];
  hasSubIssues?: boolean;
  issueNumber?: number;
  authorAssociation?: string;
  authorLogin?: string;
  action?: string;
  changesBodyFrom?: string;
  changesTitleFrom?: string;
  removeMilestone?: boolean;
  removeType?: boolean;
  requireAgentSession?: boolean;
  strict?: boolean;
}

interface IssueLintModule {
  loadIssueGovernanceSchemas(root: string): { ref004102: unknown; ref004105: Record<string, unknown>; managedLabels: string[] };
  lintIssue(input: IssueLintInput): IssueLintResult;
  parseActionsEventFile(eventFile: string, root: string): { ok: true; event: { issueNumber: number; input: IssueLintInput } } | { ok: false; message: string };
  runCli(
    argv: readonly string[],
    deps?: {
      io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
      stdin?: AsyncIterable<Buffer | Uint8Array | string>;
      env?: NodeJS.ProcessEnv;
      cwd?: string;
    },
  ): Promise<number>;
}

async function loadIssueLint(): Promise<IssueLintModule> {
  assert.equal(fs.existsSync(LINT_MOD_PATH), true, `expected ${LINT_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(LINT_MOD_PATH).href)) as Partial<IssueLintModule>;
  assert.equal(typeof mod.loadIssueGovernanceSchemas, 'function', 'issue-lint.ts must export loadIssueGovernanceSchemas');
  assert.equal(typeof mod.lintIssue, 'function', 'issue-lint.ts must export lintIssue');
  assert.equal(typeof mod.parseActionsEventFile, 'function', 'issue-lint.ts must export parseActionsEventFile');
  assert.equal(typeof mod.runCli, 'function', 'issue-lint.ts must export runCli');
  return mod as IssueLintModule;
}

function captureIo(): { out: () => string; err: () => string; io: { stdout: (s: string) => void; stderr: (s: string) => void } } {
  let stdout = '';
  let stderr = '';
  return {
    out: () => stdout,
    err: () => stderr,
    io: {
      stdout: (s) => {
        stdout += s;
      },
      stderr: (s) => {
        stderr += s;
      },
    },
  };
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-issue-lint-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function validTaskBody(opts?: {
  condensed?: string;
  afterCondensed?: string;
  problem?: string;
  scope?: string;
  specs?: string;
  dod?: string;
  footer?: string;
}): string {
  const parts: string[] = [opts?.condensed ?? 'Condensed: Implement the shared offline issue linter across profiles with deterministic diagnostics.'];
  if (opts?.afterCondensed !== undefined) parts.push(opts.afterCondensed);
  parts.push(`## Problem\n\n${opts?.problem ?? 'Issue validation currently lacks a single offline engine covering all five author-by-type profiles.'}`);
  if (opts?.scope !== undefined) parts.push(`## Scope\n\n${opts.scope}`);
  parts.push(
    `## Specifications and features\n\n${opts?.specs ?? '- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-003` to `REQ-ISS-011`)\n- **Features and decisions:** `F-ISS-002`, `D2ffd-006`'}`,
  );
  parts.push(`## Definition of done\n\n${opts?.dod ?? '- [ ] Shared offline issue linter passes unit, property and environment suites cleanly.'}`);
  if (opts?.footer !== undefined) {
    if (opts.footer !== '') parts.push(opts.footer);
  } else {
    parts.push('Agent-Session: ses_example0000000000000001');
  }
  return `${parts.join('\n\n')}\n`;
}

function hasRule(res: IssueLintResult, ruleId: string, severity?: 'error' | 'warning'): boolean {
  return res.findings.some((f) => f.ruleId === ruleId && (severity === undefined || f.severity === severity));
}

const VALID_BUG_WEB_FORM = [
  '### Synthetic data only',
  '',
  '- [X] My report uses synthetic data, no real transcript content.',
  '',
  '### viewsesh version or commit',
  '',
  '0.1.0',
  '',
  '### Operating system and version',
  '',
  'macOS 27.0.1 (arm64)',
  '',
  '### Harness and its version',
  '',
  '_No response_',
  '',
  '### Steps to reproduce',
  '',
  '1. Open a synthetic folder with two sessions.',
  '',
  '### Expected behaviour',
  '',
  'Both synthetic sessions appear in the library list.',
  '',
  '### Actual behaviour',
  '',
  'Only the first synthetic session renders.',
  '',
  '### Error output',
  '',
  '_No response_',
  '',
].join('\n');

const VALID_FEATURE_WEB_FORM = [
  '### Synthetic data only',
  '',
  '- [X] My report uses synthetic data, no real transcript content.',
  '',
  '### Problem',
  '',
  'Filtering long synthetic conversations by tool name takes many clicks today.',
  '',
  '### Proposed behaviour',
  '',
  'Add a keyboard filter for tool call types in the timeline header.',
  '',
  '### Alternatives considered',
  '',
  '_No response_',
  '',
].join('\n');

const VALID_HARNESS_WEB_FORM = [
  '### Synthetic data only',
  '',
  '- [X] My report uses synthetic data, no real transcript content.',
  '',
  '### Harness name',
  '',
  'Example CLI',
  '',
  '### Harness version',
  '',
  '1.2.3',
  '',
  '### Operating systems you use it on',
  '',
  'macOS, Linux',
  '',
  '### Where it stores sessions',
  '',
  '~/.example/sessions/<session-id>.jsonl',
  '',
  '### Storage format',
  '',
  'JSON Lines',
  '',
  '### Structure of a session',
  '',
  'Each line is a JSON object with type, timestamp and payload fields.',
  '',
  '### Public documentation',
  '',
  '_No response_',
  '',
].join('\n');

const EXPECTED_24_CODEPOINTS: readonly number[] = [
  0x061c, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2065,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
];

test('REQ-ISS-003: five-profile author-by-type classification, deterministic web-form selection, offline edit omission, zero-yaml boundary and event.sender non-substitution', async (t) => {
  const mod = await loadIssueLint();

  // Architectural boundary: issue-lint.ts must not import yaml or anything from tools/agent-hooks/.
  const src = fs.readFileSync(LINT_MOD_PATH, 'utf8');
  assert.doesNotMatch(src, /from\s+['"]yaml['"]/, 'issue-lint.ts must stay strictly zero-yaml');
  assert.doesNotMatch(src, /agent-hooks/, 'issue-lint.ts must never import from tools/agent-hooks/');

  // Profile 1: external contributor across all untrusted associations runs universal checks only.
  for (const assoc of ['NONE', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', 'CONTRIBUTOR', 'MANNEQUIN']) {
    const extPass = mod.lintIssue({
      mode: 'actions',
      root: REPO_ROOT,
      authorAssociation: assoc,
      authorLogin: 'outside-user',
      type: 'Bug',
      title: 'Export button does not respond when folder is empty',
      body: 'When I drop an empty synthetic folder the export button stays disabled with no message.',
      labels: ['bug'],
      issueNumber: 500,
      action: 'opened',
    });
    assert.equal(extPass.profile, 1, `association ${assoc} must classify as Profile 1`);
    assert.equal(extPass.authorClass, 'external');
    assert.equal(extPass.status, 'pass', `external contributor must pass without internal fields: ${JSON.stringify(extPass.findings)}`);
  }

  // Profile 1 fails ISS-UNI-001 (empty / > 256 char title) and ISS-UNI-002 (< 15 chars or placeholder body).
  const extBadTitle = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'outside-user',
    type: 'Bug',
    title: 'A'.repeat(257),
    body: 'Detailed synthetic bug report with enough description text.',
    issueNumber: 501,
    action: 'opened',
  });
  assert.equal(extBadTitle.profile, 1);
  assert.equal(extBadTitle.status, 'fail');
  assert.equal(hasRule(extBadTitle, 'ISS-UNI-001', 'error'), true);

  const extBadBody = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'FIRST_TIME_CONTRIBUTOR',
    authorLogin: 'outside-user',
    type: 'Feature',
    title: 'Short feature idea',
    body: 'TBD',
    issueNumber: 502,
    action: 'opened',
  });
  assert.equal(extBadBody.profile, 1);
  assert.equal(extBadBody.status, 'fail');
  assert.equal(hasRule(extBadBody, 'ISS-UNI-002', 'error'), true);

  // Absent or unrecognized author_association in Actions classifies as Profile 1 and logs fallback for session commander.
  const unknownAssoc = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'WEIRD_FUTURE_ASSOC',
    authorLogin: 'unknown-person',
    type: 'Task',
    title: 'Synthetic outside report',
    body: 'This external report has enough non-placeholder characters to pass universal rules.',
    issueNumber: 503,
    action: 'opened',
  });
  assert.equal(unknownAssoc.profile, 1);
  assert.equal(unknownAssoc.authorClass, 'external');
  assert.equal(unknownAssoc.status, 'pass');
  assert.ok(
    unknownAssoc.stderrNotices.some((n) => /session commander/i.test(n) && /npm run check:issue/.test(n)),
    `expected fallback diagnostic naming session commander and retest; got ${JSON.stringify(unknownAssoc.stderrNotices)}`,
  );

  // Negative control: maintainer (event.sender) editing an external Bug preserves Profile 1 via event.issue.author_association.
  const tmp = makeTempDir(t);
  const redactionEvent = path.join(tmp, 'redaction-event.json');
  fs.writeFileSync(
    redactionEvent,
    JSON.stringify({
      action: 'edited',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 504,
        title: 'External bug with plain title',
        body: 'Redacted synthetic problem description with plenty of details.',
        author_association: 'NONE',
        user: { login: 'outside-reporter' },
        type: { name: 'Bug' },
        milestone: null,
        labels: [{ name: 'bug' }],
      },
      changes: {
        body: { from: 'Original external text before maintainer redaction.' },
      },
    }),
    'utf8',
  );
  const io = captureIo();
  const redactCode = await mod.runCli(['--mode', 'actions', '--event-file', redactionEvent, '--root', REPO_ROOT, '--json'], { io: io.io });
  assert.equal(redactCode, 0, `maintainer redacting external issue must preserve Profile 1 pass: ${io.out()}\n${io.err()}`);
  const redactOut = JSON.parse(io.out()) as { profile: number; authorClass: string; status: string };
  assert.equal(redactOut.profile, 1);
  assert.equal(redactOut.authorClass, 'external');
  assert.equal(redactOut.status, 'pass');

  // Profile 5 precedes Profile 3 Task (even for trusted bots with NONE author_association).
  const alertBot = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'platforms: macOS job failed on main',
    body: [
      'Outcome: platform-failure',
      'Evidence: https://github.com/nobul-tech/viewsesh/actions/runs/1',
      'Action: Inspect the failing job log and repair the regression.',
      'Owner: session commander',
      'Due date: 2027-01-05',
    ].join('\n'),
    issueNumber: 505,
    action: 'opened',
  });
  assert.equal(alertBot.profile, 5);
  assert.equal(alertBot.authorClass, 'internal');
  assert.equal(alertBot.status, 'pass', JSON.stringify(alertBot.findings));

  // Profile 2: Maintainer web-form intake selects deterministically across all three public web forms.
  const webBug = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Bug',
    title: 'Synthetic crash on empty folder drop',
    body: VALID_BUG_WEB_FORM,
    issueNumber: 506,
    action: 'opened',
  });
  assert.equal(webBug.profile, 2);
  assert.equal(webBug.status, 'pass', JSON.stringify(webBug.findings));

  const webFeature = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'MEMBER',
    authorLogin: 'maintainer',
    type: 'Feature',
    title: 'Keyboard filter for tool call types',
    body: VALID_FEATURE_WEB_FORM,
    issueNumber: 507,
    action: 'opened',
  });
  assert.equal(webFeature.profile, 2);
  assert.equal(webFeature.status, 'pass', JSON.stringify(webFeature.findings));

  const webHarness = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'COLLABORATOR',
    authorLogin: 'collab',
    type: 'Feature',
    title: 'Add Example CLI session adapter',
    body: VALID_HARNESS_WEB_FORM,
    issueNumber: 508,
    action: 'opened',
  });
  assert.equal(webHarness.profile, 2);
  assert.equal(webHarness.status, 'pass', JSON.stringify(webHarness.findings));

  // Profile 2 offline --mode edit omitting --type and --title selects each web form and passes ISS-UNI-001.
  for (const [label, body] of [
    ['bug_report.yml', VALID_BUG_WEB_FORM],
    ['feature_request.yml', VALID_FEATURE_WEB_FORM],
    ['harness_support.yml', VALID_HARNESS_WEB_FORM],
  ] as const) {
    const editRes = mod.lintIssue({
      mode: 'edit',
      root: REPO_ROOT,
      authorAssociation: 'OWNER',
      body,
      issueNumber: 509,
    });
    assert.equal(editRes.profile, 2, `offline edit of ${label} must select Profile 2`);
    assert.equal(editRes.status, 'pass', `offline edit of ${label} omitting --title must pass: ${JSON.stringify(editRes.findings)}`);
  }

  // Profile 2 fails ISS-WEB-001 when a required web-form section is missing or _No response_.
  const badWebHarness = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    body: VALID_HARNESS_WEB_FORM.replace('JSON Lines', '_No response_'),
    issueNumber: 510,
  });
  assert.equal(badWebHarness.profile, 2);
  assert.equal(badWebHarness.status, 'fail');
  assert.equal(hasRule(badWebHarness, 'ISS-WEB-001', 'error'), true);

  // Profile 4: Agent or maintainer Bug/Feature across both CLI and Actions.
  const bugRepro = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Bug',
    milestone: 'v0.1',
    labels: ['bug'],
    title: 'ingest: skip empty synthetic file cleanly',
    body: [
      'Condensed: Empty synthetic JSONL files currently fail ingest with an unhandled parse error instead of logging a clean skip.',
      '',
      '## Problem',
      '',
      'Ingesting a zero-byte synthetic JSONL transcript throws an uncaught error in the parser.',
      '',
      '## Steps to reproduce',
      '',
      '1. Create an empty synthetic JSONL file and invoke the CLI ingest command.',
      '',
      '## Expected behaviour',
      '',
      'The adapter records zero turns and logs a clean skipped-empty entry.',
      '',
      '## Actual behaviour',
      '',
      'The parser throws an unexpected end-of-input exception and aborts the batch.',
      '',
      'Agent-Session: ses_example0000000000000004',
    ].join('\n'),
  });
  assert.equal(bugRepro.profile, 4);
  assert.equal(bugRepro.status, 'pass', JSON.stringify(bugRepro.findings));

  const featureCli = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Feature',
    milestone: 'v0.1',
    labels: ['enhancement'],
    title: 'cli: add summary flag to search command',
    body: [
      'Condensed: Add a summary flag to the search CLI so scripts can inspect hit counts without streaming full snippets.',
      '',
      '## Problem',
      '',
      'Callers that only need per-session hit counts currently have to parse full snippet arrays.',
      '',
      '## Definition of done',
      '',
      '- [ ] Search CLI supports `--summary` with `--json` output and unit tests.',
      '',
      'Agent-Session: ses_example0000000000000005',
    ].join('\n'),
    issueNumber: 511,
    action: 'opened',
  });
  assert.equal(featureCli.profile, 4);
  assert.equal(featureCli.status, 'pass', JSON.stringify(featureCli.findings));

  // Profile 4 fails ISS-BF-001 when Feature lacks Definition of done or Bug repro section is too short.
  const featureMissingDod = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Feature',
    milestone: 'v0.1',
    title: 'cli: add summary flag',
    body: 'Condensed: Add a summary flag for per-session hit counts.\n\n## Problem\n\nCallers need per-session hit counts without full snippets.\n',
  });
  assert.equal(featureMissingDod.profile, 4);
  assert.equal(featureMissingDod.status, 'fail');
  assert.equal(hasRule(featureMissingDod, 'ISS-BF-001', 'error'), true);

  // Profile 3 fallback when trusted internal issue has issue_type === null in Actions triggers ISS-META-001.
  const nullTypeActions = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: null,
    milestone: 'v0.0',
    title: 'governance: missing issue type check',
    body: validTaskBody(),
    issueNumber: 512,
    action: 'opened',
  });
  assert.equal(nullTypeActions.profile, 3);
  assert.equal(nullTypeActions.status, 'fail');
  assert.equal(hasRule(nullTypeActions, 'ISS-META-001', 'error'), true);
});

test('REQ-ISS-004: metadata checks for type, milestone, dueOn, title grammar, managed plus GitHub-default labels, edit pass-through and edit-title', async () => {
  const mod = await loadIssueLint();

  // Valid Task with managed + GitHub default labels passes.
  const ok = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: validate issue metadata cleanly',
    labels: ['structural', 'documentation', 'good first issue'],
    body: validTaskBody(),
  });
  assert.equal(ok.status, 'pass', JSON.stringify(ok.findings));

  // Invalid type and invalid milestone fail ISS-META-001.
  const badMeta = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Epic',
    milestone: 'v9.9',
    title: 'governance: invalid metadata test',
    body: validTaskBody(),
  });
  assert.equal(badMeta.status, 'fail');
  assert.equal(hasRule(badMeta, 'ISS-META-001', 'error'), true);

  // Non-null milestone dueOn in Actions fails ISS-META-001.
  const dueOnActions = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    milestoneDueOn: '2027-02-01T00:00:00Z',
    title: 'governance: milestone due date must fail',
    body: validTaskBody(),
    issueNumber: 520,
    action: 'milestoned',
  });
  assert.equal(dueOnActions.status, 'fail');
  assert.equal(hasRule(dueOnActions, 'ISS-META-001', 'error'), true);

  // Title rejections: bad prefix, > 100 chars, (v0.0) echo, session shorthand.
  const badTitles = [
    'Missing area prefix',
    'CAPS: uppercase prefix rejected',
    `governance: ${'a'.repeat(95)}`,
    'governance: ship feature (v0.0)',
    'governance: follow up from M0940-001',
  ];
  for (const title of badTitles) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title,
      body: validTaskBody(),
    });
    assert.equal(res.status, 'fail', `expected title failure for ${JSON.stringify(title)}`);
    assert.equal(hasRule(res, 'ISS-META-002', 'error'), true, `expected ISS-META-002 for ${JSON.stringify(title)}`);
  }

  // Labels: reject --label rfi and unmanaged labels.
  for (const label of ['rfi', 'unmanaged-custom-label']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: reject disallowed label',
      labels: [label],
      body: validTaskBody(),
    });
    assert.equal(res.status, 'fail', `expected label failure for ${label}`);
    assert.equal(hasRule(res, 'ISS-META-003', 'error'), true);
  }

  // --mode edit omits unchanged --type, --milestone, --title and passes.
  const editPass = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    body: validTaskBody(),
    issueNumber: 521,
  });
  assert.equal(editPass.status, 'pass', JSON.stringify(editPass.findings));

  // --mode edit-title validates raw title P11, ISS-META-002 and supplied metadata without requiring body.
  const editTitleOk = mod.lintIssue({
    mode: 'edit-title',
    root: REPO_ROOT,
    title: 'governance: refine offline issue linter title',
    milestone: 'v0.0',
  });
  assert.equal(editTitleOk.status, 'pass', JSON.stringify(editTitleOk.findings));

  const badEmail = ['al' + 'ice', 'exam' + 'ple.io'].join('@');
  const editTitleLeak = mod.lintIssue({
    mode: 'edit-title',
    root: REPO_ROOT,
    title: `governance: contact ${badEmail} here`,
    labels: ['rfi'],
  });
  assert.equal(editTitleLeak.status, 'fail');
  assert.equal(hasRule(editTitleLeak, 'ISS-P11-001', 'error'), true);
  assert.equal(hasRule(editTitleLeak, 'ISS-META-003', 'error'), true);
  assert.equal(JSON.stringify(editTitleLeak).includes(badEmail), false, 'zero-echo on title P11 leak');
});

test('REQ-ISS-005 property: Condensed paragraph enforces prefix, placeholderDenylist, 1-3 unified countSentences across abbreviations/versions/quotes/soft-wraps, 15-360 char bounds and ISS-W1 at 281-360', async () => {
  const mod = await loadIssueLint();

  const DEFAULT_SEED = 0x4250051;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // Missing Condensed: prefix or missing space fails ISS-CND-001.
  for (const badHeader of ['No prefix on line one at all.', 'Condensed:missing space after colon.', '  Condensed: leading spaces.']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: condensed prefix check',
      body: validTaskBody({ condensed: badHeader }),
    });
    assert.equal(res.status, 'fail', hint);
    assert.equal(hasRule(res, 'ISS-CND-001', 'error'), true, `expected ISS-CND-001 for ${JSON.stringify(badHeader)} ${hint}`);
  }

  // Exact and wrapped placeholderDenylist tokens fail ISS-CND-001.
  for (const ph of ['TBD', '(TBD)', '[TODO]', '`N/A`', 'none.', '...']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: condensed placeholder check',
      body: validTaskBody({ condensed: `Condensed: ${ph}` }),
    });
    assert.equal(res.status, 'fail', `expected placeholder failure for ${ph} ${hint}`);
    assert.equal(hasRule(res, 'ISS-CND-001', 'error'), true, hint);
  }

  // Seeded property loop (>= 140 generated trials across boundary, malformed punctuation/placeholders, and randomized 0..6 sentence paragraphs).
  const nextRand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)]!;
  const clauses = [
    'Validate issues-sync.ts for v0.1',
    'Support e.g. Claude and Codex, incl. Windows',
    'Check 9.05x drift, i.e. tasks vs. baseline',
    'Verify [spec](https://example.test/a.b.c/ref.md) cf. RFC-0041',
    'Mask `a. b! c?` and keep 2.1.3 intact, etc. safely',
    'Soft wrap\nacross two lines cleanly',
    'Keep [unclosed bracket safe in v0.1',
  ];
  const endings = ['.', '!', '?', '."', '.)', '.]'];
  const malformedZeros = ['...', '!!! ???', '   ', 'TBD', '(TODO)', '`N/A`', 'none.'];

  for (let count = 0; count <= 6; count += 1) {
    for (let trial = 0; trial < 20; trial += 1) {
      let text: string;
      if (count === 0) {
        text = pick(malformedZeros);
      } else {
        const parts: string[] = [];
        for (let k = 0; k < count; k += 1) parts.push(`${pick(clauses)}${pick(endings)}`);
        text = parts.join(nextRand() < 0.35 ? '\n' : ' ');
      }
      const joinedLen = text
        .split('\n')
        .map((l) => l.trim())
        .join(' ')
        .trim().length;
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: condensed property trial',
        body: validTaskBody({ condensed: `Condensed: ${text}` }),
      });

      const shouldFailCnd = count === 0 || count > 3 || joinedLen < 15 || joinedLen > 360;
      assert.equal(
        hasRule(res, 'ISS-CND-001', 'error'),
        shouldFailCnd,
        `trial=${trial} count=${count} len=${joinedLen} text=${JSON.stringify(text)} findings=${JSON.stringify(res.findings)} ${hint}`,
      );
      if (!shouldFailCnd && joinedLen >= 281 && joinedLen <= 360) {
        assert.equal(hasRule(res, 'ISS-W1', 'warning'), true, `expected ISS-W1 warning at len=${joinedLen} ${hint}`);
        assert.equal(res.status, 'pass', `advisory ISS-W1 must pass by default ${hint}`);
      }
    }
  }

  // Exact boundary lengths: 14 (fail), 15 (pass), 280 (pass no W1), 281 (pass + W1), 360 (pass + W1), 361 (fail).
  const makeLen = (n: number): string => `${'a'.repeat(n - 1)}.`;
  for (const [len, expectErr, expectW1] of [
    [14, true, false],
    [15, false, false],
    [280, false, false],
    [281, false, true],
    [360, false, true],
    [361, true, false],
  ] as const) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: condensed boundary check',
      body: validTaskBody({ condensed: `Condensed: ${makeLen(len)}` }),
    });
    assert.equal(hasRule(res, 'ISS-CND-001', 'error'), expectErr, `len=${len} expected ISS-CND-001=${expectErr} ${hint}`);
    assert.equal(hasRule(res, 'ISS-W1', 'warning'), expectW1, `len=${len} expected ISS-W1=${expectW1} ${hint}`);
  }
});

test('REQ-ISS-006: Task closed ordered H2 allow-list, conditional Scope, Out of scope, Specifications anchors, DoD checkboxes/citations and banned-heading hints', async () => {
  const mod = await loadIssueLint();

  // Standalone small Task without ## Scope passes; headings inside fenced code blocks are ignored.
  const fencedHeadings = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: fenced headings ignored',
    body: validTaskBody({
      problem: 'Example snippet below stays inside a fence.\n\n```markdown\n## Governance gate\n## Implementation plan\n### Nested heading\n```',
    }),
  });
  assert.equal(fencedHeadings.status, 'pass', JSON.stringify(fencedHeadings.findings));

  // Complex rfc / parent / child Task with ## Scope + ### subheadings + substantive Out of scope passes.
  const scopeOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['rfc'],
    parent: 400,
    hasSubIssues: true,
    title: 'governance: scoped rfc task',
    body: validTaskBody({
      scope: '### Deliverables\n\n- **In scope:** Offline issue linter and tests.\n- **Out of scope:** GitHub Actions workflows and hook shims (#425).',
    }),
  });
  assert.equal(scopeOk.status, 'pass', JSON.stringify(scopeOk.findings));

  // Conditional ## Scope required on --label rfc, --parent, and --has-sub-issues.
  for (const extra of [{ labels: ['rfc'] }, { parent: 400 }, { hasSubIssues: true }] as const) {
    const missingScope = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: missing required scope',
      body: validTaskBody(),
      ...extra,
    });
    assert.equal(missingScope.status, 'fail');
    assert.equal(hasRule(missingScope, 'ISS-SEC-002', 'error'), true, `expected ISS-SEC-002 for ${JSON.stringify(extra)}`);
  }

  // ## Scope rejects placeholder or "unrelated files" Out of scope.
  for (const badOos of ['TBD', 'unrelated files', 'short']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      labels: ['rfc'],
      title: 'governance: weak out of scope',
      body: validTaskBody({ scope: `- **In scope:** Linter.\n- **Out of scope:** ${badOos}` }),
    });
    assert.equal(res.status, 'fail');
    assert.equal(hasRule(res, 'ISS-SEC-002', 'error'), true, `expected ISS-SEC-002 for Out of scope="${badOos}"`);
  }

  // ### subheadings outside ## Scope fail ISS-SEC-001.
  const badH3 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: h3 outside scope',
    body: validTaskBody({ problem: 'Problem overview text.\n\n### Subheading inside problem\n\nMore text here.' }),
  });
  assert.equal(badH3.status, 'fail');
  assert.equal(hasRule(badH3, 'ISS-SEC-001', 'error'), true);

  // Banned headings (taskHeadings.banned + bannedHeadingPatterns + ## Status update) rejected with near-match hints.
  for (const [heading, expectedHintRe] of [
    ['## Governance gate', /Definition of done|--label rfc/i],
    ['## Implementation plan', /docs\/plans/i],
    ['## Open questions', /Resolve open questions/i],
    ['## Acceptance criteria', /Definition of done/i],
    ['## Status update', /comments/i],
    ['## Changelog', /comments/i],
    ['## Session 1a2b update', /comments|chronological/i],
    ['## Update 2026-12-28', /comments|chronological/i],
  ] as const) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: banned heading check',
      body: `${validTaskBody()}\n${heading}\n\nExtra text for heading check.\n`,
    });
    assert.equal(res.status, 'fail', `expected failure for ${heading}`);
    assert.ok(hasRule(res, 'ISS-SEC-001', 'error') || hasRule(res, 'ISS-UPD-001', 'error'), `expected ISS-SEC-001 or ISS-UPD-001 for ${heading}`);
    assert.ok(
      res.findings.some((f) => expectedHintRe.test(f.fix) || expectedHintRe.test(f.found)),
      `expected hint matching ${expectedHintRe} for ${heading}; got ${JSON.stringify(res.findings)}`,
    );
  }

  // Specifications and features: requires permanent anchor or "None — <reason >= 10 chars>".
  const noneOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'chore: housekeeping task',
    body: validTaskBody({ specs: 'None — pure repository housekeeping with no RFC requirement.' }),
  });
  assert.equal(noneOk.status, 'pass', JSON.stringify(noneOk.findings));

  const badSpecs = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'chore: missing specs anchor',
    body: validTaskBody({ specs: 'General background notes without any permanent identifier.' }),
  });
  assert.equal(badSpecs.status, 'fail');
  assert.equal(hasRule(badSpecs, 'ISS-SEC-002', 'error'), true);

  // Definition of done: create requires unchecked item; checked - [x] requires #PR or 7-64 hex SHA on substantive/CLI edits.
  const checkedNoRef = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: checked dod without ref',
    body: validTaskBody({ dod: '- [ ] Remaining check item.\n- [x] Completed item without citation.' }),
  });
  assert.equal(checkedNoRef.status, 'fail');
  assert.equal(hasRule(checkedNoRef, 'ISS-SEC-003', 'error'), true);

  const checkedWithSha = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: checked dod with sha',
    body: validTaskBody({ dod: '- [x] Completed item verified at d563ff2.' }),
    issueNumber: 530,
  });
  assert.equal(checkedWithSha.status, 'pass', JSON.stringify(checkedWithSha.findings));

  // Checkbox-only Web/Mobile toggle emits advisory reminder (exit 0) naming author, repair and retest.
  const beforeToggle = validTaskBody({ dod: '- [ ] First deliverable item ready for check.\n- [ ] Second deliverable item.' });
  const afterToggle = validTaskBody({ dod: '- [x] First deliverable item ready for check.\n- [ ] Second deliverable item.' });
  const toggleRes = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: web checkbox toggle',
    body: afterToggle,
    changesBodyFrom: beforeToggle,
    issueNumber: 531,
    action: 'edited',
  });
  assert.equal(toggleRes.status, 'pass', `checkbox-only toggle should be advisory warning, not hard fail: ${JSON.stringify(toggleRes.findings)}`);
  const warn = toggleRes.findings.find((f) => f.ruleId === 'ISS-SEC-003' && f.severity === 'warning');
  assert.ok(warn !== undefined, `expected advisory ISS-SEC-003 warning on checkbox toggle; got ${JSON.stringify(toggleRes.findings)}`);
  assert.match(warn.fix, /author/i);
  assert.match(warn.retest, /npm run check:issue/);
});

test('REQ-ISS-007 property: Step 1 unconditional P11 and Step 2 O(N) R6-COR-01 lexical scanner, dual views, anti-patterns, RFC/CSV lookup, Agent-Session and 256 KiB <= 50 ms ReDoS bounds', async (t) => {
  const mod = await loadIssueLint();

  const DEFAULT_SEED = 0x4250071;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // ---- Step 1: Unconditional raw ISS-P11-001 across all profiles (incl. fences, code spans, comments, external issues) ----
  const badEmail = ['al' + 'ice', 'exam' + 'ple.io'].join('@');
  const badUser = 'priv' + 'person';
  const badHome = ['', 'Users', badUser, 'work'].join('/');
  const badSecret = ['gh' + 'p_', '0123456789abcdef0123456789'].join('');
  const badPem = ['-----BEGIN ', 'RSA PRIVATE KEY-----'].join('');
  const badEnvelope = JSON.stringify(
    Object.fromEntries([
      ['session' + 'Id', 's1'],
      ['parent' + 'Uuid', 'p1'],
      ['uu' + 'id', 'u1'],
      ['c' + 'wd', '/tmp/real'],
    ]),
  );

  for (const [label, payload, secretToken] of [
    ['fenced email (external)', `Problem description.\n\`\`\`\n${badEmail}\n\`\`\`\n`, badEmail],
    ['inline code home path', validTaskBody({ problem: `See \`${badHome}\` for details.` }), badUser],
    ['HTML comment secret', `${validTaskBody()}<!-- ${badSecret} -->\n`, badSecret],
    ['fenced PEM', validTaskBody({ problem: `\`\`\`\n${badPem}\n\`\`\`` }), badPem],
    ['unmarked envelope', validTaskBody({ problem: `\`\`\`json\n${badEnvelope}\n\`\`\`` }), 'sessionId'],
    ['NUL control char', validTaskBody({ problem: `Contains ${String.fromCharCode(0x00)} byte.` }), '\u0000'],
    ['bare CR after CRLF->LF', validTaskBody({ problem: `Contains\rbare CR.` }), '\r'],
    ['C1 control char', validTaskBody({ problem: `Contains ${String.fromCharCode(0x85)} C1.` }), '\u0085'],
  ] as const) {
    const res = mod.lintIssue({
      mode: 'actions',
      root: REPO_ROOT,
      authorAssociation: label.includes('external') ? 'NONE' : 'OWNER',
      authorLogin: label.includes('external') ? 'ext-user' : 'nobul-jose',
      type: label.includes('external') ? 'Bug' : 'Task',
      milestone: 'v0.0',
      title: 'governance: p11 raw scan check',
      body: payload,
      issueNumber: 540,
      action: 'opened',
    });
    assert.equal(res.status, 'fail', `expected ISS-P11-001 fail for ${label}`);
    assert.equal(hasRule(res, 'ISS-P11-001', 'error'), true, `expected ISS-P11-001 for ${label}`);
    if (secretToken.length >= 4) {
      assert.equal(JSON.stringify(res.findings).includes(secretToken), false, `zero-echo violated for ${label}`);
    }
  }

  // All 24 RFC-0007 REQ-HRN-108 code points caught unconditionally in Step 1 with zero echo.
  for (const cp of EXPECTED_24_CODEPOINTS) {
    const ch = String.fromCodePoint(cp);
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: bidi codepoint scan',
      body: validTaskBody({ problem: `Text with hidden ${ch} marker in paragraph.` }),
    });
    assert.equal(hasRule(res, 'ISS-P11-001', 'error'), true, `expected ISS-P11-001 for U+${cp.toString(16).toUpperCase().padStart(4, '0')}`);
    assert.equal(JSON.stringify(res.findings).includes(ch), false, 'zero-echo: raw bidi char must not appear in findings');
  }

  // ---- Step 2: Closed O(N) R6-COR-01 lexical scanner & dual views ----

  // Unclosed fence and unclosed HTML comment fail closed ISS-SYN-001.
  const unclosedFence = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: unclosed fence fails closed',
    body: validTaskBody({ problem: 'Fence never closes:\n```ts\nconst x = 1;' }),
  });
  assert.equal(unclosedFence.status, 'fail');
  assert.equal(hasRule(unclosedFence, 'ISS-SYN-001', 'error'), true);

  const unclosedComment = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: unclosed comment fails closed',
    body: validTaskBody({ problem: 'Comment never closes <!-- oops' }),
  });
  assert.equal(unclosedComment.status, 'fail');
  assert.equal(hasRule(unclosedComment, 'ISS-SYN-001', 'error'), true);

  // Trailing waiver & REF-0041-03 guidance comments do not break Agent-Session: or hold-banner anchors.
  const trailingWaiverOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: trailing waiver keeps agent session anchor',
    requireAgentSession: true,
    body: `${validTaskBody({ problem: 'Accepted deadline check.\n\nDue date: 2027-01-10' })}<!-- issue-lint-allow: ISS-DUE-001 reason="Accepted D65ce-055 gate deadline" -->\n`,
  });
  assert.equal(trailingWaiverOk.status, 'pass', JSON.stringify(trailingWaiverOk.findings));

  // Comment-wrapped backticks and empty comments <!--> / <!---> MUST NOT hide violations.
  for (const [label, trick] of [
    ['comment backticks flanking violation', '<!-- ` -->\nDue date: 2027-01-10\n<!-- ` -->'],
    ['empty comment <!-->', '<!-->\nDue date: 2027-01-10\n<!-- -->'],
    ['empty comment <!--->', '<!--->\nDue date: 2027-01-10\n<!-- -->'],
    ['backtick coalescing bypass', '``<!-- -->`x\nDue date: 2027-01-10\ny```'],
    ['cross-paragraph stray backticks', 'Intro with stray ` tick.\n\nDue date: 2027-01-10\n\nClosing ` tick.'],
    ['line-leading block comment interruption', 'Line with stray ` tick.\n<!-- ` -->\nDue date: 2027-01-10 and closing ` tick.'],
    ['escaped-backtick opener in single paragraph', 'Escaped \\` opener then\nDue date: 2027-01-10` trailing tick.'],
  ] as const) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: lexical bypass negative control',
      body: validTaskBody({ problem: trick }),
    });
    assert.equal(res.status, 'fail', `bypass must be caught: ${label}`);
    assert.equal(hasRule(res, 'ISS-DUE-001', 'error'), true, `expected ISS-DUE-001 for ${label}; got ${JSON.stringify(res.findings)}`);
  }

  // Comment-splitting token collapse catches 357-<!-- -->endpoints.csv and RFC-<!-- -->0035.
  for (const splitToken of ['Copy 357-<!-- -->endpoints.csv directly.', 'Copy RFC-<!-- -->0035 directly.']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: comment splitting collapse check',
      body: validTaskBody({ problem: splitToken }),
    });
    assert.equal(res.status, 'fail', `comment split must collapse and fail: ${splitToken}`);
    assert.equal(hasRule(res, 'ISS-ANTI-004', 'error'), true, `expected ISS-ANTI-004 for ${splitToken}`);
  }

  // R6-COR-01 positive controls MUST all pass cleanly.
  const positiveControls = [
    'Benign <!-- note ` --> `foo` code span passes.',
    'Literal backslash inside code span `foo\\` passes cleanly.',
    'Escaped backslash before real span \\\\`prefix\nDue date: 2027-01-10` passes cleanly.',
    'HTML comment opener inside code span `foo <!-- ` --> stays literal.',
    'Multi-line comment\n<!--\n\nblank line inside comment\n-->\npreserves line numbers.',
    'Escaped angle bracket \\<!-- unclosed does not open a comment.',
  ];
  for (const sample of positiveControls) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: lexical positive control',
      body: validTaskBody({ problem: sample }),
    });
    assert.equal(res.status, 'pass', `positive control must pass (${sample}): ${JSON.stringify(res.findings)}`);
  }

  // Backticked waiver does NOT waive a real Due date:.
  const backtickedWaiver = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: backticked waiver immunity',
    body: validTaskBody({
      problem: 'Mention `<!-- issue-lint-allow: ISS-DUE-001 reason="fake waiver inside code" -->`.\n\nDue date: 2027-01-10',
    }),
  });
  assert.equal(backtickedWaiver.status, 'fail');
  assert.equal(hasRule(backtickedWaiver, 'ISS-DUE-001', 'error'), true);
  assert.equal(hasRule(backtickedWaiver, 'ISS-WAV-001', 'error'), false);

  // Anti-Pattern #1 (ISS-ANTI-001): footers fail, mid-sentence prose discussing D65ce-048 and backticked mentions pass.
  for (const badFooter of ['No due date (D65ce-048).', 'No due date.', 'Filed by mission M0000-001 for tracking.']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: anti pattern 1 check',
      body: validTaskBody({ problem: `Real issue text.\n\n${badFooter}` }),
    });
    assert.equal(hasRule(res, 'ISS-ANTI-001', 'error'), true, `expected ISS-ANTI-001 for ${badFooter}`);
  }
  const proseD65ce048 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: prose mentioning decision passes',
    body: validTaskBody({ problem: 'Decision D65ce-048 keeps routine tasks free of deadlines, and strips `No due date (D65ce-048).` footers.' }),
  });
  assert.equal(proseD65ce048.status, 'pass', JSON.stringify(proseD65ce048.findings));

  // Anti-Pattern #3 (ISS-ANTI-003): preserved inline code spans still caught; URLs & docs/research/ paths exempt.
  const backtickShorthand = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: shorthand in inline code caught',
    body: validTaskBody({ problem: 'See `M0940-001` and `Wave 2` for context.' }),
  });
  assert.equal(hasRule(backtickShorthand, 'ISS-ANTI-003', 'error'), true);

  const researchPathOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: canonical research path allowed',
    body: validTaskBody({
      problem: 'See docs/research/65ce-22-attestation-leaks.md and https://example.com/Session%2065ce for background.',
    }),
  });
  assert.equal(researchPathOk.status, 'pass', JSON.stringify(researchPathOk.findings));

  // Anti-Pattern #4 (ISS-ANTI-004): Proposed/Rejected RFCs + rfc-index.json lookup + EX-0041-02 quarantined CSVs.
  const uncaveatedRfc = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: uncaveated proposed rfc fails',
    body: validTaskBody({ problem: 'Adopt the design from `RFC-0035` directly without changes.' }),
  });
  assert.equal(hasRule(uncaveatedRfc, 'ISS-ANTI-004', 'error'), true);

  const caveatedRfc = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: caveated proposed rfc passes',
    body: validTaskBody({ problem: 'Audit `RFC-0035` (Proposed — audit before use) before adopting any clause.' }),
  });
  assert.equal(caveatedRfc.status, 'pass', JSON.stringify(caveatedRfc.findings));

  // rfc-index.json lookup overrides rfcs/README.md when present.
  const idxRoot = makeTempDir(t, 'viewsesh-rfc-idx-');
  fs.mkdirSync(path.join(idxRoot, 'docs', 'engineering', 'rfcs'), { recursive: true });
  fs.mkdirSync(path.join(idxRoot, '.github'), { recursive: true });
  fs.copyFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), path.join(idxRoot, ...REF_REL.split('/')));
  fs.copyFileSync(path.join(REPO_ROOT, '.github', 'settings.json'), path.join(idxRoot, '.github', 'settings.json'));
  fs.writeFileSync(
    path.join(idxRoot, 'docs', 'engineering', 'rfc-index.json'),
    JSON.stringify({
      rfcs: [
        { rfc: '0041', status: 'Accepted' },
        { rfc: '0099', status: 'Superseded' },
      ],
    }),
    'utf8',
  );
  const idxFail = mod.lintIssue({
    mode: 'create',
    root: idxRoot,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: rfc index superseded lookup',
    body: validTaskBody({ problem: 'Follow RFC-0099 directly for every new hook.' }),
  });
  assert.equal(hasRule(idxFail, 'ISS-ANTI-004', 'error'), true);

  // All three EX-0041-02 357-*.csv lines pass with doc-level D8326-023 hold blockquote; uncaveated 357-replacements.csv fails.
  const ex004102 = [
    'Condensed: Original RFC consolidation tracking issue held open in quarantine while `#424` migrates surviving records and retires all six `357-*.csv` shadow ledgers.',
    '',
    '> **Status: Quarantined (`D8326-023`)** — Held open pending `#424`; halt before executing work here. Closes once `#424` deletes `docs/engineering/357-*.csv` and moves `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.',
    '',
    '## Problem',
    '',
    'Prior `#357` shadow CSV ledgers drifted from canonical inline sources and remain quarantined pending independent audit and migration under `#424`.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0000` (`REQ-GOV-001` to `003`), `RFC-0040` (`Accepted`, `D1062-002`), `RFC-0036` (`Proposed — audit before use`)',
    '- **Features and decisions:** `F-GOV-001`, `D8326-023`, `D2ffd-001`',
    '- **Plan and coordination:** `docs/plans/357-rfc-consolidation.md`',
    '',
    '## Definition of done',
    '',
    '- [ ] `#424` completes lossless migration, deletes all six `357-*.csv` files and archives `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.',
    '',
    'Agent-Session: ses_example0000000000000003',
  ].join('\n');
  const ex02Res = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['quarantined'],
    blockedBy: [424],
    title: 'governance: quarantine prior consolidation tracking issue',
    body: ex004102,
  });
  assert.equal(ex02Res.status, 'pass', `EX-0041-02 must pass cleanly: ${JSON.stringify(ex02Res.findings)}`);

  const uncaveatedCsv = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: uncaveated csv fails',
    body: validTaskBody({ problem: 'Look up `357-replacements.csv` as the canonical source.' }),
  });
  assert.equal(hasRule(uncaveatedCsv, 'ISS-ANTI-004', 'error'), true);

  // Agent-Session traversal and malformed format rejection (ISS-PRV-001).
  const badSession = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: bad agent session traversal',
    requireAgentSession: true,
    body: validTaskBody({ footer: 'Agent-Session: ses_1234..567890abcdef' }),
  });
  assert.equal(hasRule(badSession, 'ISS-PRV-001', 'error'), true);

  // ---- Seeded generated Markdown property sweep (>= 120 generated documents across code spans, escaped backticks, comments, fences, waivers, and anti-patterns) ----
  const nextRand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)]!;
  const randHex4 = (): string =>
    Math.floor(nextRand() * 0x10000)
      .toString(16)
      .padStart(4, '0');
  const benignCodeSpans = ['`alpha_1`', '`foo\\`', '`foo <!-- ` -->', '\\\\`Due date: 2027-01-10`', '`RFC-0041`'];
  const benignComments = ['<!-- neutral note -->', '<!-- note ` -->', '<!--\nmulti-line\n\ncomment\n-->', '\\<!-- literal angle'];
  const benignFences = ['```ts\nconst x = 1;\n```', '```markdown\n## Session 1a2b\nDue date: 2027-01-10\n```'];

  for (let trial = 0; trial < 120; trial += 1) {
    const category = trial % 6;
    const day = String(10 + (trial % 18)).padStart(2, '0');
    const noise = `${pick(benignComments)} ${pick(benignCodeSpans)}\n\n${pick(benignFences)}`;

    if (category === 0) {
      // Clean generated Markdown combining code spans, escaped backticks, comments, and fenced examples.
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded lexical clean trial',
        body: validTaskBody({ problem: `Clean case ${trial}: ${noise}\n\nEscaped \\\`a. b.\\\` text passes.` }),
      });
      assert.equal(res.status, 'pass', `trial=${trial} clean generated doc must pass: ${JSON.stringify(res.findings)} ${hint}`);
      continue;
    }

    if (category === 1) {
      // Comment-wrapped backtick or token-splitting bypasses MUST fail closed.
      const useDue = nextRand() < 0.5;
      const trick = useDue
        ? pick([
            `<!-- \` -->\nDue date: 2027-01-${day}\n<!-- \` -->`,
            `<!-->\nDue date: 2027-01-${day}\n<!-- -->`,
            `Escaped \\\` opener then\nDue date: 2027-01-${day}\` trailing tick.`,
          ])
        : pick(['Copy 357-<!-- -->endpoints.csv directly.', 'Adopt RFC-<!-- -->0035 directly.']);
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded lexical bypass trial',
        body: validTaskBody({ problem: `${noise}\n\n${trick}` }),
      });
      assert.equal(res.status, 'fail', `trial=${trial} bypass must fail (${trick}) ${hint}`);
      assert.equal(
        hasRule(res, useDue ? 'ISS-DUE-001' : 'ISS-ANTI-004', 'error'),
        true,
        `trial=${trial} expected ${useDue ? 'ISS-DUE-001' : 'ISS-ANTI-004'} for ${trick}: ${JSON.stringify(res.findings)} ${hint}`,
      );
      continue;
    }

    if (category === 2) {
      // Malformed unclosed fence or unclosed HTML comment MUST fail closed ISS-SYN-001.
      const malformed = nextRand() < 0.5 ? `Unclosed fence ${trial}:\n\`\`\`ts\nconst v = ${trial};` : `Unclosed comment ${trial} <!-- dangling`;
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded syntax error trial',
        body: validTaskBody({ problem: malformed }),
      });
      assert.equal(res.status, 'fail', `trial=${trial} malformed syntax must fail ${hint}`);
      assert.equal(hasRule(res, 'ISS-SYN-001', 'error'), true, `trial=${trial} expected ISS-SYN-001: ${JSON.stringify(res.findings)} ${hint}`);
      continue;
    }

    if (category === 3) {
      // Inline-code-wrapped waiver MUST NOT waive a real Due date:.
      const fakeWaiver = `\`<!-- issue-lint-allow: ISS-DUE-001 reason="fake code waiver ${trial}" -->\``;
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded backticked waiver trial',
        body: validTaskBody({ problem: `${noise}\n\nMention ${fakeWaiver}.\n\nDue date: 2027-02-${day}` }),
      });
      assert.equal(res.status, 'fail', `trial=${trial} backticked waiver must fail ${hint}`);
      assert.equal(hasRule(res, 'ISS-DUE-001', 'error'), true, `trial=${trial} expected ISS-DUE-001 ${hint}`);
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), false, `trial=${trial} must not emit ISS-WAV-001 ${hint}`);
      continue;
    }

    if (category === 4) {
      // Valid real waiver paired with Due date: and generated Markdown noise MUST pass.
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded valid waiver trial',
        body: `${validTaskBody({ problem: `${noise}\n\nDue date: 2027-03-${day}` })}<!-- issue-lint-allow: ISS-DUE-001 reason="Accepted D65ce-055 gate trial ${trial}" -->\n`,
      });
      assert.equal(res.status, 'pass', `trial=${trial} valid waiver doc must pass: ${JSON.stringify(res.findings)} ${hint}`);
      continue;
    }

    // Category 5: dynamically assembled shorthand in inline code fails ISS-ANTI-003, while caveated Proposed RFC passes.
    if (nextRand() < 0.5) {
      const dynShorthand = pick([['M', randHex4(), '-', String(100 + trial)].join(''), ['Wave', ' ', String(1 + (trial % 9))].join('')]);
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded shorthand trial',
        body: validTaskBody({ problem: `${noise}\n\nInspect \`${dynShorthand}\` notes.` }),
      });
      assert.equal(res.status, 'fail', `trial=${trial} shorthand must fail ${hint}`);
      assert.equal(hasRule(res, 'ISS-ANTI-003', 'error'), true, `trial=${trial} expected ISS-ANTI-003: ${JSON.stringify(res.findings)} ${hint}`);
    } else {
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded caveated rfc trial',
        body: validTaskBody({ problem: `${noise}\n\nAudit \`RFC-0035\` (Proposed — audit before use) carefully.` }),
      });
      assert.equal(res.status, 'pass', `trial=${trial} caveated Proposed RFC must pass: ${JSON.stringify(res.findings)} ${hint}`);
    }
  }

  // ---- 256 KiB linear-time ReDoS bounds (TC-0041-02): JIT warmup + CPU time <= 50 ms + 64 KiB vs 256 KiB linear ratio + wall ceiling ----
  const descendingTicks64: string[] = [];
  for (let len = 365; len >= 24; len -= 1) descendingTicks64.push(`${'`'.repeat(len)}a`);
  const descendingPayload64 = descendingTicks64.join('');

  const descendingTicks: string[] = [];
  for (let len = 722; len >= 24; len -= 1) descendingTicks.push(`${'`'.repeat(len)}a`);
  const descendingPayload = descendingTicks.join('');
  assert.equal(descendingPayload.length, 261_426, `expected exact 261,426 B descending payload, got ${descendingPayload.length} ${hint}`);

  // Warm up V8 JIT and young-gen heap twice on a representative adversarial body before CPU/wall timing.
  const warmupBody = validTaskBody({
    problem: `## Session${' '.repeat(16_000)}x\n${'357-'.repeat(4_000)}\n${'`'.repeat(80)}a`,
    dod: `- [ ] ${'or record '.repeat(1_500)}done.`,
  });
  for (let w = 0; w < 2; w += 1) {
    mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: linear time warmup',
      body: warmupBody,
    });
  }

  const MIN_BATCH_CPU_MS = 64;
  const MAX_BATCH_WALL_MS = 200;
  const MAX_BATCH_ITERS = 32;

  const measureMedianLint = (body: string): { cpuMs: number; wallMs: number; iters: number; schemaVersion: number } => {
    const cpuSamples: number[] = [];
    const wallSamples: number[] = [];
    const iterSamples: number[] = [];
    let schemaVersion = 0;
    for (let sample = 0; sample < 3; sample += 1) {
      const cpuStart = process.cpuUsage();
      const wallStart = performance.now();
      let iters = 0;
      let wallMsTotal = 0;
      let cpuMsTotal = 0;
      // Batch consecutive calls inside one measurement window so coarse OS CPU clocks
      // (such as Windows 15.625 ms GetProcessTimes ticks) do not quantize fast linear calls
      // into 0 ms / 31 ms spikes, while exiting immediately if a single call hits >= 50 ms CPU or >= 250 ms wall.
      do {
        const res = mod.lintIssue({
          mode: 'create',
          root: REPO_ROOT,
          type: 'Task',
          milestone: 'v0.0',
          title: 'governance: linear time bound test',
          body,
        });
        schemaVersion = res.schemaVersion;
        iters += 1;
        wallMsTotal = performance.now() - wallStart;
        const cpuDelta = process.cpuUsage(cpuStart);
        cpuMsTotal = (cpuDelta.user + cpuDelta.system) / 1_000;
        if (iters === 1 && (cpuMsTotal >= 50 || wallMsTotal >= 250)) break;
      } while (iters < MAX_BATCH_ITERS && cpuMsTotal < MIN_BATCH_CPU_MS && wallMsTotal < MAX_BATCH_WALL_MS);
      cpuSamples.push(cpuMsTotal / iters);
      wallSamples.push(wallMsTotal / iters);
      iterSamples.push(iters);
    }
    cpuSamples.sort((a, b) => a - b);
    wallSamples.sort((a, b) => a - b);
    iterSamples.sort((a, b) => a - b);
    return { cpuMs: cpuSamples[1], wallMs: wallSamples[1], iters: iterSamples[1], schemaVersion };
  };

  const adversarialBodies: Array<[string, string, string]> = [
    [
      '256 KiB repeated-space Session heading 1',
      validTaskBody({ problem: `## Session${' '.repeat(65_000)}x` }),
      validTaskBody({ problem: `## Session${' '.repeat(260_000)}x` }),
    ],
    [
      '256 KiB repeated-space Session heading 2',
      validTaskBody({ problem: `## Session a${' '.repeat(65_000)}x` }),
      validTaskBody({ problem: `## Session a${' '.repeat(260_000)}x` }),
    ],
    ['256 KiB repeated 357- prefix', validTaskBody({ problem: '357-'.repeat(16_250) }), validTaskBody({ problem: '357-'.repeat(65_000) })],
    [
      '256 KiB repeated or record',
      validTaskBody({ dod: `- [ ] ${'or record '.repeat(6_250)}done.` }),
      validTaskBody({ dod: `- [ ] ${'or record '.repeat(25_000)}done.` }),
    ],
    ['261 KiB descending distinct unmatched backticks 722..24', validTaskBody({ problem: descendingPayload64 }), validTaskBody({ problem: descendingPayload })],
  ];
  for (const [label, body64, body256] of adversarialBodies) {
    const m64 = measureMedianLint(body64);
    const m256 = measureMedianLint(body256);

    assert.equal(m64.schemaVersion, 1, `${label} (64 KiB) ${hint}`);
    assert.equal(m256.schemaVersion, 1, `${label} (256 KiB) ${hint}`);
    assert.ok(
      m256.cpuMs <= 50,
      `expected ${label} (${body256.length} B) median CPU time <= 50 ms, took ${m256.cpuMs.toFixed(2)} ms (wall ${m256.wallMs.toFixed(1)} ms, ${m256.iters} iters/sample) ${hint}`,
    );
    const linearCeilingMs = Math.max(m64.cpuMs, 3) * 8;
    assert.ok(
      m256.cpuMs <= linearCeilingMs,
      `expected ${label} 256 KiB median CPU (${m256.cpuMs.toFixed(2)} ms, ${m256.iters} iters/sample) <= 8x 64 KiB median CPU (${m64.cpuMs.toFixed(2)} ms, ${m64.iters} iters/sample, ceiling ${linearCeilingMs.toFixed(2)} ms) ${hint}`,
    );
    assert.ok(
      m256.wallMs <= 250,
      `expected ${label} (${body256.length} B) median wall time <= 250 ms, took ${m256.wallMs.toFixed(1)} ms (cpu ${m256.cpuMs.toFixed(2)} ms, ${m256.iters} iters/sample) ${hint}`,
    );
  }
});

test('REQ-ISS-008: five advisory warnings ISS-W1 to ISS-W5 exit 0 by default, exit 1 under --strict, and preserve natural developer prose', async () => {
  const mod = await loadIssueLint();

  // ISS-W1: trailing Target v0.0. echo.
  const w1 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: warning w1 check',
    body: validTaskBody({ condensed: 'Condensed: Ship the offline issue linter cleanly. Target v0.0.' }),
  });
  assert.equal(w1.status, 'pass');
  assert.equal(hasRule(w1, 'ISS-W1', 'warning'), true);

  // ISS-W2: > 3,000 / > 5,000 chars, > 7 DoD items, Profile 3 non-rfc > 2,000 chars without ## Scope.
  const w2Large = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: warning w2 size and dod check',
    body: validTaskBody({
      problem: `${'Detailed problem description sentence for size measurement. '.repeat(90)}`,
      dod: Array.from({ length: 8 }, (_, i) => `- [ ] Observable deliverable item ${i + 1} verified by tests.`).join('\n'),
    }),
  });
  assert.equal(w2Large.status, 'pass');
  assert.equal(w2Large.exitCode, 0);
  assert.equal(hasRule(w2Large, 'ISS-W2', 'warning'), true);

  // Profile 3 non-rfc Task > 2,000 chars without ## Scope emits ISS-W2; Profile 4 Feature > 2,000 chars without ## Scope does NOT.
  const p3Mid = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: profile 3 medium task without scope',
    body: validTaskBody({
      problem: 'Medium problem description text without exceeding three thousand chars. '.repeat(32),
    }),
  });
  assert.equal(p3Mid.profile, 3);
  assert.equal(p3Mid.status, 'pass');
  assert.equal(hasRule(p3Mid, 'ISS-W2', 'warning'), true, 'Profile 3 non-rfc Task > 2000 chars without ## Scope must emit ISS-W2');

  const p4Mid = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Feature',
    milestone: 'v0.1',
    title: 'cli: profile 4 medium feature body',
    body: [
      'Condensed: Add a medium-length feature description without a Scope section.',
      '',
      '## Problem',
      '',
      'Medium problem description text without exceeding three thousand chars. '.repeat(32),
      '',
      '## Definition of done',
      '',
      '- [ ] Feature ships with unit tests.',
      '',
      'Agent-Session: ses_example0000000000000008',
    ].join('\n'),
  });
  assert.equal(p4Mid.profile, 4);
  assert.equal(hasRule(p4Mid, 'ISS-W2', 'warning'), false, `Profile 4 at ~2400 chars must not emit Profile 3 Scope ISS-W2: ${JSON.stringify(p4Mid.findings)}`);

  // ISS-W3: >= 5 consecutive numbered items in ## Problem and raw repo path line-number pins.
  const w3 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: warning w3 steps and line pins',
    body: validTaskBody({
      problem: [
        'Inspect tools/repo-check/src/issues-sync.ts:42 and docs/plans/425-github-issue-governance.md#L15:',
        '',
        '1. First step',
        '2. Second step',
        '3. Third step',
        '4. Fourth step',
        '5. Fifth step',
      ].join('\n'),
    }),
  });
  assert.equal(w3.status, 'pass');
  assert.equal(hasRule(w3, 'ISS-W3', 'warning'), true);

  // ISS-W4: dodForkPatterns in ## Definition of done.
  const w4 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: warning w4 dod forks',
    body: validTaskBody({
      dod: '- [ ] Implement check or record a deferred architecture decision.\n- [ ] TBD whether to split outputs.',
    }),
  });
  assert.equal(w4.status, 'pass');
  assert.equal(hasRule(w4, 'ISS-W4', 'warning'), true);

  // ISS-W5: title 91-100 chars and prose calendar deadline.
  const w5 = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: `governance: ${'a'.repeat(82)}`, // 94 chars
    body: validTaskBody({ problem: 'We plan to ship by 2027-03-01 after verification completes.' }),
  });
  assert.equal(w5.status, 'pass');
  assert.equal(hasRule(w5, 'ISS-W5', 'warning'), true);

  // Under --strict, any advisory warning exits 1 and names author, repair and retest.
  const w5Strict = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: `governance: ${'a'.repeat(82)}`,
    body: validTaskBody({ problem: 'We plan to ship by 2027-03-01 after verification completes.' }),
    strict: true,
  });
  assert.equal(w5Strict.status, 'fail');
  assert.equal(w5Strict.exitCode, 1);
  for (const w of w5Strict.findings) {
    assert.match(w.fix, /author/i);
    assert.match(w.retest, /npm run check:issue/);
  }

  // Natural developer prose with negative openings passes with zero findings.
  const naturalProse = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: natural developer prose check',
    body: validTaskBody({
      problem: 'Do not silently swallow malformed JSON. Never bypass bounded file reads when validating untrusted event payloads.',
    }),
  });
  assert.equal(naturalProse.status, 'pass');
  assert.deepEqual(naturalProse.findings, []);
});

test('REQ-ISS-009: native dependency graph enforcement, self-edges, contradictory edges and quarantined/superseded hold blockquote', async () => {
  const mod = await loadIssueLint();

  // Prose dependency lines rejected outside fences (allowed inside fences and Coordinates with: allowed).
  for (const line of ['Blocked by: #424', 'Blocks: #426', 'Depends on: #424', 'Parent: #400', 'Sub-issues: #430']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: reject prose dependency line',
      body: validTaskBody({ problem: `Need native graph.\n\n${line}` }),
    });
    assert.equal(res.status, 'fail', `expected ISS-DEP-001 for ${line}`);
    assert.equal(hasRule(res, 'ISS-DEP-001', 'error'), true);
  }

  const coordsOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: coordinates with and fenced example pass',
    body: validTaskBody({
      problem: 'Example syntax:\n```text\nBlocked by: #424\n```',
      specs: '- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-009`)\n- **Plan and coordination:** `Coordinates with: #424 — shared sync scripts`',
    }),
  });
  assert.equal(coordsOk.status, 'pass', JSON.stringify(coordsOk.findings));

  // CLI self-edges and contradictory --blocked-by X --blocking X pairs rejected.
  const selfEdge = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: 550,
    blockedBy: [550],
    body: validTaskBody(),
  });
  assert.equal(hasRule(selfEdge, 'ISS-DEP-001', 'error'), true);

  const contradictory = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: contradictory blocker pair',
    blockedBy: [424],
    blocking: [424],
    body: validTaskBody(),
  });
  assert.equal(hasRule(contradictory, 'ISS-DEP-001', 'error'), true);

  // Superseded hold passes with first block after Condensed: (blank line + optional backticks) and native --blocked-by.
  const holdOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['superseded'],
    blockedBy: [425],
    title: 'governance: superseded tracking hold',
    body: validTaskBody({
      afterCondensed: '> **Status: Superseded (`D2ffd-006`)** — Held open pending `#425`; closes once `#425` merges.',
    }),
  });
  assert.equal(holdOk.status, 'pass', JSON.stringify(holdOk.findings));

  // Missing hold blockquote fails ISS-SEC-002; missing native --blocked-by fails ISS-DEP-001.
  const holdMissingBanner = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['quarantined'],
    blockedBy: [424],
    title: 'governance: quarantined without banner',
    body: validTaskBody(),
  });
  assert.equal(hasRule(holdMissingBanner, 'ISS-SEC-002', 'error'), true);

  const holdMissingBlocker = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['quarantined'],
    title: 'governance: quarantined without native blocker',
    body: validTaskBody({
      afterCondensed: '> **Status: Quarantined (`D8326-023`)** — Held open pending `#424`; closes once audit finishes.',
    }),
  });
  assert.equal(hasRule(holdMissingBlocker, 'ISS-DEP-001', 'error'), true);
});

test('REQ-ISS-010: closed four-producer automated alert carve-out, singleton Harness evaluation status exemption and non-producer automated rejection', async () => {
  const mod = await loadIssueLint();

  // Producer 1a: harness-eval outcome alert (launchd maintainer login + requireAgentSession exempted).
  const p1Outcome = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['harness-eval'],
    title: 'Harness regression on Claude Code',
    requireAgentSession: true,
    body: 'Outcome: regression\nEvidence: eval run 42\nAction: Repair prompt regression.\nOwner: session commander\nDue date: 2027-01-05\n',
  });
  assert.equal(p1Outcome.profile, 5);
  assert.equal(p1Outcome.status, 'pass', JSON.stringify(p1Outcome.findings));

  // Producer 1b: exact singleton "Harness evaluation status" exempt from alert body fields & Due date:.
  const p1Singleton = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'viewsesh-bot[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['harness-eval'],
    title: 'Harness evaluation status',
    requireAgentSession: true,
    body: 'Automated status (REQ-HRN-241).\n',
  });
  assert.equal(p1Singleton.profile, 5);
  assert.equal(p1Singleton.status, 'pass', JSON.stringify(p1Singleton.findings));

  // Producer 1c: review summary variant passes; missing fields on regular Harness alert fail ISS-OPS-001.
  const p1Review = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['harness-eval'],
    title: 'Harness review for v0.1',
    body: 'Status issue: #147\nOpen outcome and gate issues: none\nSteps (Harness review):\n- Review scores\n',
  });
  assert.equal(p1Review.profile, 5);
  assert.equal(p1Review.status, 'pass', JSON.stringify(p1Review.findings));

  const p1Bad = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['harness-eval'],
    title: 'Harness regression missing fields',
    body: 'Outcome: regression\n',
  });
  assert.equal(p1Bad.profile, 5);
  assert.equal(hasRule(p1Bad, 'ISS-OPS-001', 'error'), true);

  // Producer 2: agent-gates review.ts alert.
  const p2Ok = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'Gate decision due: corpus-guard',
    body: '- **Count**: 12\n- **Since**: 2026-12-01\n- **Action**: Promote or retire gate.\n- **Owner**: session commander\n- **Due**: 2027-01-08\n',
  });
  assert.equal(p2Ok.profile, 5);
  assert.equal(p2Ok.status, 'pass', JSON.stringify(p2Ok.findings));

  // Producer 3: platforms.yml alert.
  const p3Ok = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'platforms: windows-2025 failed',
    body: 'Outcome: platform-failure\nEvidence: run 99\nAction: Fix Windows path handling.\nOwner: session commander\nDue date: 2027-01-06\n',
  });
  assert.equal(p3Ok.profile, 5);
  assert.equal(p3Ok.status, 'pass', JSON.stringify(p3Ok.findings));

  // Producer 4: weekly M4 alert requires zero due date.
  const p4Ok = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'Repository maintenance due',
    body: 'Audit-Date: 2026-12-29\nFindings-Count: 3\nAction: Resolve listed audit invariants.\nOwner: session commander\n',
  });
  assert.equal(p4Ok.profile, 5);
  assert.equal(p4Ok.status, 'pass', JSON.stringify(p4Ok.findings));

  const p4WithDue = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'Repository maintenance due',
    body: 'Audit-Date: 2026-12-29\nFindings-Count: 3\nAction: Resolve listed audit invariants.\nOwner: session commander\nDue date: 2027-01-05\n',
  });
  assert.equal(p4WithDue.profile, 5);
  assert.equal(hasRule(p4WithDue, 'ISS-OPS-001', 'error'), true);

  // Profile 5 still runs Step 2 ISS-ANTI-003.
  const p4Shorthand = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    authorAssociation: 'NONE',
    authorLogin: 'github-actions[bot]',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'Repository maintenance due',
    body: 'Audit-Date: 2026-12-29\nFindings-Count: 1\nAction: Check M0940-001 output.\nOwner: session commander\n',
  });
  assert.equal(hasRule(p4Shorthand, 'ISS-ANTI-003', 'error'), true);

  // Negative control: non-producer claiming --label automated is rejected.
  const fakeAutomated = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: 'governance: ordinary task pretending to be automated',
    body: validTaskBody(),
  });
  assert.notEqual(fakeAutomated.profile, 5);
  assert.equal(fakeAutomated.status, 'fail');
  assert.equal(hasRule(fakeAutomated, 'ISS-META-003', 'error'), true);
});

test('REQ-ISS-011 property: generated waivers, bounded file/stdin caps, typed JSON findings schema and sanitized Found/Fix/Retest diagnostics', async (t) => {
  const mod = await loadIssueLint();

  const DEFAULT_SEED = 0x425011;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);

  // Property check over generated waivers across waivable vs non-waivable rules and valid vs invalid reasons.
  const waivable = ['ISS-DUE-001', 'ISS-ANTI-004'] as const;
  const nonWaivable = ['ISS-P11-001', 'ISS-ANTI-001', 'ISS-DEP-001', 'ISS-SEC-001', 'ISS-UNKNOWN-999'] as const;
  const goodReasons = ['Accepted D65ce-055 security gate', 'Auditing Proposed RFC-0035 defects', 'Maintainer-approved release window'];
  const badReasons = ['', 'ok', 'TBD', 'TODO', 'none', 'N/A', '...'];

  for (const rule of waivable) {
    for (const reason of goodReasons) {
      const body =
        rule === 'ISS-DUE-001'
          ? `${validTaskBody({ problem: 'Approved deadline.\n\nDue date: 2027-01-15' })}<!-- issue-lint-allow: ${rule} reason="${reason}" -->\n`
          : `${validTaskBody({ problem: 'Compare RFC-0035 directly.' })}<!-- issue-lint-allow: ${rule} reason="${reason}" -->\n`;
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: valid waiver trial',
        body,
      });
      assert.equal(res.status, 'pass', `expected waiver for ${rule} (${reason}) to pass: ${JSON.stringify(res.findings)} ${hint}`);
    }
    for (const reason of badReasons) {
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: bad waiver reason trial',
        body: `${validTaskBody()}<!-- issue-lint-allow: ${rule} reason="${reason}" -->\n`,
      });
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), true, `expected ISS-WAV-001 for ${rule} reason=${JSON.stringify(reason)} ${hint}`);
    }
  }

  for (const rule of nonWaivable) {
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: non waivable rule rejection',
      body: `${validTaskBody()}<!-- issue-lint-allow: ${rule} reason="Valid length reason text" -->\n`,
    });
    assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), true, `expected ISS-WAV-001 rejecting ${rule} ${hint}`);
  }

  // Seeded waiver property sweep (>= 120 generated waiver lines across valid, short/placeholder, unknown/unwaivable, malformed syntax, inline-code, and fenced classes).
  const nextRand = createPrng(seed);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(nextRand() * arr.length)]!;
  const randAlpha = (len: number): string => {
    const chars = 'abcdefghjkmnpqrstuvwxyz';
    let out = '';
    for (let k = 0; k < len; k += 1) out += chars[Math.floor(nextRand() * chars.length)]!;
    return out;
  };

  for (let trial = 0; trial < 120; trial += 1) {
    const category = trial % 6;
    const rule = pick(waivable);
    const day = String(10 + (trial % 18)).padStart(2, '0');

    if (category === 0) {
      const reason = `Accepted D65ce-055 gate reason ${randAlpha(6)}-${trial}`;
      const problem = rule === 'ISS-DUE-001' ? `Approved gate.\n\nDue date: 2027-04-${day}` : 'Audit RFC-0035 directly under tracking.';
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded valid waiver',
        body: `${validTaskBody({ problem })}<!-- issue-lint-allow: ${rule} reason="${reason}" -->\n`,
      });
      assert.equal(res.status, 'pass', `trial=${trial} valid waiver (${rule}) must pass: ${JSON.stringify(res.findings)} ${hint}`);
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), false, `trial=${trial} ${hint}`);
      continue;
    }

    if (category === 1) {
      const badReason = nextRand() < 0.5 ? pick(badReasons) : randAlpha(1 + Math.floor(nextRand() * 4));
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded short or placeholder waiver',
        body: `${validTaskBody()}<!-- issue-lint-allow: ${rule} reason="${badReason}" -->\n`,
      });
      assert.equal(res.status, 'fail', `trial=${trial} bad reason ${JSON.stringify(badReason)} must fail ${hint}`);
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), true, `trial=${trial} expected ISS-WAV-001 for ${JSON.stringify(badReason)} ${hint}`);
      continue;
    }

    if (category === 2) {
      const rejectedRule = nextRand() < 0.6 ? pick(nonWaivable) : `ISS-CUSTOM-${100 + trial}`;
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded unwaivable or unknown rule',
        body: `${validTaskBody()}<!-- issue-lint-allow: ${rejectedRule} reason="Long enough reason ${trial}" -->\n`,
      });
      assert.equal(res.status, 'fail', `trial=${trial} rule ${rejectedRule} must fail ${hint}`);
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), true, `trial=${trial} expected ISS-WAV-001 for ${rejectedRule} ${hint}`);
      continue;
    }

    if (category === 3) {
      const malformedDirective = pick([
        `<!-- issue-lint-allow: ${rule} -->`,
        '<!-- issue-lint-allow: -->',
        `<!-- issue-lint-allow: ${rule} reason=unquoted_${trial} -->`,
        `<!-- issue-lint-allow: ${rule} reason="unclosed comment ${trial}"`,
      ]);
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded malformed waiver syntax',
        body: `${validTaskBody()}${malformedDirective}\n`,
      });
      assert.equal(res.status, 'fail', `trial=${trial} malformed directive must fail: ${malformedDirective} ${hint}`);
      assert.equal(
        hasRule(res, 'ISS-WAV-001', 'error') || hasRule(res, 'ISS-SYN-001', 'error'),
        true,
        `trial=${trial} expected ISS-WAV-001 or ISS-SYN-001 for ${malformedDirective}: ${JSON.stringify(res.findings)} ${hint}`,
      );
      continue;
    }

    if (category === 4) {
      // Inline-code-wrapped waiver must stay inert and never waive a real violation.
      const res = mod.lintIssue({
        mode: 'create',
        root: REPO_ROOT,
        type: 'Task',
        milestone: 'v0.0',
        title: 'governance: seeded code-wrapped waiver inert',
        body: validTaskBody({
          problem: `Example \`<!-- issue-lint-allow: ISS-DUE-001 reason="Inert waiver ${trial}" -->\` text.\n\nDue date: 2027-05-${day}`,
        }),
      });
      assert.equal(res.status, 'fail', `trial=${trial} code-wrapped waiver must not waive Due date ${hint}`);
      assert.equal(hasRule(res, 'ISS-DUE-001', 'error'), true, `trial=${trial} expected ISS-DUE-001 ${hint}`);
      assert.equal(hasRule(res, 'ISS-WAV-001', 'error'), false, `trial=${trial} code-wrapped waiver must not trigger ISS-WAV-001 ${hint}`);
      continue;
    }

    // Category 5: fenced example waiver inside clean body stays inert and passes cleanly.
    const res = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: seeded fenced waiver example',
      body: validTaskBody({
        problem: `Example syntax:\n\n\`\`\`markdown\n<!-- issue-lint-allow: ISS-P11-001 reason="x" -->\n\`\`\``,
      }),
    });
    assert.equal(res.status, 'pass', `trial=${trial} fenced waiver example must stay inert: ${JSON.stringify(res.findings)} ${hint}`);
  }

  // Bounded file/stdin readers: cap + 1, symlink, Windows reserved device, invalid UTF-8 exit 2.
  const tmp = makeTempDir(t);
  const okFile = path.join(tmp, 'ok.md');
  fs.writeFileSync(okFile, validTaskBody(), 'utf8');
  const overBody = path.join(tmp, 'over-body.md');
  fs.writeFileSync(overBody, 'a'.repeat(262_145), 'utf8');
  const overEvent = path.join(tmp, 'over-event.json');
  fs.writeFileSync(overEvent, ' '.repeat(2_097_153), 'utf8');
  const linkBody = path.join(tmp, 'link.md');
  fs.symlinkSync(okFile, linkBody);
  const badUtf8 = path.join(tmp, 'bad-utf8.md');
  fs.writeFileSync(badUtf8, Buffer.from([0x61, 0xff, 0xfe]));

  for (const args of [
    ['--mode', 'create', '--body-file', overBody, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: oversized'],
    ['--mode', 'edit', '--body-file', okFile, '--prior-body-file', overBody, '--issue-number', '100'],
    ['--mode', 'actions', '--event-file', overEvent],
    ['--mode', 'create', '--body-file', linkBody, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: symlink'],
    ['--mode', 'create', '--body-file', 'CON.md', '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: device'],
    ['--mode', 'create', '--body-file', badUtf8, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: utf8'],
  ]) {
    const io = captureIo();
    const code = await mod.runCli([...args, '--root', REPO_ROOT], { io: io.io });
    assert.equal(code, 2, `expected exit 2 for ${JSON.stringify(args)}, got ${code}: ${io.err()}`);
  }

  // --body-file - bounded stdin reader: valid passes, > 262,144 B exits 2.
  const stdinOkIo = captureIo();
  const stdinOkCode = await mod.runCli(
    ['--mode', 'create', '--body-file', '-', '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: stdin check', '--root', REPO_ROOT, '--json'],
    { io: stdinOkIo.io, stdin: Readable.from([Buffer.from(validTaskBody(), 'utf8')]) },
  );
  assert.equal(stdinOkCode, 0, stdinOkIo.err());
  const stdinJson = JSON.parse(stdinOkIo.out()) as { schemaVersion: number; status: string; findings: IssueLintFinding[] };
  assert.equal(stdinJson.schemaVersion, 1);
  assert.equal(stdinJson.status, 'pass');
  assert.deepEqual(stdinJson.findings, []);

  const stdinOverIo = captureIo();
  const stdinOverCode = await mod.runCli(
    ['--mode', 'create', '--body-file', '-', '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: stdin cap', '--root', REPO_ROOT],
    { io: stdinOverIo.io, stdin: Readable.from([Buffer.alloc(262_145, 0x61)]) },
  );
  assert.equal(stdinOverCode, 2);

  // Typed --json finding keys and human Found:/Fix:/Retest: format.
  const failFile = path.join(tmp, 'fail.md');
  fs.writeFileSync(failFile, validTaskBody({ problem: 'Due date: 2027-01-10' }), 'utf8');
  const jsonFailIo = captureIo();
  const jsonFailCode = await mod.runCli(
    ['--mode', 'create', '--body-file', failFile, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: json fail', '--root', REPO_ROOT, '--json'],
    { io: jsonFailIo.io },
  );
  assert.equal(jsonFailCode, 1);
  const failJson = JSON.parse(jsonFailIo.out()) as { schemaVersion: number; status: string; findings: Array<Record<string, unknown>> };
  assert.equal(failJson.schemaVersion, 1);
  assert.equal(failJson.status, 'fail');
  assert.ok(failJson.findings.length >= 1);
  const allowedKeys = new Set(['ruleId', 'severity', 'line', 'found', 'fix', 'retest', 'issueNumber']);
  for (const f of failJson.findings) {
    for (const k of Object.keys(f)) assert.equal(allowedKeys.has(k), true, `unexpected JSON finding key ${k}`);
    assert.equal(typeof f.ruleId, 'string');
    assert.ok(f.severity === 'error' || f.severity === 'warning');
    assert.ok(f.line === null || typeof f.line === 'number');
    assert.equal(typeof f.found, 'string');
    assert.equal(typeof f.fix, 'string');
    assert.equal(typeof f.retest, 'string');
  }

  const humanFailIo = captureIo();
  const humanFailCode = await mod.runCli(
    ['--mode', 'create', '--body-file', failFile, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: human fail', '--root', REPO_ROOT],
    { io: humanFailIo.io },
  );
  assert.equal(humanFailCode, 1);
  assert.match(humanFailIo.err(), /Found:/);
  assert.match(humanFailIo.err(), /Fix:/);
  assert.match(humanFailIo.err(), /Retest:/);
  assert.match(humanFailIo.err(), /npm run check:issue/);
});

test('REQ-ISS-011 environment: real Node CLI execution of check:issue and audit:issues, package.json scripts, REF-0041-05 cutover pin 442, exit codes 0/1/2/3 and ci:issue-lint parity', async (t) => {
  const mod = await loadIssueLint();

  // Verify package.json wiring and REF-0041-05 issueSchemaCutover pin 464.
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.['check:issue'], 'node tools/repo-check/src/issue-lint.ts');
  assert.equal(pkg.scripts?.['audit:issues'], 'node tools/repo-check/src/audit-issues.ts');
  assert.equal(pkg.scripts?.['ci:issue-lint'], 'node tools/repo-check/src/issue-ci.ts --lint');
  assert.equal(pkg.scripts?.['ci:issue-comment'], 'node tools/repo-check/src/issue-ci.ts --comment');
  assert.match(pkg.scripts?.check ?? '', /npm run audit:issues(\s|$)/);

  const loadedSchemas = mod.loadIssueGovernanceSchemas(REPO_ROOT);
  assert.equal(loadedSchemas.ref004105.issueSchemaCutover, 464, 'REF-0041-05 issueSchemaCutover must be pinned to 464');

  const tmp = makeTempDir(t);
  const passBody = path.join(tmp, 'pass.md');
  const failBody = path.join(tmp, 'fail.md');
  fs.writeFileSync(passBody, validTaskBody(), 'utf8');
  fs.writeFileSync(failBody, validTaskBody({ problem: 'Blocked by: #424' }), 'utf8');

  // Exit 0 via real Node subprocess (--body-file and --body-file - stdin).
  const okSub = spawnSync(
    process.execPath,
    [LINT_MOD_PATH, '--mode', 'create', '--body-file', passBody, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: real cli pass', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(okSub.status, 0, `expected exit 0: ${okSub.stderr}`);
  assert.equal((JSON.parse(okSub.stdout) as { status: string }).status, 'pass');

  const stdinSub = spawnSync(
    process.execPath,
    [LINT_MOD_PATH, '--mode', 'create', '--body-file', '-', '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: real stdin pass', '--json'],
    { cwd: REPO_ROOT, input: validTaskBody(), encoding: 'utf8' },
  );
  assert.equal(stdinSub.status, 0, `expected stdin exit 0: ${stdinSub.stderr}`);

  // Exit 1 via real Node subprocess.
  const failSub = spawnSync(
    process.execPath,
    [LINT_MOD_PATH, '--mode', 'create', '--body-file', failBody, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: real cli fail', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(failSub.status, 1);
  assert.equal((JSON.parse(failSub.stdout) as { status: string }).status, 'fail');

  // Exit 2 via real Node subprocess (unknown flag).
  const usageSub = spawnSync(process.execPath, [LINT_MOD_PATH, '--bogus-flag'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(usageSub.status, 2);

  // Exit 3 via real Node subprocess (unreadable/malformed REF-0041-05 schema in temp root).
  const brokenRoot = makeTempDir(t, 'viewsesh-broken-ref-');
  const brokenRefPath = path.join(brokenRoot, ...REF_REL.split('/'));
  fs.mkdirSync(path.dirname(brokenRefPath), { recursive: true });
  fs.writeFileSync(brokenRefPath, '# Broken\n\n## REF-0041-05\n\n```json\n{ bad json\n```\n', 'utf8');
  const err3Sub = spawnSync(
    process.execPath,
    [
      LINT_MOD_PATH,
      '--mode',
      'create',
      '--body-file',
      passBody,
      '--type',
      'Task',
      '--milestone',
      'v0.0',
      '--title',
      'governance: broken schema',
      '--root',
      brokenRoot,
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.equal(err3Sub.status, 3, `expected exit 3 on corrupt schema: ${err3Sub.stderr}`);
  assert.match(err3Sub.stderr, /tools\/repo-check/);

  // Parity between check:issue --mode actions and ci:issue-lint on identical event payload.
  const evPath = path.join(tmp, 'parity-event.json');
  const ghOutPath = path.join(tmp, 'github-output.txt');
  fs.writeFileSync(
    evPath,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 600,
        title: 'governance: parity check event',
        body: validTaskBody({ problem: 'Blocked by: #424\n\nDue date: 2027-01-10' }),
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [],
      },
    }),
    'utf8',
  );
  const directRun = spawnSync(process.execPath, [LINT_MOD_PATH, '--mode', 'actions', '--event-file', evPath, '--json'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  const ciRun = spawnSync(process.execPath, [CI_MOD_PATH, '--lint'], {
    cwd: REPO_ROOT,
    env: { ...process.env, GITHUB_EVENT_PATH: evPath, GITHUB_OUTPUT: ghOutPath },
    encoding: 'utf8',
  });
  assert.equal(directRun.status, 1);
  assert.equal(ciRun.status, 1);
  const directParsed = JSON.parse(directRun.stdout) as { findings: Array<{ ruleId: string; severity: string; line: number | null }> };
  const ghOutRaw = fs.readFileSync(ghOutPath, 'utf8');
  const resultLine = ghOutRaw.split('\n').find((l) => l.startsWith('result_json='));
  assert.ok(resultLine !== undefined, 'ci:issue-lint must emit result_json');
  const ciParsed = JSON.parse(resultLine.slice('result_json='.length)) as { findings: Array<{ ruleId: string; severity: string; line: number | null }> };
  assert.deepEqual(
    ciParsed.findings.map((f) => [f.ruleId, f.severity, f.line]),
    directParsed.findings.map((f) => [f.ruleId, f.severity, f.line]),
    'check:issue and ci:issue-lint must emit identical finding tuples',
  );

  // Offline audit:issues runs cleanly as a real Node CLI subprocess.
  const auditSub = spawnSync(process.execPath, [AUDIT_MOD_PATH], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(auditSub.status, 0, `offline audit:issues failed: ${auditSub.stdout}\n${auditSub.stderr}`);
});

test('REQ-ISS-013: ISSUE_SCHEMA_CUTOVER legacy diff ratchet, unconditional Step 1 P11, checkbox-only Step 2 exemption, edit-title/metadata-only guards and offline legacy warnings', async () => {
  const mod = await loadIssueLint();

  const legacyBodyBefore = 'Legacy issue text without Condensed prefix or standard headings.\n\n- [ ] Legacy task step one.\n- [ ] Legacy task step two.\n';
  const legacyBodyTypoFix =
    'Legacy issue text without Condensed prefix or standard headings (typo fixed).\n\n- [ ] Legacy task step one.\n- [ ] Legacy task step two.\n';

  // Issue > cutover gets full enforcement; issue <= cutover gets legacy diff ratchet.
  const cutover = mod.loadIssueGovernanceSchemas(REPO_ROOT).ref004105.issueSchemaCutover as number;
  assert.equal(typeof cutover, 'number');
  const postCutover = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: cutover + 1,
    body: legacyBodyTypoFix,
    priorBody: legacyBodyBefore,
  });
  assert.equal(postCutover.status, 'fail');
  assert.equal(hasRule(postCutover, 'ISS-CND-001', 'error'), true);

  const legacyCleanEdit = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: cutover,
    body: legacyBodyTypoFix,
    priorBody: legacyBodyBefore,
  });
  assert.equal(legacyCleanEdit.status, 'pass', `legacy edit without increasing violation counts must pass: ${JSON.stringify(legacyCleanEdit.findings)}`);

  // Unconditional Step 1 ISS-P11-001: secret-A -> secret-B swap (count 1 -> 1) STILL HARD-FAILS!
  const secretA = ['gh' + 'p_', 'aaaaaaaaaaaaaaaaaaaaaaaaaa'].join('');
  const secretB = ['gh' + 'p_', 'bbbbbbbbbbbbbbbbbbbbbbbbbb'].join('');
  const legacySecretSwap = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: 200,
    body: `${legacyBodyBefore}\n${secretB}\n`,
    priorBody: `${legacyBodyBefore}\n${secretA}\n`,
  });
  assert.equal(legacySecretSwap.status, 'fail', 'P11 leak swap 1->1 must NEVER be diff-ratcheted');
  assert.equal(hasRule(legacySecretSwap, 'ISS-P11-001', 'error'), true);

  // Checkbox-only toggle on clean legacy body exempts Step 2; checkbox-only toggle on leaky legacy body still fails P11!
  const legacyCheckboxPass = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    title: 'legacy title without area prefix',
    issueNumber: 200,
    action: 'edited',
    body: legacyBodyBefore.replace('- [ ] Legacy task step one.', '- [x] Legacy task step one.'),
    changesBodyFrom: legacyBodyBefore,
  });
  assert.equal(legacyCheckboxPass.status, 'pass', JSON.stringify(legacyCheckboxPass.findings));

  const legacyCheckboxLeak = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    title: 'legacy title',
    issueNumber: 200,
    action: 'edited',
    body: `${legacyBodyBefore.replace('- [ ] Legacy task step one.', '- [x] Legacy task step one.')}\n${secretA}\n`,
    changesBodyFrom: `${legacyBodyBefore}\n${secretA}\n`,
  });
  assert.equal(legacyCheckboxLeak.status, 'fail', 'checkbox toggle must NEVER exempt Step 1 P11');
  assert.equal(hasRule(legacyCheckboxLeak, 'ISS-P11-001', 'error'), true);

  // Metadata-only or title-only webhook (changesBodyFrom === undefined) does NOT treat prior body as empty.
  const metaOnlyLegacy = mod.lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorAssociation: 'OWNER',
    authorLogin: 'nobul-jose',
    type: 'Task',
    milestone: 'v0.0',
    title: 'legacy title without area prefix',
    issueNumber: 200,
    action: 'labeled',
    labels: ['structural'],
    body: legacyBodyBefore,
  });
  assert.equal(metaOnlyLegacy.status, 'pass', `labeled event on legacy issue must not treat prior body as empty: ${JSON.stringify(metaOnlyLegacy.findings)}`);

  // Adding --label rfi, --remove-milestone, or --remove-type on legacy issue hard-fails.
  for (const bad of [{ labels: ['rfi'] }, { removeMilestone: true }, { removeType: true }] as const) {
    const res = mod.lintIssue({
      mode: 'edit',
      root: REPO_ROOT,
      issueNumber: 200,
      ...bad,
    });
    assert.equal(res.status, 'fail', `unwaivable metadata ban must fail on legacy issue: ${JSON.stringify(bad)}`);
  }

  // Substantive legacy edit increasing Step 2 rule count (D65ce-048 footer, ISS-UPD-001 heading) hard-fails.
  const ratchetFail = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: 200,
    priorBody: legacyBodyBefore,
    body: `${legacyBodyBefore}\n## Session 1a2b update\n\nNo due date (D65ce-048).\n`,
  });
  assert.equal(ratchetFail.status, 'fail');
  assert.equal(hasRule(ratchetFail, 'ISS-ANTI-001', 'error'), true);
  assert.equal(hasRule(ratchetFail, 'ISS-UPD-001', 'error'), true);

  // Offline --mode edit without --prior-body-file on legacy issue: missing Task H2s are advisory warnings; adding Due date/Blocked by/rfi hard-fails.
  const offlineLegacyWarn = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: 200,
    body: legacyBodyBefore,
  });
  assert.equal(
    offlineLegacyWarn.status,
    'pass',
    `missing Task H2s on offline legacy edit should warn, not fail: ${JSON.stringify(offlineLegacyWarn.findings)}`,
  );
  assert.ok(
    offlineLegacyWarn.findings.some((f) => f.severity === 'warning' && /author/i.test(f.fix) && /npm run check:issue/.test(f.retest)),
    `expected advisory legacy edit warning with owner and retest: ${JSON.stringify(offlineLegacyWarn.findings)}`,
  );

  const offlineLegacyBan = mod.lintIssue({
    mode: 'edit',
    root: REPO_ROOT,
    issueNumber: 200,
    body: `${legacyBodyBefore}\nBlocked by: #424\nDue date: 2027-01-10\n`,
  });
  assert.equal(offlineLegacyBan.status, 'fail');
  assert.equal(hasRule(offlineLegacyBan, 'ISS-DEP-001', 'error'), true);
  assert.equal(hasRule(offlineLegacyBan, 'ISS-DUE-001', 'error'), true);
});

test('REQ-ISS-005: Condensed paragraph counts code-only sentences and escaped backticks accurately without masking inline code spans to empty whitespace', async () => {
  const mod = await loadIssueLint();

  // Code-only single sentence (>= 15 chars) must count as 1 sentence and pass.
  const codeOnlyOk = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: code-only condensed sentence',
    body: validTaskBody({ condensed: 'Condensed: `REQ-ISS-005-identifier`.' }),
  });
  assert.equal(codeOnlyOk.status, 'pass', `code-only Condensed sentence must pass (1 sentence): ${JSON.stringify(codeOnlyOk.findings)}`);

  // Four sentences where three consist solely of inline code spans must count 4 sentences and fail ISS-CND-001.
  const fourCodeSentences = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: four code-only sentences in condensed',
    body: validTaskBody({ condensed: 'Condensed: Fix bug. `a`. `b`. `c`.' }),
  });
  assert.equal(fourCodeSentences.status, 'fail', '4 sentences including code-only sentences must fail ISS-CND-001');
  assert.equal(hasRule(fourCodeSentences, 'ISS-CND-001', 'error'), true);

  // Dots inside matched inline code spans do not inflate sentence count.
  const dotsInsideCode = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: dots inside inline code span',
    body: validTaskBody({ condensed: 'Condensed: Check `foo.bar` and `a. b.` cleanly.' }),
  });
  assert.equal(dotsInsideCode.status, 'pass', `dots inside matched inline code spans must remain 1 sentence: ${JSON.stringify(dotsInsideCode.findings)}`);

  // Escaped backticks outside code spans still preserve literal sentence punctuation (CommonMark §2.4).
  const escapedTwo = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: escaped backticks in condensed',
    body: validTaskBody({ condensed: 'Condensed: Escaped \\`a. b.\\` counts cleanly.' }),
  });
  assert.equal(escapedTwo.status, 'pass', `escaped backticks with 2 sentences must pass: ${JSON.stringify(escapedTwo.findings)}`);

  const escapedFour = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: escaped backticks exceeding 3 sentences',
    body: validTaskBody({ condensed: 'Condensed: First. Escaped \\`a. b. c.\\` fails limit.' }),
  });
  assert.equal(escapedFour.status, 'fail', 'escaped backticks with 4 literal sentences must fail ISS-CND-001');
  assert.equal(hasRule(escapedFour, 'ISS-CND-001', 'error'), true);
});

test('REQ-ISS-007: loadRfcStatusMap emits sanitized REQ-HRN-071 stderrNotices on malformed rfc-index.json, skipped entries, and missing RFC indexes across cached calls', async (t) => {
  const mod = await loadIssueLint();

  const makeFixtureRoot = (opts: { rfcIndex?: string; includeReadme: boolean }): string => {
    const dir = makeTempDir(t, 'viewsesh-rfc-status-');
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), path.join(dir, ...REF_REL.split('/')));
    fs.copyFileSync(path.join(REPO_ROOT, '.github', 'settings.json'), path.join(dir, '.github', 'settings.json'));
    if (opts.includeReadme) {
      fs.mkdirSync(path.join(dir, 'rfcs'), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, 'rfcs', 'README.md'), path.join(dir, 'rfcs', 'README.md'));
    }
    if (opts.rfcIndex !== undefined) {
      fs.writeFileSync(path.join(dir, 'docs', 'engineering', 'rfc-index.json'), opts.rfcIndex, 'utf8');
    }
    return dir;
  };

  // Case 1: Malformed docs/engineering/rfc-index.json falls back to rfcs/README.md and emits notice on BOTH initial and cached calls.
  const corruptRoot = makeFixtureRoot({ rfcIndex: '{ invalid json', includeReadme: true });
  for (const runLabel of ['initial', 'cached']) {
    const res = mod.lintIssue({
      mode: 'create',
      root: corruptRoot,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: corrupt rfc-index fallback notice',
      body: validTaskBody({ problem: 'Follow RFC-0035 directly.' }),
    });
    assert.equal(hasRule(res, 'ISS-ANTI-004', 'error'), true, `${runLabel}: fallback to rfcs/README.md must still flag Proposed RFC-0035`);
    assert.ok(
      res.stderrNotices.some((n) => /rfc-index\.json/i.test(n) && /repo-check maintainer/i.test(n) && /npm run check:issue/.test(n)),
      `${runLabel}: expected REQ-HRN-071 stderrNotice for corrupt rfc-index.json; got ${JSON.stringify(res.stderrNotices)}`,
    );
  }

  // Case 2: Skipped malformed entries inside docs/engineering/rfc-index.json emit a count notice while keeping valid entries.
  const partialRoot = makeFixtureRoot({
    rfcIndex: JSON.stringify({
      rfcs: [{ rfc: '0035', status: 'Proposed' }, null, { rfc: 'bad', status: 123 }],
    }),
    includeReadme: true,
  });
  const partialRes = mod.lintIssue({
    mode: 'create',
    root: partialRoot,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: skipped malformed rfc-index entries notice',
    body: validTaskBody({ problem: 'Follow RFC-0035 directly.' }),
  });
  assert.equal(hasRule(partialRes, 'ISS-ANTI-004', 'error'), true, 'valid RFC-0035 entry must still trigger ISS-ANTI-004');
  assert.ok(
    partialRes.stderrNotices.some(
      (n) => /rfc-index\.json/i.test(n) && /2\b/.test(n) && /malformed|skipped/i.test(n) && /repo-check maintainer/i.test(n) && /npm run check:issue/.test(n),
    ),
    `expected REQ-HRN-071 stderrNotice reporting 2 skipped malformed entries; got ${JSON.stringify(partialRes.stderrNotices)}`,
  );

  // Case 3: Neither docs/engineering/rfc-index.json nor rfcs/README.md exists -> emits sanitized stderrNotice.
  const missingRoot = makeFixtureRoot({ includeReadme: false });
  const missingRes = mod.lintIssue({
    mode: 'create',
    root: missingRoot,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: missing rfc status index notice',
    body: validTaskBody(),
  });
  assert.ok(
    missingRes.stderrNotices.some((n) => /rfcs\/README\.md|rfc-index\.json/i.test(n) && /repo-check maintainer/i.test(n) && /npm run check:issue/.test(n)),
    `expected REQ-HRN-071 stderrNotice when both RFC indexes are missing; got ${JSON.stringify(missingRes.stderrNotices)}`,
  );
});

test('REQ-ISS-011: loadIssueGovernanceSchemas and CLI fail closed on malformed .github/settings.json label entries', async (t) => {
  const mod = await loadIssueLint();

  const tmp = makeTempDir(t, 'viewsesh-iss-011-settings-');
  const okBodyFile = path.join(tmp, 'ok.md');
  fs.writeFileSync(okBodyFile, validTaskBody(), 'utf8');

  const makeSettingsRoot = (labels: unknown[]): string => {
    const dir = makeTempDir(t, 'viewsesh-settings-root-');
    fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'rfcs'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'rfcs'), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), path.join(dir, ...REF_REL.split('/')));
    fs.copyFileSync(path.join(REPO_ROOT, 'rfcs', 'README.md'), path.join(dir, 'rfcs', 'README.md'));
    fs.writeFileSync(path.join(dir, '.github', 'settings.json'), JSON.stringify({ labels }), 'utf8');
    return dir;
  };

  // Malformed .github/settings.json label entries MUST fail closed (throw + CLI exit 3).
  const malformedSettingsCases: Array<[string, unknown[]]> = [
    ['null label entry', [{ name: 'rfc' }, null]],
    ['bare string label entry', [{ name: 'rfc' }, 'structural']],
    ['empty name string', [{ name: 'rfc' }, { name: '' }]],
    ['object missing name field', [{ name: 'rfc' }, { description: 'missing name' }]],
  ];
  for (const [label, labelsArr] of malformedSettingsCases) {
    const badRoot = makeSettingsRoot(labelsArr);
    assert.throws(() => mod.loadIssueGovernanceSchemas(badRoot), /settings\.json|label/i, `loadIssueGovernanceSchemas must fail closed on ${label}`);
    assert.throws(
      () =>
        mod.lintIssue({
          mode: 'create',
          root: badRoot,
          type: 'Task',
          milestone: 'v0.0',
          title: 'governance: malformed settings label test',
          body: validTaskBody(),
        }),
      /settings\.json|label/i,
      `lintIssue must fail closed on ${label}`,
    );
    const io = captureIo();
    const code = await mod.runCli(
      ['--mode', 'create', '--body-file', okBodyFile, '--type', 'Task', '--milestone', 'v0.0', '--title', 'governance: bad settings cli', '--root', badRoot],
      { io: io.io },
    );
    assert.equal(code, 3, `CLI must exit 3 on ${label}; stderr=${io.err()}`);
    assert.match(io.err(), /repo-check maintainer/i, `CLI exit 3 must name owner for ${label}`);
    assert.match(io.err(), /settings\.json|label/i, `CLI exit 3 must reference settings.json or label for ${label}`);
    assert.match(io.err(), /npm run check/, `CLI exit 3 must include retest for ${label}`);
  }

  // Paired positive control: valid .github/settings.json passes cleanly.
  const goodSettingsRoot = makeSettingsRoot([{ name: 'rfc' }, { name: 'structural' }]);
  const goodSchemas = mod.loadIssueGovernanceSchemas(goodSettingsRoot);
  assert.deepEqual(goodSchemas.managedLabels, ['rfc', 'structural']);
  const goodSettingsIo = captureIo();
  const goodSettingsCode = await mod.runCli(
    [
      '--mode',
      'create',
      '--body-file',
      okBodyFile,
      '--type',
      'Task',
      '--milestone',
      'v0.0',
      '--title',
      'governance: clean settings cli',
      '--root',
      goodSettingsRoot,
    ],
    { io: goodSettingsIo.io },
  );
  assert.equal(goodSettingsCode, 0, goodSettingsIo.err());
  assert.equal(goodSettingsIo.err(), '');
});

test('REQ-ISS-011: actions webhook mode reports malformed issue.labels entries via sanitized REQ-HRN-071 stderrNotices while retaining valid labels', async (t) => {
  const mod = await loadIssueLint();
  const tmp = makeTempDir(t, 'viewsesh-iss-011-actions-');

  // Actions webhook payload with malformed issue.labels emits sanitized REQ-HRN-071 stderrNotices while preserving valid labels.
  const plantedSecret = ['gh' + 'p_', '9876543210fedcba9876543210'].join('');
  const malformedEventPath = path.join(tmp, 'malformed-labels-event.json');
  fs.writeFileSync(
    malformedEventPath,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 620,
        title: 'governance: webhook malformed labels test',
        body: validTaskBody(),
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [{ name: 'structural' }, null, 123, {}, { name: '' }, '', { name: '', rawSecret: plantedSecret }],
      },
    }),
    'utf8',
  );

  const parsedBad = mod.parseActionsEventFile(malformedEventPath, REPO_ROOT);
  assert.equal(parsedBad.ok, true, 'event file with malformed label entries must still parse');
  if (parsedBad.ok) {
    const lintRes = mod.lintIssue(parsedBad.event.input);
    assert.equal(lintRes.status, 'pass', `valid body + valid structural label must still pass: ${JSON.stringify(lintRes.findings)}`);
    assert.ok(
      lintRes.stderrNotices.some(
        (n) =>
          /REQ-HRN-071/.test(n) &&
          /\b6\b/.test(n) &&
          /malformed|skipped/i.test(n) &&
          /label/i.test(n) &&
          /repo-check maintainer/i.test(n) &&
          /npm run check:issue/.test(n),
      ),
      `expected REQ-HRN-071 stderrNotice naming 6 skipped malformed labels; got ${JSON.stringify(lintRes.stderrNotices)}`,
    );
    assert.equal(lintRes.stderrNotices.join('\n').includes(plantedSecret), false, 'zero-echo: stderrNotices must never leak planted secret');
  }

  const cliBadIo = captureIo();
  const cliBadCode = await mod.runCli(['--mode', 'actions', '--event-file', malformedEventPath, '--root', REPO_ROOT, '--json'], { io: cliBadIo.io });
  assert.equal(cliBadCode, 0, `actions CLI must still pass valid Task body: ${cliBadIo.out()}\n${cliBadIo.err()}`);
  assert.match(cliBadIo.err(), /REQ-HRN-071/);
  assert.match(cliBadIo.err(), /\b6\b/);
  assert.match(cliBadIo.err(), /label/i);
  assert.match(cliBadIo.err(), /repo-check maintainer/i);
  assert.equal(cliBadIo.err().includes(plantedSecret), false, 'CLI stderr must never echo planted secret');

  // Valid label ('rfc') alongside malformed entries is still retained and enforces ## Scope (ISS-SEC-002) while reporting 2 skipped labels.
  const rfcMixedEventPath = path.join(tmp, 'rfc-mixed-labels-event.json');
  fs.writeFileSync(
    rfcMixedEventPath,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 621,
        title: 'governance: webhook rfc mixed labels test',
        body: validTaskBody(),
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [{ name: 'rfc' }, null, 42],
      },
    }),
    'utf8',
  );
  const cliMixedIo = captureIo();
  const cliMixedCode = await mod.runCli(['--mode', 'actions', '--event-file', rfcMixedEventPath, '--root', REPO_ROOT, '--json'], { io: cliMixedIo.io });
  assert.equal(cliMixedCode, 1, 'retained rfc label without ## Scope must fail ISS-SEC-002');
  const mixedJson = JSON.parse(cliMixedIo.out()) as { findings: IssueLintFinding[] };
  assert.equal(
    mixedJson.findings.some((f) => f.ruleId === 'ISS-SEC-002' && f.severity === 'error'),
    true,
    `expected ISS-SEC-002 from retained rfc label: ${JSON.stringify(mixedJson.findings)}`,
  );
  assert.match(cliMixedIo.err(), /REQ-HRN-071/);
  assert.match(cliMixedIo.err(), /\b2\b/);

  // Negative control: non-array issue.labels value (object or string) emits sanitized REQ-HRN-071 stderrNotice with zero echo.
  for (const [caseLabel, nonArrayLabels] of [
    ['object issue.labels', { unexpected: plantedSecret }],
    ['string issue.labels', `structural-${plantedSecret}`],
  ] as const) {
    const nonArrEventPath = path.join(tmp, `non-array-labels-${caseLabel.replace(/\s+/g, '-')}.json`);
    fs.writeFileSync(
      nonArrEventPath,
      JSON.stringify({
        action: 'opened',
        sender: { login: 'nobul-jose' },
        issue: {
          number: 623,
          title: 'governance: webhook non-array labels test',
          body: validTaskBody(),
          author_association: 'OWNER',
          user: { login: 'nobul-jose' },
          type: { name: 'Task' },
          milestone: { title: 'v0.0', due_on: null },
          labels: nonArrayLabels,
        },
      }),
      'utf8',
    );
    const parsedNonArr = mod.parseActionsEventFile(nonArrEventPath, REPO_ROOT);
    assert.equal(parsedNonArr.ok, true, `${caseLabel}: event file must still parse`);
    if (parsedNonArr.ok) {
      const lintNonArr = mod.lintIssue(parsedNonArr.event.input);
      assert.equal(lintNonArr.status, 'pass', `${caseLabel}: valid body must still lint cleanly`);
      assert.ok(
        lintNonArr.stderrNotices.some(
          (n) =>
            /REQ-HRN-071/.test(n) &&
            /labels/i.test(n) &&
            /non-array|array|malformed/i.test(n) &&
            /repo-check maintainer/i.test(n) &&
            /npm run check:issue/.test(n),
        ),
        `${caseLabel}: expected sanitized REQ-HRN-071 stderrNotice for non-array issue.labels; got ${JSON.stringify(lintNonArr.stderrNotices)}`,
      );
      assert.equal(lintNonArr.stderrNotices.join('\n').includes(plantedSecret), false, `${caseLabel}: zero-echo violated in stderrNotices`);
    }
    const cliNonArrIo = captureIo();
    const cliNonArrCode = await mod.runCli(['--mode', 'actions', '--event-file', nonArrEventPath, '--root', REPO_ROOT, '--json'], { io: cliNonArrIo.io });
    assert.equal(cliNonArrCode, 0, `${caseLabel}: actions CLI must still exit 0 on valid body`);
    assert.match(cliNonArrIo.err(), /REQ-HRN-071/, `${caseLabel}: CLI stderr must cite REQ-HRN-071`);
    assert.match(cliNonArrIo.err(), /labels/i, `${caseLabel}: CLI stderr must mention labels`);
    assert.equal(cliNonArrIo.err().includes(plantedSecret), false, `${caseLabel}: zero-echo violated in CLI stderr`);
  }

  // Paired positive control for Part B: clean webhook labels emit zero stderrNotices and empty stderr.
  const cleanEventPath = path.join(tmp, 'clean-labels-event.json');
  fs.writeFileSync(
    cleanEventPath,
    JSON.stringify({
      action: 'opened',
      sender: { login: 'nobul-jose' },
      issue: {
        number: 622,
        title: 'governance: webhook clean labels test',
        body: validTaskBody(),
        author_association: 'OWNER',
        user: { login: 'nobul-jose' },
        type: { name: 'Task' },
        milestone: { title: 'v0.0', due_on: null },
        labels: [{ name: 'structural' }],
      },
    }),
    'utf8',
  );
  const cleanParsed = mod.parseActionsEventFile(cleanEventPath, REPO_ROOT);
  assert.equal(cleanParsed.ok, true);
  if (cleanParsed.ok) {
    const cleanLint = mod.lintIssue(cleanParsed.event.input);
    assert.equal(cleanLint.status, 'pass');
    assert.deepEqual(cleanLint.stderrNotices, []);
  }
  const cliCleanIo = captureIo();
  const cliCleanCode = await mod.runCli(['--mode', 'actions', '--event-file', cleanEventPath, '--root', REPO_ROOT, '--json'], { io: cliCleanIo.io });
  assert.equal(cliCleanCode, 0);
  assert.equal(cliCleanIo.err(), '', 'clean webhook labels must emit zero stderr notices');
});

test('REQ-ISS-007: quarantined 357-*.csv detection and URL masking handle mixed-case extensions and schemes case-insensitively', async () => {
  const mod = await loadIssueLint();
  const syntheticShorthand = ['M', '1062', '-', '001'].join('');

  // Case 1a: mixed-case docs/engineering/357-endpoints.Csv without caveat/hold triggers ISS-ANTI-004.
  const mixedCsvA = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: mixed case csv endpoints check',
    body: validTaskBody({ problem: 'Read docs/engineering/357-endpoints.Csv directly as source.' }),
  });
  assert.equal(mixedCsvA.status, 'fail', 'mixed-case 357-endpoints.Csv without caveat/hold must fail');
  assert.equal(hasRule(mixedCsvA, 'ISS-ANTI-004', 'error'), true, `expected ISS-ANTI-004 for 357-endpoints.Csv; got ${JSON.stringify(mixedCsvA.findings)}`);

  // Case 1b: mixed-case 357-replacements.cSv without caveat/hold triggers ISS-ANTI-004.
  const mixedCsvB = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: mixed case csv replacements check',
    body: validTaskBody({ problem: 'Look up `357-replacements.cSv` directly for selectors.' }),
  });
  assert.equal(mixedCsvB.status, 'fail', 'mixed-case 357-replacements.cSv without caveat/hold must fail');
  assert.equal(hasRule(mixedCsvB, 'ISS-ANTI-004', 'error'), true, `expected ISS-ANTI-004 for 357-replacements.cSv; got ${JSON.stringify(mixedCsvB.findings)}`);

  // Case 1c: mixed-case 357-endpoints.Csv with same-line caveat ONLY (no D8326-023 hold blockquote) still triggers ISS-ANTI-004.
  const mixedCsvNoHold = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: mixed case csv missing hold check',
    body: validTaskBody({ problem: 'Review docs/engineering/357-endpoints.Csv (quarantined for #424 audit) pending retirement.' }),
  });
  assert.equal(mixedCsvNoHold.status, 'fail', 'mixed-case 357-endpoints.Csv without D8326-023 hold blockquote must fail');
  assert.equal(hasRule(mixedCsvNoHold, 'ISS-ANTI-004', 'error'), true);

  // Case 2 (paired positive clean control): mixed-case 357-endpoints.Csv WITH same-line caveat AND D8326-023 hold blockquote passes cleanly.
  const mixedCsvCaveated = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    labels: ['quarantined'],
    blockedBy: [424],
    title: 'governance: mixed case csv with caveat and hold',
    body: validTaskBody({
      afterCondensed: '> **Status: Quarantined (`D8326-023`)** — Held open pending `#424`; closes once `#424` completes audit.',
      problem: 'Prior `docs/engineering/357-endpoints.Csv` (quarantined for #424 audit) remains held pending migration.',
    }),
  });
  assert.equal(mixedCsvCaveated.status, 'pass', `caveated mixed-case CSV with D8326-023 hold must pass: ${JSON.stringify(mixedCsvCaveated.findings)}`);
  assert.equal(hasRule(mixedCsvCaveated, 'ISS-ANTI-004', 'error'), false);

  // Case 3a: mixed-case URL schemes (Https:// and Http://) containing shorthand-looking segment are masked so zero ISS-ANTI-003 error fires.
  for (const scheme of ['Https', 'Http'] as const) {
    const urlRes = mod.lintIssue({
      mode: 'create',
      root: REPO_ROOT,
      type: 'Task',
      milestone: 'v0.0',
      title: 'governance: mixed case url scheme masking check',
      body: validTaskBody({ problem: `Inspect ${scheme}://example.test/${syntheticShorthand}/path for reference context.` }),
    });
    assert.equal(urlRes.status, 'pass', `${scheme}:// URL masking must pass cleanly: ${JSON.stringify(urlRes.findings)}`);
    assert.equal(hasRule(urlRes, 'ISS-ANTI-003', 'error'), false, `${scheme}:// URL must not trigger ISS-ANTI-003`);
  }

  // Case 3b (paired negative control): unmasked prose shorthand outside any URL triggers ISS-ANTI-003 error.
  const unmaskedProse = mod.lintIssue({
    mode: 'create',
    root: REPO_ROOT,
    type: 'Task',
    milestone: 'v0.0',
    title: 'governance: unmasked prose shorthand negative control',
    body: validTaskBody({ problem: `Follow up on ${syntheticShorthand} outside any URL reference.` }),
  });
  assert.equal(unmaskedProse.status, 'fail', 'unmasked prose shorthand must fail');
  assert.equal(
    hasRule(unmaskedProse, 'ISS-ANTI-003', 'error'),
    true,
    `expected ISS-ANTI-003 for unmasked prose; got ${JSON.stringify(unmaskedProse.findings)}`,
  );
});
