// Harness evaluation scheduler and launchd generator (RFC-0014 REQ-HRN-232, 239, 240).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { readCodexVersion } from './codex.ts';
import type { LiveReport } from './live.ts';
import type { HarnessRunSummary, IssuesClient, RunArtifact, StatusSnapshot } from './status.ts';
import { checkOverdueHarnesses, createGhClient, formatRejected, runStatusIssues, syncStatusSnapshot } from './status.ts';

// Live status, usage accounting and the 'all' selector cover the RFC-0014 harnesses only.
export const LIVE_HARNESSES = ['claude-code', 'cursor', 'antigravity'] as const;
export type HarnessId = (typeof LIVE_HARNESSES)[number];
export const SUPPORTED_HARNESSES = [...LIVE_HARNESSES, 'codex'] as const;
export type RegisteredHarnessId = (typeof SUPPORTED_HARNESSES)[number];
export const LAUNCHD_LABEL = 'tech.nobul.viewsesh.harness-scheduled';
export const DEFAULT_MODELS_PATH = path.resolve(import.meta.dirname, '..', 'models.json');
export const DAY_MS = 86_400_000;

type SNull = string | null;
type LastRun = { commit: string; harnessVersion: string; date: string };
type EnvPaths = { repoRoot: string; commonGitDir: string; nodePath: string; npmCliPath: string; pathDirs: string[] };
export type ModelsConfig = { schemaVersion: 1; harnesses: Record<RegisteredHarnessId, { model: string; reportsCostUsd: boolean; rationale: string }> };
export type DueDecision = {
  due: boolean;
  reasons: Array<'no-prior-run' | 'artifact-changed' | 'version-changed' | 'version-unverified' | 'age-7d'>;
  compareBase: SNull;
};
export type TierRunSpec = { harness: HarnessId; model: string; commit: string; compareBase: SNull };
export type ScheduledRun = TierRunSpec | (Omit<TierRunSpec, 'harness'> & { harness: 'codex' });
type RM = 'harness' | 'harnessVersion' | 'model' | 'commit' | 'runId' | 'date' | 'nodeVersionMismatch';
export type TierMetrics = Omit<HarnessRunSummary, RM> & { findings: RunArtifact['findings'] };
type MM = Partial<Record<HarnessId, TierMetrics>>;
export type CliResult = { exitCode: number; stdout: string; stderr: string };
type Ok = { ok: boolean; error?: string };
type HF<T> = (h: RegisteredHarnessId) => T;
type D1 = { now?: () => Date; isPidAlive?: (p: number) => boolean; fetchOrigin?: (r: string) => Ok; syncStatus?: () => void };
type D2 = { getOriginMainCommit?: (r: string) => string; getOriginNodeVersion?: (r: string) => SNull; getCiClaudeLastRunDate?: () => SNull };
type D3 = { getLastLocalRun?: HF<LastRun | null>; getChangedFiles?: (r: string, a: string, b: string) => string[]; getInstalledVersion?: HF<SNull> };
type TierOutcome = Ok & { metrics?: TierMetrics; syntheticVersion?: string };
type D4 = { runTiers?: (s: ScheduledRun) => TierOutcome; publishResults?: (ran: TierRunSpec[], mis: SNull, metrics?: MM) => unknown };
export type ScheduledDeps = D1 & D2 & D3 & D4;
type SchedOpts = {
  repoRoot: string;
  commonGitDir: string;
  modelsPath?: string;
  modelOverride?: string;
  dryRun?: boolean;
  includeCodex?: boolean;
  deps?: ScheduledDeps;
};

const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const EXACT_ART = new Set([
  'docs/design-principles.md',
  'REVIEW.md',
  '.cursorignore',
  'docs/engineering/context-profiles.md',
  'docs/engineering/rfc-summary.md',
  'docs/engineering/agentic-development.md',
  '.github/workflows/harness-eval.yml',
]);
const PFX_ART =
  'agents/ .claude/ .cursor/ .grok/ .agents/ .codex/ .opencode/ tools/agent-hooks/ tools/agent-sync/ tools/agent-gates/ tools/md-lint/ tools/harness-eval/'.split(
    ' ',
  );
const USAGE = 'Usage: harness:scheduled [--print-launchd [--at HH:MM]] [--dry-run] [--include-codex] [--model <id>] [--models <path>] [--root <dir>] [-h]\n';
const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

