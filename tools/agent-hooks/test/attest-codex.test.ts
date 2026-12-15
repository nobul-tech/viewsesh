import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const cli = path.resolve(import.meta.dirname, '../src/attest/cli.ts');
const observed = '11111111-1111-4111-8111-111111111111';
const fallback = '22222222-2222-4222-8222-222222222222';
const declarations = { VIEWSESH_AGENT_MODEL: 'gpt-6', VIEWSESH_AGENT_HARNESS: 'codex/0.178.0-alpha.5' };

function fixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-attest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, 'repo');
  const home = path.join(root, 'home');
  fs.mkdirSync(cwd);
  fs.mkdirSync(home);
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot };
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' });
  git('init', '--quiet', '--object-format=sha256');
  const trailers = (fields: NodeJS.ProcessEnv) => spawnSync(process.execPath, [cli, 'codex-trailers'], { cwd, env: { ...env, ...fields }, encoding: 'utf8' });
  function verifyCommit(block: string) {
    const bots = path.join(root, 'bots.json');
    fs.writeFileSync(bots, JSON.stringify({ bots: [] }));
    git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '--quiet', '--allow-empty', '-m', 'test: fixture', '-m', block);
    const result = spawnSync(process.execPath, [cli, 'check-commit', 'HEAD', '--bots', bots], { cwd, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  }
  return { trailers, verifyCommit };
}

function parse(block: string, session: string) {
  const lines = block.trim().split(/\r?\n/);
  assert.equal(lines.length, 3);
  assert.ok(lines.includes('Assisted-by: codex:gpt-6'));
  assert.ok(lines.includes('Agent-Session: ' + session));
  const attestation = lines.find((line) => line.startsWith('Agent-Attestation: '));
  assert.ok(attestation);
  const fields = Object.fromEntries(
    attestation
      .slice('Agent-Attestation: '.length)
      .split('; ')
      .map((pair) => pair.split('=')),
  );
  assert.partialDeepStrictEqual(fields, { v: '1', harness: 'codex/0.178.0-alpha.5', model: 'gpt-6', os: process.platform + '-' + process.arch });
  return fields;
}

test('REQ-HCD-007 environment: codex-trailers prefers the observed thread and produces a verifiable isolated commit', (t) => {
  const { trailers, verifyCommit } = fixture(t);
  const result = trailers({
    ...declarations,
    CODEX_THREAD_ID: observed,
    VIEWSESH_AGENT_SESSION: fallback,
    VIEWSESH_AGENT_EFFORT: 'high',
    VIEWSESH_AGENT_ENV: 'cloud',
    VIEWSESH_AGENT_ROLE: 'subagent',
    VIEWSESH_AGENT_AGENT: 'fixture-child',
  });
  assert.equal(result.status, 0, result.stderr);
  const fields = parse(result.stdout, observed);
  assert.partialDeepStrictEqual(fields, { effort: 'high', env: 'cloud', role: 'subagent', agent: 'fixture-child' });
  assert.deepEqual(fields.self.split(',').sort(), ['agent', 'effort', 'env', 'harness', 'model', 'role']);
  verifyCommit(result.stdout);
});

test('REQ-HCD-007 environment: codex-trailers marks the declared session and omits unknown optional fields', (t) => {
  const { trailers, verifyCommit } = fixture(t);
  const result = trailers({ ...declarations, VIEWSESH_AGENT_SESSION: fallback });
  assert.equal(result.status, 0, result.stderr);
  const fields = parse(result.stdout, fallback);
  assert.deepEqual(fields.self.split(',').sort(), ['harness', 'model', 'session']);
  assert.partialDeepStrictEqual(fields, { env: 'local', role: 'session' });
  for (const key of ['effort', 'agent', 'mode']) assert.equal(key in fields, false);
  verifyCommit(result.stdout);
});

test('REQ-HCD-007 environment: codex-trailers withholds incomplete provenance and names the fields to supply', (t) => {
  const { trailers } = fixture(t);
  for (const field of ['VIEWSESH_AGENT_SESSION', 'VIEWSESH_AGENT_MODEL', 'VIEWSESH_AGENT_HARNESS']) {
    const result = trailers({ ...declarations, VIEWSESH_AGENT_SESSION: fallback, [field]: undefined });
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.includes(field), result.stderr);
    assert.match(result.stderr, /set|provide|supply|declare/i);
  }
});

test('REQ-HCD-007 environment: invalid session or model values stay out of trailers and diagnostics', (t) => {
  const { trailers } = fixture(t);
  for (const field of ['CODEX_THREAD_ID', 'VIEWSESH_AGENT_MODEL']) {
    const result = trailers({ ...declarations, CODEX_THREAD_ID: observed, [field]: '/synthetic/private-sentinel' });
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-sentinel/);
    assert.match(result.stderr, /session|thread|model/i);
  }
});

test('REQ-HCD-007 environment: rejected declarations identify the field and remedy without echoing values', (t) => {
  const { trailers } = fixture(t);
  const invalid = {
    HARNESS: 'other/1.0',
    ENV: 'unknown',
    ROLE: 'unknown',
    AGENT: '/synthetic/private-sentinel',
    EFFORT: 'invalid;mode=private-sentinel',
  };
  for (const [key, value] of Object.entries(invalid)) {
    const field = 'VIEWSESH_AGENT_' + key;
    const result = trailers({ ...declarations, CODEX_THREAD_ID: observed, VIEWSESH_AGENT_ROLE: 'subagent', [field]: value });
    assert.notEqual(result.status, 0, field);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.includes(field), field);
    assert.match(result.stderr, /set|provide|supply|declare|remove/i);
    assert.doesNotMatch(result.stderr, /private-sentinel|other\/1\.0/);
  }
});
