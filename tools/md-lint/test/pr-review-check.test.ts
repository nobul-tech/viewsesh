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

const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');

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
  const dir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS_WITH_RELEASE,
    'doc-only.md': '## Doc review\n\n- `rfcs/0015-agentic-development.md`: pass\n',
    'both-pass.md': `## Doc review\n\n- \`rfcs/0015-agentic-development.md\`: pass\n\n${VALID_COMPLIANCE_BLOCK}\n`,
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
