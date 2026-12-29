// RFC-0036 v1.1 (REQ-RDR-006 to REQ-RDR-012). Exercise the v2 reader CLI as a separate Node process.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const root = path.resolve(import.meta.dirname, '../../..');
const entry = 'tools/governance/src/rfc-reader.ts';

function temporaryRepo(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reader-v2-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(dir, 'rfcs'), { recursive: true });
  return dir;
}

function writeRel(base: string, rel: string, content: string): void {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function runReader(cwd: string, args: string[]) {
  const cli = path.join(root, entry);
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, maxBuffer: 8 * 1024 * 1024 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr.toString('utf8') };
}

function runSuccess(cwd: string, ...args: string[]): Buffer {
  const { status, stdout, stderr } = runReader(cwd, args);
  assert.equal(status, 0, `${args.join(' ')}: ${stderr}`);
  assert.equal(stderr, '', `${args.join(' ')}: expected empty stderr, got ${stderr}`);
  return stdout;
}

function expectFailure(cwd: string, args: string[], item: RegExp, reason: RegExp): string {
  const { status, stdout, stderr } = runReader(cwd, args);
  assert.ok(status !== null && status > 0, `expected nonzero exit for ${args.join(' ')}, got ${status}`);
  assert.equal(stdout.length, 0, `expected empty stdout on failure for ${args.join(' ')}, got ${stdout.toString('utf8')}`);
  assert.match(stderr, item, `stderr for ${args.join(' ')}`);
  assert.match(stderr, reason, `stderr for ${args.join(' ')}`);
  return stderr;
}

const SAMPLE_RFC_42 = [
  '# RFC-0042: Example Reader Target',
  '',
  '- Status: Accepted',
  '- Created: 2026-12-21',
  '- Authors: mission example',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.1 (2026-12-21, mission example) adds v2 slices.',
  '- v1.0 (2026-12-19, mission example) initial draft.',
  '',
  '## Summary',
  '',
  'Summary text with UTF-8 Café.',
  '',
  '## CLI Surface',
  '',
  'Top-level CLI description.',
  '',
  '### Error Handling',
  '',
  'Errors exit nonzero with empty stdout.',
  '',
  '#### Deep Topic',
  '',
  'Deep detail under CLI Surface.',
  '',
  '##### Ignored H5',
  '',
  'Heading level 5 is excluded from --toc.',
  '',
  '```markdown',
  '## Fenced Backtick Heading',
  '### Fenced Subheading',
  '```',
  '',
  '~~~text',
  '## Fenced Tilde Heading',
  '~~~',
  '',
  '### Notes',
  '',
  'First notes subsection under CLI Surface.',
  '',
  '## Core Requirements',
  '',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-EXM-001 | When invoked, the tool shall print Café. [example] |',
  '| REQ-EXM-002 | Superseded by REQ-EXM-001. Legacy behavior. |',
  '| REQ-EXM-003 | When given --json, the tool shall emit JSON. [example] |',
  '',
  '```markdown',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-EXM-999 | Fenced fake requirement must be ignored. |',
  '```',
  '',
  '### Notes',
  '',
  'Second notes subsection under Core Requirements.',
  '',
].join('\n');

const SAMPLE_RFC_43 = [
  '# RFC-0043: Companion Multi-RFC Target',
  '',
  '- Status: Proposed',
  '- Created: 2026-12-21',
  '- Authors: mission example',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.0 (2026-12-21, mission example) initial draft.',
  '',
  '## Summary',
  '',
  'Second RFC summary.',
  '',
  '## Other Requirements',
  '',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-OTH-001 | When queried across RFCs, the tool shall find this row. [example] |',
  '',
].join('\n');

const SAMPLE_DIAGRAMS_42 = [
  '# RFC-0042 Diagrams',
  '',
  '## FIG-0042-01 Pipeline flow',
  '',
  '```text',
  'input -> slice -> stdout',
  '```',
  '',
  '### Legend',
  '',
  'Arrows show data flow.',
  '',
].join('\n');

