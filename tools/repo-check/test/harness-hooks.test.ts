// Tests for tools/repo-check cross-harness hook wiring checks:
// RFC-0005 REQ-HRN-007, 008, 010, 025, 026, 061, 255, 274, 279, 285..287.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import * as harnessHooksMod from '../src/harness-hooks.ts';
import { REPO_ROOT, assertChecked, assertFinding, fixtureRepo, json } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const { AGY_HOOKS, CLAUDE_SETTINGS, CURSOR_HOOKS, checkHarnessHooks } = harnessHooksMod;
const OPENCODE_CONFIG_REL = 'opencode.jsonc';

const HOOK_SCRIPTS = [
  'tools/agent-hooks/src/session-context.ts',
  'tools/agent-hooks/src/subagent-context.ts',
  'tools/agent-hooks/src/corpus-guard.ts',
  'tools/agent-hooks/src/credential-guard.ts',
  'tools/agent-hooks/src/test-first.ts',
  'tools/agent-hooks/src/format-on-edit.ts',
  'tools/agent-hooks/src/issue-preflight.ts',
];

function validClaude() {
  return {
    permissions: {
      allow: ['Bash(gh pr create:*)'],
      deny: ['Read(//**/.env)', 'mcp__github__create_issue', 'mcp__github__update_issue'],
    },
    hooks: {
      SessionStart: [{ hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/session-context.ts --via claude', timeout: 15 }] }],
      SubagentStart: [{ hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/subagent-context.ts --via claude', timeout: 15 }] }],
      PreToolUse: [
        {
          matcher: 'Write|Edit',
          hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/corpus-guard.ts --hook --via claude', onFailure: 'block', timeout: 15 }],
        },
        {
          matcher: 'Write|Edit|Bash|PowerShell',
          hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/test-first.ts --via claude', timeout: 15 }],
        },
        {
          matcher: 'Bash|PowerShell',
          hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/issue-preflight.ts --via claude', timeout: 15 }],
        },
      ],
      PostToolUse: [{ matcher: 'Write|Edit', hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/format-on-edit.ts --via claude', timeout: 30 }] }],
    },
  };
}

function validCursor() {
  return {
    version: 1,
    hooks: {
      sessionStart: [{ command: 'node tools/agent-hooks/src/session-context.ts --via cursor', timeout: 15 }],
      preToolUse: [
        { matcher: 'Write', command: 'node tools/agent-hooks/src/corpus-guard.ts --hook --via cursor', failClosed: true, timeout: 15 },
        { matcher: 'Write', command: 'node tools/agent-hooks/src/test-first.ts --via cursor', timeout: 15 },
      ],
      beforeShellExecution: [
        { command: 'node tools/agent-hooks/src/test-first.ts --via cursor', timeout: 15 },
        { command: 'node tools/agent-hooks/src/issue-preflight.ts --via cursor', timeout: 15 },
      ],
      postToolUse: [{ matcher: 'Write', command: 'node tools/agent-hooks/src/format-on-edit.ts --via cursor', timeout: 30 }],
    },
  };
}

function validAgy() {
  return {
    'viewsesh-credential-guard': {
      PreToolUse: [
        {
          matcher: 'read_file|write_file|edit_file|run_command|call_mcp_tool|mcp_.*',
          hooks: [{ type: 'command', command: 'node ../tools/agent-hooks/src/credential-guard.ts --via agy', timeout: 15 }],
        },
      ],
    },
    'viewsesh-harness': {
      SessionStart: [{ type: 'command', command: 'node ../tools/agent-hooks/src/session-context.ts --via agy', timeout: 15 }],
      PreToolUse: [
        { matcher: 'write_file|edit_file', hooks: [{ type: 'command', command: 'node ../tools/agent-hooks/src/corpus-guard.ts --via agy', timeout: 15 }] },
        {
          matcher: 'write_file|edit_file|run_command',
          hooks: [{ type: 'command', command: 'node ../tools/agent-hooks/src/test-first.ts --via agy', timeout: 15 }],
        },
        {
          matcher: 'run_command|call_mcp_tool|mcp_.*',
          hooks: [{ type: 'command', command: 'node ../tools/agent-hooks/src/issue-preflight.ts --via agy', timeout: 15 }],
        },
      ],
      PostToolUse: [
        { matcher: 'write_file|edit_file', hooks: [{ type: 'command', command: 'node ../tools/agent-hooks/src/format-on-edit.ts --via agy', timeout: 30 }] },
      ],
    },
  };
}

function validOpencode() {
  return {
    $schema: 'https://opencode.ai/config.json',
    instructions: ['docs/design-principles.md', 'rfcs/0000-rfc-process.md'],
    permission: {
      mcp__github__create_issue: 'deny',
      mcp__github__update_issue: 'deny',
    },
  };
}

function validTree(): Tree {
  const tree: Tree = {
    [CLAUDE_SETTINGS]: json(validClaude()),
    [CURSOR_HOOKS]: json(validCursor()),
    [AGY_HOOKS]: json(validAgy()),
    [OPENCODE_CONFIG_REL]: json(validOpencode()),
  };
  for (const script of HOOK_SCRIPTS) tree[script] = '// fixture stub\n';
  return tree;
}

function repo(t: TestContext, overrides: Tree = {}): string {
  return fixtureRepo(t, { ...validTree(), ...overrides });
}

test('REQ-HRN-026 valid Claude Code, Cursor, and Antigravity hook wirings pass and all three files are checked', (t) => {
  const r = checkHarnessHooks(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_HOOKS, AGY_HOOKS]);
});

test('REQ-HRN-007 Claude Code corpus-guard requires Write|Edit matcher, --hook flag, and onFailure block', (t) => {
  const claude = validClaude();
  claude.hooks.PreToolUse[0].matcher = 'Write';
  claude.hooks.PreToolUse[0].hooks[0].command = 'node tools/agent-hooks/src/corpus-guard.ts --via claude';
  delete (claude.hooks.PreToolUse[0].hooks[0] as { onFailure?: string }).onFailure;
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude) }));
  assertFinding(r, 'REQ-HRN-007', CLAUDE_SETTINGS, 'Write|Edit', 'restore');
  assertFinding(r, 'REQ-HRN-007', CLAUDE_SETTINGS, '--hook', 'restore');
  assertFinding(r, 'REQ-HRN-007', CLAUDE_SETTINGS, 'onFailure', 'restore');
});

test('REQ-HRN-007 Cursor corpus-guard requires Write matcher, --hook flag, and failClosed true', (t) => {
  const cursor = validCursor();
  cursor.hooks.preToolUse[0].matcher = 'Edit';
  cursor.hooks.preToolUse[0].command = 'node tools/agent-hooks/src/corpus-guard.ts --via cursor';
  cursor.hooks.preToolUse[0].failClosed = false;
  const r = checkHarnessHooks(repo(t, { [CURSOR_HOOKS]: json(cursor) }));
  assertFinding(r, 'REQ-HRN-007', CURSOR_HOOKS, 'Write', 'restore');
  assertFinding(r, 'REQ-HRN-007', CURSOR_HOOKS, '--hook', 'restore');
  assertFinding(r, 'REQ-HRN-007', CURSOR_HOOKS, 'failClosed', 'restore');
});

test('REQ-HRN-008 format-on-edit is required on PostToolUse across Claude Code, Cursor, and Antigravity', (t) => {
  const claude = validClaude();
  claude.hooks.PostToolUse = [];
  const cursor = validCursor();
  cursor.hooks.postToolUse[0].matcher = 'Read';
  const agy = validAgy();
  agy['viewsesh-harness'].PostToolUse[0].matcher = 'write_file';
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor), [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-008', CLAUDE_SETTINGS, 'format-on-edit.ts', 'restore');
  assertFinding(r, 'REQ-HRN-008', CURSOR_HOOKS, 'Write', 'restore');
  assertFinding(r, 'REQ-HRN-008', AGY_HOOKS, 'write_file|edit_file', 'agents:sync');
});

test('REQ-HRN-285 Stop check-on-stop hooks are forbidden across Claude Code, Cursor, and Antigravity', (t) => {
  const claude = {
    ...validClaude(),
    hooks: {
      ...validClaude().hooks,
      Stop: [{ hooks: [{ type: 'command', command: 'node tools/agent-hooks/src/check-on-stop.ts --via claude', timeout: 60 }] }],
    },
  };
  const cursor = {
    ...validCursor(),
    hooks: {
      ...validCursor().hooks,
      stop: [{ command: 'node tools/agent-hooks/src/check-on-stop.ts --via cursor', loop_limit: 3, timeout: 60 }],
    },
  };
  const agy = {
    ...validAgy(),
    'viewsesh-harness': {
      ...validAgy()['viewsesh-harness'],
      Stop: [{ type: 'command', command: 'node ../tools/agent-hooks/src/check-on-stop.ts --via agy', timeout: 60 }],
    },
  };
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor), [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-285', CLAUDE_SETTINGS, 'Stop', 'remove');
  assertFinding(r, 'REQ-HRN-285', CURSOR_HOOKS, 'stop', 'remove');
  assertFinding(r, 'REQ-HRN-285', AGY_HOOKS, 'Stop', 'agents:sync');

  const claudeNpmCheck = {
    ...validClaude(),
    hooks: {
      ...validClaude().hooks,
      Stop: [{ hooks: [{ type: 'command', command: 'npm run check', timeout: 60 }] }],
    },
  };
  assertFinding(checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claudeNpmCheck) })), 'REQ-HRN-285', CLAUDE_SETTINGS, 'Stop', 'remove');
});

