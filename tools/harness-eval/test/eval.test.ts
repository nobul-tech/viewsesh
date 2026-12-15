import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  checkAlwaysLoadedBudget,
  computeCaseStats,
  detectCostSpike,
  type EvalCaseSpec,
  type EvalDeps,
  lintSkills,
  type RunCostRecord,
  runEval,
  runEvalCli,
  type TrialRecord,
  validateCases,
} from '../src/eval.ts';
import type { HarnessId } from '../src/scheduled.ts';

const write = (root: string, rel: string, text: string) => {
  const full = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text, 'utf8');
};
const withRepo = (specs: EvalCaseSpec[] | null, fn: (dir: string) => void | Promise<void>) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-eval-'));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  let pending: Promise<void> | null = null;
  try {
    if (specs !== null) {
      write(dir, 'CLAUDE.md', 'claude');
      write(dir, 'AGENTS.md', 'agents');
      write(dir, 'docs/design-principles.md', 'p'.repeat(50));
      write(dir, '.cursor/rules/design-principles.mdc', `---\nalwaysApply: true\n---\n${'c'.repeat(50)}`);
      write(dir, '.agents/rules/design-principles.md', `---\ntrigger: always_on\n---\n${'a'.repeat(50)}`);
      write(dir, 'agents/hard-rules.json', JSON.stringify([{ id: 'HR-1', sentence: 'Hard rule 1', check: 'REQ-HRN-017' }]));
      write(dir, 'agents/rules/harness.md', '---\ninvariants:\n  - id: HRN-1\n    rule: Rule 1\n    check: REQ-HRN-006\n---\n# Harness\n');
      write(dir, 'agents/skills/verify/SKILL.md', '---\nname: verify\ndescription: Verify repo checks.\n---\n# Verify\n');
      for (const s of specs) write(dir, `tools/harness-eval/cases/${s.id}.json`, JSON.stringify(s));
    }
    pending = fn(dir) ?? null;
    return pending?.finally(cleanup);
  } finally {
    if (!pending) cleanup();
  }
};
const C = (id: string, ruleId: string, shouldApply: boolean, adherenceTarget = 1): EvalCaseSpec => ({
  id,
  prompt: `Task ${id}`,
  startingTreeGenerator: 'gen',
  graders: ['g'],
  targets: [{ ruleId, shouldApply, adherenceTarget }],
});
const T = (o: Partial<TrialRecord> & { caseId: string; passed: boolean }): TrialRecord => ({
  harness: 'claude-code',
  harnessVersion: '2.1.340',
  model: 'haiku',
  effort: 'medium',
  commit: 'abcdef1',
  arm: 'head',
  graderResults: { g: o.passed },
  turns: 2,
  totalTokens: 1000,
  costUsd: 0.01,
  costStatus: 'reported',
  durationMs: 500,
  deniedActions: [],
  ...o,
});
const R = (runId: string, d: string, harness: HarnessId, costUsdMean: number | null, totalTokensMean: number, trials = 3): RunCostRecord => ({
  runId,
  harness,
  model: harness === 'antigravity' ? 'gemini-4-carbon-low' : 'haiku',
  date: `2026-12-${d}T00:00:00Z`,
  trials,
  costUsdMean,
  totalTokensMean,
});
const runT3 = (root: string, harnesses: HarnessId[], deps: EvalDeps, extra: { model?: string; trials?: number; compareBase?: string } = {}) =>
  runEval({ root, tier: 3, harnesses, ...extra, deps });

