// Unit tests for PR-body RFC review gate (RFC-0005 REQ-HRN-180, D8326-016,
// D40ff-008).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import * as prReviewCheck from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');

type PrRfcReviewFinding = { triggerFiles: string[]; reason: string; action: string };
type PrRfcReviewResult = {
  ok: boolean;
  required: boolean;
  exemptBot: boolean;
  triggerFiles: string[];
  verdicts: unknown[];
  rejected: string[];
  findings: PrRfcReviewFinding[];
};
type IsRfcReviewTriggerPathFn = (relPath: string) => boolean;
type CheckPrRfcReviewFn = (input: prReviewCheck.PrDocReviewInput) => PrRfcReviewResult;

function getIsRfcReviewTriggerPath(): IsRfcReviewTriggerPathFn {
  const fn: unknown = Reflect.get(prReviewCheck, 'isRfcReviewTriggerPath');
  assert.equal(typeof fn, 'function', 'tools/md-lint/src/pr-review-check.ts must export isRfcReviewTriggerPath(relPath)');
  return fn as IsRfcReviewTriggerPathFn;
}

function getCheckPrRfcReview(): CheckPrRfcReviewFn {
  const fn: unknown = Reflect.get(prReviewCheck, 'checkPrRfcReview');
  assert.equal(typeof fn, 'function', 'tools/md-lint/src/pr-review-check.ts must export checkPrRfcReview(input)');
  return fn as CheckPrRfcReviewFn;
}

const VALID_PASS_RFC_REVIEW = [
  '## RFC review',
  '',
  'VERDICT: pass',
  'TARGET: rfcs/0038-tdd-and-verification.md',
  'ROUNDS: 2',
  'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
  'EXECUTION: subagent-fanout',
  'BLOCKING_OPEN: 0',
  'FEEDBACK_UNADDRESSED: 0',
  'EVIDENCE: five passes converged',
].join('\n');

test('REQ-HRN-180 isRfcReviewTriggerPath triggers on numbered RFCs and skips non-RFC files', () => {
  const isRfcReviewTriggerPath = getIsRfcReviewTriggerPath();
  assert.equal(isRfcReviewTriggerPath('rfcs/0000-rfc-process.md'), true);
  assert.equal(isRfcReviewTriggerPath('rfcs/0038-tdd-and-verification.md'), true);

  for (const skipped of ['rfcs/README.md', 'rfcs/TEMPLATE.md', 'rfcs/AGENTS.md', 'docs/engineering/rfcs/0000-rfc-process-history.md', 'docs/decisions.md']) {
    assert.equal(isRfcReviewTriggerPath(skipped), false, `expected ${skipped} to be skipped`);
  }
});

