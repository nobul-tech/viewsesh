import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import { checkPrComplianceReview } from '../src/pr-review-check.ts';

const root = path.resolve(import.meta.dirname, '../../..');

test('REQ-PRC-120 removing a hook or moving it out of the managed tree still requires compliance review', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'native-review-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: cwd, USERPROFILE: cwd, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', ...args], { cwd, env, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  fs.mkdirSync(path.join(cwd, '.github'));
  fs.copyFileSync(path.join(root, '.github/bot-authors.json'), path.join(cwd, '.github/bot-authors.json'));
  fs.mkdirSync(path.join(cwd, '.codex'));
  fs.writeFileSync(path.join(cwd, '.codex/hooks.json'), '{}\n');
  fs.writeFileSync(path.join(cwd, 'body.txt'), 'A synthetic removal without review.');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('mv', '.codex/hooks.json', 'moved.json');
  git('commit', '-qm', 'move');
  git('rm', 'moved.json');
  git('commit', '-qm', 'remove');
  for (const range of ['HEAD~2..HEAD', 'HEAD~2..HEAD~1']) {
    const run = spawnSync(
      process.execPath,
      [path.join(root, 'tools/md-lint/src/pr-review-check.ts'), '--root', cwd, '--body-file', path.join(cwd, 'body.txt'), '--range', range],
      { cwd, env, encoding: 'utf8' },
    );
    assert.equal(run.status, 1, range + ' ' + run.stderr);
    assert.match(run.stderr, /\.codex\/hooks\.json/);
  }
});
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const policy = ['.codex/config.toml', '.codex/hooks.json', '.codex/rules/default.rules'];

test('REQ-PRC-120 Codex-only changes require a passing compliance review for non-exempt authors', () => {
  const pass = '## Compliance review\n\n```text\nVERDICT: pass\nTARGET: PR #70\nAUTHORITIES: 6 of 6\n```\n';
  const check = (file: string, prBody = '', prAuthorLogin = 'nobul-jose') => checkPrComplianceReview({ root, changedFiles: [file], prBody, prAuthorLogin });
  assert.equal(check('.codex-backup/hooks.json').required, false);
  for (const file of [...policy, '.codex/agents/code-reviewer.toml', '.codex/other/leaf']) {
    assert.partialDeepStrictEqual(check(file), { ok: false, required: true, triggerFiles: [file] });
    assert.equal(check(file, pass.replace('pass', 'fail')).ok, false, file);
    assert.equal(check(file, pass).ok, true, file);
    assert.equal(check(file, '', 'dependabot[bot]').exemptBot, true, file);
  }
});

test('REQ-PRC-120 main pushes of Codex artifacts trigger the harness evaluation workflow', () => {
  const { push } = parse(read('.github/workflows/harness-eval.yml')).on;
  assert.ok(push.branches.includes('main'));
  assert.ok(push.paths.includes('.codex/**'), 'include .codex/** in on.push.paths');
  assert.ok(push.paths.includes('agents/**'));
});

test('REQ-PRC-120 REQ-BLD-070 Codex policy and its canonical source have tier 3 paths and explicit owners', () => {
  const categories: Record<string, string[]> = JSON.parse(read('agents/risk-tiers.json')).tiers.tier3.categories;
  const patterns = Object.values(categories).flat();
  const owners = read('.github/CODEOWNERS')
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/));
  for (const file of [...policy, 'agents/codex.json', 'agents/codex-reading.json']) {
    const matches = patterns.filter((pattern) => path.posix.matchesGlob(file, pattern));
    assert.ok(matches.length > 0, 'include in tier 3: ' + file);
    for (const pattern of matches) {
      assert.ok(
        owners.some(([glob, owner]) => glob?.replace(/^\//, '') === pattern && owner?.startsWith('@')),
        'assign an owner to ' + pattern,
      );
    }
  }
});

test('REQ-PRC-120 REQ-BLD-070 Codex reading configuration has an explicit tier 3 assignment and owner', () => {
  const file = 'agents/codex-reading.json';
  const categories: Record<string, string[]> = JSON.parse(read('agents/risk-tiers.json')).tiers.tier3.categories;
  assert.ok(categories['credential-deny-and-harness-hooks']?.includes(file), 'missing tier 3 reading source');
  assert.match(read('.github/CODEOWNERS'), /^\/?agents\/codex-reading\.json[ \t]+@\S+/m);
  assert.equal(checkPrComplianceReview({ root, changedFiles: [file], prBody: '', prAuthorLogin: 'nobul-jose' }).required, true);
});
