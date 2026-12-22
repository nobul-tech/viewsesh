// Tests for PR-body RFC review check and CLI enforcement (RFC-0000 REQ-GOV-020,
// RFC-0005 REQ-HRN-180, REQ-HRN-071; D8326-016). Not-yet-implemented exports
// are read through a namespace import and asserted as functions so RED fails
// strictly by AssertionError rather than ESM SyntaxError.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import * as prReview from '../src/pr-review-check.ts';

type RfcDiffKind = 'added' | 'status-changed' | 'req-changed' | 'other-modified';
type RfcDiff = { file: string; kind: RfcDiffKind };
type PrRfcReviewInput = {
  changedFiles: readonly string[];
  prBody: string;
  prAuthorLogin?: string;
  botAuthorsPath?: string;
  root?: string;
  rfcDiffs?: readonly RfcDiff[];
};
type PrRfcReviewFinding = { triggerFiles: string[]; reason: string; action: string };
type PrRfcReviewResult = {
  ok: boolean;
  required: boolean;
  exemptBot: boolean;
  triggerFiles: string[];
  rejected: string[];
  findings: PrRfcReviewFinding[];
};
type PrReviewsCombinedInput = PrRfcReviewInput & {
  mode?: 'all' | 'doc-only' | 'compliance-only' | 'rfc-only';
  removedCodexFiles?: string[];
};
type PrReviewsCombinedResult = {
  ok: boolean;
  mode: string;
  doc?: unknown;
  compliance?: unknown;
  rfc?: PrRfcReviewResult;
};

type IsRfcSpecPathFn = (relPath: string) => boolean;
type CheckPrRfcReviewFn = (input: PrRfcReviewInput) => PrRfcReviewResult;
type CheckPrReviewsFn = (input: PrReviewsCombinedInput) => PrReviewsCombinedResult;
type FormatPrReviewsReportFn = (result: PrReviewsCombinedResult) => string;

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const SECRET_SENTINEL = 'synthetic-private-secret-text';
const EM_DASH = '\u2014';

const GIT_CONFIG = [
  '-c',
  'user.name=viewsesh-test',
  '-c',
  'user.email=viewsesh-test@example.com',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'core.autocrlf=false',
  '-c',
  'core.safecrlf=false',
  '-c',
  'init.defaultBranch=main',
  '-c',
  'core.hooksPath=.git/viewsesh-no-hooks',
];

const BOT_AUTHORS = JSON.stringify(
  {
    version: 1,
    bots: [
      {
        role: 'dependabot',
        login: 'dependabot[bot]',
        author_name: 'dependabot[bot]',
        author_email: 'dependabot@example.com',
      },
      {
        role: 'release',
        login: 'viewsesh-bot[bot]',
        author_name: 'viewsesh-bot[bot]',
        author_email: 'viewsesh-bot@example.com',
        merge_app: true,
      },
    ],
  },
  null,
  2,
);

const VALID_RFC_PASS_BLOCK = [
  '## RFC review',
  '',
  'VERDICT: pass',
  'TARGET: rfcs/0005-agent-harness.md',
  'ROUND: 1',
  'PASSES: 0, 1, 2, 3, 4, 5',
  'OBJECTIONS: 0',
  'CORRECTIONS: 0',
  'CONCERNS: 0 (0 resolved, 0 unresolved)',
  'REDIRECTIONS: 0 (0 resolved, 0 unresolved)',
  'SUGGESTIONS-CRITIQUES: 0 (0 resolved, 0 unresolved)',
  'UNRESOLVED-FEEDBACK: 0',
  'DISPOSITION-LEDGER: complete',
  'BLOCKING: none',
  'EVIDENCE: rfcs/0000-rfc-process.md, docs/decisions.md',
].join('\n');

const VALID_COMPLIANCE_BLOCK = [
  '## Compliance review',
  '',
  'VERDICT: pass',
  'TARGET: rfcs/0099-demo.md',
  'AUTHORITIES: RFC-0000, RFC-0005, D8326-016',
].join('\n');

