import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';
import { checkPrComplianceReview } from '../src/pr-review-check.ts';

const root = path.resolve(import.meta.dirname, '../../..');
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
  for (const file of [...policy, 'agents/codex.json']) {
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
