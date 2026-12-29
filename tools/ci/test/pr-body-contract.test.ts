// Contract tests for the PR-body consumers (RFC-0016 REQ-DLV-002, REQ-DLV-010,
// REQ-DLV-011 and REQ-DLV-012; D65ce-020): every check that reads a PR body
// finds its sections, entries and blocks as tools/ci/src/pr-body.ts does,
// reports near matches of a missing heading, asks a reason for each flagged
// Test changes item, and accepts both body-file flag spellings. Until RFC-0016
// lands, the specification is mission 65ce-12-2's shared contract v1.1,
// sections 3, 5 and 9 (section 9 holds where they differ). Consumer exports
// that do not exist yet are read from namespace imports and checked to be
// functions before use, so a missing export fails by assertion. The PR 140 body
// comes from note 65ce-7, section 3.2. The property test of REQ-DLV-010 is in
// pr-body-property.test.ts.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { checkPrComplianceReview, checkPrDocReviews, parseComplianceVerdicts, parseDocReviewVerdicts } from '../../md-lint/src/pr-review-check.ts';
import { checkPrTemplate } from '../../repo-check/src/codeowners.ts';
import * as featuresDiff from '../src/features-diff.ts';
import { complianceBlocks, docReviewEntries, parsePrBody, REQUIRED_SECTIONS, type SectionName } from '../src/pr-body.ts';
import type { Finding } from '../src/pr-metadata.ts';
import * as prMetadata from '../src/pr-metadata.ts';
import * as redFirst from '../src/red-first.ts';
import * as testIntegrity from '../src/test-integrity.ts';
import { cleanEnv, commitFiles, fixtureRepo, head, newBranch, REPO_ROOT, tempDir, writeFiles } from './git-fixture.ts';

const SESSION = '893905db-e5cc-48d2-b2c4-38739ec640ff';
const FENCE = '```';
const ROW = '- `tools/ci/test/a.test.ts`: renamed for clarity';
const RFC_PATH = 'rfcs/0016-change-delivery-lifecycle.md';
const TEMPLATE = '.github/PULL_REQUEST_TEMPLATE.md';
const TEMPLATE_REMEDIATION = `update ${TEMPLATE} to include required headings, prompts and current thresholds`;
const BODY_FLAGS = ['--body-file', '--pr-body-file'] as const;
const BOTH_FLAGS_MESSAGE = 'pass only one of --body-file or --pr-body-file';
const UNKNOWN_OPTION_RE = /unknown (?:option|argument)/i;
const DROPPED_ENV = new Set(['GITHUB_EVENT_PATH', 'GITHUB_STEP_SUMMARY', 'GH_TOKEN', 'GITHUB_TOKEN']);

/** Joins lines into a body with a final newline. */
const body = (...lines: string[]): string => `${lines.join('\n')}\n`;

/** A function the module exports under `name`; fails by assertion while the export is missing. */
function exported<T>(mod: object, name: string): T {
  const value: unknown = Reflect.get(mod, name);
  assert.equal(typeof value, 'function', `${name} is exported as a function`);
  return value as T;
}

// REQ-DLV-010: the Test changes readers (contract section 5).

/** What a reader found: whether the section is there and its non-blank lines, trimmed. */
type Verdict = { present: boolean; lines: string[] };
type Case = { name: string; body: string; want: Verdict };

const ABSENT: Verdict = { present: false, lines: [] };
const nonBlank = (lines: readonly string[]): string[] => lines.map((line) => line.trim()).filter((line) => line !== '');

function textVerdict(text: string): Verdict {
  const lines = nonBlank(text.split('\n'));
  return { present: lines.length > 0, lines };
}

function parserVerdict(text: string, name: SectionName): Verdict {
  const lines = parsePrBody(text).sections.get(name);
  return lines === undefined ? ABSENT : { present: true, lines: nonBlank(lines) };
}

/** A complete PR body whose Test changes part is `variant`, placed between Review after and Evidence. */
function withTestChanges(...variant: string[]): string {
  return body(
    '## Summary',
    'Adds the contract test.',
    'Depends on: none',
    `Agent-Session: ${SESSION}`,
    '## Requirements',
    '- RFC-0016 REQ-DLV-010',
    '## Tests',
    '- npm run check',
    '## Review after',
    'None',
    ...variant,
    '## Evidence',
    'npm run check passes.',
    '## AI assistance',
    'None',
  );
}

const TEST_CHANGES_CASES: readonly Case[] = [
  {
    name: 'the exact heading, with a level-3 heading inside and the next level-2 heading outside',
    body: withTestChanges('## Test changes', ROW, '### Sub', 'Sub line.'),
    want: { present: true, lines: [ROW, '### Sub', 'Sub line.'] },
  },
  { name: 'a level-2 heading with a colon', body: withTestChanges('## Test changes:', ROW), want: ABSENT },
  { name: 'a level-3 heading', body: withTestChanges('### Test changes', ROW), want: ABSENT },
  { name: 'a lowercase heading', body: withTestChanges('## test changes', ROW), want: { present: true, lines: [ROW] } },
  { name: 'an inline field line', body: withTestChanges('Test changes: `tools/ci/test/a.test.ts` renamed for clarity'), want: ABSENT },
  { name: 'the exact heading inside a fenced block', body: withTestChanges(`${FENCE}md`, '## Test changes', ROW, FENCE), want: ABSENT },
  { name: 'the exact heading inside an HTML comment', body: withTestChanges('<!--', '## Test changes', ROW, '-->'), want: ABSENT },
];

