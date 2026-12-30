// Unit and fast environment tests for issue-preflight exit routing, bounded
// denial formatting, <body-file> redaction, P11 sanitization, and short child
// timeout fail-open behavior (RFC-0042 REQ-HOK-604; TC-0042-01, TC-0042-02;
// REQ-HRN-044, REQ-HRN-071, D40ff-008, D65ce-021).
//
// Sensitive test inputs are assembled dynamically at runtime so corpus-guard
// and secret-scan stay clean. Uses an existence-guarded dynamic import so the
// RED commit fails strictly by AssertionError (REQ-BLD-043).

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');

const SLASH = '/';
const BSL = '\\';
const PLANTED_EMAIL = ['al' + 'ice', 'corp-mail.io'].join('@');
const PLANTED_MAC_HOME = `${SLASH}Users${SLASH}alice`;
const PLANTED_WIN_HOME = `C:${BSL}Users${BSL}bob`;
const PLANTED_SECRET = ['gh', 'p_', 'A'.repeat(24)].join('');
const BIDI_RLO = String.fromCharCode(0x202e);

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
  redactedBodyFile?: string;
  totalFindings?: number;
  shortSummary?: string;
}

interface IssuePreflightOptions {
  lintTimeoutMs?: number;
  lintScriptPath?: string;
  hookRepoRoot?: string;
}

interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface IssuePreflightModule {
  DEFAULT_LINT_TIMEOUT_MS: number;
  MAX_WIRE_PAYLOAD_BYTES: number;
  MAX_CURSOR_USER_MESSAGE_BYTES: number;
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
  redactBodyFilePath(resolvedPath: string, repoRoot: string): string;
}

async function loadIssuePreflight(): Promise<IssuePreflightModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightModule>;
  assert.equal(typeof mod.evaluateIssuePreflight, 'function', 'issue-preflight/index.ts must export evaluateIssuePreflight');
  assert.equal(typeof mod.runIssuePreflightAdapter, 'function', 'issue-preflight/index.ts must export runIssuePreflightAdapter');
  assert.equal(typeof mod.formatWireResponse, 'function', 'issue-preflight/index.ts must export formatWireResponse');
  assert.equal(typeof mod.redactBodyFilePath, 'function', 'issue-preflight/index.ts must export redactBodyFilePath');
  assert.equal(typeof mod.DEFAULT_LINT_TIMEOUT_MS, 'number', 'issue-preflight/index.ts must export DEFAULT_LINT_TIMEOUT_MS');
  assert.equal(typeof mod.MAX_WIRE_PAYLOAD_BYTES, 'number', 'issue-preflight/index.ts must export MAX_WIRE_PAYLOAD_BYTES');
  assert.equal(typeof mod.MAX_CURSOR_USER_MESSAGE_BYTES, 'number', 'issue-preflight/index.ts must export MAX_CURSOR_USER_MESSAGE_BYTES');
  return mod as IssuePreflightModule;
}

function makeTempDir(t: { after: (fn: () => void) => void }, prefix = 'viewsesh-ip-route-'): string {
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

function validTaskBody(): string {
  return [
    'Condensed: Route issue-lint exit codes deterministically and bound denial wire payloads across harnesses.',
    '',
    '## Problem',
    '',
    'Hook adapters must route linter results predictably and keep denial output under wire byte limits.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0042` (`REQ-HOK-604`)',
    '- **Features and decisions:** `F-HOK-600`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Exit routing, bounding, path redaction, and timeout tests pass cleanly.',
    '',
    'Agent-Session: ses_example0000000000000001',
    '',
  ].join('\n');
}

function assertNoPlantedLeaks(text: string, label: string): void {
  assert.equal(text.includes(PLANTED_EMAIL), false, `${label} must strip planted email`);
  assert.equal(text.includes(PLANTED_MAC_HOME), false, `${label} must strip macOS home path`);
  assert.equal(text.includes(PLANTED_WIN_HOME), false, `${label} must strip Windows home path`);
  assert.equal(text.includes(PLANTED_SECRET), false, `${label} must strip planted secret prefix`);
  assert.equal(text.includes(BIDI_RLO), false, `${label} must strip disallowed bidi character`);
}

test('REQ-HOK-604: routes issue-lint exit 0 to allow and exits 1 and 2 to bounded sanitized denials', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);

  fs.writeFileSync(path.join(repo, 'valid.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(
    path.join(repo, 'invalid.md'),
    ['Missing condensed header.', '', '## Implementation plan', '', `Contact ${PLANTED_EMAIL} with details.`, ''].join('\n'),
    'utf8',
  );

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  // Exit 0 -> allow
  const okRes = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: routing pass" --body-file valid.md',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(okRes.decision, 'allow', `valid body must allow; reason=${okRes.reason ?? ''}`);
  assert.equal(okRes.exitCode, 0);
  assert.deepEqual(okRes.ruleIds, []);

  // Exit 1 -> deny with ISS-* rule IDs and sanitized diagnostic
  const lintFailRes = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: routing fail" --body-file invalid.md',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(lintFailRes.decision, 'deny');
  assert.equal(lintFailRes.exitCode, 1);
  assert.ok(lintFailRes.ruleIds.includes('ISS-CND-001'), `expected ISS-CND-001; got ${JSON.stringify(lintFailRes.ruleIds)}`);
  assert.ok(lintFailRes.ruleIds.includes('ISS-P11-001'), `expected ISS-P11-001; got ${JSON.stringify(lintFailRes.ruleIds)}`);
  assert.ok(lintFailRes.ruleIds.includes('ISS-PRV-001'), `expected ISS-PRV-001; got ${JSON.stringify(lintFailRes.ruleIds)}`);
  assert.match(lintFailRes.reason ?? '', /author/i);
  assert.match(lintFailRes.reason ?? '', /npm run check:issue/);
  assertNoPlantedLeaks(lintFailRes.reason ?? '', 'exit 1 denial');

  // Exit 2 (CLI usage failure from child) -> deny with exitCode 2 and sanitized diagnostic
  const exit2Script = path.join(tmp, 'stub-exit2.mjs');
  fs.writeFileSync(
    exit2Script,
    [
      `process.stderr.write(${JSON.stringify(`usage error for ${PLANTED_EMAIL} at ${PLANTED_MAC_HOME}/f ${PLANTED_WIN_HOME}\\g ${PLANTED_SECRET} ${BIDI_RLO}\n`)});`,
      'process.exit(2);',
    ].join('\n'),
    'utf8',
  );

  const usageFailRes = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: exit 2 check" --body-file valid.md',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT, lintScriptPath: exit2Script },
  );
  assert.equal(usageFailRes.decision, 'deny');
  assert.equal(usageFailRes.exitCode, 2);
  assert.match(usageFailRes.reason ?? '', /author/i);
  assert.match(usageFailRes.reason ?? '', /npm run check:issue/);
  assertNoPlantedLeaks(usageFailRes.reason ?? '', 'exit 2 denial');
});

