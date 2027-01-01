// Unit tests for the shared PR-body parser (tools/ci/src/pr-body.ts):
// RFC-0016 REQ-DLV-001 (body grammar and the one HTML-comment stripper),
// REQ-DLV-002 (section content), REQ-DLV-011 (near-match messages) and
// REQ-DLV-012 (body-file flag helpers) and REQ-DLV-010 (Test changes entries,
// doc review entries and compliance blocks from the one module), D65ce-020.
// Until RFC-0016 lands, the specification is mission 65ce-12-2's shared
// contract v1.1, sections 1 to 4 as amended by section 9 (RFC-0016 v1.2 rows
// REQ-DLV-001, 002, 010 to 012 and Design "Pull request contract").
// The bodies of PRs 139, 140 and 141 come from note 65ce-7, section 3.2.

import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { parseArgs } from 'node:util';
import {
  atxHeading,
  BODY_FILE_OPTIONS,
  bodyFileFromArgs,
  complianceBlocks,
  docReviewEntries,
  entryReason,
  exactSectionHeading,
  isReason,
  missingSectionMessage,
  nearMatchMessage,
  type ParsedPrBody,
  parsePrBody,
  REQUIRED_SECTIONS,
  rfcReviewBlockDefects,
  rfcReviewBlocks,
  type SectionName,
  sectionContentDefects,
  stripHtmlComments,
  testChangesEntries,
} from '../src/pr-body.ts';

const SESSION = '893905db-e5cc-48d2-b2c4-38739ec640ff';
const FENCE = '```';

/** Joins lines into a body with a final newline. */
const body = (...lines: string[]): string => `${lines.join('\n')}\n`;

/** The non-blank lines of a section as written; blank lines are left to the implementation. */
function content(parsed: ParsedPrBody, name: SectionName): string[] | undefined {
  return parsed.sections.get(name)?.filter((line) => line.trim() !== '');
}

/** The section names that have an exact heading, sorted. */
function sectionNames(parsed: ParsedPrBody): string[] {
  return [...parsed.sections.keys()].sort();
}

function parseBodyFileArgs(args: string[]): Record<string, unknown> {
  return parseArgs({ args, strict: true, allowPositionals: false, options: { ...BODY_FILE_OPTIONS, help: { type: 'boolean', short: 'h' } } }).values;
}

// REQ-DLV-001: the one HTML-comment stripper (contract section 2).

test('REQ-DLV-001 stripHtmlComments removes every closed comment span and keeps the text around it', () => {
  assert.equal(stripHtmlComments('plain text'), 'plain text');
  assert.equal(stripHtmlComments('a<!-- one -->b<!-- two -->c'), 'abc');
  assert.equal(stripHtmlComments('keep\n<!--\n## Evidence\nDepends on: #9\n-->\nafter'), 'keep\n\nafter');
  assert.equal(stripHtmlComments('a-->b'), 'a-->b');
});

test('REQ-DLV-001 stripHtmlComments drops the rest of the text after an unclosed comment opener', () => {
  assert.equal(stripHtmlComments('keep this<!-- never closed\n## Summary\nmore'), 'keep this');
  assert.equal(stripHtmlComments('<!-- a -->kept<!-- b'), 'kept');
});

test('REQ-DLV-001 stripHtmlComments ends a nested-looking comment at the first closer', () => {
  assert.equal(stripHtmlComments('a<!-- x <!-- y -->b-->c'), 'ab-->c');
});

// REQ-DLV-001: heading grammar (contract section 1).

test('REQ-DLV-001 exactSectionHeading accepts only level-2 headings whose title equals a required name', () => {
  assert.equal(exactSectionHeading('## Summary'), 'Summary');
  assert.equal(exactSectionHeading('## Test changes'), 'Test changes');
  assert.equal(exactSectionHeading('## Review after'), 'Review after');
  assert.equal(exactSectionHeading('## Evidence'), 'Evidence');
  assert.equal(exactSectionHeading('## Doc review'), 'Doc review');
  assert.equal(exactSectionHeading('## Compliance review'), 'Compliance review');
  for (const line of [
    '### Summary',
    '# Summary',
    '####### Summary',
    '##Summary',
    '## Summary:',
    '## Summary#',
    '## Review after (old -> new)',
    '## Doc reviews',
    '## Reviews',
    'Summary',
  ]) {
    assert.equal(exactSectionHeading(line), undefined, line);
  }
});

test('REQ-DLV-001 exactSectionHeading strips a closing hash run, surrounding whitespace and a tab separator', () => {
  assert.equal(exactSectionHeading('## Summary ##'), 'Summary');
  assert.equal(exactSectionHeading('## Evidence #'), 'Evidence');
  assert.equal(exactSectionHeading('   ## Test changes   '), 'Test changes');
  assert.equal(exactSectionHeading('##\tReview after'), 'Review after');
  assert.equal(exactSectionHeading('## Doc review\t##\t'), 'Doc review');
});

test('REQ-DLV-001 exactSectionHeading ignores letter case and returns the canonical section name', () => {
  assert.equal(exactSectionHeading('## summary'), 'Summary');
  assert.equal(exactSectionHeading('## test CHANGES'), 'Test changes');
  assert.equal(exactSectionHeading('## Review After'), 'Review after');
  assert.equal(exactSectionHeading('## EVIDENCE ##'), 'Evidence');
  assert.equal(exactSectionHeading('## doc Review'), 'Doc review');
  assert.equal(exactSectionHeading('## COMPLIANCE REVIEW'), 'Compliance review');
  for (const line of ['### summary', '## summary:', '## review after (old -> new)', '## doc reviews', '## EVIDENCES', '# COMPLIANCE REVIEW']) {
    assert.equal(exactSectionHeading(line), undefined, line);
  }
});

test('REQ-DLV-001 parsePrBody opens a section for an exact heading in any letter case and keys it by the canonical name', () => {
  const parsed = parsePrBody(body('## SUMMARY', 'Adds it.', '## test changes', 'None', '## Evidence', 'CI green.', '## evidence', 'second run.'));
  assert.deepEqual(content(parsed, 'Summary'), ['Adds it.']);
  assert.deepEqual(content(parsed, 'Test changes'), ['None']);
  assert.deepEqual(content(parsed, 'Evidence'), ['CI green.', 'second run.']);
  assert.deepEqual(sectionNames(parsed), ['Evidence', 'Summary', 'Test changes']);
  assert.deepEqual(parsed.nearMisses, []);
});

test('REQ-DLV-001 parsePrBody collects each exact section until the next level-1 or level-2 heading', () => {
  const parsed = parsePrBody(
    body(
      'Intro before any heading',
      '## Summary',
      'Adds the parser.',
      '  Indented line stays untrimmed.',
      '### Details',
      'Detail line.',
      '## Notes',
      'Not in any required section.',
      '## Test changes',
      'None',
      '# Appendix',
      'Appendix text.',
      '## Evidence',
      'node --test passes.',
    ),
  );
  assert.deepEqual(content(parsed, 'Summary'), ['Adds the parser.', '  Indented line stays untrimmed.', '### Details', 'Detail line.']);
  assert.deepEqual(content(parsed, 'Test changes'), ['None']);
  assert.deepEqual(content(parsed, 'Evidence'), ['node --test passes.']);
  assert.deepEqual(sectionNames(parsed), ['Evidence', 'Summary', 'Test changes']);
});

test('REQ-DLV-001 parsePrBody appends the lines of a repeated exact heading to the same section', () => {
  const parsed = parsePrBody(body('## Evidence', 'first run', '## Notes', 'other', '## Evidence ##', 'second run'));
  assert.deepEqual(content(parsed, 'Evidence'), ['first run', 'second run']);
  assert.deepEqual(sectionNames(parsed), ['Evidence']);
});