test('REQ-HRN-290 session-context is required on SessionStart in Claude Code and Cursor', (t) => {
  const claude = validClaude();
  claude.hooks.SessionStart = [];
  const cursor = validCursor();
  cursor.hooks.sessionStart = [];
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor) }));
  assertFinding(r, 'REQ-HRN-290', CLAUDE_SETTINGS, 'session-context.ts', 'restore');
  assertFinding(r, 'REQ-HRN-290', CURSOR_HOOKS, 'session-context.ts', 'restore');
});

test('REQ-HRN-025 Claude Code hooks must pass --via claude and Cursor hooks must not pass --via claude', (t) => {
  const claude = validClaude();
  claude.hooks.SessionStart[0].hooks[0].command = 'node tools/agent-hooks/src/session-context.ts';
  const cursor = validCursor();
  cursor.hooks.sessionStart[0].command = 'node tools/agent-hooks/src/session-context.ts --via claude';
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor) }));
  assertFinding(r, 'REQ-HRN-025', CLAUDE_SETTINGS, '--via claude', 'restore');
  assertFinding(r, 'REQ-HRN-025', CURSOR_HOOKS, '--via claude', '--via cursor');
  const cursorEq = validCursor();
  cursorEq.hooks.sessionStart[0].command = 'node tools/agent-hooks/src/missing.ts --via=claude';
  assertFinding(checkHarnessHooks(repo(t, { [CURSOR_HOOKS]: json(cursorEq) })), 'REQ-HRN-025', CURSOR_HOOKS, '--via claude', '--via cursor');
});

