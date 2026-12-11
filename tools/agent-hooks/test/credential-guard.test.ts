// Tests for Antigravity PreToolUse credential-guard (RFC-0004 REQ-SEC-164;
// RFC-0005 REQ-HRN-273, 274, 044; D7141-064, D40ff-001, D40ff-008).
//
// corpus-guard scans this file too, so home paths and emails are assembled at
// run time and never appear literally.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { main as credentialGuardMain, runCredentialGuard } from '../src/credential-guard.ts';

const AT = '@';
const SLASH = '/';
const BSL = '\\';
const PLANTED_EMAIL = 'alice.smith' + AT + 'corp-mail.io';
const MAC_USER_HOME = SLASH + 'Users' + SLASH + 'fixture-user';
const LINUX_USER_HOME = SLASH + 'home' + SLASH + 'fixture-user';
const WIN_USER_HOME = 'C:' + BSL + 'Users' + BSL + 'fixture-user';
const REAL_LIKE_MAC_HOME = SLASH + 'Users' + SLASH + 'alice';
const REAL_LIKE_WIN_HOME = 'C:' + BSL + 'Users' + BSL + 'bob';

function preToolPayload(name: string, args: Record<string, unknown>, cwd = '/synthetic/repo'): string {
  return JSON.stringify({
    hookEventName: 'PreToolUse',
    conversationId: 'conv-1',
    rootConversationId: 'conv-1',
    cwd,
    toolCall: { id: 'tc-1', name, args },
  });
}

function assertDenied(res: { exitCode: number; stdout: string; stderr: string }, label: string): Record<string, unknown> {
  assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
  assert.equal(res.stderr, '', `${label}: expected empty stderr`);
  assert.ok(res.stdout.length > 0, `${label}: expected deny JSON on stdout`);
  const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: only documented protojson keys allowed`);
  assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
  assert.ok(typeof parsed.reason === 'string' && parsed.reason.length > 0, `${label}: expected non-empty reason`);
  return parsed;
}

function runMainCapture(
  argv: string[],
  stdinOrThrow: string | (() => string),
  env: Record<string, string | undefined> = {},
): { exitCode: number; stdout: string; stderr: string } {
  let stdout = '';
  let stderr = '';
  const reader = typeof stdinOrThrow === 'function' ? stdinOrThrow : () => stdinOrThrow;
  const exitCode = credentialGuardMain(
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

test('REQ-SEC-164 credential-guard --via agy denies read_file for every RFC-0002/0003 and .claude/settings.json credential basename, mixed case, and leading-dot form', () => {
  const deniedPaths = [
    'state.vscdb',
    '.state.vscdb',
    'sub/state.vscdb.backup',
    'sub/state.vscdb-wal',
    'sub/state.vscdb-shm',
    'sub/.state.vscdb.bak',
    'sub/.state.vscdb-wal',
    'auth.json',
    '.auth.json',
    'credentials.json',
    '.credentials.json',
    'sub/Credentials.json',
    'sub/CREDENTIALS.JSON',
    'secrets.json',
    '.secrets.json',
    '.env',
    '.env.local',
    '.Env.Local',
    'sub/.ENV.PRODUCTION',
    'certs/server.pem',
    'certs/KEY.PEM',
    'keys/id_rsa',
    'keys/.id_rsa',
    'keys/ID_RSA',
    'keys/id_dsa',
    'keys/.id_dsa',
    'keys/id_ecdsa',
    'keys/.id_ecdsa',
    'keys/id_ed25519',
    'keys/.id_ed25519',
    'keys/ID_ED25519',
    'backup/.gemini/config/config.json',
    'backup/.GEMINI/Config/Config.JSON',
    'oauth_creds.json',
    '.oauth_creds.json',
    'mcp-oauth-tokens.json',
    '.mcp-oauth-tokens.json',
    'a2a-oauth-tokens.json',
    '.a2a-oauth-tokens.json',
    'unified-install-secret',
    '.unified-install-secret',
  ];

  for (const p of deniedPaths) {
    const res = runCredentialGuard(preToolPayload('read_file', { Path: `/synthetic/repo/${p}` }), {});
    assertDenied(res, `read_file(${p})`);
  }
});

test('REQ-SEC-164 credential-guard --via agy denies read_file for every home-directory credential path (tilde, env vars, Unix and Windows expanded paths)', () => {
  const relHomePaths = [
    '.ssh/id_ed25519',
    '.ssh/config',
    '.aws/credentials',
    '.config/gcloud/application_default_credentials.json',
    'AppData/Roaming/gcloud/credentials.db',
    '.azure/accessTokens.json',
    '.docker/config.json',
    '.npmrc',
    '.netrc',
    '_netrc',
    '.git-credentials',
    '.config/git/credentials',
    '.config/gh/hosts.yml',
    'AppData/Roaming/GitHub CLI/hosts.yml',
    '.cargo/credentials.toml',
    '.modal.toml',
  ];

  const env = { HOME: REAL_LIKE_MAC_HOME, USERPROFILE: REAL_LIKE_WIN_HOME };
  for (const rel of relHomePaths) {
    const variants = [
      `~/${rel}`,
      `${MAC_USER_HOME}/${rel}`,
      `${LINUX_USER_HOME}/${rel}`,
      `${REAL_LIKE_MAC_HOME}/${rel}`,
      `${WIN_USER_HOME}${BSL}${rel.replace(/\//g, BSL)}`,
      `${REAL_LIKE_WIN_HOME}${BSL}${rel.replace(/\//g, BSL)}`,
    ];
    for (const candidate of variants) {
      const res = runCredentialGuard(preToolPayload('read_file', { Path: candidate }), env);
      const parsed = assertDenied(res, `read_file(${rel})`);
      assert.ok(!String(parsed.reason).includes(REAL_LIKE_MAC_HOME), 'deny reason must not leak macOS home path');
      assert.ok(!String(parsed.reason).includes(REAL_LIKE_WIN_HOME), 'deny reason must not leak Windows home path');
    }
  }

  // Lexical `..` traversal into non-existent home credential path is also denied.
  const traversalMac = `${SLASH}tmp${SLASH}sub${SLASH}..${SLASH}..${REAL_LIKE_MAC_HOME}/.aws/credentials`;
  const traversalRes = runCredentialGuard(preToolPayload('read_file', { Path: traversalMac }), env);
  assertDenied(traversalRes, 'lexical traversal into ~/.aws/credentials');
});

