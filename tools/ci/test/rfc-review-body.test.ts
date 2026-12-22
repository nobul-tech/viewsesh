// Tests for shared PR-body RFC review parser helpers (RFC-0005 REQ-HRN-180,
// REQ-HRN-071; RFC-0000 REQ-GOV-020; D8326-016). Not-yet-implemented exports
// are accessed through a namespace import and checked as functions so RED
// commits fail strictly by AssertionError rather than ESM SyntaxError.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as prBody from '../src/pr-body.ts';

type RfcReviewVerdict = 'pass' | 'fail' | 'needs-author';
type RfcReviewBlock = {
  verdict: RfcReviewVerdict;
  target: string;
  round: number;
  objections: number;
  corrections: number;
  unresolvedFeedback: number;
};
type RfcReviewExemption = {
  kind: 'mechanical';
  reason: string;
};
type RfcReviewNearMatch = {
  section: 'RFC review';
  line: string;
};

type RfcReviewBlocksFn = (body: string, rejected?: string[]) => RfcReviewBlock[];
type RfcReviewExemptionsFn = (body: string, rejected?: string[]) => RfcReviewExemption[];
type RfcReviewNearMatchFn = (body: string) => RfcReviewNearMatch | undefined;

const FENCE = '```';
const SECRET_SENTINEL = 'synthetic-private-secret-text';
const EM_DASH = '\u2014';
const EN_DASH = '\u2013';

/** Joins lines into a PR body ending with a newline. */
const body = (...lines: string[]): string => `${lines.join('\n')}\n`;

/** Reads an expected function export from `mod`, failing by assertion if missing. */
function exported<T>(mod: object, name: string): T {
  const value: unknown = Reflect.get(mod, name);
  assert.equal(typeof value, 'function', `${name} is exported as a function`);
  return value as T;
}

test('REQ-HRN-180 REQ-GOV-020 keeps REQUIRED_SECTIONS frozen at six and exports rfc-review parser helpers', () => {
  assert.deepEqual([...prBody.REQUIRED_SECTIONS], ['Summary', 'Test changes', 'Review after', 'Evidence', 'Doc review', 'Compliance review']);
  const parsed = prBody.parsePrBody(
    body(
      '## Summary',
      'Adds RFC review parser coverage.',
      '## RFC review',
      'VERDICT: pass',
      'TARGET: rfcs/0005-agent-harness.md',
      'ROUND: 1',
      'OBJECTIONS: 0',
      'CORRECTIONS: 0',
      'UNRESOLVED-FEEDBACK: 0',
    ),
  );
  assert.deepEqual([...parsed.sections.keys()], ['Summary']);

  exported<RfcReviewBlocksFn>(prBody, 'rfcReviewBlocks');
  exported<RfcReviewExemptionsFn>(prBody, 'rfcReviewExemptions');
  exported<RfcReviewNearMatchFn>(prBody, 'rfcReviewNearMatch');
});