test('REQ-HRN-026 invalid JSON, wrong Cursor version, shell syntax, missing --via cursor, and missing scripts fail', (t) => {
  const files = validTree();
  delete files['tools/agent-hooks/src/format-on-edit.ts'];
  const claude = validClaude();
  claude.hooks.SessionStart[0].hooks[0].command = 'node tools/agent-hooks/src/session-context.ts --via claude && true';
  const cursor = validCursor();
  cursor.version = 2;
  cursor.hooks.beforeShellExecution[0].command = 'node tools/agent-hooks/src/test-first.ts';
  files[CLAUDE_SETTINGS] = json(claude);
  files[CURSOR_HOOKS] = json(cursor);
  const r = checkHarnessHooks(fixtureRepo(t, files));
  assertFinding(r, 'REQ-HRN-026', CLAUDE_SETTINGS, 'POSIX shell syntax', 'restore');
  assertFinding(r, 'REQ-HRN-026', CLAUDE_SETTINGS, 'format-on-edit.ts', 'restore');
  assertFinding(r, 'REQ-HRN-026', CURSOR_HOOKS, 'version', 'restore');
  assertFinding(r, 'REQ-HRN-026', CURSOR_HOOKS, '--via cursor', 'restore');
  const badJson = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: '{ bad\n', [CURSOR_HOOKS]: '{ bad\n' }));
  assertFinding(badJson, 'REQ-HRN-026', CLAUDE_SETTINGS, 'not a JSON object', 'restore');
  assertFinding(badJson, 'REQ-HRN-026', CURSOR_HOOKS, 'not a JSON object', 'restore');
  const missingFiles = validTree();
  delete missingFiles[CLAUDE_SETTINGS];
  delete missingFiles[CURSOR_HOOKS];
  delete missingFiles[AGY_HOOKS];
  const missing = checkHarnessHooks(fixtureRepo(t, missingFiles));
  assertFinding(missing, 'REQ-HRN-026', CLAUDE_SETTINGS, 'missing', 'restore');
  assertFinding(missing, 'REQ-HRN-026', CURSOR_HOOKS, 'missing', 'restore');
  assertFinding(missing, 'REQ-HRN-286', AGY_HOOKS, 'missing', 'agents:sync');
});

