// Tests for session-context hook (RFC-0005 REQ-HRN-012, 025, 026, 044, 056, 279, 290, 291, 292).

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';
import * as sessionContext from '../src/session-context.ts';
import { main } from '../src/session-context.ts';

const SESSION_CONTEXT_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'session-context.ts');

const EMAIL = 'alice.smith' + '@' + 'corp-mail.io';
const HOME = '/' + 'Users' + '/' + 'alice';
const BOOSTER_RE = /\b(MUST|ALWAYS|NEVER|NOT|CRITICAL|IMPORTANT|REQUIRED)\b/;
const FIXED_PATHS =
  'docs/design-principles.md docs/decisions.md rfcs/README.md docs/engineering/rfc-summary.md docs/engineering/research-summary.md docs/research/README.md REVIEW.md agents/rules/ agents/profiles/ docs/engineering/context-profiles.md';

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

test('REQ-HRN-290 REQ-HRN-056 session-context --via claude prints a 1-line feature summary with area counts, concise pointers and reading instructions, omits raw file bodies, and enforces the 15,000-char cap', (t) => {
  const features = JSON.stringify({
    features: [
      { id: 'F-HRN-001', title: 'Passing harness feature', status: 'passing' },
      { id: 'F-BLD-001', title: 'Passing build feature', status: 'passing' },
      { id: 'F-HRN-002', title: 'Failing harness one', status: 'failing' },
      { id: 'F-HRN-003', title: 'Failing harness two', status: 'failing' },
      { id: 'F-CLI-001', title: 'Failing CLI feature', status: 'failing' },
    ],
  });
  const progress = '# Progress\n\n## 2026-12-12: latest\n\n- Done: PROGRESS_BODY_SENTINEL.\n\n## 2026-12-11: older\n\n- Done: OLD_PROGRESS_SENTINEL.\n';
  const root = setupRepo(t, 'sc-cc-', { 'AGENTS.md': '# Guide\nAGENTS_SENTINEL\n', 'docs/features.json': features, 'docs/progress.md': progress });
  const r = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-1', cwd: root });
  assert.deepEqual([r.exitCode, r.stderr], [0, '']);
  const s = r.stdout;
  assert.ok(s.length > 0 && s.length < 15000 && !s.trim().startsWith('{') && !s.includes('injectSteps'), 'expected plain stdout');

  // Emits a single 1-line feature summary with passing/failing counts and failing counts by area (D8326-011).
  const summaryLines = s.split('\n').filter((line) => line.includes('docs/features.json') && /\b2 passing\b/.test(line) && /\b3 failing\b/.test(line));
  assert.equal(summaryLines.length, 1, `expected 1-line feature summary with passing/failing counts; got:\n${s}`);
  assert.ok(
    summaryLines[0].includes('HRN: 2') && summaryLines[0].includes('CLI: 1'),
    `expected failing area counts HRN: 2 and CLI: 1; got:\n${summaryLines[0]}`,
  );
  assert.equal(summaryLines[0].includes('BLD:'), false, `passing-only area BLD should not appear in failing counts; got:\n${summaryLines[0]}`);

  // Omits individual feature bullet lines, AGENTS.md content, and raw docs/progress.md body text (D8326-009, D8326-011).
  for (const forbidden of [
    'F-HRN-001',
    'F-HRN-002',
    'F-HRN-003',
    'F-CLI-001',
    'F-BLD-001',
    'AGENTS_SENTINEL',
    'PROGRESS_BODY_SENTINEL',
    'OLD_PROGRESS_SENTINEL',
    '2026-12-12: latest',
  ]) {
    assert.equal(s.includes(forbidden), false, `unexpected raw content ${forbidden} in session-context output:\n${s}`);
  }

  // Emits concise pointers and reading instructions for progress Entry 0, active plans, GitHub milestones, and conditional feature inspection (D8326-009, D8326-011).
  assert.ok(s.includes('docs/progress.md') && /entry\s*0/i.test(s), `expected docs/progress.md Entry 0 pointer; got:\n${s}`);
  assert.ok(s.includes('docs/plans/'), `expected active docs/plans/ pointer; got:\n${s}`);
  assert.match(s, /github\s+milestones?/i, `expected GitHub milestones pointer; got:\n${s}`);
  assert.match(
    s,
    /no active sprint/i,
    `expected reading instruction to inspect failing docs/features.json entries only when there is no active sprint or plan; got:\n${s}`,
  );

  // Plain, positive wording (P21, REQ-HRN-056).
  assert.doesNotMatch(s, BOOSTER_RE);
  assert.doesNotMatch(s, /^(?:-\s*)?(?:do not|don't|never|avoid)\b/im);

  // Zero failing features still emits a clean 1-line summary.
  fs.writeFileSync(path.join(root, 'docs', 'features.json'), JSON.stringify({ features: [{ id: 'F-HRN-001', title: 'Passing', status: 'passing' }] }));
  const allPass = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-2', cwd: root });
  assert.deepEqual([allPass.exitCode, allPass.stderr], [0, '']);
  const passSummary = allPass.stdout
    .split('\n')
    .filter((line) => line.includes('docs/features.json') && /\b1 passing\b/.test(line) && /\b0 failing\b/.test(line));
  assert.equal(passSummary.length, 1, `expected 1-line all-passing summary; got:\n${allPass.stdout}`);

  // 15,000-character cap safety still truncates oversized non-progress sections cleanly (REQ-HRN-290).
  const hugeRows = Array.from(
    { length: 260 },
    (_, i) => `| \`profile-${i}\` | \`agents/profiles/profile-${String(i).padStart(4, '0')}-${'a'.repeat(40)}.md\` | 12,345 | 200,000 | 187,655 |`,
  ).join('\n');
  fs.mkdirSync(path.join(root, 'docs', 'engineering'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'engineering', 'context-profiles.md'),
    `# Context profiles\n| Profile | Path | Read-in-full | Budget | Room |\n|---|---|---:|---:|---:|\n${hugeRows}\n`,
  );
  const huge = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'cc-3', cwd: root });
  assert.equal(huge.exitCode, 0);
  assert.ok(!huge.stdout.trim().startsWith('{') && huge.stdout.length < 15000, `expected cut output under 15000 chars, got ${huge.stdout.length}`);
  assert.match(huge.stdout.trimEnd(), /truncated\)?$/, 'cut output ends with the truncation marker');
});

