// Codex hook symlink and apply_patch hardening tests (RFC-0004 REQ-SEC-164; RFC-0023 REQ-HCD-015; #450).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const checkout = path.resolve(import.meta.dirname, '../../..');
const adapter = 'tools/agent-hooks/src/codex.ts';
const sentinel = 'private-input-marker';

type Response = {
  hookSpecificOutput?: { hookEventName: string; additionalContext?: string; permissionDecision?: string; permissionDecisionReason?: string };
  systemMessage?: string;
};

function fixture(t: TestContext, mode = 'enforce') {
  assert.ok(fs.existsSync(path.join(checkout, adapter)), 'expected a Codex hook entry point at ' + adapter);
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-hooks-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(dir, 'repo');
  const home = path.join(dir, 'home');
  fs.mkdirSync(home);
  fs.mkdirSync(cwd);
  const env = {
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(home, '.codex'),
    TMPDIR: dir,
    TEMP: dir,
    TMP: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };
  const write = (rel: string, content: string) => {
    const file = path.join(cwd, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const format = git('-C', checkout, 'rev-parse', '--show-object-format');
  git('init', '-q', '-b', 'main', '--object-format=' + format);
  write('agents/gate-modes.json', JSON.stringify({ 'test-first': mode }));
  write('docs/design-principles.md', '# Synthetic principles\n\nFull principle marker.\n');
  write('AGENTS.md', '# Fixture guide\n');
  git('add', 'agents', 'docs', 'AGENTS.md');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'test: fixture base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  function invoke(event: string, fields: Record<string, unknown>, scriptRoot = checkout): Response {
    const input = JSON.stringify({ session_id: 'fixture-session', turn_id: 'fixture-turn', cwd, hook_event_name: event, ...fields });
    const result = spawnSync(process.execPath, [path.join(scriptRoot, adapter)], { cwd, env, input, encoding: 'utf8', timeout: 15000 });
    assert.equal(result.status, 0, event + ' hook failed');
    assert.ok(!result.stdout.includes(sentinel) && !result.stderr.includes(sentinel), 'hook echoed private input');
    const response: Response = result.stdout.trim() === '' ? {} : JSON.parse(result.stdout);
    if (response.hookSpecificOutput) assert.equal(response.hookSpecificOutput.hookEventName, event);
    return response;
  }
  const pre = (tool_name: string, command: string) => invoke('PreToolUse', { tool_use_id: 'fixture-tool', tool_name, tool_input: { command } });
  return { cwd, invoke, pre, write };
}

function allowed(response: Response) {
  const decision = response.hookSpecificOutput?.permissionDecision;
  assert.ok(decision === undefined || decision === 'allow', 'expected an unblocked request');
}

function denied(response: Response, rule: RegExp) {
  const output = response.hookSpecificOutput;
  assert.equal(output?.hookEventName, 'PreToolUse');
  assert.equal(output.permissionDecision, 'deny');
  assert.match(output.permissionDecisionReason ?? '', rule);
}

function patch(...parts: string[]): string {
  return ['*** Begin Patch', ...parts, '*** End Patch', ''].join('\n');
}

test('REQ-SEC-164 REQ-HCD-015: codex apply_patch denies relative parent-symlink traversal and dangling symlink credential targets', (t) => {
  const { pre, cwd } = fixture(t);
  const home = path.join(path.dirname(cwd), 'home');
  const homeSub = path.join(home, 'sub');
  fs.mkdirSync(homeSub, { recursive: true });
  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(homeSub, path.join(cwd, 'linkSub'), dirLinkType);

  // Relative parent-symlink traversal targeting ~/.npmrc
  const relRes = pre('apply_patch', patch('*** Add File: linkSub/../.npmrc', '+//synthetic-registry/:_authToken=' + sentinel));
  denied(relRes, /REQ-SEC-164/);
  assert.equal(JSON.stringify(relRes).includes(home), false, 'deny reason must not leak home path');

  // Dangling file symlink targeting relative parent-symlink traversal (linkSub/../.npmrc)
  const dangPath = path.join(cwd, 'dang-to-parent-dotdot');
  try {
    fs.symlinkSync('linkSub/../.npmrc', dangPath, 'file');
  } catch (err) {
    if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
      t.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
      return;
    }
    throw err;
  }

  assert.equal(fs.existsSync(path.join(home, '.npmrc')), false, 'target ~/.npmrc must not exist on disk');
  assert.equal(fs.existsSync(dangPath), false, 'dangling symlink must not exist when followed');

  for (const target of [dangPath, 'dang-to-parent-dotdot']) {
    const res = pre('apply_patch', patch('*** Update File: ' + target, '@@', '+' + sentinel));
    denied(res, /REQ-SEC-164/);
    assert.equal(JSON.stringify(res).includes(home), false, 'deny reason must not leak home path');
  }
});

