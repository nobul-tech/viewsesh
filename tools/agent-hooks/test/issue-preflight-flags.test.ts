// Unit tests for issue-preflight gh issue create/new and gh issue edit flag
// grammars and branch routing (RFC-0042 REQ-HOK-601, REQ-HOK-602; TC-0042-02;
// D2ffd-006, D40ff-008).
//
// Sensitive test inputs are assembled dynamically at runtime so corpus-guard
// and secret-scan stay clean. Uses an existence-guarded dynamic import so the
// RED commit fails strictly by AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');

interface IssuePreflightInput {
  harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
  surface: 'cli' | 'tui' | 'app' | 'desktop';
  toolKind: 'shell' | 'mcp';
  command?: string;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
}

interface IssuePreflightDecision {
  decision: 'allow' | 'deny' | 'warn-allow';
  operation?: 'create' | 'edit' | 'mcp';
  repoScope?: 'viewsesh' | 'ambiguous';
  ruleIds: string[];
  reason?: string;
  exitCode: number;
}

interface IssuePreflightOptions {
  hookRepoRoot?: string;
}

interface IssuePreflightModule {
  evaluateIssuePreflight(input: IssuePreflightInput, opts?: IssuePreflightOptions): IssuePreflightDecision;
}

async function loadIssuePreflight(): Promise<IssuePreflightModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  return mod as IssuePreflightModule;
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-ip-flags-'): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function cleanEnv(extra: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^GIT_/i.test(k)) continue;
    if (k === 'GH_TOKEN' || k === 'GITHUB_TOKEN' || k === 'GH_REPO' || k === 'VIEWSESH_HOOK_LOG_DIR') continue;
    out[k] = v;
  }
  return { ...out, ...extra };
}

function initViewseshRepo(dir: string, homeDir: string): void {
  const gitEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, GIT_CONFIG_NOSYSTEM: '1' });
  const runGit = (args: string[]): void => {
    execFileSync('git', args, { cwd: dir, env: gitEnv, stdio: 'ignore' });
  };
  runGit(['init', '-b', 'main']);
  runGit(['config', 'user.email', 'info@nobul.tech']);
  runGit(['config', 'user.name', 'viewsesh-test']);
  runGit(['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n', 'utf8');
  runGit(['add', 'README.md']);
  runGit(['commit', '-m', 'chore: init']);
  runGit(['remote', 'add', 'origin', 'https://github.com/nobul-tech/viewsesh.git']);
}