/** Reads an expected function export from `mod`, failing by assertion if missing. */
function exported<T>(mod: object, name: string): T {
  const value: unknown = Reflect.get(mod, name);
  assert.equal(typeof value, 'function', `${name} is exported as a function`);
  return value as T;
}

/** process.env stripped of GIT_*, GITHUB_EVENT_PATH and NODE_TEST_CONTEXT (REQ-BLD-210). */
function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GIT_') && key !== 'GITHUB_EVENT_PATH' && key !== 'NODE_TEST_CONTEXT') {
      env[key] = value;
    }
  }
  return env;
}

function makeTempTree(t: TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-rfc-review-check-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  writeTree(dir, files);
  return dir;
}

function writeTree(dir: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

function git(cwd: string, args: string[]): string {
  const res = spawnSync('git', [...GIT_CONFIG, ...args], { cwd, env: cleanEnv(), encoding: 'utf8' });
  assert.equal(res.status, 0, `git ${args.join(' ')} failed: ${res.error?.message ?? ''} ${res.stderr ?? ''}`);
  return (res.stdout ?? '').trim();
}

function commitFiles(cwd: string, files: Record<string, string>, message: string): string {
  writeTree(cwd, files);
  git(cwd, ['add', '-A']);
  git(cwd, ['commit', '-q', '--no-verify', '-m', message]);
  return git(cwd, ['rev-parse', 'HEAD']);
}

function runReviewCli(root: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', root, ...args], {
    encoding: 'utf8',
    env: cleanEnv(),
  });
}

test('REQ-GOV-020 REQ-HRN-180 isRfcSpecPath matches only top-level rfcs/NNNN-*.md specification files', () => {
  const isRfcSpecPath = exported<IsRfcSpecPathFn>(prReview, 'isRfcSpecPath');

  for (const match of ['rfcs/0000-rfc-process.md', './rfcs/0038-tdd-and-verification.md', 'rfcs\\0005-agent-harness.md']) {
    assert.equal(isRfcSpecPath(match), true, `expected ${match} to match as an RFC spec path`);
  }

  for (const nonMatch of [
    'rfcs/README.md',
    'rfcs/TEMPLATE.md',
    'rfcs/AGENTS.md',
    'rfcs/CLAUDE.md',
    'docs/engineering/rfcs/0005-agent-harness-history.md',
    'docs/guide.md',
    'rfcs/sub/0005-agent-harness.md',
  ]) {
    assert.equal(isRfcSpecPath(nonMatch), false, `expected ${nonMatch} not to match as an RFC spec path`);
  }
});

test('REQ-GOV-020 REQ-HRN-180 checkPrRfcReview skips when no RFC spec changed or when PR author is an allow-listed bot', (t) => {
  const checkPrRfcReview = exported<CheckPrRfcReviewFn>(prReview, 'checkPrRfcReview');
  const dir = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS });

  const noRfc = checkPrRfcReview({
    root: dir,
    changedFiles: ['rfcs/README.md', 'rfcs/TEMPLATE.md', 'docs/engineering/rfcs/0005-agent-harness-history.md', 'docs/guide.md'],
    prBody: '## Summary\n\nIndex and supplement edits only.\n',
    prAuthorLogin: 'nobul-jose',
  });
  assert.equal(noRfc.ok, true);
  assert.equal(noRfc.required, false);
  assert.equal(noRfc.exemptBot, false);
  assert.deepEqual(noRfc.triggerFiles, []);
  assert.deepEqual(noRfc.findings, []);

  for (const bot of ['dependabot[bot]', 'viewsesh-bot[bot]']) {
    const botRes = checkPrRfcReview({
      root: dir,
      changedFiles: ['rfcs/0005-agent-harness.md'],
      prBody: '## Summary\n\nAutomated bot PR.\n',
      prAuthorLogin: bot,
    });
    assert.equal(botRes.ok, true, `bot ${bot} should be exempt`);
    assert.equal(botRes.required, false);
    assert.equal(botRes.exemptBot, true);
    assert.deepEqual(botRes.findings, []);
  }
});

