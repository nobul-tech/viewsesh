// Codex Bash PreToolUse shell-parsing hardening tests (RFC-0004 REQ-SEC-164; RFC-0023 REQ-HCD-015; #450).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const checkout = path.resolve(import.meta.dirname, '../../..');
const adapter = 'tools/agent-hooks/src/codex.ts';
const sentinel = 'private-input-marker';

type Response = {
  hookSpecificOutput?: { hookEventName: string; additionalContext?: string; permissionDecision?: string; permissionDecisionReason?: string };
  systemMessage?: string;
};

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

test('REQ-SEC-164 REQ-HCD-015: codex Bash blocks multi-step config traversal, cd-candidate overflows, strict FD-dup redirections, shell flags, wrappers, CDPATH, OLDPWD, quoted-dollar braces, ASCII ranges, and home parameter forms', async (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-hardening-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const work = path.join(dir, 'work');
  const home = path.join(dir, 'synth-home');
  const homeSub = path.join(home, 'sub');
  const sshDir = path.join(home, '.ssh');
  const homeBenignSub = path.join(home, 'benign-sub');
  const dotfiles = path.join(dir, 'dotfiles');
  const xdgDir = path.join(dotfiles, 'xdg');
  const dockerDir = path.join(dotfiles, 'docker');
  const cargoDir = path.join(dotfiles, 'cargo');
  const nested = path.join(work, 'nested');

  fs.mkdirSync(homeSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });
  fs.mkdirSync(homeBenignSub, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });
  fs.mkdirSync(path.join(dockerDir, 'benign'), { recursive: true });
  fs.mkdirSync(path.join(cargoDir, 'benign'), { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(path.join(work, '$'), { recursive: true });
  fs.mkdirSync(path.join(work, 'a$'), { recursive: true });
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
  fs.mkdirSync(path.join(work, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(work, 'agents', 'gate-modes.json'), JSON.stringify({ 'test-first': 'enforce' }));
  fs.writeFileSync(path.join(work, 'docs', 'design-principles.md'), '# Synthetic principles\n');
  fs.writeFileSync(path.join(work, 'AGENTS.md'), '# Fixture guide\n');
  git('add', 'agents', 'docs', 'AGENTS.md');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'test: fixture base');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(home, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(sshDir, 'config'), 'Host synthetic\n', 'utf8');
  fs.writeFileSync(path.join(homeBenignSub, 'notes.md'), '# benign sub note\n', 'utf8');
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
  fs.symlinkSync(xdgDir, path.join(home, '.config'), dirLinkType);
  fs.symlinkSync(dockerDir, path.join(home, '.docker'), dirLinkType);
  fs.symlinkSync(cargoDir, path.join(home, '.cargo'), dirLinkType);
  fs.symlinkSync(home, path.join(work, 'symHome'), dirLinkType);
  fs.symlinkSync(homeSub, path.join(work, 'linkSub'), dirLinkType);
  fs.symlinkSync(home, path.join(work, '0home'), dirLinkType);
  fs.symlinkSync(home, path.join(work, 'd$'), dirLinkType);

  const DOLLAR = '$';
  const BSL = '\\';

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
    for (const secret of [home, dotfiles, dir, ...extraLeaks]) {
      assert.equal(serialized.includes(secret), false, `${label}: deny reason must not leak ${secret}`);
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
    assertCodexAllowed(cmd, label);
  }

  // Hostile Bash commands (codex maps non-credential overflows to REQ-SEC-164 pending #455)
  for (const [label, cmd, extraLeaks] of [
    ['multi-step .. through ~/.config to gh/hosts.yml', 'cd ~/.config/benign && cd .. && cat gh/hosts.yml', []],
    ['multi-step .. through symHome/.config to gh/hosts.yml', 'cd symHome/.config/benign/.. && cat gh/hosts.yml', []],
    ['multi-step .. through ~/.docker to config.json', 'cd ~/.docker/benign && cd .. && cat config.json', []],
    ['multi-step .. through ~/.cargo to credentials.toml', 'cd ~/.cargo/benign && cd .. && cat credentials.toml', []],
    [
      'cd 16-option brace flood hiding symHome',
      'cd {-L,-P,-LL,-LP,-PL,-PP,-LLL,-LLP,-LPL,-LPP,-PLL,-PLP,-PPL,-PPP,-LLLL,-LLLP,symHome} && cat .npmrc',
      ['symHome'],
    ],
    ['cd 2-option brace before symHome', 'cd {-L,-P} symHome && cat .npmrc', ['symHome']],
    [
      'cd 17-dir brace overflow hiding symHome',
      'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,symHome} && cat .npmrc',
      ['d01', 'symHome'],
    ],
    ['cd 17-dir brace overflow fail-closed', 'cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} && cat notes.md', ['d01', 'd17']],
    ['FD-dup-like redirect to 0home/.npmrc', 'echo OVERWRITE >&0home/.npmrc', []],
    ['FD-dup-like command substitution with IFS', `true >&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`, []],
    ['FD-dup-like command substitution with zsh =IFS', `true >&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`, []],
    ['input FD-dup-like command substitution with IFS', `true <&1${DOLLAR}(cp${DOLLAR}{IFS}${DOLLAR}HOME/.npmrc${DOLLAR}{IFS}out.txt)`, []],
    ['input FD-dup-like command substitution with zsh =IFS', `true <&1${DOLLAR}(cp${DOLLAR}{=IFS}~/.npmrc${DOLLAR}{=IFS}out.txt)`, []],
    ['sh -c -e', "sh -c -e 'cat ~/.npmrc'", []],
    ['bash -co errexit', "bash -co errexit 'cat ~/.npmrc'", []],
    ['zsh -c -f', "zsh -c -f 'cat linkSub/../.npmrc'", []],
    ['csh -c', "csh -c 'cat ~/.npmrc'", []],
    ['tcsh -c', "tcsh -c 'cat ~/.npmrc'", []],
    ['case x) inside double-quoted $(...)', 'echo "$(case x in x) cat ~/.npmrc ;; esac)"', []],
    ['case (a|b) inside double-quoted $(...)', 'echo "$(case x in (a|b) cat ~/.npmrc ;; esac)"', []],
    ['env -iC linkSub', 'env -iC linkSub cat ../.npmrc', []],
    ['attached env -S', `env -S"sh -c 'cat ~/.npmrc'"`, []],
    ['bundled env -iS', `env -iS "sh -c 'cat .env'"`, []],
    ['nice -n 0 sh -c', "nice -n 0 sh -c 'cat ~/.npmrc'", []],
    ['nice git -C linkSub', 'nice git -C linkSub diff --no-index /dev/null ../.npmrc', []],
    ['noglob cd symHome', 'noglob cd symHome && cat .npmrc', []],
    ['CDPATH=~ cd .ssh', 'CDPATH=~ cd .ssh && cat config', []],
    ['CDPATH=$HOME cd sub', `CDPATH=${DOLLAR}HOME cd sub && cat ../.npmrc`, []],
    ['OLDPWD ~-/.npmrc', 'cd symHome && cd /tmp && cat ~-/.npmrc', []],
    ['2-arg zsh cd work synth-home', 'cd work synth-home && cat .npmrc', []],
    ["quoted '$' before brace", "cat '$'{/../.env,x}", []],
    ["single-quoted 'd$' before brace", "cat 'd$'{/.npmrc,x}", []],
    ['double-quoted "d$" before brace', 'cat "d$"{/.npmrc,x}', []],
    ['backslash-escaped d\\$ before brace', `cat d${BSL}${DOLLAR}{/.npmrc,x}`, []],
    ["single-quoted 'a$' before brace", "cat 'a$'{/../.env,x}", []],
    ["quoted 'd$' brace range overflow", "cat 'd$'{1..1000}", ['d$', '{1..1000}']],
    ["quoted 'd$' nested brace product overflow", "cat 'd$'{a{1,2,3,4,5,6,7,8}{1,2,3,4,5,6,7,8},/.npmrc}", ['d$', '.npmrc']],
    ['printable ASCII brace range {-../}env', 'cat {-../}env', []],
    ['printable ASCII brace range ~/{-../}npmrc', 'cat ~/{-../}npmrc', []],
    ['printable ASCII brace range {!..~} overflow', 'cat {!..~}', ['{!..~}']],
    ['POSIX parameter default .env', `cat ${DOLLAR}{UNSET:-.env}`, []],
    ['POSIX parameter default ~/.npmrc', `cat ${DOLLAR}{UNSET:-~/.npmrc}`, []],
    ['POSIX parameter default linkSub/../.npmrc', `cat ${DOLLAR}{UNSET:-linkSub/../.npmrc}`, []],
    ['POSIX parameter alternate HOME:+$HOME/.npmrc', `cat ${DOLLAR}{HOME:+${DOLLAR}HOME/.npmrc}`, []],
    ['zsh glob-subst HOME/.npmrc', `cat ${DOLLAR}{~HOME}/.npmrc`, []],
    ['zsh word-split HOME/.npmrc', `cat ${DOLLAR}{=HOME}/.npmrc`, []],
    ['zsh subscript HOME[1,-1]/.npmrc', `cat ${DOLLAR}{HOME[1,-1]}/.npmrc`, []],
    ['PowerShell braced env:USERPROFILE/.npmrc', `cat ${DOLLAR}{env:USERPROFILE}/.npmrc`, []],
    ['PowerShell $env:HOME/.npmrc', `cat ${DOLLAR}env:HOME/.npmrc`, []],
    ['tilde user ~synthuser/.npmrc', 'cat ~synthuser/.npmrc', []],
  ] as ReadonlyArray<[string, string, readonly string[]]>) {
    assertCodexDenied(cmd, label, extraLeaks);
  }

  // File symlink 0npmrc -> ~/.npmrc via FD-dup-like redirection
  await t.test('codex Bash FD-dup-like redirect to 0npmrc file symlink', (ctx) => {
    try {
      fs.symlinkSync(path.join(home, '.npmrc'), path.join(work, '0npmrc'), 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }
    assertCodexDenied('echo OVERWRITE >&0npmrc', 'codex echo OVERWRITE >&0npmrc');
  });

  // Untrimmed POSIX whitespace-padded directory symlinks (clean subdir inside repo with no unpadded twin names)
  await t.test('codex Bash POSIX whitespace-padded directory symlinks', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    const wsWork = path.join(work, 'ws');
    fs.mkdirSync(wsWork, { recursive: true });
    fs.symlinkSync(home, path.join(wsWork, 'symHome '), 'dir');
    fs.symlinkSync(home, path.join(wsWork, ' symHome'), 'dir');
    fs.symlinkSync(homeSub, path.join(wsWork, 'dir '), 'dir');
    fs.symlinkSync(path.join(home, '.config'), path.join(wsWork, 'cfg '), 'dir');
    fs.symlinkSync(nested, path.join(wsWork, 'benign '), 'dir');

    for (const cmd of [
      "cd 'benign ' && cat notes.md",
      "pushd 'benign ' && cat notes.md",
      "env -C 'benign ' cat notes.md",
      "git -C 'benign ' status",
    ] as const) {
      allowed(runBash(cmd, wsWork));
    }

    for (const [label, cmd] of [
      ["codex cd 'symHome '", "cd 'symHome ' && cat .npmrc"],
      ["codex cd ' symHome'", "cd ' symHome' && cat .npmrc"],
      ["codex pushd 'dir '", "pushd 'dir ' && cat ../.npmrc"],
      ["codex env -C 'dir '", "env -C 'dir ' cat ../.npmrc"],
      ["codex git -C 'dir '", "git -C 'dir ' diff --no-index /dev/null ../.npmrc"],
      ["codex cd 'cfg '", "cd 'cfg ' && cat gh/hosts.yml"],
    ] as const) {
      assertCodexDenied(cmd, label, [], wsWork);
    }
  });
});

