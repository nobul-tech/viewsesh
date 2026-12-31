// Tests for the zero-I/O review-schema leaf (RFC-0000 REQ-GOV-031, REQ-GOV-032, REQ-GOV-033;
// D8efc-002, D1062-001, P17; TC-0000-02 P4, N1, N11 to N14, N17, N42, N43, N48, N51).
// The leaf is loaded through a guarded dynamic import so that, before it
// exists, every test here fails by an assertion rather than a load error
// (RFC-0008 REQ-BLD-043). Section titles come from the committed
// RRR-TEMPLATE.md skeleton; this file holds no section list of its own
// (REQ-GOV-031, TC-0000-02 N42).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SCHEMA_REL = 'tools/governance/src/review-schema.ts';
const SCHEMA_URL = new URL('../src/review-schema.ts', import.meta.url).href;
const REAL_TEMPLATE_PATH = path.join(REPO_ROOT, 'docs', 'engineering', 'reviews', 'RRR-TEMPLATE.md');

type Section = { seq: string; title: string };
type FilenameResult = { ok: true; parsed: { rfc: string; slug: string; version: string } } | { ok: false; defect: string };
type TemplateResult = { ok: true; sections: Section[] } | { ok: false; defect: string };
type ReportDefect = { file: string; line: number; message: string };
type VerdictBlockResult = { ok: true; block: Record<string, unknown> } | { ok: false; defect: string };
type SchemaModule = {
  parseRfcReviewFilename: (rel: string) => FilenameResult;
  parseTemplateSections: (text: string) => TemplateResult;
  validateReviewReportContent: (rel: string, content: string, sections: readonly Section[]) => ReportDefect[];
  parseReportVerdictBlock: (content: string) => VerdictBlockResult;
};
const SCHEMA_EXPORTS = ['parseRfcReviewFilename', 'parseTemplateSections', 'validateReviewReportContent', 'parseReportVerdictBlock'] as const;

async function loadSchema(): Promise<SchemaModule> {
  const mod = (await import(SCHEMA_URL).catch(() => ({}))) as Partial<SchemaModule>;
  for (const name of SCHEMA_EXPORTS) {
    assert.equal(typeof mod[name], 'function', `${SCHEMA_REL} must export the pure parser ${name} (REQ-GOV-032)`);
  }
  return mod as SchemaModule;
}

