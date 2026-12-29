// Unit and offline environment tests for issue-preflight shell parsing, repo
// resolution, caps, and subprocess isolation (RFC-0042 REQ-HOK-600; TC-0042-01,
// TC-0042-02; D40ff-008, D65ce-043, D65ce-071, D8326-015, D8326-024).
//
// Sensitive test inputs are assembled dynamically at runtime so corpus-guard
// and secret-scan stay clean. Uses an existence-guarded dynamic import so the
// RED commit fails strictly by AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');

interface IssuePreflightInput {
  harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
  surface: 'cli' | 'tui' | 'app' | 'desktop';
  toolKind: 'shell' | 'mcp';
  command?: string;
  mcpServer?: string;
  mcpTool?: string;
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
  redactedBodyFile?: string;
  totalFindings?: number;
  shortSummary?: string;
}

interface IssuePreflightOptions {
  lintTimeoutMs?: number;
  lintScriptPath?: string;
  hookRepoRoot?: string;
  now?: Date;
  skipLog?: boolean;
  aliasConflict?: boolean;
}

interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface IssuePreflightModule {
  MAX_STDIN_BYTES: number;
  MAX_COMMAND_BYTES: number;
  evaluateIssuePreflight(input: IssuePreflightInput, opts?: IssuePreflightOptions): IssuePreflightDecision;
  runIssuePreflightAdapter(
    via: 'claude' | 'cursor' | 'agy',
    stdin: string | Buffer,
    env?: Readonly<Record<string, string | undefined>>,
    opts?: IssuePreflightOptions,
  ): WireResponse;
}

async function loadIssuePreflight(): Promise<IssuePreflightModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  assert.equal(typeof mod.runIssuePreflightAdapter, 'function', 'issue-preflight/index.ts must export runIssuePreflightAdapter');
  assert.equal(typeof mod.MAX_STDIN_BYTES, 'number', 'issue-preflight/index.ts must export MAX_STDIN_BYTES');
  assert.equal(typeof mod.MAX_COMMAND_BYTES, 'number', 'issue-preflight/index.ts must export MAX_COMMAND_BYTES');
  return mod as IssuePreflightModule;
}

function toPosix(p: string): string {
  return p.split(path.sep).join('/');
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-ip-parse-'): string {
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

function initGitRepo(dir: string, homeDir: string, originUrl?: string): void {
  const gitEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, GIT_CONFIG_NOSYSTEM: '1' });
  const runGit = (args: string[]): void => {
    execFileSync('git', args, { cwd: dir, env: gitEnv, stdio: 'ignore' });
  };
  runGit(['init', '-b', 'main']);
  runGit(['config', 'user.email', 'info@nobul.tech']);
  runGit(['config', 'user.name', 'viewsesh-test']);
  runGit(['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'README.md'), '# synthetic test repo\n', 'utf8');
  runGit(['add', 'README.md']);
  runGit(['commit', '-m', 'chore: init']);
  if (originUrl !== undefined) {
    runGit(['remote', 'add', 'origin', originUrl]);
  }
}

function validTaskBody(): string {
  return [
    'Condensed: Validate gh issue commands locally before publication so malformed issues fail fast.',
    '',
    '## Problem',
    '',
    'Shell commands that mutate GitHub issues need local pre-flight validation against the RFC-0041 schema.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-600`)',
    '- **Features and decisions:** `F-HOK-600`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Preflight parser validates shell commands and routes viewsesh mutations cleanly.',
    '',
    'Agent-Session: ses_example0000000000000001',
    '',
  ].join('\n');
}

function invalidTaskBody(): string {
  return 'This body lacks the required Condensed prefix and headings.\n';
}

function listFilesRecursive(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listFilesRecursive(full));
    else results.push(full);
  }
  return results;
}