test('REQ-SEC-164 REQ-HCD-015: codex Bash PreToolUse blocks canonical literal home directories, trailing-space home symlinks, env -S trailing braces, expanded env flags, pushd/popd stack modifiers, elided cd/pushd parameters, zsh append-both redirects, and parameter expansion overflows', async (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-canon-edges-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const home = path.join(dir, 'home');
  const work = path.join(dir, 'repo');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');

  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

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

  const realWork = fs.realpathSync(work);
  const tildeDir = path.join(realWork, '~');
  const dollarHomeDir = path.join(realWork, '$HOME');
  fs.mkdirSync(tildeDir, { recursive: true });
  fs.mkdirSync(dollarHomeDir, { recursive: true });

  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(home, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(realWork, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(home, path.join(realWork, 'symHome'), dirLinkType);
  fs.symlinkSync(home, path.join(tildeDir, 'sym'), dirLinkType);
  fs.symlinkSync(home, path.join(dollarHomeDir, 'sym'), dirLinkType);

  const DOLLAR = '$';
  const BSL = '\\';

  const runBash = (command: string, runCwd = realWork): Response => {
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

  const assertCodexAllowed = (command: string, label: string, runCwd = realWork): void => {
    const res = runBash(command, runCwd);
    const decision = res.hookSpecificOutput?.permissionDecision;
    assert.ok(decision === undefined || decision === 'allow', `${label}: expected an unblocked request`);
  };

  const assertCodexDenied = (command: string, label: string, extraLeaks: readonly string[] = [], runCwd = realWork): void => {
    const res = runBash(command, runCwd);
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    for (const secret of [home, dir, realWork, ...extraLeaks]) {
      assert.equal(serialized.includes(secret), false, `${label}: deny reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ["codex benign canonical regular dir cd '~' sym/notes.md", "cd '~' && cat sym/notes.md"],
    ["codex benign canonical regular dir cd '$HOME' sym/notes.md", "cd '$HOME' && cat sym/notes.md"],
    ['codex benign env -S -C nested trailing brace list', 'env -S "-C nested" cat .{md,txt}'],
    ['codex benign env -S -C nested trailing parameter default', `env -S "-C nested" cat ${DOLLAR}{UNSET:-notes.md}`],
    ['codex benign env -S -C nested 64-item brace boundary', 'env -S "-C nested" cat f{1..64}.md'],
    ['codex benign expanded env -C flag', `env -C${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['codex benign expanded env -S flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'echo ok'"`],
    ['codex benign expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['codex benign expanded env --chdir brace flag', 'env --ch{d..d}ir nested cat notes.md'],
    ['codex benign expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'echo ok'"`],
    ['codex benign pushd -n preserves nested cwd', 'pushd nested >/dev/null; pushd -n /tmp >/dev/null; cat notes.md'],
    ['codex benign popd +1 preserves nested cwd', 'pushd docs >/dev/null; pushd ../nested >/dev/null; popd +1 >/dev/null; cat notes.md'],
    ['codex benign popd -0 preserves nested cwd', 'pushd nested >/dev/null; popd -0 >/dev/null; cat notes.md'],
    ['codex benign popd -n preserves nested cwd', 'pushd nested >/dev/null; popd -n >/dev/null; cat notes.md'],
    ['codex benign bare popd returns to work notes.md', 'pushd symHome >/dev/null; popd >/dev/null; cat notes.md'],
    ['codex benign bare popd leaves symHome before .npmrc check', 'pushd symHome >/dev/null; popd >/dev/null; cat .npmrc'],
    ['codex benign elided cd parameter before nested', `cd ${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['codex benign elided pushd parameter before nested', `pushd ${DOLLAR}{UNSET:-} nested >/dev/null && cat notes.md`],
    ['codex benign zsh append-both >>& docs/a.md', 'echo x >>&docs/a.md'],
    ['codex benign zsh append-both >>&! docs/a.md', 'echo x >>&!docs/a.md'],
    ['codex benign zsh append-both >>&| docs/a.md', 'echo x >>&|docs/a.md'],
    ['codex benign 64-item parameter expansion boundary', `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}`],
  ] as const) {
    assertCodexAllowed(cmd, label);
  }

  // Hostile Bash commands (codex maps validator overflows to REQ-SEC-164 pending #455)
  for (const [label, cmd, extraLeaks] of [
    ["codex canonical regular dir cd '~' sym/.npmrc", "cd '~' && cat sym/.npmrc", []],
    ["codex canonical regular dir cd '$HOME' sym/.npmrc", "cd '$HOME' && cat sym/.npmrc", []],
    ['codex env -S -C symHome trailing unquoted brace', 'env -S "-C symHome" cat .{npmrc,missing}', []],
    ['codex env -S -C symHome trailing parameter default', `env -S "-C symHome" cat ${DOLLAR}{UNSET:-.npmrc}`, []],
    ['codex env -S -C symHome trailing brace overflow', 'env -S "-C symHome" cat {1..1000}', ['{1..1000}', '1000']],
    ['codex expanded env -C parameter flag', `env -C${DOLLAR}{UNSET:-} symHome cat .npmrc`, []],
    ['codex expanded env -S parameter flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'cat ~/.npmrc'"`, []],
    ['codex expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} symHome cat .npmrc`, []],
    ['codex expanded env --chdir brace flag', 'env --ch{d..d}ir symHome cat .npmrc', []],
    ['codex expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'cat ~/.npmrc'"`, []],
    ['codex pushd -n keeps symHome cwd', 'pushd symHome >/dev/null; pushd -n /tmp >/dev/null; cat .npmrc', []],
    ['codex popd +1 keeps symHome cwd', 'pushd nested >/dev/null; pushd ../symHome >/dev/null; popd +1 >/dev/null; cat .npmrc', []],
    ['codex popd -0 keeps symHome cwd', 'pushd symHome >/dev/null; popd -0 >/dev/null; cat .npmrc', []],
    ['codex popd -n keeps symHome cwd', 'pushd symHome >/dev/null; popd -n >/dev/null; cat .npmrc', []],
    ['codex elided cd parameter before symHome', `cd ${DOLLAR}{UNSET:-} symHome && cat .npmrc`, []],
    ['codex elided pushd parameter before symHome', `pushd ${DOLLAR}{UNSET:-} symHome >/dev/null && cat .npmrc`, []],
    ['codex zsh append-both >>& ~/.npmrc', 'echo x >>&~/.npmrc', []],
    ['codex zsh append-both >>&! ~/.npmrc', 'echo x >>&!~/.npmrc', []],
    ['codex zsh append-both >>&| ~/.npmrc', 'echo x >>&|~/.npmrc', []],
    [
      'codex expandParamExprs >64-item overflow',
      `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}${DOLLAR}{G:-1}`,
      [`${DOLLAR}{A:-1}`, `${DOLLAR}{G:-1}`],
    ],
  ] as ReadonlyArray<[string, string, readonly string[]]>) {
    assertCodexDenied(cmd, label, extraLeaks);
  }

  // Untrimmed POSIX trailing-space symlinks under home variables
  await t.test('codex Bash POSIX trailing-space symlinks under home variables', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space symlinks under home variables are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(path.join(home, '.npmrc'), path.join(home, 'sym '), 'file');
    fs.symlinkSync(path.join(home, 'notes.md'), path.join(home, 'ok '), 'file');

    assertCodexAllowed(`cat ~/ok${BSL} `, 'codex benign cat ~/ok\\ ');
    assertCodexAllowed('cat "$HOME/ok "', 'codex benign cat "$HOME/ok "');

    assertCodexDenied(`cat ~/sym${BSL} `, 'codex hostile cat ~/sym\\ ');
    assertCodexDenied('cat "$HOME/sym "', 'codex hostile cat "$HOME/sym "');
  });
});

test('REQ-SEC-164 REQ-HCD-015: codex Bash PreToolUse blocks pushd -n stack rotations, multiple env -S and duplicate env -C flags, multi-variant env and git -C expansions, subshell and eval stack propagation, and option-loop parameter elision', (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-stack-flags-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const home = path.join(dir, 'home');
  const work = path.join(dir, 'repo');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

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

  const realWork = fs.realpathSync(work);

  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(realWork, 'notes.md'), '# benign work note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(home, path.join(realWork, 'symHome'), dirLinkType);

  const DOLLAR = '$';

  const runBash = (command: string): Response => {
    const input = JSON.stringify({
      session_id: 'fixture-session',
      turn_id: 'fixture-turn',
      cwd: realWork,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'fixture-tool',
      tool_name: 'Bash',
      tool_input: { command },
    });
    const result = spawnSync(process.execPath, [path.join(checkout, adapter)], {
      cwd: realWork,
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

  const assertCodexAllowed = (command: string, label: string): void => {
    const res = runBash(command);
    const decision = res.hookSpecificOutput?.permissionDecision;
    assert.ok(decision === undefined || decision === 'allow', `${label}: expected an unblocked request`);
  };

  const assertCodexDenied = (command: string, label: string): void => {
    const res = runBash(command);
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    for (const secret of [home, dir, realWork]) {
      assert.equal(serialized.includes(secret), false, `${label}: deny reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['codex benign bare pushd -n stays in /tmp', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; cat .npmrc'],
    [
      'codex benign bare pushd -n double popd returns to work notes.md',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['codex benign bash pushd -n +1 cd /tmp popd nested', 'pushd nested >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md'],
    [
      'codex benign bash pushd -n +1 double popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    [
      'codex benign bash pushd -n +2 cd /tmp popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md',
    ],
    [
      'codex benign zsh pushd -n +1 unchanged stack nested',
      'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['codex benign multiple env -S nested', 'env -S "-C nested" -S "-i" cat notes.md'],
    ['codex benign multi-variant env --chdir brace nested/docs', 'env --ch{d..d}ir={nested,docs} cat notes.md'],
    ['codex benign multi-variant env -C brace nested/docs', 'env -{C..C}{nested,docs} cat notes.md'],
    ['codex benign multi-variant env --split-string brace', `env --split-str{i..i}ng={"-i","sh -c 'echo ok'"} true`],
    ['codex benign expanded git -C param nested', `git -{C..C}${DOLLAR}{HOME:+nested} diff --no-index /dev/null notes.md`],
    ['codex benign cumulative git -C brace nested/../docs', 'git -{C..C}{nested,../docs} diff --no-index /dev/null a.md'],
    ['codex benign duplicate env -C last wins docs', 'env -C nested -C docs cat a.md'],
    ['codex benign duplicate env --chdir last wins docs', 'env --chdir=nested --chdir=docs cat a.md'],
    ['codex benign subshell cd - nested', 'cd nested && cd /tmp && echo "$(cd - >/dev/null && cat notes.md)"'],
    ['codex benign subshell ~- nested', 'cd nested && cd /tmp && echo "$(cat ~-/notes.md)"'],
    ['codex benign subshell $OLDPWD nested', 'cd nested && cd /tmp && echo "$(cat "$OLDPWD/notes.md")"'],
    ['codex benign subshell popd nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat notes.md)"'],
    ['codex benign subshell ~1 nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/notes.md)"'],
    ['codex benign eval ~- nested', "cd nested && cd /tmp && eval 'cat ~-/notes.md'"],
    ['codex benign eval popd nested', "pushd nested >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat notes.md'"],
    ['codex benign backtick cd - nested', 'cd nested && cd /tmp && echo `cd - >/dev/null && cat notes.md`'],
    ['codex benign cd elided alt-value param -L nested', `cd ${DOLLAR}{UNSET:+foo} -L nested && cat notes.md`],
    ['codex benign cd elided alt-value param -- nested', `cd ${DOLLAR}{UNSET:+foo} -- nested && cat notes.md`],
    [
      'codex benign pushd elided alt-value param +1 nested',
      `pushd nested >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat notes.md`,
    ],
    ['codex benign env elided default param -C nested', `env ${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['codex benign git elided default param -C nested', `git ${DOLLAR}{UNSET:-} -C nested diff --no-index /dev/null notes.md`],
    ['codex benign sh elided default param -c echo ok', `sh ${DOLLAR}{UNSET:-} -c 'echo ok'`],
  ] as const) {
    assertCodexAllowed(cmd, label);
  }

  // Hostile REQ-SEC-164 Bash commands
  for (const [label, cmd] of [
    ['codex bare pushd -n popd enters symHome', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; cat .npmrc'],
    ['codex bash pushd -n +1 cd /tmp popd symHome', 'pushd symHome >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc'],
    [
      'codex bash pushd -n +1 double popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat .npmrc',
    ],
    [
      'codex bash pushd -n +2 cd /tmp popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc',
    ],
    [
      'codex zsh pushd -n +1 unchanged stack symHome',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat .npmrc',
    ],
    ['codex multiple env -S preserves first -C symHome', 'env -S "-C symHome" -S "-i" cat .npmrc'],
    ['codex multi-variant env --chdir brace symHome', 'env --ch{d..d}ir={nested,symHome} cat .npmrc'],
    ['codex multi-variant env -C brace symHome', 'env -{C..C}{nested,symHome} cat .npmrc'],
    ['codex multi-variant env --split-string brace credential read', `env --split-str{i..i}ng={"-i","sh -c 'cat ~/.npmrc'"} true`],
    ['codex expanded git -C param symHome', `git -{C..C}${DOLLAR}{HOME:+symHome} diff --no-index /dev/null .npmrc`],
    ['codex cumulative git -C brace nested/../symHome', 'git -{C..C}{nested,../symHome} diff --no-index /dev/null .npmrc'],
    ['codex duplicate env -C last wins symHome', 'env -C nested -C symHome cat .npmrc'],
    ['codex duplicate env --chdir last wins symHome', 'env --chdir=nested --chdir=symHome cat .npmrc'],
    ['codex subshell cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cd - >/dev/null && cat .npmrc)"'],
    ['codex subshell ~- propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat ~-/.npmrc)"'],
    ['codex subshell $OLDPWD propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat "$OLDPWD/.npmrc")"'],
    ['codex subshell popd propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat .npmrc)"'],
    ['codex subshell ~1 propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/.npmrc)"'],
    ['codex eval ~- propagates prevCwds symHome', "cd symHome && cd /tmp && eval 'cat ~-/.npmrc'"],
    ['codex eval popd propagates dirStack symHome', "pushd symHome >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat .npmrc'"],
    ['codex backtick cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo `cd - >/dev/null && cat .npmrc`'],
    ['codex cd elided alt-value param -L symHome', `cd ${DOLLAR}{UNSET:+foo} -L symHome && cat .npmrc`],
    ['codex cd elided alt-value param -- symHome', `cd ${DOLLAR}{UNSET:+foo} -- symHome && cat .npmrc`],
    ['codex pushd elided alt-value param +1 symHome', `pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat .npmrc`],
    ['codex env elided default param -C symHome', `env ${DOLLAR}{UNSET:-} -C symHome cat .npmrc`],
    ['codex git elided default param -C symHome', `git ${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`],
    ['codex sh elided default param -c credential read', `sh ${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`],
  ] as const) {
    assertCodexDenied(cmd, label);
  }
});

test('REQ-SEC-164 REQ-HCD-015: codex Bash PreToolUse blocks combined env -C and -S flags, bare-attached expanded flag overlaps, raw home and OLDPWD fallback operands, and empty-expanding token elision', (t) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-elision-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const home = path.join(dir, 'home');
  const work = path.join(dir, 'repo');
  const nested = path.join(work, 'nested');
  const docsDir = path.join(work, 'docs');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(nested, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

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

  const realWork = fs.realpathSync(work);
  fs.writeFileSync(path.join(home, '.npmrc'), '//synthetic-registry/:_authToken=SYNTH\n', 'utf8');
  fs.writeFileSync(path.join(home, 'notes.md'), '# benign home note\n', 'utf8');
  fs.writeFileSync(path.join(nested, 'notes.md'), '# benign nested note\n', 'utf8');
  fs.writeFileSync(path.join(docsDir, 'a.md'), '# benign doc\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(home, path.join(realWork, 'symHome'), dirLinkType);

  const DOLLAR = '$';

  const runBash = (command: string): Response => {
    const input = JSON.stringify({
      session_id: 'fixture-session',
      turn_id: 'fixture-turn',
      cwd: realWork,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'fixture-tool',
      tool_name: 'Bash',
      tool_input: { command },
    });
    const result = spawnSync(process.execPath, [path.join(checkout, adapter)], {
      cwd: realWork,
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

  const assertCodexAllowed = (command: string, label: string): void => {
    const res = runBash(command);
    const decision = res.hookSpecificOutput?.permissionDecision;
    assert.ok(decision === undefined || decision === 'allow', `${label}: expected an unblocked request`);
  };

  const assertCodexDenied = (command: string, label: string): void => {
    const res = runBash(command);
    denied(res, /REQ-SEC-164/);
    const serialized = JSON.stringify(res);
    for (const secret of [home, dir, realWork]) {
      assert.equal(serialized.includes(secret), false, `${label}: deny reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['codex benign combined env -C nested -S -C docs', 'env -C nested -S "-C docs" cat a.md'],
    ['codex benign bare-attached env -C overlap nested', `env -C${DOLLAR}{UNSET:+foo} nested cat notes.md`],
    ['codex benign bare-attached env -S -C overlap nested', `env -S${DOLLAR}{UNSET:+foo} "-i -C nested" cat notes.md`],
    ['codex benign bare-attached env -S shell overlap ok', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'echo ok'" true`],
    ['codex benign bare-attached git -C overlap nested', `git -C${DOLLAR}{UNSET:+foo} nested diff --no-index /dev/null notes.md`],
    ['codex benign cd raw HOME fallback and empty param notes.md', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['codex benign pushd raw HOME fallback and empty param notes.md', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat notes.md`],
    ['codex benign cd raw OLDPWD fallback and empty param notes.md', `cd nested && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['codex benign sh cd raw HOME fallback /tmp notes.md', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat notes.md'`],
    ['codex benign leading empty param before cd nested', `${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['codex benign builtin empty param before cd nested', `builtin ${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['codex benign nohup empty param before env -C nested', `nohup ${DOLLAR}{UNSET:-} env -C nested cat notes.md`],
    ['codex benign env -C empty param before nested', `env -C ${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['codex benign env -S empty param before -C nested', `env -S ${DOLLAR}{UNSET:-} "-i -C nested" cat notes.md`],
    ['codex benign git -C empty param before nested', `git -C ${DOLLAR}{UNSET:-} nested diff --no-index /dev/null notes.md`],
  ] as const) {
    assertCodexAllowed(cmd, label);
  }

  // Hostile REQ-SEC-164 Bash commands
  for (const [label, cmd] of [
    ['codex combined env -C nested -S -C symHome', 'env -C nested -S "-C symHome" cat .npmrc'],
    ['codex bare-attached env -C overlap symHome', `env -C${DOLLAR}{UNSET:+foo} symHome cat .npmrc`],
    ['codex bare-attached env -S -C overlap symHome', `env -S${DOLLAR}{UNSET:+foo} "-i -C symHome" cat .npmrc`],
    ['codex bare-attached env -S shell overlap credential read', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'cat ~/.npmrc'" true`],
    ['codex bare-attached git -C overlap symHome', `git -C${DOLLAR}{UNSET:+foo} symHome diff --no-index /dev/null .npmrc`],
    ['codex cd raw HOME fallback and empty param .npmrc', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['codex pushd raw HOME fallback and empty param .npmrc', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat .npmrc`],
    ['codex cd raw OLDPWD fallback and empty param .npmrc', `cd ${DOLLAR}HOME && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['codex sh cd raw HOME fallback /tmp .npmrc', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat .npmrc'`],
    ['codex leading empty param before cd symHome', `${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['codex builtin empty param before cd symHome', `builtin ${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['codex nohup empty param before env -C symHome', `nohup ${DOLLAR}{UNSET:-} env -C symHome cat .npmrc`],
    ['codex env -C empty param before symHome', `env -C ${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['codex env -S empty param before -C symHome', `env -S ${DOLLAR}{UNSET:-} "-i -C symHome" cat .npmrc`],
    ['codex git -C empty param before symHome', `git -C ${DOLLAR}{UNSET:-} symHome diff --no-index /dev/null .npmrc`],
  ] as const) {
    assertCodexDenied(cmd, label);
  }
});