/** The committed template's skeleton sections, checked for structure only: numbered from 01, contiguous, non-empty unique titles. */
function realSections(schema: SchemaModule): Section[] {
  const real = schema.parseTemplateSections(fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8'));
  assert.equal(real.ok, true, `the committed RRR-TEMPLATE.md must parse; got ${JSON.stringify(real)}`);
  if (!real.ok) return [];
  assert.ok(real.sections.length >= 2, `the committed skeleton must hold at least two sections; got ${JSON.stringify(real.sections)}`);
  return real.sections;
}

function readRepoFile(rel: string): string {
  const abs = path.join(REPO_ROOT, ...rel.split('/'));
  assert.equal(fs.existsSync(abs), true, `${rel} must exist`);
  return fs.readFileSync(abs, 'utf8');
}

/** Static `import ... from '<spec>'`, `export ... from '<spec>'` and `import('<spec>')` specifiers of a TypeScript source. */
function importSpecifiers(source: string): string[] {
  const specs: string[] = [];
  for (const m of source.matchAll(/^\s*(?:import|export)\s[^;]*?\sfrom\s+['"]([^'"]+)['"]/gm)) specs.push(m[1] ?? '');
  for (const m of source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) specs.push(m[1] ?? '');
  for (const m of source.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) specs.push(m[1] ?? '');
  return specs;
}

/** A synthetic RRR-TEMPLATE.md whose skeleton fence and section lines are given verbatim. */
function syntheticTemplate(skeletonBlock: string, opts?: { heading?: string }): string {
  return [
    '# RFC Review Report Template',
    '',
    'Synthetic fixture template.',
    '',
    `## ${opts?.heading ?? 'Report skeleton'}`,
    '',
    'Required sections follow.',
    '',
    skeletonBlock,
    '',
    '## Verdict block grammar',
    '',
    'Fields follow.',
    '',
  ].join('\n');
}

function skeleton(sectionLines: readonly string[], opts?: { open?: string; close?: string | null }): string {
  const open = opts?.open ?? '````markdown';
  const close = opts?.close === undefined ? '````' : opts.close;
  const lines = [
    open,
    '# RFC-<NNNN> Review: <Title> (v<M.N>)',
    '',
    '- Review of: [RFC-<NNNN>](../../../../rfcs/<NNNN>-<slug>.md)',
    '',
    ...sectionLines.flatMap((l, i) => (i === 0 ? [l, '', '```text', 'VERDICT: pass | fail | needs-author', '```', ''] : [l, '', 'Body.', ''])),
  ];
  if (close !== null) lines.push(close);
  return lines.join('\n');
}

/** Skeleton heading lines for the given sections, as RRR-TEMPLATE.md writes them. */
function skeletonLines(sections: readonly Section[]): string[] {
  return sections.map((s) => `## REV-<NNNN>-${s.seq}: ${s.title}`);
}

const REPORT_REL = 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md';

/** The fourteen verdict-block lines of a clean passing RFC-0000 round, as REV-<NNNN>-01 holds them. */
function verdictFields(verdict = 'pass'): string[] {
  return [
    `VERDICT: ${verdict}`,
    'TARGET: rfcs/0000-rfc-process.md',
    'ROUND: 1',
    'PASSES: 0, 1, 2, 3, 4',
    'SUBAGENTS: 5 dispatched, 5 completed',
    `OBJECTIONS: ${verdict === 'pass' ? '0' : '1'}`,
    'CORRECTIONS: 0',
    'RISKS: 1 (1 resolved, 0 unresolved)',
    'RECOMMENDATIONS: 2 (2 resolved, 0 unresolved)',
    'UNRESOLVED-FEEDBACK: 0',
    'DISPOSITION-LEDGER: none',
    `BLOCKING: ${verdict === 'pass' ? 'none' : 'R1-OBJ-01 open objection'}`,
    'EVIDENCE: rfcs/0000-rfc-process.md, commit abc1234',
    `REPORT: ${REPORT_REL}`,
  ];
}

type ReportOpts = {
  h1Version?: string;
  reviewSlug?: string;
  titles?: readonly string[];
  /** Lines placed in the REV-0000-01 section after its fenced verdict block. */
  rev01Extra?: readonly string[];
  /** Lines placed in the REV-0000-01 section before its fenced verdict block. */
  rev01Before?: readonly string[];
  verdict?: string;
  extra?: readonly string[];
};

/** A valid report for RFC-0000 v1.10 whose H2 sections follow `sections` (titles overridable for negative cases). */
function validReport(sections: readonly Section[], opts?: ReportOpts): string {
  const titles = opts?.titles ?? sections.map((s) => s.title);
  return [
    `# RFC-0000 Review: RFC-lite process (v${opts?.h1Version ?? '1.10'})`,
    '',
    `- Review of: [RFC-0000](../../../../rfcs/0000-${opts?.reviewSlug ?? 'rfc-process'}.md)`,
    '- Normative status: Non-normative review record (requirements live exclusively',
    '  in RFC-0000)',
    '',
    `## REV-0000-${sections[0]?.seq ?? '01'}: ${titles[0]}`,
    '',
    ...(opts?.rev01Before ?? []),
    '```text',
    ...verdictFields(opts?.verdict),
    '```',
    '',
    ...(opts?.rev01Extra ?? []),
    ...titles.slice(1).flatMap((title, i) => [`## REV-0000-${sections[i + 1]?.seq ?? ''}: ${title}`, '', 'Synthetic body.', '']),
    ...(opts?.extra ?? []),
  ].join('\n');
}

/** One-based line number of the first line equal to `line` in `content`. */
function lineOf(content: string, line: string, from = 0): number {
  const idx = content.split('\n').indexOf(line, from);
  assert.ok(idx >= 0, `fixture must hold the line ${JSON.stringify(line)}`);
  return idx + 1;
}

test('REQ-GOV-032 review-schema.ts is a zero-I/O leaf that repo-check, md-lint and ci import one way', async () => {
  await loadSchema();

  const leaf = readRepoFile(SCHEMA_REL);
  const forbiddenModules = /^(?:node:)?(?:fs|fs\/promises|child_process|net|http|https|http2|dgram|worker_threads|cluster)$/;
  for (const spec of importSpecifiers(leaf)) {
    assert.doesNotMatch(spec, forbiddenModules, `${SCHEMA_REL} must stay zero-I/O; it imports ${spec}`);
    assert.doesNotMatch(spec, /(?:^|\/)(?:repo-check|md-lint|ci)\//, `${SCHEMA_REL} must be a leaf that imports no consumer workspace; it imports ${spec}`);
  }
  assert.doesNotMatch(
    leaf,
    /\b(?:readFileSync|readdirSync|lstatSync|statSync|realpathSync|existsSync|openSync|spawnSync|execFileSync|execSync)\b/,
    `${SCHEMA_REL} must hold no file-system or process I/O calls`,
  );

  const consumers = ['tools/repo-check/src/review-reports.ts', 'tools/md-lint/src/pr-review-check.ts', 'tools/ci/src/pr-body.ts'];
  for (const rel of consumers) {
    const specs = importSpecifiers(readRepoFile(rel));
    assert.ok(
      specs.some((s) => s.endsWith('governance/src/review-schema.ts') || s === './review-schema.ts'),
      `${rel} must import its review parsers from ${SCHEMA_REL}; imports: ${specs.join(', ')}`,
    );
  }

  const ciSrc = path.join(REPO_ROOT, 'tools', 'ci', 'src');
  for (const name of fs
    .readdirSync(ciSrc)
    .filter((n) => n.endsWith('.ts'))
    .sort()) {
    const specs = importSpecifiers(fs.readFileSync(path.join(ciSrc, name), 'utf8'));
    for (const spec of specs) {
      assert.doesNotMatch(spec, /repo-check\/src\/review-reports\.ts$/, `tools/ci/src/${name} must take review parsers from ${SCHEMA_REL}, not ${spec}`);
    }
  }
});

test('REQ-GOV-031 REQ-GOV-032 review-schema.ts and review-reports.ts hold no section list of their own', async () => {
  const schema = await loadSchema();
  const titles = realSections(schema).map((s) => s.title);
  for (const rel of [SCHEMA_REL, 'tools/repo-check/src/review-reports.ts']) {
    const src = readRepoFile(rel);
    for (const title of titles) {
      assert.equal(src.includes(title), false, `${rel} must read section titles from RRR-TEMPLATE.md rather than hold "${title}" (REQ-GOV-031)`);
    }
  }
});

test('REQ-GOV-031 REQ-GOV-032 parseTemplateSections reads the one four-backtick markdown fence under Report skeleton', async () => {
  const schema = await loadSchema();

  // The committed template, checked for structure only (TC-0000-02 N42): numbers start at 01 and rise by one; titles are
  // non-empty and unique. The titles themselves stay in RRR-TEMPLATE.md.
  const sections = realSections(schema);
  assert.deepEqual(
    sections.map((s) => s.seq),
    sections.map((_, i) => String(i + 1).padStart(2, '0')),
    `committed skeleton numbers must start at 01 and be contiguous; got ${JSON.stringify(sections)}`,
  );
  for (const s of sections) assert.ok(s.title.trim().length > 0, `REV-<NNNN>-${s.seq} must carry a non-empty title`);
  assert.equal(new Set(sections.map((s) => s.title)).size, sections.length, `committed skeleton titles must be unique; got ${JSON.stringify(sections)}`);

  const valid = syntheticTemplate(skeleton(skeletonLines(sections)));
  const lf = schema.parseTemplateSections(valid);
  const crlf = schema.parseTemplateSections(valid.replace(/\n/g, '\r\n'));
  assert.equal(lf.ok, true, `valid synthetic template must parse; got ${JSON.stringify(lf)}`);
  if (lf.ok) assert.deepEqual(lf.sections, sections, 'a synthetic copy of the committed skeleton must parse to the same sections');
  assert.deepEqual(crlf, lf, 'a CRLF template must parse as its LF twin does (P4)');
});

test('REQ-GOV-031 REQ-GOV-032 N42 a section added to a temporary template becomes required with no code change', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);
  const nextSeq = String(sections.length + 1).padStart(2, '0');

  const six = schema.parseTemplateSections(syntheticTemplate(skeleton([...skeletonLines(sections), `## REV-<NNNN>-${nextSeq}: Extra`])));
  assert.equal(six.ok, true, `a template with an added section must parse; got ${JSON.stringify(six)}`);
  if (!six.ok) return;
  assert.deepEqual(six.sections.at(-1), { seq: nextSeq, title: 'Extra' });

  // A report holding only the committed sections now fails, naming the added section.
  const defects = schema.validateReviewReportContent(REPORT_REL, validReport(sections), six.sections);
  const text = defects.map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n');
  assert.ok(defects.length > 0, 'a report lacking the added template section must be rejected');
  assert.match(text, new RegExp(`REV-0000-${nextSeq}`), `defects must name the missing REV-0000-${nextSeq}; got:\n${text}`);

  // Adding the section to the report makes it pass again.
  const extended = validReport(six.sections);
  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, extended, six.sections), [], 'a report holding the added section must pass');
});