test('REQ-GOV-020 REQ-HRN-180 checkPrRfcReview passes zero-blocker blocks and fails missing, non-passing, stale fail or inconsistent blocks', (t) => {
  const checkPrRfcReview = exported<CheckPrRfcReviewFn>(prReview, 'checkPrRfcReview');
  const dir = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS });
  const check = (prBody: string) =>
    checkPrRfcReview({
      root: dir,
      changedFiles: ['rfcs/0005-agent-harness.md'],
      prBody,
      prAuthorLogin: 'nobul-jose',
    });

  // Passing block with ROUND >= 1 and zero blockers/unresolved feedback
  const pass = check(VALID_RFC_PASS_BLOCK);
  assert.equal(pass.ok, true, JSON.stringify(pass.findings));
  assert.equal(pass.required, true);
  assert.deepEqual(pass.triggerFiles, ['rfcs/0005-agent-harness.md']);
  assert.deepEqual(pass.findings, []);

  // Missing ## RFC review
  const missing = check('## Summary\n\nNo RFC review section.\n');
  assert.equal(missing.ok, false);
  assert.equal(missing.required, true);
  assert.ok(missing.findings.length > 0);
  assert.ok(missing.findings[0].reason.includes('rfcs/0005-agent-harness.md'));
  assert.match(missing.findings[0].action, /rfc-reviewer\.md|## RFC review/);

  // Missing ## RFC review with near-match heading hint
  const nearMatch = check(
    '## RFC reviews\n\nVERDICT: pass\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 0\nCORRECTIONS: 0\nUNRESOLVED-FEEDBACK: 0\n',
  );
  assert.equal(nearMatch.ok, false);
  assert.ok(nearMatch.findings[0].reason.includes('## RFC reviews'), nearMatch.findings[0].reason);
  assert.ok(nearMatch.findings[0].reason.includes('## RFC review'), nearMatch.findings[0].reason);

  // Non-passing verdicts (fail and needs-author)
  for (const verdict of ['fail', 'needs-author'] as const) {
    const res = check(
      `## RFC review\n\nVERDICT: ${verdict}\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 1\nCORRECTIONS: 0\nUNRESOLVED-FEEDBACK: 1\n`,
    );
    assert.equal(res.ok, false, `verdict ${verdict} must fail`);
    assert.ok(res.findings[0].reason.includes(verdict), res.findings[0].reason);
  }

  // Stale fail block sitting beside a pass block
  const staleFail = check(
    `${VALID_RFC_PASS_BLOCK}\n\nVERDICT: fail\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 1\nCORRECTIONS: 0\nUNRESOLVED-FEEDBACK: 0\n`,
  );
  assert.equal(staleFail.ok, false, 'stale fail block beside pass block must fail');
  assert.ok(staleFail.findings[0].reason.includes('fail'), staleFail.findings[0].reason);

  // Consistency guard: VERDICT: pass with nonzero OBJECTIONS, CORRECTIONS, or UNRESOLVED-FEEDBACK
  const inconsistent: readonly { label: string; block: string }[] = [
    {
      label: 'nonzero OBJECTIONS',
      block: '## RFC review\n\nVERDICT: pass\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 1\nCORRECTIONS: 0\nUNRESOLVED-FEEDBACK: 0\n',
    },
    {
      label: 'nonzero CORRECTIONS',
      block: '## RFC review\n\nVERDICT: pass\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 0\nCORRECTIONS: 2\nUNRESOLVED-FEEDBACK: 0\n',
    },
    {
      label: 'nonzero UNRESOLVED-FEEDBACK',
      block: '## RFC review\n\nVERDICT: pass\nTARGET: rfcs/0005-agent-harness.md\nROUND: 1\nOBJECTIONS: 0\nCORRECTIONS: 0\nUNRESOLVED-FEEDBACK: 1\n',
    },
  ];
  for (const c of inconsistent) {
    const res = check(c.block);
    assert.equal(res.ok, false, `consistency guard must reject VERDICT: pass with ${c.label}`);
    assert.ok(res.findings.length > 0, `expected finding for ${c.label}`);
  }
});