test('REQ-HOK-604: bounds 50+ findings to first 10 plus overflow count and caps complete serialized wire payload at 7,168 bytes including Cursor 200-byte user_message', async (t) => {
  const mod = await loadIssuePreflight();
  assert.equal(mod.MAX_WIRE_PAYLOAD_BYTES, 7_168);
  assert.equal(mod.MAX_CURSOR_USER_MESSAGE_BYTES, 200);

  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  // Stub emitting 65 verbose findings with quotes and backslashes to stress JSON escaping expansion.
  const manyFindingsScript = path.join(tmp, 'stub-65-findings.mjs');
  fs.writeFileSync(
    manyFindingsScript,
    [
      'const findings = Array.from({ length: 65 }, (_, i) => {',
      '  const idx = String(i + 1).padStart(3, "0");',
      '  return {',
      '    ruleId: "ISS-SEC-001",',
      '    severity: "error",',
      '    line: i + 1,',
      '    found: "FINDING_MARKER_" + idx + " quoted \\"value\\" with \\\\ escapes and " + "detail ".repeat(24),',
      '    fix: "Owner: author. Fix: repair item " + idx + " using \\"--body-file\\" and valid headings.",',
      '    retest: "npm run check:issue",',
      '  };',
      '});',
      'process.stdout.write(JSON.stringify({ schemaVersion: 1, status: "fail", profile: 3, authorClass: "internal", findings }) + "\\n");',
      'process.exit(1);',
    ].join('\n'),
    'utf8',
  );

  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: many findings check" --body-file body.md';
  const res = mod.evaluateIssuePreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env },
    { hookRepoRoot: REPO_ROOT, lintScriptPath: manyFindingsScript },
  );

  assert.equal(res.decision, 'deny');
  assert.equal(res.exitCode, 1);
  assert.equal(res.totalFindings, 65, 'must preserve exact totalFindings count');
  const reason = res.reason ?? '';
  assert.match(reason, /\+55\s+more/i, `expected (+55 more) overflow note for 65 findings; got ${reason}`);
  assert.match(reason, /npm run check:issue/);
  assert.match(reason, /author/i);
  assert.equal(reason.includes('FINDING_MARKER_001'), true, 'first finding must appear in bounded summary');
  assert.equal(reason.includes('FINDING_MARKER_011'), false, 'finding 11 must be omitted from bounded first-10 summary');
  assert.equal(reason.includes('FINDING_MARKER_065'), false, 'finding 65 must be omitted from bounded first-10 summary');

  // Verify complete serialized wire payload stays <= 7,168 bytes and stays DENY across every adapter.
  const wireCases: Array<{
    label: string;
    via: 'claude' | 'cursor' | 'agy' | 'codex';
    ctx?: { cursorEvent?: 'preToolUse' | 'beforeShellExecution' };
  }> = [
    { label: 'claude', via: 'claude' },
    { label: 'cursor PreToolUse', via: 'cursor', ctx: { cursorEvent: 'preToolUse' } },
    { label: 'cursor beforeShellExecution', via: 'cursor', ctx: { cursorEvent: 'beforeShellExecution' } },
    { label: 'antigravity', via: 'agy' },
    { label: 'codex', via: 'codex' },
  ];

  for (const wc of wireCases) {
    const wire = mod.formatWireResponse(wc.via, res, wc.ctx);
    const totalBytes = Buffer.byteLength(wire.stdout, 'utf8') + Buffer.byteLength(wire.stderr, 'utf8');
    assert.ok(totalBytes <= 7_168, `${wc.label}: complete serialized wire payload ${totalBytes} B must be <= 7,168 B`);

    if (wc.via === 'claude' || (wc.via === 'cursor' && wc.ctx?.cursorEvent === 'preToolUse')) {
      assert.equal(wire.exitCode, 2, `${wc.label}: must remain deny (exit 2)`);
      assert.equal(wire.stdout, '');
      assert.ok(wire.stderr.length > 0);
    } else if (wc.via === 'cursor' && wc.ctx?.cursorEvent === 'beforeShellExecution') {
      assert.equal(wire.exitCode, 0);
      assert.equal(wire.stderr, '');
      const parsed = JSON.parse(wire.stdout) as { permission?: string; user_message?: string; agent_message?: string };
      assert.equal(parsed.permission, 'deny', 'cursor beforeShellExecution must stay deny');
      assert.ok(typeof parsed.user_message === 'string' && parsed.user_message.length > 0);
      assert.ok(
        Buffer.byteLength(parsed.user_message, 'utf8') <= 200,
        `cursor user_message ${Buffer.byteLength(parsed.user_message, 'utf8')} B must be <= 200 B`,
      );
      assert.ok(typeof parsed.agent_message === 'string' && parsed.agent_message.length > 0);
    } else if (wc.via === 'agy') {
      assert.equal(wire.exitCode, 0);
      assert.equal(wire.stderr, '');
      const parsed = JSON.parse(wire.stdout) as { decision?: string; reason?: string };
      assert.equal(parsed.decision, 'deny', 'antigravity must stay deny');
      assert.ok(typeof parsed.reason === 'string' && parsed.reason.length > 0);
    } else if (wc.via === 'codex') {
      assert.equal(wire.exitCode, 0);
      assert.equal(wire.stderr, '');
      const parsed = JSON.parse(wire.stdout) as { hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string } };
      assert.equal(parsed.hookSpecificOutput?.permissionDecision, 'deny', 'codex must stay deny');
      assert.ok(typeof parsed.hookSpecificOutput?.permissionDecisionReason === 'string');
    }
  }

  // End-to-end adapter pipeline (including REQ-HOK-608 pre-emission check) must NOT flip 65-finding DENY into fail-open ALLOW.
  const cursorLive = mod.runIssuePreflightAdapter('cursor', JSON.stringify({ hook_event_name: 'beforeShellExecution', command: cmd, cwd: repo }), env, {
    hookRepoRoot: REPO_ROOT,
    lintScriptPath: manyFindingsScript,
  });
  assert.equal(cursorLive.exitCode, 0);
  assert.equal(cursorLive.stderr, '');
  assert.ok(Buffer.byteLength(cursorLive.stdout, 'utf8') <= 7_168);
  const cursorLiveJson = JSON.parse(cursorLive.stdout) as { permission?: string; user_message?: string };
  assert.equal(cursorLiveJson.permission, 'deny', '65-finding denial must never overflow REQ-HOK-608 into allow');
  assert.ok(Buffer.byteLength(cursorLiveJson.user_message ?? '', 'utf8') <= 200);

  const agyLive = mod.runIssuePreflightAdapter(
    'agy',
    JSON.stringify({ hookEventName: 'PreToolUse', cwd: repo, toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: cmd } } }),
    env,
    { hookRepoRoot: REPO_ROOT, lintScriptPath: manyFindingsScript },
  );
  assert.equal(agyLive.exitCode, 0);
  assert.equal(agyLive.stderr, '');
  assert.ok(Buffer.byteLength(agyLive.stdout, 'utf8') <= 7_168);
  const agyLiveJson = JSON.parse(agyLive.stdout) as { decision?: string };
  assert.equal(agyLiveJson.decision, 'deny', '65-finding Antigravity denial must never overflow REQ-HOK-608 into allow');

  // Extreme JSON escaping expansion (many quotes and backslashes) still stays <= 7,168 bytes serialized.
  const heavyEscapeDecision: IssuePreflightDecision = {
    decision: 'deny',
    operation: 'create',
    repoScope: 'viewsesh',
    ruleIds: ['ISS-SEC-001'],
    exitCode: 1,
    totalFindings: 10,
    reason: `Owner: author. Fix: repair findings. Retest: npm run check:issue. ${'"\\'.repeat(2_800)}`,
  };
  for (const [via, ctx] of [
    ['agy', undefined],
    ['cursor', { cursorEvent: 'beforeShellExecution' as const }],
    ['codex', undefined],
  ] as const) {
    const wire = mod.formatWireResponse(via, heavyEscapeDecision, ctx);
    assert.ok(Buffer.byteLength(wire.stdout, 'utf8') + Buffer.byteLength(wire.stderr, 'utf8') <= 7_168, `${via} JSON-escaped wire output must stay <= 7,168 B`);
  }
});

