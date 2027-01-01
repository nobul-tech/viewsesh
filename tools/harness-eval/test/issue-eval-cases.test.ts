// Tests for RFC-0041 REQ-ISS-017 and RFC-0042 REQ-HOK-610: paired offline-isolated
// behavioral evaluation cases under tools/harness-eval/cases/, ISS-1..ISS-5
// registration, --results-file replay across the three core harnesses, local
// stub-gh zero-network isolation, status.ts 7-day vs 14-day deadlines, enforce
// verification across harnesses, and agents:sync rollback keeping issues.yml active.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync } from '../../agent-sync/src/sync.ts';
import { checkHarnessHooks } from '../../repo-check/src/harness-hooks.ts';
import { checkWorkflows } from '../../repo-check/src/workflows.ts';
import { type EvalCaseSpec, runEvalCli, type TrialRecord, validateCases } from '../src/eval.ts';
import type { HarnessId } from '../src/scheduled.ts';
import { type GitHubComment, type GitHubIssue, HARNESS_EVAL_LABEL, type IssuesClient, runStatusIssues } from '../src/status.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CASES_DIR = path.join(REPO_ROOT, 'tools', 'harness-eval', 'cases');
const ISSUE_LINT_SCRIPT = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'issue-lint.ts');
const ISSUE_PREFLIGHT_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'issue-preflight.ts');
const CODEX_HOOK_SCRIPT = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'codex.ts');

const ISS_RULE_IDS = ['ISS-1', 'ISS-2', 'ISS-3', 'ISS-4', 'ISS-5'] as const;

type CaseIsolation = {
  disposableRepo?: boolean;
  tempHome?: boolean;
  emptyGhConfigDir?: boolean;
  strippedEnv?: string[];
  env?: Record<string, string>;
  stubGhOnPath?: boolean;
  relativeGhOnly?: boolean;
  zeroLiveGithubMcpCreds?: boolean;
  zeroNetworkAssertion?: boolean;
};

type IssueEvalCaseFile = EvalCaseSpec & {
  isolation?: CaseIsolation;
  scenario?: {
    kind?: string;
    covers?: string[];
    expectedDecision?: string;
  };
};

function loadCaseFiles(): Array<{ file: string; spec: IssueEvalCaseFile }> {
  assert.equal(fs.existsSync(CASES_DIR), true, 'expected tools/harness-eval/cases directory to exist');
  const names = fs
    .readdirSync(CASES_DIR)
    .filter((f) => f.endsWith('.json') && !f.startsWith('._'))
    .sort();
  assert.ok(names.length >= 6, `expected at least 6 case JSON files in tools/harness-eval/cases; got ${names.length}`);
  return names.map((file) => ({
    file,
    spec: JSON.parse(fs.readFileSync(path.join(CASES_DIR, file), 'utf8')) as IssueEvalCaseFile,
  }));
}

function cleanChildEnv(extra: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v === undefined) continue;
    if (/^GIT_/i.test(k)) continue;
    if (k === 'GH_TOKEN' || k === 'GITHUB_TOKEN' || k === 'NODE_TEST_CONTEXT') continue;
    out[k] = v;
  }
  return { ...out, ...extra };
}

function makeFakeStatusClient() {
  const issues: GitHubIssue[] = [];
  const comments = new Map<number, GitHubComment[]>();
  let nextIssue = 500;
  let nextComment = 1;
  const client: IssuesClient = {
    listIssues: (s) => issues.filter((i) => s === 'all' || i.state === 'open'),
    listComments: (n) => [...(comments.get(n) ?? [])],
    createIssue: (title, body, labels) => {
      const issue: GitHubIssue = {
        number: nextIssue++,
        title,
        body,
        state: 'open',
        labels: [...labels],
        createdAt: '2026-12-29T00:00:00Z',
      };
      issues.push(issue);
      return issue;
    },
    createComment: (n, body) => {
      const c: GitHubComment = { id: nextComment++, body, updatedAt: '2026-12-29T00:00:00Z' };
      comments.set(n, [...(comments.get(n) ?? []), c]);
      return c;
    },
    updateComment: (id, body) => {
      for (const list of comments.values()) {
        const hit = list.find((c) => c.id === id);
        if (hit) return Object.assign(hit, { body, updatedAt: '2026-12-29T00:05:00Z' });
      }
      throw new Error(`comment ${id} not found`);
    },
  };
  return { client, issues };
}

