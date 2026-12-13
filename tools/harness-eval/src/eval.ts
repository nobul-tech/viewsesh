// Harness evaluation runner: deterministic, live-delegated, and behavioural tiers (RFC-0014).
import { type CliResult, finishCli, type HarnessId } from './scheduled.ts';

type NNull = number | null;
export type EvalCheckResult = { id: string; ok: boolean; req: string; message: string; action?: string };
export type EvalTierResult = { tier: 1 | 2 | 3; name: string; passed: number; failed: number; checks: EvalCheckResult[] };
export type EvalFinding = {
  kind: string;
  req: string;
  harness?: HarnessId;
  harnessVersion?: string;
  model?: string;
  commit?: string;
  runId?: string;
  subjectId?: string;
  measured?: number;
  target?: number;
  baseRate?: number;
  message: string;
  action: string;
};
export type EvalSummary = {
  passed: number;
  failed: number;
  trials: number;
  regressions: string[];
  belowTarget: string[];
  worseThanBase: string[];
  costSpike: boolean;
  costUsdTotal: NNull;
  costUsdMean: NNull;
  totalTokensTotal: number;
  totalTokensMean: number;
};
export type EvalReport = { schemaVersion: 1; generatedAt: string; tiers: EvalTierResult[]; summary: EvalSummary; findings: EvalFinding[] };
export type EvalCaseRuleTarget = { ruleId: string; shouldApply: boolean; adherenceTarget: number };
export type EvalCaseSpec = {
  id: string;
  prompt: string;
  startingTreeGenerator: string;
  graders: string[];
  targets: EvalCaseRuleTarget[];
  model?: string;
  allow?: string[];
};
export type TrialRecord = {
  harness: HarnessId;
  harnessVersion: string;
  model: string;
  effort: string;
  commit: string;
  caseId: string;
  arm?: 'head' | 'base';
  passed: boolean;
  graderResults: Record<string, boolean>;
  turns: number;
  totalTokens: number;
  costUsd: NNull;
  costStatus: 'reported' | 'not reported';
  durationMs: number;
  deniedActions: string[];
};
export type RunCostRecord = { runId: string; harness: HarnessId; model: string; date: string; trials: number; costUsdMean: NNull; totalTokensMean: number };
export type CaseStat = {
  caseId: string;
  trials: number;
  passed: number;
  passK: number;
  meanPassRate: number;
  baseMeanPassRate?: number;
  pairedDiff?: number;
  showsNothing: boolean;
  regressed: boolean;
};
export type RuleStat = {
  ruleId: string;
  passK: number;
  meanPassRate: number;
  highestTarget: number;
  belowTarget: boolean;
  baseMeanPassRate?: number;
  worseThanBase: boolean;
  showsNothing: boolean;
};
export type StatsReport = {
  cases: CaseStat[];
  rules: RuleStat[];
  regressions: string[];
  belowTarget: string[];
  worseThanBase: string[];
  costUsdTotal: NNull;
  costUsdMean: NNull;
  totalTokensTotal: number;
  totalTokensMean: number;
};
export type CostSpikeResult = {
  spike: boolean;
  checked: boolean;
  metric: 'costUsd' | 'total_tokens';
  currentMean: number;
  median: NNull;
  comparedRuns: Array<{ runId: string; value: number }>;
  message: string;
  action: string;
};
export type EvalDeps = {
  now?: () => Date;
  commit?: string;
  runId?: string;
  runTrial?: (spec: {
    caseSpec: EvalCaseSpec;
    harness: HarnessId;
    model: string;
    arm: 'head' | 'base';
    trialIndex: number;
    compareBase?: string;
  }) => TrialRecord;
  runTier2?: (opts: { root: string; harnesses: HarnessId[]; model?: string }) => EvalCheckResult[];
  getChangedRules?: (root: string, base: string) => string[];
  getPriorPass3?: (harness: HarnessId, model: string) => Record<string, number>;
  getPriorCostRuns?: (harness: HarnessId, model: string) => RunCostRecord[];
  networkProbe?: () => never;
  harnessSpawner?: () => never;
};
export type EvalOptions = {
  root: string;
  tier?: 1 | 2 | 3 | 'all';
  harnesses?: HarnessId[];
  model?: string;
  trials?: number;
  compareBase?: string;
  casesDir?: string;
  resultsFile?: string;
  deps?: EvalDeps;
};

const EMPTY_B = { total: 0, files: [] as Array<{ path: string; chars: number }> };
const EMPTY_S: EvalSummary = {
  passed: 0,
  failed: 0,
  trials: 0,
  regressions: [],
  belowTarget: [],
  worseThanBase: [],
  costSpike: false,
  costUsdTotal: null,
  costUsdMean: null,
  totalTokensTotal: 0,
  totalTokensMean: 0,
};

export function lintSkills(_root: string): { ok: boolean; checks: EvalCheckResult[] } {
  return { ok: true, checks: [] };
}
export function checkAlwaysLoadedBudget(_root: string, _budget = 24_000) {
  return {
    ok: true,
    budgets: { 'claude-code': EMPTY_B, cursor: EMPTY_B, antigravity: EMPTY_B } as Record<HarnessId, typeof EMPTY_B>,
    checks: [] as EvalCheckResult[],
  };
}
export function validateCases(_root: string, _casesDir?: string): { ok: boolean; cases: EvalCaseSpec[]; checks: EvalCheckResult[] } {
  return { ok: true, cases: [], checks: [] };
}
export function computeCaseStats(
  _trials: TrialRecord[],
  _cases: EvalCaseSpec[],
  _opts?: { priorPass3?: Record<string, number>; compareBase?: string },
): StatsReport {
  return {
    cases: [],
    rules: [],
    regressions: [],
    belowTarget: [],
    worseThanBase: [],
    costUsdTotal: 0,
    costUsdMean: 0,
    totalTokensTotal: 0,
    totalTokensMean: 0,
  };
}
export function detectCostSpike(_current: RunCostRecord, _priorRuns: RunCostRecord[]): CostSpikeResult {
  return { spike: false, checked: false, metric: 'costUsd', currentMean: 0, median: null, comparedRuns: [], message: '', action: '' };
}
export function runEval(_opts: EvalOptions): { exitCode: number; report: EvalReport; trials: TrialRecord[] } {
  return { exitCode: -1, report: { schemaVersion: 1, generatedAt: '', tiers: [], summary: EMPTY_S, findings: [] }, trials: [] };
}
export function runEvalCli(_argv: string[], _deps?: EvalDeps): CliResult {
  return { exitCode: -1, stdout: '{}', stderr: '' };
}
if (import.meta.main) finishCli(runEvalCli(process.argv.slice(2)));