test('REQ-HOK-604: redacts non-repo non-scratch body-file paths to <body-file> and strips planted P11 secrets, emails, home paths, and bidi chars from child findings', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  const outsideDir = path.join(tmp, 'outside-non-repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });
  initViewseshRepo(repo, homeDir);

  // Direct redactBodyFilePath checks.
  const repoRelPath = path.join(repo, 'docs', 'tmp-issue.md');
  assert.equal(mod.redactBodyFilePath(repoRelPath, repo), 'docs/tmp-issue.md');

  const scratchPath = path.join(repo, '.scratch', 'session-test', 'issue-body.md');
  const redactedScratch = mod.redactBodyFilePath(scratchPath, repo);
  assert.match(redactedScratch, /^(?:<scratch>\/issue-body\.md|\.scratch\/session-test\/issue-body\.md)$/);
  assert.equal(redactedScratch.includes(repo), false);

  const outsidePath = path.join(outsideDir, 'outside-draft.md');
  assert.equal(mod.redactBodyFilePath(outsidePath, repo), '<body-file>');

  // End-to-end denial on an outside non-repo body file redacts path to <body-file>.
  fs.writeFileSync(outsidePath, 'Invalid issue body without headings.\n', 'utf8');
  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const outsidePosix = outsidePath.split(path.sep).join('/');
  const outsideRes = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: `gh issue create --type Task --milestone v0.0 --title "governance: outside body file" --body-file "${outsidePosix}"`,
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT },
  );
  assert.equal(outsideRes.decision, 'deny');
  assert.equal(outsideRes.exitCode, 1);
  assert.equal(outsideRes.redactedBodyFile, '<body-file>');
  assert.equal((outsideRes.reason ?? '').includes(outsideDir), false, 'denial must not leak outside directory path');
  assert.equal((outsideRes.reason ?? '').includes('outside-draft.md'), false, 'denial must redact outside filename to <body-file>');
  assert.equal((outsideRes.reason ?? '').includes('<body-file>'), true, 'denial must emit neutral <body-file> token');

  // Negative control: child exit 1 JSON containing planted email, home paths, secret prefix, and bidi char is sanitized.
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');
  const leakyStub = path.join(tmp, 'stub-leaky-finding.mjs');
  fs.writeFileSync(
    leakyStub,
    [
      'const payload = {',
      '  schemaVersion: 1,',
      '  status: "fail",',
      '  profile: 3,',
      '  authorClass: "internal",',
      '  findings: [{',
      '    ruleId: "ISS-P11-001",',
      '    severity: "error",',
      '    line: 2,',
      `    found: ${JSON.stringify(`Leak ${PLANTED_EMAIL} ${PLANTED_MAC_HOME}/x ${PLANTED_WIN_HOME}\\y ${PLANTED_SECRET} ${BIDI_RLO}`)},`,
      `    fix: ${JSON.stringify(`Owner: author. Fix: remove ${PLANTED_EMAIL} and ${PLANTED_SECRET}.`)},`,
      '    retest: "npm run check:issue",',
      '  }],',
      '};',
      'process.stdout.write(JSON.stringify(payload) + "\\n");',
      'process.exit(1);',
    ].join('\n'),
    'utf8',
  );

  const leakyRes = mod.evaluateIssuePreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: 'gh issue create --type Task --milestone v0.0 --title "governance: p11 strip" --body-file body.md',
      cwd: repo,
      env,
    },
    { hookRepoRoot: REPO_ROOT, lintScriptPath: leakyStub },
  );
  assert.equal(leakyRes.decision, 'deny');
  assertNoPlantedLeaks(leakyRes.reason ?? '', 'evaluateIssuePreflight leaky finding');
  for (const via of ['claude', 'cursor', 'agy', 'codex'] as const) {
    const wire = mod.formatWireResponse(via, leakyRes, via === 'cursor' ? { cursorEvent: 'beforeShellExecution' } : undefined);
    assertNoPlantedLeaks(`${wire.stdout}\n${wire.stderr}`, `${via} wire leaky finding`);
  }
});

test('REQ-HOK-604: routes exit 3, child crash, and missing lint script to sanitized fail-open warn-allow naming .github/workflows/issues.yml', async (t) => {
  const mod = await loadIssuePreflight();
  const tmp = makeTempDir(t);
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');
  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });

  const exit3Script = path.join(tmp, 'stub-exit3.mjs');
  fs.writeFileSync(
    exit3Script,
    [`process.stderr.write(${JSON.stringify(`schema error at ${PLANTED_MAC_HOME}/ref for ${PLANTED_EMAIL}\n`)});`, 'process.exit(3);'].join('\n'),
    'utf8',
  );

  const crashScript = path.join(tmp, 'stub-crash.mjs');
  fs.writeFileSync(crashScript, 'process.stderr.write("fatal crash\\n"); process.exit(7);\n', 'utf8');

  const missingScript = path.join(tmp, 'nonexistent-lint.mjs');

  for (const [label, scriptPath] of [
    ['exit 3 internal error', exit3Script],
    ['child crash exit 7', crashScript],
    ['missing lint script', missingScript],
  ] as const) {
    const res = mod.evaluateIssuePreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: 'gh issue create --type Task --milestone v0.0 --title "governance: fail open check" --body-file body.md',
        cwd: repo,
        env,
      },
      { hookRepoRoot: REPO_ROOT, lintScriptPath: scriptPath },
    );
    assert.equal(res.decision, 'warn-allow', `${label} must fail open with warn-allow`);
    assert.equal(res.exitCode, 3, `${label} must report semantic exitCode 3`);
    const reason = res.reason ?? '';
    assert.match(reason, /\.github\/workflows\/issues\.yml/, `${label} must name .github/workflows/issues.yml`);
    assert.match(reason, /hook maintainer/i, `${label} must name owner hook maintainer`);
    assert.match(reason, /npm run check/, `${label} must name npm run check retest`);
    assertNoPlantedLeaks(reason, label);

    // Verify Warn-allow wire format across all adapters.
    for (const via of ['claude', 'cursor', 'agy'] as const) {
      const wire = mod.formatWireResponse(via, res, via === 'cursor' ? { cursorEvent: 'beforeShellExecution' } : undefined);
      assert.equal(wire.exitCode, 0, `${label} ${via} warn-allow must exit 0`);
      assert.equal(wire.stdout, '', `${label} ${via} warn-allow must keep stdout empty`);
      assert.match(wire.stderr, /\.github\/workflows\/issues\.yml/);
      assert.match(wire.stderr, /hook maintainer/i);
      assert.match(wire.stderr, /npm run check/);
    }
    const codexWire = mod.formatWireResponse('codex', res);
    assert.equal(codexWire.exitCode, 0);
    assert.equal(codexWire.stderr, '');
    const codexParsed = JSON.parse(codexWire.stdout) as { systemMessage?: string };
    assert.match(codexParsed.systemMessage ?? '', /\.github\/workflows\/issues\.yml/);
    assert.match(codexParsed.systemMessage ?? '', /hook maintainer/i);
    assert.match(codexParsed.systemMessage ?? '', /npm run check/);
  }
});

