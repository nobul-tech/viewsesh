// Harness evaluation runner: deterministic, live-delegated, and behavioural tiers (RFC-0014).
import fs from 'node:fs';
import path from 'node:path';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';
import { runLiveCli } from './live.ts';
import type { CliResult, HarnessId } from './scheduled.ts';
import {
  DEFAULT_MODELS_PATH,
  finishCli,
  LIVE_HARNESSES,
  loadModelsConfig,
  normalizeHarnessFilter,
  parseCli,
  resolveModel,
  selectsCodex,
  tryJson,
  validateModelOverride,
} from './scheduled.ts';

type NN = number | null;
type Rec = Record<string, unknown>;
type F1 = { kind: string; req: string; harness?: HarnessId; harnessVersion?: string; model?: string; commit?: string; runId?: string };
export type EvalCheckResult = { id: string; ok: boolean; req: string; message: string; action?: string };
type CR = EvalCheckResult;
export type EvalTierResult = { tier: 1 | 2 | 3; name: string; passed: number; failed: number; checks: CR[]; status?: 'incomplete'; action?: string };
export type EvalFinding = F1 & { subjectId?: string; measured?: number; target?: number; baseRate?: number; message: string; action: string };
type S1 = { passed: number; failed: number; trials: number; regressions: string[]; belowTarget: string[]; worseThanBase: string[]; costSpike: boolean };
type S2 = { costUsdTotal: NN; costUsdMean: NN; totalTokensTotal: number; totalTokensMean: number };
export type EvalCaseStat = ReturnType<typeof computeCaseStats>['cases'][number] & { harness: HarnessId; model: string };
export type EvalRuleStat = ReturnType<typeof computeCaseStats>['rules'][number] & { harness: HarnessId; model: string };
type ER1 = { schemaVersion: 1; generatedAt: string; tiers: EvalTierResult[]; summary: S1 & S2 };
export type EvalReport = ER1 & { cases: EvalCaseStat[]; rules: EvalRuleStat[]; trials: TrialRecord[]; findings: EvalFinding[] };
type RT = { ruleId: string; shouldApply: boolean; adherenceTarget: number };
export type EvalCaseSpec = { id: string; prompt: string; startingTreeGenerator: string; graders: string[]; targets: RT[]; model?: string; allow?: string[] };
type T1 = { harness: HarnessId; harnessVersion: string; model: string; effort: string; commit: string; caseId: string; arm?: 'head' | 'base' };
type T2 = { passed: boolean; graderResults: Record<string, boolean>; turns: number; totalTokens: number; costUsd: NN; costStatus: 'reported' | 'not reported' };
export type TrialRecord = T1 & T2 & { durationMs: number; deniedActions: string[] };
export type RunCostRecord = { runId: string; harness: HarnessId; model: string; date: string; trials: number; costUsdMean: NN; totalTokensMean: number };
type TSpec = { caseSpec: EvalCaseSpec; harness: HarnessId; model: string; arm: 'head' | 'base'; trialIndex: number; compareBase?: string };
type D1 = { now?: () => Date; commit?: string; runId?: string; runTrial?: (spec: TSpec) => TrialRecord; getChangedRules?: (r: string, b: string) => string[] };
type D2 = { runTier2?: (o: { root: string; harnesses: HarnessId[]; model?: string }) => CR[]; networkProbe?: () => never; harnessSpawner?: () => never };
type D3 = { getPriorPass3?: (h: HarnessId, m: string) => Record<string, number>; getPriorCostRuns?: (h: HarnessId, m: string) => RunCostRecord[] };
export type EvalDeps = D1 & D2 & D3;
type EO1 = { root: string; tier?: 1 | 2 | 3 | 'all'; harnesses?: HarnessId[]; model?: string; trials?: number; compareBase?: string };
const USAGE =
  'Usage: harness:eval [--dry-run] [--tier 1|2|3|all] [--json] [--root <dir>] [--harness <id|all>] [--model <id>] [--trials <k>] [--compare <base>] [-h]\n';