function validTaskBody(opts?: { includeScope?: boolean; includeSession?: boolean }): string {
  const parts = [
    'Condensed: Enforce preflight flag validation for viewsesh GitHub issue creation and editing.',
    '',
    '## Problem',
    '',
    'Issue creation and editing flags need strict local validation before executing gh.',
  ];
  if (opts?.includeScope === true) {
    parts.push('', '## Scope', '', '- **In scope:** Flag grammar validation and branch routing.', '- **Out of scope:** Remote GitHub API calls (#425).');
  }
  parts.push(
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-601`, `REQ-HOK-602`)',
    '- **Features and decisions:** `F-HOK-600`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Exhaustive flag matrix tests pass cleanly across create and edit branches.',
  );
  if (opts?.includeSession !== false) {
    parts.push('', 'Agent-Session: ses_example0000000000000001');
  }
  return `${parts.join('\n')}\n`;
}

function validBugBody(): string {
  return [
    'Condensed: Empty synthetic JSONL files fail ingest instead of logging a clean skip entry.',
    '',
    '## Problem',
    '',
    'Ingesting an empty synthetic transcript raises an unexpected parse failure in core.',
    '',
    '## Steps to reproduce',
    '',
    '1. Create a zero-byte synthetic JSONL file and invoke the CLI ingest command.',
    '',
    '## Expected behaviour',
    '',
    'The adapter logs a clean skipped-empty entry and continues processing the batch.',
    '',
    '## Actual behaviour',
    '',
    'The parser throws an uncaught end-of-input error and aborts the ingest batch.',
    '',
    'Agent-Session: ses_example0000000000000002',
    '',
  ].join('\n');
}

function validFeatureBody(): string {
  return [
    'Condensed: Add a summary flag to the search CLI so scripts can inspect counts without snippets.',
    '',
    '## Problem',
    '',
    'Callers that only need per-session hit counts currently must parse full snippet arrays.',
    '',
    '## Definition of done',
    '',
    '- [ ] Search CLI supports `--summary` with `--json` output and unit tests.',
    '',
    'Agent-Session: ses_example0000000000000003',
    '',
  ].join('\n');
}

function validPlatformAlertBody(): string {
  return [
    'Outcome: platform-failure',
    'Evidence: https://github.com/nobul-tech/viewsesh/actions/runs/1',
    'Action: Inspect the failing macOS check log and repair the regression.',
    'Owner: session commander',
    'Due date: 2027-01-05',
    '',
  ].join('\n');
}

function legacyTaskBodyMissingSpecs(): string {
  return [
    'Condensed: Legacy issue body omitting the Specifications and features heading for cutover testing.',
    '',
    '## Problem',
    '',
    'This synthetic legacy body exercises offline edit forwarding of positional issue numbers.',
    '',
    '## Definition of done',
    '',
    '- [ ] Legacy issue edit forwards --issue-number cleanly.',
    '',
    'Agent-Session: ses_example0000000000000004',
    '',
  ].join('\n');
}

function assertFlagDenied(res: IssuePreflightDecision, label: string, flagPattern: RegExp, expectedExitCode: 1 | 2 = 2): void {
  assert.equal(res.decision, 'deny', `${label}: expected deny, got ${res.decision} (${res.reason ?? ''})`);
  assert.equal(res.exitCode, expectedExitCode, `${label}: expected exitCode ${expectedExitCode}`);
  assert.ok(typeof res.reason === 'string' && res.reason.length > 0, `${label}: expected non-empty reason`);
  assert.match(res.reason, flagPattern, `${label}: reason must name offending flag or rule; got ${res.reason}`);
  assert.match(res.reason, /author/i, `${label}: reason must name owner author`);
  assert.match(res.reason, /npm run check:issue/, `${label}: reason must name npm run check:issue retest`);
}

test('REQ-HOK-601: gh issue create and new accept short, long, attached, separate, comma-separated, URL, and boolean=false spellings across Task, Bug, Feature, and alert exemption', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  fs.writeFileSync(path.join(repo, 'task.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'task-scoped.md'), validTaskBody({ includeScope: true }), 'utf8');
  fs.writeFileSync(path.join(repo, 'task-no-session.md'), validTaskBody({ includeSession: false }), 'utf8');
  fs.writeFileSync(path.join(repo, 'bug.md'), validBugBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'feature.md'), validFeatureBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'alert.md'), validPlatformAlertBody(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  const validCases: Array<{ label: string; cmd: string }> = [
    {
      label: 'long separate Task',
      cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: long separate create" --body-file task.md',
    },
    {
      label: 'gh issue new alias',
      cmd: 'gh issue new --type Task --milestone v0.0 --title "governance: new alias create" --body-file task.md',
    },
    {
      label: 'long attached =value Bug with comma labels and URL deps',
      cmd: 'gh issue create --type=Bug --milestone=v0.1 --title="ingest: skip empty synthetic file" --body-file=bug.md --label=bug,documentation --blocked-by=https://github.com/nobul-tech/viewsesh/issues/420,424 --blocking=https://github.com/nobul-tech/viewsesh/issues/426',
    },
    {
      label: 'short separate flags Feature',
      cmd: 'gh issue create --type Feature -m v0.1 -t "cli: add summary flag" -F feature.md -l enhancement',
    },
    {
      label: 'short attached flags (-tval, -Ffile, -mval, -lval)',
      cmd: 'gh issue create --type Task -mv0.0 -t"governance: short attached create" -Ftask.md -lstructural,documentation',
    },
    {
      label: 'scoped Task with --parent URL and --label rfc',
      cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: scoped child task" --body-file task-scoped.md --label rfc --parent https://github.com/nobul-tech/viewsesh/issues/400',
    },
    {
      label: 'boolean =false spellings (--web=false, --editor=false)',
      cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: boolean false flags" --body-file task.md --web=false --editor=false',
    },
    {
      label: 'Profile 5 automated alert exempt from --require-agent-session',
      cmd: 'gh issue create --type Task --milestone v0.0 --label automated --title "platforms: macOS job failed on main" --body-file alert.md',
    },
  ];

  for (const vc of validCases) {
    const res = run(vc.cmd);
    assert.equal(res.decision, 'allow', `${vc.label} must allow; got ${res.decision}: ${res.reason ?? ''}`);
    assert.equal(res.exitCode, 0, `${vc.label} must exit 0`);
    assert.equal(res.operation, 'create', `${vc.label} must map operation to create`);
    assert.equal(res.repoScope, 'viewsesh', `${vc.label} must set repoScope viewsesh`);
  }

  // Forwarded metadata proof: --label rfc and --parent require ## Scope via issue-lint (ISS-SEC-002).
  const missingScopeRfc = run('gh issue create --type Task --milestone v0.0 --title "governance: rfc without scope" --body-file task.md --label rfc');
  assert.equal(missingScopeRfc.decision, 'deny');
  assert.equal(missingScopeRfc.exitCode, 1);
  assert.ok(missingScopeRfc.ruleIds.includes('ISS-SEC-002'), `expected ISS-SEC-002 from forwarded --label rfc; got ${JSON.stringify(missingScopeRfc.ruleIds)}`);

  const missingScopeParent = run('gh issue create --type Task --milestone v0.0 --title "governance: child without scope" --body-file task.md --parent 400');
  assert.equal(missingScopeParent.decision, 'deny');
  assert.equal(missingScopeParent.exitCode, 1);
  assert.ok(
    missingScopeParent.ruleIds.includes('ISS-SEC-002'),
    `expected ISS-SEC-002 from forwarded --parent; got ${JSON.stringify(missingScopeParent.ruleIds)}`,
  );

  // --require-agent-session proof: Task without Agent-Session fails ISS-PRV-001.
  const noSession = run('gh issue create --type Task --milestone v0.0 --title "governance: missing session footer" --body-file task-no-session.md');
  assert.equal(noSession.decision, 'deny');
  assert.equal(noSession.exitCode, 1);
  assert.ok(noSession.ruleIds.includes('ISS-PRV-001'), `expected ISS-PRV-001 under --require-agent-session; got ${JSON.stringify(noSession.ruleIds)}`);
});

test('REQ-HOK-601: gh issue create and new deny missing, blank, missing-value, repeated, inline, stdin, interactive, template, recover, attach, rfi label, and contradictory dependency flags', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'task.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'other.md'), validTaskBody(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  const base = 'gh issue create --type Task --milestone v0.0 --title "governance: create check" --body-file task.md';
  const deniedCases: Array<{ label: string; cmd: string; pattern: RegExp }> = [
    { label: 'missing --title', cmd: 'gh issue create --type Task --milestone v0.0 --body-file task.md', pattern: /--title|-t/i },
    { label: 'blank --title', cmd: 'gh issue create --type Task --milestone v0.0 --title "   " --body-file task.md', pattern: /--title|-t/i },
    { label: 'blank -t', cmd: 'gh issue create --type Task --milestone v0.0 -t "" --body-file task.md', pattern: /--title|-t/i },
    { label: 'missing-value --title', cmd: 'gh issue create --type Task --milestone v0.0 --body-file task.md --title', pattern: /--title|-t/i },
    { label: 'repeated --title/-t', cmd: `${base} -t "governance: duplicate"`, pattern: /--title|-t/i },
    { label: 'missing --body-file', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: no body"', pattern: /--body-file|-F/i },
    {
      label: 'missing-value --body-file',
      cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: no val" --body-file',
      pattern: /--body-file|-F/i,
    },
    { label: 'repeated --body-file/-F', cmd: `${base} -F other.md`, pattern: /--body-file|-F/i },
    { label: 'missing --type', cmd: 'gh issue create --milestone v0.0 --title "governance: no type" --body-file task.md', pattern: /--type/i },
    { label: 'blank --type', cmd: 'gh issue create --type "" --milestone v0.0 --title "governance: blank type" --body-file task.md', pattern: /--type/i },
    { label: 'missing-value --type', cmd: 'gh issue create --milestone v0.0 --title "governance: mv type" --body-file task.md --type', pattern: /--type/i },
    { label: 'repeated --type', cmd: `${base} --type Bug`, pattern: /--type/i },
    { label: 'missing --milestone', cmd: 'gh issue create --type Task --title "governance: no ms" --body-file task.md', pattern: /--milestone|-m/i },
    {
      label: 'blank --milestone',
      cmd: 'gh issue create --type Task --milestone "  " --title "governance: blank ms" --body-file task.md',
      pattern: /--milestone|-m/i,
    },
    {
      label: 'missing-value --milestone',
      cmd: 'gh issue create --type Task --title "governance: mv ms" --body-file task.md --milestone',
      pattern: /--milestone|-m/i,
    },
    { label: 'repeated --milestone/-m', cmd: `${base} -m v0.1`, pattern: /--milestone|-m/i },
    { label: 'inline --body', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: inline" --body "hello"', pattern: /--body|-b/i },
    { label: 'inline -b', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: inline" -b "hello"', pattern: /--body|-b/i },
    { label: 'inline --body=', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: inline" --body=hello', pattern: /--body|-b/i },
    {
      label: 'gh issue new with inline --body',
      cmd: 'gh issue new --type Task --milestone v0.0 --title "governance: inline" --body "hello"',
      pattern: /--body|-b/i,
    },
    { label: 'stdin -F -', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: stdin" -F -', pattern: /--body-file|-F/i },
    { label: 'stdin --body-file=-', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: stdin" --body-file=-', pattern: /--body-file|-F/i },
    { label: 'stdin -F-', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: stdin" -F-', pattern: /--body-file|-F/i },
    { label: 'interactive --web', cmd: `${base} --web`, pattern: /--web|-w/i },
    { label: 'interactive -w', cmd: `${base} -w`, pattern: /--web|-w/i },
    { label: 'interactive --web=true', cmd: `${base} --web=true`, pattern: /--web|-w/i },
    { label: 'interactive --editor', cmd: `${base} --editor`, pattern: /--editor|-e/i },
    { label: 'interactive -e', cmd: `${base} -e`, pattern: /--editor|-e/i },
    { label: 'interactive --editor=true', cmd: `${base} --editor=true`, pattern: /--editor|-e/i },
    { label: 'forbidden --template', cmd: `${base} --template bug_report.yml`, pattern: /--template|-T/i },
    { label: 'forbidden -T', cmd: `${base} -T bug_report.yml`, pattern: /--template|-T/i },
    { label: 'forbidden --recover', cmd: `${base} --recover state.json`, pattern: /--recover/i },
    { label: 'forbidden --attach', cmd: `${base} --attach screenshot.png`, pattern: /--attach/i },
    { label: 'forbidden --attach=', cmd: `${base} --attach=screenshot.png`, pattern: /--attach/i },
    { label: 'forbidden --label rfi', cmd: `${base} --label rfi`, pattern: /rfi|--label/i },
    { label: 'forbidden comma --label bug,rfi', cmd: `${base} --label "bug,rfi"`, pattern: /rfi|--label/i },
    { label: 'forbidden short -l structural,rfi', cmd: `${base} -l structural,rfi`, pattern: /rfi|--label/i },
    { label: 'contradictory --blocked-by X --blocking X', cmd: `${base} --blocked-by 424 --blocking 424`, pattern: /--blocked-by|--blocking|contradict/i },
    {
      label: 'contradictory comma/URL --blocked-by vs --blocking',
      cmd: `${base} --blocked-by https://github.com/nobul-tech/viewsesh/issues/424,420 --blocking 424,430`,
      pattern: /--blocked-by|--blocking|contradict/i,
    },
  ];

  for (const dc of deniedCases) {
    const res = run(dc.cmd);
    assertFlagDenied(res, dc.label, dc.pattern, 2);
  }
});

