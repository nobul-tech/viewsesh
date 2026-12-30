// Tests for the Antigravity (agy CLI and App 2.0) attestation adapter
// (RFC-0007 v1.4 REQ-HRN-103, REQ-HRN-019, REQ-HRN-024; D40ff-001, D40ff-008;
// research 40ff-1 section 6).
//
// All values are synthetic (example.com, fixture-user, deterministic UUIDs).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { formatAgyTrailers, isAntigravityEnv, readAgyFields, sessionFilePath } from '../src/attest/agy.ts';
import { runSessionContext } from '../src/session-context.ts';

const ROOT_UUID = '00000000-0000-4000-8000-000000000010';
const SUB_UUID = '00000000-0000-4000-8000-000000000020';
const GIT_COMMON = '/tmp/viewsesh-agy-test-common.git';
const OS = 'darwin-arm64';
const AT = '@';
const EXAMPLE_EMAIL = 'pat.doe' + AT + 'example.com';

function filesReader(map: Record<string, string>): (p: string) => string {
  return (p) => {
    if (Object.hasOwn(map, p)) return map[p];
    throw Object.assign(new Error(`ENOENT: no such file, open '${p}'`), { code: 'ENOENT' });
  };
}

function sessionJson(data: Record<string, unknown>): Record<string, string> {
  return { [path.join(GIT_COMMON, 'agent-attestation', `${ROOT_UUID}.json`)]: JSON.stringify(data) };
}

test('REQ-HRN-103 isAntigravityEnv detects ANTIGRAVITY_AGENT=1 and ignores absent or non-1 values', () => {
  assert.equal(isAntigravityEnv({ ANTIGRAVITY_AGENT: '1' }), true);
  assert.equal(isAntigravityEnv({}), false);
  assert.equal(isAntigravityEnv({ ANTIGRAVITY_AGENT: '0' }), false);
  assert.equal(isAntigravityEnv({ ANTIGRAVITY_AGENT: '' }), false);
  assert.equal(readAgyFields({ env: {}, gitCommonDir: GIT_COMMON, os: OS }), undefined);
  assert.deepEqual(formatAgyTrailers({ env: {}, gitCommonDir: GIT_COMMON, os: OS }), { ok: true, detected: false });
});

test('REQ-HRN-103 cli-<ver> maps to agy/<ver> and hub-<ver> maps to antigravity-app/<ver>', () => {
  const files = sessionJson({ modelName: 'gemini-4-neon' });
  const cli = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(files),
    os: OS,
  });
  assert.equal(cli.detected, true);
  assert.equal(cli.ok, true, JSON.stringify(cli));
  if (!cli.detected || !cli.ok) throw new Error('unreachable');
  assert.equal(cli.fields.harness, 'agy/1.5.28');
  assert.deepEqual(cli.trailers, [
    'Assisted-by: agy:gemini-4-neon',
    `Agent-Session: ${ROOT_UUID}`,
    `Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=${OS}; role=session`,
  ]);

  const app = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.39.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(files),
    os: OS,
  });
  assert.equal(app.detected, true);
  assert.equal(app.ok, true, JSON.stringify(app));
  if (!app.detected || !app.ok) throw new Error('unreachable');
  assert.equal(app.fields.harness, 'antigravity-app/2.39.0');
  assert.equal(app.trailers[0], 'Assisted-by: antigravity-app:gemini-4-neon');
  assert.match(app.trailers[2], /harness=antigravity-app\/2\.39\.0/);
});

test('REQ-HRN-103 top-level session sets role=session and Agent-Session=ANTIGRAVITY_CONVERSATION_ID', () => {
  assert.equal(sessionFilePath(GIT_COMMON, ROOT_UUID), path.join(GIT_COMMON, 'agent-attestation', `${ROOT_UUID}.json`));
  const r = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: ROOT_UUID, rootConversationId: ROOT_UUID, stepIndex: 1, tool: 'run_command' }),
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: 'gemini-4-carbon-low' })),
    os: OS,
  });
  assert.equal(r.detected, true);
  assert.equal(r.ok, true, JSON.stringify(r));
  if (!r.detected || !r.ok) throw new Error('unreachable');
  assert.equal(r.fields.role, 'session');
  assert.equal(r.fields.session, ROOT_UUID);
  assert.equal(r.fields.agent, undefined);
  assert.deepEqual(r.fields.self, []);
});

test('REQ-HRN-103 subagent sets role=subagent, agent=ANTIGRAVITY_CONVERSATION_ID and Agent-Session=rootConversationId; VIEWSESH_AGENT_AGENT overrides agent under self', () => {
  const subFiles = { [path.join(GIT_COMMON, 'agent-attestation', `${SUB_UUID}.json`)]: JSON.stringify({ modelName: 'gemini-4-neon' }) };
  const baseEnv = {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.39.0',
    ANTIGRAVITY_CONVERSATION_ID: SUB_UUID,
    ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: SUB_UUID, rootConversationId: ROOT_UUID, stepIndex: 3, tool: 'run_command' }),
  };
  const r = formatAgyTrailers({ env: baseEnv, gitCommonDir: GIT_COMMON, readFile: filesReader(subFiles), os: OS });
  assert.equal(r.detected, true);
  assert.equal(r.ok, true, JSON.stringify(r));
  if (!r.detected || !r.ok) throw new Error('unreachable');
  assert.equal(r.fields.role, 'subagent');
  assert.equal(r.fields.agent, SUB_UUID);
  assert.equal(r.fields.session, ROOT_UUID);
  assert.deepEqual(r.fields.self, []);
  assert.equal(r.trailers[1], `Agent-Session: ${ROOT_UUID}`);
  assert.match(r.trailers[2], new RegExp(`role=subagent; agent=${SUB_UUID}$`));

  const overridden = formatAgyTrailers({
    env: { ...baseEnv, VIEWSESH_AGENT_AGENT: '40ff-14-option-b-attest' },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(subFiles),
    os: OS,
  });
  assert.equal(overridden.detected, true);
  assert.equal(overridden.ok, true, JSON.stringify(overridden));
  if (!overridden.detected || !overridden.ok) throw new Error('unreachable');
  assert.equal(overridden.fields.agent, '40ff-14-option-b-attest');
  assert.deepEqual(overridden.fields.self, ['agent']);
  assert.match(overridden.trailers[2], /role=subagent; agent=40ff-14-option-b-attest; self=agent$/);
});

