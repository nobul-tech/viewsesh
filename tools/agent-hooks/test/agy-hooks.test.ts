// Tests for Antigravity (`--via agy`) hooks (RFC-0005 REQ-HRN-287, 274, 279,
// 008, 010, 012, 182, 044, 056, 255, 256; RFC-0007 REQ-HRN-103, 024).
//
// corpus-guard scans this file too, so identities and harness record keys are
// assembled at run time rather than written literally.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

import * as agyHook from '../src/agy-hook.ts';
import { cleanGitEnv, hasViaAgy, normalizeAgyInput } from '../src/agy-hook.ts';
import { main as corpusGuardMain } from '../src/corpus-guard.ts';
import { main as credentialGuardMain } from '../src/credential-guard.ts';
import { runFormatOnEdit } from '../src/format-on-edit.ts';
import { runSessionContext } from '../src/session-context.ts';
import { runTestFirst } from '../src/test-first.ts';

const AT = '@';
const SLASH = '/';
const BSL = '\\';
const PLANTED_EMAIL = 'alice.smith' + AT + 'corp-mail.io';
const PLANTED_MAC_HOME = SLASH + 'Users' + SLASH + 'alice';
const PLANTED_WIN_HOME = 'C:' + BSL + 'Users' + BSL + 'bob';
const MARKER_CWD = '/synthetic/viewsesh-fixture/project';

function ccRecord(extra: Record<string, unknown> = {}): string {
  const rec: Record<string, unknown> = {
    parentUuid: null,
    isSidechain: false,
    userType: 'external',
    cwd: '/synthetic/project',
    sessionId: 'sess-1',
    gitBranch: 'main',
    type: 'user',
    uuid: 'u-1',
    timestamp: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
  return JSON.stringify(rec);
}

function codexRecord(): string {
  return JSON.stringify({ timestamp: '2026-01-01T00:00:00Z', type: 'session_meta', payload: { id: 't-1' } });
}

function agyRecord(): string {
  return JSON.stringify({ step_index: 2, source: 'MODEL', type: 'PLANNER_RESPONSE', status: 'DONE', created_at: '2026-01-01' });
}

function git(cwd: string, args: string[], capture = false): string {
  return execFileSync('git', args, { cwd, env: cleanGitEnv(), encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'ignore'] : 'ignore' }) ?? '';
}

function makeTempGitRepo(t: { after: (fn: () => void) => void }, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'user.email', 'info@nobul.tech']);
  git(dir, ['config', 'user.name', 'viewsesh-test']);
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n');
  git(dir, ['add', 'README.md']);
  git(dir, ['commit', '-m', 'chore: init']);
  return dir;
}

function runMainCapture(
  fn: (argv: string[], env: Record<string, string | undefined>, readStdin: () => string, write: (s: string) => void, writeErr: (s: string) => void) => number,
  argv: string[],
  stdinOrThrow: string | (() => string),
  env: Record<string, string | undefined> = {},
): { exitCode: number; stdout: string; stderr: string } {
  let stdout = '';
  let stderr = '';
  const reader = typeof stdinOrThrow === 'function' ? stdinOrThrow : () => stdinOrThrow;
  const exitCode = fn(
    argv,
    env,
    reader,
    (s) => {
      stdout += s;
    },
    (s) => {
      stderr += s;
    },
  );
  return { exitCode, stdout, stderr };
}

// ---------------------------------------------------------------- REQ-HRN-287 normalization

test('REQ-HRN-287 normalizeAgyInput normalizes recorded Antigravity camelCase payloads into the shared hook shape without Stop helpers', () => {
  assert.equal(hasViaAgy(['--via', 'agy']), true);
  assert.equal(hasViaAgy(['--via=agy']), true);
  assert.equal(hasViaAgy(['--hook', '--via', 'agy']), true);
  assert.equal(hasViaAgy(['--via', 'claude']), false);
  assert.equal('agyStopContinue' in agyHook, false, 'agy-hook must export no Stop continuation helper (D717a-018)');

  const preTool = normalizeAgyInput(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-child-1',
      rootConversationId: 'conv-root-1',
      cwd: '/synthetic/repo',
      modelName: 'gemini-4-carbon-low',
      toolCall: {
        id: 'tc-1',
        name: 'write_file',
        args: { Path: '/synthetic/repo/notes/out.md', Content: 'hello' },
      },
    }),
  );
  assert.equal(preTool.harness, 'agy');
  assert.equal(preTool.event, 'PreToolUse');
  assert.equal(preTool.sessionId, 'conv-child-1');
  assert.equal(preTool.rootSessionId, 'conv-root-1');
  assert.equal(preTool.cwd, '/synthetic/repo');
  assert.equal(preTool.model, 'gemini-4-carbon-low');
  assert.equal(preTool.toolName, 'write_file');
  assert.equal(preTool.filePath, '/synthetic/repo/notes/out.md');
  assert.equal('fullyIdle' in preTool, false, 'NormalizedAgyHookInput must omit Stop field fullyIdle');
  assert.equal('continuationActive' in preTool, false, 'NormalizedAgyHookInput must omit Stop field continuationActive');

  const postTool = normalizeAgyInput(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'conv-root-1',
      rootConversationId: 'conv-root-1',
      cwd: '/synthetic/repo',
      toolCall: { id: 'tc-2', name: 'edit_file', args: { Path: '/synthetic/repo/docs/decisions.md', Target: 'a', Replacement: 'b' } },
      result: 'Edited file successfully',
    }),
  );
  assert.equal(postTool.event, 'PostToolUse');
  assert.equal(postTool.result, 'Edited file successfully');
  assert.equal(postTool.filePath, '/synthetic/repo/docs/decisions.md');

  const cmd = normalizeAgyInput(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'conv-root-1',
      rootConversationId: 'conv-root-1',
      cwd: '/synthetic/repo',
      toolCall: { id: 'tc-3', name: 'run_command', args: { CommandLine: 'git status' } },
    }),
  );
  assert.equal(cmd.command, 'git status');
});