const BUDGET_ACT = 'Move detail to agents/rules/, trim prose keeping principles/citations, or record decision/RFI raising RFC-0005 & RFC-0014 budget.';
const unq = (s: string) => ((s[0] === '"' && s.endsWith('"')) || (s[0] === "'" && s.endsWith("'")) ? s.slice(1, -1) : s);
const readIf = (p: string) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
// macOS metadata files are never cases or rules (RFC-0008 REQ-BLD-235, D65ce-036).
const listDir = (d: string, e: string) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(e) && !isMacosMetadata(f)) : []).sort();
const sum = <T>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);
const avg = <T>(a: T[], f: (x: T) => number) => sum(a, f) / a.length;
const chk = (id: string, ok: boolean, req: string, message: string, a?: string): CR => ({ id, ok, req, message, ...(a ? { action: a } : {}) });
function mkT(tier: 1 | 2 | 3, name: string, checks: CR[], evidenceCount = checks.length): EvalTierResult {
  const passed = checks.filter((check) => check.ok).length;
  const result = { tier, name, passed, failed: checks.length - passed, checks };
  if (tier === 1 || evidenceCount > 0) return result;
  const action =
    tier === 2
      ? 'Run npm run harness:live -- --harness <id> to collect live checks.'
      : 'Supply recorded trials for the selected harness with --results-file <file>.';
  return { ...result, status: 'incomplete', action };
}
function parseFm(raw: string) {
  const [lines, fields, inv] = [raw.split(/\r?\n/), {} as Record<string, string>, [] as string[]];
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (end === -1) return { ok: false, bytes: 0, fields, inv };
  let [cur, fm] = ['', lines.slice(1, end)];
  for (const l of fm) {
    const [t, c, ind] = [l.trim(), l.indexOf(':'), l[0] === ' ' || l[0] === '\t'];
    if (!t || t[0] === '#') continue;
    if (ind && cur === 'invariants' && t.startsWith('- id:')) inv.push(unq(t.slice(5).trim()));
    else if (ind && cur && !t.startsWith('- ')) fields[cur] = `${fields[cur]} ${unq(t)}`.trim();
    else if (!ind && c > 0) [cur, fields[l.slice(0, c).trim()]] = [l.slice(0, c).trim(), unq(l.slice(c + 1).trim()).replace(/^[|>]$/, '')];
  }
  return { ok: true, bytes: Buffer.byteLength(fm.join('\n'), 'utf8'), fields, inv };
}
export function lintSkills(root: string): { ok: boolean; checks: CR[] } {
  const base = path.join(root, 'agents', 'skills');
  const dirs = (fs.existsSync(base) ? fs.readdirSync(base, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [e.name] : [])) : []).sort();
  const checks = dirs.map((d) => {
    const fm = parseFm(readIf(path.join(base, d, 'SKILL.md')) ?? '');
    if (!fm.ok) return chk(`skill:${d}`, false, 'REQ-HRN-203', `skill ${d}: missing frontmatter`, `Fix agents/skills/${d}/SKILL.md.`);
    const [n, desc, errs] = [fm.fields.name ?? '', fm.fields.description ?? '', [] as string[]];
    if (fm.bytes > 65_536) errs.push(`frontmatter ${fm.bytes}B > 65536B`);
    if (!n || n !== d || n.length > 64 || !/^[a-z0-9-]+$/.test(n) || n[0] === '-' || n.endsWith('-') || n.includes('--')) errs.push(`invalid name "${n}"`);
    if (!desc || desc.length > 1024) errs.push(!desc ? 'missing description' : `description ${desc.length} > 1024`);
    const e = errs.join('; ');
    return chk(`skill:${d}`, !e, 'REQ-HRN-203', e ? `skill ${d}: ${e}` : `skill ${d} ok`, e ? `Fix agents/skills/${d}/SKILL.md.` : undefined);
  });
  return { ok: checks.every((c) => c.ok), checks };
}
export function checkAlwaysLoadedBudget(root: string, budget = 36_000) {
  const rd = (r: string) => readIf(path.join(root, r));
  const fOf = (r: string) => (rd(r) === null ? [] : [{ path: r, chars: (rd(r) ?? '').length }]);
  const cnt = (rels: string[], files = rels.flatMap(fOf)) => ({ total: sum(files, (f) => f.chars), files });
  const pk = (s: string, e: string, k: string, v: string) => listDir(path.join(root, s), e).filter((f) => parseFm(rd(`${s}/${f}`) ?? '').fields[k] === v);
  const budgets = {
    'claude-code': cnt(['CLAUDE.md', 'AGENTS.md', 'docs/design-principles.md']),
    cursor: cnt(['AGENTS.md', 'CLAUDE.md', ...pk('.cursor/rules', '.mdc', 'alwaysApply', 'true').map((f) => `.cursor/rules/${f}`)]),
    antigravity: cnt(['AGENTS.md', ...pk('.agents/rules', '.md', 'trigger', 'always_on').map((f) => `.agents/rules/${f}`)]),
  };
  const checks = LIVE_HARNESSES.map((h) => {
    const [b, ok, ls] = [budgets[h], budgets[h].total <= budget, budgets[h].files.map((f) => `${f.path}: ${f.chars}`).join(', ')];
    return chk(`budget:${h}`, ok, 'REQ-HRN-152', `${h} ${b.total}/${budget} (${ls})`, ok ? undefined : BUDGET_ACT);
  });
  return { ok: checks.every((c) => c.ok), budgets, checks };
}
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