test('REQ-HRN-290 session-context stays compact and untruncated across Claude Code, Cursor and Antigravity with 40 failing features and a 20,000-char progress Entry 0', (t) => {
  const failing = Array.from({ length: 40 }, (_, i) => {
    const n = String(i + 1).padStart(3, '0');
    return { id: `F-ORD-${n}`, title: `Ordered feature ${n}`, status: 'failing' };
  });
  const features = JSON.stringify({ features: [{ id: 'F-ORD-PASS', title: 'Passing', status: 'passing' }, ...failing] });
  const progress = `# Progress\n\n## 2026-12-13: huge\n\n${'x'.repeat(20000)}\n`;
  const root = setupRepo(t, 'sc-order-', { 'docs/features.json': features, 'docs/progress.md': progress });
  const cc = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'ord-cc', cwd: root });
  assert.deepEqual([cc.exitCode, cc.stderr], [0, '']);
  const cur = runMain([], { hook_event_name: 'sessionStart', cursor_version: '0.50.0', conversation_id: 'ord-cur', workspace_roots: [root] });
  assert.deepEqual([cur.exitCode, cur.stderr], [0, '']);
  const agy = runMain(['--via', 'agy'], { hookEventName: 'SessionStart', conversationId: 'ord-agy', rootConversationId: 'ord-agy', cwd: root });
  assert.deepEqual([agy.exitCode, agy.stderr], [0, '']);

  const outputs: Array<[string, string]> = [
    ['Claude Code', cc.stdout],
    ['Cursor', String((JSON.parse(cur.stdout) as { additional_context?: unknown }).additional_context ?? '')],
    ['Antigravity', String((JSON.parse(agy.stdout) as { injectSteps: Array<{ systemMessage: string }> }).injectSteps[0].systemMessage)],
  ];

  for (const [harness, out] of outputs) {
    assert.ok(out.length > 0 && out.length < 4000, `${harness}: expected compact output under 4000 chars, got ${out.length}`);
    assert.equal(out.includes('truncated'), false, `${harness}: compact pointer output must not truncate`);
    assert.equal(out.includes('F-ORD-001'), false, `${harness}: must not dump failing feature IDs`);
    assert.equal(out.includes('F-ORD-040'), false, `${harness}: must not dump failing feature IDs`);
    assert.equal(out.includes('F-ORD-PASS'), false, `${harness}: must not dump passing feature IDs`);
    assert.equal(out.includes('xxxxxxxxxx'), false, `${harness}: must not inject raw docs/progress.md body`);
    const summaryLines = out.split('\n').filter((line) => line.includes('docs/features.json') && /\b1 passing\b/.test(line) && /\b40 failing\b/.test(line));
    assert.equal(summaryLines.length, 1, `${harness}: expected 1-line feature summary; got:\n${out}`);
    assert.ok(summaryLines[0].includes('ORD: 40'), `${harness}: expected ORD: 40 on feature summary line; got:\n${summaryLines[0]}`);
    assert.ok(out.includes('docs/progress.md') && /entry\s*0/i.test(out), `${harness}: missing docs/progress.md Entry 0 pointer`);
    assert.ok(out.includes('docs/plans/'), `${harness}: missing docs/plans/ pointer`);
    assert.match(out, /github\s+milestones?/i, `${harness}: missing GitHub milestones pointer`);
    assert.match(out, /no active sprint/i, `${harness}: missing conditional docs/features.json reading instruction`);
    assert.doesNotMatch(out, BOOSTER_RE);
  }
});

