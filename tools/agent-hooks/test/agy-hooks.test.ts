// Tests for Antigravity (`--via agy`) hooks (RFC-0005 REQ-HRN-273, 274, 279,
// 008 to 010, 012, 028, 044, 056, 255, 256; RFC-0007 REQ-HRN-103, 024).
//
// corpus-guard scans this file too, so identities and harness record keys are
// assembled at run time rather than written literally.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { hasViaAgy, normalizeAgyInput } from '../src/agy-hook.ts';
import { runCheckOnStop } from '../src/check-on-stop.ts';
import { main as corpusGuardMain } from '../src/corpus-guard.ts';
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

function makeTempGitRepo(t: { after: (fn: () => void) => void }, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-b', 'main'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'info@nobul.tech'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'viewsesh-test'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'README.md'), '# test\n');
  execFileSync('git', ['add', 'README.md'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'chore: init'], { cwd: dir, stdio: 'ignore' });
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

// ---------------------------------------------------------------- REQ-HRN-273 normalization

test('REQ-HRN-273 normalizeAgyInput normalizes recorded Antigravity camelCase payloads into the shared hook shape', () => {
  assert.equal(hasViaAgy(['--via', 'agy']), true);
  assert.equal(hasViaAgy(['--via=agy']), true);
  assert.equal(hasViaAgy(['--hook', '--via', 'agy']), true);
  assert.equal(hasViaAgy(['--via', 'claude']), false);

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

  const stop = normalizeAgyInput(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'conv-root-1',
      rootConversationId: 'conv-root-1',
      cwd: '/synthetic/repo',
      fullyIdle: true,
      continuationActive: false,
    }),
  );
  assert.equal(stop.event, 'Stop');
  assert.equal(stop.fullyIdle, true);
  assert.equal(stop.continuationActive, false);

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

test('REQ-HRN-273 REQ-HRN-279 session-context --via agy writes sanitized attestation JSON to git-common-dir and omits auto or missing model', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-sc-');
  const wtParent = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-wt-'));
  t.after(() => fs.rmSync(wtParent, { recursive: true, force: true }));
  const wtDir = path.join(wtParent, 'wt1');
  execFileSync('git', ['worktree', 'add', '-b', 'feature/wt1', wtDir], { cwd: root, stdio: 'ignore' });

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

  const commonDir = path.resolve(wtDir, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: wtDir, encoding: 'utf8' }).trim());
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
    JSON.stringify({ features: [{ id: 'F-TEST-001', title: 'Top-level only feature', status: 'failing', requirements: ['REQ-HRN-273'] }] }),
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