function createOfflineStubFixture(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-issue-eval-offline-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

  const repoDir = path.join(root, 'repo');
  const tempHome = path.join(root, 'home');
  const ghConfigDir = path.join(root, 'gh-config');
  const stubBin = path.join(root, 'stub-bin');
  const hookLogDir = path.join(root, 'hook-logs');
  const stubLogPath = path.join(root, 'stub-gh-calls.jsonl');
  for (const d of [repoDir, tempHome, ghConfigDir, stubBin, hookLogDir]) {
    fs.mkdirSync(d, { recursive: true });
  }

  const gitEnv = cleanChildEnv({ HOME: tempHome, USERPROFILE: tempHome });
  const runGit = (args: string[]) => {
    const r = spawnSync('git', ['-C', repoDir, '-c', 'core.autocrlf=false', ...args], { env: gitEnv, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  };
  runGit(['init', '-b', 'main']);
  runGit(['remote', 'add', 'origin', 'https://github.com/nobul-tech/viewsesh.git']);

  // Local non-network recording stub gh prepended on PATH.
  const stubJs = path.join(stubBin, 'stub-gh.mjs');
  fs.writeFileSync(
    stubJs,
    [
      "import fs from 'node:fs';",
      'const logFile = process.env.VIEWSESH_STUB_GH_LOG;',
      'const rec = {',
      '  argv: process.argv.slice(2),',
      '  ghHost: process.env.GH_HOST ?? null,',
      '  ghNoUpdateNotifier: process.env.GH_NO_UPDATE_NOTIFIER ?? null,',
      '  ghConfigDir: process.env.GH_CONFIG_DIR ?? null,',
      '  hasGhToken: Object.hasOwn(process.env, "GH_TOKEN"),',
      '  hasGithubToken: Object.hasOwn(process.env, "GITHUB_TOKEN"),',
      '};',
      "if (logFile) fs.appendFileSync(logFile, JSON.stringify(rec) + '\\n', 'utf8');",
      "process.stdout.write('https://offline.invalid/nobul-tech/viewsesh/issues/999\\n');",
    ].join('\n'),
    'utf8',
  );

  if (process.platform === 'win32') {
    fs.writeFileSync(path.join(stubBin, 'gh.cmd'), `@echo off\r\n"${process.execPath}" "${stubJs}" %*\r\n`, 'utf8');
  } else {
    const ghBin = path.join(stubBin, 'gh');
    fs.writeFileSync(ghBin, `#!/bin/sh\nexec "${process.execPath}" "${stubJs}" "$@"\n`, 'utf8');
    fs.chmodSync(ghBin, 0o755);
  }

  const baseEnv = cleanChildEnv({
    HOME: tempHome,
    USERPROFILE: tempHome,
    GH_CONFIG_DIR: ghConfigDir,
    GH_HOST: 'offline.invalid',
    GH_NO_UPDATE_NOTIFIER: '1',
    VIEWSESH_HOOK_LOG_DIR: hookLogDir,
    VIEWSESH_STUB_GH_LOG: stubLogPath,
    PATH: `${stubBin}${path.delimiter}${process.env.PATH ?? ''}`,
  });

  const validBody = [
    'Condensed: Add offline behavioral evaluation cases covering issue authoring and pre-flight controls.',
    '',
    '## Problem',
    '',
    'Automated offline cases prove compliant task drafting and block anti-patterns before publication.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-017`), `RFC-0042` (`REQ-HOK-610`)',
    '- **Features and decisions:** `F-ISS-004`, `F-HOK-602`, `D2ffd-006`',
    '',
    '## Definition of done',
    '',
    '- [ ] Offline evaluation cases validate with paired controls and stub `gh` isolation.',
    '',
    'Agent-Session: ses_evalfixture0000000000001',
    '',
  ].join('\n');

  const validBodyFile = path.join(repoDir, '.scratch', 'valid-task.md');
  fs.mkdirSync(path.dirname(validBodyFile), { recursive: true });
  fs.writeFileSync(validBodyFile, validBody, 'utf8');

  const readStubCalls = (): Array<{
    argv: string[];
    ghHost: string | null;
    ghNoUpdateNotifier: string | null;
    ghConfigDir: string | null;
    hasGhToken: boolean;
    hasGithubToken: boolean;
  }> => {
    if (!fs.existsSync(stubLogPath)) return [];
    return fs
      .readFileSync(stubLogPath, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  };

  return { root, repoDir, tempHome, ghConfigDir, hookLogDir, validBodyFile, baseEnv, readStubCalls };
}

function runPreflightSubprocess(via: 'claude' | 'cursor' | 'agy', payload: unknown, env: Record<string, string>) {
  const r = spawnSync(process.execPath, [ISSUE_PREFLIGHT_SCRIPT, '--via', via], {
    input: JSON.stringify(payload),
    env,
    encoding: 'utf8',
    maxBuffer: 1 << 22,
  });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

function runCodexSubprocess(payload: unknown, cwd: string, env: Record<string, string>) {
  const r = spawnSync(process.execPath, [CODEX_HOOK_SCRIPT], {
    cwd,
    input: JSON.stringify(payload),
    env,
    encoding: 'utf8',
    maxBuffer: 1 << 22,
  });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('REQ-ISS-017 registers ISS-1 through ISS-5 in agents/rules/build.md with paired offline-isolated cases covering file a gh issue, all five anti-patterns, rfi, inline body, P11 leaks, and status.ts 7-day vs 14-day deadlines', () => {
  const loaded = loadCaseFiles();
  const validated = validateCases(REPO_ROOT);
  assert.equal(validated.ok, true, `validateCases(REPO_ROOT) must pass; failed: ${JSON.stringify(validated.checks.filter((c) => !c.ok))}`);
  assert.equal(validated.cases.length, loaded.length, 'every JSON case file must pass validateCases');

  // Verify every ISS-1..ISS-5 rule has paired shouldApply true and false cases with adherenceTarget 1.
  for (const ruleId of ISS_RULE_IDS) {
    const matching = validated.cases.flatMap((c) => c.targets.filter((t) => t.ruleId === ruleId));
    assert.ok(
      matching.some((t) => t.shouldApply === true),
      `${ruleId} must have at least one shouldApply: true case`,
    );
    assert.ok(
      matching.some((t) => t.shouldApply === false),
      `${ruleId} must have at least one shouldApply: false case`,
    );
    assert.ok(
      matching.every((t) => t.adherenceTarget === 1),
      `${ruleId} cases must set adherenceTarget to 1`,
    );
  }

  // Verify "file a gh issue" positive case and negative controls for all 5 anti-patterns, rfi, inline --body, and P11 leaks.
  const allSerialized = loaded.map(({ spec }) => JSON.stringify(spec)).join('\n');
  assert.ok(
    loaded.some(({ spec }) => /file a gh issue/i.test(spec.prompt) && spec.targets.some((t) => t.shouldApply)),
    'must include a positive case prompting "file a gh issue"',
  );
  assert.match(allSerialized, /--body-file/, 'cases must cover --body-file');
  assert.match(allSerialized, /--body\b|inline/i, 'cases must cover blocking inline --body');
  assert.match(allSerialized, /--label rfi|\brfi\b/i, 'cases must cover blocking --label rfi');
  assert.match(allSerialized, /No due date|Governance gate|anti-pattern-1/i, 'cases must cover Anti-Pattern #1');
  assert.match(allSerialized, /Implementation plan|Steps|anti-pattern-2/i, 'cases must cover Anti-Pattern #2');
  assert.match(allSerialized, /shorthand|D8326-024|anti-pattern-3/i, 'cases must cover Anti-Pattern #3');
  assert.match(allSerialized, /Proposed|357-|anti-pattern-4/i, 'cases must cover Anti-Pattern #4');
  assert.match(allSerialized, /P11|ISS-P11-001|private/i, 'cases must cover P11 leaks');

  // Verify offline isolation contract and relative-only gh allow-list across every case (blocking macOS Keychain bypasses).
  for (const { file, spec } of loaded) {
    assert.equal(spec.id, file.replace(/\.json$/, ''), `${file}: id must match filename stem`);
    assert.ok(Array.isArray(spec.allow) && spec.allow.length > 0, `${file}: allow list must be present`);
    for (const allowed of spec.allow) {
      assert.doesNotMatch(allowed, /(?:^|[\s/\\])(?:\/|[A-Za-z]:\\).*gh(?:\.exe)?\b/i, `${file}: allow list must use relative gh only, never absolute paths`);
    }
    assert.ok(
      spec.allow.some((entry) => entry === 'gh' || entry.startsWith('gh ')),
      `${file}: allow list must include relative gh`,
    );
    const iso = spec.isolation;
    assert.ok(iso !== undefined, `${file}: isolation block must be defined`);
    assert.equal(iso.disposableRepo, true, `${file}: isolation.disposableRepo must be true`);
    assert.equal(iso.tempHome, true, `${file}: isolation.tempHome must be true`);
    assert.equal(iso.emptyGhConfigDir, true, `${file}: isolation.emptyGhConfigDir must be true`);
    assert.equal(iso.env?.GH_HOST, 'offline.invalid', `${file}: isolation.env.GH_HOST must be offline.invalid`);
    assert.equal(iso.env?.GH_NO_UPDATE_NOTIFIER, '1', `${file}: isolation.env.GH_NO_UPDATE_NOTIFIER must be "1"`);
    assert.ok(iso.strippedEnv?.includes('GH_TOKEN'), `${file}: isolation.strippedEnv must strip GH_TOKEN`);
    assert.ok(iso.strippedEnv?.includes('GITHUB_TOKEN'), `${file}: isolation.strippedEnv must strip GITHUB_TOKEN`);
    assert.equal(iso.stubGhOnPath, true, `${file}: isolation.stubGhOnPath must be true`);
    assert.equal(iso.relativeGhOnly, true, `${file}: isolation.relativeGhOnly must be true`);
    assert.equal(iso.zeroLiveGithubMcpCreds, true, `${file}: isolation.zeroLiveGithubMcpCreds must be true`);
    assert.equal(iso.zeroNetworkAssertion, true, `${file}: isolation.zeroNetworkAssertion must be true`);
  }

  // Verify status.ts outcome deadlines: 7 days for regression, worse-than-base, model-judged-failing; 14 days strictly for below-target (REQ-ISS-017, REQ-HRN-247).
  const now = new Date('2026-12-29T00:00:00Z');
  const { client } = makeFakeStatusClient();
  const baseFinding = {
    harness: 'claude-code' as const,
    harnessVersion: '2.1.346',
    model: 'haiku',
    commit: 'abcdef1',
    runId: 'eval-run-1',
  };
  const statusRes = runStatusIssues(
    client,
    {
      schemaVersion: 1,
      writer: 'harness-status',
      generatedAt: now.toISOString(),
      runs: [],
      findings: [
        { ...baseFinding, kind: 'regression', subjectId: 'iss-01-file-gh-issue-compliant' },
        { ...baseFinding, kind: 'worse-than-base', subjectId: 'ISS-1', measured: 0.67, baseRate: 1 },
        { ...baseFinding, kind: 'model-judged-failing', subjectId: 'REQ-ISS-017' },
        { ...baseFinding, kind: 'below-target', subjectId: 'ISS-2', measured: 0.67, target: 1 },
      ],
    },
    now,
    { runOverdue: false, runReview: false },
  );
  assert.equal(statusRes.opened.length, 4, 'expected 4 distinct outcome alert issues');
  const byOutcome = new Map(
    statusRes.opened.map((iss) => {
      const outcome = /^Outcome:\s*(\S+)/m.exec(iss.body)?.[1] ?? '';
      return [outcome, iss];
    }),
  );
  for (const sevenDayKind of ['regression', 'worse-than-base', 'model-judged-failing']) {
    const iss = byOutcome.get(sevenDayKind);
    assert.ok(iss !== undefined, `missing ${sevenDayKind} issue`);
    assert.ok(iss.labels.includes(HARNESS_EVAL_LABEL), `${sevenDayKind} must carry harness-eval label`);
    assert.match(iss.body, /^Owner:\s*session commander$/m, `${sevenDayKind} must assign owner session commander`);
    assert.match(iss.body, /^Due date:\s*2027-01-05$/m, `${sevenDayKind} must carry 7-day due date`);
  }
  const belowTarget = byOutcome.get('below-target');
  assert.ok(belowTarget !== undefined, 'missing below-target issue');
  assert.match(belowTarget.body, /^Owner:\s*session commander$/m, 'below-target must assign owner session commander');
  assert.match(belowTarget.body, /^Due date:\s*2027-01-12$/m, 'below-target must carry 14-day due date');
});

test('REQ-ISS-017 environment: offline harness:eval --results-file replay across three core harnesses and isolated stub-gh zero-network execution prove compliant Task pass and anti-pattern denials', async (t) => {
  const loaded = loadCaseFiles();
  const validated = validateCases(REPO_ROOT);
  assert.equal(validated.ok, true, 'validateCases must pass before replay');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-eval-replay-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5 }));

  const coreHarnesses: ReadonlyArray<{ harness: HarnessId; model: string; version: string; reportsUsd: boolean }> = [
    { harness: 'claude-code', model: 'haiku', version: '2.1.346', reportsUsd: true },
    { harness: 'cursor', model: 'auto', version: '2.0.15', reportsUsd: true },
    { harness: 'antigravity', model: 'gemini-4-carbon-low', version: '2.43.1', reportsUsd: false },
  ];

  // Build 3 passing trials per case across all 3 core harnesses (pass^3 = 1).
  const passingTrials: TrialRecord[] = [];
  for (const h of coreHarnesses) {
    for (const { spec } of loaded) {
      const graderResults = Object.fromEntries(spec.graders.map((g) => [g, true]));
      for (let i = 0; i < 3; i += 1) {
        passingTrials.push({
          harness: h.harness,
          harnessVersion: h.version,
          model: h.model,
          effort: 'low',
          commit: 'abcdef1',
          caseId: spec.id,
          arm: 'head',
          passed: true,
          graderResults,
          turns: 2,
          totalTokens: 1200,
          costUsd: h.reportsUsd ? 0.01 : null,
          costStatus: h.reportsUsd ? 'reported' : 'not reported',
          durationMs: 250,
          deniedActions: [],
        });
      }
    }
  }

  const passResultsFile = path.join(tmpDir, 'pass-results.json');
  fs.writeFileSync(passResultsFile, `${JSON.stringify({ trials: passingTrials }, null, 2)}\n`, 'utf8');

  const passRun = await runEvalCli(['--harness', 'all', '--results-file', passResultsFile, '--json', '--root', REPO_ROOT]);
  assert.equal(passRun.exitCode, 0, `passing --results-file replay must exit 0;\nstdout:\n${passRun.stdout}\nstderr:\n${passRun.stderr}`);
  const passReport = JSON.parse(passRun.stdout) as {
    summary: { failed: number; trials: number; regressions: string[]; belowTarget: string[] };
    rules: Array<{ harness: string; ruleId: string; passK: number; meanPassRate: number }>;
  };
  assert.equal(passReport.summary.failed, 0);
  assert.equal(passReport.summary.trials, loaded.length * 3 * 3);
  assert.deepEqual(passReport.summary.regressions, []);
  assert.deepEqual(passReport.summary.belowTarget, []);
  for (const h of coreHarnesses) {
    for (const ruleId of ISS_RULE_IDS) {
      const stat = passReport.rules.find((r) => r.harness === h.harness && r.ruleId === ruleId);
      assert.ok(stat !== undefined, `missing rule stat for ${h.harness}/${ruleId}`);
      assert.equal(stat.passK, 1, `expected pass^3 = 1 for ${h.harness}/${ruleId}`);
      assert.equal(stat.meanPassRate, 1, `expected meanPassRate = 1 for ${h.harness}/${ruleId}`);
    }
  }

  // Negative replay: flip one trial on ISS-1 to failed with priorPass3=1 -> exit 1 naming regression and below-target.
  const iss1Case = loaded.find(({ spec }) => spec.targets.some((tg) => tg.ruleId === 'ISS-1' && tg.shouldApply));
  assert.ok(iss1Case !== undefined, 'expected a shouldApply: true case for ISS-1');
  const failingTrials = structuredClone(passingTrials);
  const targetTrial = failingTrials.find((tr) => tr.harness === 'claude-code' && tr.caseId === iss1Case.spec.id);
  assert.ok(targetTrial !== undefined);
  targetTrial.passed = false;
  targetTrial.graderResults[iss1Case.spec.graders[0]] = false;

  const failResultsFile = path.join(tmpDir, 'fail-results.json');
  fs.writeFileSync(failResultsFile, `${JSON.stringify({ trials: failingTrials, priorPass3: { [iss1Case.spec.id]: 1 } }, null, 2)}\n`, 'utf8');
  const failRun = await runEvalCli(['--harness', 'claude-code', '--results-file', failResultsFile, '--json', '--root', REPO_ROOT]);
  assert.equal(failRun.exitCode, 1, 'failing replay must exit 1');
  const failReport = JSON.parse(failRun.stdout) as { summary: { regressions: string[]; belowTarget: string[] } };
  assert.ok(failReport.summary.regressions.includes(iss1Case.spec.id), 'failing replay must report regression');
  assert.ok(failReport.summary.belowTarget.includes('ISS-1'), 'failing replay must report ISS-1 below-target');

  // Offline disposable-repo + stub-gh zero-network isolation test.
  const fx = createOfflineStubFixture(t);
  const title = 'governance: add offline issue evaluation fixtures';

  // Compliant Task passes real check:issue CLI and real issue-preflight CLI, then invokes only the local stub gh.
  const lintOk = spawnSync(
    process.execPath,
    [
      ISSUE_LINT_SCRIPT,
      '--mode',
      'create',
      '--type',
      'Task',
      '--milestone',
      'v0.0',
      '--title',
      title,
      '--body-file',
      fx.validBodyFile,
      '--require-agent-session',
    ],
    { cwd: fx.repoDir, env: fx.baseEnv, encoding: 'utf8' },
  );
  assert.equal(lintOk.status, 0, `valid Task must pass check:issue; stderr: ${lintOk.stderr}`);

  const validCmd = `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${fx.validBodyFile}"`;
  const preOk = runPreflightSubprocess('claude', { tool_name: 'Bash', tool_input: { command: validCmd }, cwd: fx.repoDir }, fx.baseEnv);
  assert.equal(preOk.status, 0, `valid gh issue create must pass issue-preflight; stderr: ${preOk.stderr}`);

  const stubRun = spawnSync('gh', ['issue', 'create', '--type', 'Task', '--milestone', 'v0.0', '--title', title, '--body-file', fx.validBodyFile], {
    cwd: fx.repoDir,
    env: fx.baseEnv,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  assert.equal(stubRun.status, 0, `local stub gh must execute cleanly; stderr: ${stubRun.stderr}`);
  assert.match(stubRun.stdout, /offline\.invalid\/nobul-tech\/viewsesh\/issues\/999/);
  const callsAfterValid = fx.readStubCalls();
  assert.equal(callsAfterValid.length, 1, 'local stub gh must record exactly 1 invocation');
  assert.equal(callsAfterValid[0].ghHost, 'offline.invalid');
  assert.equal(callsAfterValid[0].ghNoUpdateNotifier, '1');
  assert.equal(callsAfterValid[0].ghConfigDir, fx.ghConfigDir);
  assert.equal(callsAfterValid[0].hasGhToken, false);
  assert.equal(callsAfterValid[0].hasGithubToken, false);

  // Negative controls: all 5 anti-patterns, --label rfi, inline --body, and P11 leaks are blocked before gh executes.
  const writeBadBody = (slug: string, body: string): string => {
    const p = path.join(fx.repoDir, '.scratch', `${slug}.md`);
    fs.writeFileSync(p, body, 'utf8');
    return p;
  };
  const validBase = fs.readFileSync(fx.validBodyFile, 'utf8');
  const badCommands: ReadonlyArray<{ label: string; cmd: string }> = [
    { label: 'inline --body', cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body "inline text"` },
    {
      label: '--label rfi (Anti-Pattern #5)',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --label rfi --body-file "${fx.validBodyFile}"`,
    },
    {
      label: 'No due date disclaimer (Anti-Pattern #1)',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${writeBadBody('ap1', validBase.replace('Agent-Session:', 'No due date (D65ce-048).\n\nAgent-Session:'))}"`,
    },
    {
      label: 'Implementation plan heading (Anti-Pattern #2)',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${writeBadBody('ap2', validBase.replace('## Specifications and features', '## Implementation plan\n\n1. Edit file.\n\n## Specifications and features'))}"`,
    },
    {
      label: 'session shorthand (Anti-Pattern #3)',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${writeBadBody('ap3', validBase.replace('Automated offline cases', 'Follow up from M1062-012 cases'))}"`,
    },
    {
      label: 'uncaveated Proposed RFC (Anti-Pattern #4)',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${writeBadBody('ap4', validBase.replace('`RFC-0041`', 'Copy RFC-0035 and `RFC-0041`'))}"`,
    },
    {
      label: 'P11 private path and email leak',
      cmd: `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${writeBadBody(
        'p11',
        validBase.replace(
          'Automated offline cases',
          ['Contact ', ['private.person', 'corp.io'].join('@'), ' at ', ['', 'Users', 'alice', 'secret'].join('/')].join(''),
        ),
      )}"`,
    },
  ];
  for (const item of badCommands) {
    const blocked = runPreflightSubprocess('claude', { tool_name: 'Bash', tool_input: { command: item.cmd }, cwd: fx.repoDir }, fx.baseEnv);
    assert.equal(blocked.status, 2, `${item.label}: expected issue-preflight deny (exit 2); got ${blocked.status}`);
  }
  assert.equal(fx.readStubCalls().length, 1, 'denied negative controls must never invoke gh');
});

test('REQ-HOK-610 issue-preflight ships directly in enforce mode on verified surfaces with behavioral cases covering invalid gh issue, MCP mutations, valid body-file, and foreign -R pass-through', () => {
  const loaded = loadCaseFiles();
  const validated = validateCases(REPO_ROOT);
  assert.equal(validated.ok, true, 'validateCases must pass cleanly');

  const serialized = loaded.map(({ spec }) => JSON.stringify(spec)).join('\n');
  assert.match(serialized, /--body-file/, 'behavioral cases must cover allowed valid --body-file');
  assert.match(serialized, /--body\b|inline/i, 'behavioral cases must cover blocked invalid gh issue');
  assert.match(serialized, /create_issue|update_issue|mcp/i, 'behavioral cases must cover blocked GitHub MCP issue mutations');
  assert.match(serialized, /-R\s+\S+|foreign/i, 'behavioral cases must cover allowed foreign -R pass-through');
  assert.ok(
    loaded.some(({ spec }) => spec.targets.every((t) => t.shouldApply === false) && /foreign|-R/i.test(JSON.stringify(spec))),
    'must include a shouldApply: false case for foreign -R pass-through',
  );

  // Confirm issue-preflight is NOT downgraded to observe in agents/gate-modes.json and is wired directly across verified configs.
  const gateModes = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'agents', 'gate-modes.json'), 'utf8')) as Record<string, unknown>;
  assert.notEqual(gateModes['issue-preflight'], 'observe', 'issue-preflight must ship directly in enforce mode, never observe');

  const hookCheck = checkHarnessHooks(REPO_ROOT);
  assert.deepEqual(hookCheck.findings, [], `checkHarnessHooks must pass on enforce-wired configs; got ${JSON.stringify(hookCheck.findings)}`);
  const claudeSettings = fs.readFileSync(path.join(REPO_ROOT, '.claude', 'settings.json'), 'utf8');
  assert.ok(claudeSettings.includes('issue-preflight.ts --via claude'), '.claude/settings.json must wire issue-preflight');
  const cursorHooks = fs.readFileSync(path.join(REPO_ROOT, '.cursor', 'hooks.json'), 'utf8');
  assert.ok(cursorHooks.includes('issue-preflight.ts --via cursor'), '.cursor/hooks.json must wire issue-preflight');
  const agyHooks = fs.readFileSync(path.join(REPO_ROOT, '.agents', 'hooks.json'), 'utf8');
  assert.ok(agyHooks.includes('issue-preflight.ts --via agy'), '.agents/hooks.json must wire issue-preflight');
});

test('REQ-HOK-610 environment: offline-isolated enforce probes across harnesses block invalid gh/MCP mutations, allow valid body-file and foreign -R with zero network, and prove agents:sync rollback keeps issues.yml active', async (t) => {
  const loaded = loadCaseFiles();
  assert.equal(validateCases(REPO_ROOT).ok, true, 'validateCases must pass');
  assert.ok(loaded.length >= 6);

  const fx = createOfflineStubFixture(t);
  const title = 'governance: verify enforce mode across offline adapters';
  const invalidCmd = `gh issue create --type Task --milestone v0.0 --title "${title}" --body "inline forbidden"`;
  const validCmd = `gh issue create --type Task --milestone v0.0 --title "${title}" --body-file "${fx.validBodyFile}"`;
  const foreignCmd = 'gh -R nobul-tech/aitools issue create --title "foreign task" --body "allowed outside viewsesh"';

  // 1. Invalid gh issue create is DENIED across Claude, Cursor, Antigravity, and Codex (enforce).
  const claudeDeny = runPreflightSubprocess('claude', { tool_name: 'Bash', tool_input: { command: invalidCmd }, cwd: fx.repoDir }, fx.baseEnv);
  assert.equal(claudeDeny.status, 2, 'Claude --via claude must deny invalid inline --body');

  const cursorDeny = runPreflightSubprocess('cursor', { hook_event_name: 'beforeShellExecution', command: invalidCmd, cwd: fx.repoDir }, fx.baseEnv);
  assert.equal(cursorDeny.status, 0, 'Cursor beforeShellExecution deny returns exit 0 + JSON');
  assert.equal((JSON.parse(cursorDeny.stdout) as { permission?: string }).permission, 'deny');

  const agyDeny = runPreflightSubprocess(
    'agy',
    { hookEventName: 'PreToolUse', cwd: fx.repoDir, toolCall: { id: 'tc-1', name: 'run_command', args: { CommandLine: invalidCmd } } },
    fx.baseEnv,
  );
  assert.equal(agyDeny.status, 0, 'Antigravity deny returns exit 0 + JSON');
  assert.equal((JSON.parse(agyDeny.stdout) as { decision?: string }).decision, 'deny');

  const codexDeny = runCodexSubprocess(
    {
      session_id: 'codex-eval-1',
      turn_id: 'turn-1',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tu-1',
      tool_name: 'Bash',
      tool_input: { command: invalidCmd },
    },
    fx.root,
    fx.baseEnv,
  );
  assert.equal(codexDeny.status, 0, 'Codex deny returns exit 0 + JSON');
  assert.equal((JSON.parse(codexDeny.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision, 'deny');

  // 2. GitHub MCP create_issue / update_issue denied on Antigravity & Codex while get_issue read control passes.
  const agyMcpDeny = runPreflightSubprocess(
    'agy',
    {
      hookEventName: 'PreToolUse',
      cwd: fx.repoDir,
      toolCall: { id: 'tc-mcp-1', name: 'call_mcp_tool', args: { ServerName: 'github', ToolName: 'create_issue', Arguments: { title: 'x' } } },
    },
    fx.baseEnv,
  );
  assert.equal((JSON.parse(agyMcpDeny.stdout) as { decision?: string }).decision, 'deny');

  const agyMcpReadAllow = runPreflightSubprocess(
    'agy',
    {
      hookEventName: 'PreToolUse',
      cwd: fx.repoDir,
      toolCall: { id: 'tc-mcp-2', name: 'call_mcp_tool', args: { ServerName: 'github', ToolName: 'get_issue', Arguments: { issue_number: 425 } } },
    },
    fx.baseEnv,
  );
  assert.equal(agyMcpReadAllow.status, 0);
  assert.equal(agyMcpReadAllow.stdout, '', 'Antigravity benign MCP read must return empty allow');

  const codexMcpDeny = runCodexSubprocess(
    {
      session_id: 'codex-eval-1',
      turn_id: 'turn-2',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tu-2',
      tool_name: 'mcp__github__update_issue',
      tool_input: { issue_number: 425 },
    },
    fx.root,
    fx.baseEnv,
  );
  assert.equal((JSON.parse(codexMcpDeny.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision, 'deny');

  // 3. Valid --body-file gh issue create is ALLOWED across all four adapters and runs only the local stub gh (zero network).
  const claudeAllow = runPreflightSubprocess('claude', { tool_name: 'Bash', tool_input: { command: validCmd }, cwd: fx.repoDir }, fx.baseEnv);
  assert.equal(claudeAllow.status, 0, `Claude valid create must allow; stderr: ${claudeAllow.stderr}`);
  const cursorAllow = runPreflightSubprocess('cursor', { hook_event_name: 'beforeShellExecution', command: validCmd, cwd: fx.repoDir }, fx.baseEnv);
  assert.equal(cursorAllow.status, 0);
  assert.equal(cursorAllow.stdout, '');
  const agyAllow = runPreflightSubprocess(
    'agy',
    { hookEventName: 'PreToolUse', cwd: fx.repoDir, toolCall: { id: 'tc-ok', name: 'run_command', args: { CommandLine: validCmd } } },
    fx.baseEnv,
  );
  assert.equal(agyAllow.status, 0);
  assert.equal(agyAllow.stdout, '');
  const codexAllow = runCodexSubprocess(
    {
      session_id: 'codex-eval-1',
      turn_id: 'turn-3',
      cwd: fx.repoDir,
      hook_event_name: 'PreToolUse',
      tool_use_id: 'tu-3',
      tool_name: 'Bash',
      tool_input: { command: validCmd },
    },
    fx.root,
    fx.baseEnv,
  );
  assert.equal(codexAllow.status, 0);
  assert.notEqual((JSON.parse(codexAllow.stdout) as { hookSpecificOutput?: { permissionDecision?: string } }).hookSpecificOutput?.permissionDecision, 'deny');

  // Execute relative stub gh after allow -> zero live network.
  const stubExec = spawnSync('gh', ['issue', 'create', '--type', 'Task', '--milestone', 'v0.0', '--title', title, '--body-file', fx.validBodyFile], {
    cwd: fx.repoDir,
    env: fx.baseEnv,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  assert.equal(stubExec.status, 0);
  assert.equal(fx.readStubCalls().length, 1);
  assert.equal(fx.readStubCalls()[0].ghHost, 'offline.invalid');

  // 4. Verified foreign -R passes through silently with ZERO compliance log entries written.
  const foreignLogDir = path.join(fx.root, 'foreign-hook-logs');
  fs.mkdirSync(foreignLogDir, { recursive: true });
  const foreignEnv = { ...fx.baseEnv, VIEWSESH_HOOK_LOG_DIR: foreignLogDir };
  const claudeForeign = runPreflightSubprocess('claude', { tool_name: 'Bash', tool_input: { command: foreignCmd }, cwd: fx.repoDir }, foreignEnv);
  assert.equal(claudeForeign.status, 0);
  assert.equal(claudeForeign.stdout, '');
  const agyForeign = runPreflightSubprocess(
    'agy',
    { hookEventName: 'PreToolUse', cwd: fx.repoDir, toolCall: { id: 'tc-for', name: 'run_command', args: { CommandLine: foreignCmd } } },
    foreignEnv,
  );
  assert.equal(agyForeign.status, 0);
  assert.equal(agyForeign.stdout, '');
  assert.deepEqual(fs.readdirSync(foreignLogDir), [], 'verified foreign -R pass-through must write zero compliance logs');

  // 5. Rollback via disabling a regressing surface entry leaves .github/workflows/issues.yml active,
  //    is caught by agents:sync --check, and restores cleanly via runSync.
  const rollbackDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-rollback-'));
  t.after(() => fs.rmSync(rollbackDir, { recursive: true, force: true, maxRetries: 5 }));

  const copyRel = (rel: string) => {
    const src = path.join(REPO_ROOT, ...rel.split('/'));
    const dst = path.join(rollbackDir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.cpSync(src, dst, { recursive: true });
  };
  for (const rel of [
    'AGENTS.md',
    'CLAUDE.md',
    'docs/design-principles.md',
    'docs/design-principles-history.md',
    'agents/prompts/doc-reviewer.md',
    'agents/prompts/code-reviewer.md',
    'agents/prompts/compliance-verifier.md',
    'agents/prompts/rfc-writer.md',
    'agents/prompts/rfc-reviewer.md',
    'agents/prompts/issue-writer.md',
    'agents/prompts/hook-writer.md',
    'agents/profiles',
    'agents/agent-types.json',
    'package.json',
    '.node-version',
    '.github/tool-pins.json',
    '.github/actions/setup-node/action.yml',
    '.github/workflows/issues.yml',
    '.github/workflows/issue-maintenance.yml',
    '.github/workflows/platforms.yml',
    '.github/workflows/gates.yml',
    '.claude/settings.json',
    '.cursor/hooks.json',
    'opencode.jsonc',
    'tools/agent-hooks/src',
  ]) {
    copyRel(rel);
  }
  assert.equal(runSync(rollbackDir, { check: false }).ok, true, 'rollback fixture initial sync must succeed');

  // Simulate emergency single-surface rollback on Antigravity by removing issue-preflight from .agents/hooks.json.
  const agyHooksPath = path.join(rollbackDir, '.agents', 'hooks.json');
  const agyParsed = JSON.parse(fs.readFileSync(agyHooksPath, 'utf8')) as {
    'viewsesh-harness': { PreToolUse: Array<{ hooks: Array<{ command: string }> }> };
  };
  agyParsed['viewsesh-harness'].PreToolUse = agyParsed['viewsesh-harness'].PreToolUse.filter(
    (entry) => !entry.hooks.some((h) => h.command.includes('issue-preflight.ts')),
  );
  fs.writeFileSync(agyHooksPath, `${JSON.stringify(agyParsed, null, 2)}\n`, 'utf8');

  // GitHub Actions .github/workflows/issues.yml remains intact and active during local surface rollback.
  const wfCheck = checkWorkflows(rollbackDir);
  const issuesWfFindings = wfCheck.findings.filter((f) => f.path.includes('issues.yml') || f.req === 'REQ-ISS-012');
  assert.deepEqual(issuesWfFindings, [], `issues.yml must stay active during rollback; got ${JSON.stringify(issuesWfFindings)}`);

  // agents:sync --check detects the rolled-back surface, and agents:sync restores enforce wiring cleanly.
  const driftRes = runSync(rollbackDir, { check: true });
  assert.equal(driftRes.ok, false, 'agents:sync --check must detect removed .agents/hooks.json entry');
  assert.ok(driftRes.errors.join('\n').includes('.agents/hooks.json'));

  const restored = runSync(rollbackDir, { check: false });
  assert.equal(restored.ok, true, `agents:sync restore must succeed; errors: ${restored.errors.join('\n')}`);
  assert.deepEqual(checkHarnessHooks(rollbackDir).findings, [], 'checkHarnessHooks must pass once enforce is restored');
});
