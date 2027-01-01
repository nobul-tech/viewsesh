// Tests for PR-body doc-review check (RFC-0005 REQ-HRN-016, D7141-081,
// RFC-0008 REQ-BLD-055).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  checkPrComplianceReview,
  checkPrDocReviews,
  checkPrReviews,
  formatPrReviewsReport,
  isComplianceTriggerPath,
  parseComplianceVerdicts,
} from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const REAL_RRR_TEMPLATE = fs.readFileSync(path.join(REPO_ROOT, 'docs', 'engineering', 'reviews', 'RRR-TEMPLATE.md'), 'utf8');

function makeTempTree(t: test.TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pr-doc-review-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

const BOT_AUTHORS_WITH_RELEASE = JSON.stringify(
  {
    version: 1,
    bots: [
      {
        role: 'dependabot',
        login: 'dependabot[bot]',
        author_name: 'dependabot[bot]',
        author_email: '49699333+dependabot[bot]@users.noreply.github.com',
      },
      {
        role: 'release-tool',
        login: 'viewsesh-release[bot]',
        author_name: 'viewsesh-release[bot]',
        author_email: 'viewsesh-release[bot]@users.noreply.github.com',
        merge_app: true,
      },
    ],
  },
  null,
  2,
);

test('REQ-HRN-016 passes when no Markdown files changed', () => {
  const result = checkPrDocReviews({
    changedFiles: ['tools/md-lint/src/dupes.ts', 'package.json'],
    prBody: '## Summary\n\nCode only change.\n',
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.checkedFiles, []);
});

test('REQ-HRN-016 passes when changed Markdown files have full doc-reviewer.md pass or fixed verdict blocks', () => {
  const prBody = [
    '## Doc reviews',
    '',
    '```text',
    'VERDICT: pass',
    'FILE: AGENTS.md',
    'LINES: 141 -> 141',
    'CHANGES: none',
    'DUPLICATES ELSEWHERE: none',
    'NEEDS AUTHOR: none',
    '```',
    '',
    '```text',
    'VERDICT: fixed',
    'FILE: docs/guide.md',
    'LINES: 40 -> 38',
    'CHANGES: wrapped two lines',
    'DUPLICATES ELSEWHERE: none',
    'NEEDS AUTHOR: none',
    '```',
  ].join('\n');

  const result = checkPrDocReviews({
    changedFiles: ['AGENTS.md', 'docs/guide.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.equal(result.verdicts.get('AGENTS.md'), 'pass');
  assert.equal(result.verdicts.get('docs/guide.md'), 'fixed');
});

test('REQ-HRN-016 passes when changed Markdown files have one-line or table verdicts under ## Doc review', () => {
  const prBody = ['## Doc review', '', '- `docs/a.md`: pass', '- docs/b.md — fixed', '| `docs/c.md` | pass |'].join('\n');

  const result = checkPrDocReviews({
    changedFiles: ['docs/a.md', 'docs/b.md', 'docs/c.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
});

test('REQ-HRN-016 fails naming unlisted changed Markdown file and remediation action', () => {
  const prBody = [
    '## Doc review',
    '',
    '<!-- One line per changed non-generated .md file: its path and the verdict (pass, fixed or needs-author). -->',
    '',
    '- `docs/reviewed.md`: pass',
  ].join('\n');

  const result = checkPrDocReviews({
    changedFiles: ['docs/reviewed.md', 'docs/unreviewed.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, false);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0]!.file, 'docs/unreviewed.md');
  assert.match(result.findings[0]!.action, /doc-reviewer\.md/);
});

test('REQ-HRN-016 fails when a changed Markdown file has verdict needs-author', () => {
  const prBody = ['## Doc review', '', '```text', 'VERDICT: needs-author', 'FILE: docs/open.md', '```'].join('\n');
  const result = checkPrDocReviews({
    changedFiles: ['docs/open.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, false);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0]!.file, 'docs/open.md');
  assert.match(result.findings[0]!.reason, /needs-author/);
});

test('REQ-HRN-016 ignores unfilled HTML comments, nested comment markers, and incidental prose mentioning a path and the word pass', () => {
  const prBody = [
    '## Summary',
    '',
    'Updated `docs/prose.md` so all unit tests pass.',
    '',
    '## Doc review',
    '',
    '<!-- docs/secret.md: pass -->',
    '<!<!-- x -->-- docs/nested.md: pass -->',
    '',
  ].join('\n');
  const result = checkPrDocReviews({
    changedFiles: ['docs/secret.md', 'docs/nested.md', 'docs/prose.md'],
    prBody,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, false);
  assert.deepEqual(
    result.findings.map((f) => f.file),
    ['docs/nested.md', 'docs/prose.md', 'docs/secret.md'],
  );
});

test('REQ-HRN-016 exempts generated files (.claude/agents/*.md, .cursor/agents/*.md, .agents/**, REVIEW.md, docs/traceability.md) (D7141-081)', () => {
  const result = checkPrDocReviews({
    changedFiles: [
      '.claude/agents/doc-reviewer.md',
      '.claude/rules/harness.md',
      '.cursor/agents/code-reviewer.md',
      '.agents/agents/compliance-verifier.md',
      '.agents/rules/design-principles.md',
      '.agents/skills/verify/SKILL.md',
      'REVIEW.md',
      'docs/engineering/rule-checks.md',
      'docs/engineering/context-profiles.md',
      'docs/engineering/rfc-summary.md',
      'docs/traceability.md',
    ],
    prBody: '## Doc review\n\nNone.\n',
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.findings, []);
  assert.equal(result.exemptFiles.length, 11);
});

test('REQ-HRN-016 exempts CHANGELOG.md for release-tool PRs but fails on CHANGELOG.md in human or dependabot PRs and on other .md files in release-tool PRs (REQ-BLD-055)', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
  });

  const releasePass = checkPrDocReviews({
    root: dir,
    changedFiles: ['CHANGELOG.md'],
    prBody: 'chore(main): release 0.1.0\n',
    prAuthorLogin: 'viewsesh-release[bot]',
  });
  assert.equal(releasePass.ok, true);
  assert.deepEqual(releasePass.exemptFiles, ['CHANGELOG.md']);

  const humanFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['CHANGELOG.md'],
    prBody: 'Manual changelog edit.\n',
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(humanFail.ok, false);
  assert.equal(humanFail.findings[0]!.file, 'CHANGELOG.md');

  const dependabotFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['CHANGELOG.md'],
    prBody: 'Bump deps.\n',
    prAuthorLogin: 'dependabot[bot]',
  });
  assert.equal(dependabotFail.ok, false);
  assert.equal(dependabotFail.findings[0]!.file, 'CHANGELOG.md');

  const releaseExtraMdFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['CHANGELOG.md', 'README.md'],
    prBody: 'chore(main): release 0.1.0\n',
    prAuthorLogin: 'viewsesh-release[bot]',
  });
  assert.equal(releaseExtraMdFail.ok, false);
  assert.equal(releaseExtraMdFail.findings.length, 1);
  assert.equal(releaseExtraMdFail.findings[0]!.file, 'README.md');
});

test('REQ-HRN-016 CLI reads PR author from event JSON (not workflow actor), exits 0 when clean, 1 on missing verdict, 0 on --help', (t) => {
  const helpRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--help'], { encoding: 'utf8' });
  assert.equal(helpRun.status, 0, helpRun.stderr);
  assert.match(helpRun.stdout, /Usage:/i);

  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'release-event.json': JSON.stringify({
      pull_request: {
        user: { login: 'viewsesh-release[bot]' },
        body: 'Automated release PR.',
      },
    }),
    'human-event.json': JSON.stringify({
      pull_request: {
        user: { login: 'nobul-jose' },
        body: 'Human PR re-run by bot actor.',
      },
    }),
  });

  const releaseRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--event', path.join(dir, 'release-event.json'), '--files', 'CHANGELOG.md'], {
    encoding: 'utf8',
  });
  assert.equal(releaseRun.status, 0, `${releaseRun.stdout}\n${releaseRun.stderr}`);

  // Even if GITHUB_ACTOR is the release bot, PR author login governs (REQ-BLD-055).
  const humanRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--event', path.join(dir, 'human-event.json'), '--files', 'CHANGELOG.md'], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_ACTOR: 'viewsesh-release[bot]' },
  });
  assert.equal(humanRun.status, 1, `expected exit 1, got ${humanRun.status}\n${humanRun.stdout}\n${humanRun.stderr}`);
  assert.match(`${humanRun.stdout}${humanRun.stderr}`, /CHANGELOG\.md/);

  // Explicit missing --event file exits 2 (usage error).
  const missingEventRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--event', path.join(dir, 'missing.json'), '--files', 'README.md'], {
    encoding: 'utf8',
  });
  assert.equal(missingEventRun.status, 2, `expected exit 2, got ${missingEventRun.status}`);

  // Omitting all changed-file flags exits 2 (usage error).
  const noFilesRun = spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir], { encoding: 'utf8' });
  assert.equal(noFilesRun.status, 2, `expected exit 2, got ${noFilesRun.status}`);
});

test('REQ-HRN-016 fails loudly on malformed .github/bot-authors.json', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': '{ invalid json',
  });
  assert.throws(
    () =>
      checkPrDocReviews({
        root: dir,
        changedFiles: ['CHANGELOG.md'],
        prBody: '',
        prAuthorLogin: 'viewsesh-release[bot]',
      }),
    /invalid JSON/i,
  );
});

const VALID_COMPLIANCE_BLOCK = [
  '## Compliance review',
  '',
  '```text',
  'VERDICT: pass',
  'TARGET: PR #70 (rfcs/0015-agentic-development.md)',
  'AUTHORITIES: 6 of 6',
  'BLOCKING: none',
  'NON-BLOCKING: none',
  'EVIDENCE: read RFC-0015 and ran npm run check',
  '```',
].join('\n');

test('REQ-HRN-278 REQ-PRC-026 classifies compliance trigger paths across governance and harness globs', () => {
  const triggers = [
    'rfcs/0005-agent-harness.md',
    './rfcs/0015-agentic-development.md',
    'docs/decisions.md',
    'docs\\design-principles.md',
    'AGENTS.md',
    'packages/core/AGENTS.md',
    'CLAUDE.md',
    'tools/ci/CLAUDE.md',
    'agents/prompts/compliance-verifier.md',
    'agents/risk-tiers.json',
    '.claude/settings.json',
    '.cursor/cli.json',
    '.agents/hooks.json',
  ];
  for (const p of triggers) assert.equal(isComplianceTriggerPath(p), true, `expected trigger: ${p}`);

  const nonTriggers = ['README.md', 'CHANGELOG.md', 'docs/progress.md', 'docs/guide.md', 'tools/ci/src/pr-metadata.ts', 'my-agents/a.md', 'docs/myAGENTS.md'];
  for (const p of nonTriggers) assert.equal(isComplianceTriggerPath(p), false, `expected non-trigger: ${p}`);
});

test('REQ-HRN-278 REQ-PRC-026 parses compliance-verifier blocks and rejects comments, templates, and doc/code-reviewer substitutes', () => {
  const valid = parseComplianceVerdicts(VALID_COMPLIANCE_BLOCK);
  assert.equal(valid.length, 1);
  assert.equal(valid[0]!.verdict, 'pass');
  assert.equal(valid[0]!.authorities, '6 of 6');

  const spoofed = [
    '## Summary',
    '```text\nVERDICT: pass\nTARGET: PR #0\nAUTHORITIES: 6 of 6\n```',
    '## Compliance review',
    '<!-- VERDICT: pass\nTARGET: PR #1\nAUTHORITIES: 1 of 1 -->',
    '<!<!-- x -->-- VERDICT: pass\nTARGET: PR #2\nAUTHORITIES: 1 of 1 -->',
    '```text\nVERDICT: pass | fail | needs-author\nTARGET: <PR>\nAUTHORITIES: <n>\n```',
    '```text\nVERDICT: pass\nFILE: AGENTS.md\nLINES: 10 -> 10\n```',
    '```text\nVERDICT: pass\nCHANGE: PR #1\nTESTS: pass\n```',
    '```text\nVERDICT: pass\nFILE: AGENTS.md\nTARGET: PR #1\nAUTHORITIES: 1 of 1\n```',
  ].join('\n\n');
  assert.deepEqual(parseComplianceVerdicts(spoofed), []);

  const strayBlock = '## Summary\n\n```text\nVERDICT: pass\nTARGET: PR #70\nAUTHORITIES: 6 of 6\n```\n';
  assert.equal(checkPrComplianceReview({ changedFiles: ['rfcs/0015-agentic-development.md'], prBody: strayBlock, prAuthorLogin: 'nobul-jose' }).ok, false);

  const nonPassing = parseComplianceVerdicts(
    '## Compliance review\n\n```text\nVERDICT: fail\nTARGET: PR #1\nAUTHORITIES: 2 of 3\n```\n\n```text\nVERDICT: needs-author\nTARGET: PR #1\nAUTHORITIES: 2 of 3\n```',
  );
  assert.deepEqual(
    nonPassing.map((v) => v.verdict),
    ['fail', 'needs-author'],
  );
});