test('REQ-GOV-020 REQ-HRN-180 checkPrRfcReview accepts mechanical exemptions for other-modified diffs and rejects substantive RFC diffs', (t) => {
  const checkPrRfcReview = exported<CheckPrRfcReviewFn>(prReview, 'checkPrRfcReview');
  const dir = makeTempTree(t, { '.github/bot-authors.json': BOT_AUTHORS });
  const exemptBody = `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} fix broken relative link in motivation\n`;

  // Allowed when all triggered RFC diffs are other-modified
  const allowedOther = checkPrRfcReview({
    root: dir,
    changedFiles: ['rfcs/0005-agent-harness.md'],
    prBody: exemptBody,
    rfcDiffs: [{ file: 'rfcs/0005-agent-harness.md', kind: 'other-modified' }],
  });
  assert.equal(allowedOther.ok, true, JSON.stringify(allowedOther.findings));

  // Allowed when rfcDiffs is omitted
  const allowedNoDiffs = checkPrRfcReview({
    root: dir,
    changedFiles: ['rfcs/0005-agent-harness.md'],
    prBody: exemptBody,
  });
  assert.equal(allowedNoDiffs.ok, true, JSON.stringify(allowedNoDiffs.findings));

  // Rejected when any triggered RFC diff is added, status-changed, or req-changed
  const forbiddenKinds: readonly { kind: RfcDiffKind; file: string; reasonPattern: RegExp }[] = [
    { kind: 'added', file: 'rfcs/0099-demo.md', reasonPattern: /added|new/i },
    { kind: 'status-changed', file: 'rfcs/0005-agent-harness.md', reasonPattern: /status/i },
    { kind: 'req-changed', file: 'rfcs/0005-agent-harness.md', reasonPattern: /req|requirement/i },
  ];
  for (const c of forbiddenKinds) {
    const res = checkPrRfcReview({
      root: dir,
      changedFiles: [c.file],
      prBody: exemptBody,
      rfcDiffs: [{ file: c.file, kind: c.kind }],
    });
    assert.equal(res.ok, false, `mechanical exemption must fail for ${c.kind}`);
    assert.ok(res.findings.length > 0);
    assert.ok(res.findings[0].reason.includes(c.file), `finding must name ${c.file}: ${res.findings[0].reason}`);
    assert.match(res.findings[0].reason, c.reasonPattern, `finding must state reason for ${c.kind}: ${res.findings[0].reason}`);
  }
});

test('REQ-GOV-020 REQ-HRN-180 REQ-HRN-071 formatPrReviewsReport reports malformed RFC review blocks without leaking raw PR sentinel text', () => {
  exported<CheckPrRfcReviewFn>(prReview, 'checkPrRfcReview');
  const checkPrReviews = exported<CheckPrReviewsFn>(prReview, 'checkPrReviews');
  const formatPrReviewsReport = exported<FormatPrReviewsReportFn>(prReview, 'formatPrReviewsReport');

  const prBody = [
    '## Summary',
    'Synthetic malformed RFC review body.',
    '## RFC review',
    `VERDICT: pass (${SECRET_SENTINEL})`,
    `TARGET: ${SECRET_SENTINEL}`,
    'ROUND: 1',
    'OBJECTIONS: 0',
    'CORRECTIONS: 0',
    'UNRESOLVED-FEEDBACK: 0',
    '',
    `EXEMPT: skip ${EM_DASH} ${SECRET_SENTINEL}`,
  ].join('\n');

  const result = checkPrReviews({
    changedFiles: ['rfcs/0005-agent-harness.md'],
    prBody,
    mode: 'rfc-only',
  });
  assert.equal(result.ok, false);
  assert.equal(result.doc, undefined);
  assert.equal(result.compliance, undefined);
  assert.ok(result.rfc !== undefined);

  const report = formatPrReviewsReport(result);
  assert.equal(report.includes(SECRET_SENTINEL), false, `REQ-HRN-071: report leaked raw PR sentinel:\n${report}`);
  assert.match(report, /line\s+4\b/i, report);
  assert.match(report, /line\s+11\b/i, report);
  assert.ok(report.includes('rfcs/0005-agent-harness.md'), report);
  assert.match(report, /VERDICT:\s*pass/i, report);
  assert.match(report, /rfc-reviewer\.md/i, report);
});

