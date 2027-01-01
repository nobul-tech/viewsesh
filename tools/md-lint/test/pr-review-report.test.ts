// Tests for RFC-0000 REQ-GOV-033: 14th REPORT: field in ## RFC review blocks
// verified against committed files at <head> (--range) or workspace root (--files)
// for existence, RFC coverage, and review-reports.ts schema validity without echoing raw PR text (REQ-HRN-071).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { checkPrReviews, formatPrReviewsReport } from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const REAL_TEMPLATE_PATH = path.join(REPO_ROOT, 'docs', 'engineering', 'reviews', 'RRR-TEMPLATE.md');

const BOT_AUTHORS = JSON.stringify({ version: 1, bots: [] }, null, 2);

/** An RFC fixture opening with the YAML frontmatter whose `version` the REPORT gate binds each cited report to (REQ-GOV-033). */
function rfcWithFrontmatter(num: string, body: string): string {
  return [
    '---',
    `rfc: "${num}"`,
    'status: Proposed',
    'created: "2026-12-01"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    'description: "Synthetic fixture RFC for the REPORT gate tests."',
    'authors:',
    '  - "fixture"',
    '---',
    '',
    body,
  ].join('\n');
}

function cleanEnv(tempHome: string): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete env.GITHUB_EVENT_PATH;
  env.HOME = tempHome;
  env.USERPROFILE = tempHome;
  return env;
}

function makeTempTree(t: TestContext, files: Record<string, string>): { dir: string; home: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pr-report-'));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pr-report-home-'));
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

// A report's REPORT: names every report of its round (RRR-TEMPLATE.md, REQ-GOV-033); `roundReports` lists them when
// the round reviews more than one RFC.
function buildValidReport(rfc: string, slug: string, timestamp = '2026-12-30-16-00', roundReports?: readonly string[]): string {
  const reportRel = roundReports?.join(', ') ?? `docs/engineering/reviews/rfcs/${rfc}-${slug}-review-v1.0-${timestamp}.md`;
  return [
    `# RFC-${rfc} Review: ${slug} (v1.0)`,
    '',
    `- Review of: [RFC-${rfc}](../../../../rfcs/${rfc}-${slug}.md)`,
    `- Normative status: Non-normative review record (requirements live exclusively in RFC-${rfc})`,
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
    'Five isolated workers completed.',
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
    'Verified cleanly.',
    '',
  ].join('\n');
}

function buildRfcSection(overrides: Record<string, string | undefined> = {}): string {
  const defaults: Record<string, string> = {
    VERDICT: 'pass',
    TARGET: 'rfcs/0001-sample.md',
    ROUND: '1',
    PASSES: '0, 1, 2, 3, 4',
    SUBAGENTS: '5 dispatched, 5 completed',
    OBJECTIONS: '0',
    CORRECTIONS: '0',
    RISKS: '0 (0 resolved, 0 unresolved)',
    RECOMMENDATIONS: '0 (0 resolved, 0 unresolved)',
    'UNRESOLVED-FEEDBACK': '0',
    'DISPOSITION-LEDGER': 'none',
    BLOCKING: 'none',
    EVIDENCE: 'rfcs/0001-sample.md, commit abc1234',
    REPORT: 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md',
  };
  const lines: string[] = ['## RFC review', '', '```text'];
  for (const [k, v] of Object.entries(defaults)) {
    const val = k in overrides ? overrides[k] : v;
    if (val !== undefined) lines.push(`${k}: ${val}`);
  }
  lines.push('```');
  return lines.join('\n');
}

function buildFullPrBody(mdFiles: readonly string[], rfcSection: string): string {
  return [
    '## Doc review',
    '',
    ...mdFiles.map((f) => `- \`${f}\`: pass`),
    '',
    '## Compliance review',
    '',
    '```text',
    'VERDICT: pass',
    `TARGET: ${mdFiles.join(', ')}`,
    'AUTHORITIES: 2 of 2',
    '```',
    '',
    rfcSection,
    '',
  ].join('\n');
}

