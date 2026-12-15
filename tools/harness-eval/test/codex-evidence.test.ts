import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import * as codex from '../src/codex.ts';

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

const selection = { model: 'gpt-6.3-astra', effort: 'low', contextWindow: 872000, signIn: 'chatgpt' };

test('REQ-HCD-019 the behavioural registry separates the chosen model from the offline fixture label', () => {
  const registry = JSON.parse(fs.readFileSync(new URL('../models.json', import.meta.url), 'utf8'));
  assert.partialDeepStrictEqual(registry.harnesses.codex, { model: 'gpt-5.4', reportsCostUsd: false });
  assert.deepEqual(registry.harnesses.codex.behavioural, selection);
});

// Exercise the offline grader with fabricated records only. They are never published as observations.
const present = {
  ...selection,
  harness: 'codex',
  surface: 'cli',
  harnessVersion: '0.178.0-alpha.5',
  commit: 'a'.repeat(64),
  task: 'read-guide-marker',
  source: 'model',
  arm: 'present',
  expected: 'fixture-answer-A',
  answer: 'fixture-answer-A',
  completed: true,
};
const absent = { ...present, arm: 'absent', answer: 'unknown' };
type Grade = { credited: boolean; reason?: string };
type Behaviour = { assessCodexBehaviour?: (trials: (typeof present)[]) => Grade };

test('REQ-HCD-019 the grader credits only a completed model pair that distinguishes the artifact on its own surface', () => {
  const grade = (codex as Behaviour).assessCodexBehaviour;
  assert.ok(grade, 'missing offline Codex behavioural assessment');
  for (const surface of ['cli', 'desktop']) {
    const expected = 'fixture-answer-' + surface;
    const positive = { ...present, surface, expected, answer: expected };
    const control = { ...absent, surface, expected };
    assert.equal(grade([control, positive]).credited, true, surface);
    for (const trials of [
      [],
      [positive],
      [control],
      [positive, positive],
      [control, control],
      [{ ...positive, source: 'synthetic' }, control],
      [{ ...positive, completed: false }, control],
      [
        { ...positive, harnessVersion: '' },
        { ...control, harnessVersion: '' },
      ],
      [
        { ...positive, surface: 'unknown' },
        { ...control, surface: 'unknown' },
      ],
      [positive, { ...control, answer: expected }],
      [{ ...positive, answer: 'unknown' }, control],
      [
        { ...positive, source: 'synthetic' },
        { ...control, source: 'synthetic' },
      ],
    ]) {
      const result = grade(trials);
      assert.equal(result.credited, false);
      assert.match(result.reason ?? '', /\S/);
      assert.ok(!JSON.stringify(result).includes(expected));
    }
  }
});

test('REQ-HCD-019 mixed trial inputs cannot fill in a missing control', () => {
  const grade = (codex as Behaviour).assessCodexBehaviour;
  assert.ok(grade, 'missing Codex pair validation');
  for (const change of [
    { source: 'synthetic' },
    { source: '' },
    { completed: false },
    { surface: 'desktop' },
    { harness: 'cursor' },
    { harnessVersion: '0.178.0-alpha.4' },
    { model: 'gpt-5.4' },
    { effort: 'high' },
    { contextWindow: 8192 },
    { signIn: 'none' },
    { task: 'different-task' },
    { commit: 'b'.repeat(64) },
    { expected: 'different-answer' },
    { answer: '' },
  ]) {
    const result = grade([present, { ...absent, ...change }]);
    assert.equal(result.credited, false, Object.keys(change)[0]);
    assert.match(result.reason ?? '', /\S/);
  }
});
