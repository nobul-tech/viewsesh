// Tests for the review-record layout, template rules and hostile-input bounds of
// tools/repo-check/src/review-reports.ts (RFC-0000 REQ-GOV-030, REQ-GOV-032;
// D8efc-002, D1062-001, D40ff-008, P10, P11; TC-0000-02 P1, P4, N5 to N7,
// N15 to N21). Every case runs the command-line entry in a temporary tree with a
// temporary HOME and no GIT_* variables. Symbolic-link cases run as subtests
// that record a skip naming the platform where Windows refuses the link
// (RFC-0008 REQ-BLD-080; TC-0000-02 P4).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CLI = path.resolve(import.meta.dirname, '..', 'src', 'review-reports.ts');
const TEMPLATE_REL = 'docs/engineering/reviews/RRR-TEMPLATE.md';
const REAL_TEMPLATE = fs.readFileSync(path.join(REPO_ROOT, ...TEMPLATE_REL.split('/')), 'utf8').replace(/\r\n/g, '\n');
const REPORT_REL = 'docs/engineering/reviews/rfcs/0001-sample-spec-review-v1.0-2026-12-30-16-00.md';
const SIZE_BOUND = 1_048_576;

type Run = { status: number; stdout: string; stderr: string };

function cleanEnv(home: string): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  env.HOME = home;
  env.USERPROFILE = home;
  return env;
}

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeTree(dir: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

function makeTree(t: TestContext, files: Record<string, string>): { dir: string; home: string } {
  const dir = tempDir(t, 'viewsesh-review-bounds-');
  const home = tempDir(t, 'viewsesh-review-bounds-home-');
  writeTree(dir, files);
  return { dir, home };
}

function run(args: readonly string[], home: string): Run {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 26, env: cleanEnv(home) });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/**
 * Creates a symbolic link. Where Windows refuses it (no symbolic-link privilege) the subtest records a skip naming the
 * platform and the reason (RFC-0008 REQ-BLD-080) and this returns false, so the case reads as skipped, never passed.
 */
function trySymlink(t: TestContext, target: string, linkPath: string, type: 'file' | 'dir'): boolean {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  try {
    fs.symlinkSync(target, linkPath, type === 'dir' ? 'junction' : 'file');
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (process.platform === 'win32' && (code === 'EPERM' || code === 'EACCES')) {
      t.skip(`win32: unprivileged ${type} symlink creation returned ${code} (REQ-BLD-080)`);
      return false;
    }
    throw err;
  }
}

function validReport(padTo?: number): string {
  const base = [
    '# RFC-0001 Review: Sample specification (v1.0)',
    '',
    '- Review of: [RFC-0001](../../../../rfcs/0001-sample-spec.md)',
    '- Normative status: Non-normative review record (requirements live exclusively in RFC-0001)',
    '',
    '## REV-0001-01: Round summary and verdict',
    '',
    '```text',
    'VERDICT: pass',
    'TARGET: rfcs/0001-sample-spec.md',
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
    'EVIDENCE: rfcs/0001-sample-spec.md, commit abc1234',
    `REPORT: ${REPORT_REL}`,
    '```',
    '',
    '## REV-0001-02: Subagent dispatch and consolidation',
    '',
    'Five workers completed.',
    '',
    '## REV-0001-03: Consolidated findings',
    '',
    'None.',
    '',
    '## REV-0001-04: Disposition Ledger',
    '',
    'None (Round 1).',
    '',
    '## REV-0001-05: Verification evidence',
    '',
    'Checked.',
    '',
  ].join('\n');
  return padTo === undefined ? base : padText(base, padTo);
}

/** Appends one padding line so the UTF-8 text is exactly `size` bytes. */
function padText(text: string, size: number): string {
  const missing = size - Buffer.byteLength(text, 'utf8') - 1;
  assert.ok(missing > 0, 'padding target must exceed the base text');
  const out = `${text}${'p'.repeat(missing)}\n`;
  assert.equal(Buffer.byteLength(out, 'utf8'), size);
  return out;
}

