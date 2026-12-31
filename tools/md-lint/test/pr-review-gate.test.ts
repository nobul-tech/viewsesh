// Tests for the REPORT: pull request gate of `npm run ci:doc-review`
// (tools/md-lint/src/pr-review-check.ts; RFC-0000 REQ-GOV-033, with the
// hostile-input bounds it shares with REQ-GOV-032; D8efc-002, D1062-001,
// D40ff-008, P10, P11, REQ-HRN-071; TC-0000-02 P5 to P7, P11 to P13, N22 to
// N38, N44 to N49, N51, N52).
// Unit cases run checkPrReviews against a temporary workspace root (the
// --files source); --range cases run the command-line entry over temporary
// Git repositories with a temporary HOME and no inherited GIT_* variables.
// Report fixtures take their section titles from the committed
// RRR-TEMPLATE.md skeleton (REQ-GOV-031, TC-0000-02 N42).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { parseTemplateSections } from '../../governance/src/review-schema.ts';
import { checkPrReviews, formatPrReviewsReport, isComplianceTriggerPath } from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const TEMPLATE_REL = 'docs/engineering/reviews/RRR-TEMPLATE.md';
const REAL_TEMPLATE = fs.readFileSync(path.join(REPO_ROOT, ...TEMPLATE_REL.split('/')), 'utf8').replace(/\r\n/g, '\n');
const TEMPLATE_SECTIONS = (() => {
  const parsed = parseTemplateSections(REAL_TEMPLATE);
  if (!parsed.ok) throw new Error(`the committed ${TEMPLATE_REL} must parse: ${parsed.defect}`);
  return parsed.sections;
})();
const LAST_SECTION = TEMPLATE_SECTIONS.at(-1) ?? { seq: '', title: '' };
const BOT_AUTHORS = `${JSON.stringify({ version: 1, bots: [] }, null, 2)}\n`;
const SIZE_BOUND = 1_048_576;
const GIT_CONFIG = [
  '-c',
  'user.name=viewsesh-test',
  '-c',
  'user.email=info@nobul.tech',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'core.autocrlf=false',
  '-c',
  'init.defaultBranch=main',
  '-c',
  'core.hooksPath=.git/viewsesh-no-hooks',
];

type Files = Record<string, string>;

function cleanEnv(home: string): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete env.GITHUB_EVENT_PATH;
  env.HOME = home;
  env.USERPROFILE = home;
  return env;
}

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeTree(dir: string, files: Files): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

/**
 * Creates a symbolic link. Where Windows refuses it (no symbolic-link privilege) the subtest records a skip naming the
 * platform and the reason (RFC-0008 REQ-BLD-080) and this returns false, so the case reads as skipped, never passed.
 */
function trySymlink(t: TestContext, target: string, linkPath: string): boolean {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  try {
    fs.symlinkSync(target, linkPath, 'file');
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (process.platform === 'win32' && (code === 'EPERM' || code === 'EACCES')) {
      t.skip(`win32: unprivileged file symlink creation returned ${code} (REQ-BLD-080)`);
      return false;
    }
    throw err;
  }
}

function rfcFile(num: string, version: string, note = 'Initial.'): string {
  return [
    '---',
    `rfc: "${num}"`,
    'status: Proposed',
    'created: "2026-12-01"',
    `version: "${version}"`,
    'target:',
    '  - v0.0',
    'description: "Synthetic fixture RFC for the REPORT gate tests."',
    'authors:',
    '  - "fixture"',
    '---',
    '',
    `# RFC-${num}: Sample`,
    '',
    '## Summary',
    '',
    note,
    '',
  ].join('\n');
}

function reportRel(rfc: string, slug: string, version = '1.0', ts = '2026-12-30-16-00'): string {
  return `docs/engineering/reviews/rfcs/${rfc}-${slug}-review-v${version}-${ts}.md`;
}

type ReportOpts = {
  rfc: string;
  slug: string;
  version?: string;
  ts?: string;
  verdict?: string;
  round?: string;
  objections?: string;
  corrections?: string;
  risks?: string;
  recs?: string;
  unresolved?: string;
  ledger?: string;
  blocking?: string;
  reportPaths?: readonly string[];
  omitLastSection?: boolean;
  /** Lines placed in the REV-<NNNN>-01 section before its fenced verdict block. */
  rev01Before?: readonly string[];
  /** Lines placed in the REV-<NNNN>-01 section after its fenced verdict block. */
  rev01Extra?: readonly string[];
  padTo?: number;
};

/** The fourteen verdict-block lines of a report for `o`. */
function verdictLines(o: ReportOpts): string[] {
  const version = o.version ?? '1.0';
  const self = reportRel(o.rfc, o.slug, version, o.ts);
  return [
    `VERDICT: ${o.verdict ?? 'pass'}`,
    `TARGET: rfcs/${o.rfc}-${o.slug}.md`,
    `ROUND: ${o.round ?? '1'}`,
    'PASSES: 0, 1, 2, 3, 4',
    'SUBAGENTS: 5 dispatched, 5 completed',
    `OBJECTIONS: ${o.objections ?? '0'}`,
    `CORRECTIONS: ${o.corrections ?? '0'}`,
    `RISKS: ${o.risks ?? '0 (0 resolved, 0 unresolved)'}`,
    `RECOMMENDATIONS: ${o.recs ?? '0 (0 resolved, 0 unresolved)'}`,
    `UNRESOLVED-FEEDBACK: ${o.unresolved ?? '0'}`,
    `DISPOSITION-LEDGER: ${o.ledger ?? 'none'}`,
    `BLOCKING: ${o.blocking ?? 'none'}`,
    `EVIDENCE: rfcs/${o.rfc}-${o.slug}.md, commit abc1234`,
    `REPORT: ${(o.reportPaths ?? [self]).join(', ')}`,
  ];
}

/** A report whose H2 sections are the committed template's, in order; the first holds the verdict block. */
function report(o: ReportOpts): string {
  const version = o.version ?? '1.0';
  const sections = o.omitLastSection === true ? TEMPLATE_SECTIONS.slice(0, -1) : TEMPLATE_SECTIONS;
  const lines = [
    `# RFC-${o.rfc} Review: Sample (v${version})`,
    '',
    `- Review of: [RFC-${o.rfc}](../../../../rfcs/${o.rfc}-${o.slug}.md)`,
    `- Normative status: Non-normative review record (requirements live exclusively in RFC-${o.rfc})`,
    '',
  ];
  sections.forEach((s, i) => {
    lines.push(`## REV-${o.rfc}-${s.seq}: ${s.title}`, '');
    if (i === 0) lines.push(...(o.rev01Before ?? []), '```text', ...verdictLines(o), '```', '', ...(o.rev01Extra ?? []));
    else lines.push('Synthetic body.', '');
  });
  const text = lines.join('\n');
  if (o.padTo === undefined) return text;
  const missing = o.padTo - Buffer.byteLength(text, 'utf8') - 1;
  assert.ok(missing > 0, 'padding target must exceed the report');
  const padded = `${text}${'p'.repeat(missing)}\n`;
  assert.equal(Buffer.byteLength(padded, 'utf8'), o.padTo);
  return padded;
}