test('REQ-HRN-026 test-first wiring is required across Claude Code, Cursor Write and shell, and Antigravity', (t) => {
  const claude = validClaude();
  claude.hooks.PreToolUse[1].matcher = 'Write|Edit';
  const cursor = validCursor();
  cursor.hooks.beforeShellExecution = [];
  cursor.hooks.preToolUse = [cursor.hooks.preToolUse[0]];
  const agy = validAgy();
  agy['viewsesh-harness'].PreToolUse[1].matcher = 'write_file|edit_file';
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor), [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-061', CLAUDE_SETTINGS, 'Write|Edit|Bash', 'restore');
  assertFinding(r, 'REQ-HRN-061', CURSOR_HOOKS, 'preToolUse', 'test-first.ts');
  assertFinding(r, 'REQ-HRN-061', CURSOR_HOOKS, 'beforeShellExecution', 'test-first.ts');
  assertFinding(r, 'REQ-HRN-061', AGY_HOOKS, 'write_file|edit_file|run_command', 'agents:sync');
});

test('REQ-HRN-255 Claude Code requires SubagentStart subagent-context and Cursor forbids subagentStart', (t) => {
  const claude = validClaude();
  claude.hooks.SubagentStart = [];
  const cursor = { ...validCursor(), hooks: { ...validCursor().hooks, subagentStart: [] } };
  const r = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude), [CURSOR_HOOKS]: json(cursor) }));
  assertFinding(r, 'REQ-HRN-255', CLAUDE_SETTINGS, 'subagent-context.ts', 'restore');
  assertFinding(r, 'REQ-HRN-255', CURSOR_HOOKS, 'subagentStart', 'remove');
});

