import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as sched from '../src/scheduled.ts';
import {
  buildPublishArtifact,
  buildTierCommand,
  DEFAULT_MODELS_PATH,
  evaluateHarnessDue,
  isHarnessArtifact,
  LAUNCHD_LABEL,
  loadModelsConfig,
  parseTierMetrics,
  resolveModel,
  resolveNpmCliPath,
  runScheduled,
  runScheduledCli,
  type ScheduledDeps,
  type ScheduledRun,
  syncDefaultStatus,
  type TierRunSpec,
} from '../src/scheduled.ts';
import { type GitHubComment, type GitHubIssue, type IssuesClient, parseRunArtifact } from '../src/status.ts';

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
      /<key>EnvironmentVariables<\/key>[\s\S]*<key>PATH<\/key>\s*<string>\/opt\/node\/bin:\/usr\/bin:\/opt\/homebrew\/bin:\/Users\/fixture-user\/\.local\/bin:\/bin:\/usr\/sbin:\/sbin<\/string>/,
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

test('REQ-HRN-240: --print-launchd PATH holds the discovered tool directories, then /usr/bin, /bin, /usr/sbin and /sbin for the shell npm spawns', () => {
  const tmp = mkTmp('viewsesh-launchd-path-');
  try {
    const pathDirs = ['/opt/homebrew/Cellar/node/26.15.0/bin', '/opt/homebrew/bin', '/usr/bin', '/Users/fixture-user/.local/bin'];
    const env = {
      repoRoot: tmp,
      commonGitDir: path.join(tmp, '.git'),
      nodePath: '/opt/homebrew/Cellar/node/26.15.0/bin/node',
      npmCliPath: '/opt/homebrew/lib/node_modules/npm/bin/npm-cli.js',
      pathDirs,
      uid: 501,
    };
    const r = runScheduledCli(['--print-launchd'], env);
    assert.equal(r.exitCode, 0);
    const m = /<key>PATH<\/key>\s*<string>([^<]*)<\/string>/.exec(r.stdout);
    assert.ok(m !== null, 'expected a PATH entry in EnvironmentVariables');
    const dirs = m[1].split(':');
    for (const d of ['/usr/bin', '/bin', '/usr/sbin', '/sbin']) assert.ok(dirs.includes(d), `PATH lacks ${d}: ${m[1]}`);
    assert.deepEqual(dirs.slice(0, pathDirs.length), pathDirs, 'discovered directories keep their order ahead of the system directories');
    assert.equal(new Set(dirs).size, dirs.length, `PATH lists each directory once: ${m[1]}`);
    assert.equal(fs.readdirSync(tmp).length, 0);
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
    const ran: ScheduledRun[] = [];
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

test('REQ-HRN-239: installed versions read from --version output reduce to the version token the status writer keeps', () => {
  const parse = (sched as Record<string, unknown>).parseHarnessVersion as ((raw: string) => string | null) | undefined;
  assert.equal(typeof parse, 'function', 'expected an exported parseHarnessVersion');
  const p = parse as (raw: string) => string | null;
  const raws = { 'claude-code': '2.1.346 (Claude Code)\n', cursor: 'grok 2.0.15 (f5c6f2a85b5a, public 1.0.106) [unified]', antigravity: '1.5.30\n' };
  assert.deepEqual([p(raws['claude-code']), p(raws.cursor), p(raws.antigravity)], ['2.1.346', '2.0.15', '1.5.30']);
  assert.equal(p('2025.10.28-0a91dc2'), '2025.10.28-0a91dc2');
  assert.equal(p('v1.2.3-beta.1+build.5 (channel)'), '1.2.3-beta.1+build.5');
  assert.deepEqual([p('no version here'), p('')], [null, null]);
  const cfg = loadModelsConfig(DEFAULT_MODELS_PATH);
  const ran: TierRunSpec[] = (['cursor', 'antigravity', 'claude-code'] as const).map((h) => ({
    harness: h,
    model: cfg.harnesses[h].model,
    commit: 'df1eb39',
    compareBase: null,
  }));
  const iso = '2026-12-13T22:30:31.975Z';
  const art = buildPublishArtifact({
    ran,
    metricsByHarness: {},
    cfg,
    iso,
    runId: 'local-20261213223031',
    nodeVersionMismatch: null,
    getVersion: (h) => p(raws[h]) ?? 'unknown',
  });
  assert.deepEqual(
    parseRunArtifact(art).runs.map((r) => [r.harness, r.harnessVersion]),
    [
      ['cursor', '2.0.15'],
      ['antigravity', '1.5.30'],
      ['claude-code', '2.1.346'],
    ],
  );
});

test('REQ-HRN-241: runScheduled logs each rejection the status writer reports when it publishes results', () => {
  const tmp = mkTmp('viewsesh-sched-rej-');
  try {
    const deps = {
      now: () => new Date('2026-12-13T10:17:00Z'),
      fetchOrigin: () => ({ ok: true }),
      getOriginMainCommit: () => 'bbbb222',
      getOriginNodeVersion: () => process.versions.node,
      getCiClaudeLastRunDate: () => null,
      getLastLocalRun: () => null,
      getInstalledVersion: () => '1.0',
      syncStatus: () => {},
      runTiers: () => ({ ok: true }),
      publishResults: () => ['Rejected run: cursor | field=harnessVersion | reason=not a version token'],
    } as unknown as ScheduledDeps;
    const r = runScheduled({ repoRoot: tmp, commonGitDir: path.join(tmp, '.git'), deps });
    assert.equal(r.exitCode, 1, 'a run whose results the writer rejects ends as a failed check');
    assert.match(r.logs.join('\n'), /Rejected run: cursor \| field=harnessVersion/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-239: runScheduled logs an unreadable installed version with its remediation', () => {
  const tmp = mkTmp('viewsesh-sched-ver-');
  try {
    const deps: ScheduledDeps = {
      now: () => new Date('2026-12-13T10:17:00Z'),
      fetchOrigin: () => ({ ok: true }),
      getOriginMainCommit: () => 'bbbb222',
      getOriginNodeVersion: () => process.versions.node,
      getCiClaudeLastRunDate: () => '2026-12-12T05:17:00Z',
      getLastLocalRun: () => ({ commit: 'bbbb222', harnessVersion: '1.0.0', date: '2026-12-12T10:00:00Z' }),
      getChangedFiles: () => [],
      getInstalledVersion: (h) => (h === 'cursor' ? null : '1.0.0'),
      syncStatus: () => {},
      runTiers: () => ({ ok: true }),
      publishResults: () => {},
    };
    const r = runScheduled({ repoRoot: tmp, commonGitDir: path.join(tmp, '.git'), deps });
    const log = r.logs.join('\n');
    assert.match(log, /Installed version of cursor unreadable from 'agent --version'; check the binary on PATH and rerun npm run harness:scheduled\./);
    assert.equal(log.includes('Installed version of antigravity'), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-239: buildTierCommand invokes process.execPath with resolved npm-cli.js and --json without npm.cmd on Windows', () => {
  assert.equal(resolveNpmCliPath('/opt/node/bin/node', 'darwin', {}), '/opt/node/lib/node_modules/npm/bin/npm-cli.js');
  assert.equal(resolveNpmCliPath('C:\\Program Files\\nodejs\\node.exe', 'win32', {}), 'C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js');
  assert.equal(resolveNpmCliPath('/opt/node/bin/node', 'linux', { npm_execpath: '/custom/npm/bin/npm-cli.js' }), '/custom/npm/bin/npm-cli.js');
  const spec: TierRunSpec = { harness: 'cursor', model: 'auto', commit: 'bbbb222', compareBase: 'aaaa111' };
  const winLive = buildTierCommand('harness:live', spec, { nodePath: 'C:\\Program Files\\nodejs\\node.exe', platform: 'win32', env: {} });
  assert.equal(winLive.command, 'C:\\Program Files\\nodejs\\node.exe');
  assert.notEqual(winLive.command, 'npm.cmd');
  assert.match(winLive.args[0], /npm-cli\.js$/);
  assert.ok(winLive.args.includes('harness:live') && winLive.args.includes('--json'));
  assert.equal(winLive.args.includes('--compare'), false);

  const macEval = buildTierCommand('harness:eval', spec, { nodePath: '/opt/node/bin/node', platform: 'darwin', env: {} });
  assert.equal(macEval.command, '/opt/node/bin/node');
  assert.equal(macEval.args[0], '/opt/node/lib/node_modules/npm/bin/npm-cli.js');
  assert.ok(macEval.args.includes('harness:eval') && macEval.args.includes('--json'));
  assert.ok(macEval.args.includes('--compare') && macEval.args.includes('aaaa111'));
});

test('REQ-HRN-242: syncDefaultStatus checks overdue harnesses before writing status.json so newly opened overdue issues appear immediately', () => {
  const tmp = mkTmp('viewsesh-sync-order-');
  const commonGitDir = path.join(tmp, '.git');
  try {
    const now = new Date('2026-12-13T10:17:00Z');
    const issues: GitHubIssue[] = [];
    const comments = new Map<number, GitHubComment[]>();
    let nextIssue = 100;
    let nextComment = 1;
    const client: IssuesClient = {
      listIssues: (state) => (state === 'all' ? [...issues] : issues.filter((i) => i.state === 'open')),
      listComments: (num) => [...(comments.get(num) ?? [])],
      createIssue: (title, body, labels) => {
        const created: GitHubIssue = { number: nextIssue++, title, body, state: 'open', labels, createdAt: now.toISOString() };
        issues.push(created);
        return created;
      },
      createComment: (num, body) => {
        const c: GitHubComment = { id: nextComment++, body, updatedAt: now.toISOString() };
        comments.set(num, [...(comments.get(num) ?? []), c]);
        return c;
      },
      updateComment: (id, body) => ({ id, body, updatedAt: now.toISOString() }),
    };

    const order: string[] = [];
    syncDefaultStatus(client, commonGitDir, now, {
      checkOverdue: () => {
        order.push('checkOverdue');
        return { opened: [], commented: [], skipped: [] };
      },
      syncSnapshot: () => {
        order.push('syncSnapshot');
        return {
          schemaVersion: 1,
          updatedAt: now.toISOString(),
          harnesses: {
            'claude-code': { harness: 'claude-code', lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null },
            cursor: { harness: 'cursor', lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null },
            antigravity: { harness: 'antigravity', lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null },
          },
          openIssues: [],
        };
      },
    });
    assert.deepEqual(order, ['checkOverdue', 'syncSnapshot']);

    const snap = syncDefaultStatus(client, commonGitDir, now);
    const titles = snap.openIssues.map((i) => i.title).sort();
    assert.deepEqual(titles, ['Harness evaluation overdue: antigravity', 'Harness evaluation overdue: claude-code', 'Harness evaluation overdue: cursor']);
    const written = JSON.parse(fs.readFileSync(path.join(commonGitDir, 'viewsesh', 'harness-eval', 'status.json'), 'utf8')) as {
      openIssues: Array<{ title: string }>;
    };
    assert.equal(written.openIssues.length, 3);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('REQ-HRN-241: parseTierMetrics and buildPublishArtifact record real harness:live and harness:eval JSON metrics and findings', () => {
  const cfg = loadModelsConfig(DEFAULT_MODELS_PATH);
  const cursorLive = JSON.stringify({
    schemaVersion: 1,
    harnesses: [{ harness: 'cursor', passed: 5, failed: 1, costUsdTotal: 0.02, costUsdMean: 0.01, totalTokensTotal: 500, totalTokensMean: 250 }],
    findings: [{ kind: 'probe-failed', harness: 'cursor', harnessVersion: '1.2.3', model: 'auto', commit: 'bbbb222', runId: 'live-1' }],
  });
  const cursorEval = JSON.stringify({
    schemaVersion: 1,
    summary: {
      trials: 6,
      regressions: ['case-reg-1'],
      belowTarget: ['HR-1'],
      costUsdTotal: 0.1,
      costUsdMean: 0.02,
      totalTokensTotal: 2500,
      totalTokensMean: 416.7,
    },
    findings: [
      {
        kind: 'below-target',
        harness: 'cursor',
        harnessVersion: '1.2.3',
        model: 'auto',
        commit: 'bbbb222',
        runId: 'eval-1',
        subjectId: 'HR-1',
        measured: 0.67,
        target: 1,
      },
    ],
  });
  const curMetrics = parseTierMetrics('cursor', cursorLive, cursorEval, true);
  assert.deepEqual(
    [curMetrics.livePassed, curMetrics.liveFailed, curMetrics.trials, curMetrics.regressions, curMetrics.belowTarget],
    [5, 1, 6, ['case-reg-1'], ['HR-1']],
  );
  assert.deepEqual([curMetrics.costUsdTotal, curMetrics.costUsdMean, curMetrics.totalTokensTotal, curMetrics.totalTokensMean], [0.12, 0.02, 3000, 416.7]);
  assert.equal(curMetrics.findings.length, 2);

  const agyLive = JSON.stringify({
    schemaVersion: 1,
    harnesses: [{ harness: 'antigravity', passed: 4, failed: 0, costUsdTotal: null, costUsdMean: null, totalTokensTotal: 400, totalTokensMean: 200 }],
    findings: [],
  });
  const agyEval = JSON.stringify({
    schemaVersion: 1,
    summary: { trials: 3, regressions: [], belowTarget: [], costUsdTotal: null, costUsdMean: null, totalTokensTotal: 1500, totalTokensMean: 500 },
    findings: [],
  });
  const agyMetrics = parseTierMetrics('antigravity', agyLive, agyEval, false);
  assert.deepEqual(
    [
      agyMetrics.livePassed,
      agyMetrics.liveFailed,
      agyMetrics.trials,
      agyMetrics.costUsdTotal,
      agyMetrics.costUsdMean,
      agyMetrics.totalTokensTotal,
      agyMetrics.totalTokensMean,
    ],
    [4, 0, 3, null, null, 1900, 500],
  );

  const ran: TierRunSpec[] = [
    { harness: 'cursor', model: 'auto', commit: 'bbbb222', compareBase: 'aaaa111' },
    { harness: 'antigravity', model: 'gemini-4-carbon-low', commit: 'bbbb222', compareBase: null },
  ];
  const artifact = buildPublishArtifact({
    ran,
    metricsByHarness: { cursor: curMetrics, antigravity: agyMetrics },
    cfg,
    iso: '2026-12-13T10:17:00Z',
    runId: 'local-20261213101700',
    nodeVersionMismatch: null,
    getVersion: (h) => (h === 'cursor' ? '1.2.3' : '1.5.28'),
  });
  const parsed = parseRunArtifact(artifact);
  assert.equal(parsed.runs.length, 2);
  assert.deepEqual(
    [parsed.runs[0].livePassed, parsed.runs[0].liveFailed, parsed.runs[0].trials, parsed.runs[0].regressions, parsed.runs[0].belowTarget],
    [5, 1, 6, ['case-reg-1'], ['HR-1']],
  );
  assert.deepEqual(
    [parsed.runs[0].costUsdTotal, parsed.runs[0].costUsdMean, parsed.runs[0].totalTokensTotal, parsed.runs[0].totalTokensMean],
    [0.12, 0.02, 3000, 416.7],
  );
  assert.deepEqual(
    [parsed.runs[1].livePassed, parsed.runs[1].trials, parsed.runs[1].costUsdTotal, parsed.runs[1].totalTokensTotal, parsed.runs[1].totalTokensMean],
    [4, 3, null, 1900, 500],
  );
  assert.equal(parsed.findings.length, 2);
});

test('REQ-HRN-238, REQ-HRN-241: publishes metrics/findings on exit-1 tier findings, runs eval after live findings, and tolerates malformed JSON', () => {
  assert.doesNotThrow(() => parseTierMetrics('cursor', '{bad', '{bad', true));
  const tmp = mkTmp('viewsesh-failpub-');
  const cleanGitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const git = (a: string[]) => assert.equal(spawnSync('git', ['-C', tmp, ...a], { env: cleanGitEnv(), encoding: 'utf8' }).status, 0);
  try {
    const liveOut = JSON.stringify({
      harnesses: [{ harness: 'cursor', passed: 2, failed: 1, costUsdTotal: 0.03, costUsdMean: 0.01, totalTokensTotal: 300, totalTokensMean: 100 }],
      findings: [{ kind: 'probe-failed', harness: 'cursor', harnessVersion: '1.0', model: 'auto', commit: 'c1', runId: 'l1' }],
    });
    const evalOut = JSON.stringify({
      summary: { trials: 3, regressions: ['case-1'], belowTarget: [], costUsdTotal: 0.05, costUsdMean: 0.02, totalTokensTotal: 900, totalTokensMean: 300 },
      findings: [{ kind: 'regression', harness: 'cursor', harnessVersion: '1.0', model: 'auto', commit: 'c1', runId: 'e1', subjectId: 'case-1' }],
    });
    fs.writeFileSync(path.join(tmp, 'live.mjs'), `console.log(${JSON.stringify(liveOut)});process.exit(1);\n`);
    fs.writeFileSync(path.join(tmp, 'eval.mjs'), `console.log(${JSON.stringify(evalOut)});process.exit(1);\n`);
    fs.writeFileSync(
      path.join(tmp, 'package.json'),
      JSON.stringify({ name: 't', scripts: { 'harness:live': 'node live.mjs', 'harness:eval': 'node eval.mjs' } }),
    );
    for (const a of [
      ['init', '-q'],
      ['add', '-A'],
      ['-c', 'user.name=v', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'init'],
    ])
      git(a);
    const sha = spawnSync('git', ['-C', tmp, 'rev-parse', 'HEAD'], { env: cleanGitEnv(), encoding: 'utf8' }).stdout.trim();
    const published: Array<{ ran: TierRunSpec[]; metrics: unknown }> = [];
    const res = runScheduled({
      repoRoot: tmp,
      commonGitDir: path.join(tmp, '.git'),
      deps: {
        now: () => new Date('2026-12-13T10:17:00Z'),
        fetchOrigin: () => ({ ok: true }),
        getOriginMainCommit: () => sha,
        getOriginNodeVersion: () => process.versions.node,
        getCiClaudeLastRunDate: () => '2026-12-12T05:17:00Z',
        getLastLocalRun: (h) => (h === 'cursor' ? null : { commit: sha, harnessVersion: '1.0', date: '2026-12-12T10:00:00Z' }),
        getChangedFiles: () => [],
        getInstalledVersion: () => '1.0',
        syncStatus: () => {},
        publishResults: (ran, _m, metrics) => published.push({ ran, metrics }),
      },
    });
    assert.equal(res.exitCode, 1);
    assert.equal(published.length, 1);
    const cm = (published[0].metrics as Record<string, { liveFailed: number; trials: number; findings: unknown[] }>).cursor;
    assert.deepEqual([cm?.liveFailed, cm?.trials, cm?.findings.length], [1, 3, 2]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