/** Checks the case table against parsePrBody first, then against `reader`. */
function assertReaderAgrees(reader: (text: string) => Verdict, label: string): void {
  for (const c of TEST_CHANGES_CASES) {
    assert.deepEqual(parserVerdict(c.body, 'Test changes'), c.want, `parsePrBody on ${c.name}`);
    assert.deepEqual(reader(c.body), c.want, `${label} on ${c.name}`);
  }
}

test('REQ-DLV-010 red-first testChangesLines agrees with parsePrBody on every Test changes heading form', () => {
  const testChangesLines = exported<(text: string) => string[]>(redFirst, 'testChangesLines');
  assertReaderAgrees((text) => {
    const lines = testChangesLines(text);
    return { present: lines.length > 0, lines };
  }, 'red-first testChangesLines');
});

test('REQ-DLV-010 test-integrity extractTestChanges agrees with parsePrBody on every Test changes heading form', () => {
  const extractTestChanges = exported<(text: string) => string>(testIntegrity, 'extractTestChanges');
  assertReaderAgrees((text) => textVerdict(extractTestChanges(text)), 'test-integrity extractTestChanges');
});

test('REQ-DLV-010 features-diff extractTestChangesSection agrees with parsePrBody on every Test changes heading form', () => {
  const extractTestChangesSection = exported<(text: string) => string>(featuresDiff, 'extractTestChangesSection');
  assertReaderAgrees((text) => textVerdict(extractTestChangesSection(text)), 'features-diff extractTestChangesSection');
});

test('REQ-DLV-010 pr-metadata sectionFindings agrees with parsePrBody on every Test changes heading form', () => {
  const sectionFindings = exported<(text: string) => Finding[]>(prMetadata, 'sectionFindings');
  const [exact] = TEST_CHANGES_CASES;
  assert.ok(exact !== undefined);
  assert.deepEqual(sectionFindings(exact.body), [], 'the exact heading leaves no REQ-PRC-003 finding');
  for (const c of TEST_CHANGES_CASES) {
    const findings = sectionFindings(c.body);
    assert.ok(
      findings.every((f) => f.req === 'REQ-PRC-003'),
      `only REQ-PRC-003 findings on ${c.name}`,
    );
    const missing = findings.some((f) => f.defect.startsWith('missing required section "## Test changes"'));
    assert.equal(parsePrBody(c.body).sections.has('Test changes'), c.want.present, `parsePrBody on ${c.name}`);
    assert.equal(!missing, c.want.present, `pr-metadata sectionFindings on ${c.name}`);
  }
});

// REQ-DLV-010: the review checks and the template check (contract section 5).

test('REQ-DLV-010 pr-review-check parseDocReviewVerdicts reads one-line rows only under the exact Doc review heading', () => {
  const row = '- docs/guide.md: pass';
  const cases: { name: string; body: string; want: [string, string][] }[] = [
    { name: 'the exact heading', body: body('## Summary', 'Text.', '## Doc review', row, '## Compliance review', 'None'), want: [['docs/guide.md', 'pass']] },
    { name: 'a plural heading', body: body('## Summary', 'Text.', '## Doc reviews', row), want: [] },
    { name: 'a level-3 heading', body: body('## Summary', 'Text.', '### Doc review', row), want: [] },
    { name: 'a lowercase heading', body: body('## Summary', 'Text.', '## doc review', row), want: [['docs/guide.md', 'pass']] },
    { name: 'the exact heading inside a fenced block', body: body('## Summary', 'Text.', FENCE, '## Doc review', row, FENCE), want: [] },
    { name: 'the exact heading inside an HTML comment', body: body('## Summary', 'Text.', '<!--', '## Doc review', row, '-->'), want: [] },
  ];
  for (const c of cases) {
    assert.equal(parsePrBody(c.body).sections.has('Doc review'), c.want.length > 0, `parsePrBody on ${c.name}`);
    assert.deepEqual([...parseDocReviewVerdicts(c.body)], c.want, `parseDocReviewVerdicts on ${c.name}`);
  }
  const block = body('## Doc reviews', 'FILE: docs/guide.md', 'VERDICT: pass');
  assert.deepEqual([...parseDocReviewVerdicts(block)], [['docs/guide.md', 'pass']], 'a FILE and VERDICT block counts under any heading');
});