test('REQ-HOK-602: gh issue edit routes single-target body-file, title-only with co-occurring metadata, and valid metadata-only positional branches', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  fs.writeFileSync(path.join(repo, 'task.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'task-no-session.md'), validTaskBody({ includeSession: false }), 'utf8');
  fs.writeFileSync(path.join(repo, 'legacy.md'), legacyTaskBodyMissingSpecs(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  // Branch (a): single-target body-file edit (number and full URL).
  for (const cmd of [
    'gh issue edit 500 --body-file task.md',
    'gh issue edit https://github.com/nobul-tech/viewsesh/issues/500 -F task.md --title "governance: edit body and title"',
  ]) {
    const res = run(cmd);
    assert.equal(res.decision, 'allow', `branch (a) valid edit must allow: ${cmd}; reason=${res.reason ?? ''}`);
    assert.equal(res.exitCode, 0);
    assert.equal(res.operation, 'edit');
    assert.equal(res.repoScope, 'viewsesh');
  }

  // Branch (a) enforces --require-agent-session via issue-lint.
  const editNoSession = run('gh issue edit 500 --body-file task-no-session.md');
  assert.equal(editNoSession.decision, 'deny');
  assert.equal(editNoSession.exitCode, 1);
  assert.ok(editNoSession.ruleIds.includes('ISS-PRV-001'));

  // Branch (a) forwards positional --issue-number: legacy issue #100 (<= cutover) downgrades missing H2 to warning (pass), whereas #500 (> cutover) fails ISS-SEC-001.
  const legacyEdit = run('gh issue edit 100 --body-file legacy.md');
  assert.equal(legacyEdit.decision, 'allow', `legacy issue #100 edit should pass when --issue-number 100 is forwarded; reason=${legacyEdit.reason ?? ''}`);
  const postCutoverEdit = run('gh issue edit 500 --body-file legacy.md');
  assert.equal(postCutoverEdit.decision, 'deny', 'post-cutover issue #500 missing Specifications H2 must fail');
  assert.equal(postCutoverEdit.exitCode, 1);
  assert.ok(postCutoverEdit.ruleIds.includes('ISS-SEC-001'));

  // Branch (a) forwards --add-label rfc to issue-lint (requires ## Scope).
  const editAddRfc = run('gh issue edit 500 --body-file task.md --add-label rfc');
  assert.equal(editAddRfc.decision, 'deny');
  assert.equal(editAddRfc.exitCode, 1);
  assert.ok(editAddRfc.ruleIds.includes('ISS-SEC-002'));

  // Branch (b): title-only edit forwards --title, positional --issue-number, and co-occurring metadata to --mode edit-title without requiring --body-file.
  for (const cmd of [
    'gh issue edit 500 --title "governance: tighten edit-title checks"',
    'gh issue edit 500 501 -t "governance: batch title update"',
    'gh issue edit https://github.com/nobul-tech/viewsesh/issues/500 --title "governance: title with metadata" --type Task --milestone v0.0 --add-label structural --add-blocked-by 424 --add-blocking 426 --parent 400 --add-sub-issue 505',
  ]) {
    const res = run(cmd);
    assert.equal(res.decision, 'allow', `branch (b) valid title-only edit must allow: ${cmd}; reason=${res.reason ?? ''}`);
    assert.equal(res.exitCode, 0);
    assert.equal(res.operation, 'edit');
  }

  // Branch (b) rejects bad titles and bad co-occurring metadata forwarded to --mode edit-title.
  const badTitle = run('gh issue edit 500 --title "Missing prefix title"');
  assert.equal(badTitle.decision, 'deny');
  assert.equal(badTitle.exitCode, 1);
  assert.ok(badTitle.ruleIds.includes('ISS-META-002'));

  const plantedEmail = ['al' + 'ice', 'corp-mail.io'].join('@');
  const leakTitle = run(`gh issue edit 500 --title "governance: contact ${plantedEmail} now"`);
  assert.equal(leakTitle.decision, 'deny');
  assert.equal(leakTitle.exitCode, 1);
  assert.ok(leakTitle.ruleIds.includes('ISS-P11-001'));
  assert.equal((leakTitle.reason ?? '').includes(plantedEmail), false, 'edit-title denial must not echo leaked email');

  const badEditTitleMilestone = run('gh issue edit 500 --title "governance: bad milestone" --milestone v9.9');
  assert.equal(badEditTitleMilestone.decision, 'deny');
  assert.equal(badEditTitleMilestone.exitCode, 1);
  assert.ok(badEditTitleMilestone.ruleIds.includes('ISS-META-001'));

  const badEditTitleType = run('gh issue edit 500 --title "governance: bad type" --type Epic');
  assert.equal(badEditTitleType.decision, 'deny');
  assert.equal(badEditTitleType.exitCode, 1);
  assert.ok(badEditTitleType.ruleIds.includes('ISS-META-001'));

  const badEditTitleLabel = run('gh issue edit 500 --title "governance: unmanaged label" --add-label totally-unmanaged-xyz');
  assert.equal(badEditTitleLabel.decision, 'deny');
  assert.equal(badEditTitleLabel.exitCode, 1);
  assert.ok(badEditTitleLabel.ruleIds.includes('ISS-META-003'));

  // Branch (c): pure metadata-only edits pass valid updates without --body-file.
  for (const cmd of [
    'gh issue edit 500 --add-blocking 501',
    'gh issue edit 500 --milestone v0.0',
    'gh issue edit 500 --add-label rfc',
    'gh issue edit 500 501 --add-blocked-by 424 --parent 400',
    'gh issue edit https://github.com/nobul-tech/viewsesh/issues/500 --add-blocking https://github.com/nobul-tech/viewsesh/issues/501',
    'gh issue edit 500 --remove-milestone=false --remove-type=false',
  ]) {
    const res = run(cmd);
    assert.equal(res.decision, 'allow', `branch (c) valid metadata edit must allow: ${cmd}; reason=${res.reason ?? ''}`);
    assert.equal(res.exitCode, 0);
    assert.equal(res.operation, 'edit');
  }
});

test('REQ-HOK-602: gh issue edit enforces forbidden metadata checks consistently across all edit branches and denies multi-target body-file and forbidden forms', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'task.md'), validTaskBody({ includeScope: true }), 'utf8');
  fs.writeFileSync(path.join(repo, 'other.md'), validTaskBody({ includeScope: true }), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  // Consistent forbidden metadata checks across ALL three branches: (a) body-file, (b) title-only, (c) metadata-only.
  const branches: Array<{ name: string; prefix: string }> = [
    { name: 'branch (a) body-file', prefix: 'gh issue edit 500 --body-file task.md' },
    { name: 'branch (b) title-only', prefix: 'gh issue edit 500 --title "governance: edit check"' },
    { name: 'branch (c) metadata-only', prefix: 'gh issue edit 500' },
  ];

  const forbiddenMetadataSuffixes: Array<{ label: string; suffix: string; pattern: RegExp }> = [
    { label: '--add-label rfi', suffix: '--add-label rfi', pattern: /rfi|--add-label/i },
    { label: 'comma --add-label structural,rfi', suffix: '--add-label structural,rfi', pattern: /rfi|--add-label/i },
    { label: '--remove-milestone bare', suffix: '--remove-milestone', pattern: /--remove-milestone|milestone/i },
    { label: '--remove-milestone=true', suffix: '--remove-milestone=true', pattern: /--remove-milestone|milestone/i },
    { label: '--remove-type bare', suffix: '--remove-type', pattern: /--remove-type|type/i },
    { label: '--remove-type=true', suffix: '--remove-type=true', pattern: /--remove-type|type/i },
    { label: 'self-edge --add-blocked-by 500', suffix: '--add-blocked-by 500', pattern: /self|--add-blocked-by|500/i },
    { label: 'self-edge comma --add-blocked-by 424,500', suffix: '--add-blocked-by 424,500', pattern: /self|--add-blocked-by|500/i },
    {
      label: 'self-edge URL --add-blocking',
      suffix: '--add-blocking https://github.com/nobul-tech/viewsesh/issues/500',
      pattern: /self|--add-blocking|500/i,
    },
    { label: 'self-edge --parent 500', suffix: '--parent 500', pattern: /self|--parent|500/i },
    { label: 'self-edge --add-sub-issue 500', suffix: '--add-sub-issue 500', pattern: /self|--add-sub-issue|500/i },
    {
      label: 'contradictory --add-blocked-by X --add-blocking X',
      suffix: '--add-blocked-by 424 --add-blocking 424',
      pattern: /--add-blocked-by|--add-blocking|contradict/i,
    },
    {
      label: 'contradictory URL vs comma list',
      suffix: '--add-blocked-by https://github.com/nobul-tech/viewsesh/issues/424 --add-blocking 420,424',
      pattern: /--add-blocked-by|--add-blocking|contradict/i,
    },
  ];

  for (const branch of branches) {
    for (const fm of forbiddenMetadataSuffixes) {
      const cmd = `${branch.prefix} ${fm.suffix}`;
      const res = run(cmd);
      assert.equal(res.decision, 'deny', `${branch.name} ${fm.label} must deny`);
      assert.ok(res.exitCode === 2 || res.exitCode === 1, `${branch.name} ${fm.label} must return exitCode 2 or 1`);
      if (branch.name.includes('(c)')) {
        assert.equal(res.exitCode, 2, `metadata-only ${fm.label} must deny directly with exitCode 2`);
      }
      assert.ok(typeof res.reason === 'string' && res.reason.length > 0);
      assert.match(res.reason, fm.pattern, `${branch.name} ${fm.label} reason must name violated rule/flag`);
      assert.match(res.reason, /author/i);
      assert.match(res.reason, /npm run check:issue/);
    }
  }

  // Multi-target self-edge across positional targets in (b) and (c), plus URL positional target self-edge.
  for (const cmd of [
    'gh issue edit 500 501 --add-blocking 501',
    'gh issue edit 500 501 --title "governance: multi target self edge" --parent 501',
    'gh issue edit https://github.com/nobul-tech/viewsesh/issues/500 --add-sub-issue 500',
  ]) {
    const res = run(cmd);
    assert.equal(res.decision, 'deny', `multi-target/URL self-edge must deny: ${cmd}`);
  }

  // Branch (a) multi-target --body-file denial and Branch (d) forbidden forms (all exitCode 2).
  const branchDCases: Array<{ label: string; cmd: string; pattern: RegExp }> = [
    { label: 'multi-target numbers --body-file', cmd: 'gh issue edit 500 501 --body-file task.md', pattern: /--body-file|single|target/i },
    {
      label: 'multi-target number + URL -F',
      cmd: 'gh issue edit 500 https://github.com/nobul-tech/viewsesh/issues/501 -F task.md',
      pattern: /--body-file|-F|single|target/i,
    },
    { label: 'inline --body', cmd: 'gh issue edit 500 --body "inline text"', pattern: /--body|-b/i },
    { label: 'inline -b', cmd: 'gh issue edit 500 -b "inline text"', pattern: /--body|-b/i },
    { label: 'inline --body=', cmd: 'gh issue edit 500 --body=inline', pattern: /--body|-b/i },
    { label: 'stdin -F -', cmd: 'gh issue edit 500 -F -', pattern: /--body-file|-F/i },
    { label: 'stdin --body-file=-', cmd: 'gh issue edit 500 --body-file=-', pattern: /--body-file|-F/i },
    { label: 'forbidden --attach', cmd: 'gh issue edit 500 --attach trace.png', pattern: /--attach/i },
    { label: 'repeated --body-file', cmd: 'gh issue edit 500 --body-file task.md -F other.md', pattern: /--body-file|-F/i },
    { label: 'repeated --type', cmd: 'gh issue edit 500 --type Task --type Bug', pattern: /--type/i },
    { label: 'repeated --milestone', cmd: 'gh issue edit 500 --milestone v0.0 -m v0.1', pattern: /--milestone|-m/i },
    { label: 'repeated --title', cmd: 'gh issue edit 500 --title "governance: one" -t "governance: two"', pattern: /--title|-t/i },
    { label: 'missing-value --title', cmd: 'gh issue edit 500 --title', pattern: /--title|-t/i },
    { label: 'blank --title', cmd: 'gh issue edit 500 --title "   "', pattern: /--title|-t/i },
    { label: 'blank -t', cmd: 'gh issue edit 500 -t ""', pattern: /--title|-t/i },
  ];

  for (const dc of branchDCases) {
    const res = run(dc.cmd);
    assertFlagDenied(res, dc.label, dc.pattern, 2);
  }
});

test('REQ-HOK-601: gh issue create rejects shell variable references on --body-file and -F', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  // Plant literal files matching variable token text so only explicit flag-level hasVar denial rejects them with REQ-HOK-601.
  const braceBody = ['$', '{BODY}'].join('');
  for (const name of ['$BODY', braceBody, '%BODY%']) {
    fs.writeFileSync(path.join(repo, name), validTaskBody(), 'utf8');
  }

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  const prefix = 'gh issue create --type Task --milestone v0.0 --title "governance: body file var rejection"';
  for (const [label, flagPart] of [
    ['unquoted --body-file $BODY', '--body-file $BODY'],
    ['double-quoted --body-file "$BODY"', '--body-file "$BODY"'],
    ['inline --body-file=$BODY', '--body-file=$BODY'],
    [`brace --body-file "${braceBody}"`, `--body-file "${braceBody}"`],
    ['short -F $BODY', '-F $BODY'],
    ['attached -F$BODY', '-F$BODY'],
    ['Windows %BODY%', '--body-file %BODY%'],
    ['double-quoted Windows "%BODY%"', '--body-file "%BODY%"'],
  ] as const) {
    const res = run(`${prefix} ${flagPart}`);
    assertFlagDenied(res, `create ${label}`, /variable|--body-file|-F/i, 2);
    assert.ok(res.ruleIds.includes('REQ-HOK-601'), `create ${label} must report REQ-HOK-601; got ${JSON.stringify(res.ruleIds)}`);
  }
});

