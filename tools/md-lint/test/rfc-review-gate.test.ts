// Unit tests for PR-body RFC review gate (RFC-0005 REQ-HRN-180, D8326-016,
// D40ff-008).

import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import * as prReviewCheck from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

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
