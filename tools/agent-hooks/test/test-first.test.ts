// Tests for the PreToolUse test-first hook across Claude Code, Cursor, agent CLI 2.x,
// and Antigravity (RFC-0005 REQ-HRN-061 to 064, 025, 026, 044, 012, 273).
//
// corpus-guard scans this file too, so non-example emails and home-directory paths
// are assembled at run time and never appear literally.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv, gitCommonDir, gitDir } from '../src/agy-hook.ts';
import * as testFirstModule from '../src/test-first.ts';
import { runTestFirst, main as testFirstMain } from '../src/test-first.ts';

const [AT, SLASH, BSL] = ['@', '/', '\\'];
const PLANTED_EMAIL = 'alice.smith' + AT + 'corp-mail.io';
const PLANTED_MAC_HOME = SLASH + 'Users' + SLASH + 'alice';
const PLANTED_WIN_HOME = 'C:' + BSL + 'Users' + BSL + 'bob';
const LOG_KEYS = ['branch', 'bypassReason', 'decision', 'mode', 'path', 'time', 'tool'];
const j = JSON.stringify;
const modeJson = (m: string): string => j({ 'test-first': m });
function cli2Meta(cwd: string, tp = `${PLANTED_MAC_HOME}/c.jsonl`): Record<string, unknown> {
  return { hookEventName: 'pre_tool_use', hook_event_name: 'PreToolUse', sessionId: 'cli2-1', cwd, workspaceRoot: cwd, transcriptPath: tp };
}
function agyMeta(cwd: string, tp = `${PLANTED_MAC_HOME}/a.jsonl`): Record<string, unknown> {
  return { hookEventName: 'PreToolUse', conversationId: 'agy-1', rootConversationId: 'agy-1', cwd, transcriptPath: tp };
}

type HookResult = { exitCode: number; stdout: string; stderr: string };
type LogEntry = { time: string; branch: string; path: string; tool: string; mode: string; decision: string; bypassReason: string | null };
type CaseSpec = [label: string, argv: string[], viaAgy: boolean, rel: string, stdin: string];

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

function runMain(argv: string[], stdinOrThrow: string | (() => string), env: Record<string, string | undefined> = {}): HookResult {
  const out: string[] = [];
  const err: string[] = [];
  const reader = typeof stdinOrThrow === 'function' ? stdinOrThrow : () => stdinOrThrow;
  const exitCode = testFirstMain(
    argv,
    env,
    reader,
    (s) => out.push(s),
    (s) => err.push(s),
  );
  return { exitCode, stdout: out.join(''), stderr: err.join('') };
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

function assertAllowed(res: HookResult, label: string): void {
  assert.equal(res.exitCode, 0, `${label}: expected exit 0 (stderr=${res.stderr})`);
  assert.equal(res.stdout, '', `${label}: expected empty stdout`);
  assert.equal(res.stderr, '', `${label}: expected empty stderr`);
}

function assertDenied(res: HookResult, viaAgy: boolean, expectedPath: string, label: string): void {
  if (viaAgy) {
    assert.equal(res.exitCode, 0, `${label}: agy deny must exit 0`);
    assert.equal(res.stderr, '', `${label}: agy deny must have empty stderr`);
    const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(parsed).sort(), ['decision', 'reason'], `${label}: exact protojson keys`);
    assert.equal(parsed.decision, 'deny', `${label}: decision=deny`);
    assert.ok(String(parsed.reason).includes(expectedPath), `${label}: reason must name ${expectedPath}`);
    assert.match(String(parsed.reason), /\.test-first-bypass/, `${label}: reason must include bypass syntax`);
    return;
  }
  assert.equal(res.exitCode, 2, `${label}: non-agy deny must exit 2`);
  const parsed = JSON.parse(res.stdout) as Record<string, unknown>;
  assert.equal(parsed.permission, 'deny', `${label}: permission=deny`);
  assert.ok(typeof parsed.user_message === 'string' && parsed.user_message.includes(expectedPath), `${label}: user_message`);
  assert.ok(typeof parsed.agent_message === 'string' && parsed.agent_message.includes('.test-first-bypass'), `${label}: agent_message`);
  assert.ok(res.stderr.includes(expectedPath) && res.stderr.includes('.test-first-bypass'), `${label}: stderr reason`);
}

function claudeFile(cwd: string, tool: 'Write' | 'Edit' | 'MultiEdit', filePath: string, content = 'export const x = 1;\n'): string {
  const ti =
    tool === 'Write'
      ? { file_path: filePath, content }
      : tool === 'Edit'
        ? { file_path: filePath, old_string: 'a', new_string: content }
        : { file_path: filePath, edits: [{ old_string: 'a', new_string: content }] };
  return j({ hook_event_name: 'PreToolUse', session_id: 'cc-1', cwd, tool_name: tool, tool_input: ti });
}

function cursorWrite(cwd: string, filePath: string, content = 'export const x = 1;\n', email = PLANTED_EMAIL, tp = `${PLANTED_MAC_HOME}/t.jsonl`): string {
  const meta = { hook_event_name: 'preToolUse', cursor_version: '3.0.0', user_email: email, transcript_path: tp, workspace_roots: [cwd], cwd };
  return j({ ...meta, tool_name: 'Write', tool_input: { file_path: filePath, content } });
}

function cli2File(cwd: string, toolName: 'write_file' | 'edit_file' | 'Write', filePath: string, content = 'export const x = 1;\n', tp?: string): string {
  const toolInput =
    toolName === 'write_file'
      ? { path: filePath, contents: content }
      : toolName === 'edit_file'
        ? { path: filePath, old_string: 'a', new_string: content }
        : { file_path: filePath, content };
  return j({ ...cli2Meta(cwd, tp), toolName, toolInput });
}

function agyFile(cwd: string, name: 'write_file' | 'edit_file', filePath: string, content = 'export const x = 1;\n', tp?: string): string {
  const args = name === 'write_file' ? { Path: filePath, Content: content } : { Path: filePath, Target: 'a', Replacement: content };
  return j({ ...agyMeta(cwd, tp), toolCall: { id: 'tc-1', name, args } });
}

function shellPayloads(cwd: string, command: string, email = PLANTED_EMAIL): Array<[string, string[], boolean, string]> {
  const cc = j({ hook_event_name: 'PreToolUse', session_id: 'cc-1', cwd, tool_name: 'Bash', tool_input: { command } });
  const cur = j({ hook_event_name: 'beforeShellExecution', cursor_version: '3.0.0', user_email: email, workspace_roots: [cwd], cwd, command });
  const cli2 = j({ ...cli2Meta(cwd), toolName: 'run_terminal_command', toolInput: { command } });
  const agy = j({ ...agyMeta(cwd), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: command } } });
  return [
    ['claude Bash', ['--via', 'claude'], false, cc],
    ['cursor beforeShellExecution', ['--via', 'cursor'], false, cur],
    ['cli2 run_terminal_command', ['--via=cursor'], false, cli2],
    ['agy run_command', ['--via', 'agy'], true, agy],
  ];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

test('REQ-HRN-061 REQ-HRN-026 REQ-HRN-287 logs source writes in observe and denies them in enforce across Claude Code, Cursor, agent CLI 2.x, and Antigravity', (t) => {
  const buildCases = (root: string): CaseSpec[] => {
    const p = (rel: string): string => path.join(root, ...rel.split('/'));
    return [
      ['claude Write', ['--via', 'claude'], false, 'packages/core/src/a.ts', claudeFile(root, 'Write', p('packages/core/src/a.ts'))],
      ['claude Edit', ['--via', 'claude'], false, 'apps/desktop/src/b.ts', claudeFile(root, 'Edit', p('apps/desktop/src/b.ts'))],
      ['claude MultiEdit', [], false, 'tools/demo/src/c.ts', claudeFile(root, 'MultiEdit', p('tools/demo/src/c.ts'))],
      ['cursor Write', ['--via', 'cursor'], false, 'packages/core/src/d.ts', cursorWrite(root, p('packages/core/src/d.ts'))],
      ['cli2 write_file', [], false, 'apps/desktop/src/e.ts', cli2File(root, 'write_file', p('apps/desktop/src/e.ts'))],
      ['cli2 edit_file', [], false, 'tools/demo/src/f.ts', cli2File(root, 'edit_file', p('tools/demo/src/f.ts'))],
      ['cli2 Write', [], false, 'packages/core/src/g.ts', cli2File(root, 'Write', p('packages/core/src/g.ts'))],
      ['agy write_file', ['--via', 'agy'], true, 'apps/desktop/src/h.ts', agyFile(root, 'write_file', p('apps/desktop/src/h.ts'))],
      ['agy edit_file', ['--via=agy'], true, 'tools/demo/src/i.ts', agyFile(root, 'edit_file', p('tools/demo/src/i.ts'))],
    ];
  };

  const obsRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/obs' });
  const obsCases = buildCases(obsRoot);
  for (const [label, argv, , , stdin] of obsCases) assertAllowed(runMain(argv, stdin), `observe ${label}`);
  const obsLog = readLog(obsRoot);
  assert.equal(obsLog.length, obsCases.length);
  obsCases.forEach(([, , , rel], i) => {
    assert.deepEqual(
      [obsLog[i].mode, obsLog[i].decision, obsLog[i].branch, obsLog[i].path, obsLog[i].bypassReason],
      ['observe', 'allow', 'feature/obs', rel, null],
    );
    assert.ok(obsLog[i].tool.length > 0);
  });

  const enfRoot = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/enf' });
  const enfCases = buildCases(enfRoot);
  for (const [label, argv, viaAgy, rel, stdin] of enfCases) assertDenied(runMain(argv, stdin), viaAgy, rel, `enforce ${label}`);
  const enfLog = readLog(enfRoot);
  assert.equal(enfLog.length, enfCases.length);
  enfCases.forEach(([, , , rel], i) => {
    assert.deepEqual(
      [enfLog[i].mode, enfLog[i].decision, enfLog[i].branch, enfLog[i].path, enfLog[i].bypassReason],
      ['enforce', 'deny', 'feature/enf', rel, null],
    );
  });
});

