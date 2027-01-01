// RFC-0023. A literal native prefix is one layer of the credential guard.
// CLI matching and project trust are checked separately from generation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../src/sync.ts';
import { writeFixtureRoster } from './fixture-roster.ts';

const manifest = 'agents/codex.json';
const policy = '.codex/rules/viewsesh.rules';
const golden = path.join(import.meta.dirname, 'fixtures/codex-policy.golden.rules');
const prefixes = [
  ['cat', '.env'],
  ['cat', 'auth.json'],
  ['cat', 'credentials.json'],
  ['cat', 'secrets.json'],
];

function fixture(t: TestContext) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-policy-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const root = path.join(dir, 'repo');
  const write = (rel: string, text: string) => {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
  const config = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../..', manifest), 'utf8'));
  write(manifest, JSON.stringify(config));
  write('docs/design-principles.md', '# Principles\n\n[History](design-principles-history.md)\n');
  for (const name of ['code-reviewer', 'doc-reviewer', 'compliance-verifier', 'rfc-writer']) {
    // Each role prompt states its REQ-HRN-187 write boundary and the calling-session statement agents:sync checks.
    write(
      'agents/prompts/' + name + '.md',
      '---\nname: ' +
        name +
        '\ndescription: Review.\n---\n\nRead the change.\n\nWrite only review records (`REQ-HRN-187`); leave `git add`, `commit` and `push` to the calling session or mission.\n',
    );
  }
  writeFixtureRoster(root);
  const sync = (check = false) => runSync(root, { check });
  return { root, config, sync, write, read };
}

test('REQ-HCD-011 REQ-HCD-015 REQ-HRN-200 generate exactly the four reviewed credential prefixes and their non-match examples', (t) => {
  const { config, sync, read } = fixture(t);
  const result = sync();
  assert.ok(result.ok, result.errors.join('\n'));
  assert.ok(result.written.includes(policy), 'expected a repository command policy at ' + policy);
  assert.deepEqual(config.forbiddenReadPrefixes, prefixes);
  t.assert.fileSnapshot(read(policy), golden, { serializers: [String] });
  assert.ok(sync(true).ok);
});

test('REQ-HCD-011 rejects missing or altered policy output and repairs only the owned rule file', (t) => {
  const { root, write, read, sync } = fixture(t);
  const local = '.codex/rules/third-party.rules';
  write(local, '# local policy\n');
  assert.ok(sync().ok);
  const file = path.join(root, policy);
  assert.ok(fs.existsSync(file), 'missing ' + policy);
  const original = read(policy);
  for (const variant of [null, original.replace('forbidden', 'allow')]) {
    if (variant === null) fs.unlinkSync(file);
    else write(policy, variant);
    const drift = sync(true);
    assert.equal(drift.ok, false);
    assert.ok(drift.errors.some((message) => message.includes(policy) && message.includes('agents:sync')));
    assert.equal(fs.existsSync(file) ? read(policy) : null, variant);
    assert.ok(sync().ok);
    assert.equal(read(policy), original);
    assert.equal(read(local), '# local policy\n');
  }
  write(
    '.gitattributes',
    ['.agents/**', '.claude/**', '.cursor/**', '.codex/agents/**', '.codex/hooks.json'].map((glob) => glob + ' linguist-generated=true\n').join(''),
  );
  const unmarked = sync(true);
  assert.equal(unmarked.ok, false);
  assert.ok(unmarked.errors.some((message) => message.includes('REQ-HRN-066') && message.includes(policy)));
});

test('REQ-HCD-011 rejects incomplete, broadened or malformed restriction inputs before replacing the reviewed policy', (t) => {
  const { write, read, sync, config } = fixture(t);
  assert.ok(sync().ok);
  for (const invalid of [undefined, prefixes.slice(1), [...prefixes, ['cat', 'README.md']], [['cat']], 'cat']) {
    write(manifest, JSON.stringify({ ...config, forbiddenReadPrefixes: invalid }));
    const result = sync();
    assert.equal(result.ok, false, 'expected rejection of ' + JSON.stringify(invalid));
    assert.ok(result.errors.some((message) => message.includes(manifest) && message.includes('forbiddenReadPrefixes')));
    assert.equal(read(policy), fs.readFileSync(golden, 'utf8'));
  }
});

test('REQ-HCD-011 protects external rules when a repository policy directory is linked', (t) => {
  const { root, write, read, sync } = fixture(t);
  write('../local/viewsesh.rules', '# external rule\n');
  fs.mkdirSync(path.join(root, '.codex'));
  fs.symlinkSync(path.resolve(root, '../local'), path.join(root, '.codex/rules'), 'junction');
  const result = sync();
  assert.equal(result.ok, false, 'sync should report the linked policy directory');
  assert.ok(result.errors.some((message) => message.includes('.codex/rules')));
  assert.equal(read('../local/viewsesh.rules'), '# external rule\n');
});