function validateCaseTarget(target: unknown, index: number): string[] {
  if (!isRec(target)) return [`targets[${index}] must be an object`];
  const errs: string[] = [];
  if (!isNonEmptyStr(target.ruleId)) {
    errs.push(
      target.ruleId === undefined ? `targets[${index}].ruleId is missing (expected a non-empty string)` : `targets[${index}].ruleId must be a non-empty string`,
    );
  }
  if (typeof target.shouldApply !== 'boolean') {
    errs.push(
      target.shouldApply === undefined ? `targets[${index}].shouldApply is missing (expected a boolean)` : `targets[${index}].shouldApply must be a boolean`,
    );
  }
  const adherence = target.adherenceTarget;
  if (typeof adherence !== 'number' || !Number.isFinite(adherence) || adherence < 0 || adherence > 1) {
    errs.push(
      adherence === undefined
        ? `targets[${index}].adherenceTarget is missing (expected a finite number between 0 and 1)`
        : `targets[${index}].adherenceTarget is invalid (must be a finite number between 0 and 1)`,
    );
  }
  return errs;
}

function validateCaseRecord(raw: Rec): string[] {
  const errs: string[] = [];
  if (!isNonEmptyStr(raw.id)) {
    errs.push(raw.id === undefined ? 'id is missing (expected a non-empty string)' : 'id is invalid (must be a non-empty string)');
  }
  if (!isNonEmptyStr(raw.prompt)) {
    errs.push(raw.prompt === undefined ? 'prompt is missing (expected a non-empty string)' : 'prompt is invalid (must be a non-empty string)');
  }
  if (!isNonEmptyStr(raw.startingTreeGenerator)) {
    errs.push(
      raw.startingTreeGenerator === undefined
        ? 'startingTreeGenerator is missing (expected a non-empty string)'
        : 'startingTreeGenerator is invalid (must be a non-empty string)',
    );
  }
  if (!Array.isArray(raw.graders) || raw.graders.length === 0) {
    errs.push(raw.graders === undefined ? 'graders is missing (expected a non-empty array of strings)' : 'graders must be a non-empty array of strings');
  } else {
    for (let i = 0; i < raw.graders.length; i += 1) {
      if (!isNonEmptyStr(raw.graders[i])) errs.push(`graders[${i}] must be a non-empty string`);
    }
  }
  if (!Array.isArray(raw.targets) || raw.targets.length === 0) {
    errs.push(raw.targets === undefined ? 'targets is missing (expected a non-empty array)' : 'targets must be a non-empty array');
  } else {
    for (let i = 0; i < raw.targets.length; i += 1) {
      errs.push(...validateCaseTarget(raw.targets[i], i));
    }
  }
  return errs;
}

