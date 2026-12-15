import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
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
  return { evaluate, summary, home };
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

const source = path.resolve(import.meta.dirname, '../../..');
const live = path.resolve(import.meta.dirname, '../src/live.ts');
const roleFiles = ['code-reviewer', 'doc-reviewer', 'compliance-verifier'].map((role) => '.codex/agents/' + role + '.toml');
const activated = [...roleFiles, '.agents/skills/verify/SKILL.md'];
const native = [...activated, '.codex/hooks.json', '.codex/rules/viewsesh.rules'];
const success = { discovered: true, loaded: true, delivered: true, effect: true, negativeControl: true };

type RoleObservations = {
  role: string;
  repoRoot: string;
  advertised: boolean;
  childDeveloper: string;
  childUser: string;
  parent: string;
  childCompleted: boolean;
  control?: { advertised: boolean; childDeveloper: string };
};
type Receipt = { status: string; signals: Record<string, boolean>; reason?: string; actions?: string[] };
type Roles = { assessCodexRole?: (observations: RoleObservations) => Receipt };

test('REQ-HCD-018 native receipt needs the role and profile in child instructions, handback and a distinct negative control', () => {
  const assess = (codex as Roles).assessCodexRole;
  assert.ok(assess, 'missing generated-role receipt assessment');
  for (const file of roleFiles) {
    const role = path.basename(file, '.toml');
    const toml = fs.readFileSync(path.join(source, file), 'utf8');
    const instructions: string = JSON.parse(toml.split('developer_instructions = ')[1].trim());
    const observed = {
      role,
      repoRoot: source,
      advertised: true,
      childDeveloper: instructions,
      childUser: '',
      childCompleted: true,
      parent: '',
      control: { advertised: false, childDeveloper: '' },
    };
    assert.partialDeepStrictEqual(assess(observed), { status: 'pass', signals: success });
    const profile = instructions.indexOf('## Context profile: ');
    if (role !== 'compliance-verifier') assert.ok(profile > 0, file);
    for (const change of [
      { advertised: false },
      { childCompleted: false },
      { childDeveloper: '', parent: instructions },
      { childDeveloper: '', childUser: instructions },
      { control: undefined },
      { control: { advertised: true, childDeveloper: '' } },
      { control: { advertised: false, childDeveloper: instructions } },
      ...(profile > 0 ? [{ childDeveloper: instructions.slice(0, profile) }, { childDeveloper: instructions.slice(profile) }] : []),
    ]) {
      const rejected = assess({ ...observed, ...change });
      assert.equal(rejected.status, 'incomplete', file);
      assert.match(rejected.reason ?? '', /\S/);
      assert.ok(!JSON.stringify(rejected).includes(instructions.slice(0, 40)));
    }
  }
});

function nativeRun(root: string, home: string, launch: boolean) {
  const env = {
    HOME: home,
    USERPROFILE: home,
    SystemRoot: process.env.SystemRoot,
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: launch ? process.env.PATH : home,
  };
  return spawnSync(process.execPath, [live, '--harness', 'codex', '--root', root, '--json'], {
    env,
    cwd: home,
    encoding: 'utf8',
    timeout: launch ? 130000 : 15000,
  });
}

// Request the installed, fingerprinted CLI only for the local acceptance run.
// CI and the default test command exercise the entry point with no binary on PATH.
function installedProbe(home: string) {
  const result = nativeRun(source, home, true);
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  const report = JSON.parse(result.stdout);
  assert.partialDeepStrictEqual(report, { evidence: 'synthetic', signInKind: 'none', spentUsd: 0 });
  const [entry] = report.harnesses;
  assert.equal(entry.harness, 'codex');
  assert.equal(entry.harnessVersion, '0.178.0-alpha.5');
  for (const file of native) {
    const probe: Receipt = entry.probes.find((p: { id: string }) => p.id === 'native:' + file);
    assert.ok(probe, file);
    for (const key of Object.keys(success)) assert.equal(typeof probe.signals[key], 'boolean', file + ' ' + key);
    if (activated.includes(file) || probe.status === 'pass') {
      assert.partialDeepStrictEqual(probe, { status: 'pass', signals: success });
    } else {
      assert.equal(probe.status, 'unverified');
      assert.ok(probe.actions?.some((action) => action.trim()));
      assert.equal(probe.signals.effect, false);
    }
  }
  assert.equal(entry.surface, 'cli');
  assert.ok(!result.stdout.includes(home));
}

