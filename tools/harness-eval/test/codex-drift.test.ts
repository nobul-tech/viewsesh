import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { runCodexProbe } from '../src/codex.ts';
import * as sandbox from '../src/codex-sandbox.ts';

const checkout = path.resolve(import.meta.dirname, '../../..');
const sentinel = 'private-fixture-value';
const role = '.codex/agents/code-reviewer.toml';
const skill = '.agents/skills/verify/SKILL.md';
const canonical = 'agents/codex.json';
const files = [
  canonical,
  'agents/agent-types.json',
  role,
  skill,
  '.codex/hooks.json',
  '.codex/rules/viewsesh.rules',
  '.codex/agents/doc-reviewer.toml',
  '.codex/agents/compliance-verifier.toml',
  'agents/prompts/code-reviewer.md',
  'agents/prompts/doc-reviewer.md',
  'agents/prompts/compliance-verifier.md',
  'agents/profiles/code-reviewer.md',
  'agents/profiles/doc-reviewer.md',
  'agents/profiles/compliance-verifier.md',
  'agents/skills/verify/SKILL.md',
];

function fixture(t: TestContext) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-drift-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 }));
  const home = path.join(base, 'home');
  const cwd = path.join(base, 'repo');
  fs.mkdirSync(home);
  fs.mkdirSync(cwd);
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();
  const format = git('-C', checkout, 'rev-parse', '--show-object-format');
  git('init', '-q', '--object-format=' + format);
  for (const file of files) {
    const target = path.join(cwd, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(checkout, file), target);
  }
  return async (file: string, edit: (s: string) => string) => {
    const target = path.join(cwd, file);
    const original = fs.readFileSync(target, 'utf8');
    const replacement = edit(original);
    assert.notEqual(replacement, original);
    fs.writeFileSync(target, replacement);
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'test: committed drift');
    const report = await runCodexProbe({ repoRoot: cwd, binary: path.join(home, 'missing-cli'), commit: git('rev-parse', 'HEAD') });
    assert.equal(report.ok, false);
    assert.deepEqual(report.probes, []);
    assert.ok(!JSON.stringify(report).includes(sentinel));
    const reason = report.reason ?? '';
    assert.ok(reason.includes(file), 'identify ' + file + ' before testing the CLI or platform');
    assert.match(report.action ?? '', /agents:sync|restore|repair|regenerate/i);
    return reason;
  };
}

test('REQ-HCD-018 committed reviewer instructions match the canonical prompt and profile', async (t) => {
  for (const file of [role, '.codex/agents/compliance-verifier.toml']) {
    const reason = await fixture(t)(file, (text) => text.replace('developer_instructions = "', 'developer_instructions = "' + sentinel + ' '));
    assert.match(reason, /stale|drift|differ|match|outdated|generated/i);
  }
});

test('REQ-HCD-018 committed skill delivery matches the canonical skill body', async (t) => {
  const reason = await fixture(t)(skill, (text) => text + sentinel + '\n');
  assert.match(reason, /stale|drift|differ|match|outdated|generated/i);
});

test('REQ-HCD-018 malformed canonical bindings are reported separately from output drift', async (t) => {
  const reason = await fixture(t)(canonical, () => '{' + sentinel);
  assert.match(reason, /invalid|malformed|unreadable|parse/i);
  assert.ok(!reason.includes('.codex/hooks.json'));
});

type Inventory = { ok: true; hooks: unknown[] } | { ok: false; reason: string; action: string };
type Classifier = { classifyHookInventory?: (stdout: string) => Inventory };

test('REQ-HCD-018 hook inventory reports malformed replies, warnings and byte limits with safe recovery', () => {
  const classify = (sandbox as Classifier).classifyHookInventory;
  assert.ok(classify, 'missing public hook inventory classification');
  const init = JSON.stringify({ id: 1, result: { userAgent: 'fixture' } }) + '\n';
  const reply = (list: object) => init + JSON.stringify({ id: 2, result: { data: [list] } }) + '\n';
  const hook = { eventName: 'sessionStart', command: 'fixture', enabled: true, trustStatus: 'untrusted', sourcePath: '/fixture/.codex/hooks.json' };
  for (const hooks of [[], [hook]]) assert.partialDeepStrictEqual(classify(reply({ hooks, warnings: [] })), { ok: true, hooks });
  const malformed = /invalid|malformed|parse|missing|incomplete|expected|schema/i;
  for (const [input, problem] of [
    [init + '{' + sentinel, malformed],
    [reply({ hooks: [null], warnings: [] }), malformed],
    [reply({ hooks: sentinel, warnings: [] }), malformed],
    [reply({ hooks: [], warnings: [{ message: sentinel }] }), /warning/i],
    [reply({ hooks: [], warnings: [], padding: sentinel + 'é'.repeat(524288) }), /limit|large|size|bytes/i],
  ] as const) {
    const result = classify(input);
    assert.equal(result.ok, false);
    assert.ok(!JSON.stringify(result).includes(sentinel));
    assert.match(result.reason, /hooks?\/list|inventory/i);
    assert.match(result.reason, problem);
    assert.match(result.action, /check|inspect|review|fix|reduc|restore|rerun|retry|repeat/i);
  }
});