test('REQ-HRN-103 malformed or empty ANTIGRAVITY_SOURCE_METADATA falls back to role=session (accepting VIEWSESH_AGENT_ROLE under self) and SessionStart rootConversationId fallback works when metadata is absent', () => {
  const files = sessionJson({ modelName: 'gemini-4-neon' });
  for (const badMeta of ['', 'not-json', '{}', JSON.stringify({ conversationId: '', rootConversationId: ROOT_UUID })]) {
    const r = formatAgyTrailers({
      env: {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
        ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
        ANTIGRAVITY_SOURCE_METADATA: badMeta,
      },
      gitCommonDir: GIT_COMMON,
      readFile: filesReader(files),
      os: OS,
    });
    assert.equal(r.detected, true);
    assert.equal(r.ok, true, `${badMeta}: ${JSON.stringify(r)}`);
    if (!r.detected || !r.ok) throw new Error('unreachable');
    assert.equal(r.fields.role, 'session');
    assert.equal(r.fields.session, ROOT_UUID);
  }

  const selfRole = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      ANTIGRAVITY_SOURCE_METADATA: 'not-json',
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_AGENT: 'm-1',
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(files),
    os: OS,
  });
  assert.equal(selfRole.detected, true);
  assert.equal(selfRole.ok, true, JSON.stringify(selfRole));
  if (!selfRole.detected || !selfRole.ok) throw new Error('unreachable');
  assert.equal(selfRole.fields.role, 'subagent');
  assert.equal(selfRole.fields.agent, 'm-1');
  assert.deepEqual(selfRole.fields.self, ['role', 'agent']);

  // SessionStart session file carrying rootConversationId detects subagent when ANTIGRAVITY_SOURCE_METADATA is absent.
  const subSessionFiles = {
    [path.join(GIT_COMMON, 'agent-attestation', `${SUB_UUID}.json`)]: JSON.stringify({ modelName: 'gemini-4-neon', rootConversationId: ROOT_UUID }),
  };
  const fromSessionFile = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: SUB_UUID },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(subSessionFiles),
    os: OS,
  });
  assert.equal(fromSessionFile.detected, true);
  assert.equal(fromSessionFile.ok, true, JSON.stringify(fromSessionFile));
  if (!fromSessionFile.detected || !fromSessionFile.ok) throw new Error('unreachable');
  assert.equal(fromSessionFile.fields.role, 'subagent');
  assert.equal(fromSessionFile.fields.agent, SUB_UUID);
  assert.equal(fromSessionFile.fields.session, ROOT_UUID);
  assert.deepEqual(fromSessionFile.fields.self, []);
});

test('REQ-HRN-103 env is ci when CI is set and local otherwise, overridable via VIEWSESH_AGENT_ENV under self', () => {
  const files = sessionJson({ modelName: 'gemini-4-neon' });
  const base = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID };
  const local = readAgyFields({ env: base, gitCommonDir: GIT_COMMON, readFile: filesReader(files), os: OS });
  assert.equal(local?.env, 'local');
  assert.deepEqual(local?.self, []);

  const ci = readAgyFields({ env: { ...base, CI: 'true' }, gitCommonDir: GIT_COMMON, readFile: filesReader(files), os: OS });
  assert.equal(ci?.env, 'ci');
  assert.deepEqual(ci?.self, []);

  const cloud = readAgyFields({ env: { ...base, CI: 'true', VIEWSESH_AGENT_ENV: 'cloud' }, gitCommonDir: GIT_COMMON, readFile: filesReader(files), os: OS });
  assert.equal(cloud?.env, 'cloud');
  assert.deepEqual(cloud?.self, ['env']);
});

test('REQ-HRN-103 modelName keeps full slug in model, sets effort on trailing -low/-medium/-high/-xhigh/-max, and omits "auto"', () => {
  const base = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID };
  for (const effort of ['low', 'medium', 'high', 'xhigh', 'max']) {
    const slug = `gemini-4-carbon-${effort}`;
    const r = formatAgyTrailers({ env: base, gitCommonDir: GIT_COMMON, readFile: filesReader(sessionJson({ modelName: slug })), os: OS });
    assert.equal(r.detected, true);
    assert.equal(r.ok, true, `${slug}: ${JSON.stringify(r)}`);
    if (!r.detected || !r.ok) throw new Error('unreachable');
    assert.equal(r.fields.model, slug);
    assert.equal(r.fields.effort, effort);
    assert.equal(r.trailers[0], `Assisted-by: agy:${slug}`);
    assert.match(r.trailers[2], new RegExp(`model=${slug}; effort=${effort};`));
  }

  const auto = readAgyFields({ env: base, gitCommonDir: GIT_COMMON, readFile: filesReader(sessionJson({ modelName: 'auto' })), os: OS });
  assert.equal(auto?.model, undefined);
  assert.equal(auto?.effort, undefined);

  const autoWithSelf = readAgyFields({
    env: { ...base, VIEWSESH_AGENT_MODEL: 'gemini-4-neon', VIEWSESH_AGENT_EFFORT: 'high', VIEWSESH_AGENT_MODE: 'auto' },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: 'auto' })),
    os: OS,
  });
  assert.equal(autoWithSelf?.model, 'gemini-4-neon');
  assert.equal(autoWithSelf?.effort, 'high');
  assert.equal(autoWithSelf?.mode, 'auto');
  assert.deepEqual(autoWithSelf?.self, ['model', 'effort', 'mode']);
});

test('REQ-HRN-103 missing/unrecognized ANTIGRAVITY_LS_VERSION, missing ANTIGRAVITY_CONVERSATION_ID, or unreadable session file omits only unavailable keys and marks VIEWSESH_AGENT_* fallbacks under self', () => {
  const missingAll = readAgyFields({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'unknown-9.0' },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({}),
    os: OS,
  });
  assert.ok(missingAll !== undefined);
  assert.equal(missingAll.harness, undefined);
  assert.equal(missingAll.model, undefined);
  assert.equal(missingAll.session, undefined);
  assert.deepEqual(missingAll.self, []);

  const declared = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'unknown-9.0',
      VIEWSESH_AGENT_HARNESS: 'agy/1.5.28',
      VIEWSESH_AGENT_MODEL: 'gemini-4-neon',
      VIEWSESH_AGENT_SESSION: ROOT_UUID,
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({}),
    os: OS,
  });
  assert.equal(declared.detected, true);
  assert.equal(declared.ok, true, JSON.stringify(declared));
  if (!declared.detected || !declared.ok) throw new Error('unreachable');
  assert.equal(declared.fields.harness, 'agy/1.5.28');
  assert.equal(declared.fields.model, 'gemini-4-neon');
  assert.equal(declared.fields.session, ROOT_UUID);
  assert.deepEqual(declared.fields.self, ['harness', 'model', 'session']);
  assert.match(declared.trailers[2], /self=harness,model,session$/);

  const corruptSession = readAgyFields({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({ [path.join(GIT_COMMON, 'agent-attestation', `${ROOT_UUID}.json`)]: 'not-json' }),
    os: OS,
  });
  assert.equal(corruptSession?.harness, 'agy/1.5.28');
  assert.equal(corruptSession?.session, ROOT_UUID);
  assert.equal(corruptSession?.model, undefined);
});