function lineOf(source: string, exactLine: string): number {
  const index = source.split('\n').indexOf(exactLine);
  assert.ok(index >= 0, `missing line: ${exactLine}`);
  return index + 1;
}

test('REQ-RDR-006 environment: --toc lists H1 to H4 headings with start line, line count and char count, skips fenced headings, and discovers all six supplement kinds with permanent H2 IDs', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  writeRel(dir, 'docs/engineering/rfcs/0042-example-diagrams.md', SAMPLE_DIAGRAMS_42);
  writeRel(dir, 'docs/engineering/rfcs/0042-example-examples.md', '# Examples\n\n## EX-0042-01 Sample invocation\n\nExample body.\n');
  writeRel(dir, 'docs/engineering/rfcs/0042-example-reference.md', '# Reference\n\n## REF-0042-01 Flag matrix\n\nReference body.\n');
  writeRel(dir, 'docs/engineering/rfcs/0042-example-rollout.md', '# Rollout\n\n## Rollout phases\n\nRollout body.\n');
  writeRel(dir, 'docs/engineering/rfcs/0042-example-history.md', '# History\n\n## REF-0042-02 Older versions\n\nHistory body.\n');
  writeRel(dir, 'docs/engineering/rfcs/0042-example-test-plan.md', '# Test plan\n\n## TC-0042-01 CLI verification\n\nTest plan body.\n');
  writeRel(dir, 'docs/engineering/rfcs/0042-example-notes.md', '# Unrecognized kind\n\n## REF-0042-99 Ignored\n');

  const out = runSuccess(dir, '42', '--toc').toString('utf8');
  const lines = out.split(/\r?\n/);

  const expectedHeadings = [
    { text: 'RFC-0042: Example Reader Target', line: lineOf(SAMPLE_RFC_42, '# RFC-0042: Example Reader Target') },
    { text: 'Summary', line: lineOf(SAMPLE_RFC_42, '## Summary') },
    { text: 'CLI Surface', line: lineOf(SAMPLE_RFC_42, '## CLI Surface') },
    { text: 'Error Handling', line: lineOf(SAMPLE_RFC_42, '### Error Handling') },
    { text: 'Deep Topic', line: lineOf(SAMPLE_RFC_42, '#### Deep Topic') },
    { text: 'Core Requirements', line: lineOf(SAMPLE_RFC_42, '## Core Requirements') },
  ];

  for (const heading of expectedHeadings) {
    const matchLine = lines.find((l) => l.includes(heading.text));
    assert.ok(matchLine, `expected --toc line for "${heading.text}", got:\n${out}`);
    assert.match(matchLine, new RegExp(`\\bL?${heading.line}\\b`), `expected start line ${heading.line} on "${matchLine}"`);
    const numbers = matchLine.match(/\d+/g) ?? [];
    assert.ok(numbers.length >= 3, `expected start line, line count, and char count on "${matchLine}"`);
  }

  assert.doesNotMatch(out, /Ignored H5/);
  assert.doesNotMatch(out, /Fenced Backtick Heading/);
  assert.doesNotMatch(out, /Fenced Subheading/);
  assert.doesNotMatch(out, /Fenced Tilde Heading/);

  for (const kind of ['diagrams', 'examples', 'reference', 'rollout', 'history', 'test-plan']) {
    assert.ok(out.includes(`0042-example-${kind}.md`), `expected supplement kind ${kind} in --toc:\n${out}`);
  }
  for (const permanentId of ['FIG-0042-01', 'EX-0042-01', 'REF-0042-01', 'REF-0042-02', 'TC-0042-01']) {
    assert.ok(out.includes(permanentId), `expected permanent H2 ID ${permanentId} in --toc:\n${out}`);
  }
  assert.doesNotMatch(out, /0042-example-notes\.md/);
  assert.doesNotMatch(out, /REF-0042-99/);
});