test('REQ-DLV-001 parsePrBody reads no heading or field inside a fenced block and keeps the fence in its section', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Before the fence.',
      `${FENCE}md`,
      '## Evidence',
      'Depends on: #99',
      FENCE,
      'After the fence.',
      '~~~~',
      '## Review after',
      FENCE,
      'Agent-Session: inside-tilde-fence-0001',
      '~~~~',
      'Depends on: none',
    ),
  );
  assert.deepEqual(content(parsed, 'Summary'), [
    'Before the fence.',
    `${FENCE}md`,
    '## Evidence',
    'Depends on: #99',
    FENCE,
    'After the fence.',
    '~~~~',
    '## Review after',
    FENCE,
    'Agent-Session: inside-tilde-fence-0001',
    '~~~~',
    'Depends on: none',
  ]);
  assert.deepEqual(sectionNames(parsed), ['Summary']);
  assert.deepEqual(parsed.depends, ['none']);
  assert.deepEqual(parsed.sessions, []);
});

test('REQ-DLV-001 parsePrBody keeps a fence open until a closer of the same character at least as long', () => {
  const parsed = parsePrBody(body('## Summary', '````', FENCE, '## Evidence', '````', '## Evidence', 'Ran the tests.'));
  assert.deepEqual(content(parsed, 'Summary'), ['````', FENCE, '## Evidence', '````']);
  assert.deepEqual(content(parsed, 'Evidence'), ['Ran the tests.']);
});

test('REQ-DLV-001 a marker followed by text keeps headings and fields fenced until a bare closer', () => {
  for (const marker of ['~~~~', '````']) {
    for (const suffix of ['txt', '  txt']) {
      for (const extra of ['', marker[0]]) {
        const run = marker + extra;
        const parsed = parsePrBody(
          body(
            marker,
            run + suffix,
            '## Summary',
            'Depends on: none',
            'Agent-Session: hidden',
            run + ' \t',
            '## Evidence',
            'Depends on: #14',
            `Agent-Session: ${SESSION}`,
          ),
        );
        assert.deepEqual(
          { headings: sectionNames(parsed), depends: parsed.depends, sessions: parsed.sessions },
          { headings: ['Evidence'], depends: ['#14'], sessions: [SESSION] },
          `inside ${marker}, encountered ${run}${suffix}`,
        );
      }
    }
  }
});

test('REQ-DLV-001 parsePrBody treats the rest of the body as fenced after an unclosed fence', () => {
  const parsed = parsePrBody(body('## Summary', 'Text.', FENCE, '## Evidence', 'Depends on: #5'));
  assert.deepEqual(content(parsed, 'Summary'), ['Text.', FENCE, '## Evidence', 'Depends on: #5']);
  assert.deepEqual(sectionNames(parsed), ['Summary']);
  assert.deepEqual(parsed.depends, []);
});

test('REQ-DLV-001 parsePrBody removes HTML comments and CRLF line ends before parsing', () => {
  const parsed = parsePrBody(
    [
      '<!-- template note: ## Evidence goes below -->',
      '## Summary',
      'Real summary.<!-- hidden -->',
      '<!--',
      '## Review after',
      'Depends on: #7',
      '-->',
      '## Evidence',
      'CI green.',
      '',
    ].join('\r\n'),
  );
  assert.deepEqual(content(parsed, 'Summary'), ['Real summary.']);
  assert.deepEqual(content(parsed, 'Evidence'), ['CI green.']);
  assert.equal(
    parsed.sections.get('Summary')?.some((line) => line.includes('\r')),
    false,
  );
  assert.deepEqual(sectionNames(parsed), ['Evidence', 'Summary']);
  assert.deepEqual(parsed.depends, []);
});

test('REQ-DLV-001 parsePrBody reads Depends on and Agent-Session fields anywhere outside fences and headings', () => {
  const parsed = parsePrBody(
    body(
      'Depends on: #12',
      '## Summary',
      `- **Agent-Session:** ${SESSION} (first)`,
      'Summary text.',
      '## Evidence',
      '* depends on: #13 (merged)',
      '+ AGENT-SESSION: opaque-session-token-01',
      '**Depends on:** none',
      '## Depends on: #14',
    ),
  );
  assert.deepEqual(parsed.depends, ['#12', '#13 (merged)', 'none']);
  assert.deepEqual(parsed.sessions, [`${SESSION} (first)`, 'opaque-session-token-01']);
  assert.deepEqual(content(parsed, 'Summary'), [`- **Agent-Session:** ${SESSION} (first)`, 'Summary text.']);
});

// REQ-DLV-011: near matches (contract section 3).

test('REQ-DLV-011 parsePrBody lists heading near matches in body order with the trimmed line as written', () => {
  const parsed = parsePrBody(
    body(
      '## Review after (old -> new)',
      'x',
      '  ## Test changes:  ',
      '### Test changes',
      '## test changes',
      '## Doc reviews',
      '# Compliance review',
      '## Summary:',
      '## Summary',
      '## Evidence ##',
    ),
  );
  assert.deepEqual(parsed.nearMisses, [
    { section: 'Review after', line: '## Review after (old -> new)' },
    { section: 'Test changes', line: '## Test changes:' },
    { section: 'Test changes', line: '### Test changes' },
    { section: 'Doc review', line: '## Doc reviews' },
    { section: 'Compliance review', line: '# Compliance review' },
    { section: 'Summary', line: '## Summary:' },
  ]);
});

test('REQ-DLV-011 parsePrBody lists every non-heading line whose normal form starts with a section name, colon or not', () => {
  const parsed = parsePrBody(
    body(
      'Test changes: none',
      '**Test changes:** none',
      '- Evidence: CI green',
      '`Review after`: nothing',
      'Summary of the change without a colon',
      'Evidence shows the fix works',
      'Depends on: none',
    ),
  );
  assert.deepEqual(parsed.nearMisses, [
    { section: 'Test changes', line: 'Test changes: none' },
    { section: 'Test changes', line: '**Test changes:** none' },
    { section: 'Evidence', line: '- Evidence: CI green' },
    { section: 'Summary', line: 'Summary of the change without a colon' },
    { section: 'Evidence', line: 'Evidence shows the fix works' },
  ]);
  assert.deepEqual(parsed.depends, ['none']);
});

test('REQ-DLV-011 parsePrBody ignores near matches inside fences, HTML comments and exact headings', () => {
  const parsed = parsePrBody(
    body('## Summary', '<!-- ## Review after (old -> new) -->', FENCE, '## Test changes:', 'Evidence: inside fence', FENCE, '## Evidence', 'CI green.'),
  );
  assert.deepEqual(content(parsed, 'Summary'), [FENCE, '## Test changes:', 'Evidence: inside fence', FENCE]);
  assert.deepEqual(sectionNames(parsed), ['Evidence', 'Summary']);
  assert.deepEqual(parsed.nearMisses, []);
});

test('REQ-DLV-011 parsePrBody finds no near match for an unrelated heading such as the Reviews heading of PR 141', () => {
  const parsed = parsePrBody(body('## Summary', 'Text.', '## Reviews', 'REVIEWS', '## Evidence', 'CI green.'));
  assert.deepEqual(content(parsed, 'Summary'), ['Text.']);
  assert.deepEqual(content(parsed, 'Evidence'), ['CI green.']);
  assert.equal(parsed.sections.has('Doc review'), false);
  assert.deepEqual(parsed.nearMisses, []);
  assert.equal(missingSectionMessage(parsed, 'Doc review'), 'missing required section "## Doc review"');
});

