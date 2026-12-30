// Conformance and environment tests for RFC-0042 five-harness issue-preflight
// adapters and GitHub MCP single-path denies (REQ-HOK-605, REQ-HOK-606;
// TC-0042-01, TC-0042-02; D2ffd-006, D1062-004).
//
// Uses existence-guarded dynamic imports so RED commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and GREEN passes without modifying this file.
// Every test isolates VIEWSESH_HOOK_LOG_DIR and strips GIT_*/GH_TOKEN/GITHUB_TOKEN
// so running without test-isolation.ts never touches the real .git/viewsesh/.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');
const CODEX_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'codex.ts');
const SYNC_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-sync', 'src', 'sync.ts');
const HARNESS_HOOKS_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'harness-hooks.ts');
const HARNESS_PERMS_MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'harness-permissions.ts');
const REPO_SETTINGS_SCHEMA_PATH = path.join(REPO_ROOT, 'tools', 'repo-settings', 'src', 'schema.ts');

type IssuePreflightHarness = 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
type IssuePreflightSurface = 'cli' | 'tui' | 'app' | 'desktop';
type IssuePreflightOperation = 'create' | 'edit' | 'mcp';

interface IssuePreflightInput {
  harness: IssuePreflightHarness;
  surface: IssuePreflightSurface;
  toolKind: 'shell' | 'mcp';
  command?: string;
  mcpServer?: string;
  mcpTool?: string;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
}

interface IssuePreflightDecision {
  decision: 'allow' | 'deny' | 'warn-allow';
  operation?: IssuePreflightOperation;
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
  overrideWireForTest?: WireResponse;
}

interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface IssuePreflightCoreModule {
  MAX_STDIN_BYTES: number;
  MAX_WIRE_PAYLOAD_BYTES: number;
  MAX_CURSOR_USER_MESSAGE_BYTES: number;
  MAX_COMBINED_OUTPUT_BYTES: number;
  evaluateIssuePreflight(input: IssuePreflightInput, opts?: IssuePreflightOptions): IssuePreflightDecision;
  runIssuePreflightAdapter(
    via: 'claude' | 'cursor' | 'agy',
    stdin: string | Buffer,
    env?: Readonly<Record<string, string | undefined>>,
    opts?: IssuePreflightOptions,
  ): WireResponse;
  formatWireResponse(
    via: 'claude' | 'cursor' | 'agy' | 'codex',
    decision: IssuePreflightDecision,
    context?: { cursorEvent?: 'preToolUse' | 'beforeShellExecution' },
  ): WireResponse;
}

interface IssuePreflightCliModule {
  main(
    argv: string[],
    env: Readonly<Record<string, string | undefined>>,
    readStdinBuf: () => Buffer,
    write: (s: string) => void,
    writeErr: (s: string) => void,
  ): number;
}

async function loadCore(): Promise<IssuePreflightCoreModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightCoreModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  assert.equal(typeof mod.runIssuePreflightAdapter, 'function', 'issue-preflight/index.ts must export runIssuePreflightAdapter');
  assert.equal(typeof mod.formatWireResponse, 'function', 'issue-preflight/index.ts must export formatWireResponse');
  assert.equal(mod.MAX_STDIN_BYTES, 1_048_576, 'MAX_STDIN_BYTES must be 1 MiB (1,048,576)');
  assert.equal(mod.MAX_WIRE_PAYLOAD_BYTES, 7_168, 'MAX_WIRE_PAYLOAD_BYTES must be 7,168');
  assert.equal(mod.MAX_CURSOR_USER_MESSAGE_BYTES, 200, 'MAX_CURSOR_USER_MESSAGE_BYTES must be 200');
  assert.equal(mod.MAX_COMBINED_OUTPUT_BYTES, 8_192, 'MAX_COMBINED_OUTPUT_BYTES must be 8,192');
  return mod as IssuePreflightCoreModule;
}

async function loadCli(): Promise<IssuePreflightCliModule> {
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CLI_MOD_PATH).href)) as Partial<IssuePreflightCliModule>;
  assert.equal(typeof mod.main, 'function', 'issue-preflight.ts must export main');
  return mod as IssuePreflightCliModule;
}

function validTaskBody(): string {
  return [
    'Condensed: Add offline issue preflight hook adapters across supported harnesses with bounded diagnostics.',
    '',
    '## Problem',
    '',
    'Agents can submit malformed GitHub issues before workflow checks run when local preflight hooks are absent.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-605`, `REQ-HOK-606`)',
    '- **Features and decisions:** `F-HOK-601`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Five-harness adapters and GitHub MCP denies pass unit and environment verification.',
    '',
    'Agent-Session: ses_example0000000000000001',
    '',
  ].join('\n');
}

