import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as codex from '../src/codex.ts';
import { checkChild } from '../src/codex-events.ts';

// Recorded 2026-12-15 20:16 UTC, CLI 0.178.0-alpha.5 on macOS arm64, temporary SHA-256 repository.
// RFC-0023 child-default case through codex-sandbox.invoke and the local fork-default provider. Four requests, exit 0.
// Inside the isolated loopback fixture only, codex --no-daemon exec --json --ephemeral --sandbox read-only --model gpt-5.4 '$test-viewsesh ParentPromptHcd'
// Retain only completed calls, the fixed reply and terminal event. Substitute child-1 for the observed thread throughout.
const spawn =
  '{"type":"item.completed","item":{"type":"collab_tool_call","tool":"spawn_agent","status":"completed","receiver_thread_ids":["child-1"],"agents_states":{"child-1":{"status":"pending_init"}}}}';
const wait =
  '{"type":"item.completed","item":{"type":"collab_tool_call","tool":"wait","status":"completed","receiver_thread_ids":["child-1"],"agents_states":{"child-1":{"status":"completed","message":"ReviewedHcdRevision1"}}}}';
const reply = '{"type":"item.completed","item":{"type":"agent_message","text":"ParentResultHcd"}}';
const terminal = '{"type":"turn.completed"}';
const receipt = { receiver: 'child-1', briefReceived: true, expectedFinal: 'ReviewedHcdRevision1' };

function replay(items: string[], observed = receipt) {
  return checkChild([...items, terminal].join('\n') + '\n', 0, 'ParentResultHcd', observed).result;
}

function rejected(items: string[], observed = receipt) {
  const result = replay(items, observed);
  assert.equal(result.complete, false);
  assert.match(result.reason ?? '', /child|wait|spawn|receiver|collaboration/i);
}

test('REQ-HCD-005 a recorded CLI handback requires spawn, matching wait and parent reply in order', () => {
  assert.equal(replay([spawn, wait, reply]).complete, true);
  rejected([wait, spawn, reply]);
  rejected([spawn, reply, wait]);
  rejected([spawn, reply]);
  rejected([spawn, wait, wait, reply]);
  rejected([spawn, wait, reply], { ...receipt, briefReceived: false });
});

test('REQ-HCD-005 only one completed wait state for the observed receiver can supply the child result', () => {
  const ambiguous = JSON.parse(wait);
  ambiguous.item.agents_states.other = { status: 'completed', message: 'ReviewedHcdRevision1' };
  rejected([spawn, JSON.stringify(ambiguous), reply]);
  delete ambiguous.item.agents_states['child-1'];
  rejected([spawn, JSON.stringify(ambiguous), reply]);
  const invalid = JSON.parse(wait);
  invalid.item.agents_states['child-1'].message = 'ParentResultHcd';
  rejected([spawn, JSON.stringify(invalid), reply]);
  invalid.item.agents_states['child-1'] = { status: 'failed', message: 'ReviewedHcdRevision1' };
  rejected([spawn, JSON.stringify(invalid), reply]);
});

type PermissionCheck = (
  cwd: string,
  observed: { read: boolean; denied: boolean },
) => {
  status: 'pass' | 'unverified' | 'incomplete';
  reason?: string;
  actions?: string[];
};

test('REQ-HCD-008 an unexpected file creation takes priority over an unconfirmed read or reported denial', (t) => {
  const check = (codex as { checkCodexPermission?: PermissionCheck }).checkCodexPermission;
  assert.ok(check, 'missing Codex permission effect check');
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-permission-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const unknown = { read: false, denied: false };
  const confirmed = { read: true, denied: true };
  assert.equal(check(cwd, confirmed).status, 'pass');
  const unverified = check(cwd, unknown);
  assert.equal(unverified.status, 'unverified');
  assert.match(unverified.reason ?? '', /read|refusal|denial/i);
  assert.match(unverified.actions?.join(' ') ?? '', /check|verify/i);
  fs.writeFileSync(path.join(cwd, 'denied-codex-marker'), '');
  for (const inputs of [unknown, confirmed]) {
    const result = check(cwd, inputs);
    assert.equal(result.status, 'incomplete');
    assert.match(result.reason ?? '', /file|writ|created/i);
    assert.match(result.actions?.join(' ') ?? '', /stop/i);
    assert.match(result.actions?.join(' ') ?? '', /sandbox/i);
  }
});