test('REQ-HOK-600: quote-aware tokenizer unwraps env, command, exec, VAR=VAL, gh.exe, path-qualified gh, and literal cd/Set-Location/sl/chdir', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const viewseshRepo = path.join(tmp, 'viewsesh-repo');
  const outsideDir = path.join(tmp, 'outside');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(viewseshRepo, { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });
  initGitRepo(viewseshRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');

  fs.writeFileSync(path.join(viewseshRepo, 'body.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(viewseshRepo, 'bad-body.md'), invalidTaskBody(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const repoPosix = toPosix(viewseshRepo);
  const validArgs = '--type Task --milestone v0.0 --title "governance: validate preflight parser" --body-file body.md';
  const badArgs = '--type Task --milestone v0.0 --title "governance: validate preflight parser" --body-file bad-body.md';

  const variants: Array<{ label: string; cwd: string; validCmd: string; invalidCmd: string }> = [
    { label: 'bare gh', cwd: viewseshRepo, validCmd: `gh issue create ${validArgs}`, invalidCmd: `gh issue create ${badArgs}` },
    { label: 'gh.exe', cwd: viewseshRepo, validCmd: `gh.exe issue create ${validArgs}`, invalidCmd: `gh.exe issue create ${badArgs}` },
    {
      label: '/opt/homebrew/bin/gh',
      cwd: viewseshRepo,
      validCmd: `/opt/homebrew/bin/gh issue create ${validArgs}`,
      invalidCmd: `/opt/homebrew/bin/gh issue create ${badArgs}`,
    },
    {
      label: 'quoted Windows path gh.exe',
      cwd: viewseshRepo,
      validCmd: `"C:/Program Files/GitHub CLI/gh.exe" issue create ${validArgs}`,
      invalidCmd: `"C:/Program Files/GitHub CLI/gh.exe" issue create ${badArgs}`,
    },
    { label: 'env wrapper', cwd: viewseshRepo, validCmd: `env gh issue create ${validArgs}`, invalidCmd: `env gh issue create ${badArgs}` },
    {
      label: 'env with flags and assignment',
      cwd: viewseshRepo,
      validCmd: `env -u FOO BAR=1 gh issue create ${validArgs}`,
      invalidCmd: `env -u FOO BAR=1 gh issue create ${badArgs}`,
    },
    { label: 'command wrapper', cwd: viewseshRepo, validCmd: `command gh issue create ${validArgs}`, invalidCmd: `command gh issue create ${badArgs}` },
    { label: 'exec wrapper', cwd: viewseshRepo, validCmd: `exec gh issue create ${validArgs}`, invalidCmd: `exec gh issue create ${badArgs}` },
    {
      label: 'leading VAR=VAL assignments',
      cwd: viewseshRepo,
      validCmd: `FOO=1 BAR="two words" gh issue create ${validArgs}`,
      invalidCmd: `FOO=1 BAR="two words" gh issue create ${badArgs}`,
    },
    {
      label: 'literal cd && gh',
      cwd: outsideDir,
      validCmd: `cd "${repoPosix}" && gh issue create ${validArgs}`,
      invalidCmd: `cd "${repoPosix}" && gh issue create ${badArgs}`,
    },
    {
      label: 'PowerShell Set-Location && gh',
      cwd: outsideDir,
      validCmd: `Set-Location "${repoPosix}" && gh issue create ${validArgs}`,
      invalidCmd: `Set-Location "${repoPosix}" && gh issue create ${badArgs}`,
    },
    {
      label: 'PowerShell sl && gh',
      cwd: outsideDir,
      validCmd: `sl "${repoPosix}" && gh issue create ${validArgs}`,
      invalidCmd: `sl "${repoPosix}" && gh issue create ${badArgs}`,
    },
    {
      label: 'PowerShell chdir && gh',
      cwd: outsideDir,
      validCmd: `chdir "${repoPosix}" && gh issue create ${validArgs}`,
      invalidCmd: `chdir "${repoPosix}" && gh issue create ${badArgs}`,
    },
  ];

  for (const v of variants) {
    const passRes = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: v.validCmd, cwd: v.cwd, env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(passRes.decision, 'allow', `${v.label} valid command must allow: ${passRes.reason ?? ''}`);
    assert.equal(passRes.exitCode, 0, `${v.label} valid command must exit 0`);
    assert.equal(passRes.operation, 'create', `${v.label} must record operation create`);
    assert.equal(passRes.repoScope, 'viewsesh', `${v.label} must resolve repoScope viewsesh`);

    const failRes = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: v.invalidCmd, cwd: v.cwd, env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(failRes.decision, 'deny', `${v.label} invalid body must be intercepted and denied`);
    assert.equal(failRes.exitCode, 1, `${v.label} invalid body must report linter exitCode 1`);
  }

  // Quoted shell metacharacters inside --title stay literal text rather than compound operators.
  const quotedOps = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: keep && and > literal" --body-file body.md',
      cwd: viewseshRepo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(quotedOps.decision, 'allow', `quoted operators in --title must stay literal: ${quotedOps.reason ?? ''}`);
  assert.equal(quotedOps.exitCode, 0);
});

test('REQ-HOK-600: denies compound chains, redirections, tee, subshells, process substitution, variable-expanded cd, and unbalanced quotes', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const viewseshRepo = path.join(tmp, 'viewsesh-repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(viewseshRepo, { recursive: true });
  initGitRepo(viewseshRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');
  fs.writeFileSync(path.join(viewseshRepo, 'body.md'), validTaskBody(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const base = 'gh issue create --type Task --milestone v0.0 --title "governance: compound check" --body-file body.md';
  const repoPosix = toPosix(viewseshRepo);

  const deniedCommands: Array<{ label: string; cmd: string; expectAmbiguous?: boolean }> = [
    { label: 'pre-write cp && gh', cmd: `cp body.md copy.md && ${base}` },
    { label: 'pre-write echo > && gh', cmd: `echo extra > body.md && ${base}` },
    { label: 'semicolon chain', cmd: `true; ${base}` },
    { label: 'or chain', cmd: `false || ${base}` },
    { label: 'cd plus extra non-cd command', cmd: `cd "${repoPosix}" && echo hi && ${base}` },
    { label: 'stdout redirect >', cmd: `${base} > out.txt` },
    { label: 'append redirect >>', cmd: `${base} >> out.txt` },
    { label: 'pipe to tee', cmd: `${base} | tee out.txt` },
    { label: 'unquoted $() subshell', cmd: 'gh issue create --type Task --milestone v0.0 --title $(echo bad) --body-file body.md' },
    { label: 'double-quoted $() subshell', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: $(echo bad)" --body-file body.md' },
    { label: 'backtick subshell', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: `echo bad`" --body-file body.md' },
    { label: 'input process substitution <()', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: procsub" --body-file <(cat body.md)' },
    { label: 'output process substitution >()', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: procsub" --body-file >(cat)' },
    { label: 'variable cd double-quoted', cmd: `cd "$TARGET_REPO" && ${base}`, expectAmbiguous: true },
    { label: 'variable cd bare', cmd: `cd $TARGET_REPO && ${base}`, expectAmbiguous: true },
    { label: 'variable cd braced', cmd: `cd \${TARGET_REPO} && ${base}`, expectAmbiguous: true },
    { label: 'PowerShell variable Set-Location', cmd: `Set-Location $env:TARGET_REPO && ${base}`, expectAmbiguous: true },
    { label: 'unbalanced double quote', cmd: 'gh issue create --type Task --milestone v0.0 --title "governance: unclosed --body-file body.md' },
    { label: 'unbalanced single quote', cmd: "gh issue create --type Task --milestone v0.0 --title 'governance: unclosed --body-file body.md" },
  ];

  for (const item of deniedCommands) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: item.cmd, cwd: viewseshRepo, env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'deny', `${item.label} must deny`);
    assert.equal(res.exitCode, 2, `${item.label} must return semantic exitCode 2`);
    assert.ok(typeof res.reason === 'string' && res.reason.length > 0, `${item.label} must provide diagnostic reason`);
    assert.match(res.reason, /author/i, `${item.label} reason must name owner author (D40ff-008)`);
    assert.match(res.reason, /npm run check:issue/, `${item.label} reason must name npm run check:issue retest`);
    if (item.expectAmbiguous === true) {
      assert.equal(res.repoScope, 'ambiguous', `${item.label} must mark repoScope ambiguous`);
    }
  }
});

test('REQ-HOK-600: repo precedence, case-insensitive normalization, verified foreign pass-through with zero log write, and ambiguous or conflicting repo fail-safe denial', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const foreignLogDir = path.join(tmp, 'foreign-logs');
  const mainLogDir = path.join(tmp, 'main-logs');
  const viewseshRepo = path.join(tmp, 'viewsesh-repo');
  const foreignRepo = path.join(tmp, 'foreign-repo');
  const nonGitDir = path.join(tmp, 'non-git');
  for (const d of [homeDir, viewseshRepo, foreignRepo, nonGitDir]) fs.mkdirSync(d, { recursive: true });
  initGitRepo(viewseshRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');
  initGitRepo(foreignRepo, homeDir, 'https://github.com/nobul-tech/aitools.git');
  fs.writeFileSync(path.join(viewseshRepo, 'body.md'), validTaskBody(), 'utf8');

  // 1) Verified foreign repositories pass through with exit 0, zero decision scope, and zero log write.
  const foreignEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: foreignLogDir });
  const foreignCases: Array<{ label: string; command: string; cwd: string; env: Record<string, string | undefined> }> = [
    {
      label: '-R foreign from viewsesh cwd',
      command: 'gh -R nobul-tech/aitools issue create --title "foreign" --body "inline allowed abroad"',
      cwd: viewseshRepo,
      env: foreignEnv,
    },
    {
      label: '--repo https URL foreign from viewsesh cwd',
      command: 'gh --repo https://github.com/nobul-tech/aitools.git issue create --title "foreign" --body "inline"',
      cwd: viewseshRepo,
      env: foreignEnv,
    },
    {
      label: 'inline GH_REPO foreign from viewsesh cwd',
      command: 'GH_REPO=nobul-tech/aitools gh issue create --title "foreign" --body "inline"',
      cwd: viewseshRepo,
      env: foreignEnv,
    },
    {
      label: 'inherited GH_REPO foreign from viewsesh cwd',
      command: 'gh issue create --title "foreign" --body "inline"',
      cwd: viewseshRepo,
      env: { ...foreignEnv, GH_REPO: 'https://github.com/org/other.git' },
    },
    {
      label: 'foreign cwd origin without -R',
      command: 'gh issue create --title "foreign" --body "inline"',
      cwd: foreignRepo,
      env: foreignEnv,
    },
    {
      label: 'foreign positional URL with matching foreign -R',
      command: 'gh -R nobul-tech/aitools issue edit https://github.com/nobul-tech/aitools/issues/42 --body "inline"',
      cwd: viewseshRepo,
      env: foreignEnv,
    },
  ];

  for (const fc of foreignCases) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: fc.command, cwd: fc.cwd, env: fc.env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'allow', `${fc.label}: verified foreign repo must pass through`);
    assert.equal(res.exitCode, 0, `${fc.label}: verified foreign repo must exit 0`);
    assert.equal(res.repoScope, undefined, `${fc.label}: verified foreign repo must have zero viewsesh/ambiguous repoScope`);
  }
  assert.deepEqual(listFilesRecursive(foreignLogDir), [], 'verified foreign repositories must produce zero compliance log writes (D65ce-071, D8326-015)');

  // 2) Case-insensitive viewsesh normalization intercepts and denies inline --body regardless of cwd.
  const mainEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: mainLogDir });
  const viewseshTargetForms = [
    'gh -R NOBUL-TECH/VIEWSESH issue create --title "governance: test" --body "inline"',
    'gh --repo=https://github.com/Nobul-Tech/Viewsesh.git issue create --title "governance: test" --body "inline"',
    'gh --repo http://github.com/nobul-tech/viewsesh issue create --title "governance: test" --body "inline"',
    'gh -R github.com/nobul-tech/viewsesh.git issue create --title "governance: test" --body "inline"',
    'GH_REPO=NOBUL-TECH/VIEWSESH gh issue create --title "governance: test" --body "inline"',
    'gh -R nobul-tech/viewsesh --repo https://github.com/NOBUL-TECH/viewsesh.git issue create --title "governance: test" --body "inline"',
  ];

  for (const cmd of viewseshTargetForms) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: foreignRepo, env: mainEnv },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'deny', `normalized viewsesh target must intercept: ${cmd}`);
    assert.equal(res.repoScope, 'viewsesh', `normalized viewsesh target must report repoScope viewsesh: ${cmd}`);
  }

  // 3) Ambiguous or conflicting repo targets fail-safe deny (D8326-015).
  const ambiguousCases: Array<{ label: string; command: string; cwd: string }> = [
    {
      label: 'foreign -R masking viewsesh positional URL',
      command: 'gh -R nobul-tech/aitools issue edit https://github.com/nobul-tech/viewsesh/issues/425 --title "governance: test"',
      cwd: foreignRepo,
    },
    {
      label: 'foreign GH_REPO masking viewsesh positional URL',
      command: 'GH_REPO=nobul-tech/aitools gh issue edit https://github.com/nobul-tech/viewsesh/issues/425 --title "governance: test"',
      cwd: foreignRepo,
    },
    {
      label: 'repeated conflicting -R (foreign vs viewsesh)',
      command: 'gh -R nobul-tech/aitools -R nobul-tech/viewsesh issue create --type Task --milestone v0.0 --title "governance: test" --body-file body.md',
      cwd: viewseshRepo,
    },
    {
      label: 'repeated conflicting -R (two different foreign repos)',
      command: 'gh -R org/repo-a --repo org/repo-b issue create --title "x" --body "y"',
      cwd: foreignRepo,
    },
    {
      label: 'mixed multi-repo positional URLs with viewsesh',
      command: 'gh issue edit https://github.com/nobul-tech/aitools/issues/1 https://github.com/nobul-tech/viewsesh/issues/425 --add-label rfc',
      cwd: foreignRepo,
    },
    {
      label: 'variable-expanded -R',
      command: 'gh -R "$REPO" issue create --type Task --milestone v0.0 --title "governance: test" --body-file body.md',
      cwd: viewseshRepo,
    },
    {
      label: 'variable-expanded --repo=',
      command: 'gh --repo=$' + '{REPO} issue create --type Task --milestone v0.0 --title "governance: test" --body-file body.md',
      cwd: viewseshRepo,
    },
    {
      label: 'variable-expanded inline GH_REPO',
      command: 'GH_REPO=$REPO gh issue create --type Task --milestone v0.0 --title "governance: test" --body-file body.md',
      cwd: viewseshRepo,
    },
    {
      label: 'non-git cwd with no -R, GH_REPO, or URL',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: test" --body-file body.md',
      cwd: nonGitDir,
    },
  ];

  for (const ac of ambiguousCases) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: ac.command, cwd: ac.cwd, env: mainEnv },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'deny', `${ac.label} must fail-safe deny`);
    assert.equal(res.exitCode, 2, `${ac.label} must return exitCode 2`);
    assert.equal(res.repoScope, 'ambiguous', `${ac.label} must set repoScope ambiguous`);
    assert.ok(typeof res.reason === 'string' && /author/i.test(res.reason) && /npm run check:issue/.test(res.reason), `${ac.label} diagnostic incomplete`);
  }
});