function assertReportDefectGuidance(text: string, label: string, forbiddenSentinel?: string): void {
  assert.match(text, /REPORT/i, `${label}: output must name REPORT defect; got:\n${text}`);
  assert.match(text, /docs\/engineering\/reviews\/rfcs\//, `${label}: output must direct committing under docs/engineering/reviews/rfcs/; got:\n${text}`);
  assert.match(text, /check:review/, `${label}: output must direct rerunning npm run check:review; got:\n${text}`);
  assert.match(text, /ci:doc-review/, `${label}: output must direct rerunning npm run ci:doc-review; got:\n${text}`);
  if (forbiddenSentinel !== undefined) {
    assert.equal(text.includes(forbiddenSentinel), false, `${label}: output must not echo raw PR text (${forbiddenSentinel}); got:\n${text}`);
  }
}

test('REQ-GOV-033 checkPrReviews accepts valid 14-field ## RFC review with valid REPORT and rejects missing, placeholder, or malformed REPORT without echoing raw PR text', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const rfcFile = 'rfcs/0001-sample.md';
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md';
  const { dir } = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [rfcFile]: rfcWithFrontmatter('0001', '# RFC-0001: Sample\n'),
    [reportRel]: buildValidReport('0001', 'sample'),
  });

  const validRes = checkPrReviews({
    root: dir,
    changedFiles: [rfcFile],
    prBody: buildFullPrBody([rfcFile], buildRfcSection({ REPORT: reportRel })),
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(validRes.ok, true, `valid 14-field block with valid REPORT must pass; got:\n${formatPrReviewsReport(validRes)}`);

  // Negative control 1: missing REPORT field.
  const missingRes = checkPrReviews({
    root: dir,
    changedFiles: [rfcFile],
    prBody: buildFullPrBody([rfcFile], buildRfcSection({ REPORT: undefined })),
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(missingRes.ok, false, 'missing REPORT field must fail');
  assertReportDefectGuidance(formatPrReviewsReport(missingRes), 'missing REPORT');

  // Negative control 2: placeholder REPORT values.
  for (const placeholder of ['TBD', '<report-path>', 'docs/engineering/reviews/rfcs/...']) {
    const res = checkPrReviews({
      root: dir,
      changedFiles: [rfcFile],
      prBody: buildFullPrBody([rfcFile], buildRfcSection({ REPORT: placeholder })),
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(res.ok, false, `placeholder REPORT "${placeholder}" must fail`);
    assertReportDefectGuidance(formatPrReviewsReport(res), `placeholder REPORT ${placeholder}`);
  }

  // Negative control 3: malformed filenames + raw PR text suppression (REQ-HRN-071).
  const sentinel = 'synthetic-private-report-token-98765';
  const malformedCases: readonly [string, string][] = [
    ['missing UTC HH-MM', 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30.md'],
    ['numeric suffix -1', 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00-1.md'],
    ['out-of-range calendar/time', 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-13-40-25-99.md'],
    ['wrong directory with raw PR sentinel', `docs/other/${sentinel}-0001-sample-review-v1.0-2026-12-30-16-00.md`],
  ];
  for (const [label, badReport] of malformedCases) {
    const res = checkPrReviews({
      root: dir,
      changedFiles: [rfcFile],
      prBody: buildFullPrBody([rfcFile], buildRfcSection({ REPORT: badReport })),
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(res.ok, false, `${label} must fail`);
    assertReportDefectGuidance(formatPrReviewsReport(res), label, sentinel);
  }
});

test('REQ-GOV-033 CLI --range verifies committed REPORT existence at <head>, RFC coverage, and review-reports schema validity', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const rfc1 = 'rfcs/0001-sample.md';
  const rfc2 = 'rfcs/0002-second.md';
  const report1 = 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md';
  const report2 = 'docs/engineering/reviews/rfcs/0002-second-review-v1.0-2026-12-30-16-05.md';

  const { dir, home } = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [rfc1]: rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Initial. [example] |\n',
    ),
    [rfc2]: rfcWithFrontmatter(
      '0002',
      '# RFC-0002: Second\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-002 | Initial. [example] |\n',
    ),
  });

  const env = cleanEnv(home);
  const git = (args: readonly string[]): string => {
    const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };

  git(['init', '-q']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'test@example.com']);
  git(['add', '.']);
  git(['commit', '-q', '-m', 'chore: base']);
  const baseSha = git(['rev-parse', 'HEAD']);

  const runRangeCli = (range: string, body: string) => {
    const bodyPath = path.join(home, 'pr-body.md');
    fs.writeFileSync(bodyPath, body, 'utf8');
    return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose'], {
      encoding: 'utf8',
      env,
    });
  };

  // Case 1 (positive): committed valid report at <head> passes.
  git(['checkout', '-q', '-b', 'case-valid', baseSha]);
  fs.writeFileSync(
    path.join(dir, rfc1),
    rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Amended cleanly. [example] |\n',
    ),
    'utf8',
  );
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report1.split('/')), buildValidReport('0001', 'sample'), 'utf8');
  git(['add', rfc1, report1]);
  git(['commit', '-q', '-m', 'docs: amend RFC-0001 with review report']);
  const validSha = git(['rev-parse', 'HEAD']);

  const validPass = runRangeCli(`${baseSha}..${validSha}`, buildFullPrBody([rfc1, report1], buildRfcSection({ REPORT: report1 })));
  assert.equal(validPass.status, 0, `committed valid report at <head> must exit 0; stderr:\n${validPass.stderr}`);

  // Case 2 (negative): REPORT file absent from <head> fails even when an untracked copy exists in working tree.
  git(['checkout', '-q', '-b', 'case-missing-at-head', baseSha]);
  fs.writeFileSync(
    path.join(dir, rfc1),
    rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Amended without report commit. [example] |\n',
    ),
    'utf8',
  );
  git(['add', rfc1]);
  git(['commit', '-q', '-m', 'docs: amend RFC-0001 without committing report']);
  const missingSha = git(['rev-parse', 'HEAD']);
  // Plant an untracked copy on disk to prove --range verifies <head> in git rather than working tree.
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report1.split('/')), buildValidReport('0001', 'sample'), 'utf8');

  const missingFail = runRangeCli(`${baseSha}..${missingSha}`, buildFullPrBody([rfc1], buildRfcSection({ REPORT: report1 })));
  assert.equal(missingFail.status, 1, `uncommitted REPORT absent at <head> must exit 1; stdout:\n${missingFail.stdout}`);
  assertReportDefectGuidance(missingFail.stderr, 'report absent from <head>');
  fs.rmSync(path.join(dir, ...report1.split('/')));

  // Case 3 (negative): committed report failing review-reports.ts schema validation exits 1.
  git(['checkout', '-q', '-b', 'case-invalid-schema', baseSha]);
  fs.writeFileSync(
    path.join(dir, rfc1),
    rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Amended with invalid report. [example] |\n',
    ),
    'utf8',
  );
  const brokenReport = buildValidReport('0001', 'sample')
    .replace(/\n## REV-0001-05: Verification evidence[\s\S]*$/, '\n')
    .concat('| REQ-TST-001 | Illegal normative row outside fence. [example] |\n');
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report1.split('/')), brokenReport, 'utf8');
  git(['add', rfc1, report1]);
  git(['commit', '-q', '-m', 'docs: amend RFC-0001 with schema-invalid report']);
  const invalidSchemaSha = git(['rev-parse', 'HEAD']);
  // Overwrite working tree with a valid uncommitted report to prove --range validates the <head> git blob, not the working tree.
  fs.writeFileSync(path.join(dir, ...report1.split('/')), buildValidReport('0001', 'sample'), 'utf8');

  const schemaFail = runRangeCli(`${baseSha}..${invalidSchemaSha}`, buildFullPrBody([rfc1, report1], buildRfcSection({ REPORT: report1 })));
  git(['checkout', '-q', '--', report1]);
  assert.equal(schemaFail.status, 1, `schema-invalid committed report at <head> must exit 1 even when working tree is valid; stdout:\n${schemaFail.stdout}`);
  assertReportDefectGuidance(schemaFail.stderr, 'schema-invalid committed report');

  // Case 4 (negative): REPORT points to a valid report for an unrelated RFC number (0002 instead of 0001).
  git(['checkout', '-q', '-b', 'case-wrong-rfc', baseSha]);
  fs.writeFileSync(
    path.join(dir, rfc1),
    rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Amended with wrong-RFC report. [example] |\n',
    ),
    'utf8',
  );
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report2.split('/')), buildValidReport('0002', 'second', '2026-12-30-16-05'), 'utf8');
  git(['add', rfc1, report2]);
  git(['commit', '-q', '-m', 'docs: amend RFC-0001 with RFC-0002 report']);
  const wrongRfcSha = git(['rev-parse', 'HEAD']);

  const wrongRfcFail = runRangeCli(`${baseSha}..${wrongRfcSha}`, buildFullPrBody([rfc1, report2], buildRfcSection({ REPORT: report2 })));
  assert.equal(wrongRfcFail.status, 1, `REPORT covering only RFC-0002 when RFC-0001 changed must exit 1; stdout:\n${wrongRfcFail.stdout}`);
  assertReportDefectGuidance(wrongRfcFail.stderr, 'unrelated RFC report');
  assert.ok(wrongRfcFail.stderr.includes('0001'), `stderr must identify uncovered RFC 0001; got:\n${wrongRfcFail.stderr}`);

  // Case 5 (multi-RFC): comma-separated REPORT passes when both triggered RFCs are covered, fails when one is omitted.
  git(['checkout', '-q', '-b', 'case-multi-rfc', baseSha]);
  fs.writeFileSync(
    path.join(dir, rfc1),
    rfcWithFrontmatter(
      '0001',
      '# RFC-0001: Sample\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-001 | Multi-RFC change 1. [example] |\n',
    ),
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, rfc2),
    rfcWithFrontmatter(
      '0002',
      '# RFC-0002: Second\n\n## Requirements\n\n| ID | Requirement (EARS) |\n| --- | --- |\n| REQ-TST-002 | Multi-RFC change 2. [example] |\n',
    ),
    'utf8',
  );
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report1.split('/')), buildValidReport('0001', 'sample', '2026-12-30-16-00', [report1, report2]), 'utf8');
  fs.writeFileSync(path.join(dir, ...report2.split('/')), buildValidReport('0002', 'second', '2026-12-30-16-05', [report1, report2]), 'utf8');
  git(['add', rfc1, rfc2, report1, report2]);
  git(['commit', '-q', '-m', 'docs: amend RFC-0001 and RFC-0002 with both reports']);
  const multiSha = git(['rev-parse', 'HEAD']);

  const partialFail = runRangeCli(
    `${baseSha}..${multiSha}`,
    buildFullPrBody([rfc1, rfc2, report1, report2], buildRfcSection({ TARGET: `${rfc1}, ${rfc2}`, REPORT: report1 })),
  );
  assert.equal(partialFail.status, 1, `REPORT omitting RFC-0002 on multi-RFC PR must exit 1; stdout:\n${partialFail.stdout}`);
  assertReportDefectGuidance(partialFail.stderr, 'multi-RFC partial coverage');

  const multiPass = runRangeCli(
    `${baseSha}..${multiSha}`,
    buildFullPrBody([rfc1, rfc2, report1, report2], buildRfcSection({ TARGET: `${rfc1}, ${rfc2}`, REPORT: `${report1}, ${report2}` })),
  );
  assert.equal(multiPass.status, 0, `comma-separated REPORT covering both RFCs must exit 0; stderr:\n${multiPass.stderr}`);

  // Case 6 (negative): CLI omits raw PR text sentinel on malformed REPORT (REQ-HRN-071).
  const cliSentinel = 'synthetic-private-cli-report-secret-43210';
  const sentinelFail = runRangeCli(
    `${baseSha}..${validSha}`,
    buildFullPrBody([rfc1, report1], buildRfcSection({ REPORT: `docs/engineering/reviews/rfcs/${cliSentinel}.md` })),
  );
  assert.equal(sentinelFail.status, 1, `malformed REPORT in CLI must exit 1; stdout:\n${sentinelFail.stdout}`);
  assertReportDefectGuidance(sentinelFail.stderr, 'malformed REPORT CLI', cliSentinel);
});