test('REQ-HRN-278 REQ-PRC-026 enforces passing compliance verdict on triggered paths and fails on missing or non-passing verdicts', () => {
  const skipped = checkPrComplianceReview({ changedFiles: ['README.md', 'tools/ci/src/foo.ts'], prBody: '', prAuthorLogin: 'nobul-jose' });
  assert.equal(skipped.ok, true);
  assert.equal(skipped.required, false);

  const missing = checkPrComplianceReview({ changedFiles: ['packages/core/AGENTS.md', 'rfcs/0015-agentic-development.md'], prBody: '' });
  assert.equal(missing.ok, false);
  assert.equal(missing.required, true);
  assert.deepEqual(missing.triggerFiles, ['packages/core/AGENTS.md', 'rfcs/0015-agentic-development.md']);
  assert.match(missing.findings[0]!.reason, /rfcs\/0015-agentic-development\.md/);
  assert.match(missing.findings[0]!.action, /compliance-verifier\.md/);

  const mixedBody = `${VALID_COMPLIANCE_BLOCK}\n\n\`\`\`text\nVERDICT: fail\nTARGET: PR #70\nAUTHORITIES: 5 of 6\n\`\`\``;
  const mixed = checkPrComplianceReview({ changedFiles: ['docs/decisions.md'], prBody: mixedBody, prAuthorLogin: 'nobul-jose' });
  assert.equal(mixed.ok, false);
  assert.match(mixed.findings[0]!.reason, /fail/);

  const docOnly = '## Doc review\n\n- `docs/decisions.md`: pass\n';
  const combinedFail = checkPrReviews({ changedFiles: ['docs/decisions.md'], prBody: docOnly, prAuthorLogin: 'nobul-jose' });
  assert.equal(combinedFail.ok, false);
  assert.match(formatPrReviewsReport(combinedFail), /REQ-HRN-278.*docs\/decisions\.md.*compliance-verifier\.md/);

  const combinedPass = checkPrReviews({ changedFiles: ['docs/decisions.md'], prBody: `${docOnly}\n${VALID_COMPLIANCE_BLOCK}`, prAuthorLogin: 'nobul-jose' });
  assert.equal(combinedPass.ok, true);
  assert.match(formatPrReviewsReport(combinedPass), /clean/i);
});

test('REQ-PRC-026 exempts allow-listed bots from compliance review and fails loudly on malformed bot-authors.json', (t) => {
  const dir = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE });
  for (const login of ['dependabot[bot]', 'viewsesh-release[bot]']) {
    const res = checkPrComplianceReview({ root: dir, changedFiles: ['.claude/settings.json', 'agents/risk-tiers.json'], prBody: '', prAuthorLogin: login });
    assert.equal(res.ok, true, login);
    assert.equal(res.exemptBot, true, login);
    assert.equal(res.required, false, login);
  }
  const human = checkPrComplianceReview({ root: dir, changedFiles: ['.claude/settings.json'], prBody: '', prAuthorLogin: 'nobul-jose' });
  assert.equal(human.ok, false);
  assert.equal(human.exemptBot, false);

  const badDir = makeTempTree(t, { '.github/bot-authors.json': '{ bad' });
  const badInput = { root: badDir, changedFiles: ['.claude/settings.json'], prBody: '', prAuthorLogin: 'dependabot[bot]' };
  assert.throws(() => checkPrComplianceReview(badInput), /invalid JSON/i);
});

// REQ-HRN-071 governs review of these reports. The cases exercise the delivery checks.
test('REQ-DLV-003 a hyphenated verdict token cannot supply a passing doc review', () => {
  const file = 'docs/a.md';
  const check = (entry: string) => checkPrReviews({ changedFiles: [file], prBody: `## Doc review\n${entry}` });
  for (const entry of [
    '- docs/a.md: pass (links checked)',
    '- docs/a.md: `fixed` - corrected links',
    '| docs/a.md | PASS | Links checked |',
    'FILE: docs/a.md\nVERDICT: fixed (links corrected)',
  ]) {
    assert.equal(check(entry).ok, true, entry);
  }
  const accepted = [];
  for (const token of ['pass-pending', 'fixed-partially', 'PASS-PENDING']) {
    for (const entry of [
      `- ${file}: ${token}`,
      `- ${file}: VERDICT: \`${token}\``,
      `| ${file} | ${token} |`,
      `FILE: ${file}\nVERDICT: ${token}`,
      `VERDICT: ${token}\nFILE: ${file}`,
    ]) {
      const result = check(entry);
      if (result.ok) {
        accepted.push(entry);
        continue;
      }
      const report = formatPrReviewsReport(result);
      assert.ok(report.includes(file), report);
      assert.match(report, /line\s+[23]\b/i);
      assert.match(report, /invalid|malformed|unrecognized|unknown/i);
      assert.match(report, /pass or fixed/i);
      assert.match(report, /doc-reviewer\.md/);
      assert.ok(!report.includes(token), 'diagnostics must omit the rejected text');
    }
  }
  assert.deepEqual(accepted, [], 'verdict prefixes accepted as complete tokens');
});

test('REQ-DLV-003 the latest doc verdict wins across bullets, tables and FILE blocks', () => {
  const file = 'docs/a.md';
  const forms = [
    (v: string) => `## Doc review\n- ${file}: ${v}`,
    (v: string) => `## Doc review\n| ${file} | ${v} |`,
    (v: string) => `FILE: ${file}\nVERDICT: ${v}`,
    (v: string) => `VERDICT: ${v}\nFILE: ${file}`,
  ];
  const wrong = [];
  for (const first of forms) {
    for (const last of forms) {
      for (const [before, after] of [
        ['pass', 'needs-author'],
        ['needs-author', 'fixed'],
      ] as const) {
        const prBody = `${first(before)}\n\n${last(after)}`;
        const result = checkPrReviews({ changedFiles: [file], prBody });
        if (result.ok !== (after !== 'needs-author') || result.doc?.verdicts.get(file) !== after) wrong.push(prBody);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test('REQ-DLV-003 malformed and incomplete doc blocks report their line and remedy alongside a valid entry', () => {
  const check = (block: string) => checkPrReviews({ changedFiles: ['docs/a.md'], prBody: `## Doc review\n- docs/a.md: pass\n\n${block}` });
  const pair = (gap: string) => `FILE: docs/a.md\n${gap}VERDICT: needs-author`;
  assert.equal(check(pair('note\n'.repeat(5))).ok, false, 'a verdict six lines later counts');
  for (const gap of ['\n', '```\n', 'note\n'.repeat(6)]) {
    assert.equal(check(pair(gap)).ok, true, 'a blank line, fence or excessive gap breaks the pair');
  }
  for (const block of [
    'FILE: docs/a.md\nVERDICT: synthetic-private-note',
    'VERDICT: synthetic-private-note\nFILE: docs/a.md',
    'FILE: docs/a.md',
    'VERDICT: needs-author',
    'FILE:\nVERDICT: pass',
    'FILE: docs/a.md\nVERDICT:',
  ]) {
    const result = check(block);
    assert.equal(result.ok, true, 'a rejected pair leaves the valid entry in force');
    const report = formatPrReviewsReport(result);
    assert.doesNotMatch(report, /synthetic-private-note/);
    assert.match(report, /line\s+[45]\b/i);
    assert.match(report, /missing|invalid|malformed|incomplete|unpaired|expected|without|unknown/i);
    assert.match(report, /FILE/i);
    assert.match(report, /VERDICT/i);
    assert.match(report, /use|write|add|supply|provide|record|include/i);
  }
});

test('REQ-DLV-004 REQ-HRN-278 REQ-PRC-026 conflicting verdicts in one block cannot hide a non-passing review', () => {
  const file = 'agents/risk-tiers.json';
  const details = 'TARGET: branch\nAUTHORITIES: RFC-0016';
  const pass = `VERDICT: pass\n${details}`;
  const check = (block: string) => checkPrReviews({ changedFiles: [file], prBody: `## Compliance review\n${block}` });
  assert.equal(check(`${pass}\n\n${pass}`).ok, true);
  for (const verdict of ['fail', 'needs-author']) {
    for (const lines of [`VERDICT: ${verdict}\nVERDICT: pass`, `VERDICT: pass\nVERDICT: ${verdict}`]) {
      for (const rest of ['', `\n\n${pass}`]) {
        const result = check(`${lines}\n${details}${rest}`);
        assert.equal(result.ok, false, lines);
        const report = formatPrReviewsReport(result);
        assert.ok(report.includes(file), report);
        assert.ok(report.includes(verdict), report);
        assert.match(report, /compliance-verifier\.md/);
      }
    }
  }
});

test('REQ-DLV-003 review reports each unparsed entry and requires a positive verdict per file', (t) => {
  const root = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE });
  const files = ['docs/a.md', 'docs/b.md'];
  const check = (entry: string) => checkPrReviews({ root, changedFiles: files, prBody: `## Doc review\n- docs/a.md: pass\n${entry}` });
  for (const verdict of ['pass', 'fixed']) {
    for (const marker of ['', '- ', '* ', '+ ', '1. ', '2) ']) {
      for (const separator of [':', '-', '->', '(', '\u2013', '\u2014']) {
        const line = `${marker}\`docs/b.md\` ${separator} VERDICT: \`${verdict}\``;
        assert.equal(check(line).ok, true, line);
      }
    }
    assert.equal(check(`| docs/b.md | ${verdict} |`).ok, true);
    assert.equal(check(`## Other\nFILE: docs/b.md\nVERDICT: ${verdict}`).ok, true);
    assert.equal(check(`## Other\nVERDICT: ${verdict}\nFILE: docs/b.md`).ok, true);
  }
  for (const invalid of ['', '- docs/b.md: needs-author', '- docs/b!.md: fixed']) {
    const result = check(invalid);
    assert.equal(result.ok, false, invalid);
    assert.deepEqual(
      result.doc?.findings.map((f) => f.file),
      ['docs/b.md'],
    );
    assert.match(formatPrReviewsReport(result), /doc-reviewer\.md/);
  }
  const exempt = checkPrReviews({ root, changedFiles: ['docs/traceability.md', 'CHANGELOG.md'], prBody: '', prAuthorLogin: 'viewsesh-release[bot]' });
  assert.equal(exempt.ok, true);
  const report = formatPrReviewsReport(check('- docs/b.md: synthetic-private-note\n- docs/b!.md: fixed'));
  assert.doesNotMatch(report, /synthetic-private-note/);
  assert.match(report, /line\s+3\b/i);
  assert.match(report, /line\s+4\b/i);
  assert.match(report, /ignored|unparsed|invalid|malformed|unrecognized/i);
  assert.match(report, /pass or fixed/i);
});

test('REQ-DLV-004 compliance reports each rejected block without quoting the raw PR text', () => {
  const changedFiles = ['rfcs/0015-agentic-development.md', 'agents/risk-tiers.json'];
  const check = (prBody: string) => checkPrReviews({ changedFiles, prBody, mode: 'compliance-only' });
  assert.equal(check(VALID_COMPLIANCE_BLOCK).ok, true);
  for (const verdict of ['fail', 'needs-author']) {
    const result = check(`${VALID_COMPLIANCE_BLOCK}\n\nVERDICT: ${verdict}\nTARGET: PR\nAUTHORITIES: RFC-0016`);
    assert.equal(result.ok, false, verdict);
    assert.ok(formatPrReviewsReport(result).includes(verdict));
  }
  const blocks = [
    'VERDICT: pass (round 2)\nTARGET: PR\nAUTHORITIES: RFC-0016',
    'VERDICT: pass\nAUTHORITIES: RFC-0016',
    'VERDICT: pass\nTARGET: PR',
    'VERDICT: pass\nTARGET: PR\nAUTHORITIES: RFC-0016\nFILE: synthetic-private-note',
    'VERDICT: pass\nTARGET: PR\nAUTHORITIES: RFC-0016\nCHANGE: synthetic-private-note',
  ];
  for (const block of [...blocks, 'VERDICT: pass\n\nTARGET: PR\nAUTHORITIES: RFC-0016']) {
    const result = check(`## Compliance review\n${block}`);
    assert.equal(result.ok, false, block);
    const report = formatPrReviewsReport(result);
    for (const file of changedFiles) assert.ok(report.includes(file), report);
    assert.match(report, /compliance-verifier\.md/);
  }
  const report = formatPrReviewsReport(check(`## Compliance review\n${blocks.join('\n\n')}`));
  assert.doesNotMatch(report, /synthetic-private-note/);
  for (const [i, reason] of ['VERDICT', 'TARGET', 'AUTHORITIES', 'FILE', 'CHANGE'].entries()) {
    const marker = new RegExp(`(?:block\\s+${i + 1}\\b|line\\s+${[2, 6, 9, 12, 17][i]}\\b)`, 'i');
    assert.ok(
      report.split('\n').some((line) => marker.test(line) && line.includes(reason)),
      report,
    );
  }
  assert.match(report, /VERDICT: pass/);
});

function reviewCli(dir: string, parent: NodeJS.ProcessEnv) {
  const local = { ...parent };
  delete local.GITHUB_EVENT_PATH;
  return (args: string[], env = local) => spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, ...args], { encoding: 'utf8', env });
}

test('REQ-BLD-055 REQ-HRN-278 REQ-PRC-026 local review fixtures are independent of the parent PR author', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'body.md': '## Summary\nSynthetic local review.\n',
    'bot.json': JSON.stringify({ pull_request: { user: { login: 'dependabot[bot]' } } }),
    'human.json': JSON.stringify({ pull_request: { user: { login: 'synthetic-human' } } }),
  });
  for (const event of ['human.json', 'bot.json']) {
    const parent = { ...process.env, GITHUB_EVENT_PATH: path.join(dir, event) };
    const runCli = reviewCli(dir, parent);
    const files = ['--files', 'agents/risk-tiers.json'];
    const local = runCli(['--body-file', path.join(dir, 'body.md'), ...files]);
    assert.equal(local.status, 1, `local body under ${event}: ${local.stdout}${local.stderr}`);
    assert.match(local.stderr, /compliance-verifier\.md/);
    assert.equal(runCli(['--event', path.join(dir, 'bot.json'), ...files]).status, 0);
    assert.equal(runCli(['--event', path.join(dir, 'human.json'), ...files]).status, 1);
    assert.equal(parent.GITHUB_EVENT_PATH, path.join(dir, event));
  }
});

