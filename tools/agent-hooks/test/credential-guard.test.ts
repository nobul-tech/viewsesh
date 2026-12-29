// Tests for Antigravity PreToolUse credential-guard (RFC-0004 REQ-SEC-164;
// RFC-0005 REQ-HRN-287, 274, 044; D7141-064, D40ff-001, D40ff-008).
//
// corpus-guard scans this file too, so home paths and emails are assembled at
// run time and never appear literally.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

test('REQ-SEC-164 credential-guard denies non-existent credential targets through parent symlinks, multi-level ancestor symlinks, and dangling leaf symlinks', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-sym-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realGeminiCfg = path.join(realHome, '.gemini', 'config');
  fs.mkdirSync(realGeminiCfg, { recursive: true });

  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  const linkHome = path.join(top, 'alias-home');
  fs.symlinkSync(realHome, linkHome, linkType);

  const linkGeminiCfg = path.join(top, 'alias-cfg');
  fs.symlinkSync(realGeminiCfg, linkGeminiCfg, linkType);

  const env = { HOME: realHome, USERPROFILE: realHome };

  // Non-existent targets under direct parent symlink and multi-level ancestor symlinks
  const symlinkedTargets: Array<[string, string]> = [
    ['parent symlink to ~/.npmrc', path.join(linkHome, '.npmrc')],
    ['multi-level ancestor symlink to ~/.ssh/new_key', path.join(linkHome, '.ssh', 'new_key')],
    ['multi-level ancestor symlink to ~/.aws/nested/credentials', path.join(linkHome, '.aws', 'nested', 'credentials')],
    ['parent symlink to .gemini/config/config.json', path.join(linkGeminiCfg, 'config.json')],
  ];

  for (const [label, target] of symlinkedTargets) {
    assert.equal(fs.existsSync(target), false, `${label}: target must be non-existent on disk`);
    const readRes = runCredentialGuard(preToolPayload('read_file', { Path: target }), env);
    const parsedRead = assertDenied(readRes, `read_file ${label}`);
    assert.match(String(parsedRead.reason), /REQ-SEC-164/);
    assert.equal(String(parsedRead.reason).includes(realHome), false, `${label}: must not leak resolved home path`);
    assert.equal(String(parsedRead.reason).includes(top), false, `${label}: must not leak temp dir path`);

    const cmdTarget = target.split(path.sep).join('/');
    const cmdRes = runCredentialGuard(preToolPayload('run_command', { CommandLine: `cat "${cmdTarget}"` }), env);
    assertDenied(cmdRes, `run_command ${label}`);
  }

  // Dangling leaf symlinks (absolute, relative, and targeting a parent-symlinked credential path)
  const danglingLinks: Array<[string, string, string]> = [
    ['dangling absolute leaf symlink to ~/.npmrc', path.join(realHome, '.npmrc'), path.join(top, 'innocent-abs.txt')],
    ['dangling relative leaf symlink to ~/.npmrc', path.join('synth-home', '.npmrc'), path.join(top, 'innocent-rel.txt')],
    ['dangling leaf symlink through parent symlink to ~/.npmrc', path.join(linkHome, '.npmrc'), path.join(top, 'innocent-nested.txt')],
  ];

  for (const [label, linkTarget, linkPath] of danglingLinks) {
    let created = false;
    try {
      fs.symlinkSync(linkTarget, linkPath, 'file');
      created = true;
    } catch (err) {
      if (process.platform !== 'win32' || (err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
    }
    if (!created) continue;
    assert.equal(fs.existsSync(linkPath), false, `${label}: dangling symlink must not exist when followed`);
    const res = runCredentialGuard(preToolPayload('read_file', { Path: linkPath }), env);
    const parsed = assertDenied(res, label);
    assert.match(String(parsed.reason), /REQ-SEC-164/);
    assert.equal(String(parsed.reason).includes(realHome), false, `${label}: must not leak resolved home path`);
  }

  // Benign non-existent path through the same symlinked home stays allowed
  const benignRes = runCredentialGuard(preToolPayload('read_file', { Path: path.join(linkHome, 'notes', 'readme.md') }), env);
  assert.equal(benignRes.exitCode, 0);
  assert.equal(benignRes.stdout, '');
  assert.equal(benignRes.stderr, '');
});

test('REQ-SEC-164 REQ-HRN-274 credential-guard --via agy denies write_file and edit_file on credential and parent-symlinked credential paths while allowing benign writes', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-write-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  fs.mkdirSync(realHome, { recursive: true });
  const linkHome = path.join(top, 'alias-home');
  fs.symlinkSync(realHome, linkHome, process.platform === 'win32' ? 'junction' : 'dir');

  const env = { HOME: realHome, USERPROFILE: realHome };
  const deniedPaths: Array<[string, string]> = [
    ['repo .env', '/synthetic/repo/.env'],
    ['repo PEM key', '/synthetic/repo/certs/server.pem'],
    ['home ~/.npmrc', '~/.npmrc'],
    ['expanded macOS ~/.aws/credentials', `${REAL_LIKE_MAC_HOME}/.aws/credentials`],
    ['expanded Windows ~/.ssh/config', `${REAL_LIKE_WIN_HOME}${BSL}.ssh${BSL}config`],
    ['parent-symlinked non-existent ~/.npmrc', path.join(linkHome, '.npmrc')],
    ['ancestor-symlinked non-existent ~/.ssh/new_key', path.join(linkHome, '.ssh', 'new_key')],
  ];

  for (const [label, target] of deniedPaths) {
    const writeRes = runCredentialGuard(preToolPayload('write_file', { Path: target, Content: 'synthetic\n' }), env);
    const parsedWrite = assertDenied(writeRes, `write_file ${label}`);
    assert.match(String(parsedWrite.reason), /REQ-SEC-164/);
    assert.equal(String(parsedWrite.reason).includes(realHome), false);
    assert.equal(String(parsedWrite.reason).includes(REAL_LIKE_MAC_HOME), false);
    assert.equal(String(parsedWrite.reason).includes(REAL_LIKE_WIN_HOME), false);

    const editRes = runCredentialGuard(preToolPayload('edit_file', { Path: target, Target: 'a', Replacement: 'b' }), env);
    const parsedEdit = assertDenied(editRes, `edit_file ${label}`);
    assert.match(String(parsedEdit.reason), /REQ-SEC-164/);
    assert.equal(String(parsedEdit.reason).includes(realHome), false);
    assert.equal(String(parsedEdit.reason).includes(REAL_LIKE_MAC_HOME), false);
    assert.equal(String(parsedEdit.reason).includes(REAL_LIKE_WIN_HOME), false);
  }

  // Missing Path on write_file and edit_file fails closed under REQ-HRN-274
  for (const toolName of ['write_file', 'edit_file'] as const) {
    const missingRes = runCredentialGuard(preToolPayload(toolName, {}), env);
    const parsedMissing = assertDenied(missingRes, `${toolName} missing Path`);
    assert.match(String(parsedMissing.reason), /internal error/i);
    assert.match(String(parsedMissing.reason), /npm run check/);
  }

  // Benign write_file and edit_file paths stay allowed
  for (const [toolName, args] of [
    ['write_file', { Path: '/synthetic/repo/README.md', Content: '# ok\n' }],
    ['edit_file', { Path: '/synthetic/repo/README.md', Target: 'a', Replacement: 'b' }],
    ['write_file', { Path: path.join(linkHome, 'notes.md'), Content: '# note\n' }],
    ['edit_file', { Path: path.join(linkHome, 'notes.md'), Target: 'a', Replacement: 'b' }],
  ] as const) {
    const res = runMainCapture(['--via', 'agy'], preToolPayload(toolName, args), env);
    assert.equal(res.exitCode, 0, `benign ${toolName} must exit 0`);
    assert.equal(res.stdout, '', `benign ${toolName} must emit empty stdout`);
    assert.equal(res.stderr, '', `benign ${toolName} must emit empty stderr`);
  }
});

