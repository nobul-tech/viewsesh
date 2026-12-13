// Tests for session-context hook (RFC-0005 REQ-HRN-010, 012, 025, 026, 044, 056, 256, 279).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { main } from '../src/session-context.ts';

const EMAIL = 'alice.smith' + '@' + 'corp-mail.io';
const HOME = '/' + 'Users' + '/' + 'alice';
const BOOSTER_RE = /\b(MUST|ALWAYS|NEVER|NOT|CRITICAL|IMPORTANT|REQUIRED)\b/;
const FIXED_PATHS =
  'docs/design-principles.md docs/decisions.md rfcs/README.md docs/engineering/rfc-summary.md REVIEW.md agents/rules/ agents/profiles/ docs/engineering/context-profiles.md';

function setupRepo(t: { after: (fn: () => void) => void }, prefix: string, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-b', 'main'], { cwd: dir, env: cleanGitEnv(), stdio: 'ignore' });
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

function runMain(argv: string[], input: string | Record<string, unknown>): { exitCode: number; stdout: string; stderr: string } {
  const raw = typeof input === 'string' ? input : JSON.stringify(input);
  const out: string[] = [];
  const err: string[] = [];
  const read = () => raw;
  const wOut = (s: string) => out.push(s);
  const wErr = (s: string) => err.push(s);
  return { exitCode: main(argv, {}, read, wOut, wErr), stdout: out.join(''), stderr: err.join('') };
}

test('REQ-HRN-010 REQ-HRN-056 session-context --via claude prints plain stdout with failing features, latest progress, truncation and facts only', (t) => {
  const features = '{"features":[{"id":"F-PASS-001","title":"Pass","status":"passing"},{"id":"F-FAIL-001","title":"Ctx","status":"failing"}]}';
  const progress = '# Progress\n\n## 2026-12-12: latest\n\n- Done: a.\n\n## 2026-12-11: older\n\n- Done: b.\n';
  const root = setupRepo(t, 'sc-cc-', { 'AGENTS.md': '# Guide\nAGENTS_SENTINEL\n', 'docs/features.json': features, 'docs/progress.md': progress });
  const r = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-1', cwd: root });
  assert.deepEqual([r.exitCode, r.stderr], [0, '']);
  const s = r.stdout;
  assert.ok(s.length > 0 && s.length < 10000 && !s.trim().startsWith('{') && !s.includes('injectSteps'), 'expected plain stdout');
  assert.ok(s.includes('F-FAIL-001') && !s.includes('F-PASS-001') && !s.includes('AGENTS_SENTINEL'));
  assert.ok(s.includes('2026-12-12: latest') && !s.includes('2026-12-11: older'));
  assert.doesNotMatch(s, BOOSTER_RE);

  fs.writeFileSync(path.join(root, 'docs', 'progress.md'), `# Progress\n\n## 2026-12-12: huge\n\n${'x'.repeat(12000)}\n`);
  const huge = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-2', cwd: root });
  assert.equal(huge.exitCode, 0);
  assert.ok(!huge.stdout.trim().startsWith('{') && huge.stdout.length < 10000 && huge.stdout.includes('truncated'));
});

test('REQ-HRN-256 REQ-HRN-026 REQ-HRN-044 session-context Cursor sessionStart emits additional_context with deduplicated profiles and no email leak', (t) => {
  const profilesMd = `# Context profiles\n| Profile | Path | Read-in-full | Budget | Room |\n|---|---|---:|---:|---:|\n| \`code-agent\` | [agents/profiles/code-agent.md](../../agents/profiles/code-agent.md) | 12,345 | 240,000 | 227,655 |\n| \`doc-reviewer\` | \`agents/profiles/doc-reviewer.md\` | 9,876 | 200,000 | 190,124 |\n## Breakdown\n| Profile | File | Chars |\n| \`code-agent\` | \`rfcs/0005-agent-harness.md\` | 99,999 |\n`;
  const root = setupRepo(t, 'sc-cur-', {
    'docs/features.json': '{"features":[{"id":"F-CUR-001","title":"Cursor","status":"failing"}]}',
    'docs/engineering/context-profiles.md': profilesMd,
  });
  const cur = { hook_event_name: 'sessionStart', cursor_version: '0.50.0', conversation_id: 'cur-1', workspace_roots: [root], user_email: EMAIL };
  const res = runMain([], cur);
  assert.deepEqual([res.exitCode, res.stderr], [0, '']);
  assert.ok(res.stdout.trim().startsWith('{'), 'expected Cursor JSON output');
  const out = JSON.parse(res.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(out), ['additional_context']);
  const ctx = String(out.additional_context);
  assert.ok(ctx.length > 0 && ctx.length < 10000 && !ctx.includes('99,999'), 'expected deduplicated profiles under 10,000 chars');
  assert.ok(ctx.includes('code-agent') && ctx.includes('agents/profiles/code-agent.md') && ctx.includes('12,345'));
  assert.ok(ctx.includes('doc-reviewer') && ctx.includes('agents/profiles/doc-reviewer.md') && ctx.includes('9,876'));
  assert.ok(!res.stdout.includes(EMAIL) && !res.stderr.includes(EMAIL));
  const commonDir = path.resolve(root, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, env: cleanGitEnv(), encoding: 'utf8' }).trim());
  const attPath = path.join(commonDir, 'agent-attestation', 'cur-1.json');
  assert.ok(fs.existsSync(attPath) && !fs.readFileSync(attPath, 'utf8').includes(EMAIL));

  const liveTable =
    '# Context profiles\n| Profile | Read-in-full total | Budget | Room | Placeholders |\n| --- | ---: | ---: | ---: | --- |\n| `session-commander` | 149639 | 180000 | 30361 | none |\n';
  fs.writeFileSync(path.join(root, 'docs', 'engineering', 'context-profiles.md'), liveTable);
  const liveCtx = String((JSON.parse(runMain([], cur).stdout) as { additional_context?: unknown }).additional_context ?? '');
  assert.ok(liveCtx.includes('agents/profiles/session-commander.md') && liveCtx.includes('149639') && !liveCtx.includes('180000'));

  fs.rmSync(path.join(root, 'docs', 'engineering', 'context-profiles.md'));
  const noProf = runMain([], cur);
  assert.deepEqual([noProf.exitCode, noProf.stderr], [0, '']);
  assert.ok(noProf.stdout.trim().startsWith('{'));
  assert.ok(String((JSON.parse(noProf.stdout) as { additional_context?: unknown }).additional_context ?? '').includes('F-CUR-001'));

  const cli2 = runMain([], { hookEventName: 'session_start', sessionId: 'cli2-sc-1', workspaceRoot: root });
  assert.deepEqual([cli2.exitCode, cli2.stderr], [0, '']);
  assert.ok(cli2.stdout.includes('F-CUR-001') && fs.existsSync(path.join(commonDir, 'agent-attestation', 'cli2-sc-1.json')));
});