test('REQ-HRN-278 REQ-PRC-026 CLI runs doc and compliance checks by default, supports mode flags, and honors PR author over GITHUB_ACTOR', (t) => {
  const report15 = 'docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.0-2026-12-30-16-00.md';
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'docs/engineering/reviews/RRR-TEMPLATE.md': REAL_RRR_TEMPLATE,
    [report15]: buildFixtureReviewReport('0015', 'agentic-development'),
    'doc-only.md': '## Doc review\n\n- `rfcs/0015-agentic-development.md`: pass\n',
    'both-pass.md': `## Doc review\n\n- \`rfcs/0015-agentic-development.md\`: pass\n\n${VALID_COMPLIANCE_BLOCK}\n\n${buildRfcReviewBlock({ TARGET: 'rfcs/0015-agentic-development.md', REPORT: report15 })}\n`,
    'comp-only.md': `${VALID_COMPLIANCE_BLOCK}\n`,
    'bot-event.json': JSON.stringify({ pull_request: { user: { login: 'dependabot[bot]' }, body: 'Bump deps.' } }),
    'human-event.json': JSON.stringify({ pull_request: { user: { login: 'nobul-jose' }, body: 'Update settings.' } }),
  });
  const runCli = reviewCli(dir, process.env);

  const missingComp = runCli(['--body-file', path.join(dir, 'doc-only.md'), '--files', 'rfcs/0015-agentic-development.md']);
  assert.equal(missingComp.status, 1);
  assert.match(missingComp.stderr, /rfcs\/0015-agentic-development\.md/);
  assert.match(missingComp.stderr, /compliance-verifier\.md/);

  assert.equal(runCli(['--body-file', path.join(dir, 'both-pass.md'), '--files', 'rfcs/0015-agentic-development.md']).status, 0);
  assert.equal(runCli(['--body-file', path.join(dir, 'doc-only.md'), '--files', '.claude/settings.json']).status, 1);
  assert.equal(runCli(['--doc-only', '--body-file', path.join(dir, 'doc-only.md'), '--files', '.claude/settings.json']).status, 0);
  assert.equal(runCli(['--compliance-only', '--body-file', path.join(dir, 'comp-only.md'), '--files', 'rfcs/0015-agentic-development.md']).status, 0);
  assert.equal(runCli(['--doc-only', '--compliance-only', '--files', 'README.md']).status, 2);

  assert.equal(runCli(['--event', path.join(dir, 'bot-event.json'), '--files', '.claude/settings.json']).status, 0);
  const actorSpoof = runCli(['--event', path.join(dir, 'human-event.json'), '--files', '.claude/settings.json'], {
    ...process.env,
    GITHUB_ACTOR: 'dependabot[bot]',
  });
  assert.equal(actorSpoof.status, 1);
});

const BOT_AUTHORS_WITH_VIEWSESH_BOT = JSON.stringify(
  {
    version: 1,
    bots: [
      {
        role: 'dependabot',
        login: 'dependabot[bot]',
        author_name: 'dependabot[bot]',
        author_email: '49699333+dependabot[bot]@users.noreply.github.com',
      },
      {
        role: 'release',
        login: 'viewsesh-bot[bot]',
        author_name: 'viewsesh-bot[bot]',
        author_email: '368325104+viewsesh-bot[bot]@users.noreply.github.com',
        merge_app: true,
      },
    ],
  },
  null,
  2,
);

test('REQ-HRN-016 REQ-BLD-055 exempts viewsesh-bot[bot] mechanical progress-rotation PRs touching only docs/progress.md and docs/progress-history/*.md', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_VIEWSESH_BOT,
  });

  const botRotationPass = checkPrDocReviews({
    root: dir,
    changedFiles: ['docs/progress.md', 'docs/progress-history/2026-12.md'],
    prBody: '## Summary\n\nAutomated progress archive rotation.\n',
    prAuthorLogin: 'viewsesh-bot[bot]',
  });
  assert.equal(botRotationPass.ok, true);
  assert.deepEqual(botRotationPass.findings, []);
  assert.deepEqual(botRotationPass.exemptFiles, ['docs/progress-history/2026-12.md', 'docs/progress.md']);

  // Touching any extra non-progress file cancels the mechanical progress-rotation exemption.
  const botExtraFileFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['docs/progress.md', 'README.md'],
    prBody: '## Summary\n\nAutomated progress archive rotation plus extra doc.\n',
    prAuthorLogin: 'viewsesh-bot[bot]',
  });
  assert.equal(botExtraFileFail.ok, false);
  assert.deepEqual(
    botExtraFileFail.findings.map((f) => f.file),
    ['README.md', 'docs/progress.md'],
  );

  // Non-bot authors are never exempt from doc review on progress rotation files.
  const humanFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['docs/progress.md', 'docs/progress-history/2026-12.md'],
    prBody: '## Summary\n\nManual progress archive rotation.\n',
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(humanFail.ok, false);
  assert.deepEqual(
    humanFail.findings.map((f) => f.file),
    ['docs/progress-history/2026-12.md', 'docs/progress.md'],
  );

  // Dependabot is not a release-tool bot and is also not exempt.
  const dependabotFail = checkPrDocReviews({
    root: dir,
    changedFiles: ['docs/progress.md', 'docs/progress-history/2026-12.md'],
    prBody: '## Summary\n\nDependabot PR.\n',
    prAuthorLogin: 'dependabot[bot]',
  });
  assert.equal(dependabotFail.ok, false);
  assert.deepEqual(
    dependabotFail.findings.map((f) => f.file),
    ['docs/progress-history/2026-12.md', 'docs/progress.md'],
  );
});

// REQ-GOV-025 & REQ-HRN-180: CI-checked ## RFC review gate with git-diff-verified mechanical exemptions (D8326-016).

const VALID_RFC_REVIEW_FIELDS: readonly [string, string][] = [
  ['VERDICT', 'pass'],
  ['TARGET', 'rfcs/0000-rfc-process.md'],
  ['ROUND', '2'],
  ['PASSES', '0, 1, 2, 3, 4'],
  ['SUBAGENTS', '5 dispatched, 5 completed'],
  ['OBJECTIONS', '0'],
  ['CORRECTIONS', '0'],
  ['RISKS', '1 (1 resolved, 0 unresolved)'],
  ['RECOMMENDATIONS', '2 (2 resolved, 0 unresolved)'],
  ['UNRESOLVED-FEEDBACK', '0'],
  ['DISPOSITION-LEDGER', 'complete'],
  ['BLOCKING', 'none'],
  ['EVIDENCE', 'verified all fixes on disk at HEAD'],
  ['REPORT', 'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.0-2026-12-30-16-00.md'],
];

// A cited report carries the ROUND: and tallies of the pull request block that cites it (REQ-GOV-033): round 2 with a
// complete ledger by default, matching VALID_RFC_REVIEW_FIELDS, or round 1 with no ledger.
function buildFixtureReviewReport(rfc: string, slug: string, opts: { round?: '1' | '2'; timestamp?: string } = {}): string {
  const round = opts.round ?? '2';
  const reportRel = `docs/engineering/reviews/rfcs/${rfc}-${slug}-review-v1.0-${opts.timestamp ?? '2026-12-30-16-00'}.md`;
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
    `ROUND: ${round}`,
    'PASSES: 0, 1, 2, 3, 4',
    'SUBAGENTS: 5 dispatched, 5 completed',
    'OBJECTIONS: 0',
    'CORRECTIONS: 0',
    'RISKS: 1 (1 resolved, 0 unresolved)',
    'RECOMMENDATIONS: 2 (2 resolved, 0 unresolved)',
    'UNRESOLVED-FEEDBACK: 0',
    `DISPOSITION-LEDGER: ${round === '1' ? 'none' : 'complete'}`,
    'BLOCKING: none',
    `EVIDENCE: rfcs/${rfc}-${slug}.md`,
    `REPORT: ${reportRel}`,
    '```',
    '',
    `## REV-${rfc}-02: Subagent dispatch and consolidation`,
    '',
    'Completed.',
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
    'Verified.',
    '',
  ].join('\n');
}

function buildRfcReviewBlock(overrides: Record<string, string | undefined> = {}): string {
  const lines = ['## RFC review', '', '```text'];
  for (const [key, defaultValue] of VALID_RFC_REVIEW_FIELDS) {
    const val = Object.hasOwn(overrides, key) ? overrides[key] : defaultValue;
    if (val !== undefined) lines.push(`${key}: ${val}`);
  }
  lines.push('```');
  return lines.join('\n');
}

function docAndComplianceBody(file: string): string {
  return ['## Doc review', '', `- \`${file}\`: pass`, '', VALID_COMPLIANCE_BLOCK].join('\n');
}