function rfcBlock(overrides: Record<string, string | undefined>): string {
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
    REPORT: 'none',
  };
  const lines = ['## RFC review', '', '```text'];
  for (const [k, v] of Object.entries(defaults)) {
    const val = k in overrides ? overrides[k] : v;
    if (val !== undefined) lines.push(`${k}: ${val}`);
  }
  lines.push('```');
  return lines.join('\n');
}

function prBody(docFiles: readonly string[], rfcSection: string, opts?: { compliance?: boolean }): string {
  const parts = ['## Doc review', '', ...docFiles.map((f) => `- \`${f}\`: pass`), ''];
  if (opts?.compliance !== false) {
    parts.push('## Compliance review', '', '```text', 'VERDICT: pass', `TARGET: ${docFiles.join(', ') || 'rfcs/'}`, 'AUTHORITIES: 2 of 2', '```', '');
  }
  parts.push(rfcSection, '');
  return parts.join('\n');
}

/** Runs the RFC-review gate in workspace-root (--files) mode and returns its verdict and formatted output. */
function gate(root: string, changedFiles: readonly string[], body: string): { ok: boolean; text: string } {
  const res = checkPrReviews({ root, changedFiles, prBody: body, prAuthorLogin: 'nobul-jose', mode: 'rfc-only' });
  return { ok: res.ok, text: formatPrReviewsReport(res) };
}

/** Matches a one-based REPORT: entry index citation such as "entry 2" or "entry #2". */
function entry(n: number): RegExp {
  return new RegExp(`\\bentry\\s*(?:#|index\\s*)?${n}\\b`, 'i');
}

function assertRejected(res: { ok: boolean; text: string }, label: string, patterns: readonly RegExp[], forbidden: readonly string[] = []): void {
  assert.equal(res.ok, false, `${label}: the gate must fail; got:\n${res.text}`);
  for (const p of patterns) assert.match(res.text, p, `${label}: output must match ${p}; got:\n${res.text}`);
  assert.match(res.text, /check:review/, `${label}: output must direct npm run check:review; got:\n${res.text}`);
  assert.match(res.text, /ci:doc-review/, `${label}: output must direct npm run ci:doc-review; got:\n${res.text}`);
  for (const f of forbidden) assert.equal(res.text.includes(f), false, `${label}: output must not echo "${f}"; got:\n${res.text}`);
}

const R1 = reportRel('0001', 'sample', '1.0', '2026-12-30-16-00');
const R2 = reportRel('0002', 'second', '1.0', '2026-12-30-16-05');
const RFC1 = 'rfcs/0001-sample.md';
const RFC2 = 'rfcs/0002-second.md';

function baseWorkspace(t: TestContext, extra: Files = {}): string {
  const dir = tempDir(t, 'viewsesh-pr-gate-');
  writeTree(dir, {
    '.github/bot-authors.json': BOT_AUTHORS,
    [TEMPLATE_REL]: REAL_TEMPLATE,
    [RFC1]: rfcFile('0001', '1.0'),
    [RFC2]: rfcFile('0002', '1.0'),
    ...extra,
  });
  return dir;
}

test('REQ-GOV-033 each cited report must pass in REV-01 with the block ROUND, the same REPORT set and counts that sum to the block', (t) => {
  const root = baseWorkspace(t, {
    [R1]: report({ rfc: '0001', slug: 'sample', risks: '1 (1 resolved, 0 unresolved)', reportPaths: [R1, R2] }),
    [R2]: report({
      rfc: '0002',
      slug: 'second',
      ts: '2026-12-30-16-05',
      risks: '2 (2 resolved, 0 unresolved)',
      recs: '1 (1 resolved, 0 unresolved)',
      reportPaths: [R1, R2],
    }),
  });
  const both = [RFC1, RFC2];
  const sums = { RISKS: '3 (3 resolved, 0 unresolved)', RECOMMENDATIONS: '1 (1 resolved, 0 unresolved)', TARGET: `${RFC1}, ${RFC2}` };

  // P6: two same-round passing reports that each name both paths, one combined block whose counts are the sums.
  const p6 = gate(root, both, prBody(both, rfcBlock({ ...sums, REPORT: `${R1}, ${R2}` })));
  assert.equal(p6.ok, true, `P6 combined block must pass; got:\n${p6.text}`);

  // N38: a 13-field block after cutover names REPORT; adding REPORT turns it green (P6 above).
  assertRejected(gate(root, both, prBody(both, rfcBlock({ ...sums, REPORT: undefined }))), 'N38 13-field block', [/REPORT/]);

  // N32: summed counts differ.
  assertRejected(gate(root, both, prBody(both, rfcBlock({ ...sums, RISKS: '2 (2 resolved, 0 unresolved)', REPORT: `${R1}, ${R2}` }))), 'N32 RISKS sum', [
    /RISKS/,
  ]);
  assertRejected(
    gate(root, both, prBody(both, rfcBlock({ ...sums, RECOMMENDATIONS: '0 (0 resolved, 0 unresolved)', REPORT: `${R1}, ${R2}` }))),
    'N32 RECOMMENDATIONS sum',
    [/RECOMMENDATIONS/],
  );

  // N30: ROUND differs from the cited reports.
  assertRejected(
    gate(root, both, prBody(both, rfcBlock({ ...sums, ROUND: '2', 'DISPOSITION-LEDGER': 'complete', REPORT: `${R1}, ${R2}` }))),
    'N30 ROUND mismatch',
    [/ROUND/],
  );

  // N30: the block's REPORT set differs from a cited report's REPORT set ({R1} against {R1, R2}).
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ RISKS: '1 (1 resolved, 0 unresolved)', REPORT: R1 }))), 'N30 REPORT set mismatch', [
    /REPORT/,
    entry(1),
  ]);
});

