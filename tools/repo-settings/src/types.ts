// Shared types for GitHub repository settings, rulesets and protected environment sync and drift checks (RFC-0008 REQ-BLD-056..058, 116).

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type ApiResponse = { status: number; body: unknown };
export type GitHubApiClient = { request(method: HttpMethod, apiPath: string, body?: unknown): ApiResponse };
export type Finding = { req: string; item: string; message: string; action: string };
export type RulesetRule = { type: string; parameters?: Record<string, unknown> };
export type BypassActor = { actor_id: number; actor_type: string; bypass_mode: string };

export type RulesetConfig = {
  name: string;
  target: 'branch' | 'tag';
  enforcement: string;
  conditions: { ref_name: { include: string[]; exclude: string[] } };
  bypass_actors: BypassActor[];
  rules: RulesetRule[];
};

export type LabelConfig = { name: string; color: string; description: string };
export type EnvironmentReviewerConfig = { type: 'User' | 'Team'; login: string };
export type EnvironmentConfig = { name: string; required_reviewers: EnvironmentReviewerConfig[]; prevent_self_review: boolean };

export type RepoSettingsConfig = {
  repository: {
    allow_squash_merge: boolean;
    allow_merge_commit: boolean;
    allow_rebase_merge: boolean;
    squash_merge_commit_title: string;
    squash_merge_commit_message: string;
    delete_branch_on_merge: boolean;
    has_wiki: boolean;
    has_discussions: boolean;
    security_and_analysis: {
      secret_scanning: { status: string };
      secret_scanning_push_protection: { status: string };
      dependabot_security_updates: { status: string };
    };
  };
  security: { vulnerability_alerts: boolean; private_vulnerability_reporting: boolean; immutable_releases: boolean };
  actions: { default_workflow_permissions: string; can_approve_pull_request_reviews: boolean; fork_pr_contributor_approval_policy: string };
  labels: LabelConfig[];
  environments: EnvironmentConfig[];
};

export type ValidationResult = { ok: boolean; findings: Finding[]; rulesets: RulesetConfig[]; settings: RepoSettingsConfig | null };
export type SyncAction = { method: HttpMethod; apiPath: string; description: string; body?: unknown };
export type RepoSettingsResult = { ok: boolean; exitCode: 0 | 1 | 2 | 3; findings: Finding[]; actions: SyncAction[]; stdout: string; stderr: string };
export type RunOptions = { root: string; repo: string; client: GitHubApiClient; check?: boolean; dryRun?: boolean };
export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };
export type CliDeps = { client?: GitHubApiClient; resolveRepo?: (root: string) => string; io?: CliIo };
