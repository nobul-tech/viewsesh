import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_MODELS_PATH,
  evaluateHarnessDue,
  isHarnessArtifact,
  LAUNCHD_LABEL,
  loadModelsConfig,
  resolveModel,
  runScheduled,
  runScheduledCli,
  type ScheduledDeps,
  type TierRunSpec,
} from '../src/scheduled.ts';

const mkTmp = (p: string): string => fs.mkdtempSync(path.join(os.tmpdir(), p));

test('models.json loader: loads models.json for all harnesses, applies --model override, and rejects invalid config', () => {
  const cfg = loadModelsConfig(DEFAULT_MODELS_PATH);
  assert.equal(cfg.schemaVersion, 1);
  assert.deepEqual([cfg.harnesses['claude-code'].model, cfg.harnesses.cursor.model, cfg.harnesses.antigravity.model], ['haiku', 'auto', 'gemini-4-carbon-low']);
  assert.deepEqual(
    [cfg.harnesses['claude-code'].reportsCostUsd, cfg.harnesses.cursor.reportsCostUsd, cfg.harnesses.antigravity.reportsCostUsd],
    [true, true, false],
  );
  for (const h of ['claude-code', 'cursor', 'antigravity'] as const) assert.ok(cfg.harnesses[h].rationale.length > 10);
  assert.deepEqual(resolveModel(cfg, 'claude-code'), { model: 'haiku', reportsCostUsd: true });
  assert.deepEqual(resolveModel(cfg, 'claude-code', 'sonnet'), { model: 'sonnet', reportsCostUsd: true });
  assert.deepEqual(resolveModel(cfg, 'antigravity', 'gemini-4-pro'), { model: 'gemini-4-pro', reportsCostUsd: false });
  const tmp = mkTmp('viewsesh-models-');
  try {
    assert.throws(() => loadModelsConfig(path.join(tmp, 'missing.json')), /models\.json|missing/i);
    const bad = path.join(tmp, 'bad.json');
    fs.writeFileSync(bad, JSON.stringify({ schemaVersion: 1, harnesses: { 'claude-code': { model: 'haiku', reportsCostUsd: true, rationale: 'ok' } } }));
    assert.throws(() => loadModelsConfig(bad), /cursor|antigravity/i);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-240: --print-launchd prints valid read-only plist with RFC-0014 keys, --at override, launchctl commands, and exits 2 on invalid --at', () => {
  const tmp = mkTmp('viewsesh-launchd-');
  try {
    const env = {
      repoRoot: tmp,
      commonGitDir: path.join(tmp, '.git'),
      nodePath: '/opt/node/bin/node',
      npmCliPath: '/opt/node/lib/node_modules/npm/bin/npm-cli.js',
      pathDirs: ['/opt/node/bin', '/usr/bin', '/opt/homebrew/bin', '/Users/fixture-user/.local/bin'],
      uid: 501,
    };
    const def = runScheduledCli(['--print-launchd'], env);
    assert.equal(def.exitCode, 0);
    assert.equal(fs.readdirSync(tmp).length, 0);
    const patterns = [
      new RegExp(`<key>Label</key>\\s*<string>${LAUNCHD_LABEL}</string>`),
      /<key>ProgramArguments<\/key>\s*<array>\s*<string>\/opt\/node\/bin\/node<\/string>\s*<string>\/opt\/node\/lib\/node_modules\/npm\/bin\/npm-cli\.js<\/string>\s*<string>run<\/string>\s*<string>harness:scheduled<\/string>\s*<\/array>/,
      /<key>WorkingDirectory<\/key>/,
      /<key>EnvironmentVariables<\/key>[\s\S]*<key>PATH<\/key>\s*<string>\/opt\/node\/bin:\/usr\/bin:\/opt\/homebrew\/bin:\/Users\/fixture-user\/\.local\/bin<\/string>/,
      /<key>StartCalendarInterval<\/key>\s*<dict>\s*<key>Hour<\/key>\s*<integer>10<\/integer>\s*<key>Minute<\/key>\s*<integer>17<\/integer>\s*<\/dict>/,
      /<key>StandardOutPath<\/key>\s*<string>[^<]+\/viewsesh\/harness-eval\/scheduled\.log<\/string>/,
      /<key>StandardErrorPath<\/key>\s*<string>[^<]+\/viewsesh\/harness-eval\/scheduled\.log<\/string>/,
      /launchctl bootstrap gui\/501 ~\/Library\/LaunchAgents\/tech\.nobul\.viewsesh\.harness-scheduled\.plist/,
      /launchctl bootout gui\/501\/tech\.nobul\.viewsesh\.harness-scheduled/,
    ];
    for (const re of patterns) assert.match(def.stdout, re);
    assert.doesNotMatch(def.stdout, /\/bin\/(?:sh|bash|zsh)|cmd\.exe/);
    const custom = runScheduledCli(['--print-launchd', '--at', '06:05'], env);
    assert.equal(custom.exitCode, 0);
    assert.match(custom.stdout, /<key>Hour<\/key>\s*<integer>6<\/integer>\s*<key>Minute<\/key>\s*<integer>5<\/integer>/);
    if (process.platform === 'darwin') {
      const m = /<\?xml[\s\S]*<\/plist>/.exec(custom.stdout);
      assert.ok(m !== null);
      assert.equal(spawnSync('plutil', ['-lint', '-'], { input: m[0], encoding: 'utf8' }).status, 0);
    }
    const bad = runScheduledCli(['--print-launchd', '--at', '25:99'], env);
    assert.equal(bad.exitCode, 2);
    assert.match(bad.stderr, /HH:MM/i);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-239: isHarnessArtifact and evaluateHarnessDue trigger on no-run, artifact change, version change, 7d age, and skip when fresh', () => {
  const yes =
    'agents/rules/harness.md AGENTS.md packages/core/CLAUDE.md docs/design-principles.md REVIEW.md .claude/settings.json .cursor/cli.json .cursorignore .agents/hooks.json docs/engineering/context-profiles.md docs/engineering/rfc-summary.md docs/engineering/agentic-development.md tools/agent-hooks/src/a.ts tools/agent-sync/src/a.ts tools/agent-gates/src/a.ts tools/md-lint/src/a.ts tools/harness-eval/models.json .github/workflows/harness-eval.yml';
  for (const p of yes.split(' ')) assert.equal(isHarnessArtifact(p), true, p);
  for (const p of 'docs/decisions.md rfcs/0001-architecture.md packages/core/src/index.ts README.md'.split(' ')) assert.equal(isHarnessArtifact(p), false, p);
  const now = new Date('2026-12-13T10:17:00Z');
  const run = { commit: 'aaaa111', harnessVersion: '1.5.28', date: '2026-12-11T10:17:00Z' };
  const due = (lastRun: typeof run | null, changedFiles: string[], installedVersion: string) =>
    evaluateHarnessDue({ lastRun, changedFiles, installedVersion, now });
  assert.deepEqual(due(null, [], '1.5.28'), { due: true, reasons: ['no-prior-run'], compareBase: null });
  assert.deepEqual(due(run, ['agents/rules/harness.md'], '1.5.28'), { due: true, reasons: ['artifact-changed'], compareBase: 'aaaa111' });
  assert.deepEqual(due(run, ['docs/decisions.md'], '1.5.29'), { due: true, reasons: ['version-changed'], compareBase: null });
  assert.deepEqual(due({ ...run, date: '2026-12-06T10:17:00Z' }, [], '1.5.28'), { due: true, reasons: ['age-7d'], compareBase: null });
  assert.deepEqual(due(run, ['docs/decisions.md'], '1.5.28'), { due: false, reasons: [], compareBase: null });
});

test('REQ-HRN-239: runScheduled handles --dry-run, live/stale scheduled.lock, CI claude-code fallback, and fetch failure', () => {
  const tmp = mkTmp('viewsesh-sched-');
  const commonGitDir = path.join(tmp, '.git');
  const lockPath = path.join(commonGitDir, 'viewsesh', 'harness-eval', 'scheduled.lock');
  try {
    const ran: TierRunSpec[] = [];
    const deps: ScheduledDeps = {
      now: () => new Date('2026-12-13T10:17:00Z'),
      fetchOrigin: () => ({ ok: true }),
      getOriginMainCommit: () => 'bbbb222',
      getOriginNodeVersion: () => process.versions.node,
      getCiClaudeLastRunDate: () => '2026-12-10T05:17:00Z',
      getLastLocalRun: (h) => (h === 'cursor' ? { commit: 'aaaa111', harnessVersion: '1.0', date: '2026-12-12T10:00:00Z' } : null),
      getChangedFiles: () => ['agents/rules/harness.md'],
      getInstalledVersion: () => '1.0',
      syncStatus: () => {},
      runTiers: (spec) => {
        ran.push(spec);
        return { ok: true };
      },
      publishResults: () => {},
    };
    const dry = runScheduled({ repoRoot: tmp, commonGitDir, dryRun: true, deps });
    assert.deepEqual(
      [dry.exitCode, ran.length, fs.existsSync(lockPath), dry.decisions.cursor?.compareBase, dry.decisions['claude-code']],
      [0, 0, false, 'aaaa111', undefined],
    );
    fs.mkdirSync(path.dirname(lockPath), { recursive: true });
    fs.writeFileSync(lockPath, JSON.stringify({ pid: 99999, startedAt: '2026-12-13T09:00:00Z', updatedAt: '2026-12-13T10:00:00Z' }));
    const live = runScheduled({ repoRoot: tmp, commonGitDir, deps: { ...deps, isPidAlive: () => true } });
    assert.deepEqual([live.exitCode, live.locked, ran.length], [0, true, 0]);
    const dead = runScheduled({
      repoRoot: tmp,
      commonGitDir,
      deps: { ...deps, isPidAlive: () => false, getCiClaudeLastRunDate: () => '2026-12-01T05:17:00Z' },
    });
    assert.equal(dead.exitCode, 0);
    assert.deepEqual(
      ran.map((r) => r.harness),
      ['cursor', 'antigravity', 'claude-code'],
    );
    assert.equal(fs.existsSync(lockPath), false);
    ran.length = 0;
    fs.writeFileSync(lockPath, JSON.stringify({ pid: 99999, startedAt: '2026-12-11T08:00:00Z', updatedAt: '2026-12-11T08:00:00Z' }));
    assert.equal(runScheduled({ repoRoot: tmp, commonGitDir, deps: { ...deps, isPidAlive: () => true, getCiClaudeLastRunDate: () => null } }).exitCode, 0);
    assert.equal(ran.length, 3);
    ran.length = 0;
    const failed = runScheduled({ repoRoot: tmp, commonGitDir, deps: { ...deps, fetchOrigin: () => ({ ok: false, error: 'offline' }) } });
    assert.deepEqual([failed.exitCode, failed.fetchFailed, ran.length], [1, true, 0]);
    const noTiers = runScheduled({
      repoRoot: tmp,
      commonGitDir,
      deps: { ...deps, runTiers: undefined, publishResults: () => {} },
    });
    assert.equal(noTiers.exitCode, 1);
    assert.match(noTiers.logs.join('\n'), /Failed to checkout|harness:live|Tier run failed/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
