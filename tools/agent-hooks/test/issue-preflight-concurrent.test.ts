// Unit and concurrent-execution environment tests for RFC-0042 REQ-HOK-607
// (reach-evidence validation and order-independent concurrent PreToolUse hooks
// alongside credential-guard, corpus-guard, and test-first; TC-0042-01, TC-0042-02).
//
// Uses an existence-guarded dynamic import so RED commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and GREEN passes without modifying this file.

import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { runHook as runCorpusGuard } from '../src/corpus-guard.ts';
import { runCredentialGuard } from '../src/credential-guard.ts';
import { runTestFirst } from '../src/test-first.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CORE_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight', 'index.ts');
const CLI_MOD_PATH = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');
const CRED_GUARD_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'credential-guard.ts');
const CORPUS_GUARD_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'corpus-guard.ts');
const TEST_FIRST_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'test-first.ts');

interface WireResponse {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface IssuePreflightOptions {
  hookRepoRoot?: string;
}

interface ReachEvidenceRecord {
  harness: 'claude-code' | 'cursor' | 'antigravity' | 'codex' | 'opencode';
  surface: 'cli' | 'tui' | 'app' | 'desktop';
  osArch: string;
  harnessBuild: string;
  gitObjectFormat: 'sha256' | 'sha1';
  deniedInvalidGhIssue: boolean;
  allowedBenignGhView: boolean;
  allowedBenignMcpRead: boolean;
  cursorMcpDenyPrecedenceProof?: boolean;
}

interface IssuePreflightCoreModule {
  runIssuePreflightAdapter(
    via: 'claude' | 'cursor' | 'agy',
    stdin: string | Buffer,
    env?: Readonly<Record<string, string | undefined>>,
    opts?: IssuePreflightOptions,
  ): WireResponse;
  validateReachEvidence(record: unknown): { ok: boolean; errors: string[] };
}

async function loadCore(): Promise<IssuePreflightCoreModule> {
  assert.equal(fs.existsSync(CORE_MOD_PATH), true, `expected ${CORE_MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(CORE_MOD_PATH).href)) as Partial<IssuePreflightCoreModule>;
  assert.equal(typeof mod.runIssuePreflightAdapter, 'function', 'issue-preflight/index.ts must export runIssuePreflightAdapter');
  assert.equal(typeof mod.validateReachEvidence, 'function', 'issue-preflight/index.ts must export validateReachEvidence');
  return mod as IssuePreflightCoreModule;
}

function makeFixtureRepo(t: TestContext) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ip-concurrent-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(dir, 'repo');
  const home = path.join(dir, 'home');
  const logDir = path.join(dir, 'hook-logs');
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(home, { recursive: true });

  const env: Record<string, string | undefined> = {
    HOME: home,
    USERPROFILE: home,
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
  git('remote', 'add', 'origin', 'https://github.com/nobul-tech/viewsesh.git');
  const writeRel = (rel: string, content: string): string => {
    const full = path.join(cwd, ...rel.split('/'));
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
    return full;
  };
  writeRel('agents/gate-modes.json', JSON.stringify({ 'test-first': 'enforce' }));
  writeRel('README.md', '# concurrent fixture\n');
  git('add', 'agents', 'README.md');
  git('-c', 'user.name=viewsesh-test', '-c', 'user.email=viewsesh-test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'test: base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  return { dir, cwd, home, logDir, env };
}

function spawnHookAsync(scriptPath: string, args: string[], input: string, cwd: string, env: Record<string, string | undefined>): Promise<WireResponse> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => errChunks.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      resolve({
        exitCode: code ?? 1,
        stdout: Buffer.concat(outChunks).toString('utf8'),
        stderr: Buffer.concat(errChunks).toString('utf8'),
      });
    });
    child.stdin.end(input, 'utf8');
  });
}

function isAgyDeny(res: WireResponse): boolean {
  if (res.stdout.trim() === '') return false;
  const parsed = JSON.parse(res.stdout) as { decision?: string };
  return parsed.decision === 'deny';
}

test('REQ-HOK-607 validateReachEvidence accepts valid surface records and rejects missing gitObjectFormat, missing benign controls, or missing Cursor #275 precedence proof', async () => {
  const core = await loadCore();

  const baseRecord: ReachEvidenceRecord = {
    harness: 'claude-code',
    surface: 'cli',
    osArch: 'darwin-arm64',
    harnessBuild: '2.1.100',
    gitObjectFormat: 'sha256',
    deniedInvalidGhIssue: true,
    allowedBenignGhView: true,
    allowedBenignMcpRead: true,
  };

  assert.deepEqual(core.validateReachEvidence(baseRecord), { ok: true, errors: [] });
  assert.deepEqual(core.validateReachEvidence({ ...baseRecord, gitObjectFormat: 'sha1', harness: 'antigravity', surface: 'app' }), { ok: true, errors: [] });
  assert.deepEqual(core.validateReachEvidence({ ...baseRecord, harness: 'codex', surface: 'desktop' }), { ok: true, errors: [] });
  assert.deepEqual(core.validateReachEvidence({ ...baseRecord, harness: 'opencode', surface: 'tui' }), { ok: true, errors: [] });
  assert.deepEqual(core.validateReachEvidence({ ...baseRecord, harness: 'cursor', surface: 'cli', cursorMcpDenyPrecedenceProof: true }), {
    ok: true,
    errors: [],
  });

  // Reject non-objects.
  for (const invalid of [null, undefined, 'string', 42, []]) {
    const r = core.validateReachEvidence(invalid);
    assert.equal(r.ok, false, `non-object ${JSON.stringify(invalid)} must fail reach validation`);
    assert.ok(r.errors.length > 0);
  }

  // Reject missing or invalid gitObjectFormat.
  const noObjFmt = { ...baseRecord } as Record<string, unknown>;
  delete noObjFmt.gitObjectFormat;
  const rNoFmt = core.validateReachEvidence(noObjFmt);
  assert.equal(rNoFmt.ok, false, 'missing gitObjectFormat must fail');
  assert.match(rNoFmt.errors.join('\n'), /gitObjectFormat|object format/i);

  const badObjFmt = core.validateReachEvidence({ ...baseRecord, gitObjectFormat: 'md5' });
  assert.equal(badObjFmt.ok, false, 'unsupported gitObjectFormat must fail');
  assert.match(badObjFmt.errors.join('\n'), /gitObjectFormat|sha256|sha1/i);

  // Reject missing denied invalid gh issue proof or missing benign controls.
  for (const field of ['deniedInvalidGhIssue', 'allowedBenignGhView', 'allowedBenignMcpRead'] as const) {
    const rFalse = core.validateReachEvidence({ ...baseRecord, [field]: false });
    assert.equal(rFalse.ok, false, `${field}=false must fail reach validation`);
    assert.ok(rFalse.errors.length > 0, `${field}=false must report an error`);
  }

  // Reject Cursor record missing #275 MCP deny-vs-allow precedence proof.
  const cursorNoProof = core.validateReachEvidence({ ...baseRecord, harness: 'cursor', surface: 'cli' });
  assert.equal(cursorNoProof.ok, false, 'Cursor reach record without cursorMcpDenyPrecedenceProof must fail');
  assert.match(cursorNoProof.errors.join('\n'), /cursorMcpDenyPrecedenceProof|precedence|#275/i);

  const cursorFalseProof = core.validateReachEvidence({
    ...baseRecord,
    harness: 'cursor',
    surface: 'cli',
    cursorMcpDenyPrecedenceProof: false,
  });
  assert.equal(cursorFalseProof.ok, false, 'Cursor reach record with cursorMcpDenyPrecedenceProof=false must fail');

  // Reject invalid harness, invalid surface, empty osArch, empty harnessBuild.
  assert.equal(core.validateReachEvidence({ ...baseRecord, harness: 'other' }).ok, false);
  assert.equal(core.validateReachEvidence({ ...baseRecord, surface: 'browser' }).ok, false);
  assert.equal(core.validateReachEvidence({ ...baseRecord, osArch: '' }).ok, false);
  assert.equal(core.validateReachEvidence({ ...baseRecord, harnessBuild: '   ' }).ok, false);
});

test('REQ-HOK-607 concurrent PreToolUse execution alongside credential-guard, corpus-guard, and test-first produces identical order-independent outcomes in both orders', async (t) => {
  const core = await loadCore();
  const fx = makeFixtureRepo(t);
  const opts: IssuePreflightOptions = { hookRepoRoot: fx.cwd };

  // 1. issue-preflight vs credential-guard (Antigravity --via agy) in both orders.
  const agyInvalidIssue = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'c-1',
    rootConversationId: 'c-1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: 'gh issue create --title "t" --body "inline"' } },
  });
  const agyCredRead = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'c-1',
    rootConversationId: 'c-1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-2', name: 'run_command', args: { CommandLine: 'cat ~/.ssh/id_rsa' } },
  });
  const agyBothDeny = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'c-1',
    rootConversationId: 'c-1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-3', name: 'run_command', args: { CommandLine: 'gh issue create --title "t" --body-file ~/.ssh/id_rsa' } },
  });

  for (const [label, payload, expectPreflightDeny, expectCredDeny] of [
    ['invalid gh issue', agyInvalidIssue, true, false],
    ['credential read', agyCredRead, false, true],
    ['both deny', agyBothDeny, true, true],
  ] as const) {
    // Order A: issue-preflight then credential-guard
    const aIp = core.runIssuePreflightAdapter('agy', payload, fx.env, opts);
    const aCred = runCredentialGuard(payload, fx.env);
    // Order B: credential-guard then issue-preflight
    const bCred = runCredentialGuard(payload, fx.env);
    const bIp = core.runIssuePreflightAdapter('agy', payload, fx.env, opts);

    assert.deepEqual(aIp, bIp, `${label}: issue-preflight output must be order-independent`);
    assert.deepEqual(aCred, bCred, `${label}: credential-guard output must be order-independent`);
    assert.equal(isAgyDeny(aIp), expectPreflightDeny, `${label}: issue-preflight deny mismatch`);
    assert.equal(isAgyDeny(aCred), expectCredDeny, `${label}: credential-guard deny mismatch`);
    assert.equal(isAgyDeny(aIp) || isAgyDeny(aCred), isAgyDeny(bIp) || isAgyDeny(bCred), `${label}: combined decision must be order-independent`);
  }

  // 2. issue-preflight vs test-first (Claude Code --via claude) in both orders.
  const claudeInvalidIssue = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "t" --body "inline"' },
    cwd: fx.cwd,
  });
  const claudeSourceWrite = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'echo x > packages/demo/src/a.ts' },
    cwd: fx.cwd,
  });

  for (const [label, payload, expectPreflightCode, expectTestFirstCode] of [
    ['invalid gh issue', claudeInvalidIssue, 2, 0],
    ['source write without test', claudeSourceWrite, 0, 2],
  ] as const) {
    const aIp = core.runIssuePreflightAdapter('claude', payload, fx.env, opts);
    const aTf = runTestFirst(payload, fx.env, ['--via', 'claude']);
    const bTf = runTestFirst(payload, fx.env, ['--via', 'claude']);
    const bIp = core.runIssuePreflightAdapter('claude', payload, fx.env, opts);

    assert.deepEqual(aIp, bIp, `${label}: issue-preflight output must be order-independent with test-first`);
    assert.deepEqual(aTf, bTf, `${label}: test-first output must be order-independent with issue-preflight`);
    assert.equal(aIp.exitCode, expectPreflightCode, `${label}: issue-preflight exit code mismatch`);
    assert.equal(aTf.exitCode, expectTestFirstCode, `${label}: test-first exit code mismatch`);
  }

  // 3. issue-preflight vs corpus-guard (Claude Code --via claude) on Write|Edit payloads in both orders
  // (corpus-guard matches Write|Edit and intentionally fails closed per REQ-HRN-012 without file_path).
  const claudeJsonlWrite = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Write',
    tool_input: { file_path: path.join(fx.cwd, 'notes.jsonl'), content: '{"ok":true}\n' },
    cwd: fx.cwd,
  });
  const claudeCleanWrite = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Write',
    tool_input: { file_path: path.join(fx.cwd, 'docs', 'note.md'), content: '# Clean note\n' },
    cwd: fx.cwd,
  });

  for (const [label, payload, expectPreflightCode, expectCorpusCode] of [
    ['jsonl write blocked by corpus-guard', claudeJsonlWrite, 0, 2],
    ['clean markdown write allowed by both hooks', claudeCleanWrite, 0, 0],
  ] as const) {
    const aIp = core.runIssuePreflightAdapter('claude', payload, fx.env, opts);
    const aCg = runCorpusGuard(payload, fx.env, 'claude');
    const bCg = runCorpusGuard(payload, fx.env, 'claude');
    const bIp = core.runIssuePreflightAdapter('claude', payload, fx.env, opts);

    assert.deepEqual(aIp, bIp, `${label}: issue-preflight output must be order-independent with corpus-guard`);
    assert.deepEqual(aCg, bCg, `${label}: corpus-guard output must be order-independent with issue-preflight`);
    assert.equal(aIp.exitCode, expectPreflightCode, `${label}: issue-preflight exit code mismatch`);
    assert.equal(aCg.exitCode, expectCorpusCode, `${label}: corpus-guard exit code mismatch`);
  }
});

test('REQ-HOK-607 environment: parallel real-process PreToolUse execution alongside credential-guard, corpus-guard, and test-first is order-independent and preserves valid JSONL logs', async (t) => {
  await loadCore();
  assert.equal(fs.existsSync(CLI_MOD_PATH), true, `expected ${CLI_MOD_PATH} to exist`);
  const fx = makeFixtureRepo(t);

  const agyInvalidIssue = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'env-c1',
    rootConversationId: 'env-c1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: 'gh issue create --title "t" --body "inline"' } },
  });
  const agyBenign = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'env-c1',
    rootConversationId: 'env-c1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-2', name: 'run_command', args: { CommandLine: 'gh issue view 425' } },
  });
  const agyCred = JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'env-c1',
    rootConversationId: 'env-c1',
    cwd: fx.cwd,
    toolCall: { id: 'tc-3', name: 'run_command', args: { CommandLine: 'cat ~/.ssh/id_rsa' } },
  });

  const runPairParallel = async (payload: string, reverse: boolean): Promise<{ ip: WireResponse; cred: WireResponse; tf: WireResponse }> => {
    const tasks = [
      () => spawnHookAsync(CLI_MOD_PATH, ['--via', 'agy'], payload, fx.cwd, fx.env),
      () => spawnHookAsync(CRED_GUARD_SCRIPT, ['--via', 'agy'], payload, fx.cwd, fx.env),
      () => spawnHookAsync(TEST_FIRST_SCRIPT, ['--via', 'agy'], payload, fx.cwd, fx.env),
    ];
    if (reverse) {
      const [tf, cred, ip] = await Promise.all([tasks[2](), tasks[1](), tasks[0]()]);
      return { ip, cred, tf };
    }
    const [ip, cred, tf] = await Promise.all([tasks[0](), tasks[1](), tasks[2]()]);
    return { ip, cred, tf };
  };

  for (const [label, payload, expectIpDeny, expectCredDeny] of [
    ['parallel invalid issue', agyInvalidIssue, true, false],
    ['parallel benign view', agyBenign, false, false],
    ['parallel credential read', agyCred, false, true],
  ] as const) {
    const forward = await runPairParallel(payload, false);
    const reverse = await runPairParallel(payload, true);
    assert.deepEqual(forward.ip, reverse.ip, `${label}: parallel issue-preflight differs by launch order`);
    assert.deepEqual(forward.cred, reverse.cred, `${label}: parallel credential-guard differs by launch order`);
    assert.deepEqual(forward.tf, reverse.tf, `${label}: parallel test-first differs by launch order`);
    assert.equal(isAgyDeny(forward.ip), expectIpDeny, `${label}: unexpected issue-preflight decision`);
    assert.equal(isAgyDeny(forward.cred), expectCredDeny, `${label}: unexpected credential-guard decision`);
    assert.equal(isAgyDeny(forward.tf), false, `${label}: test-first should not block read/gh commands`);
  }

  // Parallel Claude Code subprocesses: Bash (issue-preflight + test-first) and
  // Write (issue-preflight + corpus-guard + test-first, matching .claude/settings.json matchers).
  const claudeInvalidIssue = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'gh issue create --title "t" --body "inline"' },
    cwd: fx.cwd,
  });
  const [cIp1, cTf1] = await Promise.all([
    spawnHookAsync(CLI_MOD_PATH, ['--via', 'claude'], claudeInvalidIssue, fx.cwd, fx.env),
    spawnHookAsync(TEST_FIRST_SCRIPT, ['--via', 'claude'], claudeInvalidIssue, fx.cwd, fx.env),
  ]);
  const [cTf2, cIp2] = await Promise.all([
    spawnHookAsync(TEST_FIRST_SCRIPT, ['--via', 'claude'], claudeInvalidIssue, fx.cwd, fx.env),
    spawnHookAsync(CLI_MOD_PATH, ['--via', 'claude'], claudeInvalidIssue, fx.cwd, fx.env),
  ]);
  assert.deepEqual(cIp1, cIp2);
  assert.deepEqual(cTf1, cTf2);
  assert.equal(cIp1.exitCode, 2);
  assert.equal(cTf1.exitCode, 0);

  const claudeWriteJsonl = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'Write',
    tool_input: { file_path: path.join(fx.cwd, 'notes.jsonl'), content: '{"ok":true}\n' },
    cwd: fx.cwd,
  });
  const [wIp1, wCg1, wTf1] = await Promise.all([
    spawnHookAsync(CLI_MOD_PATH, ['--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
    spawnHookAsync(CORPUS_GUARD_SCRIPT, ['--hook', '--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
    spawnHookAsync(TEST_FIRST_SCRIPT, ['--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
  ]);
  const [wTf2, wCg2, wIp2] = await Promise.all([
    spawnHookAsync(TEST_FIRST_SCRIPT, ['--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
    spawnHookAsync(CORPUS_GUARD_SCRIPT, ['--hook', '--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
    spawnHookAsync(CLI_MOD_PATH, ['--via', 'claude'], claudeWriteJsonl, fx.cwd, fx.env),
  ]);
  assert.deepEqual(wIp1, wIp2);
  assert.deepEqual(wCg1, wCg2);
  assert.deepEqual(wTf1, wTf2);
  assert.equal(wIp1.exitCode, 0);
  assert.equal(wCg1.exitCode, 2);
  assert.equal(wTf1.exitCode, 0);

  // Concurrent compliance-log appends produce valid, uncorrupted JSONL lines.
  const parallelLogDir = path.join(fx.dir, 'parallel-logs');
  const parallelEnv = { ...fx.env, VIEWSESH_HOOK_LOG_DIR: parallelLogDir };
  const results = await Promise.all(
    Array.from({ length: 4 }, () => spawnHookAsync(CLI_MOD_PATH, ['--via', 'claude'], claudeInvalidIssue, fx.cwd, parallelEnv)),
  );
  for (const r of results) assert.equal(r.exitCode, 2);
  const logFiles = fs.readdirSync(parallelLogDir).filter((f) => /^issue-preflight-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f));
  assert.equal(logFiles.length, 1, 'concurrent appends on the same day must write one daily JSONL file');
  const lines = fs.readFileSync(path.join(parallelLogDir, logFiles[0]), 'utf8').trim().split('\n');
  assert.equal(lines.length, 4, 'all 4 concurrent hook processes must record intact JSONL lines');
  for (const line of lines) {
    const parsed = JSON.parse(line) as Record<string, unknown>;
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.decision, 'deny');
  }
});