export function validateCases(root: string, casesDir = path.join(root, 'tools', 'harness-eval', 'cases')) {
  const rDir = path.join(root, 'agents', 'rules');
  const hIds = (tryJson<Array<{ id?: string }>>(path.join(root, 'agents', 'hard-rules.json')) ?? []).flatMap((e) => (e?.id ? [e.id] : []));
  const known = new Set([...hIds, ...listDir(rDir, '.md').flatMap((f) => parseFm(readIf(path.join(rDir, f)) ?? '').inv)]);
  const [cases, checks, cov] = [[] as EvalCaseSpec[], [] as CR[], new Map<string, [boolean, boolean]>()];
  for (const file of listDir(casesDir, '.json')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(fs.readFileSync(path.join(casesDir, file), 'utf8'));
    } catch {
      checks.push(
        chk(`case:${file}`, false, 'REQ-HRN-220', `case ${file}: malformed or unreadable JSON`, `Fix JSON syntax in ${file} and re-run harness:eval.`),
      );
      continue;
    }
    if (!isRec(parsed)) {
      checks.push(
        chk(
          `case:${file}`,
          false,
          'REQ-HRN-220',
          `case ${file}: expected a top-level JSON object`,
          `Update ${file} to a JSON object matching the case schema and re-run harness:eval.`,
        ),
      );
      continue;
    }
    const cid = isNonEmptyStr(parsed.id) ? parsed.id : file;
    const errs = validateCaseRecord(parsed);
    if (errs.length > 0) {
      checks.push(
        chk(`case:${cid}`, false, 'REQ-HRN-220', `case ${cid}: ${errs.join('; ')}`, `Update ${file} to fix the invalid case fields and re-run harness:eval.`),
      );
      continue;
    }
    const ts = parsed.targets as RT[];
    const [unk, ok] = [ts.filter((t) => !known.has(t.ruleId)), ts.filter((t) => known.has(t.ruleId))];
    for (const t of unk) checks.push(chk(`case-rule:${cid}:${t.ruleId}`, false, 'REQ-HRN-221', `case ${cid}: unknown ${t.ruleId}`, 'Use defined rule.'));
    for (const t of ok) cov.set(t.ruleId, [(cov.get(t.ruleId)?.[0] ?? false) || t.shouldApply, (cov.get(t.ruleId)?.[1] ?? false) || !t.shouldApply]);
    if (!unk.length) [cases.push(parsed as unknown as EvalCaseSpec), checks.push(chk(`case:${cid}`, true, 'REQ-HRN-220', `case ${cid} valid`))];
  }
  for (const [id, [y, n]] of cov) if (!y || !n) checks.push(chk(`rule-cov:${id}`, false, 'REQ-HRN-221', `rule ${id}: lacks paired case`, `Add ${id} case.`));
  return { ok: checks.every((c) => c.ok), cases, checks };
}
export function computeCaseStats(trials: TrialRecord[], cases: EvalCaseSpec[], opts?: { priorPass3?: Record<string, number>; compareBase?: string }) {
  const pairs = cases.flatMap((c) => {
    const [head, base] = [trials.filter((t) => t.caseId === c.id && t.arm !== 'base'), trials.filter((t) => t.caseId === c.id && t.arm === 'base')];
    if (!head.length) return [];
    const [p, bp] = [head.filter((t) => t.passed).length, base.filter((t) => t.passed).length];
    const [meanPassRate, passK, bm] = [p / head.length, p === head.length ? 1 : 0, base.length ? bp / base.length : undefined];
    const [showsNothing, regressed] = [Boolean(base.length && p === head.length && bp === base.length), opts?.priorPass3?.[c.id] === 1 && passK < 1];
    const x = bm !== undefined ? { baseMeanPassRate: bm, pairedDiff: meanPassRate - bm } : {};
    return [{ c, s: { caseId: c.id, trials: head.length, passed: p, passK, meanPassRate, showsNothing, regressed, ...x } }];
  });
  const [caseStats, ruleIds] = [pairs.map((x) => x.s), [...new Set(pairs.flatMap(({ c }) => c.targets.map((t) => t.ruleId)))]];
  const rules = ruleIds.map((ruleId) => {
    const rel = pairs.flatMap(({ c, s }) => c.targets.filter((t) => t.ruleId === ruleId).map((t) => ({ s, tg: t.adherenceTarget })));
    const [passK, m, highestTarget] = [avg(rel, (x) => x.s.passK), avg(rel, (x) => x.s.meanPassRate), Math.max(...rel.map((x) => x.tg))];
    const bm = rel.every((x) => x.s.baseMeanPassRate !== undefined) ? avg(rel, (x) => x.s.baseMeanPassRate ?? 0) : undefined;
    const [belowTarget, worseThanBase, showsNothing] = [m < highestTarget, bm !== undefined && m < bm, bm !== undefined && rel.every((x) => x.s.showsNothing)];
    return { ruleId, passK, meanPassRate: m, highestTarget, belowTarget, worseThanBase, showsNothing, ...(bm === undefined ? {} : { baseMeanPassRate: bm }) };
  });
  const noUsd = !trials.length || trials.some((t) => t.costUsd === null || t.costStatus === 'not reported');
  const [costUsdTotal, totalTokensTotal] = [noUsd ? null : sum(trials, (t) => t.costUsd ?? 0), sum(trials, (t) => t.totalTokens)];
  const [costUsdMean, totalTokensMean] = [costUsdTotal === null ? null : costUsdTotal / trials.length, trials.length ? totalTokensTotal / trials.length : 0];
  const regressions = caseStats.flatMap((c) => (c.regressed ? [c.caseId] : []));
  const [belowTarget, worseThanBase] = [rules.flatMap((r) => (r.belowTarget ? [r.ruleId] : [])), rules.flatMap((r) => (r.worseThanBase ? [r.ruleId] : []))];
  return { cases: caseStats, rules, regressions, belowTarget, worseThanBase, costUsdTotal, costUsdMean, totalTokensTotal, totalTokensMean };
}
export function detectCostSpike(cur: RunCostRecord, prior: RunCostRecord[]) {
  const m = prior.filter((r) => r.harness === cur.harness && r.model === cur.model && r.runId !== cur.runId);
  const l4 = m.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 4);
  const useUsd = cur.costUsdMean !== null && l4.length === 4 && l4.every((r) => r.costUsdMean !== null);
  const [metric, currentMean] = [useUsd ? ('costUsd' as const) : ('total_tokens' as const), useUsd ? (cur.costUsdMean ?? 0) : cur.totalTokensMean];
  if (l4.length < 4) return { spike: false, checked: false, metric, currentMean, median: null as NN, comparedRuns: [], message: '<4 runs.', action: '' };
  const comparedRuns = l4.map((r) => ({ runId: r.runId, value: useUsd ? (r.costUsdMean ?? 0) : r.totalTokensMean }));
  const s = comparedRuns.map((r) => r.value).sort((a, b) => a - b);
  const [median, refs] = [(s[1] + s[2]) / 2, comparedRuns.map((r) => `${r.runId}=${r.value}`).join(', ')];
  const [spike, message] = [currentMean > 2 * median, `${metric} ${cur.runId}=${currentMean} vs median ${median} (${refs})`];
  return { spike, checked: true, metric, currentMean, median, comparedRuns, message, action: spike ? 'Name the cause in the status issue.' : '' };
}
type TrialPlan = { harness: HarnessId; model: string; reportsCostUsd: boolean };
const nonnegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

