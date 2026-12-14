// npm run pr:preflight (RFC-0016 REQ-DLV-013, REQ-DLV-014; D65ce-020): runs
// the body- and title-reading pr.yml jobs locally over a synthetic
// pull_request event, and checks that PREFLIGHT_JOBS stays in step with
// .github/workflows/pr.yml. Until RFC-0016 lands, the specification is
// mission 65ce-12-2's shared contract, section 6.
//
// RED stub: the exported names and types of contract section 6 with neutral
// bodies, so tools/ci/test/pr-preflight.test.ts fails by assertion. The
// implementer replaces the bodies.

/** One pr.yml job that pr:preflight runs: its root package.json script and args, with {BASE_SHA}, {HEAD_SHA} and {EVENT_PATH} placeholders. */
export type PreflightJob = { job: string; script: string; args: readonly string[]; advisory?: true; network?: true };

/** The pr.yml jobs pr:preflight runs, in pr.yml order. */
export const PREFLIGHT_JOBS: readonly PreflightJob[] = [];

export type RunResult = { status: number; stdout: string; stderr: string };

export type Runner = (command: string, args: readonly string[], options: { cwd: string; env: NodeJS.ProcessEnv }) => RunResult;

export type PreflightOptions = { root: string; bodyFile: string; title: string; base: string; range?: string; network: boolean };

export type PreflightDeps = { run?: Runner; revParse?: (root: string, ref: string) => string; env?: NodeJS.ProcessEnv };

/** The synthetic pull_request event the CI scripts read from GITHUB_EVENT_PATH. */
export function buildEvent(_input: {
  title: string;
  body: string;
  baseRef: string;
  baseSha: string;
  headSha: string;
  headRef: string;
}): Record<string, unknown> {
  return {};
}

/** Runs every PREFLIGHT_JOBS job (dependency-gate only with network) and reports the result. */
export function runPreflight(_options: PreflightOptions, _deps?: PreflightDeps): { code: number; stdout: string; stderr: string } {
  return { code: 0, stdout: '', stderr: '' };
}

/** REQ-DLV-014 findings: pr.yml jobs whose npm run step PREFLIGHT_JOBS lacks or runs differently. */
export function checkParity(_root: string, _workflowText?: string): string[] {
  return [];
}

/** The command line; returns the exit code (0 pass, 1 findings, 2 usage error, 3 internal error). */
export function main(_argv: string[], _deps?: PreflightDeps): number {
  return 0;
}