test('REQ-GOV-032 parseTemplateSections rejects zero, several, unclosed or misplaced skeleton fences and duplicate or non-contiguous IDs', async () => {
  const schema = await loadSchema();
  const lines = skeletonLines(realSections(schema));
  const sectionsBody = lines.join('\n\nBody.\n\n');
  const cases: readonly [string, string, RegExp][] = [
    ['no skeleton fence', syntheticTemplate(sectionsBody), /fence|skeleton/i],
    ['two skeleton fences', syntheticTemplate(`${skeleton(lines)}\n\n${skeleton(lines)}`), /fence|skeleton/i],
    ['unclosed skeleton fence', syntheticTemplate(skeleton(lines, { close: null })), /unclosed|close|fence/i],
    ['three-backtick skeleton fence', syntheticTemplate(skeleton(lines, { open: '```markdown', close: '```' })), /four|fence|skeleton/i],
    ['skeleton fence under another heading', syntheticTemplate(skeleton(lines), { heading: 'Example' }), /Report skeleton|fence|skeleton/i],
    ['duplicate REV-<NNNN>-02', syntheticTemplate(skeleton([lines[0] ?? '', lines[1] ?? '', '## REV-<NNNN>-02: Again', ...lines.slice(2)])), /duplicate|02/i],
    ['gap from 02 to 04', syntheticTemplate(skeleton([lines[0] ?? '', lines[1] ?? '', '## REV-<NNNN>-04: Later'])), /gap|contiguous|sequen|03|04/i],
    ['numbering starts at 02', syntheticTemplate(skeleton(lines.slice(1))), /01|start|sequen|contiguous/i],
  ];
  for (const [label, text, pattern] of cases) {
    const res = schema.parseTemplateSections(text);
    assert.equal(res.ok, false, `${label}: template must be rejected; got ${JSON.stringify(res)}`);
    if (!res.ok) {
      assert.ok(res.defect.trim().length > 0, `${label}: defect must be described`);
      assert.match(res.defect, pattern, `${label}: defect must name the template defect; got ${res.defect}`);
    }
  }
});