test('REQ-HRN-286 Antigravity requires both top-level blocks, zero Stop hooks, bare node commands, and resolvable scripts', (t) => {
  const missingBlocks = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json({}) }));
  assertFinding(missingBlocks, 'REQ-HRN-286', AGY_HOOKS, 'viewsesh-credential-guard', 'agents:sync');
  assertFinding(missingBlocks, 'REQ-HRN-286', AGY_HOOKS, 'viewsesh-harness', 'agents:sync');

  const files = validTree();
  delete files['tools/agent-hooks/src/credential-guard.ts'];
  const agy = validAgy();
  agy['viewsesh-harness'].PostToolUse[0].hooks[0].command = 'sh -c "node ../tools/agent-hooks/src/format-on-edit.ts --via agy"';
  agy['viewsesh-harness'].SessionStart[0].command = 'node tools/agent-hooks/src/session-context.ts --via agy';
  files[AGY_HOOKS] = json(agy);
  const r = checkHarnessHooks(fixtureRepo(t, files));
  assertFinding(r, 'REQ-HRN-286', AGY_HOOKS, 'POSIX shell syntax', 'agents:sync');
  assertFinding(r, 'REQ-HRN-286', AGY_HOOKS, '../tools/agent-hooks/src/', 'agents:sync');
  assertFinding(r, 'REQ-HRN-286', AGY_HOOKS, 'credential-guard.ts', 'agents:sync');
});

test('REQ-HRN-287 Antigravity hook commands must pass --via agy', (t) => {
  const agy = validAgy();
  agy['viewsesh-harness'].SessionStart[0].command = 'node ../tools/agent-hooks/src/session-context.ts';
  const r = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-287', AGY_HOOKS, '--via agy', 'agents:sync');
});

test('REQ-HRN-274 Antigravity requires credential-guard and corpus-guard PreToolUse matchers in separate blocks', (t) => {
  const agy = validAgy();
  agy['viewsesh-credential-guard'].PreToolUse[0].matcher = 'read_file|run_command';
  agy['viewsesh-harness'].PreToolUse[0].matcher = 'write_file';
  const r = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-274', AGY_HOOKS, 'mcp_.*', 'agents:sync');
  assertFinding(r, 'REQ-HRN-274', AGY_HOOKS, 'write_file|edit_file', 'agents:sync');
});

test('REQ-HRN-279 Antigravity requires session-context on SessionStart in viewsesh-harness', (t) => {
  const agy = validAgy();
  agy['viewsesh-harness'].SessionStart = [];
  const r = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json(agy) }));
  assertFinding(r, 'REQ-HRN-279', AGY_HOOKS, 'session-context.ts', 'agents:sync');
});

test('REQ-HRN-007 REQ-HRN-008 REQ-HRN-290 REQ-HRN-025 REQ-HRN-026 REQ-HRN-255 REQ-HRN-274 REQ-HRN-279 REQ-HRN-285 REQ-HRN-286 REQ-HRN-287 repository hook wiring passes checkHarnessHooks with zero Stop hooks', () => {
  const claudeDoc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, CLAUDE_SETTINGS), 'utf8')) as { hooks: Record<string, unknown> };
  const cursorDoc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, CURSOR_HOOKS), 'utf8')) as { hooks: Record<string, unknown> };
  const agyDoc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, AGY_HOOKS), 'utf8')) as Record<string, Record<string, unknown>>;
  assert.equal(Object.hasOwn(claudeDoc.hooks, 'Stop'), false, 'Claude Code settings must omit Stop hooks');
  assert.equal(Object.hasOwn(cursorDoc.hooks, 'stop'), false, 'Cursor hooks must omit stop hooks');
  assert.equal(Object.hasOwn(agyDoc['viewsesh-harness'], 'Stop'), false, 'Antigravity hooks must omit Stop hooks');
  const r = checkHarnessHooks(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [CLAUDE_SETTINGS, CURSOR_HOOKS, AGY_HOOKS]);
});

