// Tests for cross-harness check-on-stop hook (RFC-0005 REQ-HRN-009, 011, 012, 025, 026, 044).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { main as stopMain, runCheckOnStop } from '../src/check-on-stop.ts';

const J = JSON.stringify;
const PLANTED_EMAIL = 'alice.smith' + '@' + 'corp-mail.io';
const PLANTED_MAC_HOME = '/' + 'Users' + '/' + 'alice';

function makeRepo(t: { after: (fn: () => void) => void }, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-b', 'main'], { cwd: dir, env: cleanGitEnv(), stdio: 'ignore' });
  return dir;
}

function runMain(argv: string[], stdin: string): { exitCode: number; stdout: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];
  const pushOut = (s: string) => out.push(s);
  const pushErr = (s: string) => err.push(s);
  const exitCode = stopMain(argv, {}, () => stdin, pushOut, pushErr);
  return { exitCode, stdout: out.join(''), stderr: err.join('') };
}

function parseJson(stdout: string): Record<string, unknown> {
  assert.ok(stdout.trim().length > 0, 'expected non-empty JSON stdout');
  return JSON.parse(stdout) as Record<string, unknown>;
}

const fiftyLines = (extra = ''): string => Array.from({ length: 50 }, (_, i) => (i === 0 && extra ? `FAIL line 1 ${extra}` : `FAIL line ${i + 1}`)).join('\n');

test('REQ-HRN-009 REQ-HRN-026 check-on-stop Claude Code Stop blocks with first 40 lines, respects stop_hook_active and agent_id, and loop-guards', (t) => {
  const root = makeRepo(t, 'viewsesh-stop-cc-');
  const out50 = fiftyLines();
  const payload = J({ hook_event_name: 'Stop', session_id: 'cc-stop-1', cwd: root, stop_hook_active: false });
  const r1 = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: out50 }) });
  assert.equal(r1.exitCode, 0);
  const p1 = parseJson(r1.stdout);
  assert.deepEqual(Object.keys(p1).sort(), ['decision', 'reason']);
  assert.equal(p1.decision, 'block');
  const reason = String(p1.reason);
  assert.ok(reason.includes('FAIL line 1') && reason.includes('FAIL line 40') && !reason.includes('FAIL line 41'));

  assert.equal(runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: out50 }) }).stdout, '');
  assert.equal(runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 0, output: 'ok' }) }).stdout, '');
  assert.equal(parseJson(runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: out50 }) }).stdout).decision, 'block');

  const calls: string[] = [];
  const spy = (r: string) => ({ exitCode: calls.push(r), output: 'FAIL' });
  const activeIn = J({ hook_event_name: 'Stop', session_id: 'cc-2', cwd: root, stop_hook_active: true });
  const subIn = J({ hook_event_name: 'Stop', session_id: 'cc-3', agent_id: 'sub-1', cwd: root, stop_hook_active: false });
  assert.equal(runCheckOnStop(activeIn, {}, { runCheck: spy }).stdout, '');
  assert.equal(runCheckOnStop(subIn, {}, { runCheck: spy }).stdout, '');
  assert.equal(calls.length, 0);
});