// The agent CLI 2.x sends its own tool names to .claude/settings.json hooks:
// `write` (file_path, content) and `search_replace` (file_path, old_string,
// new_string), per aitools reference/tool-ops-grok-build.md (b2eb-1, Grok
// Build 2.0.15). Probe 65ce-17-d found both passed ungated in enforce.
function grokCompatFile(cwd: string, tool: 'write' | 'search_replace', filePath: string): string {
  const ti = tool === 'write' ? { file_path: filePath, content: 'export const x = 1;\n' } : { file_path: filePath, old_string: 'a', new_string: 'b' };
  return j({ hook_event_name: 'PreToolUse', session_id: 'grok-1', cwd, tool_name: tool, tool_input: ti });
}

test('REQ-HRN-061 gates the agent CLI 2.x Claude-compat file tools write and search_replace: logged in observe, denied in enforce', (t) => {
  const cases = (root: string): CaseSpec[] => [
    ['grok write --via claude', ['--via', 'claude'], false, 'tools/demo/src/w.ts', grokCompatFile(root, 'write', path.join(root, 'tools/demo/src/w.ts'))],
    [
      'grok search_replace --via claude',
      ['--via', 'claude'],
      false,
      'packages/core/src/s.ts',
      grokCompatFile(root, 'search_replace', path.join(root, 'packages/core/src/s.ts')),
    ],
    ['grok write, no --via', [], false, 'apps/desktop/src/w2.ts', grokCompatFile(root, 'write', path.join(root, 'apps/desktop/src/w2.ts'))],
    ['grok search_replace, no --via', [], false, 'tools/demo/src/s2.ts', grokCompatFile(root, 'search_replace', path.join(root, 'tools/demo/src/s2.ts'))],
  ];

  const obsRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/grok-obs' });
  const obs = cases(obsRoot);
  for (const [label, argv, , , stdin] of obs) assertAllowed(runMain(argv, stdin), `observe ${label}`);
  const obsLog = readLog(obsRoot);
  assert.equal(obsLog.length, obs.length, 'observe logs each write');
  obs.forEach(([, , , rel], i) => {
    assert.deepEqual([obsLog[i].mode, obsLog[i].decision, obsLog[i].path], ['observe', 'allow', rel]);
  });

  const enfRoot = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/grok-enf' });
  const enf = cases(enfRoot);
  for (const [label, argv, viaAgy, rel, stdin] of enf) assertDenied(runMain(argv, stdin), viaAgy, rel, `enforce ${label}`);
  const enfLog = readLog(enfRoot);
  assert.equal(enfLog.length, enf.length, 'enforce logs each deny');
  enf.forEach(([, , , rel], i) => {
    assert.deepEqual([enfLog[i].mode, enfLog[i].decision, enfLog[i].path], ['enforce', 'deny', rel]);
  });
});

test('REQ-HRN-061 logs an unknown tool that names a source file as unknown-tool and allows it, and leaves read tools unlogged', (t) => {
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/unknown-tool' });
  const rel = 'tools/demo/src/u.ts';
  const target = path.join(root, rel);
  const unknown = j({ hook_event_name: 'PreToolUse', cwd: root, tool_name: 'apply_patch_v9', tool_input: { file_path: target, patch: 'x' } });
  assertAllowed(runMain(['--via', 'claude'], unknown), 'unknown tool');
  for (const tool of ['Read', 'Grep', 'Glob', 'read_file', 'grep', 'list_dir']) {
    const read = j({ hook_event_name: 'PreToolUse', cwd: root, tool_name: tool, tool_input: { file_path: target, path: target, target_file: target } });
    assertAllowed(runMain(['--via', 'claude'], read), `read tool ${tool}`);
  }
  const log = readLog(root);
  assert.equal(log.length, 1, `only the unknown tool is logged; got ${j(log)}`);
  assert.deepEqual([log[0].mode, log[0].decision, log[0].path, log[0].tool], ['enforce', 'unknown-tool', rel, 'apply_patch_v9']);
});

// Issue #229: on the Windows runner the session's common dir and a linked
// worktree's arrive as different strings for one directory (drive-letter case,
// separators, 8.3 short names), so the other-repository rule skipped writes it
// must judge. The comparison is a pure function with injected platform,
// realpath and stat, so these cases run on every OS.
type StatId = { dev: bigint; ino: bigint };
type SameCommonDir = (a: string, b: string, deps?: { platform?: string; realpath?: (p: string) => string; stat?: (p: string) => StatId }) => boolean;
function sameCommonDirFn(): SameCommonDir {
  const fn = (testFirstModule as Record<string, unknown>).sameCommonDir;
  assert.equal(typeof fn, 'function', 'tools/agent-hooks/src/test-first.ts exports sameCommonDir');
  return fn as SameCommonDir;
}
const identity = (p: string): string => p;
const noStat = (): StatId => {
  throw new Error('no stat in this case');
};

test('REQ-HRN-064 on win32 one common dir written with another drive-letter case and separators is the same repository', () => {
  const same = sameCommonDirFn();
  const deps = { platform: 'win32', realpath: identity, stat: noStat };
  assert.equal(same('D:\\a\\_temp\\viewsesh-tf-a\\.git', 'd:/a/_temp/viewsesh-tf-a/.git', deps), true);
  assert.equal(same('C:\\r\\.git\\', 'C:/R/.git', deps), true, 'a trailing separator and letter case do not split one directory on win32');
  assert.equal(same('C:\\r\\.git', 'C:\\other\\.git', deps), false);
});

test('REQ-HRN-064 two path strings that stat to one directory (an 8.3 short name and its long form) are the same repository', () => {
  const same = sameCommonDirFn();
  const stat = (p: string): StatId => (p.includes('VIEWSE~1') || p.includes('viewsesh-tf-long') ? { dev: 7n, ino: 42n } : { dev: 7n, ino: 43n });
  const deps = { platform: 'win32', realpath: identity, stat };
  assert.equal(same('D:\\a\\_temp\\VIEWSE~1\\.git', 'D:/a/_temp/viewsesh-tf-long/.git', deps), true);
  assert.equal(same('D:\\a\\_temp\\VIEWSE~1\\.git', 'D:\\a\\_temp\\viewsesh-tf-other\\.git', deps), false, 'a different directory stays another repository');
});

test('REQ-HRN-064 on POSIX letter case still separates two repositories when stat finds two directories', () => {
  const same = sameCommonDirFn();
  const stat = (p: string): StatId => (p === '/tmp/A/.git' ? { dev: 1n, ino: 10n } : { dev: 1n, ino: 11n });
  assert.equal(same('/tmp/A/.git', '/tmp/a/.git', { platform: 'linux', realpath: identity, stat }), false);
  assert.equal(same('/tmp/a/.git', '/tmp/a/.git', { platform: 'linux', realpath: identity, stat: noStat }), true);
});

test('REQ-HRN-064 skips a write into another repository than the session working directory: no decision, nothing written to its .git', (t) => {
  // Session Commander ruling (D65ce-071): a viewsesh session writes no state into another repository's .git.
  const session = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/session' });
  const foreignBare = makeRepo(t, { gateModes: null, branch: 'feature/foreign' });
  const foreignEnf = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/foreign-enf' });
  for (const foreign of [foreignBare, foreignEnf]) {
    const target = path.join(foreign, 'tools/demo/src/f.ts');
    assertAllowed(runMain(['--via', 'claude'], claudeFile(session, 'Write', target)), 'claude Write into another repository');
    assertAllowed(
      runMain(['--via', 'claude'], j({ hook_event_name: 'PreToolUse', cwd: session, tool_name: 'Bash', tool_input: { command: `echo x > ${target}` } })),
      'redirect',
    );
    assertAllowed(runMain(['--via', 'agy'], agyFile(session, 'write_file', target)), 'agy write_file into another repository');
    assert.equal(fs.existsSync(logFilePath(foreign)), false, 'no log in the other repository');
  }
  assert.equal(fs.existsSync(logFilePath(session)), false, 'no log in the session repository either');
  const own = path.join(session, 'tools/demo/src/own.ts');
  assertDenied(runMain(['--via', 'claude'], claudeFile(session, 'Write', own)), false, 'tools/demo/src/own.ts', 'own repository still enforced');
});