test('REQ-HCD-018 harness:live checks each deployed file by name before a local trial', (t) => {
  const { home } = isolated(t);
  if (process.env.VIEWSESH_CODEX_NATIVE === '1' && process.env.GITHUB_ACTIONS !== 'true') installedProbe(home);
  const root = path.join(home, 'source');
  for (const file of native) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(source, file), target);
  }
  for (const file of native) {
    const target = path.join(root, file);
    fs.unlinkSync(target);
    const result = nativeRun(root, home, false);
    assert.equal(result.status, 1, result.error?.message ?? result.stderr);
    const [finding] = JSON.parse(result.stdout).findings;
    assert.ok(finding.message.includes(file), 'name the missing ' + file);
    assert.match(finding.action, /agents:sync|restore/i);
    assert.ok(!result.stderr.includes(home));
    fs.copyFileSync(path.join(source, file), target);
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

test('REQ-HCD-018 harness:live rejects a different or unknown commit before crediting native receipts', (t) => {
  const { home } = isolated(t);
  const root = path.join(home, 'repo');
  fs.mkdirSync(root);
  const env = { HOME: home, USERPROFILE: home, SystemRoot: process.env.SystemRoot, GIT_CONFIG_NOSYSTEM: '1', PATH: process.env.PATH };
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();
  const format = git('-C', source, 'rev-parse', '--show-object-format');
  git('init', '--quiet', '--object-format=' + format);
  const commit = () => git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '--quiet', '--allow-empty', '-m', 'test: fixture');
  commit();
  const previous = git('rev-parse', 'HEAD');
  for (const file of [...native, 'agents/codex.json']) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(source, file), target);
  }
  git('add', '.');
  commit();
  if (process.platform === 'darwin' && (process.env.VIEWSESH_CODEX_NATIVE !== '1' || process.env.GITHUB_ACTIONS === 'true')) {
    env.PATH = git('--exec-path');
  }
  for (const revision of [previous, '0'.repeat(previous.length)]) {
    const result = spawnSync(process.execPath, [live, '--harness', 'codex', '--root', root, '--json', '--commit', revision], {
      env,
      cwd: root,
      encoding: 'utf8',
      timeout: 130000,
    });
    assert.equal(result.status, 1, result.error?.message ?? result.stderr);
    const report = JSON.parse(result.stdout);
    assert.match(report.findings[0]?.message ?? '', /commit|revision/i);
    assert.match(report.findings[0]?.action ?? '', /select|check|restore/i);
    assert.equal(report.harnesses[0]?.passed, 0);
  }
});

test('REQ-HCD-019 two matching trials outside the approved behavioural selection earn no credit', () => {
  const grade = (codex as Behaviour).assessCodexBehaviour;
  assert.ok(grade, 'missing Codex pair validation');
  const credited: string[] = [];
  for (const override of [{ signIn: 'none' }, { model: 'gpt-5.4' }, { effort: 'medium' }, { contextWindow: 8192 }]) {
    const result = grade([
      { ...present, ...override },
      { ...absent, ...override },
    ]);
    if (result.credited) credited.push(...Object.keys(override));
    else assert.match(result.reason ?? '', /\S/);
  }
  assert.deepEqual(credited, []);
});