// ---------------------------------------------------------------- REQ-HRN-274 corpus-guard --via agy

test('REQ-HRN-274 corpus-guard --via agy (with and without --hook) blocks planted transcripts on write_file and edit_file with exit-0 protojson deny', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-cg-');
  const secretSentinel = 'sentinel-token-99421';

  // --via agy alone (no --hook) enters Antigravity hook mode (shared contract with .agents/hooks.json).
  const writeBlocked = runMainCapture(
    corpusGuardMain,
    ['--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: {
        id: 't1',
        name: 'write_file',
        args: { Path: path.join(root, 'notes/session.md'), Content: ccRecord({ sessionId: secretSentinel }) + '\n' },
      },
    }),
  );
  assert.equal(writeBlocked.exitCode, 0);
  assert.equal(writeBlocked.stderr, '');
  const parsedWrite = JSON.parse(writeBlocked.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsedWrite).sort(), ['decision', 'reason']);
  assert.equal(parsedWrite.decision, 'deny');
  assert.match(String(parsedWrite.reason), /G4/);
  assert.match(String(parsedWrite.reason), /REQ-HRN-007/);
  assert.ok(!writeBlocked.stdout.includes(secretSentinel), 'blocked content must not leak');

  // --hook --via agy also works for edit_file Target/Replacement.
  const editBlocked = runMainCapture(
    corpusGuardMain,
    ['--hook', '--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: {
        id: 't2',
        name: 'edit_file',
        args: { Path: path.join(root, 'src/a.ts'), Target: 'old', Replacement: codexRecord() },
      },
    }),
  );
  assert.equal(editBlocked.exitCode, 0);
  const parsedEdit = JSON.parse(editBlocked.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsedEdit).sort(), ['decision', 'reason']);
  assert.equal(parsedEdit.decision, 'deny');

  // edit_file Edits array.
  const multiEditBlocked = runMainCapture(
    corpusGuardMain,
    ['--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: {
        id: 't3',
        name: 'edit_file',
        args: {
          Path: path.join(root, 'src/b.ts'),
          Edits: [{ Target: 'a', Replacement: agyRecord() }],
        },
      },
    }),
  );
  assert.equal(multiEditBlocked.exitCode, 0);
  assert.equal((JSON.parse(multiEditBlocked.stdout) as { decision: string }).decision, 'deny');

  // G1 path block on .jsonl outside fixtures/synthetic/.
  const g1Blocked = runMainCapture(
    corpusGuardMain,
    ['--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't4', name: 'write_file', args: { Path: path.join(root, 'logs/run.jsonl'), Content: 'plain\n' } },
    }),
  );
  assert.equal(g1Blocked.exitCode, 0);
  assert.equal((JSON.parse(g1Blocked.stdout) as { decision: string }).decision, 'deny');

  // Clean write and marked synthetic fixture pass with exit 0 and empty stdout.
  const clean = runMainCapture(
    corpusGuardMain,
    ['--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't5', name: 'write_file', args: { Path: path.join(root, 'docs/note.md'), Content: '# Clean\n' } },
    }),
  );
  assert.equal(clean.exitCode, 0);
  assert.equal(clean.stdout, '');

  const markedFixture = runMainCapture(
    corpusGuardMain,
    ['--via', 'agy'],
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: {
        id: 't6',
        name: 'write_file',
        args: { Path: path.join(root, 'fixtures/synthetic/cc/sample.jsonl'), Content: ccRecord({ cwd: MARKER_CWD }) + '\n' },
      },
    }),
  );
  assert.equal(markedFixture.exitCode, 0);
  assert.equal(markedFixture.stdout, '');
});