test('REQ-GOV-033 CLI --files verifies REPORT existence and schema validity against workspace root', (t) => {
  const template = fs.readFileSync(REAL_TEMPLATE_PATH, 'utf8');
  const rfcFile = 'rfcs/0001-sample.md';
  const reportRel = 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md';
  const { dir, home } = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    'docs/engineering/reviews/RRR-TEMPLATE.md': template,
    [rfcFile]: rfcWithFrontmatter('0001', '# RFC-0001: Sample\n'),
    [reportRel]: buildValidReport('0001', 'sample'),
  });

  const env = cleanEnv(home);
  const bodyPath = path.join(home, 'files-body.md');
  fs.writeFileSync(bodyPath, buildFullPrBody([rfcFile], buildRfcSection({ REPORT: reportRel })), 'utf8');

  const okRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--files', rfcFile, '--body-file', bodyPath, '--author', 'nobul-jose'], {
    encoding: 'utf8',
    env,
  });
  assert.equal(okRun.status, 0, `--files with valid report in root must exit 0; stderr:\n${okRun.stderr}`);

  // Remove the report file from workspace root -> must exit 1.
  fs.rmSync(path.join(dir, ...reportRel.split('/')));
  const missingRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--files', rfcFile, '--body-file', bodyPath, '--author', 'nobul-jose'], {
    encoding: 'utf8',
    env,
  });
  assert.equal(missingRun.status, 1, `--files with missing report in root must exit 1; stdout:\n${missingRun.stdout}`);
  assertReportDefectGuidance(missingRun.stderr, '--files missing report in root');

  // Write schema-invalid report to workspace root -> must exit 1.
  fs.writeFileSync(path.join(dir, ...reportRel.split('/')), '# Wrong Header\n\nMissing everything.\n', 'utf8');
  const invalidRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--files', rfcFile, '--body-file', bodyPath, '--author', 'nobul-jose'], {
    encoding: 'utf8',
    env,
  });
  assert.equal(invalidRun.status, 1, `--files with schema-invalid report in root must exit 1; stdout:\n${invalidRun.stdout}`);
  assertReportDefectGuidance(invalidRun.stderr, '--files schema-invalid report in root');
});