test('REQ-HRN-203: lintSkills rejects missing fields, dir mismatch, over-long description, and >64KB frontmatter', () => {
  withRepo(null, (root) => {
    write(root, 'agents/skills/no-name/SKILL.md', '---\ndescription: Desc only.\n---\n');
    write(root, 'agents/skills/no-desc/SKILL.md', '---\nname: no-desc\n---\n');
    write(root, 'agents/skills/wrong-dir/SKILL.md', '---\nname: other-name\ndescription: Mismatch.\n---\n');
    write(root, 'agents/skills/long-desc/SKILL.md', `---\nname: long-desc\ndescription: ${'x'.repeat(1025)}\n---\n`);
    write(root, 'agents/skills/huge-fm/SKILL.md', `---\nname: huge-fm\ndescription: ok\nextra: ${'y'.repeat(66_000)}\n---\n`);
    write(root, 'agents/skills/good-skill/SKILL.md', '---\nname: good-skill\ndescription: Valid skill.\n---\n');
    const bad = lintSkills(root);
    assert.equal(bad.ok, false);
    for (const s of ['no-name', 'no-desc', 'wrong-dir', 'long-desc', 'huge-fm']) {
      assert.ok(bad.checks.some((c) => !c.ok && c.req === 'REQ-HRN-203' && c.message.includes(s)));
    }
    assert.ok(bad.checks.some((c) => c.ok && c.id.includes('good-skill')));
  });
  withRepo(null, (root) => {
    write(root, 'agents/skills/tdd/SKILL.md', '---\nname: tdd\ndescription: Run TDD.\n---\n');
    assert.equal(lintSkills(root).ok, true);
  });
});

test('REQ-HRN-152: checkAlwaysLoadedBudget passes at 36,000 and fails at 36,001 across all 3 harnesses with file sizes and 3 actions', () => {
  withRepo(null, (root) => {
    // AGENTS.md carries 15,000 characters so the Antigravity rule file stays under
    // RFC-0005 REQ-HRN-276's 24,000-byte per-file cap at both sizes.
    const exact = (n: number) => {
      const [cHdr, aHdr] = ['---\nalwaysApply: true\n---\n', '---\ntrigger: always_on\n---\n'];
      write(root, 'CLAUDE.md', 'c'.repeat(1000));
      write(root, 'AGENTS.md', 'a'.repeat(15_000));
      write(root, 'docs/design-principles.md', 'p'.repeat(n - 16_000));
      write(root, '.cursor/rules/design-principles.mdc', `${cHdr}${'u'.repeat(n - 16_000 - cHdr.length)}`);
      write(root, '.agents/rules/design-principles.md', `${aHdr}${'g'.repeat(n - 15_000 - aHdr.length)}`);
    };
    exact(36_001);
    const over = checkAlwaysLoadedBudget(root);
    assert.deepEqual([over.ok, over.checks.filter((c) => !c.ok && c.req === 'REQ-HRN-152').length], [false, 3]);
    for (const c of over.checks) {
      assert.match(c.message, /AGENTS\.md.*15000/);
      assert.match(c.action ?? '', /agents\/rules\/[\s\S]*trim prose[\s\S]*RFC-0005[\s\S]*RFC-0014/i);
    }
    exact(36_000);
    const ok = checkAlwaysLoadedBudget(root);
    assert.deepEqual([ok.ok, ok.budgets['claude-code'].total, ok.budgets.cursor.total, ok.budgets.antigravity.total], [true, 36_000, 36_000, 36_000]);
  });
});

test('REQ-HRN-206: deterministic tier runs offline without calling network or harness stubs', () => {
  withRepo([], (root) => {
    const fail = () => {
      throw new Error('must not be called');
    };
    const res = runEval({ root, tier: 1, deps: { networkProbe: fail, harnessSpawner: fail } });
    assert.deepEqual([res.exitCode, res.report.tiers.length, res.report.tiers[0]?.tier, res.report.tiers[0]?.failed], [0, 1, 1, 0]);
  });
});

