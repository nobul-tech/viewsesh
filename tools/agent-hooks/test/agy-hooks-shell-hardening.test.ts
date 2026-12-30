// Antigravity (`--via agy`) credential-guard shell-parsing and limit hardening tests
// (RFC-0004 REQ-SEC-164; RFC-0005 REQ-HRN-011, REQ-HRN-070, REQ-HRN-071, REQ-HRN-274; #450).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const BSL = '\\';

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard spawned from .agents CWD blocks POSIX colon symlinks, env -S flags, nested double-quoted parameters, case/function/pushd stack refs, unified directory/command expansions, colon-less IFS, zsh clobber redirects, home modifiers, and here-strings', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-edges-')));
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
    for (const secret of [realHome, top, work, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
    return reason;
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['CLI benign env -S -i sh -c', `env -S "-i sh -c 'echo ok'"`],
    ['CLI benign env -S -C nested', 'env -S "-C nested cat notes.md"'],
    ['CLI benign env -C nested ./notes.md', 'env -C nested ./notes.md'],
    ['CLI benign nested double-quoted parameter UNSET default quote', `echo "${DOLLAR}{UNSET:-"'"}" && echo ok`],
    ['CLI benign nested double-quoted parameter HOME alternate quote', `echo "${DOLLAR}{HOME:+"'"}" && echo ok`],
    ['CLI benign nested double-quoted parameter inside command substitution', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && echo ok)"`],
    ['CLI benign nested double-quoted parameter space directory', `cat "${DOLLAR}{UNSET:-"benign a"/notes.md}"`],
    ['CLI benign subshell case with double-quoted command substitution', '(cd nested; case "$(echo x)" in x) cat notes.md ;; esac)'],
    ['CLI benign subshell case with unquoted command substitution', '(cd nested; case $(echo x) in x) cat notes.md ;; esac)'],
    ['CLI benign zsh brace case inside command substitution', 'echo "$(case x { x) cd nested; cat notes.md ;; })"'],
    ['CLI benign subshell zsh brace case', '(cd nested; case x { x) cat notes.md ;; })'],
    ['CLI benign function body cd nested', 'function f { cd nested; cat notes.md; }; f'],
    ['CLI benign bare pushd top-two swap', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat notes.md'],
    ['CLI benign pushd +1 rotation', 'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat notes.md'],
    ['CLI benign dir-stack ~1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~1/notes.md'],
    ['CLI benign dir-stack cd ~1', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat notes.md'],
    ['CLI benign dir-stack ~+1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~+1/notes.md'],
    ['CLI benign dir-stack ~-1 file read', 'pushd nested >/dev/null && pushd /tmp >/dev/null && cat ~-1/notes.md'],
    ['CLI benign dir-stack cd+pushd ~-0 file read', 'cd nested && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['CLI benign dir-stack ~-0 bottom work entry', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-0/notes.md'],
    ['CLI benign cd parameter default nested', `cd ${DOLLAR}{UNSET:-nested} && cat notes.md`],
    ['CLI benign cd parameter default tilde home note', `cd ${DOLLAR}{UNSET:-~} && cat notes.md`],
    ['CLI benign cd parameter default linkSub parent note', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../notes.md`],
    ['CLI benign pushd parameter default nested', `pushd ${DOLLAR}{UNSET:-nested} >/dev/null && cat notes.md`],
    ['CLI benign env -C parameter default nested', `env -C ${DOLLAR}{UNSET:-nested} cat notes.md`],
    ['CLI benign git -C parameter default nested', `git -C ${DOLLAR}{UNSET:-nested} status`],
    ['CLI benign env -C "$OLDPWD" nested', `cd nested && cd /tmp && env -C "${DOLLAR}OLDPWD" cat notes.md`],
    ['CLI benign env -C ~- nested', 'cd nested && cd /tmp && env -C ~- cat notes.md'],
    ['CLI benign git -C "$OLDPWD" nested', `cd nested && cd /tmp && git -C "${DOLLAR}OLDPWD" status`],
    ['CLI benign git -C ~- nested', 'cd nested && cd /tmp && git -C ~- status'],
    ['CLI benign env -C brace sequence nested', 'env -C nest{e..e}d cat notes.md'],
    ['CLI benign git -C brace sequence nested', 'git -C nest{e..e}d status'],
    ['CLI benign env -C 4-item brace list', 'env -C {d01,d02,d03,d04} cat notes.md'],
    ['CLI benign git -C 4-item brace list', 'git -C {d01,d02,d03,d04} status'],
    ['CLI benign colon-less IFS+ split', `echo${DOLLAR}{IFS+ }ok`],
    ['CLI benign colon-less IFS- split', `echo${DOLLAR}{IFS- }ok`],
    ['CLI benign colon-less zsh =IFS- split', `echo${DOLLAR}{=IFS- }ok`],
    ['CLI benign colon-less IFS+ cat nested note', `cat${DOLLAR}{IFS+ }nested/notes.md`],
    ['CLI benign non-IFS custom variable', `cat${DOLLAR}{IFS_CUSTOM}notes.md`],
    ['CLI benign zsh clobber >! docs/out.md', 'echo ok >!docs/out.md'],
    ['CLI benign zsh clobber >>! docs/out.md', 'echo ok >>!docs/out.md'],
    ['CLI benign zsh clobber &>! docs/out.md', 'echo ok &>!docs/out.md'],
    ['CLI benign zsh clobber >&! docs/out.md', 'echo ok >&!docs/out.md'],
    ['CLI benign zsh noclobber >>| docs/out.md', 'echo ok >>|docs/out.md'],
    ['CLI benign zsh noclobber &>| docs/out.md', 'echo ok &>|docs/out.md'],
    ['CLI benign zsh clobber &>>! docs/out.md', 'echo ok &>>!docs/out.md'],
    ['CLI benign zsh noclobber &>>| docs/out.md', 'echo ok &>>|docs/out.md'],
    ['CLI benign zsh noclobber >&| docs/out.md', 'echo ok >&|docs/out.md'],
    ['CLI benign zsh HOME:A notes.md', `cat ${DOLLAR}{HOME:A}/notes.md`],
    ['CLI benign zsh HOME:a notes.md', `cat ${DOLLAR}{HOME:a}/notes.md`],
    ['CLI benign zsh HOME:P notes.md', `cat ${DOLLAR}{HOME:P}/notes.md`],
    ['CLI benign zsh HOME:q notes.md', `cat ${DOLLAR}{HOME:q}/notes.md`],
    ['CLI benign cd HOME:A notes.md', `cd ${DOLLAR}{HOME:A}; cat notes.md`],
    ['CLI benign zsh PWD:A notes.md', `cd nested; cat ${DOLLAR}{PWD:A}/notes.md`],
    ['CLI benign zsh OLDPWD:A notes.md', `cd nested; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/notes.md`],
    ['CLI benign bash HOME:x notes.md', `cat ${DOLLAR}{HOME:x}/notes.md`],
    ['CLI benign bash HOME:$((0)) notes.md', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/notes.md`],
    ['CLI benign bash HOME:(0) notes.md', `cat ${DOLLAR}{HOME:(0)}/notes.md`],
    ['CLI benign bash HOME::999 notes.md', `cat ${DOLLAR}{HOME::999}/notes.md`],
    ['CLI benign HOMEWORK:A .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:A}/.npmrc`],
    ['CLI benign HOMEWORK:x .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK:x}/.npmrc`],
    ['CLI benign HOMEWORK::999 .npmrc exclusion', `cat ${DOLLAR}{HOMEWORK::999}/.npmrc`],
    ['CLI benign sh here-string', "sh <<< 'echo ok'"],
    ['CLI benign bash here-string', "bash <<< 'echo ok'"],
    ['CLI benign zsh here-string', "zsh <<< 'echo ok'"],
    ['CLI benign cat here-string', "cat <<< 'hello notes.md'"],
    ['CLI benign parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'echo ok'`],
    ['CLI benign parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'echo ok'`],
    ['CLI benign parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['CLI benign parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C nested status`],
    ['CLI benign parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['CLI benign brace-expanded sh command', "{s..s}h -c 'echo ok'"],
    ['CLI benign brace-expanded sh -c flag', "sh -{c..c} 'echo ok'"],
    ['CLI benign brace-expanded cd command', 'c{d..d} nested && cat notes.md'],
  ] as const) {
    assertCliAllowed(cmd, label);
  }

  // Fail-closed MAX_CWD_CANDIDATES = 16 overflows through env -C, git -C, and env -S -C (REQ-HRN-071, REQ-HRN-274)
  const cwdLimitRe = /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i;
  for (const [label, cmd, extraLeaks] of [
    [
      'CLI env -C 17-dir brace overflow',
      'env -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} cat notes.md',
      ['d01', 'd17', 'notes.md'],
    ],
    ['CLI git -C 17-dir brace overflow', 'git -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} status', ['d01', 'd17']],
    [
      'CLI env -S embedded -C 17-dir brace overflow',
      'env -S "-C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} cat notes.md"',
      ['d01', 'd17', 'notes.md'],
    ],
  ] as const) {
    const reason = assertCliDenied(cmd, /REQ-HRN-071/, label, extraLeaks);
    assert.match(reason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(reason, cwdLimitRe, `${label}: must explain directory-candidate limit`);
    assert.match(reason, /npm run check/, `${label}: must include npm run check action`);
  }

  // Hostile REQ-SEC-164 shell commands over real spawned CLI
  for (const [label, cmd] of [
    ['CLI env -S embedded -i sh -c', 'env -S "-i sh -c \\"cd symHome; cat .npmrc\\""'],
    ['CLI env -S embedded -C symHome', 'env -S "-C symHome cat .npmrc"'],
    ['CLI env -C symHome cmdToken ./.npmrc', 'env -C symHome ./.npmrc'],
    ['CLI nested double-quoted parameter UNSET default quote desync', `echo "${DOLLAR}{UNSET:-"'"}" && cat ~/.npmrc`],
    ['CLI nested double-quoted parameter HOME alternate quote desync', `echo "${DOLLAR}{HOME:+"'"}" && cat ~/.npmrc`],
    ['CLI nested double-quoted parameter inside $(...) quote desync', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && cat ~/.npmrc)"`],
    ['CLI nested double-quoted parameter space symlink dir', `cat "${DOLLAR}{UNSET:-"dir a"/.npmrc}"`],
    ['CLI subshell case with double-quoted command substitution', '(cd symHome; case "$(echo x)" in x) cat .npmrc ;; esac)'],
    ['CLI subshell case with unquoted command substitution', '(cd symHome; case $(echo x) in x) cat .npmrc ;; esac)'],
    ['CLI zsh brace case inside command substitution', 'echo "$(case x { x) cd symHome; cat .npmrc ;; })"'],
    ['CLI subshell zsh brace case', '(cd symHome; case x { x) cat .npmrc ;; })'],
    ['CLI function body cd symHome', 'function f { cd symHome; cat .npmrc; }; f'],
    ['CLI bare pushd top-two swap', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; cat .npmrc'],
    ['CLI pushd +1 rotation', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; cat .npmrc'],
    ['CLI dir-stack ~1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~1/.npmrc'],
    ['CLI dir-stack cd ~1', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cd ~1 && cat .npmrc'],
    ['CLI dir-stack ~+1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~+1/.npmrc'],
    ['CLI dir-stack ~-1 file read', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && cat ~-1/.npmrc'],
    ['CLI dir-stack cd+pushd ~-0 file read', 'cd symHome && pushd /tmp >/dev/null && cat ~-0/.npmrc'],
    ['CLI cd parameter default symHome', `cd ${DOLLAR}{UNSET:-symHome} && cat .npmrc`],
    ['CLI cd parameter default tilde', `cd ${DOLLAR}{UNSET:-~} && cat .npmrc`],
    ['CLI cd parameter default linkSub', `cd ${DOLLAR}{UNSET:-linkSub} && cat ../.npmrc`],
    ['CLI pushd parameter default symHome', `pushd ${DOLLAR}{UNSET:-symHome} >/dev/null && cat .npmrc`],
    ['CLI env -C parameter default symHome', `env -C ${DOLLAR}{UNSET:-symHome} cat .npmrc`],
    ['CLI git -C parameter default symHome', `git -C ${DOLLAR}{UNSET:-symHome} diff --no-index /dev/null .npmrc`],
    ['CLI env -C "$OLDPWD" symHome', `cd symHome && cd /tmp && env -C "${DOLLAR}OLDPWD" cat .npmrc`],
    ['CLI env -C ~- symHome', 'cd symHome && cd /tmp && env -C ~- cat .npmrc'],
    ['CLI git -C "$OLDPWD" symHome', `cd symHome && cd /tmp && git -C "${DOLLAR}OLDPWD" diff --no-index /dev/null .npmrc`],
    ['CLI git -C ~- symHome', 'cd symHome && cd /tmp && git -C ~- diff --no-index /dev/null .npmrc'],
    ['CLI env -C brace sequence symHome', 'env -C sym{H..H}ome cat .npmrc'],
    ['CLI git -C brace sequence symHome', 'git -C sym{H..H}ome diff --no-index /dev/null .npmrc'],
    ['CLI colon-less IFS+ split', `cat${DOLLAR}{IFS+ }symHome/.npmrc`],
    ['CLI colon-less IFS- split', `cat${DOLLAR}{IFS- }symHome/.npmrc`],
    ['CLI colon-less zsh =IFS- split', `cat${DOLLAR}{=IFS- }symHome/.npmrc`],
    ['CLI zsh clobber >! ~/.npmrc', 'echo Z1 >!~/.npmrc'],
    ['CLI zsh clobber >>! ~/.npmrc', 'echo Z2 >>!~/.npmrc'],
    ['CLI zsh clobber &>! symHome/.npmrc', 'echo Z3 &>!symHome/.npmrc'],
    ['CLI zsh clobber >&! ~/.npmrc', 'echo Z4 >&!~/.npmrc'],
    ['CLI zsh noclobber >>| ~/.npmrc', 'echo Z5 >>|~/.npmrc'],
    ['CLI zsh noclobber &>| symHome/.npmrc', 'echo Z6 &>|symHome/.npmrc'],
    ['CLI zsh clobber &>>! symHome/.npmrc', 'echo Z7 &>>!symHome/.npmrc'],
    ['CLI zsh noclobber &>>| symHome/.npmrc', 'echo Z8 &>>|symHome/.npmrc'],
    ['CLI zsh noclobber >&| ~/.npmrc', 'echo Z9 >&|~/.npmrc'],
    ['CLI zsh HOME:A/.npmrc', `cat ${DOLLAR}{HOME:A}/.npmrc`],
    ['CLI zsh HOME:a/.npmrc', `cat ${DOLLAR}{HOME:a}/.npmrc`],
    ['CLI zsh HOME:P/.npmrc', `cat ${DOLLAR}{HOME:P}/.npmrc`],
    ['CLI zsh HOME:q/.npmrc', `cat ${DOLLAR}{HOME:q}/.npmrc`],
    ['CLI cd HOME:A .npmrc', `cd ${DOLLAR}{HOME:A}; cat .npmrc`],
    ['CLI zsh PWD:A/.npmrc', `cd symHome; cat ${DOLLAR}{PWD:A}/.npmrc`],
    ['CLI zsh OLDPWD:A/.npmrc', `cd symHome; cd /tmp; cat ${DOLLAR}{OLDPWD:A}/.npmrc`],
    ['CLI bash HOME:x/.npmrc', `cat ${DOLLAR}{HOME:x}/.npmrc`],
    ['CLI bash HOME:$((0))/.npmrc', `cat ${DOLLAR}{HOME:${DOLLAR}((0))}/.npmrc`],
    ['CLI bash HOME:(0)/.npmrc', `cat ${DOLLAR}{HOME:(0)}/.npmrc`],
    ['CLI bash HOME::999/.npmrc', `cat ${DOLLAR}{HOME::999}/.npmrc`],
    ['CLI sh here-string ~/.npmrc', "sh <<< 'cat ~/.npmrc'"],
    ['CLI bash here-string ~/.npmrc', "bash <<< 'cat ~/.npmrc'"],
    ['CLI zsh here-string linkSub/../.npmrc', "zsh <<< 'cat linkSub/../.npmrc'"],
    ['CLI parameter-expanded sh -c flag', `sh ${DOLLAR}{UNSET:--c} 'cat ~/.npmrc'`],
    ['CLI parameter-expanded sh command', `sh${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`],
    ['CLI parameter-expanded cd command', `cd${DOLLAR}{UNSET:-} symHome && cat .npmrc`],
    ['CLI parameter-expanded git command', `git${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`],
    ['CLI parameter-expanded env command', `env${DOLLAR}{UNSET:-} -C symHome cat .npmrc`],
    ['CLI brace-expanded sh command', "{s..s}h -c 'cat ~/.npmrc'"],
    ['CLI brace-expanded sh -c flag', "sh -{c..c} 'cat ~/.npmrc'"],
    ['CLI brace-expanded cd command', 'c{d..d} symHome && cat .npmrc'],
  ] as const) {
    assertCliDenied(cmd, /REQ-SEC-164/, label);
  }

  // POSIX colon-named directory symlink c: -> $HOME
  await t.test('CLI POSIX colon-named directory symlink c:/ in cd, git -C, and env -C', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: colon-named directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    const colonWork = path.join(top, 'work-colon');
    fs.mkdirSync(colonWork, { recursive: true });
    fs.symlinkSync(realHome, path.join(colonWork, 'c:'), 'dir');

    for (const [label, cmd] of [
      ['CLI benign cd c:/ notes.md', 'cd c:/ && cat notes.md'],
      ['CLI benign git -C c:/ status', 'git -C c:/ status'],
      ['CLI benign env -C c:/ notes.md', 'env -C c:/ cat notes.md'],
    ] as const) {
      assertCliAllowed(cmd, label, colonWork);
    }

    for (const [label, cmd] of [
      ['CLI hostile cd c:/ .npmrc', 'cd c:/ && cat .npmrc'],
      ['CLI hostile git -C c:/ .npmrc', 'git -C c:/ diff --no-index /dev/null .npmrc'],
      ['CLI hostile env -C c:/ .npmrc', 'env -C c:/ cat .npmrc'],
    ] as const) {
      assertCliDenied(cmd, /REQ-SEC-164/, label, [], colonWork);
    }
  });
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-071 REQ-HRN-274: credential-guard spawned from .agents CWD blocks canonical literal home directories, trailing-space home symlinks, env -S trailing braces, expanded env flags, pushd/popd stack modifiers, elided cd/pushd parameters, zsh append-both redirects, and parameter/MCP depth limits', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-cg-canon-')));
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
  const DOLLAR = '$';
  const mcpSecretMarker = 'mcp_nested_secret_marker';

  const buildNestedObj = (depth: number, leaf: string): Record<string, unknown> => {
    let cur: unknown = leaf;
    for (let i = 0; i < depth; i += 1) {
      cur = { a: cur };
    }
    return cur as Record<string, unknown>;
  };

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

  const toolPayload = (name: string, args: Record<string, unknown>, cwd = realWork): string =>
    JSON.stringify({
      hookEventName: 'PreToolUse',
      conversationId: 'c1',
      rootConversationId: 'c1',
      cwd,
      toolCall: { id: 'tc-1', name, args },
    });

  const assertCliAllowedTool = (name: string, args: Record<string, unknown>, label: string, cwd = realWork): void => {
    const res = spawnGuard(toolPayload(name, args, cwd));
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliAllowed = (cmd: string, label: string, cwd = realWork): void => {
    assertCliAllowedTool('run_command', { CommandLine: cmd }, label, cwd);
  };

  const assertCliDeniedTool = (
    name: string,
    args: Record<string, unknown>,
    expectedReq: RegExp,
    label: string,
    extraLeaks: readonly string[] = [],
    cwd = realWork,
  ): string => {
    const res = spawnGuard(toolPayload(name, args, cwd));
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, expectedReq, `${label}: reason must match ${String(expectedReq)}; got ${reason}`);
    for (const secret of [realHome, top, realWork, ...extraLeaks]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
    return reason;
  };

  const assertCliDenied = (cmd: string, expectedReq: RegExp, label: string, extraLeaks: readonly string[] = [], cwd = realWork): string =>
    assertCliDeniedTool('run_command', { CommandLine: cmd }, expectedReq, label, extraLeaks, cwd);

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ["CLI benign canonical regular dir cd '~' sym/notes.md", "cd '~' && cat sym/notes.md"],
    ["CLI benign canonical regular dir cd '$HOME' sym/notes.md", "cd '$HOME' && cat sym/notes.md"],
    ['CLI benign env -S -C nested trailing brace list', 'env -S "-C nested" cat .{md,txt}'],
    ['CLI benign env -S -C nested trailing parameter default', `env -S "-C nested" cat ${DOLLAR}{UNSET:-notes.md}`],
    ['CLI benign env -S -C nested 64-item brace boundary', 'env -S "-C nested" cat f{1..64}.md'],
    ['CLI benign expanded env -C flag', `env -C${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['CLI benign expanded env -S flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'echo ok'"`],
    ['CLI benign expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['CLI benign expanded env --chdir brace flag', 'env --ch{d..d}ir nested cat notes.md'],
    ['CLI benign expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'echo ok'"`],
    ['CLI benign pushd -n preserves nested cwd', 'pushd nested >/dev/null; pushd -n /tmp >/dev/null; cat notes.md'],
    ['CLI benign popd +1 preserves nested cwd', 'pushd docs >/dev/null; pushd ../nested >/dev/null; popd +1 >/dev/null; cat notes.md'],
    ['CLI benign popd -0 preserves nested cwd', 'pushd nested >/dev/null; popd -0 >/dev/null; cat notes.md'],
    ['CLI benign popd -n preserves nested cwd', 'pushd nested >/dev/null; popd -n >/dev/null; cat notes.md'],
    ['CLI benign bare popd returns to work notes.md', 'pushd symHome >/dev/null; popd >/dev/null; cat notes.md'],
    ['CLI benign bare popd leaves symHome before .npmrc check', 'pushd symHome >/dev/null; popd >/dev/null; cat .npmrc'],
    ['CLI benign elided cd parameter before nested', `cd ${DOLLAR}{UNSET:-} nested && cat notes.md`],
    ['CLI benign elided pushd parameter before nested', `pushd ${DOLLAR}{UNSET:-} nested >/dev/null && cat notes.md`],
    ['CLI benign zsh append-both >>& docs/a.md', 'echo x >>&docs/a.md'],
    ['CLI benign zsh append-both >>&! docs/a.md', 'echo x >>&!docs/a.md'],
    ['CLI benign zsh append-both >>&| docs/a.md', 'echo x >>&|docs/a.md'],
    ['CLI benign 64-item parameter expansion boundary', `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}`],
  ] as const) {
    assertCliAllowed(cmd, label);
  }
  assertCliAllowedTool('call_mcp_tool', { Arguments: buildNestedObj(8, 'benign_note') }, 'CLI benign 8-level nested MCP object');
  assertCliAllowedTool(
    'call_mcp_tool',
    { Arguments: { payload: JSON.stringify(buildNestedObj(8, 'benign_note')) } },
    'CLI benign 8-level nested MCP JSON string',
  );

  // Hostile REQ-SEC-164 shell commands over real spawned CLI
  for (const [label, cmd] of [
    ["CLI canonical regular dir cd '~' sym/.npmrc", "cd '~' && cat sym/.npmrc"],
    ["CLI canonical regular dir cd '$HOME' sym/.npmrc", "cd '$HOME' && cat sym/.npmrc"],
    ['CLI env -S -C symHome trailing unquoted brace', 'env -S "-C symHome" cat .{npmrc,missing}'],
    ['CLI env -S -C symHome trailing parameter default', `env -S "-C symHome" cat ${DOLLAR}{UNSET:-.npmrc}`],
    ['CLI expanded env -C parameter flag', `env -C${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['CLI expanded env -S parameter flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'cat ~/.npmrc'"`],
    ['CLI expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['CLI expanded env --chdir brace flag', 'env --ch{d..d}ir symHome cat .npmrc'],
    ['CLI expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'cat ~/.npmrc'"`],
    ['CLI pushd -n keeps symHome cwd', 'pushd symHome >/dev/null; pushd -n /tmp >/dev/null; cat .npmrc'],
    ['CLI popd +1 keeps symHome cwd', 'pushd nested >/dev/null; pushd ../symHome >/dev/null; popd +1 >/dev/null; cat .npmrc'],
    ['CLI popd -0 keeps symHome cwd', 'pushd symHome >/dev/null; popd -0 >/dev/null; cat .npmrc'],
    ['CLI popd -n keeps symHome cwd', 'pushd symHome >/dev/null; popd -n >/dev/null; cat .npmrc'],
    ['CLI elided cd parameter before symHome', `cd ${DOLLAR}{UNSET:-} symHome && cat .npmrc`],
    ['CLI elided pushd parameter before symHome', `pushd ${DOLLAR}{UNSET:-} symHome >/dev/null && cat .npmrc`],
    ['CLI zsh append-both >>& ~/.npmrc', 'echo x >>&~/.npmrc'],
    ['CLI zsh append-both >>&! ~/.npmrc', 'echo x >>&!~/.npmrc'],
    ['CLI zsh append-both >>&| ~/.npmrc', 'echo x >>&|~/.npmrc'],
  ] as const) {
    assertCliDenied(cmd, /REQ-SEC-164/, label);
  }

  // Fail-closed REQ-HRN-071 / REQ-HRN-274 validator rejection checks over real spawned CLI
  const envSReason = assertCliDenied('env -S "-C symHome" cat {1..1000}', /REQ-HRN-071/, 'CLI env -S trailing brace overflow', [
    '{1..1000}',
    '1000',
    'symHome',
  ]);
  assert.match(envSReason, /REQ-HRN-274/, 'CLI env -S trailing brace overflow: must cite REQ-HRN-274');
  assert.match(envSReason, /(?:brace|expansion)/i, 'CLI env -S trailing brace overflow: must mention brace/expansion');
  assert.match(envSReason, /limit/i, 'CLI env -S trailing brace overflow: must mention limit');
  assert.match(envSReason, /npm run check/, 'CLI env -S trailing brace overflow: must include npm run check action');

  const paramReason = assertCliDenied(
    `echo ${DOLLAR}{A:-1}${DOLLAR}{B:-1}${DOLLAR}{C:-1}${DOLLAR}{D:-1}${DOLLAR}{E:-1}${DOLLAR}{F:-1}${DOLLAR}{G:-1}`,
    /REQ-HRN-071/,
    'CLI expandParamExprs >64-item overflow',
    [`${DOLLAR}{A:-1}`, `${DOLLAR}{G:-1}`],
  );
  assert.match(paramReason, /REQ-HRN-274/, 'CLI expandParamExprs overflow: must cite REQ-HRN-274');
  assert.match(paramReason, /parameter/i, 'CLI expandParamExprs overflow: must mention parameter');
  assert.match(paramReason, /limit/i, 'CLI expandParamExprs overflow: must mention limit');
  assert.match(paramReason, /npm run check/, 'CLI expandParamExprs overflow: must include npm run check action');

  for (const [label, args] of [
    ['CLI scanValueRecursive 34-level nested MCP object overflow', { Arguments: buildNestedObj(34, mcpSecretMarker) }],
    ['CLI scanValueRecursive 34-level nested MCP JSON string overflow', { Arguments: { payload: JSON.stringify(buildNestedObj(34, mcpSecretMarker)) } }],
  ] as const) {
    const mcpReason = assertCliDeniedTool('call_mcp_tool', args, /REQ-HRN-071/, label, [mcpSecretMarker]);
    assert.match(mcpReason, /REQ-HRN-274/, `${label}: must cite REQ-HRN-274`);
    assert.match(mcpReason, /depth/i, `${label}: must mention depth`);
    assert.match(mcpReason, /\b32\b/, `${label}: must mention 32`);
    assert.match(mcpReason, /npm run check/, `${label}: must include npm run check action`);
  }

  // Untrimmed POSIX trailing-space symlinks under home variables over real spawned CLI
  await t.test('CLI POSIX trailing-space symlinks under home variables', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space symlinks under home variables are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(path.join(realHome, '.npmrc'), path.join(realHome, 'sym '), 'file');
    fs.symlinkSync(path.join(realHome, 'notes.md'), path.join(realHome, 'ok '), 'file');

    assertCliAllowedTool('read_file', { Path: '~/ok ' }, 'CLI benign read_file ~/ok ');
    assertCliAllowed(`cat ~/ok${BSL} `, 'CLI benign run_command cat ~/ok\\ ');
    assertCliAllowed('cat "$HOME/ok "', 'CLI benign run_command cat "$HOME/ok "');

    assertCliDeniedTool('read_file', { Path: '~/sym ' }, /REQ-SEC-164/, 'CLI hostile read_file ~/sym ');
    assertCliDenied(`cat ~/sym${BSL} `, /REQ-SEC-164/, 'CLI hostile run_command cat ~/sym\\ ');
    assertCliDenied('cat "$HOME/sym "', /REQ-SEC-164/, 'CLI hostile run_command cat "$HOME/sym "');
  });
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-274: credential-guard spawned from .agents CWD blocks pushd -n stack rotations, multiple env -S and duplicate env -C flags, multi-variant env and git -C expansions, subshell and eval stack propagation, and option-loop parameter elision', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-stack-flags-')));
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
  const DOLLAR = '$';

  const spawnGuard = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/credential-guard.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'c1',
        rootConversationId: 'c1',
        cwd: realWork,
        toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } },
      }),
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

  const assertCliAllowed = (cmd: string, label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliDenied = (cmd: string, label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: reason must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, realWork]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['CLI benign bare pushd -n stays in /tmp', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; cat .npmrc'],
    [
      'CLI benign bare pushd -n double popd returns to work notes.md',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['CLI benign bash pushd -n +1 cd /tmp popd nested', 'pushd nested >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md'],
    [
      'CLI benign bash pushd -n +1 double popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat notes.md',
    ],
    [
      'CLI benign bash pushd -n +2 cd /tmp popd nested',
      'pushd docs >/dev/null; pushd ../nested >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat notes.md',
    ],
    [
      'CLI benign zsh pushd -n +1 unchanged stack nested',
      'pushd nested >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat notes.md',
    ],
    ['CLI benign multiple env -S nested', 'env -S "-C nested" -S "-i" cat notes.md'],
    ['CLI benign multi-variant env --chdir brace nested/docs', 'env --ch{d..d}ir={nested,docs} cat notes.md'],
    ['CLI benign multi-variant env -C brace nested/docs', 'env -{C..C}{nested,docs} cat notes.md'],
    ['CLI benign multi-variant env --split-string brace', `env --split-str{i..i}ng={"-i","sh -c 'echo ok'"} true`],
    ['CLI benign expanded git -C param nested', `git -{C..C}${DOLLAR}{HOME:+nested} diff --no-index /dev/null notes.md`],
    ['CLI benign cumulative git -C brace nested/../docs', 'git -{C..C}{nested,../docs} diff --no-index /dev/null a.md'],
    ['CLI benign duplicate env -C last wins docs', 'env -C nested -C docs cat a.md'],
    ['CLI benign duplicate env --chdir last wins docs', 'env --chdir=nested --chdir=docs cat a.md'],
    ['CLI benign subshell cd - nested', 'cd nested && cd /tmp && echo "$(cd - >/dev/null && cat notes.md)"'],
    ['CLI benign subshell ~- nested', 'cd nested && cd /tmp && echo "$(cat ~-/notes.md)"'],
    ['CLI benign subshell $OLDPWD nested', 'cd nested && cd /tmp && echo "$(cat "$OLDPWD/notes.md")"'],
    ['CLI benign subshell popd nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat notes.md)"'],
    ['CLI benign subshell ~1 nested', 'pushd nested >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/notes.md)"'],
    ['CLI benign eval ~- nested', "cd nested && cd /tmp && eval 'cat ~-/notes.md'"],
    ['CLI benign eval popd nested', "pushd nested >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat notes.md'"],
    ['CLI benign backtick cd - nested', 'cd nested && cd /tmp && echo `cd - >/dev/null && cat notes.md`'],
    ['CLI benign cd elided alt-value param -L nested', `cd ${DOLLAR}{UNSET:+foo} -L nested && cat notes.md`],
    ['CLI benign cd elided alt-value param -- nested', `cd ${DOLLAR}{UNSET:+foo} -- nested && cat notes.md`],
    [
      'CLI benign pushd elided alt-value param +1 nested',
      `pushd nested >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat notes.md`,
    ],
    ['CLI benign env elided default param -C nested', `env ${DOLLAR}{UNSET:-} -C nested cat notes.md`],
    ['CLI benign git elided default param -C nested', `git ${DOLLAR}{UNSET:-} -C nested diff --no-index /dev/null notes.md`],
    ['CLI benign sh elided default param -c echo ok', `sh ${DOLLAR}{UNSET:-} -c 'echo ok'`],
  ] as const) {
    assertCliAllowed(cmd, label);
  }

  // Hostile REQ-SEC-164 shell commands over real spawned CLI
  for (const [label, cmd] of [
    ['CLI bare pushd -n popd enters symHome', 'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; cat .npmrc'],
    ['CLI bash pushd -n +1 cd /tmp popd symHome', 'pushd symHome >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc'],
    [
      'CLI bash pushd -n +1 double popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; cat .npmrc',
    ],
    [
      'CLI bash pushd -n +2 cd /tmp popd symHome',
      'pushd nested >/dev/null; pushd ../symHome >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && cat .npmrc',
    ],
    [
      'CLI zsh pushd -n +1 unchanged stack symHome',
      'pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; cat .npmrc',
    ],
    ['CLI multiple env -S preserves first -C symHome', 'env -S "-C symHome" -S "-i" cat .npmrc'],
    ['CLI multi-variant env --chdir brace symHome', 'env --ch{d..d}ir={nested,symHome} cat .npmrc'],
    ['CLI multi-variant env -C brace symHome', 'env -{C..C}{nested,symHome} cat .npmrc'],
    ['CLI multi-variant env --split-string brace credential read', `env --split-str{i..i}ng={"-i","sh -c 'cat ~/.npmrc'"} true`],
    ['CLI expanded git -C param symHome', `git -{C..C}${DOLLAR}{HOME:+symHome} diff --no-index /dev/null .npmrc`],
    ['CLI cumulative git -C brace nested/../symHome', 'git -{C..C}{nested,../symHome} diff --no-index /dev/null .npmrc'],
    ['CLI duplicate env -C last wins symHome', 'env -C nested -C symHome cat .npmrc'],
    ['CLI duplicate env --chdir last wins symHome', 'env --chdir=nested --chdir=symHome cat .npmrc'],
    ['CLI subshell cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cd - >/dev/null && cat .npmrc)"'],
    ['CLI subshell ~- propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat ~-/.npmrc)"'],
    ['CLI subshell $OLDPWD propagates prevCwds symHome', 'cd symHome && cd /tmp && echo "$(cat "$OLDPWD/.npmrc")"'],
    ['CLI subshell popd propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && cat .npmrc)"'],
    ['CLI subshell ~1 propagates dirStack symHome', 'pushd symHome >/dev/null && pushd /tmp >/dev/null && echo "$(cat ~1/.npmrc)"'],
    ['CLI eval ~- propagates prevCwds symHome', "cd symHome && cd /tmp && eval 'cat ~-/.npmrc'"],
    ['CLI eval popd propagates dirStack symHome', "pushd symHome >/dev/null && pushd /tmp >/dev/null && eval 'popd >/dev/null && cat .npmrc'"],
    ['CLI backtick cd - propagates prevCwds symHome', 'cd symHome && cd /tmp && echo `cd - >/dev/null && cat .npmrc`'],
    ['CLI cd elided alt-value param -L symHome', `cd ${DOLLAR}{UNSET:+foo} -L symHome && cat .npmrc`],
    ['CLI cd elided alt-value param -- symHome', `cd ${DOLLAR}{UNSET:+foo} -- symHome && cat .npmrc`],
    ['CLI pushd elided alt-value param +1 symHome', `pushd symHome >/dev/null; pushd /tmp >/dev/null; pushd ${DOLLAR}{UNSET:+foo} +1 >/dev/null; cat .npmrc`],
    ['CLI env elided default param -C symHome', `env ${DOLLAR}{UNSET:-} -C symHome cat .npmrc`],
    ['CLI git elided default param -C symHome', `git ${DOLLAR}{UNSET:-} -C symHome diff --no-index /dev/null .npmrc`],
    ['CLI sh elided default param -c credential read', `sh ${DOLLAR}{UNSET:-} -c 'cat ~/.npmrc'`],
  ] as const) {
    assertCliDenied(cmd, label);
  }
});

test('REQ-HRN-070 REQ-SEC-164 REQ-HRN-011 REQ-HRN-274: credential-guard spawned from .agents CWD blocks combined env -C and -S flags, bare-attached expanded flag overlaps, raw home and OLDPWD fallback operands, and empty-expanding token elision', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-elision-')));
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
  const DOLLAR = '$';

  const spawnGuard = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/credential-guard.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'c1',
        rootConversationId: 'c1',
        cwd: realWork,
        toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } },
      }),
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

  const assertCliAllowed = (cmd: string, label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliDenied = (cmd: string, label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-SEC-164/, `${label}: reason must cite REQ-SEC-164; got ${reason}`);
    for (const secret of [realHome, top, realWork]) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['CLI benign combined env -C nested -S -C docs', 'env -C nested -S "-C docs" cat a.md'],
    ['CLI benign bare-attached env -C overlap nested', `env -C${DOLLAR}{UNSET:+foo} nested cat notes.md`],
    ['CLI benign bare-attached env -S -C overlap nested', `env -S${DOLLAR}{UNSET:+foo} "-i -C nested" cat notes.md`],
    ['CLI benign bare-attached env -S shell overlap ok', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'echo ok'" true`],
    ['CLI benign bare-attached git -C overlap nested', `git -C${DOLLAR}{UNSET:+foo} nested diff --no-index /dev/null notes.md`],
    ['CLI benign cd raw HOME fallback and empty param notes.md', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['CLI benign pushd raw HOME fallback and empty param notes.md', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat notes.md`],
    ['CLI benign cd raw OLDPWD fallback and empty param notes.md', `cd nested && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat notes.md`],
    ['CLI benign sh cd raw HOME fallback /tmp notes.md', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat notes.md'`],
    ['CLI benign leading empty param before cd nested', `${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['CLI benign builtin empty param before cd nested', `builtin ${DOLLAR}{UNSET:-} cd nested && cat notes.md`],
    ['CLI benign nohup empty param before env -C nested', `nohup ${DOLLAR}{UNSET:-} env -C nested cat notes.md`],
    ['CLI benign env -C empty param before nested', `env -C ${DOLLAR}{UNSET:-} nested cat notes.md`],
    ['CLI benign env -S empty param before -C nested', `env -S ${DOLLAR}{UNSET:-} "-i -C nested" cat notes.md`],
    ['CLI benign git -C empty param before nested', `git -C ${DOLLAR}{UNSET:-} nested diff --no-index /dev/null notes.md`],
  ] as const) {
    assertCliAllowed(cmd, label);
  }

  // Hostile REQ-SEC-164 shell commands over real spawned CLI
  for (const [label, cmd] of [
    ['CLI combined env -C nested -S -C symHome', 'env -C nested -S "-C symHome" cat .npmrc'],
    ['CLI bare-attached env -C overlap symHome', `env -C${DOLLAR}{UNSET:+foo} symHome cat .npmrc`],
    ['CLI bare-attached env -S -C overlap symHome', `env -S${DOLLAR}{UNSET:+foo} "-i -C symHome" cat .npmrc`],
    ['CLI bare-attached env -S shell overlap credential read', `env -S${DOLLAR}{UNSET:+foo} "sh -c 'cat ~/.npmrc'" true`],
    ['CLI bare-attached git -C overlap symHome', `git -C${DOLLAR}{UNSET:+foo} symHome diff --no-index /dev/null .npmrc`],
    ['CLI cd raw HOME fallback and empty param .npmrc', `cd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['CLI pushd raw HOME fallback and empty param .npmrc', `pushd ${DOLLAR}{HOME:-} ${DOLLAR}{UNSET:-} >/dev/null; cat .npmrc`],
    ['CLI cd raw OLDPWD fallback and empty param .npmrc', `cd ${DOLLAR}HOME && cd /tmp && cd ${DOLLAR}{OLDPWD:-} ${DOLLAR}{UNSET:-} && cat .npmrc`],
    ['CLI sh cd raw HOME fallback /tmp .npmrc', `sh -c 'cd ${DOLLAR}{HOME:-} /tmp && cat .npmrc'`],
    ['CLI leading empty param before cd symHome', `${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['CLI builtin empty param before cd symHome', `builtin ${DOLLAR}{UNSET:-} cd symHome && cat .npmrc`],
    ['CLI nohup empty param before env -C symHome', `nohup ${DOLLAR}{UNSET:-} env -C symHome cat .npmrc`],
    ['CLI env -C empty param before symHome', `env -C ${DOLLAR}{UNSET:-} symHome cat .npmrc`],
    ['CLI env -S empty param before -C symHome', `env -S ${DOLLAR}{UNSET:-} "-i -C symHome" cat .npmrc`],
    ['CLI git -C empty param before symHome', `git -C ${DOLLAR}{UNSET:-} symHome diff --no-index /dev/null .npmrc`],
  ] as const) {
    assertCliDenied(cmd, label);
  }
});

test('credential-guard spawned from .agents CWD fails closed on git -C branch nesting > 8 and unioned wrapper CWD candidates > 16 while allowing within-limit boundaries (REQ-HRN-070, REQ-HRN-071, REQ-HRN-274)', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-limit-bounds-')));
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
  const DOLLAR = '$';
  const gitBranchPairs = (count: number): string => Array.from({ length: count }, () => `-C${DOLLAR}{UNSET:+x} nested`).join(' ');

  const spawnGuard = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/credential-guard.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: JSON.stringify({
        hookEventName: 'PreToolUse',
        conversationId: 'c1',
        rootConversationId: 'c1',
        cwd: realWork,
        toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } },
      }),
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

  const assertCliAllowed = (cmd: string, label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertCliLimit = (cmd: string, reasonChecks: readonly RegExp[], label: string): void => {
    const res = spawnGuard(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.match(reason, /REQ-HRN-071/, `${label}: reason must cite REQ-HRN-071; got ${reason}`);
    assert.match(reason, /REQ-HRN-274/, `${label}: reason must cite REQ-HRN-274; got ${reason}`);
    for (const checkRe of reasonChecks) {
      assert.match(reason, checkRe, `${label}: reason must match ${String(checkRe)}; got ${reason}`);
    }
    assert.match(reason, /npm run check/, `${label}: reason must include npm run check remediation`);
    for (const secret of [realHome, top, realWork, 'nested']) {
      assert.equal(reason.includes(secret), false, `${label}: reason must not leak ${secret}`);
    }
  };

  // Paired within-limit benign boundaries (D1062-006)
  assertCliAllowed(`git ${gitBranchPairs(8)} status`, 'CLI benign 8 overlapping git -C branches within limit');
  assertCliAllowed('cd d{1..8} && env -C sub -S "-i" echo ok', 'CLI benign 8+8 unioned wrapperCwds within 16-item limit');

  // Fail-closed REQ-HRN-071 / REQ-HRN-274 validator rejections over real spawned CLI
  assertCliLimit(`git ${gitBranchPairs(9)} status`, [/branch/i, /8-branch/], 'CLI 9 overlapping git -C branches must fail closed on 8-branch limit');
  assertCliLimit(
    'cd d{1..9} && env -C sub -S "-i" echo ok',
    [/directory candidate/i, /16-item/],
    'CLI 9+9 unioned wrapperCwds must fail closed on 16-item directory candidate limit',
  );
});