test('REQ-GOV-025 REQ-HRN-180 checkPrReviews enforces ## RFC review on non-bot PRs touching rfcs/NNNN-*.md and exempts non-RFC markdown and allow-listed bots', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'docs/engineering/reviews/RRR-TEMPLATE.md': REAL_RRR_TEMPLATE,
    'docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.0-2026-12-30-16-00.md': buildFixtureReviewReport('0000', 'rfc-process'),
  });
  const rfcFile = 'rfcs/0000-rfc-process.md';

  // Missing ## RFC review fails naming the RFC and rfc-reviewer remediation.
  const missing = checkPrReviews({
    root: dir,
    changedFiles: [rfcFile],
    prBody: docAndComplianceBody(rfcFile),
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(missing.ok, false, 'PR touching rfcs/NNNN-*.md without ## RFC review must fail');
  const missingReport = formatPrReviewsReport(missing);
  assert.ok(missingReport.includes(rfcFile), `report names ${rfcFile}; got:\n${missingReport}`);
  assert.match(missingReport, /rfc-reviewer/i, `report directs running rfc-reviewer; got:\n${missingReport}`);

  // Near-match heading reports line number and exact heading ## RFC review without echoing raw PR text (REQ-HRN-180, REQ-HRN-071).
  const nearMatch = checkPrReviews({
    root: dir,
    changedFiles: [rfcFile],
    prBody: `${docAndComplianceBody(rfcFile)}\n\n### RFC Review (synthetic-private-heading-sentinel)\n\nVERDICT: pass\n`,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(nearMatch.ok, false, 'near-match heading ### RFC Review must fail');
  const nearReport = formatPrReviewsReport(nearMatch);
  assert.match(nearReport, /line\s+\d+/i, `report cites near-match line number; got:\n${nearReport}`);
  assert.match(nearReport, /## RFC review/, `report cites exact heading ## RFC review; got:\n${nearReport}`);
  assert.doesNotMatch(nearReport, /### RFC Review/, `report must not echo raw near-match heading text; got:\n${nearReport}`);
  assert.doesNotMatch(nearReport, /synthetic-private-heading-sentinel/, `report must not echo raw PR sentinel; got:\n${nearReport}`);

  // Valid passing ## RFC review passes.
  const passing = checkPrReviews({
    root: dir,
    changedFiles: [rfcFile],
    prBody: `${docAndComplianceBody(rfcFile)}\n\n${buildRfcReviewBlock()}`,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(passing.ok, true, `valid ## RFC review must pass; got:\n${formatPrReviewsReport(passing)}`);

  // Non-numbered files under rfcs/ (README.md, TEMPLATE.md) do not require ## RFC review.
  for (const nonNumbered of ['rfcs/README.md', 'rfcs/TEMPLATE.md']) {
    const res = checkPrReviews({
      root: dir,
      changedFiles: [nonNumbered],
      prBody: docAndComplianceBody(nonNumbered),
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(res.ok, true, `${nonNumbered} must not require ## RFC review; got:\n${formatPrReviewsReport(res)}`);
  }

  // REQ-GOV-063(a): bot exemption is revoked on governance paths including numbered RFCs.
  for (const botLogin of ['dependabot[bot]', 'viewsesh-release[bot]']) {
    const botRes = checkPrReviews({
      root: dir,
      changedFiles: [rfcFile],
      prBody: `## Doc review\n\n- \`${rfcFile}\`: pass\n`,
      prAuthorLogin: botLogin,
    });
    assert.equal(botRes.ok, false, `${botLogin} must NOT be exempt from ## RFC review on governance path; got:\n${formatPrReviewsReport(botRes)}`);
    assert.equal(botRes.rfc?.exemptBot, false, `${botLogin} rfc.exemptBot must be false on ${rfcFile}`);
    assert.equal(botRes.compliance?.exemptBot, false, `${botLogin} compliance.exemptBot must be false on ${rfcFile}`);
  }
});

test('REQ-GOV-025 REQ-HRN-180 checkPrReviews rejects non-passing, nonzero-blocking, incomplete or spoofed ## RFC review blocks without quoting raw PR text', (t) => {
  const rfcFile = 'rfcs/0005-agent-harness.md';
  const report05 = 'docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.0-2026-12-30-16-00.md';
  const report05Round1 = 'docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.0-2026-12-30-16-05.md';
  const dir = makeTempTree(t, {
    'docs/engineering/reviews/RRR-TEMPLATE.md': REAL_RRR_TEMPLATE,
    [report05]: buildFixtureReviewReport('0005', 'agent-harness'),
    [report05Round1]: buildFixtureReviewReport('0005', 'agent-harness', { round: '1', timestamp: '2026-12-30-16-05' }),
  });
  const base = docAndComplianceBody(rfcFile);
  const check = (rfcSection: string) =>
    checkPrReviews({
      root: dir,
      changedFiles: [rfcFile],
      prBody: `${base}\n\n${rfcSection}`,
      prAuthorLogin: 'nobul-jose',
    });

  // Non-passing verdicts fail.
  for (const verdict of ['fail', 'needs-author']) {
    const res = check(buildRfcReviewBlock({ VERDICT: verdict }));
    assert.equal(res.ok, false, `VERDICT: ${verdict} must fail`);
    const report = formatPrReviewsReport(res);
    assert.ok(report.includes(verdict), `report names ${verdict}; got:\n${report}`);
    assert.match(report, /rfc-reviewer/i);
  }

  // Non-zero OBJECTIONS, CORRECTIONS, UNRESOLVED-FEEDBACK or non-none BLOCKING fail even with VERDICT: pass.
  const badCounts: readonly [string, string][] = [
    ['OBJECTIONS', '1'],
    ['CORRECTIONS', '2'],
    ['UNRESOLVED-FEEDBACK', '1'],
    ['BLOCKING', 'R1-OBJ-01'],
  ];
  for (const [field, value] of badCounts) {
    const res = check(buildRfcReviewBlock({ [field]: value }));
    assert.equal(res.ok, false, `${field}: ${value} must fail`);
    const report = formatPrReviewsReport(res);
    assert.ok(report.includes(field), `report names ${field}; got:\n${report}`);
  }

  // Missing any required field fails naming that field.
  for (const [field] of VALID_RFC_REVIEW_FIELDS) {
    const res = check(buildRfcReviewBlock({ [field]: undefined }));
    assert.equal(res.ok, false, `missing ${field} must fail`);
    const report = formatPrReviewsReport(res);
    assert.ok(report.includes(field), `report names missing field ${field}; got:\n${report}`);
  }

  // Commented-out or stray block under ## Summary cannot satisfy the gate.
  const commented = check(`## RFC review\n\n<!--\n${buildRfcReviewBlock().replace('## RFC review\n\n', '')}\n-->`);
  assert.equal(commented.ok, false, 'commented-out ## RFC review block must fail');

  const stray = checkPrReviews({
    changedFiles: [rfcFile],
    prBody: `## Summary\n\n${buildRfcReviewBlock().replace('## RFC review\n\n', '')}\n\n${base}`,
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(stray.ok, false, 'stray RFC review block under ## Summary must fail');

  // REQ-HRN-071: malformed block diagnostics omit raw PR text while naming line/field and remediation.
  const malformed = check(buildRfcReviewBlock({ VERDICT: 'synthetic-private-rfc-note' }));
  assert.equal(malformed.ok, false, 'invalid VERDICT value must fail');
  const malformedReport = formatPrReviewsReport(malformed);
  assert.doesNotMatch(malformedReport, /synthetic-private-rfc-note/, 'diagnostics must omit raw PR text (REQ-HRN-071)');
  assert.match(malformedReport, /VERDICT/i, `report names VERDICT; got:\n${malformedReport}`);
  assert.match(malformedReport, /rfc-reviewer/i, `report states remediation; got:\n${malformedReport}`);

  // Strict RFC review contract grammars and cross-field invariants (RFC-0000 REQ-GOV-025).
  assert.equal(
    check(buildRfcReviewBlock({ ROUND: '1', 'DISPOSITION-LEDGER': 'none', REPORT: report05Round1 })).ok,
    true,
    'Round 1 with DISPOSITION-LEDGER: none must pass',
  );
  assert.equal(check(buildRfcReviewBlock({ SUBAGENTS: 'sequential-fallback', REPORT: report05 })).ok, true, 'SUBAGENTS: sequential-fallback must pass');

  const strictBadCases: readonly [string, Record<string, string>, string][] = [
    ['DISPOSITION-LEDGER: incomplete on pass', { 'DISPOSITION-LEDGER': 'incomplete' }, 'DISPOSITION-LEDGER'],
    ['Round 1 with DISPOSITION-LEDGER: complete', { ROUND: '1', 'DISPOSITION-LEDGER': 'complete' }, 'DISPOSITION-LEDGER'],
    ['Round 2 with DISPOSITION-LEDGER: none', { ROUND: '2', 'DISPOSITION-LEDGER': 'none' }, 'DISPOSITION-LEDGER'],
    ['PASSES: 0 on pass', { PASSES: '0' }, 'PASSES'],
    ['SUBAGENTS: 5 dispatched, 0 completed on pass', { SUBAGENTS: '5 dispatched, 0 completed' }, 'SUBAGENTS'],
    ['UNRESOLVED-FEEDBACK mismatch with RISKS unresolved', { RISKS: '1 (0 resolved, 1 unresolved)', 'UNRESOLVED-FEEDBACK': '0' }, 'UNRESOLVED-FEEDBACK'],
    ['RISKS tally arithmetic mismatch', { RISKS: '2 (1 resolved, 0 unresolved)' }, 'RISKS'],
    ['RECOMMENDATIONS tally arithmetic mismatch', { RECOMMENDATIONS: '3 (1 resolved, 1 unresolved)' }, 'RECOMMENDATIONS'],
    ['TARGET placeholder', { TARGET: 'TBD' }, 'TARGET'],
    ['EVIDENCE placeholder', { EVIDENCE: '<commit-sha>' }, 'EVIDENCE'],
  ];
  for (const [label, overrides, expectedField] of strictBadCases) {
    const res = check(buildRfcReviewBlock(overrides));
    assert.equal(res.ok, false, `${label} must fail`);
    const report = formatPrReviewsReport(res);
    assert.ok(report.includes(expectedField), `${label}: report names ${expectedField}; got:\n${report}`);
  }

  // Fail closed on EXEMPT: mechanical when git diff (--range) was not verified.
  const uncheckedExempt = check('## RFC review\n\nEXEMPT: mechanical \u2014 fix typo in prose\n');
  assert.equal(uncheckedExempt.ok, false, 'EXEMPT: mechanical without rfcDiffChecked must fail closed');
  assert.match(formatPrReviewsReport(uncheckedExempt), /--range/, 'unchecked mechanical exemption directs --range verification');
});

test('REQ-GOV-025 REQ-HRN-180 checkPrReviews rejects short, placeholder or missing reasons in EXEMPT: mechanical', () => {
  const rfcFile = 'rfcs/0005-agent-harness.md';
  const base = docAndComplianceBody(rfcFile);
  for (const exemptLine of [
    'EXEMPT: mechanical',
    'EXEMPT: mechanical — fix',
    'EXEMPT: mechanical — tbd',
    'EXEMPT: mechanical — none',
    'EXEMPT: mechanical — n/a',
    'EXEMPT: mechanical — -----',
  ]) {
    const res = checkPrReviews({
      changedFiles: [rfcFile],
      prBody: `${base}\n\n## RFC review\n\n${exemptLine}\n`,
      prAuthorLogin: 'nobul-jose',
    });
    assert.equal(res.ok, false, `invalid exemption "${exemptLine}" must fail`);
    const report = formatPrReviewsReport(res);
    assert.match(report, /rfc-reviewer|mechanical|reason/i, `report states defect and remediation; got:\n${report}`);
  }
});

test('REQ-GOV-025 REQ-HRN-180 environment: CLI --range enforces ## RFC review and verifies mechanical exemptions against git diff', (t) => {
  const report01 = 'docs/engineering/reviews/rfcs/0001-sample-review-v1.0-2026-12-30-16-00.md';
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'docs/engineering/reviews/RRR-TEMPLATE.md': REAL_RRR_TEMPLATE,
    'rfcs/0001-sample.md': [
      '# RFC-0001: Sample specification',
      '',
      '- Status: Proposed',
      '- Created: 2026-12-22',
      '',
      '## Summary',
      '',
      'Initial summary prose.',
      '',
      '## Motivation',
      '',
      'Initial motivation prose with a minor typoo.',
      '',
      '## Requirements',
      '',
      '| ID | Requirement (EARS) |',
      '| --- | --- |',
      '| REQ-TST-001 | The tool shall verify input. [example] |',
      '',
    ].join('\n'),
  });

  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete cleanEnv.GITHUB_EVENT_PATH;
  const git = (args: string[]): string => {
    const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: cleanEnv });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };

  git(['init', '-q']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'test@example.com']);
  git(['add', '.']);
  git(['commit', '-q', '-m', 'chore: base commit']);
  const baseSha = git(['rev-parse', 'HEAD']);

  const runCli = (range: string, bodyContent: string) => {
    const bodyPath = path.join(dir, 'pr-body.md');
    fs.writeFileSync(bodyPath, bodyContent, 'utf8');
    return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose'], {
      encoding: 'utf8',
      env: cleanEnv,
    });
  };

  const mechanicalBody = (file: string, reason: string): string => `${docAndComplianceBody(file)}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 ${reason}\n`;

  // 1. Purely mechanical prose edit inside non-normative ## Motivation on existing RFC passes with EXEMPT: mechanical (REQ-GOV-063(c)).
  git(['checkout', '-q', '-b', 'case-mechanical', baseSha]);
  fs.writeFileSync(
    path.join(dir, 'rfcs/0001-sample.md'),
    fs.readFileSync(path.join(dir, 'rfcs/0001-sample.md'), 'utf8').replace('minor typoo.', 'minor typo.'),
    'utf8',
  );
  git(['add', 'rfcs/0001-sample.md']);
  git(['commit', '-q', '-m', 'docs: fix typo']);
  const mechSha = git(['rev-parse', 'HEAD']);
  const mechPass = runCli(`${baseSha}..${mechSha}`, mechanicalBody('rfcs/0001-sample.md', 'fix typo in motivation prose'));
  assert.equal(mechPass.status, 0, `purely mechanical edit must pass; stderr:\n${mechPass.stderr}`);

  // 2. Adding a NEW RFC rejects EXEMPT: mechanical.
  git(['checkout', '-q', '-b', 'case-new-rfc', baseSha]);
  fs.writeFileSync(path.join(dir, 'rfcs/0002-new.md'), '# RFC-0002: New RFC\n\n- Status: Proposed\n', 'utf8');
  git(['add', 'rfcs/0002-new.md']);
  git(['commit', '-q', '-m', 'docs: add RFC-0002']);
  const newSha = git(['rev-parse', 'HEAD']);
  const newFail = runCli(`${baseSha}..${newSha}`, mechanicalBody('rfcs/0002-new.md', 'add new rfc file'));
  assert.equal(newFail.status, 1, `new RFC with mechanical exemption must exit 1; stdout:\n${newFail.stdout}`);
  assert.ok(newFail.stderr.includes('rfcs/0002-new.md'), `stderr names new RFC; got:\n${newFail.stderr}`);
  assert.match(newFail.stderr, /rfc-reviewer/i, `stderr names remediation; got:\n${newFail.stderr}`);

  // 3. Deleting an existing RFC rejects EXEMPT: mechanical.
  git(['checkout', '-q', '-b', 'case-delete-rfc', baseSha]);
  git(['rm', '-q', 'rfcs/0001-sample.md']);
  git(['commit', '-q', '-m', 'docs: remove RFC-0001']);
  const delSha = git(['rev-parse', 'HEAD']);
  const delFail = runCli(`${baseSha}..${delSha}`, `${VALID_COMPLIANCE_BLOCK}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 remove obsolete rfc\n`);
  assert.equal(delFail.status, 1, `deleted RFC with mechanical exemption must exit 1; stdout:\n${delFail.stdout}`);
  assert.ok(delFail.stderr.includes('rfcs/0001-sample.md'), `stderr names deleted RFC; got:\n${delFail.stderr}`);

  // 4. Promoting - Status: on existing RFC rejects EXEMPT: mechanical.
  git(['checkout', '-q', '-b', 'case-status-change', baseSha]);
  fs.writeFileSync(
    path.join(dir, 'rfcs/0001-sample.md'),
    fs.readFileSync(path.join(dir, 'rfcs/0001-sample.md'), 'utf8').replace('- Status: Proposed', '- Status: Accepted (2026-12-22)'),
    'utf8',
  );
  git(['add', 'rfcs/0001-sample.md']);
  git(['commit', '-q', '-m', 'docs: accept RFC-0001']);
  const statusSha = git(['rev-parse', 'HEAD']);
  const statusFail = runCli(`${baseSha}..${statusSha}`, mechanicalBody('rfcs/0001-sample.md', 'update status header'));
  assert.equal(statusFail.status, 1, `- Status: change with mechanical exemption must exit 1; stdout:\n${statusFail.stdout}`);
  assert.ok(statusFail.stderr.includes('rfcs/0001-sample.md'), `stderr names status-edited RFC; got:\n${statusFail.stderr}`);

  // 5. Editing a | REQ-* | row rejects EXEMPT: mechanical, and passes with a full passing ## RFC review block. The
  // amended RFC gains the YAML frontmatter whose version the cited report binds to (REQ-GOV-033).
  git(['checkout', '-q', '-b', 'case-req-edit', baseSha]);
  const reqEditFrontmatter = [
    '---',
    'rfc: "0001"',
    'status: Proposed',
    'created: "2026-12-22"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    'description: "Synthetic fixture RFC for the RFC review gate tests."',
    'authors:',
    '  - "fixture"',
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(
    path.join(dir, 'rfcs/0001-sample.md'),
    reqEditFrontmatter +
      fs
        .readFileSync(path.join(dir, 'rfcs/0001-sample.md'), 'utf8')
        .replace('| REQ-TST-001 | The tool shall verify input. [example] |', '| REQ-TST-001 | The tool shall verify and sanitize input. [example] |'),
    'utf8',
  );
  fs.mkdirSync(path.join(dir, 'docs', 'engineering', 'reviews', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(dir, ...report01.split('/')), buildFixtureReviewReport('0001', 'sample'), 'utf8');
  git(['add', 'rfcs/0001-sample.md', report01]);
  git(['commit', '-q', '-m', 'docs: amend REQ-TST-001']);
  const reqSha = git(['rev-parse', 'HEAD']);

  const reqExemptFail = runCli(`${baseSha}..${reqSha}`, mechanicalBody('rfcs/0001-sample.md', 'reword requirement row'));
  assert.equal(reqExemptFail.status, 1, `REQ-* row edit with mechanical exemption must exit 1; stdout:\n${reqExemptFail.stdout}`);
  assert.ok(reqExemptFail.stderr.includes('rfcs/0001-sample.md'), `stderr names requirement-edited RFC; got:\n${reqExemptFail.stderr}`);

  const reqFullPass = runCli(
    `${baseSha}..${reqSha}`,
    `## Doc review\n\n- \`rfcs/0001-sample.md\`: pass\n- \`${report01}\`: pass\n\n${VALID_COMPLIANCE_BLOCK}\n\n${buildRfcReviewBlock({ TARGET: 'rfcs/0001-sample.md', REPORT: report01 })}\n`,
  );
  assert.equal(reqFullPass.status, 0, `REQ-* row edit with passing ## RFC review must exit 0; stderr:\n${reqFullPass.stderr}`);

  // 6. CLI without --range fails closed on EXEMPT: mechanical.
  const noRangeBodyPath = path.join(dir, 'no-range-body.md');
  fs.writeFileSync(noRangeBodyPath, mechanicalBody('rfcs/0001-sample.md', 'fix typo in summary prose'), 'utf8');
  const noRangeExempt = spawnSync(
    process.execPath,
    [PR_CHECK_CLI, '--root', dir, '--files', 'rfcs/0001-sample.md', '--body-file', noRangeBodyPath, '--author', 'nobul-jose'],
    { encoding: 'utf8', env: cleanEnv },
  );
  assert.equal(noRangeExempt.status, 1, `EXEMPT: mechanical without --range must exit 1; stdout:\n${noRangeExempt.stdout}`);
  assert.match(noRangeExempt.stderr, /--range/, `stderr explains --range is required; got:\n${noRangeExempt.stderr}`);

  // 7. --rfc-only checks only ## RFC review (skips missing ## Doc review and ## Compliance review), and is mutually exclusive with --doc-only/--compliance-only.
  const rfcOnlyBodyPath = path.join(dir, 'rfc-only-body.md');
  fs.writeFileSync(rfcOnlyBodyPath, `${buildRfcReviewBlock({ TARGET: 'rfcs/0001-sample.md', REPORT: report01 })}\n`, 'utf8');
  const rfcOnlyPass = spawnSync(
    process.execPath,
    [PR_CHECK_CLI, '--rfc-only', '--root', dir, '--files', 'rfcs/0001-sample.md', '--body-file', rfcOnlyBodyPath, '--author', 'nobul-jose'],
    { encoding: 'utf8', env: cleanEnv },
  );
  assert.equal(rfcOnlyPass.status, 0, `--rfc-only with valid ## RFC review must exit 0; stderr:\n${rfcOnlyPass.stderr}`);
  assert.match(rfcOnlyPass.stdout, /ci:rfc-review: clean/, `stdout reports ci:rfc-review clean; got:\n${rfcOnlyPass.stdout}`);

  const rfcOnlyConflict = spawnSync(process.execPath, [PR_CHECK_CLI, '--rfc-only', '--doc-only', '--files', 'rfcs/0001-sample.md'], {
    encoding: 'utf8',
    env: cleanEnv,
  });
  assert.equal(rfcOnlyConflict.status, 2, '--rfc-only with --doc-only must exit 2');
});

// REQ-GOV-063: P19 narrowing over RFC-0000 REQ-GOV-025, RFC-0005 REQ-HRN-180, RFC-0016 REQ-DLV-004 (D2ffd-004, D2ffd-005).

function makeYamlRfc(
  overrides: {
    rfc?: string;
    status?: string;
    acceptedDate?: string;
    acceptedBy?: string;
    created?: string;
    version?: string;
    target?: string;
    description?: string;
    authors?: string[];
    requires?: string[];
    supersedes?: string[];
    supersededBy?: string[];
    summary?: string;
    motivation?: string;
    reqRow?: string;
    designLines?: string[];
    alternatives?: string;
    unresolved?: string;
    supplements?: string;
    sources?: string;
    eol?: '\n' | '\r\n';
  } = {},
): string {
  const eol = overrides.eol ?? '\n';
  const rfc = overrides.rfc ?? '0010';
  const fm = ['---', `rfc: "${rfc}"`, `status: ${overrides.status ?? 'Accepted'}`];
  if (overrides.acceptedDate !== undefined) fm.push(`accepted_date: "${overrides.acceptedDate}"`);
  else if ((overrides.status ?? 'Accepted') === 'Accepted') fm.push('accepted_date: "2026-12-28"');
  if (overrides.acceptedBy !== undefined) fm.push(`accepted_by: ${overrides.acceptedBy}`);
  else if ((overrides.status ?? 'Accepted') === 'Accepted') fm.push('accepted_by: D1062-002');
  fm.push(
    `created: "${overrides.created ?? '2026-12-20'}"`,
    `version: "${overrides.version ?? '1.0'}"`,
    `target: ${overrides.target ?? 'v0.0'}`,
    `description: "${overrides.description ?? 'Synthetic RFC description with minor typoo for mechanical tests.'}"`,
    'authors:',
    ...(overrides.authors ?? ['fixture author with minor typoo']).map((a) => `  - "${a}"`),
  );
  const reqs = overrides.requires ?? ['0000'];
  if (reqs.length === 0) fm.push('requires: []');
  else fm.push('requires:', ...reqs.map((r) => `  - "${r}"`));
  const sups = overrides.supersedes ?? [];
  if (sups.length === 0) fm.push('supersedes: []');
  else fm.push('supersedes:', ...sups.map((r) => `  - "${r}"`));
  const supBy = overrides.supersededBy ?? [];
  if (supBy.length === 0) fm.push('superseded_by: []');
  else fm.push('superseded_by:', ...supBy.map((r) => `  - "${r}"`));
  fm.push('---');

  const defaultDesign: string[] = [];
  for (let i = 1; i <= 25; i += 1) defaultDesign.push(`Design clause line ${i}.`);
  defaultDesign.push('```md', '## Motivation', 'Fenced heading example inside Design.', '```');
  defaultDesign.push('Normative design rule immediately below fenced Motivation heading.');
  for (let i = 26; i <= 55; i += 1) defaultDesign.push(`Deep design clause line ${i}.`);

  const lines = [
    ...fm,
    '',
    `# RFC-${rfc}: Synthetic specification`,
    '',
    'Versions:',
    '',
    `- v${overrides.version ?? '1.0'} (2026-12-28) initial specification.`,
    '',
    '## Summary',
    '',
    overrides.summary ?? 'Concise summary with minor typoo.',
    '',
    '## Motivation',
    '',
    overrides.motivation ?? 'Motivation context with minor typoo.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    overrides.reqRow ?? '| REQ-TST-001 | The checker shall validate mechanical exemptions (`D1062-002`). [example] | v0.0 |',
    '',
    '## Design',
    '',
    ...(overrides.designLines ?? defaultDesign),
    '',
    '## Alternatives',
    '',
    overrides.alternatives ?? 'Rejected alternative with minor typoo.',
    '',
    '## Unresolved questions',
    '',
    overrides.unresolved ?? '- Open question with minor typoo.',
    '',
    '## Supplements',
    '',
    overrides.supplements ?? '- Companion supplement note with minor typoo.',
    '',
    '## Sources',
    '',
    overrides.sources ?? '- S1: synthetic source note with minor typoo.',
    '',
  ];
  return lines.join(eol);
}

test('REQ-GOV-063 unit: revokes bot exemption on governance files and bot-authors.json while keeping non-governance bot PRs exempt', (t) => {
  const dir = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE });

  // Governance files revoke compliance and RFC review bot exemptions.
  for (const files of [
    ['docs/decisions.md'],
    ['docs/design-principles.md'],
    ['rfcs/0010-sample.md'],
    ['docs/features.json', '.claude/settings.json'],
    ['.github/bot-authors.json', '.claude/settings.json'],
  ]) {
    const comp = checkPrComplianceReview({ root: dir, changedFiles: files, prBody: '', prAuthorLogin: 'dependabot[bot]' });
    assert.equal(comp.ok, false, `dependabot[bot] must NOT be exempt on ${files.join(', ')}`);
    assert.equal(comp.exemptBot, false, `exemptBot must be false on ${files.join(', ')}`);
  }

  for (const botLogin of ['dependabot[bot]', 'viewsesh-release[bot]']) {
    const rfcRev = checkPrReviews({
      root: dir,
      changedFiles: ['rfcs/0010-sample.md'],
      prBody: '## Doc review\n\n- `rfcs/0010-sample.md`: pass\n',
      prAuthorLogin: botLogin,
    });
    assert.equal(rfcRev.ok, false, `${botLogin} must NOT be exempt from compliance/RFC review on rfcs/0010-sample.md`);
  }

  // Non-governance PR by allow-listed bot stays exempt.
  const nonGov = checkPrComplianceReview({ root: dir, changedFiles: ['.claude/settings.json'], prBody: '', prAuthorLogin: 'dependabot[bot]' });
  assert.equal(nonGov.ok, true);
  assert.equal(nonGov.exemptBot, true);
});

test('REQ-GOV-063 environment: CLI --range validates split endpoints, reads bot-authors.json from mergeBase, and revokes bot exemption on governance paths', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    '.claude/settings.json': '{"permissions":{"allow":[]}}\n',
    'CHANGELOG.md': '# Changelog\n',
    'docs/decisions.md': '# Decisions\n',
    'docs/design-principles.md': '# Principles\n',
    'docs/features.json': '{"version":1,"features":[]}\n',
    'rfcs/0010-sample.md': makeYamlRfc(),
  });

  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete cleanEnv.GITHUB_EVENT_PATH;
  delete cleanEnv.GITHUB_ACTOR;
  const git = (args: string[]): string => {
    const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: cleanEnv });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };

  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'info@nobul.tech']);
  git(['add', '.']);
  git(['commit', '-q', '-m', 'chore: base']);
  const baseSha = git(['rev-parse', 'HEAD']);

  const runCli = (args: string[]) => spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, ...args], { encoding: 'utf8', env: cleanEnv });
  const bodyDir = makeTempTree(t, { 'empty-body.md': '## Summary\n\nAutomated edit.\n' });
  const emptyBodyPath = path.join(bodyDir, 'empty-body.md');

  // 1. Split-endpoint invalid ranges exit 2 with sanitized --range and usage remediation in stderr.
  for (const badRange of ['main..--output=/tmp/evil', 'main...--upload-pack=evil', '--base..HEAD', 'main ..HEAD']) {
    const res = runCli(['--range', badRange, '--body-file', emptyBodyPath, '--author', 'nobul-jose']);
    assert.equal(res.status, 2, `bad range "${badRange}" must exit 2, got ${res.status}: ${res.stderr}`);
    assert.equal(res.stdout, '', `bad range "${badRange}" stdout must be empty`);
    assert.match(res.stderr, /--range requires a valid/i, `bad range "${badRange}" stderr must state --range reason: ${res.stderr}`);
    assert.match(res.stderr, /Usage:/i, `bad range "${badRange}" stderr must include usage remediation: ${res.stderr}`);
    assert.equal(res.stderr.includes(badRange), false, `bad range "${badRange}" must not echo raw argument: ${res.stderr}`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `bad range "${badRange}" must not leak host path: ${res.stderr}`);
  }

  // 2. Self-added bot in head (.github/bot-authors.json) cannot exempt itself across doc, compliance, or rfc review.
  git(['checkout', '-q', '-B', 'case-self-bot', baseSha]);
  const tamperedBots = JSON.parse(BOT_AUTHORS_WITH_RELEASE) as { version: number; bots: Array<Record<string, unknown>> };
  tamperedBots.bots.push({
    role: 'release-tool',
    login: 'rogue-bot[bot]',
    author_name: 'rogue-bot[bot]',
    author_email: 'rogue-bot@example.com',
    merge_app: true,
  });
  fs.writeFileSync(path.join(dir, '.github/bot-authors.json'), `${JSON.stringify(tamperedBots, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(dir, '.claude/settings.json'), '{"permissions":{"allow":["Bash(echo:*)"]}}\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '# Changelog\n\n- v0.1.0\n', 'utf8');
  git(['add', '.github/bot-authors.json', '.claude/settings.json', 'CHANGELOG.md']);
  git(['commit', '-q', '-m', 'chore: self-add rogue bot']);
  const selfBotSha = git(['rev-parse', 'HEAD']);
  const selfBotRes = runCli(['--range', `${baseSha}..${selfBotSha}`, '--body-file', emptyBodyPath, '--author', 'rogue-bot[bot]']);
  assert.equal(selfBotRes.status, 1, `self-added bot must fail exit 1, got ${selfBotRes.status}:\n${selfBotRes.stdout}\n${selfBotRes.stderr}`);

  // 3. Allow-listed bot editing governance paths fails compliance/RFC review.
  for (const [branch, mutate] of [
    ['case-bot-decisions', () => fs.writeFileSync(path.join(dir, 'docs/decisions.md'), '# Decisions\n\nEdited.\n', 'utf8')],
    ['case-bot-principles', () => fs.writeFileSync(path.join(dir, 'docs/design-principles.md'), '# Principles\n\nEdited.\n', 'utf8')],
    ['case-bot-rfc', () => fs.writeFileSync(path.join(dir, 'rfcs/0010-sample.md'), makeYamlRfc({ motivation: 'Bot edit.' }), 'utf8')],
    [
      'case-bot-features',
      () => {
        fs.writeFileSync(path.join(dir, 'docs/features.json'), '{"version":1,"features":[{"id":"F-X-001"}]}\n', 'utf8');
        fs.writeFileSync(path.join(dir, '.claude/settings.json'), '{"permissions":{"allow":["Bash(ls:*)"]}}\n', 'utf8');
      },
    ],
  ] as const) {
    git(['checkout', '-q', '-B', branch, baseSha]);
    mutate();
    git(['add', '-A']);
    git(['commit', '-q', '-m', `chore: ${branch}`]);
    const headSha = git(['rev-parse', 'HEAD']);
    const res = runCli(['--range', `${baseSha}..${headSha}`, '--body-file', emptyBodyPath, '--author', 'dependabot[bot]']);
    assert.equal(res.status, 1, `${branch} must fail exit 1 for dependabot[bot], got ${res.status}:\n${res.stdout}\n${res.stderr}`);
  }

  // 4. Control: allow-listed bot editing ONLY non-governance .claude/settings.json stays exempt (exit 0).
  git(['checkout', '-q', '-B', 'case-bot-nongov', baseSha]);
  fs.writeFileSync(path.join(dir, '.claude/settings.json'), '{"permissions":{"allow":["Bash(pwd:*)"]}}\n', 'utf8');
  git(['add', '.claude/settings.json']);
  git(['commit', '-q', '-m', 'chore: non-governance bot edit']);
  const nonGovSha = git(['rev-parse', 'HEAD']);
  const nonGovRes = runCli(['--range', `${baseSha}..${nonGovSha}`, '--body-file', emptyBodyPath, '--author', 'dependabot[bot]']);
  assert.equal(nonGovRes.status, 0, `non-governance bot PR must stay exempt: ${nonGovRes.stderr}`);
});

test('REQ-GOV-063 environment: YAML frontmatter diff disqualifies EXEMPT: mechanical on normative keys, block-sequence requires, parse errors, and format switches without raw echo', (t) => {
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'rfcs/0010-sample.md': makeYamlRfc(),
    'rfcs/0011-legacy.md': '# RFC-0011: Legacy header\n\n- Status: Proposed\n- Created: 2026-12-20\n\n## Summary\n\nLegacy RFC.\n',
  });

  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete cleanEnv.GITHUB_EVENT_PATH;
  const git = (args: string[]): string => {
    const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: cleanEnv });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
    return r.stdout.trim();
  };

  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'info@nobul.tech']);
  git(['add', '.']);
  git(['commit', '-q', '-m', 'chore: base yaml rfc']);
  const baseSha = git(['rev-parse', 'HEAD']);

  const runMech = (range: string, file: string, reason = 'fix typo in non-normative field') => {
    const bodyPath = path.join(dir, 'pr-body.md');
    fs.writeFileSync(bodyPath, `${docAndComplianceBody(file)}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 ${reason}\n`, 'utf8');
    return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose'], {
      encoding: 'utf8',
      env: cleanEnv,
    });
  };

  // Every normative frontmatter key (including block-sequence +  - "0099" under requires:) disqualifies EXEMPT: mechanical.
  const normativeMutations: readonly [string, string, RegExp][] = [
    ['requires-block-seq', makeYamlRfc({ requires: ['0000', '0099'] }), /normative frontmatter key\(s\) changed: requires/i],
    ['rfc-key', makeYamlRfc({ rfc: '0019' }), /invalid or unparseable YAML frontmatter|normative frontmatter key\(s\) changed: rfc/i],
    [
      'status-key',
      makeYamlRfc({ status: 'Implemented', acceptedDate: '2026-12-28', acceptedBy: 'D1062-002' }),
      /normative frontmatter key\(s\) changed: status/i,
    ],
    ['accepted-date', makeYamlRfc({ acceptedDate: '2026-12-29' }), /normative frontmatter key\(s\) changed: accepted_date/i],
    ['accepted-by', makeYamlRfc({ acceptedBy: 'D1062-005' }), /normative frontmatter key\(s\) changed: accepted_by/i],
    ['created-key', makeYamlRfc({ created: '2026-12-21' }), /normative frontmatter key\(s\) changed: created/i],
    ['version-key', makeYamlRfc({ version: '1.1' }), /normative frontmatter key\(s\) changed: version/i],
    ['target-key', makeYamlRfc({ target: 'v0.1' }), /normative frontmatter key\(s\) changed: target/i],
    ['supersedes-key', makeYamlRfc({ supersedes: ['0005'] }), /normative frontmatter key\(s\) changed: supersedes/i],
    ['superseded-by-key', makeYamlRfc({ supersededBy: ['0040'] }), /normative frontmatter key\(s\) changed: superseded_by/i],
  ];

  for (const [label, content, reasonRe] of normativeMutations) {
    git(['checkout', '-q', '-B', `fm-${label}`, baseSha]);
    fs.writeFileSync(path.join(dir, 'rfcs/0010-sample.md'), content, 'utf8');
    git(['add', 'rfcs/0010-sample.md']);
    git(['commit', '-q', '-m', `docs: ${label}`]);
    const headSha = git(['rev-parse', 'HEAD']);
    const res = runMech(`${baseSha}..${headSha}`, 'rfcs/0010-sample.md');
    assert.equal(res.status, 1, `normative frontmatter edit (${label}) must exit 1, got ${res.status}:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.stdout, '', `${label}: stdout must be empty on exit 1`);
    assert.ok(res.stderr.includes('rfcs/0010-sample.md'), `${label}: stderr must name file`);
    assert.match(res.stderr, reasonRe, `${label}: stderr must state disqualifier reason`);
    assert.match(res.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.match(res.stderr, /rfc-reviewer\.md/, `${label}: stderr must direct running rfc-reviewer.md`);
    assert.equal(res.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
  }

  // Malformed YAML frontmatter fails closed without echoing raw untrusted frontmatter payload (P11).
  git(['checkout', '-q', '-B', 'fm-malformed', baseSha]);
  const sentinel = 'synthetic-frontmatter-secret-999';
  fs.writeFileSync(path.join(dir, 'rfcs/0010-sample.md'), `---\nrfc: '0010'\nunknown_secret: "${sentinel}"\n---\n\n# RFC-0010: Broken\n`, 'utf8');
  git(['add', 'rfcs/0010-sample.md']);
  git(['commit', '-q', '-m', 'docs: malformed frontmatter']);
  const badFmSha = git(['rev-parse', 'HEAD']);
  const badFmRes = runMech(`${baseSha}..${badFmSha}`, 'rfcs/0010-sample.md');
  assert.equal(badFmRes.status, 1, `malformed frontmatter must fail closed with exit 1, got ${badFmRes.status}`);
  assert.equal(badFmRes.stdout, '', 'malformed frontmatter stdout must be empty on exit 1');
  assert.ok(badFmRes.stderr.includes('rfcs/0010-sample.md'), 'malformed frontmatter stderr must name file');
  assert.match(badFmRes.stderr, /invalid or unparseable YAML frontmatter/i, 'malformed frontmatter stderr must state disqualifier reason');
  assert.match(badFmRes.stderr, /Action:/, 'malformed frontmatter stderr must include Action:');
  assert.match(badFmRes.stderr, /rfc-reviewer\.md/, 'malformed frontmatter stderr must direct running rfc-reviewer.md');
  assert.equal(badFmRes.stderr.includes(dir), false, 'malformed frontmatter stderr must not leak temp repo path');
  assert.doesNotMatch(badFmRes.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, 'malformed frontmatter stderr must not leak host path');
  assert.doesNotMatch(`${badFmRes.stdout}${badFmRes.stderr}`, new RegExp(sentinel), 'P11: diagnostics must not echo raw frontmatter payload');

  // Legacy-to-YAML frontmatter format switch fails closed.
  git(['checkout', '-q', '-B', 'fm-legacy-switch', baseSha]);
  fs.writeFileSync(
    path.join(dir, 'rfcs/0011-legacy.md'),
    makeYamlRfc({ rfc: '0011', status: 'Proposed', acceptedDate: undefined, acceptedBy: undefined }),
    'utf8',
  );
  git(['add', 'rfcs/0011-legacy.md']);
  git(['commit', '-q', '-m', 'docs: migrate legacy RFC to YAML']);
  const switchSha = git(['rev-parse', 'HEAD']);
  const switchRes = runMech(`${baseSha}..${switchSha}`, 'rfcs/0011-legacy.md');
  assert.equal(switchRes.status, 1, `legacy-to-YAML format switch must exit 1, got ${switchRes.status}`);
  assert.equal(switchRes.stdout, '', 'legacy-to-YAML format switch stdout must be empty on exit 1');
  assert.ok(switchRes.stderr.includes('rfcs/0011-legacy.md'), 'legacy-to-YAML format switch stderr must name file');
  assert.match(switchRes.stderr, /frontmatter format switched/i, 'legacy-to-YAML format switch stderr must state disqualifier reason');
  assert.match(switchRes.stderr, /Action:/, 'legacy-to-YAML format switch stderr must include Action:');
  assert.match(switchRes.stderr, /rfc-reviewer\.md/, 'legacy-to-YAML format switch stderr must direct running rfc-reviewer.md');
  assert.equal(switchRes.stderr.includes(dir), false, 'legacy-to-YAML format switch stderr must not leak temp repo path');
  assert.doesNotMatch(switchRes.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, 'legacy-to-YAML format switch stderr must not leak host path');

  // Control: genuine mechanical typo fixes strictly in description and authors (including CRLF) pass exit 0.
  for (const [branch, eol] of [
    ['fm-mech-lf', '\n'],
    ['fm-mech-crlf', '\r\n'],
  ] as const) {
    git(['checkout', '-q', '-B', branch, baseSha]);
    fs.writeFileSync(
      path.join(dir, 'rfcs/0010-sample.md'),
      makeYamlRfc({
        description: 'Synthetic RFC description with minor typo for mechanical tests.',
        authors: ['fixture author with minor typo'],
        eol,
      }),
      'utf8',
    );
    git(['add', 'rfcs/0010-sample.md']);
    git(['commit', '-q', '-m', `docs: ${branch}`]);
    const okSha = git(['rev-parse', 'HEAD']);
    const okRes = runMech(`${baseSha}..${okSha}`, 'rfcs/0010-sample.md');
    assert.equal(okRes.status, 0, `${branch} non-normative frontmatter typo fix must exit 0:\n${okRes.stderr}`);
  }
});

