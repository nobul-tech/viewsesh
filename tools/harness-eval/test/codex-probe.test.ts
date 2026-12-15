import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

type Outcome = { complete: boolean; reason?: string };
type Receipt = { receiver: string; briefReceived: boolean; final: string | null; expectedFinal: string };
type Launch = { home: string; codexHome: string; tmpDir: string; cwd: string; model: string; prompt: string };
type Report = { ok: boolean; evidence: string; reason?: string; action?: string; probes: { id: string; status: string }[]; gaps: string[] };
type Probe = {
  buildCodexLaunch(options: Launch): { args: string[]; env: Record<string, string>; cwd: string; timeoutMs: number };
  runCodexProbe(options: { repoRoot: string; binary: string }): Promise<Report>;
  classifyCodexStream(input: { stdout: string; exitCode: number | null; expectedFinal: string; child?: Receipt }): Outcome;
  evaluateCodexMarkers(request: string, required: Record<string, string>): { missing: string[]; actions: string[] };
};

const source = new URL('../src/codex.ts', import.meta.url);
const probe: Partial<Probe> = fs.existsSync(source) ? await import(source.href) : {};

function fixture(t: TestContext) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-probe-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const dir = (name: string) => {
    const p = path.join(base, name);
    fs.mkdirSync(p);
    return p;
  };
  return { home: dir('home'), codexHome: dir('codex'), tmpDir: dir('tmp'), cwd: dir('repo') };
}

test('REQ-HCD-004 Codex launch uses the isolated home, read-only sandbox and bounded invocation', (t) => {
  assert.ok(probe.buildCodexLaunch, 'missing Codex launch builder');
  const dirs = fixture(t);
  const launch = probe.buildCodexLaunch({ ...dirs, model: 'fixture-2', prompt: 'fixed probe' });
  assert.deepEqual(launch.args, ['--no-daemon', 'exec', '--json', '--ephemeral', '--sandbox', 'read-only', '--model', 'fixture-2', 'fixed probe']);
  assert.equal(launch.cwd, dirs.cwd);
  assert.equal(launch.timeoutMs, 12_000);
  assert.deepEqual(Object.keys(launch.env).sort(), ['CODEX_HOME', 'GIT_CONFIG_NOSYSTEM', 'HOME', 'LANG', 'PATH', 'SHELL', 'TMPDIR']);
  assert.partialDeepStrictEqual(launch.env, { HOME: dirs.home, CODEX_HOME: dirs.codexHome, TMPDIR: dirs.tmpDir, GIT_CONFIG_NOSYSTEM: '1' });
});

test('REQ-HCD-004, REQ-HCD-009 a missing or wrong executable stops the synthetic trial with recovery guidance', async (t) => {
  assert.ok(probe.runCodexProbe, 'missing Codex probe');
  const { cwd, home } = fixture(t);
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot };
  execFileSync('git', ['init', '--quiet', '--object-format=sha256'], { cwd, env });
  for (const binary of [path.join(home, 'missing-binary'), process.execPath]) {
    const report = await probe.runCodexProbe({ repoRoot: cwd, binary });
    assert.equal(report.ok, false);
    assert.equal(report.evidence, 'synthetic');
    assert.match(report.reason ?? '', /binary|executable|version|codex|isolation|platform|macOS/i);
    assert.match(report.action ?? '', /\S/);
    assert.ok(report.probes.every((p) => p.status === 'incomplete' || p.status === 'unverified'));
    for (const privatePath of [binary, cwd]) assert.equal(JSON.stringify(report).includes(JSON.stringify(privatePath).slice(1, -1)), false);
  }
});

const message = { type: 'item.completed', item: { type: 'agent_message', text: 'parent-done' } };
const terminal = { type: 'turn.completed', usage: { input_tokens: 20, cached_input_tokens: 0, output_tokens: 4 } };
const stream = (...events: unknown[]) => events.map((event) => JSON.stringify(event)).join('\n') + '\n';
const parent = { expectedFinal: 'parent-done', exitCode: 0 };

