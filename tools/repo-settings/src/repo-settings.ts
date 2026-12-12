// GitHub repository settings, rulesets and protected environment sync and drift check (RFC-0008 REQ-BLD-056..058, 116).
// Minimal RED-phase typed stub; implementation arrives in the follow-up GREEN commit (REQ-BLD-043).

import type { ApiResponse, CliDeps, Finding, RepoSettingsResult, RunOptions, ValidationResult } from './types.ts';

export type {
  ApiResponse,
  BypassActor,
  CliDeps,
  CliIo,
  EnvironmentConfig,
  EnvironmentReviewerConfig,
  Finding,
  GitHubApiClient,
  HttpMethod,
  LabelConfig,
  RepoSettingsConfig,
  RepoSettingsResult,
  RulesetConfig,
  RulesetRule,
  RunOptions,
  SyncAction,
  ValidationResult,
} from './types.ts';

export function validateCommittedConfig(_root: string): ValidationResult {
  return { ok: false, findings: [], rulesets: [], settings: null };
}

export function checkHarnessReleaseDenies(_root: string): Finding[] {
  return [{ req: 'STUB', item: '__stub__', message: 'not implemented', action: '' }];
}

export function checkRepoSettings(_options: RunOptions): RepoSettingsResult {
  return { ok: false, exitCode: 3, findings: [], actions: [], stdout: '', stderr: '' };
}

export function applyRepoSettings(_options: RunOptions): RepoSettingsResult {
  return { ok: false, exitCode: 3, findings: [], actions: [], stdout: '', stderr: '' };
}

export function parseHttpResponse(_raw: string): ApiResponse {
  return { status: -1, body: null };
}

export function parseGitRemoteRepo(_remoteUrl: string): string | null {
  return '__stub__';
}

export function runCli(_argv: readonly string[], _deps?: CliDeps): number {
  return 3;
}