function assertDiagnostics(res: Run, exit: 1 | 2, named: string, label: string, privateTexts: readonly string[]): void {
  const combined = `${res.stdout}\n${res.stderr}`;
  assert.equal(res.status, exit, `${label}: expected exit ${exit}, got ${res.status}\n${combined}`);
  assert.match(res.stderr, /Found:/, `${label}: stderr must hold Found:; got:\n${res.stderr}`);
  assert.match(res.stderr, /Fix:/, `${label}: stderr must hold Fix:; got:\n${res.stderr}`);
  assert.match(res.stderr, /Retest:/, `${label}: stderr must hold Retest:; got:\n${res.stderr}`);
  assert.match(res.stderr, /npm run (?:check:review|audit:reviews)/, `${label}: stderr must name the retest command; got:\n${res.stderr}`);
  assert.ok(res.stderr.includes(named), `${label}: stderr must name ${named}; got:\n${res.stderr}`);
  for (const text of privateTexts) {
    assert.equal(combined.includes(text), false, `${label}: output must not echo ${text} (P11); got:\n${combined}`);
  }
}

test('REQ-GOV-030 REQ-GOV-032 audit:reviews enforces the closed top level and keeps compliance, code and docs to .gitkeep', (t) => {
  const base: Record<string, string> = {
    [TEMPLATE_REL]: REAL_TEMPLATE,
    'docs/engineering/reviews/README.md': '# Reviews\n',
    'docs/engineering/reviews/CODE-TEMPLATE.md': '# Code review template\n',
    'docs/engineering/reviews/rfcs/.gitkeep': '',
    [REPORT_REL]: validReport(),
    'docs/engineering/reviews/compliance/.gitkeep': '',
    'docs/engineering/reviews/code/.gitkeep': '',
    'docs/engineering/reviews/docs/.gitkeep': '',
  };

  // P1: the closed layout passes.
  const ok = makeTree(t, base);
  const okRun = run(['--root', ok.dir, '--all'], ok.home);
  assert.equal(okRun.status, 0, `P1 closed layout must pass; stderr:\n${okRun.stderr}`);

  const cases: readonly [string, Record<string, string>, string, RegExp][] = [
    ['N5 unlisted top-level file', { 'docs/engineering/reviews/notes.txt': 'notes\n' }, 'docs/engineering/reviews/notes.txt', /remov|delet|unlisted|allowed/i],
    [
      'N5 unlisted top-level Markdown file',
      { 'docs/engineering/reviews/summary.md': '# Summary\n' },
      'docs/engineering/reviews/summary.md',
      /remov|delet|unlisted|allowed/i,
    ],
    ['N5 unlisted top-level directory', { 'docs/engineering/reviews/misc/a.md': '# A\n' }, 'docs/engineering/reviews/misc', /remov|delet|unlisted|allowed/i],
    [
      'N6 rfcs/ file matching no report name',
      { 'docs/engineering/reviews/rfcs/notes.md': '# Notes\n' },
      'docs/engineering/reviews/rfcs/notes.md',
      /filename|report|expected/i,
    ],
    [
      'N6 nested directory under rfcs/',
      { 'docs/engineering/reviews/rfcs/archive/0001-sample-spec-review-v1.0-2026-12-30-15-00.md': validReport() },
      'docs/engineering/reviews/rfcs/archive',
      /director|nested|directly|unlisted/i,
    ],
    [
      'N7 file under code/ before #476',
      { 'docs/engineering/reviews/code/review.md': '# Code review\n' },
      'docs/engineering/reviews/code/review.md',
      /hand-back|pull request body/i,
    ],
    [
      'N7 file under compliance/ before #476',
      { 'docs/engineering/reviews/compliance/review.md': '# Compliance\n' },
      'docs/engineering/reviews/compliance/review.md',
      /hand-back|pull request body/i,
    ],
    [
      'N7 file under docs/ before #476',
      { 'docs/engineering/reviews/docs/review.md': '# Doc review\n' },
      'docs/engineering/reviews/docs/review.md',
      /hand-back|pull request body/i,
    ],
  ];
  for (const [label, extra, named, pattern] of cases) {
    const { dir, home } = makeTree(t, { ...base, ...extra });
    const res = run(['--root', dir, '--all'], home);
    assertDiagnostics(res, 1, named, label, [dir, home]);
    assert.match(res.stderr, pattern, `${label}: stderr must explain the layout defect; got:\n${res.stderr}`);
  }
});

