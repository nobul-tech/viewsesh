// Tests for the PreToolUse test-first hook shell-expansion, CWD propagation,
// stack-modifier, and home-anchored target hardening (RFC-0005 REQ-HRN-061,
// 070, 071; RFC-0004 REQ-SEC-164).
//
// corpus-guard scans this file too, so non-example emails and home-directory paths
// are assembled at run time and never appear literally.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';

const SLASH = '/';
const PLANTED_MAC_HOME = SLASH + 'Users' + SLASH + 'alice';
const LOG_KEYS = ['branch', 'bypassReason', 'decision', 'mode', 'path', 'time', 'tool'];
const j = JSON.stringify;
const modeJson = (m: string): string => j({ 'test-first': m });
const posix = (p: string): string => p.split(path.sep).join('/');

function agyMeta(cwd: string, tp = `${PLANTED_MAC_HOME}/a.jsonl`): Record<string, unknown> {
  return { hookEventName: 'PreToolUse', conversationId: 'agy-1', rootConversationId: 'agy-1', cwd, transcriptPath: tp };
}

type LogEntry = { time: string; branch: string; path: string; tool: string; mode: string; decision: string; bypassReason: string | null };

function git(dir: string, args: string[]): string {
  return execFileSync('git', args, { cwd: dir, env: cleanGitEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function writeRel(root: string, rel: string, content: string): string {
  const full = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  return full;
}

function makeRepo(
  t: { after: (fn: () => void) => void },
  opts: { gateModes?: string | null; setOriginMain?: boolean; branch?: string; files?: Record<string, string> } = {},
): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'user.email', 'viewsesh-test@example.com']);
  git(dir, ['config', 'user.name', 'viewsesh-test']);
  writeRel(dir, 'README.md', '# fixture\n');
  if (opts.gateModes !== undefined && opts.gateModes !== null) writeRel(dir, 'agents/gate-modes.json', opts.gateModes);
  for (const [rel, body] of Object.entries(opts.files ?? {})) writeRel(dir, rel, body);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-m', 'chore: base']);
  if (opts.setOriginMain !== false) git(dir, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  if (opts.branch) git(dir, ['checkout', '-b', opts.branch]);
  return dir;
}

function logFilePath(dir: string): string {
  return path.join(path.resolve(dir, git(dir, ['rev-parse', '--git-dir']).trim()), 'viewsesh', 'test-first.jsonl');
}

function readLog(dir: string): LogEntry[] {
  const p = logFilePath(dir);
  if (!fs.existsSync(p)) return [];
  const raw = fs.readFileSync(p, 'utf8').trim();
  if (raw === '') return [];
  return raw.split('\n').map((line) => {
    const obj = JSON.parse(line) as Record<string, unknown>;
    assert.deepEqual(Object.keys(obj).sort(), LOG_KEYS, `unexpected log keys: ${line}`);
    assert.match(String(obj.time), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    return obj as unknown as LogEntry;
  });
}

test('REQ-HRN-061 REQ-HRN-070 REQ-HRN-071 REQ-SEC-164: test-first spawned from .agents CWD propagates multi-candidate CWDs, warns on duplicate patch -d loops, and enforces expanded directory, write, redirection, stack, and interpreter targets', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-shell-edges' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-shell-edges-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const coreSrc = path.join(root, 'packages', 'core', 'src');
  fs.mkdirSync(coreSrc, { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'sub'), { recursive: true });
  for (let i = 1; i <= 17; i += 1) {
    const d = path.join(root, `d${String(i).padStart(2, '0')}`);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'notes.md'), '# ok\n', 'utf8');
  }

  writeRel(root, 'docs/notes.md', '# notes\n');
  writeRel(root, 'docs/out.md', '# out\n');
  writeRel(root, 'docs/p.diff', '--- out.ts\n+++ out.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'docs/ok-docs.diff', '--- out.md\n+++ out.md\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/docs.patch', '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/rel.patch', '--- a/demo.ts\n+++ b/demo.ts\n@@ -1 +1 @@\n-old\n+new\n');

  const fakeHome = path.join(top, 'synth-home');
  const dotfiles = path.join(top, 'dotfiles');
  const xdgDir = path.join(dotfiles, 'xdg');
  fs.mkdirSync(fakeHome, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });

  const leakedMarker = 'leaked-secret-marker.ts';
  const leakedDiff = `--- a/packages/core/src/${leakedMarker}\n+++ b/packages/core/src/${leakedMarker}\n@@ -1 +1 @@\n-old\n+new\n`;
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), leakedDiff, 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'benign', 'docs.patch'), '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(xdgDir, path.join(fakeHome, '.config'), dirLinkType);
  const tloopA = path.join(root, 'tloopA');
  const tloopB = path.join(root, 'tloopB');
  fs.symlinkSync(tloopB, tloopA, dirLinkType);
  fs.symlinkSync(tloopA, tloopB, dirLinkType);

  const rootPosix = posix(root);
  const DOLLAR = '$';

  const spawnAgyShell = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(root), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } } }),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgyShell>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgyShell>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(expectedRel), `${label}: reason must name ${expectedRel}; got ${reason}`);
    assert.match(reason, /REQ-HRN-061/, `${label}: reason must cite REQ-HRN-061`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  const assertAgyWarnOnly = (
    res: ReturnType<typeof spawnAgyShell>,
    reasonRe: RegExp,
    requireSec164: boolean,
    label: string,
    extraLeaks: readonly string[] = [],
  ): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not emit deny stdout; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, reasonRe, `${label}: expected ${String(reasonRe)}; got ${JSON.stringify(res.stderr)}`);
    if (requireSec164) {
      assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation; got ${JSON.stringify(res.stderr)}`);
    }
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, dotfiles, top, root, leakedMarker, ...extraLeaks]) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign cd ~/.config && sh -c echo ok', "cd ~/.config && sh -c 'echo ok'"],
    ['benign cd ~/.config && $(echo ok)', 'cd ~/.config && echo "$(echo ok)"'],
    ['benign cd ~/.config && env -S echo ok', "cd ~/.config && env -S 'echo ok'"],
    ['benign cd ~/.config && sh -c git apply benign/docs.patch', `cd ~/.config && sh -c 'git apply --directory="${rootPosix}" benign/docs.patch'`],
    ['benign cd ~/.config && $(git apply benign/docs.patch)', `cd ~/.config && echo "$(git apply --directory='${rootPosix}' benign/docs.patch)"`],
    ['benign cd ~/.config && env -S git apply benign/docs.patch', `cd ~/.config && env -S 'git apply --directory="${rootPosix}" benign/docs.patch'`],
    ['benign CDPATH=.:docs cd sub && sh -c redirect', "CDPATH=.:docs cd sub && sh -c 'echo x > out.md'"],
    ['benign CDPATH=.:docs cd sub && $(tee out.md)', 'CDPATH=.:docs cd sub && echo "$(tee out.md)"'],
    ['benign CDPATH=.:docs cd sub && patch -p0', 'CDPATH=.:docs cd sub && patch -p0 -i ../../docs/ok-docs.diff'],
    ['benign duplicate patch -d docs -d nested', 'patch -d docs -d nested -i nested/docs.patch'],
    ['benign duplicate patch -d docs -d missing-sub', 'patch -d docs -d missing-sub -i nested/docs.patch'],
    ['benign env -S -i sh -c docs/out.md', `env -S "-i sh -c 'echo x > docs/out.md'"`],
    ['benign env -S -C docs tee out.md', 'env -S "-C docs tee out.md"'],
    ['benign nested double-quoted parameter redirect docs/notes.md', `echo "${DOLLAR}{UNSET:-"'"}" && echo x > docs/notes.md`],
    ['benign nested double-quoted parameter inside $(...) redirect docs/notes.md', `echo "$(echo "${DOLLAR}{UNSET:-")"}" && echo x > docs/notes.md)"`],
    ['benign subshell case with double-quoted command substitution', '(cd docs; case "$(echo x)" in x) echo x > notes.md ;; esac)'],
    ['benign zsh brace case inside command substitution', 'echo "$(case x { x) tee docs/out.md ;; })"'],
    ['benign subshell zsh brace case', '(cd docs; case x { x) echo x > out.md ;; })'],
    ['benign function body tee docs/out.md', 'function f { tee docs/out.md; }; f'],
    ['benign bare pushd top-two swap', 'pushd docs >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; echo x > out.md'],
    ['benign pushd +1 rotation', 'pushd docs >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; echo x > out.md'],
    ['benign dir-stack ~1 redirect', 'pushd docs >/dev/null && pushd /tmp >/dev/null && echo x > ~1/out.md'],
    ['benign dir-stack ~+1 redirect', 'pushd docs >/dev/null && pushd /tmp >/dev/null && echo x > ~+1/out.md'],
    ['benign dir-stack ~-1 redirect', 'pushd docs >/dev/null && pushd /tmp >/dev/null && echo x > ~-1/out.md'],
    ['benign dir-stack cd+pushd ~-0 redirect', 'cd docs && pushd /tmp >/dev/null && echo x > ~-0/out.md'],
    ['benign cd parameter default docs', `cd ${DOLLAR}{UNSET:-docs} && echo x > notes.md`],
    ['benign pushd parameter default docs', `pushd ${DOLLAR}{UNSET:-docs} >/dev/null && echo x > notes.md`],
    ['benign env -C parameter default docs', `env -C ${DOLLAR}{UNSET:-docs} tee out.md`],
    ['benign env -C ~- docs', 'cd docs; cd /tmp; env -C ~- tee out.md'],
    ['benign env -C "$OLDPWD" docs', `cd docs && cd /tmp && echo x | env -C "${DOLLAR}OLDPWD" tee out.md`],
    ['benign patch -d parameter default stdin', `patch -d ${DOLLAR}{UNSET:-docs/sub} -p0 < docs/ok-docs.diff`],
    ['benign patch -d ~- stdin', 'cd docs/sub; cd ..; patch -d ~- -p0 < ok-docs.diff'],
    ['benign patch -d parameter default -i', `patch -d ${DOLLAR}{UNSET:-docs/sub} -p0 -i ../../docs/ok-docs.diff`],
    ['benign git apply --directory parameter default docs', `git apply --directory=${DOLLAR}{UNSET:-docs} nested/docs.patch`],
    ['benign tee brace expansion docs', 'tee {docs,docs/sub}/out.md'],
    ['benign piped tee brace expansion docs', 'echo x | tee docs/{other,sub}/out.md'],
    ['benign redirect parameter default docs/notes.md', `echo x > ${DOLLAR}{UNSET:-docs/notes.md}`],
    ['benign patch -o parameter default docs/out.md', `patch -o ${DOLLAR}{UNSET:-docs/out.md} docs/notes.md nested/docs.patch`],
    ['benign env -C 4-item brace list', 'env -C {d01,d02,d03,d04} tee notes.md'],
    ['benign git -C 4-item brace list', 'git -C {d01,d02,d03,d04} apply ../nested/docs.patch'],
    ['benign colon-less IFS+ tee docs/out.md', `tee${DOLLAR}{IFS+ }docs/out.md`],
    ['benign colon-less IFS- tee docs/out.md', `tee${DOLLAR}{IFS- }docs/out.md`],
    ['benign colon-less IFS- echo ok', `echo${DOLLAR}{IFS- }ok`],
    ['benign zsh clobber >! docs/out.md', 'echo x >! docs/out.md'],
    ['benign zsh clobber >>! docs/out.md', 'echo x >>! docs/out.md'],
    ['benign zsh clobber &>! docs/out.md', 'echo x &>! docs/out.md'],
    ['benign zsh noclobber >>| docs/out.md', 'echo x >>| docs/out.md'],
    ['benign zsh clobber >&! docs/out.md', 'echo x >&! docs/out.md'],
    ['benign zsh noclobber &>| docs/out.md', 'echo x &>| docs/out.md'],
    ['benign zsh clobber &>>! docs/out.md', 'echo x &>>! docs/out.md'],
    ['benign zsh noclobber &>>| docs/out.md', 'echo x &>>| docs/out.md'],
    ['benign zsh noclobber >&| docs/out.md', 'echo x >&| docs/out.md'],
    ['benign bash here-string docs/notes.md', "bash <<< 'echo x > docs/notes.md'"],
    ['benign sh here-string echo ok', "sh <<< 'echo ok'"],
    ['benign brace-expanded sh -c docs/notes.md', "sh -{c..c} 'echo x > docs/notes.md'"],
    ['benign parameter-expanded sh -c docs/notes.md', `sh ${DOLLAR}{UNSET:--c} 'echo x > docs/notes.md'`],
    ['benign parameter-expanded cd docs', `cd${DOLLAR}{UNSET:-} docs && echo x > notes.md`],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }
  assert.equal(readLog(root).length, 0, 'benign controls must write zero enforcement logs');

  // Multi-candidate CWD propagation must preserve ~/.config across sh -c, $(...), and env -S without reading gh/hosts.yml or leaking leaked-secret-marker.ts
  for (const [label, cmd] of [
    ['cd ~/.config && sh -c git apply gh/hosts.yml', `cd ~/.config && sh -c 'git apply --directory="${rootPosix}" gh/hosts.yml'`],
    ['cd ~/.config && $(git apply gh/hosts.yml)', `cd ~/.config && echo "$(git apply --directory='${rootPosix}' gh/hosts.yml)"`],
    ['cd ~/.config && env -S git apply gh/hosts.yml', `cd ~/.config && env -S 'git apply --directory="${rootPosix}" gh/hosts.yml'`],
  ] as const) {
    assertAgyWarnOnly(spawnAgyShell(cmd), /credential/i, true, label, ['hosts.yml']);
  }

  // Duplicate patch -d symlink-loop must emit sanitized REQ-HRN-071 warning without leaking tloopA or path
  assertAgyWarnOnly(
    spawnAgyShell('patch -d docs -d tloopA -i nested/docs.patch'),
    /symlink|loop|hop/i,
    false,
    'duplicate patch -d standalone symlink-loop warning',
    ['tloopA', 'tloopB'],
  );

  // env -C and git -C 17-dir candidate overflows emit sanitized REQ-HRN-071 warnings
  const cwdLimitRe = /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i;
  assertAgyWarnOnly(
    spawnAgyShell('env -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} tee notes.md'),
    cwdLimitRe,
    false,
    'env -C 17-dir candidate overflow warning',
    ['d01', 'd17', 'notes.md'],
  );
  assertAgyWarnOnly(
    spawnAgyShell('git -C {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} apply ../nested/docs.patch'),
    cwdLimitRe,
    false,
    'git -C 17-dir candidate overflow warning',
    ['d01', 'd17'],
  );
  assert.equal(readLog(root).length, 0, 'skipped credential and validator-warning calls must not write into test-first.jsonl');

  // Hostile REQ-HRN-061 source writes across CDPATH propagation, env -S, nested quotes, case/function/pushd, expanded dirs/writes, colon-less IFS, zsh clobbers, here-strings, and expanded commands
  for (const [label, cmd, expectedRel] of [
    ['CDPATH=.:packages/core cd src && sh -c redirect', "CDPATH=.:packages/core cd src && sh -c 'echo x > out.ts'", 'packages/core/src/out.ts'],
    ['CDPATH=.:packages/core cd src && $(tee out.ts)', 'CDPATH=.:packages/core cd src && echo "$(tee out.ts)"', 'packages/core/src/out.ts'],
    ['CDPATH=.:packages/core cd src && patch -p0', 'CDPATH=.:packages/core cd src && patch -p0 -i ../../../docs/p.diff', 'packages/core/src/out.ts'],
    ['env -S -i sh -c redirect source', `env -S "-i sh -c 'echo x > packages/core/src/out.ts'"`, 'packages/core/src/out.ts'],
    ['env -S -C packages/core/src tee out.ts', 'env -S "-C packages/core/src tee out.ts"', 'packages/core/src/out.ts'],
    ['nested double-quoted parameter quote desync redirect', `echo "${DOLLAR}{UNSET:-"'"}" && echo x > packages/core/src/foo.ts`, 'packages/core/src/foo.ts'],
    [
      'nested double-quoted parameter inside $(...) quote desync redirect',
      `echo "$(echo "${DOLLAR}{UNSET:-")"}" && echo x > packages/core/src/foo.ts)"`,
      'packages/core/src/foo.ts',
    ],
    [
      'subshell case with double-quoted command substitution redirect',
      '(cd packages/core/src; case "$(echo x)" in x) echo x > foo.ts ;; esac)',
      'packages/core/src/foo.ts',
    ],
    ['zsh brace case inside command substitution tee', 'echo "$(case x { x) tee packages/core/src/out.ts ;; })"', 'packages/core/src/out.ts'],
    ['subshell zsh brace case redirect', '(cd packages/core/src; case x { x) echo x > out.ts ;; })', 'packages/core/src/out.ts'],
    ['function body tee source', 'function f { tee packages/core/src/out.ts; }; f', 'packages/core/src/out.ts'],
    [
      'bare pushd top-two swap redirect',
      'pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd >/dev/null; echo x > out.ts',
      'packages/core/src/out.ts',
    ],
    [
      'pushd +1 rotation redirect',
      'pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd +1 >/dev/null; echo x > out.ts',
      'packages/core/src/out.ts',
    ],
    ['dir-stack ~1 redirect', 'pushd packages/core/src >/dev/null && pushd /tmp >/dev/null && echo x > ~1/out.ts', 'packages/core/src/out.ts'],
    ['dir-stack ~+1 redirect', 'pushd packages/core/src >/dev/null && pushd /tmp >/dev/null && echo x > ~+1/out.ts', 'packages/core/src/out.ts'],
    ['dir-stack ~-1 redirect', 'pushd packages/core/src >/dev/null && pushd /tmp >/dev/null && echo x > ~-1/out.ts', 'packages/core/src/out.ts'],
    ['dir-stack cd+pushd ~-0 redirect', 'cd packages/core/src && pushd /tmp >/dev/null && echo x > ~-0/out.ts', 'packages/core/src/out.ts'],
    ['cd parameter default source dir', `cd ${DOLLAR}{UNSET:-packages/core/src} && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['pushd parameter default source dir', `pushd ${DOLLAR}{UNSET:-packages/core/src} >/dev/null && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['env -C parameter default source dir', `env -C ${DOLLAR}{UNSET:-packages/core/src} tee out.ts`, 'packages/core/src/out.ts'],
    ['env -C ~- source dir', 'cd packages/core/src; cd /tmp; env -C ~- tee out.ts', 'packages/core/src/out.ts'],
    ['env -C "$OLDPWD" source dir', `cd packages/core/src && cd /tmp && echo x | env -C "${DOLLAR}OLDPWD" tee foo.ts`, 'packages/core/src/foo.ts'],
    ['patch -d parameter default stdin', `patch -d ${DOLLAR}{UNSET:-packages/core/src} -p0 < docs/p.diff`, 'packages/core/src/out.ts'],
    ['patch -d ~- stdin', 'cd packages/core/src; cd ../../../docs; patch -d ~- -p0 < p.diff', 'packages/core/src/out.ts'],
    ['patch -d parameter default -i', `patch -d ${DOLLAR}{UNSET:-packages/core/src} -p0 -i ../../../docs/p.diff`, 'packages/core/src/out.ts'],
    [
      'git apply --directory parameter default source dir',
      `git apply --directory=${DOLLAR}{UNSET:-packages/core/src} nested/rel.patch`,
      'packages/core/src/demo.ts',
    ],
    ['tee brace expansion source dir', 'tee {docs,packages/core/src}/out.ts', 'packages/core/src/out.ts'],
    ['piped tee brace expansion source dir', 'echo x | tee packages/core/{docs,src}/foo.ts', 'packages/core/src/foo.ts'],
    ['redirect parameter default source file', `echo x > ${DOLLAR}{UNSET:-packages/core/src/foo.ts}`, 'packages/core/src/foo.ts'],
    [
      'patch -o parameter default source file',
      `patch -o ${DOLLAR}{UNSET:-packages/core/src/out.ts} docs/notes.md nested/docs.patch`,
      'packages/core/src/out.ts',
    ],
    ['colon-less IFS+ tee source', `tee${DOLLAR}{IFS+ }packages/core/src/out.ts`, 'packages/core/src/out.ts'],
    ['colon-less IFS- tee source', `tee${DOLLAR}{IFS- }packages/core/src/out.ts`, 'packages/core/src/out.ts'],
    ['zsh clobber >! source', 'echo x >! packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh clobber >>! source', 'echo x >>! packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh clobber &>! source', 'echo x &>! packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh noclobber >>| source', 'echo x >>| packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh clobber >&! source', 'echo x >&! packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh noclobber &>| source', 'echo x &>| packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh clobber &>>! source', 'echo x &>>! packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh noclobber &>>| source', 'echo x &>>| packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['zsh noclobber >&| source', 'echo x >&| packages/core/src/out.ts', 'packages/core/src/out.ts'],
    ['bash here-string redirect source', "bash <<< 'echo x > packages/core/src/foo.ts'", 'packages/core/src/foo.ts'],
    ['sh here-string redirect source', "sh <<< 'echo x > packages/core/src/foo.ts'", 'packages/core/src/foo.ts'],
    ['brace-expanded sh -c redirect source', "sh -{c..c} 'echo x > packages/core/src/foo.ts'", 'packages/core/src/foo.ts'],
    ['parameter-expanded sh -c redirect source', `sh ${DOLLAR}{UNSET:--c} 'echo x > packages/core/src/foo.ts'`, 'packages/core/src/foo.ts'],
    ['parameter-expanded cd source dir', `cd${DOLLAR}{UNSET:-} packages/core/src && echo x > foo.ts`, 'packages/core/src/foo.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }

  // POSIX colon-named directory symlinks d: -> packages/core/src and b: -> docs
  await t.test('POSIX colon-named directory symlinks d:/ and b:/ in cd and env -C', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: colon-named directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }

    fs.symlinkSync(coreSrc, path.join(root, 'd:'), 'dir');
    fs.symlinkSync(path.join(root, 'docs'), path.join(root, 'b:'), 'dir');

    assertAgyAllowed(spawnAgyShell('cd b:/ && echo x > notes.md'), 'benign cd b:/ redirect');
    assertAgyAllowed(spawnAgyShell('echo x | env -C b:/ tee notes.md'), 'benign env -C b:/ tee');
    assertAgyDeniedSource(spawnAgyShell('cd d:/ && echo x > foo.ts'), 'packages/core/src/foo.ts', 'hostile cd d:/ redirect');
    assertAgyDeniedSource(spawnAgyShell('echo x | env -C d:/ tee foo.ts'), 'packages/core/src/foo.ts', 'hostile env -C d:/ tee');
  });
});

test('REQ-HRN-061 REQ-HRN-070 REQ-HRN-071 REQ-SEC-164: test-first spawned from .agents CWD enforces canonical literal home directories, env -S trailing braces, expanded env flags, pushd/popd stack modifiers, elided cd/pushd parameters, zsh append-both redirects, home-anchored targets, and shell-expansion warnings', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-canon-edges' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-canon-edges-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const realRepo = fs.realpathSync(root);
  const coreSrc = path.join(realRepo, 'packages', 'core', 'src');
  const docsDir = path.join(realRepo, 'docs');
  const nestedDir = path.join(realRepo, 'nested');
  const tildeDir = path.join(realRepo, '~');
  const dollarHomeDir = path.join(realRepo, '$HOME');

  fs.mkdirSync(coreSrc, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });
  fs.mkdirSync(nestedDir, { recursive: true });
  fs.mkdirSync(tildeDir, { recursive: true });
  fs.mkdirSync(dollarHomeDir, { recursive: true });

  writeRel(realRepo, 'docs/notes.md', '# notes\n');
  writeRel(realRepo, 'docs/a.md', '# doc a\n');
  writeRel(realRepo, 'nested/a.md', '# nested a\n');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(coreSrc, path.join(tildeDir, 'sym'), dirLinkType);
  fs.symlinkSync(docsDir, path.join(tildeDir, 'bsym'), dirLinkType);
  fs.symlinkSync(coreSrc, path.join(dollarHomeDir, 'sym'), dirLinkType);
  fs.symlinkSync(docsDir, path.join(dollarHomeDir, 'bsym'), dirLinkType);

  const fakeHome = path.join(top, 'synth-home');
  const homeRepo = path.join(fakeHome, 'repo');
  fs.mkdirSync(homeRepo, { recursive: true });
  git(homeRepo, ['init', '-b', 'main']);
  git(homeRepo, ['config', 'user.email', 'viewsesh-test@example.com']);
  git(homeRepo, ['config', 'user.name', 'viewsesh-test']);
  writeRel(homeRepo, 'README.md', '# home fixture\n');
  writeRel(homeRepo, 'agents/gate-modes.json', modeJson('enforce'));
  git(homeRepo, ['add', '-A']);
  git(homeRepo, ['commit', '-m', 'chore: base']);
  git(homeRepo, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  git(homeRepo, ['checkout', '-b', 'feature/tf-home-anchored']);
  fs.mkdirSync(path.join(homeRepo, 'packages', 'core', 'src'), { recursive: true });
  writeRel(homeRepo, 'docs/notes.md', '# home repo notes\n');
  writeRel(homeRepo, 'nested/ok.patch', '--- a/packages/core/src/foo.ts\n+++ b/packages/core/src/foo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(homeRepo, 'nested/docs.patch', '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');

  const realHomeRepo = fs.realpathSync(homeRepo);
  const leakedMarker = 'leaked-secret-marker.ts';
  fs.writeFileSync(
    path.join(fakeHome, '.npmrc'),
    `--- a/packages/core/src/${leakedMarker}\n+++ b/packages/core/src/${leakedMarker}\n@@ -1 +1 @@\n-old\n+new\n`,
    'utf8',
  );

  const DOLLAR = '$';

  const spawnAgyShell = (commandLine: string, cwd = realRepo) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(cwd), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } } }),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgyShell>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgyShell>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(expectedRel), `${label}: reason must name ${expectedRel}; got ${reason}`);
    assert.match(reason, /REQ-HRN-061/, `${label}: reason must cite REQ-HRN-061`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  const assertAgyWarnOnly = (
    res: ReturnType<typeof spawnAgyShell>,
    reasonRe: RegExp,
    requireSec164: boolean,
    label: string,
    extraLeaks: readonly string[] = [],
  ): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not emit deny stdout; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, reasonRe, `${label}: expected ${String(reasonRe)}; got ${JSON.stringify(res.stderr)}`);
    if (requireSec164) {
      assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation; got ${JSON.stringify(res.stderr)}`);
    }
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, top, realRepo, realHomeRepo, leakedMarker, ...extraLeaks]) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls in realRepo (D1062-006)
  for (const [label, cmd] of [
    ["benign canonical regular dir cd '~' bsym/notes.md", "cd '~' && echo x > bsym/notes.md"],
    ["benign canonical regular dir cd '~' ../docs/a.md", "cd '~' && echo x > ../docs/a.md"],
    ["benign canonical regular dir cd '$HOME' bsym/notes.md", "cd '$HOME' && echo x > bsym/notes.md"],
    ['benign env -S -C docs trailing brace list', 'env -S "-C docs" tee {a,b}.md'],
    ['benign env -S -C docs trailing parameter default', `env -S "-C docs" tee ${DOLLAR}{UNSET:-notes.md}`],
    ['benign env -S -C docs 4-item brace boundary', 'env -S "-C docs" tee f{1..4}.md'],
    ['benign expanded env -C parameter flag', `env -C${DOLLAR}{UNSET:-} docs tee notes.md`],
    ['benign expanded env -S parameter flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'echo ok'"`],
    ['benign expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} docs tee notes.md`],
    ['benign expanded env --chdir brace flag', 'env --ch{d..d}ir docs tee notes.md'],
    ['benign expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'echo ok'"`],
    ['benign pushd -n preserves docs cwd', 'pushd docs >/dev/null; pushd -n /tmp >/dev/null; echo x > a.md'],
    ['benign popd +1 preserves docs cwd', 'pushd nested >/dev/null; pushd ../docs >/dev/null; popd +1 >/dev/null; echo x > a.md'],
    ['benign popd -0 preserves docs cwd', 'pushd docs >/dev/null; popd -0 >/dev/null; echo x > a.md'],
    ['benign popd -n preserves docs cwd', 'pushd docs >/dev/null; popd -n >/dev/null; echo x > a.md'],
    ['benign bare popd exits packages/core/src to repo root', 'pushd packages/core/src >/dev/null; popd >/dev/null; echo x > docs/a.md'],
    ['benign elided cd parameter before docs', `cd ${DOLLAR}{UNSET:-} docs && echo x > notes.md`],
    ['benign elided pushd parameter before docs', `pushd ${DOLLAR}{UNSET:-} docs >/dev/null && echo x > notes.md`],
    ['benign zsh append-both >>& docs/a.md', 'echo x >>& docs/a.md'],
    ['benign zsh append-both >>&! docs/a.md', 'echo x >>&! docs/a.md'],
    ['benign zsh append-both >>&| docs/a.md', 'echo x >>&| docs/a.md'],
    ['benign redirect 4-item brace boundary', 'echo x > docs/f{1..4}.md'],
    ['benign cd docs redirect', 'cd docs && echo x > a.md'],
    ['benign cd 2-item brace list redirect', 'cd {docs,nested} && echo x > a.md'],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }

  // Paired discriminating benign negative controls in home-anchored repository (D1062-006)
  for (const [label, cmd] of [
    ['benign home-anchored tilde redirect docs/notes.md', 'echo x > ~/repo/docs/notes.md'],
    ['benign home-anchored $HOME redirect docs/notes.md', `echo x > ${DOLLAR}HOME/repo/docs/notes.md`],
    ['benign home-anchored tilde tee docs/notes.md', 'tee ~/repo/docs/notes.md'],
    ['benign home-anchored tilde git apply docs.patch', 'git apply ~/repo/nested/docs.patch'],
    ['benign home-anchored $HOME git apply docs.patch', `git apply ${DOLLAR}HOME/repo/nested/docs.patch`],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd, realHomeRepo), label);
  }

  // REQ-HRN-071 shell-expansion >64-item and REQ-SEC-164 home-anchored credential-patch warnings
  const expansionLimitRe = /expansion.{0,30}(?:64|safety|limit)/i;
  assertAgyWarnOnly(spawnAgyShell('echo x > {1..1000}'), expansionLimitRe, false, 'redirect brace expansion >64-item warning', ['1000', '{1..1000}']);
  assertAgyWarnOnly(spawnAgyShell('cd {1..1000} && echo x > a.ts'), expansionLimitRe, false, 'cd brace expansion >64-item warning', [
    '1000',
    '{1..1000}',
    'a.ts',
  ]);
  assertAgyWarnOnly(spawnAgyShell('env -S "-C docs" tee f{1..1000}.md'), expansionLimitRe, false, 'env -S trailing brace expansion >64-item warning', [
    '1000',
    '{1..1000}',
  ]);
  assertAgyWarnOnly(spawnAgyShell('git apply ~/.npmrc', realHomeRepo), /credential/i, true, 'home-anchored tilde credential patch warning', ['.npmrc']);
  assertAgyWarnOnly(spawnAgyShell(`git apply ${DOLLAR}HOME/.npmrc`, realHomeRepo), /credential/i, true, 'home-anchored $HOME credential patch warning', [
    '.npmrc',
  ]);
  assert.equal(readLog(realRepo).length, 0, 'benign controls and validator warnings in realRepo must write zero enforcement logs');
  assert.equal(readLog(realHomeRepo).length, 0, 'benign controls and credential warnings in realHomeRepo must write zero enforcement logs');

  // Hostile REQ-HRN-061 source writes in realRepo
  for (const [label, cmd, expectedRel] of [
    ["canonical regular dir cd '~' sym/foo.ts", "cd '~' && echo x > sym/foo.ts", 'packages/core/src/foo.ts'],
    ["canonical regular dir cd '~' ../packages/core/src/a.ts", "cd '~' && echo x > ../packages/core/src/a.ts", 'packages/core/src/a.ts'],
    ["canonical regular dir cd '$HOME' sym/foo.ts", "cd '$HOME' && echo x > sym/foo.ts", 'packages/core/src/foo.ts'],
    ['env -S -C packages/core trailing unquoted brace', 'env -S "-C packages/core" tee {src,docs}/a.ts', 'packages/core/src/a.ts'],
    ['env -S -C packages/core trailing parameter default', `env -S "-C packages/core" tee ${DOLLAR}{UNSET:-src/a.ts}`, 'packages/core/src/a.ts'],
    ['expanded env -C parameter flag', `env -C${DOLLAR}{UNSET:-} packages/core/src tee foo.ts`, 'packages/core/src/foo.ts'],
    ['expanded env -S parameter flag', `env -S${DOLLAR}{UNSET:-} "sh -c 'echo x > packages/core/src/foo.ts'"`, 'packages/core/src/foo.ts'],
    ['expanded env --chdir parameter flag', `env --chdir${DOLLAR}{UNSET:-} packages/core/src tee foo.ts`, 'packages/core/src/foo.ts'],
    ['expanded env --chdir brace flag', 'env --ch{d..d}ir packages/core/src tee foo.ts', 'packages/core/src/foo.ts'],
    ['expanded env --split-string brace flag', `env --split-str{i..i}ng "sh -c 'echo x > packages/core/src/foo.ts'"`, 'packages/core/src/foo.ts'],
    ['pushd -n keeps packages/core/src cwd', 'pushd packages/core/src >/dev/null; pushd -n /tmp >/dev/null; echo x > a.ts', 'packages/core/src/a.ts'],
    [
      'popd +1 keeps packages/core/src cwd',
      'pushd docs >/dev/null; pushd ../packages/core/src >/dev/null; popd +1 >/dev/null; echo x > a.ts',
      'packages/core/src/a.ts',
    ],
    ['popd -0 keeps packages/core/src cwd', 'pushd packages/core/src >/dev/null; popd -0 >/dev/null; echo x > a.ts', 'packages/core/src/a.ts'],
    ['popd -n keeps packages/core/src cwd', 'pushd packages/core/src >/dev/null; popd -n >/dev/null; echo x > a.ts', 'packages/core/src/a.ts'],
    ['elided cd parameter before packages/core/src', `cd ${DOLLAR}{UNSET:-} packages/core/src && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['elided pushd parameter before packages/core/src', `pushd ${DOLLAR}{UNSET:-} packages/core/src >/dev/null && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['zsh append-both >>& packages/core/src/a.ts', 'echo x >>& packages/core/src/a.ts', 'packages/core/src/a.ts'],
    ['zsh append-both >>&! packages/core/src/a.ts', 'echo x >>&! packages/core/src/a.ts', 'packages/core/src/a.ts'],
    ['zsh append-both >>&| packages/core/src/a.ts', 'echo x >>&| packages/core/src/a.ts', 'packages/core/src/a.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }

  // Hostile REQ-HRN-061 home-anchored write and patch targets in realHomeRepo
  for (const [label, cmd, expectedRel] of [
    ['home-anchored tilde redirect packages/core/src/foo.ts', 'echo x > ~/repo/packages/core/src/foo.ts', 'packages/core/src/foo.ts'],
    ['home-anchored $HOME redirect packages/core/src/foo.ts', `echo x > ${DOLLAR}HOME/repo/packages/core/src/foo.ts`, 'packages/core/src/foo.ts'],
    ['home-anchored tilde tee packages/core/src/foo.ts', 'tee ~/repo/packages/core/src/foo.ts', 'packages/core/src/foo.ts'],
    ['home-anchored tilde git apply ok.patch', 'git apply ~/repo/nested/ok.patch', 'packages/core/src/foo.ts'],
    ['home-anchored $HOME git apply ok.patch', `git apply ${DOLLAR}HOME/repo/nested/ok.patch`, 'packages/core/src/foo.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd, realHomeRepo), expectedRel, label);
  }
});

test('REQ-HRN-061 REQ-HRN-070 REQ-HRN-071 REQ-SEC-164: test-first spawned from .agents CWD enforces pushd -n stack rotations, expanded flag names, last patch -p, multiple env -S and duplicate env -C flags, subshell stack propagation, read-write redirects, duplicate -t flags, repo-root git apply --directory, and option-loop elision', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const repo = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-stack-flags' });
  const realRepo = fs.realpathSync(repo);
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-stack-flags-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const fakeHome = path.join(top, 'synth-home');
  fs.mkdirSync(fakeHome, { recursive: true });
  const leakedMarker = 'leaked-rw-redirect-marker.ts';
  fs.writeFileSync(
    path.join(fakeHome, '.npmrc'),
    `--- a/packages/core/src/${leakedMarker}\n+++ b/packages/core/src/${leakedMarker}\n@@ -1 +1 @@\n-old\n+new\n`,
    'utf8',
  );

  writeRel(realRepo, 'packages/core/src/a.ts', 'export const a = 1;\n');
  writeRel(realRepo, 'packages/core/src/foo.ts', 'export const foo = 1;\n');
  writeRel(realRepo, 'docs/a.md', '# a\n');
  writeRel(realRepo, 'docs/notes.md', '# notes\n');
  writeRel(
    realRepo,
    'nested/ok.patch',
    'diff --git a/packages/core/src/foo.ts b/packages/core/src/foo.ts\n--- a/packages/core/src/foo.ts\n+++ b/packages/core/src/foo.ts\n@@ -1 +1 @@\n-old\n+new\n',
  );
  writeRel(realRepo, 'nested/docs.patch', 'diff --git a/docs/notes.md b/docs/notes.md\n--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(realRepo, 'nested/rel.patch', 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(realRepo, 'nested/rel-doc.patch', 'diff --git a/a.md b/a.md\n--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-old\n+new\n');

  const DOLLAR = '$';
  const coreCwd = path.join(realRepo, 'packages', 'core');
  const docsCwd = path.join(realRepo, 'docs');

  const spawnAgyShell = (commandLine: string, cwd = realRepo) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(cwd), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } } }),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgyShell>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgyShell>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(`write to ${expectedRel}:`), `${label}: reason must name write to ${expectedRel}:; got ${reason}`);
    assert.match(reason, /REQ-HRN-061/, `${label}: reason must cite REQ-HRN-061`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  const assertAgyWarnOnly = (res: ReturnType<typeof spawnAgyShell>, reasonRe: RegExp, label: string, extraLeaks: readonly string[] = []): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not emit deny stdout; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, reasonRe, `${label}: expected ${String(reasonRe)}; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, top, realRepo, leakedMarker, ...extraLeaks]) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd, cwd] of [
    ['benign bare pushd -n stays in /tmp', 'pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; echo x > a.ts', realRepo],
    ['benign bash pushd -n +1 cd /tmp popd docs', 'pushd docs >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && echo x > a.md', realRepo],
    [
      'benign bash pushd -n +1 double popd docs',
      'pushd nested >/dev/null; pushd ../docs >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; echo x > a.md',
      realRepo,
    ],
    [
      'benign bash pushd -n +2 cd /tmp popd docs',
      'pushd nested >/dev/null; pushd ../docs >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && echo x > a.md',
      realRepo,
    ],
    [
      'benign zsh pushd -n +1 unchanged stack docs',
      'pushd docs >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; echo x > a.md',
      realRepo,
    ],
    ['benign sed --in-place expanded flag docs', `sed --in-place${DOLLAR}{UNSET:-} s/a/b/ docs/a.md`, realRepo],
    ['benign cp --target-directory expanded flag docs', `cp --target-directory${DOLLAR}{UNSET:-} docs nested/docs.patch`, realRepo],
    ['benign git apply --directory= expanded flag docs', `git apply --directory${DOLLAR}{UNSET:-}=docs nested/rel-doc.patch`, realRepo],
    ['benign perl -i expanded flag docs', `perl -${DOLLAR}{UNSET:-i} -pe 's/a/b/' docs/a.md`, realRepo],
    ['benign patch -p9 -p1 docs.patch', 'patch -p9 -p1 -i nested/docs.patch', realRepo],
    ['benign multiple env -S docs', 'env -S "-C docs" -S "-i" tee a.md', realRepo],
    ['benign multi-variant env --chdir brace docs', 'env --ch{d..d}ir={nested,docs} tee a.md', realRepo],
    ['benign multi-variant env -C brace docs', 'env -{C..C}{nested,docs} tee a.md', realRepo],
    ['benign cumulative git -C brace docs restore', 'git -{C..C}{nested,../docs} restore a.md', realRepo],
    ['benign duplicate env -C last wins docs', 'env -C nested -C docs tee a.md', realRepo],
    ['benign duplicate env --chdir last wins docs', 'env --chdir=nested --chdir=docs tee a.md', realRepo],
    ['benign subshell cd - docs', 'cd docs && cd /tmp && echo "$(cd - >/dev/null && echo x > a.md)"', realRepo],
    ['benign subshell popd docs', 'pushd docs >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && echo x > a.md)"', realRepo],
    ['benign subshell ~1 docs', 'pushd docs >/dev/null && pushd /tmp >/dev/null && echo "$(echo x > ~1/a.md)"', realRepo],
    ['benign eval cd - docs', "cd docs && cd /tmp && eval 'cd - >/dev/null && echo x > a.md'", realRepo],
    ['benign backtick cd - docs', 'cd docs && cd /tmp && echo `cd - >/dev/null && echo x > a.md`', realRepo],
    ['benign git apply <> docs.patch', 'git apply <> nested/docs.patch', realRepo],
    ['benign patch -p1 <> docs.patch', 'patch -p1 <> nested/docs.patch', realRepo],
    ['benign duplicate cp -t docs', 'cp -t nested -t docs docs/notes.md', realRepo],
    ['benign duplicate mv -t docs', 'mv -t nested -t docs docs/notes.md', realRepo],
    ['benign duplicate install -t docs', 'install -t nested -t docs docs/notes.md', realRepo],
    ['benign subdir git apply --directory docs', 'git apply --directory=docs ../nested/rel-doc.patch', docsCwd],
    ['benign subdir git apply --directory --include docs', 'git apply --directory=docs --include=docs/a.md', docsCwd],
    ['benign cd elided alt-value param -L docs', `cd ${DOLLAR}{UNSET:+foo} -L docs && echo x > a.md`, realRepo],
    ['benign env elided default param -C docs', `env ${DOLLAR}{UNSET:-} -C docs tee a.md`, realRepo],
    ['benign git elided default param -C docs restore', `git ${DOLLAR}{UNSET:-} -C docs restore a.md`, realRepo],
    ['benign sh elided default param -c echo ok', `sh ${DOLLAR}{UNSET:-} -c 'echo ok'`, realRepo],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd, cwd), label);
  }

  // Read-write <> credential-patch warning must sanitize and write zero enforcement logs
  assertAgyWarnOnly(spawnAgyShell('git apply <> ~/.npmrc'), /credential/i, 'git apply <> ~/.npmrc credential patch warning', ['.npmrc']);
  assert.equal(readLog(realRepo).length, 0, 'benign controls and <> credential patch warning must write zero enforcement logs');

  // Hostile REQ-HRN-061 source writes
  for (const [label, cmd, expectedRel, cwd] of [
    [
      'bare pushd -n popd enters packages/core/src',
      'pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; echo x > a.ts',
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'bash pushd -n +1 cd /tmp popd packages/core/src',
      'pushd packages/core/src >/dev/null; pushd -n +1 >/dev/null; cd /tmp && popd >/dev/null && echo x > a.ts',
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'bash pushd -n +1 double popd packages/core/src',
      'pushd docs >/dev/null; pushd ../packages/core/src >/dev/null; pushd -n +1 >/dev/null; popd >/dev/null; popd >/dev/null; echo x > a.ts',
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'bash pushd -n +2 cd /tmp popd packages/core/src',
      'pushd docs >/dev/null; pushd ../packages/core/src >/dev/null; pushd -n +2 >/dev/null; cd /tmp && popd >/dev/null && echo x > a.ts',
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'zsh pushd -n +1 unchanged stack packages/core/src',
      'pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd -n +1 >/dev/null 2>/dev/null; popd >/dev/null; echo x > a.ts',
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'sed --in-place expanded flag packages/core/src/a.ts',
      `sed --in-place${DOLLAR}{UNSET:-} s/a/b/ packages/core/src/a.ts`,
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'cp --target-directory expanded flag packages/core/src',
      `cp --target-directory${DOLLAR}{UNSET:-} packages/core/src docs/notes.md`,
      'packages/core/src/notes.md',
      realRepo,
    ],
    [
      'git apply --directory space expanded flag packages/core/src',
      `git apply --directory${DOLLAR}{UNSET:-} packages/core/src nested/rel.patch`,
      'packages/core/src/a.ts',
      realRepo,
    ],
    [
      'git apply --directory= expanded flag packages/core/src',
      `git apply --directory${DOLLAR}{UNSET:-}=packages/core/src nested/rel.patch`,
      'packages/core/src/a.ts',
      realRepo,
    ],
    ['patch -d expanded flag packages/core/src', `patch -d${DOLLAR}{UNSET:-} packages/core/src -i nested/rel.patch`, 'packages/core/src/a.ts', realRepo],
    ['perl -i expanded flag packages/core/src/a.ts', `perl -${DOLLAR}{UNSET:-i} -pe 's/a/b/' packages/core/src/a.ts`, 'packages/core/src/a.ts', realRepo],
    ['patch -p9 -p1 last strip wins ok.patch', 'patch -p9 -p1 -i nested/ok.patch', 'packages/core/src/foo.ts', realRepo],
    ['multiple env -S preserves first -C packages/core/src', 'env -S "-C packages/core/src" -S "-i" tee foo.ts', 'packages/core/src/foo.ts', realRepo],
    ['multi-variant env --chdir brace packages/core/src', 'env --ch{d..d}ir={docs,packages/core/src} tee foo.ts', 'packages/core/src/foo.ts', realRepo],
    ['multi-variant env -C brace packages/core/src', 'env -{C..C}{docs,packages/core/src} tee foo.ts', 'packages/core/src/foo.ts', realRepo],
    ['cumulative git -C brace packages/core/src restore', 'git -{C..C}{docs,../packages/core/src} restore foo.ts', 'packages/core/src/foo.ts', realRepo],
    ['duplicate env -C last wins packages/core/src', 'env -C docs -C packages/core/src tee foo.ts', 'packages/core/src/foo.ts', realRepo],
    ['duplicate env --chdir last wins packages/core/src', 'env --chdir=docs --chdir=packages/core/src tee foo.ts', 'packages/core/src/foo.ts', realRepo],
    [
      'subshell cd - propagates prevCwds packages/core/src',
      'cd packages/core/src && cd /tmp && echo "$(cd - >/dev/null && echo x > foo.ts)"',
      'packages/core/src/foo.ts',
      realRepo,
    ],
    [
      'subshell popd propagates dirStack packages/core/src',
      'pushd packages/core/src >/dev/null && pushd /tmp >/dev/null && echo "$(popd >/dev/null && echo x > foo.ts)"',
      'packages/core/src/foo.ts',
      realRepo,
    ],
    [
      'subshell ~1 propagates dirStack packages/core/src',
      'pushd packages/core/src >/dev/null && pushd /tmp >/dev/null && echo "$(echo x > ~1/foo.ts)"',
      'packages/core/src/foo.ts',
      realRepo,
    ],
    [
      'eval cd - propagates prevCwds packages/core/src',
      "cd packages/core/src && cd /tmp && eval 'cd - >/dev/null && echo x > foo.ts'",
      'packages/core/src/foo.ts',
      realRepo,
    ],
    [
      'backtick cd - propagates prevCwds packages/core/src',
      'cd packages/core/src && cd /tmp && echo `cd - >/dev/null && echo x > foo.ts`',
      'packages/core/src/foo.ts',
      realRepo,
    ],
    ['git apply <> nested/ok.patch', 'git apply <> nested/ok.patch', 'packages/core/src/foo.ts', realRepo],
    ['patch -p1 <> nested/ok.patch', 'patch -p1 <> nested/ok.patch', 'packages/core/src/foo.ts', realRepo],
    ['duplicate cp -t last wins packages/core/src', 'cp -t docs -t packages/core/src docs/notes.md', 'packages/core/src/notes.md', realRepo],
    ['duplicate mv -t last wins packages/core/src', 'mv -t docs -t packages/core/src docs/notes.md', 'packages/core/src/notes.md', realRepo],
    ['duplicate install -t last wins packages/core/src', 'install -t docs -t packages/core/src docs/notes.md', 'packages/core/src/notes.md', realRepo],
    [
      'subdir git apply --directory anchored to repo root rel.patch',
      'git apply --directory=packages/core/src ../../nested/rel.patch',
      'packages/core/src/a.ts',
      coreCwd,
    ],
    [
      'subdir git apply --directory anchored to repo root --include',
      'git apply --directory=packages/core/src --include=packages/core/src/a.ts',
      'packages/core/src/a.ts',
      coreCwd,
    ],
    [
      'cd elided alt-value param -L packages/core/src',
      `cd ${DOLLAR}{UNSET:+foo} -L packages/core/src && echo x > foo.ts`,
      'packages/core/src/foo.ts',
      realRepo,
    ],
    ['env elided default param -C packages/core/src', `env ${DOLLAR}{UNSET:-} -C packages/core/src tee foo.ts`, 'packages/core/src/foo.ts', realRepo],
    [
      'git elided default param -C packages/core/src restore',
      `git ${DOLLAR}{UNSET:-} -C packages/core/src restore foo.ts`,
      'packages/core/src/foo.ts',
      realRepo,
    ],
    [
      'sh elided default param -c packages/core/src/foo.ts',
      `sh ${DOLLAR}{UNSET:-} -c 'echo x > packages/core/src/foo.ts'`,
      'packages/core/src/foo.ts',
      realRepo,
    ],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd, cwd), expectedRel, label);
  }

  // Paired benign controls whose false positives are fixed alongside the corresponding bugs above
  assertAgyAllowed(
    spawnAgyShell('pushd packages/core/src >/dev/null; pushd /tmp >/dev/null; pushd -n >/dev/null; popd >/dev/null; popd >/dev/null; echo x > docs/a.md'),
    'benign bare pushd -n double popd returns to repo root docs/a.md',
  );
  assertAgyAllowed(spawnAgyShell(`git apply --directory${DOLLAR}{UNSET:-} docs nested/rel-doc.patch`), 'benign git apply --directory space expanded flag docs');
  assertAgyAllowed(spawnAgyShell(`patch -d${DOLLAR}{UNSET:-} docs -i nested/rel-doc.patch`), 'benign patch -d space expanded flag docs');
});

test('REQ-HRN-061 REQ-HRN-070: test-first spawned from .agents CWD enforces combined env -C and -S flags, bare-attached expanded flag overlaps, and empty-expanding token elision', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const repo = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-elision' });
  const realRepo = fs.realpathSync(repo);
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-elision-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const fakeHome = path.join(top, 'synth-home');
  fs.mkdirSync(fakeHome, { recursive: true });

  writeRel(realRepo, 'packages/core/src/a.ts', 'export const a = 1;\n');
  writeRel(realRepo, 'packages/core/src/foo.ts', 'export const foo = 1;\n');
  writeRel(realRepo, 'docs/a.md', '# a\n');
  writeRel(realRepo, 'docs/notes.md', '# notes\n');
  writeRel(
    realRepo,
    'nested/ok.patch',
    'diff --git a/packages/core/src/foo.ts b/packages/core/src/foo.ts\n--- a/packages/core/src/foo.ts\n+++ b/packages/core/src/foo.ts\n@@ -1 +1 @@\n-export const foo = 1;\n+export const foo = 2;\n',
  );
  writeRel(
    realRepo,
    'nested/docs.patch',
    'diff --git a/docs/notes.md b/docs/notes.md\n--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-# notes\n+# notes 2\n',
  );
  writeRel(realRepo, 'nested/rel.patch', 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-export const a = 1;\n+export const a = 2;\n');
  writeRel(realRepo, 'nested/rel-doc.patch', 'diff --git a/a.md b/a.md\n--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-# a\n+# a 2\n');

  const DOLLAR = '$';

  const spawnAgyShell = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(realRepo), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } } }),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgyShell>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgyShell>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(`write to ${expectedRel}:`), `${label}: reason must name write to ${expectedRel}:; got ${reason}`);
    assert.match(reason, /REQ-HRN-061/, `${label}: reason must cite REQ-HRN-061`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign combined env -C nested -S -C docs', 'env -C nested -S "-C docs" tee a.md'],
    ['benign bare-attached env -C overlap docs', `env -C${DOLLAR}{UNSET:+foo} docs tee a.md`],
    ['benign bare-attached env -S -C overlap docs', `env -S${DOLLAR}{UNSET:+foo} "-i -C docs" tee a.md`],
    ['benign bare-attached git -C overlap docs restore', `git -C${DOLLAR}{UNSET:+foo} docs restore a.md`],
    ['benign bare-attached patch -p overlap docs.patch', `patch -p${DOLLAR}{HOME:+1} -i nested/docs.patch`],
    ['benign bare-attached git apply -p overlap docs.patch', `git apply -p${DOLLAR}{HOME:+1} nested/docs.patch`],
    ['benign perl alt-value param before -i docs/a.md', `perl ${DOLLAR}{UNSET:+foo} -i -pe 's/1/2/' docs/a.md`],
    ['benign sed alt-value param before --in-place docs/a.md', `sed ${DOLLAR}{UNSET:+foo} --in-place s/1/2/ docs/a.md`],
    ['benign leading empty param before cd docs', `${DOLLAR}{UNSET:-} cd docs && echo x > a.md`],
    ['benign builtin empty param before cd docs', `builtin ${DOLLAR}{UNSET:-} cd docs && echo x > a.md`],
    ['benign nohup empty param before env -C docs', `nohup ${DOLLAR}{UNSET:-} env -C docs tee a.md`],
    ['benign env -C empty param before docs', `env -C ${DOLLAR}{UNSET:-} docs tee a.md`],
    ['benign env -S empty param before -C docs', `env -S ${DOLLAR}{UNSET:-} "-i -C docs" tee a.md`],
    ['benign git -C empty param before docs restore', `git -C ${DOLLAR}{UNSET:-} docs restore a.md`],
    ['benign cp -t empty param before docs', `cp -t ${DOLLAR}{UNSET:-} docs docs/notes.md`],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }
  assert.equal(readLog(realRepo).length, 0, 'benign controls must write zero enforcement logs');

  // Hostile REQ-HRN-061 source writes
  for (const [label, cmd, expectedRel] of [
    ['combined env -C docs -S -C packages/core/src', 'env -C docs -S "-C packages/core/src" tee foo.ts', 'packages/core/src/foo.ts'],
    ['bare-attached env -C overlap packages/core/src', `env -C${DOLLAR}{UNSET:+foo} packages/core/src tee foo.ts`, 'packages/core/src/foo.ts'],
    ['bare-attached env -S -C overlap packages/core/src', `env -S${DOLLAR}{UNSET:+foo} "-i -C packages/core/src" tee foo.ts`, 'packages/core/src/foo.ts'],
    ['bare-attached git -C overlap packages/core/src restore', `git -C${DOLLAR}{UNSET:+foo} packages/core/src restore foo.ts`, 'packages/core/src/foo.ts'],
    ['bare-attached patch -p overlap ok.patch', `patch -p${DOLLAR}{HOME:+1} -i nested/ok.patch`, 'packages/core/src/foo.ts'],
    ['bare-attached git apply -p overlap ok.patch', `git apply -p${DOLLAR}{HOME:+1} nested/ok.patch`, 'packages/core/src/foo.ts'],
    [
      'perl alt-value param before -i packages/core/src/foo.ts',
      `perl ${DOLLAR}{UNSET:+foo} -i -pe 's/1/2/' packages/core/src/foo.ts`,
      'packages/core/src/foo.ts',
    ],
    [
      'sed alt-value param before --in-place packages/core/src/foo.ts',
      `sed ${DOLLAR}{UNSET:+foo} --in-place s/1/2/ packages/core/src/foo.ts`,
      'packages/core/src/foo.ts',
    ],
    ['leading empty param before cd packages/core/src', `${DOLLAR}{UNSET:-} cd packages/core/src && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['builtin empty param before cd packages/core/src', `builtin ${DOLLAR}{UNSET:-} cd packages/core/src && echo x > foo.ts`, 'packages/core/src/foo.ts'],
    ['nohup empty param before env -C packages/core/src', `nohup ${DOLLAR}{UNSET:-} env -C packages/core/src tee foo.ts`, 'packages/core/src/foo.ts'],
    ['env -C empty param before packages/core/src', `env -C ${DOLLAR}{UNSET:-} packages/core/src tee foo.ts`, 'packages/core/src/foo.ts'],
    ['env -S empty param before -C packages/core/src', `env -S ${DOLLAR}{UNSET:-} "-i -C packages/core/src" tee foo.ts`, 'packages/core/src/foo.ts'],
    ['git -C empty param before packages/core/src restore', `git -C ${DOLLAR}{UNSET:-} packages/core/src restore foo.ts`, 'packages/core/src/foo.ts'],
    ['cp -t empty param before packages/core/src', `cp -t ${DOLLAR}{UNSET:-} packages/core/src docs/notes.md`, 'packages/core/src/notes.md'],
    ['patch -d empty param before packages/core/src', `patch -d ${DOLLAR}{UNSET:-} packages/core/src -i nested/rel.patch`, 'packages/core/src/a.ts'],
    [
      'git apply --directory empty param before packages/core/src',
      `git apply --directory ${DOLLAR}{UNSET:-} packages/core/src nested/rel.patch`,
      'packages/core/src/a.ts',
    ],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }

  // Paired benign controls whose spurious non-regular-file warnings clear once empty-token elision lands
  assertAgyAllowed(spawnAgyShell(`patch -d ${DOLLAR}{UNSET:-} docs -i nested/rel-doc.patch`), 'benign patch -d empty param before docs');
  assertAgyAllowed(spawnAgyShell(`git apply --directory ${DOLLAR}{UNSET:-} docs nested/rel-doc.patch`), 'benign git apply --directory empty param before docs');
});

