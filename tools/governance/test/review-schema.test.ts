// Tests for the zero-I/O review-schema leaf (RFC-0000 REQ-GOV-031, REQ-GOV-032;
// D8efc-002, D1062-001, P17; TC-0000-02 P2, P4, N1, N11 to N14, N17).
// The leaf is loaded through a guarded dynamic import so that, before it
// exists, every test here fails by an assertion rather than a load error
// (RFC-0008 REQ-BLD-043).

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

const SKELETON_TITLES = [
  'Round summary and verdict',
  'Subagent dispatch and consolidation',
  'Consolidated findings',
  'Disposition Ledger',
  'Verification evidence',
];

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

const FIVE_SECTIONS = SKELETON_TITLES.map((title, i) => `## REV-<NNNN>-0${i + 1}: ${title}`);

const REPORT_REL = 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md';

function validReport(opts?: { h1Version?: string; reviewSlug?: string; titles?: readonly string[]; extra?: readonly string[] }): string {
  const titles = opts?.titles ?? SKELETON_TITLES;
  return [
    `# RFC-0000 Review: RFC-lite process (v${opts?.h1Version ?? '1.10'})`,
    '',
    `- Review of: [RFC-0000](../../../../rfcs/0000-${opts?.reviewSlug ?? 'rfc-process'}.md)`,
    '- Normative status: Non-normative review record (requirements live exclusively',
    '  in RFC-0000)',
    '',
    `## REV-0000-01: ${titles[0]}`,
    '',
    '```text',
    'VERDICT: pass',
    'TARGET: rfcs/0000-rfc-process.md',
    'ROUND: 1',
    'PASSES: 0, 1, 2, 3, 4',
    'SUBAGENTS: 5 dispatched, 5 completed',
    'OBJECTIONS: 0',
    'CORRECTIONS: 0',
    'RISKS: 1 (1 resolved, 0 unresolved)',
    'RECOMMENDATIONS: 2 (2 resolved, 0 unresolved)',
    'UNRESOLVED-FEEDBACK: 0',
    'DISPOSITION-LEDGER: none',
    'BLOCKING: none',
    'EVIDENCE: rfcs/0000-rfc-process.md, commit abc1234',
    `REPORT: ${REPORT_REL}`,
    '```',
    '',
    ...titles.slice(1).flatMap((title, i) => [`## REV-0000-0${i + 2}: ${title}`, '', 'Synthetic body.', '']),
    ...(opts?.extra ?? []),
  ].join('\n');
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
  await loadSchema();
  for (const rel of [SCHEMA_REL, 'tools/repo-check/src/review-reports.ts']) {
    const src = readRepoFile(rel);
    for (const title of SKELETON_TITLES.slice(0, 2)) {
      assert.equal(src.includes(title), false, `${rel} must read section titles from RRR-TEMPLATE.md rather than hold "${title}" (REQ-GOV-031)`);
    }
  }
});