test('REQ-DLV-011 nearMatchMessage names the line found and the exact heading', () => {
  assert.equal(
    nearMatchMessage({ section: 'Review after', line: '## Review after (old -> new)' }),
    'found "## Review after (old -> new)"; the heading is "## Review after"',
  );
  assert.equal(
    nearMatchMessage({ section: 'Test changes', line: '**Test changes:** none' }),
    'found "**Test changes:** none"; the heading is "## Test changes"',
  );
});

test('REQ-DLV-011 missingSectionMessage appends the first near match of that section in body order', () => {
  const parsed: ParsedPrBody = {
    sections: new Map(),
    depends: [],
    sessions: [],
    nearMisses: [
      { section: 'Test changes', line: 'Test changes: none' },
      { section: 'Review after', line: '## Review after (old -> new)' },
      { section: 'Review after', line: 'Review after: none' },
    ],
  };
  assert.equal(
    missingSectionMessage(parsed, 'Review after'),
    'missing required section "## Review after": found "## Review after (old -> new)"; the heading is "## Review after"',
  );
  assert.equal(
    missingSectionMessage(parsed, 'Test changes'),
    'missing required section "## Test changes": found "Test changes: none"; the heading is "## Test changes"',
  );
  assert.equal(missingSectionMessage(parsed, 'Evidence'), 'missing required section "## Evidence"');
});

test('REQ-DLV-011 sectionContentDefects reports no near match when the exact section exists', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Review after: see below',
      '## Requirements',
      '- RFC-0016 REQ-DLV-011',
      '## Tests',
      '- npm run check',
      '## Test changes',
      'None',
      '## Review after',
      'None',
      '## Evidence',
      'npm run check passes.',
      '## AI assistance',
      'None',
    ),
  );
  assert.deepEqual(parsed.nearMisses, [{ section: 'Review after', line: 'Review after: see below' }]);
  assert.deepEqual(sectionContentDefects(parsed), []);
});

// REQ-DLV-011: near matches as contract v1.1 section 9.2 defines them (RFC-0016
// "Pull request contract", "Near match").

test('REQ-DLV-011 parsePrBody finds the four near-match examples of the RFC pull request contract', () => {
  const parsed = parsePrBody(body('## Review after (old -> new)', 'x', '## Test changes:', '**Evidence**', '### Doc reviews'));
  assert.deepEqual(parsed.nearMisses, [
    { section: 'Review after', line: '## Review after (old -> new)' },
    { section: 'Test changes', line: '## Test changes:' },
    { section: 'Evidence', line: '**Evidence**' },
    { section: 'Doc review', line: '### Doc reviews' },
  ]);
  assert.equal(
    missingSectionMessage(parsed, 'Review after'),
    'missing required section "## Review after": found "## Review after (old -> new)"; the heading is "## Review after"',
  );
  assert.equal(
    missingSectionMessage(parsed, 'Test changes'),
    'missing required section "## Test changes": found "## Test changes:"; the heading is "## Test changes"',
  );
  assert.equal(missingSectionMessage(parsed, 'Evidence'), 'missing required section "## Evidence": found "**Evidence**"; the heading is "## Evidence"');
  assert.equal(
    missingSectionMessage(parsed, 'Doc review'),
    'missing required section "## Doc review": found "### Doc reviews"; the heading is "## Doc review"',
  );
  assert.equal(missingSectionMessage(parsed, 'Summary'), 'missing required section "## Summary"');
});

test('REQ-DLV-011 parsePrBody finds a near match within two edits of a section name and none at three', () => {
  const parsed = parsePrBody(body('## Evidense', '## Sumary', '## Revew aftr', 'Tset changes', '## Evxdxnxe', '## Doc rev', '## Reviews'));
  assert.deepEqual(parsed.nearMisses, [
    { section: 'Evidence', line: '## Evidense' },
    { section: 'Summary', line: '## Sumary' },
    { section: 'Review after', line: '## Revew aftr' },
    { section: 'Test changes', line: 'Tset changes' },
  ]);
  assert.equal(missingSectionMessage(parsed, 'Evidence'), 'missing required section "## Evidence": found "## Evidense"; the heading is "## Evidence"');
  assert.equal(missingSectionMessage(parsed, 'Doc review'), 'missing required section "## Doc review"');
});

test('REQ-DLV-011 parsePrBody removes list markers, hashes, asterisks, colons and parentheticals and folds case and spaces before matching', () => {
  const parsed = parsePrBody(
    body(
      '- Evidence: CI green',
      '+ review after: none',
      '* **Test changes**',
      'Compliance: review',
      '## (draft) Evidence',
      '## Sumary (first pass',
      'TEST   CHANGES',
      '##   Doc    review',
    ),
  );
  assert.deepEqual(parsed.nearMisses, [
    { section: 'Evidence', line: '- Evidence: CI green' },
    { section: 'Review after', line: '+ review after: none' },
    { section: 'Test changes', line: '* **Test changes**' },
    { section: 'Compliance review', line: 'Compliance: review' },
    { section: 'Evidence', line: '## (draft) Evidence' },
    { section: 'Summary', line: '## Sumary (first pass' },
    { section: 'Test changes', line: 'TEST   CHANGES' },
    { section: 'Doc review', line: '##   Doc    review' },
  ]);
  assert.deepEqual(sectionNames(parsed), []);
});

// REQ-DLV-002: section content (contract section 4, sectionContentDefects).

test('REQ-DLV-002 sectionContentDefects reports each missing checked section in order and leaves out the review sections', () => {
  const missing = [
    { section: 'Summary', defect: 'missing required section "## Summary"' },
    { section: 'Requirements', defect: 'missing required section "## Requirements"' },
    { section: 'Tests', defect: 'missing required section "## Tests"' },
    { section: 'Test changes', defect: 'missing required section "## Test changes"' },
    { section: 'Review after', defect: 'missing required section "## Review after"' },
    { section: 'Evidence', defect: 'missing required section "## Evidence"' },
    { section: 'AI assistance', defect: 'missing required section "## AI assistance"' },
  ];
  assert.deepEqual(sectionContentDefects(parsePrBody('')), missing);
  assert.deepEqual(sectionContentDefects(parsePrBody(body('## Doc review', 'Pending.', '## Compliance review', 'REVIEWS'))), missing);
});

test('REQ-DLV-002 sectionContentDefects reports an empty section, ignoring field lines only in Summary', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Depends on: none',
      `- Agent-Session: ${SESSION}`,
      '',
      '## Requirements',
      '- RFC-0016 REQ-DLV-002',
      '## Tests',
      '- npm run check',
      '## Test changes',
      '<!-- List each changed test here. -->',
      '',
      '## Review after',
      'None',
      '## Evidence',
      'Depends on: none',
      '## AI assistance',
      'None',
    ),
  );
  assert.deepEqual(sectionContentDefects(parsed), [
    { section: 'Summary', defect: 'section "## Summary" is empty' },
    { section: 'Test changes', defect: 'section "## Test changes" is empty' },
  ]);
});

test('REQ-DLV-002 sectionContentDefects rejects None only in Summary and Evidence', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'None',
      '## Requirements',
      '- RFC-0016 REQ-DLV-002',
      '## Tests',
      '- npm run check',
      '## Test changes',
      'none.',
      '## Review after',
      'N/A',
      '## Evidence',
      '- n/a.',
      '* None',
      '## AI assistance',
      'None',
    ),
  );
  assert.deepEqual(sectionContentDefects(parsed), [
    { section: 'Summary', defect: 'section "## Summary" cannot be "None"' },
    { section: 'Evidence', defect: 'section "## Evidence" cannot be "None"' },
  ]);
});