test('REQ-HRN-103 absent required fields (harness, model, Agent-Session) fail with actionable recovery steps', () => {
  const missingAll = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1' },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({}),
    os: OS,
  });
  assert.equal(missingAll.detected, true);
  assert.equal(missingAll.ok, false, JSON.stringify(missingAll));
  if (!missingAll.detected || missingAll.ok) throw new Error('unreachable');
  assert.deepEqual(missingAll.missing, ['harness', 'model', 'Agent-Session']);
  assert.match(missingAll.error, /harness/);
  assert.match(missingAll.error, /model/);
  assert.match(missingAll.error, /Agent-Session/);
  assert.match(missingAll.error, /VIEWSESH_AGENT_HARNESS/);
  assert.match(missingAll.error, /VIEWSESH_AGENT_MODEL/);
  assert.match(missingAll.error, /VIEWSESH_AGENT_SESSION/);
  assert.match(missingAll.error, /SessionStart/);
  assert.match(missingAll.error, /<conversationId>\.json/);

  const missingModelOnly = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({}),
    os: OS,
  });
  assert.equal(missingModelOnly.detected, true);
  assert.equal(missingModelOnly.ok, false);
  if (!missingModelOnly.detected || missingModelOnly.ok) throw new Error('unreachable');
  assert.deepEqual(missingModelOnly.missing, ['model']);
  assert.match(missingModelOnly.error, /VIEWSESH_AGENT_MODEL/);
});

test('REQ-HRN-103 REQ-HRN-024 excludes ANTIGRAVITY_APP_DATA_DIR and internal paths/IDs and never leaks paths or emails in trailers', () => {
  const secretPath = '/Users/fixture-user/.gemini/antigravity';
  const exePath = '/Users/fixture-user/.antigravity/bin/agentapi';
  const trajId = 'traj-internal-999';
  const projId = 'proj-internal-888';
  const r = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.39.0',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      ANTIGRAVITY_APP_DATA_DIR: secretPath,
      ANTIGRAVITY_TRAJECTORY_ID: trajId,
      ANTIGRAVITY_PROJECT_ID: projId,
      ANTIGRAVITY_AGENTAPI_EXE: exePath,
      VIEWSESH_AGENT_EFFORT: EXAMPLE_EMAIL,
      VIEWSESH_AGENT_MODE: secretPath,
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: 'gemini-4-neon' })),
    os: OS,
  });
  assert.equal(r.detected, true);
  assert.equal(r.ok, true, JSON.stringify(r));
  if (!r.detected || !r.ok) throw new Error('unreachable');
  const joined = r.trailers.join('\n');
  for (const forbidden of [secretPath, exePath, trajId, projId, EXAMPLE_EMAIL, 'fixture-user']) {
    assert.ok(!joined.includes(forbidden), `trailer must not contain ${forbidden}: ${joined}`);
  }

  // Hostile path-like conversationId is rejected so no path traversal or path leak occurs.
  const hostile = readAgyFields({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
      ANTIGRAVITY_CONVERSATION_ID: '../../../etc/passwd',
      VIEWSESH_AGENT_MODEL: 'C:\\Users\\fixture-user\\model',
      VIEWSESH_AGENT_HARNESS: '/usr/local/bin/agy',
    },
    gitCommonDir: GIT_COMMON,
    readFile: () => {
      throw new Error('must not read hostile conversationId path');
    },
    os: OS,
  });
  assert.equal(hostile?.session, undefined);
  assert.equal(hostile?.model, undefined);
  assert.equal(hostile?.harness, 'agy/1.5.28');
});

test('REQ-HRN-103 accepts VIEWSESH_AGENT_ROLE when ANTIGRAVITY_CONVERSATION_ID is unset despite metadata and constrains role/env to RFC-0007 enums', () => {
  const unsetConv = readAgyFields({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
      ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: SUB_UUID, rootConversationId: ROOT_UUID }),
      VIEWSESH_AGENT_ROLE: 'subagent',
      VIEWSESH_AGENT_AGENT: 'm-1',
      VIEWSESH_AGENT_SESSION: ROOT_UUID,
      VIEWSESH_AGENT_MODEL: 'gemini-4-neon',
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader({}),
    os: OS,
  });
  assert.equal(unsetConv?.role, 'subagent');
  assert.equal(unsetConv?.agent, 'm-1');
  assert.deepEqual(unsetConv?.self, ['model', 'role', 'agent', 'session']);

  const invalidEnums = readAgyFields({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.5.28',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      VIEWSESH_AGENT_ROLE: 'admin',
      VIEWSESH_AGENT_ENV: 'prod',
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: 'gemini-4-neon' })),
    os: OS,
  });
  assert.equal(invalidEnums?.role, 'session');
  assert.equal(invalidEnums?.env, 'local');
  assert.deepEqual(invalidEnums?.self, []);
});

test('REQ-HRN-103 readSessionFile accepts both "model" (written by session-context) and "modelName", including effort suffix, "auto" omission, and session-context handoff', (t) => {
  const base = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.28', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID };

  // Session file written with `"model"` key (matching session-context.ts).
  const fromModelKey = formatAgyTrailers({
    env: base,
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ conversationId: ROOT_UUID, rootConversationId: ROOT_UUID, model: 'gemini-4-carbon-high' })),
    os: OS,
  });
  assert.equal(fromModelKey.detected, true);
  assert.equal(fromModelKey.ok, true, JSON.stringify(fromModelKey));
  if (!fromModelKey.detected || !fromModelKey.ok) throw new Error('unreachable');
  assert.equal(fromModelKey.fields.model, 'gemini-4-carbon-high');
  assert.equal(fromModelKey.fields.effort, 'high');
  assert.deepEqual(fromModelKey.fields.self, []);
  assert.equal(fromModelKey.trailers[0], 'Assisted-by: agy:gemini-4-carbon-high');
  assert.match(fromModelKey.trailers[2], /model=gemini-4-carbon-high; effort=high;/);

  // `"model": "auto"` omits model and effort, falling back to VIEWSESH_AGENT_MODEL under self.
  const autoModel = readAgyFields({
    env: { ...base, VIEWSESH_AGENT_MODEL: 'gemini-4-neon' },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ conversationId: ROOT_UUID, model: 'auto' })),
    os: OS,
  });
  assert.equal(autoModel?.model, 'gemini-4-neon');
  assert.equal(autoModel?.effort, undefined);
  assert.deepEqual(autoModel?.self, ['model']);

  // Empty/whitespace `"modelName"` falls back to `"model"`.
  const fallbackModel = readAgyFields({
    env: base,
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: '   ', model: 'gemini-4-neon-medium' })),
    os: OS,
  });
  assert.equal(fallbackModel?.model, 'gemini-4-neon-medium');
  assert.equal(fallbackModel?.effort, 'medium');
  assert.deepEqual(fallbackModel?.self, []);

  // End-to-end compatibility: runSessionContext writes the session file and formatAgyTrailers reads it.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-session-handoff-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const init = spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: dir, env: cleanGitEnv(), encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);

  const hookRes = runSessionContext(
    JSON.stringify({
      hookEventName: 'SessionStart',
      conversationId: ROOT_UUID,
      rootConversationId: ROOT_UUID,
      modelName: 'gemini-4-neon-high',
      cwd: dir,
    }),
  );
  assert.equal(hookRes.exitCode, 0, hookRes.stderr);

  const commonDir = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: dir, env: cleanGitEnv(), encoding: 'utf8' });
  assert.equal(commonDir.status, 0, commonDir.stderr);
  const resolvedCommonDir = path.resolve(dir, commonDir.stdout.trim());

  const roundTrip = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.40.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: resolvedCommonDir,
    os: OS,
  });
  assert.equal(roundTrip.detected, true);
  assert.equal(roundTrip.ok, true, JSON.stringify(roundTrip));
  if (!roundTrip.detected || !roundTrip.ok) throw new Error('unreachable');
  assert.equal(roundTrip.fields.model, 'gemini-4-neon-high');
  assert.equal(roundTrip.fields.effort, 'high');
  assert.deepEqual(roundTrip.fields.self, []);
});