test('REQ-DLV-010 pr-review-check parseComplianceVerdicts reads blocks only under the exact Compliance review heading', () => {
  const block = ['VERDICT: pass', `TARGET: ${RFC_PATH}`, 'AUTHORITIES: RFC-0000, D65ce-019'];
  const found = [{ verdict: 'pass', target: RFC_PATH, authorities: 'RFC-0000, D65ce-019' }];
  const cases: { name: string; body: string; want: typeof found }[] = [
    { name: 'the exact heading', body: body('## Summary', 'Text.', '## Compliance review', ...block), want: found },
    { name: 'a plural heading', body: body('## Summary', 'Text.', '## Compliance reviews', ...block), want: [] },
    { name: 'a level-3 heading', body: body('## Summary', 'Text.', '### Compliance review', ...block), want: [] },
    { name: 'a lowercase heading', body: body('## Summary', 'Text.', '## compliance review', ...block), want: found },
    { name: 'the exact heading inside an HTML comment', body: body('## Summary', 'Text.', '<!--', '## Compliance review', ...block, '-->'), want: [] },
  ];
  for (const c of cases) {
    assert.equal(parsePrBody(c.body).sections.has('Compliance review'), c.want.length > 0, `parsePrBody on ${c.name}`);
    assert.deepEqual(parseComplianceVerdicts(c.body), c.want, `parseComplianceVerdicts on ${c.name}`);
  }
});

/** A valid PR template with `replace` applied to its lines. */
function templateText(replace: Record<string, string | null> = {}): string {
  const lines = [
    '## Summary',
    'Depends on: none',
    'Agent-Session: <full session ID>',
    '## Requirements',
    '## Tests',
    '## Test changes',
    '## Review after',
    '## Evidence',
    '## Doc review',
    '## Compliance review',
    '## AI assistance',
    'Soft size limits: 1500 changed lines, 800 for Tier-3 paths.',
  ];
  return body(
    ...lines.flatMap((line) => {
      const next = replace[line];
      if (next === undefined) return [line];
      return next === null ? [] : [next];
    }),
  );
}

/** The template findings of a temporary repository root holding `text` as its PR template. */
function templateFindings(t: TestContext, text: string): { req: string; message: string }[] {
  const root = tempDir(t, 'viewsesh-pr-body-contract-template-');
  writeFiles(root, { [TEMPLATE]: text });
  return checkPrTemplate(root).findings.map((f) => ({ req: f.req, message: f.message }));
}

test('REQ-DLV-010 repo-check checkPrTemplate requires the six exact headings parsePrBody finds', (t) => {
  const cases: { name: string; text: string; want: string[] }[] = [
    { name: 'the six exact headings', text: templateText(), want: [] },
    { name: 'a heading with extra text', text: templateText({ '## Review after': '## Review after (old -> new)' }), want: ['Review after'] },
    { name: 'a level-3 heading', text: templateText({ '## Test changes': '### Test changes' }), want: ['Test changes'] },
    { name: 'a lowercase heading', text: templateText({ '## Evidence': '## evidence' }), want: [] },
  ];
  for (const c of cases) {
    const parsed = parsePrBody(c.text);
    assert.deepEqual(
      REQUIRED_SECTIONS.filter((name) => !parsed.sections.has(name)),
      c.want,
      `parsePrBody on ${c.name}`,
    );
    const reported = templateFindings(t, c.text).flatMap((f) => {
      const m = /^missing required heading "## ([^"]+)"/.exec(f.message);
      return m === null ? [] : [m[1]];
    });
    assert.deepEqual(reported, c.want, `checkPrTemplate on ${c.name}`);
  }
});

test('REQ-DLV-010 every PR-body consumer imports pr-body.ts and keeps no heading regex or comment stripper of its own', () => {
  const stripper = ["indexOf('<!--'", 'indexOf("<!--"'];
  const all = [...stripper, '#{1,6}'];
  // dependency-gate.ts reads only the body text; its own heading parse reads
  // tool-evaluation records, never a PR body, so only the comment-stripper
  // checks apply to it (contract section 10.5).
  const consumers: [string, string, readonly string[]][] = [
    ['tools/ci/src/pr-metadata.ts', './pr-body.ts', all],
    ['tools/ci/src/red-first.ts', './pr-body.ts', all],
    ['tools/ci/src/test-integrity.ts', './pr-body.ts', all],
    ['tools/ci/src/features-diff.ts', './pr-body.ts', all],
    ['tools/ci/src/dependency-gate.ts', './pr-body.ts', stripper],
    ['tools/md-lint/src/pr-review-check.ts', '../../ci/src/pr-body.ts', all],
    ['tools/repo-check/src/codeowners.ts', '../../ci/src/pr-body.ts', all],
  ];
  const defects: string[] = [];
  for (const [rel, specifier, forbidden] of consumers) {
    const source = fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8');
    if (!source.includes(`from '${specifier}'`) && !source.includes(`from "${specifier}"`)) defects.push(`${rel} does not import ${specifier}`);
    for (const text of forbidden) if (source.includes(text)) defects.push(`${rel} contains ${text}`);
  }
  assert.deepEqual(defects, []);
});

// REQ-DLV-010: doc review entries and compliance blocks come from the module
// (contract section 9.5). Rulings of 65ce-12-2: a FILE and VERDICT block still
// replaces a list or table entry for the same path, and a compliance block in
// a fenced block still counts, the fence lines only delimiting it.