test('REQ-GOV-030 REQ-GOV-032 parseRfcReviewFilename parses the report grammar and rejects suffixes, date-only and invalid UTC names', async () => {
  const schema = await loadSchema();
  const ok = schema.parseRfcReviewFilename(REPORT_REL);
  assert.equal(ok.ok, true, `valid report filename must parse; got ${JSON.stringify(ok)}`);
  if (ok.ok) {
    assert.equal(ok.parsed.rfc, '0000');
    assert.equal(ok.parsed.slug, 'rfc-process');
    assert.equal(ok.parsed.version, '1.10');
  }
  for (const bad of [
    'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30.md',
    'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50-1.md',
    'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-13-40-25-99.md',
    'docs/engineering/reviews/code/0000-rfc-process-review-v1.10-2026-12-30-16-50.md',
  ]) {
    assert.equal(schema.parseRfcReviewFilename(bad).ok, false, `${bad} must be rejected`);
  }
});

test('REQ-GOV-032 validateReviewReportContent binds header version and slug to the filename and H2 titles and order to the template', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);
  const titles = sections.map((s) => s.title);
  const last = sections.at(-1) ?? { seq: '', title: '' };

  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, validReport(sections), sections), [], 'a valid report must pass');
  assert.deepEqual(
    schema.validateReviewReportContent(REPORT_REL, validReport(sections).replace(/\n/g, '\r\n'), sections),
    [],
    'a CRLF report must validate as its LF twin does (P4)',
  );

  const wrongTitles = [...titles];
  wrongTitles[1] = 'Wrong title';
  const swapped = [titles[0] ?? '', titles[2] ?? '', titles[1] ?? '', ...titles.slice(3)];
  const lastHeading = `## REV-0000-${last.seq}: ${last.title}`;
  const withoutLast = validReport(sections).slice(0, validReport(sections).indexOf(`\n${lastHeading}`) + 1);
  const cases: readonly [string, string, number | undefined, RegExp][] = [
    ['N12 H1 (v1.9) in a v1.10 file', validReport(sections, { h1Version: '1.9' }), 1, /version|v1\.9|v1\.10|H1|header/i],
    ['N12 Review of link to rfcs/0000-other.md', validReport(sections, { reviewSlug: 'other' }), 3, /Review of|slug|header/i],
    ['N13 ## REV-0000-02: Wrong title', validReport(sections, { titles: wrongTitles }), undefined, /title|REV-0000-02|heading/i],
    ['N13 titles out of template order', validReport(sections, { titles: swapped }), undefined, /title|order|REV-0000-0[23]|heading/i],
    ['N13 extra ## Notes H2', validReport(sections, { extra: ['## Notes', '', 'Extra notes.', ''] }), undefined, /Notes|heading|H2/i],
    ['N14 unclosed code fence', validReport(sections, { extra: ['```text', 'never closed', ''] }), undefined, /fence|unclosed|close/i],
    ['N11 omitted required section', withoutLast, undefined, new RegExp(`REV-0000-${last.seq}`)],
  ];
  assert.notEqual(withoutLast, validReport(sections), 'N11 fixture must drop the last template section');
  for (const [label, content, expectedLine, pattern] of cases) {
    const defects = schema.validateReviewReportContent(REPORT_REL, content, sections);
    assert.ok(defects.length > 0, `${label}: report must be rejected`);
    const text = defects.map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n');
    assert.match(text, pattern, `${label}: defects must name the defect; got:\n${text}`);
    if (expectedLine !== undefined) {
      assert.ok(
        defects.some((d) => d.line === expectedLine),
        `${label}: a defect must cite line ${expectedLine}; got:\n${text}`,
      );
    }
  }

  // N14: the defect cites the opening line of the unclosed fence.
  const unclosed = validReport(sections, { extra: ['```text', 'never closed', ''] });
  const openLine = unclosed.split('\n').lastIndexOf('```text') + 1;
  const fenceDefects = schema.validateReviewReportContent(REPORT_REL, unclosed, sections);
  assert.ok(
    fenceDefects.some((d) => d.line === openLine),
    `unclosed fence defect must cite opening line ${openLine}; got ${JSON.stringify(fenceDefects)}`,
  );
});

