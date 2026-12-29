import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { codexBindings } from '../src/codex.ts';

const root = path.resolve(import.meta.dirname, '../../..');
const policy = 'agents/codex-reading.json';
const text = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

test('REQ-HCD-020 rejects a removed baseline source and an unsupported or narrowed selector before generation', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reading-policy-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const write = (file: string, data: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), data);
  };
  const rfc = 'rfcs/0023-harness-codex.md';
  for (const file of [rfc, 'agents/codex.json']) write(file, text(file));
  const check = () => {
    const errors: string[] = [];
    const result = codexBindings(dir, errors);
    assert.equal(result, undefined, 'generator accepted incomplete reading coverage');
    assert.ok(
      errors.some((error) => error.includes(policy) && /restore|repair|correct|replace|fix|add/i.test(error)),
      errors.join('\n'),
    );
  };
  check();
  const candidate = JSON.parse(text(policy));
  const entries: { path: string; scope: unknown }[] = candidate.items;
  const required = [
    'AGENTS.md',
    'docs/design-principles.md',
    'rfcs/0000-rfc-process.md',
    'docs/engineering/active-decisions.md',
    'docs/engineering/agentic-development.md',
    ...['build', 'harness', 'provenance', 'rfcs', 'tests'].map((name) => 'agents/rules/' + name + '.md'),
    ...['pr-ship', 'tdd', 'verify'].map((name) => 'agents/skills/' + name + '/SKILL.md'),
    'docs/progress.md',
    'docs/features.json',
  ];
  for (const file of required) {
    const scope = file === 'docs/progress.md' ? { lines: [1, 60] } : file === 'docs/features.json' ? { keys: ['features'] } : 'full';
    assert.deepEqual(entries.find((item) => item.path === file)?.scope, scope, file);
    write(file, text(file));
  }
  const generate = (items: object[]) => write(policy, JSON.stringify({ ...candidate, items }));
  generate(entries);
  const errors: string[] = [];
  const valid = codexBindings(dir, errors);
  assert.ok(valid, errors.join('\n'));
  assert.equal(valid.hooks.toString(), text('.codex/hooks.json'));
  for (const source of required) {
    generate(entries.filter((item) => item.path !== source));
    check();
  }
  for (const scope of [{ lines: [1, 1] }, { unknown: true }, null]) {
    generate(entries.map((item) => (item.path === 'AGENTS.md' ? { ...item, scope } : item)));
    check();
  }
});