const CLEAN_GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
export const gitRun = (repoRoot: string, args: string[]) => {
  const r = spawnSync('git', ['-C', repoRoot, ...args], { env: CLEAN_GIT_ENV, encoding: 'utf8' });
  return { ok: r.error === undefined && r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() || r.error?.message || '' };
};
export const tryJson = <T>(p: string): T | null => {
  try {
    return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf8')) as T) : null;
  } catch {
    return null;
  }
};
export function parseCli(argv: string[], bools: string[], strs: string[]): Record<string, string | boolean | undefined> {
  const options: Record<string, { type: 'string' | 'boolean'; short?: string }> = { help: { type: 'boolean', short: 'h' } };
  for (const k of bools) options[k] = { type: 'boolean' };
  for (const k of strs) options[k] = { type: 'string' };
  return parseArgs({ args: argv, options, strict: true, allowPositionals: false }).values;
}
export function finishCli(r: CliResult): void {
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  process.exitCode = r.exitCode;
}
export function loadModelsConfig(filePath: string = DEFAULT_MODELS_PATH): ModelsConfig {
  if (!fs.existsSync(filePath)) throw new Error(`Missing models.json. Restore schemaVersion 1 for ${SUPPORTED_HARNESSES.join(', ')}.`);
  const raw = tryJson<Record<string, unknown>>(filePath);
  if (!raw) throw new Error('Malformed or unreadable models.json. Provide a readable JSON registry.');
  if (raw.schemaVersion !== 1 || !raw.harnesses || typeof raw.harnesses !== 'object' || Array.isArray(raw.harnesses))
    throw new Error('Invalid models.json. Set schemaVersion to 1 and provide a harnesses map.');
  const src = raw.harnesses as Record<string, unknown>;
  if (Object.keys(src).some((key) => !SUPPORTED_HARNESSES.some((h) => h === key)))
    throw new Error(`Unsupported harness key in models.json. Use only ${SUPPORTED_HARNESSES.join(', ')}.`);
  const harnesses = {} as ModelsConfig['harnesses'];
  for (const h of SUPPORTED_HARNESSES) {
    const e = src[h] as Record<string, unknown> | undefined;
    const [m, r] = [typeof e?.model === 'string' && MODEL_RE.test(e.model) ? e.model : '', typeof e?.rationale === 'string' ? e.rationale.trim() : ''];
    const invalid = `Invalid models.json entry for "${h}".`;
    if (!e) throw new Error(`${invalid} Restore the missing registry row.`);
    if (!m) throw new Error(`${invalid} Provide a valid model identifier.`);
    if (!r) throw new Error(`${invalid} Provide a non-empty rationale.`);
    if (h === 'codex' && e.reportsCostUsd !== false) throw new Error(`${invalid} Set reportsCostUsd to false for synthetic trials.`);
    if (typeof e.reportsCostUsd !== 'boolean') throw new Error(`${invalid} Set reportsCostUsd to a boolean.`);
    harnesses[h] = { model: m, reportsCostUsd: e.reportsCostUsd, rationale: r };
  }
  return { schemaVersion: 1, harnesses };
}
type Selection = HarnessId[] | ['codex'];
export function normalizeHarnessFilter(value?: string): Selection {
  const k = (value ?? 'all').trim().toLowerCase();
  if (k === 'all') return [...LIVE_HARNESSES];
  if (k === 'codex') return ['codex'];
  if (k === 'claude' || k === 'claude-code') return ['claude-code'];
  if (k === 'agy' || k === 'antigravity') return ['antigravity'];
  if (k === 'cursor') return ['cursor'];
  throw new Error('Invalid --harness. Use claude, claude-code, cursor, agy, antigravity, codex, or all.');
}
export const selectsCodex = (selection: Selection): selection is ['codex'] => selection[0] === 'codex';
export function validateModelOverride(override?: string): void {
  if (override !== undefined && !MODEL_RE.test(override))
    throw new Error(
      'Invalid --model. Provide a model ID of 1 to 128 characters starting with a letter or digit and using letters, digits, dot, underscore, colon or hyphen.',
    );
}
export function resolveModel(config: ModelsConfig, harness: RegisteredHarnessId, override?: string): { model: string; reportsCostUsd: boolean } {
  validateModelOverride(override);
  return { model: override ?? config.harnesses[harness].model, reportsCostUsd: config.harnesses[harness].reportsCostUsd };
}
export function parseAtTime(at: string): { hour: number; minute: number } {
  const m = /^(\d{2}):(\d{2})$/.exec(at);
  const [hour, minute] = m ? [Number.parseInt(m[1], 10), Number.parseInt(m[2], 10)] : [99, 99];
  if (hour > 23 || minute > 59) throw new Error(`Invalid --at "${at}". Use 24-hour HH:MM format (e.g. 10:17 or 06:05).`);
  return { hour, minute };
}
// npm runs package scripts through /bin/sh, and the tools it starts use core utilities, so the
// LaunchAgent PATH ends with the macOS system directories (REQ-HRN-240; incident 65ce-10: spawn sh ENOENT).
const SYSTEM_PATH_DIRS = ['/usr/bin', '/bin', '/usr/sbin', '/sbin'];
export function renderLaunchd(o: EnvPaths & { uid: number; hour: number; minute: number }) {
  const log = `${o.commonGitDir.replace(/\\/g, '/').replace(/\/+$/, '')}/viewsesh/harness-eval/scheduled.log`;
  const envPath = [...new Set([...o.pathDirs.map((d) => d.trim()).filter(Boolean), ...SYSTEM_PATH_DIRS])].join(':');
  const head = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">';
  const prog = `<array><string>${xml(o.nodePath)}</string><string>${xml(o.npmCliPath)}</string><string>run</string><string>harness:scheduled</string></array>`;
  const cal = `<dict><key>Hour</key><integer>${o.hour}</integer><key>Minute</key><integer>${o.minute}</integer></dict>`;
  const io = `<key>StandardOutPath</key><string>${xml(log)}</string><key>StandardErrorPath</key><string>${xml(log)}</string>`;
  const env = `<key>WorkingDirectory</key><string>${xml(o.repoRoot)}</string><key>EnvironmentVariables</key><dict><key>PATH</key><string>${xml(envPath)}</string></dict>`;
  const plist = `${head}\n<plist version="1.0"><dict><key>Label</key><string>${LAUNCHD_LABEL}</string><key>ProgramArguments</key>${prog}${env}<key>StartCalendarInterval</key>${cal}${io}</dict></plist>`;
  const file = `~/Library/LaunchAgents/${LAUNCHD_LABEL}.plist`;
  const [installCommand, removeCommand] = [`launchctl bootstrap gui/${o.uid} ${file}`, `launchctl bootout gui/${o.uid}/${LAUNCHD_LABEL}`];
  return { plist, installCommand, removeCommand, output: `${plist}\n\n# Install (${file}):\n# ${installCommand}\n# Remove:\n# ${removeCommand}\n` };
}
export const isHarnessArtifact = (filePath: string): boolean => {
  const p = filePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  return EXACT_ART.has(p) || /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/.test(p) || PFX_ART.some((x) => p.startsWith(x));
};
export function evaluateHarnessDue(i: { lastRun: LastRun | null; changedFiles: string[]; installedVersion: SNull; now: Date }): DueDecision {
  if (i.lastRun === null) return { due: true, reasons: ['no-prior-run'], compareBase: null };
  const reasons: DueDecision['reasons'] = [];
  if (i.changedFiles.some(isHarnessArtifact)) reasons.push('artifact-changed');
  if (i.installedVersion !== null && i.installedVersion !== i.lastRun.harnessVersion) reasons.push('version-changed');
  const lastMs = Date.parse(i.lastRun.date);
  if (!Number.isFinite(lastMs) || i.now.getTime() - lastMs >= 7 * DAY_MS) reasons.push('age-7d');
  return { due: reasons.length > 0, reasons, compareBase: reasons.includes('artifact-changed') ? i.lastRun.commit : null };
}
const pidAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
};
function discoverPathDirs(nodePath: string): string[] {
  const dirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  const hits = ['node', 'git', 'gh', 'agent', 'claude', 'agy'].map((t) => dirs.find((d) => exts.some((x) => fs.existsSync(path.join(d, t + x)))));
  return [...new Set([path.dirname(nodePath), ...hits.filter((x): x is string => Boolean(x))])];
}
function acquireLock(lockPath: string, now: Date, checkAlive: (pid: number) => boolean, logs: string[]): ReturnType<typeof setInterval> | 'held' {
  if (fs.existsSync(lockPath)) {
    const raw = tryJson<{ pid?: unknown; startedAt?: unknown; updatedAt?: unknown }>(lockPath) ?? {};
    const ts = typeof raw.updatedAt === 'string' ? raw.updatedAt : typeof raw.startedAt === 'string' ? raw.startedAt : '';
    const age = now.getTime() - Date.parse(ts);
    const live = typeof raw.pid === 'number' && Number.isInteger(raw.pid) && raw.pid > 0 && checkAlive(raw.pid) && Number.isFinite(age) && age <= DAY_MS;
    if (live) {
      logs.push(`scheduled.lock held by live PID ${raw.pid}; exiting.`);
      return 'held';
    }
    logs.push('Took over stale scheduled.lock.');
  }
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  const startedAt = now.toISOString();
  const payload = (u: string) => `${JSON.stringify({ pid: process.pid, startedAt, updatedAt: u })}\n`;
  if (fs.existsSync(lockPath)) fs.rmSync(lockPath, { force: true });
  try {
    fs.writeFileSync(lockPath, payload(startedAt), { encoding: 'utf8', flag: 'wx' });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    logs.push('scheduled.lock acquired concurrently; exiting.');
    return 'held';
  }
  const beat = () => fs.promises.writeFile(lockPath, payload(new Date().toISOString()), 'utf8').catch((e: unknown) => logs.push(String(e)));
  return setInterval(() => void beat(), 3_600_000).unref();
}
const HARNESS_BIN: Record<RegisteredHarnessId, string> = { 'claude-code': 'claude', cursor: 'agent', antigravity: 'agy', codex: 'codex' };
// The version token of `--version` output's first line ("2.1.346 (Claude Code)" -> "2.1.346"), the form the
// status writer accepts (REQ-HRN-239, 241; incident 65ce-10: raw lines made it drop claude-code and cursor runs).
const VERSION_TOKEN_RE = /\d+(?:\.\d+)+(?:-[0-9A-Za-z.]+)?(?:\+[0-9A-Za-z.]+)?/;
export const parseHarnessVersion = (raw: string): SNull => VERSION_TOKEN_RE.exec(raw.trim().split(/\r?\n/)[0] ?? '')?.[0].slice(0, 64) ?? null;
function defaultInstalledVersion(h: RegisteredHarnessId): SNull {
  if (h === 'codex') return readCodexVersion();
  const r = spawnSync(HARNESS_BIN[h], ['--version'], { encoding: 'utf8', timeout: 10_000 });
  return r.error === undefined && r.status === 0 ? parseHarnessVersion(r.stdout ?? '') : null;
}
const optN = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const sumN = (a: number | null, b: number | null): number | null => (a === null && b === null ? null : Number(((a ?? 0) + (b ?? 0)).toFixed(10)));
export function resolveNpmCliPath(nodePath = process.execPath, platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env): string {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const e = env.npm_execpath && p.isAbsolute(env.npm_execpath) && !/\.(?:cmd|bat)$/i.test(env.npm_execpath) ? env.npm_execpath : null;
  if (e) return e;
  const base = p.dirname(nodePath);
  const cands =
    platform === 'win32'
      ? [p.resolve(base, 'node_modules/npm/bin/npm-cli.js')]
      : [p.resolve(base, '../lib/node_modules/npm/bin/npm-cli.js'), p.resolve(base, '../libexec/lib/node_modules/npm/bin/npm-cli.js')];
  return (platform === process.platform ? cands.find((c) => fs.existsSync(c)) : undefined) ?? cands[0];
}
type CmdO = { nodePath?: string; npmCliPath?: string; platform?: NodeJS.Platform; env?: NodeJS.ProcessEnv };
export function buildTierCommand(cmd: 'harness:live' | 'harness:eval', s: TierRunSpec, o: CmdO = {}): { command: string; args: string[] } {
  const npm = o.npmCliPath ?? resolveNpmCliPath(o.nodePath, o.platform, o.env);
  const args = [npm, 'run', '--silent', cmd, '--', '--harness', s.harness, '--model', s.model, '--json'];
  return { command: o.nodePath ?? process.execPath, args: cmd === 'harness:eval' && s.compareBase ? [...args, '--compare', s.compareBase] : args };
}
export function parseTierMetrics(harness: HarnessId, liveOut: string, evalOut: string, rep = true): TierMetrics {
  const p = (s: string): Record<string, unknown> => {
    try {
      return s.includes('{') ? (JSON.parse(s.slice(s.indexOf('{'))) as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  };
  const [live, ev, arr] = [p(liveOut), p(evalOut), (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])];
  const [hs, sum] = [Array.isArray(live.harnesses) ? (live.harnesses as Record<string, unknown>[]) : [], (ev.summary ?? {}) as Record<string, unknown>];
  const lh = hs.find((x) => x?.harness === harness) ?? (hs.length === 1 ? hs[0] : {});
  const findings = [...(Array.isArray(live.findings) ? live.findings : []), ...(Array.isArray(ev.findings) ? ev.findings : [])] as RunArtifact['findings'];
  const [costUsdTotal, costUsdMean] = rep ? [sumN(optN(lh.costUsdTotal), optN(sum.costUsdTotal)), optN(sum.costUsdMean) ?? optN(lh.costUsdMean)] : [null, null];
  const [tt, tm] = [sumN(optN(lh.totalTokensTotal), optN(sum.totalTokensTotal)), optN(sum.totalTokensMean) ?? optN(lh.totalTokensMean)];
  const r1 = { livePassed: optN(lh.passed) ?? 0, liveFailed: optN(lh.failed) ?? 0, trials: optN(sum.trials) ?? 0, totalTokensTotal: tt, totalTokensMean: tm };
  return { ...r1, regressions: arr(sum.regressions), belowTarget: arr(sum.belowTarget), costUsdTotal, costUsdMean, findings };
}
type SyncO = { checkOverdue?: typeof checkOverdueHarnesses; syncSnapshot?: typeof syncStatusSnapshot };
export function syncDefaultStatus(client: IssuesClient, commonGitDir: string, now: Date, ops: SyncO = {}): StatusSnapshot {
  (ops.checkOverdue ?? checkOverdueHarnesses)(client, now);
  return (ops.syncSnapshot ?? syncStatusSnapshot)(client, commonGitDir, now);
}
type Pub1 = { ran: TierRunSpec[]; metricsByHarness: MM; cfg: ModelsConfig; iso: string; runId: string };
export function buildPublishArtifact(o: Pub1 & { nodeVersionMismatch: SNull; getVersion: (h: HarnessId) => string }): RunArtifact {
  const [findings, extra] = [[] as RunArtifact['findings'], o.nodeVersionMismatch ? { nodeVersionMismatch: o.nodeVersionMismatch } : {}];
  const runs = o.ran.map((s) => {
    const [ver, rep, m] = [o.getVersion(s.harness) || 'unknown', o.cfg.harnesses[s.harness].reportsCostUsd, o.metricsByHarness[s.harness]];
    const ref = { harness: s.harness, harnessVersion: ver, model: s.model, commit: s.commit, runId: o.runId, date: o.iso };
    for (const f of m?.findings ?? []) findings.push({ ...ref, ...f });
    const [costUsdTotal, costUsdMean] = rep ? [m?.costUsdTotal ?? 0, m?.costUsdMean ?? 0] : [null, null];
    const { livePassed = 0, liveFailed = 0, trials = 0, regressions = [], belowTarget = [], totalTokensTotal = 0, totalTokensMean = 0 } = m ?? {};
    return { ...ref, livePassed, liveFailed, trials, regressions, belowTarget, costUsdTotal, costUsdMean, totalTokensTotal, totalTokensMean, ...extra };
  });
  return { schemaVersion: 1, writer: 'harness-scheduled', generatedAt: o.iso, runs, findings };
}
type CodexRun = Extract<ScheduledRun, { harness: 'codex' }>;

// The report comes from a different checkout. Validate its identity, outcome
// and accounting before letting it postpone the next local trial.
function invalidCodexReport(report: LiveReport, spec: CodexRun, version: string): string | null {
  if (report?.schemaVersion !== 1 || report.dryRun !== false || report.commit !== spec.commit) return 'run or commit mismatch';
  if (report.evidence !== 'synthetic' || report.signInKind !== 'none' || report.spentUsd !== 0 || report.monthlySpentUsd !== 0)
    return 'unexpected sign-in, cost or evidence';
  if (!Array.isArray(report.findings) || report.findings.length || !Array.isArray(report.harnesses) || report.harnesses.length !== 1)
    return 'unexpected findings or harness count';
  const entry = report.harnesses[0];
  if (entry?.harness !== 'codex' || entry.evidence !== 'synthetic' || entry.model !== spec.model || entry.harnessVersion !== version)
    return 'harness, model or version mismatch';
  if (
    entry.usage !== null ||
    entry.costUsd !== null ||
    entry.reportsCostUsd !== false ||
    entry.costUsdTotal !== null ||
    entry.costUsdMean !== null ||
    entry.totalTokensTotal !== 0 ||
    entry.totalTokensMean !== 0
  )
    return 'unexpected usage or cost';
  if (entry.ok !== true || entry.failed !== 0 || !Array.isArray(entry.probes) || !entry.probes.length) return 'incomplete trial';
  const ids = new Set<string>();
  let passed = 0;
  for (const p of entry.probes) {
    if (typeof p?.id !== 'string' || !p.id.trim() || ids.has(p.id) || p.kind !== 'synthetic' || p.costUsd !== null || p.totalTokens !== 0)
      return 'invalid probe';
    ids.add(p.id);
    if (p.status === 'pass') passed++;
    else if (p.status !== 'unverified') return 'incomplete probe';
  }
  return passed > 0 && passed === entry.passed && ids.size - passed === entry.skipped ? null : 'probe totals mismatch';
}
function runScheduledCodex(wt: string, spec: CodexRun, version: SNull): TierOutcome {
  // The synthetic tier is identical in both commands. Run it once, without parsing live metrics.
  if (!version) return { ok: false, error: 'Codex version unverified. Select the evaluated CLI build and retry locally.' };
  const script = path.join(wt, 'tools', 'harness-eval', 'src', 'live.ts');
  const args = [script, '--harness', 'codex', '--model', spec.model, '--json'];
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GITHUB_ACTIONS: process.env.GITHUB_ACTIONS, HOME: wt, USERPROFILE: wt };
  const r = spawnSync(process.execPath, args, { cwd: wt, encoding: 'utf8', env });
  const reject = (reason: string) => ({
    ok: false,
    error: `Invalid Codex synthetic report (${reason}). Check the selected build and rerun npm run harness:live -- --harness codex --json locally.`,
  });
  if (r.status !== 0) return reject('runner failed');
  let report: LiveReport;
  try {
    report = JSON.parse(r.stdout);
  } catch {
    return reject('malformed JSON');
  }
  const reason = invalidCodexReport(report, spec, version);
  return reason ? reject(reason) : { ok: true, syntheticVersion: version };
}
function runDefaultTiers(repoRoot: string, spec: ScheduledRun, version: SNull, reportsCostUsd = true): TierOutcome {
  const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-eval-run-'));
  let added = false;
  try {
    const a = gitRun(repoRoot, ['worktree', 'add', '--detach', wt, spec.commit]);
    if (!a.ok) return { ok: false, error: `Failed to checkout ${spec.commit}: ${a.err}. Verify origin/main and retry.` };
    added = true;
    if (spec.harness === 'codex') return runScheduledCodex(wt, spec, version);
    const pkg = tryJson<{ scripts?: Record<string, string> }>(path.join(wt, 'package.json'));
    if (!pkg?.scripts?.['harness:live'] || !pkg?.scripts?.['harness:eval'])
      return { ok: false, error: 'origin/main lacks harness:live and harness:eval scripts. Land the live/behavioural tier PR or run with --dry-run.' };
    const [outs, errs] = [{} as Record<string, string>, [] as string[]];
    const hasJson = (s: string) => {
      try {
        return s.includes('{') && typeof JSON.parse(s.slice(s.indexOf('{'))) === 'object';
      } catch {
        return false;
      }
    };
    for (const cmd of ['harness:live', 'harness:eval'] as const) {
      const { command, args } = buildTierCommand(cmd, spec);
      const r = spawnSync(command, args, { cwd: wt, encoding: 'utf8' });
      const out = r.stdout ?? '';
      if (r.error === undefined && (r.status === 0 || (r.status === 1 && hasJson(out)))) {
        outs[cmd] = out;
        if (r.status === 1) errs.push(`${cmd} reported findings for ${spec.harness}`);
      } else {
        const metrics = Object.keys(outs).length
          ? parseTierMetrics(spec.harness, outs['harness:live'] ?? '', outs['harness:eval'] ?? '', reportsCostUsd)
          : undefined;
        return {
          ok: false,
          error: `${cmd} failed for ${spec.harness}: ${(r.stderr ?? '').trim() || r.error?.message || `exit ${r.status}`}`,
          ...(metrics ? { metrics } : {}),
        };
      }
    }
    const metrics = parseTierMetrics(spec.harness, outs['harness:live'] ?? '', outs['harness:eval'] ?? '', reportsCostUsd);
    return { ok: errs.length === 0, ...(errs.length ? { error: errs.join('; ') } : {}), metrics };
  } finally {
    if (added) gitRun(repoRoot, ['worktree', 'remove', '--force', wt]);
    fs.rmSync(wt, { recursive: true, force: true });
  }
}
const commitPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
function readCodexHistory(file: string, now: Date, logs: string[]): LastRun | null {
  if (!fs.existsSync(file)) return null;
  const record = tryJson<LastRun & CodexRun & { evidence: string }>(file);
  const invalid = (reason: string) => {
    logs.push(`Invalid codex-synthetic.json (${reason}). Rerun npm run harness:scheduled -- --include-codex to replace the local history.`);
    return null;
  };
  if (!record) return invalid('unreadable or malformed JSON');
  if (record.harness !== 'codex' || record.evidence !== 'synthetic') return invalid('expected a synthetic Codex run');
  if (typeof record.model !== 'string' || !MODEL_RE.test(record.model)) return invalid('model');
  if (typeof record.commit !== 'string' || !commitPattern.test(record.commit)) return invalid('commit');
  if (record.compareBase !== null && (typeof record.compareBase !== 'string' || !commitPattern.test(record.compareBase))) return invalid('compareBase');
  if (typeof record.harnessVersion !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(record.harnessVersion)) return invalid('harnessVersion');
  const at = typeof record.date === 'string' ? Date.parse(record.date) : Number.NaN;
  if (!Number.isFinite(at) || at > now.getTime() || new Date(at).toISOString() !== record.date.replace(/(:\d\d)Z$/, '$1.000Z')) return invalid('date');
  return record;
}
function createDefaultDeps(repoRoot: string, commonGitDir: string, now: Date, cfg: ModelsConfig, logs: string[]) {
  const [evalDir, iso] = [path.join(commonGitDir, 'viewsesh', 'harness-eval'), now.toISOString()];
  const codexFile = path.join(evalDir, 'codex-synthetic.json');
  const [statusFile, localFile] = [path.join(evalDir, 'status.json'), path.join(evalDir, 'last-local-runs.json')];
  let ghClient: ReturnType<typeof createGhClient> | null = null;
  const [client, snapH] = [() => (ghClient ??= createGhClient(repoRoot)), (h: HarnessId) => tryJson<StatusSnapshot>(statusFile)?.harnesses?.[h]];
  return {
    syncStatus: () => void syncDefaultStatus(client(), commonGitDir, now),
    getCiClaudeLastRunDate: () => (snapH('claude-code')?.writer === 'harness-status' ? (snapH('claude-code')?.lastRunDate ?? null) : null),
    getLastLocalRun: (h: RegisteredHarnessId): LastRun | null => {
      if (h === 'codex') return readCodexHistory(codexFile, now, logs);
      const hit = tryJson<Partial<Record<HarnessId, LastRun>>>(localFile)?.[h];
      const e = snapH(h);
      if (hit) return hit;
      return e?.writer === 'harness-scheduled' && e.commit && e.harnessVersion && e.lastRunDate
        ? { commit: e.commit, harnessVersion: e.harnessVersion, date: e.lastRunDate }
        : null;
    },
    getInstalledVersion: defaultInstalledVersion,
    runTiers: (spec: ScheduledRun, version: SNull) => {
      const outcome = runDefaultTiers(repoRoot, spec, version, cfg.harnesses[spec.harness].reportsCostUsd);
      if (spec.harness === 'codex' && outcome.ok && outcome.syntheticVersion) {
        const record = { ...spec, date: iso, evidence: 'synthetic', harnessVersion: outcome.syntheticVersion };
        fs.writeFileSync(codexFile, `${JSON.stringify(record)}\n`, 'utf8');
      }
      return outcome;
    },
    publishResults: (ran: TierRunSpec[], mis: SNull, metricsByHarness: MM = {}) => {
      const prev = tryJson<Partial<Record<HarnessId, LastRun>>>(localFile) ?? {};
      const runId = `local-${iso.replace(/\D/g, '').slice(0, 14)}`;
      const getVersion = (h: HarnessId) => defaultInstalledVersion(h) ?? 'unknown';
      const artifact = buildPublishArtifact({ ran, metricsByHarness, cfg, iso, runId, nodeVersionMismatch: mis, getVersion });
      for (const r of artifact.runs) prev[r.harness] = { commit: r.commit, harnessVersion: r.harnessVersion, date: iso };
      fs.mkdirSync(evalDir, { recursive: true });
      fs.writeFileSync(localFile, `${JSON.stringify(prev, null, 2)}\n`, 'utf8');
      const { rejected } = runStatusIssues(client(), artifact, now, { runOverdue: false, runReview: false });
      syncStatusSnapshot(client(), commonGitDir, now);
      return rejected.map(formatRejected);
    },
  };
}
export function runScheduled(opts: SchedOpts) {
  validateModelOverride(opts.modelOverride);
  const [cfg, d] = [loadModelsConfig(opts.modelsPath ?? DEFAULT_MODELS_PATH), opts.deps ?? {}];
  const now = (d.now ?? (() => new Date()))();
  const [logs, ran, skipped] = [[] as string[], [] as ScheduledRun[], [] as RegisteredHarnessId[]];
  const def = createDefaultDeps(opts.repoRoot, opts.commonGitDir, now, cfg, logs);
  const decisions: Partial<Record<RegisteredHarnessId, DueDecision>> = {};
  const base = { exitCode: 0, locked: false, fetchFailed: false, nodeVersionMismatch: null as SNull, decisions, ran, skipped, logs };
  const ret = (exitCode: number, locked: boolean, fetchFailed: boolean, nodeVersionMismatch: SNull) => ({
    ...base,
    exitCode,
    locked,
    fetchFailed,
    nodeVersionMismatch,
  });
  const lockPath = path.join(opts.commonGitDir, 'viewsesh', 'harness-eval', 'scheduled.lock');
  const lock = opts.dryRun ? null : acquireLock(lockPath, now, d.isPidAlive ?? pidAlive, logs);
  if (lock === 'held') return ret(0, true, false, null);
  try {
    const fg = d.fetchOrigin ? d.fetchOrigin(opts.repoRoot) : gitRun(opts.repoRoot, ['fetch', 'origin']);
    if (!fg.ok) {
      logs.push(`git fetch origin failed: ${'err' in fg ? fg.err : (fg.error ?? 'unknown error')}. Check network and retry.`);
      return ret(1, false, true, null);
    }
    const commit = d.getOriginMainCommit?.(opts.repoRoot) ?? gitRun(opts.repoRoot, ['rev-parse', 'origin/main']).out;
    const rawNode = d.getOriginNodeVersion ? d.getOriginNodeVersion(opts.repoRoot) : gitRun(opts.repoRoot, ['show', 'origin/main:.node-version']).out || null;
    const mismatch = rawNode && rawNode.replace(/^v/, '') !== process.versions.node ? rawNode.replace(/^v/, '') : null;
    if (mismatch) logs.push(`Node mismatch (${process.versions.node} vs ${mismatch}); reprint via npm run harness:scheduled -- --print-launchd.`);
    if (!opts.dryRun) (d.syncStatus ?? def.syncStatus)();
    const ci = (d.getCiClaudeLastRunDate ?? def.getCiClaudeLastRunDate)();
    const freshCi = ci !== null && Number.isFinite(Date.parse(ci)) && now.getTime() - Date.parse(ci) <= 8 * DAY_MS;
    const targets: RegisteredHarnessId[] = freshCi ? ['cursor', 'antigravity'] : ['cursor', 'antigravity', 'claude-code'];
    if (opts.includeCodex) targets.push('codex');
    const gitDiff = (r: string, a: string, b: string) =>
      gitRun(r, ['diff', '--name-only', `${a}..${b}`])
        .out.split(/\r?\n/)
        .filter(Boolean);
    const diff = d.getChangedFiles ?? gitDiff;
    let exitCode = 0;
    const metrics: MM = {};
    for (const h of targets) {
      const lastRun = (d.getLastLocalRun ?? def.getLastLocalRun)(h);
      const changedFiles = lastRun ? diff(opts.repoRoot, lastRun.commit, commit) : [];
      const installedVersion = (d.getInstalledVersion ?? def.getInstalledVersion)(h);
      if (h === 'codex' && !installedVersion) {
        logs.push('Codex version unverified. Select the evaluated binary on PATH and rerun npm run harness:scheduled -- --include-codex.');
        decisions.codex = { due: true, reasons: ['version-unverified'], compareBase: null };
        if (!opts.dryRun) exitCode = 1;
        continue;
      }
      if (installedVersion === null)
        logs.push(`Installed version of ${h} unreadable from '${HARNESS_BIN[h]} --version'; check the binary on PATH and rerun npm run harness:scheduled.`);
      const dec = evaluateHarnessDue({ lastRun, changedFiles, installedVersion, now });
      decisions[h] = dec;
      if (!dec.due) skipped.push(h);
      else if (!opts.dryRun) {
        const spec: ScheduledRun = { harness: h, model: resolveModel(cfg, h, opts.modelOverride).model, commit, compareBase: dec.compareBase };
        const res = (d.runTiers ?? def.runTiers)(spec, installedVersion);
        ran.push(spec);
        if (h !== 'codex' && res.metrics) metrics[h] = res.metrics;
        if (!res.ok) {
          exitCode = 1;
          logs.push(`Tier run failed for ${h}: ${res.error ?? 'non-zero exit'}`);
        }
      }
    }
    const liveRuns = ran.filter((spec) => spec.harness !== 'codex');
    if (!opts.dryRun && liveRuns.length > 0 && (exitCode === 0 || Object.keys(metrics).length > 0)) {
      const notes = (d.publishResults ?? def.publishResults)(liveRuns, mismatch, metrics);
      const rejectedLines = Array.isArray(notes) ? notes.filter((n): n is string => typeof n === 'string') : [];
      logs.push(...rejectedLines);
      // Rejected results end the run as a failed check, so `launchctl list` shows it (D40ff-008).
      if (rejectedLines.length > 0) exitCode = 1;
    }
    return ret(exitCode, false, false, mismatch);
  } finally {
    if (lock !== null) clearInterval(lock);
    if (lock !== null && fs.existsSync(lockPath)) fs.rmSync(lockPath, { force: true });
  }
}
export function runScheduledCli(argv: string[], env: Partial<EnvPaths> & { uid?: number; deps?: ScheduledDeps } = {}): CliResult {
  try {
    const v = parseCli(argv, ['print-launchd', 'dry-run', 'include-codex'], ['at', 'model', 'models', 'root']);
    if (v.help === true) return { exitCode: 0, stdout: USAGE, stderr: '' };
    const s = (k: string) => (typeof v[k] === 'string' ? v[k] : undefined);
    const repoRoot = path.resolve(s('root') ?? env.repoRoot ?? path.resolve(import.meta.dirname, '..', '..', '..'));
    const commonGitDir = env.commonGitDir ?? (gitRun(repoRoot, ['rev-parse', '--path-format=absolute', '--git-common-dir']).out || path.join(repoRoot, '.git'));
    if (v['print-launchd'] === true) {
      const [{ hour, minute }, nodePath] = [parseAtTime(s('at') ?? '10:17'), env.nodePath ?? process.execPath];
      const npmCliPath = env.npmCliPath ?? resolveNpmCliPath(nodePath);
      const [uid, pathDirs] = [env.uid ?? (typeof process.getuid === 'function' ? process.getuid() : 501), env.pathDirs ?? discoverPathDirs(nodePath)];
      return { exitCode: 0, stdout: renderLaunchd({ repoRoot, commonGitDir, nodePath, npmCliPath, pathDirs, uid, hour, minute }).output, stderr: '' };
    }
    const includeCodex = v['include-codex'] === true;
    const r = runScheduled({
      repoRoot,
      commonGitDir,
      modelsPath: s('models'),
      modelOverride: s('model'),
      includeCodex,
      dryRun: v['dry-run'] === true,
      deps: env.deps,
    });
    const stdout = `${JSON.stringify({ ran: r.ran, skipped: r.skipped, locked: r.locked, decisions: r.decisions })}\n`;
    return { exitCode: r.exitCode, stdout, stderr: r.logs.length ? `${r.logs.join('\n')}\n` : '' };
  } catch (e) {
    return { exitCode: 2, stdout: '', stderr: `harness:scheduled: ${(e as Error).message}\n${USAGE}` };
  }
}
if (import.meta.main) finishCli(runScheduledCli(process.argv.slice(2)));