test('REQ-HRN-274 REQ-HRN-286: checkHarnessHooks fails when Antigravity credential-guard omits write_file or edit_file', (t) => {
  const missingWrite = validAgy();
  missingWrite['viewsesh-credential-guard'].PreToolUse[0].matcher = 'read_file|edit_file|run_command|call_mcp_tool|mcp_.*';
  const rWrite = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json(missingWrite) }));
  assertFinding(rWrite, 'REQ-HRN-274', AGY_HOOKS, 'write_file', 'agents:sync');

  const missingEdit = validAgy();
  missingEdit['viewsesh-credential-guard'].PreToolUse[0].matcher = 'read_file|write_file|run_command|call_mcp_tool|mcp_.*';
  const rEdit = checkHarnessHooks(repo(t, { [AGY_HOOKS]: json(missingEdit) }));
  assertFinding(rEdit, 'REQ-HRN-274', AGY_HOOKS, 'edit_file', 'agents:sync');
});

test('REQ-HOK-605 checkHarnessHooks requires issue-preflight.ts across Claude Code Bash|PowerShell, Cursor beforeShellExecution, and Antigravity PreToolUse', (t) => {
  const claudeMissing = validClaude();
  claudeMissing.hooks.PreToolUse = claudeMissing.hooks.PreToolUse.slice(0, 2);
  const cursorMissing = validCursor();
  cursorMissing.hooks.beforeShellExecution = [cursorMissing.hooks.beforeShellExecution[0]];
  const agyMissing = validAgy();
  agyMissing['viewsesh-harness'].PreToolUse = agyMissing['viewsesh-harness'].PreToolUse.slice(0, 2);
  const rMissing = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claudeMissing), [CURSOR_HOOKS]: json(cursorMissing), [AGY_HOOKS]: json(agyMissing) }));
  assertFinding(rMissing, 'REQ-HOK-605', CLAUDE_SETTINGS, 'issue-preflight.ts', 'restore');
  assertFinding(rMissing, 'REQ-HOK-605', CURSOR_HOOKS, 'issue-preflight.ts', 'restore');
  assertFinding(rMissing, 'REQ-HOK-605', AGY_HOOKS, 'issue-preflight.ts', 'agents:sync');

  const claudeNarrow = validClaude();
  claudeNarrow.hooks.PreToolUse[2].matcher = 'Bash';
  const agyNarrow = validAgy();
  agyNarrow['viewsesh-harness'].PreToolUse[2].matcher = 'run_command';
  const rNarrow = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claudeNarrow), [AGY_HOOKS]: json(agyNarrow) }));
  assertFinding(rNarrow, 'REQ-HOK-605', CLAUDE_SETTINGS, 'Bash|PowerShell', 'restore');
  assertFinding(rNarrow, 'REQ-HOK-605', AGY_HOOKS, 'run_command|call_mcp_tool|mcp_.*', 'agents:sync');

  const liveClaude = fs.readFileSync(path.join(REPO_ROOT, CLAUDE_SETTINGS), 'utf8');
  const liveCursor = fs.readFileSync(path.join(REPO_ROOT, CURSOR_HOOKS), 'utf8');
  const liveAgy = fs.readFileSync(path.join(REPO_ROOT, AGY_HOOKS), 'utf8');
  assert.ok(liveClaude.includes('issue-preflight.ts --via claude'), 'live .claude/settings.json must wire issue-preflight.ts --via claude');
  assert.ok(liveCursor.includes('issue-preflight.ts --via cursor'), 'live .cursor/hooks.json must wire issue-preflight.ts --via cursor');
  assert.ok(liveAgy.includes('issue-preflight.ts --via agy'), 'live .agents/hooks.json must wire issue-preflight.ts --via agy');
});