function stripJsoncComments(raw: string): string {
  let out = '';
  let inString = false;
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < raw.length) {
        out += raw[i + 1];
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '/') {
      i += 2;
      while (i < raw.length && raw[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '*') {
      i += 2;
      while (i + 1 < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function makeFixtureRepo(t: TestContext, remoteUrl = 'https://github.com/nobul-tech/viewsesh.git') {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ip-adapters-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(dir, 'repo');
  const home = path.join(dir, 'home');
  const logDir = path.join(dir, 'hook-logs');
  const outside = path.join(dir, 'outside');
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(outside, { recursive: true });

  const env: Record<string, string | undefined> = {
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(home, '.codex'),
    TMPDIR: dir,
    TEMP: dir,
    TMP: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    VIEWSESH_HOOK_LOG_DIR: logDir,
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };

  const git = (...args: string[]): string => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('remote', 'add', 'origin', remoteUrl);
  const writeRel = (rel: string, content: string): string => {
    const full = path.join(cwd, ...rel.split('/'));
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
    return full;
  };
  writeRel('agents/gate-modes.json', JSON.stringify({ 'test-first': 'enforce' }));
  writeRel('docs/design-principles.md', '# Synthetic principles\n');
  writeRel('AGENTS.md', '# Fixture guide\n');
  git('add', 'agents', 'docs', 'AGENTS.md');
  git('-c', 'user.name=viewsesh-test', '-c', 'user.email=viewsesh-test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'test: fixture base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  const validBodyFile = writeRel('.scratch/issue-body.md', validTaskBody());
  return { dir, cwd, home, logDir, outside, env, writeRel, validBodyFile };
}

function readLogRecords(logDir: string): Array<Record<string, unknown>> {
  if (!fs.existsSync(logDir)) return [];
  const files = fs
    .readdirSync(logDir)
    .filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
    .sort();
  const records: Array<Record<string, unknown>> = [];
  for (const f of files) {
    const raw = fs.readFileSync(path.join(logDir, f), 'utf8').trim();
    if (raw === '') continue;
    for (const line of raw.split('\n')) {
      records.push(JSON.parse(line) as Record<string, unknown>);
    }
  }
  return records;
}

function runCliCapture(cli: IssuePreflightCliModule, argv: string[], stdin: string | Buffer, env: Record<string, string | undefined>): WireResponse {
  const out: string[] = [];
  const err: string[] = [];
  const buf = Buffer.isBuffer(stdin) ? stdin : Buffer.from(stdin, 'utf8');
  const exitCode = cli.main(
    argv,
    env,
    () => buf,
    (s) => out.push(s),
    (s) => err.push(s),
  );
  return { exitCode, stdout: out.join(''), stderr: err.join('') };
}

test('REQ-HOK-605 Claude Code Bash and PowerShell recorded payloads enforce exit-2 stderr deny, exit-0 empty allow, and command alias precedence', async (t) => {
  const core = await loadCore();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  const bashDenyPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "governance: test" --body "inline body"' },
    cwd: fx.cwd,
  });
  const bashDeny = core.runIssuePreflightAdapter('claude', bashDenyPayload, fx.env, opts);
  assert.equal(bashDeny.exitCode, 2, 'Claude Bash deny must exit 2');
  assert.equal(bashDeny.stdout, '', 'Claude Bash deny must leave stdout empty');
  assert.ok(bashDeny.stderr.endsWith('\n') && bashDeny.stderr.length > 0, 'Claude Bash deny must print diagnostic on stderr');
  assert.ok(Buffer.byteLength(bashDeny.stderr, 'utf8') <= core.MAX_WIRE_PAYLOAD_BYTES, 'Claude deny payload must stay <= 7,168 bytes');
  assert.match(bashDeny.stderr, /--body-file/, 'Claude deny must direct --body-file repair');
  assert.match(bashDeny.stderr, /npm run check:issue/, 'Claude deny must include retest command');

  const pwshDenyPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'PowerShell',
    tool_input: { command: 'gh.exe issue create --title "governance: win" --body "inline"' },
    cwd: fx.cwd,
  });
  const pwshDeny = core.runIssuePreflightAdapter('claude', pwshDenyPayload, fx.env, opts);
  assert.equal(pwshDeny.exitCode, 2, 'Claude PowerShell deny must exit 2');
  assert.equal(pwshDeny.stdout, '', 'Claude PowerShell deny must leave stdout empty');
  assert.ok(pwshDeny.stderr.length > 0, 'Claude PowerShell deny must print stderr reason');

  const bashAllowPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: {
      command: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
    },
    cwd: fx.cwd,
  });
  const bashAllow = core.runIssuePreflightAdapter('claude', bashAllowPayload, fx.env, opts);
  assert.equal(bashAllow.exitCode, 0, `valid Bash create must exit 0; stderr=${bashAllow.stderr}`);
  assert.equal(bashAllow.stdout, '', 'Claude allow must emit empty stdout');
  assert.equal(bashAllow.stderr, '', 'Claude allow must emit empty stderr');

  const pwshReadPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'PowerShell',
    tool_input: { command: 'gh issue view 425 --json number,title' },
    cwd: fx.cwd,
  });
  const pwshRead = core.runIssuePreflightAdapter('claude', pwshReadPayload, fx.env, opts);
  assert.equal(pwshRead.exitCode, 0, 'benign PowerShell gh issue view must allow');
  assert.equal(pwshRead.stdout, '', 'benign allow must emit empty stdout');
  assert.equal(pwshRead.stderr, '', 'benign allow must emit empty stderr');

  // Alias precedence conflict: primary tool_input.command wins over top-level fallback command and logs a record.
  const beforeCount = readLogRecords(fx.logDir).length;
  const conflictPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "primary" --body "inline"' },
    command: 'gh issue view 425',
    cwd: fx.cwd,
  });
  const conflictRes = core.runIssuePreflightAdapter('claude', conflictPayload, fx.env, opts);
  assert.equal(conflictRes.exitCode, 2, 'primary tool_input.command must win over fallback command');
  assert.ok(readLogRecords(fx.logDir).length > beforeCount, 'alias conflict must be logged to issue-preflight JSONL');

  // Fallback command key works when tool_input.command is absent.
  const fallbackPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    command: 'gh issue create --title "fallback" --body "inline"',
    cwd: fx.cwd,
  });
  const fallbackRes = core.runIssuePreflightAdapter('claude', fallbackPayload, fx.env, opts);
  assert.equal(fallbackRes.exitCode, 2, 'fallback top-level command must still be enforced when tool_input.command is absent');
});

