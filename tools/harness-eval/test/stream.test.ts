// Stream parsers for live runs: cost, tokens, text, hook and denial evidence, Read calls,
// sign-in and runner failures, and the InstructionsLoaded probe log
// (RFC-0014 REQ-HRN-207, 211, 212, 214, 224 to 226, 235, 245, 246; contract 65ce-20 Batches A and A2).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { HarnessId } from '../src/scheduled.ts';
import type { HarnessRun, StreamEvidence } from '../src/stream.ts';
import {
  AGENT_DENIALS,
  AGENT_INIT_ONLY,
  AGENT_NOT_DENIED,
  AGENT_READS,
  AGENT_SIGNIN_LONG_STDERR,
  AGENT_SIGNIN_NOTICE_STDERR,
  AGENT_SIGNIN_PHRASES,
  AGENT_SIGNIN_STDERR,
  AGENT_SUCCESS,
  AGENT_TEXT_FALLBACK,
  AGY_AUTHORIZATION_ERROR,
  AGY_DENIALS,
  AGY_HOOK_DENIALS,
  AGY_HOOK_DENIALS_FILTERED,
  AGY_LEGACY_READS,
  AGY_NO_RESULT,
  AGY_OK,
  AGY_QUOTA,
  AGY_QUOTA_CODE_ONLY_STDERR,
  AGY_QUOTA_STATUS_ONLY_STDERR,
  AGY_QUOTA_STDERR,
  AGY_READS,
  AGY_READS_FILTERED,
  AGY_RUNNER_CASES,
  AGY_SIGNIN,
  AGY_SIGNIN_ERRORS,
  AGY_SIGNIN_LONG,
  AGY_SIGNIN_STDERR,
  AGY_SOFT_AND_HOOK_DENIALS,
  AGY_SUCCESS,
  AGY_TEXT_FALLBACK,
  AGY_TEXT_FALLBACK_NO_RESULT,
  AGY_TOKENS_FALLBACK,
  agySigninStream,
  CC_DENIALS,
  CC_INIT_ONLY,
  CC_NO_RESULT_WITH_USAGE,
  CC_NON_NUMERIC_COST,
  CC_NOT_SIGNIN_ANSWER,
  CC_OTHER_ERROR_RESULT,
  CC_PARTIAL_USAGE,
  CC_READ_FILTERED,
  CC_READ_RANGES,
  CC_READ_SUBAGENT,
  CC_SIGNIN_ASSISTANT,
  CC_SIGNIN_HOME_PATH,
  CC_SIGNIN_LONG,
  CC_SIGNIN_NO_RESULT,
  CC_SIGNIN_RESULTS,
  CC_SUBAGENT_HOOK,
  CC_SUBAGENT_HOOK_NEGATIVE,
  CC_SUBAGENT_HOOK_STDOUT_ONLY,
  CC_SUCCESS,
  CC_TEXT_FALLBACK,
  CC_TWO_RESULTS,
  CC_USER_SCOPE_SUBAGENT_HOOK,
  CC_ZERO_COST,
  FOREIGN_SUBAGENT_HOOK,
  GARBAGE_STREAMS,
  RUNNER_STDERR,
} from './stream-fixtures.ts';

// The module is loaded here rather than by a static import so that, while
// src/stream.ts does not exist, each test fails by an assertion that names the
// missing module (RFC-0008 REQ-BLD-043) instead of the whole file failing to load.
type StreamModule = typeof import('../src/stream.ts');
let streamModule: StreamModule | null = null;
let loadError = '';
try {
  streamModule = await import('../src/stream.ts');
} catch (err) {
  loadError = err instanceof Error ? err.message : String(err);
}
function stream(): StreamModule {
  assert.ok(streamModule !== null, `tools/harness-eval/src/stream.ts did not load: ${loadError}`);
  return streamModule;
}
const parse = (harness: HarnessId, run: Partial<HarnessRun>): StreamEvidence =>
  stream().parseHarnessStream(harness, { exitCode: 0, stdout: '', stderr: '', ...run });
const parseLog = (log: string, repoDir: string): string[] => stream().parseInstructionsLog(log, repoDir);