test('REQ-HRN-044 an unknown tool name outside the safe set is logged as unknown, never verbatim', (t) => {
  const root = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/unknown-name' });
  const target = path.join(root, 'tools/demo/src/n.ts');
  for (const name of [`x ${PLANTED_EMAIL}`, `${PLANTED_MAC_HOME}/tool`, 'a'.repeat(65)]) {
    const payload = j({ hook_event_name: 'PreToolUse', cwd: root, tool_name: name, tool_input: { file_path: target } });
    assertAllowed(runMain(['--via', 'claude'], payload), 'unsafe unknown tool name');
  }
  const raw = fs.readFileSync(logFilePath(root), 'utf8');
  for (const leak of [PLANTED_EMAIL, PLANTED_MAC_HOME, 'a'.repeat(65)]) assert.equal(raw.includes(leak), false, `log must not hold ${leak}`);
  assert.deepEqual(
    readLog(root).map((e) => [e.decision, e.tool]),
    [
      ['unknown-tool', 'unknown'],
      ['unknown-tool', 'unknown'],
      ['unknown-tool', 'unknown'],
    ],
  );
});

test('REQ-HRN-061 REQ-HRN-025 skips non-source files and exits silently when --via claude receives cursor_version', (t) => {
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/skip' });
  const nonSource = [
    path.join(root, 'docs/a.md'),
    path.join(root, 'tools/demo/test/a.test.ts'),
    path.join(root, 'packages/core/README.md'),
    path.join(os.tmpdir(), 'outside-repo-file.ts'),
  ];
  for (const p of nonSource) {
    assertAllowed(runMain(['--via', 'claude'], claudeFile(root, 'Write', p)), `claude non-source ${p}`);
    assertAllowed(runMain(['--via', 'agy'], agyFile(root, 'write_file', p)), `agy non-source ${p}`);
  }

  const srcRel = 'tools/demo/src/app.ts';
  const curPayload = cursorWrite(root, path.join(root, srcRel));
  const curShell = j({ hook_event_name: 'beforeShellExecution', cursor_version: '3.0.0', cwd: root, command: `echo x > ${srcRel}` });
  assertAllowed(runMain(['--via', 'claude'], curPayload), '--via claude skips cursor_version');
  assertAllowed(runMain(['--via=claude'], curPayload), '--via=claude skips cursor_version');
  assertAllowed(runMain(['--via', 'claude'], curShell), '--via claude skips cursor_version shell');
  assert.equal(readLog(root).length, 0, 'skipped calls must write no log');
  assertDenied(runMain([], curPayload), false, srcRel, 'direct Cursor payload enforces');
  assertDenied(runMain(['--via=cursor'], curPayload), false, srcRel, '--via=cursor enforces');
});

test('REQ-HRN-061 requirement test in commit, index, or working tree unlocks only its workspace while comments and non-REQ tests do not', (t) => {
  const gate = modeJson('enforce');
  const baseFiles = {
    'tools/demo/test/base.test.ts': "test('REQ-HRN-061 pre-existing on main', () => {});\n",
    'tools/demo/test/tracked.test.ts': "test('plain baseline', () => {});\n",
  };
  const srcRel = 'tools/demo/src/app.ts';

  const negRoot = makeRepo(t, { gateModes: gate, branch: 'feature/neg', files: baseFiles });
  assertDenied(runMain(['--via', 'claude'], claudeFile(negRoot, 'Write', path.join(negRoot, srcRel))), false, srcRel, 'untouched base test');
  writeRel(negRoot, 'tools/demo/test/non-req.test.ts', "test('adds two numbers', () => {});\n");
  assertDenied(runMain(['--via', 'claude'], claudeFile(negRoot, 'Write', path.join(negRoot, srcRel))), false, srcRel, 'non-REQ test');
  writeRel(negRoot, 'tools/demo/test/commented.test.ts', "// test('REQ-HRN-061 line', () => {});\n/* it('REQ-HRN-061 block', () => {}); */\n");
  assertDenied(runMain(['--via', 'agy'], agyFile(negRoot, 'write_file', path.join(negRoot, srcRel))), true, srcRel, 'commented REQ test');
  writeRel(negRoot, 'packages/core/test/other.test.ts', "test('REQ-HRN-061 other ws', () => {});\n");
  assertDenied(runMain(['--via', 'claude'], claudeFile(negRoot, 'Write', path.join(negRoot, srcRel))), false, srcRel, 'other workspace REQ test');

  const stage = (r: string, rel: string, body: string, commit = false): void => {
    writeRel(r, rel, body);
    git(r, ['add', rel]);
    if (commit) git(r, ['commit', '-m', 'test: add REQ-HRN-061']);
  };
  const posScenarios: Array<[string, (r: string) => void]> = [
    ['untracked test()', (r) => writeRel(r, 'tools/demo/test/new.test.ts', "test('REQ-HRN-061 untracked', () => {});\n")],
    ['unstaged it()', (r) => writeRel(r, 'tools/demo/test/tracked.test.ts', "test('plain', () => {});\nit('REQ-HRN-061 unstaged', () => {});\n")],
    ['staged describe()', (r) => stage(r, 'tools/demo/test/staged.test.ts', "describe('REQ-HRN-061 staged', () => {});\n")],
    ['committed mergeBase..HEAD', (r) => stage(r, 'tools/demo/test/committed.test.ts', "test('REQ-HRN-061 committed', () => {});\n", true)],
  ];
  for (const [name, setup] of posScenarios) {
    const r = makeRepo(t, { gateModes: gate, branch: 'feature/pos', files: baseFiles });
    setup(r);
    assertAllowed(runMain(['--via', 'claude'], claudeFile(r, 'Write', path.join(r, srcRel))), `claude ${name}`);
    assertAllowed(runMain(['--via', 'agy'], agyFile(r, 'write_file', path.join(r, srcRel))), `agy ${name}`);
    assert.equal(readLog(r).length, 0, `${name}: unlocked write must not log`);
  }
});

test('REQ-HRN-061 REQ-HRN-026 REQ-HRN-287 catches every shell write pattern across harnesses and allows read-only commands', (t) => {
  const srcRel = 'tools/demo/src/app.ts';
  const root = makeRepo(t, {
    gateModes: modeJson('enforce'),
    branch: 'feature/shell',
    files: {
      [srcRel]: 'export const a = 1;\n',
      'fix.patch': `--- a/${srcRel}\n+++ b/${srcRel}\n@@ -1 +1 @@\n-export const a = 1;\n+export const a = 2;\n`,
      'docs.patch': '--- a/docs/note.md\n+++ b/docs/note.md\n@@ -1 +1 @@\n-old\n+new\n',
    },
  });

  const writeCommands = [
    `echo x > ${srcRel}`,
    `echo x >> ${srcRel}`,
    `echo x | tee ${srcRel}`,
    `echo x | tee -a /tmp/out.txt ${srcRel}`,
    `sed -i 's/1/2/' ${srcRel}`,
    `sed -i.bak 's/1/2/' ${srcRel}`,
    `perl -i -pe 's/1/2/' ${srcRel}`,
    `perl -pi -e 's/1/2/' ${srcRel}`,
    `cp README.md ${srcRel}`,
    `mv README.md ${srcRel}`,
    `install -m 644 README.md ${srcRel}`,
    `patch ${srcRel} fix.patch`,
    'patch -p1 -i fix.patch',
    `git apply --include=${srcRel} fix.patch`,
    'git apply fix.patch',
    `git checkout -- ${srcRel}`,
    `git restore ${srcRel}`,
    `echo x > tools${BSL}demo${BSL}src${BSL}app.ts`,
    `echo x 2>&1|tee ${srcRel}`,
  ];
  for (const cmd of writeCommands) {
    for (const [label, argv, viaAgy, stdin] of shellPayloads(root, cmd)) assertDenied(runMain(argv, stdin), viaAgy, srcRel, `${label}: ${cmd}`);
  }
  assert.equal(readLog(root).length, writeCommands.length * 4);

  const readOnlyCommands = [
    `cat ${srcRel}`,
    `grep export ${srcRel}`,
    `sed -n '1,5p' ${srcRel}`,
    `sed 's/-i/x/' ${srcRel}`,
    `perl -ne 'print' ${srcRel}`,
    `cp ${srcRel} /tmp/viewsesh-ro-out.ts`,
    'git status',
    `git diff ${srcRel}`,
    'git checkout main',
    'git checkout -b feature/other',
    'git apply --check fix.patch',
    'git apply docs.patch',
    `echo "x > ${srcRel}"`,
  ];
  const countBefore = readLog(root).length;
  for (const cmd of readOnlyCommands) {
    for (const [label, argv, , stdin] of shellPayloads(root, cmd)) assertAllowed(runMain(argv, stdin), `${label} read-only: ${cmd}`);
  }
  assert.equal(readLog(root).length, countBefore, 'read-only commands must not log');
});