test('REQ-HOK-606 checkHarnessHooks exports OPENCODE_CONFIG and enforces GitHub MCP issue-mutation denies in Claude Code settings and opencode.jsonc while preserving read controls', (t) => {
  assert.equal(
    (harnessHooksMod as Record<string, unknown>).OPENCODE_CONFIG,
    OPENCODE_CONFIG_REL,
    'harness-hooks.ts must export OPENCODE_CONFIG = "opencode.jsonc"',
  );

  const clean = checkHarnessHooks(repo(t));
  assert.deepEqual(clean.findings, []);
  assertChecked(clean, [CLAUDE_SETTINGS, CURSOR_HOOKS, AGY_HOOKS, OPENCODE_CONFIG_REL]);

  const claudeNoMcpDeny = validClaude();
  claudeNoMcpDeny.permissions.deny = ['Read(//**/.env)'];
  const rClaudeMissing = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claudeNoMcpDeny) }));
  assertFinding(rClaudeMissing, 'REQ-HOK-606', CLAUDE_SETTINGS, 'mcp__github__create_issue');
  assertFinding(rClaudeMissing, 'REQ-HOK-606', CLAUDE_SETTINGS, 'mcp__github__update_issue');

  const claudeBlocksRead = validClaude();
  claudeBlocksRead.permissions.deny.push('mcp__github__get_issue');
  const rClaudeRead = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claudeBlocksRead) }));
  assertFinding(rClaudeRead, 'REQ-HOK-606', CLAUDE_SETTINGS, 'mcp__github__get_issue');

  const missingOpencodeTree = validTree();
  delete missingOpencodeTree[OPENCODE_CONFIG_REL];
  const rMissingOc = checkHarnessHooks(fixtureRepo(t, missingOpencodeTree));
  assertFinding(rMissingOc, 'REQ-HOK-606', OPENCODE_CONFIG_REL, 'missing');

  const badJsonc = checkHarnessHooks(repo(t, { [OPENCODE_CONFIG_REL]: '// broken\n{ not valid json\n' }));
  assertFinding(badJsonc, 'REQ-HOK-606', OPENCODE_CONFIG_REL);

  const ocMissingDeny = { $schema: 'https://opencode.ai/config.json', permission: { mcp__github__create_issue: 'allow' } };
  const rOcMissing = checkHarnessHooks(repo(t, { [OPENCODE_CONFIG_REL]: json(ocMissingDeny) }));
  assertFinding(rOcMissing, 'REQ-HOK-606', OPENCODE_CONFIG_REL, 'mcp__github__create_issue');
  assertFinding(rOcMissing, 'REQ-HOK-606', OPENCODE_CONFIG_REL, 'mcp__github__update_issue');

  const ocBlocksRead = {
    ...validOpencode(),
    permission: {
      mcp__github__create_issue: 'deny',
      mcp__github__update_issue: 'deny',
      mcp__github__list_issues: 'deny',
    },
  };
  const rOcRead = checkHarnessHooks(repo(t, { [OPENCODE_CONFIG_REL]: json(ocBlocksRead) }));
  assertFinding(rOcRead, 'REQ-HOK-606', OPENCODE_CONFIG_REL, 'mcp__github__list_issues');

  const commentedJsonc = [
    '// OpenCode JSONC config with line and block comments',
    '{',
    '  "$schema": "https://opencode.ai/config.json",',
    '  /* Block comment before permission object */',
    '  "instructions": ["docs/design-principles.md"],',
    '  "permission": {',
    '    "mcp__github__create_issue": "deny",',
    '    "mcp__github__update_issue": "deny"',
    '  }',
    '}',
    '',
  ].join('\n');
  const rCommented = checkHarnessHooks(repo(t, { [OPENCODE_CONFIG_REL]: commentedJsonc }));
  assert.deepEqual(rCommented.findings, []);

  const liveResult = checkHarnessHooks(REPO_ROOT);
  assert.deepEqual(liveResult.findings, []);
  assertChecked(liveResult, [OPENCODE_CONFIG_REL]);
});