test('REQ-DLV-002 sectionContentDefects accepts a Summary or Evidence with any line that is not None', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'None of the old checks changed.',
      '## Requirements',
      '- RFC-0016 REQ-DLV-002',
      '## Tests',
      '- npm run check',
      '## Review after',
      'None',
      '## Evidence',
      'None',
      'CI run 123 passed.',
      '## AI assistance',
      'None',
    ),
  );
  assert.deepEqual(sectionContentDefects(parsed), [{ section: 'Test changes', defect: 'missing required section "## Test changes"' }]);
});

test('REQ-DLV-002 sectionContentDefects names the near match of the Review after heading of PR 140', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Moves the update checks.',
      'Depends on: none',
      '## Requirements',
      '- RFC-0016 REQ-DLV-002',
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
    ),
  );
  assert.deepEqual(parsed.nearMisses, [{ section: 'Review after', line: '## Review after (old -> new)' }]);
  assert.deepEqual(sectionContentDefects(parsed), [
    {
      section: 'Review after',
      defect: 'missing required section "## Review after": found "## Review after (old -> new)"; the heading is "## Review after"',
    },
  ]);
});

test('REQ-DLV-002 sectionContentDefects leaves Doc review to its own check, as with the PR 139 body that held only Pending', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Adds two research notes.',
      '',
      'Depends on: none',
      `Agent-Session: ${SESSION}`,
      '',
      '## Requirements',
      '- RFC-0016 REQ-DLV-002',
      '## Tests',
      '- npm run lint:md',
      '## Test changes',
      'None',
      '## Review after',
      'None',
      '## Evidence',
      'npm run lint:md passes.',
      '## Doc review',
      'Pending.',
      '## AI assistance',
      'None',
    ),
  );
  assert.deepEqual(content(parsed, 'Doc review'), ['Pending.']);
  assert.deepEqual(sectionContentDefects(parsed), []);
});

// REQ-DLV-012: body-file flag helpers (contract section 4).

test('REQ-DLV-012 bodyFileFromArgs returns the body file from either flag spelling', () => {
  assert.equal(bodyFileFromArgs(parseBodyFileArgs(['--body-file', 'body.md'])), 'body.md');
  assert.equal(bodyFileFromArgs(parseBodyFileArgs(['--pr-body-file=pr-body.md'])), 'pr-body.md');
  assert.equal(bodyFileFromArgs(parseBodyFileArgs(['--help'])), undefined);
});

test('REQ-DLV-012 bodyFileFromArgs rejects both flag spellings together', () => {
  assert.throws(() => bodyFileFromArgs(parseBodyFileArgs(['--body-file', 'a.md', '--pr-body-file', 'b.md'])), {
    name: 'Error',
    message: 'pass only one of --body-file or --pr-body-file',
  });
});

test('REQ-DLV-012 bodyFileFromArgs accepts both flag spellings when they name the same path', () => {
  const same = parseBodyFileArgs(['--body-file', 'body.md', '--pr-body-file', 'body.md']);
  assert.doesNotThrow(() => bodyFileFromArgs(same));
  assert.equal(bodyFileFromArgs(same), 'body.md');
  const resolvedSame = parseBodyFileArgs(['--body-file', './dir/../body.md', `--pr-body-file=${path.resolve('body.md')}`]);
  assert.doesNotThrow(() => bodyFileFromArgs(resolvedSame));
  assert.equal(path.resolve(bodyFileFromArgs(resolvedSame) ?? ''), path.resolve('body.md'));
});

// REQ-DLV-002: Test changes entries and reasons (contract v1.1 section 9.4;
// RFC-0016 "Pull request contract", "Test changes entries").

test('REQ-DLV-002 testChangesEntries lists the non-blank Test changes lines with one list marker removed', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Text.',
      '## Test changes',
      '- tools/ci/test/pr-body.test.ts: split one case into two',
      '* F-UI-010: requirements list gains REQ-UI-011',
      '+ docs/features.json: file deleted',
      '1. first numbered entry',
      '12) second numbered entry',
      '-\tentry after a tab',
      '  plain entry line  ',
      '- - nested marker kept',
      '1.5x faster suite',
      '-dash without a space',
      '',
      '<!-- template hint -->',
      '## Review after',
      'None',
    ),
  );
  assert.deepEqual(testChangesEntries(parsed), [
    'tools/ci/test/pr-body.test.ts: split one case into two',
    'F-UI-010: requirements list gains REQ-UI-011',
    'docs/features.json: file deleted',
    'first numbered entry',
    'second numbered entry',
    'entry after a tab',
    'plain entry line',
    '- nested marker kept',
    '1.5x faster suite',
    '-dash without a space',
  ]);
  assert.deepEqual(testChangesEntries(parsePrBody(body('## Summary', 'Text.', '- F-UI-010: not under Test changes'))), []);
});

test('REQ-DLV-002 entryReason removes every occurrence of each named item and trims separator characters at both ends', () => {
  assert.equal(entryReason('tools/ci/test/pr-body.test.ts: split one case into two', ['tools/ci/test/pr-body.test.ts']), 'split one case into two');
  assert.equal(entryReason('`F-UI-010` \u{2014} requirements list gains REQ-UI-011.', ['F-UI-010']), 'requirements list gains REQ-UI-011');
  assert.equal(entryReason('F-X-001 (renamed) and F-X-001 again; see notes/', ['F-X-001']), 'renamed) and  again; see notes');
  assert.equal(entryReason('[a.test.ts] \u{2013} "b test name": both renamed, --', ['a.test.ts', '', 'b test name']), 'both renamed');
  assert.equal(entryReason("tools/x.ts: keeps a.b and c-d inside'", ['tools/x.ts']), 'keeps a.b and c-d inside');
  assert.equal(entryReason('no named item here', ['missing.ts']), 'no named item here');
  assert.equal(entryReason('F-UI-010', ['F-UI-010']), '');
});

test('REQ-DLV-002 isReason accepts text of at least five characters that is no placeholder', () => {
  for (const text of ['abcde', 'split one case into two', 'TODO: later', 'n/a, see 140']) assert.equal(isReason(text), true, text);
  for (const text of ['', 'abcd', 'none', 'N/A', 'na', 'TBD', 'todo', '-----', '--------']) assert.equal(isReason(text), false, text);
});

test('REQ-DLV-002 entryReason and isReason accept the RFC example entry and reject short or placeholder reasons', () => {
  const parsed = parsePrBody(
    body(
      '## Test changes',
      '- tools/ci/test/pr-body.test.ts: split one case into two',
      '- F-UI-010: tbd',
      '- F-UI-011 -- n/a',
      '- F-UI-012: -----',
      '- F-UI-013: ok',
      '- F-UI-014',
    ),
  );
  const names = ['tools/ci/test/pr-body.test.ts', 'F-UI-010', 'F-UI-011', 'F-UI-012', 'F-UI-013', 'F-UI-014'];
  assert.deepEqual(
    testChangesEntries(parsed).map((entry, i) => isReason(entryReason(entry, [names[i] ?? '']))),
    [true, false, false, false, false, false],
  );
});

// REQ-DLV-010: doc review entries and compliance blocks come from the module
// (contract v1.1 section 9.5; RFC-0016 "Doc review entries", "Compliance block").

test('REQ-DLV-010 atxHeading returns the level and title of an ATX heading line and undefined otherwise', () => {
  assert.deepEqual(atxHeading('## Summary'), { level: 2, title: 'Summary' });
  assert.deepEqual(atxHeading('  ### Sub ###  '), { level: 3, title: 'Sub' });
  assert.deepEqual(atxHeading('#'), { level: 1, title: '' });
  assert.deepEqual(atxHeading('######\tSix'), { level: 6, title: 'Six' });
  assert.deepEqual(atxHeading('## Title#'), { level: 2, title: 'Title#' });
  assert.deepEqual(atxHeading('## Doc review\t##\t'), { level: 2, title: 'Doc review' });
  for (const line of ['####### Seven', '#160 note', '#hashtag', 'plain text', '', '   ']) assert.equal(atxHeading(line), undefined, line);
});