test('REQ-HOK-600: read-only subcommands pass through and --help/-h passes strictly as bare or =true flag before --', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const viewseshRepo = path.join(tmp, 'viewsesh-repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(viewseshRepo, { recursive: true });
  initGitRepo(viewseshRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  const passThroughCommands = [
    'gh issue view 425 --json number,title,body',
    'gh issue list --milestone v0.0',
    'gh issue status',
    'gh issue comment 425 --body "status update"',
    'gh pr view 100',
    'git status',
    'gh issue create --help',
    'gh issue create -h',
    'gh issue create --help=true',
    'gh issue edit --help',
    'gh issue edit 425 -h',
    'gh issue --help',
  ];

  for (const cmd of passThroughCommands) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: viewseshRepo, env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'allow', `pass-through expected for: ${cmd}`);
    assert.equal(res.exitCode, 0, `exitCode 0 expected for: ${cmd}`);
  }
  assert.deepEqual(listFilesRecursive(logDir), [], 'read-only and valid --help pass-throughs must write zero log entries');

  // Bypass attempts masquerading as help flags MUST be intercepted and denied.
  const helpBypassCommands = [
    'gh issue create --help=false --title "governance: bypass" --body "inline"',
    'gh issue create --title --help --body "inline"',
    'gh issue create -t -h --body "inline"',
    'gh issue edit 500 --body "inline" -- --help',
  ];

  for (const cmd of helpBypassCommands) {
    const res = mod.evaluateIssuePreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: viewseshRepo, env },
      { hookRepoRoot: REPO_ROOT },
    );
    assert.equal(res.decision, 'deny', `help bypass attempt must be intercepted and denied: ${cmd}`);
    assert.equal(res.exitCode, 2, `help bypass attempt must deny with exitCode 2: ${cmd}`);
  }
});