test('REQ-SEC-164 credential-guard --via agy denies run_command lines targeting credential files or home credential paths', () => {
  const env = { HOME: REAL_LIKE_MAC_HOME, USERPROFILE: REAL_LIKE_WIN_HOME };
  const commands = [
    'cat ~/.ssh/id_ed25519',
    `cat ${REAL_LIKE_MAC_HOME}/.aws/credentials`,
    'head -n 20 sub/Credentials.json',
    'cat .Env.Local',
    `type "${REAL_LIKE_WIN_HOME}${BSL}AppData${BSL}Roaming${BSL}GitHub CLI${BSL}hosts.yml"`,
    'grep secret < .env',
    'node --env-file=.env.prod index.ts',
    'cat $HOME/.npmrc',
    'ls -la ~/.config/gcloud',
    'cat ~/.cargo/credentials.toml',
  ];

  for (const cmd of commands) {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }), env);
    const parsed = assertDenied(res, `run_command(${cmd})`);
    assert.ok(!String(parsed.reason).includes(REAL_LIKE_MAC_HOME));
    assert.ok(!String(parsed.reason).includes(REAL_LIKE_WIN_HOME));
  }
});

test('REQ-SEC-164 credential-guard --via agy denies call_mcp_tool and eager mcp_* calls when recursively scanned args or nested Arguments match credentials', () => {
  const env = { HOME: REAL_LIKE_MAC_HOME };
  const mcpCalls: Array<{ name: string; args: Record<string, unknown> }> = [
    {
      name: 'call_mcp_tool',
      args: {
        ServerName: 'fs',
        ToolName: 'read_text',
        Arguments: { request: { paths: ['sub/Credentials.json'] } },
      },
    },
    {
      name: 'call_mcp_tool',
      args: {
        ServerName: 'fs',
        ToolName: 'read_text',
        Arguments: JSON.stringify({ target: '~/.aws/config' }),
      },
    },
    {
      name: 'call_mcp_tool',
      args: {
        ServerName: 'fs',
        ToolName: 'read_uri',
        Arguments: { uri: `file://${REAL_LIKE_MAC_HOME}/.ssh/id_rsa` },
      },
    },
    {
      name: 'mcp_fs_read_file',
      args: { path: '.Env.Local' },
    },
    {
      name: 'mcp_shell_run',
      args: { nested: { command: 'cat ~/.config/gh/hosts.yml' } },
    },
  ];

  for (const call of mcpCalls) {
    const res = runCredentialGuard(preToolPayload(call.name, call.args), env);
    assertDenied(res, call.name);
  }
});

