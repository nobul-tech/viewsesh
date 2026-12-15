import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import {
  DEFAULT_MODELS_PATH,
  isHarnessArtifact,
  loadModelsConfig,
  parseHarnessVersion,
  runScheduled,
  runScheduledCli,
  type ScheduledDeps,
} from '../src/scheduled.ts';

function temporaryRoot(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-selection-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('REQ-HCD-001 the registry loads the Codex fixture model without dollar reporting', () => {
  const { harnesses } = loadModelsConfig();
  assert.ok('codex' in harnesses, 'models.json must register Codex');
  assert.partialDeepStrictEqual(harnesses.codex, { model: 'gpt-5.4', reportsCostUsd: false });
});

test('REQ-HCD-001 the loader identifies missing or malformed Codex entries', (t) => {
  const file = path.join(temporaryRoot(t), 'models.json');
  const config = JSON.parse(fs.readFileSync(DEFAULT_MODELS_PATH, 'utf8'));
  const valid = { model: 'fixture-2', reportsCostUsd: false, rationale: 'Offline fixture' };
  for (const [row, field] of [
    [undefined, /codex/i],
    [{ ...valid, model: 'bad id' }, /\bmodel\b/i],
    [{ ...valid, reportsCostUsd: 'false' }, /reportsCostUsd/],
    [{ ...valid, reportsCostUsd: true }, /reportsCostUsd/],
    [{ ...valid, rationale: ' ' }, /rationale/],
  ] as const) {
    config.harnesses.codex = row;
    fs.writeFileSync(file, JSON.stringify(config));
    assert.throws(
      () => loadModelsConfig(file),
      (error: Error) => {
        assert.match(error.message, /codex/i);
        assert.match(error.message, field);
        return true;
      },
    );
  }
  config.harnesses.codex = valid;
  fs.writeFileSync(file, JSON.stringify(config));
  assert.partialDeepStrictEqual(loadModelsConfig(file).harnesses, { codex: valid });
});

function checkDryRun(t: TestContext, entry: 'live.ts' | 'eval.ts') {
  const root = temporaryRoot(t);
  const home = path.join(root, 'home');
  fs.mkdirSync(home);
  const env = { HOME: home, USERPROFILE: home, SystemRoot: process.env.SystemRoot, PATH: process.env.PATH };
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim();
  git('init', '--quiet', '--object-format=sha256');
  git('-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '--quiet', '--allow-empty', '-m', 'fixture');
  // Leave only Git helpers on PATH. No installed agent or account is needed to plan a run.
  env.PATH = git('--exec-path');
  const script = path.resolve(import.meta.dirname, '../src', entry);
  const plan = (...args: string[]) => {
    const run = spawnSync(process.execPath, [script, '--root', root, '--dry-run', '--json', ...args], { cwd: root, env, encoding: 'utf8', timeout: 15_000 });
    assert.equal(run.status, 0, run.error?.message ?? run.stderr);
    const report = JSON.parse(run.stdout);
    assert.equal(report.dryRun, true);
    return report;
  };
  const manual = plan('--harness', 'codex');
  assert.equal(manual.harnesses.length, 1);
  assert.partialDeepStrictEqual(manual.harnesses[0], { harness: 'codex', model: 'gpt-5.4', reportsCostUsd: false });
  if (entry === 'live.ts') {
    assert.equal(manual.spentUsd, 0);
    assert.equal(manual.harnesses[0].harnessVersion, 'unknown');
    assert.deepEqual(
      manual.harnesses[0].probes.map((p: { status: string }) => p.status),
      ['skipped'],
    );
  }
  const override = plan('--harness', 'codex', '--model', 'fixture-2');
  assert.partialDeepStrictEqual(override.harnesses[0], { harness: 'codex', model: 'fixture-2', reportsCostUsd: false });
  const names = (...args: string[]) => plan(...args).harnesses.map((h: { harness: string }) => h.harness);
  const legacy = ['claude-code', 'cursor', 'antigravity'];
  assert.deepEqual(names('--harness', 'all'), legacy);
  assert.deepEqual(names(), entry === 'live.ts' ? legacy : ['claude-code']);
  assert.equal(fs.existsSync(path.join(root, '.git', 'viewsesh', 'harness-eval')), false);
}

test('REQ-HCD-001 environment: live CLI selects Codex only on request and previews the model', (t) => checkDryRun(t, 'live.ts'));
test('REQ-HCD-001 environment: eval CLI selects Codex only on request and previews the model', (t) => checkDryRun(t, 'eval.ts'));

const recent = '2026-12-14T00:00:00Z';
const version = '0.178.0-alpha.5';
function schedule(t: TestContext, ciDate: string | null) {
  const repoRoot = temporaryRoot(t);
  const deps: ScheduledDeps = {
    now: () => new Date('2026-12-15T00:00:00Z'),
    fetchOrigin: () => ({ ok: true }),
    getOriginMainCommit: () => 'bbbb222',
    getOriginNodeVersion: () => process.versions.node,
    getCiClaudeLastRunDate: () => ciDate,
    getLastLocalRun: () => null,
    getChangedFiles: () => [],
    getInstalledVersion: () => parseHarnessVersion('codex-cli 0.178.0-alpha.5\n'),
    syncStatus: () => {},
    runTiers: () => ({ ok: true }),
    publishResults: () => {},
  };
  return { repoRoot, commonGitDir: path.join(repoRoot, '.git'), deps };
}

function checkRotation(t: TestContext, ciDate: string, expected: string[]) {
  const env = schedule(t, ciDate);
  const plan = (...flags: string[]) => {
    const result = runScheduledCli(['--dry-run', ...flags], env);
    assert.equal(result.exitCode, 0, result.stderr);
    const { decisions, ran } = JSON.parse(result.stdout);
    assert.deepEqual(ran, []);
    return Object.keys(decisions).sort();
  };
  assert.deepEqual(plan(), expected);
  assert.deepEqual(plan('--include-codex'), [...expected, 'codex'].sort());
}

test('REQ-HCD-002 fresh CI keeps Claude Code in CI when opting into Codex', (t) => checkRotation(t, recent, ['antigravity', 'cursor']));
test('REQ-HCD-002 stale CI retains Claude Code fallback when opting into Codex', (t) =>
  checkRotation(t, '2026-12-01T00:00:00Z', ['antigravity', 'claude-code', 'cursor']));

test('REQ-HCD-002 fresh, stale and missing CI all apply the same Codex due conditions', (t) => {
  for (const ciDate of [null, recent, '2026-12-01T00:00:00Z']) {
    const env = schedule(t, ciDate);
    const preview = (...flags: string[]) => {
      const result = runScheduledCli(['--dry-run', ...flags], env);
      assert.equal(result.exitCode, 0, result.stderr);
      return JSON.parse(result.stdout).decisions;
    };
    const initial = preview();
    assert.equal(initial.codex, undefined);
    assert.equal('claude-code' in initial, ciDate !== recent);
    const decision = () => preview('--include-codex').codex;
    assert.deepEqual(decision(), { due: true, reasons: ['no-prior-run'], compareBase: null });
    const prior = { commit: 'aaaa111', harnessVersion: version, date: recent };
    env.deps.getLastLocalRun = () => prior;
    assert.deepEqual(decision(), { due: false, reasons: [], compareBase: null });
    env.deps.getChangedFiles = () => ['.codex/config.toml'];
    assert.deepEqual(decision(), { due: true, reasons: ['artifact-changed'], compareBase: 'aaaa111' });
    env.deps.getChangedFiles = () => [];
    env.deps.getLastLocalRun = () => ({ ...prior, harnessVersion: '0.178.0-alpha.4' });
    assert.deepEqual(decision(), { due: true, reasons: ['version-changed'], compareBase: null });
    env.deps.getLastLocalRun = () => ({ ...prior, date: '2026-12-08T00:00:00Z' });
    assert.deepEqual(decision(), { due: true, reasons: ['age-7d'], compareBase: null });
  }
});

test('REQ-HCD-002 file triggers include Codex configuration on both path styles', () => {
  assert.equal(isHarnessArtifact('.codex/config.toml'), true);
  assert.equal(isHarnessArtifact('.codex\\agents\\review.toml'), true);
  assert.equal(isHarnessArtifact('.codex-backup/config.toml'), false);
});

test('REQ-HCD-002 Codex uses its own prior run for artifact and version changes', (t) => {
  const options = { ...schedule(t, recent), includeCodex: true };
  const { deps } = options;
  const last = { commit: 'aaaa111', harnessVersion: version, date: recent };
  deps.getLastLocalRun = (h: string) => (h === 'codex' ? null : last);
  const codexRuns = () => {
    const calls: unknown[] = [];
    deps.runTiers = (spec) => {
      calls.push(spec);
      return { ok: true };
    };
    const result = runScheduled(options);
    assert.equal(result.exitCode, 0);
    assert.deepEqual(result.ran, calls);
    return result.ran;
  };
  const first = { harness: 'codex', model: 'gpt-5.4', commit: 'bbbb222', compareBase: null };
  assert.deepEqual(codexRuns(), [first]);
  deps.getLastLocalRun = (h: string) => (h === 'codex' ? last : { ...last, commit: 'bbbb222' });
  deps.getChangedFiles = () => ['.codex-backup/config.toml'];
  assert.deepEqual(codexRuns(), []);
  deps.getChangedFiles = (_root, from, to) => (from === to ? [] : ['.codex/config.toml']);
  assert.deepEqual(codexRuns(), [{ ...first, compareBase: 'aaaa111' }]);
  deps.getChangedFiles = () => [];
  deps.getInstalledVersion = (h: string) => (h === 'codex' ? '0.178.0-alpha.6' : version);
  assert.deepEqual(codexRuns(), [first]);
});

test('REQ-HCD-001 missing or malformed Codex model rows tell the operator how to correct them', (t) => {
  const file = path.join(temporaryRoot(t), 'models.json');
  const config = JSON.parse(fs.readFileSync(DEFAULT_MODELS_PATH, 'utf8'));
  for (const row of [undefined, { model: 'bad id', reportsCostUsd: false, rationale: 'Offline fixture' }]) {
    config.harnesses.codex = row;
    fs.writeFileSync(file, JSON.stringify(config));
    assert.throws(
      () => loadModelsConfig(file),
      (error: Error) => {
        assert.match(error.message, /codex/i);
        assert.match(error.message, /\b(fix|provide|set|repair|restore)\b/i);
        return true;
      },
    );
  }
});

test('REQ-HCD-001 environment: the eval CLI redirects an unavailable Codex tier 3 request to tier 2', (t) => {
  const root = temporaryRoot(t);
  const env = { HOME: root, USERPROFILE: root, SystemRoot: process.env.SystemRoot, PATH: root };
  const script = path.resolve(import.meta.dirname, '../src/eval.ts');
  const result = spawnSync(process.execPath, [script, '--root', root, '--harness', 'codex', '--tier', '3'], {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout: 15_000,
  });
  assert.ok(result.status !== null && result.status > 0);
  assert.match(result.stderr, /tier 3/i);
  assert.match(result.stderr, /tier 2/i);
});

test('REQ-HCD-002 publication excludes synthetic Codex runs and retains other scheduled results', (t) => {
  const options = { ...schedule(t, recent), includeCodex: true };
  const published: string[] = [];
  options.deps.publishResults = (ran) => published.push(...ran.map((r) => r.harness));
  const result = runScheduled(options);
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.ran.map((r) => r.harness).sort(), ['antigravity', 'codex', 'cursor']);
  assert.deepEqual(published.sort(), ['antigravity', 'cursor']);
  options.deps.getLastLocalRun = (h: string) => (h === 'codex' ? null : { commit: 'aaaa111', harnessVersion: version, date: recent });
  options.deps.publishResults = () => assert.fail('a synthetic-only run must stay local');
  const isolated = runScheduled(options);
  assert.equal(isolated.exitCode, 0);
  assert.deepEqual(
    isolated.ran.map((r) => r.harness),
    ['codex'],
  );
});