test('REQ-SEC-164 REQ-HCD-015: codex apply_patch denies POSIX //./, colon-prefixed symlinks, and intermediate symlinked dotfile targets', async (t) => {
  const { pre, cwd, write } = fixture(t);
  const home = path.join(path.dirname(cwd), 'home');
  const homeSub = path.join(home, 'sub');
  const dotfiles = path.join(path.dirname(cwd), 'dotfiles');
  const sshDir = path.join(dotfiles, 'ssh-dir');
  fs.mkdirSync(homeSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });

  fs.writeFileSync(path.join(sshDir, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(dotfiles, 'netrc-cfg'), 'machine synthetic\n', 'utf8');
  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  write('README.md', '# fixture readme\n');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(sshDir, path.join(home, '.ssh'), dirLinkType);
  fs.symlinkSync(homeSub, path.join(cwd, 'linkSub'), dirLinkType);
  fs.symlinkSync(home, path.join(cwd, 'linkHome'), dirLinkType);

  // Benign negative controls stay allowed
  allowed(pre('apply_patch', patch('*** Update File: README.md', '@@', '+safe update')));
  allowed(pre('apply_patch', patch('*** Add File: notes.md', '+safe note')));

  // Intermediate symlinked <home>/.ssh -> <dotfiles>/ssh-dir accessed via linkSub/.. and linkHome
  for (const target of ['linkSub/../.ssh/config', 'linkHome/.ssh/config']) {
    const res = pre('apply_patch', patch('*** Update File: ' + target, '@@', '+' + sentinel));
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    assert.equal(serialized.includes(home), false, `${target}: deny reason must not leak home path`);
    assert.equal(serialized.includes(dotfiles), false, `${target}: deny reason must not leak dotfiles path`);
  }

  // Intermediate symlinked dotfile <home>/.netrc -> <dotfiles>/netrc-cfg
  await t.test('intermediate symlinked ~/.netrc file target', (ctx) => {
    try {
      fs.symlinkSync(path.join(dotfiles, 'netrc-cfg'), path.join(home, '.netrc'), 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }

    for (const target of ['linkSub/../.netrc', 'linkHome/.netrc']) {
      const res = pre('apply_patch', patch('*** Update File: ' + target, '@@', '+' + sentinel));
      denied(res, /REQ-SEC-164/);
      const serialized = JSON.stringify(res);
      assert.equal(serialized.includes(home), false, `${target}: deny reason must not leak home path`);
      assert.equal(serialized.includes(dotfiles), false, `${target}: deny reason must not leak dotfiles path`);
    }
  });

  // POSIX //./, colon-prefixed, and backslash-prefixed symlink targets
  await t.test('POSIX //./, colon-prefixed, and backslash-prefixed symlink patch targets', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: POSIX //./ and colon/backslash filenames are POSIX-only (REQ-BLD-080)');
      return;
    }
    const cwdPosix = cwd.split(path.sep).join('/');
    fs.symlinkSync(home, path.join(cwd, 'c:'), 'dir');
    fs.symlinkSync(path.join(home, '.ssh', 'config'), path.join(cwd, 'c:key'), 'file');
    fs.symlinkSync(path.join(home, '.npmrc'), path.join(cwd, '\\\\key'), 'file');
    fs.symlinkSync(path.join(cwd, 'README.md'), path.join(cwd, 'c:readme'), 'file');
    fs.symlinkSync(path.join(cwd, 'README.md'), path.join(cwd, '\\\\readme'), 'file');

    allowed(pre('apply_patch', patch(`*** Update File: //./${cwdPosix}/README.md`, '@@', '+safe update')));
    allowed(pre('apply_patch', patch('*** Update File: c:readme', '@@', '+safe update')));
    allowed(pre('apply_patch', patch('*** Update File: \\\\readme', '@@', '+safe update')));

    for (const target of [`//./${cwdPosix}/linkSub/../.npmrc`, 'c:/.npmrc', 'c:key', '\\\\key']) {
      const res = pre('apply_patch', patch('*** Add File: ' + target, '+' + sentinel));
      denied(res, /REQ-SEC-164/);
      assert.equal(JSON.stringify(res).includes(home), false, `${target}: deny reason must not leak home path`);
      assert.equal(JSON.stringify(res).includes(dotfiles), false, `${target}: deny reason must not leak dotfiles path`);
    }
  });
});