test('REQ-HOK-604 environment: short 200 ms child timeout and DEFAULT_LINT_TIMEOUT_MS === 10_000 enforce sanitized fail-open warn-allow before native kill', async (t) => {
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const mod = await loadIssuePreflight();
  assert.equal(mod.DEFAULT_LINT_TIMEOUT_MS, 10_000, 'default child timeout must be 10,000 ms (shorter than 15 s-30 s harness timeouts)');

  const tmp = makeTempDir(t, 'viewsesh-ip-timeout200-');
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'body.md'), validTaskBody(), 'utf8');

  const stallScript = path.join(tmp, 'stall-lint.mjs');
  fs.writeFileSync(stallScript, 'setTimeout(() => {}, 30_000);\n', 'utf8');

  const env = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: short timeout check" --body-file body.md';

  // 1) In-process evaluateIssuePreflight with lintTimeoutMs: 200.
  const t0 = performance.now();
  const res = mod.evaluateIssuePreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env },
    { hookRepoRoot: REPO_ROOT, lintTimeoutMs: 200, lintScriptPath: stallScript },
  );
  const elapsedInProc = performance.now() - t0;
  assert.equal(res.decision, 'warn-allow');
  assert.equal(res.exitCode, 3);
  assert.ok(elapsedInProc < 5_000, `200 ms timeout should finish well under 5 s (took ${Math.round(elapsedInProc)} ms)`);
  assert.match(res.reason ?? '', /timeout|timed out/i);
  assert.match(res.reason ?? '', /\.github\/workflows\/issues\.yml/);
  assert.match(res.reason ?? '', /hook maintainer/i);
  assert.match(res.reason ?? '', /npm run check/);

  // 2) Real CLI subprocess with VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS=200 on Claude and Antigravity adapters.
  const subEnv = cleanEnv({
    HOME: homeDir,
    USERPROFILE: homeDir,
    VIEWSESH_HOOK_LOG_DIR: logDir,
    VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: '200',
    VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: stallScript,
  });

  const adapterPayloads: Array<{ via: 'claude' | 'agy'; payload: string }> = [
    { via: 'claude', payload: JSON.stringify({ tool_name: 'Bash', tool_input: { command: cmd }, cwd: repo }) },
    {
      via: 'agy',
      payload: JSON.stringify({ hookEventName: 'PreToolUse', cwd: repo, toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: cmd } } }),
    },
  ];

  for (const ap of adapterPayloads) {
    const start = performance.now();
    const r = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', ap.via], {
      cwd: REPO_ROOT,
      env: subEnv,
      input: ap.payload,
      encoding: 'utf8',
      timeout: 10_000,
    });
    const elapsed = performance.now() - start;
    assert.equal(r.error, undefined, `${ap.via} subprocess must complete without spawn error`);
    assert.equal(r.status, 0, `${ap.via} timed-out child must fail open with exit 0; stderr=${r.stderr}`);
    assert.equal(r.stdout, '', `${ap.via} fail-open must keep stdout empty`);
    assert.ok(elapsed < 5_000, `${ap.via} 200 ms override must complete well under 5 s (took ${Math.round(elapsed)} ms)`);
    assert.match(r.stderr, /timeout|timed out/i);
    assert.match(r.stderr, /\.github\/workflows\/issues\.yml/);
    assert.match(r.stderr, /hook maintainer/i);
    assert.match(r.stderr, /npm run check/);
  }
});