test('REQ-HOK-602: gh issue edit rejects shell variable references on --body-file and -F', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  const braceBody = ['$', '{BODY}'].join('');
  for (const name of ['$BODY', braceBody, '%BODY%']) {
    fs.writeFileSync(path.join(repo, name), validTaskBody(), 'utf8');
  }

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const run = (command: string) =>
    mod.evaluateIssuePreflight({ harness: 'claude-code', surface: 'cli', toolKind: 'shell', command, cwd: repo, env }, { hookRepoRoot: REPO_ROOT });

  for (const [label, flagPart] of [
    ['unquoted --body-file $BODY', '--body-file $BODY'],
    ['double-quoted --body-file "$BODY"', '--body-file "$BODY"'],
    [`inline --body-file=${braceBody}`, `--body-file=${braceBody}`],
    ['short -F $BODY', '-F $BODY'],
    ['attached -F$BODY', '-F$BODY'],
    ['Windows "%BODY%"', '--body-file "%BODY%"'],
  ] as const) {
    const res = run(`gh issue edit 500 ${flagPart}`);
    assertFlagDenied(res, `edit ${label}`, /variable|--body-file|-F/i, 2);
    assert.ok(res.ruleIds.includes('REQ-HOK-602'), `edit ${label} must report REQ-HOK-602; got ${JSON.stringify(res.ruleIds)}`);
  }
});