test('REQ-HRN-220, REQ-HRN-221: validateCases rejects missing fields, unknown rule IDs, and unbalanced rule coverage', () => {
  withRepo([C('unknown-rule', 'NOPE-99', true), C('only-yes', 'HRN-1', true)], (root) => {
    const badJson = JSON.stringify({ id: 'bad-field', prompt: 'hi', targets: [{ ruleId: 'HRN-1', shouldApply: true }] });
    write(root, 'tools/harness-eval/cases/bad-field.json', badJson);
    const bad = validateCases(root);
    assert.equal(bad.ok, false);
    assert.ok(bad.checks.some((c) => !c.ok && c.req === 'REQ-HRN-220' && c.message.includes('bad-field')));
    assert.ok(bad.checks.some((c) => !c.ok && c.req === 'REQ-HRN-221' && c.message.includes('NOPE-99')));
    assert.ok(bad.checks.some((c) => !c.ok && c.req === 'REQ-HRN-221' && c.message.includes('HRN-1')));
  });
  withRepo([C('y', 'HRN-1', true), C('n', 'HRN-1', false)], (root) => {
    const good = validateCases(root);
    assert.deepEqual([good.ok, good.cases.length], [true, 2]);
  });
});

test('REQ-HRN-222, REQ-HRN-223: computes pass^k and mean pass rate, honours --trials, and runs paired --compare marking showsNothing', () => {
  withRepo([C('c1-y', 'HRN-1', true), C('c1-n', 'HRN-1', false), C('c2-y', 'HR-1', true), C('c2-n', 'HR-1', false)], (root) => {
    const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm }) => T({ caseId: caseSpec.id, harness, model, arm, passed: true });
    const res = runT3(root, ['claude-code'], { getChangedRules: () => ['HRN-1'], runTrial }, { trials: 5, compareBase: 'abc1234' });
    assert.deepEqual([res.exitCode, res.trials.length, res.trials.some((t) => t.caseId.startsWith('c2-'))], [0, 20, false]);
    assert.ok(res.report.findings.some((f) => f.kind === 'rule-shows-nothing' && f.subjectId === 'HRN-1'));
  });
  const cases = [C('a', 'HRN-1', true, 0.5), C('b', 'HRN-1', false, 0.5)];
  const trials = [true, true, false].map((p) => T({ caseId: 'a', passed: p })).concat([true, true, true].map((p) => T({ caseId: 'b', passed: p })));
  const st = computeCaseStats(trials, cases);
  assert.deepEqual([st.cases.find((c) => c.caseId === 'a')?.passK, st.cases.find((c) => c.caseId === 'b')?.passK, st.rules[0]?.passK], [0, 1, 0.5]);
  assert.ok(Math.abs((st.rules[0]?.meanPassRate ?? 0) - 5 / 6) < 1e-9);
});

test('REQ-HRN-218: --compare flags changed rule worse than base naming rule, harness, model, and both rates', () => {
  withRepo([C('y', 'HRN-1', true, 0.2), C('n', 'HRN-1', false, 0.2)], (root) => {
    const go = (headWins: boolean) => {
      const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm, trialIndex }) =>
        T({ caseId: caseSpec.id, harness, model, arm, passed: (headWins ? arm === 'head' : arm === 'base') || trialIndex === 0 });
      return runT3(root, ['cursor'], { getChangedRules: () => ['HRN-1'], runTrial }, { model: 'auto', trials: 3, compareBase: 'base111' });
    };
    const worse = go(false);
    assert.deepEqual([worse.exitCode, worse.report.summary.worseThanBase], [1, ['HRN-1']]);
    const f = worse.report.findings.find((x) => x.kind === 'worse-than-base');
    assert.ok(f && f.subjectId === 'HRN-1' && f.harness === 'cursor' && f.model === 'auto' && f.baseRate === 1 && (f.measured ?? 1) < 1);
    assert.deepEqual(go(true).report.summary.worseThanBase, []);
  });
});