test('REQ-HRN-274 corpus-guard --via agy catches malformed stdin and injected internal errors with sanitized exit-0 deny and remediation action', () => {
  const malformedRaw = `{ "email": "${PLANTED_EMAIL}", "home": "${PLANTED_MAC_HOME}/secret", bad`;
  const r1 = runMainCapture(corpusGuardMain, ['--via', 'agy'], malformedRaw);
  assert.equal(r1.exitCode, 0);
  assert.equal(r1.stderr, '');
  const p1 = JSON.parse(r1.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(p1).sort(), ['decision', 'reason']);
  assert.equal(p1.decision, 'deny');
  const reason1 = String(p1.reason);
  assert.match(reason1, /internal error/i);
  assert.match(reason1, /npm run check/);
  assert.match(reason1, /inspect/i);
  assert.ok(!reason1.includes(PLANTED_EMAIL));
  assert.ok(!reason1.includes(PLANTED_MAC_HOME));
  assert.ok(!reason1.includes('"email"'));

  const r2 = runMainCapture(corpusGuardMain, ['--via', 'agy'], () => {
    throw new Error(`boom reading ${PLANTED_MAC_HOME}/file and ${PLANTED_WIN_HOME}\\file for ${PLANTED_EMAIL}`);
  });
  assert.equal(r2.exitCode, 0);
  assert.equal(r2.stderr, '');
  const p2 = JSON.parse(r2.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(p2).sort(), ['decision', 'reason']);
  assert.equal(p2.decision, 'deny');
  const reason2 = String(p2.reason);
  assert.match(reason2, /internal error/i);
  assert.match(reason2, /npm run check/);
  assert.ok(!reason2.includes(PLANTED_EMAIL));
  assert.ok(!reason2.includes(PLANTED_MAC_HOME));
  assert.ok(!reason2.includes(PLANTED_WIN_HOME));
});

// ---------------------------------------------------------------- REQ-HRN-279 & REQ-HRN-103 session-context

test('REQ-HRN-287 REQ-HRN-279 session-context --via agy writes sanitized attestation JSON to git-common-dir and omits auto or missing model', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-sc-');
  const wtParent = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-wt-'));
  t.after(() => fs.rmSync(wtParent, { recursive: true, force: true }));
  const wtDir = path.join(wtParent, 'wt1');
  git(root, ['worktree', 'add', '-b', 'feature/wt1', wtDir]);

  const convId = '893905db-e5cc-48d2-b2c4-38739ec640ff';
  const subConvId = '1ca6022d-74cd-49d5-ba32-25034bee7846';
  const res1 = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: convId,
      rootConversationId: convId,
      cwd: wtDir,
      modelName: 'gemini-4-carbon-low',
      transcriptPath: `${PLANTED_MAC_HOME}/transcript.jsonl`,
    }),
  );
  assert.equal(res1.exitCode, 0);

  const commonDir = path.resolve(wtDir, git(wtDir, ['rev-parse', '--git-common-dir'], true).trim());
  const attPath = path.join(commonDir, 'agent-attestation', `${convId}.json`);
  assert.ok(fs.existsSync(attPath), `expected attestation file at ${attPath}`);
  const attRaw = fs.readFileSync(attPath, 'utf8');
  const att = JSON.parse(attRaw) as Record<string, unknown>;
  assert.deepEqual(att, {
    conversationId: convId,
    rootConversationId: convId,
    model: 'gemini-4-carbon-low',
  });
  assert.ok(!attRaw.includes(os.hostname()));
  assert.ok(!attRaw.includes(PLANTED_MAC_HOME));

  // Subagent with modelName: "auto" omits `model`.
  const res2 = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: subConvId,
      rootConversationId: convId,
      cwd: root,
      modelName: 'auto',
    }),
  );
  assert.equal(res2.exitCode, 0);
  const subAtt = JSON.parse(fs.readFileSync(path.join(commonDir, 'agent-attestation', `${subConvId}.json`), 'utf8')) as Record<string, unknown>;
  assert.deepEqual(subAtt, {
    conversationId: subConvId,
    rootConversationId: convId,
  });
  assert.equal('model' in subAtt, false);

  // Traversal conversationId writes no file outside agent-attestation.
  const escapePath = path.join(commonDir, 'escaped-traversal.json');
  const res3 = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: '../escaped-traversal',
      rootConversationId: convId,
      cwd: root,
      modelName: 'gemini-4-carbon-low',
    }),
  );
  assert.equal(res3.exitCode, 0);
  assert.equal(fs.existsSync(escapePath), false);
});

test('REQ-HRN-279 session-context --via agy injects REQ-HRN-255 fixed paths under 2,000 chars for subagents without progress summary or agent_type lookup', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-sub-');
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'features.json'),
    JSON.stringify({ features: [{ id: 'F-TEST-001', title: 'Top-level only feature', status: 'failing', requirements: ['REQ-HRN-287'] }] }),
  );
  fs.writeFileSync(path.join(root, 'docs', 'progress.md'), '# Progress\n\n## 2026-12-11: top-level sentinel\n\n- **Done:** top-level marker.\n');

  const res = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: 'sub-conv-1',
      rootConversationId: 'root-conv-1',
      cwd: root,
      modelName: 'gemini-4-carbon-low',
    }),
  );
  assert.equal(res.exitCode, 0);
  const out = JSON.parse(res.stdout) as { injectSteps: Array<Record<string, unknown>> };
  assert.deepEqual(Object.keys(out), ['injectSteps']);
  assert.equal(out.injectSteps.length, 1);
  assert.deepEqual(Object.keys(out.injectSteps[0]), ['systemMessage']);
  const msg = String(out.injectSteps[0].systemMessage);
  assert.ok(msg.length > 0 && msg.length < 2000, `expected < 2000 chars, got ${msg.length}`);

  for (const requiredPath of [
    'docs/design-principles.md',
    'docs/decisions.md',
    'rfcs/README.md',
    'docs/engineering/rfc-summary.md',
    'REVIEW.md',
    'agents/rules/',
    'agents/profiles/',
    'docs/engineering/context-profiles.md',
  ]) {
    assert.ok(msg.includes(requiredPath), `subagent message missing ${requiredPath}`);
  }
  assert.match(msg, /area rule/i);
  assert.ok(!msg.includes('Top-level only feature'), 'subagent output omits top-level failing features');
  assert.ok(!msg.includes('top-level sentinel'), 'subagent output omits top-level progress summary');
  assert.ok(!msg.includes('agent_type'), 'subagent output omits agent_type lookup');
  assert.doesNotMatch(msg, /\b(MUST|ALWAYS|NEVER|NOT|CRITICAL|IMPORTANT|REQUIRED)\b/);
});