function incomplete(result: Outcome) {
  assert.equal(result.complete, false);
  assert.match(result.reason ?? '', /\S/);
}

test('REQ-HCD-005 a matching final message, successful terminal event and clean exit are all necessary', () => {
  const classify = probe.classifyCodexStream;
  assert.ok(classify, 'missing Codex event classifier');
  const good = { ...parent, stdout: stream(message, terminal) };
  assert.equal(classify(good).complete, true);
  for (const stdout of [
    '',
    stream(message),
    stream(terminal),
    stream(message, { type: 'turn.failed' }),
    stream(message, terminal, { type: 'turn.failed' }),
    'broken-json\n' + good.stdout,
  ]) {
    incomplete(classify({ ...parent, stdout }));
  }
  incomplete(classify({ ...good, expectedFinal: 'different' }));
  incomplete(classify({ ...good, exitCode: 1 }));
  incomplete(classify({ ...good, exitCode: null }));
});

test('REQ-HCD-005 a zero-exit parent cannot replace the matching receiver, brief receipt or child result', () => {
  const classify = probe.classifyCodexStream;
  assert.ok(classify, 'missing Codex child classifier');
  const child = { receiver: 'child-1', briefReceived: true, final: 'child-done', expectedFinal: 'child-done' };
  const spawn = (status: string, receivers: string[]) => ({
    type: 'item.completed',
    item: { type: 'collab_tool_call', tool: 'spawn_agent', status, receiver_thread_ids: receivers },
  });
  const sent = spawn('completed', ['child-1']);
  const good = { ...parent, child, stdout: stream(sent, message, terminal) };
  assert.equal(classify(good).complete, true);
  for (const call of [
    spawn('failed', []),
    spawn('failed', ['child-1']),
    spawn('completed', []),
    spawn('completed', ['other']),
    spawn('completed', ['child-1', 'other']),
  ]) {
    incomplete(classify({ ...good, stdout: stream(call, message, terminal) }));
  }
  incomplete(classify({ ...good, stdout: stream(message, terminal) }));
  incomplete(classify({ ...good, stdout: stream(spawn('failed', []), sent, message, terminal) }));
  for (const missing of [{ briefReceived: false }, { final: null }, { final: 'parent-done' }, { receiver: 'other' }]) {
    incomplete(classify({ ...good, child: { ...child, ...missing } }));
  }
});

test('REQ-HCD-006 truncated guides, literal imports and missing nested overrides each require an explicit read', () => {
  const check = probe.evaluateCodexMarkers;
  assert.ok(check, 'missing Codex delivery check');
  const required = { 'AGENTS.md': 'ROOT_END', 'docs/AGENTS.override.md': 'NESTED_END', 'docs/design-principles.md': 'PRINCIPLES_BODY' };
  const missing = check('ROOT_START @docs/design-principles.md ' + 'x'.repeat(32768), required);
  assert.deepEqual(missing.missing.toSorted(), Object.keys(required).sort());
  for (const name of Object.keys(required)) assert.ok(missing.actions.some((action) => action.includes(name) && /read|open/i.test(action)));
  const linked = check('ROOT_END NESTED_END PRINCIPLES_BODY', required);
  assert.deepEqual(linked.missing, []);
  assert.deepEqual(linked.actions, []);
});

test('REQ-HCD-006 a skill listing and a compacted summary both require rechecking the skill body', () => {
  const check = probe.evaluateCodexMarkers;
  assert.ok(check, 'missing Codex skill delivery check');
  const file = '.agents/skills/demo/SKILL.md';
  const required = { [file]: 'DEMO_SKILL_BODY' };
  assert.deepEqual(check('demo ' + file, required).missing, [file]);
  assert.deepEqual(check('$demo DEMO_SKILL_BODY', required).missing, []);
  const compacted = check('SUMMARY demo', required);
  assert.deepEqual(compacted.missing, [file]);
  assert.ok(compacted.actions.some((action) => action.includes(file) && /read|open/i.test(action)));
  assert.deepEqual(check('SUMMARY DEMO_SKILL_BODY', required).missing, []);
});