test('REQ-HRN-180 REQ-GOV-020 rfcReviewBlocks parses pass, fail and needs-author blocks under exact ## RFC review', () => {
  const rfcReviewBlocks = exported<RfcReviewBlocksFn>(prBody, 'rfcReviewBlocks');

  const fullPass = body(
    '## Summary',
    'Substantive RFC amendment.',
    '<!-- ignored comment -->',
    '## RFC review',
    '<!-- commentary stripped before parsing -->',
    'VERDICT: pass',
    'TARGET: rfcs/0000-rfc-process.md, rfcs/0005-agent-harness.md',
    'ROUND: 2',
    'PASSES: 0, 1, 2, 3, 4, 5',
    'OBJECTIONS: 0',
    'CORRECTIONS: 0',
    'CONCERNS: 1 (1 resolved, 0 unresolved)',
    'REDIRECTIONS: 0 (0 resolved, 0 unresolved)',
    'SUGGESTIONS-CRITIQUES: 2 (2 resolved, 0 unresolved)',
    'UNRESOLVED-FEEDBACK: 0',
    'DISPOSITION-LEDGER: complete',
    'BLOCKING: none',
    'EVIDENCE: rfcs/0000-rfc-process.md, docs/decisions.md',
  );
  const rejectedPass: string[] = [];
  assert.deepEqual(rfcReviewBlocks(fullPass, rejectedPass), [
    {
      verdict: 'pass',
      target: 'rfcs/0000-rfc-process.md, rfcs/0005-agent-harness.md',
      round: 2,
      objections: 0,
      corrections: 0,
      unresolvedFeedback: 0,
    },
  ]);
  assert.deepEqual(rejectedPass, []);

  // Lowercase heading, fenced block, and multiple verdicts (fail and needs-author)
  const fencedMulti = body(
    '## rfc review',
    `${FENCE}text`,
    'VERDICT: fail',
    'TARGET: PR #401',
    'ROUND: 1',
    'OBJECTIONS: 2',
    'CORRECTIONS: 1',
    'UNRESOLVED-FEEDBACK: 3',
    FENCE,
    '',
    'VERDICT: needs-author',
    'TARGET: rfcs/0038-tdd-and-verification.md',
    'ROUND: 3',
    'OBJECTIONS: 1',
    'CORRECTIONS: 0',
    'UNRESOLVED-FEEDBACK: 1',
  );
  const rejectedMulti: string[] = [];
  assert.deepEqual(rfcReviewBlocks(fencedMulti, rejectedMulti), [
    { verdict: 'fail', target: 'PR #401', round: 1, objections: 2, corrections: 1, unresolvedFeedback: 3 },
    { verdict: 'needs-author', target: 'rfcs/0038-tdd-and-verification.md', round: 3, objections: 1, corrections: 0, unresolvedFeedback: 1 },
  ]);
  assert.deepEqual(rejectedMulti, []);

  // Valid EXEMPT: mechanical line under ## RFC review does not emit false malformed-block diagnostics
  const exemptOnly = body('## RFC review', `EXEMPT: mechanical ${EM_DASH} fix broken link in motivation`);
  const rejectedExempt: string[] = [];
  assert.deepEqual(rfcReviewBlocks(exemptOnly, rejectedExempt), []);
  assert.deepEqual(rejectedExempt, []);
});

test('REQ-HRN-180 REQ-GOV-020 rfcReviewBlocks ignores blocks outside exact ## RFC review and inside HTML comments', () => {
  const rfcReviewBlocks = exported<RfcReviewBlocksFn>(prBody, 'rfcReviewBlocks');
  const validLines = [
    'VERDICT: pass',
    'TARGET: rfcs/0005-agent-harness.md',
    'ROUND: 1',
    'OBJECTIONS: 0',
    'CORRECTIONS: 0',
    'UNRESOLVED-FEEDBACK: 0',
  ];

  const ignoredCases: readonly { name: string; text: string }[] = [
    { name: 'under ## Summary', text: body('## Summary', ...validLines) },
    { name: 'under plural ## RFC reviews', text: body('## RFC reviews', ...validLines) },
    { name: 'under level-3 ### RFC review', text: body('### RFC review', ...validLines) },
    { name: 'inside HTML comment under ## RFC review', text: body('## RFC review', '<!--', ...validLines, '-->') },
    { name: 'heading inside HTML comment', text: body('<!--', '## RFC review', ...validLines, '-->') },
    { name: 'heading inside fenced block', text: body('## Summary', `${FENCE}md`, '## RFC review', ...validLines, FENCE) },
  ];

  for (const c of ignoredCases) {
    const rejected: string[] = [];
    assert.deepEqual(rfcReviewBlocks(c.text, rejected), [], `expected zero blocks for ${c.name}`);
    assert.deepEqual(rejected, [], `expected zero diagnostics for ${c.name}`);
  }
});