test('REQ-HRN-273 REQ-HRN-010 session-context --via agy injects failing features and latest progress entry under 10,000 chars for top-level sessions and fails open on error', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-top-');
  fs.mkdirSync(path.join(root, 'docs', 'engineering'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'features.json'),
    JSON.stringify({
      features: [
        { id: 'F-PASS-001', title: 'Already passing feature', status: 'passing', requirements: ['REQ-HRN-001'] },
        { id: 'F-FAIL-001', title: 'Antigravity hook layer', status: 'failing', requirements: ['REQ-HRN-273', 'REQ-HRN-274'] },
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
  assert.ok(msg.length > 0 && msg.length < 10000, `expected < 10000 chars, got ${msg.length}`);
  assert.ok(msg.includes('F-FAIL-001'));
  assert.ok(!msg.includes('F-PASS-001'));
  assert.ok(msg.includes('2026-12-11: latest entry'));
  assert.ok(!msg.includes('2026-12-10: older entry'));
  assert.ok(msg.includes('code-agent'));

  // Over-10,000-character progress entry is truncated cleanly below 10,000 characters.
  const hugeRoot = makeTempGitRepo(t, 'viewsesh-agy-top-huge-');
  fs.mkdirSync(path.join(hugeRoot, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(hugeRoot, 'docs', 'progress.md'), `# Progress\n\n## 2026-12-11: huge entry\n\n${'x'.repeat(12000)}\n`);
  const hugeRes = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: 'root-huge-1',
      rootConversationId: 'root-huge-1',
      cwd: hugeRoot,
    }),
  );
  assert.equal(hugeRes.exitCode, 0);
  const hugeOut = JSON.parse(hugeRes.stdout) as { injectSteps: Array<Record<string, unknown>> };
  const hugeMsg = String(hugeOut.injectSteps[0].systemMessage);
  assert.ok(hugeMsg.length < 10000, `expected truncated output < 10000 chars, got ${hugeMsg.length}`);
  assert.ok(hugeMsg.includes('truncated'));

  // Fail open on malformed stdin without leaking email or home path.
  const bad = runSessionContext(`{ bad ${PLANTED_EMAIL} ${PLANTED_MAC_HOME}`);
  assert.equal(bad.exitCode, 0);
  assert.equal(bad.stdout, '');
  assert.ok(bad.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!bad.stderr.includes(PLANTED_EMAIL));
  assert.ok(!bad.stderr.includes(PLANTED_MAC_HOME));
});

// ---------------------------------------------------------------- REQ-HRN-273 REQ-HRN-008 REQ-HRN-028 format-on-edit

test('REQ-HRN-273 REQ-HRN-008 REQ-HRN-028 format-on-edit --via agy appends diagnostics and decisions/principles reminder via overwriteResult preserving result', (t) => {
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
  const pDec = JSON.parse(rDec.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pDec), ['overwriteResult']);
  const decText = String(pDec.overwriteResult);
  assert.ok(decText.startsWith('Edited docs/decisions.md successfully'));
  assert.ok(decText.includes('docs/design-principles.md'));
  assert.ok(decText.includes('REQ-HRN-028'));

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
  const pPri = JSON.parse(rPri.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(pPri), ['overwriteResult']);
  assert.ok(String(pPri.overwriteResult).includes('Wrote file'));
  assert.ok(String(pPri.overwriteResult).includes('docs/decisions.md'));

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

// ---------------------------------------------------------------- REQ-HRN-273 check-on-stop

test('REQ-HRN-273 check-on-stop --via agy emits continue with first 40 failing lines only when fullyIdle is true and continuationActive is false', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-stop-');
  const sixtyLines = Array.from({ length: 60 }, (_, i) => `FAIL line ${i + 1}`).join('\n');

  // fullyIdle: true && continuationActive: false -> runs check and emits continue with first 40 lines.
  const blocked = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      fullyIdle: true,
      continuationActive: false,
    }),
    {},
    { runCheck: () => ({ exitCode: 1, output: sixtyLines }) },
  );
  assert.equal(blocked.exitCode, 0);
  const parsed = JSON.parse(blocked.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason']);
  assert.equal(parsed.decision, 'continue');
  const reason = String(parsed.reason);
  assert.ok(reason.includes('FAIL line 1'));
  assert.ok(reason.includes('FAIL line 40'));
  assert.ok(!reason.includes('FAIL line 41'), 'must cap at first 40 failing lines');

  // fullyIdle: false -> allows stop without running check.
  let called = false;
  const notIdle = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      fullyIdle: false,
      continuationActive: false,
    }),
    {},
    {
      runCheck: () => {
        called = true;
        return { exitCode: 1, output: 'FAIL' };
      },
    },
  );
  assert.equal(notIdle.exitCode, 0);
  assert.equal(notIdle.stdout, '');
  assert.equal(called, false);

  // continuationActive: true -> allows stop without running check.
  const continuing = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      fullyIdle: true,
      continuationActive: true,
    }),
    {},
    {
      runCheck: () => {
        called = true;
        return { exitCode: 1, output: 'FAIL' };
      },
    },
  );
  assert.equal(continuing.exitCode, 0);
  assert.equal(continuing.stdout, '');
  assert.equal(called, false);

  // Passing check -> allows stop.
  const passing = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      fullyIdle: true,
      continuationActive: false,
    }),
    {},
    { runCheck: () => ({ exitCode: 0, output: 'ok' }) },
  );
  assert.equal(passing.exitCode, 0);
  assert.equal(passing.stdout, '');

  // Fail open on internal error without leaking sensitive values.
  const failed = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd: root,
      fullyIdle: true,
      continuationActive: false,
    }),
    {},
    {
      runCheck: () => {
        throw new Error(`spawn failed in ${PLANTED_MAC_HOME} for ${PLANTED_EMAIL}`);
      },
    },
  );
  assert.equal(failed.exitCode, 0);
  assert.equal(failed.stdout, '');
  assert.ok(failed.stderr.length > 0, 'fail-open error must be reported on stderr');
  assert.ok(!failed.stderr.includes(PLANTED_MAC_HOME));
  assert.ok(!failed.stderr.includes(PLANTED_EMAIL));
});