test('REQ-GOV-033 a cited report whose REV-01 block is not a clean pass fails the gate naming the entry and RFC number', (t) => {
  const failing = reportRel('0001', 'sample', '1.0', '2026-12-30-17-00');
  const corrected = reportRel('0001', 'sample', '1.0', '2026-12-30-17-05');
  const root = baseWorkspace(t, {
    [failing]: report({
      rfc: '0001',
      slug: 'sample',
      ts: '2026-12-30-17-00',
      verdict: 'fail',
      objections: '1',
      blocking: 'R1-OBJ-01 open objection',
    }),
    [corrected]: report({ rfc: '0001', slug: 'sample', ts: '2026-12-30-17-05', corrections: '1' }),
  });
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: failing }))), 'N29 VERDICT: fail report', [entry(1), /0001/, /pass|verdict/i]);
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: corrected }))), 'N29 CORRECTIONS: 1 report', [entry(1), /0001/, /CORRECTIONS|pass/i]);
});

test('REQ-GOV-033 REPORT: entries are unique, forward-slash, at most 64 and one per triggered RFC, cited by index without echoing the slug', (t) => {
  const second = reportRel('0001', 'sample', '1.0', '2026-12-30-16-10');
  const root = baseWorkspace(t, {
    [R1]: report({ rfc: '0001', slug: 'sample' }),
    [second]: report({ rfc: '0001', slug: 'sample', ts: '2026-12-30-16-10' }),
  });
  const ok = gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 })));
  assert.equal(ok.ok, true, `P5 single passing report must pass; got:\n${ok.text}`);

  // N24: one path cited twice, and two reports for one RFC number.
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: `${R1}, ${R1}` }))), 'N24 repeated path', [entry(2)]);
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: `${R1}, ${second}` }))), 'N24 two reports for RFC-0001', [
    /0001/,
    /one|twice|duplicate|more than/i,
  ]);

  // N26: a backslash path.
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1.replaceAll('/', '\\') }))), 'N26 backslash path', [entry(1), /backslash|forward/i]);

  // N27: a well-formed path absent from the workspace whose slug is a sentinel.
  const sentinelPath = reportRel('0001', 'zz-sentinel-slug');
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: sentinelPath }))), 'N27 absent sentinel path', [entry(1), /0001/], ['zz-sentinel-slug']);

  // N23: two triggered RFCs and one report.
  assertRejected(gate(root, [RFC1, RFC2], prBody([RFC1, RFC2], rfcBlock({ TARGET: `${RFC1}, ${RFC2}`, REPORT: R1 }))), 'N23 uncovered RFC', [/0002/]);

  // N25: 65 distinct paths fail on the bound before any report is read; 64 pass the count check.
  const many = (n: number): string =>
    Array.from({ length: n }, (_, i) =>
      reportRel('0001', 'sample', '1.0', `2026-12-30-${String(10 + Math.floor(i / 60)).padStart(2, '0')}-${String(i % 60).padStart(2, '0')}`),
    ).join(', ');
  const over = gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: many(65) })));
  assertRejected(over, 'N25 65 paths', [/\b64\b/]);
  assert.doesNotMatch(over.text, /absent|missing|not found|does not exist/i, `N25: the bound must stop the check before any report read; got:\n${over.text}`);
  const at = gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: many(64) })));
  assert.equal(at.ok, false, '64 absent reports still fail on existence');
  assert.match(at.text, /absent|missing|not found|does not exist/i, `N25: 64 paths must pass the count check and reach the existence check; got:\n${at.text}`);
});

test('REQ-GOV-033 a cited report binds to the slug and frontmatter version of its RFC', (t) => {
  const other = reportRel('0001', 'other');
  const root = baseWorkspace(t, {
    [RFC1]: rfcFile('0001', '1.1'),
    [R1]: report({ rfc: '0001', slug: 'sample' }),
    [other]: report({ rfc: '0001', slug: 'other' }),
  });
  assertRejected(gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))), 'N31 v1.0 report under RFC version 1.1', [entry(1), /0001/, /version/i]);

  const same = baseWorkspace(t, { [other]: report({ rfc: '0001', slug: 'other' }) });
  assertRejected(
    gate(same, [RFC1], prBody([RFC1], rfcBlock({ REPORT: other }))),
    'N31 slug mismatch',
    [entry(1), /0001/, /slug/i],
    ['0001-other', 'other-review'],
  );
});

test('REQ-GOV-033 N46 cited working-tree reports that are symbolic links or over 1,048,576 bytes fail on the bound', async (t) => {
  const exact = baseWorkspace(t, { [R1]: report({ rfc: '0001', slug: 'sample', padTo: SIZE_BOUND }) });
  const exactRes = gate(exact, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 })));
  assert.equal(exactRes.ok, true, `a 1,048,576-byte report must pass; got:\n${exactRes.text}`);

  const over = baseWorkspace(t, { [R1]: report({ rfc: '0001', slug: 'sample', padTo: SIZE_BOUND + 1 }) });
  assertRejected(gate(over, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))), 'N46 oversized working-tree report', [entry(1), /1,?048,?576|size|bytes|MiB/i]);

  await t.test('REQ-GOV-033 N46 linked working-tree report', (st) => {
    const outside = tempDir(st, 'viewsesh-pr-gate-outside-');
    const target = path.join(outside, 'zz-outside-target.md');
    fs.writeFileSync(target, report({ rfc: '0001', slug: 'sample' }), 'utf8');
    const linked = baseWorkspace(st);
    if (!trySymlink(st, target, path.join(linked, ...R1.split('/')))) return;
    assertRejected(
      gate(linked, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))),
      'N46 linked working-tree report',
      [entry(1), /symbolic link|symlink|link/i],
      ['zz-outside-target', outside],
    );
  });
});

test('REQ-GOV-033 a non-bot pull request that changes RRR-TEMPLATE.md needs a passing ## Compliance review', (t) => {
  const root = baseWorkspace(t);
  assert.equal(isComplianceTriggerPath(TEMPLATE_REL), true, `${TEMPLATE_REL} must be a compliance trigger path`);
  const run = (body: string) => checkPrReviews({ root, changedFiles: [TEMPLATE_REL], prBody: body, prAuthorLogin: 'nobul-jose' });

  const missing = run(prBody([TEMPLATE_REL], '', { compliance: false }));
  const text = formatPrReviewsReport(missing);
  assert.equal(missing.ok, false, `N37: a template change without ## Compliance review must fail; got:\n${text}`);
  assert.equal(missing.compliance?.ok, false, 'N37: the compliance check must be the failing check');
  assert.ok(text.includes(TEMPLATE_REL), `N37: output must name ${TEMPLATE_REL}; got:\n${text}`);
  assert.match(text, /compliance-verifier/, `N37: output must direct a compliance-verifier run; got:\n${text}`);

  const passing = run(prBody([TEMPLATE_REL], ''));
  assert.equal(passing.ok, true, `a template change with a passing compliance verdict must pass; got:\n${formatPrReviewsReport(passing)}`);
});

