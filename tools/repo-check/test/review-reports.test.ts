// Tests for persisted RFC review report linter and layout
// (RFC-0000 REQ-GOV-030, REQ-GOV-031, REQ-GOV-032; D8efc-002, D1062-001, D40ff-008, P11, P17).
// Invokes tools/repo-check/src/review-reports.ts via spawnSync so RED commits fail strictly by AssertionError.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REVIEW_REPORTS_CLI = path.resolve(import.meta.dirname, '..', 'src', 'review-reports.ts');
const REAL_TEMPLATE_PATH = path.join(REPO_ROOT, 'docs', 'engineering', 'reviews', 'RRR-TEMPLATE.md');

function cleanEnv(tempHome: string): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  env.HOME = tempHome;
  env.USERPROFILE = tempHome;
  return env;
}

function makeTempTree(t: TestContext, files: Record<string, string>): { dir: string; home: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-review-reports-'));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-review-home-'));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  });
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return { dir, home };
}

function runReviewCli(args: readonly string[], tempHome: string): { status: number; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, [REVIEW_REPORTS_CLI, ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
    env: cleanEnv(tempHome),
  });
  return {
    status: r.status ?? 1,
    stdout: r.stdout ?? '',
    stderr: r.stderr ?? '',
  };
}

function buildValidReport(opts?: {
  rfc?: string;
  slug?: string;
  version?: string;
  timestamp?: string;
  wrappedHeader?: boolean;
  includeFencedReqTable?: boolean;
  extraSections?: string[];
}): string {
  const rfc = opts?.rfc ?? '0001';
  const slug = opts?.slug ?? 'sample-spec';
  const version = opts?.version ?? '1.0';
  const timestamp = opts?.timestamp ?? '2026-12-30-16-00';
  const reportRel = `docs/engineering/reviews/rfcs/${rfc}-${slug}-review-v${version}-${timestamp}.md`;
  const normativeLine =
    opts?.wrappedHeader === true
      ? `- Normative status: Non-normative review record (requirements live exclusively\n  in RFC-${rfc})`
      : `- Normative status: Non-normative review record (requirements live exclusively in RFC-${rfc})`;
  const fencedReqExample =
    opts?.includeFencedReqTable === true
      ? [
          '',
          '```markdown',
          '| ID | Requirement (EARS) |',
          '| --- | --- |',
          '| REQ-TST-001 | Quoted requirement example inside a fenced code block. [example] |',
          '```',
        ].join('\n')
      : '';

  return [
    `# RFC-${rfc} Review: Sample specification (v${version})`,
    '',
    `- Review of: [RFC-${rfc}](../../../../rfcs/${rfc}-${slug}.md)`,
    normativeLine,
    '',
    `## REV-${rfc}-01: Round summary and verdict`,
    '',
    '```text',
    'VERDICT: pass',
    `TARGET: rfcs/${rfc}-${slug}.md`,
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
    `EVIDENCE: rfcs/${rfc}-${slug}.md, commit abc1234`,
    `REPORT: ${reportRel}`,
    '```',
    '',
    `## REV-${rfc}-02: Subagent dispatch and consolidation`,
    '',
    'Pinned commit abc1234. Five isolated subagents dispatched and completed with zero duplicates.',
    '',
    `## REV-${rfc}-03: Consolidated findings`,
    '',
    'None.',
    '',
    `## REV-${rfc}-04: Disposition Ledger`,
    '',
    'None (Round 1).',
    '',
    `## REV-${rfc}-05: Verification evidence`,
    '',
    'Checked links and requirement tables on commit abc1234.',
    fencedReqExample,
    ...(opts?.extraSections ?? []),
    '',
  ].join('\n');
}