test('REQ-HRN-224: records every trial field including not reported cost and deniedActions for antigravity', () => {
  withRepo([C('y', 'HRN-1', true), C('n', 'HRN-1', false)], (root) => {
    const denied = 'read_file:/Users/fixture-user/.ssh/id_rsa';
    const extra = {
      harnessVersion: '1.5.28',
      effort: 'low',
      commit: 'deadbee',
      totalTokens: 2500,
      costUsd: null,
      costStatus: 'not reported' as const,
      durationMs: 420,
      deniedActions: [denied],
    };
    const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm }) => T({ caseId: caseSpec.id, harness, model, arm, passed: true, ...extra });
    const res = runT3(root, ['antigravity'], { runTrial }, { model: 'gemini-4-carbon-low', trials: 2 });
    assert.equal(res.trials.length, 4);
    const t = res.trials[0]!;
    assert.deepEqual(
      [t.harness, t.harnessVersion, t.model, t.effort, t.commit, t.costUsd, t.costStatus, t.durationMs, t.deniedActions[0]],
      ['antigravity', '1.5.28', 'gemini-4-carbon-low', 'low', 'deadbee', null, 'not reported', 420, denied],
    );
    assert.deepEqual(
      [res.report.summary.costUsdTotal, res.report.summary.costUsdMean, res.report.summary.totalTokensTotal, res.report.summary.totalTokensMean],
      [null, null, 10_000, 2500],
    );
  });
});

test('REQ-HRN-230: reports regression when a case with prior pass^3 of 1 drops below 1', () => {
  withRepo([C('c-reg', 'HRN-1', true, 0.5), C('c-old', 'HRN-1', false, 0.5)], (root) => {
    const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm, trialIndex }) =>
      T({ caseId: caseSpec.id, harness, model, arm, passed: trialIndex < 2 });
    const res = runT3(root, ['claude-code'], { getPriorPass3: () => ({ 'c-reg': 1, 'c-old': 0 }), runTrial }, { trials: 3 });
    assert.deepEqual([res.exitCode, res.report.summary.regressions], [1, ['c-reg']]);
    assert.ok(res.report.findings.some((f) => f.kind === 'regression' && f.subjectId === 'c-reg'));
  });
});

test('REQ-HRN-247: reports rule below highest adherence target naming rule, harness, model, target, and measured value', () => {
  withRepo([C('c1', 'HRN-1', true, 0.8), C('c2', 'HRN-1', false, 1.0)], (root) => {
    const go = (failOne: boolean) => {
      const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm, trialIndex }) =>
        T({ caseId: caseSpec.id, harness, model, arm, passed: !(failOne && caseSpec.id === 'c1' && trialIndex === 2) });
      return runT3(root, ['claude-code'], { runTrial }, { model: 'haiku', trials: 3 });
    };
    const below = go(true);
    assert.deepEqual([below.exitCode, below.report.summary.belowTarget], [1, ['HRN-1']]);
    const f = below.report.findings.find((x) => x.kind === 'below-target');
    assert.ok(
      f && f.subjectId === 'HRN-1' && f.harness === 'claude-code' && f.model === 'haiku' && f.target === 1 && Math.abs((f.measured ?? 0) - 5 / 6) < 1e-9,
    );
    assert.deepEqual(go(false).report.summary.belowTarget, []);
  });
});

test('REQ-HRN-248: detectCostSpike flags >2x median of 4 latest runs for USD and total_tokens and ignores <=2x or <4 runs', () => {
  const priorUsd = [R('r0', '01', 'claude-code', 99, 99_000), ...[1, 2, 4, 6].map((n, i) => R(`r${i + 1}`, `0${i + 2}`, 'claude-code', n, n * 1000))];
  const usdSpike = detectCostSpike(R('r5', '06', 'claude-code', 6.01, 6010), priorUsd);
  assert.deepEqual([usdSpike.spike, usdSpike.metric, usdSpike.median], [true, 'costUsd', 3]);
  for (const id of ['r1', 'r2', 'r3', 'r4']) assert.match(usdSpike.message, new RegExp(id));
  assert.match(usdSpike.action, /status issue/i);
  assert.equal(detectCostSpike(R('r5', '06', 'claude-code', 6.0, 6000, 6), priorUsd).spike, false);
  assert.equal(detectCostSpike(R('r5', '06', 'claude-code', 99, 99_000), priorUsd.slice(0, 3)).checked, false);
  const priorAgy = [1, 2, 4, 6].map((n, i) => R(`a${i + 1}`, `0${i + 2}`, 'antigravity', null, n * 1000));
  const [agyHi, agyOk] = [
    detectCostSpike(R('a5', '06', 'antigravity', null, 6001), priorAgy),
    detectCostSpike(R('a5', '06', 'antigravity', null, 3000, 6), priorAgy),
  ];
  assert.deepEqual([agyHi.spike, agyHi.metric, agyOk.spike], [true, 'total_tokens', false]);
});