test('REQ-HRN-287 REQ-HRN-290 session-context --via agy injects 1-line feature summary and concise pointers under 15,000 chars for top-level sessions and fails open on error', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-top-');
  fs.mkdirSync(path.join(root, 'docs', 'engineering'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'features.json'),
    JSON.stringify({
      features: [
        { id: 'F-PASS-001', title: 'Already passing feature', status: 'passing', requirements: ['REQ-HRN-001'] },
        { id: 'F-FAIL-001', title: 'Antigravity hook layer', status: 'failing', requirements: ['REQ-HRN-287', 'REQ-HRN-274'] },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(root, 'docs', 'progress.md'),
    '# Progress log\n\n## 2026-12-11: latest entry\n\n- **Done:** latest item.\n\n## 2026-12-10: older entry\n\n- **Done:** older item.\n',
  );
  fs.writeFileSync(
    path.join(root, 'docs', 'engineering', 'context-profiles.md'),
    '# Context profiles\n\n| Profile | Path | Read-in-full |\n|---------|------|-------------:|\n| `code-agent` | `agents/profiles/code-agent.md` | 12,345 |\n',
  );

  const res = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: 'root-conv-1',
      rootConversationId: 'root-conv-1',
      cwd: root,
      modelName: 'gemini-4-carbon-low',
    }),
  );
  assert.equal(res.exitCode, 0);
  const out = JSON.parse(res.stdout) as { injectSteps: Array<Record<string, unknown>> };
  assert.deepEqual(Object.keys(out), ['injectSteps']);
  const msg = String(out.injectSteps[0].systemMessage);
  assert.ok(msg.length > 0 && msg.length < 15000, `expected < 15000 chars, got ${msg.length}`);
  assert.ok(msg.includes('docs/features.json') && /\b1 passing\b/.test(msg) && /\b1 failing\b/.test(msg) && msg.includes('FAIL: 1'));
  assert.ok(!msg.includes('F-FAIL-001'));
  assert.ok(!msg.includes('F-PASS-001'));
  assert.ok(msg.includes('docs/progress.md') && /Entry 0/i.test(msg));
  assert.ok(!msg.includes('2026-12-11: latest entry'));
  assert.ok(!msg.includes('2026-12-10: older entry'));
  assert.ok(msg.includes('code-agent'));

  // Oversized non-progress sections still truncate cleanly under the 15,000-character cap (REQ-HRN-290).
  const hugeRoot = makeTempGitRepo(t, 'viewsesh-agy-top-huge-');
  fs.mkdirSync(path.join(hugeRoot, 'docs', 'engineering'), { recursive: true });
  const topLevel = (id: string): string => JSON.stringify({ hookEventName: 'SessionStart', conversationId: id, rootConversationId: id, cwd: hugeRoot });
  const agyMsg = (r: { stdout: string }): string =>
    String((JSON.parse(r.stdout) as { injectSteps: Array<Record<string, unknown>> }).injectSteps[0].systemMessage);
  const hugeRows = Array.from(
    { length: 260 },
    (_, i) => `| \`profile-${i}\` | \`agents/profiles/profile-${String(i).padStart(4, '0')}-${'a'.repeat(40)}.md\` | 12,345 | 200,000 | 187,655 |`,
  ).join('\n');
  fs.writeFileSync(
    path.join(hugeRoot, 'docs', 'engineering', 'context-profiles.md'),
    `# Context profiles\n\n| Profile | Path | Read-in-full | Budget | Room |\n| --- | --- | ---: | ---: | ---: |\n${hugeRows}\n`,
  );
  const hugeRes = runSessionContext(topLevel('root-huge-1'));
  assert.equal(hugeRes.exitCode, 0);
  const hugeMsg = agyMsg(hugeRes);
  assert.ok(hugeMsg.length < 15000, `expected truncated output < 15000 chars, got ${hugeMsg.length}`);
  assert.match(hugeMsg.trimEnd(), /truncated\)?$/, 'cut output ends with the truncation marker');

  // Fail open on malformed stdin without leaking email or home path.
  const bad = runSessionContext(`{ bad ${PLANTED_EMAIL} ${PLANTED_MAC_HOME}`);
  assert.equal(bad.exitCode, 0);
  assert.equal(bad.stdout, '');
  assert.ok(bad.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!bad.stderr.includes(PLANTED_EMAIL));
  assert.ok(!bad.stderr.includes(PLANTED_MAC_HOME));
});