test('REQ-GOV-032 a missing, unreadable, linked, oversized or malformed template exits 2 naming the template', async (t) => {
  const report = { [REPORT_REL]: validReport() };
  const skeletonStart = REAL_TEMPLATE.indexOf('````markdown');
  const skeletonEnd = REAL_TEMPLATE.indexOf('\n````\n', skeletonStart) + '\n````\n'.length;
  assert.ok(skeletonStart > 0 && skeletonEnd > skeletonStart, 'real template must hold a four-backtick skeleton');
  const skeletonBlock = REAL_TEMPLATE.slice(skeletonStart, skeletonEnd);

  const templateCases: readonly [string, string][] = [
    ['N17 two skeleton fences', REAL_TEMPLATE.replace(skeletonBlock, `${skeletonBlock}\n${skeletonBlock}`)],
    ['N17 unclosed skeleton fence', REAL_TEMPLATE.replace(skeletonBlock, skeletonBlock.replace(/\n````\n$/, '\n'))],
    ['N17 no skeleton fence', REAL_TEMPLATE.replace(skeletonBlock, skeletonBlock.replace(/^````markdown\n/, '').replace(/\n````\n$/, '\n'))],
    ['N17 duplicate REV-<NNNN>-02', REAL_TEMPLATE.replace('## REV-<NNNN>-03: Consolidated findings', '## REV-<NNNN>-02: Consolidated findings')],
    [
      'N17 gap from 02 to 04',
      REAL_TEMPLATE.replace('## REV-<NNNN>-03: Consolidated findings', '## REV-<NNNN>-04: Consolidated findings')
        .replace('## REV-<NNNN>-04: Disposition Ledger', '## REV-<NNNN>-05: Disposition Ledger')
        .replace('## REV-<NNNN>-05: Verification evidence', '## REV-<NNNN>-06: Verification evidence'),
    ],
    ['N21 template of 1,048,577 bytes', padText(REAL_TEMPLATE, SIZE_BOUND + 1)],
  ];
  for (const [label, text] of templateCases) {
    assert.notEqual(text, REAL_TEMPLATE, `${label}: fixture must change the template`);
    const { dir, home } = makeTree(t, { [TEMPLATE_REL]: text, ...report });
    for (const args of [['--all'], [REPORT_REL]]) {
      const res = run(['--root', dir, ...args], home);
      assertDiagnostics(res, 2, TEMPLATE_REL, `${label} (${args.join(' ')})`, [dir, home]);
    }
  }

  // N21 boundary: a template of exactly 1,048,576 bytes still governs.
  const exact = makeTree(t, { [TEMPLATE_REL]: padText(REAL_TEMPLATE, SIZE_BOUND), ...report });
  const exactRun = run(['--root', exact.dir, '--all'], exact.home);
  assert.equal(exactRun.status, 0, `a 1,048,576-byte template must pass; stderr:\n${exactRun.stderr}`);

  // N16: missing and unreadable (a directory in its place).
  const missing = makeTree(t, report);
  assertDiagnostics(run(['--root', missing.dir, '--all'], missing.home), 2, TEMPLATE_REL, 'N16 missing template', [missing.dir, missing.home]);
  const unreadable = makeTree(t, report);
  fs.mkdirSync(path.join(unreadable.dir, ...TEMPLATE_REL.split('/')), { recursive: true });
  assertDiagnostics(run(['--root', unreadable.dir, '--all'], unreadable.home), 2, TEMPLATE_REL, 'N16 unreadable template', [unreadable.dir, unreadable.home]);

  // N20: a template that is a symbolic link to a valid copy outside the root.
  await t.test('REQ-GOV-032 N20 linked template', (st) => {
    const outside = tempDir(st, 'viewsesh-review-outside-');
    const outsideTemplate = path.join(outside, 'RRR-TEMPLATE.md');
    fs.writeFileSync(outsideTemplate, REAL_TEMPLATE, 'utf8');
    const linked = makeTree(st, report);
    if (!trySymlink(st, outsideTemplate, path.join(linked.dir, ...TEMPLATE_REL.split('/')), 'file')) return;
    for (const args of [['--all'], [REPORT_REL]]) {
      const res = run(['--root', linked.dir, ...args], linked.home);
      assertDiagnostics(res, 2, TEMPLATE_REL, `N20 linked template (${args.join(' ')})`, [linked.dir, linked.home, outside]);
      assert.match(res.stderr, /symbolic link|symlink/i, `N20: stderr must name the link; got:\n${res.stderr}`);
    }
  });
});