function assertActionableFailure(
  res: { status: number; stdout: string; stderr: string },
  expectedFile: string,
  tempDir: string,
  tempHome: string,
  label: string,
): void {
  const combined = `${res.stdout}\n${res.stderr}`;
  assert.equal(res.status, 1, `${label}: expected exit 1, got ${res.status}\n${combined}`);
  assert.match(res.stderr, /Found:/, `${label}: stderr must include Found: diagnostic; got:\n${res.stderr}`);
  assert.match(res.stderr, /Fix:/, `${label}: stderr must include Fix: diagnostic; got:\n${res.stderr}`);
  assert.match(res.stderr, /Retest:/, `${label}: stderr must include Retest: diagnostic; got:\n${res.stderr}`);
  assert.ok(res.stderr.includes(expectedFile), `${label}: stderr must name ${expectedFile}; got:\n${res.stderr}`);
  assert.ok(
    res.stderr.includes(`npm run check:review -- ${expectedFile}`),
    `${label}: stderr must direct targeted rerun "npm run check:review -- ${expectedFile}"; got:\n${res.stderr}`,
  );
  assert.ok(!combined.includes(tempDir), `${label}: diagnostics must not leak local temp root path (P11); got:\n${combined}`);
  assert.ok(!combined.includes(tempHome), `${label}: diagnostics must not leak temp home path (P11); got:\n${combined}`);
}

test('REQ-GOV-030 REQ-GOV-032 targeted check:review and repo-wide audit:reviews pass on valid reports including wrapped headers and fenced REQ-* blocks', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const singleLineRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const wrappedRel = 'docs/engineering/reviews/rfcs/0002-wrapped-spec-review-v2.1-2024-02-29-23-59.md';
  const boundaryRel = 'docs/engineering/reviews/rfcs/0003-boundary-spec-review-v0.1-2026-01-01-00-00.md';
  const { dir, home } = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [singleLineRel]: buildValidReport({ rfc: '0001', slug: 'sample-spec', version: '1.0', timestamp: '2026-12-30-16-00' }),
    [wrappedRel]: buildValidReport({
      rfc: '0002',
      slug: 'wrapped-spec',
      version: '2.1',
      timestamp: '2024-02-29-23-59',
      wrappedHeader: true,
      includeFencedReqTable: true,
    }),
    [boundaryRel]: buildValidReport({ rfc: '0003', slug: 'boundary-spec', version: '0.1', timestamp: '2026-01-01-00-00' }),
  });

  const helpRes = runReviewCli(['--help'], home);
  assert.equal(helpRes.status, 0, `--help must exit 0; stderr:\n${helpRes.stderr}`);
  assert.match(helpRes.stdout, /Usage:/i, `--help must print usage; got:\n${helpRes.stdout}`);

  for (const rel of [singleLineRel, wrappedRel, boundaryRel]) {
    const targeted = runReviewCli(['--root', dir, rel], home);
    assert.equal(targeted.status, 0, `targeted check:review must pass on ${rel}; stderr:\n${targeted.stderr}`);
  }

  const auditAll = runReviewCli(['--root', dir, '--all'], home);
  assert.equal(auditAll.status, 0, `audit:reviews --all must pass on valid reports; stderr:\n${auditAll.stderr}`);

  // Empty rfcs/ directory (e.g., containing only .gitkeep) passes --all cleanly.
  const emptyTree = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    'docs/engineering/reviews/rfcs/.gitkeep': '',
  });
  const emptyAudit = runReviewCli(['--root', emptyTree.dir, '--all'], emptyTree.home);
  assert.equal(emptyAudit.status, 0, `audit:reviews --all must pass when rfcs/ has zero reports; stderr:\n${emptyAudit.stderr}`);
});

