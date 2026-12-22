// Hardening tests for RFC review enrollment, RFC deletions, diff-less CLI
// exemptions, duplicate count preservation, and real pr:preflight wiring
// (RFC-0000 REQ-GOV-020, RFC-0005 REQ-HRN-180; D8326-016).

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { parsePrBody, rfcReviewBlocks } from '../../ci/src/pr-body.ts';
import { checkPrRfcReview } from '../src/pr-review-check.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PR_CHECK_CLI = path.resolve(import.meta.dirname, '..', 'src', 'pr-review-check.ts');
const PR_PREFLIGHT_CLI = path.resolve(import.meta.dirname, '..', '..', 'ci', 'src', 'pr-preflight.ts');
const EM_DASH = '\u2014';

const PREFLIGHT_SCRIPTS = [
  'ci:pr-metadata',
  'ci:pr-title',
  'ci:pr-provenance',
  'ci:pr-size',
  'ci:red-first',
  'ci:test-integrity',
  'ci:features-diff',
  'ci:doc-review',
  'ci:dependency-gate',
];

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
    bots: [{ role: 'dependabot', login: 'dependabot[bot]', author_name: 'dependabot[bot]', author_email: 'dependabot@example.com' }],
  },
  null,
  2,
);

const DEMO_RFC = [
  '# RFC-0099: Demo specification',
  '',
  '- Status: Proposed',
  '- Created: 2026-12-22',
  '',
  '## Requirements',
  '',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-DEMO-001 | The tool shall emit UTF-8 JSON. [example] |',
  '',
].join('\n');

const RFC0005_ENROLLED = [
  '# RFC-0005: Agent harness',
  '',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-HRN-179 | Canonical rfc-reviewer sources. [example] |',
  '',
].join('\n');

const VALID_RFC_PASS = [
  '## RFC review',
  '',
  'VERDICT: pass',
  'TARGET: rfcs/0099-demo.md',
  'ROUND: 1',
  'OBJECTIONS: 0',
  'CORRECTIONS: 0',
  'UNRESOLVED-FEEDBACK: 0',
].join('\n');

function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!k.startsWith('GIT_') && k !== 'GITHUB_EVENT_PATH' && k !== 'NODE_TEST_CONTEXT') env[k] = v;
  }
  return env;
}

function writeTree(dir: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

function makeTempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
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
  return spawnSync(process.execPath, [PR_CHECK_CLI, '--root', root, ...args], { encoding: 'utf8', env: cleanEnv() });
}

test('REQ-HRN-180 PR-head deletion of agents/prompts/rfc-reviewer.md cannot disable checkPrRfcReview in an enrolled repository', (t) => {
  const dir = makeTempDir(t, 'viewsesh-rfc-enroll-');
  git(dir, ['init', '-q']);

  const base = commitFiles(
    dir,
    {
      '.github/bot-authors.json': BOT_AUTHORS,
      'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: RFC reviewer.\n---\n\n# RFC reviewer\n',
      'rfcs/0005-agent-harness.md': RFC0005_ENROLLED,
      'rfcs/0099-demo.md': DEMO_RFC,
    },
    'chore: base enrolled repo',
  );

  fs.rmSync(path.join(dir, 'agents', 'prompts', 'rfc-reviewer.md'));
  fs.writeFileSync(path.join(dir, 'rfcs', '0099-demo.md'), DEMO_RFC.replace('UTF-8 JSON', 'sorted UTF-8 JSON'), 'utf8');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '-m', 'docs: amend RFC while deleting rfc-reviewer prompt']);
  const head = git(dir, ['rev-parse', 'HEAD']);

  const bodyDir = makeTempDir(t, 'viewsesh-rfc-enroll-body-');
  const missingRfc = path.join(bodyDir, 'missing-rfc.md');
  fs.writeFileSync(
    missingRfc,
    '## Doc review\n\n- `rfcs/0099-demo.md`: pass\n\n## Compliance review\n\nVERDICT: pass\nTARGET: rfcs/0099-demo.md\nAUTHORITIES: RFC-0000\n',
    'utf8',
  );

  const res = runReviewCli(dir, ['--range', `${base}...${head}`, '--body-file', missingRfc]);
  assert.equal(res.status, 1, `deleting agents/prompts/rfc-reviewer.md must NOT disable RFC review: ${res.stdout}${res.stderr}`);
  assert.ok(res.stderr.includes('rfcs/0099-demo.md'), res.stderr);
});

