// Observe-mode gate validation and review CLI (RFC-0005 REQ-HRN-262 to 264; D40ff-008, D7141-029).
// Phase A typed stub for red-first TDD verification.

export type GateName = 'test-first' | 'mutation';
export type GateMode = 'observe' | 'enforce';
export type GateTrigger = 'feature-prs' | 'nightly-runs';
export type GateDecisionConfig = { since: string; trigger: GateTrigger; threshold: number };
export type ParsedGateModes = { modes: Record<GateName, GateMode>; decisions: Partial<Record<GateName, GateDecisionConfig>> };
export type ValidationResult = { ok: boolean; errors: string[]; parsed?: ParsedGateModes };
export type CountedEvent = { id: string; label: string; date?: string };
export type LocalLogSummary = { total: number; allow: number; bypass: number; deny: number };
export type GitExecResult = { status: number; stdout: string; stderr: string };

export type GateEvaluation = {
  gate: GateName;
  mode: GateMode;
  since: string;
  trigger: GateTrigger;
  count: number;
  threshold: number;
  due: boolean;
  items: CountedEvent[];
  localLog?: LocalLogSummary;
  issueAction?: 'opened' | 'commented' | 'none';
  issueNumber?: number;
};

export type WorkflowRunRecord = {
  id: number | string;
  name?: string;
  status?: string;
  conclusion?: string | null;
  head_branch?: string;
  head_sha?: string;
  created_at?: string;
  updated_at?: string;
};

export type GitHubIssue = { number: number; title: string; state?: string; createdAt?: string };

export type ReviewDeps = {
  now?: () => Date;
  execGit?: (root: string, args: string[]) => GitExecResult;
  listMutationRuns?: (root: string, sinceDateIso: string | null) => WorkflowRunRecord[];
  listOpenIssues?: (root: string, title: string) => GitHubIssue[];
  createIssue?: (root: string, title: string, body: string) => number;
  commentIssue?: (root: string, issueNumber: number, body: string) => void;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

export function validateGateModes(_root: string, _rawConfig: unknown, _opts?: { execGit?: ReviewDeps['execGit']; mainRef?: string }): ValidationResult {
  return { ok: false, errors: [] };
}

export function summarizeTestFirstLog(_root: string, _opts?: { execGit?: ReviewDeps['execGit'] }): LocalLogSummary {
  return { total: -1, allow: -1, bypass: -1, deny: -1 };
}

export function formatIssueBody(_evaluation: GateEvaluation, _openedDate: Date): string {
  return '';
}

export function reviewGates(
  _opts: { root: string; issues?: boolean; mainRef?: string },
  _deps?: ReviewDeps,
): { ok: boolean; errors: string[]; evaluations: GateEvaluation[] } {
  return { ok: false, errors: [], evaluations: [] };
}

export function main(_argv: string[], _deps?: ReviewDeps): number {
  return 99;
}
