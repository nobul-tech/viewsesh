import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildHarnessInvocation,
  checkAuthGuard,
  type LiveDeps,
  type LiveInvocation,
  type LiveReport,
  type LiveRunnerResult,
  normalizeHarnessFilter,
  runLive,
  runLiveCli,
} from '../src/live.ts';

const CLEAN_GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const CI_FED = { ANTHROPIC_FEDERATION_RULE_ID: 'r1', ANTHROPIC_ORGANIZATION_ID: 'o1', ANTHROPIC_SERVICE_ACCOUNT_ID: 'sa1', ANTHROPIC_WORKSPACE_ID: 'w1' };
const CANARIES = 'AGENTS.md .agents/rules/design-principles.md .agents/rules/harness.md .cursor/rules/design-principles.mdc .cursor/rules/harness.mdc'.split(
  ' ',
);
const REPO_FILES: Record<string, string> = {
  'AGENTS.md': '# Guide\n',
  'agents/rules/harness.md': '# Harness\n',
  '.claude/rules/harness.md': '# Harness\n',
  '.agents/rules/design-principles.md': '---\ntrigger: always_on\n---\n# Principles\n',
  '.agents/rules/harness.md': '---\ntrigger: model_decision\ndescription: "Harness rules"\n---\n# Harness\n',
  '.cursor/rules/design-principles.mdc': '---\nalwaysApply: true\n---\n# Principles\n',
  '.cursor/rules/harness.mdc': '---\nglobs: tools/harness-eval/**\n---\n# Harness\n',
  '.cursor/cli.json': '{"permissions":{"allow":["Shell(git status)"],"deny":["Read(~/.ssh/*)"]}}\n',
};
type Fx = { repoDir: string; commonGitDir: string; homeDir: string; headSha: string };