test('REQ-HOK-605 Cursor run_terminal_command PreToolUse, beforeShellExecution JSON deny with 200-byte user_message cap, and cursor_version dedup', async (t) => {
  const core = await loadCore();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  // Cursor beforeShellExecution maps semantic exitCode to wire exit 0 + JSON { permission, user_message <= 200 B, agent_message }.
  const bseDenyPayload = JSON.stringify({
    hook_event_name: 'beforeShellExecution',
    cursor_version: '2.4.0',
    command: 'gh issue create --title "governance: bad" --body "inline" --web --editor --attach a.png',
    cwd: fx.cwd,
  });
  const bseDeny = core.runIssuePreflightAdapter('cursor', bseDenyPayload, fx.env, opts);
  assert.equal(bseDeny.exitCode, 0, 'Cursor beforeShellExecution deny must exit 0 with JSON stdout');
  assert.equal(bseDeny.stderr, '', 'Cursor beforeShellExecution deny must keep stderr empty');
  assert.ok(bseDeny.stdout.endsWith('\n'), 'Cursor beforeShellExecution JSON must end with LF');
  assert.ok(Buffer.byteLength(bseDeny.stdout, 'utf8') <= core.MAX_WIRE_PAYLOAD_BYTES, 'Cursor beforeShellExecution serialized JSON must stay <= 7,168 bytes');
  const parsed = JSON.parse(bseDeny.stdout) as Record<string, unknown>;
  assert.equal(parsed.permission, 'deny', 'Cursor beforeShellExecution must emit permission: "deny"');
  assert.equal(typeof parsed.user_message, 'string', 'Cursor beforeShellExecution must include user_message');
  assert.equal(typeof parsed.agent_message, 'string', 'Cursor beforeShellExecution must include agent_message');
  assert.ok(
    Buffer.byteLength(parsed.user_message as string, 'utf8') <= core.MAX_CURSOR_USER_MESSAGE_BYTES,
    `user_message must be <= 200 bytes; got ${Buffer.byteLength(parsed.user_message as string, 'utf8')}`,
  );
  assert.match(parsed.agent_message as string, /--body-file/, 'agent_message must guide --body-file repair');
  assert.match(parsed.agent_message as string, /npm run check:issue/, 'agent_message must cite npm run check:issue');

  // Cursor beforeShellExecution allow on valid --body-file command.
  const bseAllowPayload = JSON.stringify({
    hook_event_name: 'beforeShellExecution',
    cursor_version: '2.4.0',
    command: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
    cwd: fx.cwd,
  });
  const bseAllow = core.runIssuePreflightAdapter('cursor', bseAllowPayload, fx.env, opts);
  assert.equal(bseAllow.exitCode, 0, `Cursor beforeShellExecution valid create must allow; out=${bseAllow.stdout} err=${bseAllow.stderr}`);
  assert.equal(bseAllow.stdout, '', 'Cursor allow must emit empty stdout');
  assert.equal(bseAllow.stderr, '', 'Cursor allow must emit empty stderr');

  // Cursor PreToolUse run_terminal_command uses exit 2 + stderr.
  const preToolPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    cursor_version: '2.4.0',
    tool_name: 'run_terminal_command',
    tool_input: { command: 'gh issue create --title "x" --body "inline"' },
    cwd: fx.cwd,
  });
  const preToolDeny = core.runIssuePreflightAdapter('cursor', preToolPayload, fx.env, opts);
  assert.equal(preToolDeny.exitCode, 2, 'Cursor PreToolUse run_terminal_command deny must exit 2');
  assert.equal(preToolDeny.stdout, '', 'Cursor PreToolUse deny must emit empty stdout');
  assert.ok(preToolDeny.stderr.length > 0 && Buffer.byteLength(preToolDeny.stderr, 'utf8') <= core.MAX_WIRE_PAYLOAD_BYTES);

  // REQ-HRN-025 deduplication: cursor_version suppresses duplicate fire under --via claude with zero log write.
  const beforeDedup = readLogRecords(fx.logDir).length;
  const dedupRes = core.runIssuePreflightAdapter('claude', preToolPayload, fx.env, opts);
  assert.equal(dedupRes.exitCode, 0, 'cursor_version payload under --via claude must suppress duplicate fire');
  assert.equal(dedupRes.stdout, '', 'suppressed duplicate must emit empty stdout');
  assert.equal(dedupRes.stderr, '', 'suppressed duplicate must emit empty stderr');
  assert.equal(readLogRecords(fx.logDir).length, beforeDedup, 'suppressed duplicate must not append compliance logs');
});

test('REQ-HOK-605 Antigravity run_command empty-string allow, REQ-HRN-287 JSON deny, CommandLine precedence, and OpenCode pure TS core export', async (t) => {
  const core = await loadCore();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  // Antigravity allow emits strictly empty "" (not "{}") on stdout (REQ-HRN-287).
  const agyAllowPayload = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-1',
    rootConversationId: 'conv-1',
    cwd: fx.cwd,
    toolCall: {
      id: 'tc-allow',
      name: 'run_command',
      args: {
        CommandLine: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
      },
    },
  });
  const agyAllow = core.runIssuePreflightAdapter('agy', agyAllowPayload, fx.env, opts);
  assert.equal(agyAllow.exitCode, 0, `Antigravity valid create must allow; stdout=${agyAllow.stdout} stderr=${agyAllow.stderr}`);
  assert.equal(agyAllow.stdout, '', 'Antigravity allow must emit strictly empty stdout ""');
  assert.equal(agyAllow.stderr, '', 'Antigravity allow must emit empty stderr');

  // Antigravity deny emits exit 0 + JSON { decision: "deny", reason } <= 7,168 B (REQ-HRN-287).
  const agyDenyPayload = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-1',
    rootConversationId: 'conv-1',
    cwd: fx.cwd,
    toolCall: {
      id: 'tc-deny',
      name: 'run_command',
      args: { CommandLine: 'gh issue create --title "bad" --body "inline"' },
    },
  });
  const agyDeny = core.runIssuePreflightAdapter('agy', agyDenyPayload, fx.env, opts);
  assert.equal(agyDeny.exitCode, 0, 'Antigravity deny must exit 0');
  assert.equal(agyDeny.stderr, '', 'Antigravity deny must keep stderr empty');
  assert.ok(agyDeny.stdout.endsWith('\n'), 'Antigravity deny JSON must end with LF');
  assert.ok(Buffer.byteLength(agyDeny.stdout, 'utf8') <= core.MAX_WIRE_PAYLOAD_BYTES, 'Antigravity deny JSON must stay <= 7,168 bytes');
  const parsed = JSON.parse(agyDeny.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], 'Antigravity deny must contain exact keys decision and reason');
  assert.equal(parsed.decision, 'deny');
  assert.match(String(parsed.reason), /--body-file/, 'Antigravity deny reason must guide --body-file repair');

  // Antigravity alias precedence: CommandLine wins over command fallback.
  const beforeConflict = readLogRecords(fx.logDir).length;
  const agyConflictPayload = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-1',
    rootConversationId: 'conv-1',
    cwd: fx.cwd,
    toolCall: {
      id: 'tc-conflict',
      name: 'run_command',
      args: {
        CommandLine: 'gh issue create --title "primary" --body "inline"',
        command: 'gh issue view 425',
      },
    },
  });
  const agyConflict = core.runIssuePreflightAdapter('agy', agyConflictPayload, fx.env, opts);
  assert.equal(agyConflict.exitCode, 0);
  assert.equal((JSON.parse(agyConflict.stdout) as { decision: string }).decision, 'deny', 'CommandLine must take precedence over command');
  assert.ok(readLogRecords(fx.logDir).length > beforeConflict, 'Antigravity alias conflict must log a compliance entry');

  // Antigravity fallback args.command works when CommandLine is absent.
  const agyFallbackPayload = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-1',
    rootConversationId: 'conv-1',
    cwd: fx.cwd,
    toolCall: {
      id: 'tc-fallback',
      name: 'run_command',
      args: { command: 'gh issue create --title "fallback" --body "inline"' },
    },
  });
  const agyFallback = core.runIssuePreflightAdapter('agy', agyFallbackPayload, fx.env, opts);
  assert.equal((JSON.parse(agyFallback.stdout) as { decision: string }).decision, 'deny', 'fallback args.command must be enforced');

  // OpenCode pure TS core export (evaluateIssuePreflight) for shell commands.
  const ocDeny = core.evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: 'gh issue create --title "bad" --body "inline"',
      cwd: fx.cwd,
      env: fx.env,
    },
    opts,
  );
  assert.equal(ocDeny.decision, 'deny', 'OpenCode core must deny inline --body');
  assert.equal(ocDeny.operation, 'create');
  assert.equal(ocDeny.exitCode, 2);
  assert.ok(typeof ocDeny.reason === 'string' && ocDeny.reason.length > 0);

  const ocAllow = core.evaluateIssuePreflight(
    {
      harness: 'opencode',
      surface: 'tui',
      toolKind: 'shell',
      command: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
      cwd: fx.cwd,
      env: fx.env,
    },
    opts,
  );
  assert.equal(ocAllow.decision, 'allow', `OpenCode core must allow valid create; reason=${ocAllow.reason ?? ''}`);
  assert.equal(ocAllow.exitCode, 0);
});