const DOC_REVIEW_BODIES: readonly string[] = [
  body(
    '## Summary',
    'Text.',
    '## Doc review',
    '- docs/a.md: pass',
    '* `docs/b.md` - fixed',
    '1. docs/c.md -> VERDICT: needs-author',
    '2) docs/d.md (pass)',
    'docs/e.md \u{2014} `FIXED`',
    '| docs/f.md | pass |',
    '| `docs/g.md` | VERDICT: fixed |',
  ),
  body('## Summary', 'Text.', '## doc review', '- docs/guide.md: pass'),
  body('## Summary', 'Text.', '## Doc reviews', '- docs/guide.md: pass', '', 'FILE: `docs/guide.md`', 'VERDICT: fixed'),
  body('## Doc review', '- docs/a.md: needs-author', '', '## Evidence', 'VERDICT: pass', 'Note.', 'FILE: docs/a.md'),
  body('## Doc review', '<!-- - docs/hidden.md: pass -->', '- docs/shown.md: pass', '### Doc review', '- docs/sub.md: fixed'),
];

const COMPLIANCE_BLOCK = ['VERDICT: pass', `TARGET: ${RFC_PATH}`, 'AUTHORITIES: RFC-0016, RFC-0015 REQ-PRC-026'];

const COMPLIANCE_BODIES: readonly string[] = [
  body('## Summary', 'Text.', '## Compliance review', ...COMPLIANCE_BLOCK),
  body('## Compliance review', 'VERDICT: fail', `TARGET: ${RFC_PATH}`, '#160 is the earlier pull request', 'AUTHORITIES: RFC-0015'),
  body('## Compliance review', `${FENCE}text`, ...COMPLIANCE_BLOCK, FENCE),
  body('## Compliance review', 'VERDICT: pass', `TARGET: ${RFC_PATH}`, '### Sub', 'AUTHORITIES: RFC-0016'),
  body('## Compliance review', 'VERDICT: pass (round 2)', `TARGET: ${RFC_PATH}`, 'AUTHORITIES: RFC-0016', '', ...COMPLIANCE_BLOCK),
  body('## compliance review', ...COMPLIANCE_BLOCK, '', 'VERDICT: needs-author', 'TARGET: tools/ci/src/pr-body.ts', 'AUTHORITIES: RFC-0000'),
];

const sortedEntries = (map: Map<string, string>): [string, string][] => [...map].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

test('REQ-DLV-010 pr-review-check parseDocReviewVerdicts returns the doc review entries docReviewEntries returns', () => {
  for (const text of DOC_REVIEW_BODIES) {
    assert.deepEqual(
      sortedEntries(parseDocReviewVerdicts(text)),
      sortedEntries(docReviewEntries(text)),
      `parseDocReviewVerdicts and docReviewEntries on:\n${text}`,
    );
  }
  assert.ok(
    DOC_REVIEW_BODIES.every((text) => docReviewEntries(text).size > 0),
    'every body holds an entry the module finds',
  );
});

test('REQ-DLV-010 pr-review-check parseComplianceVerdicts returns the compliance blocks complianceBlocks returns', () => {
  for (const text of COMPLIANCE_BODIES) {
    assert.deepEqual(parseComplianceVerdicts(text), complianceBlocks(text), `parseComplianceVerdicts and complianceBlocks on:\n${text}`);
  }
  assert.ok(
    COMPLIANCE_BODIES.slice(0, 3).every((text) => complianceBlocks(text).length > 0),
    'the counted blocks, the note line and the fenced block are found by the module',
  );
});

/** The names a source file imports from `specifier` (type-only names and aliases resolved to the exported name). */
function importedNames(source: string, specifier: string): string[] {
  const names: string[] = [];
  for (const m of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    if (m[2] !== specifier) continue;
    for (const part of (m[1] ?? '').split(',')) {
      const name =
        part
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]
          ?.trim() ?? '';
      if (name !== '') names.push(name);
    }
  }
  return names;
}

