// Harness evaluation scheduler and launchd generator (RFC-0014 REQ-HRN-232, 239, 240).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

export const SUPPORTED_HARNESSES = ['claude-code', 'cursor', 'antigravity'] as const;
export type HarnessId = (typeof SUPPORTED_HARNESSES)[number];
export const LAUNCHD_LABEL = 'tech.nobul.viewsesh.harness-scheduled';
export const DEFAULT_MODELS_PATH = path.resolve(import.meta.dirname, '..', 'models.json');
export const DAY_MS = 86_400_000;

type SNull = string | null;
type LastRun = { commit: string; harnessVersion: string; date: string };
type EnvPaths = { repoRoot: string; commonGitDir: string; nodePath: string; npmCliPath: string; pathDirs: string[] };
export type ModelsConfig = { schemaVersion: 1; harnesses: Record<HarnessId, { model: string; reportsCostUsd: boolean; rationale: string }> };
export type DueDecision = { due: boolean; reasons: Array<'no-prior-run' | 'artifact-changed' | 'version-changed' | 'age-7d'>; compareBase: SNull };
export type TierRunSpec = { harness: HarnessId; model: string; commit: string; compareBase: SNull };
export type CliResult = { exitCode: number; stdout: string; stderr: string };
type Ok = { ok: boolean; error?: string };
type HF<T> = (h: HarnessId) => T;
type D1 = { now?: () => Date; isPidAlive?: (p: number) => boolean; fetchOrigin?: (r: string) => Ok; syncStatus?: () => void };
type D2 = { getOriginMainCommit?: (r: string) => string; getOriginNodeVersion?: (r: string) => SNull; getCiClaudeLastRunDate?: () => SNull };
type D3 = { getLastLocalRun?: HF<LastRun | null>; getChangedFiles?: (r: string, a: string, b: string) => string[]; getInstalledVersion?: HF<SNull> };
type D4 = { runTiers?: (s: TierRunSpec) => Ok; publishResults?: (ran: TierRunSpec[], nodeVersionMismatch: SNull) => void };
export type ScheduledDeps = D1 & D2 & D3 & D4;
type SchedOpts = { repoRoot: string; commonGitDir: string; modelsPath?: string; modelOverride?: string; dryRun?: boolean; deps?: ScheduledDeps };