test('REQ-RDR-007 environment: repeatable --section matches by heading text, GitHub slug and permanent H2 ID across RFC and supplements verbatim, and rejects missing or ambiguous queries', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  writeRel(dir, 'docs/engineering/rfcs/0042-example-diagrams.md', SAMPLE_DIAGRAMS_42);

  const cliSectionStart = SAMPLE_RFC_42.indexOf('## CLI Surface');
  const cliSectionEnd = SAMPLE_RFC_42.indexOf('## Core Requirements');
  const expectedCliSection = SAMPLE_RFC_42.slice(cliSectionStart, cliSectionEnd).trimEnd();

  const figSectionStart = SAMPLE_DIAGRAMS_42.indexOf('## FIG-0042-01 Pipeline flow');
  const expectedFigSection = SAMPLE_DIAGRAMS_42.slice(figSectionStart).trimEnd();

  const byText = runSuccess(dir, '42', '--section', 'cli surface').toString('utf8');
  assert.ok(byText.includes(expectedCliSection), 'case-insensitive heading text must return verbatim section through child subsections');
  assert.doesNotMatch(byText, /## Core Requirements/);

  const bySlug = runSuccess(dir, '42', '--section', 'cli-surface').toString('utf8');
  assert.ok(bySlug.includes(expectedCliSection), 'GitHub slug must return verbatim section through child subsections');

  const byPermanentId = runSuccess(dir, '42', '--section', 'fig-0042-01').toString('utf8');
  assert.ok(byPermanentId.includes(expectedFigSection), 'permanent H2 ID must return verbatim supplement section through child subsections');

  const repeated = runSuccess(dir, '42', '--section', 'cli-surface', '--section', 'FIG-0042-01').toString('utf8');
  const idxCli = repeated.indexOf(expectedCliSection);
  const idxFig = repeated.indexOf(expectedFigSection);
  assert.ok(idxCli >= 0 && idxFig > idxCli, 'repeatable --section must emit both matched sections verbatim in order');

  const missingErr = expectFailure(
    dir,
    ['42', '--section', 'no-such-section'],
    /Summary|CLI Surface|FIG-0042-01|candidate/i,
    /not found|no match|missing|candidate/i,
  );
  assert.doesNotMatch(missingErr, /no-such-section/i);
  assert.match(missingErr, /Summary/);
  assert.match(missingErr, /CLI Surface/);
  assert.match(missingErr, /FIG-0042-01/);

  const ambiguousErr = expectFailure(dir, ['42', '--section', 'Notes'], /Notes/i, /ambiguous|multiple|more than one/i);
  assert.match(ambiguousErr, /Notes/);
});