test('REQ-HRN-310 harness:eval counts only valid trials for a selected case and harness', (t) => {
  const { home, evaluate } = isolated(t);
  const file = path.join(home, 'invalid.json');
  const cases = path.join(home, 'cases');
  fs.mkdirSync(cases);
  const spec = {
    id: 'fixture-case',
    prompt: 'Fixture',
    startingTreeGenerator: 'fixture',
    graders: ['g'],
    targets: [{ ruleId: 'HRN-1', shouldApply: true, adherenceTarget: 1 }],
  };
  fs.writeFileSync(path.join(cases, 'fixture.json'), JSON.stringify(spec));
  const valid = {
    harness: 'claude-code',
    caseId: spec.id,
    harnessVersion: '2.1.340',
    model: 'haiku',
    effort: 'medium',
    commit: 'a'.repeat(64),
    arm: 'head',
    passed: true,
    graderResults: { g: true },
    turns: 1,
    totalTokens: 12,
    costUsd: 0.01,
    costStatus: 'reported',
    durationMs: 100,
    deniedActions: [],
  };
  const args = ['--tier', '3', '--results-file', file, '--json', '--cases-dir', cases];
  fs.writeFileSync(file, JSON.stringify({ trials: [valid] }));
  const accepted = evaluate(...args);
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(JSON.parse(accepted.stdout).summary.trials, 1);
  for (const trial of [{ harness: 'claude-code' }, { ...valid, caseId: 'unregistered' }, { ...valid, harness: 'cursor' }, { ...valid, passed: 'true' }]) {
    fs.writeFileSync(file, JSON.stringify({ trials: [trial] }));
    const preview = evaluate(...args, '--dry-run');
    assert.equal(preview.status, 0, preview.stderr);
    assert.equal(JSON.parse(preview.stdout).dryRun, true);
    const result = evaluate(...args);
    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.trials, 0);
    assert.deepEqual(report.trials, []);
    incomplete(report.tiers[0], 3);
    const diagnostic = JSON.stringify([report.tiers, report.findings]);
    assert.match(diagnostic, /invalid|missing|malformed|unknown|unmatched|no matching|unrecognized|not selected|does not match/i);
    assert.match(diagnostic, /trial|case|harness/i);
  }
});

test('REQ-HCD-019 rejected trial diagnostics identify the arm, field and remedy without exposing answers or inputs', () => {
  const sentinel = 'private-trial-value';
  for (const arm of ['absent', 'present']) {
    for (const [field, value] of Object.entries({
      harness: sentinel,
      source: sentinel,
      completed: false,
      surface: sentinel,
      harnessVersion: '',
      model: '',
      effort: '',
      signIn: '',
      task: '',
      contextWindow: -1,
      commit: sentinel,
      expected: '',
      answer: arm === 'present' ? sentinel : absent.expected,
    })) {
      const trials = [absent, present].map((trial) => (trial.arm === arm ? { ...trial, [field]: value } : trial));
      const result = codex.assessCodexBehaviour(trials);
      assert.equal(result.credited, false);
      assert.ok(!JSON.stringify(result).includes(sentinel) && !JSON.stringify(result).includes(present.expected));
      const reason = result.reason ?? '';
      assert.ok(reason.toLowerCase().includes(arm), 'identify ' + arm + ' for ' + field);
      assert.ok(reason.toLowerCase().includes(field.toLowerCase()), 'identify field ' + field);
      assert.match(reason, /supply|repeat|provide|rerun|use|check|correct|collect|replace|set|restore|retry|fix/i);
    }
  }
});

test('REQ-HRN-310 a combined report identifies malformed evidence by row without reproducing its contents', (t) => {
  const { home, evaluate } = isolated(t);
  const file = path.join(home, 'invalid.json');
  const marker = 'synthetic-invalid-record';
  fs.writeFileSync(file, JSON.stringify({ trials: [{ harness: 'claude-code', caseId: marker }] }));
  const result = evaluate('--results-file', file, '--json');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.summary.trials, 0);
  assert.equal(report.summary.passed, report.tiers[0].passed);
  incomplete(report.tiers[2], 3);
  const diagnostic = JSON.stringify([report.tiers[2], report.findings]);
  assert.match(diagnostic, /(?:trial|row|record)s?\s*(?:\[|#|:)?\s*[01]\b/i);
  assert.match(diagnostic, /invalid|missing|malformed|unknown|unmatched|unrecognized/i);
  assert.ok(!result.stdout.includes(marker) && !result.stderr.includes(marker));
});