test('REQ-HRN-290 session-context --via agy stays compact and untruncated with 40 failing features and a 20,000-char progress Entry 0', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-order-');
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  const failing = Array.from({ length: 40 }, (_, i) => {
    const n = String(i + 1).padStart(3, '0');
    return { id: `F-ORD-${n}`, title: `Ordered feature ${n}`, status: 'failing' };
  });
  fs.writeFileSync(
    path.join(root, 'docs', 'features.json'),
    JSON.stringify({ features: [{ id: 'F-ORD-PASS', title: 'Passing', status: 'passing' }, ...failing] }),
  );
  fs.writeFileSync(path.join(root, 'docs', 'progress.md'), `# Progress\n\n## 2026-12-13: huge\n\n${'x'.repeat(20000)}\n`);
  const res = runSessionContext(
    JSON.stringify({ hookEventName: 'SessionStart', conversationId: 'root-order-2', rootConversationId: 'root-order-2', cwd: root }),
  );
  assert.equal(res.exitCode, 0);
  const msg = String((JSON.parse(res.stdout) as { injectSteps: Array<Record<string, unknown>> }).injectSteps[0].systemMessage);
  assert.ok(msg.length < 4000, `expected compact output under 4000 chars, got ${msg.length}`);
  assert.equal(msg.includes('truncated'), false, 'pointer-only output must not truncate');
  assert.ok(msg.includes('docs/features.json') && /\b1 passing\b/.test(msg) && /\b40 failing\b/.test(msg) && msg.includes('ORD: 40'));
  assert.equal(msg.includes('F-ORD-001'), false, 'individual failing feature ID printed');
  assert.equal(msg.includes('F-ORD-PASS'), false, 'passing feature printed');
  assert.equal(msg.includes('x'.repeat(50)), false, 'raw progress body leaked');
  assert.ok(msg.includes('docs/progress.md') && msg.includes('docs/plans/'));
});

// ---------------------------------------------------------------- REQ-HRN-287 REQ-HRN-008 REQ-HRN-182 format-on-edit

test('REQ-HRN-287 REQ-HRN-008 REQ-HRN-182 format-on-edit --via agy appends diagnostics via overwriteResult preserving result without retired parity reminder', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-fmt-');
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  const decisionsPath = path.join(root, 'docs', 'decisions.md');
  const principlesPath = path.join(root, 'docs', 'design-principles.md');
  fs.writeFileSync(decisionsPath, '# Decisions\n');
  fs.writeFileSync(principlesPath, '# Principles\n');

  const rDec = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't1', name: 'edit_file', args: { Path: decisionsPath, Target: 'a', Replacement: 'b' } },
      result: 'Edited docs/decisions.md successfully',
    }),
    {},
    { runMarkdownLint: () => [] },
  );
  assert.equal(rDec.exitCode, 0);
  assert.equal(rDec.stdout, '');
  assert.equal(rDec.stderr, '');
  assert.equal(rDec.stdout.includes('docs/design-principles.md'), false);
  assert.equal(rDec.stdout.includes('REQ-HRN-028'), false);

  const rDecDirty = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't1b', name: 'edit_file', args: { Path: decisionsPath, Target: 'a', Replacement: 'b' } },
      result: 'Edited docs/decisions.md successfully',
    }),
    {},
    { runMarkdownLint: () => ['MD013 line-length at docs/decisions.md:1'] },
  );
  assert.equal(rDecDirty.exitCode, 0);
  const pDec = JSON.parse(rDecDirty.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pDec), ['overwriteResult']);
  const decText = String(pDec.overwriteResult);
  assert.ok(decText.startsWith('Edited docs/decisions.md successfully'));
  assert.ok(decText.includes('MD013'));
  assert.equal(decText.includes('docs/design-principles.md'), false);
  assert.equal(decText.includes('REQ-HRN-028'), false);

  const rPri = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't2', name: 'write_file', args: { Path: principlesPath, Content: '# Principles\n' } },
      result: 'Wrote file',
    }),
    {},
    { runMarkdownLint: () => [] },
  );
  assert.equal(rPri.exitCode, 0);
  assert.equal(rPri.stdout, '');
  assert.equal(rPri.stderr, '');
  assert.equal(rPri.stdout.includes('docs/decisions.md'), false);

  // Markdown edit invokes runMarkdownLint and surfaces findings in overwriteResult preserving result.
  const mdPath = path.join(root, 'docs', 'notes.md');
  fs.writeFileSync(mdPath, '# Notes\n');
  let mdLintCalledWith = '';
  const rMd = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't2b', name: 'write_file', args: { Path: mdPath, Content: '# Notes\n' } },
      result: 'Wrote docs/notes.md',
    }),
    {},
    {
      runMarkdownLint: (_repo, file) => {
        mdLintCalledWith = file;
        return ['MD001 heading increment at docs/notes.md:2'];
      },
    },
  );
  assert.equal(rMd.exitCode, 0);
  assert.equal(mdLintCalledWith, mdPath);
  const pMd = JSON.parse(rMd.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pMd), ['overwriteResult']);
  assert.ok(String(pMd.overwriteResult).startsWith('Wrote docs/notes.md'));
  assert.ok(String(pMd.overwriteResult).includes('MD001 heading increment'));

  // Real Biome formatting (defaultRunBiome, unmocked) reformats an unformatted .ts file on disk.
  const unformattedPath = path.join(root, 'src', 'unformatted.ts');
  fs.mkdirSync(path.dirname(unformattedPath), { recursive: true });
  fs.writeFileSync(unformattedPath, 'export const   y=42\n');
  const rRealFmt = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't2c', name: 'write_file', args: { Path: unformattedPath, Content: 'export const   y=42\n' } },
      result: 'Wrote unformatted.ts',
    }),
  );
  assert.equal(rRealFmt.exitCode, 0);
  assert.equal(fs.readFileSync(unformattedPath, 'utf8'), 'export const y = 42;\n');

  // Code file with diagnostics appends them via overwriteResult preserving original result.
  const tsPath = path.join(root, 'src', 'a.ts');
  fs.mkdirSync(path.dirname(tsPath), { recursive: true });
  fs.writeFileSync(tsPath, 'export const x = 1;\n');
  const rDiag = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't3', name: 'write_file', args: { Path: tsPath, Content: 'export const x = 1;\n' } },
      result: 'Original tool result',
    }),
    {},
    { runBiome: () => ['lint/suspicious/noExplicitAny at src/a.ts:1'] },
  );
  assert.equal(rDiag.exitCode, 0);
  const pDiag = JSON.parse(rDiag.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pDiag), ['overwriteResult']);
  assert.ok(String(pDiag.overwriteResult).includes('Original tool result'));
  assert.ok(String(pDiag.overwriteResult).includes('lint/suspicious/noExplicitAny'));

  // Clean code file with no diagnostics emits empty stdout.
  const rClean = runFormatOnEdit(
    JSON.stringify({
      hookEventName: 'PostToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't4', name: 'write_file', args: { Path: tsPath, Content: 'export const x = 1;\n' } },
      result: 'Original tool result',
    }),
    {},
    { runBiome: () => [] },
  );
  assert.equal(rClean.exitCode, 0);
  assert.equal(rClean.stdout, '');

  // Fail open on malformed stdin.
  const rBad = runFormatOnEdit(`{ broken ${PLANTED_EMAIL}`);
  assert.equal(rBad.exitCode, 0);
  assert.equal(rBad.stdout, '');
  assert.ok(rBad.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!rBad.stderr.includes(PLANTED_EMAIL));
});