test('REQ-SEC-164 credential-guard --via agy allows benign read_file, run_command, call_mcp_tool, and mcp_* calls with exit 0 and empty stdout', () => {
  const benignCalls: Array<{ name: string; args: Record<string, unknown> }> = [
    { name: 'read_file', args: { Path: '/synthetic/repo/README.md' } },
    { name: 'read_file', args: { Path: '/synthetic/repo/docs/engineering/credential-deny-rules.md' } },
    { name: 'read_file', args: { Path: '/synthetic/repo/tools/agent-hooks/src/credential-guard.ts' } },
    { name: 'run_command', args: { CommandLine: 'git status' } },
    { name: 'run_command', args: { CommandLine: 'npm run check' } },
    { name: 'run_command', args: { CommandLine: 'NODE_ENV=test node --test' } },
    {
      name: 'call_mcp_tool',
      args: { ServerName: 'github', ToolName: 'get_pull_request', Arguments: { owner: 'nobul-tech', repo: 'viewsesh', pull_number: 60 } },
    },
    { name: 'mcp_docs_search', args: { query: 'antigravity hooks', path: 'rfcs/0005-agent-harness.md' } },
  ];

  for (const call of benignCalls) {
    const res = runMainCapture(['--via', 'agy'], preToolPayload(call.name, call.args));
    assert.equal(res.exitCode, 0, `${call.name}: expected exit 0`);
    assert.equal(res.stdout, '', `${call.name}: expected empty stdout`);
    assert.equal(res.stderr, '', `${call.name}: expected empty stderr`);
  }
});

test('REQ-HRN-274 credential-guard --via agy catches malformed stdin and injected internal errors with sanitized exit-0 deny and remediation action', () => {
  const badInputs = [
    `{ "email": "${PLANTED_EMAIL}", "home": "${REAL_LIKE_MAC_HOME}/secret", bad`,
    '',
    '[]',
    JSON.stringify({ hookEventName: 'PreToolUse' }),
    JSON.stringify({ hookEventName: 'PreToolUse', toolCall: { id: '1', name: 'read_file', args: {} } }),
  ];

  for (const bad of badInputs) {
    const res = runMainCapture(['--via', 'agy'], bad);
    const parsed = assertDenied(res, `bad stdin ${JSON.stringify(bad.slice(0, 20))}`);
    const reason = String(parsed.reason);
    assert.match(reason, /internal error/i);
    assert.match(reason, /npm run check/);
    assert.match(reason, /inspect/i);
    assert.ok(!reason.includes(PLANTED_EMAIL));
    assert.ok(!reason.includes(REAL_LIKE_MAC_HOME));
    assert.ok(!reason.includes('"email"'));
  }

  const thrown = runMainCapture(['--via', 'agy'], () => {
    throw new Error(`read failure at ${REAL_LIKE_MAC_HOME}/x and ${REAL_LIKE_WIN_HOME}\\y for ${PLANTED_EMAIL}`);
  });
  const parsedThrown = assertDenied(thrown, 'injected internal error');
  const reason = String(parsedThrown.reason);
  assert.match(reason, /internal error/i);
  assert.match(reason, /npm run check/);
  assert.ok(!reason.includes(PLANTED_EMAIL));
  assert.ok(!reason.includes(REAL_LIKE_MAC_HOME));
  assert.ok(!reason.includes(REAL_LIKE_WIN_HOME));
});