// Leak guard (issue #135, missions 65ce-19 and 65ce-26): before PR #99 the session-context handoff test above
// wrote `<ROOT_UUID>.json` into the real `.git/agent-attestation/` when a git hook ran the tests, because the
// inherited GIT_DIR pointed `git rev-parse --git-common-dir` at the hook repository.
// The child runs with this marker set, so the guard never runs inside its own child.
const LEAK_GUARD_CHILD_MARKER = 'VIEWSESH_AGY_LEAK_GUARD_CHILD';
const LEAK_GUARD_NAME = 'REQ-HRN-103 adapter tests run under a git hook environment write nothing into that repository common git directory';

// Local copy, so the guard checks the obligation rather than the production helper (REQ-BLD-098).
const envWithoutGit = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));

/** Every file under `dir`, as a forward-slash relative path mapped to the SHA-256 of its contents. */
function snapshotTree(dir: string): Map<string, string> {
  const files = (fs.readdirSync(dir, { recursive: true }) as string[]).filter((p) => fs.statSync(path.join(dir, p)).isFile());
  return new Map(
    files.map((p) => [
      p.split(path.sep).join('/'),
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(dir, p)))
        .digest('hex'),
    ]),
  );
}

/** Paths added to or changed in `after` since `before`, sorted. */
function treeChanges(before: Map<string, string>, after: Map<string, string>): string[] {
  return [...after]
    .filter(([p, h]) => before.get(p) !== h)
    .map(([p]) => p)
    .sort();
}