test('REQ-RDR-008 environment: --req and --reqs print verbatim requirement rows with section heading and line number, --active omits Superseded by rows with omitted count, and errors fail cleanly', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  writeRel(dir, 'rfcs/0043-other.md', SAMPLE_RFC_43);

  const row1 = '| REQ-EXM-001 | When invoked, the tool shall print Café. [example] |';
  const row2 = '| REQ-EXM-002 | Superseded by REQ-EXM-001. Legacy behavior. |';
  const row3 = '| REQ-EXM-003 | When given --json, the tool shall emit JSON. [example] |';
  const rowOther = '| REQ-OTH-001 | When queried across RFCs, the tool shall find this row. [example] |';
  const line1 = lineOf(SAMPLE_RFC_42, row1);
  const line3 = lineOf(SAMPLE_RFC_42, row3);
  const lineOther = lineOf(SAMPLE_RFC_43, rowOther);

  const commaReq = runSuccess(dir, '42', '--req', 'REQ-EXM-001,REQ-EXM-003').toString('utf8');
  assert.ok(commaReq.includes(row1), 'must include verbatim REQ-EXM-001 row');
  assert.ok(commaReq.includes(row3), 'must include verbatim REQ-EXM-003 row');
  assert.ok(commaReq.includes('Core Requirements'), 'must include governing section heading');
  assert.match(commaReq, new RegExp(`\\bL?${line1}\\b`));
  assert.match(commaReq, new RegExp(`\\bL?${line3}\\b`));

  const crossRfc = runSuccess(dir, '--req', 'REQ-EXM-001', '--req', 'REQ-OTH-001').toString('utf8');
  assert.ok(crossRfc.includes(row1));
  assert.ok(crossRfc.includes(rowOther));
  assert.ok(crossRfc.includes('Core Requirements'));
  assert.ok(crossRfc.includes('Other Requirements'));
  assert.match(crossRfc, new RegExp(`\\bL?${line1}\\b`));
  assert.match(crossRfc, new RegExp(`\\bL?${lineOther}\\b`));

  const allReqs = runSuccess(dir, '42', '--reqs').toString('utf8');
  assert.ok(allReqs.includes(row1));
  assert.ok(allReqs.includes(row2));
  assert.ok(allReqs.includes(row3));
  assert.doesNotMatch(allReqs, /REQ-EXM-999/);

  const activeReqs = runSuccess(dir, '42', '--reqs', '--active').toString('utf8');
  assert.ok(activeReqs.includes(row1));
  assert.ok(activeReqs.includes(row3));
  assert.ok(!activeReqs.includes(row2), '--active must omit Superseded by rows');
  assert.match(activeReqs, /1\b.*(?:superseded|omitted)|(?:superseded|omitted).*\b1\b/i);

  expectFailure(dir, ['42', '--req', 'REQ-EXM-404'], /REQ-EXM-404/, /not found|missing|absent|no match/i);
  expectFailure(dir, ['--req', 'REQ-ZZZ-999'], /REQ-ZZZ-999/, /not found|missing|absent|no match/i);
  expectFailure(dir, ['42', '--active'], /--active/, /--reqs/i);
});

test('REQ-RDR-009 environment: --range slices 1-based inclusive lines verbatim, --lines prefixes original 1-based line numbers, and invalid ranges fail', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  const allLines = SAMPLE_RFC_42.split('\n');
  const start = lineOf(SAMPLE_RFC_42, '## Summary');
  const end = start + 2;
  const expectedSlice = allLines.slice(start - 1, end).join('\n');

  const rawRange = runSuccess(dir, '42', '--range', `${start}:${end}`).toString('utf8');
  assert.equal(rawRange.trimEnd(), expectedSlice);

  const numberedRange = runSuccess(dir, '42', '--range', `${start}:${end}`, '--lines').toString('utf8').trimEnd().split('\n');
  assert.deepEqual(numberedRange, [`L${start}: ${allLines[start - 1]}`, `L${start + 1}: ${allLines[start]}`, `L${start + 2}: ${allLines[start + 1]}`]);

  const numberedSection = runSuccess(dir, '42', '--section', 'Summary', '--lines').toString('utf8');
  assert.ok(numberedSection.includes(`L${start}: ## Summary`), '--lines must prefix original 1-based source line numbers in text views');

  const numberedFull = runSuccess(dir, '42', '--full', '--lines').toString('utf8');
  assert.ok(numberedFull.startsWith('L1: # RFC-0042: Example Reader Target\n'));

  for (const badRange of ['0:5', '6:3', '1:9999', 'abc:5', '5', '-1:3', '2:']) {
    expectFailure(dir, ['42', '--range', badRange], /range/i, /invalid|malformed|out of bounds|start|end|format/i);
  }
});