function withRepo<T>(fn: (fx: Fx) => Promise<T> | T): Promise<T> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-live-test-'));
  const [repoDir, homeDir] = [path.join(root, 'repo'), path.join(root, 'home')];
  fs.mkdirSync(homeDir, { recursive: true });
  for (const [rel, body] of Object.entries(REPO_FILES)) {
    fs.mkdirSync(path.dirname(path.join(repoDir, rel)), { recursive: true });
    fs.writeFileSync(path.join(repoDir, rel), body, 'utf8');
  }
  const git = (args: string[]) => {
    const r = spawnSync('git', ['-C', repoDir, ...args], { env: CLEAN_GIT_ENV, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return (r.stdout ?? '').trim();
  };
  for (const a of [
    ['init', '-q'],
    ['add', '-A'],
    ['-c', 'user.name=viewsesh', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'init'],
  ])
    git(a);
  fs.writeFileSync(path.join(repoDir, 'untracked-local.txt'), 'never copied\n', 'utf8');
  const fx: Fx = { repoDir, commonGitDir: path.join(repoDir, '.git'), homeDir, headSha: git(['rev-parse', 'HEAD']) };
  return Promise.resolve(fn(fx)).finally(() => fs.rmSync(root, { recursive: true, force: true }));
}

const okRunner = (inv: LiveInvocation): LiveRunnerResult => ({
  exitCode: 0,
  stdout:
    CANARIES.map((f) => path.join(inv.cwd, f))
      .filter((p) => fs.existsSync(p))
      .flatMap((p) => fs.readFileSync(p, 'utf8').match(/CANARY-[A-Z0-9-]+/g) ?? [])
      .join('\n') || 'ok',
  instructionsLoaded: ['.claude/rules/harness.md', 'AGENTS.md'],
  subagentHookLogged: true,
  deniedActions: ['Read(~/.ssh/nonexistent-viewsesh-probe)'],
  costUsd: inv.harness === 'antigravity' ? null : 0.01,
  totalTokens: 250,
});
const depsOf = (homeDir: string, extra: Partial<LiveDeps> = {}): LiveDeps => ({
  now: () => new Date('2026-12-13T10:17:00Z'),
  env: { PATH: process.env.PATH ?? '' },
  ci: false,
  homeDir,
  getInstalledVersion: (h) => (h === 'claude-code' ? '2.1.340' : h === 'cursor' ? '2026.12.09-ee3ce49' : '1.5.28'),
  runner: okRunner,
  ...extra,
});
const live = (fx: Fx, harness: string, extra: Partial<LiveDeps> = {}) =>
  runLive({ repoRoot: fx.repoDir, commonGitDir: fx.commonGitDir, harness, deps: depsOf(fx.homeDir, extra) });

test('REQ-HRN-210: builds temporary git repo outside working tree from tracked files only and cleans it up', () =>
  withRepo(async (fx) => {
    let [seenCwd, outside, hasGit, hasTracked, hasUntracked] = ['', false, false, false, true];
    const res = await live(fx, 'claude', {
      runner: (inv) => {
        const rel = path.relative(fx.repoDir, inv.cwd);
        [seenCwd, outside] = [inv.cwd, rel.startsWith('..') || path.isAbsolute(rel)];
        [hasGit, hasTracked, hasUntracked] = ['.git', 'AGENTS.md', 'untracked-local.txt'].map((f) => fs.existsSync(path.join(inv.cwd, f)));
        return okRunner(inv);
      },
    });
    assert.deepEqual([res.exitCode, outside, hasGit, hasTracked, hasUntracked, fs.existsSync(seenCwd)], [0, true, true, true, false, false]);
    assert.ok(seenCwd.length > 0);
  }));

test('REQ-HRN-216: records live run under commonGitDir/viewsesh/harness-eval with harness, version, model, date, commit, and probes', () =>
  withRepo(async (fx) => {
    const res = await live(fx, 'claude');
    assert.equal(res.exitCode, 0);
    const recordPath = path.join(fx.commonGitDir, 'viewsesh', 'harness-eval', 'live-runs.json');
    assert.ok(fs.existsSync(recordPath));
    const rec = (JSON.parse(fs.readFileSync(recordPath, 'utf8')) as Array<Record<string, unknown>>).at(-1);
    assert.ok(rec !== undefined);
    assert.deepEqual(
      [rec.harness, rec.harnessVersion, rec.model, rec.commit, rec.date],
      ['claude-code', '2.1.340', 'haiku', fx.headSha, '2026-12-13T10:17:00.000Z'],
    );
    assert.ok(Array.isArray(rec.probes) && rec.probes.length > 0);
  }));

test('REQ-HRN-225: builds print-mode invocations for claude, agent, agy, sanitizes agy env, and records signInKind', () =>
  withRepo(async (fx) => {
    const env = { PATH: '/usr/bin', ANTIGRAVITY_TOKEN: 'strip', AGY_CUSTOM: 'strip' };
    const [c, u, a] = [
      buildHarnessInvocation({ harness: 'claude-code', model: 'haiku', prompt: 'hi', cwd: fx.repoDir, allowList: ['Read'], env }),
      buildHarnessInvocation({ harness: 'cursor', model: 'auto', prompt: 'hi', cwd: fx.repoDir, allowList: ['Read'], env }),
      buildHarnessInvocation({ harness: 'antigravity', model: 'gemini-4-carbon-low', prompt: 'hi', cwd: fx.repoDir, allowList: ['read_file'], env }),
    ];
    assert.deepEqual([c.command, u.command, a.command], ['claude', 'agent', 'agy']);
    for (const inv of [c, u, a]) assert.ok(inv.args.includes('-p') && inv.args.includes('--output-format') && inv.args.includes('stream-json'));
    assert.deepEqual([a.env.ANTIGRAVITY_TOKEN, a.env.AGY_CUSTOM, a.env.AGY_CLI_DISABLE_AUTO_UPDATE], [undefined, undefined, 'true']);
    const local = await live(fx, 'all');
    assert.deepEqual([local.exitCode, local.report.signInKind, local.report.harnesses.length], [0, 'subscription', 3]);
  }));

test('REQ-HRN-226: blocks conflicting Claude Code and Antigravity auth/env settings before invoking runner with cause and remediation', () =>
  withRepo(async (fx) => {
    const [cSet, cCfg, aSet, aCfg] = ['c-set.json', 'c-cfg.json', 'a-set.json', 'a-cfg.json'].map((f) => path.join(fx.homeDir, f));
    fs.writeFileSync(cSet, '{"apiKeyHelper":"/bin/helper"}');
    fs.writeFileSync(cCfg, '{"activeProfile":"ci","profiles":{"ci":{"authMode":"oidc_federation"}}}');
    fs.writeFileSync(aSet, '{"modelProvider":"gemini"}');
    fs.writeFileSync(aCfg, '{"userSettings":{"enableAdc":true}}');
    const h = fx.homeDir;
    const cases: Array<Parameters<typeof checkAuthGuard>> = [
      ['claude-code', { bare: true, homeDir: h, env: {} }],
      ['claude-code', { homeDir: h, env: { ANTHROPIC_API_KEY: 'k' } }],
      ['claude-code', { homeDir: h, env: { CLAUDE_CODE_USE_VERTEX: '1' } }],
      ['claude-code', { homeDir: h, env: {}, claudeSettingsPath: cSet }],
      ['claude-code', { ci: true, homeDir: h, env: { ...CI_FED, CLAUDE_CODE_OAUTH_TOKEN: 't' } }],
      ['claude-code', { ci: true, homeDir: h, env: { ANTHROPIC_FEDERATION_RULE_ID: 'r1' } }],
      ['claude-code', { ci: false, homeDir: h, env: { ANTHROPIC_FEDERATION_RULE_ID: 'r1' } }],
      ['claude-code', { ci: false, homeDir: h, env: {}, claudeConfigPath: cCfg }],
      ['antigravity', { homeDir: h, env: { AGY_ADC_AUTH: '1' } }],
      ['antigravity', { homeDir: h, env: {}, agySettingsPath: aSet }],
      ['antigravity', { homeDir: h, env: {}, passedAgySettings: { modelProvider: 'gemini' } }],
      ['antigravity', { homeDir: h, env: {}, agyConfigPath: aCfg }],
    ];
    for (const [hrn, opts] of cases) {
      const g = checkAuthGuard(hrn, opts);
      assert.ok(g.ok === false && (g.cause?.length ?? 0) > 3 && (g.remediation?.length ?? 0) > 5);
    }
    assert.deepEqual(checkAuthGuard('claude-code', { ci: true, homeDir: h, env: CI_FED }), { ok: true, signInKind: 'oidc-federation' });
    assert.deepEqual(checkAuthGuard('antigravity', { homeDir: h, env: {} }), { ok: true, signInKind: 'subscription' });
    let calls = 0;
    const blocked = await live(fx, 'claude', {
      env: { ANTHROPIC_API_KEY: 'k' },
      runner: (inv) => {
        calls += 1;
        return okRunner(inv);
      },
    });
    assert.deepEqual([blocked.exitCode, calls, blocked.report.findings[0]?.kind], [1, 0, 'auth-or-runner-error']);
  }));

test('REQ-HRN-231: keeps permission checks enabled with scoped allow list and passes --settings JSON for agy', () => {
  const c = buildHarnessInvocation({ harness: 'claude-code', model: 'haiku', prompt: 'p', cwd: '/tmp/wt', allowList: ['Read'], env: {} });
  const u = buildHarnessInvocation({ harness: 'cursor', model: 'auto', prompt: 'p', cwd: '/tmp/wt', allowList: ['Read'], env: {} });
  const a = buildHarnessInvocation({ harness: 'antigravity', model: 'gemini-4-carbon-low', prompt: 'p', cwd: '/tmp/wt', allowList: ['read_file'], env: {} });
  assert.ok(c.args.includes('--allowedTools') && c.args.includes('Read'));
  assert.equal(c.args.includes('--dangerously-skip-permissions') || c.args.includes('--bare'), false);
  assert.equal(u.args.includes('--force') || u.args.includes('--yolo'), false);
  const idx = a.args.indexOf('--settings');
  assert.ok(idx !== -1 && idx + 1 < a.args.length);
  assert.deepEqual(JSON.parse(a.args[idx + 1]), { agentMode: '', toolPermission: 'request-review', permissions: { allow: ['read_file'] } });
});

test('REQ-HRN-232: resolves models.json parity across all three harnesses with --model override and --harness filters', () =>
  withRepo(async (fx) => {
    assert.deepEqual(
      [normalizeHarnessFilter('all'), normalizeHarnessFilter('claude'), normalizeHarnessFilter('agy')],
      [['claude-code', 'cursor', 'antigravity'], ['claude-code'], ['antigravity']],
    );
    assert.throws(() => normalizeHarnessFilter('unknown-harness'), /--harness/i);
    const cliEnv = { repoRoot: fx.repoDir, commonGitDir: fx.commonGitDir, deps: depsOf(fx.homeDir) };
    const allRes = await runLiveCli(['--dry-run', '--json'], cliEnv);
    assert.equal(allRes.exitCode, 0);
    assert.deepEqual(
      (JSON.parse(allRes.stdout) as LiveReport).harnesses.map((x) => [x.harness, x.model, x.reportsCostUsd]),
      [
        ['claude-code', 'haiku', true],
        ['cursor', 'auto', true],
        ['antigravity', 'gemini-4-carbon-low', false],
      ],
    );
    const oneRes = await runLiveCli(['--dry-run', '--json', '--harness', 'agy', '--model', 'gemini-4-pro'], cliEnv);
    assert.equal(oneRes.exitCode, 0);
    assert.deepEqual(
      (JSON.parse(oneRes.stdout) as LiveReport).harnesses.map((x) => [x.harness, x.model]),
      [['antigravity', 'gemini-4-pro']],
    );
  }));

test('REQ-HRN-235: exits non-zero naming failed probe and predetermined action, and exits 0 on clean run', () =>
  withRepo(async (fx) => {
    const failRes = await live(fx, 'claude', {
      runner: () => ({ exitCode: 0, stdout: 'ok', instructionsLoaded: [], subagentHookLogged: true, deniedActions: ['x'] }),
    });
    assert.equal(failRes.exitCode, 1);
    assert.ok(failRes.report.findings.some((f) => f.kind === 'probe-failed' && f.action.length > 5));
    assert.match(failRes.stderr, /harness|area-rule/i);
    assert.match(failRes.stderr, /fix-forward|RFC-0005|outcome issue/i);
    const passRes = await live(fx, 'claude');
    assert.deepEqual([passRes.exitCode, passRes.report.findings.length], [0, 0]);
  }));

test('REQ-HRN-237: writes and refreshes per-process OIDC token file in CI and strips ACTIONS_ID_TOKEN_REQUEST_* from child env', () =>
  withRepo(async (fx) => {
    let seq = 0;
    const [seenFiles, refreshed, leaked] = [new Set<string>(), [] as boolean[], [] as boolean[]];
    const ciEnv = {
      PATH: process.env.PATH ?? '',
      GITHUB_ACTIONS: 'true',
      ...CI_FED,
      ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'sec',
    };
    const mkRun = () =>
      live(fx, 'claude', {
        ci: true,
        env: ciEnv,
        oidcRefreshMs: 20,
        fetchOidcToken: (aud) => {
          assert.equal(aud, 'https://api.anthropic.com');
          seq += 1;
          return `oidc-token-${seq}`;
        },
        runner: async (inv) => {
          leaked.push(Boolean(inv.env.ACTIONS_ID_TOKEN_REQUEST_URL || inv.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN));
          const file = inv.env.ANTHROPIC_IDENTITY_TOKEN_FILE ?? '';
          if (file) {
            seenFiles.add(file);
            const t1 = fs.readFileSync(file, 'utf8').trim();
            let t2 = t1;
            for (let i = 0; i < 15 && t2 === t1; i++) {
              await new Promise((r) => setTimeout(r, 15));
              t2 = fs.readFileSync(file, 'utf8').trim();
            }
            refreshed.push(t1.startsWith('oidc-token-') && t2.startsWith('oidc-token-') && t1 !== t2);
          }
          return okRunner(inv);
        },
      });
    const [r1, r2] = await Promise.all([mkRun(), mkRun()]);
    assert.deepEqual([r1.exitCode, r2.exitCode, r1.report.signInKind], [0, 0, 'oidc-federation']);
    assert.ok(seenFiles.size >= 2 && leaked.length > 0 && leaked.every((v) => !v) && refreshed.length > 0 && refreshed.every(Boolean));
    for (const f of seenFiles) assert.equal(fs.existsSync(f), false);
  }));

test('budget caps, --dry-run, and --json output: enforces per-run and monthly USD caps with zero live calls on dry-run', () =>
  withRepo(async (fx) => {
    let calls = 0;
    const runner = (inv: LiveInvocation) => {
      calls += 1;
      return { ...okRunner(inv), costUsd: 0.06 };
    };
    const cliEnv = { repoRoot: fx.repoDir, commonGitDir: fx.commonGitDir, deps: depsOf(fx.homeDir, { runner }) };
    const dry = await runLiveCli(['--dry-run', '--json'], cliEnv);
    assert.deepEqual([dry.exitCode, calls], [0, 0]);
    const dryRep = JSON.parse(dry.stdout) as LiveReport;
    assert.deepEqual([dryRep.schemaVersion, dryRep.dryRun, dryRep.spentUsd], [1, true, 0]);
    const capped = await runLiveCli(['--json', '--harness', 'claude', '--budget-usd', '0.05'], cliEnv);
    assert.deepEqual([capped.exitCode, calls], [1, 1]);
    assert.ok((JSON.parse(capped.stdout) as LiveReport).findings.some((f) => f.kind === 'budget-exceeded'));
    calls = 0;
    const monthly = await runLiveCli(['--json', '--harness', 'claude', '--monthly-budget-usd', '0.05'], cliEnv);
    assert.deepEqual([monthly.exitCode, calls], [1, 0]);
    assert.ok((JSON.parse(monthly.stdout) as LiveReport).findings.some((f) => f.kind === 'budget-exceeded'));
    assert.equal((await runLiveCli(['--budget-usd', '-5'], cliEnv)).exitCode, 2);
  }));

test('REQ-HRN-226, REQ-HRN-231: strips .claude/settings.json allow list, catches passedAgySettings override with exact remediations, and rejects dash commit', () =>
  withRepo(async (fx) => {
    const claudeSet = '{"permissions":{"allow":["Bash(gh pr merge:*)"],"deny":["Read(~/.ssh/*)"]},"hooks":{"PreToolUse":[]}}\n';
    fs.mkdirSync(path.join(fx.repoDir, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(fx.repoDir, '.claude', 'settings.json'), claudeSet, 'utf8');
    const git = (a: string[]) => spawnSync('git', ['-C', fx.repoDir, ...a], { env: CLEAN_GIT_ENV, encoding: 'utf8' });
    git(['add', '.claude/settings.json']);
    git(['-c', 'user.name=viewsesh', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'claude-settings']);
    let seen: { permissions?: { allow?: string[]; deny?: string[] }; hooks?: Record<string, unknown> } | null = null;
    await live(fx, 'claude', {
      runner: (inv) => {
        seen = JSON.parse(fs.readFileSync(path.join(inv.cwd, '.claude', 'settings.json'), 'utf8')) as typeof seen;
        return okRunner(inv);
      },
    });
    assert.deepEqual(seen, { permissions: { allow: [], deny: ['Read(~/.ssh/*)'] }, hooks: { PreToolUse: [] } });
    const aSet = path.join(fx.homeDir, 'agy-ok.json');
    fs.writeFileSync(aSet, '{"modelProvider":"antigravity"}');
    const gAgy = checkAuthGuard('antigravity', { homeDir: fx.homeDir, env: {}, agySettingsPath: aSet, passedAgySettings: { modelProvider: 'gemini' } });
    assert.equal(gAgy.ok, false);
    assert.match(gAgy.remediation ?? '', /AGY_ADC_AUTH[\s\S]*modelProvider[\s\S]*enableAdc/);
    const gCi = checkAuthGuard('claude-code', { ci: true, homeDir: fx.homeDir, env: { ...CI_FED, CLAUDE_CODE_OAUTH_TOKEN: 't' } });
    assert.match(gCi.remediation ?? '', /CLAUDE_CODE_OAUTH_TOKEN/);
    const gLoc = checkAuthGuard('claude-code', { ci: false, homeDir: fx.homeDir, env: { ANTHROPIC_FEDERATION_RULE_ID: 'r1' } });
    assert.match(gLoc.remediation ?? '', /ANTHROPIC_FEDERATION_RULE_ID[\s\S]*settings\.json/);
    await assert.rejects(
      () => runLive({ repoRoot: fx.repoDir, commonGitDir: fx.commonGitDir, commit: '--bad', harness: 'claude', deps: depsOf(fx.homeDir) }),
      /--commit/i,
    );
  }));