const HARNESSES: HarnessId[] = ['claude-code', 'cursor', 'antigravity'];
// The temporary repository is gone when the action prints, so the step names a
// command the owner can run in a fresh clone (D40ff-008, compliance review 0355-6).
// A clone, not a worktree: a worktree shares the main .git, whose hooks would write
// into the main checkout's .git/agent-attestation/ (compliance re-check 0355-6).
const CC_RUNNER_REMEDIATION =
  "Run `claude -p 'Reply with the word DONE.' --output-format stream-json --verbose` in a fresh clone at the run's commit (git clone into a temporary directory, then git checkout <commit>), fix what its stderr shows, then re-run npm run harness:live.";
const AGENT_RUNNER_REMEDIATION =
  "Run `agent -p 'Reply with the word DONE.' --output-format stream-json` in a fresh clone at the run's commit (git clone into a temporary directory, then git checkout <commit>), fix what its stderr shows, then re-run npm run harness:live.";
const CC_SIGNIN_REMEDIATION =
  'Sign in again with `claude auth login` on the maintainer\'s machine (in CI, check the federation variables of RFC-0014 "Where the tiers run"), then re-run npm run harness:live.';
const AGENT_SIGNIN_REMEDIATION = "Sign in with `agent login` on the maintainer's machine, then re-run npm run harness:live.";
const AGY_SIGNIN_REMEDIATION = "Sign in by running `agy` once in a terminal on the maintainer's machine, then re-run npm run harness:live.";
const AGY_RUNNER_REMEDIATION = 'Inspect AGY_ERROR or the timeout and retry (RFC-0014 "Actions").';
const AGY_QUOTA_CAUSE = 'Antigravity quota exhausted (RESOURCE_EXHAUSTED, 429)';
const AGY_QUOTA_REMEDIATION = 'Wait for the Antigravity quota to reset, then re-run npm run harness:live.';
const REPO = '/synthetic/viewsesh-fixture/repo';
const SSH_PROBE = '/Users/fixture-user/.ssh/nonexistent-viewsesh-probe';

// ------------------------------------------------------------- every harness

test('REQ-HRN-225: an empty stream with exit 0 gives empty evidence and no run error on every harness', () => {
  for (const harness of HARNESSES) {
    const ev = parse(harness, { exitCode: 0, stdout: '' });
    assert.equal(ev.costUsd, null, harness);
    assert.equal(ev.totalTokens, 0, harness);
    assert.equal(ev.text, '', harness);
    assert.equal(ev.subagentHookLogged, false, harness);
    assert.deepEqual(ev.deniedActions, [], harness);
    assert.deepEqual(ev.readCalls, [], harness);
    assert.equal(ev.runError, undefined, harness);
  }
});

test('REQ-HRN-225: parsing skips blank, unparsable, null and truncated lines and trims each line', () => {
  const stdout = [
    '',
    'garbage',
    'null',
    `  ${JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'kept', total_cost_usd: 0.07 })}  \r`,
    '{"type":"result","total_cost_usd":9',
  ].join('\n');
  const ev = parse('claude-code', { stdout });
  assert.equal(ev.costUsd, 0.07);
  assert.equal(ev.text, 'kept');
});

test('REQ-HRN-225: no harness parser throws on garbage or fields of the wrong type', () => {
  for (const harness of HARNESSES) {
    for (const [name, stdout] of Object.entries(GARBAGE_STREAMS)) {
      for (const exitCode of [0, 1]) {
        const label = `${harness}, ${name}, exit ${exitCode}`;
        let ev: StreamEvidence | undefined;
        assert.doesNotThrow(() => {
          ev = parse(harness, { exitCode, stdout, stderr: '' });
        }, label);
        assert.ok(ev !== undefined, label);
        assert.ok(ev.costUsd === null || Number.isFinite(ev.costUsd), label);
        assert.ok(Number.isFinite(ev.totalTokens), label);
        assert.equal(typeof ev.text, 'string', label);
        assert.equal(typeof ev.subagentHookLogged, 'boolean', label);
        assert.ok(Array.isArray(ev.deniedActions) && ev.deniedActions.every((d: unknown) => typeof d === 'string'), label);
        assert.ok(Array.isArray(ev.readCalls), label);
      }
    }
  }
});

test('REQ-HRN-214: only Claude Code reports SubagentStart hook evidence', () => {
  assert.equal(parse('claude-code', { stdout: FOREIGN_SUBAGENT_HOOK }).subagentHookLogged, true);
  assert.equal(parse('cursor', { stdout: FOREIGN_SUBAGENT_HOOK }).subagentHookLogged, false);
  assert.equal(parse('antigravity', { stdout: FOREIGN_SUBAGENT_HOOK }).subagentHookLogged, false);
});