test('REQ-RDR-010 environment: --json emits a deterministic schemaVersion 1 JSON envelope with targets, supplements and verbatim slices', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  writeRel(dir, 'docs/engineering/rfcs/0042-example-diagrams.md', SAMPLE_DIAGRAMS_42);

  const first = runSuccess(dir, '42', '--section', 'Summary', '--json');
  const second = runSuccess(dir, '42', '--section', 'Summary', '--json');
  assert.ok(first.equals(second), '--json output must be deterministic byte for byte');

  const payload = JSON.parse(first.toString('utf8')) as {
    schemaVersion: number;
    targets: Array<{ rfc: string; file: string; lineCount: number; charCount: number; supplements: unknown[] }>;
    slices: Array<{ kind: string; file: string; heading: string | null; startLine: number; endLine: number; chars: number; text: string }>;
  };

  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.targets.length, 1);
  const target = payload.targets[0];
  assert.match(target.rfc, /^(?:RFC-)?0042$/);
  assert.equal(target.file, 'rfcs/0042-example.md');
  assert.equal(target.lineCount, SAMPLE_RFC_42.split('\n').length - (SAMPLE_RFC_42.endsWith('\n') ? 1 : 0));
  assert.equal(target.charCount, SAMPLE_RFC_42.length);
  assert.ok(Array.isArray(target.supplements) && target.supplements.length === 1);
  assert.ok(JSON.stringify(target.supplements).includes('docs/engineering/rfcs/0042-example-diagrams.md'));
  assert.ok(JSON.stringify(target.supplements).includes('FIG-0042-01'));

  assert.equal(payload.slices.length, 1);
  const slice = payload.slices[0];
  assert.equal(typeof slice.kind, 'string');
  assert.equal(slice.file, 'rfcs/0042-example.md');
  assert.match(slice.heading ?? '', /Summary/);
  assert.equal(slice.startLine, lineOf(SAMPLE_RFC_42, '## Summary'));
  assert.ok(slice.endLine >= slice.startLine);
  assert.equal(slice.chars, slice.text.length);
  assert.ok(slice.text.includes('## Summary\n\nSummary text with UTF-8 Café.'));

  const rangeJson = JSON.parse(runSuccess(dir, '42', '--range', '1:3', '--json').toString('utf8')) as {
    schemaVersion: number;
    targets: unknown[];
    slices: Array<{ startLine: number; endLine: number; text: string; chars: number }>;
  };
  assert.equal(rangeJson.schemaVersion, 1);
  assert.equal(rangeJson.slices.length, 1);
  assert.equal(rangeJson.slices[0].startLine, 1);
  assert.equal(rangeJson.slices[0].endLine, 3);
  assert.equal(rangeJson.slices[0].chars, rangeJson.slices[0].text.length);
  assert.ok(rangeJson.slices[0].text.startsWith('# RFC-0042: Example Reader Target\n'));
});

test('REQ-RDR-011 environment: --root resolves from any cwd, fallback resolves repo root via import.meta.dirname, multi-RFC queries succeed and duplicates fail', (t) => {
  const dir = temporaryRepo(t);
  writeRel(dir, 'rfcs/0042-example.md', SAMPLE_RFC_42);
  writeRel(dir, 'rfcs/0043-other.md', SAMPLE_RFC_43);

  const outsideCwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-nonrepo-cwd-'));
  t.after(() => fs.rmSync(outsideCwd, { recursive: true, force: true, maxRetries: 5 }));

  const viaRoot = runSuccess(outsideCwd, '--root', dir, '42', '--toc').toString('utf8');
  assert.ok(viaRoot.includes('RFC-0042: Example Reader Target'));

  const viaFallback = runSuccess(outsideCwd, '36', '--toc').toString('utf8');
  assert.ok(viaFallback.includes('RFC-0036'));
  assert.ok(viaFallback.includes('Summary'));

  const multiToc = runSuccess(outsideCwd, '--root', dir, '42', '43', '--toc').toString('utf8');
  assert.ok(multiToc.includes('RFC-0042'));
  assert.ok(multiToc.includes('RFC-0043'));

  const multiReqs = runSuccess(outsideCwd, '--root', dir, 'RFC-42', 'RFC-43', '--reqs').toString('utf8');
  assert.ok(multiReqs.includes('REQ-EXM-001'));
  assert.ok(multiReqs.includes('REQ-OTH-001'));

  expectFailure(outsideCwd, ['--root', dir, '42', '42', '--toc'], /0042|42/, /duplicate|repeated|distinct/i);
  expectFailure(outsideCwd, ['--root', dir, '42', 'RFC-0042', '--reqs'], /0042|42/, /duplicate|repeated|distinct/i);
  expectFailure(outsideCwd, ['--root', dir, '42', '--toc', '--reqs'], /mode|flag|option|--toc|--reqs/i, /conflict|exclusive|combine|only one/i);
});