test('REQ-HRN-062 defaults to observe on missing or invalid merge-base gate-modes.json and ignores branch edits in either direction', (t) => {
  const srcRel = 'tools/demo/src/app.ts';
  const defaultCases: Array<[string, Parameters<typeof makeRepo>[1]]> = [
    ['missing origin/main', { gateModes: modeJson('enforce'), setOriginMain: false, branch: 'feature/no-origin' }],
    ['missing gate-modes.json', { gateModes: null, branch: 'feature/no-file' }],
    ['invalid JSON', { gateModes: '{ broken json', branch: 'feature/bad-json' }],
    ['missing test-first key', { gateModes: j({ mutation: 'enforce' }), branch: 'feature/no-key' }],
  ];
  for (const [label, opts] of defaultCases) {
    const r = makeRepo(t, opts);
    assertAllowed(runMain(['--via', 'claude'], claudeFile(r, 'Write', path.join(r, srcRel))), label);
    const entries = readLog(r);
    assert.equal(entries.length, 1, label);
    assert.deepEqual([entries[0].mode, entries[0].decision], ['observe', 'allow'], label);
  }

  const enfRoot = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/downgrade' });
  writeRel(enfRoot, 'agents/gate-modes.json', modeJson('observe'));
  assertDenied(runMain(['--via', 'claude'], claudeFile(enfRoot, 'Write', path.join(enfRoot, srcRel))), false, srcRel, 'unstaged downgrade');
  git(enfRoot, ['add', 'agents/gate-modes.json']);
  assertDenied(runMain(['--via', 'agy'], agyFile(enfRoot, 'write_file', path.join(enfRoot, srcRel))), true, srcRel, 'staged downgrade');
  git(enfRoot, ['commit', '-m', 'chore: try downgrade']);
  assertDenied(runMain(['--via', 'claude'], claudeFile(enfRoot, 'Write', path.join(enfRoot, srcRel))), false, srcRel, 'committed downgrade');

  const obsRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/upgrade' });
  writeRel(obsRoot, 'agents/gate-modes.json', modeJson('enforce'));
  assertAllowed(runMain(['--via', 'claude'], claudeFile(obsRoot, 'Write', path.join(obsRoot, srcRel))), 'unstaged upgrade');
  git(obsRoot, ['add', 'agents/gate-modes.json']);
  assertAllowed(runMain(['--via', 'agy'], agyFile(obsRoot, 'write_file', path.join(obsRoot, srcRel))), 'staged upgrade');
  git(obsRoot, ['commit', '-m', 'chore: try upgrade']);
  assertAllowed(runMain(['--via', 'claude'], claudeFile(obsRoot, 'Write', path.join(obsRoot, srcRel))), 'committed upgrade');
  assert.ok(readLog(obsRoot).every((e) => e.mode === 'observe' && e.decision === 'allow'));
});

test('REQ-HRN-063 untracked .test-first-bypass allows matching writes with a reason and rejects entries without a reason', (t) => {
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/bypass' });
  writeRel(
    root,
    '.test-first-bypass',
    '# comment\n\ntools/demo/src/no-sep.ts\ntools/demo/src/empty.ts --\ntools/demo/src/blank.ts --   \ntools/demo/src/refactored/*.ts -- pure rename\ntools/demo/src/**/app.ts -- nested refactor\n',
  );

  const okRel = 'tools/demo/src/refactored/util.ts';
  assertAllowed(runMain(['--via', 'claude'], claudeFile(root, 'Write', path.join(root, okRel))), 'bypassed claude write');
  assertAllowed(runMain(['--via', 'agy'], agyFile(root, 'edit_file', path.join(root, okRel))), 'bypassed agy edit');
  assertAllowed(runMain(['--via', 'claude'], claudeFile(root, 'Write', path.join(root, 'tools/demo/src/app.ts'))), 'bypass **/ zero-seg');
  assertAllowed(runMain(['--via', 'claude'], claudeFile(root, 'Write', path.join(root, 'tools/demo/src/sub/app.ts'))), 'bypass **/ nested');
  for (const deniedRel of [
    'tools/demo/src/no-sep.ts',
    'tools/demo/src/empty.ts',
    'tools/demo/src/blank.ts',
    'tools/demo/src/unmatched.ts',
    'tools/demo/src/evil-app.ts',
  ]) {
    assertDenied(runMain(['--via', 'claude'], claudeFile(root, 'Write', path.join(root, deniedRel))), false, deniedRel, `bypass rejected ${deniedRel}`);
  }

  const log = readLog(root);
  assert.equal(log.length, 9);
  for (const e of log.slice(0, 2)) assert.deepEqual([e.decision, e.bypassReason], ['bypass', 'pure rename']);
  for (const e of log.slice(2, 4)) assert.deepEqual([e.decision, e.bypassReason], ['bypass', 'nested refactor']);
  for (const e of log.slice(4)) assert.deepEqual([e.decision, e.bypassReason], ['deny', null]);
});

test('REQ-HRN-064 REQ-HRN-044 isolates logs per git worktree and never leaks planted sentinels in 81 generated cases', (t) => {
  const mainRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/main-side' });
  const wtParent = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-wt-')));
  t.after(() => fs.rmSync(wtParent, { recursive: true, force: true }));
  const wtRoot = path.join(wtParent, 'wt');
  git(mainRoot, ['worktree', 'add', '-b', 'feature/wt-side', wtRoot]);

  assertAllowed(runMain(['--via', 'agy'], agyFile(wtRoot, 'write_file', path.join(wtRoot, 'tools/demo/src/wt.ts'))), 'worktree write');
  assert.equal(readLog(mainRoot).length, 0, 'worktree write must not log in main git dir');
  const wtLog = readLog(wtRoot);
  assert.equal(wtLog.length, 1);
  assert.deepEqual([wtLog[0].branch, wtLog[0].path], ['feature/wt-side', 'tools/demo/src/wt.ts']);

  const rand = mulberry32(20261212);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
  const word = (): string => Math.floor(rand() * 2 ** 32).toString(36);
  const workspaces = ['packages/core', 'apps/desktop', 'tools/demo'] as const;
  const sentinels: string[] = [];

  for (let i = 0; i < 81; i++) {
    const rel = `${pick(workspaces)}/src/f${i}.ts`;
    const full = path.join(mainRoot, ...rel.split('/'));
    const bodyTok = `sentinel-body-${i}-${word()}`;
    const emailTok = `u${i}${word()}` + AT + 'corp-mail.io';
    const macTok = SLASH + 'Users' + SLASH + `mac${i}${word()}`;
    const winTok = 'C:' + BSL + 'Users' + BSL + `win${i}${word()}`;
    sentinels.push(bodyTok, emailTok, macTok, winTok);

    const content = `// ${bodyTok} ${emailTok} ${macTok} ${winTok}\nexport const v = ${i};\n`;
    const cmd = `echo "${bodyTok} ${emailTok} ${macTok} ${winTok}" > ${rel}`;
    const kind = i % 9;
    let res: HookResult;
    if (kind === 0) res = runMain(['--via', 'claude'], claudeFile(mainRoot, 'Write', full, content));
    else if (kind === 1) res = runMain(['--via', 'claude'], claudeFile(mainRoot, 'Edit', full, content));
    else if (kind === 2) res = runMain([], cursorWrite(mainRoot, full, content, emailTok, `${macTok}/t.jsonl`));
    else if (kind === 3) res = runMain([], cli2File(mainRoot, 'write_file', full, content, `${winTok}${BSL}t.jsonl`));
    else if (kind === 4) res = runMain(['--via', 'agy'], agyFile(mainRoot, 'write_file', full, content, `${macTok}/a.jsonl`));
    else {
      const [, argv, , stdin] = shellPayloads(mainRoot, cmd, emailTok)[kind - 5];
      res = runMain(argv, stdin);
    }
    assertAllowed(res, `property case ${i}`);
  }

  assert.equal(readLog(mainRoot).length, 81);
  const rawLog = fs.readFileSync(logFilePath(mainRoot), 'utf8');
  for (const s of sentinels) assert.ok(!rawLog.includes(s), `planted sentinel leaked into log: ${s}`);
});

test('REQ-HRN-012 REQ-HRN-044 fails open on malformed stdin and read errors with sanitized stderr', () => {
  const badInputs: Array<string | (() => string)> = [
    `{ "email": "${PLANTED_EMAIL}", "mac": "${PLANTED_MAC_HOME}/x", "win": "${PLANTED_WIN_HOME}${BSL}y", bad`,
    '',
    '[]',
    () => {
      throw new Error(`stdin boom ${PLANTED_EMAIL} ${PLANTED_MAC_HOME}/f ${PLANTED_WIN_HOME}${BSL}g`);
    },
  ];
  for (const argv of [['--via', 'agy'], ['--via', 'claude'], ['--via', 'cursor'], []]) {
    for (const bad of badInputs) {
      const res = runMain(argv, bad);
      assert.equal(res.exitCode, 0, `fail-open exit 0 for argv=${j(argv)}`);
      assert.equal(res.stdout, '', `fail-open empty stdout for argv=${j(argv)}`);
      assert.ok(res.stderr.length > 0, `fail-open stderr error report for argv=${j(argv)}`);
      for (const s of [PLANTED_EMAIL, PLANTED_MAC_HOME, PLANTED_WIN_HOME]) assert.ok(!res.stderr.includes(s), `stderr leaked ${s}`);
    }
  }
});

