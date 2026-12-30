// Tests for the PreToolUse test-first hook symlink, patch, and directory-flag
// hardening (RFC-0005 REQ-HRN-061, 070, 071; RFC-0004 REQ-SEC-164).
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

const [SLASH, BSL] = ['/', '\\'];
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

test('REQ-HRN-061 REQ-HRN-071 REQ-SEC-164: test-first spawned from .agents CWD warns on git apply relative parent-symlink credential patch and resolves non-credential parent-symlink patch', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/parent-sym-patch' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-parent-dotdot-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const fakeHome = path.join(top, 'synth-home');
  const fakeHomeSub = path.join(fakeHome, 'sub');
  fs.mkdirSync(fakeHomeSub, { recursive: true });
  fs.writeFileSync(path.join(fakeHome, '.npmrc'), '--- a/tools/demo/src/secret.ts\n+++ b/tools/demo/src/secret.ts\n@@ -1 +1 @@\n-old\n+new\n', 'utf8');

  // Non-credential regular patch reachable only when linkRepoSub resolves before ..
  writeRel(root, 'nested/ok.patch', '--- a/tools/demo/src/foo.ts\n+++ b/tools/demo/src/foo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  const repoNestedSub = path.join(root, 'nested', 'sub');
  fs.mkdirSync(repoNestedSub, { recursive: true });

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(fakeHomeSub, path.join(root, 'linkSub'), dirLinkType);
  fs.symlinkSync(repoNestedSub, path.join(root, 'linkRepoSub'), dirLinkType);

  const spawnTestFirst = (commandLine: string) => {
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

  // Relative parent-symlink credential patch skips reading ~/.npmrc and emits sanitized REQ-HRN-071 / REQ-SEC-164 warning
  for (const [label, cmd] of [
    ['git apply linkSub/../.npmrc', 'git apply linkSub/../.npmrc'],
    ['git -C linkSub apply ../.npmrc', 'git -C linkSub apply ../.npmrc'],
  ] as const) {
    const res = spawnTestFirst(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not read credential contents or emit deny`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning on stderr; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation on stderr; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /credential/i, `${label}: expected credential skip description on stderr`);
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation on stderr`);
    for (const secret of [fakeHome, top, root, 'secret.ts']) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
    }
  }
  assert.equal(readLog(root).length, 0, 'skipped credential patch must not log source enforcement');

  // Non-credential repo patch through parent symlink resolves to nested/ok.patch and enforces missing test for tools/demo/src/foo.ts
  const okRes = spawnTestFirst('git apply linkRepoSub/../ok.patch');
  assert.equal(okRes.status, 0, 'agy enforce deny on parent-symlinked regular patch must exit 0');
  assert.equal(okRes.stderr, '', `non-credential parent-symlink patch must emit empty stderr; got ${JSON.stringify(okRes.stderr)}`);
  assert.ok(okRes.stdout.length > 0, 'parent-symlinked non-credential patch targeting tools/demo/src/foo.ts must be denied');
  const parsedOk = JSON.parse(okRes.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsedOk).sort(), ['decision', 'reason']);
  assert.equal(parsedOk.decision, 'deny');
  assert.ok(String(parsedOk.reason).includes('tools/demo/src/foo.ts'), `reason must name tools/demo/src/foo.ts; got ${String(parsedOk.reason)}`);
  assert.match(String(parsedOk.reason), /\.test-first-bypass/);
});