test('REQ-HRN-103 adapter tests run under a git hook environment write nothing into that repository common git directory', {
  skip: process.env[LEAK_GUARD_CHILD_MARKER] === '1' ? 'runs only in the parent test process' : false,
}, (t) => {
  assert.equal(t.name, LEAK_GUARD_NAME, 'the skip pattern below names this test');
  const sentinel = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-hook-repo-'));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-hook-home-'));
  t.after(() => {
    fs.rmSync(sentinel, { recursive: true, force: true, maxRetries: 5 });
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
  });
  const init = spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: sentinel, env: envWithoutGit(), encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const gitDir = path.join(sentinel, '.git');
  // The variables git exports to a hook (lefthook pre-commit and pre-push run the tests through npm run check),
  // with HOME and the git config locations outside the repository pointed at a temporary directory.
  const childEnv: NodeJS.ProcessEnv = {
    ...envWithoutGit(),
    GIT_DIR: gitDir,
    GIT_WORK_TREE: sentinel,
    GIT_INDEX_FILE: path.join(gitDir, 'index'),
    GIT_CONFIG_NOSYSTEM: '1',
    HOME: home,
    USERPROFILE: home,
    XDG_CONFIG_HOME: home,
    [LEAK_GUARD_CHILD_MARKER]: '1',
  };
  delete childEnv.NODE_TEST_CONTEXT;

  // The hook environment is in force: git resolves the sentinel's common git directory from any working directory.
  const probe = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: home, env: childEnv, encoding: 'utf8' });
  assert.equal(probe.status, 0, probe.stderr);
  assert.equal(fs.realpathSync.native(path.resolve(home, probe.stdout.trim())), fs.realpathSync.native(gitDir));

  // Must-fail proof: the snapshot sees a file written into the sentinel's agent-attestation directory.
  const before = snapshotTree(gitDir);
  const planted = path.join(gitDir, 'agent-attestation', `${ROOT_UUID}.json`);
  fs.mkdirSync(path.dirname(planted), { recursive: true });
  fs.writeFileSync(planted, '{}\n');
  assert.deepEqual(treeChanges(before, snapshotTree(gitDir)), [`agent-attestation/${ROOT_UUID}.json`]);
  fs.rmSync(path.dirname(planted), { recursive: true, force: true });
  assert.deepEqual(treeChanges(before, snapshotTree(gitDir)), []);

  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', `--test-skip-pattern=${LEAK_GUARD_NAME}`, import.meta.filename], {
    cwd: sentinel,
    env: childEnv,
    encoding: 'utf8',
    timeout: 120_000,
  });
  assert.equal(r.status, 0, `attest-agy tests failed under the hook environment:\n${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /^ok \d+ - REQ-HRN-103 readSessionFile accepts both/m, 'the session-context handoff test ran in the child');
  const changed = treeChanges(before, snapshotTree(gitDir));
  assert.deepEqual(changed, [], `attest-agy tests wrote into the hook repository common git directory: ${changed.join(', ')}`);
});

// ---- REQ-HRN-109 (RFC-0007 v1.10, #161, #431): formatAgyTrailers / agy-trailers hardening & descriptor-guarded <id>.json reads ----

const AGY_CLI = fileURLToPath(new URL('../src/attest/cli.ts', import.meta.url));

function agyIsolatedEnv(homeDir: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env = cleanGitEnv();
  for (const key of Object.keys(env)) {
    if (
      key.startsWith('ANTIGRAVITY_') ||
      key.startsWith('CURSOR_') ||
      key.startsWith('VIEWSESH_AGENT_') ||
      key === 'CODEX_THREAD_ID' ||
      key === 'CLAUDECODE' ||
      key === 'OPENCODE_SESSION_ID' ||
      key === 'CI'
    ) {
      delete env[key];
    }
  }
  env.HOME = homeDir;
  env.USERPROFILE = homeDir;
  env.GIT_CONFIG_NOSYSTEM = '1';
  Object.assign(env, extra);
  return env;
}

function exactByteSessionJson(modelName: string, targetBytes: number): string {
  const prefix = `{"modelName":${JSON.stringify(modelName)},"pad":"`;
  const suffix = '"}';
  const padLen = targetBytes - Buffer.byteLength(prefix + suffix, 'utf8');
  assert.ok(padLen >= 0);
  const content = `${prefix}${'x'.repeat(padLen)}${suffix}`;
  assert.equal(Buffer.byteLength(content, 'utf8'), targetBytes);
  return content;
}

test('REQ-HRN-109 formatAgyTrailers and agy-trailers reject VIEWSESH_AGENT_AGENT on role !== subagent, model=auto, > 128-char fields and subagent collisions, while permitting colon in model', (t) => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-109-rules-'));
  const homeDir = path.join(top, 'home');
  const repoDir = path.join(top, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repoDir, { recursive: true });
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const baseIso = agyIsolatedEnv(homeDir);
  assert.equal(spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: repoDir, env: baseIso, encoding: 'utf8' }).status, 0);
  const attestDir = path.join(repoDir, '.git', 'agent-attestation');
  fs.mkdirSync(attestDir, { recursive: true });
  fs.writeFileSync(path.join(attestDir, `${ROOT_UUID}.json`), JSON.stringify({ modelName: 'synthetic-model:v1' }), 'utf8');

  // 1. Colon `:` in model is permitted in both session file and VIEWSESH_AGENT_MODEL
  const colonFromFile = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
    gitCommonDir: path.join(repoDir, '.git'),
    os: OS,
  });
  assert.equal(colonFromFile.detected && colonFromFile.ok, true, JSON.stringify(colonFromFile));
  if (!colonFromFile.detected || !colonFromFile.ok) throw new Error('unreachable');
  assert.equal(colonFromFile.fields.model, 'synthetic-model:v1');
  assert.equal(colonFromFile.trailers[0], 'Assisted-by: antigravity-app:synthetic-model:v1');

  const colonFromSelf = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'cli-1.9.0',
      ANTIGRAVITY_CONVERSATION_ID: SUB_UUID,
      VIEWSESH_AGENT_MODEL: 'synthetic-model:2026-12',
    },
    gitCommonDir: path.join(repoDir, '.git'),
    os: OS,
  });
  assert.equal(colonFromSelf.detected && colonFromSelf.ok, true, JSON.stringify(colonFromSelf));

  // 2. VIEWSESH_AGENT_AGENT when role !== subagent rejected with REQ-HRN-109 (direct & agy-trailers exit 2)
  const strayAgentEnv = {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
    VIEWSESH_AGENT_AGENT: 'stray-subagent',
  };
  const strayDirect = formatAgyTrailers({ env: strayAgentEnv, gitCommonDir: path.join(repoDir, '.git'), os: OS });
  assert.equal(strayDirect.detected && !strayDirect.ok, true, JSON.stringify(strayDirect));
  if (!strayDirect.detected || strayDirect.ok) throw new Error('unreachable');
  assert.match(strayDirect.error, /REQ-HRN-109/);
  assert.match(strayDirect.error, /VIEWSESH_AGENT_ROLE=subagent/);

  const strayCli = spawnSync(process.execPath, [AGY_CLI, 'agy-trailers'], { cwd: repoDir, env: agyIsolatedEnv(homeDir, strayAgentEnv), encoding: 'utf8' });
  assert.equal(strayCli.status, 2, `agy-trailers must exit 2: stdout=${strayCli.stdout} stderr=${strayCli.stderr}`);
  assert.match(strayCli.stderr, /REQ-HRN-109/);

  // 3. VIEWSESH_AGENT_MODEL=auto (case-insensitive) and > 128-char model rejected under REQ-HRN-108
  for (const badModel of ['auto', 'AUTO', 'm'.repeat(129)]) {
    const res = formatAgyTrailers({
      env: {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'cli-1.9.0',
        ANTIGRAVITY_CONVERSATION_ID: SUB_UUID,
        VIEWSESH_AGENT_MODEL: badModel,
      },
      gitCommonDir: path.join(repoDir, '.git'),
      os: OS,
    });
    assert.equal(res.detected && !res.ok, true, `VIEWSESH_AGENT_MODEL=${badModel} must fail: ${JSON.stringify(res)}`);
    if (!res.detected || res.ok) throw new Error('unreachable');
    assert.match(res.error, /REQ-HRN-108/, `${badModel}: ${res.error}`);
  }

  // 4. Subagent collision (role=subagent, agent === Agent-Session) rejected under REQ-HRN-108
  const collisionEnv = {
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
    ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
    VIEWSESH_AGENT_ROLE: 'subagent',
    VIEWSESH_AGENT_AGENT: ROOT_UUID.toUpperCase(),
  };
  const collisionDirect = formatAgyTrailers({ env: collisionEnv, gitCommonDir: path.join(repoDir, '.git'), os: OS });
  assert.equal(collisionDirect.detected && !collisionDirect.ok, true, JSON.stringify(collisionDirect));
  if (!collisionDirect.detected || collisionDirect.ok) throw new Error('unreachable');
  assert.match(collisionDirect.error, /REQ-HRN-108/);

  const collisionCli = spawnSync(process.execPath, [AGY_CLI, 'agy-trailers'], {
    cwd: repoDir,
    env: agyIsolatedEnv(homeDir, collisionEnv),
    encoding: 'utf8',
  });
  assert.equal(collisionCli.status, 2, `agy-trailers must exit 2 on subagent collision: ${collisionCli.stderr}`);
  assert.match(collisionCli.stderr, /REQ-HRN-108/);
});

