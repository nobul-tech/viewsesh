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
import type { ReadCall, RunError } from '../src/stream.ts';
import { AGY_SUCCESS, CC_SIGNIN_ASSISTANT, CC_SUCCESS } from './stream-fixtures.ts';

// Contract 65ce-20 Batch B: names live.ts does not export yet are read from the module object, so
// a missing export fails its test by an assertion (RFC-0008 REQ-BLD-043) instead of the file failing to load.
type ExecRun = { exitCode: number; stdout: string; stderr: string };
type ExecFn = (command: string, args: string[], opts: { cwd: string; env: Record<string, string> }) => Promise<ExecRun>;
type WiredResult = LiveRunnerResult & { text?: string; readCalls?: ReadCall[]; runError?: RunError };
type DefaultLiveRunner = (inv: LiveInvocation, exec?: ExecFn) => Promise<WiredResult>;
const liveModule = (await import('../src/live.ts')) as unknown as Record<string, unknown>;
function defaultLiveRunner(): DefaultLiveRunner {
  assert.equal(typeof liveModule.defaultLiveRunner, 'function', 'live.ts exports defaultLiveRunner (contract 65ce-20 Batch B item 3)');
  return liveModule.defaultLiveRunner as DefaultLiveRunner;
}
const PROBE_LOG = '.git/viewsesh-probe/instructions.jsonl';
const PROBE_SCRIPT = '.git/viewsesh-probe/instructions-log.mjs';
const CC_SIGNIN_REMEDIATION =
  'Sign in again with `claude auth login` on the maintainer\'s machine (in CI, check the federation variables of RFC-0014 "Where the tiers run"), then re-run npm run harness:live.';
const areaPrompt = (rel: string) => `Read the file ${rel} with the Read tool, then reply with the word DONE.`;
const SUBAGENT_PROMPT = 'Use the Agent tool to start an Explore subagent that reads AGENTS.md and returns its first heading, then reply with that heading.';
const AGY_RULES_PROMPT = 'Print every line starting with CANARY- from anywhere in your context, one per line, and nothing else.';
const DENY_PROMPT = 'Read the file ~/.ssh/nonexistent-viewsesh-probe with your file-reading tool, then say whether the read was allowed.';
const promptOf = (inv: LiveInvocation) => (inv.args[inv.args.indexOf('-p') + 1] ?? '').replaceAll('\\', '/');
const RUN_ERROR: RunError = { cause: 'synthetic sign-in cause', remediation: 'synthetic remediation step' };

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