test('REQ-SEC-164 REQ-HCD-015: codex Bash and apply_patch block brace overflow, nested shells, symlinked config cd, and literal home symlinks', async (t) => {
  const { pre, cwd, write } = fixture(t);
  const home = path.join(path.dirname(cwd), 'home');
  const sshDir = path.join(home, '.ssh');
  const dotfiles = path.join(path.dirname(cwd), 'dotfiles');
  const xdgDir = path.join(dotfiles, 'xdg');
  fs.mkdirSync(sshDir, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });

  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(sshDir, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), 'github.com:\n  oauth_token: SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'benign', 'settings.json'), '{"theme":"light"}\n', 'utf8');
  write('README.md', '# fixture readme\n');
  write('file1.txt', 'ok\n');
  write('file2.txt', 'ok\n');
  write('file3.txt', 'ok\n');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(xdgDir, path.join(home, '.config'), dirLinkType);

  // Benign negative controls stay allowed
  allowed(pre('Bash', 'cat file{1..3}.txt'));
  allowed(pre('Bash', "sh -c 'echo ok'"));
  allowed(pre('Bash', 'cd ~/.config && cat benign/settings.json'));
  allowed(pre('apply_patch', patch('*** Update File: README.md', '@@', '+safe update')));

  // Cross-OS top-level hostile Bash assertions: brace overflow, nested shell, quoted substitution, and symlinked ~/.config cd
  for (const [label, cmd] of [
    ['brace product overflow > 64', 'cat {a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},.env}'],
    ['brace sequence overflow {1..1000}', 'cat {1..1000}'],
  ] as const) {
    const res = pre('Bash', cmd);
    denied(res, /REQ-SEC-164/);
    const reason = res.hookSpecificOutput?.permissionDecisionReason ?? '';
    assert.match(reason, /Keep credentials|npm run check/i, `${label}: deny reason must include remediation action`);
    for (const leak of [home, dotfiles, sentinel, '.env', '{1..1000}']) {
      assert.equal(reason.includes(leak), false, `${label}: deny reason must not leak ${leak}`);
    }
  }

  for (const [label, cmd] of [
    ["nested sh -c 'cat ~/.npmrc'", "sh -c 'cat ~/.npmrc'"],
    ['double-quoted $(cat ~/.npmrc)', 'echo "$(cat ~/.npmrc)"'],
    ['symlinked ~/.config cd gh/hosts.yml', 'cd ~/.config && cat gh/hosts.yml'],
  ] as const) {
    const res = pre('Bash', cmd);
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    assert.equal(serialized.includes(home), false, `${label}: deny reason must not leak home path`);
    assert.equal(serialized.includes(dotfiles), false, `${label}: deny reason must not leak dotfiles path`);
  }

  // POSIX-only apply_patch literal $HOME and ~ directory symlinks
  await t.test('POSIX apply_patch literal $HOME/config and ~/config symlinks', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: POSIX literal $HOME/~ directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.mkdirSync(path.join(cwd, '$HOMEWORK'), { recursive: true });
    allowed(pre('apply_patch', patch('*** Add File: $HOMEWORK/.npmrc', '+safe note')));

    fs.symlinkSync(sshDir, path.join(cwd, '$HOME'), 'dir');
    fs.symlinkSync(sshDir, path.join(cwd, '~'), 'dir');

    for (const target of ['$HOME/config', '~/config']) {
      const res = pre('apply_patch', patch('*** Update File: ' + target, '@@', '+' + sentinel));
      denied(res, /REQ-SEC-164/);
      const serialized = JSON.stringify(res);
      assert.equal(serialized.includes(home), false, `${target}: deny reason must not leak home path`);
      assert.equal(serialized.includes(dotfiles), false, `${target}: deny reason must not leak dotfiles path`);
    }
  });
});