test('REQ-HOK-604: invalid defined VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS surfaces sanitized REQ-HRN-071 warning without echoing raw value across core and adapters', async (t) => {
  const mod = await loadIssuePreflight();
  const p11 = (await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts')).href)) as {
    scanP11(text: string): Array<{ kind: string; message: string }>;
  };
  const preEmit = (await import(pathToFileURL(CORE_MOD_PATH).href)) as {
    validatePreEmission(input: {
      harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
      stdout: string;
      stderr: string;
      cursorEvent?: 'preToolUse' | 'beforeShellExecution';
    }): { ok: boolean; failedStep?: number; message?: string };
  };

  type EvalWithSkip = (input: IssuePreflightInput, opts?: IssuePreflightOptions & { skipLog?: boolean }) => IssuePreflightDecision;
  const evalPreflight = mod.evaluateIssuePreflight as EvalWithSkip;

  const tmp = makeTempDir(t, 'viewsesh-ip-timeout-env-');
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'valid.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(path.join(repo, 'invalid.md'), 'Missing condensed prefix and required sections.\n', 'utf8');
  const missingLintScript = path.join(tmp, 'nonexistent-timeout-lint.mjs');
  const codexScript = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'codex.ts');

  const baseEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  delete baseEnv.VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS;
  delete baseEnv.VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT;

  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: invalid timeout env check" --body-file valid.md';
  const denyCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: invalid body timeout check" --body-file invalid.md';
  const plantedSecret = ['gh', 'p_', 'TimeoutEnvSecret0123456789'].join('');
  const invalidSecretVal = ['abc', plantedSecret].join('-');

  const assertTimeoutWarningLine = (text: string, label: string) => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    const matchLine = lines.find((l) => /REQ-HRN-071/.test(l) && /VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS/.test(l));
    assert.ok(matchLine, `${label}: expected REQ-HRN-071 line naming VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS; got ${JSON.stringify(lines)}`);
    assert.match(
      matchLine,
      /(?:invalid|default|fallback|ignored)/i,
      `${label}: warning must state explicit invalid/default/fallback/ignored reason; got "${matchLine}"`,
    );
    assert.match(matchLine, /Owner:\s*hook maintainer/i, `${label}: warning must name Owner: hook maintainer; got "${matchLine}"`);
    assert.match(matchLine, /npm run check/, `${label}: warning must include npm run check retest; got "${matchLine}"`);
    return matchLine;
  };

  // 1) Core evaluateIssuePreflight: test every invalid defined VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS value individually.
  const invalidCases: Array<{ label: string; value: string; forbiddenSubstrings: readonly string[]; forbiddenRe?: RegExp }> = [
    { label: 'empty string', value: '', forbiddenSubstrings: [], forbiddenRe: /VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS\s*=\s*['"`]{2}/ },
    { label: 'zero', value: '0', forbiddenSubstrings: [], forbiddenRe: /(?:VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS\s*=\s*0\b|['"`]0['"`])/ },
    { label: 'negative integer', value: '-5', forbiddenSubstrings: ['-5'] },
    { label: 'unit suffix 5s', value: '5s', forbiddenSubstrings: ['5s'] },
    { label: 'planted secret value', value: invalidSecretVal, forbiddenSubstrings: ['abc-', plantedSecret, invalidSecretVal] },
  ];

  for (const tc of invalidCases) {
    const decision = evalPreflight(
      {
        harness: 'claude-code',
        surface: 'cli',
        toolKind: 'shell',
        command: cmd,
        cwd: repo,
        env: { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: tc.value },
      },
      { hookRepoRoot: REPO_ROOT, skipLog: true },
    );
    assert.equal(decision.decision, 'allow', `${tc.label}: valid command must still allow; reason=${decision.reason ?? ''}`);
    assert.equal(decision.exitCode, 0, `${tc.label}: valid command must return semantic exitCode 0`);

    const warnings = (decision as { warnings?: unknown }).warnings;
    assert.ok(
      Array.isArray(warnings) && warnings.length > 0 && warnings.every((w): w is string => typeof w === 'string'),
      `${tc.label}: expected non-empty string[] warnings on decision; got ${JSON.stringify(warnings)}`,
    );
    const joined = (warnings as string[]).join('\n');
    assertTimeoutWarningLine(joined, `core ${tc.label}`);
    assert.deepEqual(p11.scanP11(joined), [], `${tc.label}: warning must be P11-clean`);
    for (const badSub of tc.forbiddenSubstrings) {
      assert.equal(joined.includes(badSub), false, `${tc.label}: warning must never echo raw value substring "${badSub}"`);
    }
    if (tc.forbiddenRe !== undefined) {
      assert.doesNotMatch(joined, tc.forbiddenRe, `${tc.label}: warning must never echo raw value`);
    }
  }

  // 2a) Adapters (claude, cursor beforeShellExecution, cursor preToolUse, agy) on allow surface bounded, pre-emission-validated stderr warnings with zero echo.
  const adapterBadVal = ['bad', plantedSecret].join('-');
  const adapterBadEnv = { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: adapterBadVal };
  const makeAdapters = (
    commandText: string,
  ): Array<{
    label: string;
    via: 'claude' | 'cursor' | 'agy';
    harness: 'claude-code' | 'cursor' | 'antigravity';
    cursorEvent?: 'preToolUse' | 'beforeShellExecution';
    payload: string;
  }> => [
    {
      label: 'claude',
      via: 'claude',
      harness: 'claude-code',
      payload: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: commandText }, cwd: repo }),
    },
    {
      label: 'cursor beforeShellExecution',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'beforeShellExecution',
      payload: JSON.stringify({ hook_event_name: 'beforeShellExecution', cursor_version: '2.4.0', command: commandText, cwd: repo }),
    },
    {
      label: 'cursor preToolUse',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'preToolUse',
      payload: JSON.stringify({
        hook_event_name: 'PreToolUse',
        cursor_version: '2.4.0',
        tool_name: 'run_terminal_command',
        tool_input: { command: commandText },
        cwd: repo,
      }),
    },
    {
      label: 'agy',
      via: 'agy',
      harness: 'antigravity',
      payload: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'conv-timeout-env',
        rootConversationId: 'conv-timeout-env',
        cwd: repo,
        toolCall: { id: 'tc-timeout-env', name: 'run_command', args: { CommandLine: commandText } },
      }),
    },
  ];

  const allowAdapters = makeAdapters(cmd);
  for (const ad of allowAdapters) {
    const wire = mod.runIssuePreflightAdapter(ad.via, ad.payload, adapterBadEnv, { hookRepoRoot: REPO_ROOT });
    assert.equal(wire.exitCode, 0, `${ad.label}: valid command with invalid timeout env must exit 0`);
    assert.equal(wire.stdout, '', `${ad.label}: allow warning must keep stdout empty`);
    assertTimeoutWarningLine(wire.stderr, `${ad.label} allow`);
    assert.ok(Buffer.byteLength(wire.stderr, 'utf8') <= 8_192, `${ad.label}: stderr must stay <= 8,192 B`);
    assert.equal(
      preEmit.validatePreEmission({
        harness: ad.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...(ad.cursorEvent !== undefined ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label}: stderr warning must pass REQ-HOK-608 validatePreEmission`,
    );
    assert.deepEqual(p11.scanP11(wire.stderr), [], `${ad.label}: stderr warning must be P11-clean`);
    assert.equal(wire.stderr.includes('bad-'), false, `${ad.label}: stderr must not echo raw prefix`);
    assert.equal(wire.stderr.includes(plantedSecret), false, `${ad.label}: stderr must not echo planted secret`);
  }

  // 2b) Non-allow adapter cases (deny via failing --body-file AND warn-allow via missing lintScriptPath) must still surface the REQ-HRN-071 timeout warning.
  const denyAdapters = makeAdapters(denyCmd);
  for (const ad of denyAdapters) {
    const denyWire = mod.runIssuePreflightAdapter(ad.via, ad.payload, adapterBadEnv, { hookRepoRoot: REPO_ROOT });
    const isJsonDeny = ad.via === 'agy' || (ad.via === 'cursor' && ad.cursorEvent === 'beforeShellExecution');
    if (isJsonDeny) {
      assert.equal(denyWire.exitCode, 0, `${ad.label} deny: JSON deny must exit 0`);
      const parsedDeny = JSON.parse(denyWire.stdout) as { decision?: string; permission?: string };
      assert.equal(ad.via === 'agy' ? parsedDeny.decision : parsedDeny.permission, 'deny', `${ad.label} deny: must preserve JSON deny payload`);
      assertTimeoutWarningLine(denyWire.stderr, `${ad.label} deny`);
    } else {
      assert.equal(denyWire.exitCode, 2, `${ad.label} deny: exit-2 deny must preserve exit 2`);
      assert.equal(denyWire.stdout, '', `${ad.label} deny: stdout must stay empty`);
      assert.match(denyWire.stderr, /issue-preflight blocked/i, `${ad.label} deny: must preserve original denial text`);
      assertTimeoutWarningLine(denyWire.stderr, `${ad.label} deny`);
    }
    const combined = `${denyWire.stdout}${denyWire.stderr}`;
    assert.ok(Buffer.byteLength(combined, 'utf8') <= 8_192, `${ad.label} deny: combined output must stay <= 8,192 B`);
    assert.equal(
      preEmit.validatePreEmission({
        harness: ad.harness,
        stdout: denyWire.stdout,
        stderr: denyWire.stderr,
        ...(ad.cursorEvent !== undefined ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} deny: output must pass REQ-HOK-608 validatePreEmission`,
    );
    assert.deepEqual(p11.scanP11(combined), [], `${ad.label} deny: output must be P11-clean`);
    assert.equal(combined.includes('bad-'), false, `${ad.label} deny: must not echo raw prefix`);
    assert.equal(combined.includes(plantedSecret), false, `${ad.label} deny: must not echo planted secret`);
  }

  for (const ad of allowAdapters) {
    const warnWire = mod.runIssuePreflightAdapter(ad.via, ad.payload, adapterBadEnv, {
      hookRepoRoot: REPO_ROOT,
      lintScriptPath: missingLintScript,
    });
    assert.equal(warnWire.exitCode, 0, `${ad.label} warn-allow: must exit 0`);
    assert.equal(warnWire.stdout, '', `${ad.label} warn-allow: stdout must stay empty`);
    const lines = warnWire.stderr
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    const hok604Line = lines.find((l) => /REQ-HOK-604/.test(l) && !/VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS/.test(l));
    const timeoutLine = assertTimeoutWarningLine(warnWire.stderr, `${ad.label} warn-allow`);
    assert.ok(hok604Line, `${ad.label} warn-allow: must preserve REQ-HOK-604 fail-open warning; got ${JSON.stringify(lines)}`);
    assert.notStrictEqual(hok604Line, timeoutLine, `${ad.label} warn-allow: REQ-HOK-604 and timeout warning must be separate lines`);
    assert.ok(Buffer.byteLength(warnWire.stderr, 'utf8') <= 8_192, `${ad.label} warn-allow: stderr must stay <= 8,192 B`);
    assert.equal(
      preEmit.validatePreEmission({
        harness: ad.harness,
        stdout: warnWire.stdout,
        stderr: warnWire.stderr,
        ...(ad.cursorEvent !== undefined ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} warn-allow: output must pass REQ-HOK-608 validatePreEmission`,
    );
    assert.deepEqual(p11.scanP11(warnWire.stderr), [], `${ad.label} warn-allow: stderr must be P11-clean`);
    assert.equal(warnWire.stderr.includes('bad-'), false, `${ad.label} warn-allow: must not echo raw prefix`);
    assert.equal(warnWire.stderr.includes(plantedSecret), false, `${ad.label} warn-allow: must not echo planted secret`);
  }

  // 2c) Codex subprocess (codex.ts) surfaces sanitized REQ-HRN-071 timeout warning via systemMessage on allow and deny, with paired clean controls.
  const runCodex = (commandText: string, envObj: Readonly<Record<string, string | undefined>>) => {
    const res = spawnSync(process.execPath, [codexScript], {
      cwd: repo,
      env: envObj,
      input: JSON.stringify({
        session_id: 'codex-timeout-env-check',
        turn_id: 'turn-1',
        cwd: repo,
        hook_event_name: 'PreToolUse',
        tool_use_id: 'tool-1',
        tool_name: 'Bash',
        tool_input: { command: commandText },
      }),
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(res.error, undefined, `codex.ts must complete without spawn error: ${String(res.error)}`);
    assert.equal(res.status, 0, `codex.ts must exit 0; status=${String(res.status)} stderr=${res.stderr}`);
    const parsed = JSON.parse(res.stdout) as {
      hookSpecificOutput?: { hookEventName?: string; permissionDecision?: string; permissionDecisionReason?: string };
      systemMessage?: string;
    };
    return { res, parsed };
  };

  const codexAllowBad = runCodex(cmd, adapterBadEnv);
  assert.equal(codexAllowBad.parsed.hookSpecificOutput?.permissionDecision, undefined, 'codex allow with invalid timeout env must not deny');
  assert.equal(typeof codexAllowBad.parsed.systemMessage, 'string', `codex allow must emit systemMessage; stdout=${codexAllowBad.res.stdout}`);
  assertTimeoutWarningLine(codexAllowBad.parsed.systemMessage ?? '', 'codex allow');
  const codexAllowCombined = `${codexAllowBad.res.stdout}${codexAllowBad.res.stderr}`;
  assert.ok(Buffer.byteLength(codexAllowCombined, 'utf8') <= 8_192, 'codex allow combined output must stay <= 8,192 B');
  assert.equal(
    preEmit.validatePreEmission({ harness: 'codex', stdout: codexAllowBad.res.stdout, stderr: codexAllowBad.res.stderr }).ok,
    true,
    'codex allow warning must pass REQ-HOK-608 validatePreEmission',
  );
  assert.deepEqual(p11.scanP11(codexAllowCombined), [], 'codex allow warning must be P11-clean');
  assert.equal(codexAllowCombined.includes('bad-'), false, 'codex allow must not echo raw prefix');
  assert.equal(codexAllowCombined.includes(plantedSecret), false, 'codex allow must not echo planted secret');

  const codexDenyBad = runCodex(denyCmd, adapterBadEnv);
  assert.equal(codexDenyBad.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'codex deny with invalid timeout env must preserve deny');
  assert.equal(typeof codexDenyBad.parsed.systemMessage, 'string', `codex deny must emit systemMessage; stdout=${codexDenyBad.res.stdout}`);
  assertTimeoutWarningLine(codexDenyBad.parsed.systemMessage ?? '', 'codex deny');
  const codexDenyCombined = `${codexDenyBad.res.stdout}${codexDenyBad.res.stderr}`;
  assert.ok(Buffer.byteLength(codexDenyCombined, 'utf8') <= 8_192, 'codex deny combined output must stay <= 8,192 B');
  assert.equal(
    preEmit.validatePreEmission({ harness: 'codex', stdout: codexDenyBad.res.stdout, stderr: codexDenyBad.res.stderr }).ok,
    true,
    'codex deny warning must pass REQ-HOK-608 validatePreEmission',
  );
  assert.deepEqual(p11.scanP11(codexDenyCombined), [], 'codex deny warning must be P11-clean');
  assert.equal(codexDenyCombined.includes('bad-'), false, 'codex deny must not echo raw prefix');
  assert.equal(codexDenyCombined.includes(plantedSecret), false, 'codex deny must not echo planted secret');

  // 3) Paired positive clean controls: VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS unset (undefined) AND valid ('15000') emit zero warnings across core, adapters, and codex.
  for (const [label, envObj] of [
    ['unset env', baseEnv],
    ['valid 15000 env', { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: '15000' }],
  ] as const) {
    const cleanDecision = evalPreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env: envObj },
      { hookRepoRoot: REPO_ROOT, skipLog: true },
    );
    assert.equal(cleanDecision.decision, 'allow', `${label}: must allow`);
    const cleanWarnings = (cleanDecision as { warnings?: unknown }).warnings;
    assert.ok(
      cleanWarnings === undefined || (Array.isArray(cleanWarnings) && cleanWarnings.length === 0),
      `${label}: must emit zero core warnings; got ${JSON.stringify(cleanWarnings)}`,
    );

    for (const ad of allowAdapters) {
      const cleanWire = mod.runIssuePreflightAdapter(ad.via, ad.payload, envObj, { hookRepoRoot: REPO_ROOT });
      assert.equal(cleanWire.exitCode, 0, `${label} ${ad.label}: must exit 0`);
      assert.equal(cleanWire.stdout, '', `${label} ${ad.label}: stdout must be empty`);
      assert.equal(cleanWire.stderr, '', `${label} ${ad.label}: stderr must be empty; got "${cleanWire.stderr}"`);
    }

    const codexClean = runCodex(cmd, envObj);
    assert.equal(codexClean.parsed.hookSpecificOutput?.permissionDecision, undefined, `${label} codex: must allow`);
    assert.equal(codexClean.parsed.systemMessage, undefined, `${label} codex: must omit systemMessage; got "${codexClean.parsed.systemMessage ?? ''}"`);
    assert.equal(codexClean.res.stderr, '', `${label} codex: stderr must be empty`);
  }
});

test('REQ-HRN-071, REQ-HOK-604: blank or whitespace-only VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT emits sanitized warning without raw echo while falling back to default issue-lint.ts', async (t) => {
  const mod = await loadIssuePreflight();
  const p11 = (await import(pathToFileURL(path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'p11.ts')).href)) as {
    scanP11(text: string): Array<{ kind: string; message: string }>;
  };
  const preEmit = (await import(pathToFileURL(CORE_MOD_PATH).href)) as {
    validatePreEmission(input: {
      harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
      stdout: string;
      stderr: string;
      cursorEvent?: 'preToolUse' | 'beforeShellExecution';
    }): { ok: boolean; failedStep?: number; message?: string };
  };

  type EvalWithSkip = (input: IssuePreflightInput, opts?: IssuePreflightOptions & { skipLog?: boolean }) => IssuePreflightDecision;
  const evalPreflight = mod.evaluateIssuePreflight as EvalWithSkip;

  const tmp = makeTempDir(t, 'viewsesh-ip-lint-script-env-');
  const homeDir = path.join(tmp, 'home');
  const logDir = path.join(tmp, 'hook-logs');
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repo, { recursive: true });
  initViewseshRepo(repo, homeDir);
  fs.writeFileSync(path.join(repo, 'valid.md'), validTaskBody(), 'utf8');
  fs.writeFileSync(
    path.join(repo, 'invalid.md'),
    ['Missing condensed prefix.', '', '## Implementation plan', '', 'Non-compliant body.', ''].join('\n'),
    'utf8',
  );

  // Valid non-blank override script exiting 0 even on invalid.md (proves valid env override still works cleanly).
  const allowAllStubScript = path.join(tmp, 'stub-allow-all.mjs');
  fs.writeFileSync(allowAllStubScript, 'process.exit(0);\n', 'utf8');

  const codexScript = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'codex.ts');
  const baseEnv = cleanEnv({ HOME: homeDir, USERPROFILE: homeDir, VIEWSESH_HOOK_LOG_DIR: logDir });
  delete baseEnv.VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS;
  delete baseEnv.VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT;

  const cmd = 'gh issue create --type Task --milestone v0.0 --title "governance: blank lint script allow check" --body-file valid.md';
  const denyCmd = 'gh issue create --type Task --milestone v0.0 --title "governance: blank lint script deny check" --body-file invalid.md';

  const assertLintScriptWarningLine = (text: string, label: string): string => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
    const matchLine = lines.find((l) => /REQ-HRN-071/.test(l) && /VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT/.test(l));
    assert.ok(matchLine, `${label}: expected REQ-HRN-071 warning naming VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT; got ${JSON.stringify(lines)}`);
    assert.match(
      matchLine,
      /(?:blank|empty|whitespace|invalid|ignored|fallback|default)/i,
      `${label}: warning must state blank/fallback reason; got "${matchLine}"`,
    );
    assert.match(matchLine, /Owner:\s*hook maintainer/i, `${label}: warning must name Owner: hook maintainer; got "${matchLine}"`);
    assert.match(matchLine, /Fix:\s*\S/i, `${label}: warning must include Fix action; got "${matchLine}"`);
    assert.match(matchLine, /Retest:\s*[^\n]*npm run check/i, `${label}: warning must include Retest: npm run check; got "${matchLine}"`);
    assert.deepEqual(p11.scanP11(matchLine), [], `${label}: warning must be P11-clean`);
    assert.doesNotMatch(
      matchLine,
      /VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT\s*=\s*['"`]/i,
      `${label}: warning must never echo raw assigned value; got "${matchLine}"`,
    );
    assert.equal(matchLine.includes('\t'), false, `${label}: warning must never echo raw tab characters`);
    assert.equal(matchLine.includes('\r'), false, `${label}: warning must never echo raw CR characters`);
    assert.doesNotMatch(matchLine, / {3,}/, `${label}: warning must never echo raw multi-space whitespace`);
    assert.equal(matchLine.includes(REPO_ROOT), false, `${label}: warning must never echo absolute repository path`);
    return matchLine;
  };

  // 1) Core evaluateIssuePreflight: every blank/whitespace variant emits the sanitized warning AND really falls back to default issue-lint.ts.
  const blankVariants: Array<{ label: string; value: string }> = [
    { label: 'empty string', value: '' },
    { label: 'spaces only', value: '   ' },
    { label: 'tabs and newline', value: '\t  \n  ' },
    { label: 'CRLF whitespace', value: '  \r\n  ' },
  ];

  for (const tc of blankVariants) {
    const blankEnv = { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: tc.value };

    // Valid body allows via default issue-lint.ts and attaches warning.
    const allowDec = evalPreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env: blankEnv },
      { hookRepoRoot: REPO_ROOT, skipLog: true },
    );
    assert.equal(allowDec.decision, 'allow', `${tc.label}: valid body must allow via default issue-lint.ts; reason=${allowDec.reason ?? ''}`);
    assert.equal(allowDec.exitCode, 0, `${tc.label}: valid body must return exitCode 0`);
    const allowWarnings = (allowDec as { warnings?: unknown }).warnings;
    assert.ok(
      Array.isArray(allowWarnings) && allowWarnings.length > 0 && allowWarnings.every((w): w is string => typeof w === 'string'),
      `${tc.label}: expected non-empty string[] warnings on allow decision; got ${JSON.stringify(allowWarnings)}`,
    );
    const allowJoined = (allowWarnings as string[]).join('\n');
    assertLintScriptWarningLine(allowJoined, `core allow ${tc.label}`);
    assert.equal(
      preEmit.validatePreEmission({ harness: 'claude-code', stdout: '', stderr: `${allowJoined}\n` }).ok,
      true,
      `${tc.label}: core allow warning must pass REQ-HOK-608 validatePreEmission`,
    );

    // Invalid body denies via real default issue-lint.ts (ISS-CND-001) AND still attaches warning.
    const denyDec = evalPreflight(
      { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: denyCmd, cwd: repo, env: blankEnv },
      { hookRepoRoot: REPO_ROOT, skipLog: true },
    );
    assert.equal(denyDec.decision, 'deny', `${tc.label}: invalid body must deny via real default issue-lint.ts`);
    assert.equal(denyDec.exitCode, 1, `${tc.label}: invalid body must return lint exitCode 1`);
    assert.ok(denyDec.ruleIds.includes('ISS-CND-001'), `${tc.label}: expected ISS-CND-001 from default issue-lint.ts; got ${JSON.stringify(denyDec.ruleIds)}`);
    const denyWarnings = (denyDec as { warnings?: unknown }).warnings;
    assert.ok(
      Array.isArray(denyWarnings) && denyWarnings.length > 0 && denyWarnings.every((w): w is string => typeof w === 'string'),
      `${tc.label}: expected non-empty string[] warnings on deny decision; got ${JSON.stringify(denyWarnings)}`,
    );
    assertLintScriptWarningLine((denyWarnings as string[]).join('\n'), `core deny ${tc.label}`);
  }

  // Combined invalid env vars (blank VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT + invalid VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS) preserve both distinct warnings.
  const combinedDec = evalPreflight(
    {
      harness: 'claude-code',
      surface: 'cli',
      toolKind: 'shell',
      command: cmd,
      cwd: repo,
      env: { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: '   ', VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS: 'bad-timeout' },
    },
    { hookRepoRoot: REPO_ROOT, skipLog: true },
  );
  assert.equal(combinedDec.decision, 'allow');
  const combinedWarnings = ((combinedDec as { warnings?: unknown }).warnings ?? []) as string[];
  assert.ok(combinedWarnings.length >= 2, `expected both lint-script and timeout warnings; got ${JSON.stringify(combinedWarnings)}`);
  const combinedJoined = combinedWarnings.join('\n');
  const scriptWarnLine = assertLintScriptWarningLine(combinedJoined, 'combined env');
  const timeoutWarnLine = combinedWarnings.find((w) => /REQ-HRN-071/.test(w) && /VIEWSESH_ISSUE_PREFLIGHT_TIMEOUT_MS/.test(w));
  assert.ok(timeoutWarnLine !== undefined, `expected separate timeout warning line; got ${JSON.stringify(combinedWarnings)}`);
  assert.notStrictEqual(scriptWarnLine, timeoutWarnLine);

  // 2) Adapters (claude, cursor beforeShellExecution, cursor preToolUse, agy), real CLI subprocess, and Codex subprocess surface bounded warning on allow and deny.
  const blankAdapterEnv = { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: '   \t  ' };
  const makeAdapters = (
    commandText: string,
  ): Array<{
    label: string;
    via: 'claude' | 'cursor' | 'agy';
    harness: 'claude-code' | 'cursor' | 'antigravity';
    cursorEvent?: 'preToolUse' | 'beforeShellExecution';
    payload: string;
  }> => [
    {
      label: 'claude',
      via: 'claude',
      harness: 'claude-code',
      payload: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: commandText }, cwd: repo }),
    },
    {
      label: 'cursor beforeShellExecution',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'beforeShellExecution',
      payload: JSON.stringify({ hook_event_name: 'beforeShellExecution', cursor_version: '2.4.0', command: commandText, cwd: repo }),
    },
    {
      label: 'cursor preToolUse',
      via: 'cursor',
      harness: 'cursor',
      cursorEvent: 'preToolUse',
      payload: JSON.stringify({
        hook_event_name: 'PreToolUse',
        cursor_version: '2.4.0',
        tool_name: 'run_terminal_command',
        tool_input: { command: commandText },
        cwd: repo,
      }),
    },
    {
      label: 'agy',
      via: 'agy',
      harness: 'antigravity',
      payload: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'conv-lint-script-env',
        rootConversationId: 'conv-lint-script-env',
        cwd: repo,
        toolCall: { id: 'tc-lint-script-env', name: 'run_command', args: { CommandLine: commandText } },
      }),
    },
  ];

  const allowAdapters = makeAdapters(cmd);
  for (const ad of allowAdapters) {
    const wire = mod.runIssuePreflightAdapter(ad.via, ad.payload, blankAdapterEnv, { hookRepoRoot: REPO_ROOT });
    assert.equal(wire.exitCode, 0, `${ad.label} allow: must exit 0`);
    assert.equal(wire.stdout, '', `${ad.label} allow: stdout must stay empty`);
    assertLintScriptWarningLine(wire.stderr, `${ad.label} allow`);
    assert.ok(Buffer.byteLength(wire.stderr, 'utf8') <= 8_192, `${ad.label} allow: stderr must stay <= 8,192 B`);
    assert.equal(
      preEmit.validatePreEmission({
        harness: ad.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...(ad.cursorEvent !== undefined ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} allow: must pass REQ-HOK-608 validatePreEmission`,
    );
  }

  const denyAdapters = makeAdapters(denyCmd);
  for (const ad of denyAdapters) {
    const wire = mod.runIssuePreflightAdapter(ad.via, ad.payload, blankAdapterEnv, { hookRepoRoot: REPO_ROOT });
    const isJsonDeny = ad.via === 'agy' || (ad.via === 'cursor' && ad.cursorEvent === 'beforeShellExecution');
    if (isJsonDeny) {
      assert.equal(wire.exitCode, 0, `${ad.label} deny: JSON deny must exit 0`);
      const parsed = JSON.parse(wire.stdout) as { decision?: string; permission?: string; reason?: string; agent_message?: string };
      assert.equal(ad.via === 'agy' ? parsed.decision : parsed.permission, 'deny', `${ad.label} deny: must preserve JSON deny`);
      assert.match(ad.via === 'agy' ? (parsed.reason ?? '') : (parsed.agent_message ?? ''), /ISS-CND-001/, `${ad.label} deny: must run default issue-lint.ts`);
      assertLintScriptWarningLine(wire.stderr, `${ad.label} deny`);
    } else {
      assert.equal(wire.exitCode, 2, `${ad.label} deny: exit-2 deny must preserve exit 2`);
      assert.equal(wire.stdout, '', `${ad.label} deny: stdout must stay empty`);
      assert.match(wire.stderr, /ISS-CND-001/, `${ad.label} deny: must run default issue-lint.ts`);
      assertLintScriptWarningLine(wire.stderr, `${ad.label} deny`);
    }
    const combined = `${wire.stdout}${wire.stderr}`;
    assert.ok(Buffer.byteLength(combined, 'utf8') <= 8_192, `${ad.label} deny: combined output must stay <= 8,192 B`);
    assert.equal(
      preEmit.validatePreEmission({
        harness: ad.harness,
        stdout: wire.stdout,
        stderr: wire.stderr,
        ...(ad.cursorEvent !== undefined ? { cursorEvent: ad.cursorEvent } : {}),
      }).ok,
      true,
      `${ad.label} deny: must pass REQ-HOK-608 validatePreEmission`,
    );
  }

  // Real CLI subprocess (--via claude) surfaces bounded stderr warning.
  const cliSub = spawnSync(process.execPath, [CLI_MOD_PATH, '--via', 'claude'], {
    cwd: REPO_ROOT,
    env: blankAdapterEnv,
    input: allowAdapters[0].payload,
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.equal(cliSub.error, undefined, `CLI subprocess spawn error: ${String(cliSub.error)}`);
  assert.equal(cliSub.status, 0, `CLI subprocess allow must exit 0; stderr=${cliSub.stderr}`);
  assert.equal(cliSub.stdout, '');
  assertLintScriptWarningLine(cliSub.stderr, 'CLI --via claude allow');

  // Codex subprocess (codex.ts) surfaces bounded systemMessage warning on allow and deny.
  const runCodex = (commandText: string, envObj: Readonly<Record<string, string | undefined>>) => {
    const res = spawnSync(process.execPath, [codexScript], {
      cwd: repo,
      env: envObj,
      input: JSON.stringify({
        session_id: 'codex-lint-script-env',
        turn_id: 'turn-1',
        cwd: repo,
        hook_event_name: 'PreToolUse',
        tool_use_id: 'tool-1',
        tool_name: 'Bash',
        tool_input: { command: commandText },
      }),
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(res.error, undefined, `codex.ts spawn error: ${String(res.error)}`);
    assert.equal(res.status, 0, `codex.ts must exit 0; status=${String(res.status)} stderr=${res.stderr}`);
    const parsed = JSON.parse(res.stdout) as {
      hookSpecificOutput?: { permissionDecision?: string; permissionDecisionReason?: string };
      systemMessage?: string;
    };
    return { res, parsed };
  };

  const codexAllowBad = runCodex(cmd, blankAdapterEnv);
  assert.equal(codexAllowBad.parsed.hookSpecificOutput?.permissionDecision, undefined, 'codex allow must not deny');
  assert.equal(typeof codexAllowBad.parsed.systemMessage, 'string', `codex allow must emit systemMessage; stdout=${codexAllowBad.res.stdout}`);
  assertLintScriptWarningLine(codexAllowBad.parsed.systemMessage ?? '', 'codex allow');
  assert.equal(
    preEmit.validatePreEmission({ harness: 'codex', stdout: codexAllowBad.res.stdout, stderr: codexAllowBad.res.stderr }).ok,
    true,
    'codex allow warning must pass REQ-HOK-608 validatePreEmission',
  );

  const codexDenyBad = runCodex(denyCmd, blankAdapterEnv);
  assert.equal(codexDenyBad.parsed.hookSpecificOutput?.permissionDecision, 'deny', 'codex deny must preserve deny');
  assert.match(codexDenyBad.parsed.hookSpecificOutput?.permissionDecisionReason ?? '', /ISS-CND-001/, 'codex deny must run default issue-lint.ts');
  assert.equal(typeof codexDenyBad.parsed.systemMessage, 'string', `codex deny must emit systemMessage; stdout=${codexDenyBad.res.stdout}`);
  assertLintScriptWarningLine(codexDenyBad.parsed.systemMessage ?? '', 'codex deny');
  assert.equal(
    preEmit.validatePreEmission({ harness: 'codex', stdout: codexDenyBad.res.stdout, stderr: codexDenyBad.res.stderr }).ok,
    true,
    'codex deny warning must pass REQ-HOK-608 validatePreEmission',
  );

  // 3) Paired clean controls (REQ-GOV-029): unset VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT AND valid non-blank override emit zero warnings.
  const unsetDec = evalPreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: cmd, cwd: repo, env: baseEnv },
    { hookRepoRoot: REPO_ROOT, skipLog: true },
  );
  assert.equal(unsetDec.decision, 'allow', 'unset env control must allow valid body');
  const unsetWarnings = (unsetDec as { warnings?: unknown }).warnings;
  assert.ok(
    unsetWarnings === undefined || (Array.isArray(unsetWarnings) && unsetWarnings.length === 0),
    `unset env control must emit zero warnings; got ${JSON.stringify(unsetWarnings)}`,
  );
  for (const ad of allowAdapters) {
    const cleanWire = mod.runIssuePreflightAdapter(ad.via, ad.payload, baseEnv, { hookRepoRoot: REPO_ROOT });
    assert.equal(cleanWire.exitCode, 0, `unset ${ad.label}: must exit 0`);
    assert.equal(cleanWire.stdout, '', `unset ${ad.label}: stdout must be empty`);
    assert.equal(cleanWire.stderr, '', `unset ${ad.label}: stderr must be empty; got "${cleanWire.stderr}"`);
  }
  const codexUnset = runCodex(cmd, baseEnv);
  assert.equal(codexUnset.parsed.hookSpecificOutput?.permissionDecision, undefined, 'unset codex: must allow');
  assert.equal(codexUnset.parsed.systemMessage, undefined, `unset codex: must omit systemMessage; got "${codexUnset.parsed.systemMessage ?? ''}"`);
  assert.equal(codexUnset.res.stderr, '', 'unset codex: stderr must be empty');

  // Valid non-blank env override actually runs the override script (allowing invalid.md) with zero warnings.
  const validOverrideEnv = { ...baseEnv, VIEWSESH_ISSUE_PREFLIGHT_LINT_SCRIPT: allowAllStubScript };
  const overrideDec = evalPreflight(
    { harness: 'claude-code', surface: 'cli', toolKind: 'shell', command: denyCmd, cwd: repo, env: validOverrideEnv },
    { hookRepoRoot: REPO_ROOT, skipLog: true },
  );
  assert.equal(overrideDec.decision, 'allow', 'valid non-blank env override script must execute and allow');
  const overrideWarnings = (overrideDec as { warnings?: unknown }).warnings;
  assert.ok(
    overrideWarnings === undefined || (Array.isArray(overrideWarnings) && overrideWarnings.length === 0),
    `valid non-blank env override must emit zero warnings; got ${JSON.stringify(overrideWarnings)}`,
  );
});