test('REQ-GOV-032 report and directory symbolic links and reports over 1,048,576 bytes exit 1 with the link target unread', async (t) => {
  // N21: size bound on a report, measured before its content is read.
  const exact = makeTree(t, { [TEMPLATE_REL]: REAL_TEMPLATE, [REPORT_REL]: validReport(SIZE_BOUND) });
  assert.equal(run(['--root', exact.dir, REPORT_REL], exact.home).status, 0, 'a 1,048,576-byte report must pass');
  assert.equal(run(['--root', exact.dir, '--all'], exact.home).status, 0, 'a 1,048,576-byte report must pass audit:reviews');
  const over = makeTree(t, { [TEMPLATE_REL]: REAL_TEMPLATE, [REPORT_REL]: validReport(SIZE_BOUND + 1) });
  for (const args of [[REPORT_REL], ['--all']]) {
    const res = run(['--root', over.dir, ...args], over.home);
    assertDiagnostics(res, 1, REPORT_REL, `N21 oversized report (${args.join(' ')})`, [over.dir, over.home]);
    assert.match(res.stderr, /1,?048,?576|size|bytes|MiB/i, `N21: stderr must name the size bound; got:\n${res.stderr}`);
  }

  // N19: a report that is a symbolic link to a valid report outside the repository.
  await t.test('REQ-GOV-032 N19 linked report', (st) => {
    const outside = tempDir(st, 'viewsesh-review-outside-');
    const sentinel = 'zz-outside-link-target-sentinel';
    const outsideReport = path.join(outside, `${sentinel}.md`);
    fs.writeFileSync(outsideReport, validReport(), 'utf8');
    const linkedReport = makeTree(st, { [TEMPLATE_REL]: REAL_TEMPLATE, 'docs/engineering/reviews/rfcs/.gitkeep': '' });
    if (!trySymlink(st, outsideReport, path.join(linkedReport.dir, ...REPORT_REL.split('/')), 'file')) return;
    for (const args of [[REPORT_REL], ['--all']]) {
      const res = run(['--root', linkedReport.dir, ...args], linkedReport.home);
      assertDiagnostics(res, 1, REPORT_REL, `N19 linked report (${args.join(' ')})`, [linkedReport.dir, linkedReport.home, outside, sentinel]);
      assert.match(res.stderr, /symbolic link|symlink/i, `N19: stderr must name the link; got:\n${res.stderr}`);
    }
  });

  // N19: rfcs/ replaced by a symbolic link to an outside directory holding a valid report.
  await t.test('REQ-GOV-032 N19 linked rfcs/ directory', (st) => {
    const outside = tempDir(st, 'viewsesh-review-outside-');
    const outsideDir = path.join(outside, 'rfcs-target');
    writeTree(outsideDir, { [path.posix.basename(REPORT_REL)]: validReport() });
    const linkedDir = makeTree(st, { [TEMPLATE_REL]: REAL_TEMPLATE });
    if (!trySymlink(st, outsideDir, path.join(linkedDir.dir, 'docs', 'engineering', 'reviews', 'rfcs'), 'dir')) return;
    for (const args of [[REPORT_REL], ['--all']]) {
      const res = run(['--root', linkedDir.dir, ...args], linkedDir.home);
      assertDiagnostics(res, 1, 'docs/engineering/reviews/rfcs', `N19 linked rfcs/ (${args.join(' ')})`, [linkedDir.dir, linkedDir.home, outside]);
      assert.match(res.stderr, /symbolic link|symlink|outside/i, `N19: stderr must name the link; got:\n${res.stderr}`);
    }
  });
});