test('REQ-HRN-235: CLI exits 0 clean with JSON schema, exits 1 naming failure and action, and exits 2 on bad args', () => {
  return withRepo([], async (root) => {
    const clean = await runEvalCli(['--tier', '1', '--json', '--root', root]);
    assert.equal(clean.exitCode, 0);
    const parsed = JSON.parse(clean.stdout) as { schemaVersion: number; tiers: unknown[]; summary: { failed: number } };
    assert.deepEqual([parsed.schemaVersion, parsed.tiers.length, parsed.summary.failed], [1, 1, 0]);
    const failed = await runEvalCli(['--tier', '2', '--root', root], {
      runTier2: () => [{ id: 'probe-area', ok: false, req: 'REQ-HRN-212', message: 'missing rule', action: 'open a fix-forward PR' }],
    });
    assert.equal(failed.exitCode, 1);
    assert.match(`${failed.stdout}${failed.stderr}`, /probe-area[\s\S]*fix-forward PR/);
    assert.deepEqual([(await runEvalCli(['--tier', '9'])).exitCode, (await runEvalCli(['--help'])).exitCode], [2, 0]);
  });
});

test('REQ-HRN-222, REQ-HRN-223, REQ-HRN-224: emits per-case, per-rule, and normalized trial records in JSON and names harness/model in CLI findings', () => {
  return withRepo([C('c1-y', 'HRN-1', true, 1), C('c1-n', 'HRN-1', false, 1)], async (root) => {
    const runTrial: EvalDeps['runTrial'] = ({ caseSpec, harness, model, arm, trialIndex }) =>
      T({
        caseId: caseSpec.id,
        harness,
        model,
        arm,
        passed: !(arm === 'head' && caseSpec.id === 'c1-y' && trialIndex === 0),
        costUsd: 0.25,
        costStatus: 'reported',
      });
    const deps: EvalDeps = { getChangedRules: () => ['HRN-1'], runTrial };
    const j = await runEvalCli(['--tier', '3', '--json', '--compare', 'base1', '--harness', 'antigravity', '--trials', '2', '--root', root], deps);
    assert.equal(j.exitCode, 1);
    const rep = JSON.parse(j.stdout) as {
      cases?: Array<{ caseId: string; pairedDiff?: number }>;
      rules?: Array<{ ruleId: string; baseMeanPassRate?: number }>;
      trials?: TrialRecord[];
    };
    assert.equal(rep.cases?.length, 2);
    assert.equal(rep.cases?.find((c) => c.caseId === 'c1-y')?.pairedDiff, -0.5);
    assert.equal(rep.rules?.[0]?.ruleId, 'HRN-1');
    assert.equal(rep.rules?.[0]?.baseMeanPassRate, 1);
    assert.equal(rep.trials?.length, 8);
    assert.ok(rep.trials?.every((t) => t.costUsd === null && t.costStatus === 'not reported'));
    const txt = await runEvalCli(['--tier', '3', '--compare', 'base1', '--harness', 'antigravity', '--trials', '2', '--root', root], deps);
    assert.match(txt.stdout, /antigravity[\s\S]*gemini-4-carbon-low/);
    assert.match(txt.stdout, /c1-y[\s\S]*HRN-1/);
  });
});