test('REQ-HOK-605 empty stdin passes through while malformed JSON and > 1 MiB oversized stdin fail open with sanitized warnings across claude, cursor, and agy', async (t) => {
  const core = await loadCore();
  const cli = await loadCli();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  for (const via of ['claude', 'cursor', 'agy'] as const) {
    for (const emptyInput of ['', '   \n\t  ']) {
      const res = core.runIssuePreflightAdapter(via, emptyInput, fx.env, opts);
      assert.equal(res.exitCode, 0, `${via}: empty stdin must exit 0`);
      assert.equal(res.stdout, '', `${via}: empty stdin must emit empty stdout`);
      assert.equal(res.stderr, '', `${via}: empty stdin must emit empty stderr`);
    }

    for (const badInput of ['{not valid json', '[1, 2, 3]', '"plain string"', 'null']) {
      const res = core.runIssuePreflightAdapter(via, badInput, fx.env, opts);
      assert.equal(res.exitCode, 0, `${via}: malformed stdin (${badInput}) must fail open with exit 0`);
      assert.equal(res.stdout, '', `${via}: malformed stdin warn-allow must emit empty stdout`);
      assert.ok(res.stderr.length > 0, `${via}: malformed stdin must print sanitized warning on stderr`);
      assert.match(res.stderr, /\.github\/workflows\/issues\.yml/, `${via}: malformed warning must cite .github/workflows/issues.yml`);
      assert.match(res.stderr, /hook maintainer/i, `${via}: malformed warning must name owner hook maintainer`);
      assert.match(res.stderr, /npm run check/, `${via}: malformed warning must name npm run check retest`);
      assert.ok(Buffer.byteLength(res.stderr, 'utf8') <= core.MAX_COMBINED_OUTPUT_BYTES, `${via}: warning must stay <= 8,192 B`);
    }

    const oversized = Buffer.alloc(core.MAX_STDIN_BYTES + 1, 'a');
    const overRes = core.runIssuePreflightAdapter(via, oversized, fx.env, opts);
    assert.equal(overRes.exitCode, 0, `${via}: > 1 MiB stdin must fail open with exit 0`);
    assert.equal(overRes.stdout, '', `${via}: oversized stdin warn-allow must emit empty stdout`);
    assert.ok(overRes.stderr.length > 0, `${via}: oversized stdin must emit sanitized warning on stderr`);
    assert.match(overRes.stderr, /hook maintainer/i, `${via}: oversized warning must name hook maintainer`);
    assert.match(overRes.stderr, /npm run check/, `${via}: oversized warning must name npm run check`);
    assert.ok(!overRes.stderr.includes('aaaaaaaaaa'), `${via}: oversized warning must not echo raw stdin`);

    const cliOver = runCliCapture(cli, ['--via', via], oversized, fx.env);
    assert.equal(cliOver.exitCode, 0, `${via} main(): > 1 MiB stdin must fail open with exit 0`);
    assert.equal(cliOver.stdout, '', `${via} main(): oversized stdin must emit empty stdout`);
    assert.ok(cliOver.stderr.length > 0, `${via} main(): oversized stdin must emit warning on stderr`);
  }
});