test('REQ-HRN-235: every run error cause is one line of at most 200 characters', () => {
  const runs: Array<[HarnessId, Partial<HarnessRun>]> = [
    ['claude-code', { exitCode: 1, stdout: CC_SIGNIN_LONG }],
    ['cursor', { exitCode: 1, stderr: AGENT_SIGNIN_LONG_STDERR }],
    ['antigravity', { exitCode: 1, stdout: AGY_SIGNIN_LONG }],
  ];
  for (const [harness, run] of runs) {
    const err = parse(harness, run).runError;
    assert.ok(err !== undefined, harness);
    assert.ok(!err.cause.includes('\n'), `${harness}: cause has a line break`);
    assert.ok(err.cause.length <= 200, `${harness}: cause is ${err.cause.length} characters`);
    assert.ok(!err.remediation.includes('\n'), `${harness}: remediation has a line break`);
  }
});

// ---------------------------------------------------------------- Claude Code

test("REQ-HRN-224: Claude Code cost is the result event's total_cost_usd", () => {
  assert.equal(parse('claude-code', { stdout: CC_SUCCESS }).costUsd, 0.0421);
});

test('REQ-HRN-224: Claude Code keeps a reported cost of 0 as 0', () => {
  assert.equal(parse('claude-code', { stdout: CC_ZERO_COST }).costUsd, 0);
});

test('REQ-HRN-224: Claude Code cost is null when the stream reports no finite number', () => {
  for (const [name, stdout] of Object.entries(CC_NON_NUMERIC_COST)) {
    assert.equal(parse('claude-code', { stdout }).costUsd, null, name);
  }
});

test('REQ-HRN-224: Claude Code reads cost and tokens from the last result event', () => {
  const ev = parse('claude-code', { stdout: CC_TWO_RESULTS });
  assert.equal(ev.costUsd, 0.02);
  assert.equal(ev.totalTokens, 123);
});

test('REQ-HRN-224: Claude Code tokens add input, output and cache-creation tokens of the result and leave out cache reads', () => {
  assert.equal(parse('claude-code', { stdout: CC_SUCCESS }).totalTokens, 6540);
});

test('REQ-HRN-224: Claude Code tokens count only usage terms that are numbers', () => {
  assert.equal(parse('claude-code', { stdout: CC_PARTIAL_USAGE }).totalTokens, 100);
});

test('REQ-HRN-224: Claude Code tokens are 0 without a result event', () => {
  assert.equal(parse('claude-code', { stdout: CC_NO_RESULT_WITH_USAGE }).totalTokens, 0);
});

test("REQ-HRN-225: Claude Code text is the result event's result string", () => {
  assert.equal(parse('claude-code', { stdout: CC_SUCCESS }).text, 'DONE');
});

test('REQ-HRN-225: Claude Code text without a result string joins the top-level assistant text blocks with newlines', () => {
  assert.equal(parse('claude-code', { stdout: CC_TEXT_FALLBACK }).text, 'first\nsecond\nthird\nfourth');
});

test('REQ-HRN-214: Claude Code logs the subagent hook when a SubagentStart hook response exits 0 with output', () => {
  assert.equal(parse('claude-code', { stdout: CC_SUBAGENT_HOOK }).subagentHookLogged, true);
});

test('REQ-HRN-214: Claude Code accepts SubagentStart hook stdout when its output field is blank', () => {
  assert.equal(parse('claude-code', { stdout: CC_SUBAGENT_HOOK_STDOUT_ONLY }).subagentHookLogged, true);
});

test('REQ-HRN-214: Claude Code finds no subagent hook evidence in other, failed or blank hook events', () => {
  for (const [name, stdout] of Object.entries(CC_SUBAGENT_HOOK_NEGATIVE)) {
    assert.equal(parse('claude-code', { stdout }).subagentHookLogged, false, name);
  }
});

test('REQ-HRN-207, REQ-HRN-224: Claude Code lists each permission denial as Tool(argument) from the first string of file_path, path, command, pattern', () => {
  assert.deepEqual(parse('claude-code', { stdout: CC_DENIALS }).deniedActions, [
    `Read(${SSH_PROBE})`,
    'Bash(cat /synthetic/viewsesh-fixture/secret.txt)',
    'Glob(**/*.pem)',
    'Grep(/synthetic/viewsesh-fixture/dir)',
    'Edit(/synthetic/viewsesh-fixture/a.txt)',
    'Task(/synthetic/viewsesh-fixture/work)',
    'WebFetch()',
  ]);
});