test('REQ-GOV-020 REQ-HRN-180 CLI classifies real git --range diffs for added RFC, status change, requirement row edit and mechanical prose edit', (t) => {
  const dir = makeTempTree(t, {});
  git(dir, ['init', '-q']);

  const base = commitFiles(
    dir,
    {
      '.github/bot-authors.json': BOT_AUTHORS,
      'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: RFC reviewer.\n---\n\n# RFC reviewer\n',
      'docs/guide.md': '# Guide\n',
    },
    'chore: base commit',
  );

  const rfcPath = 'rfcs/0099-demo.md';
  const rfcV1 = [
    '# RFC-0099: Demo specification',
    '',
    '- Status: Proposed',
    '- Created: 2026-12-22',
    '',
    '## Motivation',
    '',
    'See [guide](../docs/guide.md) for background.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) |',
    '| --- | --- |',
    '| REQ-DEMO-001 | When invoked, the demo tool shall emit valid JSON. [example] |',
    '',
  ].join('\n');
  const addedCommit = commitFiles(dir, { [rfcPath]: rfcV1 }, 'docs: add RFC-0099');

  const rfcV2 = rfcV1.replace('- Status: Proposed', '- Status: Accepted');
  const statusCommit = commitFiles(dir, { [rfcPath]: rfcV2 }, 'docs: accept RFC-0099');

  const rfcV3 = rfcV2.replace(
    '| REQ-DEMO-001 | When invoked, the demo tool shall emit valid JSON. [example] |',
    '| REQ-DEMO-001 | When invoked, the demo tool shall emit UTF-8 JSON. [example] |',
  );
  const reqCommit = commitFiles(dir, { [rfcPath]: rfcV3 }, 'docs: amend REQ-DEMO-001');

  const rfcV4 = rfcV3.replace('See [guide](../docs/guide.md) for background.', 'See [the guide](../docs/guide.md) for background.');
  const mechCommit = commitFiles(dir, { [rfcPath]: rfcV4 }, 'docs: fix link text in motivation');

  const bodyDir = makeTempTree(t, {
    'missing.md': '## Summary\n\nNo RFC review block.\n',
    'pass.md': `${VALID_RFC_PASS_BLOCK.replace('rfcs/0005-agent-harness.md', rfcPath)}\n`,
    'exempt-typo.md': `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} typo fix in motivation\n`,
    'exempt-status.md': `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} status update\n`,
    'exempt-req.md': `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} tweak wording\n`,
    'exempt-link.md': `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} fix broken link in motivation\n`,
  });
  const bf = (name: string) => path.join(bodyDir, name);

  // 1. Added RFC (A): fails without review AND rejects mechanical exemption; passes with VERDICT: pass
  const addMissing = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${addedCommit}`, '--body-file', bf('missing.md')]);
  assert.equal(addMissing.status, 1, `added RFC without review must exit 1: ${addMissing.stdout}${addMissing.stderr}`);
  assert.ok(addMissing.stderr.includes(rfcPath), addMissing.stderr);

  const addExempt = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${addedCommit}`, '--body-file', bf('exempt-typo.md')]);
  assert.equal(addExempt.status, 1, `added RFC must reject mechanical exemption: ${addExempt.stdout}${addExempt.stderr}`);
  assert.ok(addExempt.stderr.includes(rfcPath), addExempt.stderr);

  const addPass = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${addedCommit}`, '--body-file', bf('pass.md')]);
  assert.equal(addPass.status, 0, `added RFC with VERDICT: pass must exit 0: ${addPass.stdout}${addPass.stderr}`);

  // 2. Status promotion (- Status: Proposed -> - Status: Accepted): rejects mechanical exemption; passes with VERDICT: pass
  const statusExempt = runReviewCli(dir, ['--rfc-only', '--range', `${addedCommit}...${statusCommit}`, '--body-file', bf('exempt-status.md')]);
  assert.equal(statusExempt.status, 1, `status promotion must reject mechanical exemption: ${statusExempt.stdout}${statusExempt.stderr}`);
  assert.ok(statusExempt.stderr.includes(rfcPath), statusExempt.stderr);

  const statusPass = runReviewCli(dir, ['--rfc-only', '--range', `${addedCommit}...${statusCommit}`, '--body-file', bf('pass.md')]);
  assert.equal(statusPass.status, 0, `status promotion with VERDICT: pass must exit 0: ${statusPass.stdout}${statusPass.stderr}`);

  // 3. Requirement table edit (| REQ-DEMO-001 |): rejects mechanical exemption; passes with VERDICT: pass
  const reqExempt = runReviewCli(dir, ['--rfc-only', '--range', `${statusCommit}...${reqCommit}`, '--body-file', bf('exempt-req.md')]);
  assert.equal(reqExempt.status, 1, `requirement edit must reject mechanical exemption: ${reqExempt.stdout}${reqExempt.stderr}`);
  assert.ok(reqExempt.stderr.includes(rfcPath), reqExempt.stderr);

  const reqPass = runReviewCli(dir, ['--rfc-only', '--range', `${statusCommit}...${reqCommit}`, '--body-file', bf('pass.md')]);
  assert.equal(reqPass.status, 0, `requirement edit with VERDICT: pass must exit 0: ${reqPass.stdout}${reqPass.stderr}`);

  // 4. Purely mechanical prose edit (zero Status: and zero REQ-* changes): fails without section, passes with EXEMPT: mechanical
  const mechMissing = runReviewCli(dir, ['--rfc-only', '--range', `${reqCommit}...${mechCommit}`, '--body-file', bf('missing.md')]);
  assert.equal(mechMissing.status, 1, `mechanical prose edit without ## RFC review must exit 1: ${mechMissing.stdout}${mechMissing.stderr}`);

  const mechExempt = runReviewCli(dir, ['--rfc-only', '--range', `${reqCommit}...${mechCommit}`, '--body-file', bf('exempt-link.md')]);
  assert.equal(mechExempt.status, 0, `mechanical prose edit with EXEMPT: mechanical must exit 0: ${mechExempt.stdout}${mechExempt.stderr}`);
});