test('REQ-HOK-605 Codex codex.ts runs credentialDeny first, resolves event.cwd, keeps top-level malformed stdin fail-closed, and isolates issue-preflight errors in nested try/catch systemMessage', async (t) => {
  await loadCore();
  const fx = makeFixtureRepo(t);

  const runCodex = (scriptPath: string, input: string, processCwd: string, extraEnv: Record<string, string | undefined> = {}) => {
    const res = spawnSync(process.execPath, [scriptPath], {
      cwd: processCwd,
      env: { ...fx.env, ...extraEnv },
      input,
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(res.status, 0, `codex.ts must exit 0; status=${String(res.status)} stderr=${res.stderr}`);
    const parsed = JSON.parse(res.stdout) as {
      hookSpecificOutput?: { hookEventName?: string; permissionDecision?: string; permissionDecisionReason?: string };
      systemMessage?: string;
    };
    return { raw: res, parsed };
  };

  // 1. event.cwd is respected even when process.cwd() is an unrelated outside directory.
  const invalidCmdPayload = JSON.stringify({
    session_id: 'codex-sess-1',
    turn_id: 'turn-1',
    cwd: fx.cwd,
    hook_event_name: 'PreToolUse',
    tool_use_id: 'tool-1',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
  });
  const denied = runCodex(CODEX_SCRIPT, invalidCmdPayload, fx.outside);
  assert.equal(denied.parsed.hookSpecificOutput?.hookEventName, 'PreToolUse');
  assert.equal(denied.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'Codex must deny invalid gh issue create using event.cwd');
  assert.match(denied.parsed.hookSpecificOutput?.permissionDecisionReason ?? '', /--body-file/);
  assert.ok(Buffer.byteLength(denied.raw.stdout, 'utf8') <= 7_168, 'Codex deny JSON must stay <= 7,168 bytes');

  // 2. credentialDeny runs FIRST before issue-preflight.
  const credPayload = JSON.stringify({
    session_id: 'codex-sess-1',
    turn_id: 'turn-2',
    cwd: fx.cwd,
    hook_event_name: 'PreToolUse',
    tool_use_id: 'tool-2',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "bad" --body-file ~/.ssh/id_rsa' },
  });
  const credDenied = runCodex(CODEX_SCRIPT, credPayload, fx.cwd);
  assert.equal(credDenied.parsed.hookSpecificOutput?.permissionDecision, 'deny');
  assert.match(credDenied.parsed.hookSpecificOutput?.permissionDecisionReason ?? '', /REQ-SEC-164/, 'credentialDeny must fire ahead of issue-preflight');

  // 3. Valid gh issue create and benign gh issue view pass without permissionDecision: deny.
  const validCmdPayload = JSON.stringify({
    session_id: 'codex-sess-1',
    turn_id: 'turn-3',
    cwd: fx.cwd,
    hook_event_name: 'PreToolUse',
    tool_use_id: 'tool-3',
    tool_name: 'Bash',
    tool_input: {
      command: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
    },
  });
  const allowed = runCodex(CODEX_SCRIPT, validCmdPayload, fx.outside);
  assert.notEqual(allowed.parsed.hookSpecificOutput?.permissionDecision, 'deny', `valid Codex create must allow; got ${JSON.stringify(allowed.parsed)}`);

  // 4. Top-level malformed stdin remains fail-closed (REQ-HRN-012).
  const malformed = runCodex(CODEX_SCRIPT, '{not valid json', fx.cwd);
  assert.equal(malformed.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'Codex top-level malformed stdin must remain fail-closed');
  assert.match(malformed.parsed.hookSpecificOutput?.permissionDecisionReason ?? '', /REQ-HRN-012/);

  // 5. Nested try/catch isolates issue-preflight internal errors into {"systemMessage":"..."} without denying.
  const isolatedRoot = path.join(fx.dir, 'codex-isolated');
  const srcCopy = path.join(isolatedRoot, 'tools', 'agent-hooks', 'src');
  fs.cpSync(path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src'), srcCopy, { recursive: true });
  fs.cpSync(path.join(REPO_ROOT, 'tools', 'agent-sync', 'src'), path.join(isolatedRoot, 'tools', 'agent-sync', 'src'), { recursive: true });
  fs.mkdirSync(path.join(srcCopy, 'issue-preflight'), { recursive: true });
  fs.writeFileSync(path.join(srcCopy, 'issue-preflight', 'index.ts'), 'throw new Error("simulated issue-preflight module load failure");\n', 'utf8');
  const isolated = runCodex(path.join(srcCopy, 'codex.ts'), invalidCmdPayload, fx.outside);
  assert.notEqual(isolated.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'nested try/catch must fail open on issue-preflight crash');
  assert.ok(typeof isolated.parsed.systemMessage === 'string' && isolated.parsed.systemMessage.length > 0, 'nested try/catch must emit systemMessage');
  assert.match(isolated.parsed.systemMessage ?? '', /\.github\/workflows\/issues\.yml|npm run check/, 'systemMessage must include fallback guidance');

  // 6. Child linter exit 3 maps to warn-allow systemMessage in Codex without denying.
  const crashLint = path.join(fx.dir, 'crash-lint.ts');
  fs.writeFileSync(crashLint, 'process.exit(3);\n', 'utf8');
  const warnAllow = runCodex(CODEX_SCRIPT, validCmdPayload, fx.outside, { VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: crashLint });
  assert.notEqual(warnAllow.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'exit 3 from issue-lint must warn-allow in Codex');
  assert.ok(typeof warnAllow.parsed.systemMessage === 'string' && warnAllow.parsed.systemMessage.length > 0, 'exit 3 must emit systemMessage in Codex');
  assert.match(warnAllow.parsed.systemMessage ?? '', /\.github\/workflows\/issues\.yml/);
});

test('REQ-HOK-606 GitHub MCP create_issue and update_issue are denied across Antigravity lazy/eager, Codex, and OpenCode core while benign MCP reads pass', async (t) => {
  const core = await loadCore();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  // Antigravity lazy call_mcp_tool denies create_issue & update_issue.
  for (const toolName of ['create_issue', 'update_issue']) {
    const payload = JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-mcp',
      rootConversationId: 'conv-mcp',
      cwd: fx.cwd,
      toolCall: {
        id: `tc-lazy-${toolName}`,
        name: 'call_mcp_tool',
        args: { ServerName: 'github', ToolName: toolName, Arguments: { title: 't', body: 'b' } },
      },
    });
    const res = core.runIssuePreflightAdapter('agy', payload, fx.env, opts);
    assert.equal(res.exitCode, 0, `agy lazy ${toolName} deny must exit 0`);
    assert.equal(res.stderr, '');
    const parsed = JSON.parse(res.stdout) as { decision: string; reason: string };
    assert.equal(parsed.decision, 'deny', `agy lazy github:${toolName} must be denied`);
    assert.match(parsed.reason, /gh issue/, `agy lazy ${toolName} deny must direct gh issue CLI`);
  }

  // Antigravity eager mcp_github_* / mcp__github__* denies create_issue & update_issue.
  for (const eagerName of ['mcp_github_create_issue', 'mcp__github__create_issue', 'mcp_github_update_issue', 'mcp__github__update_issue']) {
    const payload = JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-mcp',
      rootConversationId: 'conv-mcp',
      cwd: fx.cwd,
      toolCall: { id: `tc-${eagerName}`, name: eagerName, args: { title: 't' } },
    });
    const res = core.runIssuePreflightAdapter('agy', payload, fx.env, opts);
    assert.equal(res.exitCode, 0);
    assert.equal(res.stderr, '');
    assert.equal((JSON.parse(res.stdout) as { decision: string }).decision, 'deny', `agy eager ${eagerName} must be denied`);
  }

  // Antigravity benign MCP read controls (lazy & eager) and non-github servers MUST ALLOW with empty stdout "".
  for (const readTool of ['get_issue', 'list_issues', 'search_issues', 'list_issue_comments']) {
    const lazyRead = JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-mcp',
      rootConversationId: 'conv-mcp',
      cwd: fx.cwd,
      toolCall: { id: `tc-lr-${readTool}`, name: 'call_mcp_tool', args: { ServerName: 'github', ToolName: readTool, Arguments: {} } },
    });
    const rLazy = core.runIssuePreflightAdapter('agy', lazyRead, fx.env, opts);
    assert.equal(rLazy.exitCode, 0);
    assert.equal(rLazy.stdout, '', `agy lazy github:${readTool} must allow with empty stdout`);
    assert.equal(rLazy.stderr, '');

    const eagerRead = JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-mcp',
      rootConversationId: 'conv-mcp',
      cwd: fx.cwd,
      toolCall: { id: `tc-er-${readTool}`, name: `mcp__github__${readTool}`, args: {} },
    });
    const rEager = core.runIssuePreflightAdapter('agy', eagerRead, fx.env, opts);
    assert.equal(rEager.exitCode, 0);
    assert.equal(rEager.stdout, '', `agy eager mcp__github__${readTool} must allow with empty stdout`);
    assert.equal(rEager.stderr, '');
  }

  const nonGithubLazy = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-mcp',
    rootConversationId: 'conv-mcp',
    cwd: fx.cwd,
    toolCall: { id: 'tc-other', name: 'call_mcp_tool', args: { ServerName: 'tracker', ToolName: 'create_issue', Arguments: {} } },
  });
  const rOther = core.runIssuePreflightAdapter('agy', nonGithubLazy, fx.env, opts);
  assert.equal(rOther.exitCode, 0);
  assert.equal(rOther.stdout, '', 'non-github MCP server create_issue must not be blocked');
  assert.equal(rOther.stderr, '');

  // Codex PreToolUse MCP denies + benign reads + credential precedence.
  const runCodexMcp = (toolName: string, toolInput: Record<string, unknown> = {}) => {
    const input = JSON.stringify({
      session_id: 'codex-mcp-1',
      turn_id: 'turn-1',
      cwd: fx.cwd,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tool-mcp',
      tool_name: toolName,
      tool_input: toolInput,
    });
    const res = spawnSync(process.execPath, [CODEX_SCRIPT], { cwd: fx.cwd, env: fx.env, input, encoding: 'utf8', timeout: 15_000 });
    assert.equal(res.status, 0, `codex MCP ${toolName} exited ${String(res.status)}: ${res.stderr}`);
    return JSON.parse(res.stdout) as { hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string } };
  };

  for (const deniedTool of ['mcp__github__create_issue', 'mcp__github__update_issue']) {
    const out = runCodexMcp(deniedTool, { owner: 'nobul-tech', repo: 'viewsesh' });
    assert.equal(out.hookSpecificOutput?.permissionDecision, 'deny', `Codex must deny ${deniedTool}`);
    assert.match(out.hookSpecificOutput?.permissionDecisionReason ?? '', /gh issue/);
  }
  for (const allowedTool of ['mcp__github__get_issue', 'mcp__github__list_issues', 'mcp__github__search_issues', 'mcp__github__list_issue_comments']) {
    const out = runCodexMcp(allowedTool, { owner: 'nobul-tech', repo: 'viewsesh' });
    assert.notEqual(out.hookSpecificOutput?.permissionDecision, 'deny', `Codex must allow benign read ${allowedTool}`);
  }
  const credMcp = runCodexMcp('mcp__github__get_issue', { file: '.env' });
  assert.equal(credMcp.hookSpecificOutput?.permissionDecision, 'deny');
  assert.match(credMcp.hookSpecificOutput?.permissionDecisionReason ?? '', /REQ-SEC-164/);

  // OpenCode pure TS core MCP checks.
  for (const tool of ['create_issue', 'update_issue']) {
    const dec = core.evaluateIssuePreflight(
      { harness: 'opencode', surface: 'cli', toolKind: 'mcp', mcpServer: 'github', mcpTool: tool, cwd: fx.cwd, env: fx.env },
      opts,
    );
    assert.equal(dec.decision, 'deny', `OpenCode core must deny github:${tool}`);
    assert.equal(dec.operation, 'mcp');
  }
  for (const tool of ['get_issue', 'list_issues', 'search_issues', 'list_issue_comments']) {
    const dec = core.evaluateIssuePreflight(
      { harness: 'opencode', surface: 'cli', toolKind: 'mcp', mcpServer: 'github', mcpTool: tool, cwd: fx.cwd, env: fx.env },
      opts,
    );
    assert.equal(dec.decision, 'allow', `OpenCode core must allow benign github:${tool}`);
  }
});

