// Direct adapter output only. Native activation and the model's next action
// need separate evidence under REQ-HCD-006, REQ-HCD-018 and REQ-HCD-019.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const root = path.resolve(import.meta.dirname, '../../..');
const adapter = 'tools/agent-hooks/src/codex.ts';
const reader = 'node ' + adapter + ' read';
const baseline = 'agents/codex-reading.json';
const session = 'synthetic-skills';
const local = '.scratch/session-' + session + '/reading.json';
const tdd = 'agents/skills/tdd/SKILL.md';
const extra = 'agents/skills/route/SKILL.md';
const list = (...items: object[]) => JSON.stringify({ version: 1, items });
const skill = (id: string, file: string) => ({ id, kind: 'file', path: file, scope: 'full' });
const source = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

function fixture(t: TestContext) {
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'compact-skills-')));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 }));
  const cwd = path.join(temp, 'checkout');
  const home = path.join(temp, 'home');
  fs.mkdirSync(home);
  fs.mkdirSync(cwd);
  const env = {
    HOME: home,
    USERPROFILE: home,
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    CODEX_THREAD_ID: session,
  };
  function write(file: string, text: string) {
    const target = path.join(cwd, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main', '--object-format=' + git('-C', root, 'rev-parse', '--show-object-format'));
  write('.gitignore', '.scratch/\n');
  write('AGENTS.md', 'Synthetic guide\n');
  write('docs/design-principles.md', 'Synthetic principles\n');
  write('agents/codex.json', source('agents/codex.json'));
  write(baseline, list(skill('skill-tdd', tdd)));
  write(tdd, 'First selected skill.\n');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-qm', 'test: synthetic skill');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');

  function hook(hook_event_name: string, fields: object) {
    const input = JSON.stringify({ cwd, session_id: session, turn_id: 'test-turn', hook_event_name, ...fields });
    const output = execFileSync(process.execPath, [path.join(root, adapter)], { cwd, env, input, encoding: 'utf8', timeout: 15000 });
    return JSON.parse(output).hookSpecificOutput;
  }
  function compact(valid = true): string {
    const context = hook('SessionStart', { source: 'compact' }).additionalContext;
    assert.ok(context?.includes(reader), 'missing reader command');
    const pre = (command: string) => hook('PreToolUse', { tool_use_id: 'test-tool', tool_name: 'Bash', tool_input: { command } });
    assert.equal(pre('git rev-parse HEAD').permissionDecision, 'deny');
    if (valid) assert.equal(pre(reader)?.permissionDecision, undefined);
    return context;
  }
  hook('SessionStart', { source: 'startup' });
  return { cwd, write, compact };
}

test('REQ-HCD-025 REQ-HCD-012 compact restart supplies each complete repository skill with the principles', (t) => {
  const f = fixture(t);
  const files = ['agents/skills/pr-ship/SKILL.md', tdd, 'agents/skills/verify/SKILL.md'];
  for (const file of [
    baseline,
    'docs/design-principles.md',
    'rfcs/0000-rfc-process.md',
    'docs/engineering/active-decisions.md',
    'docs/engineering/agentic-development.md',
    'docs/features.json',
    'docs/progress.md',
    ...['build', 'harness', 'provenance', 'rfcs', 'tests'].map((rule) => 'agents/rules/' + rule + '.md'),
    ...files,
  ]) {
    f.write(file, source(file));
  }
  const context = f.compact();
  assert.ok(context.includes(source('docs/design-principles.md')));
  for (const file of files) assert.ok(context.includes(source(file)), 'missing full ' + file);
});

test('REQ-HCD-025 REQ-HCD-023 compact restart refreshes a local selection and omits unrelated skills', (t) => {
  const f = fixture(t);
  const partial = 'agents/skills/partial/SKILL.md';
  f.write(local, list(skill('route', extra), { ...skill('partial', partial), scope: { lines: [1, 1] } }));
  f.write(partial, 'Selected line\nUnselected ending\n');
  f.write('agents/skills/other/SKILL.md', 'Unlisted body\n');
  f.write('.agents/skills/route/SKILL.md', 'Outdated generated copy\n');
  const original = 'Begin route\nInspect alpha\nEnd route\n';
  f.write(extra, original);
  assert.ok(f.compact().includes(original));
  const corrected = 'Begin route\nInspect bravo\nNew ending\n';
  f.write(extra, corrected);
  const context = f.compact();
  assert.ok(context.includes(corrected), 'missing correction or final marker');
  assert.doesNotMatch(context, /Inspect alpha|Unlisted body|Selected line|Unselected ending|Outdated generated copy/);
});

test('REQ-HCD-025 compact restart includes both bodies at exactly 8192 UTF-8 bytes', (t) => {
  const f = fixture(t);
  const first = 'é'.repeat(2048);
  const second = 'b'.repeat(4095) + '!';
  f.write(tdd, first);
  f.write(local, list(skill('route', extra)));
  f.write(extra, second);
  const context = f.compact();
  assert.ok(context.includes(first));
  assert.ok(context.includes(second));
});

test('REQ-HCD-026 compact restart directs overflow to the reader without partial skill guidance', (t) => {
  const f = fixture(t);
  f.write(tdd, 'é'.repeat(2048));
  f.write(local, list(skill('route', extra)));
  f.write(extra, 'b'.repeat(4096) + '!');
  const context = f.compact();
  assert.match(context, /skill/i);
  assert.match(context, /budget/i);
  assert.doesNotMatch(context, /éé|bbbb/);
});

test('REQ-HCD-024 REQ-HCD-025 compact restart withholds a missing or linked skill until repaired', (t) => {
  const f = fixture(t);
  f.write(local, list(skill('route', extra)));
  f.write('../outside/SKILL.md', 'Outside marker\n');
  const dir = path.dirname(path.join(f.cwd, extra));
  function checkFailure() {
    const context = f.compact(false);
    assert.match(context, /item 1/i);
    assert.match(context, /missing|unsafe|unavailable/i);
    assert.match(context, /repair|restore|replace|retry/i);
    assert.doesNotMatch(context, /Outside marker/);
  }
  checkFailure();
  fs.symlinkSync(path.join(f.cwd, '../outside'), dir, 'junction');
  checkFailure();
  fs.unlinkSync(dir);
  f.write(extra, 'Recovered route\n');
  assert.ok(f.compact().includes('Recovered route\n'));
});