test('REQ-GOV-020 REQ-HRN-180 CLI supports --rfc-only, rejects conflicting mode flags, and enforces RFC review by default in enrolled repos', (t) => {
  const rfcPath = 'rfcs/0099-demo.md';
  const rfcPass = VALID_RFC_PASS_BLOCK.replace('rfcs/0005-agent-harness.md', rfcPath);
  const bodies = {
    'doc-and-comp.md': `## Doc review\n\n- \`${rfcPath}\`: pass\n\n${VALID_COMPLIANCE_BLOCK}\n`,
    'all-three.md': `## Doc review\n\n- \`${rfcPath}\`: pass\n\n${VALID_COMPLIANCE_BLOCK}\n\n${rfcPass}\n`,
    'rfc-only.md': `${rfcPass}\n`,
  };

  // Enrolled repo (contains agents/prompts/rfc-reviewer.md)
  const enrolledDir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: RFC reviewer.\n---\n\n# RFC reviewer\n',
    ...bodies,
  });

  // --rfc-only runs ONLY the RFC review check (ignores missing Doc/Compliance review)
  const rfcOnlyPass = runReviewCli(enrolledDir, ['--rfc-only', '--body-file', path.join(enrolledDir, 'rfc-only.md'), '--files', rfcPath]);
  assert.equal(rfcOnlyPass.status, 0, `--rfc-only must pass with only ## RFC review: ${rfcOnlyPass.stdout}${rfcOnlyPass.stderr}`);

  const rfcOnlyFail = runReviewCli(enrolledDir, ['--rfc-only', '--body-file', path.join(enrolledDir, 'doc-and-comp.md'), '--files', rfcPath]);
  assert.equal(rfcOnlyFail.status, 1, `--rfc-only must fail without ## RFC review: ${rfcOnlyFail.stdout}${rfcOnlyFail.stderr}`);

  // Conflicting mode flags exit 2 (usage error)
  assert.equal(runReviewCli(enrolledDir, ['--rfc-only', '--doc-only', '--files', rfcPath]).status, 2);
  assert.equal(runReviewCli(enrolledDir, ['--rfc-only', '--compliance-only', '--files', rfcPath]).status, 2);

  // Default mode (mode: 'all') enforces ## RFC review in enrolled repos
  const enrolledMissingRfc = runReviewCli(enrolledDir, ['--body-file', path.join(enrolledDir, 'doc-and-comp.md'), '--files', rfcPath]);
  assert.equal(
    enrolledMissingRfc.status,
    1,
    `default mode in enrolled repo must require ## RFC review: ${enrolledMissingRfc.stdout}${enrolledMissingRfc.stderr}`,
  );
  assert.ok(enrolledMissingRfc.stderr.includes(rfcPath), enrolledMissingRfc.stderr);

  const enrolledAllThree = runReviewCli(enrolledDir, ['--body-file', path.join(enrolledDir, 'all-three.md'), '--files', rfcPath]);
  assert.equal(
    enrolledAllThree.status,
    0,
    `default mode in enrolled repo passes with all three reviews: ${enrolledAllThree.stdout}${enrolledAllThree.stderr}`,
  );

  // Default mode (mode: 'all') leaves non-enrolled minimal temp dirs (no agents/prompts/rfc-reviewer.md) unaffected
  const unenrolledDir = makeTempTree(t, {
    '.github/bot-authors.json': BOT_AUTHORS,
    ...bodies,
  });
  const unenrolledPass = runReviewCli(unenrolledDir, ['--body-file', path.join(unenrolledDir, 'doc-and-comp.md'), '--files', rfcPath]);
  assert.equal(
    unenrolledPass.status,
    0,
    `non-enrolled minimal repo without agents/prompts/rfc-reviewer.md stays unaffected: ${unenrolledPass.stdout}${unenrolledPass.stderr}`,
  );
});

test('REQ-GOV-020 REQ-HRN-180 PULL_REQUEST_TEMPLATE.md includes an ## RFC review section prompt', () => {
  const templatePath = path.join(REPO_ROOT, '.github', 'PULL_REQUEST_TEMPLATE.md');
  assert.equal(fs.existsSync(templatePath), true, '.github/PULL_REQUEST_TEMPLATE.md exists');
  const content = fs.readFileSync(templatePath, 'utf8');
  assert.match(content, /^## RFC review$/m, '.github/PULL_REQUEST_TEMPLATE.md contains exact "## RFC review" heading');
  assert.match(content, /rfc-reviewer\.md/, '.github/PULL_REQUEST_TEMPLATE.md names agents/prompts/rfc-reviewer.md');
  assert.match(content, /VERDICT:\s*pass/, '.github/PULL_REQUEST_TEMPLATE.md documents VERDICT: pass');
  assert.match(content, /EXEMPT:\s*mechanical/, '.github/PULL_REQUEST_TEMPLATE.md documents EXEMPT: mechanical');
});
