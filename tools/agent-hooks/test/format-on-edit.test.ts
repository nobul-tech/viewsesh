// Tests for cross-harness format-on-edit hook (RFC-0005 REQ-HRN-008, 011, 012, 025, 026, 044, 182).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { main as formatMain, runFormatOnEdit } from '../src/format-on-edit.ts';

const J = JSON.stringify;
const PLANTED_EMAIL = 'alice.smith' + '@' + 'corp-mail.io';
const PLANTED_MAC_HOME = '/' + 'Users' + '/' + 'alice';

function makeRepo(t: { after: (fn: () => void) => void }, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('git', ['init', '-b', 'main'], { cwd: dir, env: cleanGitEnv(), stdio: 'ignore' });
  return dir;
}

function writeFile(file: string, content: string): string {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

function runMain(argv: string[], stdin: string): { exitCode: number; stdout: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];
  const pushOut = (s: string) => out.push(s);
  const pushErr = (s: string) => err.push(s);
  const exitCode = formatMain(argv, {}, () => stdin, pushOut, pushErr);
  return { exitCode, stdout: out.join(''), stderr: err.join('') };
}

function parseJson(stdout: string): Record<string, unknown> {
  assert.ok(stdout.trim().length > 0, 'expected non-empty JSON stdout');
  return JSON.parse(stdout) as Record<string, unknown>;
}

test('REQ-HRN-008 REQ-HRN-026 format-on-edit Claude Code PostToolUse formats with Biome and lints Markdown with markdownlint-cli2', (t) => {
  const root = makeRepo(t, 'viewsesh-fmt-cc-');
  const tsPath = writeFile(path.join(root, 'src', 'ugly.ts'), 'export const   a=1\n');
  const rTs = runMain(['--via', 'claude'], J({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: tsPath }, cwd: root }));
  assert.deepEqual([rTs.exitCode, rTs.stderr], [0, '']);
  assert.equal(fs.readFileSync(tsPath, 'utf8'), 'export const a = 1;\n');

  const mdPath = writeFile(path.join(root, 'docs', 'bad.md'), '## Skipped H1\n\n#### Skipped H3\n');
  const rMd = runMain(['--via', 'claude'], J({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: mdPath }, cwd: root }));
  assert.deepEqual([rMd.exitCode, rMd.stderr], [0, '']);
  const hso = parseJson(rMd.stdout).hookSpecificOutput as Record<string, unknown> | undefined;
  assert.equal(hso?.hookEventName, 'PostToolUse');
  assert.match(String(hso?.additionalContext ?? ''), /MD0(?:01|41)/);
});

test('REQ-HRN-182 REQ-HRN-026 REQ-HRN-044 format-on-edit Cursor postToolUse and afterFileEdit emit additional_context without parity reminder or leaking email', (t) => {
  const root = makeRepo(t, 'viewsesh-fmt-cur-');
  const dec = writeFile(path.join(root, 'docs', 'decisions.md'), '# Decisions\n');
  const pri = writeFile(path.join(root, 'docs', 'design-principles.md'), '# Principles\n');

  const cur = { cursor_version: '1.0.0', workspace_roots: [root], user_email: PLANTED_EMAIL };
  const postIn = J({ ...cur, hook_event_name: 'postToolUse', tool_input: { file_path: dec } });
  const rPost = runFormatOnEdit(postIn, {}, { runMarkdownLint: () => ['MD013 line-length at docs/decisions.md:1'] });
  assert.equal(rPost.exitCode, 0);
  const pPost = parseJson(rPost.stdout);
  assert.deepEqual(Object.keys(pPost), ['additional_context']);
  assert.ok(String(pPost.additional_context).includes('MD013'));
  assert.equal(String(pPost.additional_context).includes('docs/design-principles.md'), false);
  assert.ok(!rPost.stdout.includes(PLANTED_EMAIL) && !rPost.stderr.includes(PLANTED_EMAIL));

  const afterIn = J({ ...cur, hook_event_name: 'afterFileEdit', file_path: pri });
  const rAfterClean = runFormatOnEdit(afterIn, {}, { runMarkdownLint: () => [] });
  assert.equal(rAfterClean.exitCode, 0);
  assert.equal(rAfterClean.stdout, '');
  assert.ok(!rAfterClean.stderr.includes(PLANTED_EMAIL));

  const rAfterDirty = runFormatOnEdit(afterIn, {}, { runMarkdownLint: () => ['MD013 line-length at docs/design-principles.md:1'] });
  assert.equal(rAfterDirty.exitCode, 0);
  const pAfter = parseJson(rAfterDirty.stdout);
  assert.deepEqual(Object.keys(pAfter), ['additional_context']);
  assert.ok(String(pAfter.additional_context).includes('MD013'));
  assert.equal(String(pAfter.additional_context).includes('docs/decisions.md'), false);
  assert.ok(!rAfterDirty.stdout.includes(PLANTED_EMAIL));
});

test('REQ-HRN-025 format-on-edit --via claude steps aside on cursor_version and runs when absent', (t) => {
  const root = makeRepo(t, 'viewsesh-fmt-via-');
  const tsPath = writeFile(path.join(root, 'src', 'u.ts'), 'export const   x=1\n');
  const rSkip = runMain(['--via', 'claude'], J({ hook_event_name: 'PostToolUse', cursor_version: '1.0.0', tool_input: { file_path: tsPath }, cwd: root }));
  assert.deepEqual([rSkip.exitCode, rSkip.stdout], [0, '']);
  assert.equal(fs.readFileSync(tsPath, 'utf8'), 'export const   x=1\n');

  const rRun = runMain(['--via', 'claude'], J({ hook_event_name: 'PostToolUse', tool_input: { file_path: tsPath }, cwd: root }));
  assert.equal(rRun.exitCode, 0);
  assert.equal(fs.readFileSync(tsPath, 'utf8'), 'export const x = 1;\n');
});