test('REQ-HOK-600: caps extracted command at 65,536 bytes and raw stdin at 1,048,576 bytes', async (t) => {
  const mod = await loadIssuePreflight();
  assert.equal(mod.MAX_COMMAND_BYTES, 65_536);
  assert.equal(mod.MAX_STDIN_BYTES, 1_048_576);

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const viewseshRepo = path.join(tmp, 'viewsesh-repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(viewseshRepo, { recursive: true });
  initGitRepo(viewseshRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');
  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  // Oversized command (> 65,536 bytes) denies directing author to use --body-file.
  const oversizedCmd = `gh issue create --type Task --milestone v0.0 --title "governance: huge" --body "${'x'.repeat(65_600)}"`;
  assert.ok(Buffer.byteLength(oversizedCmd, 'utf8') > mod.MAX_COMMAND_BYTES);
  const cmdRes = mod.evaluateIssuePreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: oversizedCmd, cwd: viewseshRepo, env },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(cmdRes.decision, 'deny');
  assert.equal(cmdRes.exitCode, 2);
  assert.ok(typeof cmdRes.reason === 'string');
  assert.match(cmdRes.reason, /author/i);
  assert.match(cmdRes.reason, /--body-file/);
  assert.match(cmdRes.reason, /npm run check:issue/);

  // Oversized raw stdin (> 1,048,576 bytes) fails open with sanitized warning naming hook maintainer and npm run check.
  const oversizedPayload = Buffer.from(
    JSON.stringify({ tool_name: 'Bash', tool_input: { command: `gh issue create --body "${'a'.repeat(1_050_000)}"` }, cwd: viewseshRepo }),
    'utf8',
  );
  assert.ok(oversizedPayload.length > mod.MAX_STDIN_BYTES);

  for (const via of ['claude', 'agy'] as const) {
    const wire = mod.runIssuePreflightAdapter(via, oversizedPayload, env, { hookRepoRoot: REPO_ROOT });
    assert.equal(wire.exitCode, 0, `${via} oversized stdin must fail open with exit 0`);
    assert.equal(wire.stdout, '', `${via} oversized stdin fail-open must keep stdout empty`);
    assert.match(wire.stderr, /hook maintainer/i, `${via} oversized stdin warning must name hook maintainer`);
    assert.match(wire.stderr, /npm run check/, `${via} oversized stdin warning must name npm run check`);
    assert.ok(Buffer.byteLength(wire.stderr, 'utf8') <= 7_168, `${via} oversized stdin warning must stay bounded`);
  }
});

test('REQ-HOK-600 environment: real issue-preflight CLI subprocess across disposable repo, linked worktree, gh.exe, stripped GIT_*/GH_TOKEN/GITHUB_TOKEN, and zero subshell', async (t) => {
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  await loadIssuePreflight();

  const tmp = makeTempDir(t, 'viewsesh-ip-env600-');
  const homeDir = path.join(tmp, 'home');
  const mainRepo = path.join(tmp, 'main-repo');
  const worktreeDir = path.join(tmp, 'linked-wt');
  const outsideDir = path.join(tmp, 'outside');
  const logDir = path.join(tmp, 'hook-logs');
  const foreignLogDir = path.join(tmp, 'foreign-hook-logs');
  for (const d of [homeDir, mainRepo, outsideDir]) fs.mkdirSync(d, { recursive: true });

  initGitRepo(mainRepo, homeDir, 'https://github.com/nobul-tech/viewsesh.git');
  execFileSync('git', ['worktree', 'add', '-b', 'wt-test', worktreeDir, 'main'], {
    cwd: mainRepo,
    env: cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, GIT_CONFIG_NOSYSTEM: '1' }),
    stdio: 'ignore',
  });
  t.after(() => {
    try {
      execFileSync('git', ['worktree', 'remove', '--force', worktreeDir], {
        cwd: mainRepo,
        env: cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, GIT_CONFIG_NOSYSTEM: '1' }),
        stdio: 'ignore',
      });
    } catch {
      // Temp directory removal cleans up if worktree already removed.
    }
  });

  fs.writeFileSync(path.join(worktreeDir, 'body.md'), validTaskBody(), 'utf8');
  const wtPosix = toPosix(worktreeDir);
  const baseEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  const runCli = (command: string, cwd: string, env: Record<string, string | undefined>) =>
    spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
      cwd: REPO_ROOT,
      env,
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd }),
      encoding: 'utf8',
      timeout: 20_000,
    });

  // 1) Literal cd into linked worktree + valid body passes via real subprocess.
  const wtOk = runCli(
    `cd "${wtPosix}" && gh issue create --type Task --milestone v0.0 --title "governance: worktree preflight check" --body-file body.md`,
    outsideDir,
    baseEnv,
  );
  assert.equal(wtOk.error, undefined);
  assert.equal(wtOk.status, 0, `linked worktree cd && gh must allow; stderr=${wtOk.stderr}`);
  assert.equal(wtOk.stdout, '');

  // 2) gh.exe inside linked worktree passes.
  const exeOk = runCli(
    'gh.exe issue create --type Task --milestone v0.0 --title "governance: win exe preflight check" --body-file body.md',
    worktreeDir,
    baseEnv,
  );
  assert.equal(exeOk.status, 0, `gh.exe in worktree must allow; stderr=${exeOk.stderr}`);

  // 3) Denied forms exit 2 via real CLI subprocess.
  const deniedSubprocessCmds = [
    'cp body.md copy.md && gh issue create --type Task --milestone v0.0 --title "governance: toctou" --body-file copy.md',
    'gh issue create --type Task --milestone v0.0 --title "governance: procsub" --body-file <(cat body.md)',
    'cd "$UNRESOLVED_DIR" && gh issue create --type Task --milestone v0.0 --title "governance: var cd" --body-file body.md',
    'gh -R nobul-tech/aitools issue edit https://github.com/nobul-tech/viewsesh/issues/425 --title "governance: masked url"',
    'gh issue create --help=false --title "governance: help false" --body "inline"',
  ];
  for (const cmd of deniedSubprocessCmds) {
    const r = runCli(cmd, worktreeDir, baseEnv);
    assert.equal(r.status, 2, `expected exit 2 for denied command: ${cmd}; stderr=${r.stderr}`);
    assert.equal(r.stdout, '');
    assert.ok(r.stderr.length > 0);
  }

  // 4) Verified foreign -R and GH_REPO pass through with zero log write.
  const foreignEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: foreignLogDir });
  for (const cmd of [
    'gh -R nobul-tech/aitools issue create --title "foreign" --body "inline"',
    'GH_REPO=nobul-tech/aitools gh issue create --title "foreign" --body "inline"',
  ]) {
    const r = runCli(cmd, worktreeDir, foreignEnv);
    assert.equal(r.status, 0, `foreign repo must pass through: ${cmd}; stderr=${r.stderr}`);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr, '');
  }
  assert.deepEqual(listFilesRecursive(foreignLogDir), [], 'foreign repo subprocess must write zero log files');

  // 5) Child issue-lint receives stripped GIT_*/GH_TOKEN/GITHUB_TOKEN and literal argv (zero subshell).
  const probeOutPath = path.join(tmp, 'probe-env.json');
  const probeScriptPath = path.join(tmp, 'probe-lint.mjs');
  fs.writeFileSync(
    probeScriptPath,
    [
      "import fs from 'node:fs';",
      'const gitKeys = Object.keys(process.env).filter((k) => /^GIT_/i.test(k));',
      `fs.writeFileSync(${JSON.stringify(probeOutPath)}, JSON.stringify({`,
      '  argv: process.argv.slice(2),',
      '  gitKeys,',
      "  hasGhToken: 'GH_TOKEN' in process.env,",
      "  hasGithubToken: 'GITHUB_TOKEN' in process.env,",
      '}), "utf8");',
      'process.stdout.write(JSON.stringify({ schemaVersion: 1, status: "pass", profile: 3, authorClass: "internal", findings: [] }) + "\\n");',
    ].join('\n'),
    'utf8',
  );

  const syntheticGhTok = ['gh', 'p_', 'viewseshsynthetic00001'].join('');
  const syntheticGithubTok = ['gh', 's_', 'viewseshsynthetic00002'].join('');
  const literalTitle = "governance: preserve %PATH% and 'single' safely";
  const poisonedEnv = cleanEnv({
    HOME: homeDir,
    USERPROFILE: homeDir,
    VIEWSESH_HOOK_LOG_DIR: logDir,
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: probeScriptPath,
    GIT_DIR: '/synthetic/poison-git-dir',
    GIT_WORK_TREE: '/synthetic/poison-work-tree',
    GH_TOKEN: syntheticGhTok,
    GITHUB_TOKEN: syntheticGithubTok,
  });

  const probeRes = runCli(
    `gh -R nobul-tech/viewsesh issue create --type Task --milestone v0.0 --title "${literalTitle}" --body-file body.md`,
    worktreeDir,
    poisonedEnv,
  );
  assert.equal(probeRes.status, 0, `probe child invocation must allow; stderr=${probeRes.stderr}`);
  assert.equal(fs.existsSync(probeOutPath), true, 'child probe script must execute');
  const captured = JSON.parse(fs.readFileSync(probeOutPath, 'utf8')) as {
    argv: string[];
    gitKeys: string[];
    hasGhToken: boolean;
    hasGithubToken: boolean;
  };
  assert.deepEqual(captured.gitKeys, [], 'child issue-lint must receive zero GIT_* env vars');
  assert.equal(captured.hasGhToken, false, 'child issue-lint must strip GH_TOKEN');
  assert.equal(captured.hasGithubToken, false, 'child issue-lint must strip GITHUB_TOKEN');
  const titleIdx = captured.argv.indexOf('--title');
  assert.ok(titleIdx !== -1, 'child issue-lint argv must carry --title');
  assert.equal(captured.argv[titleIdx + 1], literalTitle, 'child issue-lint must receive exact literal title via argv with zero subshell expansion');
});
