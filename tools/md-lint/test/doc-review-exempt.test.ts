// Tests for the ## Doc review exemption of persisted review records
// (tools/md-lint/src/pr-review-check.ts; RFC-0005 REQ-HRN-185 extending
// REQ-HRN-016; D8efc-002, D1062-001, D40ff-008; TC-0005-57 controls 1 to 6).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { checkPrDocReviews, formatPrDocReviewReport } from '../src/pr-review-check.ts';

const CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const BOT_AUTHORS = `${JSON.stringify({ version: 1, bots: [] }, null, 2)}\n`;

const RECORDS = [
  'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md',
  'docs/engineering/reviews/compliance/pr-426-2026-12-30-16-50.md',
  'docs/engineering/reviews/code/pr-426-2026-12-30-16-50.md',
  'docs/engineering/reviews/docs/pr-426-2026-12-30-16-50.md',
] as const;

const STAY_LISTED = [
  'docs/engineering/reviews/RRR-TEMPLATE.md',
  'docs/engineering/reviews/README.md',
  'docs/engineering/reviews-other/x.md',
  'docs/engineering/reviews/other/x.md',
  'docs/engineering/reviews/rfcs.md',
  'docs/engineering/reviews/rfcs-archive/x.md',
] as const;

function tempRoot(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-doc-exempt-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.github', 'bot-authors.json'), BOT_AUTHORS, 'utf8');
  return dir;
}

function docBody(files: readonly string[]): string {
  return ['## Doc review', '', ...files.map((f) => `- \`${f}\`: pass`), ''].join('\n');
}