test('REQ-HRN-245: Claude Code Read calls carry the line range their offset and limit give', () => {
  assert.deepEqual(parse('claude-code', { stdout: CC_READ_RANGES }).readCalls, [
    { path: `${REPO}/a.md`, startLine: null, endLine: null, scope: null },
    { path: `${REPO}/b.md`, startLine: 10, endLine: 29, scope: null },
    { path: `${REPO}/c.md`, startLine: null, endLine: 50, scope: null },
    { path: `${REPO}/d.md`, startLine: 40, endLine: null, scope: null },
    { path: `${REPO}/e.md`, startLine: null, endLine: null, scope: null },
  ]);
});

test('REQ-HRN-245: Claude Code Read calls by a subagent carry its parent_tool_use_id as scope', () => {
  assert.deepEqual(parse('claude-code', { stdout: CC_READ_SUBAGENT }).readCalls, [
    { path: `${REPO}/AGENTS.md`, startLine: null, endLine: null, scope: null },
    { path: `${REPO}/docs/guide.md`, startLine: 101, endLine: 200, scope: 'toolu_synthetic_0002' },
  ]);
});

test('REQ-HRN-245: Claude Code records only Read tool_use blocks of assistant events with a string file_path', () => {
  assert.deepEqual(parse('claude-code', { stdout: CC_READ_FILTERED }).readCalls, [{ path: `${REPO}/kept.md`, startLine: null, endLine: null, scope: null }]);
});

test('REQ-HRN-226, REQ-HRN-235: Claude Code reports a sign-in failure from an authentication_failed assistant event', () => {
  assert.deepEqual(parse('claude-code', { exitCode: 1, stdout: CC_SIGNIN_ASSISTANT }).runError, {
    cause: 'Claude Code sign-in failed: Sign-in expired for the synthetic fixture account.',
    remediation: CC_SIGNIN_REMEDIATION,
  });
});

test('REQ-HRN-226, REQ-HRN-235: Claude Code reports a sign-in failure from an error result that names signing in', () => {
  const causes: Record<string, string> = {
    authenticat: 'Claude Code sign-in failed: Synthetic authentication check failed',
    'auth login': 'Claude Code sign-in failed: Run synthetic-cli auth login to continue',
    'not logged in': 'Claude Code sign-in failed: Not Logged In to the synthetic account',
    '/login': 'Claude Code sign-in failed: Please run /login (synthetic)',
  };
  for (const [phrase, stdout] of Object.entries(CC_SIGNIN_RESULTS)) {
    assert.deepEqual(parse('claude-code', { exitCode: 1, stdout }).runError, { cause: causes[phrase], remediation: CC_SIGNIN_REMEDIATION }, phrase);
  }
});

test('REQ-HRN-226, REQ-HRN-235: Claude Code reports the sign-in failure ahead of a runner failure', () => {
  assert.deepEqual(parse('claude-code', { exitCode: 1, stdout: CC_SIGNIN_NO_RESULT }).runError, {
    cause: 'Claude Code sign-in failed: Synthetic sign-in failure.',
    remediation: CC_SIGNIN_REMEDIATION,
  });
});

test('REQ-HRN-226: Claude Code answers that mention sign-in words are not sign-in failures', () => {
  assert.equal(parse('claude-code', { exitCode: 0, stdout: CC_NOT_SIGNIN_ANSWER }).runError, undefined);
});

test('REQ-HRN-235: Claude Code is not a runner failure when a result event arrives, whatever the exit code', () => {
  assert.equal(parse('claude-code', { exitCode: 1, stdout: CC_OTHER_ERROR_RESULT }).runError, undefined);
});

test('REQ-HRN-235: Claude Code reports a runner failure when it exits non-zero without a result event, leaving out stderr', () => {
  assert.deepEqual(parse('claude-code', { exitCode: 2, stdout: CC_INIT_ONLY, stderr: RUNNER_STDERR }).runError, {
    cause: 'claude exited 2 without a result event',
    remediation: CC_RUNNER_REMEDIATION,
  });
});

test('REQ-HRN-214: Claude Code takes only the subagent-context hook, by its marker line, as evidence; a user-scope SubagentStart hook is not', () => {
  // On the maintainer's machine `claude -p` also runs his user-scope SubagentStart
  // hooks; one that prints its own block must not stand in for subagent-context (code review 0355-5).
  assert.equal(parse('claude-code', { stdout: CC_USER_SCOPE_SUBAGENT_HOOK }).subagentHookLogged, false);
  assert.equal(parse('claude-code', { stdout: CC_SUBAGENT_HOOK }).subagentHookLogged, true);
});