test('REQ-HRN-061 recognizes Claude Code PowerShell tool writes in observe and enforce and allows read-only PowerShell commands', (t) => {
  const srcRel = 'tools/demo/src/app.ts';
  const psPayload = (cwd: string, command: string): string =>
    j({ hook_event_name: 'PreToolUse', session_id: 'cc-1', cwd, tool_name: 'PowerShell', tool_input: { command } });

  const obsRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/ps-obs' });
  assertAllowed(runMain(['--via', 'claude'], psPayload(obsRoot, `echo x > ${srcRel}`)), 'observe PowerShell write');
  const obsLog = readLog(obsRoot);
  assert.equal(obsLog.length, 1, 'observe PowerShell write must be logged');
  assert.deepEqual([obsLog[0].mode, obsLog[0].decision, obsLog[0].path], ['observe', 'allow', srcRel]);

  const enfRoot = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/ps-enf' });
  assertDenied(runMain(['--via', 'claude'], psPayload(enfRoot, `echo x > ${srcRel}`)), false, srcRel, 'enforce PowerShell write');
  const enfLog = readLog(enfRoot);
  assert.equal(enfLog.length, 1);
  assert.deepEqual([enfLog[0].mode, enfLog[0].decision, enfLog[0].path], ['enforce', 'deny', srcRel]);

  assertAllowed(runMain(['--via', 'claude'], psPayload(enfRoot, `cat ${srcRel}`)), 'enforce PowerShell read-only');
  assert.equal(readLog(enfRoot).length, 1, 'read-only PowerShell command must not log');
});