test('REQ-HRN-185 persisted records under the four review directories need no ## Doc review line and are reported exempt', (t) => {
  const root = tempRoot(t);
  const changed = [...RECORDS, 'docs/guide.md'];
  const res = checkPrDocReviews({ root, changedFiles: changed, prBody: docBody(['docs/guide.md']), prAuthorLogin: 'nobul-jose' });
  assert.equal(res.ok, true, `records without verdicts must pass; got:\n${formatPrDocReviewReport(res)}`);
  assert.deepEqual(res.checkedFiles, ['docs/guide.md'], 'only the non-record file stays listed');
  for (const rel of RECORDS) {
    assert.ok(res.exemptFiles.includes(rel), `${rel} must be reported exempt; exempt: ${res.exemptFiles.join(', ')}`);
  }

  // Control 4: a Windows backslash path to a persisted record is exempt as its POSIX form is.
  const backslash = RECORDS[0].replaceAll('/', '\\');
  const winRes = checkPrDocReviews({ root, changedFiles: [backslash], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
  assert.equal(winRes.ok, true, `a backslash record path must be exempt; got:\n${formatPrDocReviewReport(winRes)}`);
  assert.deepEqual(winRes.exemptFiles, [RECORDS[0]]);
});

test('REQ-HRN-185 the template, README and lookalike paths stay listed and name the doc-reviewer run and rerun', (t) => {
  const root = tempRoot(t);
  for (const rel of STAY_LISTED) {
    const res = checkPrDocReviews({ root, changedFiles: [rel, RECORDS[0]], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
    const text = formatPrDocReviewReport(res);
    assert.equal(res.ok, false, `${rel} without a verdict must fail; got:\n${text}`);
    assert.deepEqual(res.checkedFiles, [rel], `${rel} must stay listed while the record stays exempt; got ${JSON.stringify(res.checkedFiles)}`);
    assert.deepEqual(res.exemptFiles, [RECORDS[0]], `the record must stay exempt beside ${rel}`);
    assert.ok(text.includes(rel), `output must name ${rel}; got:\n${text}`);
    assert.match(text, /agents\/prompts\/doc-reviewer\.md/, `output must direct a doc-reviewer run on ${rel}; got:\n${text}`);
    assert.match(text, /ci:doc-review/, `output must direct rerunning npm run ci:doc-review for ${rel}; got:\n${text}`);

    const listed = checkPrDocReviews({ root, changedFiles: [rel], prBody: docBody([rel]), prAuthorLogin: 'nobul-jose' });
    assert.equal(listed.ok, true, `${rel} with a passing verdict must pass`);
  }
});

test('REQ-HRN-185 CLI --doc-only exempts persisted records and still lists RRR-TEMPLATE.md', (t) => {
  const root = tempRoot(t);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-doc-exempt-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete env.GITHUB_EVENT_PATH;
  env.HOME = home;
  env.USERPROFILE = home;
  const bodyPath = path.join(home, 'body.md');
  const run = (files: readonly string[], body: string) => {
    fs.writeFileSync(bodyPath, body, 'utf8');
    return spawnSync(process.execPath, [CLI, '--root', root, '--files', files.join(','), '--body-file', bodyPath, '--author', 'nobul-jose', '--doc-only'], {
      encoding: 'utf8',
      env,
    });
  };

  const records = run(RECORDS, docBody([]));
  assert.equal(records.status, 0, `records alone must pass the doc-review check; stderr:\n${records.stderr}`);
  assert.match(records.stdout, /4 exempt/, `CLI must report the records exempt; got:\n${records.stdout}`);

  const template = run([...RECORDS, 'docs/engineering/reviews/RRR-TEMPLATE.md'], docBody([]));
  assert.equal(template.status, 1, `RRR-TEMPLATE.md without a verdict must exit 1; stdout:\n${template.stdout}`);
  assert.ok(template.stderr.includes('docs/engineering/reviews/RRR-TEMPLATE.md'), `stderr must name the template; got:\n${template.stderr}`);
});

test('REQ-HRN-185 a record path with parent segments is normalized before the prefix match and stays listed when it leaves the four directories', (t) => {
  // TC-0005-57 control 5: the path resolves to AGENTS.md at the repository root.
  const escaping = 'docs/engineering/reviews/rfcs/../../../../AGENTS.md';
  const root = tempRoot(t);

  const res = checkPrDocReviews({ root, changedFiles: [escaping], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
  const text = formatPrDocReviewReport(res);
  assert.equal(res.ok, false, `${escaping} without a verdict must fail; got:\n${text}`);
  assert.deepEqual(res.exemptFiles, [], `${escaping} must not be reported exempt; exempt: ${res.exemptFiles.join(', ')}`);
  assert.deepEqual(
    res.checkedFiles.map((f) => path.posix.normalize(f)),
    ['AGENTS.md'],
    `${escaping} must stay listed as AGENTS.md; checked: ${JSON.stringify(res.checkedFiles)}`,
  );
  assert.ok(text.includes('AGENTS.md'), `output must name AGENTS.md; got:\n${text}`);

  // A Windows backslash form of the same path is normalized the same way.
  const backslash = checkPrDocReviews({ root, changedFiles: [escaping.replaceAll('/', '\\')], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
  assert.equal(backslash.ok, false, `the backslash form of ${escaping} must fail; got:\n${formatPrDocReviewReport(backslash)}`);
  assert.deepEqual(backslash.exemptFiles, [], 'the backslash form must not be reported exempt');

  // A parent segment that stays inside a record directory keeps the record exempt.
  const inside = 'docs/engineering/reviews/code/../rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md';
  const insideRes = checkPrDocReviews({ root, changedFiles: [inside], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
  assert.equal(insideRes.ok, true, `${inside} resolves under rfcs/ and must stay exempt; got:\n${formatPrDocReviewReport(insideRes)}`);

  // The CLI with --files and --doc-only exits 1 naming AGENTS.md.
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-doc-exempt-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete env.GITHUB_EVENT_PATH;
  env.HOME = home;
  env.USERPROFILE = home;
  const bodyPath = path.join(home, 'body.md');
  fs.writeFileSync(bodyPath, docBody([]), 'utf8');
  const cli = spawnSync(process.execPath, [CLI, '--root', root, '--files', escaping, '--body-file', bodyPath, '--author', 'nobul-jose', '--doc-only'], {
    encoding: 'utf8',
    env,
  });
  assert.equal(cli.status, 1, `CLI --files ${escaping} --doc-only must exit 1; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('AGENTS.md'), `CLI stderr must name AGENTS.md; got:\n${cli.stderr}`);
});

test('REQ-HRN-185 TC-0005-57 control (6) a generated-directory path with parent segments is normalized before the prefix match and stays listed when it leaves the directory', (t) => {
  // The path resolves to AGENTS.md at the repository root, outside the generated .claude/agents/ directory.
  const escaping = '.claude/agents/../../AGENTS.md';
  const root = tempRoot(t);

  const res = checkPrDocReviews({ root, changedFiles: [escaping], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
  const text = formatPrDocReviewReport(res);
  assert.equal(res.ok, false, `${escaping} without a verdict must fail; got:\n${text}`);
  assert.deepEqual(res.exemptFiles, [], `${escaping} must not be reported exempt; exempt: ${res.exemptFiles.join(', ')}`);
  assert.deepEqual(
    res.checkedFiles.map((f) => path.posix.normalize(f)),
    ['AGENTS.md'],
    `${escaping} must stay listed as AGENTS.md; checked: ${JSON.stringify(res.checkedFiles)}`,
  );
  assert.match(text, /\S*AGENTS\.md\b/, `output must name a path ending in AGENTS.md; got:\n${text}`);

  // Positive control: generated paths that stay inside .claude/agents/ stay exempt, with or without a parent segment.
  for (const rel of ['.claude/agents/doc-reviewer.md', '.claude/agents/../agents/doc-reviewer.md']) {
    const ok = checkPrDocReviews({ root, changedFiles: [rel], prBody: docBody([]), prAuthorLogin: 'nobul-jose' });
    assert.equal(ok.ok, true, `${rel} lies in .claude/agents/ and must stay exempt; got:\n${formatPrDocReviewReport(ok)}`);
    assert.deepEqual(
      ok.exemptFiles.map((f) => path.posix.normalize(f)),
      ['.claude/agents/doc-reviewer.md'],
      `${rel} must be reported exempt; exempt: ${ok.exemptFiles.join(', ')}`,
    );
  }

  // The CLI with --files and --doc-only exits 1 naming AGENTS.md.
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-doc-exempt-home-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete env.GITHUB_EVENT_PATH;
  env.HOME = home;
  env.USERPROFILE = home;
  const bodyPath = path.join(home, 'body.md');
  fs.writeFileSync(bodyPath, docBody([]), 'utf8');
  const cli = spawnSync(process.execPath, [CLI, '--root', root, '--files', escaping, '--body-file', bodyPath, '--author', 'nobul-jose', '--doc-only'], {
    encoding: 'utf8',
    env,
  });
  assert.equal(cli.status, 1, `CLI --files ${escaping} --doc-only must exit 1; stdout:\n${cli.stdout}\nstderr:\n${cli.stderr}`);
  assert.ok(cli.stderr.includes('AGENTS.md'), `CLI stderr must name AGENTS.md; got:\n${cli.stderr}`);
});