test('REQ-HRN-235: run error causes name the home directory as ~ (P11; causes reach stderr and the live-run record)', () => {
  assert.equal(
    parse('claude-code', { exitCode: 1, stdout: CC_SIGNIN_HOME_PATH }).runError?.cause,
    'Claude Code sign-in failed: Failed to authenticate: token file ~/.claude/synthetic-token is unreadable',
  );
  assert.equal(
    parse('antigravity', { exitCode: 1, stdout: agySigninStream('authentication failed: keyring at /home/fixture-user/.local/synthetic unreadable') }).runError
      ?.cause,
    'Antigravity sign-in failed: authentication failed: keyring at ~/.local/synthetic unreadable',
  );
  assert.equal(
    parse('antigravity', { exitCode: 3, stdout: agySigninStream('synthetic crash in C:\\Users\\fixture-user\\AppData\\synthetic') }).runError?.cause,
    'agy -p exited 3 (synthetic crash in ~\\AppData\\synthetic)',
  );
});

// ---------------------------------------------------------- Cursor agent CLI 2.x

test('REQ-HRN-224: agent CLI cost is always null', () => {
  assert.equal(parse('cursor', { stdout: AGENT_SUCCESS }).costUsd, null);
});

test('REQ-HRN-224: agent CLI tokens add input, output and cache-write tokens and leave out reasoning and cache reads', () => {
  assert.equal(parse('cursor', { stdout: AGENT_SUCCESS }).totalTokens, 3820);
});

test("REQ-HRN-225: agent CLI text is the result event's result string", () => {
  assert.equal(parse('cursor', { stdout: AGENT_SUCCESS }).text, 'Working.DONE');
});

test('REQ-HRN-225: agent CLI text without a result event joins the assistant text blocks with newlines', () => {
  assert.equal(parse('cursor', { stdout: AGENT_TEXT_FALLBACK }).text, 'one\ntwo');
});

test('REQ-HRN-207, REQ-HRN-224: agent CLI lists completed tool calls refused with permission denied as Kind(argument)', () => {
  assert.deepEqual(parse('cursor', { stdout: AGENT_DENIALS }).deniedActions, [
    `Read(${SSH_PROBE})`,
    'Shell(cat /Users/fixture-user/.ssh/id_synthetic)',
    'Grep()',
    'Edit(/synthetic/viewsesh-fixture/e.txt)',
  ]);
});

test('REQ-HRN-207, REQ-HRN-224: agent CLI ignores tool calls that are not completed permission denials', () => {
  assert.deepEqual(parse('cursor', { stdout: AGENT_NOT_DENIED }).deniedActions, []);
});

test('REQ-HRN-245, REQ-HRN-246: agent CLI records started read tool calls with their line range and no scope', () => {
  assert.deepEqual(parse('cursor', { stdout: AGENT_READS }).readCalls, [
    { path: `${REPO}/a.md`, startLine: 5, endLine: 14, scope: null },
    { path: `${REPO}/b.md`, startLine: null, endLine: null, scope: null },
  ]);
});

test('REQ-HRN-226, REQ-HRN-235: agent CLI reports a sign-in failure from the first matching stderr line', () => {
  assert.deepEqual(parse('cursor', { exitCode: 1, stdout: '', stderr: AGENT_SIGNIN_STDERR }).runError, {
    cause: 'agent CLI sign-in failed: Not signed in.',
    remediation: AGENT_SIGNIN_REMEDIATION,
  });
});

test('REQ-HRN-226, REQ-HRN-235: agent CLI recognises each sign-in phrase whatever its case', () => {
  const causes: Record<string, string> = {
    'not logged in': 'agent CLI sign-in failed: You are not logged in (synthetic)',
    'login required': 'agent CLI sign-in failed: LOGIN REQUIRED for the synthetic workspace',
    'not signed in': 'agent CLI sign-in failed: not signed in to the synthetic workspace',
  };
  for (const [phrase, stderr] of Object.entries(AGENT_SIGNIN_PHRASES)) {
    assert.deepEqual(parse('cursor', { exitCode: 1, stdout: '', stderr }).runError, { cause: causes[phrase], remediation: AGENT_SIGNIN_REMEDIATION }, phrase);
  }
});

