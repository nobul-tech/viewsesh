// Unit tests for RFC review PR-body parsing and template prompt (RFC-0005
// REQ-HRN-181, D8326-016, D65ce-042, D40ff-008).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as prBody from '../src/pr-body.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const FENCE = '```';

type RfcReviewVerdict = 'pass' | 'fail' | 'needs-author' | 'waived';
type RfcReviewBlock = {
  verdict: RfcReviewVerdict;
  target: string;
  rounds: number;
  passes: string;
  blockingOpen: number;
  feedbackUnaddressed: number;
  execution?: string;
  evidence?: string;
};
type RfcReviewBlocksFn = (body: string, rejected?: string[]) => RfcReviewBlock[];

function getRfcReviewBlocks(): RfcReviewBlocksFn {
  const fn: unknown = Reflect.get(prBody, 'rfcReviewBlocks');
  assert.equal(typeof fn, 'function', 'tools/ci/src/pr-body.ts must export rfcReviewBlocks(body, rejected)');
  return fn as RfcReviewBlocksFn;
}

const body = (...lines: string[]): string => `${lines.join('\n')}\n`;

test('REQ-HRN-181 rfcReviewBlocks parses a valid pass block under ## RFC review', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## Summary',
      '',
      'Adds a new RFC.',
      '',
      '## RFC review',
      '',
      'VERDICT: pass',
      'TARGET: rfcs/0038-tdd-and-verification.md',
      'ROUNDS: 2',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'EXECUTION: subagent-fanout',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      'EVIDENCE: five isolated passes converged with zero open blockers',
    ),
    rejected,
  );
  assert.deepEqual(rejected, []);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.verdict, 'pass');
  assert.equal(blocks[0]?.target, 'rfcs/0038-tdd-and-verification.md');
  assert.equal(blocks[0]?.rounds, 2);
  assert.equal(blocks[0]?.passes, '5/5 (PSA, RIT, TPF, OSL, QEA)');
  assert.equal(blocks[0]?.blockingOpen, 0);
  assert.equal(blocks[0]?.feedbackUnaddressed, 0);
});

test('REQ-HRN-181 rfcReviewBlocks parses a fenced valid pass block under ## RFC review', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## RFC review',
      '',
      `${FENCE}text`,
      'VERDICT: pass',
      'TARGET: rfcs/0005-agent-harness.md',
      'ROUNDS: 1',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      FENCE,
    ),
    rejected,
  );
  assert.deepEqual(rejected, []);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.verdict, 'pass');
  assert.equal(blocks[0]?.target, 'rfcs/0005-agent-harness.md');
  assert.equal(blocks[0]?.rounds, 1);
  assert.equal(blocks[0]?.blockingOpen, 0);
  assert.equal(blocks[0]?.feedbackUnaddressed, 0);
});

test('REQ-HRN-181 rfcReviewBlocks parses a valid waived block with mechanical-waiver reason', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## RFC review',
      '',
      'VERDICT: waived',
      'TARGET: rfcs/0005-agent-harness.md',
      'ROUNDS: 0',
      'PASSES: mechanical-waiver (typo fix)',
      'EXECUTION: mechanical-waiver',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      'EVIDENCE: spelling correction only',
    ),
    rejected,
  );
  assert.deepEqual(rejected, []);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.verdict, 'waived');
  assert.equal(blocks[0]?.target, 'rfcs/0005-agent-harness.md');
  assert.equal(blocks[0]?.rounds, 0);
  assert.equal(blocks[0]?.passes, 'mechanical-waiver (typo fix)');
  assert.equal(blocks[0]?.blockingOpen, 0);
  assert.equal(blocks[0]?.feedbackUnaddressed, 0);
});