test('REQ-SEC-164 REQ-HRN-274 REQ-HRN-071 credential-guard denies relative dangling symlinks behind symlinked parent dirs and fails closed on symlink loops or >40-hop chains', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-relsym-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const linkSub = path.join(work, 'link-sub');
  fs.symlinkSync(realSub, linkSub, dirLinkType);

  const env = { HOME: realHome, USERPROFILE: realHome };

  const tryFileSymlink = (target: string, linkPath: string): boolean => {
    try {
      fs.symlinkSync(target, linkPath, 'file');
      return true;
    } catch (err) {
      if (process.platform !== 'win32' || (err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
      return false;
    }
  };

  // Relative dangling symlink behind a symlinked parent dir: work/link-sub/dang -> ../.npmrc -> realHome/.npmrc
  const dangInSub = path.join(realSub, 'dang');
  const dangViaParent = path.join(linkSub, 'dang');
  if (tryFileSymlink('../.npmrc', dangInSub)) {
    assert.equal(fs.existsSync(path.join(realHome, '.npmrc')), false, 'target ~/.npmrc must not exist on disk');
    assert.equal(fs.existsSync(dangViaParent), false, 'dangling relative symlink must not exist when followed');

    const toolCases: Array<[string, string, Record<string, unknown>]> = [
      ['read_file', 'read_file', { Path: dangViaParent }],
      ['write_file', 'write_file', { Path: dangViaParent, Content: 'synthetic\n' }],
      ['edit_file', 'edit_file', { Path: dangViaParent, Target: 'a', Replacement: 'b' }],
      ['run_command', 'run_command', { CommandLine: `cat "${dangViaParent.split(path.sep).join('/')}"` }],
    ];
    for (const [label, toolName, args] of toolCases) {
      const res = runCredentialGuard(preToolPayload(toolName, args, work), env);
      const parsed = assertDenied(res, `${label} relative dangling symlink behind symlinked parent`);
      const reason = String(parsed.reason);
      assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
      assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
      assert.equal(reason.includes(top), false, `${label}: must not leak top`);
    }
  }

  // Symlink loop (loopA -> loopB -> loopA) fails closed under REQ-HRN-274
  const loopA = path.join(work, 'loopA');
  const loopB = path.join(work, 'loopB');
  if (tryFileSymlink(loopB, loopA) && tryFileSymlink(loopA, loopB)) {
    for (const [toolName, args] of [
      ['write_file', { Path: loopA, Content: 'synthetic\n' }],
      ['read_file', { Path: loopA }],
    ] as const) {
      const res = runCredentialGuard(preToolPayload(toolName, args, work), env);
      const parsed = assertDenied(res, `${toolName} symlink loop`);
      const reason = String(parsed.reason);
      assert.match(reason, /REQ-HRN-274/, `${toolName} symlink loop: must cite REQ-HRN-274`);
      assert.match(reason, /symlink|loop|hop/i, `${toolName} symlink loop: must mention symlink, loop, or hop`);
      assert.match(reason, /npm run check/, `${toolName} symlink loop: must include npm run check action`);
      assert.equal(reason.includes(top), false, `${toolName} symlink loop: must not leak top`);
      assert.equal(reason.includes(realHome), false, `${toolName} symlink loop: must not leak realHome`);
    }
  }

  // 17-hop dangling symlink chain (h1 -> ... -> h17 -> <realHome>/.npmrc) resolves and denies under REQ-SEC-164
  const chain17Dir = path.join(work, 'chain17');
  fs.mkdirSync(chain17Dir, { recursive: true });
  let chain17Ready = tryFileSymlink(path.join(realHome, '.npmrc'), path.join(chain17Dir, 'h17'));
  for (let i = 16; chain17Ready && i >= 1; i--) {
    chain17Ready = tryFileSymlink(path.join(chain17Dir, `h${i + 1}`), path.join(chain17Dir, `h${i}`));
  }
  if (chain17Ready) {
    const res = runCredentialGuard(preToolPayload('write_file', { Path: path.join(chain17Dir, 'h1'), Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, 'write_file 17-hop dangling symlink to ~/.npmrc');
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, '17-hop chain: must cite REQ-SEC-164');
    assert.ok(reason.includes('~/.npmrc'), '17-hop chain: must cite ~/.npmrc rule');
    assert.equal(reason.includes(realHome), false, '17-hop chain: must not leak realHome');
    assert.equal(reason.includes(top), false, '17-hop chain: must not leak top');
  }

  // 41-hop dangling symlink chain (c1 -> ... -> c41 -> <top>/benign.txt) exceeds MAX_SYMLINK_HOPS = 40 and fails closed
  const chain41Dir = path.join(work, 'chain41');
  fs.mkdirSync(chain41Dir, { recursive: true });
  let chain41Ready = tryFileSymlink(path.join(top, 'benign.txt'), path.join(chain41Dir, 'c41'));
  for (let i = 40; chain41Ready && i >= 1; i--) {
    chain41Ready = tryFileSymlink(path.join(chain41Dir, `c${i + 1}`), path.join(chain41Dir, `c${i}`));
  }
  if (chain41Ready) {
    const res = runCredentialGuard(preToolPayload('write_file', { Path: path.join(chain41Dir, 'c1'), Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, 'write_file 41-hop dangling symlink chain');
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-274/, '41-hop chain: must cite REQ-HRN-274');
    assert.match(reason, /symlink|hop/i, '41-hop chain: must mention symlink or hop limit');
    assert.match(reason, /npm run check/, '41-hop chain: must include npm run check action');
    assert.equal(reason.includes(top), false, '41-hop chain: must not leak top');
    assert.equal(reason.includes(realHome), false, '41-hop chain: must not leak realHome');
  }
});