// Check imported evidence before it contributes to case scores, costs or tier completeness.
// Return only fixed reasons or the fields of a trial, never arbitrary properties from the file.
function recordedTrial(raw: unknown, plans: TrialPlan[], cases: EvalCaseSpec[], compareBase?: string, commit?: string): TrialRecord | string {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return 'invalid trial object';
  const {
    harness,
    harnessVersion,
    model,
    effort,
    caseId,
    arm,
    passed,
    graderResults,
    turns,
    totalTokens,
    costUsd,
    costStatus,
    durationMs,
    deniedActions,
    commit: revision,
  } = raw as Partial<TrialRecord>;
  const plan = plans.find((p) => p.harness === harness);
  if (!plan) return 'missing or unselected harness';
  const spec = cases.find((c) => c.id === caseId);
  if (!spec) return 'missing or unselected caseId';
  if (model !== plan.model) return 'model does not match the selected harness model';
  if (typeof harnessVersion !== 'string' || !/^[a-zA-Z0-9._+-]{1,64}$/.test(harnessVersion)) return 'invalid harnessVersion';
  if (typeof effort !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(effort)) return 'invalid effort';
  if (typeof revision !== 'string' || !/^[a-f0-9]{7,64}$/.test(revision)) return 'invalid commit';
  if (arm !== undefined && arm !== 'head' && !(arm === 'base' && compareBase)) return 'invalid or unselected arm';
  if (arm !== 'base' && commit && revision !== commit) return 'commit does not match the selected head';
  if (typeof passed !== 'boolean') return 'invalid passed flag';
  if (
    !graderResults ||
    typeof graderResults !== 'object' ||
    Array.isArray(graderResults) ||
    Object.keys(graderResults).length !== spec.graders.length ||
    !spec.graders.every((id) => typeof graderResults[id] === 'boolean')
  )
    return 'invalid graderResults for selected case';
  if (passed && Object.values(graderResults).includes(false)) return 'passed flag does not match graderResults';
  if (!nonnegative(turns) || !Number.isSafeInteger(turns)) return 'invalid turns';
  if (!nonnegative(totalTokens) || !Number.isSafeInteger(totalTokens)) return 'invalid totalTokens';
  if (!nonnegative(durationMs)) return 'invalid durationMs';
  if (costStatus !== 'reported' && costStatus !== 'not reported') return 'invalid costStatus';
  if (costUsd === undefined || (costStatus === 'reported' ? !nonnegative(costUsd) : costUsd !== null)) return 'invalid costUsd for costStatus';
  if (!Array.isArray(deniedActions) || !deniedActions.every((action) => typeof action === 'string')) return 'invalid deniedActions';
  return {
    harness: plan.harness,
    harnessVersion,
    model,
    effort,
    caseId: spec.id,
    arm,
    passed,
    graderResults,
    turns,
    totalTokens,
    costUsd,
    costStatus,
    durationMs,
    deniedActions,
    commit: revision,
  };
}