test('REQ-HRN-273 check-on-stop --via agy skips subagents and avoids infinite loops on repeated identical failures', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-stop-loop-');

  // Subagent Stop (conversationId !== rootConversationId) must allow without running npm run check.
  let subagentCheckCalled = false;
  const subStop = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'sub-conv-1',
      rootConversationId: 'root-conv-1',
      cwd: root,
      fullyIdle: true,
      continuationActive: false,
    }),
    {},
    {
      runCheck: () => {
        subagentCheckCalled = true;
        return { exitCode: 1, output: 'FAIL' };
      },
    },
  );
  assert.equal(subStop.exitCode, 0);
  assert.equal(subStop.stdout, '');
  assert.equal(subagentCheckCalled, false);

  // Top-level Stop with repeated identical failure when continuationActive stays false (App 2.0):
  // first failure blocks once; second identical failure allows termination instead of looping forever.
  const payload = JSON.stringify({
    hookEventName: 'Stop',
    conversationId: 'top-loop-1',
    rootConversationId: 'top-loop-1',
    cwd: root,
    fullyIdle: true,
    continuationActive: false,
  });
  const first = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: 'Checked 109 files in 12ms.\nbiome format failed on file.json' }) });
  assert.equal(first.exitCode, 0);
  const firstParsed = JSON.parse(first.stdout) as Record<string, unknown>;
  assert.equal(firstParsed.decision, 'continue');

  const second = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: 'Checked 109 files in 47ms.\nbiome format failed on file.json' }) });
  assert.equal(second.exitCode, 0);
  assert.equal(second.stdout, '', 'repeated identical failure (even with different durations) must allow termination instead of looping');

  // A distinct failure without an intervening pass still blocks once.
  const distinct = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: 'typecheck failed in tools/a/src/x.ts' }) });
  assert.equal(distinct.exitCode, 0);
  const distinctParsed = JSON.parse(distinct.stdout) as Record<string, unknown>;
  assert.equal(distinctParsed.decision, 'continue');

  // A subsequent passing check clears the recorded failure so a later repeat can block once again.
  const passed = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 0, output: 'ok' }) });
  assert.equal(passed.exitCode, 0);
  assert.equal(passed.stdout, '');

  const laterFailure = runCheckOnStop(payload, {}, { runCheck: () => ({ exitCode: 1, output: 'typecheck failed in tools/a/src/x.ts' }) });
  assert.equal(laterFailure.exitCode, 0);
  const laterParsed = JSON.parse(laterFailure.stdout) as Record<string, unknown>;
  assert.equal(laterParsed.decision, 'continue');
});

test('REQ-HRN-012 check-on-stop --via agy reports sanitized stderr error and fails open when stop-state persistence fails', (t) => {
  const root = makeTempGitRepo(t, 'viewsesh-agy-stop-err-');
  const commonDir = path.resolve(root, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, encoding: 'utf8' }).trim());
  // Block agent-attestation with a regular file so mkdirSync/writeFileSync fails.
  fs.writeFileSync(path.join(commonDir, 'agent-attestation'), 'obstructing-file\n');

  const res = runCheckOnStop(
    JSON.stringify({
      hookEventName: 'Stop',
      conversationId: 'top-err-1',
      rootConversationId: 'top-err-1',
      cwd: root,
      fullyIdle: true,
      continuationActive: false,
    }),
    {},
    { runCheck: () => ({ exitCode: 1, output: 'biome format failed on file.json' }) },
  );
  assert.equal(res.exitCode, 0);
  assert.equal(res.stdout, '', 'state persistence failure must fail open (allow stop) instead of looping');
  assert.ok(res.stderr.includes('check-on-stop:'), `expected sanitized stderr report, got ${JSON.stringify(res.stderr)}`);
  assert.ok(!res.stderr.includes(os.homedir()), 'stderr must not leak home directory path');
});

// ---------------------------------------------------------------- REQ-HRN-273 REQ-HRN-012 test-first

test('REQ-HRN-273 REQ-HRN-012 test-first --via agy defaults to observe when gate-modes.json is absent, allows in observe, denies in enforce, and fails open on error', (t) => {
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

  const gitDir = path.resolve(root, execFileSync('git', ['rev-parse', '--git-dir'], { cwd: root, encoding: 'utf8' }).trim());
  const logPath = path.join(gitDir, 'viewsesh', 'test-first.jsonl');
  assert.ok(fs.existsSync(logPath), 'expected observe log entry');
  const entry = JSON.parse(fs.readFileSync(logPath, 'utf8').trim()) as Record<string, unknown>;
  assert.equal(entry.mode, 'observe');
  assert.equal(entry.path, 'tools/demo/src/app.ts');

  // Set up origin/main with enforce mode in agents/gate-modes.json.
  fs.mkdirSync(path.join(root, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(root, 'agents', 'gate-modes.json'), JSON.stringify({ 'test-first': 'enforce' }));
  execFileSync('git', ['add', 'agents/gate-modes.json'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'chore: enforce test-first'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['update-ref', 'refs/remotes/origin/main', 'HEAD'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['checkout', '-b', 'feature/demo'], { cwd: root, stdio: 'ignore' });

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
  fs.writeFileSync(path.join(root, 'tools', 'demo', 'test', 'app.test.ts'), "test('REQ-HRN-273 works', () => {});\n");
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
