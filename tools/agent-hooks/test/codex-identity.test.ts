import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const cli = path.resolve(import.meta.dirname, '../src/attest/cli.ts');
const session = '11111111-1111-4111-8111-111111111111';
const fallback = '22222222-2222-4222-8222-222222222222';

function fixture(t: TestContext) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-identity-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const cwd = path.join(base, 'repo');
  const home = path.join(base, 'home');
  fs.mkdirSync(cwd);
  fs.mkdirSync(home);
  const env = { HOME: home, USERPROFILE: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' });
  const format = git('-C', import.meta.dirname, 'rev-parse', '--show-object-format').trim();
  git('init', '--quiet', '--object-format=' + format);
  const trailers = (fields: NodeJS.ProcessEnv) =>
    spawnSync(process.execPath, [cli, 'codex-trailers'], {
      cwd,
      encoding: 'utf8',
      env: {
        ...env,
        CI: 'true',
        CODEX_THREAD_ID: session,
        VIEWSESH_AGENT_MODEL: 'gpt-6',
        VIEWSESH_AGENT_HARNESS: 'codex/0.178.0-alpha.5',
        VIEWSESH_AGENT_ROLE: 'subagent',
        ...fields,
      },
    });
  return { trailers, git };
}

test('REQ-HCD-017 environment: codex-trailers warns safely on a conflicting fallback and preserves distinct provenance on a commit', (t) => {
  const { trailers, git } = fixture(t);
  const child = { VIEWSESH_AGENT_AGENT: 'fixture-reviewer' };
  const result = trailers({ ...child, VIEWSESH_AGENT_SESSION: fallback });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /conflict|mismatch|differ|disagree/i);
  assert.match(result.stderr, /CODEX_THREAD_ID/);
  assert.match(result.stderr, /VIEWSESH_AGENT_SESSION/);
  assert.doesNotMatch(result.stderr, /11111111|22222222/);
  assert.equal(trailers({ ...child, VIEWSESH_AGENT_SESSION: session }).stderr, '');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '--quiet', '--allow-empty', '-m', 'test: provenance', '-m', result.stdout);
  const block = git('log', '-1', '--format=%(trailers:only)');
  assert.ok(block.includes('Agent-Session: ' + session));
  assert.ok(!block.includes(fallback));
  const line = block.split(/\r?\n/).find((s) => s.startsWith('Agent-Attestation: '));
  assert.ok(line);
  const fields = Object.fromEntries(
    line
      .slice('Agent-Attestation: '.length)
      .split('; ')
      .map((s) => s.split('=')),
  );
  assert.partialDeepStrictEqual(fields, { role: 'subagent', agent: 'fixture-reviewer', model: 'gpt-6', env: 'ci', os: process.platform + '-' + process.arch });
  assert.deepEqual(fields.self.split(',').sort(), ['agent', 'harness', 'model', 'role']);
});

test('REQ-HCD-017 environment: a parent thread alone never identifies the child', (t) => {
  const { trailers } = fixture(t);
  const duplicate = trailers({ VIEWSESH_AGENT_AGENT: session });
  assert.equal(duplicate.status, 2, duplicate.stderr);
  assert.equal(duplicate.stdout, '');
  assert.match(duplicate.stderr, /VIEWSESH_AGENT_AGENT/);
  assert.match(duplicate.stderr, /set|provide|supply|remove|declare/i);
  assert.ok(!duplicate.stderr.includes(session));
  const unknown = trailers({});
  assert.equal(unknown.status, 0, unknown.stderr);
  assert.doesNotMatch(unknown.stdout, /; agent=/);
  assert.match(unknown.stdout, /; role=subagent/);
});
