// Unit tests for the shared PR-body parser (tools/ci/src/pr-body.ts):
// RFC-0016 REQ-DLV-001 (body grammar and the one HTML-comment stripper),
// REQ-DLV-002 (section content), REQ-DLV-011 (near-match messages) and
// REQ-DLV-012 (body-file flag helpers), D65ce-020. Until RFC-0016 lands, the
// specification is mission 65ce-12-2's shared contract, sections 1 to 4.
// The bodies of PRs 139, 140 and 141 come from note 65ce-7, section 3.2.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseArgs } from 'node:util';
import {
  BODY_FILE_OPTIONS,
  bodyFileFromArgs,
  exactSectionHeading,
  missingSectionMessage,
  nearMatchMessage,
  type ParsedPrBody,
  parsePrBody,
  type SectionName,
  sectionContentDefects,
  stripHtmlComments,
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
    '## summary',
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

test('REQ-DLV-001 parsePrBody collects each exact section until the next level-1 or level-2 heading', () => {
  const parsed = parsePrBody(
    body(
      'Intro before any heading',
      '## Summary',
      'Adds the parser.',
      '  Indented line stays untrimmed.',
      '### Details',
      'Detail line.',
      '## Requirements',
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
    { section: 'Test changes', line: '## test changes' },
    { section: 'Doc review', line: '## Doc reviews' },
    { section: 'Compliance review', line: '# Compliance review' },
    { section: 'Summary', line: '## Summary:' },
  ]);
});

test('REQ-DLV-011 parsePrBody lists a non-heading line that starts with a section name and a colon', () => {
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
    { section: 'Review after', line: '`Review after`: nothing' },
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
    body('## Summary', 'Review after: see below', '## Test changes', 'None', '## Review after', 'None', '## Evidence', 'npm run check passes.'),
  );
  assert.deepEqual(parsed.nearMisses, [{ section: 'Review after', line: 'Review after: see below' }]);
  assert.deepEqual(sectionContentDefects(parsed), []);
});

// REQ-DLV-002: section content (contract section 4, sectionContentDefects).

test('REQ-DLV-002 sectionContentDefects reports each missing checked section in order and leaves out the review sections', () => {
  const missing = [
    { section: 'Summary', defect: 'missing required section "## Summary"' },
    { section: 'Test changes', defect: 'missing required section "## Test changes"' },
    { section: 'Review after', defect: 'missing required section "## Review after"' },
    { section: 'Evidence', defect: 'missing required section "## Evidence"' },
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
      '## Test changes',
      '<!-- List each changed test here. -->',
      '',
      '## Review after',
      'None',
      '## Evidence',
      'Depends on: none',
    ),
  );
  assert.deepEqual(sectionContentDefects(parsed), [
    { section: 'Summary', defect: 'section "## Summary" is empty' },
    { section: 'Test changes', defect: 'section "## Test changes" is empty' },
  ]);
});

test('REQ-DLV-002 sectionContentDefects rejects None only in Summary and Evidence', () => {
  const parsed = parsePrBody(body('## Summary', 'None', '## Test changes', 'none.', '## Review after', 'N/A', '## Evidence', '- n/a.', '* None'));
  assert.deepEqual(sectionContentDefects(parsed), [
    { section: 'Summary', defect: 'section "## Summary" cannot be "None"' },
    { section: 'Evidence', defect: 'section "## Evidence" cannot be "None"' },
  ]);
});

test('REQ-DLV-002 sectionContentDefects accepts a Summary or Evidence with any line that is not None', () => {
  const parsed = parsePrBody(body('## Summary', 'None of the old checks changed.', '## Review after', 'None', '## Evidence', 'None', 'CI run 123 passed.'));
  assert.deepEqual(sectionContentDefects(parsed), [{ section: 'Test changes', defect: 'missing required section "## Test changes"' }]);
});

test('REQ-DLV-002 sectionContentDefects names the near match of the Review after heading of PR 140', () => {
  const parsed = parsePrBody(
    body(
      '## Summary',
      'Moves the update checks.',
      'Depends on: none',
      '## Test changes',
      'None',
      '## Review after (old -> new)',
      '- rfcs/0010-updates.md v1.4 -> v1.5',
      '## Evidence',
      'npm run check passes.',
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
      '## Test changes',
      'None',
      '## Review after',
      'None',
      '## Evidence',
      'npm run lint:md passes.',
      '## Doc review',
      'Pending.',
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