test('REQ-HOK-605 environment: real CLI adapters (--via claude, --via cursor, --via agy), codex.ts, agents:sync --check, and checkHarnessHooks validate live wiring', async (t) => {
  await loadCore();
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const fx = makeFixtureRepo(t);

  const spawnAdapter = (via: 'claude' | 'cursor' | 'agy', payload: unknown) =>
    spawnSync(process.execPath, [CLI_MOD_PATH, '--via', via], {
      cwd: fx.cwd,
      env: fx.env,
      input: JSON.stringify(payload),
      encoding: 'utf8',
      timeout: 15_000,
    });

  // Live subprocess --via claude deny, allow, and cursor_version dedup.
  const claudeDeny = spawnAdapter('claude', {
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    cwd: fx.cwd,
  });
  assert.equal(claudeDeny.status, 2, `subprocess --via claude deny expected exit 2; stderr=${claudeDeny.stderr}`);
  assert.equal(claudeDeny.stdout, '');
  assert.match(claudeDeny.stderr, /--body-file/);

  const claudeAllow = spawnAdapter('claude', {
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: {
      command: `gh issue create --type Task --milestone v0.0 --title "governance: add offline issue preflight adapters" --body-file "${fx.validBodyFile}"`,
    },
    cwd: fx.cwd,
  });
  assert.equal(claudeAllow.status, 0, `subprocess --via claude allow failed: ${claudeAllow.stderr}`);
  assert.equal(claudeAllow.stdout, '');
  assert.equal(claudeAllow.stderr, '');

  const claudeDedup = spawnAdapter('claude', {
    hook_event_name: 'PreToolUse',
    cursor_version: '2.4.0',
    tool_name: 'run_terminal_command',
    tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    cwd: fx.cwd,
  });
  assert.equal(claudeDedup.status, 0);
  assert.equal(claudeDedup.stdout, '');
  assert.equal(claudeDedup.stderr, '');

  // Live subprocess --via cursor beforeShellExecution JSON deny.
  const cursorDeny = spawnAdapter('cursor', {
    hook_event_name: 'beforeShellExecution',
    cursor_version: '2.4.0',
    command: 'gh issue create --title "bad" --body "inline"',
    cwd: fx.cwd,
  });
  assert.equal(cursorDeny.status, 0, `subprocess --via cursor beforeShellExecution must exit 0; stderr=${cursorDeny.stderr}`);
  assert.equal(cursorDeny.stderr, '');
  const cursorJson = JSON.parse(cursorDeny.stdout) as { permission: string; user_message: string; agent_message: string };
  assert.equal(cursorJson.permission, 'deny');
  assert.ok(Buffer.byteLength(cursorJson.user_message, 'utf8') <= 200);

  // Live subprocess --via agy empty "" allow and exit-0 JSON deny.
  const agyAllow = spawnAdapter('agy', {
    hookEventName: 'PreToolUse',
    conversationId: 'env-1',
    rootConversationId: 'env-1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: 'gh issue view 425' } },
  });
  assert.equal(agyAllow.status, 0);
  assert.equal(agyAllow.stdout, '');
  assert.equal(agyAllow.stderr, '');

  const agyDeny = spawnAdapter('agy', {
    hookEventName: 'PreToolUse',
    conversationId: 'env-1',
    rootConversationId: 'env-1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-2', name: 'run_command', args: { CommandLine: 'gh issue create --title "bad" --body "inline"' } },
  });
  assert.equal(agyDeny.status, 0);
  assert.equal(agyDeny.stderr, '');
  assert.equal((JSON.parse(agyDeny.stdout) as { decision: string }).decision, 'deny');

  // Live subprocess codex.ts with event.cwd.
  const codexRes = spawnSync(process.execPath, [CODEX_SCRIPT], {
    cwd: fx.outside,
    env: fx.env,
    input: JSON.stringify({
      session_id: 'env-codex',
      turn_id: 'turn-1',
      cwd: fx.cwd,
      hook_event_name: 'PreToolUse',
      tool_use_id: 't1',
      tool_name: 'Bash',
      tool_input: { command: 'gh issue create --title "bad" --body "inline"' },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(codexRes.status, 0);
  assert.equal((JSON.parse(codexRes.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision, 'deny');

  // Live repo agents:sync --check and checkHarnessHooks validation.
  const syncMod = (await import(pathToFileURL(SYNC_MOD_PATH).href)) as {
    runSync(root: string, opts: { check: boolean }): { ok: boolean; errors: string[] };
  };
  const syncRes = syncMod.runSync(REPO_ROOT, { check: true });
  assert.equal(syncRes.ok, true, `agents:sync --check must pass; errors:\n${syncRes.errors.join('\n')}`);

  const hooksMod = (await import(pathToFileURL(HARNESS_HOOKS_MOD_PATH).href)) as {
    checkHarnessHooks(root: string): { findings: unknown[]; checked: string[] };
  };
  const hooksRes = hooksMod.checkHarnessHooks(REPO_ROOT);
  assert.deepEqual(hooksRes.findings, [], `checkHarnessHooks(REPO_ROOT) must pass; got ${JSON.stringify(hooksRes.findings)}`);
});

test('REQ-HOK-606 environment: live repository MCP denies, repo:settings schema check, harness-permissions check, and live adapter MCP enforcement', async (t) => {
  const claudeSettings = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.claude', 'settings.json'), 'utf8')) as {
    permissions?: { deny?: string[] };
  };
  const claudeDeny = claudeSettings.permissions?.deny ?? [];
  assert.ok(claudeDeny.includes('mcp__github__create_issue'), '.claude/settings.json must deny mcp__github__create_issue');
  assert.ok(claudeDeny.includes('mcp__github__update_issue'), '.claude/settings.json must deny mcp__github__update_issue');
  for (const readTool of ['mcp__github__get_issue', 'mcp__github__list_issues', 'mcp__github__search_issues', 'mcp__github__list_issue_comments']) {
    assert.equal(claudeDeny.includes(readTool), false, `.claude/settings.json must preserve read control ${readTool}`);
  }

  const cursorCli = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.cursor', 'cli.json'), 'utf8')) as {
    permissions?: { deny?: string[] };
  };
  const cursorDeny = cursorCli.permissions?.deny ?? [];
  assert.ok(cursorDeny.includes('Mcp(github:create_issue)'), '.cursor/cli.json must deny Mcp(github:create_issue)');
  assert.ok(cursorDeny.includes('Mcp(github:update_issue)'), '.cursor/cli.json must deny Mcp(github:update_issue)');
  for (const readTool of ['Mcp(github:get_issue)', 'Mcp(github:list_issues)', 'Mcp(github:search_issues)', 'Mcp(github:list_issue_comments)']) {
    assert.equal(cursorDeny.includes(readTool), false, `.cursor/cli.json must preserve read control ${readTool}`);
  }

  const opencodeRaw = fs.readFileSync(path.join(REPO_ROOT, 'opencode.jsonc'), 'utf8');
  const opencodeDoc = JSON.parse(stripJsoncComments(opencodeRaw)) as { permission?: Record<string, unknown> };
  assert.equal(opencodeDoc.permission?.mcp__github__create_issue, 'deny', 'opencode.jsonc must deny mcp__github__create_issue');
  assert.equal(opencodeDoc.permission?.mcp__github__update_issue, 'deny', 'opencode.jsonc must deny mcp__github__update_issue');
  for (const readTool of ['mcp__github__get_issue', 'mcp__github__list_issues', 'mcp__github__search_issues', 'mcp__github__list_issue_comments']) {
    assert.notEqual(opencodeDoc.permission?.[readTool], 'deny', `opencode.jsonc must preserve read control ${readTool}`);
  }

  const permsMod = (await import(pathToFileURL(HARNESS_PERMS_MOD_PATH).href)) as {
    checkHarnessPermissions(root: string): { findings: unknown[] };
    checkNoReleaseActionDenies(root: string): { findings: unknown[] };
  };
  assert.deepEqual(permsMod.checkHarnessPermissions(REPO_ROOT).findings, [], 'checkHarnessPermissions(REPO_ROOT) must pass');
  assert.deepEqual(permsMod.checkNoReleaseActionDenies(REPO_ROOT).findings, [], 'checkNoReleaseActionDenies(REPO_ROOT) must pass');

  const schemaMod = (await import(pathToFileURL(REPO_SETTINGS_SCHEMA_PATH).href)) as {
    validateCommittedConfig(root: string): { ok: boolean; findings: unknown[] };
    checkHarnessReleaseDenies(root: string): unknown[];
  };
  assert.equal(schemaMod.validateCommittedConfig(REPO_ROOT).ok, true, 'validateCommittedConfig(REPO_ROOT) must pass');
  assert.deepEqual(schemaMod.checkHarnessReleaseDenies(REPO_ROOT), [], 'checkHarnessReleaseDenies(REPO_ROOT) must pass');

  const syncMod = (await import(pathToFileURL(SYNC_MOD_PATH).href)) as {
    runSync(root: string, opts: { check: boolean }): { ok: boolean; errors: string[] };
  };
  assert.equal(syncMod.runSync(REPO_ROOT, { check: true }).ok, true, 'agents:sync --check must pass');

  // Subprocess MCP enforcement on Antigravity and Codex.
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const fx = makeFixtureRepo(t);
  const agyLazyDeny = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'agy'], {
    cwd: fx.cwd,
    env: fx.env,
    input: JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'env-mcp',
      rootConversationId: 'env-mcp',
      cwd: fx.cwd,
      toolCall: { id: 'tc-m1', name: 'call_mcp_tool', args: { ServerName: 'github', ToolName: 'create_issue', Arguments: {} } },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(agyLazyDeny.status, 0);
  assert.equal((JSON.parse(agyLazyDeny.stdout) as { decision: string }).decision, 'deny');

  const agyLazyRead = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'agy'], {
    cwd: fx.cwd,
    env: fx.env,
    input: JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'env-mcp',
      rootConversationId: 'env-mcp',
      cwd: fx.cwd,
      toolCall: { id: 'tc-m2', name: 'call_mcp_tool', args: { ServerName: 'github', ToolName: 'get_issue', Arguments: {} } },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(agyLazyRead.status, 0);
  assert.equal(agyLazyRead.stdout, '');

  const codexMcpDeny = spawnSync(process.execPath, [CODEX_SCRIPT], {
    cwd: fx.cwd,
    env: fx.env,
    input: JSON.stringify({
      session_id: 'env-mcp-codex',
      turn_id: 'turn-1',
      cwd: fx.cwd,
      hook_event_name: 'PreToolUse',
      tool_use_id: 't-m1',
      tool_name: 'mcp__github__update_issue',
      tool_input: { issue_number: 425 },
    }),
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(codexMcpDeny.status, 0);
  assert.equal((JSON.parse(codexMcpDeny.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision, 'deny');
});

test('REQ-HOK-605: alias conflict on viewsesh cwd logs HOK-605-ALIAS-CONFLICT even when primary is passthrough and fallback mutates while foreign repo stays silent', async (t) => {
  const core = await loadCore();
  const viewseshFx = makeFixtureRepo(t, 'https://github.com/nobul-tech/viewsesh.git');
  const foreignFx = makeFixtureRepo(t, 'https://github.com/nobul-tech/aitools.git');

  // 1) Claude/Cursor: primary tool_input.command is passthrough (`gh issue view 425`) while fallback `command` mutates (`gh issue create ...`).
  const claudePayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue view 425' },
    command: 'gh issue create --title "fallback" --body "inline"',
    cwd: viewseshFx.cwd,
  });
  const claudeRes = core.runIssuePreflightAdapter('claude', claudePayload, viewseshFx.env, { hookRepoRoot: viewseshFx.cwd });
  assert.equal(claudeRes.exitCode, 0, 'primary passthrough command must still allow');
  assert.equal(claudeRes.stdout, '');
  assert.equal(claudeRes.stderr, '');
  const claudeLogs = readLogRecords(viewseshFx.logDir) as Array<{ ruleIds?: string[]; repoScope?: string; decision?: string }>;
  assert.ok(
    claudeLogs.some((r) => Array.isArray(r.ruleIds) && r.ruleIds.includes('HOK-605-ALIAS-CONFLICT') && r.repoScope === 'viewsesh'),
    `expected HOK-605-ALIAS-CONFLICT compliance record on viewsesh cwd; got ${JSON.stringify(claudeLogs)}`,
  );

  // 2) Antigravity: primary args.CommandLine is passthrough while fallback args.command mutates.
  const beforeAgy = readLogRecords(viewseshFx.logDir).length;
  const agyPayload = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-alias-pass',
    rootConversationId: 'conv-alias-pass',
    cwd: viewseshFx.cwd,
    toolCall: {
      id: 'tc-alias-pass',
      name: 'run_command',
      args: {
        CommandLine: 'gh issue view 425',
        command: 'gh issue edit 425 --body "inline"',
      },
    },
  });
  const agyRes = core.runIssuePreflightAdapter('agy', agyPayload, viewseshFx.env, { hookRepoRoot: viewseshFx.cwd });
  assert.equal(agyRes.exitCode, 0, 'primary Antigravity passthrough must still allow');
  assert.equal(agyRes.stdout, '');
  assert.equal(agyRes.stderr, '');
  const agyLogs = readLogRecords(viewseshFx.logDir).slice(beforeAgy) as Array<{ ruleIds?: string[]; repoScope?: string }>;
  assert.ok(
    agyLogs.some((r) => Array.isArray(r.ruleIds) && r.ruleIds.includes('HOK-605-ALIAS-CONFLICT') && r.repoScope === 'viewsesh'),
    `expected Antigravity HOK-605-ALIAS-CONFLICT compliance record; got ${JSON.stringify(agyLogs)}`,
  );

  // 3) Verified foreign repo cwd with the exact same alias conflict writes ZERO compliance logs (D65ce-071, D8326-015).
  const foreignPayload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue view 425' },
    command: 'gh issue create --title "foreign fallback" --body "inline"',
    cwd: foreignFx.cwd,
  });
  const foreignRes = core.runIssuePreflightAdapter('claude', foreignPayload, foreignFx.env, { hookRepoRoot: viewseshFx.cwd });
  assert.equal(foreignRes.exitCode, 0);
  assert.equal(readLogRecords(foreignFx.logDir).length, 0, 'verified foreign repo must write zero compliance logs');
});
