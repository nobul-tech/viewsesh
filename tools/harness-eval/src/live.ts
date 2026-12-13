// Live-loading harness evaluation runner (RFC-0014 REQ-HRN-207, 209-216, 219, 225, 226, 231, 232, 235, 237, 245, 246).
import type { CliResult, HarnessId } from './scheduled.ts';

export type SignInKind = 'subscription' | 'oidc-federation';
export type LiveProbeKind = 'area-rule' | 'dir-guide' | 'line-probe' | 'subagent-context' | 'deny-example' | 'agy-rules' | 'profile' | 'open-probe';
export type LiveProbeStatus = 'pass' | 'fail' | 'skipped' | 'loaded' | 'not loaded' | 'error';
export type LiveProbeResult = {
  id: string;
  kind: LiveProbeKind;
  status: LiveProbeStatus;
  informational?: boolean;
  expected?: string;
  detail?: string;
  costUsd: number | null;
  totalTokens: number;
};
export type LiveFinding = {
  kind: string;
  harness: HarnessId;
  harnessVersion: string;
  model: string;
  commit: string;
  runId: string;
  subjectId?: string;
  message: string;
  action: string;
};
export type LiveHarnessReport = {
  harness: HarnessId;
  harnessVersion: string;
  model: string;
  reportsCostUsd: boolean;
  passed: number;
  failed: number;
  skipped: number;
  costUsdTotal: number | null;
  costUsdMean: number | null;
  totalTokensTotal: number;
  totalTokensMean: number;
  probes: LiveProbeResult[];
  error?: string;
};
export type LiveReport = {
  schemaVersion: 1;
  generatedAt: string;
  commit: string;
  dryRun: boolean;
  signInKind: SignInKind;
  budgetUsd: number | null;
  monthlyBudgetUsd: number | null;
  spentUsd: number;
  monthlySpentUsd: number;
  harnesses: LiveHarnessReport[];
  findings: LiveFinding[];
};
export type LiveInvocation = { harness: HarnessId; command: string; args: string[]; env: Record<string, string>; cwd: string; settingsJson?: string };
export type LiveRunnerResult = {
  exitCode: number;
  stdout: string;
  stderr?: string;
  instructionsLoaded?: string[];
  subagentHookLogged?: boolean;
  deniedActions?: string[];
  costUsd?: number | null;
  totalTokens?: number;
};
export type LiveRunner = (invocation: LiveInvocation) => LiveRunnerResult | Promise<LiveRunnerResult>;
export type AuthGuardOptions = {
  env?: Record<string, string | undefined>;
  ci?: boolean;
  bare?: boolean;
  homeDir?: string;
  repoRoot?: string;
  claudeSettingsPath?: string;
  claudeConfigPath?: string;
  agySettingsPath?: string;
  agyConfigPath?: string;
  passedAgySettings?: Record<string, unknown>;
};
export type AuthGuardResult = { ok: boolean; signInKind: SignInKind; cause?: string; remediation?: string };
export type BuildInvocationOptions = {
  harness: HarnessId;
  model: string;
  prompt: string;
  cwd: string;
  allowList: string[];
  env?: Record<string, string | undefined>;
  identityTokenFile?: string;
  agentName?: string;
};
export type LiveDeps = {
  now?: () => Date;
  env?: Record<string, string | undefined>;
  ci?: boolean;
  homeDir?: string;
  claudeSettingsPath?: string;
  claudeConfigPath?: string;
  agySettingsPath?: string;
  agyConfigPath?: string;
  getInstalledVersion?: (harness: HarnessId) => string | null;
  runner?: LiveRunner;
  fetchOidcToken?: (audience: string) => string | Promise<string>;
  oidcRefreshMs?: number;
};
export type RunLiveOptions = {
  repoRoot: string;
  commonGitDir: string;
  commit?: string;
  harness?: string;
  modelOverride?: string;
  modelsPath?: string;
  budgetUsd?: number | null;
  monthlyBudgetUsd?: number | null;
  dryRun?: boolean;
  deps?: LiveDeps;
};
export type LiveRunOutcome = { exitCode: number; report: LiveReport; stderr: string };
export type LiveCliEnv = { repoRoot?: string; commonGitDir?: string; deps?: LiveDeps };

export function normalizeHarnessFilter(_value?: string): HarnessId[] {
  return [];
}
export function checkAuthGuard(_harness: HarnessId, _opts: AuthGuardOptions = {}): AuthGuardResult {
  return { ok: true, signInKind: 'subscription' };
}
export function buildHarnessInvocation(opts: BuildInvocationOptions): LiveInvocation {
  return { harness: opts.harness, command: '', args: [], env: {}, cwd: '' };
}
export async function runLive(_opts: RunLiveOptions): Promise<LiveRunOutcome> {
  return {
    exitCode: -1,
    report: {
      schemaVersion: 1,
      generatedAt: '',
      commit: '',
      dryRun: false,
      signInKind: 'subscription',
      budgetUsd: null,
      monthlyBudgetUsd: null,
      spentUsd: 0,
      monthlySpentUsd: 0,
      harnesses: [],
      findings: [],
    },
    stderr: '',
  };
}
export async function runLiveCli(_argv: string[], _env: LiveCliEnv = {}): Promise<CliResult> {
  return { exitCode: -1, stdout: '{}', stderr: '' };
}