test('REQ-HRN-180 checkPrRfcReview passes on VERDICT: pass with zero open blockers and zero unaddressed feedback', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const result = checkPrRfcReview({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0038-tdd-and-verification.md'],
    prBody: VALID_PASS_RFC_REVIEW,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.equal(result.required, true);
  assert.equal(result.exemptBot, false);
  assert.deepEqual(result.triggerFiles, ['rfcs/0038-tdd-and-verification.md']);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-180 checkPrRfcReview passes on VERDICT: waived with valid mechanical-waiver reason', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const prBody = [
    '## RFC review',
    '',
    'VERDICT: waived',
    'TARGET: rfcs/0000-rfc-process.md',
    'ROUNDS: 0',
    'PASSES: mechanical-waiver (version rollover)',
    'EXECUTION: mechanical-waiver',
    'BLOCKING_OPEN: 0',
    'FEEDBACK_UNADDRESSED: 0',
    'EVIDENCE: mechanical version rollover only',
  ].join('\n');
  const result = checkPrRfcReview({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0000-rfc-process.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.equal(result.required, true);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-180 checkPrRfcReview fails on missing ## RFC review with near-match suffix and actionable guidance', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const prBody = [
    '### RFC review',
    '',
    'VERDICT: pass',
    'TARGET: rfcs/0000-rfc-process.md',
    'ROUNDS: 1',
    'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
    'BLOCKING_OPEN: 0',
    'FEEDBACK_UNADDRESSED: 0',
  ].join('\n');
  const result = checkPrRfcReview({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0000-rfc-process.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, false);
  assert.equal(result.required, true);
  assert.ok(result.findings.length > 0);
  const finding = result.findings[0];
  assert.ok(finding !== undefined);
  assert.ok(finding.reason.includes('rfcs/0000-rfc-process.md'), `reason must name RFC path: ${finding.reason}`);
  assert.ok(finding.reason.includes('### RFC review'), `reason must include near-match heading: ${finding.reason}`);
  assert.ok(finding.reason.includes('## RFC review'), `reason must name expected heading: ${finding.reason}`);
  assert.ok(finding.action.includes('agents/prompts/rfc-reviewer.md'), `action must name rfc-reviewer prompt: ${finding.action}`);
  assert.ok(finding.action.includes('## RFC review'), `action must name ## RFC review: ${finding.action}`);
});

test('REQ-HRN-180 checkPrRfcReview fails on fail, needs-author, non-zero counts and invalid waiver reasons', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const cases: { label: string; prBody: string }[] = [
    {
      label: 'VERDICT: fail',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: fail',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 1',
        'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'VERDICT: needs-author',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: needs-author',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 2',
        'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'BLOCKING_OPEN: 1',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: pass',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 1',
        'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
        'BLOCKING_OPEN: 1',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'FEEDBACK_UNADDRESSED: 2',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: pass',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 1',
        'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 2',
      ].join('\n'),
    },
    {
      label: 'waived with missing reason',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: waived',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 0',
        'PASSES: mechanical-waiver ()',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'waived with placeholder reason none',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: waived',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 0',
        'PASSES: mechanical-waiver (none)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'waived with short reason fix',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: waived',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 0',
        'PASSES: mechanical-waiver (fix)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
  ];

  for (const c of cases) {
    const result = checkPrRfcReview({
      root: REPO_ROOT,
      changedFiles: ['rfcs/0038-tdd-and-verification.md'],
      prBody: c.prBody,
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(result.ok, false, `expected failure for ${c.label}`);
    assert.ok(result.findings.length > 0, `expected finding for ${c.label}`);
  }
});

test('REQ-HRN-180 checkPrRfcReview exempts bot authors in .github/bot-authors.json', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const result = checkPrRfcReview({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0005-agent-harness.md'],
    prBody: '## Summary\n\nAutomated bot update.\n',
    prAuthorLogin: 'dependabot[bot]',
  });
  assert.equal(result.ok, true);
  assert.equal(result.required, false);
  assert.equal(result.exemptBot, true);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-180 checkPrReviews runs RFC review check in mode all and mode rfc-only', () => {
  const fullBodyWithoutRfc = [
    '## Doc review',
    '',
    '- rfcs/0038-tdd-and-verification.md: pass',
    '',
    '## Compliance review',
    '',
    'VERDICT: pass',
    'TARGET: rfcs/0038-tdd-and-verification.md',
    'AUTHORITIES: RFC-0000, RFC-0005',
  ].join('\n');

  const checkPrReviews = prReviewCheck.checkPrReviews as (
    input: prReviewCheck.PrDocReviewInput & { mode?: string },
  ) => prReviewCheck.PrReviewsResult & { rfc?: PrRfcReviewResult };

  const allMissing = checkPrReviews({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0038-tdd-and-verification.md'],
    prBody: fullBodyWithoutRfc,
    prAuthorLogin: 'nobul-jose',
    mode: 'all',
  });
  assert.equal(allMissing.ok, false, 'mode all must fail when ## RFC review is missing');
  assert.equal(allMissing.rfc?.ok, false, 'mode all must populate rfc result');

  const rfcOnlyMissing = checkPrReviews({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0038-tdd-and-verification.md'],
    prBody: fullBodyWithoutRfc,
    prAuthorLogin: 'nobul-jose',
    mode: 'rfc-only',
  });
  assert.equal(rfcOnlyMissing.ok, false, 'mode rfc-only must fail when ## RFC review is missing');
  assert.equal(rfcOnlyMissing.doc, undefined, 'mode rfc-only must skip doc check');
  assert.equal(rfcOnlyMissing.compliance, undefined, 'mode rfc-only must skip compliance check');
  assert.equal(rfcOnlyMissing.rfc?.ok, false, 'mode rfc-only must populate rfc result');

  const allPassing = checkPrReviews({
    root: REPO_ROOT,
    changedFiles: ['rfcs/0038-tdd-and-verification.md'],
    prBody: `${fullBodyWithoutRfc}\n\n${VALID_PASS_RFC_REVIEW}\n`,
    prAuthorLogin: 'nobul-jose',
    mode: 'all',
  });
  assert.equal(allPassing.ok, true, 'mode all must pass when doc, compliance and RFC reviews pass');
  assert.equal(allPassing.rfc?.ok, true, 'mode all must report rfc.ok = true');
});

test('REQ-HRN-180 checkPrRfcReview fails when VERDICT: pass has ROUNDS: 0 or incomplete PASSES', () => {
  const checkPrRfcReview = getCheckPrRfcReview();
  const cases: { label: string; prBody: string }[] = [
    {
      label: 'VERDICT: pass with ROUNDS: 0',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: pass',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 0',
        'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
    {
      label: 'VERDICT: pass with PASSES: 1/5',
      prBody: [
        '## RFC review',
        '',
        'VERDICT: pass',
        'TARGET: rfcs/0038-tdd-and-verification.md',
        'ROUNDS: 1',
        'PASSES: 1/5 (PSA)',
        'BLOCKING_OPEN: 0',
        'FEEDBACK_UNADDRESSED: 0',
      ].join('\n'),
    },
  ];

  for (const c of cases) {
    const result = checkPrRfcReview({
      root: REPO_ROOT,
      changedFiles: ['rfcs/0038-tdd-and-verification.md'],
      prBody: c.prBody,
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(result.ok, false, `expected failure for ${c.label}`);
    assert.ok(result.findings.length > 0, `expected finding for ${c.label}`);
    const finding = result.findings[0];
    assert.ok(finding !== undefined);
    assert.ok(finding.reason.includes('ROUNDS >= 1') && finding.reason.includes('5/5'), `reason must explain ROUNDS/PASSES rule: ${finding.reason}`);
    assert.ok(finding.action.includes('agents/prompts/rfc-reviewer.md'), `action must name rfc-reviewer prompt: ${finding.action}`);
  }
});

test('REQ-HRN-180 environment: ci:doc-review CLI enforces ## RFC review exit codes and formatted output', (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-rfc-review-cli-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5 }));

  const writeBody = (name: string, content: string): string => {
    const filePath = path.join(tmpDir, name);
    fs.writeFileSync(filePath, content, 'utf8');
    return filePath;
  };

  const runCli = (args: string[]) => {
    const res = spawnSync(process.execPath, [PR_CHECK_CLI, ...args], {
      encoding: 'utf8',
      maxBuffer: 1 << 24,
    });
    assert.equal(res.error, undefined, `CLI spawn error: ${res.error?.message ?? ''}`);
    return res;
  };

  const docAndCompliance = [
    '## Doc review',
    '',
    '- rfcs/0038-tdd-and-verification.md: pass',
    '',
    '## Compliance review',
    '',
    'VERDICT: pass',
    'TARGET: rfcs/0038-tdd-and-verification.md',
    'AUTHORITIES: RFC-0000, RFC-0005',
  ].join('\n');

  const validWaivedBlock = [
    '## RFC review',
    '',
    'VERDICT: waived',
    'TARGET: rfcs/0038-tdd-and-verification.md',
    'ROUNDS: 0',
    'PASSES: mechanical-waiver (typo fix only)',
    'EXECUTION: mechanical-waiver',
    'BLOCKING_OPEN: 0',
    'FEEDBACK_UNADDRESSED: 0',
  ].join('\n');

  const invalidRfcBlock = ['## RFC review', '', 'VERDICT: pass', 'TARGET: rfcs/0038-tdd-and-verification.md'].join('\n');

  const passFile = writeBody('pass.md', `${docAndCompliance}\n\n${VALID_PASS_RFC_REVIEW}\n`);
  const waivedFile = writeBody('waived.md', `${docAndCompliance}\n\n${validWaivedBlock}\n`);
  const invalidFile = writeBody('invalid.md', `${docAndCompliance}\n\n${invalidRfcBlock}\n`);
  const missingFile = writeBody('missing.md', `${docAndCompliance}\n`);

  const baseArgs = ['--root', REPO_ROOT, '--author', 'nobul-jose', '--file', 'rfcs/0038-tdd-and-verification.md'];

  // --rfc-only: valid pass -> exit 0
  const rfcPass = runCli([...baseArgs, '--rfc-only', '--body-file', passFile]);
  assert.equal(rfcPass.status, 0, `expected exit 0 on --rfc-only pass; stderr: ${rfcPass.stderr}`);
  assert.ok(rfcPass.stdout.includes('ci:rfc-review: clean'), `expected clean summary: ${rfcPass.stdout}`);

  // --rfc-only: valid waived -> exit 0
  const rfcWaived = runCli([...baseArgs, '--rfc-only', '--body-file', waivedFile]);
  assert.equal(rfcWaived.status, 0, `expected exit 0 on --rfc-only waived; stderr: ${rfcWaived.stderr}`);
  assert.ok(rfcWaived.stdout.includes('ci:rfc-review: clean'), `expected clean summary: ${rfcWaived.stdout}`);

  // --rfc-only: invalid/incomplete ## RFC review -> exit 1 with REQ-HRN-180 and rejected diagnostic
  const rfcInvalid = runCli([...baseArgs, '--rfc-only', '--body-file', invalidFile]);
  assert.equal(rfcInvalid.status, 1, `expected exit 1 on --rfc-only invalid; stdout: ${rfcInvalid.stdout}`);
  assert.ok(rfcInvalid.stderr.includes('REQ-HRN-180'), `stderr must include REQ-HRN-180: ${rfcInvalid.stderr}`);
  assert.ok(rfcInvalid.stderr.includes('RFC review line'), `stderr must include rejected diagnostic: ${rfcInvalid.stderr}`);
  assert.ok(rfcInvalid.stderr.includes('agents/prompts/rfc-reviewer.md'), `stderr must include remediation action: ${rfcInvalid.stderr}`);

  // default all mode: valid pass -> exit 0
  const allPass = runCli([...baseArgs, '--body-file', passFile]);
  assert.equal(allPass.status, 0, `expected exit 0 on all-mode pass; stderr: ${allPass.stderr}`);
  assert.ok(allPass.stdout.includes('ci:doc-review: clean'), `expected clean summary: ${allPass.stdout}`);
  assert.ok(allPass.stdout.includes('rfc: pass'), `expected rfc: pass summary: ${allPass.stdout}`);

  // default all mode: valid waived -> exit 0
  const allWaived = runCli([...baseArgs, '--body-file', waivedFile]);
  assert.equal(allWaived.status, 0, `expected exit 0 on all-mode waived; stderr: ${allWaived.stderr}`);
  assert.ok(allWaived.stdout.includes('ci:doc-review: clean'), `expected clean summary: ${allWaived.stdout}`);

  // default all mode: missing ## RFC review -> exit 1 with REQ-HRN-180
  const allMissing = runCli([...baseArgs, '--body-file', missingFile]);
  assert.equal(allMissing.status, 1, `expected exit 1 on all-mode missing ## RFC review; stdout: ${allMissing.stdout}`);
  assert.ok(allMissing.stderr.includes('REQ-HRN-180'), `stderr must include REQ-HRN-180: ${allMissing.stderr}`);

  // default all mode: invalid ## RFC review -> exit 1 with REQ-HRN-180 and rejected diagnostic
  const allInvalid = runCli([...baseArgs, '--body-file', invalidFile]);
  assert.equal(allInvalid.status, 1, `expected exit 1 on all-mode invalid ## RFC review; stdout: ${allInvalid.stdout}`);
  assert.ok(allInvalid.stderr.includes('REQ-HRN-180'), `stderr must include REQ-HRN-180: ${allInvalid.stderr}`);
  assert.ok(allInvalid.stderr.includes('RFC review line'), `stderr must include rejected diagnostic: ${allInvalid.stderr}`);
});