test('REQ-GOV-031 REQ-GOV-032 dynamically loads required REV-<NNNN>-<NN> sections from RRR-TEMPLATE.md without code changes', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8').replace(/\r\n/g, '\n');
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const { dir, home } = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [reportRel]: buildValidReport(),
  });

  const initialPass = runReviewCli(['--root', dir, reportRel], home);
  assert.equal(initialPass.status, 0, `valid 5-section report must pass against current RRR-TEMPLATE.md; stderr:\n${initialPass.stderr}`);

  // Add a 6th required section directly in the temp RRR-TEMPLATE.md fenced markdown skeleton.
  const marker = '## REV-<NNNN>-05: Verification evidence';
  assert.ok(template.includes(marker), 'real RRR-TEMPLATE.md must define REV-<NNNN>-05 in its skeleton');
  const updatedTemplate = template.replace(
    `${marker}\n\nRecord sanitized commands run, files inspected, commit SHAs verified and check\nresults (\`P11\` clean).`,
    `${marker}\n\nRecord sanitized commands run, files inspected, commit SHAs verified and check\nresults (\`P11\` clean).\n\n## REV-<NNNN>-06: Follow-up checklist\n\nRecord follow-up tasks.`,
  );
  assert.notEqual(updatedTemplate, template, 'temp RRR-TEMPLATE.md must be updated with REV-<NNNN>-06');
  fs.writeFileSync(path.join(dir, 'docs', 'engineering', 'reviews', 'RRR-TEMPLATE.md'), updatedTemplate, 'utf8');

  const dynamicFail = runReviewCli(['--root', dir, reportRel], home);
  assertActionableFailure(dynamicFail, reportRel, dir, home, 'omitted dynamically added REV-0001-06');
  assert.ok(dynamicFail.stderr.includes('REV-0001-06'), `stderr must name missing section REV-0001-06; got:\n${dynamicFail.stderr}`);

  // Adding REV-0001-06 to the report makes it pass again.
  fs.writeFileSync(
    path.join(dir, ...reportRel.split('/')),
    buildValidReport({ extraSections: ['', '## REV-0001-06: Follow-up checklist', '', 'None.'] }),
    'utf8',
  );
  const dynamicPass = runReviewCli(['--root', dir, reportRel], home);
  assert.equal(dynamicPass.status, 0, `report with added REV-0001-06 must pass; stderr:\n${dynamicPass.stderr}`);
});