test('REQ-HRN-180 REQ-GOV-020 rfcReviewBlocks retains the non-passing verdict when one block carries conflicting VERDICT lines', () => {
  const rfcReviewBlocks = exported<RfcReviewBlocksFn>(prBody, 'rfcReviewBlocks');
  const pairs: readonly [RfcReviewVerdict, RfcReviewVerdict, RfcReviewVerdict][] = [
    ['fail', 'pass', 'fail'],
    ['pass', 'fail', 'fail'],
    ['needs-author', 'pass', 'needs-author'],
    ['pass', 'needs-author', 'needs-author'],
  ];

  for (const [first, second, want] of pairs) {
    const text = body(
      '## RFC review',
      `VERDICT: ${first}`,
      'TARGET: rfcs/0005-agent-harness.md',
      'ROUND: 1',
      'OBJECTIONS: 0',
      'CORRECTIONS: 0',
      'UNRESOLVED-FEEDBACK: 0',
      `VERDICT: ${second}`,
    );
    const rejected: string[] = [];
    const blocks = rfcReviewBlocks(text, rejected);
    assert.deepEqual(rejected, [], `expected no rejections for conflicting valid verdicts ${first} + ${second}`);
    assert.equal(blocks.length, 1, `expected one block for ${first} + ${second}`);
    assert.equal(blocks[0].verdict, want, `expected ${want} to win over pass for ${first} + ${second}`);
  }
});

test('REQ-HRN-180 REQ-GOV-020 REQ-HRN-071 rfcReviewBlocks rejects malformed, incomplete and foreign blocks without quoting raw PR text', () => {
  const rfcReviewBlocks = exported<RfcReviewBlocksFn>(prBody, 'rfcReviewBlocks');

  const cases: readonly { name: string; lines: readonly string[]; fieldPattern: RegExp }[] = [
    {
      name: 'trailing text on VERDICT',
      lines: [
        `VERDICT: pass (${SECRET_SENTINEL})`,
        'TARGET: rfcs/0005-agent-harness.md',
        'ROUND: 1',
        'OBJECTIONS: 0',
        'CORRECTIONS: 0',
        'UNRESOLVED-FEEDBACK: 0',
      ],
      fieldPattern: /VERDICT/i,
    },
    {
      name: 'missing TARGET',
      lines: ['VERDICT: pass', 'ROUND: 1', 'OBJECTIONS: 0', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /TARGET/i,
    },
    {
      name: 'missing ROUND',
      lines: [`TARGET: ${SECRET_SENTINEL}`, 'VERDICT: pass', 'OBJECTIONS: 0', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /ROUND/i,
    },
    {
      name: 'missing OBJECTIONS',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /OBJECTIONS/i,
    },
    {
      name: 'missing CORRECTIONS',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'OBJECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /CORRECTIONS/i,
    },
    {
      name: 'missing UNRESOLVED-FEEDBACK',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'OBJECTIONS: 0', 'CORRECTIONS: 0'],
      fieldPattern: /UNRESOLVED-FEEDBACK/i,
    },
    {
      name: 'ROUND: 0',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 0', 'OBJECTIONS: 0', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /ROUND/i,
    },
    {
      name: 'negative OBJECTIONS count',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'OBJECTIONS: -1', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /OBJECTIONS/i,
    },
    {
      name: 'non-integer CORRECTIONS count',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'OBJECTIONS: 0', `CORRECTIONS: ${SECRET_SENTINEL}`, 'UNRESOLVED-FEEDBACK: 0'],
      fieldPattern: /CORRECTIONS/i,
    },
    {
      name: 'non-integer UNRESOLVED-FEEDBACK count',
      lines: ['VERDICT: pass', `TARGET: ${SECRET_SENTINEL}`, 'ROUND: 1', 'OBJECTIONS: 0', 'CORRECTIONS: 0', 'UNRESOLVED-FEEDBACK: 1.5'],
      fieldPattern: /UNRESOLVED-FEEDBACK/i,
    },
    {
      name: 'foreign FILE line',
      lines: [
        'VERDICT: pass',
        'TARGET: rfcs/0005-agent-harness.md',
        'ROUND: 1',
        'OBJECTIONS: 0',
        'CORRECTIONS: 0',
        'UNRESOLVED-FEEDBACK: 0',
        `FILE: ${SECRET_SENTINEL}`,
      ],
      fieldPattern: /FILE/i,
    },
    {
      name: 'foreign CHANGE line',
      lines: [
        'VERDICT: pass',
        'TARGET: rfcs/0005-agent-harness.md',
        'ROUND: 1',
        'OBJECTIONS: 0',
        'CORRECTIONS: 0',
        'UNRESOLVED-FEEDBACK: 0',
        `CHANGE: ${SECRET_SENTINEL}`,
      ],
      fieldPattern: /CHANGE/i,
    },
    {
      name: 'foreign AUTHORITIES line',
      lines: [
        'VERDICT: pass',
        'TARGET: rfcs/0005-agent-harness.md',
        'ROUND: 1',
        'OBJECTIONS: 0',
        'CORRECTIONS: 0',
        'UNRESOLVED-FEEDBACK: 0',
        `AUTHORITIES: ${SECRET_SENTINEL}`,
      ],
      fieldPattern: /AUTHORITIES/i,
    },
  ];

  for (const c of cases) {
    // Line 1: ## Summary, Line 2: Note., Line 3: ## RFC review, Line 4: first line of block
    const text = body('## Summary', 'Note.', '## RFC review', ...c.lines);
    const rejected: string[] = [];
    const blocks = rfcReviewBlocks(text, rejected);
    assert.deepEqual(blocks, [], `expected malformed block (${c.name}) to be rejected`);
    assert.ok(rejected.length > 0, `expected diagnostic for ${c.name}`);
    const joined = rejected.join('\n');
    assert.match(joined, /RFC review line 4\b/, `expected line 4 diagnostic for ${c.name}; got:\n${joined}`);
    assert.match(joined, c.fieldPattern, `expected field name in diagnostic for ${c.name}; got:\n${joined}`);
    assert.match(joined, /VERDICT:\s*pass|consecutive lines/i, `expected remediation guidance for ${c.name}; got:\n${joined}`);
    assert.equal(joined.includes(SECRET_SENTINEL), false, `REQ-HRN-071: diagnostic for ${c.name} leaked raw PR sentinel text:\n${joined}`);
  }
});