test('REQ-HOK-601: create flag parser rejects empty --label segments, invalid short-boolean values, and bundled short value or unknown cluster flags', async (t) => {
  type ParseGhResult =
    | { kind: 'passthrough' }
    | { kind: 'deny'; operation: 'create' | 'edit'; repoScope: 'viewsesh' | 'ambiguous'; ruleId: string; reason: string }
    | { kind: 'intercept'; operation: 'create' | 'edit'; repoScope: 'viewsesh'; effectiveCwd: string; subcommandTokens: unknown[] };
  type FlagResult =
    | { kind: 'deny'; ruleId: 'REQ-HOK-601' | 'REQ-HOK-602'; reason: string }
    | { kind: 'allow-metadata' }
    | { kind: 'lint-body'; mode: 'create' | 'edit'; bodyFileRaw: string; lintArgs: string[] }
    | { kind: 'lint-edit-title'; targetNumbers: number[]; baseLintArgs: string[] };
  type ParseGhFn = (command: string, cwd: string, env: Readonly<Record<string, string | undefined>>) => ParseGhResult;
  type ValidateCreateFn = (tokens: readonly unknown[]) => FlagResult;

  const rawMod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<{
    parseGhIssueShellCommand: ParseGhFn;
    validateCreateFlags: ValidateCreateFn;
  }>;
  const { scanP11 } = (await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts')).href)) as {
    scanP11: (text: string) => Array<{ kind: string; message: string }>;
  };
  assert.equal(typeof rawMod.parseGhIssueShellCommand, 'function', 'issue-preflight/index.ts must export parseGhIssueShellCommand');
  assert.equal(typeof rawMod.validateCreateFlags, 'function', 'issue-preflight/index.ts must export validateCreateFlags');
  const parseGh = rawMod.parseGhIssueShellCommand as ParseGhFn;
  const validateCreateFlags = rawMod.validateCreateFlags as ValidateCreateFn;

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  const runCreateFlags = (cmd: string): FlagResult => {
    const parsed = parseGh(cmd, repo, env);
    assert.equal(parsed.kind, 'intercept', `expected shell command to intercept: ${cmd}; got ${JSON.stringify(parsed)}`);
    if (parsed.kind !== 'intercept') assert.fail(`expected intercept for ${cmd}`);
    assert.equal(parsed.operation, 'create', `expected create operation: ${cmd}`);
    return validateCreateFlags(parsed.subcommandTokens);
  };

  const assertCreateFlagDeny = (cmd: string, label: string): { reason: string; defectBody: string } => {
    const res = runCreateFlags(cmd);
    assert.equal(res.kind, 'deny', `${label}: expected kind === 'deny'; got ${JSON.stringify(res)}`);
    if (res.kind !== 'deny') assert.fail(`${label}: expected deny`);
    assert.equal(res.ruleId, 'REQ-HOK-601', `${label}: expected ruleId REQ-HOK-601; got ${res.ruleId}`);
    assert.match(res.reason, /Owner:\s*author/i, `${label}: reason must name Owner: author; got "${res.reason}"`);
    assert.match(res.reason, /Fix:/i, `${label}: reason must include Fix guidance; got "${res.reason}"`);
    assert.match(res.reason, /npm run check:issue/, `${label}: reason must include npm run check:issue retest; got "${res.reason}"`);
    assert.deepEqual(scanP11(res.reason), [], `${label}: reason must be P11-clean`);
    const beforeOwner = res.reason.split(/\bOwner:/)[0] ?? '';
    const defectBody = beforeOwner.replace(/^.*?\bflags:\s*/i, '').trim();
    assert.ok(defectBody.length > 0, `${label}: expected non-empty defect body; got "${res.reason}"`);
    return { reason: res.reason, defectBody };
  };

  const base = 'gh issue create --type Task --milestone v0.0 --title "governance: create flag validation" --body-file task.md';
  const plantedSecret = ['ghp', '_', '99887766554433221100abcdef1234567890'].join('');

  // 1 & 2: empty --label segments.
  for (const [label, flag] of [
    ['empty --label ""', '--label ""'],
    ['double-comma --label "bug,,rfc"', '--label "bug,,rfc"'],
    ['leading-comma --label ",bug"', '--label ",bug"'],
    ['trailing-comma --label "bug,"', '--label "bug,"'],
  ] as const) {
    const { defectBody } = assertCreateFlagDeny(`${base} ${flag}`, label);
    assert.match(defectBody, /\blabel\b/i, `${label}: defect must name label; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:empty|blank)\b/i, `${label}: defect must state empty/blank reason; got "${defectBody}"`);
  }

  // 3: bundled short boolean -h + short value -b (attached quoted, separate, and planted-secret zero-echo).
  for (const [label, flag] of [
    ['bundled attached -hb"inline"', '-hb"inline"'],
    ['bundled separate -hb inline', '-hb inline'],
    ['bundled secret -hb', `-hb"${plantedSecret}"`],
  ] as const) {
    const { reason, defectBody } = assertCreateFlagDeny(`${base} ${flag}`, label);
    assert.match(defectBody, /--body(?!-file)|-b\b/, `${label}: defect must name --body/-b; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:inline|forbidden)\b/i, `${label}: defect must state inline/forbidden reason; got "${defectBody}"`);
    assert.equal(reason.includes(plantedSecret), false, `${label}: reason must never echo planted secret`);
  }

  // 4: bundled short boolean -h + short value -F stdin (without separate --body-file so missing-body-file cannot mask stdin).
  {
    const { defectBody } = assertCreateFlagDeny(
      'gh issue create --type Task --milestone v0.0 --title "governance: bundled stdin check" -hF-',
      'bundled stdin -hF-',
    );
    assert.match(defectBody, /--body-file|-F\b/, `bundled stdin -hF-: defect must name --body-file/-F; got "${defectBody}"`);
    assert.match(defectBody, /\bstdin\b/i, `bundled stdin -hF-: defect must state stdin reason; got "${defectBody}"`);
    assert.doesNotMatch(defectBody, /missing required --body-file/i, `bundled stdin -hF- must not silently drop -F-; got "${defectBody}"`);
  }

  // 5: bundled short boolean -h + short value -T template.
  {
    const { defectBody } = assertCreateFlagDeny(`${base} -hTbug.yml`, 'bundled template -hTbug.yml');
    assert.match(defectBody, /--template|-T\b/, `bundled template -hTbug.yml: defect must name --template/-T; got "${defectBody}"`);
    assert.match(defectBody, /\bforbidden\b/i, `bundled template -hTbug.yml: defect must state forbidden reason; got "${defectBody}"`);
  }

  // 6: invalid short-boolean =value (-w=bogus and -h=bogus).
  {
    const { defectBody } = assertCreateFlagDeny(`${base} -w=bogus`, 'invalid short-bool -w=bogus');
    assert.match(defectBody, /--web|-w\b/, `invalid short-bool -w=bogus: defect must name --web/-w; got "${defectBody}"`);
    assert.match(defectBody, /\bboolean\b/i, `invalid short-bool -w=bogus: defect must state boolean reason; got "${defectBody}"`);
  }
  {
    const { defectBody } = assertCreateFlagDeny(`${base} -h=bogus`, 'invalid short-bool -h=bogus');
    assert.match(defectBody, /--help|-h\b/, `invalid short-bool -h=bogus: defect must name --help/-h; got "${defectBody}"`);
    assert.match(defectBody, /\bboolean\b/i, `invalid short-bool -h=bogus: defect must state boolean reason; got "${defectBody}"`);
  }

  // 7: unknown short flag inside cluster (-hx).
  {
    const { defectBody } = assertCreateFlagDeny(`${base} -hx`, 'unknown cluster flag -hx');
    assert.match(defectBody, /-x\b/, `unknown cluster flag -hx: defect must name -x; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:unrecognized|unknown|unsupported|invalid)\b/i, `unknown cluster flag -hx: defect must state reason; got "${defectBody}"`);
  }

  // Paired positive clean control: valid create with --label "bug,rfc" and -w=false yields kind === 'lint-body' with both labels forwarded.
  const cleanRes = runCreateFlags(`${base} --label "bug,rfc" -w=false`);
  assert.equal(cleanRes.kind, 'lint-body', `clean create control must return lint-body; got ${JSON.stringify(cleanRes)}`);
  if (cleanRes.kind !== 'lint-body') assert.fail('clean create control must return lint-body');
  assert.equal(cleanRes.mode, 'create');
  assert.equal(cleanRes.bodyFileRaw, 'task.md');
  const forwardedLabels: string[] = [];
  for (let i = 0; i < cleanRes.lintArgs.length - 1; i += 1) {
    if (cleanRes.lintArgs[i] === '--label') forwardedLabels.push(cleanRes.lintArgs[i + 1]);
  }
  assert.deepEqual(forwardedLabels, ['bug', 'rfc'], `clean create control must forward ['bug', 'rfc']; got ${JSON.stringify(cleanRes.lintArgs)}`);
});

test('REQ-HOK-602: edit flag parser rejects empty --add-label segments, invalid short-boolean values, and bundled short value or unknown cluster flags', async (t) => {
  type ParseGhResult =
    | { kind: 'passthrough' }
    | { kind: 'deny'; operation: 'create' | 'edit'; repoScope: 'viewsesh' | 'ambiguous'; ruleId: string; reason: string }
    | { kind: 'intercept'; operation: 'create' | 'edit'; repoScope: 'viewsesh'; effectiveCwd: string; subcommandTokens: unknown[] };
  type FlagResult =
    | { kind: 'deny'; ruleId: 'REQ-HOK-601' | 'REQ-HOK-602'; reason: string }
    | { kind: 'allow-metadata' }
    | { kind: 'lint-body'; mode: 'create' | 'edit'; bodyFileRaw: string; lintArgs: string[] }
    | { kind: 'lint-edit-title'; targetNumbers: number[]; baseLintArgs: string[] };
  type ParseGhFn = (command: string, cwd: string, env: Readonly<Record<string, string | undefined>>) => ParseGhResult;
  type ValidateEditFn = (tokens: readonly unknown[]) => FlagResult;

  const rawMod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<{
    parseGhIssueShellCommand: ParseGhFn;
    validateEditFlags: ValidateEditFn;
  }>;
  const { scanP11 } = (await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts')).href)) as {
    scanP11: (text: string) => Array<{ kind: string; message: string }>;
  };
  assert.equal(typeof rawMod.parseGhIssueShellCommand, 'function', 'issue-preflight/index.ts must export parseGhIssueShellCommand');
  assert.equal(typeof rawMod.validateEditFlags, 'function', 'issue-preflight/index.ts must export validateEditFlags');
  const parseGh = rawMod.parseGhIssueShellCommand as ParseGhFn;
  const validateEditFlags = rawMod.validateEditFlags as ValidateEditFn;

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  const runEditFlags = (cmd: string): FlagResult => {
    const parsed = parseGh(cmd, repo, env);
    assert.equal(parsed.kind, 'intercept', `expected shell command to intercept: ${cmd}; got ${JSON.stringify(parsed)}`);
    if (parsed.kind !== 'intercept') assert.fail(`expected intercept for ${cmd}`);
    assert.equal(parsed.operation, 'edit', `expected edit operation: ${cmd}`);
    return validateEditFlags(parsed.subcommandTokens);
  };

  const assertEditFlagDeny = (cmd: string, label: string): { reason: string; defectBody: string } => {
    const res = runEditFlags(cmd);
    assert.equal(res.kind, 'deny', `${label}: expected kind === 'deny'; got ${JSON.stringify(res)}`);
    if (res.kind !== 'deny') assert.fail(`${label}: expected deny`);
    assert.equal(res.ruleId, 'REQ-HOK-602', `${label}: expected ruleId REQ-HOK-602; got ${res.ruleId}`);
    assert.match(res.reason, /Owner:\s*author/i, `${label}: reason must name Owner: author; got "${res.reason}"`);
    assert.match(res.reason, /Fix:/i, `${label}: reason must include Fix guidance; got "${res.reason}"`);
    assert.match(res.reason, /npm run check:issue/, `${label}: reason must include npm run check:issue retest; got "${res.reason}"`);
    assert.deepEqual(scanP11(res.reason), [], `${label}: reason must be P11-clean`);
    const beforeOwner = res.reason.split(/\bOwner:/)[0] ?? '';
    const defectBody = beforeOwner.replace(/^.*?\bflags:\s*/i, '').trim();
    assert.ok(defectBody.length > 0, `${label}: expected non-empty defect body; got "${res.reason}"`);
    return { reason: res.reason, defectBody };
  };

  const plantedSecret = ['ghp', '_', '11223344556677889900fedcba0987654321'].join('');

  // 1: empty --add-label segments.
  for (const [label, flag] of [
    ['empty --add-label ""', '--add-label ""'],
    ['double-comma --add-label "bug,,rfc"', '--add-label "bug,,rfc"'],
    ['leading-comma --add-label ",bug"', '--add-label ",bug"'],
    ['trailing-comma --add-label "bug,"', '--add-label "bug,"'],
  ] as const) {
    const { defectBody } = assertEditFlagDeny(`gh issue edit 425 ${flag}`, label);
    assert.match(defectBody, /\blabel\b/i, `${label}: defect must name label; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:empty|blank)\b/i, `${label}: defect must state empty/blank reason; got "${defectBody}"`);
  }

  // 2: bundled short boolean -h + short value -b on edit (attached quoted, separate, and planted-secret zero-echo).
  for (const [label, flag] of [
    ['edit bundled attached -hb"inline"', '-hb"inline"'],
    ['edit bundled separate -hb inline', '-hb inline'],
    ['edit bundled secret -hb', `-hb"${plantedSecret}"`],
  ] as const) {
    const { reason, defectBody } = assertEditFlagDeny(`gh issue edit 425 ${flag}`, label);
    assert.match(defectBody, /--body(?!-file)|-b\b/, `${label}: defect must name --body/-b; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:inline|forbidden)\b/i, `${label}: defect must state inline/forbidden reason; got "${defectBody}"`);
    assert.equal(reason.includes(plantedSecret), false, `${label}: reason must never echo planted secret`);
  }

  // 3: invalid short-boolean =value (-w=bogus and -h=bogus) on edit.
  {
    const { defectBody } = assertEditFlagDeny('gh issue edit 425 -w=bogus', 'edit invalid short-bool -w=bogus');
    assert.match(defectBody, /--web|-w\b/, `edit -w=bogus: defect must name --web/-w; got "${defectBody}"`);
    assert.match(defectBody, /\bboolean\b/i, `edit -w=bogus: defect must state boolean reason; got "${defectBody}"`);
  }
  {
    const { defectBody } = assertEditFlagDeny('gh issue edit 425 -h=bogus', 'edit invalid short-bool -h=bogus');
    assert.match(defectBody, /--help|-h\b/, `edit -h=bogus: defect must name --help/-h; got "${defectBody}"`);
    assert.match(defectBody, /\bboolean\b/i, `edit -h=bogus: defect must state boolean reason; got "${defectBody}"`);
  }

  // 4: unknown short flag inside cluster (-hx) on edit.
  {
    const { defectBody } = assertEditFlagDeny('gh issue edit 425 -hx', 'edit unknown cluster flag -hx');
    assert.match(defectBody, /-x\b/, `edit -hx: defect must name -x; got "${defectBody}"`);
    assert.match(defectBody, /\b(?:unrecognized|unknown|unsupported|invalid)\b/i, `edit -hx: defect must state reason; got "${defectBody}"`);
  }

  // Paired positive clean controls: valid metadata-only edit and valid body-file edit with comma-separated --add-label.
  const metaRes = runEditFlags('gh issue edit 425 --add-label "bug,rfc"');
  assert.equal(metaRes.kind, 'allow-metadata', `clean metadata edit must return allow-metadata; got ${JSON.stringify(metaRes)}`);

  const bodyRes = runEditFlags('gh issue edit 425 --body-file notes.md --add-label "bug,rfc"');
  assert.equal(bodyRes.kind, 'lint-body', `clean body-file edit must return lint-body; got ${JSON.stringify(bodyRes)}`);
  if (bodyRes.kind !== 'lint-body') assert.fail('clean body-file edit must return lint-body');
  assert.equal(bodyRes.mode, 'edit');
  assert.equal(bodyRes.bodyFileRaw, 'notes.md');
  const forwardedLabels: string[] = [];
  for (let i = 0; i < bodyRes.lintArgs.length - 1; i += 1) {
    if (bodyRes.lintArgs[i] === '--label') forwardedLabels.push(bodyRes.lintArgs[i + 1]);
  }
  assert.deepEqual(forwardedLabels, ['bug', 'rfc'], `clean body-file edit must forward ['bug', 'rfc']; got ${JSON.stringify(bodyRes.lintArgs)}`);
});