test('REQ-HRN-071, REQ-HOK-606: checkHarnessHooks reports malformed non-string entries in .claude/settings.json permissions.deny with reason and remediation without echoing raw values', async (t) => {
  const { scanP11 } = await import('../src/p11.ts');

  const plantedSecret = ['gh', 'p_', 'ClaudeDenySecret012345678'].join('');
  const plantedEmail = ['car' + 'ol', 'corp-mail.io'].join('@');

  // Clean baseline negative control (REQ-GOV-029).
  const clean = checkHarnessHooks(repo(t));
  assert.deepEqual(clean.findings, [], `clean harness hooks must produce zero findings; got ${JSON.stringify(clean.findings)}`);
  assertChecked(clean, [CLAUDE_SETTINGS, CURSOR_HOOKS, AGY_HOOKS, OPENCODE_CONFIG_REL]);

  const malformedEntries: Array<{ label: string; entry: unknown; forbiddenRaw: readonly string[] }> = [
    { label: 'numeric entry', entry: 987654, forbiddenRaw: ['987654'] },
    { label: 'boolean entry', entry: true, forbiddenRaw: [] },
    { label: 'null entry', entry: null, forbiddenRaw: [] },
    {
      label: 'object entry with planted secret and email',
      entry: { raw_untrusted_deny_key: plantedSecret, contact: plantedEmail },
      forbiddenRaw: [plantedSecret, plantedEmail, 'raw_untrusted_deny_key'],
    },
    { label: 'nested array entry', entry: ['raw_nested_deny_sentinel'], forbiddenRaw: ['raw_nested_deny_sentinel'] },
  ];

  for (const tc of malformedEntries) {
    const claude = validClaude();
    (claude.permissions.deny as unknown[]).push(tc.entry);
    const res = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(claude) }));
    const nonString = res.findings.find(
      (f) =>
        f.req === 'REQ-HOK-606' && f.path === CLAUDE_SETTINGS && /permissions\.deny/.test(f.message) && /non-string|must\s+be\s+a?\s*string/i.test(f.message),
    );
    assert.ok(
      nonString !== undefined,
      `${tc.label}: expected REQ-HOK-606 finding naming permissions.deny and non-string reason even when required MCP denies exist; got ${JSON.stringify(res.findings)}`,
    );
    assert.match(
      nonString.message,
      /(?:remove|replace|restore|fix|update|keep)/i,
      `${tc.label}: finding must include actionable remediation; got "${nonString.message}"`,
    );
    assert.match(nonString.message, /hook maintainer/i, `${tc.label}: finding must name owner hook maintainer; got "${nonString.message}"`);
    assert.match(nonString.message, /npm run check/, `${tc.label}: finding must include npm run check retest; got "${nonString.message}"`);
    assert.deepEqual(scanP11(nonString.message), [], `${tc.label}: finding message must be P11-clean`);
    for (const raw of tc.forbiddenRaw) {
      assert.equal(nonString.message.includes(raw), false, `${tc.label}: zero-echo violated — finding leaked "${raw}" in "${nonString.message}"`);
    }
  }

  // Combined case: non-string entry + missing required mcp__github__update_issue reports BOTH findings without echoing planted secret.
  const combinedClaude = validClaude();
  combinedClaude.permissions.deny = ['Read(//**/.env)', 'mcp__github__create_issue'];
  (combinedClaude.permissions.deny as unknown[]).push({ raw_combined_deny_key: plantedSecret });
  const combinedRes = checkHarnessHooks(repo(t, { [CLAUDE_SETTINGS]: json(combinedClaude) }));
  assertFinding(combinedRes, 'REQ-HOK-606', CLAUDE_SETTINGS, 'mcp__github__update_issue');
  const combinedNonString = combinedRes.findings.find(
    (f) =>
      f.req === 'REQ-HOK-606' && f.path === CLAUDE_SETTINGS && /permissions\.deny/.test(f.message) && /non-string|must\s+be\s+a?\s*string/i.test(f.message),
  );
  assert.ok(combinedNonString !== undefined, `combined case must report non-string permissions.deny entry; got ${JSON.stringify(combinedRes.findings)}`);
  assert.equal(combinedNonString.message.includes(plantedSecret), false, 'combined case must not echo planted secret');
  assert.equal(combinedNonString.message.includes('raw_combined_deny_key'), false, 'combined case must not echo raw object key');
});