// ---------------------------------------------------------------- REQ-HRN-287 REQ-HRN-012 test-first

test('REQ-HRN-287 REQ-HRN-012 test-first --via agy defaults to observe when gate-modes.json is absent, allows in observe, denies in enforce, and fails open on error', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-tf-');

  // Absent agents/gate-modes.json -> observe mode -> allows write and writes log entry.
  const observeRes = runTestFirst(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't1', name: 'write_file', args: { Path: path.join(root, 'tools/demo/src/app.ts'), Content: 'export const a = 1;\n' } },
    }),
  );
  assert.equal(observeRes.exitCode, 0);
  assert.equal(observeRes.stdout, '');

  const gitDir = path.resolve(root, git(root, ['rev-parse', '--git-dir'], true).trim());
  const logPath = path.join(gitDir, 'viewsesh', 'test-first.jsonl');
  assert.ok(fs.existsSync(logPath), 'expected observe log entry');
  const entry = JSON.parse(fs.readFileSync(logPath, 'utf8').trim()) as Record<string, unknown>;
  assert.equal(entry.mode, 'observe');
  assert.equal(entry.path, 'tools/demo/src/app.ts');

  // Set up origin/main with enforce mode in agents/gate-modes.json.
  fs.mkdirSync(path.join(root, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(root, 'agents', 'gate-modes.json'), JSON.stringify({ 'test-first': 'enforce' }));
  git(root, ['add', 'agents/gate-modes.json']);
  git(root, ['commit', '-m', 'chore: enforce test-first']);
  git(root, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  git(root, ['checkout', '-b', 'feature/demo']);

  // No requirement test yet -> enforce denies with exit-0 protojson.
  const enforceDeny = runTestFirst(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't2', name: 'write_file', args: { Path: path.join(root, 'tools/demo/src/app.ts'), Content: 'export const a = 1;\n' } },
    }),
  );
  assert.equal(enforceDeny.exitCode, 0);
  const pDeny = JSON.parse(enforceDeny.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pDeny).sort(), ['decision', 'reason']);
  assert.equal(pDeny.decision, 'deny');

  // Add an unstaged REQ-named test in tools/demo/test/ -> enforce now allows.
  fs.mkdirSync(path.join(root, 'tools', 'demo', 'test'), { recursive: true });
  fs.writeFileSync(path.join(root, 'tools', 'demo', 'test', 'app.test.ts'), "test('REQ-HRN-287 works', () => {});\n");
  const enforceAllow = runTestFirst(
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      toolCall: { id: 't3', name: 'write_file', args: { Path: path.join(root, 'tools/demo/src/app.ts'), Content: 'export const a = 1;\n' } },
    }),
  );
  assert.equal(enforceAllow.exitCode, 0);
  assert.equal(enforceAllow.stdout, '');

  // Malformed stdin -> fails open (REQ-HRN-012).
  const bad = runTestFirst(`{ not json ${PLANTED_EMAIL}`);
  assert.equal(bad.exitCode, 0);
  assert.equal(bad.stdout, '');
  assert.ok(bad.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!bad.stderr.includes(PLANTED_EMAIL));
});

