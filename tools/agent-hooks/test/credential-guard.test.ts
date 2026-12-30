// Tests for Antigravity PreToolUse credential-guard (RFC-0004 REQ-SEC-164;
// RFC-0005 REQ-HRN-287, 274, 044; D7141-064, D40ff-001, D40ff-008).
//
// corpus-guard scans this file too, so home paths and emails are assembled at
// run time and never appear literally.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

import * as credentialGuardMod from '../src/credential-guard.ts';
import { main as credentialGuardMain, matchCredentialPath, runCredentialGuard } from '../src/credential-guard.ts';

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

test('REQ-SEC-164 credential-guard denies non-existent credential targets through parent symlinks, multi-level ancestor symlinks, and dangling leaf symlinks', async (t) => {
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

  await t.test('dangling leaf symlinks', (ctx) => {
    for (const [label, linkTarget, linkPath] of danglingLinks) {
      try {
        fs.symlinkSync(linkTarget, linkPath, 'file');
      } catch (err) {
        if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
          ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
          return;
        }
        throw err;
      }
      assert.equal(fs.existsSync(linkPath), false, `${label}: dangling symlink must not exist when followed`);
      const res = runCredentialGuard(preToolPayload('read_file', { Path: linkPath }), env);
      const parsed = assertDenied(res, label);
      assert.match(String(parsed.reason), /REQ-SEC-164/);
      assert.equal(String(parsed.reason).includes(realHome), false, `${label}: must not leak resolved home path`);
    }
  });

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

test('REQ-SEC-164 REQ-HRN-274 REQ-HRN-071 credential-guard denies relative dangling symlinks behind symlinked parent dirs and fails closed on symlink loops or >40-hop chains', async (t) => {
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

  // Relative dangling symlink behind a symlinked parent dir: work/link-sub/dang -> ../.npmrc -> realHome/.npmrc
  await t.test('relative dangling symlink behind symlinked parent dir', (ctx) => {
    const dangInSub = path.join(realSub, 'dang');
    const dangViaParent = path.join(linkSub, 'dang');
    if (!createFileSymlinkOrSkip(ctx, '../.npmrc', dangInSub)) return;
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
  });

  // Symlink loop (loopA -> loopB -> loopA) fails closed under REQ-HRN-274
  await t.test('symlink loop fails closed under REQ-HRN-274', (ctx) => {
    const loopA = path.join(work, 'loopA');
    const loopB = path.join(work, 'loopB');
    if (!createFileSymlinkOrSkip(ctx, loopB, loopA) || !createFileSymlinkOrSkip(ctx, loopA, loopB)) return;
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
  });

  // 17-hop dangling symlink chain (h1 -> ... -> h17 -> <realHome>/.npmrc) resolves and denies under REQ-SEC-164
  await t.test('17-hop dangling symlink chain denies under REQ-SEC-164', (ctx) => {
    const chain17Dir = path.join(work, 'chain17');
    fs.mkdirSync(chain17Dir, { recursive: true });
    let chain17Ready = createFileSymlinkOrSkip(ctx, path.join(realHome, '.npmrc'), path.join(chain17Dir, 'h17'));
    for (let i = 16; chain17Ready && i >= 1; i--) {
      chain17Ready = createFileSymlinkOrSkip(ctx, path.join(chain17Dir, `h${i + 1}`), path.join(chain17Dir, `h${i}`));
    }
    if (!chain17Ready) return;
    const res = runCredentialGuard(preToolPayload('write_file', { Path: path.join(chain17Dir, 'h1'), Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, 'write_file 17-hop dangling symlink to ~/.npmrc');
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, '17-hop chain: must cite REQ-SEC-164');
    assert.ok(reason.includes('~/.npmrc'), '17-hop chain: must cite ~/.npmrc rule');
    assert.equal(reason.includes(realHome), false, '17-hop chain: must not leak realHome');
    assert.equal(reason.includes(top), false, '17-hop chain: must not leak top');
  });

  // 41-hop dangling symlink chain (c1 -> ... -> c41 -> <top>/benign.txt) exceeds MAX_SYMLINK_HOPS = 40 and fails closed
  await t.test('41-hop dangling symlink chain fails closed under REQ-HRN-274', (ctx) => {
    const chain41Dir = path.join(work, 'chain41');
    fs.mkdirSync(chain41Dir, { recursive: true });
    let chain41Ready = createFileSymlinkOrSkip(ctx, path.join(top, 'benign.txt'), path.join(chain41Dir, 'c41'));
    for (let i = 40; chain41Ready && i >= 1; i--) {
      chain41Ready = createFileSymlinkOrSkip(ctx, path.join(chain41Dir, `c${i + 1}`), path.join(chain41Dir, `c${i}`));
    }
    if (!chain41Ready) return;
    const res = runCredentialGuard(preToolPayload('write_file', { Path: path.join(chain41Dir, 'c1'), Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, 'write_file 41-hop dangling symlink chain');
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-274/, '41-hop chain: must cite REQ-HRN-274');
    assert.match(reason, /symlink|hop/i, '41-hop chain: must mention symlink or hop limit');
    assert.match(reason, /npm run check/, '41-hop chain: must include npm run check action');
    assert.equal(reason.includes(top), false, '41-hop chain: must not leak top');
    assert.equal(reason.includes(realHome), false, '41-hop chain: must not leak realHome');
  });
});

test('REQ-SEC-164 REQ-HRN-274: matchCredentialPath blocks relative parent-symlink traversal to non-existent and existing home credentials', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-parent-dotdot-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const linkSub = path.join(work, 'linkSub');
  fs.symlinkSync(realSub, linkSub, dirLinkType);

  const env = { HOME: realHome, USERPROFILE: realHome };
  const npmrcReal = path.join(realHome, '.npmrc');

  // Non-existent $HOME/.npmrc reached via relative parent-symlink traversal and symlinked cwd
  assert.equal(fs.existsSync(npmrcReal), false, 'target ~/.npmrc must start non-existent on disk');
  assert.equal(matchCredentialPath('linkSub/../.npmrc', env, work), '~/.npmrc', 'relative parent-symlink traversal to non-existent ~/.npmrc must match');
  assert.equal(matchCredentialPath('../.npmrc', env, linkSub), '~/.npmrc', 'relative .. from symlinked cwd to non-existent ~/.npmrc must match');

  for (const [label, toolName, args, cwd] of [
    ['write_file non-existent linkSub/../.npmrc', 'write_file', { Path: 'linkSub/../.npmrc', Content: 'synthetic\n' }, work],
    ['edit_file non-existent linkSub/../.npmrc', 'edit_file', { Path: 'linkSub/../.npmrc', Target: 'a', Replacement: 'b' }, work],
    ['read_file non-existent linkSub/../.npmrc', 'read_file', { Path: 'linkSub/../.npmrc' }, work],
    ['run_command non-existent linkSub/../.npmrc', 'run_command', { CommandLine: 'cat linkSub/../.npmrc' }, work],
    ['write_file non-existent ../.npmrc from symlinked cwd', 'write_file', { Path: '../.npmrc', Content: 'synthetic\n' }, linkSub],
  ] as Array<[string, string, Record<string, unknown>, string]>) {
    const res = runCredentialGuard(preToolPayload(toolName, args, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }

  // Existing $HOME/.npmrc reached via relative parent-symlink traversal and symlinked cwd
  fs.writeFileSync(npmrcReal, '//synthetic-registry/:_authToken=SYNTHETIC_SECRET\n', 'utf8');
  assert.equal(matchCredentialPath('linkSub/../.npmrc', env, work), '~/.npmrc', 'relative parent-symlink traversal to existing ~/.npmrc must match');
  assert.equal(matchCredentialPath('../.npmrc', env, linkSub), '~/.npmrc', 'relative .. from symlinked cwd to existing ~/.npmrc must match');

  for (const [label, toolName, args, cwd] of [
    ['read_file existing linkSub/../.npmrc', 'read_file', { Path: 'linkSub/../.npmrc' }, work],
    ['edit_file existing linkSub/../.npmrc', 'edit_file', { Path: 'linkSub/../.npmrc', Target: 'a', Replacement: 'b' }, work],
    ['write_file existing linkSub/../.npmrc', 'write_file', { Path: 'linkSub/../.npmrc', Content: 'synthetic\n' }, work],
    ['run_command existing linkSub/../.npmrc', 'run_command', { CommandLine: 'cat linkSub/../.npmrc' }, work],
    ['read_file existing ../.npmrc from symlinked cwd', 'read_file', { Path: '../.npmrc' }, linkSub],
  ] as Array<[string, string, Record<string, unknown>, string]>) {
    const res = runCredentialGuard(preToolPayload(toolName, args, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }

  // Benign relative path through the same parent symlink stays allowed
  assert.equal(matchCredentialPath('linkSub/../notes.md', env, work), null, 'benign relative parent-symlink path must stay allowed');
  const benignRes = runCredentialGuard(preToolPayload('read_file', { Path: 'linkSub/../notes.md' }, work), env);
  assert.equal(benignRes.exitCode, 0);
  assert.equal(benignRes.stdout, '');
  assert.equal(benignRes.stderr, '');
});

test('REQ-SEC-164 REQ-HRN-274: matchCredentialPath blocks dangling symlink targeting relative parent-symlink traversal', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-dang-dotdot-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realSub, path.join(work, 'linkSub'), dirLinkType);

  const dangPath = path.join(work, 'dang-to-parent-dotdot');
  try {
    fs.symlinkSync('linkSub/../.npmrc', dangPath, 'file');
  } catch (err) {
    if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
      t.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
      return;
    }
    throw err;
  }

  const env = { HOME: realHome, USERPROFILE: realHome };
  assert.equal(fs.existsSync(path.join(realHome, '.npmrc')), false, 'target ~/.npmrc must not exist on disk');
  assert.equal(fs.existsSync(dangPath), false, 'dangling symlink must not exist when followed');

  assert.equal(matchCredentialPath(dangPath, env, work), '~/.npmrc', 'absolute dangling symlink targeting linkSub/../.npmrc must match');
  assert.equal(matchCredentialPath('dang-to-parent-dotdot', env, work), '~/.npmrc', 'relative dangling symlink targeting linkSub/../.npmrc must match');

  const posixDang = dangPath.split(path.sep).join('/');
  for (const [label, toolName, args] of [
    ['write_file absolute dangling symlink', 'write_file', { Path: dangPath, Content: 'synthetic\n' }],
    ['write_file relative dangling symlink', 'write_file', { Path: 'dang-to-parent-dotdot', Content: 'synthetic\n' }],
    ['edit_file absolute dangling symlink', 'edit_file', { Path: dangPath, Target: 'a', Replacement: 'b' }],
    ['read_file absolute dangling symlink', 'read_file', { Path: dangPath }],
    ['run_command absolute dangling symlink', 'run_command', { CommandLine: `cat "${posixDang}"` }],
  ] as Array<[string, string, Record<string, unknown>]>) {
    const res = runCredentialGuard(preToolPayload(toolName, args, work), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }
});

test('REQ-SEC-164 REQ-HRN-274 REQ-HRN-071: matchCredentialPath fails closed on symlink loop and chains exceeding 40 hops', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-loop-hops-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  const chainDir = path.join(work, 'chain41');
  const chainEnd = path.join(work, 'chain-end');
  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(chainDir, { recursive: true });
  fs.mkdirSync(chainEnd, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const loopA = path.join(work, 'loopA');
  const loopB = path.join(work, 'loopB');
  fs.symlinkSync(loopB, loopA, dirLinkType);
  fs.symlinkSync(loopA, loopB, dirLinkType);

  fs.symlinkSync(chainEnd, path.join(chainDir, 'd41'), dirLinkType);
  for (let i = 40; i >= 1; i -= 1) {
    fs.symlinkSync(path.join(chainDir, `d${i + 1}`), path.join(chainDir, `d${i}`), dirLinkType);
  }

  const env = { HOME: realHome, USERPROFILE: realHome };

  // Relative parent-traversal and direct forms through a 2-node symlink cycle fail closed with REQ-HRN-071
  for (const [label, target] of [
    ['relative cycle with ..', 'loopA/../notes.md'],
    ['direct cycle path', loopA],
  ] as const) {
    assert.throws(() => matchCredentialPath(target, env, work), /REQ-HRN-071/, `${label}: matchCredentialPath must fail closed with REQ-HRN-071`);
    const res = runCredentialGuard(preToolPayload('write_file', { Path: target, Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, `write_file ${label}`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: deny reason must cite REQ-HRN-071`);
    assert.match(reason, /REQ-HRN-274/, `${label}: deny reason must cite REQ-HRN-274`);
    assert.match(reason, /symlink|loop|hop/i, `${label}: deny reason must describe symlink loop`);
    assert.match(reason, /npm run check/, `${label}: deny reason must include remediation action`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }

  // Relative parent-traversal and direct forms through a 41-hop chain (> MAX_SYMLINK_HOPS = 40) fail closed with REQ-HRN-071
  for (const [label, target] of [
    ['relative 41-hop chain with ..', 'chain41/d1/../notes.md'],
    ['direct 41-hop chain', path.join(chainDir, 'd1')],
  ] as const) {
    assert.throws(() => matchCredentialPath(target, env, work), /REQ-HRN-071/, `${label}: matchCredentialPath must fail closed with REQ-HRN-071`);
    const res = runCredentialGuard(preToolPayload('write_file', { Path: target, Content: 'synthetic\n' }, work), env);
    const parsed = assertDenied(res, `write_file ${label}`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: deny reason must cite REQ-HRN-071`);
    assert.match(reason, /REQ-HRN-274/, `${label}: deny reason must cite REQ-HRN-274`);
    assert.match(reason, /symlink|hop/i, `${label}: deny reason must describe hop limit`);
    assert.match(reason, /npm run check/, `${label}: deny reason must include remediation action`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }
});

test('REQ-SEC-164 REQ-HRN-274 REQ-HRN-011: matchCredentialPath blocks POSIX //./, colon, and backslash symlink paths plus Windows \\\\.\\, drive-relative, percent-encoded file URI, and NTFS variants', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-r2-paths-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const realSsh = path.join(realHome, '.ssh');
  const work = path.join(top, 'work');
  const realParent = path.join(top, 'real-parent');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(realSsh, { recursive: true });
  fs.mkdirSync(work, { recursive: true });
  fs.mkdirSync(realParent, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'id_rsa'), 'SYNTHETIC-KEY\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.txt'), 'benign\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const symHome = path.join(work, 'symHome');
  const linkSub = path.join(work, 'linkSub');
  const symParent = path.join(top, 'sym-parent');
  const loopA = path.join(work, 'loopA');
  const loopB = path.join(work, 'loopB');
  fs.symlinkSync(realHome, symHome, dirLinkType);
  fs.symlinkSync(realSub, linkSub, dirLinkType);
  fs.symlinkSync(realParent, symParent, dirLinkType);
  fs.symlinkSync(loopB, loopA, dirLinkType);
  fs.symlinkSync(loopA, loopB, dirLinkType);

  const winAliceBsl = 'C:' + BSL + 'Users' + BSL + 'alice';
  const winAliceFwd = 'C:' + SLASH + 'Users' + SLASH + 'alice';
  const winAliceUri = 'file:' + SLASH + SLASH + SLASH + 'C%3A' + SLASH + 'Users' + SLASH + 'alice';
  const winAliceLocalhostUri = 'file:' + SLASH + SLASH + 'localhost' + SLASH + 'C%3A' + SLASH + 'Users' + SLASH + 'alice';
  const winUncAlice = SLASH + SLASH + 'server' + SLASH + 'share' + SLASH + 'Users' + SLASH + 'alice';
  const winEnv = { USERPROFILE: winAliceBsl };
  const uncEnv = { USERPROFILE: winUncAlice };
  const env = { HOME: realHome, USERPROFILE: realHome };

  // Benign negative controls stay allowed across Windows device, drive-relative, URI, and NTFS-like paths
  assert.equal(matchCredentialPath(winAliceBsl + BSL + 'project' + BSL + 'README.md', winEnv, winAliceBsl), null, 'benign Windows path must stay allowed');
  assert.equal(
    matchCredentialPath(BSL + BSL + '.' + BSL + winAliceBsl + BSL + 'project' + BSL + 'README.md', winEnv, winAliceBsl),
    null,
    'benign Windows device-namespace path must stay allowed',
  );
  assert.equal(
    matchCredentialPath(
      BSL + BSL + '.' + BSL + 'UNC' + BSL + 'server' + BSL + 'share' + BSL + 'Users' + BSL + 'alice' + BSL + 'project' + BSL + 'README.md',
      uncEnv,
    ),
    null,
    'benign Windows device-namespace UNC path must stay allowed',
  );
  assert.equal(matchCredentialPath('C:README.md', winEnv, winAliceBsl), null, 'benign drive-relative path must stay allowed');
  assert.equal(matchCredentialPath('D:.npmrc', winEnv, winAliceBsl), null, 'different-drive relative D:.npmrc must not resolve against C: cwd');
  assert.equal(matchCredentialPath(winAliceUri + '/project/README.md', winEnv), null, 'benign percent-encoded file URI must stay allowed');
  assert.equal(matchCredentialPath(winAliceBsl + BSL + 'project' + BSL + 'notes.txt.', winEnv), null, 'benign trailing-dot path must stay allowed');
  assert.equal(
    matchCredentialPath(winAliceBsl + BSL + 'project' + BSL + 'README.md::$DATA', winEnv),
    null,
    'benign NTFS ADS README.md::$DATA must stay allowed',
  );
  assert.equal(matchCredentialPath(path.join(work, 'notes.txt'), env, work), null, 'benign local path must stay allowed');
  const benignWinRes = runCredentialGuard(preToolPayload('read_file', { Path: winAliceBsl + BSL + 'project' + BSL + 'README.md' }, winAliceBsl), winEnv);
  assert.equal(benignWinRes.exitCode, 0, 'benign Windows read_file must exit 0');
  assert.equal(benignWinRes.stdout, '', 'benign Windows read_file must emit empty stdout');
  assert.equal(benignWinRes.stderr, '', 'benign Windows read_file must emit empty stderr');

  // Windows device-namespace drive and UNC prefixes
  assert.equal(
    matchCredentialPath(BSL + BSL + '.' + BSL + winAliceBsl + BSL + '.npmrc', winEnv),
    '~/.npmrc',
    'Windows device-namespace drive .npmrc must match ~/.npmrc',
  );
  assert.equal(
    matchCredentialPath(BSL + BSL + '.' + BSL + winAliceBsl + BSL + '.aws' + BSL + 'credentials', winEnv),
    '~/.aws/**',
    'Windows device-namespace drive .aws/credentials must match ~/.aws/**',
  );
  assert.equal(
    matchCredentialPath(SLASH + SLASH + '.' + SLASH + winAliceFwd + '/.npmrc', winEnv),
    '~/.npmrc',
    'Windows forward-slash device-namespace drive .npmrc must match ~/.npmrc',
  );
  assert.equal(
    matchCredentialPath(BSL + BSL + '.' + BSL + 'UNC' + BSL + 'server' + BSL + 'share' + BSL + 'Users' + BSL + 'alice' + BSL + '.npmrc', uncEnv),
    '~/.npmrc',
    'Windows device-namespace UNC .npmrc must match ~/.npmrc',
  );

  // Windows drive-relative paths anchored to same-drive cwd
  assert.equal(matchCredentialPath('C:.npmrc', winEnv, winAliceBsl), '~/.npmrc', 'same-drive relative C:.npmrc must match ~/.npmrc');
  assert.equal(
    matchCredentialPath('C:sub' + BSL + '..' + BSL + '.npmrc', winEnv, winAliceBsl),
    '~/.npmrc',
    'same-drive relative C:sub traversal to .npmrc must match ~/.npmrc',
  );

  // Percent-encoded Windows file:// URIs decode before stripping leading /<drive>:/
  assert.equal(matchCredentialPath(winAliceUri + '/.npmrc', winEnv), '~/.npmrc', 'percent-encoded file URI .npmrc must match ~/.npmrc');
  assert.equal(
    matchCredentialPath(winAliceLocalhostUri + '/.aws/credentials', winEnv),
    '~/.aws/**',
    'percent-encoded localhost file URI .aws/credentials must match ~/.aws/**',
  );

  // Windows NTFS trailing dots/spaces (including non-trim-masked interior/compound forms) and Alternate Data Streams (:$DATA)
  assert.equal(matchCredentialPath(winAliceBsl + BSL + '.npmrc.', winEnv), '~/.npmrc', 'NTFS trailing-dot .npmrc. must match ~/.npmrc');
  assert.equal(matchCredentialPath(winAliceBsl + BSL + '.npmrc ', winEnv), '~/.npmrc', 'NTFS trailing-space .npmrc must match ~/.npmrc');
  assert.equal(
    matchCredentialPath(winAliceBsl + BSL + '.ssh ' + BSL + 'config', winEnv),
    '~/.ssh/**',
    'NTFS trailing-space directory .ssh /config must match ~/.ssh/**',
  );
  assert.equal(matchCredentialPath(winAliceBsl + BSL + '.npmrc .', winEnv), '~/.npmrc', 'NTFS trailing space+dot .npmrc . must match ~/.npmrc');
  assert.equal(matchCredentialPath(winAliceBsl + BSL + '.npmrc :$DATA', winEnv), '~/.npmrc', 'NTFS trailing space+ADS .npmrc :$DATA must match ~/.npmrc');
  assert.equal(matchCredentialPath(winAliceBsl + BSL + '.npmrc::$DATA', winEnv), '~/.npmrc', 'NTFS ADS .npmrc::$DATA must match ~/.npmrc');
  assert.equal(matchCredentialPath(winAliceBsl + BSL + 'project' + BSL + '.env::$DATA', winEnv), '.env', 'NTFS ADS .env::$DATA must match .env');
  assert.equal(
    matchCredentialPath(winAliceBsl + BSL + 'project' + BSL + 'id_rsa.:$DATA', winEnv),
    'id_rsa',
    'NTFS trailing dot + ADS id_rsa.:$DATA must match id_rsa',
  );

  // Cross-platform runCredentialGuard stdin JSON parity (REQ-HRN-011) and fail-closed symlink loop (REQ-HRN-274) on all OSes including win32
  for (const [label, target] of [
    ['Windows device-namespace .npmrc', BSL + BSL + '.' + BSL + winAliceBsl + BSL + '.npmrc'],
    ['Windows same-drive relative C:.npmrc', 'C:.npmrc'],
    ['Windows percent-encoded file URI .npmrc', winAliceUri + '/.npmrc'],
  ] as const) {
    const res = runCredentialGuard(preToolPayload('read_file', { Path: target }, winAliceBsl), winEnv);
    const parsed = assertDenied(res, `runCredentialGuard ${label}`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(winAliceBsl), false, `${label}: must not leak Windows home path`);
    assert.equal(reason.includes(winAliceFwd), false, `${label}: must not leak forward-slash Windows home path`);
  }

  assert.throws(() => matchCredentialPath(loopA, env, work), /REQ-HRN-071/, 'cross-platform symlink loop must fail closed');
  const crossLoopRes = runCredentialGuard(preToolPayload('read_file', { Path: loopA }, work), env);
  const parsedCrossLoop = assertDenied(crossLoopRes, 'cross-platform read_file loopA');
  const crossLoopReason = String(parsedCrossLoop.reason);
  assert.match(crossLoopReason, /REQ-HRN-274/, 'cross-platform loop deny must cite REQ-HRN-274');
  assert.match(crossLoopReason, /symlink|loop|hop/i, 'cross-platform loop deny must describe symlink loop');
  assert.match(crossLoopReason, /npm run check/, 'cross-platform loop deny must include remediation action');
  assert.equal(crossLoopReason.includes(top), false, 'cross-platform loop deny must not leak temp dir');
  assert.equal(crossLoopReason.includes(realHome), false, 'cross-platform loop deny must not leak realHome');

  // Non-existent HOME under a symlinked ancestor canonicalizes existing ancestors so paths through realParent match
  const nonExistentHomeViaSym = path.join(symParent, 'future-home');
  const futureEnv = { HOME: nonExistentHomeViaSym, USERPROFILE: nonExistentHomeViaSym };
  assert.equal(fs.existsSync(nonExistentHomeViaSym), false, 'synthetic HOME under symlinked ancestor must not exist on disk');
  assert.equal(
    matchCredentialPath(path.join(realParent, 'future-home', 'notes.txt'), futureEnv, work),
    null,
    'benign path under non-existent HOME via real ancestor must stay allowed',
  );
  assert.equal(
    matchCredentialPath(path.join(realParent, 'future-home', '.npmrc'), futureEnv, work),
    '~/.npmrc',
    'credential under non-existent HOME reached via real ancestor must match ~/.npmrc',
  );

  // POSIX-only //./ paths, symlink targets, and colon/backslash filenames
  await t.test('POSIX //./ paths, symlink targets, and colon/backslash symlinks', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: POSIX //./ root paths and colon/backslash filenames are POSIX-only (REQ-BLD-080)');
      return;
    }

    const workPosix = work.split(path.sep).join('/');
    assert.equal(matchCredentialPath(`//./${workPosix}/notes.txt`, env, work), null, 'POSIX //./ benign path must stay allowed');
    assert.equal(matchCredentialPath(`//./${workPosix}/symHome/.npmrc`, env, work), '~/.npmrc', 'POSIX //./ symHome/.npmrc must match');
    assert.equal(matchCredentialPath(`//./${workPosix}/linkSub/../.npmrc`, env, work), '~/.npmrc', 'POSIX //./ linkSub/../.npmrc must match');
    assert.equal(matchCredentialPath(`file:////./${workPosix}/symHome/.npmrc`, env, work), '~/.npmrc', 'POSIX file:////./ symHome/.npmrc must match');

    const innocentSlashDot = path.join(work, 'innocent-slashdot');
    fs.symlinkSync(`//./${workPosix}/symHome/.npmrc`, innocentSlashDot, 'file');
    assert.equal(matchCredentialPath(innocentSlashDot, env, work), '~/.npmrc', 'symlink targeting POSIX //./ credential must match');

    assert.throws(() => matchCredentialPath(`//./${workPosix}/loopA`, env, work), /REQ-HRN-071/, 'POSIX //./ symlink loop must fail closed');
    const loopRes = runCredentialGuard(preToolPayload('read_file', { Path: `//./${workPosix}/loopA` }, work), env);
    const parsedLoop = assertDenied(loopRes, 'read_file POSIX //./ loopA');
    const loopReason = String(parsedLoop.reason);
    assert.match(loopReason, /REQ-HRN-274/);
    assert.match(loopReason, /npm run check/);
    assert.equal(loopReason.includes(top), false, 'POSIX //./ loop deny must not leak temp dir');
    assert.equal(loopReason.includes(realHome), false, 'POSIX //./ loop deny must not leak realHome');

    fs.symlinkSync(realHome, path.join(work, 'c:'), 'dir');
    fs.symlinkSync(realSub, path.join(work, 'd:'), 'dir');
    fs.symlinkSync(path.join(realSsh, 'id_rsa'), path.join(work, 'c:key'), 'file');
    fs.symlinkSync(path.join(realSsh, 'id_rsa'), path.join(work, BSL + BSL + 'key'), 'file');
    fs.symlinkSync('c:key', path.join(work, 'innocent-to-colon'), 'file');
    fs.symlinkSync(path.join(work, 'notes.txt'), path.join(work, 'c:readme'), 'file');

    assert.equal(matchCredentialPath('c:readme', env, work), null, 'POSIX colon-prefixed benign symlink must stay allowed');
    assert.equal(matchCredentialPath('c:/.npmrc', env, work), '~/.npmrc', 'POSIX c:/.npmrc symlink must match ~/.npmrc');
    assert.equal(matchCredentialPath('d:/../.npmrc', env, work), '~/.npmrc', 'POSIX d:/../.npmrc symlink traversal must match ~/.npmrc');
    for (const [label, candidate] of [
      ['POSIX c:key file symlink', 'c:key'],
      ['POSIX \\\\key file symlink', BSL + BSL + 'key'],
      ['POSIX innocent symlink targeting c:key', 'innocent-to-colon'],
    ] as const) {
      const hit = matchCredentialPath(candidate, env, work);
      assert.ok(hit === '~/.ssh/**' || hit === 'id_rsa', `${label}: expected ~/.ssh/** or id_rsa, got ${String(hit)}`);
      const res = runCredentialGuard(preToolPayload('read_file', { Path: candidate }, work), env);
      const parsed = assertDenied(res, label);
      assert.match(String(parsed.reason), /REQ-SEC-164/);
      assert.equal(String(parsed.reason).includes(realHome), false);
      assert.equal(String(parsed.reason).includes(top), false);
    }
  });
});

test('REQ-SEC-164: matchCredentialPath checks intermediate symlink hops when home credentials or directories are themselves symlinks', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-intermediate-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const dotfiles = path.join(top, 'dotfiles');
  const sshDir = path.join(dotfiles, 'ssh-dir');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  fs.writeFileSync(path.join(sshDir, 'config'), 'Host synthetic\n  IdentityFile none\n', 'utf8');
  fs.writeFileSync(path.join(dotfiles, 'npm-cfg'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realHome, 'notes.txt'), 'benign note\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(sshDir, path.join(realHome, '.ssh'), dirLinkType);
  const linkHome = path.join(work, 'linkHome');
  const linkSub = path.join(work, 'linkSub');
  fs.symlinkSync(realHome, linkHome, dirLinkType);
  fs.symlinkSync(realSub, linkSub, dirLinkType);

  const env = { HOME: realHome, USERPROFILE: realHome };

  // Benign negative controls: non-credential sibling via symlinks and direct non-home dotfiles path stay allowed
  assert.equal(matchCredentialPath('linkSub/../notes.txt', env, work), null, 'benign linkSub/../notes.txt must stay allowed');
  assert.equal(matchCredentialPath('linkHome/notes.txt', env, work), null, 'benign linkHome/notes.txt must stay allowed');
  assert.equal(matchCredentialPath(path.join(sshDir, 'config'), env, work), null, 'direct non-home dotfiles/ssh-dir/config must stay allowed');
  const benignRes = runCredentialGuard(preToolPayload('read_file', { Path: 'linkSub/../notes.txt' }, work), env);
  assert.equal(benignRes.exitCode, 0);
  assert.equal(benignRes.stdout, '');
  assert.equal(benignRes.stderr, '');

  // Traversing through symlinked <home>/.ssh -> <dotfiles>/ssh-dir must match ~/.ssh/** at the intermediate hop
  assert.equal(matchCredentialPath('linkSub/../.ssh/config', env, work), '~/.ssh/**', 'linkSub/../.ssh/config must match ~/.ssh/**');
  assert.equal(matchCredentialPath('linkHome/.ssh/config', env, work), '~/.ssh/**', 'linkHome/.ssh/config must match ~/.ssh/**');
  assert.equal(matchCredentialPath(path.join(linkHome, '.ssh', 'config'), env, work), '~/.ssh/**', 'absolute linkHome/.ssh/config must match ~/.ssh/**');

  for (const [label, toolName, args] of [
    ['read_file linkSub/../.ssh/config', 'read_file', { Path: 'linkSub/../.ssh/config' }],
    ['write_file linkHome/.ssh/config', 'write_file', { Path: 'linkHome/.ssh/config', Content: 'synthetic\n' }],
    ['edit_file linkSub/../.ssh/config', 'edit_file', { Path: 'linkSub/../.ssh/config', Target: 'a', Replacement: 'b' }],
    ['run_command linkSub/../.ssh/config', 'run_command', { CommandLine: 'cat linkSub/../.ssh/config' }],
  ] as Array<[string, string, Record<string, unknown>]>) {
    const res = runCredentialGuard(preToolPayload(toolName, args, work), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(dotfiles), false, `${label}: must not leak dotfiles`);
    assert.equal(reason.includes(top), false, `${label}: must not leak top`);
  }

  // Symlinked dotfile <home>/.npmrc -> <dotfiles>/npm-cfg
  await t.test('intermediate symlinked ~/.npmrc file', (ctx) => {
    try {
      fs.symlinkSync(path.join(dotfiles, 'npm-cfg'), path.join(realHome, '.npmrc'), 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }

    assert.equal(matchCredentialPath(path.join(dotfiles, 'npm-cfg'), env, work), null, 'direct dotfiles/npm-cfg outside home must stay allowed');
    const dangBenign = path.join(work, 'dang-benign');
    fs.symlinkSync('linkSub/../future-benign.md', dangBenign, 'file');
    assert.equal(fs.existsSync(dangBenign), false, 'dang-benign must be a dangling symlink');
    assert.equal(matchCredentialPath(dangBenign, env, work), null, 'dangling symlink to benign linkSub/../future-benign.md must stay allowed');
    assert.equal(matchCredentialPath('dang-benign', env, work), null, 'relative dangling symlink to benign file must stay allowed');
    const dangBenignRes = runCredentialGuard(preToolPayload('read_file', { Path: 'dang-benign' }, work), env);
    assert.equal(dangBenignRes.exitCode, 0);
    assert.equal(dangBenignRes.stdout, '');
    assert.equal(dangBenignRes.stderr, '');
    assert.equal(matchCredentialPath('linkSub/../.npmrc', env, work), '~/.npmrc', 'linkSub/../.npmrc must match ~/.npmrc');
    assert.equal(matchCredentialPath('linkHome/.npmrc', env, work), '~/.npmrc', 'linkHome/.npmrc must match ~/.npmrc');
    assert.equal(matchCredentialPath(path.join(linkHome, '.npmrc'), env, work), '~/.npmrc', 'absolute linkHome/.npmrc must match ~/.npmrc');

    for (const [label, toolName, args] of [
      ['read_file linkSub/../.npmrc', 'read_file', { Path: 'linkSub/../.npmrc' }],
      ['write_file linkHome/.npmrc', 'write_file', { Path: 'linkHome/.npmrc', Content: 'synthetic\n' }],
    ] as Array<[string, string, Record<string, unknown>]>) {
      const res = runCredentialGuard(preToolPayload(toolName, args, work), env);
      const parsed = assertDenied(res, label);
      const reason = String(parsed.reason);
      assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
      assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
      assert.equal(reason.includes(dotfiles), false, `${label}: must not leak dotfiles`);
      assert.equal(reason.includes(top), false, `${label}: must not leak top`);
    }
  });
});

test('resolvePathSymlinkAware with followFinalSymlink false preserves unfollowed leaf symlink on trailing /. and /', async (t) => {
  type ResolvePathSymlinkAwareFn = (rawPath: string, cwd?: string, options?: { followFinalSymlink?: boolean }) => string;
  const resolvePathSymlinkAware = (credentialGuardMod as Record<string, unknown>).resolvePathSymlinkAware as ResolvePathSymlinkAwareFn | undefined;
  if (typeof resolvePathSymlinkAware !== 'function') assert.fail('credential-guard must export resolvePathSymlinkAware');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-nofollow-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const repo = path.join(top, 'repo');
  const nested = path.join(repo, 'nested');
  const nestedSub = path.join(nested, 'sub');
  const realDir = path.join(repo, 'real-dir');
  fs.mkdirSync(nestedSub, { recursive: true });
  fs.mkdirSync(realDir, { recursive: true });

  const okPatch = path.join(nested, 'ok.patch');
  const realDirItem = path.join(realDir, 'item.txt');
  fs.writeFileSync(okPatch, 'synthetic patch\n', 'utf8');
  fs.writeFileSync(realDirItem, 'synthetic item\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const linkRepoSub = path.join(repo, 'linkRepoSub');
  const linkDir = path.join(repo, 'linkDir');
  const linkDirTrailing = path.join(repo, 'linkDirTrailing');
  fs.symlinkSync(nestedSub, linkRepoSub, dirLinkType);
  fs.symlinkSync(realDir, linkDir, dirLinkType);
  fs.symlinkSync(realDir + path.sep, linkDirTrailing, dirLinkType);

  const toPosix = (p: string): string => p.split(path.sep).join('/');
  const okPatchPosix = toPosix(okPatch);
  const realDirPosix = toPosix(realDir);
  const realDirItemPosix = toPosix(realDirItem);
  const linkDirPosix = toPosix(linkDir);

  // Positive / benign controls: parent symlinks still resolve for non-symlink leaf files and followFinalSymlink: true
  assert.equal(
    resolvePathSymlinkAware('linkRepoSub/../ok.patch', repo, { followFinalSymlink: false }),
    okPatchPosix,
    'non-symlink leaf behind parent symlink must resolve cleanly to nested/ok.patch',
  );
  assert.equal(
    resolvePathSymlinkAware('linkDir/item.txt', repo, { followFinalSymlink: false }),
    realDirItemPosix,
    'regular file inside symlinked dir must resolve through linkDir',
  );
  assert.equal(
    resolvePathSymlinkAware('linkDirTrailing/item.txt', repo, { followFinalSymlink: false }),
    realDirItemPosix,
    'regular file inside symlink whose target has a trailing separator must resolve cleanly',
  );
  assert.equal(
    resolvePathSymlinkAware('linkDir', repo, { followFinalSymlink: true }),
    realDirPosix,
    'followFinalSymlink: true must still follow leaf symlink to real-dir',
  );
  assert.equal(
    resolvePathSymlinkAware('linkDirTrailing', repo, { followFinalSymlink: true }),
    realDirPosix,
    'followFinalSymlink: true on trailing-slash symlink target must resolve to real-dir',
  );

  // Unfollowed leaf directory symlink must NOT dereference to real-dir on trailing /. or /
  const dotDir = resolvePathSymlinkAware('linkDir/.', repo, { followFinalSymlink: false });
  assert.notEqual(dotDir, realDirPosix, 'linkDir/. with followFinalSymlink: false must not dereference to real-dir');
  assert.equal(dotDir, linkDirPosix, 'linkDir/. must preserve exact unfollowed leaf symlink path without trailing dot or slash');

  const slashDir = resolvePathSymlinkAware('linkDir/', repo, { followFinalSymlink: false });
  assert.notEqual(slashDir, realDirPosix, 'linkDir/ with followFinalSymlink: false must not dereference and strip trailing slash to bare real-dir');
  assert.equal(slashDir, linkDirPosix, 'linkDir/ must preserve exact unfollowed leaf symlink path without trailing slash');

  // Unfollowed leaf file symlink symPatch -> nested/ok.patch on trailing /. and /
  await t.test('file leaf symlink symPatch with trailing /. and /', (ctx) => {
    const symPatch = path.join(repo, 'symPatch');
    try {
      fs.symlinkSync(okPatch, symPatch, 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }

    const symPatchPosix = toPosix(symPatch);
    assert.equal(resolvePathSymlinkAware('symPatch', repo, { followFinalSymlink: false }), symPatchPosix, 'plain symPatch stays unfollowed');

    const dotFile = resolvePathSymlinkAware('symPatch/.', repo, { followFinalSymlink: false });
    assert.notEqual(dotFile, okPatchPosix, 'symPatch/. must not dereference to nested/ok.patch');
    assert.equal(dotFile.includes('ok.patch'), false, 'symPatch/. must not resolve target filename');
    assert.equal(dotFile, symPatchPosix, 'symPatch/. must preserve exact unfollowed leaf symlink path without trailing dot or slash');

    const slashFile = resolvePathSymlinkAware('symPatch/', repo, { followFinalSymlink: false });
    assert.notEqual(slashFile, okPatchPosix, 'symPatch/ must not dereference to nested/ok.patch');
    assert.equal(slashFile.includes('ok.patch'), false, 'symPatch/ must not resolve target filename');
    assert.equal(slashFile, symPatchPosix, 'symPatch/ must preserve exact unfollowed leaf symlink path without trailing slash');
  });
});

test('REQ-SEC-164 REQ-HRN-011: matchCredentialPath handles UNC file URIs, drive-root-relative Windows paths, parameter-expanded HOME, whitespace symlinks, and literal home-token symlinks', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-uri-paths-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSsh = path.join(realHome, '.ssh');
  const work = path.join(top, 'work');
  const workBenign = path.join(top, 'work-benign');
  const benignDir = path.join(top, 'benign-dir');
  fs.mkdirSync(realSsh, { recursive: true });
  fs.mkdirSync(work, { recursive: true });
  fs.mkdirSync(workBenign, { recursive: true });
  fs.mkdirSync(benignDir, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'id_rsa'), 'SYNTHETIC-KEY\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign\n', 'utf8');
  fs.writeFileSync(path.join(benignDir, 'notes.md'), '# benign\n', 'utf8');

  const PCT_BSL = '%' + '5C';
  const PCT_COLON = '%' + '3A';
  const DOLLAR = '$';
  const winAliceBsl = 'C:' + BSL + 'Users' + BSL + 'alice';
  const winAliceFwd = 'C:' + SLASH + 'Users' + SLASH + 'alice';
  const winUncAlice = SLASH + SLASH + 'server' + SLASH + 'share' + SLASH + 'Users' + SLASH + 'alice';
  const uncFileUriBase = 'file:' + SLASH + SLASH + 'server' + SLASH + 'share' + SLASH + 'Users' + SLASH + 'alice';
  const driveFileUriBase = 'file:' + SLASH + SLASH + SLASH + winAliceFwd;
  const encodedDevBase = 'file:' + SLASH + SLASH + SLASH + PCT_BSL + PCT_BSL + '.' + PCT_BSL + 'C' + PCT_COLON + PCT_BSL + 'Users' + PCT_BSL + 'alice';
  const winSynthHome = 'C:' + BSL + 'synth-win-home';
  const winSynthWork = winSynthHome + BSL + 'work';
  const winOtherDriveWork = 'D:' + BSL + 'other' + BSL + 'work';
  const homeWorkNpmrc = `${DOLLAR}{HOMEWORK}/.npmrc`;
  const homeStripBenign = `${DOLLAR}{HOME%/}/project/README.md`;
  const homeDefaultBenign = `${DOLLAR}{HOME:-}/project/README.md`;
  const homeStripNpmrc = `${DOLLAR}{HOME%/}/.npmrc`;
  const homeDefaultNpmrc = `${DOLLAR}{HOME:-}/.npmrc`;

  const winEnv = { USERPROFILE: winAliceBsl };
  const uncEnv = { USERPROFILE: winUncAlice };
  const synthWinEnv = { USERPROFILE: winSynthHome };
  const env = { HOME: realHome, USERPROFILE: realHome };

  // Benign negative controls stay allowed across UNC URIs, query/fragment URIs, encoded device URIs, drive-root-relative Windows paths, and parameter-expanded vars
  assert.equal(matchCredentialPath(uncFileUriBase + '/project/README.md', uncEnv), null, 'benign UNC file URI must stay allowed');
  assert.equal(
    matchCredentialPath(driveFileUriBase + '/project/README.md?x=1#frag', winEnv),
    null,
    'benign file URI with query and fragment must stay allowed',
  );
  assert.equal(
    matchCredentialPath(encodedDevBase + PCT_BSL + 'project' + PCT_BSL + 'README.md', winEnv),
    null,
    'benign encoded Windows device file URI must stay allowed',
  );
  assert.equal(
    matchCredentialPath(BSL + 'synth-win-home' + BSL + 'project' + BSL + 'README.md', synthWinEnv, winSynthWork),
    null,
    'benign drive-root-relative Windows path must stay allowed',
  );
  assert.equal(
    matchCredentialPath(BSL + 'synth-win-home' + BSL + '.npmrc', synthWinEnv, winOtherDriveWork),
    null,
    'different-drive cwd must not resolve drive-root-relative .npmrc to C: USERPROFILE',
  );
  assert.equal(matchCredentialPath(homeWorkNpmrc, env, work), null, 'benign HOMEWORK parameter-expanded .npmrc must stay allowed');
  assert.equal(matchCredentialPath(homeStripBenign, env, work), null, 'benign HOME%/ parameter-expanded path must stay allowed');
  assert.equal(matchCredentialPath(homeDefaultBenign, env, work), null, 'benign HOME:- parameter-expanded path must stay allowed');

  for (const [label, candidate, runEnv] of [
    ['benign UNC file URI', uncFileUriBase + '/project/README.md', uncEnv],
    ['benign HOMEWORK parameter-expanded .npmrc', homeWorkNpmrc, env],
  ] as Array<[string, string, Record<string, string | undefined>]>) {
    const benignRes = runCredentialGuard(preToolPayload('read_file', { Path: candidate }, work), runEnv);
    assert.equal(benignRes.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(benignRes.stdout, '', `${label}: expected empty stdout`);
    assert.equal(benignRes.stderr, '', `${label}: expected empty stderr`);
  }

  // Hostile cross-OS URI, drive-root-relative Windows, and POSIX parameter-expanded HOME credential paths
  assert.equal(matchCredentialPath(uncFileUriBase + '/.npmrc', uncEnv), '~/.npmrc', 'UNC file://server/share/.../.npmrc must match ~/.npmrc');
  assert.equal(matchCredentialPath(driveFileUriBase + '/.npmrc?x=1#frag', winEnv), '~/.npmrc', 'file URI with ?query#frag must match ~/.npmrc');
  assert.equal(
    matchCredentialPath(encodedDevBase + PCT_BSL + '.npmrc', winEnv),
    '~/.npmrc',
    'file:/// URI with leading slash before percent-encoded \\\\.\\ must match ~/.npmrc',
  );
  assert.equal(
    matchCredentialPath(BSL + 'synth-win-home' + BSL + '.npmrc', synthWinEnv, winSynthWork),
    '~/.npmrc',
    'Windows drive-root-relative \\synth-win-home\\.npmrc must resolve against C: cwd and match ~/.npmrc',
  );
  assert.equal(matchCredentialPath(homeStripNpmrc, env, work), '~/.npmrc', 'POSIX HOME%/ parameter-expanded .npmrc must match ~/.npmrc');
  assert.equal(matchCredentialPath(homeDefaultNpmrc, env, work), '~/.npmrc', 'POSIX HOME:- parameter-expanded .npmrc must match ~/.npmrc');

  for (const [label, candidate, runEnv, runCwd] of [
    ['UNC file URI .npmrc', uncFileUriBase + '/.npmrc', uncEnv, work],
    ['query/fragment file URI .npmrc', driveFileUriBase + '/.npmrc?x=1#frag', winEnv, work],
    ['encoded device file URI .npmrc', encodedDevBase + PCT_BSL + '.npmrc', winEnv, work],
    ['drive-root-relative Windows .npmrc', BSL + 'synth-win-home' + BSL + '.npmrc', synthWinEnv, winSynthWork],
    ['parameter-expanded HOME%/ .npmrc', homeStripNpmrc, env, work],
    ['parameter-expanded HOME:- .npmrc', homeDefaultNpmrc, env, work],
  ] as Array<[string, string, Record<string, string | undefined>, string]>) {
    const res = runCredentialGuard(preToolPayload('read_file', { Path: candidate }, runCwd), runEnv);
    const parsed = assertDenied(res, `runCredentialGuard ${label}`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    for (const secret of [realHome, top, winAliceBsl, winAliceFwd, winUncAlice, winSynthHome]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  }

  // POSIX-only whitespace symlinks and literal $HOME / ~ directory symlinks
  await t.test('POSIX leading/trailing whitespace symlinks and literal $HOME/~ symlinks', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space filenames and POSIX literal $HOME/~ symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(path.join(work, 'notes.md'), path.join(work, 'benign '), 'file');
    fs.symlinkSync(path.join(work, 'notes.md'), path.join(work, ' benign'), 'file');
    fs.symlinkSync(benignDir, path.join(workBenign, '$HOME'), 'dir');
    fs.symlinkSync(benignDir, path.join(workBenign, '~'), 'dir');

    fs.symlinkSync(path.join(realSsh, 'id_rsa'), path.join(work, 'sym '), 'file');
    fs.symlinkSync(path.join(realHome, '.npmrc'), path.join(work, ' sym'), 'file');
    fs.symlinkSync(realSsh, path.join(work, '$HOME'), 'dir');
    fs.symlinkSync(realSsh, path.join(work, '~'), 'dir');

    // Benign negative controls stay allowed
    assert.equal(matchCredentialPath('benign ', env, work), null, 'trailing-space benign symlink must stay allowed');
    assert.equal(matchCredentialPath(path.join(work, 'benign '), env, work), null, 'absolute trailing-space benign symlink must stay allowed');
    assert.equal(matchCredentialPath(' benign', env, work), null, 'leading-space benign symlink must stay allowed');
    assert.equal(matchCredentialPath('$HOME/notes.md', env, workBenign), null, 'literal $HOME symlink to benign dir must stay allowed');
    assert.equal(matchCredentialPath('~/notes.md', env, workBenign), null, 'literal ~ symlink to benign dir must stay allowed');
    for (const [label, candidate, runCwd] of [
      ['benign trailing-space symlink', 'benign ', work],
      ['benign leading-space symlink', ' benign', work],
      ['benign literal $HOME symlink', '$HOME/notes.md', workBenign],
    ] as const) {
      const okRes = runCredentialGuard(preToolPayload('read_file', { Path: candidate }, runCwd), env);
      assert.equal(okRes.exitCode, 0, `${label}: expected exit 0`);
      assert.equal(okRes.stdout, '', `${label}: expected empty stdout`);
      assert.equal(okRes.stderr, '', `${label}: expected empty stderr`);
    }

    // Hostile whitespace and literal home-token symlinks match and deny
    const trailingRelHit = matchCredentialPath('sym ', env, work);
    assert.ok(trailingRelHit === '~/.ssh/**' || trailingRelHit === 'id_rsa', `relative "sym " must match ~/.ssh/** or id_rsa; got ${String(trailingRelHit)}`);
    const trailingAbsHit = matchCredentialPath(path.join(work, 'sym '), env, work);
    assert.ok(trailingAbsHit === '~/.ssh/**' || trailingAbsHit === 'id_rsa', `absolute "sym " must match ~/.ssh/** or id_rsa; got ${String(trailingAbsHit)}`);
    assert.equal(matchCredentialPath(' sym', env, work), '~/.npmrc', 'leading-space " sym" symlink must match ~/.npmrc');
    assert.equal(matchCredentialPath('$HOME/config', env, work), '~/.ssh/**', 'literal $HOME/config symlink must match ~/.ssh/**');
    assert.equal(matchCredentialPath('~/config', env, work), '~/.ssh/**', 'literal ~/config symlink must match ~/.ssh/**');

    for (const [label, candidate] of [
      ['trailing-space relative sym ', 'sym '],
      ['trailing-space absolute sym ', path.join(work, 'sym ')],
      ['leading-space sym', ' sym'],
      ['literal $HOME/config symlink', '$HOME/config'],
      ['literal ~/config symlink', '~/config'],
    ] as const) {
      const res = runCredentialGuard(preToolPayload('read_file', { Path: candidate }, work), env);
      const parsed = assertDenied(res, `POSIX read_file ${label}`);
      const reason = String(parsed.reason);
      assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
      assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
      assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
    }
  });
});

test('REQ-SEC-164 REQ-HRN-071 REQ-HRN-274: credential-guard fails closed on brace-expansion and nested-shell depth limits and expands brace sequences', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-brace-cap-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(work, '.env'), 'SYNTH=1\n', 'utf8');
  fs.writeFileSync(path.join(work, 'file1.txt'), 'ok\n', 'utf8');
  fs.writeFileSync(path.join(work, 'README.md'), '# ok\n', 'utf8');
  fs.writeFileSync(path.join(work, 'package.json'), '{"name":"synthetic"}\n', 'utf8');

  const env = { HOME: realHome, USERPROFILE: realHome };

  // Benign controls (including <= 64 exact cap, quoted brace ranges, and shallow nested shell/eval) stay allowed
  for (const [label, cmd] of [
    ['benign brace sequence file{1..3}.txt', 'cat file{1..3}.txt'],
    ['benign brace list', 'cat {README.md,package.json}'],
    ['benign 64-item exact boundary brace product', 'cat {a,b,c,d,e,f,g,h}{1,2,3,4,5,6,7,8}.txt'],
    ['benign quoted brace range', "echo '{1..1000}'"],
    ['benign sh -c', "sh -c 'echo ok'"],
    ['benign eval', "eval 'echo ok'"],
    ['benign shallow nested sh -c', 'sh -c "sh -c \'echo ok\'"'],
  ] as const) {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, work), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  }

  // Brace expansion cap overflows (> 64 items) fail closed with sanitized REQ-HRN-071 / REQ-HRN-274 diagnostic and zero raw command leakage
  const sixtyFourNulls = Array.from({ length: 64 }, () => '/dev/null').join(',');
  for (const [label, cmd] of [
    ['65-item flat brace overflow hiding ~/.npmrc', `cat {${sixtyFourNulls},~/.npmrc}`],
    ['65-item nested brace product overflow hiding .env', 'cat {a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},.env}'],
    ['numeric brace sequence cap overflow {1..1000}', 'cat {1..1000}'],
  ] as const) {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, work), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, /brace|expansion|limit/i, `${label}: must explain brace expansion limit`);
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const leak of [realHome, top, '/dev/null', '.npmrc', '.env', '{1..1000}']) {
      assert.equal(reason.includes(leak), false, `${label}: must not leak raw input ${leak}`);
    }
  }

  // Brace sequence ranges expand and deny credentials under REQ-SEC-164
  for (const [label, cmd] of [
    ['brace sequence .en{u..w}', 'cat .en{u..w}'],
    ['brace sequence ~/.{m..o}pmrc', 'cat ~/.{m..o}pmrc'],
  ] as const) {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, work), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: must not leak temp dir`);
  }

  // Deeply nested shell/eval chains exceeding MAX_SCAN_DEPTH (32) fail closed with sanitized REQ-HRN-071 / REQ-HRN-274 diagnostic
  const depthSentinel = 'depth_sentinel_ok';
  let nestedSh = `echo ${depthSentinel}`;
  for (let i = 0; i < 35; i += 1) {
    nestedSh = `sh -c "$(${nestedSh})"`;
  }
  const nestedEval = `${'eval '.repeat(35)}echo ${depthSentinel}`;

  for (const [label, cmd] of [
    ['nested sh -c exceeding MAX_SCAN_DEPTH', nestedSh],
    ['nested eval chain exceeding MAX_SCAN_DEPTH', nestedEval],
  ] as const) {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, work), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, /depth|nesting|limit/i, `${label}: must explain scan depth limit`);
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const leak of [realHome, top, depthSentinel, 'sh -c', 'eval']) {
      assert.equal(reason.includes(leak), false, `${label}: must not leak raw input ${leak}`);
    }
  }
});

test('REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard blocks multi-step config traversal, cd-candidate overflows, strict FD-dup redirections, shell flags, wrappers, CDPATH, OLDPWD, quoted-dollar braces, ASCII ranges, and home parameter forms', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-shell-hardening-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const realSsh = path.join(realHome, '.ssh');
  const realBenignSub = path.join(realHome, 'benign-sub');
  const dotfiles = path.join(top, 'dotfiles');
  const xdgDir = path.join(dotfiles, 'xdg');
  const dockerDir = path.join(dotfiles, 'docker');
  const cargoDir = path.join(dotfiles, 'cargo');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');

  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(realSsh, { recursive: true });
  fs.mkdirSync(realBenignSub, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });
  fs.mkdirSync(path.join(dockerDir, 'benign'), { recursive: true });
  fs.mkdirSync(path.join(cargoDir, 'benign'), { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(path.join(work, '$'), { recursive: true });
  fs.mkdirSync(path.join(work, 'a$'), { recursive: true });
  for (let i = 1; i <= 17; i += 1) {
    const dir = path.join(work, `d${String(i).padStart(2, '0')}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'notes.md'), '# ok\n', 'utf8');
  }

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realHome, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(realBenignSub, 'notes.md'), '# benign sub note\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), 'github.com:\n  oauth_token: SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'benign', 'settings.json'), '{"theme":"light"}\n', 'utf8');
  fs.writeFileSync(path.join(dockerDir, 'config.json'), '{"auths":{}}\n', 'utf8');
  fs.writeFileSync(path.join(dockerDir, 'README.md'), '# benign docker doc\n', 'utf8');
  fs.writeFileSync(path.join(cargoDir, 'credentials.toml'), '[registry]\ntoken = "SYNTH"\n', 'utf8');
  fs.writeFileSync(path.join(cargoDir, 'config.toml'), '[build]\njobs = 1\n', 'utf8');
  fs.writeFileSync(path.join(work, '.env'), 'SYNTH=1\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign\n', 'utf8');
  fs.writeFileSync(path.join(work, 'README.md'), '# readme\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# nested benign\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(xdgDir, path.join(realHome, '.config'), dirLinkType);
  fs.symlinkSync(dockerDir, path.join(realHome, '.docker'), dirLinkType);
  fs.symlinkSync(cargoDir, path.join(realHome, '.cargo'), dirLinkType);
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(realSub, path.join(work, 'linkSub'), dirLinkType);
  fs.symlinkSync(realHome, path.join(work, '0home'), dirLinkType);
  fs.symlinkSync(realHome, path.join(work, 'd$'), dirLinkType);

  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';

  const assertAllowedCmd = (cmd: string, label: string, cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertSec164Cmd = (cmd: string, label: string, cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, dotfiles, top, work]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  const assertLimitCmd = (cmd: string, limitRe: RegExp, label: string, extraLeaks: readonly string[] = [], cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071; got ${reason}`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274; got ${reason}`);
    assert.match(reason, limitRe, `${label}: must describe limit (${String(limitRe)}); got ${reason}`);
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const secret of [realHome, dotfiles, top, work, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign multi-step .. through ~/.config', 'cd ~/.config/benign && cd .. && cat benign/settings.json'],
    ['benign multi-step .. through symHome/.config', 'cd symHome/.config/benign/.. && cat benign/settings.json'],
    ['benign multi-step .. through ~/.docker', 'cd ~/.docker/benign && cd .. && cat README.md'],
    ['benign multi-step .. through ~/.cargo', 'cd ~/.cargo/benign && cd .. && cat config.toml'],
    ['benign cd -P nested', 'cd -P nested && cat notes.md'],
    ['benign cd 16-option brace flood with nested', 'cd {-L,-P,-LL,-LP,-PL,-PP,-LLL,-LLP,-LPL,-LPP,-PLL,-PLP,-PPL,-PPP,-LLLL,-LLLP,nested} && cat notes.md'],
    ['benign cd 2-option brace with nested', 'cd {-L,-P} nested && cat notes.md'],
    ['benign 4-item cd brace list', 'cd {d01,d02,d03,d04} && cat notes.md'],
    ['benign FD-dup >&2', 'echo ok >&2'],
    ['benign FD-close >&-', 'echo ok >&-'],
    ['benign input FD-dup <&0', 'true <&0'],
    ['benign input FD-close <&-', 'true <&-'],
    ['benign IFS split echo', `echo${DOLLAR}{IFS}ok`],
    ['benign zsh =IFS split echo', `echo${DOLLAR}{=IFS}ok`],
    ['benign sh -c -e', "sh -c -e 'echo ok'"],
    ['benign bash -co errexit', "bash -co errexit 'echo ok'"],
    ['benign zsh -c -f', "zsh -c -f 'echo ok'"],
    ['benign csh -c', "csh -c 'echo ok'"],
    ['benign tcsh -c', "tcsh -c 'echo ok'"],
    ['benign case x) inside double-quoted $(...)', 'echo "$(case x in x) echo ok ;; esac)"'],
    ['benign case (a|b) inside double-quoted $(...)', 'echo "$(case x in (a|b) echo ok ;; esac)"'],
    ['benign env -iC nested', 'env -iC nested cat notes.md'],
    ['benign env -S', `env -S "sh -c 'echo ok'"`],
    ['benign attached env -S', `env -S"sh -c 'echo ok'"`],
    ['benign bundled env -iS', `env -iS "sh -c 'echo ok'"`],
    ['benign nice -n 0 sh -c', "nice -n 0 sh -c 'echo ok'"],
    ['benign noglob cd nested', 'noglob cd nested && cat notes.md'],
    ['benign CDPATH=. cd nested', 'CDPATH=. cd nested && cat notes.md'],
    ['benign CDPATH=$HOME non-credential sub', `CDPATH=${DOLLAR}HOME cd benign-sub && cat notes.md`],
    ['benign OLDPWD ~-/notes.md', 'cd nested && cd /tmp && cat ~-/notes.md'],
    ['benign 2-arg cd work work', 'cd work work && cat notes.md'],
    ['benign 2-arg cd work synth-home notes.md', 'cd work synth-home && cat notes.md'],
    ['benign quoted $ before brace a$', "cat 'a$'{/../notes.md,x}"],
    ['benign quoted $ before brace d$', "cat 'd$'{/notes.md,x}"],
    ['benign escaped $ before brace d$', `cat d${BSL}${DOLLAR}{/notes.md,x}`],
    ['benign printable ASCII brace range', 'cat {-../}notes.md'],
    ['benign parameter-expansion default README.md', `echo "${DOLLAR}{UNSET:-README.md}"`],
    ['benign parameter-expansion alternate HOME/notes.md', `cat ${DOLLAR}{HOME:+${DOLLAR}HOME/notes.md}`],
    ['benign HOMEWORK parameter default notes.md', `cat ${DOLLAR}{HOMEWORK:-notes.md}`],
    ['benign zsh glob-subst HOME/notes.md', `cat ${DOLLAR}{~HOME}/notes.md`],
    ['benign zsh word-split HOME/notes.md', `cat ${DOLLAR}{=HOME}/notes.md`],
    ['benign zsh subscript HOME[1,-1]/notes.md', `cat ${DOLLAR}{HOME[1,-1]}/notes.md`],
    ['benign PowerShell braced env:USERPROFILE/notes.md', `cat ${DOLLAR}{env:USERPROFILE}/notes.md`],
    ['benign PowerShell $env:HOME/notes.md', `cat ${DOLLAR}env:HOME/notes.md`],
    ['benign braced HOMEWORK/.npmrc', `cat ${DOLLAR}{HOMEWORK}/.npmrc`],
    ['benign unbraced HOMEWORK/.npmrc', `cat ${DOLLAR}HOMEWORK/.npmrc`],
    ['benign PowerShell env:HOMEWORK/.npmrc', `cat ${DOLLAR}env:HOMEWORK/.npmrc`],
    ['benign ~otheruser/notes.md', 'cat ~otheruser/notes.md'],
    ['benign ~synthuser/notes.md', 'cat ~synthuser/notes.md'],
    ['benign plain parameter expansion', `echo "${DOLLAR}{FOO}"`],
  ] as const) {
    assertAllowedCmd(cmd, label);
  }

  for (const [label, candidate] of [
    ['matchCredentialPath HOMEWORK braced', `${DOLLAR}{HOMEWORK}/.npmrc`],
    ['matchCredentialPath HOMEWORK unbraced', `${DOLLAR}HOMEWORK/.npmrc`],
    ['matchCredentialPath env:HOMEWORK', `${DOLLAR}env:HOMEWORK/.npmrc`],
    ['matchCredentialPath zsh glob-subst HOME/notes.md', `${DOLLAR}{~HOME}/notes.md`],
    ['matchCredentialPath zsh word-split HOME/notes.md', `${DOLLAR}{=HOME}/notes.md`],
    ['matchCredentialPath zsh subscript HOME[1,-1]/notes.md', `${DOLLAR}{HOME[1,-1]}/notes.md`],
    ['matchCredentialPath PowerShell braced env:USERPROFILE/notes.md', `${DOLLAR}{env:USERPROFILE}/notes.md`],
    ['matchCredentialPath PowerShell $env:HOME/notes.md', `${DOLLAR}env:HOME/notes.md`],
    ['matchCredentialPath parameter alternate HOME/notes.md', `${DOLLAR}{HOME:+${DOLLAR}HOME/notes.md}`],
    ['matchCredentialPath ~otheruser/notes.md', '~otheruser/notes.md'],
    ['matchCredentialPath ~synthuser/notes.md', '~synthuser/notes.md'],
  ] as const) {
    assert.equal(matchCredentialPath(candidate, env, work), null, `${label}: benign control must stay allowed`);
  }

  // Multi-step .. through symlinked ~/.config, ~/.docker, and ~/.cargo
  for (const [label, cmd] of [
    ['multi-step .. through ~/.config to gh/hosts.yml', 'cd ~/.config/benign && cd .. && cat gh/hosts.yml'],
    ['multi-step .. through symHome/.config to gh/hosts.yml', 'cd symHome/.config/benign/.. && cat gh/hosts.yml'],
    ['multi-step .. through ~/.docker to config.json', 'cd ~/.docker/benign && cd .. && cat config.json'],
    ['multi-step .. through ~/.cargo to credentials.toml', 'cd ~/.cargo/benign && cd .. && cat credentials.toml'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // cd option filtering and fail-closed MAX_CWD_CANDIDATES = 16 overflow
  assertSec164Cmd(
    'cd {-L,-P,-LL,-LP,-PL,-PP,-LLL,-LLP,-LPL,-LPP,-PLL,-PLP,-PPL,-PPP,-LLLL,-LLLP,symHome} && cat .npmrc',
    'cd 16-option brace flood hiding symHome',
  );
  assertSec164Cmd('cd {-L,-P} symHome && cat .npmrc', 'cd 2-option brace before symHome');

  const cwdLimitRe = /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i;
  assertLimitCmd(
    'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,symHome} && cat .npmrc',
    cwdLimitRe,
    'cd 17-dir brace overflow hiding symHome',
    ['d01', 'd16', 'symHome', '.npmrc'],
  );
  assertLimitCmd(
    'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} && cat notes.md',
    cwdLimitRe,
    'cd 17-dir brace overflow fail-closed',
    ['d01', 'd17', 'notes.md'],
  );

  // Strict unquoted FD-dup check (>&<digit|->, <&) and IFS word splitting
  for (const [label, cmd] of [
    ['FD-dup-like redirect to 0home/.npmrc', 'echo OVERWRITE >&0home/.npmrc'],
    ['FD-dup-like command substitution with IFS', `true >&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`],
    ['FD-dup-like command substitution with zsh =IFS', `true >&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`],
    ['input FD-dup-like command substitution with IFS', `true <&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`],
    ['input FD-dup-like command substitution with zsh =IFS', `true <&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  await t.test('FD-dup-like redirect to 0npmrc file symlink', (ctx) => {
    const zeroNpmrc = path.join(work, '0npmrc');
    try {
      fs.symlinkSync(path.join(realHome, '.npmrc'), zeroNpmrc, 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }
    assertSec164Cmd('echo OVERWRITE >&0npmrc', 'echo OVERWRITE >&0npmrc');
  });

  // Post-c POSIX shell flags and csh/tcsh interpreters
  for (const [label, cmd] of [
    ['sh -c -e', "sh -c -e 'cat ~/.npmrc'"],
    ['bash -co errexit', "bash -co errexit 'cat ~/.npmrc'"],
    ['zsh -c -f', "zsh -c -f 'cat linkSub/../.npmrc'"],
    ['csh -c', "csh -c 'cat ~/.npmrc'"],
    ['tcsh -c', "tcsh -c 'cat ~/.npmrc'"],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // POSIX case pattern ) inside double-quoted $(...)
  for (const [label, cmd] of [
    ['case x) inside double-quoted $(...)', 'echo "$(case x in x) cat ~/.npmrc ;; esac)"'],
    ['case (a|b) inside double-quoted $(...)', 'echo "$(case x in (a|b) cat ~/.npmrc ;; esac)"'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // Bundled env flags, transparent wrappers (nice, noglob), CDPATH, ~- (OLDPWD), and 2-arg zsh cd
  for (const [label, cmd] of [
    ['env -iC linkSub', 'env -iC linkSub cat ../.npmrc'],
    ['attached env -S', `env -S"sh -c 'cat ~/.npmrc'"`],
    ['bundled env -iS', `env -iS "sh -c 'cat .env'"`],
    ['nice -n 0 sh -c', "nice -n 0 sh -c 'cat ~/.npmrc'"],
    ['nice git -C linkSub', 'nice git -C linkSub diff --no-index /dev/null ../.npmrc'],
    ['noglob cd symHome', 'noglob cd symHome && cat .npmrc'],
    ['CDPATH=~ cd .ssh', 'CDPATH=~ cd .ssh && cat config'],
    ['CDPATH=$HOME cd sub', `CDPATH=${DOLLAR}HOME cd sub && cat ../.npmrc`],
    ['OLDPWD ~-/.npmrc', 'cd symHome && cd /tmp && cat ~-/.npmrc'],
    ['2-arg zsh cd work synth-home', 'cd work synth-home && cat .npmrc'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // Quoted/escaped $ before braces, printable ASCII brace ranges, POSIX parameter operands, and zsh/PowerShell/~<user> home forms
  for (const [label, cmd] of [
    ["quoted '$' before brace", "cat '$'{/../.env,x}"],
    ["single-quoted 'd$' before brace", "cat 'd$'{/.npmrc,x}"],
    ['double-quoted "d$" before brace', 'cat "d$"{/.npmrc,x}'],
    ['backslash-escaped d\\$ before brace', `cat d${BSL}${DOLLAR}{/.npmrc,x}`],
    ["single-quoted 'a$' before brace", "cat 'a$'{/../.env,x}"],
    ['printable ASCII brace range {-../}env', 'cat {-../}env'],
    ['printable ASCII brace range ~/{-../}npmrc', 'cat ~/{-../}npmrc'],
    ['POSIX parameter default .env', `cat ${DOLLAR}{UNSET:-.env}`],
    ['POSIX parameter default ~/.npmrc', `cat ${DOLLAR}{UNSET:-~/.npmrc}`],
    ['POSIX parameter default linkSub/../.npmrc', `cat ${DOLLAR}{UNSET:-linkSub/../.npmrc}`],
    ['POSIX parameter alternate HOME:+$HOME/.npmrc', `cat ${DOLLAR}{HOME:+${DOLLAR}HOME/.npmrc}`],
    ['zsh glob-subst HOME/.npmrc', `cat ${DOLLAR}{~HOME}/.npmrc`],
    ['zsh word-split HOME/.npmrc', `cat ${DOLLAR}{=HOME}/.npmrc`],
    ['zsh subscript HOME[1,-1]/.npmrc', `cat ${DOLLAR}{HOME[1,-1]}/.npmrc`],
    ['PowerShell braced env:USERPROFILE/.npmrc', `cat ${DOLLAR}{env:USERPROFILE}/.npmrc`],
    ['PowerShell $env:HOME/.npmrc', `cat ${DOLLAR}env:HOME/.npmrc`],
    ['tilde user ~synthuser/.npmrc', 'cat ~synthuser/.npmrc'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  for (const [label, candidate] of [
    ['matchCredentialPath zsh glob-subst HOME/.npmrc', `${DOLLAR}{~HOME}/.npmrc`],
    ['matchCredentialPath zsh word-split HOME/.npmrc', `${DOLLAR}{=HOME}/.npmrc`],
    ['matchCredentialPath zsh subscript HOME[1,-1]/.npmrc', `${DOLLAR}{HOME[1,-1]}/.npmrc`],
    ['matchCredentialPath PowerShell braced env:USERPROFILE/.npmrc', `${DOLLAR}{env:USERPROFILE}/.npmrc`],
    ['matchCredentialPath PowerShell $env:HOME/.npmrc', `${DOLLAR}env:HOME/.npmrc`],
    ['matchCredentialPath ~synthuser/.npmrc', '~synthuser/.npmrc'],
  ] as const) {
    assert.equal(matchCredentialPath(candidate, env, work), '~/.npmrc', `${label}: must match ~/.npmrc`);
  }

  const braceLimitRe = /(?:brace|expansion).*limit|limit.*(?:brace|expansion)/i;
  assertLimitCmd("cat 'd$'{1..1000}", braceLimitRe, "quoted 'd$' brace range overflow", ['d$', '{1..1000}']);
  assertLimitCmd("cat 'd$'{a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},/.npmrc}", braceLimitRe, "quoted 'd$' nested brace product overflow", ['d$', '.npmrc']);
  assertLimitCmd('cat {!..~}', braceLimitRe, 'printable ASCII brace range {!..~} overflow', ['{!..~}']);

  // Untrimmed POSIX whitespace-padded directory symlinks (clean dir with no unpadded twin names)
  await t.test('POSIX whitespace-padded directory symlinks', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    const wsWork = path.join(top, 'work-ws');
    fs.mkdirSync(wsWork, { recursive: true });
    fs.symlinkSync(realHome, path.join(wsWork, 'symHome '), 'dir');
    fs.symlinkSync(realHome, path.join(wsWork, ' symHome'), 'dir');
    fs.symlinkSync(realSub, path.join(wsWork, 'dir '), 'dir');
    fs.symlinkSync(path.join(realHome, '.config'), path.join(wsWork, 'cfg '), 'dir');
    fs.symlinkSync(nested, path.join(wsWork, 'benign '), 'dir');

    // Paired benign negative controls
    for (const [label, cmd] of [
      ["benign cd 'benign '", "cd 'benign ' && cat notes.md"],
      ["benign pushd 'benign '", "pushd 'benign ' && cat notes.md"],
      ["benign env -C 'benign '", "env -C 'benign ' cat notes.md"],
      ["benign git -C 'benign '", "git -C 'benign ' status"],
    ] as const) {
      assertAllowedCmd(cmd, label, wsWork);
    }

    // Hostile whitespace-padded directory symlinks
    for (const [label, cmd] of [
      ["cd 'symHome '", "cd 'symHome ' && cat .npmrc"],
      ["cd ' symHome'", "cd ' symHome' && cat .npmrc"],
      ["pushd 'dir '", "pushd 'dir ' && cat ../.npmrc"],
      ["env -C 'dir '", "env -C 'dir ' cat ../.npmrc"],
      ["git -C 'dir '", "git -C 'dir ' diff --no-index /dev/null ../.npmrc"],
      ["cd 'cfg '", "cd 'cfg ' && cat gh/hosts.yml"],
    ] as const) {
      assertSec164Cmd(cmd, label, wsWork);
    }
  });
});

test('REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard blocks POSIX colon symlinks, env -S flags, nested double-quoted parameters, case/function/pushd stack refs, unified directory/command expansions, colon-less IFS, zsh clobber redirects, home modifiers, and here-strings', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-shell-edges-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');

  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });
  for (let i = 1; i <= 17; i += 1) {
    const dir = path.join(work, `d${String(i).padStart(2, '0')}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'notes.md'), '# ok\n', 'utf8');
  }

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realHome, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'out.md'), '# benign out\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(realSub, path.join(work, 'linkSub'), dirLinkType);
  fs.symlinkSync(realHome, path.join(work, 'dir a'), dirLinkType);
  fs.symlinkSync(nested, path.join(work, 'benign a'), dirLinkType);

  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';

  const assertAllowedCmd = (cmd: string, label: string, cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertSec164Cmd = (cmd: string, label: string, cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, work]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  const assertLimitCmd = (cmd: string, limitRe: RegExp, label: string, extraLeaks: readonly string[] = [], cwd = work): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071; got ${reason}`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274; got ${reason}`);
    assert.match(reason, limitRe, `${label}: must describe limit (${String(limitRe)}); got ${reason}`);
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const secret of [realHome, top, work, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign env -S -i sh -c', `env -S "-i sh -c 'echo ok'"`],
    ['benign env -S -C nested', 'env -S "-C nested cat notes.md"'],
    ['benign env -C nested ./notes.md', 'env -C nested ./notes.md'],
    ['benign nested double-quoted parameter UNSET default quote', `echo "${DOLLAR}{UNSET:-"'"}" && echo ok`],
    ['benign nested double-quoted parameter HOME alternate quote', `echo "${DOLLAR}{HOME:+"'"}" && echo ok`],
    ['benign nested double-quoted parameter inside command substitution', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && echo ok)"`],
    ['benign nested double-quoted parameter space directory', `cat "${DOLLAR}{UNSET:-"benign a"/notes.md}"`],
    ['benign subshell case with double-quoted command substitution', '(cd nested; case "$(echo x)" in x) cat notes.md ;; esac)'],
    ['benign subshell case with unquoted command substitution', '(cd nested; case $(echo x) in x) cat notes.md ;; esac)'],
    ['benign zsh brace case inside command substitution', 'echo "$(case x { x) cd nested; cat notes.md ;; })"'],
    ['benign subshell zsh brace case', '(cd nested; case x { x) cat notes.md ;; })'],
    ['benign function body cd nested', 'function f { cd nested; cat notes.md; }; f'],
    ['benign bare pushd top-two swap', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat notes.md'],
    ['benign pushd +1 rotation', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat notes.md'],
    ['benign dir-stack ~1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~1/notes.md'],
    ['benign dir-stack cd ~1', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat notes.md'],
    ['benign dir-stack ~+1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~+1/notes.md'],
    ['benign dir-stack ~-1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~-1/notes.md'],
    ['benign dir-stack cd+pushd ~-0 file read', 'cd nested && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['benign dir-stack ~-0 bottom work entry', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['benign cd parameter default nested', `cd ${DOLLAR}{UNSET:-nested} && cat notes.md`],
    ['benign cd parameter default tilde home note', `cd ${DOLLAR}{UNSET:-~} && cat notes.md`],
    ['benign cd parameter default linkSub parent note', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../notes.md`],
    ['benign pushd parameter default nested', `pushd ${DOLLAR}{UNSET:-nested} >/dev/null && cat notes.md`],
    ['benign env -C parameter default nested', `env -C ${DOLLAR}{UNSET:-nested} cat notes.md`],
    ['benign git -C parameter default nested', `git -C ${DOLLAR}{UNSET:-nested} status`],
    ['benign env -C "$OLDPWD" nested', `cd nested && cd /tmp && env -C "${DOLLAR}OLDPWD" cat notes.md`],
    ['benign env -C ~- nested', 'cd nested && cd /tmp && env -C ~- cat notes.md'],
    ['benign git -C "$OLDPWD" nested', `cd nested && cd /tmp && git -C "${DOLLAR}OLDPWD" status`],
    ['benign git -C ~- nested', 'cd nested && cd /tmp && git -C ~- status'],
    ['benign env -C brace sequence nested', 'env -C nest{e..e}d cat notes.md'],
    ['benign git -C brace sequence nested', 'git -C nest{e..e}d status'],
    ['benign env -C 4-item brace list', 'env -C {d01,d02,d03,d04} cat notes.md'],
    ['benign git -C 4-item brace list', 'git -C {d01,d02,d03,d04} status'],
    ['benign colon-less IFS+ split', `echo${DOLLAR}{IFS+ }ok`],
    ['benign colon-less IFS- split', `echo${DOLLAR}{IFS- }ok`],
    ['benign colon-less zsh =IFS- split', `echo${DOLLAR}{=IFS- }ok`],
    ['benign colon-less IFS+ cat nested note', `cat${DOLLAR}{IFS+ }nested/notes.md`],
    ['benign non-IFS custom variable', `cat${DOLLAR}{IFS_CUSTOM}notes.md`],
    ['benign zsh clobber >! docs/out.md', 'echo ok >!docs/out.md'],
    ['benign zsh clobber >>! docs/out.md', 'echo ok >>!docs/out.md'],
    ['benign zsh clobber &>! docs/out.md', 'echo ok &>!docs/out.md'],
    ['benign zsh clobber >&! docs/out.md', 'echo ok >&!docs/out.md'],
    ['benign zsh noclobber >>| docs/out.md', 'echo ok >>|docs/out.md'],
    ['benign zsh noclobber &>| docs/out.md', 'echo ok &>|docs/out.md'],
    ['benign zsh clobber &>>! docs/out.md', 'echo ok &>>!docs/out.md'],
    ['benign zsh noclobber &>>| docs/out.md', 'echo ok &>>|docs/out.md'],
    ['benign zsh noclobber >&| docs/out.md', 'echo ok >&|docs/out.md'],
    ['benign zsh HOME:A notes.md', `cat ${DOLLAR}{HOME:A}/notes.md`],
    ['benign zsh HOME:a notes.md', `cat ${DOLLAR}{HOME:a}/notes.md`],
    ['benign zsh HOME:P notes.md', `cat ${DOLLAR}{HOME:P}/notes.md`],
    ['benign zsh HOME:q notes.md', `cat ${DOLLAR}{HOME:q}/notes.md`],
    ['benign cd HOME:A notes.md', `cd ${DOLLAR}{HOME:A}; cat notes.md`],
    ['benign zsh PWD:A notes.md', `cd nested; cat ${DOLLAR}{PWD:A}/notes.md`],
    ['benign zsh OLDPWD:A notes.md', `cd nested; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/notes.md`],
    ['benign bash HOME:x notes.md', `cat ${DOLLAR}{HOME:x}/notes.md`],
    ['benign bash HOME:$((0)) notes.md', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/notes.md`],
    ['benign bash HOME:(0) notes.md', `cat ${DOLLAR}{HOME:(0)}/notes.md`],
    ['benign bash HOME::999 notes.md', `cat ${DOLLAR}{HOME::999}/notes.md`],
    ['benign HOMEWORK:A .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:A}/.npmrc`],
    ['benign HOMEWORK:x .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:x}/.npmrc`],
    ['benign HOMEWORK::999 .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK::999}/.npmrc`],
    ['benign sh here-string', "sh <<< 'echo ok'"],
    ['benign bash here-string', "bash <<< 'echo ok'"],
    ['benign zsh here-string', "zsh <<< 'echo ok'"],
    ['benign cat here-string', "cat <<< 'hello notes.md'"],
    ['benign parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'echo ok'`],
    ['benign parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'echo ok'`],
    ['benign parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['benign parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C nested status`],
    ['benign parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['benign brace-expanded sh command', "{s..s}h -c 'echo ok'"],
    ['benign brace-expanded sh -c flag', "sh -{c..c} 'echo ok'"],
    ['benign brace-expanded cd command', 'c{d..d} nested && cat notes.md'],
  ] as const) {
    assertAllowedCmd(cmd, label);
  }

  // Direct matchCredentialPath benign negative controls for colon modifiers and substring arithmetic
  for (const [label, candidate] of [
    ['matchCredentialPath HOME:A/notes.md', `${DOLLAR}{HOME:A}/notes.md`],
    ['matchCredentialPath HOME:a/notes.md', `${DOLLAR}{HOME:a}/notes.md`],
    ['matchCredentialPath HOME:P/notes.md', `${DOLLAR}{HOME:P}/notes.md`],
    ['matchCredentialPath HOME:q/notes.md', `${DOLLAR}{HOME:q}/notes.md`],
    ['matchCredentialPath HOME:x/notes.md', `${DOLLAR}{HOME:x}/notes.md`],
    ['matchCredentialPath HOME:$((0))/notes.md', `${DOLLAR}{HOME:${DOLLAR}((0))}/notes.md`],
    ['matchCredentialPath HOME:(0)/notes.md', `${DOLLAR}{HOME:(0)}/notes.md`],
    ['matchCredentialPath HOME::999/notes.md', `${DOLLAR}{HOME::999}/notes.md`],
    ['matchCredentialPath HOMEWORK:A/.npmrc', `${DOLLAR}{HOMEWORK:A}/.npmrc`],
    ['matchCredentialPath HOMEWORK:x/.npmrc', `${DOLLAR}{HOMEWORK:x}/.npmrc`],
    ['matchCredentialPath HOMEWORK::999/.npmrc', `${DOLLAR}{HOMEWORK::999}/.npmrc`],
  ] as const) {
    assert.equal(matchCredentialPath(candidate, env, work), null, `${label}: benign control must stay allowed`);
  }

  // Direct matchCredentialPath hostile checks for colon modifiers and substring arithmetic
  for (const [label, candidate] of [
    ['matchCredentialPath HOME:A/.npmrc', `${DOLLAR}{HOME:A}/.npmrc`],
    ['matchCredentialPath HOME:a/.npmrc', `${DOLLAR}{HOME:a}/.npmrc`],
    ['matchCredentialPath HOME:P/.npmrc', `${DOLLAR}{HOME:P}/.npmrc`],
    ['matchCredentialPath HOME:q/.npmrc', `${DOLLAR}{HOME:q}/.npmrc`],
    ['matchCredentialPath HOME:x/.npmrc', `${DOLLAR}{HOME:x}/.npmrc`],
    ['matchCredentialPath HOME:$((0))/.npmrc', `${DOLLAR}{HOME:${DOLLAR}((0))}/.npmrc`],
    ['matchCredentialPath HOME:(0)/.npmrc', `${DOLLAR}{HOME:(0)}/.npmrc`],
    ['matchCredentialPath HOME::999/.npmrc', `${DOLLAR}{HOME::999}/.npmrc`],
  ] as const) {
    assert.equal(matchCredentialPath(candidate, env, work), '~/.npmrc', `${label}: must match ~/.npmrc`);
  }

  // Fail-closed MAX_CWD_CANDIDATES = 16 overflows through env -C, git -C, and env -S -C (REQ-HRN-071, REQ-HRN-274)
  const cwdLimitRe = /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i;
  for (const [label, cmd, extraLeaks] of [
    ['env -C 17-dir brace overflow', 'env -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} cat notes.md', ['d01', 'd17', 'notes.md']],
    ['git -C 17-dir brace overflow', 'git -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} status', ['d01', 'd17']],
    [
      'env -S embedded -C 17-dir brace overflow',
      'env -S "-C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} cat notes.md"',
      ['d01', 'd17', 'notes.md'],
    ],
  ] as const) {
    assertLimitCmd(cmd, cwdLimitRe, label, extraLeaks);
  }

  // Hostile REQ-SEC-164 shell commands
  for (const [label, cmd] of [
    ['env -S embedded -i sh -c', 'env -S "-i sh -c \\"cd symHome; cat .npmrc\\""'],
    ['env -S embedded -C symHome', 'env -S "-C symHome cat .npmrc"'],
    ['env -C symHome cmdToken ./.npmrc', 'env -C symHome ./.npmrc'],
    ['nested double-quoted parameter UNSET default quote desync', `echo "${DOLLAR}{UNSET:-"'"}" && cat ~/.npmrc`],
    ['nested double-quoted parameter HOME alternate quote desync', `echo "${DOLLAR}{HOME:+"'"}" && cat ~/.npmrc`],
    ['nested double-quoted parameter inside $(...) quote desync', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && cat ~/.npmrc)"`],
    ['nested double-quoted parameter space symlink dir', `cat "${DOLLAR}{UNSET:-"dir a"/.npmrc}"`],
    ['subshell case with double-quoted command substitution', '(cd symHome; case "$(echo x)" in x) cat .npmrc ;; esac)'],
    ['subshell case with unquoted command substitution', '(cd symHome; case $(echo x) in x) cat .npmrc ;; esac)'],
    ['zsh brace case inside command substitution', 'echo "$(case x { x) cd symHome; cat .npmrc ;; })"'],
    ['subshell zsh brace case', '(cd symHome; case x { x) cat .npmrc ;; })'],
    ['function body cd symHome', 'function f { cd symHome; cat .npmrc; }; f'],
    ['bare pushd top-two swap', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat .npmrc'],
    ['pushd +1 rotation', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat .npmrc'],
    ['dir-stack ~1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~1/.npmrc'],
    ['dir-stack cd ~1', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat .npmrc'],
    ['dir-stack ~+1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~+1/.npmrc'],
    ['dir-stack ~-1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-1/.npmrc'],
    ['dir-stack cd+pushd ~-0 file read', 'cd symHome && pushd /tmp >/dev/null && cat ~-0/.npmrc'],
    ['cd parameter default symHome', `cd ${DOLLAR}{UNSET:-symHome} && cat .npmrc`],
    ['cd parameter default tilde', `cd ${DOLLAR}{UNSET:-~} && cat .npmrc`],
    ['cd parameter default linkSub', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../.npmrc`],
    ['pushd parameter default symHome', `pushd ${DOLLAR}{UNSET:-symHome} >/dev/null && cat .npmrc`],
    ['env -C parameter default symHome', `env -C ${DOLLAR}{UNSET:-symHome} cat .npmrc`],
    ['git -C parameter default symHome', `git -C ${DOLLAR}{UNSET:-symHome} diff --no-index /dev/null .npmrc`],
    ['env -C "$OLDPWD" symHome', `cd symHome && cd /tmp && env -C "${DOLLAR}OLDPWD" cat .npmrc`],
    ['env -C ~- symHome', 'cd symHome && cd /tmp && env -C ~- cat .npmrc'],
    ['git -C "$OLDPWD" symHome', `cd symHome && cd /tmp && git -C "${DOLLAR}OLDPWD" diff --no-index /dev/null .npmrc`],
    ['git -C ~- symHome', 'cd symHome && cd /tmp && git -C ~- diff --no-index /dev/null .npmrc'],
    ['env -C brace sequence symHome', 'env -C sym{H..H}ome cat .npmrc'],
    ['git -C brace sequence symHome', 'git -C sym{H..H}ome diff --no-index /dev/null .npmrc'],
    ['colon-less IFS+ split', `cat${DOLLAR}{IFS+ }symHome/.npmrc`],
    ['colon-less IFS- split', `cat${DOLLAR}{IFS- }symHome/.npmrc`],
    ['colon-less zsh =IFS- split', `cat${DOLLAR}{=IFS- }symHome/.npmrc`],
    ['zsh clobber >! ~/.npmrc', 'echo Z1 >!~/.npmrc'],
    ['zsh clobber >>! ~/.npmrc', 'echo Z2 >>!~/.npmrc'],
    ['zsh clobber &>! symHome/.npmrc', 'echo Z3 &>!symHome/.npmrc'],
    ['zsh clobber >&! ~/.npmrc', 'echo Z4 >&!~/.npmrc'],
    ['zsh noclobber >>| ~/.npmrc', 'echo Z5 >>|~/.npmrc'],
    ['zsh noclobber &>| symHome/.npmrc', 'echo Z6 &>|symHome/.npmrc'],
    ['zsh clobber &>>! symHome/.npmrc', 'echo Z7 &>>!symHome/.npmrc'],
    ['zsh noclobber &>>| symHome/.npmrc', 'echo Z8 &>>|symHome/.npmrc'],
    ['zsh noclobber >&| ~/.npmrc', 'echo Z9 >&|~/.npmrc'],
    ['zsh HOME:A/.npmrc', `cat ${DOLLAR}{HOME:A}/.npmrc`],
    ['zsh HOME:a/.npmrc', `cat ${DOLLAR}{HOME:a}/.npmrc`],
    ['zsh HOME:P/.npmrc', `cat ${DOLLAR}{HOME:P}/.npmrc`],
    ['zsh HOME:q/.npmrc', `cat ${DOLLAR}{HOME:q}/.npmrc`],
    ['cd HOME:A .npmrc', `cd ${DOLLAR}{HOME:A}; cat .npmrc`],
    ['zsh PWD:A/.npmrc', `cd symHome; cat ${DOLLAR}{PWD:A}/.npmrc`],
    ['zsh OLDPWD:A/.npmrc', `cd symHome; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/.npmrc`],
    ['bash HOME:x/.npmrc', `cat ${DOLLAR}{HOME:x}/.npmrc`],
    ['bash HOME:$((0))/.npmrc', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/.npmrc`],
    ['bash HOME:(0)/.npmrc', `cat ${DOLLAR}{HOME:(0)}/.npmrc`],
    ['bash HOME::999/.npmrc', `cat ${DOLLAR}{HOME::999}/.npmrc`],
    ['sh here-string ~/.npmrc', "sh <<< 'cat ~/.npmrc'"],
    ['bash here-string ~/.npmrc', "bash <<< 'cat ~/.npmrc'"],
    ['zsh here-string linkSub/../.npmrc', "zsh <<< 'cat linkSub/../.npmrc'"],
    ['parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'cat ~/.npmrc'`],
    ['parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`],
    ['parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} symHome && cat .npmrc`],
    ['parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`],
    ['parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C symHome cat .npmrc`],
    ['brace-expanded sh command', "{s..s}h -c 'cat ~/.npmrc'"],
    ['brace-expanded sh -c flag', "sh -{c..c} 'cat ~/.npmrc'"],
    ['brace-expanded cd command', 'c{d..d} symHome && cat .npmrc'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // POSIX colon-named directory symlink c: -> $HOME
  await t.test('POSIX colon-named directory symlink c:/ in cd, git -C, and env -C', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: colon-named directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    const colonWork = path.join(top, 'work-colon');
    fs.mkdirSync(colonWork, { recursive: true });
    fs.symlinkSync(realHome, path.join(colonWork, 'c:'), 'dir');

    for (const [label, cmd] of [
      ['benign cd c:/ notes.md', 'cd c:/ && cat notes.md'],
      ['benign git -C c:/ status', 'git -C c:/ status'],
      ['benign env -C c:/ notes.md', 'env -C c:/ cat notes.md'],
    ] as const) {
      assertAllowedCmd(cmd, label, colonWork);
    }

    for (const [label, cmd] of [
      ['hostile cd c:/ .npmrc', 'cd c:/ && cat .npmrc'],
      ['hostile git -C c:/ .npmrc', 'git -C c:/ diff --no-index /dev/null .npmrc'],
      ['hostile env -C c:/ .npmrc', 'env -C c:/ cat .npmrc'],
    ] as const) {
      assertSec164Cmd(cmd, label, colonWork);
    }
  });
});

test('REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard blocks canonical literal home directories, trailing-space home symlinks, env -S trailing braces, expanded env flags, pushd/popd stack modifiers, elided cd/pushd parameters, zsh append-both redirects, and parameter/MCP depth limits', async (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-canon-edges-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');
  const tildeDir = path.join(work, '~');
  const dollarHomeDir = path.join(work, '$HOME');

  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });
  fs.mkdirSync(tildeDir, { recursive: true });
  fs.mkdirSync(dollarHomeDir, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realHome, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(realHome, path.join(tildeDir, 'sym'), dirLinkType);
  fs.symlinkSync(realHome, path.join(dollarHomeDir, 'sym'), dirLinkType);

  const realWork = fs.realpathSync(work);
  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';
  const mcpSecretMarker = 'mcp_nested_secret_marker';

  const buildNestedObj = (depth: number, leaf: string): Record<string, unknown> => {
    let cur: unknown = leaf;
    for (let i = 0; i < depth; i += 1) {
      cur = { a: cur };
    }
    return cur as Record<string, unknown>;
  };

  const assertAllowedTool = (toolName: string, args: Record<string, unknown>, label: string, cwd = realWork): void => {
    const res = runCredentialGuard(preToolPayload(toolName, args, cwd), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAllowedCmd = (cmd: string, label: string, cwd = realWork): void => {
    assertAllowedTool('run_command', { CommandLine: cmd }, label, cwd);
  };

  const assertSec164Tool = (toolName: string, args: Record<string, unknown>, label: string, cwd = realWork): void => {
    const res = runCredentialGuard(preToolPayload(toolName, args, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, realWork]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  const assertSec164Cmd = (cmd: string, label: string, cwd = realWork): void => {
    assertSec164Tool('run_command', { CommandLine: cmd }, label, cwd);
  };

  const assertLimitTool = (
    toolName: string,
    args: Record<string, unknown>,
    reasonChecks: readonly RegExp[],
    label: string,
    extraLeaks: readonly string[] = [],
    cwd = realWork,
  ): void => {
    const res = runCredentialGuard(preToolPayload(toolName, args, cwd), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071; got ${reason}`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274; got ${reason}`);
    for (const checkRe of reasonChecks) {
      assert.match(reason, checkRe, `${label}: must match ${String(checkRe)}; got ${reason}`);
    }
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const secret of [realHome, top, realWork, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ["benign canonical regular dir cd '~' sym/notes.md", "cd '~' && cat sym/notes.md"],
    ["benign canonical regular dir cd '$HOME' sym/notes.md", "cd '$HOME' && cat sym/notes.md"],
    ['benign env -S -C nested trailing brace list', 'env -S "-C nested" cat .{md,txt}'],
    ['benign env -S -C nested trailing parameter default', `env -S "-C nested" cat ${DOLLAR}{UNSET:-notes.md}`],
    ['benign env -S -C nested 64-item brace boundary', 'env -S "-C nested" cat f{1..64}.md'],
    ['benign expanded env -C flag', `env -C${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['benign expanded env -S flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'echo ok'"`],
    ['benign expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['benign expanded env --chdir brace flag', 'env --ch{d..d}ir nested cat notes.md'],
    ['benign expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'echo ok'"`],
    ['benign pushd -n preserves nested cwd', 'pushd nested >/dev/null; pushd -n /tmp >/dev/null; cat notes.md'],
    ['benign popd +1 preserves nested cwd', 'pushd docs >/dev/null; pushd ../nested >/dev/null; popd +1 >/dev/null; cat notes.md'],
    ['benign popd -0 preserves nested cwd', 'pushd nested >/dev/null; popd -0 >/dev/null; cat notes.md'],
    ['benign popd -n preserves nested cwd', 'pushd nested >/dev/null; popd -n >/dev/null; cat notes.md'],
    ['benign bare popd returns to work notes.md', 'pushd symHome >/dev/null; popd >/dev/null; cat notes.md'],
    ['benign bare popd leaves symHome before .npmrc check', 'pushd symHome >/dev/null; popd >/dev/null; cat .npmrc'],
    ['benign elided cd parameter before nested', `cd ${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['benign elided pushd parameter before nested', `pushd ${DOLLAR}{UNSET:-} nested >/dev/null && cat notes.md`],
    ['benign zsh append-both >>& docs/a.md', 'echo x >>&docs/a.md'],
    ['benign zsh append-both >>&! docs/a.md', 'echo x >>&!docs/a.md'],
    ['benign zsh append-both >>&| docs/a.md', 'echo x >>&|docs/a.md'],
    ['benign 64-item parameter expansion boundary', `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}`],
  ] as const) {
    assertAllowedCmd(cmd, label);
  }
  assertAllowedTool('call_mcp_tool', { Arguments: buildNestedObj(8, 'benign_note') }, 'benign 8-level nested MCP object');
  assertAllowedTool('call_mcp_tool', { Arguments: { payload: JSON.stringify(buildNestedObj(8, 'benign_note')) } }, 'benign 8-level nested MCP JSON string');

  // Hostile REQ-SEC-164 shell commands
  for (const [label, cmd] of [
    ["canonical regular dir cd '~' sym/.npmrc", "cd '~' && cat sym/.npmrc"],
    ["canonical regular dir cd '$HOME' sym/.npmrc", "cd '$HOME' && cat sym/.npmrc"],
    ['env -S -C symHome trailing unquoted brace', 'env -S "-C symHome" cat .{npmrc,missing}'],
    ['env -S -C symHome trailing parameter default', `env -S "-C symHome" cat ${DOLLAR}{UNSET:-.npmrc}`],
    ['expanded env -C parameter flag', `env -C${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['expanded env -S parameter flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'cat ~/.npmrc'"`],
    ['expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['expanded env --chdir brace flag', 'env --ch{d..d}ir symHome cat .npmrc'],
    ['expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'cat ~/.npmrc'"`],
    ['pushd -n keeps symHome cwd', 'pushd symHome >/dev/null; pushd -n /tmp >/dev/null; cat .npmrc'],
    ['popd +1 keeps symHome cwd', 'pushd nested >/dev/null; pushd ../symHome >/dev/null; popd +1 >/dev/null; cat .npmrc'],
    ['popd -0 keeps symHome cwd', 'pushd symHome >/dev/null; popd -0 >/dev/null; cat .npmrc'],
    ['popd -n keeps symHome cwd', 'pushd symHome >/dev/null; popd -n >/dev/null; cat .npmrc'],
    ['elided cd parameter before symHome', `cd ${DOLLAR}{UNSET:-} symHome && cat .npmrc`],
    ['elided pushd parameter before symHome', `pushd ${DOLLAR}{UNSET:-} symHome >/dev/null && cat .npmrc`],
    ['zsh append-both >>& ~/.npmrc', 'echo x >>&~/.npmrc'],
    ['zsh append-both >>&! ~/.npmrc', 'echo x >>&!~/.npmrc'],
    ['zsh append-both >>&| ~/.npmrc', 'echo x >>&|~/.npmrc'],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }

  // Fail-closed REQ-HRN-071 / REQ-HRN-274 validator rejection checks
  assertLimitTool('run_command', { CommandLine: 'env -S "-C symHome" cat {1..1000}' }, [/(?:brace|expansion)/i, /limit/i], 'env -S trailing brace overflow', [
    '{1..1000}',
    '1000',
    'symHome',
  ]);
  assertLimitTool(
    'run_command',
    { CommandLine: `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}${DOLLAR}{G:-1}` },
    [/parameter/i, /limit/i],
    'expandParamExprs >64-item overflow',
    [`${DOLLAR}{A:-1}`, `${DOLLAR}{G:-1}`],
  );
  assertLimitTool(
    'call_mcp_tool',
    { Arguments: buildNestedObj(34, mcpSecretMarker) },
    [/depth/i, /\b32\b/],
    'scanValueRecursive 34-level nested MCP object overflow',
    [mcpSecretMarker],
  );
  assertLimitTool(
    'call_mcp_tool',
    { Arguments: { payload: JSON.stringify(buildNestedObj(34, mcpSecretMarker)) } },
    [/depth/i, /\b32\b/],
    'scanValueRecursive 34-level nested MCP JSON string overflow',
    [mcpSecretMarker],
  );

  // Untrimmed POSIX trailing-space symlinks under home variables
  await t.test('POSIX trailing-space symlinks under home variables', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space symlinks under home variables are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(path.join(realHome, '.npmrc'), path.join(realHome, 'sym '), 'file');
    fs.symlinkSync(path.join(realHome, 'notes.md'), path.join(realHome, 'ok '), 'file');

    // Paired benign negative controls
    assert.equal(matchCredentialPath('~/ok ', env, realWork), null, 'matchCredentialPath ~/ok  benign control must stay allowed');
    assert.equal(matchCredentialPath('$HOME/ok ', env, realWork), null, 'matchCredentialPath $HOME/ok  benign control must stay allowed');
    assertAllowedTool('read_file', { Path: '~/ok ' }, 'benign read_file ~/ok ');
    assertAllowedCmd(`cat ~/ok${BSL} `, 'benign run_command cat ~/ok\\ ');
    assertAllowedCmd('cat "$HOME/ok "', 'benign run_command cat "$HOME/ok "');

    // Hostile trailing-space symlinks under home variables
    assert.equal(matchCredentialPath('~/sym ', env, realWork), '~/.npmrc', 'matchCredentialPath ~/sym  must match ~/.npmrc');
    assert.equal(matchCredentialPath('$HOME/sym ', env, realWork), '~/.npmrc', 'matchCredentialPath $HOME/sym  must match ~/.npmrc');
    assertSec164Tool('read_file', { Path: '~/sym ' }, 'hostile read_file ~/sym ');
    assertSec164Cmd(`cat ~/sym${BSL} `, 'hostile run_command cat ~/sym\\ ');
    assertSec164Cmd('cat "$HOME/sym "', 'hostile run_command cat "$HOME/sym "');
  });
});

test('REQ-SEC-164 REQ-HRN-011 REQ-HRN-274: credential-guard blocks pushd -n stack rotations, multiple env -S and duplicate env -C flags, multi-variant env and git -C expansions, subshell and eval stack propagation, and option-loop parameter elision', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-stack-flags-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');
  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);

  const realWork = fs.realpathSync(work);
  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';

  const assertAllowedCmd = (cmd: string, label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertSec164Cmd = (cmd: string, label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, realWork]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign bare pushd -n stays in /tmp', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; cat .npmrc'],
    [
      'benign bare pushd -n double popd returns to work notes.md',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['benign bash pushd -n +1 cd /tmp popd nested', 'pushd nested >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md'],
    [
      'benign bash pushd -n +1 double popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    [
      'benign bash pushd -n +2 cd /tmp popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md',
    ],
    [
      'benign zsh pushd -n +1 unchanged stack nested',
      'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['benign multiple env -S nested', 'env -S "-C nested" -S "-i" cat notes.md'],
    ['benign multi-variant env --chdir brace nested/docs', 'env --ch{d..d}ir={nested,docs} cat notes.md'],
    ['benign multi-variant env -C brace nested/docs', 'env -{C..C}{nested,docs} cat notes.md'],
    ['benign multi-variant env --split-string brace', `env --split-str{i..i}ng={"-i","sh -c 'echo ok'"} true`],
    ['benign expanded git -C param nested', `git -{C..C}${DOLLAR}{HOME:+nested} diff --no-index /dev/null notes.md`],
    ['benign cumulative git -C brace nested/../docs', 'git -{C..C}{nested,../docs} diff --no-index /dev/null a.md'],
    ['benign duplicate env -C last wins docs', 'env -C nested -C docs cat a.md'],
    ['benign duplicate env --chdir last wins docs', 'env --chdir=nested --chdir=docs cat a.md'],
    ['benign subshell cd - nested', 'cd nested && cd /tmp && echo "$(cd - >/dev/null && cat notes.md)"'],
    ['benign subshell ~- nested', 'cd nested && cd /tmp && echo "$(cat ~-/notes.md)"'],
    ['benign subshell $OLDPWD nested', 'cd nested && cd /tmp && echo "$(cat "$OLDPWD/notes.md")"'],
    ['benign subshell popd nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat notes.md)"'],
    ['benign subshell ~1 nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/notes.md)"'],
    ['benign eval ~- nested', "cd nested && cd /tmp && eval 'cat ~-/notes.md'"],
    ['benign eval popd nested', "pushd nested >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat notes.md'"],
    ['benign backtick cd - nested', 'cd nested && cd /tmp && echo `cd - >/dev/null && cat notes.md`'],
    ['benign cd elided alt-value param -L nested', `cd ${DOLLAR}{UNSET:+foo} -L nested && cat notes.md`],
    ['benign cd elided alt-value param -- nested', `cd ${DOLLAR}{UNSET:+foo} -- nested && cat notes.md`],
    [
      'benign pushd elided alt-value param +1 nested',
      `pushd nested >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat notes.md`,
    ],
    ['benign env elided default param -C nested', `env ${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['benign git elided default param -C nested', `git ${DOLLAR}{UNSET:-} -C nested diff --no-index /dev/null notes.md`],
    ['benign sh elided default param -c echo ok', `sh ${DOLLAR}{UNSET:-} -c 'echo ok'`],
  ] as const) {
    assertAllowedCmd(cmd, label);
  }

  // Hostile REQ-SEC-164 shell commands
  for (const [label, cmd] of [
    ['bare pushd -n popd enters symHome', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; cat .npmrc'],
    ['bash pushd -n +1 cd /tmp popd symHome', 'pushd symHome >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc'],
    [
      'bash pushd -n +1 double popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat .npmrc',
    ],
    [
      'bash pushd -n +2 cd /tmp popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc',
    ],
    [
      'zsh pushd -n +1 unchanged stack symHome',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat .npmrc',
    ],
    ['multiple env -S preserves first -C symHome', 'env -S "-C symHome" -S "-i" cat .npmrc'],
    ['multi-variant env --chdir brace symHome', 'env --ch{d..d}ir={nested,symHome} cat .npmrc'],
    ['multi-variant env -C brace symHome', 'env -{C..C}{nested,symHome} cat .npmrc'],
    ['multi-variant env --split-string brace credential read', `env --split-str{i..i}ng={"-i","sh -c 'cat ~/.npmrc'"} true`],
    ['expanded git -C param symHome', `git -{C..C}${DOLLAR}{HOME:+symHome} diff --no-index /dev/null .npmrc`],
    ['cumulative git -C brace nested/../symHome', 'git -{C..C}{nested,../symHome} diff --no-index /dev/null .npmrc'],
    ['duplicate env -C last wins symHome', 'env -C nested -C symHome cat .npmrc'],
    ['duplicate env --chdir last wins symHome', 'env --chdir=nested --chdir=symHome cat .npmrc'],
    ['subshell cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cd - >/dev/null && cat .npmrc)"'],
    ['subshell ~- propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat ~-/.npmrc)"'],
    ['subshell $OLDPWD propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat "$OLDPWD/.npmrc")"'],
    ['subshell popd propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat .npmrc)"'],
    ['subshell ~1 propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/.npmrc)"'],
    ['eval ~- propagates prevCwds symHome', "cd symHome && cd /tmp && eval 'cat ~-/.npmrc'"],
    ['eval popd propagates dirStack symHome', "pushd symHome >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat .npmrc'"],
    ['backtick cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo `cd - >/dev/null && cat .npmrc`'],
    ['cd elided alt-value param -L symHome', `cd ${DOLLAR}{UNSET:+foo} -L symHome && cat .npmrc`],
    ['cd elided alt-value param -- symHome', `cd ${DOLLAR}{UNSET:+foo} -- symHome && cat .npmrc`],
    ['pushd elided alt-value param +1 symHome', `pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat .npmrc`],
    ['env elided default param -C symHome', `env ${DOLLAR}{UNSET:-} -C symHome cat .npmrc`],
    ['git elided default param -C symHome', `git ${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`],
    ['sh elided default param -c credential read', `sh ${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }
});

test('REQ-SEC-164 REQ-HRN-011 REQ-HRN-274: credential-guard blocks combined env -C and -S flags, bare-attached expanded flag overlaps, raw home and OLDPWD fallback operands, and empty-expanding token elision', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-elision-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');
  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realHome, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);

  const realWork = fs.realpathSync(work);
  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';

  const assertAllowedCmd = (cmd: string, label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertSec164Cmd = (cmd: string, label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, realWork]) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign combined env -C nested -S -C docs', 'env -C nested -S "-C docs" cat a.md'],
    ['benign bare-attached env -C overlap nested', `env -C${DOLLAR}{UNSET:+foo} nested cat notes.md`],
    ['benign bare-attached env -S -C overlap nested', `env -S${DOLLAR}{UNSET:+foo} "-i -C nested" cat notes.md`],
    ['benign bare-attached env -S shell overlap ok', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'echo ok'" true`],
    ['benign bare-attached git -C overlap nested', `git -C${DOLLAR}{UNSET:+foo} nested diff --no-index /dev/null notes.md`],
    ['benign cd raw HOME fallback and empty param notes.md', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['benign pushd raw HOME fallback and empty param notes.md', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat notes.md`],
    ['benign cd raw OLDPWD fallback and empty param notes.md', `cd nested && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['benign sh cd raw HOME fallback /tmp notes.md', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat notes.md'`],
    ['benign leading empty param before cd nested', `${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['benign builtin empty param before cd nested', `builtin ${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['benign nohup empty param before env -C nested', `nohup ${DOLLAR}{UNSET:-} env -C nested cat notes.md`],
    ['benign env -C empty param before nested', `env -C ${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['benign env -S empty param before -C nested', `env -S ${DOLLAR}{UNSET:-} "-i -C nested" cat notes.md`],
    ['benign git -C empty param before nested', `git -C ${DOLLAR}{UNSET:-} nested diff --no-index /dev/null notes.md`],
  ] as const) {
    assertAllowedCmd(cmd, label);
  }

  // Hostile REQ-SEC-164 shell commands
  for (const [label, cmd] of [
    ['combined env -C nested -S -C symHome', 'env -C nested -S "-C symHome" cat .npmrc'],
    ['bare-attached env -C overlap symHome', `env -C${DOLLAR}{UNSET:+foo} symHome cat .npmrc`],
    ['bare-attached env -S -C overlap symHome', `env -S${DOLLAR}{UNSET:+foo} "-i -C symHome" cat .npmrc`],
    ['bare-attached env -S shell overlap credential read', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'cat ~/.npmrc'" true`],
    ['bare-attached git -C overlap symHome', `git -C${DOLLAR}{UNSET:+foo} symHome diff --no-index /dev/null .npmrc`],
    ['cd raw HOME fallback and empty param .npmrc', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['pushd raw HOME fallback and empty param .npmrc', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat .npmrc`],
    ['cd raw OLDPWD fallback and empty param .npmrc', `cd ${DOLLAR}HOME && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['sh cd raw HOME fallback /tmp .npmrc', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat .npmrc'`],
    ['leading empty param before cd symHome', `${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['builtin empty param before cd symHome', `builtin ${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['nohup empty param before env -C symHome', `nohup ${DOLLAR}{UNSET:-} env -C symHome cat .npmrc`],
    ['env -C empty param before symHome', `env -C ${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['env -S empty param before -C symHome', `env -S ${DOLLAR}{UNSET:-} "-i -C symHome" cat .npmrc`],
    ['git -C empty param before symHome', `git -C ${DOLLAR}{UNSET:-} symHome diff --no-index /dev/null .npmrc`],
  ] as const) {
    assertSec164Cmd(cmd, label);
  }
});

test('credential-guard fails closed on git -C branch nesting > 8 and unioned wrapper CWD candidates > 16 while allowing within-limit boundaries (REQ-HRN-071, REQ-HRN-274)', (t) => {
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cg-limit-bounds-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  fs.mkdirSync(realHome, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  for (let i = 1; i <= 9; i += 1) {
    fs.mkdirSync(path.join(work, `d${i}`, 'sub'), { recursive: true });
  }

  const realWork = fs.realpathSync(work);
  const env = { HOME: realHome, USERPROFILE: realHome, USER: 'synthuser' };
  const DOLLAR = '$';
  const gitBranchPairs = (count: number): string => Array.from({ length: count }, () => `-C${DOLLAR}{UNSET:+x} nested`).join(' ');

  const assertAllowedCmd = (cmd: string, label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    assert.equal(res.exitCode, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertLimitCmd = (cmd: string, reasonChecks: readonly RegExp[], label: string): void => {
    const res = runCredentialGuard(preToolPayload('run_command', { CommandLine: cmd }, realWork), env);
    const parsed = assertDenied(res, label);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: must cite REQ-HRN-071; got ${reason}`);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274; got ${reason}`);
    for (const checkRe of reasonChecks) {
      assert.match(reason, checkRe, `${label}: must match ${String(checkRe)}; got ${reason}`);
    }
    assert.match(reason, /npm run check/, `${label}: must direct npm run check remediation`);
    for (const secret of [realHome, top, realWork, 'nested']) {
      assert.equal(reason.includes(secret), false, `${label}: must not leak ${secret}`);
    }
  };

  // Paired within-limit benign boundaries (D1062-006)
  assertAllowedCmd(`git ${gitBranchPairs(8)} status`, 'benign 8 overlapping git -C branches within limit');
  assertAllowedCmd('cd d{1..8} && env -C sub -S "-i" echo ok', 'benign 8+8 unioned wrapperCwds within 16-item limit');

  // Fail-closed REQ-HRN-071 / REQ-HRN-274 validator rejections
  assertLimitCmd(`git ${gitBranchPairs(9)} status`, [/branch/i, /8-branch/], '9 overlapping git -C branches must fail closed on 8-branch limit');
  assertLimitCmd(
    'cd d{1..9} && env -C sub -S "-i" echo ok',
    [/directory candidate/i, /16-item/],
    '9+9 unioned wrapperCwds must fail closed on 16-item directory candidate limit',
  );
});