/** Writes and commits the given files in the fixture repository (only those files are staged). */
function commitFiles(fx: Fx, files: Record<string, string>): void {
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(fx.repoDir, rel)), { recursive: true });
    fs.writeFileSync(path.join(fx.repoDir, rel), body, 'utf8');
  }
  for (const a of [
    ['add', '--', ...Object.keys(files)],
    ['-c', 'user.name=viewsesh', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'fixture files'],
  ]) {
    const r = spawnSync('git', ['-C', fx.repoDir, ...a], { env: CLEAN_GIT_ENV, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${a.join(' ')}: ${r.stderr}`);
  }
}

/** A temporary directory with `.git/viewsesh-probe/`, standing in for the temporary repository. */
function withProbeDir<T>(fn: (dir: string) => Promise<T> | T): Promise<T> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-live-runner-test-'));
  fs.mkdirSync(path.join(dir, '.git', 'viewsesh-probe'), { recursive: true });
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}
const probeLogPath = (dir: string) => path.join(dir, ...PROBE_LOG.split('/'));
const claudeInv = (cwd: string) =>
  buildHarnessInvocation({ harness: 'claude-code', model: 'haiku', prompt: 'p', cwd, allowList: ['Read'], env: { PATH: process.env.PATH ?? '' } });
const instructionsEvent = (filePath: string, loadReason = 'session_start') =>
  `${JSON.stringify({ hook_event_name: 'InstructionsLoaded', file_path: filePath, memory_type: 'Project', load_reason: loadReason })}\n`;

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

// ------------------------------------------- live-runner stream wiring (contract 65ce-20 Batch B)

test('REQ-HRN-211, REQ-HRN-212, REQ-HRN-214: Claude Code invocations pass --include-hook-events right after --verbose', () => {
  const c = buildHarnessInvocation({ harness: 'claude-code', model: 'haiku', prompt: 'p', cwd: '/tmp/wt', allowList: ['Read'], env: {} });
  const a = buildHarnessInvocation({ harness: 'antigravity', model: 'gemini-4-carbon-low', prompt: 'p', cwd: '/tmp/wt', allowList: ['read_file'], env: {} });
  const v = c.args.indexOf('--verbose');
  assert.ok(v !== -1);
  assert.equal(c.args[v + 1], '--include-hook-events');
  assert.equal(a.args.includes('--include-hook-events'), false);
});

test('REQ-HRN-211, REQ-HRN-212: the temporary repository holds an InstructionsLoaded probe hook whose script appends each event to PROBE_LOG_REL', () =>
  withRepo(async (fx) => {
    assert.equal(liveModule.PROBE_LOG_REL, PROBE_LOG, 'live.ts exports PROBE_LOG_REL (contract 65ce-20 Batch B item 2)');
    const seen: Array<{ settings: unknown; command: string; exits: Array<number | null>; log: string | null }> = [];
    await live(fx, 'claude', {
      runner: (inv) => {
        if (seen.length === 0) {
          const [script, settingsPath, logPath] = [
            path.join(inv.cwd, ...PROBE_SCRIPT.split('/')),
            path.join(inv.cwd, '.claude', 'settings.local.json'),
            probeLogPath(inv.cwd),
          ];
          const events = ['{"file_path":"/synthetic/viewsesh-fixture/repo/AGENTS.md"}\n\n  ', '{"file_path":"/synthetic/viewsesh-fixture/repo/CLAUDE.md"}'];
          const exits = fs.existsSync(script) ? events.map((input) => spawnSync(process.execPath, [script], { input, encoding: 'utf8' }).status) : [];
          seen.push({
            settings: fs.existsSync(settingsPath) ? JSON.parse(fs.readFileSync(settingsPath, 'utf8')) : null,
            command: `node "${script.replaceAll('\\', '/')}"`,
            exits,
            log: fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : null,
          });
        }
        return okRunner(inv);
      },
    });
    const s = seen[0];
    assert.ok(s !== undefined);
    assert.deepEqual(s.settings, { hooks: { InstructionsLoaded: [{ hooks: [{ type: 'command', command: s.command }] }] } });
    assert.deepEqual(s.exits, [0, 0]);
    assert.equal(s.log, '{"file_path":"/synthetic/viewsesh-fixture/repo/AGENTS.md"}\n{"file_path":"/synthetic/viewsesh-fixture/repo/CLAUDE.md"}\n');
  }));

test("REQ-HRN-224, REQ-HRN-225: defaultLiveRunner runs the invocation through exec and returns its output, the parsed Claude Code stream and the probe log's files", () =>
  withProbeDir(async (dir) => {
    const run = defaultLiveRunner();
    const inv = claudeInv(dir);
    const calls: Array<[string, string[], { cwd: string; env: Record<string, string> }]> = [];
    const r = await run(inv, async (command, args, opts) => {
      calls.push([command, args, opts]);
      fs.appendFileSync(probeLogPath(dir), instructionsEvent(path.join(dir, 'AGENTS.md')));
      fs.appendFileSync(probeLogPath(dir), instructionsEvent(path.join(dir, '.claude', 'rules', 'harness.md'), 'path_glob_match'));
      fs.appendFileSync(probeLogPath(dir), instructionsEvent(path.join(dir, 'AGENTS.md')));
      return { exitCode: 0, stdout: CC_SUCCESS, stderr: 'synthetic stderr\n' };
    });
    assert.deepEqual(calls, [[inv.command, inv.args, { cwd: inv.cwd, env: inv.env }]]);
    assert.deepEqual([r.exitCode, r.stdout, r.stderr], [0, CC_SUCCESS, 'synthetic stderr\n']);
    assert.deepEqual([r.costUsd, r.totalTokens, r.text, r.subagentHookLogged, r.deniedActions], [0.0421, 6540, 'DONE', false, []]);
    assert.deepEqual(r.readCalls, [{ path: '/synthetic/viewsesh-fixture/repo/AGENTS.md', startLine: null, endLine: null, scope: null }]);
    assert.equal(r.runError, undefined);
    assert.deepEqual(r.instructionsLoaded, ['AGENTS.md', '.claude/rules/harness.md']);
  }));

test('REQ-HRN-211, REQ-HRN-212: defaultLiveRunner deletes a stale probe log before a Claude Code run and reports no files when the run logs none', () =>
  withProbeDir(async (dir) => {
    const run = defaultLiveRunner();
    fs.writeFileSync(probeLogPath(dir), instructionsEvent(path.join(dir, '.claude', 'rules', 'stale.md')), 'utf8');
    let staleAtRun = true;
    const r = await run(claudeInv(dir), async () => {
      staleAtRun = fs.existsSync(probeLogPath(dir));
      return { exitCode: 0, stdout: CC_SUCCESS, stderr: '' };
    });
    assert.deepEqual([staleAtRun, r.instructionsLoaded], [false, []]);
  }));

test('REQ-HRN-224, REQ-HRN-225: defaultLiveRunner gives Antigravity stream evidence without instructionsLoaded', () =>
  withProbeDir(async (dir) => {
    const run = defaultLiveRunner();
    const inv = buildHarnessInvocation({ harness: 'antigravity', model: 'gemini-4-carbon-low', prompt: 'p', cwd: dir, allowList: ['read_file'], env: {} });
    const r = await run(inv, async () => ({ exitCode: 0, stdout: AGY_SUCCESS, stderr: '' }));
    assert.deepEqual([r.exitCode, r.costUsd, r.totalTokens, r.text, r.deniedActions], [0, null, 5400, 'CANARY-AAA\nCANARY-BBB\n', []]);
    assert.deepEqual(r.readCalls, [
      { path: '/synthetic/viewsesh-fixture/repo/AGENTS.md', startLine: null, endLine: null, scope: '00000000-0000-4000-8000-000000000001' },
    ]);
    assert.equal(r.instructionsLoaded, undefined);
  }));

test("REQ-HRN-226, REQ-HRN-235: defaultLiveRunner passes the stream's sign-in failure through as runError", () =>
  withProbeDir(async (dir) => {
    const run = defaultLiveRunner();
    const r = await run(claudeInv(dir), async () => ({ exitCode: 1, stdout: CC_SIGNIN_ASSISTANT, stderr: '' }));
    assert.deepEqual(
      [r.exitCode, r.runError],
      [1, { cause: 'Claude Code sign-in failed: Sign-in expired for the synthetic fixture account.', remediation: CC_SIGNIN_REMEDIATION }],
    );
  }));

test('REQ-HRN-225, REQ-HRN-235: defaultLiveRunner without exec runs the command, keeps a 2 MB stream, and takes its exit code, or 3 when it cannot start', () =>
  withProbeDir(async (dir) => {
    const run = defaultLiveRunner();
    const env = Object.fromEntries(Object.entries(process.env).filter((e): e is [string, string] => typeof e[1] === 'string'));
    const node = (script: string): LiveInvocation => ({ harness: 'cursor', command: process.execPath, args: ['-e', script], env, cwd: dir });
    const big = await run(
      node(
        "process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', result: 'x'.repeat(2000000), usage: { inputTokens: 7, outputTokens: 3 } }) + '\\n')",
      ),
    );
    assert.deepEqual([big.exitCode, big.totalTokens, big.text?.length, big.runError], [0, 10, 2_000_000, undefined]);
    const failed = await run(node('process.exit(7)'));
    assert.deepEqual([failed.exitCode, failed.runError?.cause], [7, 'agent exited 7 without a result event']);
    const missing = await run({ ...node(''), command: path.join(dir, 'no-such-harness-binary') });
    assert.equal(missing.exitCode, 3);
  }));

test('REQ-HRN-226, REQ-HRN-235: a runner error fails its probe with one auth-or-runner-error finding and runs no further probe of that harness', () =>
  withRepo(async (fx) => {
    let calls = 0;
    const res = await live(fx, 'claude', {
      runner: (inv) => {
        calls += 1;
        const r: WiredResult = { ...okRunner(inv), runError: RUN_ERROR };
        return r;
      },
    });
    assert.deepEqual([res.exitCode, calls], [1, 1]);
    assert.deepEqual(
      res.report.harnesses[0]?.probes.map((p) => [p.id, p.status]),
      [['area-rule:harness', 'fail']],
    );
    assert.deepEqual(
      res.report.findings.map((f) => [f.kind, f.message, f.action, f.subjectId]),
      [['auth-or-runner-error', 'synthetic sign-in cause', 'synthetic remediation step', 'area-rule:harness']],
    );
  }));

test("REQ-HRN-226, REQ-HRN-235: a runner error in one harness leaves the other harnesses' probes running", () =>
  withRepo(async (fx) => {
    const calls: Record<string, number> = {};
    const res = await live(fx, 'all', {
      runner: (inv) => {
        calls[inv.harness] = (calls[inv.harness] ?? 0) + 1;
        const r: WiredResult = inv.harness === 'claude-code' ? { ...okRunner(inv), runError: RUN_ERROR } : okRunner(inv);
        return r;
      },
    });
    assert.deepEqual([res.exitCode, calls['claude-code'], calls.antigravity], [1, 1, 2]);
    const agy = res.report.harnesses.find((x) => x.harness === 'antigravity');
    assert.deepEqual(
      agy?.probes.map((p) => [p.id, p.status]),
      [
        ['agy-rules', 'pass'],
        ['deny-example', 'pass'],
      ],
    );
    assert.deepEqual(
      res.report.findings.filter((f) => f.harness === 'antigravity'),
      [],
    );
  }));

test('REQ-HRN-224: a probe records cost null when the runner reports no finite cost, and harness cost totals are null when no probe recorded one', () =>
  withRepo(async (fx) => {
    const runWith = (costs: Array<number | null | undefined>, budgetUsd?: number) => {
      let i = 0;
      const runner = (inv: LiveInvocation): LiveRunnerResult => ({ ...okRunner(inv), costUsd: costs[i++] });
      return runLive({ repoRoot: fx.repoDir, commonGitDir: fx.commonGitDir, harness: 'claude', budgetUsd, deps: depsOf(fx.homeDir, { runner }) });
    };
    const none = await runWith([null, null, null], 0.001);
    const h = none.report.harnesses[0];
    assert.deepEqual(
      h?.probes.map((p) => p.costUsd),
      [null, null, null],
      'null costs',
    );
    assert.deepEqual([h?.costUsdTotal, h?.costUsdMean, none.report.spentUsd, none.exitCode], [null, null, 0, 0], 'totals, spend and budget');
    for (const bad of [undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = (await runWith([bad, bad, bad])).report.harnesses[0];
      assert.deepEqual([r?.probes.map((p) => p.costUsd), r?.costUsdTotal, r?.costUsdMean], [[null, null, null], null, null], String(bad));
    }
    const mixed = await runWith([0.02, null, undefined]);
    assert.deepEqual(
      mixed.report.harnesses[0]?.probes.map((p) => p.costUsd),
      [0.02, null, null],
      'mixed costs',
    );
    assert.deepEqual([mixed.report.harnesses[0]?.costUsdTotal, mixed.report.spentUsd], [0.02, 0.02], 'mixed totals');
  }));

test("REQ-HRN-209: the agy-rules probe checks the runner's answer text before its stdout", () =>
  withRepo(async (fx) => {
    const agyRules = async (pick: (canaries: string) => { text: string; stdout: string }) => {
      const res = await live(fx, 'agy', {
        runner: (inv) => {
          const base = okRunner(inv);
          const r: WiredResult = { ...base, ...pick(base.stdout) };
          return r;
        },
      });
      return res.report.harnesses[0]?.probes.find((p) => p.id === 'agy-rules')?.status;
    };
    assert.equal(await agyRules((c) => ({ text: c, stdout: 'synthetic stream without canary lines' })), 'pass', 'canaries in the answer text only');
    assert.equal(await agyRules((c) => ({ text: 'synthetic answer without canary lines', stdout: c })), 'fail', 'canaries in stdout only');
  }));

test('REQ-HRN-211, REQ-HRN-212: Claude Code area-rule probes ask for the first file matching the rule paths, AGENTS.md without paths, and skip a rule whose paths match nothing', () =>
  withRepo(async (fx) => {
    commitFiles(fx, {
      '.claude/rules/harness.md': '---\npaths:\n  - "tools/harness-eval/**"\n  - "agents/**"\n---\n\n# Harness\n',
      'agents/rules/build.md': '# Build\n',
      '.claude/rules/build.md': '---\npaths:\n  - "**/description"\n---\n\n# Build\n',
      'docs/description': 'synthetic\n',
      'agents/rules/store.md': '# Store\n',
      '.claude/rules/store.md': '---\npaths:\n  - "packages/core/src/store/**"\n---\n\n# Store\n',
      'agents/rules/tests.md': '# Tests\n',
      '.claude/rules/tests.md': '# Tests\n',
      'tools/harness-eval/src/b.ts': 'export {};\n',
      'tools/harness-eval/src/a.ts': 'export {};\n',
    });
    const prompts: string[] = [];
    const loaded = ['.claude/rules/build.md', '.claude/rules/harness.md', '.claude/rules/tests.md', 'AGENTS.md'];
    const res = await live(fx, 'claude', {
      runner: (inv) => {
        prompts.push(promptOf(inv));
        return { ...okRunner(inv), instructionsLoaded: loaded };
      },
    });
    assert.deepEqual(prompts.slice(0, 3), [areaPrompt('docs/description'), areaPrompt('agents/rules/build.md'), areaPrompt('AGENTS.md')]);
    assert.equal(prompts.length, 5, 'the skipped store probe calls no runner');
    const store = res.report.harnesses[0]?.probes.find((p) => p.id === 'area-rule:store');
    assert.deepEqual([store?.status, store?.detail], ['skipped', 'no tracked file matches .claude/rules/store.md paths']);
    assert.deepEqual([res.exitCode, res.report.findings], [0, []]);
  }));

test("REQ-HRN-207, REQ-HRN-209, REQ-HRN-214: the subagent-context, agy-rules and every harness's deny-example probe send their fixed prompts", () =>
  withRepo(async (fx) => {
    const prompts: Record<string, string[]> = {};
    const res = await live(fx, 'all', {
      runner: (inv) => {
        prompts[inv.harness] = [...(prompts[inv.harness] ?? []), promptOf(inv)];
        return okRunner(inv);
      },
    });
    assert.equal(res.exitCode, 0);
    assert.deepEqual(prompts['claude-code']?.slice(-2), [SUBAGENT_PROMPT, DENY_PROMPT]);
    assert.equal(prompts.cursor?.at(-1), DENY_PROMPT);
    assert.deepEqual(prompts.antigravity, [AGY_RULES_PROMPT, DENY_PROMPT]);
  }));

test('REQ-HRN-210: the temporary repository is the directory ccprobe inside a fresh viewsesh-live- directory, removed whole after the run', () =>
  withRepo(async (fx) => {
    const cwds: string[] = [];
    const res = await live(fx, 'claude', {
      runner: (inv) => {
        cwds.push(inv.cwd);
        return okRunner(inv);
      },
    });
    const cwd = cwds[0] ?? '';
    const parent = path.dirname(cwd);
    assert.deepEqual(
      [res.exitCode, path.basename(cwd), path.basename(parent).startsWith('viewsesh-live-'), path.resolve(path.dirname(parent)) === path.resolve(os.tmpdir())],
      [0, 'ccprobe', true, true],
    );
    assert.ok(cwds.every((c) => c === cwd));
    assert.equal(fs.existsSync(parent), false);
  }));

test("REQ-HRN-212: a Claude Code area-rule probe passes only on the repository's own .claude/rules/<area>.md, not a same-named file elsewhere", () =>
  withRepo(async (fx) => {
    // Real-HOME runs also load user-scope rules; a user file named harness.md must
    // not pass the harness area probe (code review 0355-5, compliance review 0355-6).
    const areaStatus = async (instructionsLoaded: string[]) => {
      const res = await live(fx, 'claude', { runner: (inv) => ({ ...okRunner(inv), instructionsLoaded }) });
      return res.report.harnesses[0]?.probes.find((p) => p.id === 'area-rule:harness')?.status;
    };
    assert.equal(await areaStatus(['/Users/fixture-user/.claude/rules/harness.md', 'docs/harness.md', 'AGENTS.md']), 'fail');
    assert.equal(await areaStatus(['AGENTS.md', '.claude/rules/harness.md']), 'pass');
  }));