test('REQ-HRN-180 REQ-GOV-020 REQ-HRN-071 rfcReviewExemptions accepts valid mechanical exemptions and rejects invalid or placeholder forms', () => {
  const rfcReviewExemptions = exported<RfcReviewExemptionsFn>(prBody, 'rfcReviewExemptions');

  const validVariants: readonly { line: string; wantReason: string }[] = [
    { line: `EXEMPT: mechanical ${EM_DASH} fix broken link in motivation`, wantReason: 'fix broken link in motivation' },
    { line: 'EXEMPT: mechanical -- fix typo in summary heading', wantReason: 'fix typo in summary heading' },
    { line: 'EXEMPT: mechanical: wrap long table sentence', wantReason: 'wrap long table sentence' },
    { line: 'EXEMPT: mechanical - update relative link target', wantReason: 'update relative link target' },
    { line: `EXEMPT: mechanical ${EN_DASH} normalize footnote punctuation`, wantReason: 'normalize footnote punctuation' },
    { line: `- EXEMPT: mechanical ${EM_DASH} bulleted spelling correction`, wantReason: 'bulleted spelling correction' },
    { line: `* EXEMPT: mechanical ${EM_DASH} asterisk bulleted link fix`, wantReason: 'asterisk bulleted link fix' },
  ];

  for (const v of validVariants) {
    const rejected: string[] = [];
    const exemptions = rfcReviewExemptions(body('## RFC review', v.line), rejected);
    assert.equal(exemptions.length, 1, `expected one exemption for "${v.line}"; rejected: ${rejected.join('; ')}`);
    assert.equal(exemptions[0].kind, 'mechanical');
    assert.equal(exemptions[0].reason, v.wantReason);
    assert.deepEqual(rejected, [], `expected no rejections for "${v.line}"`);
  }

  // Case-insensitive heading works; exemptions outside ## RFC review or in HTML comments are ignored
  assert.equal(rfcReviewExemptions(body('## rfc review', `EXEMPT: mechanical ${EM_DASH} fix capitalization`)).length, 1);
  assert.deepEqual(rfcReviewExemptions(body('## Summary', `EXEMPT: mechanical ${EM_DASH} ignored outside section`)), []);
  assert.deepEqual(rfcReviewExemptions(body('## RFC reviews', `EXEMPT: mechanical ${EM_DASH} ignored under plural heading`)), []);
  assert.deepEqual(rfcReviewExemptions(body('### RFC review', `EXEMPT: mechanical ${EM_DASH} ignored under H3 heading`)), []);
  assert.deepEqual(rfcReviewExemptions(body('## RFC review', `<!-- EXEMPT: mechanical ${EM_DASH} hidden in comment -->`)), []);

  // Invalid exemption kinds and short/placeholder reasons push diagnostics without quoting raw PR text
  const invalidCases: readonly { name: string; line: string }[] = [
    { name: 'invalid kind skip', line: `EXEMPT: skip ${EM_DASH} ${SECRET_SENTINEL}` },
    { name: 'invalid kind sentinel', line: `EXEMPT: ${SECRET_SENTINEL} ${EM_DASH} valid length reason` },
    { name: 'short reason fix', line: `EXEMPT: mechanical ${EM_DASH} fix` },
    { name: 'placeholder tbd', line: `EXEMPT: mechanical ${EM_DASH} tbd` },
    { name: 'placeholder none', line: `EXEMPT: mechanical ${EM_DASH} none` },
    { name: 'missing reason', line: 'EXEMPT: mechanical' },
  ];

  for (const c of invalidCases) {
    // Line 1: ## Summary, Line 2: Text., Line 3: ## RFC review, Line 4: invalid exemption
    const rejected: string[] = [];
    const exemptions = rfcReviewExemptions(body('## Summary', 'Text.', '## RFC review', c.line), rejected);
    assert.deepEqual(exemptions, [], `expected invalid exemption (${c.name}) to return empty list`);
    assert.ok(rejected.length > 0, `expected diagnostic for invalid exemption (${c.name})`);
    const joined = rejected.join('\n');
    assert.match(joined, /RFC review line 4\b/, `expected line 4 diagnostic for ${c.name}; got:\n${joined}`);
    assert.match(joined, /EXEMPT:\s*mechanical/i, `expected remediation naming EXEMPT: mechanical for ${c.name}; got:\n${joined}`);
    assert.equal(joined.includes(SECRET_SENTINEL), false, `REQ-HRN-071: exemption diagnostic for ${c.name} leaked sentinel:\n${joined}`);
  }
});