test('REQ-HRN-061 REQ-HRN-070 REQ-HRN-071: test-first spawned from .agents CWD enforces grouped expanded directory flags, expanded strip levels, and accurate branch and wrapper-union limit warnings', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const repo = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-grouped-flags' });
  const realRepo = fs.realpathSync(repo);
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-grouped-flags-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const fakeHome = path.join(top, 'synth-home');
  fs.mkdirSync(fakeHome, { recursive: true });
  for (let i = 1; i <= 9; i += 1) {
    fs.mkdirSync(path.join(realRepo, `d${i}`, 'sub'), { recursive: true });
  }

  writeRel(realRepo, 'packages/core/src/a.ts', 'export const a = 1;\n');
  writeRel(realRepo, 'packages/core/src/foo.ts', 'export const foo = 1;\n');
  writeRel(realRepo, 'docs/a.md', '# a\n');
  writeRel(realRepo, 'docs/notes.md', '# notes\n');
  writeRel(
    realRepo,
    'nested/ok.patch',
    'diff --git a/packages/core/src/foo.ts b/packages/core/src/foo.ts\n--- a/packages/core/src/foo.ts\n+++ b/packages/core/src/foo.ts\n@@ -1 +1 @@\n-export const foo = 1;\n+export const foo = 2;\n',
  );
  writeRel(
    realRepo,
    'nested/docs.patch',
    'diff --git a/docs/notes.md b/docs/notes.md\n--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-# notes\n+# notes 2\n',
  );
  const absRelPatch = posix(
    writeRel(realRepo, 'nested/rel.patch', 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-export const a = 1;\n+export const a = 2;\n'),
  );
  const absRelDocPatch = posix(writeRel(realRepo, 'nested/rel-doc.patch', 'diff --git a/a.md b/a.md\n--- a/a.md\n+++ b/a.md\n@@ -1 +1 @@\n-# a\n+# a 2\n'));
  writeRel(
    realRepo,
    'nested/p0.patch',
    '--- packages/core/src/foo.ts\n+++ packages/core/src/foo.ts\n@@ -1 +1 @@\n-export const foo = 1;\n+export const foo = 2;\n',
  );
  writeRel(realRepo, 'nested/p0-doc.patch', '--- docs/a.md\n+++ docs/a.md\n@@ -1 +1 @@\n-# a\n+# a 2\n');
  writeRel(
    realRepo,
    'nested/p2.patch',
    '--- x/y/packages/core/src/foo.ts\n+++ x/y/packages/core/src/foo.ts\n@@ -1 +1 @@\n-export const foo = 1;\n+export const foo = 2;\n',
  );
  writeRel(realRepo, 'nested/p2-doc.patch', '--- x/y/docs/a.md\n+++ x/y/docs/a.md\n@@ -1 +1 @@\n-# a\n+# a 2\n');

  const DOLLAR = '$';
  const gitBranchPairs = (count: number): string => Array.from({ length: count }, () => `-C${DOLLAR}{UNSET:+x} docs`).join(' ');

  const spawnAgyShell = (commandLine: string) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(realRepo), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: commandLine } } }),
      encoding: 'utf8',
      timeout: 15_000,
      env: {
        PATH: process.env.PATH,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      },
    });
    assert.ifError(res.error);
    return res;
  };

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgyShell>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgyShell>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(`write to ${expectedRel}:`), `${label}: reason must name write to ${expectedRel}:; got ${reason}`);
    assert.match(reason, /REQ-HRN-061/, `${label}: reason must cite REQ-HRN-061`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  const assertAgyLimitWarn = (res: ReturnType<typeof spawnAgyShell>, matchRe: RegExp, forbidRe: RegExp | null, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not emit deny stdout; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, matchRe, `${label}: expected ${String(matchRe)}; got ${JSON.stringify(res.stderr)}`);
    if (forbidRe !== null) {
      assert.doesNotMatch(res.stderr, forbidRe, `${label}: must not match ${String(forbidRe)}; got ${JSON.stringify(res.stderr)}`);
    }
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, top, realRepo]) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  };

  // Paired discriminating benign negative controls (D1062-006)
  for (const [label, cmd] of [
    ['benign git apply --directory alt-value param docs', `git apply --directory${DOLLAR}{HOME:+=docs} nested/rel-doc.patch`],
    ['benign patch -d alt-value param dot docs.patch', `patch -d${DOLLAR}{HOME:+.} -i nested/docs.patch`],
    ['benign patch -d alt-value param docs abs rel-doc.patch', `patch -d${DOLLAR}{HOME:+docs} -i ${absRelDocPatch}`],
    ['benign git apply --directory brace alt-value param docs', `git apply --dir{e..e}ctory=${DOLLAR}{HOME:+docs} nested/rel-doc.patch`],
    ['benign git apply -p default param 0 p0-doc.patch', `git apply -p${DOLLAR}{UNSET:-0} nested/p0-doc.patch`],
    ['benign git apply -p space default param 0 p0-doc.patch', `git apply -p ${DOLLAR}{UNSET:-0} nested/p0-doc.patch`],
    ['benign git apply -p brace 1/0 p0-doc.patch', 'git apply -p{1,0} nested/p0-doc.patch'],
    ['benign patch -p default param 2 p2-doc.patch', `patch -p${DOLLAR}{UNSET:-2} -i nested/p2-doc.patch`],
    ['benign patch -p space default param 2 p2-doc.patch', `patch -p ${DOLLAR}{UNSET:-2} -i nested/p2-doc.patch`],
    ['benign patch -p brace 1/2 p2-doc.patch', 'patch -p{1,2} -i nested/p2-doc.patch'],
    ['benign 8 overlapping git -C branches within limit', `git ${gitBranchPairs(8)} status`],
    ['benign 8+8 unioned wrapperBases within 16-item limit', 'cd d{1..8} && env -C sub -S "-i" echo ok'],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }

  // REQ-HRN-071 validator warnings for >8 git -C branches (accurate branch classification) and >16 unioned wrapperBases
  assertAgyLimitWarn(
    spawnAgyShell(`git ${gitBranchPairs(9)} status`),
    /branch|nesting/i,
    /symlink/i,
    '9 overlapping git -C branches must warn on branch/nesting limit rather than symlink limit',
  );
  assertAgyLimitWarn(
    spawnAgyShell('cd d{1..9} && env -C sub -S "-i" echo ok'),
    /16-item|directory candidate/i,
    null,
    '9+9 unioned wrapperBases must warn on 16-item directory candidate limit',
  );
  assert.equal(readLog(realRepo).length, 0, 'benign controls and limit warnings must write zero enforcement logs');

  // Hostile REQ-HRN-061 source writes
  for (const [label, cmd, expectedRel] of [
    [
      'git apply --directory alt-value param packages/core/src',
      `git apply --directory${DOLLAR}{HOME:+=packages/core/src} nested/rel.patch`,
      'packages/core/src/a.ts',
    ],
    ['patch -d alt-value param dot ok.patch', `patch -d${DOLLAR}{HOME:+.} -i nested/ok.patch`, 'packages/core/src/foo.ts'],
    ['patch -d alt-value param packages/core/src abs rel.patch', `patch -d${DOLLAR}{HOME:+packages/core/src} -i ${absRelPatch}`, 'packages/core/src/a.ts'],
    [
      'git apply --directory brace alt-value param packages/core/src',
      `git apply --dir{e..e}ctory=${DOLLAR}{HOME:+packages/core/src} nested/rel.patch`,
      'packages/core/src/a.ts',
    ],
    ['git apply -p default param 0 p0.patch', `git apply -p${DOLLAR}{UNSET:-0} nested/p0.patch`, 'packages/core/src/foo.ts'],
    ['git apply -p space default param 0 p0.patch', `git apply -p ${DOLLAR}{UNSET:-0} nested/p0.patch`, 'packages/core/src/foo.ts'],
    ['git apply -p brace 1/0 p0.patch', 'git apply -p{1,0} nested/p0.patch', 'packages/core/src/foo.ts'],
    ['patch -p default param 2 p2.patch', `patch -p${DOLLAR}{UNSET:-2} -i nested/p2.patch`, 'packages/core/src/foo.ts'],
    ['patch -p space default param 2 p2.patch', `patch -p ${DOLLAR}{UNSET:-2} -i nested/p2.patch`, 'packages/core/src/foo.ts'],
    ['patch -p brace 1/2 p2.patch', 'patch -p{1,2} -i nested/p2.patch', 'packages/core/src/foo.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }
});