test('REQ-HRN-061 REQ-HRN-287 ignores inherited GIT_* env vars including mixed-case Windows keys', (t) => {
  const outer = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/outer' });
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/inner' });
  const saved = {
    GIT_DIR: process.env.GIT_DIR,
    GIT_WORK_TREE: process.env.GIT_WORK_TREE,
    Git_Index_File: process.env.Git_Index_File,
    GIT_PREFIX: process.env.GIT_PREFIX,
  };
  process.env.GIT_DIR = path.join(outer, '.git');
  process.env.GIT_WORK_TREE = outer;
  process.env.Git_Index_File = path.join(outer, '.git', 'index');
  process.env.GIT_PREFIX = '';
  try {
    assert.deepEqual(cleanGitEnv({ GIT_DIR: '/a', Git_Index_File: '/b', git_prefix: '', PATH: '/bin' }), { PATH: '/bin' });
    assert.equal(gitDir(root), path.resolve(root, '.git'));
    assert.equal(gitCommonDir(root), path.resolve(root, '.git'));
    assertDenied(
      runMain(['--via', 'claude'], claudeFile(root, 'Write', path.join(root, 'tools/demo/src/app.ts'))),
      false,
      'tools/demo/src/app.ts',
      'enforce under GIT_*',
    );
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

// Cross-checkout writes: a session whose cwd is one checkout writes a source file that another
// checkout of the same repository holds (a mission worktree under the main checkout's
// .scratch/worktrees/, or one beside it). The hook judges the write in the checkout that holds
// the written file: its root, merge base, mode, tests, bypass file and git dir.

const WT_SRC = 'tools/demo/src/app.ts';
type CrossCase = [label: string, argv: string[], viaAgy: boolean, stdin: string];
const posix = (p: string): string => p.split(path.sep).join('/');

function makeMainWithWorktree(
  t: { after: (fn: () => void) => void },
  opts: { baseGate: string; mainGate?: string; layout?: 'inside' | 'beside' },
): { mainRoot: string; wtRoot: string } {
  const mainRoot = makeRepo(t, { gateModes: opts.baseGate, files: { '.gitignore': '.scratch/\n' } });
  let wtRoot = path.join(mainRoot, '.scratch', 'worktrees', 'm1');
  if (opts.layout === 'beside') {
    const parent = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-wt-')));
    t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
    wtRoot = path.join(parent, 'm1');
  }
  fs.mkdirSync(path.dirname(wtRoot), { recursive: true });
  git(mainRoot, ['worktree', 'add', '-b', 'feature/m1', wtRoot]);
  if (opts.mainGate !== undefined) {
    writeRel(mainRoot, 'agents/gate-modes.json', opts.mainGate);
    git(mainRoot, ['commit', '-am', 'chore: move the main checkout gate']);
    git(mainRoot, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  }
  return { mainRoot, wtRoot };
}

// Payloads with `cwd` set to one checkout and a target in `targetRoot`. `all` adds Edit,
// agent CLI 2.x, absolute shell paths, `cp` and `git -C <dir> restore` to the core set.
function crossCases(cwd: string, targetRoot: string, srcRel: string, all = true): CrossCase[] {
  const full = path.join(targetRoot, ...srcRel.split('/'));
  const rel = posix(path.relative(cwd, full));
  const cases: CrossCase[] = [
    ['claude Write', ['--via', 'claude'], false, claudeFile(cwd, 'Write', full)],
    ['cursor Write', ['--via', 'cursor'], false, cursorWrite(cwd, full)],
    ['agy write_file', ['--via', 'agy'], true, agyFile(cwd, 'write_file', full)],
  ];
  const cmds = [`echo x > ${rel}`];
  if (all) {
    cases.push(['claude Edit', ['--via', 'claude'], false, claudeFile(cwd, 'Edit', full)], ['cli2 write_file', [], false, cli2File(cwd, 'write_file', full)]);
    cmds.push(`echo x > ${posix(full)}`, `cp README.md ${rel}`, `git -C ${posix(path.relative(cwd, targetRoot))} restore ${srcRel}`);
  }
  for (const cmd of cmds) {
    for (const [label, argv, viaAgy, stdin] of shellPayloads(cwd, cmd)) cases.push([`${label}: ${cmd}`, argv, viaAgy, stdin]);
  }
  return cases;
}

test('REQ-HRN-061 REQ-HRN-062 REQ-HRN-064 denies in enforce a source write from the main checkout into a linked worktree and logs it in the worktree git dir', (t) => {
  for (const layout of ['inside', 'beside'] as const) {
    const { mainRoot, wtRoot } = makeMainWithWorktree(t, { baseGate: modeJson('enforce'), layout });
    // A requirement-named test on the main checkout's disk belongs to another checkout.
    writeRel(mainRoot, 'tools/demo/test/main-only.test.ts', "test('REQ-HRN-061 main checkout only', () => {});\n");
    const cases = crossCases(mainRoot, wtRoot, WT_SRC, layout === 'inside');
    for (const [label, argv, viaAgy, stdin] of cases) assertDenied(runMain(argv, stdin), viaAgy, WT_SRC, `${layout} ${label}`);
    const wtLog = readLog(wtRoot);
    assert.equal(wtLog.length, cases.length, `${layout}: one worktree log line per write`);
    for (const e of wtLog) assert.deepEqual([e.mode, e.decision, e.branch, e.path, e.bypassReason], ['enforce', 'deny', 'feature/m1', WT_SRC, null]);
    assert.equal(readLog(mainRoot).length, 0, `${layout}: the main checkout git dir gets no log line`);
  }
});

test('REQ-HRN-061 REQ-HRN-064 denies in enforce a source write from a linked worktree into the main checkout and logs it in the main git dir', (t) => {
  for (const layout of ['inside', 'beside'] as const) {
    const { mainRoot, wtRoot } = makeMainWithWorktree(t, { baseGate: modeJson('enforce'), layout });
    // The worktree branch's requirement-named test opens only the worktree's own workspace.
    writeRel(wtRoot, 'tools/demo/test/app.test.ts', "test('REQ-HRN-061 worktree only', () => {});\n");
    git(wtRoot, ['add', 'tools/demo/test/app.test.ts']);
    git(wtRoot, ['commit', '-m', 'test: add REQ-HRN-061 in the worktree']);
    const cases = crossCases(wtRoot, mainRoot, WT_SRC, layout === 'inside');
    for (const [label, argv, viaAgy, stdin] of cases) assertDenied(runMain(argv, stdin), viaAgy, WT_SRC, `${layout} ${label}`);
    const mainLog = readLog(mainRoot);
    assert.equal(mainLog.length, cases.length, `${layout}: one main log line per write`);
    for (const e of mainLog) assert.deepEqual([e.mode, e.decision, e.branch, e.path, e.bypassReason], ['enforce', 'deny', 'main', WT_SRC, null]);
    assert.equal(readLog(wtRoot).length, 0, `${layout}: the worktree git dir gets no log line`);
  }
});

test('REQ-HRN-061 allows a source write from the main checkout into a linked worktree whose branch has a requirement-named test committed, staged or on disk', (t) => {
  const testRel = 'tools/demo/test/app.test.ts';
  const body = "test('REQ-HRN-061 worktree test', () => {});\n";
  const scenarios: Array<[string, (wt: string) => void]> = [
    [
      'committed',
      (wt) => {
        writeRel(wt, testRel, body);
        git(wt, ['add', testRel]);
        git(wt, ['commit', '-m', 'test: add REQ-HRN-061 in the worktree']);
      },
    ],
    [
      'staged',
      (wt) => {
        writeRel(wt, testRel, body);
        git(wt, ['add', testRel]);
      },
    ],
    ['on disk', (wt) => writeRel(wt, testRel, body)],
  ];
  for (const [name, setup] of scenarios) {
    const { mainRoot, wtRoot } = makeMainWithWorktree(t, { baseGate: modeJson('enforce') });
    setup(wtRoot);
    for (const [label, argv, , stdin] of crossCases(mainRoot, wtRoot, WT_SRC, name === 'committed')) assertAllowed(runMain(argv, stdin), `${name} ${label}`);
    assert.equal(readLog(wtRoot).length, 0, `${name}: an unlocked write writes no worktree log line`);
    assert.equal(readLog(mainRoot).length, 0, `${name}: an unlocked write writes no main log line`);
  }
});

test('REQ-HRN-062 takes the mode for a write into a linked worktree from the worktree merge base, not from the main checkout HEAD', (t) => {
  const enf = makeMainWithWorktree(t, { baseGate: modeJson('enforce'), mainGate: modeJson('observe') });
  const enfCases = crossCases(enf.mainRoot, enf.wtRoot, WT_SRC, false);
  for (const [label, argv, viaAgy, stdin] of enfCases) assertDenied(runMain(argv, stdin), viaAgy, WT_SRC, `worktree enforce, main observe: ${label}`);
  const enfLog = readLog(enf.wtRoot);
  assert.equal(enfLog.length, enfCases.length);
  for (const e of enfLog) assert.deepEqual([e.mode, e.decision, e.branch, e.path], ['enforce', 'deny', 'feature/m1', WT_SRC]);
  assert.equal(readLog(enf.mainRoot).length, 0);

  const obs = makeMainWithWorktree(t, { baseGate: modeJson('observe'), mainGate: modeJson('enforce') });
  const obsCases = crossCases(obs.mainRoot, obs.wtRoot, WT_SRC, false);
  for (const [label, argv, , stdin] of obsCases) assertAllowed(runMain(argv, stdin), `worktree observe, main enforce: ${label}`);
  const obsLog = readLog(obs.wtRoot);
  assert.equal(obsLog.length, obsCases.length, 'each observed write logs one worktree line');
  for (const e of obsLog) assert.deepEqual([e.mode, e.decision, e.branch, e.path], ['observe', 'allow', 'feature/m1', WT_SRC]);
  assertDenied(runMain(['--via', 'claude'], claudeFile(obs.mainRoot, 'Write', path.join(obs.mainRoot, WT_SRC))), false, WT_SRC, 'main checkout own write');
  const mainLog = readLog(obs.mainRoot);
  assert.equal(mainLog.length, 1, 'only the main checkout own write logs in the main git dir');
  assert.deepEqual([mainLog[0].mode, mainLog[0].decision, mainLog[0].branch], ['enforce', 'deny', 'main']);
});

test('REQ-HRN-063 reads .test-first-bypass from the root of the linked worktree that holds the written file, not from the main checkout', (t) => {
  const { mainRoot, wtRoot } = makeMainWithWorktree(t, { baseGate: modeJson('enforce') });
  writeRel(mainRoot, '.test-first-bypass', '**/app.ts -- main checkout entry\n');
  const cases = crossCases(mainRoot, wtRoot, WT_SRC, false);
  for (const [label, argv, viaAgy, stdin] of cases) assertDenied(runMain(argv, stdin), viaAgy, WT_SRC, `main checkout bypass only: ${label}`);

  writeRel(wtRoot, '.test-first-bypass', 'tools/demo/src/*.ts -- worktree refactor\n');
  for (const [label, argv, , stdin] of cases) assertAllowed(runMain(argv, stdin), `worktree bypass: ${label}`);

  const log = readLog(wtRoot);
  assert.equal(log.length, 2 * cases.length);
  for (const e of log.slice(0, cases.length)) assert.deepEqual([e.decision, e.bypassReason, e.path], ['deny', null, WT_SRC]);
  for (const e of log.slice(cases.length)) assert.deepEqual([e.decision, e.bypassReason, e.path], ['bypass', 'worktree refactor', WT_SRC]);
  assert.equal(readLog(mainRoot).length, 0, 'the main checkout git dir gets no log line');
});

test('REQ-SEC-164 REQ-HRN-071 REQ-HRN-044 REQ-HRN-061 test-first skips credential, symlinked, oversized, and Windows-device patch files without reading credential contents and emits sanitized stderr warnings', (t) => {
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/patch-guard' });
  const top = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tf-patch-')));
  t.after(() => fs.rmSync(top, { recursive: true, force: true, maxRetries: 5 }));

  const fakeHome = path.join(top, 'synth-home');
  fs.mkdirSync(path.join(fakeHome, '.aws'), { recursive: true });
  const linkHome = path.join(top, 'alias-home');
  fs.symlinkSync(fakeHome, linkHome, process.platform === 'win32' ? 'junction' : 'dir');

  const env = { HOME: fakeHome, USERPROFILE: fakeHome };
  const fakeDiff = '--- a/tools/demo/src/secret.ts\n+++ b/tools/demo/src/secret.ts\n@@ -1 +1 @@\n-old\n+new\n';

  // Plant fake diff headers inside synthetic credential files (direct home, parent-symlinked home, and repo .env)
  const awsCreds = path.join(fakeHome, '.aws', 'credentials');
  fs.writeFileSync(awsCreds, fakeDiff, 'utf8');
  fs.writeFileSync(path.join(fakeHome, '.npmrc'), fakeDiff, 'utf8');
  const symNpmrc = path.join(linkHome, '.npmrc');
  writeRel(root, '.env', fakeDiff);

  // Plant a non-credential symlinked patch file and an oversized (> 1 MiB) patch file
  const outsidePatch = path.join(top, 'outside.patch');
  fs.writeFileSync(outsidePatch, fakeDiff, 'utf8');
  const symPatch = path.join(root, 'sym.patch');
  try {
    fs.symlinkSync(outsidePatch, symPatch, 'file');
  } catch (err) {
    if (process.platform !== 'win32' || (err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
    const junctionDir = path.join(top, 'junction-dir');
    fs.mkdirSync(junctionDir, { recursive: true });
    fs.symlinkSync(junctionDir, symPatch, 'junction');
  }

  const hugePatchPath = path.join(root, 'huge.patch');
  const hugePayload = Buffer.concat([
    Buffer.from(`# ${'x'.repeat(1024 * 1024 + 64)}\n`),
    Buffer.from('--- a/tools/demo/src/big.ts\n+++ b/tools/demo/src/big.ts\n@@ -1 +1 @@\n-old\n+new\n'),
  ]);
  fs.writeFileSync(hugePatchPath, hugePayload);

  // Normal small regular patch file stays enforced
  writeRel(root, 'ok.patch', '--- a/tools/demo/src/app.ts\n+++ b/tools/demo/src/app.ts\n@@ -1 +1 @@\n-old\n+new\n');

  const claudeCmd = (command: string): HookResult =>
    runMain(['--via', 'claude'], j({ hook_event_name: 'PreToolUse', session_id: 'cc-1', cwd: root, tool_name: 'Bash', tool_input: { command } }), env);
  const agyCmd = (command: string): HookResult =>
    runMain(['--via', 'agy'], j({ ...agyMeta(root), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: command } } }), env);

  const skippedCases: Array<[string, string, RegExp]> = [
    ['git apply home ~/.aws/credentials', `git apply "${posix(awsCreds)}"`, /credential/i],
    ['patch -i home ~/.aws/credentials', `patch -p1 -i "${posix(awsCreds)}"`, /credential/i],
    ['git apply parent-symlinked ~/.npmrc', `git apply "${posix(symNpmrc)}"`, /credential/i],
    ['patch -i parent-symlinked ~/.npmrc', `patch -p1 -i "${posix(symNpmrc)}"`, /credential/i],
    ['git apply repo .env', 'git apply .env', /credential/i],
    ['git apply symlinked patch', 'git apply sym.patch', /symlink|non-regular/i],
    ['git apply oversized > 1 MiB patch', 'git apply huge.patch', /oversized|size|1\s*MiB|1048576|1,048,576/i],
    ['git apply Windows reserved device NUL', 'git apply NUL', /device/i],
    ['git apply Windows extended device namespace', "git apply '\\\\.\\NUL'", /device/i],
  ];

  for (const [label, command, reasonRe] of skippedCases) {
    for (const [harness, res] of [
      ['claude', claudeCmd(command)],
      ['agy', agyCmd(command)],
    ] as const) {
      assert.equal(res.exitCode, 0, `${harness} ${label}: must not read or deny on skipped patch file (stderr=${res.stderr})`);
      assert.equal(res.stdout, '', `${harness} ${label}: must emit empty stdout`);
      assert.match(res.stderr, reasonRe, `${harness} ${label}: expected skip-class warning on stderr; got ${JSON.stringify(res.stderr)}`);
      assert.match(res.stderr, /npm run check/, `${harness} ${label}: warning must include npm run check action; got ${JSON.stringify(res.stderr)}`);
      for (const secret of [fakeHome, linkHome, top, root]) {
        assert.equal(res.stderr.includes(secret), false, `${harness} ${label}: stderr must not leak path ${secret}`);
      }
    }
  }

  assert.equal(readLog(root).length, 0, 'skipped patch files must not trigger source-file enforcement logs');

  // Missing patch file stays silent (normal enoent produces no stderr warning)
  assertAllowed(claudeCmd('git apply nonexistent.patch'), 'missing patch file stays silent');

  // Normal small regular patch file still enforces as expected
  assertDenied(claudeCmd('git apply ok.patch'), false, 'tools/demo/src/app.ts', 'regular patch file still denied under claude');
  assertDenied(agyCmd('git apply ok.patch'), true, 'tools/demo/src/app.ts', 'regular patch file still denied under agy');
});

test('REQ-HRN-064 sameCommonDir treats zero inodes as non-identifying for distinct paths while keeping lexical equality intact (#283)', () => {
  const same = sameCommonDirFn();
  const zeroInoStat = (): StatId => ({ dev: 7n, ino: 0n });
  assert.equal(
    same('D:\\repo-a\\.git', 'D:\\repo-b\\.git', { platform: 'win32', realpath: identity, stat: zeroInoStat }),
    false,
    'win32 distinct paths with ino === 0n must not collapse to one repository',
  );
  assert.equal(
    same('/mnt/share/repo-a/.git', '/mnt/share/repo-b/.git', { platform: 'linux', realpath: identity, stat: zeroInoStat }),
    false,
    'POSIX distinct paths with ino === 0n must not collapse to one repository',
  );
  assert.equal(
    same('D:\\repo-a\\.git', 'd:/repo-a/.git/', { platform: 'win32', realpath: identity, stat: zeroInoStat }),
    true,
    'lexically equal paths on win32 still match even when stat reports ino === 0n',
  );
  assert.equal(
    same('/mnt/share/repo-a/.git', '/mnt/share/repo-a/.git', { platform: 'linux', realpath: identity, stat: zeroInoStat }),
    true,
    'lexically equal paths on POSIX still match even when stat reports ino === 0n',
  );
});

test('REQ-HRN-061 REQ-HRN-064 REQ-HRN-071 REQ-HRN-044 test-first preserves enforce denials and emits sanitized stderr diagnostics when appendLog fails across observe, enforce, bypass, and unknown-tool (#375)', (t) => {
  const assertLogDiag = (stderr: string, label: string): void => {
    assert.ok(stderr.length > 0, `${label}: expected sanitized log diagnostic on stderr`);
    assert.match(stderr, /\.git\/viewsesh|viewsesh/i, `${label}: diagnostic must name .git/viewsesh`);
    assert.match(stderr, /npm run check/, `${label}: diagnostic must direct npm run check retest`);
    for (const secret of [PLANTED_EMAIL, PLANTED_MAC_HOME, PLANTED_WIN_HOME]) {
      assert.equal(stderr.includes(secret), false, `${label}: stderr must not leak ${secret}`);
    }
    const home = os.homedir();
    if (home.length > 4) {
      assert.equal(stderr.includes(home), false, `${label}: stderr must not leak os.homedir()`);
    }
  };

  // 1. Enforce mode with <gitDir>/viewsesh/test-first.jsonl replaced by a directory so appendFileSync fails on all OSes
  const enfRoot = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/log-fail-enf' });
  fs.mkdirSync(logFilePath(enfRoot), { recursive: true });
  writeRel(enfRoot, '.test-first-bypass', 'tools/demo/src/bypassed.ts -- intentional bypass\n');

  const srcRel = 'tools/demo/src/app.ts';
  const srcFull = path.join(enfRoot, ...srcRel.split('/'));

  // Claude Code enforce deny stays exit 2 + deny JSON + sanitized log diagnostic on stderr
  const ccEnf = runMain(['--via', 'claude'], claudeFile(enfRoot, 'Write', srcFull));
  assert.equal(ccEnf.exitCode, 2, `claude enforce must still exit 2 when appendLog fails (stderr=${ccEnf.stderr})`);
  assert.ok(ccEnf.stdout.length > 0, 'claude enforce must still emit deny JSON');
  assert.equal((JSON.parse(ccEnf.stdout) as Record<string, unknown>).permission, 'deny');
  assert.ok(ccEnf.stderr.includes(srcRel), 'claude enforce stderr must include blocked source path');
  assertLogDiag(ccEnf.stderr, 'claude enforce');

  // Cursor enforce deny stays exit 2 + deny JSON + sanitized log diagnostic on stderr
  const curEnf = runMain(['--via', 'cursor'], cursorWrite(enfRoot, srcFull));
  assert.equal(curEnf.exitCode, 2, `cursor enforce must still exit 2 when appendLog fails (stderr=${curEnf.stderr})`);
  assert.ok(curEnf.stdout.length > 0, 'cursor enforce must still emit deny JSON');
  assert.equal((JSON.parse(curEnf.stdout) as Record<string, unknown>).permission, 'deny');
  assert.ok(curEnf.stderr.includes(srcRel), 'cursor enforce stderr must include blocked source path');
  assertLogDiag(curEnf.stderr, 'cursor enforce');

  // Antigravity enforce deny stays exit 0 + exact protojson deny + sanitized log diagnostic on stderr
  const agyEnf = runMain(['--via', 'agy'], agyFile(enfRoot, 'write_file', srcFull));
  assert.equal(agyEnf.exitCode, 0, 'agy enforce must exit 0');
  assert.ok(agyEnf.stdout.length > 0, 'agy enforce must still emit deny protojson when appendLog fails');
  const parsedAgy = JSON.parse(agyEnf.stdout) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsedAgy).sort(), ['decision', 'reason']);
  assert.equal(parsedAgy.decision, 'deny');
  assert.ok(String(parsedAgy.reason).includes(srcRel));
  assertLogDiag(agyEnf.stderr, 'agy enforce');

  // Bypass path still allows with exit 0 + empty stdout + sanitized log diagnostic on stderr
  const bypassRes = runMain(['--via', 'claude'], claudeFile(enfRoot, 'Write', path.join(enfRoot, 'tools/demo/src/bypassed.ts')));
  assert.equal(bypassRes.exitCode, 0, 'bypass must stay exit 0 when appendLog fails');
  assert.equal(bypassRes.stdout, '', 'bypass must keep empty stdout');
  assertLogDiag(bypassRes.stderr, 'bypass');

  // Unknown-tool path still allows with exit 0 + empty stdout + sanitized log diagnostic on stderr
  const unknownPayload = j({
    hook_event_name: 'PreToolUse',
    cwd: enfRoot,
    tool_name: 'apply_patch_v9',
    tool_input: { file_path: path.join(enfRoot, 'tools/demo/src/unknown.ts') },
  });
  const unknownRes = runMain(['--via', 'claude'], unknownPayload);
  assert.equal(unknownRes.exitCode, 0, 'unknown-tool must stay exit 0 when appendLog fails');
  assert.equal(unknownRes.stdout, '', 'unknown-tool must keep empty stdout');
  assertLogDiag(unknownRes.stderr, 'unknown-tool');

  // 2. Observe mode still allows with exit 0 + empty stdout + sanitized log diagnostic on stderr
  const obsRoot = makeRepo(t, { gateModes: modeJson('observe'), branch: 'feature/log-fail-obs' });
  fs.mkdirSync(logFilePath(obsRoot), { recursive: true });
  const obsRes = runMain(['--via', 'agy'], agyFile(obsRoot, 'write_file', path.join(obsRoot, srcRel)));
  assert.equal(obsRes.exitCode, 0, 'observe must stay exit 0 when appendLog fails');
  assert.equal(obsRes.stdout, '', 'observe must keep empty stdout');
  assertLogDiag(obsRes.stderr, 'observe');
});

test('REQ-HRN-071 REQ-HRN-044 REQ-SEC-164 REQ-HRN-061 test-first reports sanitized stderr warnings for disallowed, non-regular, unreadable, and symlink-loop patch arguments without leaking paths', async (t) => {
  const root = makeRepo(t, { gateModes: modeJson('enforce'), branch: 'feature/patch-validators' });
  const okPatchBody = '--- a/tools/demo/src/app.ts\n+++ b/tools/demo/src/app.ts\n@@ -1 +1 @@\n-old\n+new\n';
  writeRel(root, 'ok.patch', okPatchBody);
  fs.mkdirSync(path.join(root, 'subdir'), { recursive: true });
  writeRel(root, 'notadir.txt', 'regular file\n');
  const env: Record<string, string | undefined> = {};

  const claudePayload = (command: string): string =>
    j({ hook_event_name: 'PreToolUse', session_id: 'cc-1', cwd: root, tool_name: 'Bash', tool_input: { command } });
  const agyPayload = (command: string): string => j({ ...agyMeta(root), toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: command } } });

  // a. canReadPatch returning false emits sanitized disallowed warning
  const disallowed = runTestFirst(claudePayload('git apply ok.patch'), env, ['--via', 'claude'], () => false);
  assert.equal(disallowed.exitCode, 0, 'disallowed patch must exit 0');
  assert.equal(disallowed.stdout, '', 'disallowed patch must emit empty stdout');
  assert.match(disallowed.stderr, /REQ-HRN-071/);
  assert.match(disallowed.stderr, /disallowed/i);
  assert.match(disallowed.stderr, /npm run check/);
  assert.equal(disallowed.stderr.includes(root), false, 'disallowed warning must not leak repo root');
  assert.equal(disallowed.stderr.includes('ok.patch'), false, 'disallowed warning must not leak patch name');

  // b. non-regular patch argument (directory) emits sanitized non-regular warning
  for (const [harness, res] of [
    ['claude', runTestFirst(claudePayload('git apply subdir'), env, ['--via', 'claude'])],
    ['agy', runTestFirst(agyPayload('git apply subdir'), env, ['--via', 'agy'])],
  ] as const) {
    assert.equal(res.exitCode, 0, `${harness} non-regular patch must exit 0`);
    assert.equal(res.stdout, '', `${harness} non-regular patch must emit empty stdout`);
    assert.match(res.stderr, /REQ-HRN-071/, `${harness} non-regular warning must cite REQ-HRN-071`);
    assert.match(res.stderr, /non-regular/i, `${harness} non-regular warning must describe non-regular file`);
    assert.match(res.stderr, /npm run check/, `${harness} non-regular warning must include npm run check action`);
    assert.equal(res.stderr.includes(root), false, `${harness} non-regular warning must not leak repo root`);
    assert.equal(res.stderr.includes('subdir'), false, `${harness} non-regular warning must not leak subdir name`);
  }

  // c. io unreadable patch file (POSIX ENOTDIR, plus non-root POSIX EACCES) emits sanitized errno code without leaking paths
  await t.test('POSIX ENOTDIR unreadable patch file', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: ENOTDIR traversal on non-directory path is POSIX-only (REQ-BLD-080)');
      return;
    }
    for (const [harness, res] of [
      ['claude', runTestFirst(claudePayload('git apply notadir.txt/sub.patch'), env, ['--via', 'claude'])],
      ['agy', runTestFirst(agyPayload('git apply notadir.txt/sub.patch'), env, ['--via', 'agy'])],
    ] as const) {
      assert.equal(res.exitCode, 0, `${harness} ENOTDIR patch must exit 0`);
      assert.equal(res.stdout, '', `${harness} ENOTDIR patch must emit empty stdout`);
      assert.match(res.stderr, /REQ-HRN-071/, `${harness} ENOTDIR warning must cite REQ-HRN-071`);
      assert.match(res.stderr, /unreadable patch file \(ENOTDIR\)/, `${harness} ENOTDIR warning must report sanitized ENOTDIR code`);
      assert.match(res.stderr, /npm run check/, `${harness} ENOTDIR warning must include npm run check action`);
      for (const leak of [root, 'notadir.txt', 'sub.patch']) {
        assert.equal(res.stderr.includes(leak), false, `${harness} ENOTDIR warning must not leak ${leak}`);
      }
    }
  });

  await t.test('POSIX EACCES unreadable patch file', (ctx) => {
    if (process.platform === 'win32') {
      ctx.skip('win32: chmod 0o000 EACCES semantics are POSIX-only (REQ-BLD-080)');
      return;
    }
    if (typeof process.getuid === 'function' && process.getuid() === 0) {
      ctx.skip('posix-root: uid 0 bypasses chmod 0o000 EACCES (REQ-BLD-080)');
      return;
    }
    const noAccessPath = writeRel(root, 'noaccess.patch', okPatchBody);
    fs.chmodSync(noAccessPath, 0o000);
    ctx.after(() => {
      try {
        fs.chmodSync(noAccessPath, 0o600);
      } catch {
        // Already removed or restored.
      }
    });
    for (const [harness, res] of [
      ['claude', runTestFirst(claudePayload('git apply noaccess.patch'), env, ['--via', 'claude'])],
      ['agy', runTestFirst(agyPayload('git apply noaccess.patch'), env, ['--via', 'agy'])],
    ] as const) {
      assert.equal(res.exitCode, 0, `${harness} EACCES patch must exit 0`);
      assert.equal(res.stdout, '', `${harness} EACCES patch must emit empty stdout`);
      assert.match(res.stderr, /REQ-HRN-071/, `${harness} EACCES warning must cite REQ-HRN-071`);
      assert.match(res.stderr, /unreadable patch file \(EACCES\)/, `${harness} EACCES warning must report sanitized EACCES code`);
      assert.match(res.stderr, /npm run check/, `${harness} EACCES warning must include npm run check action`);
      for (const leak of [root, 'noaccess.patch']) {
        assert.equal(res.stderr.includes(leak), false, `${harness} EACCES warning must not leak ${leak}`);
      }
    }
  });

  // d. symlink loop emits sanitized warning citing REQ-SEC-164 and continues scanning subsequent patch args
  await t.test('symlink loop patch argument warns and continues scanning', (ctx) => {
    const loopA = path.join(root, 'loopA');
    const loopB = path.join(root, 'loopB');
    try {
      fs.symlinkSync(loopB, loopA, 'file');
      fs.symlinkSync(loopA, loopB, 'file');
    } catch (err) {
      if (process.platform === 'win32' && (err as NodeJS.ErrnoException).code === 'EPERM') {
        ctx.skip('win32: unprivileged file symlink creation returned EPERM (REQ-BLD-080)');
        return;
      }
      throw err;
    }

    for (const [harness, res] of [
      ['claude', runTestFirst(claudePayload('git apply loopA'), env, ['--via', 'claude'])],
      ['agy', runTestFirst(agyPayload('git apply loopA'), env, ['--via', 'agy'])],
    ] as const) {
      assert.equal(res.exitCode, 0, `${harness} symlink-loop patch must exit 0`);
      assert.equal(res.stdout, '', `${harness} symlink-loop patch must emit empty stdout`);
      assert.match(res.stderr, /REQ-HRN-071/, `${harness} symlink-loop warning must cite REQ-HRN-071`);
      assert.match(res.stderr, /symlink/i, `${harness} symlink-loop warning must mention symlink`);
      assert.match(res.stderr, /REQ-SEC-164/, `${harness} symlink-loop warning must cite REQ-SEC-164`);
      assert.match(res.stderr, /npm run check/, `${harness} symlink-loop warning must include npm run check action`);
      for (const leak of [root, 'loopA']) {
        assert.equal(res.stderr.includes(leak), false, `${harness} symlink-loop warning must not leak ${leak}`);
      }
    }

    const ccBoth = runTestFirst(claudePayload('git apply loopA ok.patch'), env, ['--via', 'claude']);
    assert.equal(ccBoth.exitCode, 2, 'claude git apply loopA ok.patch must deny ok.patch target');
    const ccParsed = JSON.parse(ccBoth.stdout) as Record<string, unknown>;
    assert.equal(ccParsed.permission, 'deny');
    assert.ok(String(ccParsed.user_message).includes('tools/demo/src/app.ts'));
    assert.ok(String(ccParsed.agent_message).includes('.test-first-bypass'));
    assert.ok(ccBoth.stderr.includes('tools/demo/src/app.ts'));
    assert.match(ccBoth.stderr, /REQ-HRN-071/);
    assert.match(ccBoth.stderr, /symlink/i);
    assert.match(ccBoth.stderr, /REQ-SEC-164/);
    assert.match(ccBoth.stderr, /npm run check/);
    for (const leak of [root, 'loopA']) {
      assert.equal(ccBoth.stderr.includes(leak), false, `claude loopA+ok.patch stderr must not leak ${leak}`);
    }

    const agyBoth = runTestFirst(agyPayload('git apply loopA ok.patch'), env, ['--via', 'agy']);
    assert.equal(agyBoth.exitCode, 0, 'agy git apply loopA ok.patch must exit 0');
    const agyParsed = JSON.parse(agyBoth.stdout) as Record<string, unknown>;
    assert.deepEqual(Object.keys(agyParsed).sort(), ['decision', 'reason']);
    assert.equal(agyParsed.decision, 'deny');
    assert.ok(String(agyParsed.reason).includes('tools/demo/src/app.ts'));
    assert.ok(String(agyParsed.reason).includes('.test-first-bypass'));
    assert.match(agyBoth.stderr, /REQ-HRN-071/);
    assert.match(agyBoth.stderr, /symlink/i);
    assert.match(agyBoth.stderr, /REQ-SEC-164/);
    assert.match(agyBoth.stderr, /npm run check/);
    for (const leak of [root, 'loopA']) {
      assert.equal(agyBoth.stderr.includes(leak), false, `agy loopA+ok.patch stderr must not leak ${leak}`);
    }
  });
});