test('REQ-DLV-010 docReviewEntries reads every entry form of the RFC under an exact Doc review heading', () => {
  const entries = docReviewEntries(
    body(
      '## Summary',
      '- docs/summary-line.md: pass',
      '## Doc review',
      '- docs/a.md: pass',
      '* docs/b.md - fixed',
      '+ docs/c.md -> pass',
      '1. docs/d.md (fixed)',
      '2) docs/e.md \u{2013} pass',
      'docs/f.md \u{2014} fixed',
      '- `docs/g.md`: VERDICT: `fixed`',
      '- docs/h.md: PASS',
      '| docs/i.md | pass |',
      '| `docs/j.md` | VERDICT: Fixed |',
      '- docs/k.md: needs-author',
      '- docs/a b.md: pass',
      'Updated docs/prose.md so the tests pass.',
      '<!-- docs/comment.md: pass -->',
    ),
  );
  assert.deepEqual([...entries.entries()].sort(), [
    ['docs/a.md', 'pass'],
    ['docs/b.md', 'fixed'],
    ['docs/c.md', 'pass'],
    ['docs/d.md', 'fixed'],
    ['docs/e.md', 'pass'],
    ['docs/f.md', 'fixed'],
    ['docs/g.md', 'fixed'],
    ['docs/h.md', 'pass'],
    ['docs/i.md', 'pass'],
    ['docs/j.md', 'fixed'],
    ['docs/k.md', 'needs-author'],
  ]);
});

test('REQ-DLV-010 docReviewEntries reads FILE and VERDICT blocks anywhere and lets a later entry replace an earlier one', () => {
  const entries = docReviewEntries(
    body(
      'FILE: docs/top.md',
      'VERDICT: pass',
      '',
      '## Summary',
      'VERDICT: Fixed',
      'LINES: 10 -> 9',
      'FILE: `docs/summary.md`',
      '',
      '## Doc reviews',
      '- docs/plural.md: pass',
      `${FENCE}text`,
      'VERDICT: needs-author',
      'FILE: "docs/fenced.md"',
      FENCE,
      '',
      'VERDICT: pass',
      '',
      'FILE: docs/split.md',
      '',
      'FILE: docs/far.md',
      'one',
      'two',
      'three',
      'four',
      'five',
      'six',
      'VERDICT: pass',
      '',
      'FILE: docs/near.md',
      'one',
      'two',
      'three',
      'four',
      'five',
      'VERDICT: fixed',
      '',
      '## doc REVIEW',
      '- docs/later.md: needs-author',
      '- docs/later.md: pass',
      'FILE: docs/twice.md',
      'VERDICT: needs-author',
      '',
      'FILE: docs/twice.md',
      'VERDICT: fixed',
    ),
  );
  assert.deepEqual([...entries.entries()].sort(), [
    ['docs/fenced.md', 'needs-author'],
    ['docs/later.md', 'pass'],
    ['docs/near.md', 'fixed'],
    ['docs/summary.md', 'fixed'],
    ['docs/top.md', 'pass'],
    ['docs/twice.md', 'fixed'],
  ]);
});

test('REQ-DLV-010 complianceBlocks reads counted verdict blocks under an exact Compliance review heading in any letter case', () => {
  const blocks = complianceBlocks(
    body(
      '## Summary',
      'VERDICT: pass',
      'TARGET: stray block outside the section',
      'AUTHORITIES: none',
      '',
      '## compliance REVIEW',
      'VERDICT: pass',
      'TARGET: this pull request at its head commit',
      'AUTHORITIES: RFC-0016, RFC-0015 REQ-PRC-026',
      '',
      `${FENCE}text`,
      'VERDICT: FAIL',
      'TARGET: PR 70',
      'AUTHORITIES: 5 of 6',
      'BLOCKING: one finding',
      FENCE,
      '',
      'VERDICT: needs-author',
      'TARGET: PR 71',
      'AUTHORITIES: 2 of 3',
      '',
      'VERDICT: pass (round 2)',
      'TARGET: PR 72',
      'AUTHORITIES: 1 of 1',
      '',
      'VERDICT: pass',
      'FILE: AGENTS.md',
      'TARGET: PR 73',
      'AUTHORITIES: 1 of 1',
      '',
      'VERDICT: pass',
      'CHANGE: PR 74',
      'TARGET: PR 74',
      'AUTHORITIES: 1 of 1',
      '',
      'VERDICT: pass',
      'TARGET: PR 75 without authorities',
      '',
      'VERDICT: pass',
      '',
      'TARGET: PR 76',
      'AUTHORITIES: 1 of 1',
    ),
  );
  assert.deepEqual(blocks, [
    { verdict: 'pass', target: 'this pull request at its head commit', authorities: 'RFC-0016, RFC-0015 REQ-PRC-026' },
    { verdict: 'fail', target: 'PR 70', authorities: '5 of 6' },
    { verdict: 'needs-author', target: 'PR 71', authorities: '2 of 3' },
  ]);
});

test('REQ-DLV-010 complianceBlocks keeps a block across a hash line that is no heading and ends it at a real heading', () => {
  assert.deepEqual(complianceBlocks(body('## Compliance review', 'VERDICT: pass', '#160 note', 'TARGET: PR 160', 'AUTHORITIES: RFC-0016')), [
    { verdict: 'pass', target: 'PR 160', authorities: 'RFC-0016' },
  ]);
  assert.deepEqual(complianceBlocks(body('## Compliance review', 'VERDICT: pass', '### Sub', 'TARGET: PR 161', 'AUTHORITIES: RFC-0016')), []);
  assert.deepEqual(complianceBlocks(body('## Compliance reviews', 'VERDICT: pass', 'TARGET: PR 162', 'AUTHORITIES: RFC-0016')), []);
  assert.deepEqual(
    complianceBlocks(
      body(
        '## Compliance review',
        'VERDICT: pass',
        'TARGET: PR 163',
        'AUTHORITIES: RFC-0016',
        '## Evidence',
        'VERDICT: fail',
        'TARGET: PR 164',
        'AUTHORITIES: RFC-0016',
      ),
    ),
    [{ verdict: 'pass', target: 'PR 163', authorities: 'RFC-0016' }],
  );
});

// REQ-HRN-180: ## RFC review section heading and near-match detection (RFC-0000 REQ-GOV-025, D8326-016).

test('REQ-HRN-180 exactSectionHeading and parsePrBody recognize ## RFC review in any letter case without adding it to sectionContentDefects', () => {
  assert.equal(exactSectionHeading('## RFC review') as string | undefined, 'RFC review');
  assert.equal(exactSectionHeading('## rfc REVIEW') as string | undefined, 'RFC review');
  assert.equal(exactSectionHeading('## RFC review ##') as string | undefined, 'RFC review');
  for (const line of ['### RFC review', '## RFC review:', '## RFC reviews', 'RFC review: pass']) {
    assert.equal(exactSectionHeading(line), undefined, line);
  }

  const parsed = parsePrBody(
    body(
      '## Summary',
      'Amends RFC-0000.',
      '## Requirements',
      '- RFC-0000 REQ-GOV-025',
      '## Tests',
      '- npm run check',
      '## Test changes',
      'None',
      '## Review after',
      'None',
      '## Evidence',
      'npm run check passes.',
      '## RFC review',
      '<!-- ignored template hint -->',
      'VERDICT: pass',
      'TARGET: rfcs/0000-rfc-process.md',
      '## Doc review',
      '- rfcs/0000-rfc-process.md: pass',
      '## AI assistance',
      'None',
    ),
  );
  const sections = parsed.sections as Map<string, string[]>;
  assert.equal(sections.has('RFC review'), true, 'parsePrBody must key the "## RFC review" section');
  assert.deepEqual(
    sections.get('RFC review')?.filter((line) => line.trim() !== ''),
    ['VERDICT: pass', 'TARGET: rfcs/0000-rfc-process.md'],
  );
  assert.deepEqual(sectionContentDefects(parsed), []);
});