const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const EXACT_ART = new Set('docs/design-principles.md REVIEW.md .cursorignore docs/engineering/context-profiles.md'.split(' '));
for (const p of 'docs/engineering/rfc-summary.md docs/engineering/agentic-development.md .github/workflows/harness-eval.yml'.split(' ')) EXACT_ART.add(p);
const PFX_ART = 'agents/ .claude/ .cursor/ .agents/ tools/agent-hooks/ tools/agent-sync/ tools/agent-gates/ tools/md-lint/ tools/harness-eval/'.split(' ');
const USAGE = 'Usage: harness:scheduled [--print-launchd [--at HH:MM]] [--dry-run] [--model <id>] [--models <path>] [--root <dir>] [-h]\n';
const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export const gitRun = (repoRoot: string, args: string[]) => {
  const r = spawnSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8' });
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
  if (!fs.existsSync(filePath)) throw new Error(`Missing models.json at ${filePath}. Define schemaVersion 1 for claude-code, cursor, and antigravity.`);
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  if (!raw || typeof raw !== 'object' || raw.schemaVersion !== 1 || !raw.harnesses || typeof raw.harnesses !== 'object')
    throw new Error(`Invalid models.json at ${filePath}: expected schemaVersion 1 and harnesses map.`);
  const src = raw.harnesses as Record<string, unknown>;
  const harnesses = {} as ModelsConfig['harnesses'];
  for (const h of SUPPORTED_HARNESSES) {
    const e = src[h] as Record<string, unknown> | undefined;
    const [m, r] = [typeof e?.model === 'string' && MODEL_RE.test(e.model) ? e.model : '', typeof e?.rationale === 'string' ? e.rationale.trim() : ''];
    if (!m || !r || typeof e?.reportsCostUsd !== 'boolean') throw new Error(`Invalid models.json at ${filePath}: invalid entry for "${h}".`);
    harnesses[h] = { model: m, reportsCostUsd: e.reportsCostUsd, rationale: r };
  }
  return { schemaVersion: 1, harnesses };
}
export function resolveModel(config: ModelsConfig, harness: HarnessId, override?: string): { model: string; reportsCostUsd: boolean } {
  if (override !== undefined && !MODEL_RE.test(override)) throw new Error(`Invalid --model "${override}". Provide a valid model identifier.`);
  return { model: override ?? config.harnesses[harness].model, reportsCostUsd: config.harnesses[harness].reportsCostUsd };
}
export function parseAtTime(at: string): { hour: number; minute: number } {
  const m = /^(\d{2}):(\d{2})$/.exec(at);
  const [hour, minute] = m ? [Number.parseInt(m[1], 10), Number.parseInt(m[2], 10)] : [99, 99];
  if (hour > 23 || minute > 59) throw new Error(`Invalid --at "${at}". Use 24-hour HH:MM format (e.g. 10:17 or 06:05).`);
  return { hour, minute };
}
export function renderLaunchd(o: EnvPaths & { uid: number; hour: number; minute: number }) {
  const log = `${o.commonGitDir.replace(/\\/g, '/').replace(/\/+$/, '')}/viewsesh/harness-eval/scheduled.log`;
  const envPath = [...new Set(o.pathDirs.map((d) => d.trim()).filter(Boolean))].join(':');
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
  fs.writeFileSync(lockPath, payload(startedAt), 'utf8');
  const beat = () => fs.promises.writeFile(lockPath, payload(new Date().toISOString()), 'utf8').catch((e: unknown) => logs.push(String(e)));
  return setInterval(() => void beat(), 3_600_000).unref();
}
export function runScheduled(opts: SchedOpts) {
  const [cfg, d] = [loadModelsConfig(opts.modelsPath ?? DEFAULT_MODELS_PATH), opts.deps ?? {}];
  const now = (d.now ?? (() => new Date()))();
  const [logs, ran, skipped]: [string[], TierRunSpec[], HarnessId[]] = [[], [], []];
  const decisions: Partial<Record<HarnessId, DueDecision>> = {};
  const ret = (exitCode: number, locked: boolean, fetchFailed: boolean, nodeVersionMismatch: SNull) => {
    return { exitCode, locked, fetchFailed, nodeVersionMismatch, decisions, ran, skipped, logs };
  };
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
    if (!opts.dryRun) d.syncStatus?.();
    const ci = d.getCiClaudeLastRunDate?.() ?? null;
    const freshCi = ci !== null && Number.isFinite(Date.parse(ci)) && now.getTime() - Date.parse(ci) <= 8 * DAY_MS;
    const targets: HarnessId[] = freshCi ? ['cursor', 'antigravity'] : ['cursor', 'antigravity', 'claude-code'];
    const splitLines = (s: string) => s.split(/\r?\n/).filter(Boolean);
    const diff = d.getChangedFiles ?? ((r, a, b) => splitLines(gitRun(r, ['diff', '--name-only', `${a}..${b}`]).out));
    let exitCode = 0;
    for (const h of targets) {
      const lastRun = d.getLastLocalRun?.(h) ?? null;
      const [changedFiles, installedVersion] = [lastRun ? diff(opts.repoRoot, lastRun.commit, commit) : [], d.getInstalledVersion?.(h) ?? null];
      const dec = evaluateHarnessDue({ lastRun, changedFiles, installedVersion, now });
      decisions[h] = dec;
      if (!dec.due) skipped.push(h);
      else if (!opts.dryRun) {
        const spec: TierRunSpec = { harness: h, model: resolveModel(cfg, h, opts.modelOverride).model, commit, compareBase: dec.compareBase };
        const res = d.runTiers ? d.runTiers(spec) : { ok: true };
        ran.push(spec);
        if (!res.ok) {
          exitCode = 1;
          logs.push(`Tier run failed for ${h}: ${res.error ?? 'non-zero exit'}`);
        }
      }
    }
    if (!opts.dryRun && ran.length > 0) d.publishResults?.(ran, mismatch);
    return ret(exitCode, false, false, mismatch);
  } finally {
    if (lock !== null) clearInterval(lock);
    if (lock !== null && fs.existsSync(lockPath)) fs.rmSync(lockPath, { force: true });
  }
}
export function runScheduledCli(argv: string[], env: Partial<EnvPaths> & { uid?: number; deps?: ScheduledDeps } = {}): CliResult {
  try {
    const v = parseCli(argv, ['print-launchd', 'dry-run'], ['at', 'model', 'models', 'root']);
    if (v.help === true) return { exitCode: 0, stdout: USAGE, stderr: '' };
    const s = (k: string) => (typeof v[k] === 'string' ? v[k] : undefined);
    const repoRoot = path.resolve(s('root') ?? env.repoRoot ?? path.resolve(import.meta.dirname, '..', '..', '..'));
    const commonGitDir = env.commonGitDir ?? (gitRun(repoRoot, ['rev-parse', '--path-format=absolute', '--git-common-dir']).out || path.join(repoRoot, '.git'));
    if (v['print-launchd'] === true) {
      const [{ hour, minute }, nodePath] = [parseAtTime(s('at') ?? '10:17'), env.nodePath ?? process.execPath];
      const npmRel = process.platform === 'win32' ? 'node_modules/npm/bin/npm-cli.js' : '../lib/node_modules/npm/bin/npm-cli.js';
      const envNpm = process.env.npm_execpath;
      const npmCliPath = env.npmCliPath ?? (envNpm && path.isAbsolute(envNpm) ? envNpm : path.resolve(path.dirname(nodePath), npmRel));
      const uid = env.uid ?? (typeof process.getuid === 'function' ? process.getuid() : 501);
      const pathDirs = env.pathDirs ?? discoverPathDirs(nodePath);
      return { exitCode: 0, stdout: renderLaunchd({ repoRoot, commonGitDir, nodePath, npmCliPath, pathDirs, uid, hour, minute }).output, stderr: '' };
    }
    const r = runScheduled({ repoRoot, commonGitDir, modelsPath: s('models'), modelOverride: s('model'), dryRun: v['dry-run'] === true, deps: env.deps });
    const out = `${JSON.stringify({ ran: r.ran, skipped: r.skipped, locked: r.locked, decisions: r.decisions })}\n`;
    return { exitCode: r.exitCode, stdout: out, stderr: r.logs.length ? `${r.logs.join('\n')}\n` : '' };
  } catch (e) {
    return { exitCode: 2, stdout: '', stderr: `harness:scheduled: ${(e as Error).message}\n${USAGE}` };
  }
}
if (import.meta.main) finishCli(runScheduledCli(process.argv.slice(2)));