test('REQ-HRN-180 REQ-GOV-020 rfcReviewNearMatch detects near-match headings only when exact ## RFC review is absent', () => {
  const rfcReviewNearMatch = exported<RfcReviewNearMatchFn>(prBody, 'rfcReviewNearMatch');

  const nearHeadings = ['## RFC reviews', '### RFC review', '**RFC review**', '## Rfc revw'] as const;
  for (const heading of nearHeadings) {
    assert.deepEqual(
      rfcReviewNearMatch(body('## Summary', 'Text.', heading, 'VERDICT: pass')),
      { section: 'RFC review', line: heading },
      `expected near match for "${heading}"`,
    );
  }

  // Exact ## RFC review present (standard or lowercase) suppresses near-match reporting
  assert.equal(rfcReviewNearMatch(body('## Summary', 'Text.', '## RFC review', 'VERDICT: pass')), undefined);
  assert.equal(rfcReviewNearMatch(body('## Summary', 'Text.', '## rfc review', '### RFC review', 'VERDICT: pass')), undefined);

  // Unrelated headings or commented/fenced near matches return undefined
  assert.equal(rfcReviewNearMatch(body('## Summary', 'Text.', '## Compliance review', 'None')), undefined);
  assert.equal(rfcReviewNearMatch(body('## Summary', '<!-- ## RFC reviews -->')), undefined);
  assert.equal(rfcReviewNearMatch(body('## Summary', `${FENCE}md`, '## RFC reviews', FENCE)), undefined);
});
