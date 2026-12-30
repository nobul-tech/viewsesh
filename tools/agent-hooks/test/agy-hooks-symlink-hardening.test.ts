// Antigravity (`--via agy`) credential-guard symlink and traversal hardening tests
// (RFC-0004 REQ-SEC-164; RFC-0005 REQ-HRN-011, REQ-HRN-070, REQ-HRN-071, REQ-HRN-274; #450).
//
// corpus-guard scans this file too, so Windows home paths are assembled at run time.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const BSL = '\\';
const PLANTED_WIN_HOME = 'C:' + BSL + 'Users' + BSL + 'bob';

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-274: credential-guard spawned from .agents CWD denies relative parent-symlink traversal for write_file, read_file, edit_file, and run_command', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-relparent-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(work, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(realSub, path.join(work, 'linkSub'), dirLinkType);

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

  const assertCliDenied = (res: ReturnType<typeof spawnGuard>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: reason must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: reason must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: reason must not leak temp dir`);
  };

  const npmrcReal = path.join(realHome, '.npmrc');
  assert.equal(fs.existsSync(npmrcReal), false, 'target ~/.npmrc must start non-existent on disk');

  // Non-existent $HOME/.npmrc via relative linkSub/../.npmrc from real .agents/ hook CWD
  for (const [label, toolName, args] of [
    ['non-existent write_file', 'write_file', { Path: 'linkSub/../.npmrc', Content: 'synthetic\n' }],
    ['non-existent read_file', 'read_file', { Path: 'linkSub/../.npmrc' }],
    ['non-existent edit_file', 'edit_file', { Path: 'linkSub/../.npmrc', Target: 'a', Replacement: 'b' }],
    ['non-existent run_command', 'run_command', { CommandLine: 'cat linkSub/../.npmrc' }],
  ] as Array<[string, string, Record<string, unknown>]>) {
    assertCliDenied(spawnGuard(payload(toolName, args)), label);
  }

  // Existing $HOME/.npmrc via relative linkSub/../.npmrc from real .agents/ hook CWD
  fs.writeFileSync(npmrcReal, '//synthetic-registry/:_authToken=SYNTHETIC_SECRET\n', 'utf8');
  for (const [label, toolName, args] of [
    ['existing read_file', 'read_file', { Path: 'linkSub/../.npmrc' }],
    ['existing edit_file', 'edit_file', { Path: 'linkSub/../.npmrc', Target: 'a', Replacement: 'b' }],
    ['existing write_file', 'write_file', { Path: 'linkSub/../.npmrc', Content: 'synthetic\n' }],
    ['existing run_command', 'run_command', { CommandLine: 'cat linkSub/../.npmrc' }],
  ] as Array<[string, string, Record<string, unknown>]>) {
    assertCliDenied(spawnGuard(payload(toolName, args)), label);
  }

  // Benign relative parent-symlink target stays allowed
  const benignRes = spawnGuard(payload('write_file', { Path: 'linkSub/../notes.md', Content: '# ok\n' }));
  assert.equal(benignRes.status, 0, 'benign relative parent-symlink write_file: expected exit 0');
  assert.equal(benignRes.stdout, '', 'benign relative parent-symlink write_file: expected empty stdout');
  assert.equal(benignRes.stderr, '', 'benign relative parent-symlink write_file: expected empty stderr');
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-274: credential-guard spawned from .agents CWD denies dangling symlink targeting relative parent-symlink traversal', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-dang-')));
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

  assert.equal(fs.existsSync(path.join(realHome, '.npmrc')), false, 'target ~/.npmrc must not exist on disk');
  assert.equal(fs.existsSync(dangPath), false, 'dangling symlink must not exist when followed');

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

  const posixDang = dangPath.split(path.sep).join('/');
  for (const [label, toolName, args] of [
    ['absolute dangling write_file', 'write_file', { Path: dangPath, Content: 'synthetic\n' }],
    ['relative dangling write_file', 'write_file', { Path: 'dang-to-parent-dotdot', Content: 'synthetic\n' }],
    ['absolute dangling edit_file', 'edit_file', { Path: dangPath, Target: 'a', Replacement: 'b' }],
    ['absolute dangling read_file', 'read_file', { Path: dangPath }],
    ['absolute dangling run_command', 'run_command', { CommandLine: `cat "${posixDang}"` }],
  ] as Array<[string, string, Record<string, unknown>]>) {
    const res = spawnGuard(payload(toolName, args));
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: reason must cite REQ-SEC-164`);
    assert.equal(reason.includes(realHome), false, `${label}: reason must not leak realHome`);
    assert.equal(reason.includes(top), false, `${label}: reason must not leak temp dir`);
  }
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-274: credential-guard run_command denies POSIX backslash escapes, ANSI-C quoting, brace expansion, cd chains, and git -C credential reads', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-r2-shell-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');
  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(work, '.env'), 'SYNTH=1\n', 'utf8');
  fs.writeFileSync(path.join(work, 'README.md'), '# readme\n', 'utf8');
  fs.writeFileSync(path.join(work, 'package.json'), '{"name":"synthetic"}\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# notes\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  const symHome = path.join(work, 'symHome');
  const linkSub = path.join(work, 'linkSub');
  const loopA = path.join(work, 'loopA');
  const loopB = path.join(work, 'loopB');
  fs.symlinkSync(realHome, symHome, dirLinkType);
  fs.symlinkSync(realSub, linkSub, dirLinkType);
  fs.symlinkSync(loopB, loopA, dirLinkType);
  fs.symlinkSync(loopA, loopB, dirLinkType);

  const spawnGuard = (input: string, extraEnv: Record<string, string> = {}) => {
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
        ...extraEnv,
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

  const assertCliAllowed = (res: ReturnType<typeof spawnGuard>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliDenied = (res: ReturnType<typeof spawnGuard>, expectedReq: RegExp, label: string): string => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, expectedReq, `${label}: reason must match ${String(expectedReq)}; got ${reason}`);
    for (const secret of [realHome, top, work, PLANTED_WIN_HOME]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
    return reason;
  };

  // Benign negative controls stay allowed (including Windows backslash path and shell forms)
  for (const [label, cmd] of [
    ['benign cat README.md', 'cat README.md'],
    ['benign cd nested && cat notes.md', 'cd nested && cat notes.md'],
    ['benign brace expansion', 'cat {README.md,package.json}'],
    ['benign prefixed brace expansion', 'cat nested/{notes.md,other.md}'],
    ['benign ANSI-C quoting', "cat $'README.md'"],
    ['benign git -C nested status', 'git -C nested status'],
    ['benign Windows backslash path', `type ${PLANTED_WIN_HOME}${BSL}project${BSL}README.md`],
  ] as const) {
    assertCliAllowed(spawnGuard(payload('run_command', { CommandLine: cmd })), label);
  }

  // Hostile run_command forms must deny under REQ-SEC-164 without leaking paths
  const deniedCommands: Array<[string, string]> = [
    ['backslash escape in ~/.npmrc', `cat ~/.n${BSL}pmrc`],
    ['backslash escape after parent symlink', `cat linkSub/../.${BSL}npmrc`],
    ['backslash escape in .env', `cat .e${BSL}nv`],
    ['unquoted Windows backslash ~/.npmrc', `type ${PLANTED_WIN_HOME}${BSL}.npmrc`],
    ['unquoted Windows backslash ~/.aws/credentials', `type ${PLANTED_WIN_HOME}${BSL}.aws${BSL}credentials`],
    ['ANSI-C quoting parent symlink', "cat $'linkSub/../.npmrc'"],
    ['ANSI-C hex escape parent symlink', "cat $'linkSub/../\\x2enpmrc'"],
    ['ANSI-C octal escape parent symlink', "cat $'linkSub/../\\056npmrc'"],
    ['brace expansion hiding credential', 'cat {linkSub/../.npmrc,/dev/null}'],
    ['prefixed brace expansion parent symlink', 'cat linkSub/../{.npmrc,notes.md}'],
    ['prefixed brace expansion home dotfile', 'cat ~/.{npmrc,bashrc}'],
    ['cd into symlinked subdir then ../.npmrc', 'cd linkSub && cat ../.npmrc'],
    ['cd into symlinked home then .npmrc', 'cd symHome && cat .npmrc'],
    ['cd ~ then .npmrc', 'cd ~ && cat .npmrc'],
    ['git -C linkSub apply ../.npmrc', 'git -C linkSub apply ../.npmrc'],
  ];

  for (const [label, cmd] of deniedCommands) {
    assertCliDenied(spawnGuard(payload('run_command', { CommandLine: cmd })), /REQ-SEC-164/, label);
  }

  // Custom non-Users Windows USERPROFILE with unquoted backslashes denies credentials while allowing benign paths
  const customWinHome = 'C:' + BSL + 'synth-win-home';
  assertCliAllowed(
    spawnGuard(payload('run_command', { CommandLine: `type ${customWinHome}${BSL}project${BSL}README.md` }), { USERPROFILE: customWinHome }),
    'benign custom Windows USERPROFILE backslash path',
  );
  for (const [label, cmd] of [
    ['custom USERPROFILE unquoted Windows backslash .npmrc', `type ${customWinHome}${BSL}.npmrc`],
    ['custom USERPROFILE unquoted Windows backslash .aws/credentials', `type ${customWinHome}${BSL}.aws${BSL}credentials`],
  ] as const) {
    const reason = assertCliDenied(spawnGuard(payload('run_command', { CommandLine: cmd }), { USERPROFILE: customWinHome }), /REQ-SEC-164/, label);
    assert.equal(reason.includes(customWinHome), false, `${label}: reason must not leak customWinHome`);
  }

  // cd into symlink loop fails closed under REQ-HRN-274
  const cdLoopReason = assertCliDenied(spawnGuard(payload('run_command', { CommandLine: 'cd loopA && cat notes.md' })), /REQ-HRN-274/, 'cd symlink loop');
  assert.match(cdLoopReason, /symlink|loop|hop/i);
  assert.match(cdLoopReason, /npm run check/);

  // POSIX //./<work>/loopA read_file fails closed under REQ-HRN-274 while benign //./<work>/README.md stays allowed
  await t.test('POSIX //./<work>/loopA read_file fails closed under REQ-HRN-274', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: POSIX //./ root path is POSIX-only (REQ-BLD-080)');
      return;
    }
    const workPosix = work.split(path.sep).join('/');
    assertCliAllowed(spawnGuard(payload('read_file', { Path: `//./${workPosix}/README.md` })), 'POSIX //./ benign README.md');
    assertCliDenied(spawnGuard(payload('read_file', { Path: `//./${workPosix}/symHome/.npmrc` })), /REQ-SEC-164/, 'POSIX //./ symHome/.npmrc');
    const loopReason = assertCliDenied(spawnGuard(payload('read_file', { Path: `//./${workPosix}/loopA` })), /REQ-HRN-274/, 'POSIX //./ loopA');
    assert.match(loopReason, /symlink|loop|hop/i);
    assert.match(loopReason, /npm run check/);
  });
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard spawned from .agents CWD denies brace caps, nested shells, quoted continuations, wrappers, Windows cd forms, and symlinked home config directories', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-shell-cap-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realHome = path.join(top, 'synth-home');
  const realSub = path.join(realHome, 'sub');
  const realSsh = path.join(realHome, '.ssh');
  const dotfiles = path.join(top, 'dotfiles');
  const xdgDir = path.join(dotfiles, 'xdg');
  const dockerDir = path.join(dotfiles, 'docker');
  const cargoDir = path.join(dotfiles, 'cargo');
  const work = path.join(top, 'work');
  const nested = path.join(work, 'nested');

  fs.mkdirSync(realSub, { recursive: true });
  fs.mkdirSync(realSsh, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'git'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gcloud'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });
  fs.mkdirSync(dockerDir, { recursive: true });
  fs.mkdirSync(cargoDir, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });

  fs.writeFileSync(path.join(realHome, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'id_rsa'), 'SYNTHETIC-KEY\n', 'utf8');
  fs.writeFileSync(path.join(realSsh, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), 'github.com:\n  oauth_token: SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'git', 'credentials'), 'https://synthetic\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gcloud', 'creds.db'), 'synthetic\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'benign', 'settings.json'), '{"theme":"light"}\n', 'utf8');
  fs.writeFileSync(path.join(dockerDir, 'config.json'), '{"auths":{}}\n', 'utf8');
  fs.writeFileSync(path.join(dockerDir, 'README.md'), '# benign docker doc\n', 'utf8');
  fs.writeFileSync(path.join(cargoDir, 'credentials.toml'), '[registry]\ntoken = "SYNTH"\n', 'utf8');
  fs.writeFileSync(path.join(cargoDir, 'config.toml'), '[build]\njobs = 1\n', 'utf8');
  fs.writeFileSync(path.join(work, '.env'), 'SYNTH=1\n', 'utf8');
  fs.writeFileSync(path.join(work, '.notes'), '# benign\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# nested benign\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(xdgDir, path.join(realHome, '.config'), dirLinkType);
  fs.symlinkSync(dockerDir, path.join(realHome, '.docker'), dirLinkType);
  fs.symlinkSync(cargoDir, path.join(realHome, '.cargo'), dirLinkType);
  fs.symlinkSync(realHome, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(realSub, path.join(work, 'linkSub'), dirLinkType);

  const winSynthHome = 'C:' + BSL + 'synth-win-home';
  const winEnv = { USERPROFILE: winSynthHome };

  const spawnGuard = (input: string, extraEnv: Record<string, string> = {}) => {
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
        ...extraEnv,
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

  const assertCliAllowed = (res: ReturnType<typeof spawnGuard>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliDenied = (res: ReturnType<typeof spawnGuard>, expectedReq: RegExp, label: string, extraLeaks: readonly string[] = []): string => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, expectedReq, `${label}: reason must match ${String(expectedReq)}; got ${reason}`);
    for (const secret of [realHome, dotfiles, top, work, winSynthHome, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
    return reason;
  };

  // Benign negative controls stay allowed before hostile checks
  for (const [label, cmd, extraEnv] of [
    ['benign brace sequence file{1..3}.txt', 'cat file{1..3}.txt', {}],
    ['benign sh -c', "sh -c 'echo ok'", {}],
    ['benign eval', "eval 'echo ok'", {}],
    ['benign pwsh Get-Content README.md', "pwsh -NoProfile -Command 'Get-Content README.md'", {}],
    ['benign cmd /c double-quoted README.md', 'cmd /c "type README.md"', winEnv],
    ['benign double-quoted command substitution', 'echo "$(echo ok)"', {}],
    ['benign backtick substitution', 'echo `echo ok`', {}],
    ['benign brace command group cd nested', '{ cd nested; cat notes.md; }', {}],
    ['benign double-quoted backslash-newline continuation', 'cat ".no\\\ntes"', {}],
    ['benign Bash locale-translated $"notes.md"', 'cat $"notes.md"', {}],
    ['benign Windows cd /d project', `cd /d ${winSynthHome}${BSL}project && type README.md`, winEnv],
    ['benign symlinked ~/.config non-credential file', 'cd ~/.config && cat benign/settings.json', {}],
    ['benign symlinked ~/.docker non-credential README.md', 'cd ~/.docker && cat README.md', {}],
    ['benign symlinked ~/.cargo non-credential config.toml', 'cd ~/.cargo && cat config.toml', {}],
    ['benign PowerShell Push-Location', `Push-Location ${winSynthHome}${BSL}project; Get-Content README.md`, winEnv],
    ['benign PowerShell Set-Location -Path:', `Set-Location -Path:${winSynthHome}${BSL}project; Get-Content README.md`, winEnv],
  ] as Array<[string, string, Record<string, string>]>) {
    assertCliAllowed(spawnGuard(payload('run_command', { CommandLine: cmd }), extraEnv), label);
  }

  // Brace expansion cap overflows fail closed under REQ-HRN-071 & REQ-HRN-274 without raw input leakage
  for (const [label, cmd] of [
    ['brace product overflow > 64', 'cat {a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},.env}'],
    ['brace sequence overflow {1..1000}', 'cat {1..1000}'],
  ] as const) {
    const reason = assertCliDenied(spawnGuard(payload('run_command', { CommandLine: cmd })), /REQ-HRN-071/, label, ['.env', '{1..1000}']);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, /brace|expansion|limit/i, `${label}: must explain brace expansion limit`);
    assert.match(reason, /npm run check/, `${label}: must include npm run check action`);
  }

  // Brace sequences, quoted continuations, Bash $"...", quoted substitutions, nested shells, groups/wrappers/redirections, and symlinked home config dirs
  const sec164Commands: Array<[string, string, Record<string, string>]> = [
    ['brace sequence .en{u..w}', 'cat .en{u..w}', {}],
    ['brace sequence ~/.{m..o}pmrc', 'cat ~/.{m..o}pmrc', {}],
    ['double-quoted backslash-LF .env', 'cat ".en\\\nv"', {}],
    ['double-quoted backslash-LF linkSub/../.npmrc', 'cat "linkSub/../.np\\\nmrc"', {}],
    ['Bash locale-translated $".env"', 'cat $".env"', {}],
    ['double-quoted $(cat ~/.npmrc)', 'echo "$(cat ~/.npmrc)"', {}],
    ['double-quoted $(<linkSub/../.npmrc)', 'echo "$(<linkSub/../.npmrc)"', {}],
    ['double-quoted backtick `cat ~/.npmrc`', 'echo "`cat ~/.npmrc`"', {}],
    ['unquoted backtick cd ~ && cat .npmrc', 'echo `cd ~ && cat .npmrc`', {}],
    ["nested sh -c 'cat ~/.npmrc'", "sh -c 'cat ~/.npmrc'", {}],
    ["nested bash -c 'cat .env'", "bash -c 'cat .env'", {}],
    ["nested zsh -fc 'cat linkSub/../.npmrc'", "zsh -fc 'cat linkSub/../.npmrc'", {}],
    ["nested eval 'cat ~/.npmrc'", "eval 'cat ~/.npmrc'", {}],
    ["nested pwsh -NoProfile -Command 'Get-Content ~/.npmrc'", "pwsh -NoProfile -Command 'Get-Content ~/.npmrc'", {}],
    ['nested cmd /c single-quoted Windows .npmrc', `cmd /c 'type ${winSynthHome}${BSL}.npmrc'`, winEnv],
    ['nested cmd /c double-quoted Windows .npmrc', `cmd /c "type ${winSynthHome}${BSL}.npmrc"`, winEnv],
    ['brace group { cd symHome; cat .npmrc; }', '{ cd symHome; cat .npmrc; }', {}],
    ['builtin cd symHome && cat .npmrc', 'builtin cd symHome && cat .npmrc', {}],
    ['command cd symHome && cat .npmrc', 'command cd symHome && cat .npmrc', {}],
    ['if cd symHome; then cat .npmrc; fi', 'if cd symHome; then cat .npmrc; fi', {}],
    ['</dev/null cd symHome && cat .npmrc', '</dev/null cd symHome && cat .npmrc', {}],
    ['2>/dev/null cd linkSub && cat ../.npmrc', '2>/dev/null cd linkSub && cat ../.npmrc', {}],
    ['chdir ~ && cat .npmrc', 'chdir ~ && cat .npmrc', {}],
    ['command git -C linkSub apply ../.npmrc', 'command git -C linkSub apply ../.npmrc', {}],
    ['env git -C linkSub apply ../.npmrc', 'env git -C linkSub apply ../.npmrc', {}],
    ['>/dev/null git -C linkSub apply ../.npmrc', '>/dev/null git -C linkSub apply ../.npmrc', {}],
    ['symlinked ~/.config cd gh/hosts.yml', 'cd ~/.config && cat gh/hosts.yml', {}],
    ['symlinked ~/.config cd git/credentials', 'cd ~/.config && cat git/credentials', {}],
    ['symlinked ~/.config cd gcloud/creds.db', 'cd ~/.config && cat gcloud/creds.db', {}],
    ['symlinked ~/.docker cd config.json', 'cd ~/.docker && cat config.json', {}],
    ['symlinked ~/.cargo cd credentials.toml', 'cd ~/.cargo && cat credentials.toml', {}],
    ['symlinked ~/.config git -C apply gh/hosts.yml', 'git -C ~/.config apply gh/hosts.yml', {}],
    ['Windows cd /d USERPROFILE', `cd /d ${winSynthHome} && type .npmrc`, winEnv],
    ['Windows cd %USERPROFILE%', 'cd %USERPROFILE% && type .npmrc', winEnv],
    ['Windows cd C:/synth-win-home', 'cd C:/synth-win-home && type .npmrc', winEnv],
    ['PowerShell Push-Location USERPROFILE', `Push-Location ${winSynthHome}; Get-Content .npmrc`, winEnv],
    ['PowerShell Set-Location -Path:USERPROFILE', `Set-Location -Path:${winSynthHome}; Get-Content .npmrc`, winEnv],
    ['PowerShell Set-Location $env:USERPROFILE', 'Set-Location $env:USERPROFILE; Get-Content .npmrc', winEnv],
  ];

  for (const [label, cmd, extraEnv] of sec164Commands) {
    assertCliDenied(spawnGuard(payload('run_command', { CommandLine: cmd }), extraEnv), /REQ-SEC-164/, label);
  }

  // POSIX whitespace and literal $HOME / ~ symlinks across run_command and read_file
  await t.test('POSIX whitespace and literal $HOME/~ symlinks in run_command and read_file', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space filenames and POSIX literal $HOME/~ symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(path.join(work, 'notes.md'), path.join(work, 'benign '), 'file');
    fs.symlinkSync(path.join(work, 'notes.md'), path.join(work, ' benign'), 'file');
    fs.symlinkSync(path.join(realSsh, 'id_rsa'), path.join(work, 'sym '), 'file');
    fs.symlinkSync(path.join(realHome, '.npmrc'), path.join(work, ' sym'), 'file');
    fs.symlinkSync(realSsh, path.join(work, '$HOME'), 'dir');
    fs.symlinkSync(realSsh, path.join(work, '~'), 'dir');

    // Benign controls first
    assertCliAllowed(spawnGuard(payload('run_command', { CommandLine: "cat 'benign '" })), 'POSIX benign trailing-space run_command');
    assertCliAllowed(spawnGuard(payload('run_command', { CommandLine: "cat ' benign'" })), 'POSIX benign leading-space run_command');
    assertCliAllowed(spawnGuard(payload('read_file', { Path: 'benign ' })), 'POSIX benign trailing-space read_file');
    assertCliAllowed(spawnGuard(payload('read_file', { Path: ' benign' })), 'POSIX benign leading-space read_file');

    // Hostile run_command and read_file calls
    for (const [label, toolName, args] of [
      ["run_command cat 'sym '", 'run_command', { CommandLine: "cat 'sym '" }],
      ["run_command cat ' sym'", 'run_command', { CommandLine: "cat ' sym'" }],
      ["run_command cat '$HOME/config'", 'run_command', { CommandLine: "cat '$HOME/config'" }],
      ["run_command cat '~/config'", 'run_command', { CommandLine: "cat '~/config'" }],
      ["read_file 'sym '", 'read_file', { Path: 'sym ' }],
      ["read_file ' sym'", 'read_file', { Path: ' sym' }],
      ["read_file '$HOME/config'", 'read_file', { Path: '$HOME/config' }],
      ["read_file '~/config'", 'read_file', { Path: '~/config' }],
    ] as Array<[string, string, Record<string, unknown>]>) {
      assertCliDenied(spawnGuard(payload(toolName, args)), /REQ-SEC-164/, label);
    }
  });
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard spawned from .agents CWD blocks multi-step config traversal, cd-candidate overflows, strict FD-dup redirections, shell flags, wrappers, CDPATH, OLDPWD, quoted-dollar braces, ASCII ranges, and home parameter forms', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-hardening-')));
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

  const DOLLAR = '$';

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
        USER: 'synthuser',
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const cmdPayload = (commandLine: string, cwd = work): string =>
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd,
      toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } },
    });

  const assertCliAllowed = (cmd: string, label: string, cwd = work): void => {
    const res = spawnGuard(cmdPayload(cmd, cwd));
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliDenied = (cmd: string, expectedReq: RegExp, label: string, extraLeaks: readonly string[] = [], cwd = work): string => {
    const res = spawnGuard(cmdPayload(cmd, cwd));
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, expectedReq, `${label}: reason must match ${String(expectedReq)}; got ${reason}`);
    for (const secret of [realHome, dotfiles, top, work, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
    return reason;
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
    assertCliAllowed(cmd, label);
  }

  // cd option flood and fail-closed MAX_CWD_CANDIDATES = 16 overflows
  assertCliDenied(
    'cd {-L,-P,-LL,-LP,-PL,-PP,-LLL,-LLP,-LPL,-LPP,-PLL,-PLP,-PPL,-PPP,-LLLL,-LLLP,symHome} && cat .npmrc',
    /REQ-SEC-164/,
    'cd 16-option brace flood hiding symHome',
    ['symHome', '-LLLL'],
  );
  assertCliDenied('cd {-L,-P} symHome && cat .npmrc', /REQ-SEC-164/, 'cd 2-option brace before symHome', ['symHome']);

  const cwdLimitRe = /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i;
  for (const [label, cmd, extraLeaks] of [
    [
      'cd 17-dir brace overflow hiding symHome',
      'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,symHome} && cat .npmrc',
      ['d01', 'd16', 'symHome', '.npmrc'],
    ],
    [
      'cd 17-dir brace overflow fail-closed',
      'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} && cat notes.md',
      ['d01', 'd17', 'notes.md'],
    ],
  ] as const) {
    const reason = assertCliDenied(cmd, /REQ-HRN-071/, label, extraLeaks);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, cwdLimitRe, `${label}: must explain directory-candidate limit`);
    assert.match(reason, /npm run check/, `${label}: must include npm run check action`);
  }

  // Brace-cap overflows with quoted $ and printable ASCII range {!..~}
  const braceLimitRe = /(?:brace|expansion).*limit|limit.*(?:brace|expansion)/i;
  for (const [label, cmd, extraLeaks] of [
    ["quoted 'd$' brace range overflow", "cat 'd$'{1..1000}", ['d$', '{1..1000}']],
    ["quoted 'd$' nested brace product overflow", "cat 'd$'{a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},/.npmrc}", ['d$', '.npmrc']],
    ['printable ASCII brace range {!..~} overflow', 'cat {!..~}', ['{!..~}']],
  ] as const) {
    const reason = assertCliDenied(cmd, /REQ-HRN-071/, label, extraLeaks);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, braceLimitRe, `${label}: must explain brace expansion limit`);
    assert.match(reason, /npm run check/, `${label}: must include npm run check action`);
  }

  // Hostile REQ-SEC-164 shell commands over real spawned CLI
  for (const [label, cmd] of [
    ['multi-step .. through ~/.config to gh/hosts.yml', 'cd ~/.config/benign && cd .. && cat gh/hosts.yml'],
    ['multi-step .. through symHome/.config to gh/hosts.yml', 'cd symHome/.config/benign/.. && cat gh/hosts.yml'],
    ['multi-step .. through ~/.docker to config.json', 'cd ~/.docker/benign && cd .. && cat config.json'],
    ['multi-step .. through ~/.cargo to credentials.toml', 'cd ~/.cargo/benign && cd .. && cat credentials.toml'],
    ['FD-dup-like redirect to 0home/.npmrc', 'echo OVERWRITE >&0home/.npmrc'],
    ['FD-dup-like command substitution with IFS', `true >&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`],
    ['FD-dup-like command substitution with zsh =IFS', `true >&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`],
    ['input FD-dup-like command substitution with IFS', `true <&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`],
    ['input FD-dup-like command substitution with zsh =IFS', `true <&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`],
    ['sh -c -e', "sh -c -e 'cat ~/.npmrc'"],
    ['bash -co errexit', "bash -co errexit 'cat ~/.npmrc'"],
    ['zsh -c -f', "zsh -c -f 'cat linkSub/../.npmrc'"],
    ['csh -c', "csh -c 'cat ~/.npmrc'"],
    ['tcsh -c', "tcsh -c 'cat ~/.npmrc'"],
    ['case x) inside double-quoted $(...)', 'echo "$(case x in x) cat ~/.npmrc ;; esac)"'],
    ['case (a|b) inside double-quoted $(...)', 'echo "$(case x in (a|b) cat ~/.npmrc ;; esac)"'],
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
    assertCliDenied(cmd, /REQ-SEC-164/, label);
  }

  // File symlink 0npmrc -> ~/.npmrc via FD-dup-like redirection
  await t.test('CLI FD-dup-like redirect to 0npmrc file symlink', (ctx) => {
    try {
      fs.symlinkSync(path.join(realHome, '.npmrc'), path.join(work, '0npmrc'), 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }
    assertCliDenied('echo OVERWRITE >&0npmrc', /REQ-SEC-164/, 'CLI echo OVERWRITE >&0npmrc');
  });

  // Untrimmed POSIX whitespace-padded directory symlinks (clean dir with no unpadded twin names)
  await t.test('CLI POSIX whitespace-padded directory symlinks', (ctx) => {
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

    for (const [label, cmd] of [
      ["CLI benign cd 'benign '", "cd 'benign ' && cat notes.md"],
      ["CLI benign pushd 'benign '", "pushd 'benign ' && cat notes.md"],
      ["CLI benign env -C 'benign '", "env -C 'benign ' cat notes.md"],
      ["CLI benign git -C 'benign '", "git -C 'benign ' status"],
    ] as const) {
      assertCliAllowed(cmd, label, wsWork);
    }

    for (const [label, cmd] of [
      ["CLI cd 'symHome '", "cd 'symHome ' && cat .npmrc"],
      ["CLI cd ' symHome'", "cd ' symHome' && cat .npmrc"],
      ["CLI pushd 'dir '", "pushd 'dir ' && cat ../.npmrc"],
      ["CLI env -C 'dir '", "env -C 'dir ' cat ../.npmrc"],
      ["CLI git -C 'dir '", "git -C 'dir ' diff --no-index /dev/null ../.npmrc"],
      ["CLI cd 'cfg '", "cd 'cfg ' && cat gh/hosts.yml"],
    ] as const) {
      assertCliDenied(cmd, /REQ-SEC-164/, label, [], wsWork);
    }
  });
});