test('REQ-HRN-025 session-context --via claude steps aside on cursor_version input with empty stdout and stderr', (t) => {
  const root = setupRepo(t, 'sc-step-', { 'docs/features.json': '{"features":[{"id":"F-STEP-001","title":"Step","status":"failing"}]}' });
  const input = { hook_event_name: 'sessionStart', cursor_version: '0.50.0', conversation_id: 'c1', workspace_roots: [root], cwd: root };
  const res = runMain(['--via', 'claude'], input);
  assert.deepEqual([res.exitCode, res.stdout, res.stderr], [0, '', '']);
});

test('REQ-HRN-279 REQ-HRN-012 REQ-HRN-044 session-context --via agy subagent injects fixed paths, --via claude prints plain stdout, malformed stdin fails open', (t) => {
  const root = setupRepo(t, 'sc-agy-', {
    'docs/features.json': '{"features":[{"id":"F-TOP-001","title":"Top only","status":"failing"}]}',
    'docs/progress.md': '# Progress\n\n## 2026-12-12: top-only\n\n- Done.\n',
  });
  const subIn = { hookEventName: 'SessionStart', conversationId: 'sub-1', rootConversationId: 'root-1', cwd: root, agent_type: 'code-reviewer' };
  const sub = runMain(['--via', 'agy'], subIn);
  assert.deepEqual([sub.exitCode, sub.stderr], [0, '']);
  assert.ok(sub.stdout.trim().startsWith('{'));
  const msg = String((JSON.parse(sub.stdout) as { injectSteps: Array<{ systemMessage: string }> }).injectSteps[0].systemMessage);
  assert.ok(msg.length > 0 && msg.length < 2000 && /area rule/i.test(msg));
  for (const p of FIXED_PATHS.split(' ')) assert.ok(msg.includes(p), `missing ${p}`);
  assert.ok(!msg.includes('F-TOP-001') && !msg.includes('top-only') && !msg.includes('agents/profiles/code-reviewer.md'));

  const cc = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-top', cwd: root });
  assert.equal(cc.exitCode, 0);
  assert.ok(!cc.stdout.trim().startsWith('{') && !cc.stdout.includes('injectSteps') && cc.stdout.includes('F-TOP-001'));

  const bad = runMain(['--via', 'claude'], `{ bad ${EMAIL} ${HOME}`);
  assert.deepEqual([bad.exitCode, bad.stdout], [0, '']);
  assert.ok(bad.stderr.length > 0 && !bad.stderr.includes(EMAIL) && !bad.stderr.includes(HOME));
});