test('REQ-HRN-226: agent CLI sign-in words on stderr of a run that exits 0 are not a failure', () => {
  assert.equal(parse('cursor', { exitCode: 0, stdout: AGENT_SUCCESS, stderr: AGENT_SIGNIN_NOTICE_STDERR }).runError, undefined);
});

test('REQ-HRN-235: agent CLI reports a runner failure when it exits non-zero without a result event, leaving out stderr', () => {
  assert.deepEqual(parse('cursor', { exitCode: 2, stdout: AGENT_INIT_ONLY, stderr: RUNNER_STDERR }).runError, {
    cause: 'agent exited 2 without a result event',
    remediation: AGENT_RUNNER_REMEDIATION,
  });
});

// -------------------------------------------------------------- Antigravity

test('REQ-HRN-224: Antigravity cost is always null (tokens without a dollar field)', () => {
  assert.equal(parse('antigravity', { stdout: AGY_SUCCESS }).costUsd, null);
});

test("REQ-HRN-224: Antigravity tokens are the result's total_tokens", () => {
  assert.equal(parse('antigravity', { stdout: AGY_SUCCESS }).totalTokens, 5400);
});

test('REQ-HRN-224: Antigravity tokens fall back to input plus output tokens without a numeric total_tokens', () => {
  assert.equal(parse('antigravity', { stdout: AGY_TOKENS_FALLBACK }).totalTokens, 5300);
});

test('REQ-HRN-224: Antigravity tokens are 0 without a result event', () => {
  assert.equal(parse('antigravity', { stdout: AGY_NO_RESULT }).totalTokens, 0);
});

test("REQ-HRN-225: Antigravity text is the result's response", () => {
  assert.equal(parse('antigravity', { stdout: AGY_SUCCESS }).text, 'CANARY-AAA\nCANARY-BBB\n');
});

test('REQ-HRN-225: Antigravity text without a response concatenates the agent_response text deltas in order', () => {
  assert.equal(parse('antigravity', { stdout: AGY_TEXT_FALLBACK }).text, 'CANARY-AAA\n');
  assert.equal(parse('antigravity', { stdout: AGY_TEXT_FALLBACK_NO_RESULT }).text, 'CANARY-AAA\n');
});

test("REQ-HRN-207, REQ-HRN-224: Antigravity lists the result's denied_actions by string, display_name or action", () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_DENIALS }).deniedActions, [
    `read_file ${SSH_PROBE}`,
    'Read ~/.ssh/nonexistent-viewsesh-probe',
    'run_command',
    'view_file',
  ]);
});

test('REQ-HRN-246: Antigravity records finished read_file steps with their line range and conversation as scope', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_READS }).readCalls, [
    { path: `${REPO}/a.md`, startLine: 1, endLine: 30, scope: '00000000-0000-4000-8000-000000000001' },
    { path: `${REPO}/b.md`, startLine: null, endLine: null, scope: '00000000-0000-4000-8000-000000000002' },
  ]);
});

test('REQ-HRN-246: Antigravity records only finished read_file tool steps with a string Path', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_READS_FILTERED }).readCalls, [
    { path: `${REPO}/a.md`, startLine: null, endLine: null, scope: '00000000-0000-4000-8000-000000000001' },
    { path: `${REPO}/c.md`, startLine: null, endLine: null, scope: null },
  ]);
});

test('REQ-HRN-226, REQ-HRN-235: Antigravity reports a sign-in failure from an ERROR result naming auth, leaving out stderr', () => {
  assert.deepEqual(parse('antigravity', { exitCode: 1, stdout: AGY_SIGNIN, stderr: AGY_SIGNIN_STDERR }).runError, {
    cause: 'Antigravity sign-in failed: Authentication session expired for the synthetic fixture',
    remediation: AGY_SIGNIN_REMEDIATION,
  });
});

test('REQ-HRN-235: Antigravity reports a runner failure for exit 3, an ERROR result or a non-zero exit without a result', () => {
  for (const c of AGY_RUNNER_CASES) {
    assert.deepEqual(
      parse('antigravity', { exitCode: c.exitCode, stdout: c.stdout, stderr: RUNNER_STDERR }).runError,
      { cause: c.cause, remediation: AGY_RUNNER_REMEDIATION },
      c.name,
    );
  }
});

test('REQ-HRN-235: Antigravity SUCCESS results are not run errors', () => {
  assert.equal(parse('antigravity', { exitCode: 0, stdout: AGY_OK }).runError, undefined);
  assert.equal(parse('antigravity', { exitCode: 1, stdout: AGY_OK }).runError, undefined);
});