test('REQ-GOV-032 N43 validateReviewReportContent rejects HTML comments, HTML blocks and setext headings outside code fences, naming the line', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);

  // Each case: lines appended after the last section body, and the line the defect must cite.
  const cases: readonly [string, readonly string[], string][] = [
    ['HTML comment', ['<!-- note -->', ''], '<!-- note -->'],
    ['multi-line HTML comment', ['<!--', 'hidden note', '-->', ''], '<!--'],
    ['indented HTML comment', ['  <!-- indented note -->', ''], '  <!-- indented note -->'],
    ['HTML block <div>', ['<div>', ''], '<div>'],
    ['closing HTML tag', ['</details>', ''], '</details>'],
    ['processing instruction', ['<?xml version="1.0"?>', ''], '<?xml version="1.0"?>'],
    ['declaration', ['<!DOCTYPE html>', ''], '<!DOCTYPE html>'],
    ['setext heading underlined with ---', ['Title', '---', ''], '---'],
    ['setext heading underlined with ===', ['Title', '===', ''], '==='],
  ];
  for (const [label, extra, flagged] of cases) {
    const content = validReport(sections, { extra });
    const bodyStart = content.split('\n').length - extra.length;
    const expectedLine = lineOf(content, flagged, bodyStart);
    const underlined = flagged === '---' || flagged === '===' ? expectedLine - 1 : expectedLine;
    const defects = schema.validateReviewReportContent(REPORT_REL, content, sections);
    const text = defects.map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n');
    assert.ok(defects.length > 0, `N43 ${label}: a report holding it outside a code fence must be rejected`);
    assert.ok(
      defects.some((d) => d.line === expectedLine || d.line === underlined),
      `N43 ${label}: a defect must name line ${expectedLine}; got:\n${text}`,
    );
  }

  // The same lines inside a code fence pass, and a thematic break after a blank line is no setext heading.
  const fenced = validReport(sections, {
    extra: ['```text', '<!-- note -->', '<div>', '</details>', '<?xml version="1.0"?>', 'Title', '---', 'Title', '===', '```', '', 'Paragraph.', '', '---', ''],
  });
  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, fenced, sections), [], 'N43: the same lines inside a code fence must pass');
});