test('REQ-HRN-180 parsePrBody detects near-match headings for ## RFC review such as ### RFC Review and RFC review:', () => {
  const parsed = parsePrBody(body('### RFC Review', 'VERDICT: pass', 'RFC review: pass', '## RFC reviews', '**RFC review**'));
  const rfcNear = parsed.nearMisses.filter((miss) => (miss.section as string) === 'RFC review');
  assert.deepEqual(rfcNear, [
    { section: 'RFC review', line: '### RFC Review' },
    { section: 'RFC review', line: 'RFC review: pass' },
    { section: 'RFC review', line: '## RFC reviews' },
    { section: 'RFC review', line: '**RFC review**' },
  ]);
});

// REQ-DLV-008: ## Requirements, ## Tests, and structured ## AI assistance (RFC-0016 v1.6, D8efc-004).

test('REQ-DLV-008 REQUIRED_SECTIONS includes Requirements, Tests, and AI assistance with exact heading matching', () => {
  const required = REQUIRED_SECTIONS as readonly string[];
  assert.equal(required.includes('Requirements'), true, 'REQUIRED_SECTIONS must include Requirements');
  assert.equal(required.includes('Tests'), true, 'REQUIRED_SECTIONS must include Tests');
  assert.equal(required.includes('AI assistance'), true, 'REQUIRED_SECTIONS must include AI assistance');

  assert.equal(exactSectionHeading('## Requirements') as string | undefined, 'Requirements');
  assert.equal(exactSectionHeading('## requirements ##') as string | undefined, 'Requirements');
  assert.equal(exactSectionHeading('## Tests') as string | undefined, 'Tests');
  assert.equal(exactSectionHeading('## AI assistance') as string | undefined, 'AI assistance');
  assert.equal(exactSectionHeading('## ai ASSISTANCE') as string | undefined, 'AI assistance');
});

test('REQ-DLV-008 sectionContentDefects requires substantive non-placeholder text under Requirements and Tests', () => {
  const fullValid = body(
    '## Summary',
    'Implements REQ-DLV-008.',
    'Depends on: none',
    `Agent-Session: ${SESSION}`,
    '## Requirements',
    '- RFC-0016 REQ-DLV-008',
    '## Tests',
    '- node --test tools/ci/test/pr-body.test.ts',
    '## Test changes',
    'None',
    '## Review after',
    'None',
    '## Evidence',
    'npm run check passes.',
    '## AI assistance',
    'Harness: antigravity-app/2.42.0',
    'Model: synthetic-model-medium',
    'Scope: Added REQ-DLV-008 parser validation.',
  );
  assert.deepEqual(sectionContentDefects(parsePrBody(fullValid)), []);

  for (const placeholder of ['', 'None', '- None', 'N/A', 'na', 'TBD', 'TODO', '---', `Depends on: none\nAgent-Session: ${SESSION}`]) {
    const badReq = fullValid.replace('- RFC-0016 REQ-DLV-008', placeholder);
    const reqDefects = sectionContentDefects(parsePrBody(badReq));
    assert.ok(
      reqDefects.some((d) => (d.section as string) === 'Requirements'),
      `Requirements placeholder ${JSON.stringify(placeholder)} must fail: ${JSON.stringify(reqDefects)}`,
    );

    const badTests = fullValid.replace('- node --test tools/ci/test/pr-body.test.ts', placeholder);
    const testDefects = sectionContentDefects(parsePrBody(badTests));
    assert.ok(
      testDefects.some((d) => (d.section as string) === 'Tests'),
      `Tests placeholder ${JSON.stringify(placeholder)} must fail: ${JSON.stringify(testDefects)}`,
    );
  }
});

test('REQ-DLV-008 sectionContentDefects validates fence-aware AI assistance fields and rejects missing, duplicate, or placeholder entries', () => {
  const baseHeader = [
    '## Summary',
    'Implements structured AI assistance.',
    '## Requirements',
    'RFC-0016 REQ-DLV-008',
    '## Tests',
    'npm run check',
    '## Test changes',
    'None',
    '## Review after',
    'None',
    '## Evidence',
    'Local tests pass.',
    '## AI assistance',
  ];

  // Accepts plain, bulleted, bold (**Harness:** and **Harness**:), per-entry backticks, and ignores fenced examples
  const formatted = body(
    ...baseHeader,
    '- **Harness:** `antigravity-app/2.42.0`, `codex`',
    '* **Model**: `synthetic-model-medium`, `synthetic-model-high`',
    '+ Scope: Implemented parser and unit tests.',
    `${FENCE}text`,
    'Harness: fenced-ignored',
    'Model: fenced-ignored',
    'Scope: fenced-ignored',
    FENCE,
  );
  assert.deepEqual(sectionContentDefects(parsePrBody(formatted)), []);

  // Human PR "None" is accepted at parser level (agent PR rejection is checked with commit range in pr-metadata)
  const humanNone = body(...baseHeader, 'None');
  assert.deepEqual(sectionContentDefects(parsePrBody(humanNone)), []);

  // Rejects missing fields, duplicate fields, trailing comma empty tokens, and placeholder values
  const invalidAiBlocks: [string, string[]][] = [
    ['missing Model', ['Harness: antigravity-app/2.42.0', 'Scope: Added parser checks.']],
    ['duplicate Harness', ['Harness: agy', 'Harness: codex', 'Model: synthetic-model-medium', 'Scope: Added parser checks.']],
    ['placeholder Model', ['Harness: agy', 'Model: TBD', 'Scope: Added parser checks.']],
    ['trailing comma', ['Harness: agy,', 'Model: synthetic-model-medium', 'Scope: Added parser checks.']],
    ['short Scope', ['Harness: agy', 'Model: synthetic-model-medium', 'Scope: fix']],
    ['fenced only', [`${FENCE}text`, 'Harness: agy', 'Model: synthetic-model-medium', 'Scope: Added parser checks.', FENCE]],
  ];
  for (const [label, lines] of invalidAiBlocks) {
    const defects = sectionContentDefects(parsePrBody(body(...baseHeader, ...lines)));
    assert.ok(
      defects.some((d) => (d.section as string) === 'AI assistance'),
      `${label} must report AI assistance defect: ${JSON.stringify(defects)}`,
    );
  }
});

test('REQ-DLV-008 REQ-DLV-011 parsePrBody detects near-match headings for Requirements, Tests, and AI assistance', () => {
  const parsed = parsePrBody(body('## Requirement', '## Test', '## AI Assistance:', '### AI assistance'));
  const nearSections = parsed.nearMisses.map((m) => ({ section: m.section as string, line: m.line }));
  assert.deepEqual(nearSections, [
    { section: 'Requirements', line: '## Requirement' },
    { section: 'Tests', line: '## Test' },
    { section: 'AI assistance', line: '## AI Assistance:' },
    { section: 'AI assistance', line: '### AI assistance' },
  ]);
});

// REQ-DLV-065: conditional ## Decision rollout section in KNOWN_SECTIONS (omitted from REQUIRED_SECTIONS) and parseDecisionRollout.

type DecisionRolloutResult =
  | { kind: 'missing'; nearMatchLine?: number; defect: string }
  | { kind: 'empty'; defect: string }
  | { kind: 'none-with-reason'; reason: string }
  | { kind: 'substantive'; lines: string[] }
  | { kind: 'invalid'; defect: string };

