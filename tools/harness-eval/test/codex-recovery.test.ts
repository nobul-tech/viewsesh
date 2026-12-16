import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { DEFAULT_MODELS_PATH, loadModelsConfig, runScheduledCli } from '../src/scheduled.ts';

const action = /\b(check|correct|fix|omit|provide|remove|repair|replace|rerun|restore|retry|select|set|use)\b/i;
const marker = 'untrustedFixture';
function temporaryRoot(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-recovery-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function environment(home: string) {
  // Keep subprocess scratch in the fixture even when this allow list replaces the protected runner's environment.
  return { HOME: home, USERPROFILE: home, TMPDIR: home, TEMP: home, TMP: home, PATH: home, SystemRoot: process.env.SystemRoot, GIT_CONFIG_NOSYSTEM: '1' };
}

test('REQ-HCD-001 reject malformed registry JSON and unsupported harness keys without disclosing input', (t) => {
  const file = path.join(temporaryRoot(t), 'models.json');
  const config = JSON.parse(fs.readFileSync(DEFAULT_MODELS_PATH, 'utf8'));
  config.harnesses[marker] = config.harnesses.codex;
  for (const [text, reason] of [
    [JSON.stringify(config), /unsupported|unknown|unexpected|extra/i],
    [marker + '{', /malformed|invalid|parse|syntax/i],
  ] as const) {
    fs.writeFileSync(file, text);
    assert.throws(
      () => loadModelsConfig(file),
      (error: Error) => {
        assert.ok(!error.message.includes(marker));
        assert.match(error.message, /models\.json/i);
        assert.match(error.message, reason);
        assert.match(error.message, action);
        return true;
      },
    );
  }
});

function refuse(home: string, entry: 'live' | 'eval', args: string[], field: RegExp, remedy = action, ci = false) {
  const script = path.resolve(import.meta.dirname, '../src', entry + '.ts');
  const env = { ...environment(home), GITHUB_ACTIONS: String(ci) };
  const r = spawnSync(process.execPath, [script, '--root', home, '--json', ...args], { cwd: home, env, encoding: 'utf8', timeout: 15_000 });
  assert.ok(r.status !== null && r.status > 0, entry + ' must reject ' + field);
  assert.ok(!r.stdout.includes(marker) && !r.stderr.includes(marker));
  // Usage lists valid flags even when the error itself omits the offending option.
  const diagnostic = r.stderr.split(/\r?\nUsage:/)[0];
  assert.match(diagnostic, field);
  assert.match(
    diagnostic,
    /invalid|unknown|unsupported|unavailable|unexpected|empty|only|locally|required|cannot|does not|not supported|not available|not valid/i,
  );
  assert.match(diagnostic, remedy);
}

function checkOptions(t: TestContext, entry: 'live' | 'eval') {
  const home = temporaryRoot(t);
  const request = ['--harness', 'codex', ...(entry === 'eval' ? ['--tier', '2'] : [])];
  refuse(home, entry, request, /codex/i, /--dry-run/i, true);
  for (const model of ['bad ' + marker, '']) refuse(home, entry, [...request, '--dry-run', '--model', model], /--model\b/);
  for (const harness of ['', '  ', marker]) refuse(home, entry, ['--dry-run', '--harness', harness], /--harness\b/);
}
test('REQ-HCD-001 environment: live refuses CI trials and diagnoses bad selection without echo', (t) => checkOptions(t, 'live'));
test('REQ-HCD-001 environment: eval refuses CI trials and diagnoses bad selection without echo', (t) => checkOptions(t, 'eval'));
test('REQ-HCD-001 environment: redirect unavailable Codex tier 1 to tier 2', (t) => {
  refuse(temporaryRoot(t), 'eval', ['--harness', 'codex', '--tier', '1'], /tier 1/i, /tier 2/i);
});
test('REQ-HCD-001 environment: reject unsupported behavioural options for Codex tier 2', (t) => {
  const home = temporaryRoot(t);
  for (const flag of ['--trials', '--compare', '--cases-dir', '--results-file']) {
    refuse(home, 'eval', ['--harness', 'codex', '--tier', '2', flag, flag === '--trials' ? '3' : marker], new RegExp(flag));
  }
});

const version = '0.178.0-alpha.5';
const recent = '2026-12-15T20:15:53.830Z';
const now = '2026-12-16T00:00:00.000Z';
const history = (commit: string, date: string) => ({
  harness: 'codex',
  model: 'gpt-5.4',
  commit,
  date,
  compareBase: null,
  evidence: 'synthetic',
  harnessVersion: version,
});
function stateDir(root: string) {
  const dir = path.join(root, '.git', 'viewsesh', 'harness-eval');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
test('REQ-HCD-002 reject unusable local history with recovery and schedule a fresh synthetic trial', (t) => {
  const repoRoot = temporaryRoot(t);
  const file = path.join(stateDir(repoRoot), 'codex-synthetic.json');
  const prior = history('a'.repeat(64), recent);
  const preview = () =>
    runScheduledCli(['--dry-run', '--include-codex'], {
      repoRoot,
      commonGitDir: path.join(repoRoot, '.git'),
      deps: {
        now: () => new Date(now),
        fetchOrigin: () => ({ ok: true }),
        getOriginMainCommit: () => prior.commit,
        getOriginNodeVersion: () => null,
        getCiClaudeLastRunDate: () => recent,
        getInstalledVersion: () => version,
        getChangedFiles: () => [],
      },
    });
  fs.writeFileSync(file, JSON.stringify(prior));
  const valid = preview();
  assert.equal(JSON.parse(valid.stdout).decisions.codex.due, false);
  assert.doesNotMatch(valid.stderr, /codex-synthetic\.json/);
  for (const bad of [
    marker + '{',
    { ...prior, evidence: 'live' },
    { ...prior, harness: 'cursor' },
    { ...prior, date: marker },
    { ...prior, commit: marker },
    { ...prior, harnessVersion: '' },
  ]) {
    fs.writeFileSync(file, typeof bad === 'string' ? bad : JSON.stringify(bad));
    const result = preview();
    assert.equal(result.exitCode, 0);
    assert.ok(!result.stderr.includes(marker));
    assert.match(result.stderr, /codex-synthetic\.json/i);
    assert.match(result.stderr, /invalid|malformed|unusable|unreadable|incompatible|ignored|corrupt|expected|not a/i);
    assert.match(result.stderr, action);
    assert.deepEqual(JSON.parse(result.stdout).decisions.codex, { due: true, reasons: ['no-prior-run'], compareBase: null });
  }
});

// Recorded on macOS arm64 with the sandboxed offline live.ts CLI on 2026-12-15.
// Strip probe details, preserving status and accounting. Rebind commit to the disposable checkout.
const recorded = {
  schemaVersion: 1,
  generatedAt: '2026-12-15T20:15:53.830Z',
  dryRun: false,
  signInKind: 'none',
  evidence: 'synthetic',
  budgetUsd: null,
  monthlyBudgetUsd: null,
  spentUsd: 0,
  monthlySpentUsd: 0,
  harnesses: [
    {
      ok: true,
      evidence: 'synthetic',
      harnessVersion: '0.178.0-alpha.5',
      model: 'gpt-5.4',
      platform: 'darwin-arm64',
      usage: null,
      costUsd: null,
      probes: [
        { id: 'root', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'nested', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'linked', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'child-default', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'child-no-fork', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'reject-fork-failure', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'low', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'compact', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'supplied', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'permissions', status: 'unverified', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'oversize', status: 'pass', kind: 'synthetic', costUsd: null, totalTokens: 0 },
        { id: 'cli-hook', status: 'unverified', kind: 'synthetic', costUsd: null, totalTokens: 0 },
      ],
      gaps: [
        'CLI hook discovery, trust and enforcement require independent checks. Keep Git hooks and CI in force.',
        'CLI approval prompts and credential denials are unverified. Keep credentials outside the fixture and verify permissions separately.',
        'Desktop hooks and permissions are unverified. Use Git hooks, CI and independent permission checks.',
        'Desktop messaging has one prior round trip in study 2882-8. Verify each new child receipt and handback.',
        'Explicitly supplied text proves delivery only. Reopen missing sources and verify the bodies after compaction.',
        'Hosted summaries, live behaviour, usage and cost require separate authorized checks.',
      ],
      objectFormat: 'sha256',
      harness: 'codex',
      reportsCostUsd: false,
      passed: 10,
      failed: 0,
      skipped: 2,
      costUsdTotal: null,
      costUsdMean: null,
      totalTokensTotal: 0,
      totalTokensMean: 0,
    },
  ],
  findings: [],
};

function checkout(t: TestContext) {
  const home = temporaryRoot(t);
  const origin = path.join(home, 'origin');
  const repo = path.join(home, 'repo');
  const argv = path.join(home, 'argv');
  const output = path.join(home, 'output');
  const env = environment(home);
  env.PATH = process.env.PATH ?? '';
  const git = (...args: string[]) => execFileSync('git', args, { env, cwd: home, encoding: 'utf8' }).trim();
  git('init', '-q', '--object-format=sha256', '-b', 'main', origin);
  const src = path.join(origin, 'tools', 'harness-eval', 'src');
  fs.mkdirSync(src, { recursive: true });
  fs.writeFileSync(
    path.join(src, 'live.ts'),
    `
    import fs from 'node:fs';
    fs.appendFileSync(${JSON.stringify(argv)},JSON.stringify(process.argv.slice(2))+'\\n');
    process.stdout.write(fs.readFileSync(${JSON.stringify(output)}));
  `,
  );
  git('-C', origin, 'add', '.');
  git('-C', origin, '-c', 'user.name=Fixture', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'replay');
  git('clone', '-q', '--no-local', origin, repo);
  const commit = git('-C', repo, 'rev-parse', 'HEAD');
  if (process.platform === 'win32') {
    // Git for Windows sets its DLL and helper search paths in the git.exe
    // launcher. The libexec directory alone may lack that launcher.
    const launcher = env.PATH.split(path.delimiter).find((dir) => path.isAbsolute(dir) && fs.existsSync(path.join(dir, 'git.exe')));
    assert.ok(launcher, 'Git for Windows must be on PATH');
    env.PATH = env.SystemRoot ? [launcher, path.join(env.SystemRoot, 'System32')].join(path.delimiter) : launcher;
  } else {
    env.PATH = git('--exec-path');
  }
  const dir = stateDir(repo);
  return { home, env, repo, commit, argv, output, dir, file: path.join(dir, 'codex-synthetic.json') };
}

test('REQ-HCD-002 missing Codex on a Git-only PATH cannot silently reuse a recent version', (t) => {
  const { repo, env, file, commit } = checkout(t);
  fs.writeFileSync(file, JSON.stringify(history(commit, new Date().toISOString())));
  const script = path.resolve(import.meta.dirname, '../src/scheduled.ts');
  const r = spawnSync(process.execPath, [script, '--root', repo, '--dry-run', '--include-codex'], { cwd: repo, env, encoding: 'utf8', timeout: 15_000 });
  assert.ok(r.status !== null);
  const line = r.stderr.split('\n').find((line) => /codex/i.test(line)) ?? '';
  assert.match(line, /version|binary/i);
  assert.match(line, action);
  assert.ok(r.status !== 0 || JSON.parse(r.stdout).decisions.codex.due);
});

test('REQ-HCD-002 only completed synthetic CLI reports earn scheduled history', (t) => {
  const { home, env, repo, commit, argv, output, dir, file } = checkout(t);
  const last = { commit, harnessVersion: version, date: recent };
  const legacy = path.join(dir, 'last-local-runs.json');
  const original = JSON.stringify({ cursor: last, antigravity: last, 'claude-code': last });
  fs.writeFileSync(legacy, original);
  // Start the scheduler under a fresh HOME and Git environment. Only the clock,
  // installed version and GitHub boundaries are substituted.
  const runner = path.join(home, 'scheduled.mts');
  fs.writeFileSync(
    runner,
    `
    import {runScheduledCli} from ${JSON.stringify(new URL('../src/scheduled.ts', import.meta.url).href)};
    const result=runScheduledCli(['--root',process.cwd(),'--include-codex'],{deps:{
      now:()=>new Date('${now}'),getInstalledVersion:()=>'${version}',syncStatus:()=>{},
      publishResults:()=>{throw new Error('Unexpected publication')},
    }});
    console.log(JSON.stringify(result));
  `,
  );
  const run = () => JSON.parse(execFileSync(process.execPath, [runner], { cwd: repo, env, encoding: 'utf8', timeout: 15_000 }));
  const args = () =>
    fs
      .readFileSync(argv, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
  const good = { ...recorded, commit };
  fs.writeFileSync(output, JSON.stringify(good));
  const success = run();
  assert.equal(success.exitCode, 0, success.stderr);
  assert.deepEqual(args(), [['--harness', 'codex', '--model', 'gpt-5.4', '--json']]);
  assert.partialDeepStrictEqual(JSON.parse(fs.readFileSync(file, 'utf8')), history(commit, now));
  const next = run();
  assert.equal(next.exitCode, 0, next.stderr);
  assert.deepEqual(JSON.parse(next.stdout).ran, []);
  assert.equal(args().length, 1);
  fs.unlinkSync(file);
  const entry = good.harnesses[0];
  const alter = (fields: object) => ({ ...good, harnesses: [{ ...entry, ...fields }] });
  const invalid = [
    { ...good, dryRun: true },
    { ...good, commit: 'b'.repeat(64) },
    { ...good, evidence: 'live' },
    { ...good, signInKind: 'subscription' },
    { ...good, findings: [{ message: marker }] },
    alter({ model: marker }),
    alter({ harnessVersion: '0.178.0-alpha.4' }),
    alter({ probes: [] }),
    alter({ probes: [{ ...entry.probes[0], status: 'incomplete' }, ...entry.probes.slice(1)] }),
    alter({ usage: { totalTokens: 1 } }),
    marker + '{',
  ];
  for (const bad of invalid) {
    fs.writeFileSync(output, typeof bad === 'string' ? bad : JSON.stringify(bad));
    const failure = run();
    assert.equal(failure.exitCode, 1);
    assert.match(failure.stderr, /codex/i);
    assert.match(failure.stderr, /invalid|incomplete|unexpected|unusable|malformed|mismatch|unreadable/i);
    assert.match(failure.stderr, action);
    assert.ok(!JSON.stringify(failure).includes(marker));
    assert.equal(fs.existsSync(file), false);
  }
  assert.equal(args().length, 1 + invalid.length);
  assert.equal(fs.readFileSync(legacy, 'utf8'), original);
});