test('REQ-GOV-032 usage errors exit 2 with P11-redacted text, and diagnostics sort by UTF-16 code unit with forward-slash paths', (t) => {
  const home = tempDir(t, 'viewsesh-review-usage-home-');
  const noArgs = run([], home);
  assert.equal(noArgs.status, 2, `no arguments must exit 2; got ${noArgs.status}`);
  assert.match(noArgs.stderr, /Usage:/, 'usage text must follow a usage error');

  const email = 'fixture-user@example.org';
  const privatePath = path.join(home, 'private-notes');
  for (const flag of [`--bogus=${email}`, `--bogus=${privatePath}`, '--bogus=/Users/fixture-user/notes.md']) {
    const res = run([flag], home);
    const combined = `${res.stdout}\n${res.stderr}`;
    assert.equal(res.status, 2, `${flag}: unknown flag must exit 2; got ${res.status}`);
    assert.match(res.stderr, /Usage:/, `${flag}: usage text must follow`);
    for (const text of [email, privatePath, '/Users/fixture-user']) {
      assert.equal(combined.includes(text), false, `${flag}: usage error must be P11-redacted; got:\n${combined}`);
    }
  }

  // P4: diagnostics in code-unit order: "Zeta" (0x5A) < "_x" (0x5F) < "alpha" (0x61).
  const sorted = makeTree(t, {
    [TEMPLATE_REL]: REAL_TEMPLATE,
    'docs/engineering/reviews/rfcs/.gitkeep': '',
    'docs/engineering/reviews/alpha/a.md': '# A\n',
    'docs/engineering/reviews/_x/x.md': '# X\n',
    'docs/engineering/reviews/Zeta/z.md': '# Z\n',
  });
  const res = run(['--root', sorted.dir, '--all'], sorted.home);
  assert.equal(res.status, 1, `unlisted directories must exit 1; stderr:\n${res.stderr}`);
  const found = [...res.stderr.matchAll(/^Found: (docs\/engineering\/reviews\/[^/:\s]+)/gm)].map((m) => m[1] ?? '');
  const unique = [...new Set(found)];
  assert.deepEqual(
    unique,
    ['docs/engineering/reviews/Zeta', 'docs/engineering/reviews/_x', 'docs/engineering/reviews/alpha'],
    `Found: lines must sort by UTF-16 code unit; got:\n${res.stderr}`,
  );

  // P4: a Windows backslash argument and a CRLF report validate as their POSIX and LF twins do.
  const crlf = makeTree(t, { [TEMPLATE_REL]: REAL_TEMPLATE, [REPORT_REL]: validReport().replace(/\n/g, '\r\n') });
  assert.equal(run(['--root', crlf.dir, REPORT_REL.replaceAll('/', '\\')], crlf.home).status, 0, 'backslash argument to a CRLF report must pass');
  const absent = run(['--root', crlf.dir, 'docs\\engineering\\reviews\\rfcs\\absent.md'], crlf.home);
  assert.equal(absent.status, 1, 'N15: an absent target must exit 1');
  assert.ok(
    absent.stderr.includes('docs/engineering/reviews/rfcs/absent.md'),
    `N15: diagnostics must name the target with forward slashes; got:\n${absent.stderr}`,
  );
  // N15: a grammar-valid absent name reaches the absent-target branch, past the filename grammar.
  const validAbsentRel = 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-01-01-00-00.md';
  const validAbsent = run(['--root', crlf.dir, validAbsentRel], crlf.home);
  assert.equal(validAbsent.status, 1, 'N15: a grammar-valid absent target must exit 1');
  assert.ok(
    validAbsent.stderr.includes(validAbsentRel) && validAbsent.stderr.includes('review report file does not exist'),
    `N15: a grammar-valid absent target must print "review report file does not exist"; got:\n${validAbsent.stderr}`,
  );
});