test('REQ-GOV-020 deleted RFC files require ## RFC review and reject EXEMPT: mechanical, and CLI --files without --range rejects EXEMPT: mechanical', (t) => {
  const dir = makeTempDir(t, 'viewsesh-rfc-del-');
  git(dir, ['init', '-q']);

  const base = commitFiles(
    dir,
    {
      '.github/bot-authors.json': BOT_AUTHORS,
      'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: RFC reviewer.\n---\n\n# RFC reviewer\n',
      'rfcs/0099-demo.md': DEMO_RFC,
    },
    'chore: base with RFC-0099',
  );

  git(dir, ['rm', '-q', 'rfcs/0099-demo.md']);
  git(dir, ['commit', '-q', '--no-verify', '-m', 'docs: remove RFC-0099']);
  const delCommit = git(dir, ['rev-parse', 'HEAD']);

  const bodyDir = makeTempDir(t, 'viewsesh-rfc-del-body-');
  const missingBody = path.join(bodyDir, 'missing.md');
  const exemptBody = path.join(bodyDir, 'exempt.md');
  const passBody = path.join(bodyDir, 'pass.md');
  fs.writeFileSync(missingBody, '## Summary\n\nRemoves RFC-0099.\n', 'utf8');
  fs.writeFileSync(exemptBody, `## RFC review\n\nEXEMPT: mechanical ${EM_DASH} cleanup old proposal file\n`, 'utf8');
  fs.writeFileSync(passBody, `${VALID_RFC_PASS}\n`, 'utf8');

  const delMissing = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${delCommit}`, '--body-file', missingBody]);
  assert.equal(delMissing.status, 1, `deleted RFC without ## RFC review must exit 1: ${delMissing.stdout}${delMissing.stderr}`);
  assert.ok(delMissing.stderr.includes('rfcs/0099-demo.md'), delMissing.stderr);

  const delExempt = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${delCommit}`, '--body-file', exemptBody]);
  assert.equal(delExempt.status, 1, `deleted RFC must reject EXEMPT: mechanical: ${delExempt.stdout}${delExempt.stderr}`);
  assert.match(delExempt.stderr, /deleted/i, delExempt.stderr);

  const delPass = runReviewCli(dir, ['--rfc-only', '--range', `${base}...${delCommit}`, '--body-file', passBody]);
  assert.equal(delPass.status, 0, `deleted RFC with VERDICT: pass must exit 0: ${delPass.stdout}${delPass.stderr}`);

  const filesOnlyExempt = runReviewCli(dir, ['--rfc-only', '--files', 'rfcs/0099-demo.md', '--body-file', exemptBody]);
  assert.equal(filesOnlyExempt.status, 1, `CLI --files without --range must reject EXEMPT: mechanical: ${filesOnlyExempt.stdout}${filesOnlyExempt.stderr}`);
  assert.match(filesOnlyExempt.stderr, /--range/i, filesOnlyExempt.stderr);
});

test('REQ-HRN-180 duplicate count lines preserve maximum count and parsePrBody emits zero nearMisses for exact ## RFC review', () => {
  const bodyText = [
    '## Summary',
    'Hardening test.',
    '## RFC review',
    'VERDICT: pass',
    'TARGET: rfcs/0005-agent-harness.md',
    'ROUND: 2',
    'OBJECTIONS: 2',
    'OBJECTIONS: 0',
    'CORRECTIONS: 1',
    'CORRECTIONS: 0',
    'UNRESOLVED-FEEDBACK: 3',
    'UNRESOLVED-FEEDBACK: 0',
  ].join('\n');

  const parsed = parsePrBody(bodyText);
  assert.deepEqual(parsed.nearMisses, [], 'exact ## RFC review must not collide with ## Doc review near-miss');

  const blocks = rfcReviewBlocks(bodyText);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].objections, 2, 'duplicate OBJECTIONS lines must preserve maximum count');
  assert.equal(blocks[0].corrections, 1, 'duplicate CORRECTIONS lines must preserve maximum count');
  assert.equal(blocks[0].unresolvedFeedback, 3, 'duplicate UNRESOLVED-FEEDBACK lines must preserve maximum count');

  const check = checkPrRfcReview({ changedFiles: ['rfcs/0005-agent-harness.md'], prBody: bodyText });
  assert.equal(check.ok, false, 'VERDICT: pass with masked nonzero counts must fail');
});

test('REQ-HRN-180 real pr:preflight wiring enforces ## RFC review even when PR deletes agents/prompts/rfc-reviewer.md', (t) => {
  const bare = fs.realpathSync.native(makeTempDir(t, 'viewsesh-rfc-preflight-origin-'));
  const dir = fs.realpathSync.native(makeTempDir(t, 'viewsesh-rfc-preflight-repo-'));
  git(bare, ['init', '--bare', '-q']);
  git(dir, ['init', '-q']);
  git(dir, ['remote', 'add', 'origin', bare]);

  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const scripts: Record<string, string> = {};
  for (const name of PREFLIGHT_SCRIPTS) scripts[name] = rootPkg.scripts[name];
  for (const srcDir of ['tools/ci/src', 'tools/md-lint/src', 'tools/repo-check/src']) {
    fs.cpSync(path.join(REPO_ROOT, ...srcDir.split('/')), path.join(dir, ...srcDir.split('/')), { recursive: true });
  }
  for (const dataFile of ['agents/risk-tiers.json', '.gitattributes']) {
    const dst = path.join(dir, ...dataFile.split('/'));
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, ...dataFile.split('/')), dst);
  }

  const sessionId = '11111111-2222-4333-8444-555555555555';
  const trailer = `\n\nAssisted-by: antigravity:Gemini-3.1-Pro\nAgent-Session: ${sessionId}\nAgent-Attestation: v=1; harness=antigravity/2.0; model=Gemini-3.1-Pro; env=local; os=darwin-arm64; role=subagent; agent=test; self=harness,model,role,agent`;

  commitFiles(
    dir,
    {
      'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-fixture', private: true, type: 'module', scripts }, null, 2)}\n`,
      '.github/bot-authors.json': BOT_AUTHORS,
      'agents/prompts/rfc-reviewer.md': '---\nname: rfc-reviewer\ndescription: RFC reviewer.\n---\n\n# RFC reviewer\n',
      'rfcs/0005-agent-harness.md': RFC0005_ENROLLED,
      'rfcs/0099-demo.md': DEMO_RFC,
    },
    `chore: base main${trailer}`,
  );
  git(dir, ['push', '-q', 'origin', 'main']);
  git(dir, ['checkout', '-q', '-b', 'feature/rfc-delete-prompt']);

  fs.rmSync(path.join(dir, 'agents', 'prompts', 'rfc-reviewer.md'));
  fs.writeFileSync(path.join(dir, 'rfcs', '0099-demo.md'), DEMO_RFC.replace('UTF-8 JSON', 'canonical UTF-8 JSON'), 'utf8');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '-m', `docs: amend RFC-0099 and delete prompt${trailer}`]);

  const bodyDir = fs.realpathSync.native(makeTempDir(t, 'viewsesh-rfc-preflight-bodies-'));
  const common = [
    '## Summary',
    '',
    'Amends RFC-0099 specification.',
    '',
    'Depends on: none',
    `Agent-Session: ${sessionId}`,
    '',
    '## Test changes',
    '',
    'None',
    '',
    '## Review after',
    '',
    'None',
    '',
    '## Evidence',
    '',
    'Local verification passed cleanly.',
    '',
    '## Doc review',
    '',
    '- `rfcs/0099-demo.md`: pass',
    '',
    '## Compliance review',
    '',
    'VERDICT: pass',
    'TARGET: rfcs/0099-demo.md',
    'AUTHORITIES: RFC-0000, RFC-0005',
  ].join('\n');

  const withoutRfc = path.join(bodyDir, 'without-rfc.md');
  const withRfc = path.join(bodyDir, 'with-rfc.md');
  fs.writeFileSync(withoutRfc, `${common}\n`, 'utf8');
  fs.writeFileSync(withRfc, `${common}\n\n${VALID_RFC_PASS}\n`, 'utf8');

  const failRun = spawnSync(
    process.execPath,
    [PR_PREFLIGHT_CLI, '--root', dir, '--base', 'main', '--title', 'docs: amend RFC-0099', '--body-file', withoutRfc],
    { encoding: 'utf8', env: cleanEnv() },
  );
  assert.equal(failRun.status, 1, `pr:preflight must fail missing ## RFC review even when prompt deleted: ${failRun.stdout}${failRun.stderr}`);
  assert.ok(`${failRun.stdout}${failRun.stderr}`.includes('rfcs/0099-demo.md'), `${failRun.stdout}${failRun.stderr}`);

  const passRun = spawnSync(process.execPath, [PR_PREFLIGHT_CLI, '--root', dir, '--base', 'main', '--title', 'docs: amend RFC-0099', '--body-file', withRfc], {
    encoding: 'utf8',
    env: cleanEnv(),
  });
  assert.equal(passRun.status, 0, `pr:preflight must pass once ## RFC review block is present: ${passRun.stdout}${passRun.stderr}`);
});