test('REQ-GOV-063 environment: dual mergeBase/head fence-aware H2 mapping disqualifies normative edits, H2 smuggling, and absent --range while passing allowlisted non-normative typos', (t) => {
  const rfc0000 = makeYamlRfc({
    rfc: '0000',
    requires: [],
    designLines: ['## Lifecycle', '', 'Normative lifecycle rule in RFC-0000.'],
  });
  const rfc0013Fenced = makeYamlRfc({
    rfc: '0013',
    motivation: 'Motivation context with minor typoo.\n\n```text\nFenced motivation example.\n```',
  });
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'rfcs/0010-sample.md': makeYamlRfc(),
    'rfcs/0000-rfc-process.md': rfc0000,
    'rfcs/0013-fenced-motivation.md': rfc0013Fenced,
  });

  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete cleanEnv.GITHUB_EVENT_PATH;
  const git = (args: string[], input?: string): string => {
    const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: cleanEnv, input });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed (status=${r.status}): stderr=${JSON.stringify(r.stderr)} stdout=${JSON.stringify(r.stdout)}`);
    return r.stdout.trim();
  };

  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.name', 'Test User']);
  git(['config', 'user.email', 'info@nobul.tech']);
  git(['add', '.']);
  git(['commit', '-q', '-m', 'chore: base h2 mapping']);
  const baseSha = git(['rev-parse', 'HEAD']);

  const runMech = (range: string, file: string) => {
    const bodyPath = path.join(dir, 'pr-body.md');
    fs.writeFileSync(bodyPath, `${docAndComplianceBody(file)}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 fix typo in prose\n`, 'utf8');
    return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose'], {
      encoding: 'utf8',
      env: cleanEnv,
    });
  };

  const baseText = makeYamlRfc();

  const assertDisqualifiedStderr = (res: ReturnType<typeof runMech>, relFile: string, reasonRe: RegExp, label: string, extraActionRe?: RegExp): void => {
    assert.equal(res.status, 1, `${label} must disqualify EXEMPT: mechanical (exit 1), got ${res.status}:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.stdout, '', `${label}: stdout must be empty on exit 1`);
    assert.ok(res.stderr.includes(relFile), `${label}: stderr must name ${relFile}, got:\n${res.stderr}`);
    assert.match(res.stderr, reasonRe, `${label}: stderr must state disqualifier reason, got:\n${res.stderr}`);
    assert.match(res.stderr, /Action:/, `${label}: stderr must include Action:`);
    assert.match(res.stderr, /rfc-reviewer\.md/, `${label}: stderr must direct running rfc-reviewer.md`);
    if (extraActionRe !== undefined) assert.match(res.stderr, extraActionRe, `${label}: stderr must include expected remediation`);
    assert.equal(res.stderr.includes(dir), false, `${label}: stderr must not leak temp repo path`);
    assert.doesNotMatch(res.stderr, /\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\/i, `${label}: stderr must not leak host path`);
  };

  // Disqualified H2, normative, and fenced-block boundary edits (all must exit 1 with sanitized stderr reports).
  const disqualifiedCases: readonly [string, string, (current: string) => string, RegExp][] = [
    [
      'summary-edit',
      'rfcs/0010-sample.md',
      (s) => s.replace('Concise summary with minor typoo.', 'Concise summary with minor typo.'),
      /edit outside non-normative section allowlist/i,
    ],
    [
      'design-50-lines-below',
      'rfcs/0010-sample.md',
      (s) => s.replace('Deep design clause line 55.', 'Deep design clause line 55 amended.'),
      /edit outside non-normative section allowlist/i,
    ],
    ['delete-design-heading', 'rfcs/0010-sample.md', (s) => s.replace(/## Design\r?\n/, ''), /H2 heading line modified or deleted/i],
    [
      'insert-motivation-in-design',
      'rfcs/0010-sample.md',
      (s) => s.replace('Design clause line 10.', '## Motivation\n\nDesign clause line 10.'),
      /H2 heading line added or modified/i,
    ],
    [
      'edit-below-fenced-motivation',
      'rfcs/0010-sample.md',
      (s) => s.replace('Normative design rule immediately below fenced Motivation heading.', 'Weakened design rule below fenced heading.'),
      /edit outside non-normative section allowlist/i,
    ],
    [
      'req-row-edit',
      'rfcs/0010-sample.md',
      (s) => s.replace('validate mechanical exemptions', 'relax mechanical exemptions'),
      /\| REQ-\* \| requirement row changed/i,
    ],
    [
      'rfc0000-lifecycle',
      'rfcs/0000-rfc-process.md',
      (s) => s.replace('Normative lifecycle rule in RFC-0000.', 'Altered lifecycle rule in RFC-0000.'),
      /edit outside non-normative section allowlist/i,
    ],
    // REQ-GOV-063(c): adding, deleting, and modifying fenced-block boundaries inside allowlisted ## Motivation all disqualify EXEMPT: mechanical.
    [
      'add-fence-in-motivation',
      'rfcs/0010-sample.md',
      (s) => s.replace('Motivation context with minor typoo.', 'Motivation context with minor typoo.\n\n```text\nAdded fenced snippet.\n```'),
      /fenced code block boundary added or modified/i,
    ],
    [
      'delete-fence-in-motivation',
      'rfcs/0013-fenced-motivation.md',
      (s) => s.replace(/```text\r?\nFenced motivation example\.\r?\n```/, 'Fenced motivation example.'),
      /fenced code block boundary modified or deleted/i,
    ],
    [
      'modify-fence-in-motivation',
      'rfcs/0013-fenced-motivation.md',
      (s) => s.replace(/```text\r?\nFenced motivation example\.\r?\n```/, '~~~md\nFenced motivation example.\n~~~'),
      /fenced code block boundary/i,
    ],
  ];

  for (const [label, relFile, transform, reasonRe] of disqualifiedCases) {
    git(['checkout', '-q', '-B', `h2-${label}`, baseSha]);
    const current = fs.readFileSync(path.join(dir, relFile), 'utf8');
    const updated = transform(current);
    assert.notEqual(updated, current, `fixture transform "${label}" must modify ${relFile}`);
    fs.writeFileSync(path.join(dir, relFile), updated, 'utf8');
    git(['add', relFile]);
    git(['commit', '-q', '-m', `docs: ${label}`]);
    const headSha = git(['rev-parse', 'HEAD']);
    const res = runMech(`${baseSha}..${headSha}`, relFile);
    assertDisqualifiedStderr(res, relFile, reasonRe, label);
  }

  // Type change (status T: mode 120000 symlink), status A (added RFC), status D (deleted RFC), and absent --range all disqualify EXEMPT: mechanical.
  git(['checkout', '-q', '-B', 'h2-typechange-t', baseSha]);
  const symBlob = git(['hash-object', '-w', '--stdin'], 'rfcs/0000-rfc-process.md');
  git(['rm', '-q', '--cached', 'rfcs/0010-sample.md']);
  git(['update-index', '--add', '--cacheinfo', `120000,${symBlob},rfcs/0010-sample.md`]);
  git(['commit', '-q', '-m', 'docs: retype RFC to symlink']);
  const tSha = git(['rev-parse', 'HEAD']);
  const tRes = runMech(`${baseSha}..${tSha}`, 'rfcs/0010-sample.md');
  assertDisqualifiedStderr(tRes, 'rfcs/0010-sample.md', /RFC file type changed/i, 'status T symlink retype');

  git(['checkout', '-q', '-f', '-B', 'h2-status-a', baseSha]);
  fs.writeFileSync(
    path.join(dir, 'rfcs/0012-added.md'),
    makeYamlRfc({ rfc: '0012', status: 'Proposed', acceptedDate: undefined, acceptedBy: undefined }),
    'utf8',
  );
  git(['add', 'rfcs/0012-added.md']);
  git(['commit', '-q', '-m', 'docs: add RFC-0012']);
  const aSha = git(['rev-parse', 'HEAD']);
  const aRes = runMech(`${baseSha}..${aSha}`, 'rfcs/0012-added.md');
  assertDisqualifiedStderr(aRes, 'rfcs/0012-added.md', /new RFC added/i, 'status A added RFC');

  git(['checkout', '-q', '-B', 'h2-status-d', baseSha]);
  git(['rm', '-q', 'rfcs/0010-sample.md']);
  git(['commit', '-q', '-m', 'docs: delete RFC-0010']);
  const dSha = git(['rev-parse', 'HEAD']);
  const delBodyPath = path.join(dir, 'pr-body-del.md');
  fs.writeFileSync(delBodyPath, `${VALID_COMPLIANCE_BLOCK}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 remove RFC\n`, 'utf8');
  const dRes = spawnSync(
    process.execPath,
    [PR_CHECK_CLI, '--root', dir, '--range', `${baseSha}..${dSha}`, '--body-file', delBodyPath, '--author', 'nobul-jose'],
    { encoding: 'utf8', env: cleanEnv },
  );
  assertDisqualifiedStderr(dRes, 'rfcs/0010-sample.md', /RFC deleted/i, 'status D deleted RFC');

  git(['checkout', '-q', 'main']);
  const noRangeBodyPath = path.join(dir, 'pr-body-norange.md');
  fs.writeFileSync(noRangeBodyPath, `${docAndComplianceBody('rfcs/0010-sample.md')}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 fix typo in prose\n`, 'utf8');
  const noRangeRes = spawnSync(
    process.execPath,
    [PR_CHECK_CLI, '--root', dir, '--files', 'rfcs/0010-sample.md', '--body-file', noRangeBodyPath, '--author', 'nobul-jose'],
    { encoding: 'utf8', env: cleanEnv },
  );
  assertDisqualifiedStderr(
    noRangeRes,
    'rfcs/0010-sample.md',
    /without git diff verification \(--range\)/i,
    'absent --range with EXEMPT: mechanical',
    /--range <base\.\.head>/,
  );

  // Passing controls: genuine mechanical typo fixes strictly inside closed non-normative allowlist sections.
  const allowedCases: readonly [string, string][] = [
    ['motivation', baseText.replace('Motivation context with minor typoo.', 'Motivation context with minor typo.')],
    ['alternatives', baseText.replace('Rejected alternative with minor typoo.', 'Rejected alternative with minor typo.')],
    ['unresolved-questions', baseText.replace('Open question with minor typoo.', 'Open question with minor typo.')],
    ['supplements', baseText.replace('Companion supplement note with minor typoo.', 'Companion supplement note with minor typo.')],
    ['sources', baseText.replace('synthetic source note with minor typoo.', 'synthetic source note with minor typo.')],
  ];

  for (const [label, updated] of allowedCases) {
    git(['checkout', '-q', '-B', `h2-ok-${label}`, baseSha]);
    fs.writeFileSync(path.join(dir, 'rfcs/0010-sample.md'), updated, 'utf8');
    git(['add', 'rfcs/0010-sample.md']);
    git(['commit', '-q', '-m', `docs: typo in ${label}`]);
    const okSha = git(['rev-parse', 'HEAD']);
    const okRes = runMech(`${baseSha}..${okSha}`, 'rfcs/0010-sample.md');
    assert.equal(okRes.status, 0, `allowlisted ${label} typo fix must exit 0:\n${okRes.stderr}`);
  }

  // Positive control: editing prose inside ## Motivation of rfcs/0013-fenced-motivation.md without touching fence boundary lines passes exit 0.
  git(['checkout', '-q', '-B', 'h2-ok-fenced-motivation-prose', baseSha]);
  fs.writeFileSync(
    path.join(dir, 'rfcs/0013-fenced-motivation.md'),
    rfc0013Fenced.replace('Motivation context with minor typoo.', 'Motivation context with minor typo.'),
    'utf8',
  );
  git(['add', 'rfcs/0013-fenced-motivation.md']);
  git(['commit', '-q', '-m', 'docs: typo in motivation outside fence boundary']);
  const okFencedSha = git(['rev-parse', 'HEAD']);
  const okFencedRes = runMech(`${baseSha}..${okFencedSha}`, 'rfcs/0013-fenced-motivation.md');
  assert.equal(okFencedRes.status, 0, `prose typo in rfcs/0013-fenced-motivation.md must exit 0:\n${okFencedRes.stderr}`);
});