test('REQ-HRN-109 formatAgyTrailers runs pre-trim raw validation on ANTIGRAVITY_LS_VERSION, ANTIGRAVITY_CONVERSATION_ID, and extracted metadata/session-file strings', () => {
  const validFiles = sessionJson({ modelName: 'synthetic-model-medium' });
  const badRawCases: [string, Record<string, string>, Record<string, string>][] = [
    ['LS_VERSION leading BOM', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: '\uFEFFhub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID }, validFiles],
    ['LS_VERSION trailing tab', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0\t', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID }, validFiles],
    ['CONVERSATION_ID U+061C', { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: `\u061C${ROOT_UUID}` }, validFiles],
    [
      'CONVERSATION_ID C1 U+009B',
      { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: `${ROOT_UUID}\u009B` },
      validFiles,
    ],
    [
      'SOURCE_METADATA rootConversationId U+2028',
      {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
        ANTIGRAVITY_CONVERSATION_ID: SUB_UUID,
        ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: SUB_UUID, rootConversationId: `${ROOT_UUID}\u2028` }),
      },
      { [path.join(GIT_COMMON, 'agent-attestation', `${SUB_UUID}.json`)]: JSON.stringify({ modelName: 'synthetic-model-medium' }) },
    ],
    [
      'session file modelName leading BOM',
      { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
      sessionJson({ modelName: '\uFEFFsynthetic-model-medium' }),
    ],
    [
      'session file model C1 U+009B',
      { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID },
      sessionJson({ model: 'synthetic-model\u009Bmedium' }),
    ],
  ];

  for (const [label, env, files] of badRawCases) {
    const res = formatAgyTrailers({ env, gitCommonDir: GIT_COMMON, readFile: filesReader(files), os: OS });
    assert.equal(res.detected && !res.ok, true, `${label} must fail raw pre-trim validation: ${JSON.stringify(res)}`);
    if (!res.detected || res.ok) throw new Error('unreachable');
    assert.match(res.error, /REQ-HRN-108/, `${label}: ${res.error}`);
  }
});

test('REQ-HRN-109 formatAgyTrailers and agy-trailers enforce descriptor-guarded <= 65,536-byte regular non-symlink <id>.json reads with 65,537-byte and symlink/junction negative controls', (t) => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-109-fd-'));
  const homeDir = path.join(top, 'home');
  const repoDir = path.join(top, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repoDir, { recursive: true });
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const baseIso = agyIsolatedEnv(homeDir);
  assert.equal(spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: repoDir, env: baseIso, encoding: 'utf8' }).status, 0);
  const gitCommonDir = path.join(repoDir, '.git');
  const attestDir = path.join(gitCommonDir, 'agent-attestation');
  fs.mkdirSync(attestDir, { recursive: true });

  // 1. Exact 65,536-byte valid JSON file is accepted (boundary inclusive)
  const exactId = '00000000-0000-4000-8000-000000000101';
  fs.writeFileSync(path.join(attestDir, `${exactId}.json`), exactByteSessionJson('synthetic-exact-64k', 65_536), 'utf8');
  const exactRes = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: exactId },
    gitCommonDir,
    os: OS,
  });
  assert.equal(exactRes.detected && exactRes.ok, true, `65,536-byte file must succeed: ${JSON.stringify(exactRes)}`);
  if (!exactRes.detected || !exactRes.ok) throw new Error('unreachable');
  assert.equal(exactRes.fields.model, 'synthetic-exact-64k');
  assert.deepEqual(exactRes.fields.self, []);

  // 2. Concrete 65,537-byte oversized file is skipped with REQ-HRN-071 stderr warning + VIEWSESH_AGENT_MODEL fallback
  const overId = '00000000-0000-4000-8000-000000000102';
  fs.writeFileSync(path.join(attestDir, `${overId}.json`), exactByteSessionJson('synthetic-over-64k', 65_537), 'utf8');
  const overDirectNoFallback = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: overId },
    gitCommonDir,
    os: OS,
  });
  assert.equal(overDirectNoFallback.detected && !overDirectNoFallback.ok, true, '65,537-byte file must be skipped by formatAgyTrailers');

  const overCliFallback = spawnSync(process.execPath, [AGY_CLI, 'agy-trailers'], {
    cwd: repoDir,
    env: agyIsolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: overId,
      VIEWSESH_AGENT_MODEL: 'synthetic-fallback-model',
    }),
    encoding: 'utf8',
  });
  assert.equal(overCliFallback.status, 0, `fallback should succeed: ${overCliFallback.stdout}\n${overCliFallback.stderr}`);
  assert.match(overCliFallback.stdout, /model=synthetic-fallback-model;.*self=model/);
  assert.equal(overCliFallback.stdout.includes('synthetic-over-64k'), false);
  assert.match(overCliFallback.stderr, /REQ-HRN-071/);
  assert.match(overCliFallback.stderr, new RegExp(`<git-common-dir>/agent-attestation/${overId}\\.json`));
  assert.match(overCliFallback.stderr, /exceeds 65536 bytes/);
  assert.equal(overCliFallback.stderr.includes(top), false, `must not leak absolute temp path: ${overCliFallback.stderr}`);

  // 3. Concrete symlink (POSIX) / NTFS directory junction (win32) negative control skipped with REQ-HRN-071 warning + fallback
  const symId = '00000000-0000-4000-8000-000000000103';
  const symPath = path.join(attestDir, `${symId}.json`);
  if (process.platform === 'win32') {
    const outsideDir = path.join(top, 'outside-junction-dir');
    fs.mkdirSync(outsideDir, { recursive: true });
    fs.symlinkSync(outsideDir, symPath, 'junction');
  } else {
    const outsideFile = path.join(top, 'outside-target.json');
    fs.writeFileSync(outsideFile, JSON.stringify({ modelName: 'synthetic-symlink-secret' }), 'utf8');
    fs.symlinkSync(outsideFile, symPath);
  }
  const symDirectNoFallback = formatAgyTrailers({
    env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_LS_VERSION: 'hub-2.42.0', ANTIGRAVITY_CONVERSATION_ID: symId },
    gitCommonDir,
    os: OS,
  });
  assert.equal(symDirectNoFallback.detected && !symDirectNoFallback.ok, true, 'symlink/junction <id>.json must be skipped by formatAgyTrailers');

  const symCliFallback = spawnSync(process.execPath, [AGY_CLI, 'agy-trailers'], {
    cwd: repoDir,
    env: agyIsolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: symId,
      VIEWSESH_AGENT_MODEL: 'synthetic-fallback-model',
    }),
    encoding: 'utf8',
  });
  assert.equal(symCliFallback.status, 0, `symlink fallback should succeed: ${symCliFallback.stdout}\n${symCliFallback.stderr}`);
  assert.match(symCliFallback.stdout, /model=synthetic-fallback-model;.*self=model/);
  assert.equal(symCliFallback.stdout.includes('synthetic-symlink-secret'), false);
  assert.match(symCliFallback.stderr, /REQ-HRN-071/);
  assert.match(symCliFallback.stderr, new RegExp(`<git-common-dir>/agent-attestation/${symId}\\.json`));
  assert.match(symCliFallback.stderr, /symlink|non-regular/i);
  assert.equal(symCliFallback.stderr.includes(top), false, `must not leak absolute temp path: ${symCliFallback.stderr}`);

  // 4. Non-regular directory entry at <id>.json skipped with REQ-HRN-071 warning + fallback on all platforms
  const dirId = '00000000-0000-4000-8000-000000000104';
  fs.mkdirSync(path.join(attestDir, `${dirId}.json`));
  const dirCliFallback = spawnSync(process.execPath, [AGY_CLI, 'agy-trailers'], {
    cwd: repoDir,
    env: agyIsolatedEnv(homeDir, {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.42.0',
      ANTIGRAVITY_CONVERSATION_ID: dirId,
      VIEWSESH_AGENT_MODEL: 'synthetic-fallback-model',
    }),
    encoding: 'utf8',
  });
  assert.equal(dirCliFallback.status, 0, `directory fallback should succeed: ${dirCliFallback.stdout}\n${dirCliFallback.stderr}`);
  assert.match(dirCliFallback.stderr, /REQ-HRN-071/);
  assert.match(dirCliFallback.stderr, new RegExp(`<git-common-dir>/agent-attestation/${dirId}\\.json`));
  assert.match(dirCliFallback.stderr, /non-regular/i);
  assert.equal(dirCliFallback.stderr.includes(top), false);
});