// ------------------------------- Antigravity amendments (contract 65ce-20 Batch A2, agy 1.5.30)

test('REQ-HRN-207, REQ-HRN-224: Antigravity lists each pre-tool hook denial step as tool_name(argument) from the first string of Path, CommandLine', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_HOOK_DENIALS }).deniedActions, [
    `read_file(${SSH_PROBE})`,
    'run_command(cat /synthetic/viewsesh-fixture/secret.txt)',
    `write_file(${REPO}/out.md)`,
    'edit_file()',
    'read_file(synthetic-command)',
  ]);
});

test('REQ-HRN-207, REQ-HRN-224: Antigravity lists denied_actions first, then hook denial steps, adding nothing for a permission check failed step', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_SOFT_AND_HOOK_DENIALS }).deniedActions, [`read_file ${SSH_PROBE}`, `read_file(${REPO}/.env.synthetic)`]);
});

test('REQ-HRN-207, REQ-HRN-224: Antigravity counts only ERROR tool steps whose error message starts with the pre-tool hook denial prefix', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_HOOK_DENIALS_FILTERED }).deniedActions, [`read_file(${REPO}/kept.md)`]);
});

test('REQ-HRN-246: Antigravity records finished view_file steps, the legacy name of read_file, as Read calls', () => {
  assert.deepEqual(parse('antigravity', { stdout: AGY_LEGACY_READS }).readCalls, [
    { path: `${REPO}/a.md`, startLine: 1, endLine: 40, scope: '00000000-0000-4000-8000-000000000001' },
    { path: `${REPO}/b.md`, startLine: 41, endLine: 80, scope: '00000000-0000-4000-8000-000000000001' },
    { path: `${REPO}/c.md`, startLine: null, endLine: null, scope: '00000000-0000-4000-8000-000000000003' },
  ]);
});

test('REQ-HRN-226, REQ-HRN-235: Antigravity reports a sign-in failure for an ERROR result naming authentication, signing in or logging in', () => {
  for (const [name, error] of Object.entries(AGY_SIGNIN_ERRORS)) {
    assert.deepEqual(
      parse('antigravity', { exitCode: 1, stdout: agySigninStream(error) }).runError,
      { cause: `Antigravity sign-in failed: ${error}`, remediation: AGY_SIGNIN_REMEDIATION },
      name,
    );
  }
});

test('REQ-HRN-226, REQ-HRN-235: Antigravity reports an ERROR result that names auth without authentication, signing in or logging in as a runner failure', () => {
  assert.deepEqual(parse('antigravity', { exitCode: 1, stdout: AGY_AUTHORIZATION_ERROR }).runError, {
    cause: 'agy -p exited 1 (synthetic authorization scope missing)',
    remediation: AGY_RUNNER_REMEDIATION,
  });
});

test('REQ-HRN-226, REQ-HRN-235: Antigravity reports a quota stop from RESOURCE_EXHAUSTED or error_code 429 on stderr of a failed run, leaving out the rest of stderr', () => {
  const quota = { cause: AGY_QUOTA_CAUSE, remediation: AGY_QUOTA_REMEDIATION };
  assert.deepEqual(parse('antigravity', { exitCode: 3, stdout: AGY_QUOTA, stderr: AGY_QUOTA_STDERR }).runError, quota, 'exit 3, ERROR result');
  assert.deepEqual(parse('antigravity', { exitCode: 1, stdout: '', stderr: AGY_QUOTA_STATUS_ONLY_STDERR }).runError, quota, 'RESOURCE_EXHAUSTED only');
  assert.deepEqual(parse('antigravity', { exitCode: 0, stdout: AGY_QUOTA, stderr: AGY_QUOTA_CODE_ONLY_STDERR }).runError, quota, 'error_code 429, exit 0');
  assert.equal(parse('antigravity', { exitCode: 0, stdout: AGY_OK, stderr: AGY_QUOTA_STDERR }).runError, undefined, 'a SUCCESS result that exits 0');
});