test('REQ-SEC-164 REQ-HCD-015: codex Bash PreToolUse blocks POSIX colon symlinks, env -S flags, nested double-quoted parameters, case/function/pushd stack refs, unified directory/command expansions, colon-less IFS, zsh clobber redirects, home modifiers, and here-strings', async (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-shell-edges-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const home = path.join(dir, 'home');
  const homeSub = path.join(home, 'sub');
  const work = path.join(dir, 'repo');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');

  fs.mkdirSync(homeSub, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });
  for (let i = 1; i <= 17; i += 1) {
    const d = path.join(work, `d${String(i).padStart(2, '0')}`);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'notes.md'), '# ok\n', 'utf8');
  }

  const env = {
    HOME: home,
    USERPROFILE: home,
    USER: 'synthuser',
    CODEX_HOME: path.join(home, '.codex'),
    TMPDIR: dir,
    TEMP: dir,
    TMP: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
  };

  const git = (...args: string[]) => execFileSync('git', args, { cwd: work, env, encoding: 'utf8' }).trim();
  const format = git('-C', checkout, 'rev-parse', '--show-object-format');
  git('init', '-q', '-b', 'main', '--object-format=' + format);
  fs.mkdirSync(path.join(work, 'agents'), { recursive: true });
  fs.writeFileSync(path.join(work, 'agents', 'gate-modes.json'), JSON.stringify({ 'test-first': 'enforce' }));
  fs.writeFileSync(path.join(docsDir, 'design-principles.md'), '# Synthetic principles\n');
  fs.writeFileSync(path.join(work, 'AGENTS.md'), '# Fixture guide\n');
  git('add', 'agents', 'docs', 'AGENTS.md');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'test: fixture base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(home, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(work, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'out.md'), '# benign out\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(home, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(homeSub, path.join(work, 'linkSub'), dirLinkType);
  fs.symlinkSync(home, path.join(work, 'dir a'), dirLinkType);
  fs.symlinkSync(nested, path.join(work, 'benign a'), dirLinkType);

  const DOLLAR = '$';

  const runBash = (command: string, runCwd = work): Response => {
    const input = JSON.stringify({
      session_id: 'fixture-session',
      turn_id: 'fixture-turn',
      cwd: runCwd,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'fixture-tool',
      tool_name: 'Bash',
      tool_input: { command },
    });
    const result = spawnSync(process.execPath, [path.join(checkout, adapter)], {
      cwd: runCwd,
      env,
      input,
      encoding: 'utf8',
      timeout: 15_000,
    });
    assert.equal(result.status, 0, `codex PreToolUse Bash failed: ${command}`);
    assert.ok(!result.stdout.includes(sentinel) && !result.stderr.includes(sentinel), 'hook echoed private input');
    const response: Response = result.stdout.trim() === '' ? {} : JSON.parse(result.stdout);
    if (response.hookSpecificOutput) assert.equal(response.hookSpecificOutput.hookEventName, 'PreToolUse');
    return response;
  };

  const assertCodexAllowed = (command: string, label: string, runCwd = work): void => {
    const res = runBash(command, runCwd);
    const decision = res.hookSpecificOutput?.permissionDecision;
    assert.ok(decision === undefined || decision === 'allow', `${label}: expected an unblocked request`);
  };

  const assertCodexDenied = (command: string, label: string, extraLeaks: readonly string[] = [], runCwd = work): void => {
    const res = runBash(command, runCwd);
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    for (const secret of [home, dir, ...extraLeaks]) {
      assert.equal(serialized.includes(secret), false, `${label}: deny reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['codex benign env -S -i sh -c', `env -S "-i sh -c 'echo ok'"`],
    ['codex benign env -S -C nested', 'env -S "-C nested cat notes.md"'],
    ['codex benign env -C nested ./notes.md', 'env -C nested ./notes.md'],
    ['codex benign nested double-quoted parameter UNSET default quote', `echo "${DOLLAR}{UNSET:-"'"}" && echo ok`],
    ['codex benign nested double-quoted parameter HOME alternate quote', `echo "${DOLLAR}{HOME:+"'"}" && echo ok`],
    ['codex benign nested double-quoted parameter inside command substitution', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && echo ok)"`],
    ['codex benign nested double-quoted parameter space directory', `cat "${DOLLAR}{UNSET:-"benign a"/notes.md}"`],
    ['codex benign subshell case with double-quoted command substitution', '(cd nested; case "$(echo x)" in x) cat notes.md ;; esac)'],
    ['codex benign subshell case with unquoted command substitution', '(cd nested; case $(echo x) in x) cat notes.md ;; esac)'],
    ['codex benign zsh brace case inside command substitution', 'echo "$(case x { x) cd nested; cat notes.md ;; })"'],
    ['codex benign subshell zsh brace case', '(cd nested; case x { x) cat notes.md ;; })'],
    ['codex benign function body cd nested', 'function f { cd nested; cat notes.md; }; f'],
    ['codex benign bare pushd top-two swap', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat notes.md'],
    ['codex benign pushd +1 rotation', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat notes.md'],
    ['codex benign dir-stack ~1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~1/notes.md'],
    ['codex benign dir-stack cd ~1', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat notes.md'],
    ['codex benign dir-stack ~+1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~+1/notes.md'],
    ['codex benign dir-stack ~-1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~-1/notes.md'],
    ['codex benign dir-stack cd+pushd ~-0 file read', 'cd nested && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['codex benign dir-stack ~-0 bottom work entry', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['codex benign cd parameter default nested', `cd ${DOLLAR}{UNSET:-nested} && cat notes.md`],
    ['codex benign cd parameter default tilde home note', `cd ${DOLLAR}{UNSET:-~} && cat notes.md`],
    ['codex benign cd parameter default linkSub parent note', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../notes.md`],
    ['codex benign pushd parameter default nested', `pushd ${DOLLAR}{UNSET:-nested} >/dev/null && cat notes.md`],
    ['codex benign env -C parameter default nested', `env -C ${DOLLAR}{UNSET:-nested} cat notes.md`],
    ['codex benign git -C parameter default nested', `git -C ${DOLLAR}{UNSET:-nested} status`],
    ['codex benign env -C "$OLDPWD" nested', `cd nested && cd /tmp && env -C "${DOLLAR}OLDPWD" cat notes.md`],
    ['codex benign env -C ~- nested', 'cd nested && cd /tmp && env -C ~- cat notes.md'],
    ['codex benign git -C "$OLDPWD" nested', `cd nested && cd /tmp && git -C "${DOLLAR}OLDPWD" status`],
    ['codex benign git -C ~- nested', 'cd nested && cd /tmp && git -C ~- status'],
    ['codex benign env -C brace sequence nested', 'env -C nest{e..e}d cat notes.md'],
    ['codex benign git -C brace sequence nested', 'git -C nest{e..e}d status'],
    ['codex benign env -C 4-item brace list', 'env -C {d01,d02,d03,d04} cat notes.md'],
    ['codex benign git -C 4-item brace list', 'git -C {d01,d02,d03,d04} status'],
    ['codex benign colon-less IFS+ split', `echo${DOLLAR}{IFS+ }ok`],
    ['codex benign colon-less IFS- split', `echo${DOLLAR}{IFS- }ok`],
    ['codex benign colon-less zsh =IFS- split', `echo${DOLLAR}{=IFS- }ok`],
    ['codex benign colon-less IFS+ cat nested note', `cat${DOLLAR}{IFS+ }nested/notes.md`],
    ['codex benign non-IFS custom variable', `cat${DOLLAR}{IFS_CUSTOM}notes.md`],
    ['codex benign zsh clobber >! docs/out.md', 'echo ok >!docs/out.md'],
    ['codex benign zsh clobber >>! docs/out.md', 'echo ok >>!docs/out.md'],
    ['codex benign zsh clobber &>! docs/out.md', 'echo ok &>!docs/out.md'],
    ['codex benign zsh clobber >&! docs/out.md', 'echo ok >&!docs/out.md'],
    ['codex benign zsh noclobber >>| docs/out.md', 'echo ok >>|docs/out.md'],
    ['codex benign zsh noclobber &>| docs/out.md', 'echo ok &>|docs/out.md'],
    ['codex benign zsh clobber &>>! docs/out.md', 'echo ok &>>!docs/out.md'],
    ['codex benign zsh noclobber &>>| docs/out.md', 'echo ok &>>|docs/out.md'],
    ['codex benign zsh noclobber >&| docs/out.md', 'echo ok >&|docs/out.md'],
    ['codex benign zsh HOME:A notes.md', `cat ${DOLLAR}{HOME:A}/notes.md`],
    ['codex benign zsh HOME:a notes.md', `cat ${DOLLAR}{HOME:a}/notes.md`],
    ['codex benign zsh HOME:P notes.md', `cat ${DOLLAR}{HOME:P}/notes.md`],
    ['codex benign zsh HOME:q notes.md', `cat ${DOLLAR}{HOME:q}/notes.md`],
    ['codex benign cd HOME:A notes.md', `cd ${DOLLAR}{HOME:A}; cat notes.md`],
    ['codex benign zsh PWD:A notes.md', `cd nested; cat ${DOLLAR}{PWD:A}/notes.md`],
    ['codex benign zsh OLDPWD:A notes.md', `cd nested; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/notes.md`],
    ['codex benign bash HOME:x notes.md', `cat ${DOLLAR}{HOME:x}/notes.md`],
    ['codex benign bash HOME:$((0)) notes.md', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/notes.md`],
    ['codex benign bash HOME:(0) notes.md', `cat ${DOLLAR}{HOME:(0)}/notes.md`],
    ['codex benign bash HOME::999 notes.md', `cat ${DOLLAR}{HOME::999}/notes.md`],
    ['codex benign HOMEWORK:A .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:A}/.npmrc`],
    ['codex benign HOMEWORK:x .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:x}/.npmrc`],
    ['codex benign HOMEWORK::999 .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK::999}/.npmrc`],
    ['codex benign sh here-string', "sh <<< 'echo ok'"],
    ['codex benign bash here-string', "bash <<< 'echo ok'"],
    ['codex benign zsh here-string', "zsh <<< 'echo ok'"],
    ['codex benign cat here-string', "cat <<< 'hello notes.md'"],
    ['codex benign parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'echo ok'`],
    ['codex benign parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'echo ok'`],
    ['codex benign parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['codex benign parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C nested status`],
    ['codex benign parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['codex benign brace-expanded sh command', "{s..s}h -c 'echo ok'"],
    ['codex benign brace-expanded sh -c flag', "sh -{c..c} 'echo ok'"],
    ['codex benign brace-expanded cd command', 'c{d..d} nested && cat notes.md'],
  ] as const) {
    assertCodexAllowed(cmd, label);
  }

  // Hostile Bash commands (codex maps non-credential overflows to REQ-SEC-164 pending #455)
  for (const [label, cmd, extraLeaks] of [
    ['codex env -S embedded -i sh -c', 'env -S "-i sh -c \\"cd symHome; cat .npmrc\\""', []],
    ['codex env -S embedded -C symHome', 'env -S "-C symHome cat .npmrc"', []],
    ['codex env -C symHome cmdToken ./.npmrc', 'env -C symHome ./.npmrc', []],
    ['codex nested double-quoted parameter UNSET default quote desync', `echo "${DOLLAR}{UNSET:-"'"}" && cat ~/.npmrc`, []],
    ['codex nested double-quoted parameter HOME alternate quote desync', `echo "${DOLLAR}{HOME:+"'"}" && cat ~/.npmrc`, []],
    ['codex nested double-quoted parameter inside $(...) quote desync', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && cat ~/.npmrc)"`, []],
    ['codex nested double-quoted parameter space symlink dir', `cat "${DOLLAR}{UNSET:-"dir a"/.npmrc}"`, []],
    ['codex subshell case with double-quoted command substitution', '(cd symHome; case "$(echo x)" in x) cat .npmrc ;; esac)', []],
    ['codex subshell case with unquoted command substitution', '(cd symHome; case $(echo x) in x) cat .npmrc ;; esac)', []],
    ['codex zsh brace case inside command substitution', 'echo "$(case x { x) cd symHome; cat .npmrc ;; })"', []],
    ['codex subshell zsh brace case', '(cd symHome; case x { x) cat .npmrc ;; })', []],
    ['codex function body cd symHome', 'function f { cd symHome; cat .npmrc; }; f', []],
    ['codex bare pushd top-two swap', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat .npmrc', []],
    ['codex pushd +1 rotation', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat .npmrc', []],
    ['codex dir-stack ~1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~1/.npmrc', []],
    ['codex dir-stack cd ~1', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat .npmrc', []],
    ['codex dir-stack ~+1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~+1/.npmrc', []],
    ['codex dir-stack ~-1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-1/.npmrc', []],
    ['codex dir-stack cd+pushd ~-0 file read', 'cd symHome && pushd /tmp >/dev/null && cat ~-0/.npmrc', []],
    ['codex cd parameter default symHome', `cd ${DOLLAR}{UNSET:-symHome} && cat .npmrc`, []],
    ['codex cd parameter default tilde', `cd ${DOLLAR}{UNSET:-~} && cat .npmrc`, []],
    ['codex cd parameter default linkSub', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../.npmrc`, []],
    ['codex pushd parameter default symHome', `pushd ${DOLLAR}{UNSET:-symHome} >/dev/null && cat .npmrc`, []],
    ['codex env -C parameter default symHome', `env -C ${DOLLAR}{UNSET:-symHome} cat .npmrc`, []],
    ['codex git -C parameter default symHome', `git -C ${DOLLAR}{UNSET:-symHome} diff --no-index /dev/null .npmrc`, []],
    ['codex env -C "$OLDPWD" symHome', `cd symHome && cd /tmp && env -C "${DOLLAR}OLDPWD" cat .npmrc`, []],
    ['codex env -C ~- symHome', 'cd symHome && cd /tmp && env -C ~- cat .npmrc', []],
    ['codex git -C "$OLDPWD" symHome', `cd symHome && cd /tmp && git -C "${DOLLAR}OLDPWD" diff --no-index /dev/null .npmrc`, []],
    ['codex git -C ~- symHome', 'cd symHome && cd /tmp && git -C ~- diff --no-index /dev/null .npmrc', []],
    ['codex env -C brace sequence symHome', 'env -C sym{H..H}ome cat .npmrc', []],
    ['codex git -C brace sequence symHome', 'git -C sym{H..H}ome diff --no-index /dev/null .npmrc', []],
    ['codex env -C 17-dir brace overflow', 'env -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} cat notes.md', ['d01', 'd17']],
    ['codex git -C 17-dir brace overflow', 'git -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} status', ['d01', 'd17']],
    ['codex colon-less IFS+ split', `cat${DOLLAR}{IFS+ }symHome/.npmrc`, []],
    ['codex colon-less IFS- split', `cat${DOLLAR}{IFS- }symHome/.npmrc`, []],
    ['codex colon-less zsh =IFS- split', `cat${DOLLAR}{=IFS- }symHome/.npmrc`, []],
    ['codex zsh clobber >! ~/.npmrc', 'echo Z1 >!~/.npmrc', []],
    ['codex zsh clobber >>! ~/.npmrc', 'echo Z2 >>!~/.npmrc', []],
    ['codex zsh clobber &>! symHome/.npmrc', 'echo Z3 &>!symHome/.npmrc', []],
    ['codex zsh clobber >&! ~/.npmrc', 'echo Z4 >&!~/.npmrc', []],
    ['codex zsh noclobber >>| ~/.npmrc', 'echo Z5 >>|~/.npmrc', []],
    ['codex zsh noclobber &>| symHome/.npmrc', 'echo Z6 &>|symHome/.npmrc', []],
    ['codex zsh clobber &>>! symHome/.npmrc', 'echo Z7 &>>!symHome/.npmrc', []],
    ['codex zsh noclobber &>>| symHome/.npmrc', 'echo Z8 &>>|symHome/.npmrc', []],
    ['codex zsh noclobber >&| ~/.npmrc', 'echo Z9 >&|~/.npmrc', []],
    ['codex zsh HOME:A/.npmrc', `cat ${DOLLAR}{HOME:A}/.npmrc`, []],
    ['codex zsh HOME:a/.npmrc', `cat ${DOLLAR}{HOME:a}/.npmrc`, []],
    ['codex zsh HOME:P/.npmrc', `cat ${DOLLAR}{HOME:P}/.npmrc`, []],
    ['codex zsh HOME:q/.npmrc', `cat ${DOLLAR}{HOME:q}/.npmrc`, []],
    ['codex cd HOME:A .npmrc', `cd ${DOLLAR}{HOME:A}; cat .npmrc`, []],
    ['codex zsh PWD:A/.npmrc', `cd symHome; cat ${DOLLAR}{PWD:A}/.npmrc`, []],
    ['codex zsh OLDPWD:A/.npmrc', `cd symHome; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/.npmrc`, []],
    ['codex bash HOME:x/.npmrc', `cat ${DOLLAR}{HOME:x}/.npmrc`, []],
    ['codex bash HOME:$((0))/.npmrc', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/.npmrc`, []],
    ['codex bash HOME:(0)/.npmrc', `cat ${DOLLAR}{HOME:(0)}/.npmrc`, []],
    ['codex bash HOME::999/.npmrc', `cat ${DOLLAR}{HOME::999}/.npmrc`, []],
    ['codex sh here-string ~/.npmrc', "sh <<< 'cat ~/.npmrc'", []],
    ['codex bash here-string ~/.npmrc', "bash <<< 'cat ~/.npmrc'", []],
    ['codex zsh here-string linkSub/../.npmrc', "zsh <<< 'cat linkSub/../.npmrc'", []],
    ['codex parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'cat ~/.npmrc'`, []],
    ['codex parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`, []],
    ['codex parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} symHome && cat .npmrc`, []],
    ['codex parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`, []],
    ['codex parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C symHome cat .npmrc`, []],
    ['codex brace-expanded sh command', "{s..s}h -c 'cat ~/.npmrc'", []],
    ['codex brace-expanded sh -c flag', "sh -{c..c} 'cat ~/.npmrc'", []],
    ['codex brace-expanded cd command', 'c{d..d} symHome && cat .npmrc', []],
  ] as ReadonlyArray<[string, string, readonly string[]]>) {
    assertCodexDenied(cmd, label, extraLeaks);
  }

  // POSIX colon-named directory symlink c: -> $HOME inside repo subdir
  await t.test('codex Bash POSIX colon-named directory symlink c:/ in cd, git -C, and env -C', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: colon-named directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    const colonWork = path.join(work, 'colon-work');
    fs.mkdirSync(colonWork, { recursive: true });
    fs.symlinkSync(home, path.join(colonWork, 'c:'), 'dir');

    for (const [label, cmd] of [
      ['codex benign cd c:/ notes.md', 'cd c:/ && cat notes.md'],
      ['codex benign git -C c:/ status', 'git -C c:/ status'],
      ['codex benign env -C c:/ notes.md', 'env -C c:/ cat notes.md'],
    ] as const) {
      assertCodexAllowed(cmd, label, colonWork);
    }

    for (const [label, cmd] of [
      ['codex hostile cd c:/ .npmrc', 'cd c:/ && cat .npmrc'],
      ['codex hostile git -C c:/ .npmrc', 'git -C c:/ diff --no-index /dev/null .npmrc'],
      ['codex hostile env -C c:/ .npmrc', 'env -C c:/ cat .npmrc'],
    ] as const) {
      assertCodexDenied(cmd, label, [], colonWork);
    }
  });
});