test('REQ-HRN-291 REQ-HRN-026 REQ-HRN-044 session-context Cursor sessionStart emits additional_context with deduplicated profiles and no email leak', (t) => {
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
  assert.ok(ctx.length > 0 && ctx.length < 15000 && !ctx.includes('99,999'), 'expected deduplicated profiles under 15,000 chars');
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
  const noProfCtx = String((JSON.parse(noProf.stdout) as { additional_context?: unknown }).additional_context ?? '');
  assert.ok(noProfCtx.includes('docs/features.json') && noProfCtx.includes('CUR: 1') && !noProfCtx.includes('F-CUR-001'));

  const cli2 = runMain([], { hookEventName: 'session_start', sessionId: 'cli2-sc-1', workspaceRoot: root });
  assert.deepEqual([cli2.exitCode, cli2.stderr], [0, '']);
  assert.ok(
    cli2.stdout.includes('docs/features.json') &&
      cli2.stdout.includes('CUR: 1') &&
      !cli2.stdout.includes('F-CUR-001') &&
      fs.existsSync(path.join(commonDir, 'agent-attestation', 'cli2-sc-1.json')),
  );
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
  assert.ok(
    !cc.stdout.trim().startsWith('{') &&
      !cc.stdout.includes('injectSteps') &&
      cc.stdout.includes('docs/features.json') &&
      cc.stdout.includes('TOP: 1') &&
      !cc.stdout.includes('F-TOP-001'),
  );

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

test('REQ-HRN-292 session-context checks node_modules presence and lockfile staleness in under 10 ms and emits factual npm ci status line when missing or stale', (t) => {
  const mkLock = (pkgs: Record<string, Record<string, unknown>>, lockfileVersion = 3): string =>
    JSON.stringify({ name: '@viewsesh/test', version: '0.0.0', lockfileVersion, requires: true, packages: pkgs }, null, 2) + '\n';
  const rootPkgs: Record<string, Record<string, unknown>> = {
    '': { name: '@viewsesh/test', version: '0.0.0' },
    'node_modules/pkg-a': { version: '1.0.0', resolved: 'https://registry.npmjs.org/pkg-a/-/pkg-a-1.0.0.tgz', integrity: 'sha512-aaa' },
    'node_modules/pkg-opt': { version: '2.0.0', optional: true, os: ['win32'], cpu: ['x64'], integrity: 'sha512-opt' },
    'tools/demo': { name: '@viewsesh/demo', version: '0.0.0' },
  };
  const hiddenPkgs: Record<string, Record<string, unknown>> = {
    'node_modules/pkg-a': { version: '1.0.0', resolved: 'https://registry.npmjs.org/pkg-a/-/pkg-a-1.0.0.tgz', integrity: 'sha512-aaa' },
    'tools/demo': { name: '@viewsesh/demo', version: '0.0.0' },
  };

  // 1. Missing node_modules/ with package-lock.json present -> factual npm ci status line across harnesses.
  const root = setupRepo(t, 'sc-deps-', { 'package-lock.json': mkLock(rootPkgs) });
  const ccMissing = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd1', cwd: root });
  assert.deepEqual([ccMissing.exitCode, ccMissing.stderr], [0, '']);
  assert.ok(ccMissing.stdout.includes('npm ci') && ccMissing.stdout.includes('node_modules'), `expected missing node_modules line; got:\n${ccMissing.stdout}`);
  assert.ok(ccMissing.stdout.length < 15000);
  assert.doesNotMatch(ccMissing.stdout, BOOSTER_RE);
  const curMissing = runMain(['--via', 'cursor'], {
    hook_event_name: 'sessionStart',
    cursor_version: '0.50.0',
    conversation_id: 'd2',
    workspace_roots: [root],
  });
  assert.ok(String((JSON.parse(curMissing.stdout) as { additional_context: string }).additional_context).includes('npm ci'));
  const agyMissing = runMain(['--via', 'agy'], { hookEventName: 'SessionStart', conversationId: 'd3', rootConversationId: 'd3', cwd: root });
  assert.ok(String((JSON.parse(agyMissing.stdout) as { injectSteps: Array<{ systemMessage: string }> }).injectSteps[0].systemMessage).includes('npm ci'));

  // 2. Empty node_modules/ (missing .package-lock.json) -> npm ci status line.
  fs.mkdirSync(path.join(root, 'node_modules'), { recursive: true });
  const noHidden = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd4', cwd: root });
  assert.ok(noHidden.stdout.includes('npm ci') && noHidden.stdout.includes('.package-lock.json'));

  // 3. Malformed node_modules/.package-lock.json -> npm ci status line.
  const hiddenPath = path.join(root, 'node_modules', '.package-lock.json');
  fs.writeFileSync(hiddenPath, '{ invalid json\n');
  const badHidden = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd5', cwd: root });
  assert.ok(badHidden.stdout.includes('npm ci'));

  // 4. Stale node_modules/.package-lock.json (version/integrity mismatch or extraneous package) -> npm ci status line.
  fs.writeFileSync(
    hiddenPath,
    mkLock({
      ...hiddenPkgs,
      'node_modules/pkg-a': { version: '0.9.0', resolved: 'https://registry.npmjs.org/pkg-a/-/pkg-a-0.9.0.tgz', integrity: 'sha512-old' },
    }),
  );
  assert.ok(runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd6', cwd: root }).stdout.includes('npm ci'));
  fs.writeFileSync(hiddenPath, mkLock({ ...hiddenPkgs, 'node_modules/extra': { version: '1.0.0', integrity: 'sha512-ext' } }));
  assert.ok(runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd7', cwd: root }).stdout.includes('npm ci'));

  // 5. Matching lockfiles (ignoring root "" and uninstalled optional: true entries) -> no npm ci line.
  fs.writeFileSync(hiddenPath, mkLock(hiddenPkgs));
  const matched = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd8', cwd: root });
  assert.deepEqual([matched.exitCode, matched.stderr], [0, '']);
  assert.equal(matched.stdout.includes('npm ci'), false, `matching lockfile must emit no npm ci warning; got:\n${matched.stdout}`);

  // 6. Repo without package-lock.json -> no npm ci line.
  const noLockRoot = setupRepo(t, 'sc-nolock-', { 'docs/features.json': '{"features":[]}' });
  assert.equal(runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'd9', cwd: noLockRoot }).stdout.includes('npm ci'), false);

  // 7. Fast (<10 ms) checkDepsStatus helper on a realistic 160-package lockfile.
  const checkDeps = (sessionContext as Record<string, unknown>).checkDepsStatus;
  assert.equal(typeof checkDeps, 'function', 'expected exported checkDepsStatus helper');
  const checkDepsFn = checkDeps as (dir: string) => string | null;
  const bigRootPkgs: Record<string, Record<string, unknown>> = { '': { name: 'big', version: '0.0.0' } };
  const bigHiddenPkgs: Record<string, Record<string, unknown>> = {};
  for (let i = 0; i < 160; i++) {
    const entry = { version: `1.0.${i}`, resolved: `https://registry.npmjs.org/p${i}/-/p${i}-1.0.${i}.tgz`, integrity: `sha512-hash${i}` };
    bigRootPkgs[`node_modules/p${i}`] = entry;
    bigHiddenPkgs[`node_modules/p${i}`] = entry;
  }
  const bigRoot = setupRepo(t, 'sc-big-', { 'package-lock.json': mkLock(bigRootPkgs), 'node_modules/.package-lock.json': mkLock(bigHiddenPkgs) });
  checkDepsFn(bigRoot); // warm
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    assert.equal(checkDepsFn(bigRoot), null);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  assert.ok(times[2] < 10, `expected median checkDepsStatus < 10 ms on 160-package lockfile, got ${times[2].toFixed(3)} ms`);
});

test('REQ-HRN-070 REQ-HRN-073 REQ-HRN-290 session-context spawned child process exercises default import.meta.main wiring', (t) => {
  const root = setupRepo(t, 'sc-spawn-', {
    'docs/features.json': JSON.stringify({
      features: [
        { id: 'F-HRN-001', title: 'Passing', status: 'passing' },
        { id: 'F-CLI-001', title: 'Failing CLI', status: 'failing' },
      ],
    }),
    'docs/progress.md': '# Progress\n\n## 2026-12-21: spawn check\n\n- Done: BODY_SENTINEL.\n',
  });
  const run = spawnSync(process.execPath, [SESSION_CONTEXT_SCRIPT, '--via', 'claude'], {
    input: JSON.stringify({ hook_event_name: 'SessionStart', session_id: 'spawn-1', cwd: root }),
    env: cleanGitEnv(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, '');
  assert.ok(run.stdout.includes('Features (docs/features.json): 1 passing, 1 failing (CLI: 1).'), `got:\n${run.stdout}`);
  assert.ok(run.stdout.includes('docs/progress.md') && run.stdout.includes('docs/plans/'));
  assert.equal(run.stdout.includes('F-CLI-001'), false);
  assert.equal(run.stdout.includes('BODY_SENTINEL'), false);
});

test('REQ-HRN-071 REQ-HRN-073 session-context emits sanitized stderr diagnostics with remediation for malformed docs/features.json and unrecognized failing IDs', (t) => {
  const badJsonRoot = setupRepo(t, 'sc-badjson-', {
    'docs/features.json': `{ invalid json ${EMAIL} ${HOME}`,
  });
  const badJson = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'diag-1', cwd: badJsonRoot });
  assert.equal(badJson.exitCode, 0);
  assert.ok(badJson.stdout.includes('Session pointers:'));
  assert.ok(badJson.stderr.includes('docs/features.json') && badJson.stderr.includes('features:check'), `got:\n${badJson.stderr}`);
  assert.equal(badJson.stderr.includes(EMAIL), false);
  assert.equal(badJson.stderr.includes(HOME), false);

  const badShapeRoot = setupRepo(t, 'sc-badshape-', {
    'docs/features.json': JSON.stringify({ notFeatures: [] }),
  });
  const badShape = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'diag-2', cwd: badShapeRoot });
  assert.equal(badShape.exitCode, 0);
  assert.ok(badShape.stderr.includes('docs/features.json') && badShape.stderr.includes('features array') && badShape.stderr.includes('features:check'));

  const badIdRoot = setupRepo(t, 'sc-badid-', {
    'docs/features.json': JSON.stringify({
      features: [{ id: 'UNKNOWN-1', title: 'Malformed ID', status: 'failing' }],
    }),
  });
  const badId = runMain(['--via', 'claude'], { hook_event_name: 'SessionStart', session_id: 'diag-3', cwd: badIdRoot });
  assert.equal(badId.exitCode, 0);
  assert.ok(badId.stdout.includes('OTHER: 1'));
  assert.ok(badId.stderr.includes('docs/features.json') && badId.stderr.includes('F-<AREA>-<NNN>') && badId.stderr.includes('features:check'));
});