test('REQ-HRN-244 session-context prints offline harness status from status.json for absent, fresh, and stale snapshots within 10,000 chars', (t) => {
  const root = setupRepo(t, 'sc-hstat-', { 'docs/features.json': '{"features":[]}' });
  const commonDir = path.resolve(root, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, env: cleanGitEnv(), encoding: 'utf8' }).trim());
  const statusPath = path.join(commonDir, 'viewsesh', 'harness-eval', 'status.json');
  const dayMs = 86_400_000;

  // 1. Absent status.json -> reports no status recorded and names refresh command
  const absent = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'hs-absent', cwd: root });
  assert.deepEqual([absent.exitCode, absent.stderr], [0, '']);
  assert.ok(absent.stdout.length > 0 && absent.stdout.length < 10000);
  assert.ok(absent.stdout.includes('no status recorded'), `expected absent status notice; got:\n${absent.stdout}`);
  assert.ok(absent.stdout.includes('npm run harness:status'), `expected refresh command when absent; got:\n${absent.stdout}`);

  // 2. Fresh status.json (2h old) -> open issues, OVERDUE past due date, >8d harnesses, age, no refresh command
  const freshSnap = {
    schemaVersion: 1,
    updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    harnesses: {
      'claude-code': {
        harness: 'claude-code',
        lastRunDate: new Date(Date.now() - dayMs).toISOString(),
        commit: 'aaaa111',
        harnessVersion: '2.1.0',
        model: 'haiku',
        writer: 'harness-status',
      },
      cursor: {
        harness: 'cursor',
        lastRunDate: new Date(Date.now() - 10 * dayMs).toISOString(),
        commit: 'aaaa111',
        harnessVersion: '1.2.0',
        model: 'auto',
        writer: 'harness-scheduled',
      },
      antigravity: { harness: 'antigravity', lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null },
    },
    openIssues: [
      {
        number: 41,
        title: 'Harness evaluation: regression (cursor, auto)',
        outcome: 'regression',
        owner: 'session commander',
        dueDate: new Date(Date.now() - 2 * dayMs).toISOString().slice(0, 10),
      },
      {
        number: 42,
        title: 'Gate decision due: test-first',
        outcome: 'gate-decision',
        owner: 'session commander',
        dueDate: new Date(Date.now() + 5 * dayMs).toISOString().slice(0, 10),
      },
    ],
  };
  fs.mkdirSync(path.dirname(statusPath), { recursive: true });
  fs.writeFileSync(statusPath, `${JSON.stringify(freshSnap, null, 2)}\n`, 'utf8');

  const fresh = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'hs-fresh', cwd: root });
  assert.deepEqual([fresh.exitCode, fresh.stderr], [0, '']);
  assert.ok(fresh.stdout.length > 0 && fresh.stdout.length < 10000);
  assert.ok(fresh.stdout.includes('Harness status (age 2h):'), `expected fresh age; got:\n${fresh.stdout}`);
  assert.ok(fresh.stdout.includes('#41 regression') && fresh.stdout.includes('OVERDUE'), `expected overdue issue #41; got:\n${fresh.stdout}`);
  assert.ok(fresh.stdout.includes('#42 gate-decision'), `expected open issue #42; got:\n${fresh.stdout}`);
  assert.ok(fresh.stdout.includes('cursor: overdue (>8d'), `expected cursor >8d notice; got:\n${fresh.stdout}`);
  assert.ok(fresh.stdout.includes('antigravity: overdue (>8d'), `expected antigravity >8d notice; got:\n${fresh.stdout}`);
  assert.equal(fresh.stdout.includes('claude-code: overdue'), false, 'fresh claude-code must not be marked overdue');
  assert.equal(fresh.stdout.includes('npm run harness:status'), false, 'fresh status must omit refresh command');

  // 3. Stale status.json (3d old) -> includes stale notice and npm run harness:status
  const staleSnap = { ...freshSnap, updatedAt: new Date(Date.now() - 3 * dayMs).toISOString() };
  fs.writeFileSync(statusPath, `${JSON.stringify(staleSnap, null, 2)}\n`, 'utf8');

  const stale = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'hs-stale', cwd: root });
  assert.deepEqual([stale.exitCode, stale.stderr], [0, '']);
  assert.ok(stale.stdout.length > 0 && stale.stdout.length < 10000);
  assert.ok(stale.stdout.includes('Harness status (age 3d):'), `expected stale age; got:\n${stale.stdout}`);
  assert.ok(stale.stdout.includes('stale (>1d)') && stale.stdout.includes('npm run harness:status'), `expected stale refresh notice; got:\n${stale.stdout}`);
});