test('REQ-HRN-009 REQ-HRN-026 REQ-HRN-044 check-on-stop Cursor stop returns followup_message with first 40 lines, honors loop_count, and sanitizes', (t) => {
  const root = makeRepo(t, 'viewsesh-stop-cur-');
  const out50 = fiftyLines(`${PLANTED_MAC_HOME}/f ${PLANTED_EMAIL}`);
  const base = { hook_event_name: 'stop', cursor_version: '1.0.0', workspace_roots: [root], status: 'completed', user_email: PLANTED_EMAIL };
  const r1 = runCheckOnStop(J({ ...base, conversation_id: 'cur-1', loop_count: 0 }), {}, { runCheck: () => ({ exitCode: 1, output: out50 }) });
  assert.equal(r1.exitCode, 0);
  const p1 = parseJson(r1.stdout);
  assert.deepEqual(Object.keys(p1), ['followup_message']);
  const msg = String(p1.followup_message);
  assert.ok(msg.includes('FAIL line 1') && msg.includes('FAIL line 40') && !msg.includes('FAIL line 41'));
  assert.ok(!r1.stdout.includes(PLANTED_EMAIL) && !r1.stdout.includes(PLANTED_MAC_HOME));
  assert.ok(!r1.stderr.includes(PLANTED_EMAIL) && !r1.stderr.includes(PLANTED_MAC_HOME));

  const calls: string[] = [];
  const rLoop = runCheckOnStop(J({ ...base, conversation_id: 'cur-2', loop_count: 3 }), {}, { runCheck: (r) => ({ exitCode: calls.push(r), output: 'FAIL' }) });
  const rAbort = runCheckOnStop(
    J({ ...base, conversation_id: 'cur-3', status: 'aborted', loop_count: 0 }),
    {},
    { runCheck: (r) => ({ exitCode: calls.push(r), output: 'FAIL' }) },
  );
  assert.deepEqual([rLoop.exitCode, rLoop.stdout, rAbort.stdout, calls.length], [0, '', '', 0]);
});

test('REQ-HRN-025 check-on-stop --via claude steps aside on cursor_version and blocks when absent', (t) => {
  const root = makeRepo(t, 'viewsesh-stop-via-');
  const script = "node -e \"require('node:fs').writeFileSync('ran.flag','1');process.exit(1)\"";
  fs.writeFileSync(path.join(root, 'package.json'), J({ name: 'tmp-stop', private: true, scripts: { check: script } }));
  const cur = { hook_event_name: 'stop', cursor_version: '1.0.0', conversation_id: 'c1', workspace_roots: [root], cwd: root, status: 'completed' };
  const rSkip = runMain(['--via', 'claude'], J({ ...cur, loop_count: 0 }));
  assert.deepEqual([rSkip.exitCode, rSkip.stdout, fs.existsSync(path.join(root, 'ran.flag'))], [0, '', false]);

  const ccIn = J({ hook_event_name: 'Stop', session_id: 'cc-via', cwd: root, stop_hook_active: false });
  const rRun = runCheckOnStop(ccIn, {}, { runCheck: () => ({ exitCode: 1, output: 'lint failed' }) });
  assert.equal(rRun.exitCode, 0);
  assert.equal(parseJson(rRun.stdout).decision, 'block');
});

test('REQ-HRN-011 REQ-HRN-012 REQ-HRN-044 check-on-stop normalizes agent CLI 2.x stop input and fails open with sanitized stderr', (t) => {
  const root = makeRepo(t, 'viewsesh-stop-cli2-');
  const cliIn = J({ hookEventName: 'stop', sessionId: 'cli2-1', workspaceRoot: root, stopHookActive: false });
  const rCli = runCheckOnStop(cliIn, {}, { runCheck: () => ({ exitCode: 1, output: 'typecheck failed' }) });
  assert.equal(rCli.exitCode, 0);
  const pCli = parseJson(rCli.stdout);
  assert.equal(pCli.decision, 'block');
  assert.ok(String(pCli.reason).includes('typecheck failed'));
  const rSkip2 = runCheckOnStop(
    J({ hookEventName: 'stop', sessionId: 'cli2-2', workspaceRoot: root, stopHookActive: true }),
    {},
    { runCheck: () => ({ exitCode: 1, output: 'FAIL' }) },
  );
  assert.deepEqual([rSkip2.exitCode, rSkip2.stdout], [0, '']);

  const failCheck = () => {
    throw new Error(`spawn failed in ${PLANTED_MAC_HOME} for ${PLANTED_EMAIL}`);
  };
  const rErr = runCheckOnStop(cliIn, {}, { runCheck: failCheck });
  assert.deepEqual([rErr.exitCode, rErr.stdout], [0, '']);
  assert.ok(rErr.stderr.includes('check-on-stop:') && !rErr.stderr.includes(PLANTED_EMAIL) && !rErr.stderr.includes(PLANTED_MAC_HOME));
});
