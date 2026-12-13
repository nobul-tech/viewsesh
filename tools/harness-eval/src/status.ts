// Harness evaluation status, outcome issues, overdue & review checks (RFC-0014 REQ-HRN-208, 238, 241-244, 249).

import type { HarnessId } from './scheduled.ts';

export const STATUS_ISSUE_TITLE = 'Harness evaluation status';
export const HARNESS_EVAL_LABEL = 'harness-eval';

export type OutcomeKind =
  | 'probe-failed'
  | 'line-probe-2x'
  | 'regression'
  | 'worse-than-base'
  | 'rule-shows-nothing'
  | 'below-target'
  | 'model-judged-failing'
  | 'cost-spike'
  | 'open-probe-changed'
  | 'auth-or-runner-error';

export type ArtifactFinding = {
  kind: OutcomeKind;
  harness: HarnessId;
  harnessVersion: string;
  model: string;
  commit: string;
  runId: string;
  subjectId?: string;
  measured?: number;
  target?: number;
  baseRate?: number;
};
export type HarnessRunSummary = {
  harness: HarnessId;
  harnessVersion: string;
  model: string;
  date: string;
  commit: string;
  runId: string;
  livePassed: number;
  liveFailed: number;
  trials: number;
  regressions: string[];
  belowTarget: string[];
  costUsdTotal: number | null;
  costUsdMean: number | null;
  totalTokensTotal: number | null;
  totalTokensMean: number | null;
  nodeVersionMismatch?: string;
};
export type RunArtifact = { schemaVersion: 1; writer: string; generatedAt: string; runs: HarnessRunSummary[]; findings: ArtifactFinding[] };
export type GitHubIssue = { number: number; title: string; body: string; state: 'open' | 'closed'; labels: string[]; createdAt: string };
export type GitHubComment = { id: number; body: string; updatedAt: string };
export type IssuesClient = {
  listIssues: (state: 'open' | 'all') => GitHubIssue[];
  listComments: (issueNumber: number) => GitHubComment[];
  createIssue: (title: string, body: string, labels: string[]) => GitHubIssue;
  createComment: (issueNumber: number, body: string) => GitHubComment;
  updateComment: (commentId: number, body: string) => GitHubComment;
};
export type StatusHarnessEntry = {
  harness: HarnessId;
  lastRunDate: string | null;
  commit: string | null;
  harnessVersion: string | null;
  model: string | null;
  writer: string | null;
};
export type StatusIssueEntry = { number: number; title: string; outcome: string; owner: string; dueDate: string | null };
export type StatusSnapshot = { schemaVersion: 1; updatedAt: string; harnesses: Record<HarnessId, StatusHarnessEntry>; openIssues: StatusIssueEntry[] };
export type StatusIssuesResult = {
  statusIssueNumber: number;
  opened: GitHubIssue[];
  commented: number[];
  overdueOpened: GitHubIssue[];
  reviewAction: 'opened' | 'commented' | 'skipped';
};
export type ReviewResult = { action: 'opened' | 'commented' | 'skipped'; issueNumber: number | null };

export const parseRunArtifact = (_raw: unknown): RunArtifact => ({ schemaVersion: 1, writer: '', generatedAt: '', runs: [], findings: [] });
export const upsertStatusComment = (_client: IssuesClient, _artifact: RunArtifact): { statusIssueNumber: number; commentId: number } => ({
  statusIssueNumber: 0,
  commentId: 0,
});
export const checkOverdueHarnesses = (_client: IssuesClient, _now: Date): { opened: GitHubIssue[]; commented: number[]; skipped: HarnessId[] } => ({
  opened: [],
  commented: [],
  skipped: [],
});
export const ensureHarnessReviewIssue = (_client: IssuesClient, _now: Date, _opts?: { modelsChanged?: boolean; releaseTag?: string }): ReviewResult => ({
  action: 'skipped',
  issueNumber: null,
});
export const runStatusIssues = (
  _client: IssuesClient,
  _rawArtifact: unknown | null,
  _now: Date,
  _opts?: { modelsChanged?: boolean; runOverdue?: boolean; runReview?: boolean },
): StatusIssuesResult => ({ statusIssueNumber: 0, opened: [], commented: [], overdueOpened: [], reviewAction: 'skipped' });
export const syncStatusSnapshot = (_client: IssuesClient, _commonGitDir: string, _now: Date): StatusSnapshot => {
  const e = (h: HarnessId): StatusHarnessEntry => ({ harness: h, lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null });
  return {
    schemaVersion: 1,
    updatedAt: '',
    harnesses: { 'claude-code': e('claude-code'), cursor: e('cursor'), antigravity: e('antigravity') },
    openIssues: [],
  };
};
export const formatOfflineStatusReport = (_statusPath: string, _now: Date = new Date()): string => '';
export const runStatusCli = (
  _argv: string[],
  _client?: IssuesClient,
  _opts?: { commonGitDir?: string; now?: Date },
): { exitCode: number; stdout: string; stderr: string } => ({ exitCode: 1, stdout: '', stderr: '' });

if (import.meta.main) {
  const r = runStatusCli(process.argv.slice(2));
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  process.exitCode = r.exitCode;
}