// ---------------------------------------------------------------- REQ-SEC-164 REQ-HRN-274 credential-guard write_file & edit_file

test('REQ-SEC-164 REQ-HRN-274 credential-guard --via agy denies write_file and edit_file on credential and parent-symlinked credential paths while allowing benign writes', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-write-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  fs.mkdirSync(realHome, { recursive: true });
  const linkHome = path.join(top, 'alias-home');
  fs.symlinkSync(realHome, linkHome, process.platform === 'win32' ? 'junction' : 'dir');

  const env = { HOME: realHome, USERPROFILE: realHome };
  const payload = (name: string, args: Record<string, unknown>): string =>
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: top,
      toolCall: { id: 'tc-1', name, args },
    });

  const deniedCases: Array<[string, string, Record<string, unknown>]> = [
    ['write_file .env', 'write_file', { Path: path.join(top, '.env'), Content: 'SECRET=1\n' }],
    ['write_file ~/.aws/credentials', 'write_file', { Path: `${PLANTED_MAC_HOME}/.aws/credentials`, Content: '[default]\n' }],
    ['write_file parent-symlink ~/.npmrc', 'write_file', { Path: path.join(linkHome, '.npmrc'), Content: '//reg/:_authToken=x\n' }],
    ['write_file ancestor-symlink ~/.ssh/new_key', 'write_file', { Path: path.join(linkHome, '.ssh', 'new_key'), Content: 'key\n' }],
    ['edit_file Credentials.json', 'edit_file', { Path: path.join(top, 'sub', 'Credentials.json'), Target: 'a', Replacement: 'b' }],
    ['edit_file ~/.netrc', 'edit_file', { Path: '~/.netrc', Edits: [{ Target: 'a', Replacement: 'b' }] }],
    ['edit_file parent-symlink ~/.npmrc', 'edit_file', { Path: path.join(linkHome, '.npmrc'), Target: 'a', Replacement: 'b' }],
  ];

  for (const [label, toolName, args] of deniedCases) {
    const res = runMainCapture(credentialGuardMain, ['--via', 'agy'], payload(toolName, args), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny JSON on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: reason must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: reason must not leak resolved home`);
    assert.equal(reason.includes(PLANTED_MAC_HOME), false, `${label}: reason must not leak planted home`);
  }

  for (const toolName of ['write_file', 'edit_file'] as const) {
    const res = runMainCapture(credentialGuardMain, ['--via', 'agy'], payload(toolName, {}), env);
    assert.equal(res.exitCode, 0, `${toolName} missing Path: expected exit 0`);
    assert.ok(res.stdout.length > 0, `${toolName} missing Path: expected fail-closed deny JSON`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.equal(parsed.decision, 'deny');
    assert.match(String(parsed.reason), /internal error/i);
    assert.match(String(parsed.reason), /npm run check/);
  }

  for (const [label, toolName, args] of [
    ['benign write_file', 'write_file', { Path: path.join(top, 'docs', 'note.md'), Content: '# Note\n' }],
    ['benign edit_file', 'edit_file', { Path: path.join(linkHome, 'notes.md'), Target: 'a', Replacement: 'b' }],
  ] as const) {
    const res = runMainCapture(credentialGuardMain, ['--via', 'agy'], payload(toolName, args), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
  }
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-274 credential-guard spawned CLI entry point enforces denies, symlink protection, fail-closed errors, and benign allows over real stdin/stdout/stderr', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-cli-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const linkHome = path.join(work, 'link-home');
  const linkSub = path.join(work, 'link-sub');
  fs.symlinkSync(realHome, linkHome, dirLinkType);
  fs.symlinkSync(realSub, linkSub, dirLinkType);

  const createFileSymlinkOrSkip = (ctx: TestContext, target: string, linkPath: string): boolean => {
    try {
      fs.symlinkSync(target, linkPath, 'file');
      return true;
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return false;
      }
      throw err;
    }
  };

  const spawnGuard = (input: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/credential-guard.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input,
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: realHome,
        USERPROFILE: realHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const payload = (name: string, args: Record<string, unknown>): string =>
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: work,
      toolCall: { id: 'tc-1', name, args },
    });

  const assertCliDenied = (res: ReturnType<typeof spawnGuard>, label: string): string => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    assert.ok(typeof parsed.reason === 'string' && parsed.reason.length > 0, `${label}: expected non-empty reason`);
    return parsed.reason;
  };

  // a. read_file on ~/.npmrc
  const reasonA = assertCliDenied(spawnGuard(payload('read_file', { Path: path.join(realHome, '.npmrc') })), 'CLI read_file ~/.npmrc');
  assert.match(reasonA, /REQ-SEC-164/);
  assert.equal(reasonA.includes(realHome), false);

  // b. write_file on parent-symlinked non-existent ~/.npmrc
  const reasonB = assertCliDenied(
    spawnGuard(payload('write_file', { Path: path.join(linkHome, '.npmrc'), Content: 'synthetic\n' })),
    'CLI write_file parent-symlink ~/.npmrc',
  );
  assert.match(reasonB, /REQ-SEC-164/);
  assert.equal(reasonB.includes(realHome), false);
  assert.equal(reasonB.includes(top), false);

  // c. edit_file on relative dangling symlink behind symlinked parent dir
  await t.test('CLI edit_file relative dangling symlink behind symlinked parent', (ctx) => {
    if (!createFileSymlinkOrSkip(ctx, '../.npmrc', path.join(realSub, 'dang'))) return;
    const reasonC = assertCliDenied(
      spawnGuard(payload('edit_file', { Path: path.join(linkSub, 'dang'), Target: 'a', Replacement: 'b' })),
      'CLI edit_file relative dangling symlink behind symlinked parent',
    );
    assert.match(reasonC, /REQ-SEC-164/);
    assert.equal(reasonC.includes(realHome), false);
    assert.equal(reasonC.includes(top), false);
  });

  // d. write_file on symlink loop fails closed
  await t.test('CLI write_file symlink loop fails closed', (ctx) => {
    const loopA = path.join(work, 'loopA');
    const loopB = path.join(work, 'loopB');
    if (!createFileSymlinkOrSkip(ctx, loopB, loopA) || !createFileSymlinkOrSkip(ctx, loopA, loopB)) return;
    const reasonD = assertCliDenied(spawnGuard(payload('write_file', { Path: loopA, Content: 'synthetic\n' })), 'CLI write_file symlink loop');
    assert.match(reasonD, /REQ-HRN-274/);
    assert.match(reasonD, /symlink|loop|hop/i);
    assert.match(reasonD, /npm run check/);
    assert.equal(reasonD.includes(realHome), false);
    assert.equal(reasonD.includes(top), false);
  });

  // e. malformed stdin fails closed with sanitized reason
  const malformedRaw = `{ "email": "${PLANTED_EMAIL}", "home": "${PLANTED_MAC_HOME}/secret", bad`;
  const reasonE = assertCliDenied(spawnGuard(malformedRaw), 'CLI malformed stdin');
  assert.match(reasonE, /REQ-HRN-274/);
  assert.match(reasonE, /internal error/i);
  assert.match(reasonE, /npm run check/);
  assert.equal(reasonE.includes(PLANTED_EMAIL), false);
  assert.equal(reasonE.includes(PLANTED_MAC_HOME), false);
  assert.equal(reasonE.includes('"email"'), false);

  // f. benign write_file allows with exit 0 and empty stdout/stderr
  const benignRes = spawnGuard(payload('write_file', { Path: path.join(work, 'docs', 'notes.md'), Content: '# Note\n' }));
  assert.equal(benignRes.status, 0, 'CLI benign write_file: expected exit 0');
  assert.equal(benignRes.stdout, '', 'CLI benign write_file: expected empty stdout');
  assert.equal(benignRes.stderr, '', 'CLI benign write_file: expected empty stderr');
});

test('hook symlink and permission tests use tracked t.skip instead of silent win32 or EPERM ignores', () => {
  const testDir = import.meta.dirname;
  const auditedFiles = [
    'test-first.test.ts',
    'test-first-symlink-hardening.test.ts',
    'test-first-shell-hardening.test.ts',
    'credential-guard.test.ts',
    'agy-hooks.test.ts',
    'agy-hooks-symlink-hardening.test.ts',
    'agy-hooks-shell-hardening.test.ts',
    'codex.test.ts',
    'codex-symlink-hardening.test.ts',
    'codex-shell-hardening.test.ts',
  ];
  const rawWin32GuardRe = /\bif\s*\(\s*process\.platform\s*!==\s*['"]win32['"]\s*\)/;
  const tryFileSymlinkReturnFalseRe = /\b(?:const|function)\s+tryFileSymlink\b[\s\S]{0,400}\breturn\s+false\b/g;
  const silentEpermContinueRe = /\bcatch\s*\([^)]*\)\s*\{[^}]*EPERM[^}]*\}[\s\S]{0,120}\bif\s*\(\s*!created\s*\)\s*continue\b/g;

  const violations: string[] = [];
  for (const file of auditedFiles) {
    const src = fs.readFileSync(path.join(testDir, file), 'utf8');
    if (rawWin32GuardRe.test(src)) {
      violations.push(`${file}: raw win32 platform guard skips assertions without tracked t.skip()/ctx.skip()`);
    }
    for (const m of src.matchAll(tryFileSymlinkReturnFalseRe)) {
      if (!/\.skip\s*\(/.test(m[0])) {
        violations.push(`${file}: tryFileSymlink returns false on EPERM without tracked t.skip()/ctx.skip()`);
      }
    }
    for (const m of src.matchAll(silentEpermContinueRe)) {
      if (!/\.skip\s*\(/.test(m[0])) {
        violations.push(`${file}: EPERM catch skips symlink assertion via continue without tracked t.skip()/ctx.skip()`);
      }
    }
  }

  assert.deepEqual(violations, [], `Silent OS or EPERM skips violate REQ-BLD-080:\n${violations.join('\n')}`);
});