test('REQ-HRN-011 REQ-HRN-012 REQ-HRN-044 format-on-edit normalizes agent CLI 2.x input and fails open with sanitized stderr', (t) => {
  const root = makeRepo(t, 'viewsesh-fmt-cli2-');
  const tsPath = writeFile(path.join(root, 'src', 'a.ts'), 'export const x = 1;\n');
  const payload = J({ hookEventName: 'post_tool_use', sessionId: 'cli2-1', workspaceRoot: root, toolInput: { file_path: tsPath } });

  const rCli = runFormatOnEdit(payload, {}, { runBiome: () => ['lint/suspicious/noExplicitAny at src/a.ts:1'] });
  assert.equal(rCli.exitCode, 0);
  const pCli = parseJson(rCli.stdout);
  const hso = pCli.hookSpecificOutput as Record<string, unknown> | undefined;
  assert.ok(String(hso?.additionalContext ?? pCli.additionalContext ?? '').includes('noExplicitAny'));

  const failBiome = () => {
    throw new Error(`boom at ${PLANTED_MAC_HOME}/a.ts for ${PLANTED_EMAIL}`);
  };
  const rErr = runFormatOnEdit(payload, {}, { runBiome: failBiome });
  assert.deepEqual([rErr.exitCode, rErr.stdout], [0, '']);
  assert.ok(rErr.stderr.includes('format-on-edit:') && !rErr.stderr.includes(PLANTED_EMAIL) && !rErr.stderr.includes(PLANTED_MAC_HOME));
});

test('REQ-HRN-182 format-on-edit omits retired two-file parity reminder on docs/decisions.md and docs/design-principles.md across harnesses while preserving Markdown lint findings', (t) => {
  const root = makeRepo(t, 'viewsesh-fmt-hrn182-');
  const dec = writeFile(path.join(root, 'docs', 'decisions.md'), '# Decisions\n');
  const pri = writeFile(path.join(root, 'docs', 'design-principles.md'), '# Principles\n');
  const cleanDeps = { runMarkdownLint: () => [] };
  const retiredId = 'REQ-HRN-028';

  // Claude Code, Cursor (postToolUse & afterFileEdit), agent CLI 2.x, and Antigravity emit zero parity reminder on clean Markdown.
  const payloads: readonly [string, string, string[]][] = [
    ['claude-decisions', J({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: dec }, cwd: root }), ['--via', 'claude']],
    ['claude-principles', J({ hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: pri }, cwd: root }), ['--via', 'claude']],
    [
      'cursor-postToolUse-decisions',
      J({ cursor_version: '1.0.0', workspace_roots: [root], user_email: PLANTED_EMAIL, hook_event_name: 'postToolUse', tool_input: { file_path: dec } }),
      [],
    ],
    [
      'cursor-afterFileEdit-principles',
      J({ cursor_version: '1.0.0', workspace_roots: [root], user_email: PLANTED_EMAIL, hook_event_name: 'afterFileEdit', file_path: pri }),
      [],
    ],
    ['cli2-decisions', J({ hookEventName: 'post_tool_use', sessionId: 'cli2-182', workspaceRoot: root, toolInput: { file_path: dec } }), []],
    ['cli2-principles', J({ hookEventName: 'post_tool_use', sessionId: 'cli2-182', workspaceRoot: root, toolInput: { file_path: pri } }), []],
    ['agy-decisions', J({ hookEventName: 'PostToolUse', cwd: root, toolCall: { name: 'edit_file', args: { Path: dec } }, result: 'ok' }), ['--via', 'agy']],
    ['agy-principles', J({ hookEventName: 'PostToolUse', cwd: root, toolCall: { name: 'edit_file', args: { Path: pri } }, result: 'ok' }), ['--via', 'agy']],
  ];

  for (const [label, stdin, argv] of payloads) {
    const res = runFormatOnEdit(stdin, {}, cleanDeps, argv);
    assert.equal(res.exitCode, 0, label);
    assert.equal(res.stderr, '', label);
    assert.equal(res.stdout, '', `${label}: expected empty stdout (zero parity reminder), got ${res.stdout}`);
    assert.equal(res.stdout.includes(retiredId), false, `${label}: must omit retired parity reminder`);
  }

  // Dirty Markdown on docs/decisions.md still emits Markdown lint findings without any parity reminder.
  const dirtyCursor = runFormatOnEdit(
    J({ cursor_version: '1.0.0', workspace_roots: [root], user_email: PLANTED_EMAIL, hook_event_name: 'postToolUse', tool_input: { file_path: dec } }),
    {},
    { runMarkdownLint: () => ['MD013 line-length at docs/decisions.md:1'] },
  );
  assert.equal(dirtyCursor.exitCode, 0);
  const parsed = parseJson(dirtyCursor.stdout);
  const ctx = String(parsed.additional_context ?? '');
  assert.ok(ctx.includes('MD013'), `expected Markdown lint finding preserved, got: ${ctx}`);
  assert.equal(ctx.includes(retiredId), false, `must not include retired parity reminder alongside lint finding: ${ctx}`);
  assert.equal(ctx.includes('docs/design-principles.md'), false, `must not include principles parity pointer: ${ctx}`);
  assert.equal(dirtyCursor.stdout.includes(PLANTED_EMAIL), false);
});