test('REQ-DLV-065 KNOWN_SECTIONS includes Decision rollout while REQUIRED_SECTIONS omits it and exactSectionHeading matches it', async () => {
  const prBody = await import('../src/pr-body.ts');
  const known = prBody.KNOWN_SECTIONS as readonly string[];
  const required = REQUIRED_SECTIONS as readonly string[];
  assert.equal(known.includes('Decision rollout'), true, 'KNOWN_SECTIONS must include Decision rollout');
  assert.equal(required.includes('Decision rollout'), false, 'REQUIRED_SECTIONS must NOT include Decision rollout');

  assert.equal(exactSectionHeading('## Decision rollout') as string | undefined, 'Decision rollout');
  assert.equal(exactSectionHeading('## decision ROLLOUT ##') as string | undefined, 'Decision rollout');
  for (const invalid of ['### Decision rollout', '## Decision rollout:', '## Decision rollouts', 'Decision rollout: none']) {
    assert.equal(exactSectionHeading(invalid), undefined, invalid);
  }

  const parsed = parsePrBody(
    body(
      '## Summary',
      'Updates decisions.',
      '## Requirements',
      '- RFC-0016 REQ-DLV-065',
      '## Tests',
      '- npm run check',
      '## Test changes',
      'None',
      '## Review after',
      'None',
      '## Evidence',
      'npm run check passes.',
      '## AI assistance',
      'None',
      '## Decision rollout',
      'None \u2014 records ruling with zero code or artifact impact.',
    ),
  );
  const sections = parsed.sections as Map<string, string[]>;
  assert.equal(sections.has('Decision rollout'), true, 'parsePrBody must key Decision rollout');
  assert.deepEqual(sectionContentDefects(parsed), [], 'Decision rollout remains conditional and does not fail sectionContentDefects');
});