test('REQ-GOV-033 usage errors exit 2 with P11-redacted diagnostics', (t) => {
  const home = tempDir(t, 'viewsesh-pr-gate-home-');
  const root = baseWorkspace(t);
  const env = cleanEnv(home);
  const email = 'fixture-user@example.org';
  const privateBody = path.join(home, 'private', 'absent-body.md');
  const cases: readonly [string, string[]][] = [
    ['absent body file under HOME', ['--root', root, '--files', RFC1, '--body-file', privateBody]],
    ['unknown argument holding an email', ['--root', root, '--files', RFC1, `--bogus=${email}`]],
    ['unknown argument holding a home path', ['--root', root, '--files', RFC1, '--bogus=/Users/fixture-user/notes.md']],
  ];
  for (const [label, args] of cases) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
    const combined = `${r.stdout}\n${r.stderr}`;
    assert.equal(r.status, 2, `${label}: expected exit 2, got ${r.status}\n${combined}`);
    for (const text of [home, email, '/Users/fixture-user']) {
      assert.equal(combined.includes(text), false, `${label}: exit-2 output must be P11-redacted (${text}); got:\n${combined}`);
    }
  }
});

type Repo = { dir: string; home: string; env: NodeJS.ProcessEnv; git: (args: readonly string[], input?: string) => string };

function makeRepo(t: TestContext, files: Files): Repo {
  const dir = tempDir(t, 'viewsesh-pr-gate-repo-');
  const home = tempDir(t, 'viewsesh-pr-gate-repo-home-');
  const env = cleanEnv(home);
  const git = (args: readonly string[], input?: string): string => {
    const r = spawnSync('git', [...GIT_CONFIG, ...args], { cwd: dir, env, encoding: 'utf8', input });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };
  git(['init', '-q']);
  writeTree(dir, files);
  git(['add', '-A']);
  git(['commit', '-q', '--no-verify', '-m', 'chore: base']);
  return { dir, home, env, git };
}

function branchFrom(repo: Repo, name: string, base: string, files: Files, opts?: { remove?: readonly string[] }): string {
  repo.git(['checkout', '-q', '-b', name, base]);
  writeTree(repo.dir, files);
  for (const rel of opts?.remove ?? []) repo.git(['rm', '-q', '--', rel]);
  repo.git(['add', '-A']);
  repo.git(['commit', '-q', '--no-verify', '-m', `test: ${name}`]);
  return repo.git(['rev-parse', 'HEAD']);
}