test('REQ-HRN-109 agy adapter restricts harness fallback to Antigravity names and reports session-file model length overflow and slash warnings', () => {
  const validFiles = sessionJson({ modelName: 'synthetic-model-medium' });

  // (a) Without ANTIGRAVITY_LS_VERSION, non-Antigravity VIEWSESH_AGENT_HARNESS (opencode/2.0.0) is rejected while agy/2.0.0 and antigravity-app/2.0.0 pass
  const nonAgy = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      VIEWSESH_AGENT_HARNESS: 'opencode/2.0.0',
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(validFiles),
    os: OS,
  });
  assert.equal(nonAgy.detected, true);
  assert.equal(nonAgy.ok, false, `agy adapter must reject non-Antigravity VIEWSESH_AGENT_HARNESS: ${JSON.stringify(nonAgy)}`);
  if (!nonAgy.detected || nonAgy.ok) throw new Error('unreachable');
  assert.ok(nonAgy.missing.includes('harness'), `missing must include harness: ${JSON.stringify(nonAgy.missing)}`);
  assert.match(nonAgy.error, /VIEWSESH_AGENT_HARNESS/);
  assert.match(nonAgy.error, /D40ff-008/);

  for (const allowedHarness of ['agy/2.0.0', 'antigravity-app/2.0.0'] as const) {
    const allowed = formatAgyTrailers({
      env: {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
        VIEWSESH_AGENT_HARNESS: allowedHarness,
      },
      gitCommonDir: GIT_COMMON,
      readFile: filesReader(validFiles),
      os: OS,
    });
    assert.equal(allowed.detected, true);
    assert.equal(allowed.ok, true, `${allowedHarness} must be accepted: ${JSON.stringify(allowed)}`);
    if (!allowed.detected || !allowed.ok) throw new Error('unreachable');
    assert.equal(allowed.fields.harness, allowedHarness);
    assert.ok(allowed.fields.self.includes('harness'));
  }

  // (b) Session file holding modelName (129 'a's) or model (129 'b's) returns ok: false with REQ-HRN-108, literal <git-common-dir> path, and D40ff-008 action
  const literalPath = `<git-common-dir>/agent-attestation/${ROOT_UUID}.json`;
  for (const [label, payload] of [
    ['modelName 129 chars', { modelName: 'a'.repeat(129) }],
    ['model 129 chars', { model: 'b'.repeat(129) }],
  ] as const) {
    const overflow = formatAgyTrailers({
      env: {
        ANTIGRAVITY_AGENT: '1',
        ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
        ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      },
      gitCommonDir: GIT_COMMON,
      readFile: filesReader(sessionJson(payload)),
      os: OS,
    });
    assert.equal(overflow.detected, true);
    assert.equal(overflow.ok, false, `${label} must fail: ${JSON.stringify(overflow)}`);
    if (!overflow.detected || overflow.ok) throw new Error('unreachable');
    assert.match(overflow.error, /REQ-HRN-108/, `${label}: ${overflow.error}`);
    assert.ok(overflow.error.includes(literalPath), `${label} must name literal ${literalPath}: ${overflow.error}`);
    assert.equal(overflow.error.includes(GIT_COMMON), false, `${label} must not leak resolved GIT_COMMON: ${overflow.error}`);
    assert.match(overflow.error, /D40ff-008/, `${label}: ${overflow.error}`);
    assert.match(overflow.error, /remove|repair|retry/i, `${label}: ${overflow.error}`);
  }

  // (c) Session file holding slash-bearing modelName emits sanitized REQ-HRN-071 warning while preserving REQ-HRN-103 omission semantics
  const slashWithFallback = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
      VIEWSESH_AGENT_MODEL: 'synthetic-model',
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: 'anthropic/synthetic-model' })),
    os: OS,
  });
  assert.equal(slashWithFallback.detected, true);
  assert.equal(slashWithFallback.ok, true, `slash model with fallback must succeed: ${JSON.stringify(slashWithFallback)}`);
  if (!slashWithFallback.detected || !slashWithFallback.ok) throw new Error('unreachable');
  assert.equal(slashWithFallback.fields.model, 'synthetic-model');
  assert.ok(slashWithFallback.fields.self.includes('model'));
  assert.ok(Array.isArray(slashWithFallback.warnings) && slashWithFallback.warnings.length > 0, 'slash modelName must emit REQ-HRN-071 warning');
  const warnText = slashWithFallback.warnings.join('\n');
  assert.match(warnText, /REQ-HRN-071/);
  assert.ok(warnText.includes(literalPath), `warning must name literal ${literalPath}: ${warnText}`);
  assert.equal(warnText.includes(GIT_COMMON), false, `warning must not leak resolved GIT_COMMON: ${warnText}`);
  assert.match(warnText, /invalid|slash|model/i);
  assert.match(warnText, /remove|repair|start a fresh session|VIEWSESH_AGENT_MODEL|retry/i);

  // Without VIEWSESH_AGENT_MODEL fallback, preserves REQ-HRN-103 missing-model failure AND emits the sanitized REQ-HRN-071 warning without echoing PII
  const piiSlashModel = `/Users/fixture-user/pat${AT}example.invalid`;
  const slashNoFallback = formatAgyTrailers({
    env: {
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
      ANTIGRAVITY_CONVERSATION_ID: ROOT_UUID,
    },
    gitCommonDir: GIT_COMMON,
    readFile: filesReader(sessionJson({ modelName: piiSlashModel })),
    os: OS,
  });
  assert.equal(slashNoFallback.detected, true);
  assert.equal(slashNoFallback.ok, false, `slash model without fallback must fail REQ-HRN-103: ${JSON.stringify(slashNoFallback)}`);
  if (!slashNoFallback.detected || slashNoFallback.ok) throw new Error('unreachable');
  assert.ok(slashNoFallback.missing.includes('model'));
  assert.match(slashNoFallback.error, /REQ-HRN-103/);
  assert.ok(
    Array.isArray(slashNoFallback.warnings) && slashNoFallback.warnings.length > 0,
    'slash modelName without fallback must still emit REQ-HRN-071 warning',
  );
  const piiWarn = slashNoFallback.warnings.join('\n');
  assert.match(piiWarn, /REQ-HRN-071/);
  assert.ok(piiWarn.includes(literalPath), `warning must name literal ${literalPath}: ${piiWarn}`);
  assert.equal(piiWarn.includes(piiSlashModel), false, `warning must not echo raw PII/path: ${piiWarn}`);
  assert.equal(piiWarn.includes('fixture-user'), false, `warning must not echo username: ${piiWarn}`);
  assert.equal(piiWarn.includes(`pat${AT}example.invalid`), false, `warning must not echo email: ${piiWarn}`);
});