test('REQ-HRN-181 rfcReviewBlocks ignores HTML comments and fenced headings outside ## RFC review', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## Summary',
      '',
      '<!--',
      '## RFC review',
      '',
      'VERDICT: pass',
      'TARGET: rfcs/0000-rfc-process.md',
      'ROUNDS: 1',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      '-->',
      '',
      `${FENCE}markdown`,
      '## RFC review',
      '',
      'VERDICT: pass',
      'TARGET: rfcs/0000-rfc-process.md',
      'ROUNDS: 1',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      FENCE,
    ),
    rejected,
  );
  assert.deepEqual(blocks, []);
  assert.deepEqual(rejected, []);
});

test('REQ-HRN-181 rfcReviewBlocks reports malformed, incomplete and foreign blocks in rejected without leaking raw input', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## RFC review',
      '',
      'VERDICT: pass',
      'TARGET: CANARY_INCOMPLETE_SECRET_1',
      '',
      'VERDICT: pass',
      'TARGET: CANARY_MALFORMED_SECRET_2',
      'ROUNDS: 1',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: not-a-number',
      'FEEDBACK_UNADDRESSED: 0',
      '',
      'VERDICT: pass',
      'TARGET: CANARY_FOREIGN_SECRET_3',
      'ROUNDS: 1',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 0',
      'FILE: CANARY_FOREIGN_FILE_4.md',
    ),
    rejected,
  );
  assert.deepEqual(blocks, []);
  assert.equal(rejected.length, 3, 'every malformed, incomplete or foreign block must produce a rejected diagnostic');
  for (const diag of rejected) {
    assert.match(diag, /line\s+\d+/i, `diagnostic must name line number: ${diag}`);
    for (const field of ['VERDICT', 'TARGET', 'ROUNDS', 'PASSES', 'BLOCKING_OPEN', 'FEEDBACK_UNADDRESSED']) {
      assert.ok(diag.includes(field), `diagnostic must name required field ${field}: ${diag}`);
    }
    assert.ok(!diag.includes('CANARY_INCOMPLETE_SECRET_1'), `diagnostic must not leak raw input: ${diag}`);
    assert.ok(!diag.includes('CANARY_MALFORMED_SECRET_2'), `diagnostic must not leak raw input: ${diag}`);
    assert.ok(!diag.includes('CANARY_FOREIGN_SECRET_3'), `diagnostic must not leak raw input: ${diag}`);
    assert.ok(!diag.includes('CANARY_FOREIGN_FILE_4'), `diagnostic must not leak raw input: ${diag}`);
    assert.ok(!diag.includes('not-a-number'), `diagnostic must not leak raw count token: ${diag}`);
  }
});

test('REQ-HRN-181 rfcReviewBlocks preserves non-zero BLOCKING_OPEN and FEEDBACK_UNADDRESSED when duplicate zero lines follow', () => {
  const rfcReviewBlocks = getRfcReviewBlocks();
  const rejected: string[] = [];
  const blocks = rfcReviewBlocks(
    body(
      '## RFC review',
      '',
      'VERDICT: pass',
      'TARGET: rfcs/0038-tdd-and-verification.md',
      'ROUNDS: 2',
      'PASSES: 5/5 (PSA, RIT, TPF, OSL, QEA)',
      'BLOCKING_OPEN: 2',
      'BLOCKING_OPEN: 0',
      'FEEDBACK_UNADDRESSED: 3',
      'FEEDBACK_UNADDRESSED: 0',
    ),
    rejected,
  );
  assert.deepEqual(rejected, []);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0]?.blockingOpen, 2);
  assert.equal(blocks[0]?.feedbackUnaddressed, 3);
});

test('REQ-HRN-181 PULL_REQUEST_TEMPLATE.md includes the ## RFC review section prompt', () => {
  const templatePath = path.join(REPO_ROOT, '.github', 'PULL_REQUEST_TEMPLATE.md');
  const content = fs.readFileSync(templatePath, 'utf8');
  assert.match(content, /^## RFC review$/m, '.github/PULL_REQUEST_TEMPLATE.md must include an exact "## RFC review" heading');
});