function runRange(repo: Repo, range: string, body: string, extraEnv: NodeJS.ProcessEnv = {}): { status: number; stdout: string; stderr: string } {
  const bodyPath = path.join(repo.home, 'pr-body.md');
  fs.writeFileSync(bodyPath, body, 'utf8');
  const r = spawnSync(process.execPath, [CLI, '--root', repo.dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose', '--rfc-only'], {
    encoding: 'utf8',
    env: { ...repo.env, ...extraEnv },
    maxBuffer: 1 << 26,
  });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('REQ-GOV-033 P5 N31 N33 N36 P11 --range judges cited reports by the merge-base template and binds them to the RFC at <head> or, when deleted, at <mergeBase>', (t) => {
  const repo = makeRepo(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    [TEMPLATE_REL]: REAL_TEMPLATE,
    [RFC1]: rfcFile('0001', '1.0'),
    'rfcs/0002-old.md': rfcFile('0002', '1.0'),
  });
  const base = repo.git(['rev-parse', 'HEAD']);
  const body = (rel: string): string => prBody([], rfcBlock({ REPORT: rel }));

  // P5 and N36: a committed passing report passes, also with GIT_DIR naming another repository.
  const p5 = branchFrom(repo, 'p5', base, { [RFC1]: rfcFile('0001', '1.0', 'Amended.'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  const p5Run = runRange(repo, `${base}..${p5}`, body(R1));
  assert.equal(p5Run.status, 0, `P5 must exit 0; stderr:\n${p5Run.stderr}`);
  const decoy = makeRepo(t, { 'README.md': '# Decoy\n' });
  const n36 = runRange(repo, `${base}..${p5}`, body(R1), { GIT_DIR: path.join(decoy.dir, '.git'), GIT_WORK_TREE: decoy.dir });
  assert.equal(n36.status, 0, `N36: an inherited GIT_DIR must not redirect the check; stderr:\n${n36.stderr}`);

  // N33: <head> strips the last section from the skeleton and cites a report without it; the merge-base template still governs.
  const lastHeading = `## REV-<NNNN>-${LAST_SECTION.seq}: ${LAST_SECTION.title}`;
  const lastStart = REAL_TEMPLATE.indexOf(`\n${lastHeading}\n`);
  const skeletonClose = REAL_TEMPLATE.indexOf('\n````\n', lastStart);
  assert.ok(lastStart > 0 && skeletonClose > lastStart, 'fixture: the last template section must close the skeleton fence');
  const stripped = `${REAL_TEMPLATE.slice(0, lastStart)}\n${REAL_TEMPLATE.slice(skeletonClose)}`;
  assert.notEqual(stripped, REAL_TEMPLATE, `fixture must strip REV-<NNNN>-${LAST_SECTION.seq} from the skeleton`);
  const n33 = branchFrom(repo, 'n33', base, {
    [TEMPLATE_REL]: stripped,
    [RFC1]: rfcFile('0001', '1.0', 'Amended with a weakened template.'),
    [R1]: report({ rfc: '0001', slug: 'sample', omitLastSection: true }),
  });
  const n33Run = runRange(repo, `${base}..${n33}`, body(R1));
  assert.equal(n33Run.status, 1, `N33: the merge-base template must reject the shortened report; stderr:\n${n33Run.stderr}`);
  assert.match(n33Run.stderr, new RegExp(`REV-0001-${LAST_SECTION.seq}|section`, 'i'), `N33: stderr must name the missing section; got:\n${n33Run.stderr}`);

  // N31 at <head>: the RFC version moves to 1.1 while the report says v1.0.
  const ver = branchFrom(repo, 'version-at-head', base, { [RFC1]: rfcFile('0001', '1.1', 'Bumped.'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  const verRun = runRange(repo, `${base}..${ver}`, body(R1));
  assert.equal(verRun.status, 1, `N31: a v1.0 report under RFC version 1.1 at <head> must exit 1; stderr:\n${verRun.stderr}`);
  assert.match(verRun.stderr, /version/i, `N31: stderr must name the version mismatch; got:\n${verRun.stderr}`);

  // P11: a deleted RFC leaves no file numbered 0002 at <head>, so slug and version bind to <mergeBase>.
  const oldOk = reportRel('0002', 'old', '1.0', '2026-12-30-18-00');
  const delOk = branchFrom(
    repo,
    'delete-ok',
    base,
    { [oldOk]: report({ rfc: '0002', slug: 'old', ts: '2026-12-30-18-00' }) },
    { remove: ['rfcs/0002-old.md'] },
  );
  const delOkRun = runRange(repo, `${base}..${delOk}`, prBody([], rfcBlock({ TARGET: 'rfcs/0002-old.md', REPORT: oldOk })));
  assert.equal(delOkRun.status, 0, `a deleted RFC's report bound at <mergeBase> must pass; stderr:\n${delOkRun.stderr}`);
  const oldBad = reportRel('0002', 'old', '1.1', '2026-12-30-18-05');
  const delBad = branchFrom(
    repo,
    'delete-bad',
    base,
    { [oldBad]: report({ rfc: '0002', slug: 'old', version: '1.1', ts: '2026-12-30-18-05' }) },
    { remove: ['rfcs/0002-old.md'] },
  );
  const delBadRun = runRange(repo, `${base}..${delBad}`, prBody([], rfcBlock({ TARGET: 'rfcs/0002-old.md', REPORT: oldBad })));
  assert.equal(delBadRun.status, 1, `a deleted RFC's v1.1 report against merge-base version 1.0 must exit 1; stderr:\n${delBadRun.stderr}`);
  assert.match(delBadRun.stderr, /version/i, `stderr must name the version mismatch; got:\n${delBadRun.stderr}`);
});

test('REQ-GOV-033 --range reads cited reports only from regular blobs of at most 1,048,576 bytes at <head>', (t) => {
  const repo = makeRepo(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    [TEMPLATE_REL]: REAL_TEMPLATE,
    [RFC1]: rfcFile('0001', '1.0'),
  });
  const base = repo.git(['rev-parse', 'HEAD']);
  const body = prBody([], rfcBlock({ REPORT: R1 }));

  const exact = branchFrom(repo, 'exact', base, { [RFC1]: rfcFile('0001', '1.0', 'Exact.'), [R1]: report({ rfc: '0001', slug: 'sample', padTo: SIZE_BOUND }) });
  const exactRun = runRange(repo, `${base}..${exact}`, body);
  assert.equal(exactRun.status, 0, `a 1,048,576-byte blob must pass; stderr:\n${exactRun.stderr}`);

  const over = branchFrom(repo, 'over', base, {
    [RFC1]: rfcFile('0001', '1.0', 'Over.'),
    [R1]: report({ rfc: '0001', slug: 'sample', padTo: SIZE_BOUND + 1 }),
  });
  const overRun = runRange(repo, `${base}..${over}`, body);
  assert.equal(overRun.status, 1, `N35: a 1,048,577-byte blob must exit 1; stderr:\n${overRun.stderr}`);
  assert.match(overRun.stderr, /1,?048,?576|size|bytes|MiB/i, `N35: stderr must name the size bound; got:\n${overRun.stderr}`);

  // N35: a cited report committed as a symbolic link (mode 120000), built through the index on every OS.
  repo.git(['checkout', '-q', '-b', 'link', base]);
  writeTree(repo.dir, { [RFC1]: rfcFile('0001', '1.0', 'Linked.') });
  repo.git(['add', '--', RFC1]);
  const blob = repo.git(['hash-object', '-w', '--stdin'], '../../../../zz-link-target-sentinel.md');
  repo.git(['update-index', '--add', '--cacheinfo', `120000,${blob},${R1}`]);
  repo.git(['commit', '-q', '--no-verify', '-m', 'test: link report']);
  const link = repo.git(['rev-parse', 'HEAD']);
  const linkRun = runRange(repo, `${base}..${link}`, body);
  assert.equal(linkRun.status, 1, `N35: a mode-120000 report must exit 1; stderr:\n${linkRun.stderr}`);
  assert.match(linkRun.stderr, /120000|mode|symbolic link|symlink/i, `N35: stderr must name the mode bound; got:\n${linkRun.stderr}`);
  assert.equal(linkRun.stderr.includes('zz-link-target-sentinel'), false, 'N35: the link target must stay unread');
});

test('REQ-GOV-033 --range takes the template from <head> only when <mergeBase> holds none and never from the working tree', (t) => {
  const repo = makeRepo(t, { '.github/bot-authors.json': BOT_AUTHORS, [RFC1]: rfcFile('0001', '1.0') });
  const base = repo.git(['rev-parse', 'HEAD']);
  const body = prBody([], rfcBlock({ REPORT: R1 }));

  // P7: <head> introduces the template with a valid report.
  const p7 = branchFrom(repo, 'p7', base, {
    [TEMPLATE_REL]: REAL_TEMPLATE,
    [RFC1]: rfcFile('0001', '1.0', 'Introduced.'),
    [R1]: report({ rfc: '0001', slug: 'sample' }),
  });
  const p7Run = runRange(repo, `${base}..${p7}`, body);
  assert.equal(p7Run.status, 0, `P7 must pass with the <head> template; stderr:\n${p7Run.stderr}`);

  // N34: absent at both commits; an untracked working-tree copy stays unread.
  const n34 = branchFrom(repo, 'n34', base, { [RFC1]: rfcFile('0001', '1.0', 'No template.'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  writeTree(repo.dir, { [TEMPLATE_REL]: REAL_TEMPLATE });
  const n34Run = runRange(repo, `${base}..${n34}`, body);
  assert.ok(
    n34Run.status === 1 || n34Run.status === 2,
    `N34: an absent template must fail closed with exit 1 or 2, got ${n34Run.status}; stderr:\n${n34Run.stderr}`,
  );
  assert.ok(n34Run.stderr.includes(TEMPLATE_REL), `N34: stderr must name ${TEMPLATE_REL}; got:\n${n34Run.stderr}`);
  assert.match(n34Run.stderr, /absent|missing/i, `N34: stderr must say the template is absent; got:\n${n34Run.stderr}`);
});

/** A workspace root holding the bot list and the template, and only the RFC and report files given. */
function bareWorkspace(t: TestContext, files: Files): string {
  const dir = tempDir(t, 'viewsesh-pr-gate-bare-');
  writeTree(dir, { '.github/bot-authors.json': BOT_AUTHORS, [TEMPLATE_REL]: REAL_TEMPLATE, ...files });
  return dir;
}

/** An RFC file that opens with its H1, without YAML frontmatter. */
function rfcWithoutFrontmatter(num: string, note = 'No frontmatter.'): string {
  return [`# RFC-${num}: Sample`, '', '## Summary', '', note, ''].join('\n');
}

/** The fenced fourteen-field block of `rfcBlock`, without its `## RFC review` heading, to repeat inside one section. */
function secondBlock(overrides: Record<string, string | undefined>): string {
  return rfcBlock(overrides).replace(/^## RFC review\n\n/, '');
}

const ENTRY_1_RFC_0001 = 'REPORT: entry 1 (RFC-0001)';

test('REQ-GOV-033 N44 --range binds a cited report to every RFC file of its number at <head>', (t) => {
  const rfcA = 'rfcs/0001-a.md';
  const rfcB = 'rfcs/0001-b.md';
  const rfcC = 'rfcs/0001-c.md';
  const repo = makeRepo(t, { '.github/bot-authors.json': BOT_AUTHORS, [TEMPLATE_REL]: REAL_TEMPLATE, [rfcA]: rfcFile('0001', '1.0') });
  const base = repo.git(['rev-parse', 'HEAD']);
  const reportA = reportRel('0001', 'a', '1.0', '2026-12-30-19-00');
  const passingA = report({ rfc: '0001', slug: 'a', ts: '2026-12-30-19-00' });

  // The pull request moves rfcs/0001-a.md to rfcs/0001-b.md with its version raised and cites the passing report on slug a.
  const moved = branchFrom(repo, 'n44-move', base, { [rfcB]: rfcFile('0001', '1.1', 'Moved.'), [reportA]: passingA }, { remove: [rfcA] });
  const movedRun = runRange(repo, `${base}..${moved}`, prBody([], rfcBlock({ TARGET: rfcB, REPORT: reportA })));
  assert.equal(movedRun.status, 1, `N44: a report on the old slug and version must not bind to rfcs/0001-b.md at <head>; stderr:\n${movedRun.stderr}`);
  assert.ok(movedRun.stderr.includes(ENTRY_1_RFC_0001), `N44: stderr must cite ${ENTRY_1_RFC_0001}; got:\n${movedRun.stderr}`);
  assert.equal(movedRun.stderr.includes(reportA), false, `N44: stderr must not echo the cited report path; got:\n${movedRun.stderr}`);

  // The pull request amends rfcs/0001-a.md and adds rfcs/0001-c.md beside it; the report on slug a leaves c unbound.
  const sibling = branchFrom(repo, 'n44-sibling', base, {
    [rfcA]: rfcFile('0001', '1.0', 'Amended.'),
    [rfcC]: rfcFile('0001', '1.0', 'Sibling.'),
    [reportA]: passingA,
  });
  const siblingRun = runRange(repo, `${base}..${sibling}`, prBody([], rfcBlock({ TARGET: `${rfcA}, ${rfcC}`, REPORT: reportA })));
  assert.equal(siblingRun.status, 1, `N44: rfcs/0001-c.md at <head> must be bound to a matching report; stderr:\n${siblingRun.stderr}`);
  assert.ok(siblingRun.stderr.includes(ENTRY_1_RFC_0001), `N44: stderr must cite ${ENTRY_1_RFC_0001}; got:\n${siblingRun.stderr}`);
  assert.equal(siblingRun.stderr.includes(reportA), false, `N44: stderr must not echo the cited report path; got:\n${siblingRun.stderr}`);
});

test('REQ-GOV-033 N44 --files binds a cited report to every RFC file of its number present in the workspace root', (t) => {
  // A sibling rfcs/0001-c.md beside the reviewed rfcs/0001-sample.md.
  const sibling = baseWorkspace(t, { 'rfcs/0001-c.md': rfcFile('0001', '1.0'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  assertRejected(
    gate(sibling, [RFC1, 'rfcs/0001-c.md'], prBody([RFC1, 'rfcs/0001-c.md'], rfcBlock({ REPORT: R1 }))),
    'N44 --files sibling file of the same number',
    [/REPORT: entry 1 \(RFC-0001\)/],
    [R1],
  );

  // rfcs/0001-sample.md moved to rfcs/0001-b.md: the old path is absent from root, the new one is present.
  const moved = bareWorkspace(t, { 'rfcs/0001-b.md': rfcFile('0001', '1.1'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  assertRejected(
    gate(moved, [RFC1, 'rfcs/0001-b.md'], prBody([RFC1, 'rfcs/0001-b.md'], rfcBlock({ REPORT: R1 }))),
    'N44 --files moved file',
    [/REPORT: entry 1 \(RFC-0001\)/],
    [R1],
  );
});

test('REQ-GOV-033 N44 --range passes a renamed RFC whose report binds to the new file at <head>, leaving the deleted path unbound', (t) => {
  // Positive control for N44: a deleted path of the number binds nothing while another file of that number exists at <head>.
  const rfcA = 'rfcs/0001-a.md';
  const rfcB = 'rfcs/0001-b.md';
  const repo = makeRepo(t, { '.github/bot-authors.json': BOT_AUTHORS, [TEMPLATE_REL]: REAL_TEMPLATE, [rfcA]: rfcFile('0001', '1.0') });
  const base = repo.git(['rev-parse', 'HEAD']);
  const reportB = reportRel('0001', 'b', '1.1', '2026-12-30-19-10');
  const renamed = branchFrom(
    repo,
    'n44-rename',
    base,
    { [rfcB]: rfcFile('0001', '1.1', 'Renamed.'), [reportB]: report({ rfc: '0001', slug: 'b', version: '1.1', ts: '2026-12-30-19-10' }) },
    { remove: [rfcA] },
  );
  const run = runRange(repo, `${base}..${renamed}`, prBody([], rfcBlock({ TARGET: rfcB, REPORT: reportB })));
  assert.equal(run.status, 0, `N44 positive: a report on slug b at v1.1 must bind to rfcs/0001-b.md at <head>; stderr:\n${run.stderr}`);
});

test('REQ-GOV-033 N44 --files passes a renamed RFC whose report binds to the new file in the workspace root, leaving the absent path unbound', (t) => {
  // Positive control for N44: rfcs/0001-a.md is absent from root and binds nothing; rfcs/0001-b.md at 1.1 binds the report.
  const reportB = reportRel('0001', 'b', '1.1', '2026-12-30-19-10');
  const root = bareWorkspace(t, {
    'rfcs/0001-b.md': rfcFile('0001', '1.1'),
    [reportB]: report({ rfc: '0001', slug: 'b', version: '1.1', ts: '2026-12-30-19-10' }),
  });
  const changed = ['rfcs/0001-a.md', 'rfcs/0001-b.md'];
  const res = gate(root, changed, prBody(changed, rfcBlock({ TARGET: 'rfcs/0001-b.md', REPORT: reportB })));
  assert.equal(res.ok, true, `N44 positive: a report on slug b at v1.1 must bind to rfcs/0001-b.md in root; got:\n${res.text}`);
});

test('REQ-GOV-033 N45 P12 a bound RFC file without frontmatter or a valid version fails in both modes, and an RFC absent under --files binds by slug', (t) => {
  // N45 under --files: the triggered RFC is present in root and opens without frontmatter.
  const noFm = baseWorkspace(t, { [RFC1]: rfcWithoutFrontmatter('0001'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  assertRejected(gate(noFm, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))), 'N45 --files RFC without frontmatter', [/REPORT: entry 1 \(RFC-0001\)/], [R1]);

  // N45 under --files: frontmatter whose version is not <major>.<minor>.
  const badVersion = baseWorkspace(t, { [RFC1]: rfcFile('0001', 'draft'), [R1]: report({ rfc: '0001', slug: 'sample' }) });
  assertRejected(
    gate(badVersion, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))),
    'N45 --files invalid frontmatter version',
    [/REPORT: entry 1 \(RFC-0001\)/],
    [R1],
  );

  // P12: the triggered RFC path is absent from root; the passing report binds by slug alone.
  const absent = bareWorkspace(t, { [R1]: report({ rfc: '0001', slug: 'sample' }) });
  const p12 = gate(absent, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 })));
  assert.equal(p12.ok, true, `P12: an RFC path absent from root must bind by slug alone; got:\n${p12.text}`);

  // N45 under --range: the RFC at <head> opens without frontmatter.
  const repo = makeRepo(t, { '.github/bot-authors.json': BOT_AUTHORS, [TEMPLATE_REL]: REAL_TEMPLATE, [RFC1]: rfcFile('0001', '1.0') });
  const base = repo.git(['rev-parse', 'HEAD']);
  const head = branchFrom(repo, 'n45-range', base, {
    [RFC1]: rfcWithoutFrontmatter('0001', 'Frontmatter dropped.'),
    [R1]: report({ rfc: '0001', slug: 'sample' }),
  });
  const run = runRange(repo, `${base}..${head}`, prBody([], rfcBlock({ REPORT: R1 })));
  assert.equal(run.status, 1, `N45: an RFC at <head> without frontmatter must exit 1; stderr:\n${run.stderr}`);
  assert.ok(run.stderr.includes(ENTRY_1_RFC_0001), `N45: stderr must cite ${ENTRY_1_RFC_0001}; got:\n${run.stderr}`);
});

test('REQ-GOV-033 N47 a ## RFC review section holding more than one verdict block fails naming the repeated block before any report read', (t) => {
  const root = baseWorkspace(t);
  // The cited report does not exist: a diagnostic about it would show that the gate read it.
  const absentReport = reportRel('0001', 'sample', '1.0', '2026-12-30-19-30');
  const repeatedName = /more than one|repeated|exactly one|\btwo\b[^.\n]*\bblocks?\b|\b2\b[^.\n]*\bblocks?\b/i;

  const twice = `${rfcBlock({ REPORT: absentReport })}\n\n${secondBlock({ REPORT: absentReport })}`;
  const sameRes = gate(root, [RFC1], prBody([RFC1], twice));
  assertRejected(sameRes, 'N47 two identical passing blocks', [repeatedName]);
  assert.doesNotMatch(
    sameRes.text,
    /absent|not found|does not exist/i,
    `N47: the repeated block must stop the gate before any report read; got:\n${sameRes.text}`,
  );

  const passThenFail = `${rfcBlock({ REPORT: absentReport })}\n\n${secondBlock({ VERDICT: 'fail', OBJECTIONS: '1', BLOCKING: 'R1-OBJ-01 open objection', REPORT: absentReport })}`;
  const mixedRes = gate(root, [RFC1], prBody([RFC1], passThenFail));
  assertRejected(mixedRes, 'N47 passing block followed by a second block', [repeatedName]);
  assert.doesNotMatch(
    mixedRes.text,
    /absent|not found|does not exist/i,
    `N47: the repeated block must stop the gate before any report read; got:\n${mixedRes.text}`,
  );
});

test('REQ-GOV-033 N48 a cited report hiding a passing block in an HTML comment or holding two verdict blocks fails the gate', (t) => {
  // A passing block inside an HTML comment ahead of the visible VERDICT: fail block.
  const hidden = report({
    rfc: '0001',
    slug: 'sample',
    verdict: 'fail',
    objections: '1',
    blocking: 'R1-OBJ-01 open objection',
    rev01Before: ['<!--', ...verdictLines({ rfc: '0001', slug: 'sample' }), '-->', ''],
  });
  const commentLine = hidden.split('\n').indexOf('<!--') + 1;
  const hiddenRoot = baseWorkspace(t, { [R1]: hidden });
  assertRejected(gate(hiddenRoot, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))), 'N48 passing block inside an HTML comment', [
    entry(1),
    /schema/i,
    new RegExp(`\\bline ${commentLine}\\b`),
  ]);

  // Two fourteen-field blocks in the first section, the second inside an example fence.
  const twoBlocks = report({
    rfc: '0001',
    slug: 'sample',
    rev01Extra: ['Example:', '', '```text', ...verdictLines({ rfc: '0001', slug: 'sample' }), '```', ''],
  });
  const twoRoot = baseWorkspace(t, { [R1]: twoBlocks });
  assertRejected(gate(twoRoot, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))), 'N48 two verdict blocks in REV-0001-01', [
    entry(1),
    /VERDICT/,
    /more than one|exactly one|\btwo\b|\b2\b/i,
  ]);
});

test('REQ-GOV-033 N49 a sibling report still naming a reassigned path fails on the REPORT: set until corrected', (t) => {
  const oldB = reportRel('0002', 'second', '1.0', '2026-12-30-16-05');
  const newB = reportRel('0002', 'second', '1.0', '2026-12-30-16-06');
  const both = [RFC1, RFC2];
  const block = rfcBlock({ TARGET: `${RFC1}, ${RFC2}`, REPORT: `${R1}, ${newB}` });

  // Report B was rewritten at a later minute (newB); report A still names the old path in its REPORT:.
  const stale = baseWorkspace(t, {
    [R1]: report({ rfc: '0001', slug: 'sample', reportPaths: [R1, oldB] }),
    [newB]: report({ rfc: '0002', slug: 'second', ts: '2026-12-30-16-06', reportPaths: [R1, newB] }),
  });
  assertRejected(gate(stale, both, prBody(both, block)), 'N49 stale sibling REPORT:', [entry(1), /REPORT/, /set/i]);

  // The calling session corrects report A's REPORT: line; the round passes.
  const corrected = baseWorkspace(t, {
    [R1]: report({ rfc: '0001', slug: 'sample', reportPaths: [R1, newB] }),
    [newB]: report({ rfc: '0002', slug: 'second', ts: '2026-12-30-16-06', reportPaths: [R1, newB] }),
  });
  const ok = gate(corrected, both, prBody(both, block));
  assert.equal(ok.ok, true, `N49: after the sibling's REPORT: is corrected the gate must pass; got:\n${ok.text}`);
});

test('REQ-GOV-033 N51 a cited report holding the comment opener <!-- after other text outside a code fence fails the gate on report validation, naming the line', (t) => {
  const passing = report({ rfc: '0001', slug: 'sample' });
  assert.ok(passing.endsWith('\n'), 'fixture: the report must end with a newline so appended lines join its last section');
  const hidden = verdictLines({ rfc: '0001', slug: 'sample' });

  // The opener, fourteen passing field lines and a closing marker, appended to the last section of a passing report.
  const cases: readonly [string, string][] = [
    ['paragraph line ending in the opener', 'Reviewer note before the hidden block <!--'],
    ['list item whose text starts with the opener', '- <!-- hidden verdict block'],
  ];
  for (const [label, opener] of cases) {
    const content = `${passing}${[opener, ...hidden, '-->', ''].join('\n')}`;
    const openerLine = content.split('\n').indexOf(opener) + 1;
    const root = baseWorkspace(t, { [R1]: content });
    assertRejected(
      gate(root, [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 }))),
      `N51 ${label}`,
      [entry(1), /schema/i, new RegExp(`\\bline ${openerLine}\\b`)],
      [R1],
    );
  }

  // Positive control: the same lines inside a text fence pass the gate.
  const fenced = `${passing}${['```text', 'Reviewer note before the hidden block <!--', '- <!-- hidden verdict block', ...hidden, '-->', '```', ''].join('\n')}`;
  const okRes = gate(baseWorkspace(t, { [R1]: fenced }), [RFC1], prBody([RFC1], rfcBlock({ REPORT: R1 })));
  assert.equal(okRes.ok, true, `N51: the opener on lines inside a text fence must pass the gate; got:\n${okRes.text}`);
});

test('REQ-GOV-033 N52 --range binds a cited report to an added RFC file of its number whose name Git quotes, a double quote or a non-ASCII letter', (t) => {
  const rfcA = 'rfcs/0001-a.md';
  const reportA = reportRel('0001', 'a', '1.0', '2026-12-30-19-40');
  // Each case: the added file name and an ASCII sentinel in it that no diagnostic of the defect may echo.
  const cases: readonly [string, string, string][] = [
    ['double quote', 'rfcs/0001-zz-dq-sentinel-"q.md', 'zz-dq-sentinel'],
    ['non-ASCII letter', 'rfcs/0001-zz-nonascii-sentinel-\u00e9.md', 'zz-nonascii-sentinel'],
  ];
  for (const [label, added, sentinel] of cases) {
    const repo = makeRepo(t, { '.github/bot-authors.json': BOT_AUTHORS, [TEMPLATE_REL]: REAL_TEMPLATE, [rfcA]: rfcFile('0001', '1.0') });
    const base = repo.git(['rev-parse', 'HEAD']);
    repo.git(['checkout', '-q', '-b', 'n52', base]);
    writeTree(repo.dir, { [rfcA]: rfcFile('0001', '1.0', 'Amended.'), [reportA]: report({ rfc: '0001', slug: 'a', ts: '2026-12-30-19-40' }) });
    repo.git(['add', '--', rfcA, reportA]);
    // The added RFC enters the tree through the index only, so no working-tree file name holds a double quote. Git for
    // Windows refuses a '"' in an index path while core.protectNTFS is true (its default there), so this disposable
    // repository turns it off; the double-quote input then runs on every OS.
    repo.git(['config', 'core.protectNTFS', 'false']);
    const blob = repo.git(['hash-object', '-w', '--stdin'], rfcFile('0001', '1.0', 'Added beside a.'));
    repo.git(['update-index', '--add', '--cacheinfo', `100644,${blob},${added}`]);
    repo.git(['commit', '-q', '--no-verify', '-m', 'test: n52']);
    const head = repo.git(['rev-parse', 'HEAD']);
    const listed = repo.git(['ls-tree', '-z', '--name-only', head, '--', 'rfcs/']).split('\0');
    assert.ok(listed.includes(added), `N52 ${label}: premise: <head> must hold the added file name verbatim; got ${JSON.stringify(listed)}`);

    // The CLI takes the changed files from git diff --name-status -z over the range, as the pull request job does.
    const run = runRange(repo, `${base}..${head}`, prBody([], rfcBlock({ TARGET: rfcA, REPORT: reportA })));
    assert.notEqual(run.status, 0, `N52 ${label}: the added file must be bound to a matching report; stderr:\n${run.stderr}`);
    const at = run.stderr.indexOf(ENTRY_1_RFC_0001);
    assert.ok(at >= 0, `N52 ${label}: stderr must cite ${ENTRY_1_RFC_0001}; got:\n${run.stderr}`);
    assert.equal(run.stderr.slice(at).includes(sentinel), false, `N52 ${label}: the defect must not echo the added file name; got:\n${run.stderr}`);
    assert.equal(run.stderr.includes(reportA), false, `N52 ${label}: stderr must not echo the cited report path; got:\n${run.stderr}`);
  }
});

test('REQ-GOV-033 P13 a short run of field lines after the one passing block is reported as an ignored block and the gate passes', (t) => {
  const root = baseWorkspace(t, { [R1]: report({ rfc: '0001', slug: 'sample' }) });
  const shortRun = ['VERDICT: fail', `TARGET: ${RFC1}`, 'ROUND: 1', 'PASSES: 0, 1, 2, 3, 4'];
  const body = prBody([RFC1], `${rfcBlock({ REPORT: R1 })}\n\n${shortRun.join('\n')}`);
  const res = gate(root, [RFC1], body);
  assert.equal(res.ok, true, `P13: one passing block followed by a short run of field lines must pass; got:\n${res.text}`);
  const runLine = body.split('\n').indexOf('VERDICT: fail') + 1;
  assert.match(
    res.text,
    new RegExp(`\\bline ${runLine}\\b[^\\n]*ignored block`),
    `P13: the output must name the short run on line ${runLine} as an ignored block; got:\n${res.text}`,
  );
});