test('REQ-GOV-031 REQ-GOV-032 parseTemplateSections reads the one four-backtick markdown fence under Report skeleton', async () => {
  const schema = await loadSchema();

  const real = schema.parseTemplateSections(fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8'));
  assert.equal(real.ok, true, `the committed RRR-TEMPLATE.md must parse; got ${JSON.stringify(real)}`);
  if (real.ok) {
    assert.deepEqual(
      real.sections.map((s) => s.seq),
      ['01', '02', '03', '04', '05'],
    );
    assert.deepEqual(
      real.sections.map((s) => s.title),
      SKELETON_TITLES,
    );
  }

  const valid = syntheticTemplate(skeleton(FIVE_SECTIONS));
  const lf = schema.parseTemplateSections(valid);
  const crlf = schema.parseTemplateSections(valid.replace(/\n/g, '\r\n'));
  assert.equal(lf.ok, true, `valid synthetic template must parse; got ${JSON.stringify(lf)}`);
  assert.deepEqual(crlf, lf, 'a CRLF template must parse as its LF twin does (P4)');

  // P2: a sixth skeleton section becomes required with no code change.
  const six = schema.parseTemplateSections(syntheticTemplate(skeleton([...FIVE_SECTIONS, '## REV-<NNNN>-06: Extra'])));
  assert.equal(six.ok, true);
  if (six.ok) assert.deepEqual(six.sections.at(-1), { seq: '06', title: 'Extra' });
});

test('REQ-GOV-032 parseTemplateSections rejects zero, several, unclosed or misplaced skeleton fences and duplicate or non-contiguous IDs', async () => {
  const schema = await loadSchema();
  const sectionsBody = FIVE_SECTIONS.join('\n\nBody.\n\n');
  const cases: readonly [string, string, RegExp][] = [
    ['no skeleton fence', syntheticTemplate(sectionsBody), /fence|skeleton/i],
    ['two skeleton fences', syntheticTemplate(`${skeleton(FIVE_SECTIONS)}\n\n${skeleton(FIVE_SECTIONS)}`), /fence|skeleton/i],
    ['unclosed skeleton fence', syntheticTemplate(skeleton(FIVE_SECTIONS, { close: null })), /unclosed|close|fence/i],
    ['three-backtick skeleton fence', syntheticTemplate(skeleton(FIVE_SECTIONS, { open: '```markdown', close: '```' })), /four|fence|skeleton/i],
    ['skeleton fence under another heading', syntheticTemplate(skeleton(FIVE_SECTIONS), { heading: 'Example' }), /Report skeleton|fence|skeleton/i],
    [
      'duplicate REV-<NNNN>-02',
      syntheticTemplate(skeleton([FIVE_SECTIONS[0] ?? '', FIVE_SECTIONS[1] ?? '', '## REV-<NNNN>-02: Again', FIVE_SECTIONS[2] ?? ''])),
      /duplicate|02/i,
    ],
    [
      'gap from 02 to 04',
      syntheticTemplate(skeleton([FIVE_SECTIONS[0] ?? '', FIVE_SECTIONS[1] ?? '', FIVE_SECTIONS[3] ?? ''])),
      /gap|contiguous|sequen|03|04/i,
    ],
    ['numbering starts at 02', syntheticTemplate(skeleton(FIVE_SECTIONS.slice(1))), /01|start|sequen|contiguous/i],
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
  const tpl = schema.parseTemplateSections(fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8'));
  assert.equal(tpl.ok, true);
  if (!tpl.ok) return;

  assert.deepEqual(schema.validateReviewReportContent(REPORT_REL, validReport(), tpl.sections), [], 'a valid report must pass');
  assert.deepEqual(
    schema.validateReviewReportContent(REPORT_REL, validReport().replace(/\n/g, '\r\n'), tpl.sections),
    [],
    'a CRLF report must validate as its LF twin does (P4)',
  );

  const wrongTitles = [...SKELETON_TITLES];
  wrongTitles[1] = 'Wrong title';
  const swapped = [SKELETON_TITLES[0] ?? '', SKELETON_TITLES[2] ?? '', SKELETON_TITLES[1] ?? '', SKELETON_TITLES[3] ?? '', SKELETON_TITLES[4] ?? ''];
  const cases: readonly [string, string, number | undefined, RegExp][] = [
    ['N12 H1 (v1.9) in a v1.10 file', validReport({ h1Version: '1.9' }), 1, /version|v1\.9|v1\.10|H1|header/i],
    ['N12 Review of link to rfcs/0000-other.md', validReport({ reviewSlug: 'other' }), 3, /Review of|slug|header/i],
    ['N13 ## REV-0000-02: Wrong title', validReport({ titles: wrongTitles }), undefined, /title|REV-0000-02|heading/i],
    ['N13 titles out of template order', validReport({ titles: swapped }), undefined, /title|order|REV-0000-0[23]|heading/i],
    ['N13 extra ## Notes H2', validReport({ extra: ['## Notes', '', 'Extra notes.', ''] }), undefined, /Notes|heading|H2/i],
    ['N14 unclosed code fence', validReport({ extra: ['```text', 'never closed', ''] }), undefined, /fence|unclosed|close/i],
    ['N11 omitted required section', validReport().replace(/\n## REV-0000-05: Verification evidence[\s\S]*$/, '\n'), undefined, /REV-0000-05/],
  ];
  for (const [label, content, expectedLine, pattern] of cases) {
    const defects = schema.validateReviewReportContent(REPORT_REL, content, tpl.sections);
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
  const unclosed = validReport({ extra: ['```text', 'never closed', ''] });
  const openLine = unclosed.split('\n').lastIndexOf('```text') + 1;
  const fenceDefects = schema.validateReviewReportContent(REPORT_REL, unclosed, tpl.sections);
  assert.ok(
    fenceDefects.some((d) => d.line === openLine),
    `unclosed fence defect must cite opening line ${openLine}; got ${JSON.stringify(fenceDefects)}`,
  );
});

test('REQ-GOV-032 REQ-GOV-033 parseReportVerdictBlock reads the verdict block of REV-<NNNN>-01 only', async () => {
  const schema = await loadSchema();
  const ok = schema.parseReportVerdictBlock(validReport());
  assert.equal(ok.ok, true, `the REV-0000-01 block of a valid report must parse; got ${JSON.stringify(ok)}`);
  if (ok.ok) {
    assert.equal(ok.block.verdict, 'pass');
    assert.equal(String(ok.block.round), '1');
    const report = ok.block.report;
    const reportText = Array.isArray(report) ? report.join(', ') : String(report);
    assert.ok(reportText.includes(REPORT_REL), `block REPORT must hold the report path; got ${reportText}`);
  }

  const lines = validReport().split('\n');
  const start = lines.indexOf('```text');
  const end = lines.indexOf('```', start + 1);
  const blockLines = lines.slice(start, end + 1);
  const withoutBlock = [...lines.slice(0, start), 'No verdict block here.', ...lines.slice(end + 1)];
  const noBlock = schema.parseReportVerdictBlock(withoutBlock.join('\n'));
  assert.equal(noBlock.ok, false, 'a report whose REV-0000-01 holds no verdict block must be rejected');

  const rev02 = withoutBlock.findIndex((l) => l.startsWith('## REV-0000-02:'));
  const misplaced = [...withoutBlock.slice(0, rev02 + 1), '', ...blockLines, ...withoutBlock.slice(rev02 + 1)];
  assert.equal(schema.parseReportVerdictBlock(misplaced.join('\n')).ok, false, 'a verdict block outside REV-0000-01 must not count');

  const thirteen = validReport().replace(/^REPORT: .*\n/m, '');
  assert.equal(schema.parseReportVerdictBlock(thirteen).ok, false, 'a 13-field block lacking REPORT: must be rejected');
});