test('REQ-GOV-032 N43 validateReviewReportContent rejects a setext underline that is indented or carries trailing spaces, naming the underline line', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);

  // Each case: lines appended after the last section body, and the underline line the defect must cite.
  const cases: readonly [string, readonly string[], string][] = [
    ['indented ---', ['Title', '  ---', ''], '  ---'],
    ['--- with trailing spaces', ['Title', '---  ', ''], '---  '],
  ];
  for (const [label, extra, flagged] of cases) {
    const content = validReport(sections, { extra });
    const bodyStart = content.split('\n').length - extra.length;
    const expectedLine = lineOf(content, flagged, bodyStart);
    const defects = schema.validateReviewReportContent(REPORT_REL, content, sections);
    const text = defects.map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n');
    assert.ok(
      defects.some((d) => d.line === expectedLine),
      `N43 ${label}: a defect must name the underline on line ${expectedLine}; got:\n${text}`,
    );
  }

  // The same underlines inside a code fence pass.
  const fenced = validReport(sections, { extra: ['```text', 'Title', '  ---', 'Title', '---  ', '```', ''] });
  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, fenced, sections), [], 'N43: the same underlines inside a code fence must pass');
});

test('REQ-GOV-032 N51 validateReviewReportContent rejects a line holding the comment opener <!-- at any position outside code fences, naming that line', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);
  const hidden = verdictFields('pass');

  // Each case: a line holding the opener after other text, then fourteen passing field lines and a closing marker.
  const cases: readonly [string, string][] = [
    ['paragraph line ending in the opener', 'Reviewer note before the hidden block <!--'],
    ['list item whose text starts with the opener', '- <!-- hidden verdict block'],
  ];
  for (const [label, opener] of cases) {
    const extra = [opener, ...hidden, '-->', ''];
    const content = validReport(sections, { extra });
    const bodyStart = content.split('\n').length - extra.length;
    const openerLine = lineOf(content, opener, bodyStart);
    const defects = schema.validateReviewReportContent(REPORT_REL, content, sections);
    const text = defects.map((d) => `${d.file}:${d.line}: ${d.message}`).join('\n');
    const named = defects.filter((d) => d.line === openerLine);
    assert.ok(named.length > 0, `N51 ${label}: a defect must name the opener on line ${openerLine}; got:\n${text}`);
    assert.ok(
      named.some((d) => /comment|<!--/i.test(d.message)),
      `N51 ${label}: the defect on line ${openerLine} must name the HTML comment; got:\n${text}`,
    );
  }

  // Positive control: the same lines inside a text fence pass.
  const fenced = validReport(sections, {
    extra: ['```text', 'Reviewer note before the hidden block <!--', '- <!-- hidden verdict block', ...hidden, '-->', '```', ''],
  });
  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, fenced, sections), [], 'N51: the opener on lines inside a text fence must pass');
});