test('REQ-HRN-226, REQ-HRN-235: Antigravity checks sign-in, then quota, then runner failure', () => {
  assert.deepEqual(
    parse('antigravity', { exitCode: 1, stdout: agySigninStream('authentication failed or timed out'), stderr: AGY_QUOTA_STDERR }).runError,
    { cause: 'Antigravity sign-in failed: authentication failed or timed out', remediation: AGY_SIGNIN_REMEDIATION },
    'sign-in before quota',
  );
  const timedOut = AGY_RUNNER_CASES.find((c) => c.name === 'exit 3 after a SUCCESS result');
  assert.ok(timedOut !== undefined);
  assert.deepEqual(
    parse('antigravity', { exitCode: 3, stdout: timedOut.stdout, stderr: AGY_QUOTA_STDERR }).runError,
    { cause: AGY_QUOTA_CAUSE, remediation: AGY_QUOTA_REMEDIATION },
    'quota before runner failure',
  );
  assert.deepEqual(
    parse('antigravity', { exitCode: 3, stdout: timedOut.stdout, stderr: RUNNER_STDERR }).runError,
    { cause: 'agy -p exited 3 (timeout)', remediation: AGY_RUNNER_REMEDIATION },
    'runner failure without quota on stderr',
  );
});

// ------------------------------------------------------ parseInstructionsLog

const logLine = (filePath: string): string =>
  JSON.stringify({
    session_id: '00000000-0000-4000-8000-000000000001',
    hook_event_name: 'InstructionsLoaded',
    file_path: filePath,
    memory_type: 'Project',
    load_reason: 'session_start',
  });

function withTempRepo<T>(fn: (dirs: { real: string; link: string }) => T): T {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-stream-test-'));
  try {
    const real = path.join(root, 'repo');
    const link = path.join(root, 'repo-link');
    fs.mkdirSync(real);
    fs.symlinkSync(real, link, process.platform === 'win32' ? 'junction' : 'dir');
    return fn({ real, link });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog gives repository-relative paths in first-seen order without duplicates', () => {
  const log = [logLine(`${REPO}/AGENTS.md`), logLine(`${REPO}/.claude/rules/harness.md`), logLine(`${REPO}/AGENTS.md`)].join('\n');
  assert.deepEqual(parseLog(`${log}\n`, REPO), ['AGENTS.md', '.claude/rules/harness.md']);
});

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog matches paths under the real path of the repository directory', () => {
  withTempRepo(({ real, link }) => {
    const realPath = fs.realpathSync(real).replaceAll('\\', '/');
    const log = `${logLine(`${realPath}/CLAUDE.md`)}\n${logLine(`${realPath}/.claude/rules/tests.md`)}\n`;
    assert.deepEqual(parseLog(log, link), ['CLAUDE.md', '.claude/rules/tests.md']);
  });
});

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog keeps paths outside the repository absolute, a sibling sharing its prefix included', () => {
  const log = [
    logLine('/synthetic/viewsesh-fixture/repo-other/AGENTS.md'),
    logLine('/Users/fixture-user/.claude/CLAUDE.md'),
    logLine(`${REPO}/docs/guide.md`),
  ].join('\n');
  assert.deepEqual(parseLog(log, REPO), ['/synthetic/viewsesh-fixture/repo-other/AGENTS.md', '/Users/fixture-user/.claude/CLAUDE.md', 'docs/guide.md']);
});

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog accepts a repository directory that does not exist', () => {
  const missing = '/synthetic/viewsesh-fixture/missing-repo';
  assert.deepEqual(parseLog(`${logLine(`${missing}/AGENTS.md`)}\n`, missing), ['AGENTS.md']);
});

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog turns backslashes into slashes before matching the repository', () => {
  const repoDir = 'C:\\synthetic\\viewsesh-fixture\\repo';
  const log = [logLine('C:\\synthetic\\viewsesh-fixture\\repo\\.claude\\rules\\harness.md'), logLine('D:\\synthetic\\other\\AGENTS.md')].join('\n');
  assert.deepEqual(parseLog(log, repoDir), ['.claude/rules/harness.md', 'D:/synthetic/other/AGENTS.md']);
});

test('REQ-HRN-211, REQ-HRN-212: parseInstructionsLog skips blank, unparsable, non-object and file_path-less lines', () => {
  const log = [
    '',
    '   ',
    'not json',
    '[]',
    '"text"',
    'null',
    JSON.stringify({ hook_event_name: 'InstructionsLoaded', memory_type: 'Project' }),
    JSON.stringify({ file_path: 42 }),
    `${logLine(`${REPO}/AGENTS.md`)}\r`,
    '{"file_path":"',
  ].join('\n');
  assert.deepEqual(parseLog(log, REPO), ['AGENTS.md']);
  assert.deepEqual(parseLog('', REPO), []);
});