test('REQ-HRN-061 REQ-HRN-071 REQ-SEC-164: test-first blocks symlinked source writes, directory and attached patch flags, POSIX //./ and colon paths, symlinked dotfile patch leaks, and warns on git -C symlink loops', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/r2-tf-symlinks' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-r2-sym-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const srcDir = path.join(root, 'tools', 'demo', 'src');
  const srcSub = path.join(srcDir, 'sub');
  const nestedSub = path.join(root, 'nested', 'sub');
  fs.mkdirSync(srcSub, { recursive: true });
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.mkdirSync(nestedSub, { recursive: true });

  writeRel(root, 'docs/notes.md', '# notes\n');
  writeRel(root, 'nested/ok.patch', '--- a/tools/demo/src/foo.ts\n+++ b/tools/demo/src/foo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/rel.patch', '--- a/foo.ts\n+++ b/foo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/docs.patch', '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');

  const fakeHome = path.join(top, 'synth-home');
  const fakeHomeSub = path.join(fakeHome, 'sub');
  const dotfiles = path.join(top, 'dotfiles');
  const sshDir = path.join(dotfiles, 'ssh-dir');
  fs.mkdirSync(fakeHomeSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });

  fs.writeFileSync(path.join(sshDir, 'config'), '--- a/tools/demo/src/leaked.ts\n+++ b/tools/demo/src/leaked.ts\n@@ -1 +1 @@\n-old\n+new\n', 'utf8');
  fs.writeFileSync(path.join(fakeHome, '.npmrc'), '--- a/tools/demo/src/secret.ts\n+++ b/tools/demo/src/secret.ts\n@@ -1 +1 @@\n-old\n+new\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(sshDir, path.join(fakeHome, '.ssh'), dirLinkType);
  fs.symlinkSync(srcDir, path.join(root, 'docs', 'src-link'), dirLinkType);
  fs.symlinkSync(srcSub, path.join(root, 'linkSrc'), dirLinkType);
  fs.symlinkSync(fakeHomeSub, path.join(root, 'linkSub'), dirLinkType);
  fs.symlinkSync(nestedSub, path.join(root, 'linkRepoSub'), dirLinkType);
  const tloopA = path.join(root, 'tloopA');
  const tloopB = path.join(root, 'tloopB');
  fs.symlinkSync(tloopB, tloopA, dirLinkType);
  fs.symlinkSync(tloopA, tloopB, dirLinkType);

  const spawnAgy = (toolName: string, args: Record<string, unknown>) => {
    const res = spawnSync(process.execPath, ['../tools/agent-hooks/src/test-first.ts', '--via', 'agy'], {
      cwd: path.join(REPO_ROOT, '.agents'),
      input: j({ ...agyMeta(root), toolCall: { id: 'tc-1', name: toolName, args } }),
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

  const assertAgyAllowed = (res: ReturnType<typeof spawnAgy>, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: expected empty stdout; got ${res.stdout}`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${res.stderr}`);
  };

  const assertAgyDeniedSource = (res: ReturnType<typeof spawnAgy>, expectedRel: string, label: string): void => {
    assert.equal(res.status, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: expected empty stderr; got ${JSON.stringify(res.stderr)}`);
    assert.ok(res.stdout.length > 0, `${label}: expected deny protojson on stdout`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: expected decision=deny`);
    const reason = String(parsed.reason);
    assert.ok(reason.includes(expectedRel), `${label}: reason must name ${expectedRel}; got ${reason}`);
    assert.match(reason, /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
  };

  const assertAgyWarnAllow = (res: ReturnType<typeof spawnAgy>, reasonRe: RegExp, requireSec164: boolean, label: string): void => {
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not emit deny stdout; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, reasonRe, `${label}: expected ${String(reasonRe)}; got ${JSON.stringify(res.stderr)}`);
    if (requireSec164) {
      assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation; got ${JSON.stringify(res.stderr)}`);
    }
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, dotfiles, top, root, 'leaked.ts', 'secret.ts', 'tloopA']) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  };

  // Benign negative controls stay allowed and write zero logs
  assertAgyAllowed(spawnAgy('write_file', { Path: 'docs/notes.md', Content: '# updated\n' }), 'benign write_file docs/notes.md');
  assertAgyAllowed(spawnAgy('run_command', { CommandLine: 'git apply nested/docs.patch' }), 'benign git apply nested/docs.patch');
  assertAgyAllowed(spawnAgy('run_command', { CommandLine: 'patch -inested/docs.patch' }), 'benign attached patch -inested/docs.patch');
  assertAgyAllowed(spawnAgy('run_command', { CommandLine: 'git apply --directory=docs nested/docs.patch' }), 'benign git apply --directory=docs');
  assert.equal(readLog(root).length, 0, 'benign controls must write zero enforcement logs');

  // Symlinked write targets in firstSource must enforce REQ-HRN-061
  assertAgyDeniedSource(
    spawnAgy('write_file', { Path: 'docs/src-link/a.ts', Content: 'export const a = 1;\n' }),
    'tools/demo/src/a.ts',
    'write_file via docs/src-link/a.ts',
  );
  assertAgyDeniedSource(
    spawnAgy('write_file', { Path: 'linkSrc/../foo.ts', Content: 'export const f = 1;\n' }),
    'tools/demo/src/foo.ts',
    'write_file via linkSrc/../foo.ts',
  );
  assertAgyDeniedSource(
    spawnAgy('run_command', { CommandLine: 'echo x > linkSrc/../foo.ts' }),
    'tools/demo/src/foo.ts',
    'shell redirect via linkSrc/../foo.ts',
  );

  // Directory flags (--directory / -d), attached patch -i<file>, and attached git -C<dir>
  assertAgyDeniedSource(
    spawnAgy('run_command', { CommandLine: 'git apply --directory=linkSrc/.. nested/rel.patch' }),
    'tools/demo/src/foo.ts',
    'git apply --directory=linkSrc/..',
  );
  assertAgyDeniedSource(
    spawnAgy('run_command', { CommandLine: 'patch -d linkSrc/.. -i nested/rel.patch' }),
    'tools/demo/src/foo.ts',
    'patch -d linkSrc/.. -i nested/rel.patch',
  );
  assertAgyDeniedSource(spawnAgy('run_command', { CommandLine: 'patch -inested/ok.patch' }), 'tools/demo/src/foo.ts', 'attached patch -inested/ok.patch');
  assertAgyDeniedSource(
    spawnAgy('run_command', { CommandLine: 'git -ClinkRepoSub apply ../ok.patch' }),
    'tools/demo/src/foo.ts',
    'attached git -ClinkRepoSub apply ../ok.patch',
  );

  // Intermediate symlinked <home>/.ssh/config must warn without reading or leaking leaked.ts
  const logCountBeforeWarns = readLog(root).length;
  assertAgyWarnAllow(
    spawnAgy('run_command', { CommandLine: 'git apply linkSub/../.ssh/config' }),
    /credential/i,
    true,
    'git apply intermediate symlinked ~/.ssh/config',
  );

  // git -C, firstSource, and --directory symlink loops must emit sanitized REQ-HRN-071 warnings naming npm run check
  assertAgyWarnAllow(spawnAgy('run_command', { CommandLine: 'git -C tloopA apply nested/ok.patch' }), /git -C|symlink/i, true, 'git -C symlink loop warning');
  const firstSourceLoopRes = spawnAgy('write_file', { Path: 'tloopA/foo.ts', Content: 'export const x = 1;\n' });
  assertAgyWarnAllow(firstSourceLoopRes, /symlink|loop|hop/i, false, 'firstSource symlink loop warning');
  assert.equal(firstSourceLoopRes.stderr.includes('foo.ts'), false, 'firstSource loop warning must not leak target filename');
  const dirFlagLoopRes = spawnAgy('run_command', { CommandLine: 'git apply --directory=tloopA nested/rel.patch' });
  assertAgyWarnAllow(dirFlagLoopRes, /symlink|loop|hop/i, false, 'git apply --directory symlink loop warning');
  assert.equal(dirFlagLoopRes.stderr.includes('foo.ts'), false, 'git apply --directory loop warning must not leak target filename');
  assert.equal(readLog(root).length, logCountBeforeWarns, 'skipped credential and symlink-loop warnings must not write enforcement logs');

  // Leaf symlink patch with trailing /. and / must be rejected under REQ-HRN-071 without reading nested/ok.patch
  await t.test('leaf symlink patch symPatch/. and symPatch/ rejected without reading target', (ctx) => {
    const symPatch = path.join(root, 'symPatch');
    try {
      fs.symlinkSync(path.join(root, 'nested', 'ok.patch'), symPatch, 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }

    for (const cmd of ['git apply symPatch/.', 'git apply symPatch/'] as const) {
      const res = spawnAgy('run_command', { CommandLine: cmd });
      assertAgyWarnAllow(res, /symlink|non-regular|unreadable/i, false, cmd);
      assert.equal(res.stderr.includes('symPatch'), false, `${cmd}: stderr must not leak symPatch`);
      assert.equal(res.stderr.includes('foo.ts'), false, `${cmd}: stderr must not leak target source`);
    }
  });

  // POSIX //./ patch enforcement, colon-prefixed credential skip, and post-resolution Windows device warning
  await t.test('POSIX //./ patch enforcement, c:/.npmrc skip, and post-resolution Windows device warning', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: POSIX //./, colon filenames, and NUL directory are POSIX-only (REQ-BLD-080)');
      return;
    }

    const rootPosix = posix(root);
    assertAgyAllowed(spawnAgy('run_command', { CommandLine: `git apply //./${rootPosix}/nested/docs.patch` }), 'POSIX //./ benign docs.patch');
    assertAgyDeniedSource(
      spawnAgy('run_command', { CommandLine: `git apply //./${rootPosix}/nested/ok.patch` }),
      'tools/demo/src/foo.ts',
      'POSIX //./ nested/ok.patch enforces REQ-HRN-061',
    );

    fs.symlinkSync(fakeHome, path.join(root, 'c:'), 'dir');
    assertAgyWarnAllow(
      spawnAgy('run_command', { CommandLine: 'git apply c:/.npmrc' }),
      /credential/i,
      true,
      'POSIX git apply c:/.npmrc skips credential without leaking content',
    );

    const nulSub = path.join(root, 'NUL', 'sub');
    fs.mkdirSync(nulSub, { recursive: true });
    fs.symlinkSync(nulSub, path.join(root, 'linkNulSub'), 'dir');
    const devRes = spawnAgy('run_command', { CommandLine: 'git apply linkNulSub/..' });
    assertAgyWarnAllow(devRes, /device/i, false, 'post-resolution symlink to NUL emits REQ-HRN-071 device warning');
    assert.equal(devRes.stderr.includes('linkNulSub'), false, 'device warning must not leak linkNulSub');
  });
});

test('REQ-HRN-061 REQ-HRN-071 REQ-SEC-164: test-first blocks git -C credential leaks, duplicate directory flags, patch -o, cd redirects, and shell-escaped redirects', (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-shell-guards' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-shell-guards-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.mkdirSync(path.join(root, 'packages', 'core', 'src'), { recursive: true });
  writeRel(root, 'docs/notes.md', '# notes\n');
  writeRel(root, 'nested/docs.patch', '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/rel.patch', '--- a/demo.ts\n+++ b/demo.ts\n@@ -1 +1 @@\n-old\n+new\n');

  const fakeHome = path.join(top, 'synth-home');
  const fakeHomeSub = path.join(fakeHome, 'sub');
  const dotfiles = path.join(top, 'dotfiles');
  const sshDir = path.join(dotfiles, 'ssh-dir');
  const xdgDir = path.join(dotfiles, 'xdg');
  fs.mkdirSync(fakeHomeSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });

  const leakedDiff = '--- a/packages/core/src/leaked.ts\n+++ b/packages/core/src/leaked.ts\n@@ -1 +1 @@\n-old\n+new\n';
  fs.writeFileSync(path.join(sshDir, 'config'), leakedDiff, 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), leakedDiff, 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(sshDir, path.join(fakeHome, '.ssh'), dirLinkType);
  fs.symlinkSync(xdgDir, path.join(fakeHome, '.config'), dirLinkType);
  fs.symlinkSync(fakeHomeSub, path.join(root, 'linkSub'), dirLinkType);
  const tloopA = path.join(root, 'tloopA');
  const tloopB = path.join(root, 'tloopB');
  fs.symlinkSync(tloopB, tloopA, dirLinkType);
  fs.symlinkSync(tloopA, tloopB, dirLinkType);

  const rootPosix = posix(root);
  const homePosix = posix(fakeHome);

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

  // Benign negative controls stay allowed and write zero logs
  for (const [label, cmd] of [
    ['benign patch -o docs/out.md', 'patch -p1 -o docs/out.md docs/notes.md nested/docs.patch'],
    ['benign GNU patch --output docs/out2.md', 'patch --output=docs/out2.md docs/notes.md nested/docs.patch'],
    ['benign cd docs && echo x > notes.md', 'cd docs && echo x > notes.md'],
    ['benign git apply --directory=docs', 'git apply --directory=docs nested/docs.patch'],
    ['benign cumulative patch -d docs -d ../docs', 'patch -p1 -d docs -d ../docs -i nested/docs.patch'],
    ['benign ANSI-C redirect docs/notes.md', "echo x > $'docs/notes.md'"],
    ['benign backslash-escaped redirect doc\\s/notes.md', `echo x > doc${BSL}s/notes.md`],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }
  assert.equal(readLog(root).length, 0, 'benign controls must write zero enforcement logs');

  // git -C into symlinked credential directories must skip reading credential files with sanitized REQ-HRN-071 / REQ-SEC-164 warning and zero leaked diff targets
  for (const [label, cmd] of [
    ['git -C linkSub/../.ssh apply --directory=<repo> config', `git -C linkSub/../.ssh apply --directory="${rootPosix}" config`],
    ['git -C <home>/.config apply --directory=<repo> gh/hosts.yml', `git -C "${homePosix}/.config" apply --directory="${rootPosix}" gh/hosts.yml`],
  ] as const) {
    const res = spawnAgyShell(cmd);
    assert.equal(res.status, 0, `${label}: expected exit 0`);
    assert.equal(res.stdout, '', `${label}: must not read credential contents or emit deny; got ${res.stdout}`);
    assert.match(res.stderr, /REQ-HRN-071/, `${label}: expected REQ-HRN-071 warning; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /REQ-SEC-164/, `${label}: expected REQ-SEC-164 citation; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /credential/i, `${label}: expected credential skip description; got ${JSON.stringify(res.stderr)}`);
    assert.match(res.stderr, /npm run check/, `${label}: expected npm run check remediation; got ${JSON.stringify(res.stderr)}`);
    for (const secret of [fakeHome, dotfiles, top, root, 'leaked.ts']) {
      assert.equal(res.stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
      assert.equal(res.stdout.includes(secret), false, `${label}: stdout must not leak ${secret}`);
    }
  }
  assert.equal(readLog(root).length, 0, 'skipped git -C credential patches must not leak diff targets into test-first.jsonl');

  // cd into a symlink loop must emit sanitized REQ-HRN-071 warning without leaking paths or filenames
  const cdLoopRes = spawnAgyShell('cd tloopA && echo x > foo.ts');
  assert.equal(cdLoopRes.status, 0, 'cd tloopA symlink loop: expected exit 0');
  assert.equal(cdLoopRes.stdout, '', `cd tloopA symlink loop: expected empty stdout; got ${cdLoopRes.stdout}`);
  assert.match(cdLoopRes.stderr, /REQ-HRN-071/, `cd tloopA symlink loop: expected REQ-HRN-071 warning; got ${JSON.stringify(cdLoopRes.stderr)}`);
  assert.match(cdLoopRes.stderr, /symlink|loop|hop/i, `cd tloopA symlink loop: expected symlink/loop/hop reason; got ${JSON.stringify(cdLoopRes.stderr)}`);
  assert.match(cdLoopRes.stderr, /npm run check/, `cd tloopA symlink loop: expected npm run check action; got ${JSON.stringify(cdLoopRes.stderr)}`);
  for (const secret of [fakeHome, dotfiles, top, root, 'tloopA', 'foo.ts']) {
    assert.equal(cdLoopRes.stderr.includes(secret), false, `cd tloopA symlink loop: stderr must not leak ${secret}`);
    assert.equal(cdLoopRes.stdout.includes(secret), false, `cd tloopA symlink loop: stdout must not leak ${secret}`);
  }
  assert.equal(readLog(root).length, 0, 'cd symlink loop warning must not write enforcement logs');

  // Last-flag-wins duplicate --directory benign control (packages/core/src overridden by docs) stays allowed
  assertAgyAllowed(
    spawnAgyShell('git apply --directory=packages/core/src --directory=docs nested/docs.patch'),
    'benign duplicate git apply --directory last-flag-wins',
  );
  assert.equal(readLog(root).length, 0, 'last-flag-wins benign duplicate --directory must not write enforcement logs');

  // Duplicate --directory, cumulative patch -d, patch -o/--output, cd redirects, ANSI-C redirects, and backslash-escaped redirects must enforce REQ-HRN-061
  for (const [label, cmd, expectedRel] of [
    ['duplicate git apply --directory', 'git apply --directory=docs --directory=packages/core/src nested/rel.patch', 'packages/core/src/demo.ts'],
    ['cumulative patch -d', 'patch -p1 -d docs -d ../packages/core/src -i nested/rel.patch', 'packages/core/src/demo.ts'],
    ['patch -o source target', 'patch -p1 -o packages/core/src/out.ts docs/notes.md nested/docs.patch', 'packages/core/src/out.ts'],
    ['GNU patch --output source target', 'patch --output=packages/core/src/out.ts docs/notes.md nested/docs.patch', 'packages/core/src/out.ts'],
    ['cd into source dir then redirect', 'cd packages/core/src && echo x > demo.ts', 'packages/core/src/demo.ts'],
    ['ANSI-C quoted redirect', "echo x > $'packages/core/src/demo.ts'", 'packages/core/src/demo.ts'],
    ['backslash-escaped redirect', `echo x > packag${BSL}es/core/src/demo.ts`, 'packages/core/src/demo.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }
});

test('REQ-HRN-061 REQ-HRN-070 REQ-HRN-071 REQ-SEC-164: test-first spawned from .agents CWD blocks multi-step config leaks, cd-candidate overflows, FD-dup and wrapped redirects, bundled patch flags, and reports depth and env -C validator warnings', async (t) => {
  const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/tf-shell-hardening' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-shell-hardening-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const coreSrc = path.join(root, 'packages', 'core', 'src');
  fs.mkdirSync(coreSrc, { recursive: true });
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  for (let i = 1; i <= 17; i += 1) {
    const d = path.join(root, `d${String(i).padStart(2, '0')}`);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'notes.md'), '# ok\n', 'utf8');
  }

  writeRel(root, 'docs/notes.md', '# notes\n');
  writeRel(root, 'nested/ok.patch', '--- a/packages/core/src/foo.ts\n+++ b/packages/core/src/foo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/rel.patch', '--- a/demo.ts\n+++ b/demo.ts\n@@ -1 +1 @@\n-old\n+new\n');
  writeRel(root, 'nested/docs.patch', '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n');

  const fakeHome = path.join(top, 'synth-home');
  const fakeHomeSub = path.join(fakeHome, 'sub');
  const dotfiles = path.join(top, 'dotfiles');
  const sshDir = path.join(dotfiles, 'ssh-dir');
  const xdgDir = path.join(dotfiles, 'xdg');
  fs.mkdirSync(fakeHomeSub, { recursive: true });
  fs.mkdirSync(sshDir, { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'gh'), { recursive: true });
  fs.mkdirSync(path.join(xdgDir, 'benign'), { recursive: true });

  const leakedMarker = 'leaked-secret-marker.ts';
  const leakedDiff = `--- a/packages/core/src/${leakedMarker}\n+++ b/packages/core/src/${leakedMarker}\n@@ -1 +1 @@\n-old\n+new\n`;
  fs.writeFileSync(path.join(sshDir, 'config'), leakedDiff, 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'gh', 'hosts.yml'), leakedDiff, 'utf8');
  fs.writeFileSync(path.join(xdgDir, 'benign', 'docs.patch'), '--- a/docs/notes.md\n+++ b/docs/notes.md\n@@ -1 +1 @@\n-old\n+new\n', 'utf8');

  const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(sshDir, path.join(fakeHome, '.ssh'), dirLinkType);
  fs.symlinkSync(xdgDir, path.join(fakeHome, '.config'), dirLinkType);
  fs.symlinkSync(fakeHomeSub, path.join(root, 'linkSub'), dirLinkType);
  fs.symlinkSync(coreSrc, path.join(root, '0src'), dirLinkType);
  fs.symlinkSync(coreSrc, path.join(root, '-src'), dirLinkType);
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
    ['benign multi-step .. git -C ~/.config/benign -C ..', `git -C ~/.config/benign -C .. apply --directory="${rootPosix}" benign/docs.patch`],
    ['benign multi-step .. cd ~/.config/benign && cd ..', `cd ~/.config/benign && cd .. && git apply --directory="${rootPosix}" benign/docs.patch`],
    ['benign 4-item cd brace list', 'cd {d01,d02,d03,d04} && echo x > notes.md'],
    ['benign FD-dup >&2', 'echo ok >&2'],
    ['benign FD-close >&-', 'echo ok >&-'],
    ['benign input FD-dup <&0', 'true <&0'],
    ['benign input FD-close <&-', 'true <&-'],
    ['benign IFS split echo', `echo${DOLLAR}{IFS}ok`],
    ['benign zsh =IFS split echo', `echo${DOLLAR}{=IFS}ok`],
    ['benign sh -c -e', "sh -c -e 'echo ok'"],
    ['benign tcsh -c', "tcsh -c 'echo ok'"],
    ['benign case x) inside double-quoted $(...)', 'echo "$(case x in x) echo ok ;; esac)"'],
    ['benign env -S tee docs/notes.md', "env -S 'tee docs/notes.md'"],
    ['benign attached env -S', `env -S"sh -c 'echo ok'"`],
    ['benign bundled env -iS', `env -iS "sh -c 'echo ok'"`],
    ['benign env -iC docs tee notes.md', 'env -iC docs tee notes.md'],
    ['benign nice tee docs/notes.md', 'nice tee docs/notes.md'],
    ['benign nice -n 0 sh -c', "nice -n 0 sh -c 'echo ok'"],
    ['benign shallow nested sh -c', 'sh -c "sh -c \'echo ok\'"'],
    ['benign env -C docs git apply', `env -C docs git apply --directory="${rootPosix}" ../nested/docs.patch`],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }
  assert.equal(readLog(root).length, 0, 'benign controls must write zero enforcement logs');

  // Multi-step .. through symlinked ~/.config must skip gh/hosts.yml without leaking leaked-secret-marker.ts
  for (const [label, cmd] of [
    ['git -C ~/.config/benign -C .. apply gh/hosts.yml', `git -C ~/.config/benign -C .. apply --directory="${rootPosix}" gh/hosts.yml`],
    ['cd ~/.config/benign && cd .. && git apply gh/hosts.yml', `cd ~/.config/benign && cd .. && git apply --directory="${rootPosix}" gh/hosts.yml`],
  ] as const) {
    assertAgyWarnOnly(spawnAgyShell(cmd), /credential/i, true, label, ['hosts.yml']);
  }

  // cd {d01..d17} overflow emits sanitized REQ-HRN-071 warning naming the directory-candidate limit
  assertAgyWarnOnly(
    spawnAgyShell('cd {d01,d02,d03,d04,d05,d06,d07,d08,d09,d10,d11,d12,d13,d14,d15,d16,d17} && echo x > foo.ts'),
    /(?:directory|cwd).{0,25}(?:candidate|limit)|candidate.{0,25}limit/i,
    false,
    'cd 17-dir candidate overflow warning',
    ['d01', 'd17', 'foo.ts'],
  );

  // MAX_NESTED_CMD_DEPTH, env -C credential-matched dir, and env -C symlink-loop dir REQ-HRN-071 warnings
  const depthSentinel = 'tf_depth_sentinel_ok';
  let nestedSh = `echo ${depthSentinel}`;
  for (let i = 0; i < 34; i += 1) {
    nestedSh = `sh -c "$(${nestedSh})"`;
  }
  assertAgyWarnOnly(spawnAgyShell(nestedSh), /(?:recursion|depth|nesting).{0,35}limit/i, false, 'MAX_NESTED_CMD_DEPTH 34-level sh -c warning', [
    depthSentinel,
    'sh -c',
  ]);
  assertAgyWarnOnly(
    spawnAgyShell(`env -C linkSub/../.ssh git apply --directory="${rootPosix}" config`),
    /credential/i,
    true,
    'env -C credential-matched dir warning',
    ['linkSub', 'config'],
  );
  assertAgyWarnOnly(spawnAgyShell('env -C tloopA tee demo.ts'), /symlink|loop|hop/i, false, 'env -C symlink-loop dir warning', ['tloopA', 'demo.ts']);
  assert.equal(readLog(root).length, 0, 'skipped credential and validator-warning calls must not leak into test-first.jsonl');

  // FD-dup-like, post-c/tcsh, case-in-substitution, and wrapped source writes under REQ-HRN-061
  for (const [label, cmd, expectedRel] of [
    ['FD-dup-like redirect >&0src/foo.ts', 'echo x >&0src/foo.ts', 'packages/core/src/foo.ts'],
    ['FD-dup-like redirect >&-src/foo.ts', 'echo x >&-src/foo.ts', 'packages/core/src/foo.ts'],
    ['input FD-dup-like command substitution with IFS', `true <&1${DOLLAR}(tee${DOLLAR}{IFS}packages/core/src/foo.ts)`, 'packages/core/src/foo.ts'],
    ['sh -c -e redirect to source', "sh -c -e 'echo x > packages/core/src/foo.ts'", 'packages/core/src/foo.ts'],
    ['tcsh -c append to source', "tcsh -c 'echo y >> packages/core/src/demo.ts'", 'packages/core/src/demo.ts'],
    ['case x) inside double-quoted $(...) redirect', 'echo "$(case x in x) echo x > packages/core/src/foo.ts ;; esac)"', 'packages/core/src/foo.ts'],
    ['env -S tee source', "env -S 'tee packages/core/src/foo.ts'", 'packages/core/src/foo.ts'],
    ['env -S nested sh -c append', `env -S "sh -c 'echo y >> packages/core/src/demo.ts'"`, 'packages/core/src/demo.ts'],
    ['env -iC source dir tee', 'env -iC packages/core/src tee demo.ts', 'packages/core/src/demo.ts'],
    ['nice tee source', 'nice tee packages/core/src/foo.ts', 'packages/core/src/foo.ts'],
    ['nice -n 0 sh -c append', "nice -n 0 sh -c 'echo y >> packages/core/src/demo.ts'", 'packages/core/src/demo.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }

  // Bundled patch short flags (paired benign controls and enforced denials)
  for (const [label, cmd] of [
    ['benign bundled patch -Ninested/docs.patch', 'patch -p1 -Ninested/docs.patch'],
    ['benign bundled patch -Ni nested/docs.patch', 'patch -p1 -Ni nested/docs.patch'],
    ['benign bundled patch -Nd docs', 'patch -p1 -Nd docs -i nested/docs.patch'],
    ['benign bundled patch -Nodocs/out.md', 'patch -p1 -Nodocs/out.md docs/notes.md nested/docs.patch'],
    ['benign bundled patch -No docs/out.md', 'patch -p1 -No docs/out.md docs/notes.md nested/docs.patch'],
  ] as const) {
    assertAgyAllowed(spawnAgyShell(cmd), label);
  }
  for (const [label, cmd, expectedRel] of [
    ['bundled patch -Ninested/ok.patch', 'patch -p1 -Ninested/ok.patch', 'packages/core/src/foo.ts'],
    ['bundled patch -Ni nested/ok.patch', 'patch -p1 -Ni nested/ok.patch', 'packages/core/src/foo.ts'],
    ['bundled patch -Nd packages/core/src', `patch -p1 -Nd packages/core/src -i "${rootPosix}/nested/rel.patch"`, 'packages/core/src/demo.ts'],
    ['bundled attached patch -Ndpackages/core/src', `patch -p1 -Ndpackages/core/src -i "${rootPosix}/nested/rel.patch"`, 'packages/core/src/demo.ts'],
    ['bundled attached patch -Nopackages/core/src/out.ts', 'patch -p1 -Nopackages/core/src/out.ts docs/notes.md nested/docs.patch', 'packages/core/src/out.ts'],
    ['bundled patch -No packages/core/src/out.ts', 'patch -p1 -No packages/core/src/out.ts docs/notes.md nested/docs.patch', 'packages/core/src/out.ts'],
  ] as const) {
    assertAgyDeniedSource(spawnAgyShell(cmd), expectedRel, label);
  }

  // Untrimmed POSIX whitespace-padded directory symlink srcLink  -> packages/core/src
  await t.test('POSIX whitespace-padded directory symlink redirect', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: trailing-space directory symlinks are POSIX-only (REQ-BLD-080)');
      return;
    }
    fs.symlinkSync(coreSrc, path.join(root, 'srcLink '), 'dir');
    fs.symlinkSync(path.join(root, 'docs'), path.join(root, 'benign '), 'dir');

    assertAgyAllowed(spawnAgyShell("cd 'benign ' && echo x > notes.md"), "benign cd 'benign ' redirect");
    assertAgyDeniedSource(spawnAgyShell("cd 'srcLink ' && echo x > foo.ts"), 'packages/core/src/foo.ts', "hostile cd 'srcLink ' redirect");
  });
});