export function runEval(opts: EO1 & { casesDir?: string; resultsFile?: string; deps?: EvalDeps }) {
  const { root, tier, harnesses = ['claude-code'], model: optM, trials: k = 3, compareBase: cb, casesDir, resultsFile, deps = {} } = opts;
  const [tList, iso] = [tier === undefined || tier === 'all' ? ([1, 2, 3] as const) : ([tier] as const), (deps.now ?? (() => new Date()))().toISOString()];
  const [tiers, findings, allTrials, rid] = [[] as EvalTierResult[], [] as EvalFinding[], [] as TrialRecord[], deps.runId ?? 'local'];
  const [allCases, allRules] = [[] as EvalCaseStat[], [] as EvalRuleStat[]];
  const cfg = fs.existsSync(DEFAULT_MODELS_PATH) ? loadModelsConfig(DEFAULT_MODELS_PATH) : null;
  if (tList.includes(1))
    tiers.push(mkT(1, 'deterministic', [...lintSkills(root).checks, ...checkAlwaysLoadedBudget(root).checks, ...validateCases(root, casesDir).checks]));
  const c2 = tList.includes(2) ? (deps.runTier2?.({ root, harnesses, model: optM }) ?? []) : null;
  if (c2) tiers.push(mkT(2, 'live', c2));
  for (const c of c2 ?? []) if (!c.ok) findings.push({ kind: 'probe-failed', req: c.req, subjectId: c.id, message: c.message, action: c.action ?? 'Fix PR.' });
  if (tList.includes(3)) {
    type RD = { trials?: unknown[]; priorPass3?: Record<string, number>; priorCostRuns?: RunCostRecord[] };
    const [vCases, c3, rd] = [validateCases(root, casesDir).cases, [] as CR[], resultsFile ? tryJson<RD>(resultsFile) : null];
    const chg = cb ? new Set(deps.getChangedRules?.(root, cb) ?? []) : null;
    const sel = chg ? vCases.filter((c) => c.targets.some((t) => chg.has(t.ruleId))) : vCases;
    const plans = harnesses.map((harness) => ({
      harness,
      ...(cfg ? resolveModel(cfg, harness, optM) : { model: optM ?? 'haiku', reportsCostUsd: harness !== 'antigravity' }),
    }));
    const recorded: TrialRecord[] = [];
    const reject = (item: string, reason: string) => {
      const action = 'Supply complete trials matching the selected cases, harness and model in --results-file, then rerun.';
      findings.push({ kind: 'invalid-trial', req: 'REQ-HRN-310', message: `${item}: ${reason}`, action });
    };
    if (resultsFile && (!Array.isArray(rd?.trials) || !rd.trials.length)) {
      reject('--results-file', 'missing or invalid trials array');
    } else if (rd?.trials) {
      // Offline replay has no changed-rule provider. Its case directory supplies the selection.
      const replayCases = deps.getChangedRules ? sel : vCases;
      for (const [i, raw] of rd.trials.entries()) {
        const trial = recordedTrial(raw, plans, replayCases, cb, deps.commit);
        if (typeof trial === 'string') reject(`trials[${i}]`, trial);
        else recorded.push(trial);
      }
    }
    for (const { harness: h, model, reportsCostUsd: repUsd } of plans) {
      const rt = deps.runTrial;
      const norm = (t: TrialRecord): TrialRecord => {
        const noUsd = !repUsd || t.costUsd === null || t.costStatus === 'not reported';
        return { ...t, costUsd: noUsd ? null : t.costUsd, costStatus: noUsd ? 'not reported' : 'reported', deniedActions: [...(t.deniedActions ?? [])] };
      };
      const ht = recorded.filter((t) => t.harness === h).map(norm);
      if (!ht.length && rt)
        for (const [cs, arm] of sel.flatMap((c) => (cb ? (['head', 'base'] as const) : (['head'] as const)).map((a) => [c, a] as const)))
          ht.push(...Array.from({ length: k }, (_, i) => norm(rt({ caseSpec: cs, harness: h, model, arm, trialIndex: i, compareBase: cb }))));
      allTrials.push(...ht);
      const st = computeCaseStats(ht, vCases, { priorPass3: deps.getPriorPass3?.(h, model) ?? rd?.priorPass3, compareBase: cb });
      allCases.push(...st.cases.map((c) => ({ harness: h, model, ...c })));
      allRules.push(...st.rules.map((r) => ({ harness: h, model, ...r })));
      const ref = { harness: h, harnessVersion: ht[0]?.harnessVersion ?? 'unknown', model, commit: deps.commit ?? ht[0]?.commit ?? 'HEAD', runId: rid };
      const addF = (kind: string, req: string, sid: string, msg: string, act: string, x: Partial<EvalFinding> = {}) => {
        findings.push({ ...ref, kind, req, subjectId: sid, message: msg, action: act, ...x });
        if (kind !== 'rule-shows-nothing') c3.push(chk(`${kind}:${h}:${sid}`, false, req, msg, act));
      };
      for (const id of st.regressions) addF('regression', 'REQ-HRN-230', id, `regression ${id}`, 'Revert or fix forward.');
      for (const { ruleId: id, meanPassRate: m, highestTarget: tg, baseMeanPassRate: br, belowTarget: bt, worseThanBase: wb, showsNothing: sn } of st.rules) {
        if (bt) addF('below-target', 'REQ-HRN-247', id, `${id} ${m}<${tg}`, 'Reword & compare.', { measured: m, target: tg });
        if (wb) addF('worse-than-base', 'REQ-HRN-218', id, `${id} ${m}<${br}`, 'Revert/reword.', { measured: m, baseRate: br });
        if (sn) addF('rule-shows-nothing', 'REQ-HRN-223', id, `${id} passed both arms`, 'Harden case or remove rule.');
      }
      const cur = { runId: rid, harness: h, model, date: iso, trials: ht.length, costUsdMean: st.costUsdMean, totalTokensMean: st.totalTokensMean };
      const sp = detectCostSpike(cur, deps.getPriorCostRuns?.(h, model) ?? rd?.priorCostRuns ?? []);
      if (sp.spike) addF('cost-spike', 'REQ-HRN-248', h, sp.message, sp.action, { measured: sp.currentMean });
    }
    // Behavioural checks contain findings only. Successful trials can yield no checks.
    tiers.push(mkT(3, 'behavioural', c3, allTrials.length));
  }
  const { costUsdTotal, costUsdMean, totalTokensTotal, totalTokensMean } = computeCaseStats(allTrials, []);
  const ofK = (kd: string) => findings.flatMap((f) => (f.kind === kd && f.subjectId ? [f.subjectId] : []));
  const [passed, failed] = [sum(tiers, (t) => t.passed), sum(tiers, (t) => t.failed)];
  const [regressions, belowTarget, worseThanBase, costSpike] = [ofK('regression'), ofK('below-target'), ofK('worse-than-base'), ofK('cost-spike').length > 0];
  const s1: S1 = { passed, failed, trials: allTrials.length, regressions, belowTarget, worseThanBase, costSpike };
  const summary = { ...s1, costUsdTotal, costUsdMean, totalTokensTotal, totalTokensMean };
  const report: EvalReport = { schemaVersion: 1, generatedAt: iso, tiers, summary, cases: allCases, rules: allRules, trials: allTrials, findings };
  const missingEvidence = tiers.length === 1 && tiers[0].status === 'incomplete';
  return { exitCode: failed > 0 || missingEvidence ? 1 : 0, report, trials: allTrials };
}
export async function runEvalCli(argv: string[], deps?: EvalDeps): Promise<CliResult> {
  let stage = 2;
  try {
    const v = parseCli(argv, ['json', 'dry-run'], ['tier', 'root', 'harness', 'model', 'trials', 'compare', 'cases-dir', 'results-file']);
    if (v.help === true) return { exitCode: 0, stdout: USAGE, stderr: '' };
    const s = (k: string) => (typeof v[k] === 'string' ? v[k] : undefined);
    const [rt, rh, rtr, mod] = [s('tier') ?? 'all', s('harness') ?? 'claude-code', s('trials'), s('model')];
    const harnesses = normalizeHarnessFilter(rh);
    const trials = rtr ? Number.parseInt(rtr, 10) : 3;
    validateModelOverride(mod);
    if (!['1', '2', '3', 'all'].includes(rt)) throw new Error('Invalid --tier. Use 1, 2, 3, or all.');
    if (selectsCodex(harnesses)) {
      if (rt !== '2' && (!v['dry-run'] || s('tier') !== undefined)) {
        const reason = rt === 'all' ? 'tier 1 and tier 3 are unavailable' : `tier ${rt} is unavailable`;
        throw new Error(`Codex ${reason}. Use --tier 2 for the local synthetic probe.`);
      }
      for (const key of ['trials', 'compare', 'cases-dir', 'results-file']) {
        if (s(key) !== undefined) throw new Error(`Unsupported --${key} for Codex tier 2. Omit this option for the local synthetic probe.`);
      }
    }
    if (rtr !== undefined && (!/^\d+$/.test(rtr) || trials < 1)) throw new Error('Invalid --trials. Provide a positive integer.');
    const root = path.resolve(s('root') ?? path.resolve(import.meta.dirname, '..', '..', '..'));
    if (v['dry-run']) {
      const cfg = loadModelsConfig();
      const plan = harnesses.map((harness) => ({ harness, ...resolveModel(cfg, harness, mod) }));
      const stdout = v.json ? JSON.stringify({ dryRun: true, harnesses: plan }) : plan.map((h) => `${h.harness} (${h.model})`).join('\n');
      return { exitCode: 0, stdout: `${stdout}\n`, stderr: '' };
    }
    if (selectsCodex(harnesses)) {
      const args = ['--harness', 'codex', '--root', root, ...(mod === undefined ? [] : ['--model', mod])];
      return runLiveCli(v.json ? [...args, '--json'] : args);
    }
    stage = 3;
    const eo1: EO1 = { root, tier: rt === 'all' ? 'all' : (Number(rt) as 1 | 2 | 3), harnesses, model: mod, trials, compareBase: s('compare') };
    const { exitCode, report } = runEval({ ...eo1, casesDir: s('cases-dir'), resultsFile: s('results-file'), deps });
    const [m, sf] = [report.summary, process.env.GITHUB_STEP_SUMMARY];
    const sumMd = `### Harness eval\n- Passed: ${m.passed} | Failed: ${m.failed} | Trials: ${m.trials} | Cost USD: ${m.costUsdTotal ?? 'n/a'} (mean ${m.costUsdMean ?? 'n/a'})\n`;
    const incomplete = report.tiers.filter((t) => t.status === 'incomplete').map((t) => `Tier ${t.tier} (${t.name}) incomplete. ${t.action}`);
    if (sf) fs.appendFileSync(sf, sumMd + incomplete.map((line) => `- ${line}\n`).join(''), 'utf8');
    if (v.json === true) return { exitCode, stdout: `${JSON.stringify(report, null, 2)}\n`, stderr: '' };
    const f1 = report.tiers.flatMap((t) => t.checks.filter((c) => !c.ok).map((c) => `FAIL [${c.req}] ${c.id}: ${c.message} | ${c.action ?? ''}`));
    const f2 = report.findings.map(
      (f) => `FINDING [${f.req}]${f.harness ? ` [${f.harness}/${f.model ?? ''}]` : ''} ${f.kind}: ${f.message} | Action: ${f.action}`,
    );
    const cs = report.cases.map(
      (c) => `CASE [${c.harness}/${c.model}] ${c.caseId}: pass^k=${c.passK} mean=${c.meanPassRate}${c.pairedDiff !== undefined ? ` diff=${c.pairedDiff}` : ''}`,
    );
    const rs = report.rules.map((r) => `RULE [${r.harness}/${r.model}] ${r.ruleId}: pass^k=${r.passK} mean=${r.meanPassRate} target=${r.highestTarget}`);
    return {
      exitCode,
      stdout: `${[`harness:eval: passed=${report.summary.passed} failed=${report.summary.failed}`, ...incomplete, ...cs, ...rs, ...f1, ...f2].join('\n')}\n`,
      stderr: '',
    };
  } catch (e) {
    return { exitCode: stage, stdout: '', stderr: `harness:eval: ${(e as Error).message}\n${stage === 2 ? USAGE : ''}` };
  }
}
if (import.meta.main) finishCli(await runEvalCli(process.argv.slice(2)));