test('REQ-DLV-010 the entry, reason and block readers of pr-review-check, red-first, features-diff and test-integrity are imported from pr-body.ts', () => {
  const wanted: [string, string, string[]][] = [
    ['tools/md-lint/src/pr-review-check.ts', '../../ci/src/pr-body.ts', ['docReviewEntries', 'complianceBlocks']],
    ['tools/ci/src/red-first.ts', './pr-body.ts', ['entryReason', 'isReason']],
    ['tools/ci/src/features-diff.ts', './pr-body.ts', ['entryReason', 'isReason']],
    ['tools/ci/src/test-integrity.ts', './pr-body.ts', ['entryReason', 'isReason']],
  ];
  const defects: string[] = [];
  for (const [rel, specifier, names] of wanted) {
    const imported = importedNames(fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8'), specifier);
    for (const name of names) if (!imported.includes(name)) defects.push(`${rel} does not import ${name} from ${specifier}`);
  }
  assert.deepEqual(defects, []);
});

// REQ-DLV-011: near matches in the consumers' messages (contract sections 3 and 5).

test('REQ-DLV-011 pr-metadata sectionFindings names the near match of the Review after heading of PR 140', () => {
  const sectionFindings = exported<(text: string) => Finding[]>(prMetadata, 'sectionFindings');
  const pr140 = body(
    '## Summary',
    'Moves the update checks.',
    'Depends on: none',
    '## Requirements',
    '- RFC-0016 REQ-DLV-011',
    '## Tests',
    '- npm run check',
    '## Test changes',
    'None',
    '## Review after (old -> new)',
    '- rfcs/0010-updates.md v1.4 -> v1.5',
    '## Evidence',
    'npm run check passes.',
    '## AI assistance',
    'None',
  );
  assert.deepEqual(sectionFindings(pr140), [
    {
      req: 'REQ-PRC-003',
      defect: 'missing required section "## Review after": found "## Review after (old -> new)"; the heading is "## Review after"',
      action: 'Populate "## Review after" (or write "None") before merging.',
    },
  ]);
});

test('REQ-DLV-011 checkPrDocReviews ends a missing-verdict reason with the near match of the Doc review heading', () => {
  const action = 'Run agents/prompts/doc-reviewer.md independently on docs/guide.md and record its verdict (pass or fixed) in the PR body under ## Doc review.';
  const plural = checkPrDocReviews({
    changedFiles: ['docs/guide.md'],
    prBody: body('## Summary', 'Adds a guide.', '## Doc reviews', '- docs/guide.md: pass'),
    root: REPO_ROOT,
  });
  assert.deepEqual(plural.findings, [
    {
      file: 'docs/guide.md',
      reason: 'docs/guide.md changed in this pull request without a doc-review verdict in the PR body; found "## Doc reviews"; the heading is "## Doc review"',
      action,
    },
  ]);
  const exact = checkPrDocReviews({
    changedFiles: ['docs/guide.md'],
    prBody: body('## Summary', 'Adds a guide.', '## Doc review', '- docs/other.md: pass', '### Doc reviews'),
    root: REPO_ROOT,
  });
  assert.deepEqual(exact.findings, [
    { file: 'docs/guide.md', reason: 'docs/guide.md changed in this pull request without a doc-review verdict in the PR body', action },
  ]);
});

test('REQ-DLV-011 checkPrComplianceReview ends a missing-verdict reason with the near match of the Compliance review heading', () => {
  const result = checkPrComplianceReview({
    changedFiles: [RFC_PATH],
    prBody: body('## Summary', 'Adds RFC-0016.', '## Compliance reviews', 'VERDICT: pass', `TARGET: ${RFC_PATH}`, 'AUTHORITIES: RFC-0000'),
    root: REPO_ROOT,
  });
  assert.deepEqual(result.findings, [
    {
      triggerFiles: [RFC_PATH],
      reason: `PR touches compliance-gated path(s) (${RFC_PATH}) without a passing compliance-verifier verdict block in the PR body; found "## Compliance reviews"; the heading is "## Compliance review"`,
      action:
        'Run agents/prompts/compliance-verifier.md independently, resolve any blocking findings, and record its VERDICT: pass block (TARGET: and AUTHORITIES:) under ## Compliance review.',
    },
  ]);
});

test('REQ-DLV-011 checkPrTemplate names a missing heading with its near match', (t) => {
  assert.deepEqual(templateFindings(t, templateText({ '## Review after': '## Review after (old -> new)' })), [
    {
      req: 'REQ-PRC-005',
      message: `missing required heading "## Review after": found "## Review after (old -> new)"; the heading is "## Review after"; ${TEMPLATE_REMEDIATION}`,
    },
  ]);
  assert.deepEqual(templateFindings(t, templateText({ '## Evidence': null })), [
    { req: 'REQ-PRC-005', message: `missing required heading "## Evidence"; ${TEMPLATE_REMEDIATION}` },
  ]);
});

test('REQ-DLV-011 pr-metadata sectionFindings names a bold line and a misspelt heading as near matches of a missing Evidence section', () => {
  const sectionFindings = exported<(text: string) => Finding[]>(prMetadata, 'sectionFindings');
  const evidence = (line: string): Finding[] => [
    {
      req: 'REQ-PRC-003',
      defect: `missing required section "## Evidence": found "${line}"; the heading is "## Evidence"`,
      action: 'Populate "## Evidence" with substantive text (not "None") before merging.',
    },
  ];
  for (const line of ['**Evidence**', '## Evidense']) {
    const text = body(
      '## Summary',
      'Adds the parser.',
      'Depends on: none',
      '## Requirements',
      '- RFC-0016 REQ-DLV-011',
      '## Tests',
      '- npm run check',
      '## Test changes',
      'None',
      '## Review after',
      'None',
      line,
      '- `npm run check`: pass',
      '## AI assistance',
      'None',
    );
    assert.deepEqual(sectionFindings(text), evidence(line), `near match ${line}`);
  }
});

// REQ-DLV-012: both body-file flag spellings in every script that reads a PR body
// (contract section 5). Each script runs offline against a throwaway repository
// with arguments that make it exit at once.

type Run = { status: number | null; stdout: string; stderr: string };

const script = (...rel: string[]): string => path.join(REPO_ROOT, 'tools', ...rel);
const PR_METADATA = script('ci', 'src', 'pr-metadata.ts');
const RED_FIRST = script('ci', 'src', 'red-first.ts');
const TEST_INTEGRITY = script('ci', 'src', 'test-integrity.ts');
const FEATURES_DIFF = script('ci', 'src', 'features-diff.ts');
const DEPENDENCY_GATE = script('ci', 'src', 'dependency-gate.ts');
const PR_REVIEW_CHECK = script('md-lint', 'src', 'pr-review-check.ts');

const VALID_BODY = body(
  '## Summary',
  'Adds the contract test.',
  'Depends on: none',
  `Agent-Session: ${SESSION}`,
  '## Requirements',
  '- RFC-0016 REQ-DLV-012',
  '## Tests',
  '- npm run check',
  '## Test changes',
  'None',
  '## Review after',
  'None',
  '## Evidence',
  'npm run check passes.',
  '## Doc review',
  '- docs/guide.md: pass',
  '## Compliance review',
  'None',
  '## AI assistance',
  'Harness: agy/1.5.28',
  'Model: gemini-4',
  'Scope: Contract test for body-file flag spellings.',
);

function runScript(file: string, args: readonly string[]): Run {
  const env = Object.fromEntries(Object.entries(cleanEnv()).filter(([key]) => !DROPPED_ENV.has(key)));
  const r = spawnSync(process.execPath, [file, ...args], { cwd: REPO_ROOT, env, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.error, undefined, `script did not run: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const show = (r: Run): string => `status=${r.status}\nstdout=${r.stdout}\nstderr=${r.stderr}`;

/** A PR body file holding VALID_BODY, removed after the test. */
function bodyFile(t: TestContext): string {
  const file = path.join(tempDir(t, 'viewsesh-pr-body-contract-'), 'pr-body.md');
  fs.writeFileSync(file, VALID_BODY);
  return file;
}

/** Arguments that compare HEAD with itself in a throwaway repository. */
function gitRangeArgs(t: TestContext): string[] {
  return ['--base', 'HEAD', '--head', 'HEAD', '--repo', fixtureRepo(t)];
}

/** Runs `file` once with each flag spelling; both are accepted and mean the same. */
function assertAcceptsBothFlags(file: string, args: readonly string[], bodyPath: string): void {
  const runs = BODY_FLAGS.map((flag) => ({ flag, run: runScript(file, [...args, flag, bodyPath]) }));
  for (const { flag, run } of runs) {
    assert.doesNotMatch(run.stderr, UNKNOWN_OPTION_RE, `${flag}: ${show(run)}`);
    assert.notEqual(run.status, 2, `${flag}: ${show(run)}`);
    assert.equal(run.status, 0, `${flag}: ${show(run)}`);
  }
  assert.deepEqual(runs[1]?.run, runs[0]?.run, 'both spellings give the same result');
}

/** Runs `file` with both flag spellings naming two different files; a usage error that names both. */
function assertRejectsBothFlags(file: string, args: readonly string[], bodyPath: string, otherPath: string): void {
  assert.notEqual(path.resolve(bodyPath), path.resolve(otherPath), 'the two flags name different files');
  const run = runScript(file, [...args, '--body-file', bodyPath, '--pr-body-file', otherPath]);
  assert.doesNotMatch(run.stderr, UNKNOWN_OPTION_RE, show(run));
  assert.equal(run.status, 2, show(run));
  assert.ok(run.stderr.includes(BOTH_FLAGS_MESSAGE), show(run));
}

/** Runs `file` with both flag spellings naming the same file; it exits as with one flag (contract section 9.3). */
function assertAcceptsSamePathTwice(file: string, args: readonly string[], bodyPath: string): void {
  const one = runScript(file, [...args, '--body-file', bodyPath]);
  const both = runScript(file, [...args, '--body-file', bodyPath, '--pr-body-file', bodyPath]);
  assert.ok(!both.stderr.includes(BOTH_FLAGS_MESSAGE), show(both));
  assert.notEqual(both.status, 2, show(both));
  assert.equal(both.status, one.status, `one flag: ${show(one)}\nboth flags: ${show(both)}`);
}

test('REQ-DLV-012 pr-metadata accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(PR_METADATA, [], bodyFile(t));
});

test('REQ-DLV-012 pr-metadata rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(PR_METADATA, [], bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 pr-metadata accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(PR_METADATA, [], bodyFile(t));
});

test('REQ-DLV-012 red-first accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(RED_FIRST, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 red-first rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(RED_FIRST, gitRangeArgs(t), bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 red-first accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(RED_FIRST, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 test-integrity accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(TEST_INTEGRITY, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 test-integrity rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(TEST_INTEGRITY, gitRangeArgs(t), bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 test-integrity accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(TEST_INTEGRITY, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 features-diff accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(FEATURES_DIFF, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 features-diff rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(FEATURES_DIFF, gitRangeArgs(t), bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 features-diff accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(FEATURES_DIFF, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 dependency-gate accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(DEPENDENCY_GATE, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 dependency-gate rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(DEPENDENCY_GATE, gitRangeArgs(t), bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 dependency-gate accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(DEPENDENCY_GATE, gitRangeArgs(t), bodyFile(t));
});

test('REQ-DLV-012 pr-review-check accepts --body-file and --pr-body-file with the same meaning', (t) => {
  assertAcceptsBothFlags(PR_REVIEW_CHECK, ['--file', 'docs/guide.md'], bodyFile(t));
});

test('REQ-DLV-012 pr-review-check rejects --body-file and --pr-body-file together', (t) => {
  assertRejectsBothFlags(PR_REVIEW_CHECK, ['--file', 'docs/guide.md'], bodyFile(t), bodyFile(t));
});

test('REQ-DLV-012 pr-review-check accepts --body-file and --pr-body-file naming the same file as one flag', (t) => {
  assertAcceptsSamePathTwice(PR_REVIEW_CHECK, ['--file', 'docs/guide.md'], bodyFile(t));
});

// REQ-DLV-002: each item features-diff, test-integrity or red-first flags is
// declared only by a Test changes entry that names it with a reason of at
// least five characters that is no placeholder (contract section 9.4).

const PKG = '{"type":"module"}\n';
const reasonDefect = (item: string): string => `${item}: listed under "## Test changes" without a reason of at least five characters`;
const reasonAction = (item: string): string => `write "- ${item}: <reason>" under "## Test changes"`;

/** A PR body file holding `text`, removed after the test. */
function textFile(t: TestContext, text: string): string {
  const file = path.join(tempDir(t, 'viewsesh-pr-body-contract-reason-'), 'pr-body.md');
  fs.writeFileSync(file, text);
  return file;
}

/** A Test changes section holding the one entry `entry`. */
const testChanges = (entry: string): string => body('## Test changes', entry);

function assertMissingReason(run: Run, item: string): void {
  assert.equal(run.status, 1, show(run));
  assert.ok(run.stderr.includes(reasonDefect(item)), show(run));
  assert.ok(run.stderr.includes(reasonAction(item)), show(run));
}

/** docs/features.json holding one failing synthetic feature per ID (mapping the feature prefix to its requirement ID and test path). */
function featuresDoc(ids: readonly string[]): string {
  const features = ids.map((id) => ({
    id,
    title: `Feature ${id}`,
    requirements: [id.replace(/^F-/, 'REQ-')],
    status: 'failing',
    tests: [`tools/ci/test/${id}.test.ts`],
  }));
  return `${JSON.stringify({ version: 1, features }, null, 2)}\n`;
}

/** Compare the same synthetic changes against independent PR body declarations. */
function declarations(t: TestContext, script: string, initial: Record<string, string>, changes: Record<string, string>) {
  const repo = fixtureRepo(t, { 'package.json': PKG, ...initial });
  const base = head(repo);
  newBranch(repo, 'feature/declarations');
  const tip = commitFiles(repo, changes, 'test: synthetic changes');
  return (entry: string) => runScript(script, ['--repo', repo, '--base', base, '--head', tip, '--body-file', textFile(t, testChanges(entry))]);
}

function assertRejectedEntries(run: (entry: string) => Run, entries: string[], items: string[]): void {
  const accepted = [];
  for (const entry of entries) {
    const result = run(entry);
    if (result.status === 0) {
      accepted.push(entry);
      continue;
    }
    assert.equal(result.status, 1, show(result));
    for (const item of items) assert.ok(result.stderr.includes(item), show(result));
    assert.match(result.stderr, /Test changes/);
    assert.match(result.stderr, /reason/i);
  }
  assert.deepEqual(accepted, [], 'each flagged item needs its own complete name and reason');
}

test('REQ-DLV-002 features-diff rejects adjacent feature IDs as reasons for each other', (t) => {
  const ids = ['F-TST-001', 'F-TST-002'];
  const run = declarations(t, FEATURES_DIFF, { 'docs/features.json': featuresDoc(ids) }, { 'docs/features.json': featuresDoc([]) });
  const declared = run('- F-TST-001: retired fixture per D2ffd-001\n- F-TST-002: merged coverage per D2ffd-001');
  assert.equal(declared.status, 0, show(declared));
  assertRejectedEntries(run, ['- F-TST-001 F-TST-002', '- F-TST-001 F-TST-002: retired together', '- F-TST-0010: different feature'], ids);
});

const syntheticTest = (name: string, skip = false): string => `import { test } from 'node:test';\ntest${skip ? '.skip' : ''}('${name}', () => {});\n`;

test('REQ-DLV-002 test-integrity rejects adjacent test paths or names as reasons', (t) => {
  const files = { 'test/new.test.ts': syntheticTest('new example', true), 'test/old.test.ts': syntheticTest('old example', true) };
  const run = declarations(t, TEST_INTEGRITY, {}, files);
  const declared = run('- new example: temporary skip\n- `test/old.test.ts`: temporary skip');
  assert.equal(declared.status, 0, show(declared));
  assertRejectedEntries(run, ['- test/new.test.ts test/old.test.ts', '- new example old example'], Object.keys(files));
});

test('REQ-DLV-002 test-integrity requires complete file paths and test names', (t) => {
  const file = 'test/new.test.ts';
  const run = declarations(t, TEST_INTEGRITY, {}, { [file]: syntheticTest('new example', true) });
  const declared = run('- test/new.test.ts: temporary skip');
  assert.equal(declared.status, 0, show(declared));
  assertRejectedEntries(
    run,
    [
      '- different/test/new.test.ts: temporary skip',
      '- test/new.test.ts.bak: temporary skip',
      '- renew example: temporary skip',
      '- new examples: temporary skip',
    ],
    [file],
  );
});

test('REQ-DLV-002 red-first rejects adjacent requirement IDs and test paths as reasons', (t) => {
  const files = { 'test/a.test.ts': syntheticTest('REQ-DEMO-011 first'), 'test/b.test.ts': syntheticTest('REQ-DEMO-012 second') };
  const run = declarations(t, RED_FIRST, {}, files);
  const declared = run('- REQ-DEMO-011: previously covered\n- REQ-DEMO-012 second: existing coverage');
  assert.equal(declared.status, 0, show(declared));
  assertRejectedEntries(run, ['- REQ-DEMO-011 REQ-DEMO-012', '- test/a.test.ts test/b.test.ts'], ['REQ-DEMO-011 first', 'REQ-DEMO-012 second']);
});

test('REQ-DLV-002 red-first requires complete test paths and requirement IDs', (t) => {
  const run = declarations(t, RED_FIRST, {}, { 'test/new.test.ts': syntheticTest('REQ-DEMO-011 first') });
  const declared = run('- `test/new.test.ts`: existing coverage');
  assert.equal(declared.status, 0, show(declared));
  assertRejectedEntries(
    run,
    [
      '- different/test/new.test.ts: existing coverage',
      '- test/new.test.ts.bak: existing coverage',
      '- REQ-DEMO-0110: existing coverage',
      '- OTHER-REQ-DEMO-011: existing coverage',
    ],
    ['REQ-DEMO-011 first'],
  );
});

test('REQ-DLV-002 features-diff fails a removed feature listed under Test changes without a reason of five characters', (t) => {
  const repo = fixtureRepo(t, { 'docs/features.json': featuresDoc(['F-TST-001', 'F-TST-002']) });
  const base = head(repo);
  newBranch(repo, 'feature/retire');
  const tip = commitFiles(repo, { 'docs/features.json': featuresDoc(['F-TST-002']) }, 'retire F-TST-001');
  const args = ['--repo', repo, '--base', base, '--head', tip, '--body-file'];
  for (const entry of ['- F-TST-001', '- F-TST-001: tbd', '- `F-TST-001`: n/a']) {
    assertMissingReason(runScript(FEATURES_DIFF, [...args, textFile(t, testChanges(entry))]), 'F-TST-001');
  }
  const declared = runScript(FEATURES_DIFF, [...args, textFile(t, testChanges('- F-TST-001: retired feature per D2ffd-001'))]);
  assert.equal(declared.status, 0, show(declared));
});

test('REQ-DLV-002 test-integrity fails a flagged test file listed under Test changes without a reason of five characters', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  newBranch(repo, 'feature/skip');
  const skipped = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest.skip('REQ-DEMO-020 s', () => { assert.ok(true); });\n";
  commitFiles(repo, { 'test/new.test.ts': skipped }, 'test: skip a new test');
  const args = ['--repo', repo, '--base', base, '--body-file'];
  for (const entry of ['- test/new.test.ts', '- `test/new.test.ts`: todo']) {
    assertMissingReason(runScript(TEST_INTEGRITY, [...args, textFile(t, testChanges(entry))]), 'test/new.test.ts');
  }
  const declared = runScript(TEST_INTEGRITY, [...args, textFile(t, testChanges('- test/new.test.ts: temporary skip'))]);
  assert.equal(declared.status, 0, show(declared));
});

test('REQ-DLV-002 red-first exempts a requirement test that never failed only when its Test changes entry gives a reason', (t) => {
  const repo = fixtureRepo(t, { 'package.json': PKG });
  const base = head(repo);
  newBranch(repo, 'feature/late-test');
  const passing =
    "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('REQ-DEMO-001 adds', () => { assert.equal(1 + 1, 2); });\n";
  commitFiles(repo, { 'test/calc.test.ts': passing }, 'test: add a test that passes at once');
  const args = ['--repo', repo, '--base', base, '--body-file'];
  for (const entry of ['- REQ-DEMO-001', '- REQ-DEMO-001: tbd']) {
    const run = runScript(RED_FIRST, [...args, textFile(t, testChanges(entry))]);
    assert.equal(run.status, 1, show(run));
    assert.ok(run.stderr.includes('REQ-DEMO-001 adds'), show(run));
  }
  const exempt = runScript(RED_FIRST, [...args, textFile(t, testChanges('- REQ-DEMO-001: written after the code it covers'))]);
  assert.equal(exempt.status, 0, show(exempt));
});
