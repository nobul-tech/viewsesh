// `npm run ci:workflow-lint`: actionlint over `.github/workflows/`, and
// zizmor `--offline --persona pedantic` where it is installed; under `CI` it
// skips zizmor, which runs as the `workflow-lint` job's pinned Action
// (RFC-0008 "Script contract"; RFC-0004 REQ-SEC-152).
//
// CLI: node tools/ci/src/workflow-lint.ts [--repo <dir>]
// Exit codes: 0 clean, 1 findings, 2 usage error, 3 a tool missing or failing
// to start.
//
// This is the stub the red tests run against: its functions return neutral
// values and hold no logic, and the CLI prints nothing and exits 0. The code
// that follows the contract (305f-15-ci contract 2.5) replaces it.

/** One command of the lint: the tool it runs and its full argv, the executable first. */
export interface LintCommand {
  tool: 'actionlint' | 'zizmor';
  argv: string[];
}

/** The commands to run in order, the notes to print, and an error that stops the lint before any command runs. */
export interface LintPlan {
  commands: LintCommand[];
  notes: string[];
  error?: string;
}

/** Runs one argv in `cwd`; returns its exit status, or the error that kept it from starting. */
export type Runner = (argv: string[], cwd: string) => { status: number | null; error?: Error };

/** ci: whether CI is set (env.CI non-empty and not 'false'). */
export function planWorkflowLint(_options: { repo: string; ci: boolean; actionlint?: string; zizmor?: string }): LintPlan {
  return { commands: [], notes: [] };
}

/** True when env.CI is set, non-empty and not 'false'. */
export function isCi(_env: NodeJS.ProcessEnv): boolean {
  return false;
}

/** Runs each command in `repo`; returns the exit code: 0 all passed, 1 a command exited non-zero, 3 a spawn error or plan.error. */
export function runWorkflowLint(_plan: LintPlan, _repo: string, _run: Runner): number {
  return 0;
}