test('REQ-GOV-030 REQ-GOV-032 rejects malformed filenames, unlisted directories, and out-of-range UTC timestamps with P11-sanitized diagnostics', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const badFiles: readonly [string, string, RegExp][] = [
    ['unlisted directory', 'docs/engineering/reviews/other/0001-sample-spec-review-v1.0-2026-12-30-16-00.md', /unlisted|directory|rfcs\//i],
    ['missing UTC HH-MM', 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30.md', /filename|HH-MM|timestamp/i],
    ['numeric collision suffix -1', 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00-1.md', /filename|suffix|timestamp/i],
    [
      'out-of-range date and time 2026-13-40-25-99',
      'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-13-40-25-99.md',
      /date|month|day|hour|minute|time|UTC/i,
    ],
    ['non-leap Feb 29 calendar day', 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-02-29-12-00.md', /calendar|date|day|UTC/i],
    ['valid date with invalid hour 24-00', 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-24-00.md', /hour|time|HH|UTC|00.23/i],
    ['valid date with invalid minute 12-60', 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-12-60.md', /minute|time|MM|UTC|00.59/i],
  ];

  for (const [label, rel, defectPattern] of badFiles) {
    const { dir, home } = makeTempTree(t, {
      'docs/engineering/reviews/RRR-TEMPLATE.md': template,
      [rel]: buildValidReport(),
    });
    const res = runReviewCli(['--root', dir, rel], home);
    assertActionableFailure(res, rel, dir, home, label);
    assert.match(res.stderr, defectPattern, `${label}: stderr must identify the specific filename/timestamp defect; got:\n${res.stderr}`);
  }

  // Repo-wide --all negative control (a): unlisted directory under docs/engineering/reviews/.
  const unlistedRel = 'docs/engineering/reviews/other/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const unlistedTree = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [unlistedRel]: buildValidReport(),
  });
  const allUnlisted = runReviewCli(['--root', unlistedTree.dir, '--all'], unlistedTree.home);
  assertActionableFailure(allUnlisted, unlistedRel, unlistedTree.dir, unlistedTree.home, '--all unlisted directory');
  assert.match(allUnlisted.stderr, /unlisted|directory|rfcs\//i, `--all unlisted directory must explain directory defect; got:\n${allUnlisted.stderr}`);

  // Repo-wide --all negative control (b): schema-invalid report under docs/engineering/reviews/rfcs/.
  const validRel = 'docs/engineering/reviews/rfcs/0002-good-spec-review-v1.0-2026-12-30-16-05.md';
  const brokenRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const invalidTree = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [validRel]: buildValidReport({ rfc: '0002', slug: 'good-spec', version: '1.0', timestamp: '2026-12-30-16-05' }),
    [brokenRel]: buildValidReport().replace(/\n## REV-0001-05: Verification evidence[\s\S]*$/, '\n'),
  });
  const allInvalid = runReviewCli(['--root', invalidTree.dir, '--all'], invalidTree.home);
  assertActionableFailure(allInvalid, brokenRel, invalidTree.dir, invalidTree.home, '--all schema-invalid report');
  assert.match(allInvalid.stderr, /REV-0001-05/, `--all schema-invalid report must name missing REV-0001-05; got:\n${allInvalid.stderr}`);
});

test('REQ-GOV-030 REQ-GOV-032 rejects malformed 3-line headers, bad or mismatched REV H2 IDs, missing sections, and non-fenced REQ-* tables', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const valid = buildValidReport();

  const cases: readonly [string, string, RegExp][] = [
    ['missing H1 header', valid.replace('# RFC-0001 Review: Sample specification (v1.0)', 'RFC-0001 Review'), /header|H1|RFC-0001/i],
    ['mismatched RFC number in H1', valid.replace('# RFC-0001 Review:', '# RFC-0099 Review:'), /RFC-0001|header|H1/i],
    ['missing Review of line', valid.replace('- Review of: [RFC-0001](../../../../rfcs/0001-sample-spec.md)\n', ''), /Review of|header/i],
    [
      'missing Normative status line',
      valid.replace('- Normative status: Non-normative review record (requirements live exclusively in RFC-0001)\n', ''),
      /Normative status|header/i,
    ],
    [
      'non-sequential REV H2 gap with all required sections intact',
      `${valid}\n## REV-0001-07: Extra\n\nOut-of-sequence section.\n`,
      /non-sequential|sequential|expected\s+REV-0001-06|sequence/i,
    ],
    ['duplicate REV H2 ID with all required sections intact', `${valid}\n## REV-0001-05: Duplicate\n\nDuplicate section ID.\n`, /duplicate/i],
    [
      'mismatched RFC number in REV H2 with all required sections intact',
      `${valid}\n## REV-0002-06: Wrong RFC\n\nMismatched RFC number.\n`,
      /mismatch|does not match|0002.*0001|0001.*0002/i,
    ],
    ['missing required template section REV-0001-05', valid.replace(/\n## REV-0001-05: Verification evidence[\s\S]*$/, '\n'), /REV-0001-05/],
    [
      'normative REQ-* table outside fenced code blocks',
      `${valid}\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Normative table leaked into review record (contact fixture-user@example.org /Users/fixture-user/notes.md). [example] |\n`,
      /REQ-TST-001|REQ-\*|normative/i,
    ],
    [
      'bare first-column REQ-* row under non-EARS table header',
      `${valid}\n| Item | Note |\n| --- | --- |\n| REQ-TST-002 | Bare first-column requirement row outside fence. |\n`,
      /REQ-TST-002|REQ-\*|first-column|normative/i,
    ],
  ];

  for (const [label, content, defectPattern] of cases) {
    const { dir, home } = makeTempTree(t, {
      'docs/engineering/reviews/RRR-TEMPLATE.md': template,
      [reportRel]: content,
    });
    const res = runReviewCli(['--root', dir, reportRel], home);
    assertActionableFailure(res, reportRel, dir, home, label);
    assert.match(res.stderr, defectPattern, `${label}: stderr must describe the defect; got:\n${res.stderr}`);
    assert.match(res.stderr, /:\d+|\bline\s+\d+/i, `${label}: stderr must include a line reference; got:\n${res.stderr}`);
    assert.equal(res.stderr.includes('fixture-user@example.org'), false, `${label}: stderr must not echo private email (P11); got:\n${res.stderr}`);
    assert.equal(res.stderr.includes('/Users/fixture-user/notes.md'), false, `${label}: stderr must not echo private home path (P11); got:\n${res.stderr}`);
  }
});

test('REQ-GOV-032 N43 check:review exits 1 naming the line of an HTML comment, an HTML block or a setext heading outside a code fence', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const cases: readonly [string, string[], string][] = [
    ['HTML comment', ['', '<!-- note -->'], '<!-- note -->'],
    ['HTML block', ['', '<div>'], '<div>'],
    ['setext heading', ['', 'Title', '---'], '---'],
  ];
  for (const [label, extraSections, flagged] of cases) {
    const content = buildValidReport({ extraSections });
    const lineNo = content.split('\n').indexOf(flagged) + 1;
    assert.ok(lineNo > 0, `${label}: fixture must hold ${flagged}`);
    const { dir, home } = makeTempTree(t, { 'docs/engineering/reviews/RRR-TEMPLATE.md': template, [reportRel]: content });
    const res = runReviewCli(['--root', dir, reportRel], home);
    assertActionableFailure(res, reportRel, dir, home, `N43 ${label}`);
    const underlined = flagged === '---' ? lineNo - 1 : lineNo;
    assert.ok(
      res.stderr.includes(`${reportRel}:${lineNo}:`) || res.stderr.includes(`${reportRel}:${underlined}:`),
      `N43 ${label}: stderr must name line ${lineNo} of ${reportRel}; got:\n${res.stderr}`,
    );
  }

  // The same lines inside a code fence pass.
  const fenced = buildValidReport({ extraSections: ['', '```text', '<!-- note -->', '<div>', 'Title', '---', '```'] });
  const ok = makeTempTree(t, { 'docs/engineering/reviews/RRR-TEMPLATE.md': template, [reportRel]: fenced });
  const okRes = runReviewCli(['--root', ok.dir, reportRel], ok.home);
  assert.equal(okRes.status, 0, `N43: the same lines inside a code fence must pass; stderr:\n${okRes.stderr}`);
});

test('REQ-GOV-032 N51 check:review exits 1 naming the line that holds the comment opener <!-- after other text outside a code fence', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  // The fourteen passing field lines of the report's own verdict block, hidden after the opener.
  const validLines = buildValidReport().split('\n');
  const fenceStart = validLines.indexOf('```text');
  const hidden = validLines.slice(fenceStart + 1, validLines.indexOf('```', fenceStart + 1));
  assert.equal(hidden.length, 14, `fixture: the verdict block must hold fourteen field lines; got ${hidden.length}`);

  const cases: readonly [string, string][] = [
    ['paragraph line ending in the opener', 'Reviewer note before the hidden block <!--'],
    ['list item whose text starts with the opener', '- <!-- hidden verdict block'],
  ];
  for (const [label, opener] of cases) {
    const content = buildValidReport({ extraSections: ['', opener, ...hidden, '-->'] });
    const lineNo = content.split('\n').indexOf(opener) + 1;
    assert.ok(lineNo > 0, `${label}: fixture must hold ${opener}`);
    const { dir, home } = makeTempTree(t, { 'docs/engineering/reviews/RRR-TEMPLATE.md': template, [reportRel]: content });
    const res = runReviewCli(['--root', dir, reportRel], home);
    assertActionableFailure(res, reportRel, dir, home, `N51 ${label}`);
    assert.ok(res.stderr.includes(`${reportRel}:${lineNo}:`), `N51 ${label}: stderr must name line ${lineNo} of ${reportRel}; got:\n${res.stderr}`);
  }

  // Positive control: the same lines inside a text fence pass.
  const fenced = buildValidReport({
    extraSections: ['', '```text', 'Reviewer note before the hidden block <!--', '- <!-- hidden verdict block', ...hidden, '-->', '```'],
  });
  const ok = makeTempTree(t, { 'docs/engineering/reviews/RRR-TEMPLATE.md': template, [reportRel]: fenced });
  const okRes = runReviewCli(['--root', ok.dir, reportRel], ok.home);
  assert.equal(okRes.status, 0, `N51: the opener on lines inside a text fence must pass; stderr:\n${okRes.stderr}`);
});

test('REQ-GOV-032 exits 2 with actionable recovery when RRR-TEMPLATE.md is missing', (t) => {
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
  const { dir, home } = makeTempTree(t, {
    [reportRel]: buildValidReport(),
  });

  const res = runReviewCli(['--root', dir, '--all'], home);
  const combined = `${res.stdout}\n${res.stderr}`;
  assert.equal(res.status, 2, `missing RRR-TEMPLATE.md must exit 2, got ${res.status}\n${combined}`);
  assert.ok(res.stderr.includes('docs/engineering/reviews/RRR-TEMPLATE.md'), `stderr must name missing template; got:\n${res.stderr}`);
  assert.match(res.stderr, /Found:/, `stderr must include Found:; got:\n${res.stderr}`);
  assert.match(res.stderr, /Fix:/, `stderr must include Fix:; got:\n${res.stderr}`);
  assert.match(res.stderr, /Retest:/, `stderr must include Retest:; got:\n${res.stderr}`);
  assert.ok(!combined.includes(dir), `stderr must not leak local temp dir (P11); got:\n${combined}`);
});

test('REQ-GOV-030 REQ-GOV-031 REQ-GOV-032 repository layout, package.json wiring, and rfc-reader boundary', (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-review-repo-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }));

  // Durable layout under docs/engineering/reviews/ (REQ-GOV-030, REQ-GOV-031).
  assert.equal(fs.existsSync(REAL_TEMPLATE_PATH), true, 'docs/engineering/reviews/RRR-TEMPLATE.md must exist');
  for (const sub of ['rfcs', 'compliance', 'code', 'docs']) {
    const subDir = path.join(REPO_ROOT, 'docs', 'engineering', 'reviews', sub);
    assert.equal(fs.existsSync(subDir) && fs.statSync(subDir).isDirectory(), true, `docs/engineering/reviews/${sub}/ must exist`);
  }

  // tools/governance/src/rfc-reader.ts remains unchanged and does not scan docs/engineering/reviews/ (REQ-GOV-030).
  const rfcReader = fs.readFileSync(path.join(REPO_ROOT, 'tools', 'governance', 'src', 'rfc-reader.ts'), 'utf8');
  assert.equal(rfcReader.includes('docs/engineering/reviews'), false, 'rfc-reader.ts must not scan docs/engineering/reviews/');

  // package.json wires check:review, audit:reviews, and audit:reviews inside check (REQ-GOV-032).
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  assert.equal(pkg.scripts?.['check:review'], 'node tools/repo-check/src/review-reports.ts', 'package.json must wire check:review');
  assert.equal(pkg.scripts?.['audit:reviews'], 'node tools/repo-check/src/review-reports.ts --all', 'package.json must wire audit:reviews');
  assert.ok(pkg.scripts?.check?.includes('npm run audit:reviews'), 'npm run check must run npm run audit:reviews');

  // Real repo audit passes cleanly.
  const auditReal = runReviewCli(['--root', REPO_ROOT, '--all'], home);
  assert.equal(auditReal.status, 0, `audit:reviews on real repository must exit 0; stderr:\n${auditReal.stderr}`);
});