test('REQ-GOV-063 environment: dual mergeBase/head fence-aware H2 mapping preserves Windows core.autocrlf=true and CRLF-blob parity', (t) => {
  const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  delete cleanEnv.GITHUB_EVENT_PATH;

  for (const [mode, autocrlf, eol] of [
    ['autocrlf-true', 'true', '\n'],
    ['crlf-blobs', 'false', '\r\n'],
  ] as const) {
    const rfc0013Fenced = makeYamlRfc({
      rfc: '0013',
      eol,
      motivation: `Motivation context with minor typoo.${eol}${eol}\`\`\`text${eol}Fenced motivation example.${eol}\`\`\``,
    });
    const dir = makeTempTree(t, {
      '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
      'rfcs/0010-sample.md': makeYamlRfc({ eol }),
      'rfcs/0013-fenced-motivation.md': rfc0013Fenced,
    });

    const git = (args: string[]): string => {
      const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: cleanEnv });
      assert.equal(
        r.status,
        0,
        `[${mode}] git ${args.join(' ')} failed (status=${r.status}): stderr=${JSON.stringify(r.stderr)} stdout=${JSON.stringify(r.stdout)}`,
      );
      return r.stdout.trim();
    };

    git(['init', '-q', '-b', 'main']);
    git(['config', 'user.name', 'Test User']);
    git(['config', 'user.email', 'info@nobul.tech']);
    git(['config', 'core.autocrlf', autocrlf]);
    git(['add', '.']);
    git(['commit', '-q', '-m', `chore: base ${mode}`]);
    const baseSha = git(['rev-parse', 'HEAD']);

    // Force git checkout to rewrite both fixtures from object storage so core.autocrlf=true emits CRLF on disk.
    git(['checkout', '-q', '-B', 'prime-crlf', baseSha]);
    fs.writeFileSync(
      path.join(dir, 'rfcs/0010-sample.md'),
      fs.readFileSync(path.join(dir, 'rfcs/0010-sample.md'), 'utf8').replace('Concise summary with minor typoo.', 'Concise summary with minor typo.'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(dir, 'rfcs/0013-fenced-motivation.md'),
      fs
        .readFileSync(path.join(dir, 'rfcs/0013-fenced-motivation.md'), 'utf8')
        .replace('Concise summary with minor typoo.', 'Concise summary with minor typo.'),
      'utf8',
    );
    git(['add', 'rfcs/0010-sample.md', 'rfcs/0013-fenced-motivation.md']);
    git(['commit', '-q', '-m', 'docs: prime checkout']);

    const runMech = (range: string, file: string) => {
      const bodyPath = path.join(dir, 'pr-body.md');
      fs.writeFileSync(bodyPath, `${docAndComplianceBody(file)}\n\n## RFC review\n\nEXEMPT: mechanical \u2014 fix typo in prose\n`, 'utf8');
      return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', dir, '--range', range, '--body-file', bodyPath, '--author', 'nobul-jose'], {
        encoding: 'utf8',
        env: cleanEnv,
      });
    };

    const cases: readonly [string, string, (current: string) => string, number, RegExp][] = [
      ['delete-design-heading', 'rfcs/0010-sample.md', (s) => s.replace(/## Design\r?\n/, ''), 1, /H2 heading line modified or deleted/i],
      [
        'delete-fence-in-motivation',
        'rfcs/0013-fenced-motivation.md',
        (s) => s.replace(/```text\r?\nFenced motivation example\.\r?\n```/, 'Fenced motivation example.'),
        1,
        /fenced code block boundary modified or deleted/i,
      ],
      [
        'modify-fence-in-motivation',
        'rfcs/0013-fenced-motivation.md',
        (s) => {
          const lineSep = s.includes('\r\n') ? '\r\n' : '\n';
          return s.replace(/```text\r?\nFenced motivation example\.\r?\n```/, `~~~md${lineSep}Fenced motivation example.${lineSep}~~~`);
        },
        1,
        /fenced code block boundary/i,
      ],
      [
        'ok-motivation-typo',
        'rfcs/0010-sample.md',
        (s) => s.replace('Motivation context with minor typoo.', 'Motivation context with minor typo.'),
        0,
        /ci:doc-review: clean/i,
      ],
    ];

    for (const [label, relFile, transform, expectedStatus, outputRe] of cases) {
      git(['checkout', '-q', '-B', `${mode}-${label}`, baseSha]);
      const current = fs.readFileSync(path.join(dir, relFile), 'utf8');
      assert.equal(current.includes('\r\n'), true, `[${mode}] ${label}: expected CRLF fixture on disk for ${relFile}`);
      const updated = transform(current);
      assert.notEqual(updated, current, `[${mode}] fixture transform "${label}" must modify ${relFile}`);
      fs.writeFileSync(path.join(dir, relFile), updated, 'utf8');
      git(['add', relFile]);
      git(['commit', '-q', '-m', `docs: ${mode} ${label}`]);
      const headSha = git(['rev-parse', 'HEAD']);
      const res = runMech(`${baseSha}..${headSha}`, relFile);
      assert.equal(res.status, expectedStatus, `[${mode}] ${label}: expected exit ${expectedStatus}, got ${res.status}:\n${res.stdout}\n${res.stderr}`);
      const stream = expectedStatus === 0 ? res.stdout : res.stderr;
      assert.match(stream, outputRe, `[${mode}] ${label}: unexpected output:\n${stream}`);
    }
  }
});