test('REQ-HRN-103: Antigravity subagent with VIEWSESH_AGENT_AGENT matching observed ANTIGRAVITY_CONVERSATION_ID omits self=agent', (t) => {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-self-agent-'));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));
  const homeDir = path.join(top, 'isolated-home');
  const repoDir = path.join(top, 'repo');
  fs.mkdirSync(homeDir, { recursive: true });
  fs.mkdirSync(repoDir, { recursive: true });

  const makeIsolatedEnv = (extra: Record<string, string> = {}): NodeJS.ProcessEnv => ({
    PATH: process.env.PATH,
    HOME: homeDir,
    USERPROFILE: homeDir,
    ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
    ...(process.env.COMSPEC ? { COMSPEC: process.env.COMSPEC } : {}),
    ...extra,
  });

  const baseEnv = makeIsolatedEnv();
  assert.equal(spawnSync('git', ['init', '-q', '-b', 'main'], { cwd: repoDir, env: baseEnv, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.name', 'fixture-user'], { cwd: repoDir, env: baseEnv, encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['config', 'user.email', `info${AT}nobul.tech`], { cwd: repoDir, env: baseEnv, encoding: 'utf8' }).status, 0);

  const gitCommonDir = path.join(repoDir, '.git');
  const hexSubagentId = '22222222-aaaa-4bbb-8ccc-222222222222';
  const sessPath = sessionFilePath(gitCommonDir, hexSubagentId);
  fs.mkdirSync(path.dirname(sessPath), { recursive: true });
  fs.writeFileSync(
    sessPath,
    JSON.stringify({
      conversationId: hexSubagentId,
      rootConversationId: ROOT_UUID,
      modelName: 'synthetic-model-high',
    }),
    'utf8',
  );

  const makeAgySubEnv = (extra: Record<string, string>): Record<string, string | undefined> =>
    makeIsolatedEnv({
      ANTIGRAVITY_AGENT: '1',
      ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
      ANTIGRAVITY_CONVERSATION_ID: hexSubagentId,
      ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: hexSubagentId, rootConversationId: ROOT_UUID }),
      ...extra,
    });

  // 1. Exact match omits self=agent in readAgyFields and formatAgyTrailers
  const exactEnv = makeAgySubEnv({ VIEWSESH_AGENT_AGENT: hexSubagentId });
  const exactFields = readAgyFields({ env: exactEnv, gitCommonDir });
  assert.ok(exactFields !== undefined, 'expected detected Antigravity fields');
  assert.deepEqual(exactFields.self, [], 'matching VIEWSESH_AGENT_AGENT must omit agent from self');
  assert.equal(exactFields.agent, hexSubagentId);

  const exactRes = formatAgyTrailers({ env: exactEnv, gitCommonDir });
  assert.equal(exactRes.ok, true);
  assert.equal(exactRes.detected, true);
  if (exactRes.ok && exactRes.detected) {
    assert.deepEqual(exactRes.fields.self, [], 'formatAgyTrailers must omit self=agent on exact match');
    assert.doesNotMatch(exactRes.trailers.join('\n'), /self=[^;\n]*\bagent\b/, 'exact match must not emit self=agent');
    assert.match(exactRes.trailers.join('\n'), new RegExp(`role=subagent; agent=${hexSubagentId}$`, 'm'));
  }

  // 2. Case-insensitive uppercase match omits self=agent
  const upperEnv = makeAgySubEnv({ VIEWSESH_AGENT_AGENT: hexSubagentId.toUpperCase() });
  const upperRes = formatAgyTrailers({ env: upperEnv, gitCommonDir });
  assert.equal(upperRes.ok, true);
  assert.equal(upperRes.detected, true);
  if (upperRes.ok && upperRes.detected) {
    assert.deepEqual(upperRes.fields.self, [], 'case-insensitive matching VIEWSESH_AGENT_AGENT must omit self=agent');
    assert.equal(upperRes.fields.agent?.toLowerCase(), hexSubagentId.toLowerCase());
    assert.doesNotMatch(upperRes.trailers.join('\n'), /self=[^;\n]*\bagent\b/, 'uppercase match must not emit self=agent');
  }

  // 3. SessionStart-inferred subagent (no ANTIGRAVITY_SOURCE_METADATA) with matching VIEWSESH_AGENT_AGENT also omits self=agent
  const sessionInferredEnv = makeIsolatedEnv({
    ANTIGRAVITY_AGENT: '1',
    ANTIGRAVITY_LS_VERSION: 'hub-2.43.1',
    ANTIGRAVITY_CONVERSATION_ID: hexSubagentId,
    VIEWSESH_AGENT_AGENT: hexSubagentId.toUpperCase(),
  });
  const inferredRes = formatAgyTrailers({ env: sessionInferredEnv, gitCommonDir });
  assert.equal(inferredRes.ok, true);
  assert.equal(inferredRes.detected, true);
  if (inferredRes.ok && inferredRes.detected) {
    assert.deepEqual(inferredRes.fields.self, [], 'session-file inferred subagent with matching VIEWSESH_AGENT_AGENT must omit self=agent');
  }

  // 4. Distinct VIEWSESH_AGENT_AGENT override still records self=agent
  const overrideEnv = makeAgySubEnv({ VIEWSESH_AGENT_AGENT: 'synthetic-subagent-override' });
  const overrideRes = formatAgyTrailers({ env: overrideEnv, gitCommonDir });
  assert.equal(overrideRes.ok, true);
  assert.equal(overrideRes.detected, true);
  if (overrideRes.ok && overrideRes.detected) {
    assert.equal(overrideRes.fields.agent, 'synthetic-subagent-override');
    assert.deepEqual(overrideRes.fields.self, ['agent']);
    assert.match(overrideRes.trailers.join('\n'), /role=subagent; agent=synthetic-subagent-override; self=agent$/m);
  }

  // 5. Spawned commit-msg hook enforces the same behavior end-to-end
  const attestCli = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/attest/cli.ts');
  for (const [label, env, expectSelfAgent, expectedAgentRe] of [
    ['spawned exact match', exactEnv, false, new RegExp(`role=subagent; agent=${hexSubagentId}$`, 'm')],
    ['spawned uppercase match', upperEnv, false, new RegExp(`role=subagent; agent=${hexSubagentId}$`, 'im')],
    ['spawned distinct override', overrideEnv, true, /role=subagent; agent=synthetic-subagent-override; self=agent$/m],
  ] as const) {
    const msgFile = path.join(top, `${label.replace(/[^a-z0-9]/gi, '-')}.txt`);
    fs.writeFileSync(msgFile, `feat: ${label}\n`, 'utf8');
    const cli = spawnSync(process.execPath, [attestCli, 'commit-msg', msgFile], {
      cwd: repoDir,
      env,
      encoding: 'utf8',
    });
    assert.equal(cli.status, 0, `${label}: expected exit 0; stdout=${cli.stdout} stderr=${cli.stderr}`);
    const body = fs.readFileSync(msgFile, 'utf8');
    assert.match(body, new RegExp(`^Agent-Session: ${ROOT_UUID}$`, 'm'), `${label}: expected root session`);
    assert.match(body, expectedAgentRe, `${label}: unexpected Agent-Attestation:\n${body}`);
    assert.equal(/self=[^;\n]*\bagent\b/.test(body), expectSelfAgent, `${label}: self=agent mismatch:\n${body}`);
  }
});