test('REQ-RDR-012 environment: canonical Versions archive pointers compact cleanly while misplaced, duplicate or arbitrary bullets trigger REQ-RDR-003 fallback', (t) => {
  const dir = temporaryRepo(t);
  const body = '## Summary\n\nBody text.\n';
  const baseHeader = [
    '# RFC-0042: Archive Pointer Test',
    '',
    '- Status: Accepted',
    '- Created: 2026-12-21',
    '- Authors: mission example',
    '- Supersedes:',
    '- Superseded by:',
    '',
    'Versions:',
    '',
    '- v1.4 (2026-12-21, mission example) latest change.',
  ].join('\n');

  const validPointers = [
    '- Older versions (v1.0–v1.3): see\n  [version history](../docs/engineering/rfcs/0042-example-history.md).',
    '- Older versions (v1.0-v1.3): see [version history](../docs/engineering/rfcs/0042-example-history.md).',
    '- Older versions (v1.0): see [version history](../docs/engineering/rfcs/0042-example-history.md).',
    '- v1.0 to v1.3: archived in\n  [history](../docs/engineering/rfcs/0042-example-history.md#ref-0042-01).',
  ];

  for (const pointer of validPointers) {
    const source = `${baseHeader}\n${pointer}\n\n${body}`;
    writeRel(dir, 'rfcs/0042-example.md', source);
    const output = runSuccess(dir, '42').toString('utf8');
    const summaryStart = output.indexOf('\n## Summary') + 1;
    assert.ok(summaryStart > 0 && summaryStart < source.indexOf('\n## Summary') + 1, `expected compacted header for:\n${pointer}`);
    assert.equal(output.slice(summaryStart), body);
    assert.match(output.slice(0, summaryStart), /\bv1\.4\b/);
    assert.doesNotMatch(output.slice(0, summaryStart), /Older versions|archived in/);
  }

  const invalidVersionsBlocks = [
    [
      '- Older versions (v1.0–v1.3): see [version history](../docs/engineering/rfcs/0042-example-history.md).',
      '- v1.4 (2026-12-21, mission example) misplaced after pointer.',
    ].join('\n'),
    [
      '- v1.4 (2026-12-21, mission example) latest change.',
      '- Older versions (v1.0–v1.3): see [version history](../docs/engineering/rfcs/0042-example-history.md).',
      '- v1.0 to v1.3: archived in [history](../docs/engineering/rfcs/0042-example-history.md).',
    ].join('\n'),
    ['- v1.4 (2026-12-21, mission example) latest change.', '- Arbitrary non-version note pointing nowhere.'].join('\n'),
    ['- v1.4 (2026-12-21, mission example) latest change.', '- Older versions (v1.0–v1.3): see [wrong file](../docs/other.md).'].join('\n'),
  ];

  const headerPrefix = baseHeader.slice(0, baseHeader.indexOf('- v1.4'));
  for (const versionsList of invalidVersionsBlocks) {
    const source = `${headerPrefix}${versionsList}\n\n${body}`;
    writeRel(dir, 'rfcs/0042-example.md', source);
    const { status, stdout, stderr } = runReader(dir, ['42']);
    assert.equal(status, 0, stderr);
    assert.equal(stdout.toString('utf8'), source, `expected REQ-RDR-003 full-file fallback for:\n${versionsList}`);
    assert.match(stderr, /0042/);
    assert.match(stderr, /fall(?:ing)?[ -]?back|full|entire|whole|unshortened/i);
  }
});