test('REQ-DLV-065 parseDecisionRollout accepts substantive entries and None with reason while rejecting missing, empty, bare None, short, and placeholder entries without raw echo', async () => {
  const prBody = await import('../src/pr-body.ts');
  const fn: unknown = Reflect.get(prBody, 'parseDecisionRollout');
  assert.equal(typeof fn, 'function', 'parseDecisionRollout must be exported as a function from tools/ci/src/pr-body.ts');
  const parseDecisionRollout = fn as (text: string) => DecisionRolloutResult;

  // 1. Missing section (no near match).
  const missingPlain = parseDecisionRollout(body('## Summary', 'Text only.'));
  assert.equal(missingPlain.kind, 'missing');
  assert.equal(missingPlain.nearMatchLine, undefined);
  assert.match(missingPlain.defect, /## Decision rollout/);

  // 2. Missing section with near match reports line number and expected heading WITHOUT echoing raw PR text (P11).
  const missingNear = parseDecisionRollout(body('## Summary', 'Text.', '### Decision Rollout (synthetic-private-sentinel)', 'None'));
  assert.equal(missingNear.kind, 'missing');
  assert.equal(missingNear.nearMatchLine, 3);
  assert.match(missingNear.defect, /## Decision rollout/);
  assert.match(missingNear.defect, /line\s+3\b/i);
  assert.doesNotMatch(missingNear.defect, /synthetic-private-sentinel/, 'must not echo raw PR text');
  assert.doesNotMatch(missingNear.defect, /### Decision Rollout/, 'must not echo raw near-match heading');

  // 3. Empty section (blank or HTML comment only).
  for (const emptyBody of [body('## Decision rollout', ''), body('## Decision rollout', '<!-- placeholder hint -->')]) {
    const res = parseDecisionRollout(emptyBody);
    assert.equal(res.kind, 'empty', emptyBody);
  }

  // 4. Substantive rollout entries (>= 10 non-whitespace non-placeholder chars).
  const substantive = parseDecisionRollout(
    body('## Decision rollout', '- D1062-002 -> rfcs/0040-governance-lifecycle.md, F-GOV-003, owner: implementer, v0.0, #424'),
  );
  assert.equal(substantive.kind, 'substantive');
  assert.equal(substantive.lines.length, 1);

  // 5. Single-line None with em dash (\u2014) and ASCII double dash (--), plus multi-line wrapped reason.
  const noneEm = parseDecisionRollout(body('## Decision rollout', 'None \u2014 historical superseded_by backfill with zero active obligation changes.'));
  assert.equal(noneEm.kind, 'none-with-reason');
  assert.match(noneEm.reason, /historical superseded_by backfill/);

  const noneAscii = parseDecisionRollout(body('## Decision rollout', 'None -- clarifies process boundary with zero artifact edits required.'));
  assert.equal(noneAscii.kind, 'none-with-reason');
  assert.match(noneAscii.reason, /clarifies process boundary/);

  const noneMulti = parseDecisionRollout(
    body('## Decision rollout', 'None \u2014 historical', 'superseded_by backfill wrapped across lines with zero code changes.'),
  );
  assert.equal(noneMulti.kind, 'none-with-reason');
  assert.match(noneMulti.reason, /wrapped across lines/);

  // 6. Rejects bare None, short reasons (< 10 non-whitespace chars), and placeholder words.
  const invalidEntries = [
    'None',
    '- None',
    'None.',
    'None \u2014 ',
    'None \u2014 short',
    'None -- tiny fix',
    'None \u2014 tbd',
    'None -- n/a',
    'None \u2014 na',
    'None \u2014 todo',
    'None \u2014 fix later',
    'None \u2014 pending',
    'None \u2014 wip',
    'None \u2014 ---',
    'None \u2014 ...',
    'ok fix',
    'n/a',
    'TBD',
    'TODO',
    'fix later',
    'pending',
    'wip',
    '-',
    '--',
    '---',
    '...',
  ];
  for (const entry of invalidEntries) {
    const res = parseDecisionRollout(body('## Decision rollout', entry));
    assert.equal(res.kind, 'invalid', `expected invalid for ${JSON.stringify(entry)}, got ${JSON.stringify(res)}`);
  }
});

test('REQ-DLV-065 parseDecisionRollout strips or rejects REQ-HRN-108 disallowed code-point padding before placeholder and length checks', async () => {
  const { parseDecisionRollout } = await import('../src/pr-body.ts');

  // Positive controls: genuine >= 10 visible non-whitespace characters pass cleanly.
  const okNone = parseDecisionRollout(body('## Decision rollout', 'None \u2014 records decision provenance with zero unimplemented obligations.'));
  assert.equal(okNone.kind, 'none-with-reason');
  const okSubstantive = parseDecisionRollout(body('## Decision rollout', '- D1062-002 -> tools/ci/src/pr-body.ts, owner: ci maintainer, v0.0, #424'));
  assert.equal(okSubstantive.kind, 'substantive');

  // Negative controls: zero-width (\u200B), directional override (\u202E), and BOM (\uFEFF) padding must not satisfy placeholder or length gates.
  const paddedEntries: readonly [string, string][] = [
    ['None with ten U+200B', 'None \u2014 \u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B'],
    ['None with placeholder none plus U+200B', 'None \u2014 none\u200B\u200B\u200B\u200B\u200B\u200B'],
    ['None with ten U+202E', 'None \u2014 \u202E\u202E\u202E\u202E\u202E\u202E\u202E\u202E\u202E\u202E'],
    ['None with mixed U+FEFF U+200B U+202E', 'None \u2014 \uFEFF\u200B\u202E\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B'],
    ['None with U+FEFF-split placeholder plus U+200B', 'None \u2014 t\uFEFFb\uFEFFd\u200B\u200B\u200B\u200B\u200B\u200B\u200B'],
    ['substantive short abc plus U+200B', 'abc\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B'],
    ['substantive short abc plus U+202E', 'abc\u202E\u202E\u202E\u202E\u202E\u202E\u202E\u202E'],
    ['substantive placeholder none plus U+200B', 'none\u200B\u200B\u200B\u200B\u200B\u200B'],
  ];

  for (const [label, entry] of paddedEntries) {
    const res = parseDecisionRollout(body('## Decision rollout', entry));
    assert.equal(res.kind, 'invalid', `${label}: expected kind=invalid, got ${JSON.stringify(res)}`);
    assert.ok(res.defect.trim().length > 0, `${label}: defect must be non-empty`);
    assert.match(res.defect, /Decision rollout/i, `${label}: defect must name Decision rollout`);
    assert.doesNotMatch(res.defect, /[\u200B\u202E\uFEFF]/, `${label}: P11 diagnostic must not echo disallowed code points`);
  }
});

test('REQ-GOV-033 rfcReviewBlocks and rfcReviewBlockDefects enforce 14th REPORT field grammar without echoing raw PR text', () => {
  const report1 = 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-00.md';
  const report2 = 'docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-30-16-05.md';
  const makeBlockBody = (reportValue?: string, targetValue = 'rfcs/0000-rfc-process.md'): string =>
    body(
      '## RFC review',
      '',
      `${FENCE}text`,
      'VERDICT: pass',
      `TARGET: ${targetValue}`,
      'ROUND: 1',
      'PASSES: 0, 1, 2, 3, 4',
      'SUBAGENTS: 5 dispatched, 5 completed',
      'OBJECTIONS: 0',
      'CORRECTIONS: 0',
      'RISKS: 0 (0 resolved, 0 unresolved)',
      'RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)',
      'UNRESOLVED-FEEDBACK: 0',
      'DISPOSITION-LEDGER: none',
      'BLOCKING: none',
      'EVIDENCE: rfcs/0000-rfc-process.md, commit abc1234',
      ...(reportValue !== undefined ? [`REPORT: ${reportValue}`] : []),
      FENCE,
    );

  // 1. Negative control: 13-field block lacking REPORT: is rejected naming REPORT without echoing raw PR text (REQ-HRN-071).
  const sentinel = 'synthetic-private-pr-body-sentinel-54321';
  const missingRejected: string[] = [];
  const missingBlocks = rfcReviewBlocks(makeBlockBody(undefined, `rfcs/0000-rfc-process.md (${sentinel})`), missingRejected);
  assert.equal(missingBlocks.length, 0, '13-field ## RFC review block lacking REPORT: must be rejected');
  assert.ok(missingRejected.length > 0, 'rejected list must report missing REPORT:');
  assert.match(missingRejected.join('\n'), /REPORT/, `rejected diagnostics must name REPORT; got:\n${missingRejected.join('\n')}`);
  assert.equal(missingRejected.join('\n').includes(sentinel), false, 'rejected diagnostics must not echo raw PR text (REQ-HRN-071)');

  // 2. Positive control: valid 14-field single-report block parses cleanly with zero defects.
  const singleRejected: string[] = [];
  const singleBlocks = rfcReviewBlocks(makeBlockBody(report1), singleRejected);
  assert.equal(singleBlocks.length, 1, `valid 14-field block must parse; rejected:\n${singleRejected.join('\n')}`);
  assert.deepEqual(singleRejected, []);
  assert.equal((singleBlocks[0] as { report?: string }).report, report1);
  assert.deepEqual(rfcReviewBlockDefects(singleBlocks[0]!), []);

  // 3. Positive control: valid comma-separated multi-report REPORT: parses cleanly with zero defects.
  const multiRejected: string[] = [];
  const multiBlocks = rfcReviewBlocks(makeBlockBody(`${report1}, ${report2}`), multiRejected);
  assert.equal(multiBlocks.length, 1, `valid multi-report 14-field block must parse; rejected:\n${multiRejected.join('\n')}`);
  assert.deepEqual(multiRejected, []);
  assert.equal((multiBlocks[0] as { report?: string }).report, `${report1}, ${report2}`);
  assert.deepEqual(rfcReviewBlockDefects(multiBlocks[0]!), []);

  // 4. Negative controls: placeholder and malformed REPORT: paths fail rfcReviewBlockDefects naming REPORT without echoing raw PR text.
  const badReports: readonly [string, string][] = [
    ['placeholder TBD', 'TBD'],
    ['angle-bracket placeholder', '<report-path>'],
    ['ellipsis placeholder', 'docs/engineering/reviews/rfcs/...'],
    ['outside docs/engineering/reviews/rfcs/', `docs/other/${sentinel}-0000-rfc-process-review-v1.10-2026-12-30-16-00.md`],
    ['missing UTC HH-MM', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30.md'],
    ['numeric collision suffix -1', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-00-1.md'],
    ['invalid month/day/hour/minute', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-13-40-25-99.md'],
    ['non-leap Feb 29', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-02-29-12-00.md'],
    ['invalid UTC hour 24-00', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-24-00.md'],
    ['invalid UTC minute 12-60', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-12-60.md'],
    ['comma-separated list with second invalid path', `${report1}, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-30.md`],
  ];
  for (const [label, badVal] of badReports) {
    const blocks = rfcReviewBlocks(makeBlockBody(badVal));
    assert.equal(blocks.length, 1, `${label}: 14-field block should parse so rfcReviewBlockDefects validates REPORT`);
    const defects = rfcReviewBlockDefects(blocks[0]!);
    assert.ok(defects.includes('REPORT'), `${label}: rfcReviewBlockDefects must flag REPORT; got ${JSON.stringify(defects)}`);
    assert.equal(defects.join('\n').includes(sentinel), false, `${label}: defects must not echo raw PR text`);
  }
});

test('REQ-GOV-025 REQ-GOV-033 N50 a passing ## RFC review block whose EVIDENCE: is a bare placeholder token fails naming EVIDENCE', () => {
  const report = 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-00.md';
  const blockBody = (evidence: string): string =>
    body(
      '## RFC review',
      '',
      `${FENCE}text`,
      'VERDICT: pass',
      'TARGET: rfcs/0000-rfc-process.md',
      'ROUND: 1',
      'PASSES: 0, 1, 2, 3, 4',
      'SUBAGENTS: 5 dispatched, 5 completed',
      'OBJECTIONS: 0',
      'CORRECTIONS: 0',
      'RISKS: 0 (0 resolved, 0 unresolved)',
      'RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)',
      'UNRESOLVED-FEEDBACK: 0',
      'DISPOSITION-LEDGER: none',
      'BLOCKING: none',
      `EVIDENCE: ${evidence}`,
      `REPORT: ${report}`,
      FENCE,
    );

  // Positive control: concrete evidence leaves the block clean.
  const clean = rfcReviewBlocks(blockBody('rfcs/0000-rfc-process.md, commit abc1234'));
  assert.equal(clean.length, 1, 'a passing 14-field block must parse');
  assert.deepEqual(rfcReviewBlockDefects(clean[0]!), []);

  // N50: each bare placeholder token, in any letter case, fails naming the field.
  for (const token of ['N/A', 'n/a', 'TBD', 'TODO', 'todo', '---', '-']) {
    const blocks = rfcReviewBlocks(blockBody(token));
    assert.equal(blocks.length, 1, `EVIDENCE: ${token}: the 14-field block must parse so its field values are checked`);
    const defects = rfcReviewBlockDefects(blocks[0]!);
    assert.ok(defects.includes('EVIDENCE'), `EVIDENCE: ${token}: rfcReviewBlockDefects must name EVIDENCE; got ${JSON.stringify(defects)}`);
  }
});
