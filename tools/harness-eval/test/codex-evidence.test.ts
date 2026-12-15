import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const evaluator = path.resolve(import.meta.dirname, '../src/eval.ts');

function isolated(t: TestContext) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-evidence-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const summary = path.join(home, 'summary.md');
  const env = { HOME: home, USERPROFILE: home, SystemRoot: process.env.SystemRoot, PATH: home, GITHUB_STEP_SUMMARY: summary };
  const evaluate = (...args: string[]) => spawnSync(process.execPath, [evaluator, ...args], { cwd: home, env, encoding: 'utf8', timeout: 15000 });
  return { evaluate, summary };
}

function incomplete(tier: { tier: number; passed: number; status: string; action?: string }, expected: number) {
  assert.partialDeepStrictEqual(tier, { tier: expected, status: 'incomplete', passed: 0 });
  assert.match(tier.action ?? '', /run|supply|provide|collect|configure|enable/i);
}

test('REQ-HRN-310 harness:eval fails a requested empty live tier and keeps dry runs as previews', (t) => {
  const { evaluate } = isolated(t);
  const plan = evaluate('--tier', '2', '--dry-run', '--json');
  assert.equal(plan.status, 0, plan.stderr);
  assert.equal(JSON.parse(plan.stdout).dryRun, true);
  const live = evaluate('--tier', '2', '--json');
  assert.equal(live.status, 1, live.stderr);
  incomplete(JSON.parse(live.stdout).tiers[0], 2);
});

test('REQ-HRN-310 harness:eval fails a requested behavioural tier with zero trials', (t) => {
  const { evaluate } = isolated(t);
  const result = evaluate('--tier', '3', '--json');
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.summary.trials, 0);
  incomplete(report.tiers[0], 3);
  assert.match(evaluate('--tier', '3').stdout, /incomplete/i);
});

test('REQ-HRN-310 combined CI reports expose missing evidence and count only deterministic passes', (t) => {
  const { evaluate, summary } = isolated(t);
  const result = evaluate('--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.ok(report.tiers[0].passed > 0);
  assert.equal(report.summary.passed, report.tiers[0].passed);
  incomplete(report.tiers[1], 2);
  incomplete(report.tiers[2], 3);
  for (const output of [fs.readFileSync(summary, 'utf8'), evaluate().stdout]) {
    assert.match(output, /incomplete/i);
    assert.match(output, /live|tier 2/i);
    assert.match(output, /behavioural|tier 3/i);
  }
});
