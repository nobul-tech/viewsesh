// RFC-0023 tests generated Codex artifacts. Live delivery is a separate probe.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../src/sync.ts';
import { writeFixtureRoster } from './fixture-roster.ts';

const roles = ['code-reviewer', 'compliance-verifier', 'doc-reviewer'];
const hooks = '.codex/hooks.json';
const skill = 'skills/review/SKILL.md';
const config = '.codex/config.toml';

function write(root: string, rel: string, content: string): void {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function read(root: string, rel: string): string {
  const file = path.join(root, rel);
  assert.ok(fs.existsSync(file), `expected ${rel} after agents:sync`);
  return fs.readFileSync(file, 'utf8');
}

function fixture(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-sync-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  write(root, 'docs/design-principles.md', '# Principles\n\n[History](design-principles-history.md)\n');
  write(root, config, '# local settings\n');
  write(root, '.codex/rules/local.rules', '# local policy\n');
  for (const name of [...roles, 'rfc-writer']) {
    // Each role prompt states its REQ-HRN-187 write boundary and the calling-session statement agents:sync checks.
    write(
      root,
      `agents/prompts/${name}.md`,
      `---\nname: ${name}\ndescription: Review as ${name}.\n---\n\nPrompt for ${name}.\n\nWrite only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.\n`,
    );
  }
  for (const name of ['code-reviewer', 'doc-reviewer']) {
    write(
      root,
      `agents/profiles/${name}.md`,
      `---\nprofile: ${name}\ndescription: Reading list.\nread-full: []\nsearch: []\nbudget: 10000\n---\n\nProfile for ${name}.\n`,
    );
  }
  write(root, `agents/${skill}`, '---\nname: review\ndescription: Review the change.\n---\n\nRead the diff.\n');
  const source = path.resolve(import.meta.dirname, '../../../agents/codex.json');
  if (fs.existsSync(source)) fs.copyFileSync(source, path.join(root, 'agents/codex.json'));
  writeFixtureRoster(root);
  sync(root);
  sync(root, true);
  return root;
}

function sync(root: string, check = false): void {
  const result = runSync(root, { check });
  assert.ok(result.ok, result.errors.join('\n'));
}

function expectDrift(root: string, rel: string): void {
  const result = runSync(root, { check: true });
  assert.equal(result.ok, false, `check missed ${rel}`);
  assert.ok(
    result.errors.some((error) => error.includes(rel) && error.includes('agents:sync')),
    result.errors.join('\n'),
  );
}

test('REQ-HRN-200 REQ-HCD-010 REQ-HCD-011 match reviewed Codex reviewer and hook snapshots', (t) => {
  const root = fixture(t);
  const golden = (file: string) => path.join(import.meta.dirname, 'fixtures', `codex-${file}`);
  for (const role of roles) {
    t.assert.fileSnapshot(read(root, `.codex/agents/${role}.toml`), golden(`${role}.golden.toml`), { serializers: [String] });
  }
  t.assert.fileSnapshot(read(root, hooks), golden('hooks.golden.json'), { serializers: [String] });
});

test('REQ-HCD-011 REQ-HCD-020 limits additional context only on events that can emit it', (t) => {
  const root = fixture(t);
  const source = 'agents/codex.json';
  const settings = JSON.parse(read(root, source));
  // A non-default limit distinguishes propagation from a hard-coded value.
  write(root, source, JSON.stringify({ ...settings, additionalContextLimit: 8191, timeout: 17 }));
  sync(root);
  const generated = read(root, hooks);
  const events = JSON.parse(generated).hooks;
  const capable = ['SessionStart', 'SubagentStart', 'PreToolUse', 'PostToolUse'];
  const compact = ['PreCompact', 'PostCompact'];
  const unexpected = [];
  for (const event of [...capable, ...compact]) {
    assert.equal(events[event]?.length, 1, event);
    const [binding] = events[event];
    assert.equal(binding.hooks.length, 1, event);
    const [handler] = binding.hooks;
    assert.equal(handler.type, 'command', event);
    assert.equal(handler.timeout, 17, event);
    if (capable.includes(event)) {
      assert.equal(handler.additionalContextLimit, 8191, event);
    } else {
      assert.equal(binding.matcher, '*', event);
      for (const command of [handler.command, handler.commandWindows]) assert.match(command, /tools\/agent-hooks\/src\/codex\.ts/, event);
      if (Object.hasOwn(handler, 'additionalContextLimit')) unexpected.push(event);
    }
  }
  assert.deepEqual(unexpected, [], 'omit additionalContextLimit on compact events to avoid CLI inventory warnings');
  for (const event of compact) {
    const stale = JSON.parse(generated);
    stale.hooks[event][0].hooks[0].additionalContextLimit = 8191;
    write(root, hooks, JSON.stringify(stale, null, 2) + '\n');
    expectDrift(root, hooks);
    sync(root);
    assert.equal(read(root, hooks), generated);
  }
});

test('REQ-HCD-010 renders only native reviewer roles with the matching prompt, profile and shared skills', (t) => {
  const root = fixture(t);
  for (const role of roles) {
    const toml = read(root, `.codex/agents/${role}.toml`);
    assert.match(toml, new RegExp(`^name\\s*=\\s*["']${role}["']`, 'm'));
    assert.match(toml, /^description\s*=\s*["']\S/m);
    assert.match(toml, /^developer_instructions\s*=\s*["']/m);
    const prompt = toml.indexOf(`Prompt for ${role}.`);
    assert.ok(prompt > toml.indexOf('developer_instructions'));
    if (role !== 'compliance-verifier') assert.ok(toml.indexOf(`Profile for ${role}.`) > prompt);
    else assert.doesNotMatch(toml, /Profile for/);
  }
  assert.deepEqual(
    fs
      .readdirSync(path.join(root, '.codex/agents'))
      .filter((name) => name.endsWith('.toml') && !name.startsWith('._'))
      .sort(),
    roles.map((role) => `${role}.toml`),
  );
  assert.equal(read(root, `.agents/${skill}`), read(root, `agents/${skill}`));
  assert.equal(fs.existsSync(path.join(root, '.codex/skills')), false);
});

test('REQ-HCD-010 detects missing, edited and surplus managed roles without repairing them in check mode', (t) => {
  const root = fixture(t);
  const role = '.codex/agents/code-reviewer.toml';
  const stale = '.codex/agents/retired.toml';
  const original = read(root, role);
  fs.unlinkSync(path.join(root, role));
  expectDrift(root, role);
  assert.equal(fs.existsSync(path.join(root, role)), false);
  write(root, role, original.replace('Profile for code-reviewer.', ''));
  expectDrift(root, role);
  assert.notEqual(read(root, role), original);
  sync(root);
  assert.equal(read(root, role), original);
  write(root, stale, original);
  expectDrift(root, stale);
  assert.equal(read(root, stale), original);
  sync(root);
  assert.equal(fs.existsSync(path.join(root, stale)), false);
  sync(root, true);
});

test('REQ-HCD-011 binds Codex events to the repository adapter and detects drift while preserving local files', (t) => {
  const root = fixture(t);
  const original = read(root, hooks);
  const source = 'agents/codex.json';
  const canonical = read(root, source);
  type Binding = { matcher?: string; hooks: { type: string; command: string }[] };
  const events: Record<string, Binding[]> = JSON.parse(original).hooks;
  for (const [event, inputs] of Object.entries({
    SessionStart: ['startup', 'compact'],
    SubagentStart: ['code-reviewer'],
    PreToolUse: ['Bash', 'apply_patch'],
    PostToolUse: ['apply_patch'],
  })) {
    for (const input of inputs) {
      const matched = events[event]?.filter(({ matcher }) => !matcher || matcher === '*' || new RegExp(matcher).test(input));
      assert.ok(
        matched?.some(({ hooks }) =>
          hooks.some(({ type, command }) => type === 'command' && /^node\s+.*tools\/agent-hooks\/src\/codex\.ts["']?$/u.test(command)),
        ),
        `expected adapter on ${event} for ${input}`,
      );
    }
  }
  write(root, hooks, '{}\n');
  expectDrift(root, hooks);
  assert.equal(read(root, hooks), '{}\n');
  sync(root);
  assert.equal(read(root, hooks), original);
  assert.equal(read(root, config), '# local settings\n');
  assert.equal(read(root, '.codex/rules/local.rules'), '# local policy\n');
  write(root, source, '{');
  const invalid = runSync(root, { check: false });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.some((message) => message.includes(source)));
  assert.equal(read(root, hooks), original);
  write(root, source, canonical);
  sync(root, true);
});

test('REQ-HCD-010 REQ-HCD-011 reject unmarked generated Codex files', (t) => {
  const root = fixture(t);
  write(root, '.gitattributes', ['.agents/**', '.claude/**', '.cursor/**'].map((glob) => `${glob} linguist-generated=true\n`).join(''));
  const result = runSync(root, { check: true });
  assert.equal(result.ok, false, 'missing linguist-generated markers should block sync');
  for (const file of [hooks, ...roles.map((name) => `.codex/agents/${name}.toml`)]) {
    assert.ok(
      result.errors.some((error) => error.includes('REQ-HRN-066') && error.includes(file)),
      file,
    );
  }
});