test('REQ-GOV-032 REQ-GOV-033 parseReportVerdictBlock reads the verdict block of REV-<NNNN>-01 only', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);
  const ok = schema.parseReportVerdictBlock(validReport(sections));
  assert.equal(ok.ok, true, `the REV-0000-01 block of a valid report must parse; got ${JSON.stringify(ok)}`);
  if (ok.ok) {
    assert.equal(ok.block.verdict, 'pass');
    assert.equal(String(ok.block.round), '1');
    const report = ok.block.report;
    const reportText = Array.isArray(report) ? report.join(', ') : String(report);
    assert.ok(reportText.includes(REPORT_REL), `block REPORT must hold the report path; got ${reportText}`);
  }

  const lines = validReport(sections).split('\n');
  const start = lines.indexOf('```text');
  const end = lines.indexOf('```', start + 1);
  const blockLines = lines.slice(start, end + 1);
  const withoutBlock = [...lines.slice(0, start), 'No verdict block here.', ...lines.slice(end + 1)];
  const noBlock = schema.parseReportVerdictBlock(withoutBlock.join('\n'));
  assert.equal(noBlock.ok, false, 'a report whose REV-0000-01 holds no verdict block must be rejected');

  const rev02 = withoutBlock.findIndex((l) => l.startsWith('## REV-0000-02:'));
  const misplaced = [...withoutBlock.slice(0, rev02 + 1), '', ...blockLines, ...withoutBlock.slice(rev02 + 1)];
  assert.equal(schema.parseReportVerdictBlock(misplaced.join('\n')).ok, false, 'a verdict block outside REV-0000-01 must not count');

  const thirteen = validReport(sections).replace(/^REPORT: .*\n/m, '');
  assert.equal(schema.parseReportVerdictBlock(thirteen).ok, false, 'a 13-field block lacking REPORT: must be rejected');
});

test('REQ-GOV-033 N48 parseReportVerdictBlock requires exactly one VERDICT: line in REV-<NNNN>-01, counting lines inside code fences', async () => {
  const schema = await loadSchema();
  const sections = realSections(schema);

  // Two fourteen-field blocks in the first section, the second inside an example fence.
  const twoBlocks = validReport(sections, { rev01Extra: ['Example:', '', '```text', ...verdictFields('fail'), '```', ''] });
  const firstVerdict = lineOf(twoBlocks, 'VERDICT: pass');
  const secondVerdict = lineOf(twoBlocks, 'VERDICT: fail');
  const two = schema.parseReportVerdictBlock(twoBlocks);
  assert.equal(two.ok, false, `N48: a REV-0000-01 section holding two VERDICT: lines must be rejected; got ${JSON.stringify(two)}`);
  if (!two.ok) {
    assert.match(two.defect, /VERDICT/, `N48: the defect must name the VERDICT: lines; got ${two.defect}`);
    for (const n of [firstVerdict, secondVerdict]) {
      assert.match(two.defect, new RegExp(`\\b${n}\\b`), `N48: the defect must name VERDICT: line ${n}; got ${two.defect}`);
    }
  }

  // A passing block hidden in an HTML comment ahead of the visible VERDICT: fail block.
  const commented = validReport(sections, { verdict: 'fail', rev01Before: ['<!--', ...verdictFields('pass'), '-->', ''] });
  const hidden = schema.parseReportVerdictBlock(commented);
  assert.equal(
    hidden.ok,
    false,
    `N48: a passing block inside an HTML comment ahead of a VERDICT: fail block must not parse as a pass; got ${JSON.stringify(hidden)}`,
  );
  if (!hidden.ok) assert.match(hidden.defect, /VERDICT/, `N48: the defect must name the VERDICT: lines; got ${hidden.defect}`);

  // The comment line itself is a report-validation defect.
  const commentDefects = schema.validateReviewReportContent(REPORT_REL, commented, sections);
  const commentLine = lineOf(commented, '<!--');
  assert.ok(
    commentDefects.some((d) => d.line === commentLine),
    `N48: report validation must name the HTML comment on line ${commentLine}; got ${JSON.stringify(commentDefects)}`,
  );
});
