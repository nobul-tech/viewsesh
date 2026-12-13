// Harness evaluation scheduler and launchd generator (RFC-0014 REQ-HRN-232, 239, 240).

import path from 'node:path';

export const SUPPORTED_HARNESSES = ['claude-code', 'cursor', 'antigravity'] as const;
export type HarnessId = (typeof SUPPORTED_HARNESSES)[number];
export const LAUNCHD_LABEL = 'tech.nobul.viewsesh.harness-scheduled';
export const DEFAULT_MODELS_PATH = path.resolve(import.meta.dirname, '..', 'models.json');

export type HarnessModelConfig = { model: string; reportsCostUsd: boolean; rationale: string };
export type ModelsConfig = { schemaVersion: 1; harnesses: Record<HarnessId, HarnessModelConfig> };
export type LastRunRecord = { commit: string; harnessVersion: string; date: string };
export type DueReason = 'no-prior-run' | 'artifact-changed' | 'version-changed' | 'age-7d';
export type DueDecision = { due: boolean; reasons: DueReason[]; compareBase: string | null };
export type DueInput = { lastRun: LastRunRecord | null; changedFiles: string[]; installedVersion: string | null; now: Date };
export type LaunchdOptions = {
  repoRoot: string;
  commonGitDir: string;
  nodePath: string;
  npmCliPath: string;
  pathDirs: string[];
  uid: number;
  hour: number;
  minute: number;
};
export type LaunchdOutput = { plist: string; installCommand: string; removeCommand: string; output: string };
export type TierRunSpec = { harness: HarnessId; model: string; commit: string; compareBase: string | null };
export type ScheduledDeps = {
  now?: () => Date;
  isPidAlive?: (pid: number) => boolean;
  fetchOrigin?: (repoRoot: string) => { ok: boolean; error?: string };
  getOriginMainCommit?: (repoRoot: string) => string;
  getOriginNodeVersion?: (repoRoot: string) => string | null;
  getCiClaudeLastRunDate?: () => string | null;
  getLastLocalRun?: (harness: HarnessId) => LastRunRecord | null;
  getChangedFiles?: (repoRoot: string, fromCommit: string, toCommit: string) => string[];
  getInstalledVersion?: (harness: HarnessId) => string | null;
  syncStatus?: () => void;
  runTiers?: (spec: TierRunSpec) => { ok: boolean; error?: string };
  publishResults?: (ran: TierRunSpec[], nodeVersionMismatch: string | null) => void;
};
export type ScheduledOptions = { repoRoot: string; commonGitDir: string; modelsPath?: string; modelOverride?: string; dryRun?: boolean; deps?: ScheduledDeps };
export type ScheduledResult = {
  exitCode: number;
  locked: boolean;
  fetchFailed: boolean;
  nodeVersionMismatch: string | null;
  decisions: Partial<Record<HarnessId, DueDecision>>;
  ran: TierRunSpec[];
  skipped: HarnessId[];
  logs: string[];
};
export type CliResult = { exitCode: number; stdout: string; stderr: string };
export type CliEnv = {
  repoRoot?: string;
  commonGitDir?: string;
  nodePath?: string;
  npmCliPath?: string;
  pathDirs?: string[];
  uid?: number;
  deps?: ScheduledDeps;
};

const EMPTY_MODEL: HarnessModelConfig = { model: '', reportsCostUsd: false, rationale: '' };
export const loadModelsConfig = (_filePath: string = DEFAULT_MODELS_PATH): ModelsConfig => ({
  schemaVersion: 0 as 1,
  harnesses: { 'claude-code': EMPTY_MODEL, cursor: EMPTY_MODEL, antigravity: EMPTY_MODEL },
});
export const resolveModel = (_config: ModelsConfig, _harness: HarnessId, _override?: string): { model: string; reportsCostUsd: boolean } => ({
  model: '',
  reportsCostUsd: false,
});
export const parseAtTime = (_at: string): { hour: number; minute: number } => ({ hour: -1, minute: -1 });
export const renderLaunchd = (_opts: LaunchdOptions): LaunchdOutput => ({ plist: '', installCommand: '', removeCommand: '', output: '' });
export const isHarnessArtifact = (_filePath: string): boolean => false;
export const evaluateHarnessDue = (_input: DueInput): DueDecision => ({ due: false, reasons: [], compareBase: null });
export const runScheduled = (_opts: ScheduledOptions): ScheduledResult => ({
  exitCode: 0,
  locked: false,
  fetchFailed: false,
  nodeVersionMismatch: null,
  decisions: {},
  ran: [],
  skipped: [],
  logs: [],
});
export const runScheduledCli = (_argv: string[], _env: CliEnv = {}): CliResult => ({ exitCode: 1, stdout: '', stderr: '' });

if (import.meta.main) {
  const r = runScheduledCli(process.argv.slice(2));
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  process.exitCode = r.exitCode;
}
