// `npm run ci:workflow-lint`: actionlint over `.github/workflows/`, and
// zizmor `--offline --persona pedantic` where it is installed; under `CI` it
// skips zizmor, which runs as the `workflow-lint` job's pinned Action
// (RFC-0008 "Script contract"; RFC-0004 REQ-SEC-152).
//
// CLI: node tools/ci/src/workflow-lint.ts [--repo <dir>]
// Exit codes: 0 clean, 1 findings, 2 usage error, 3 a tool missing, failing
// to start or killed by a signal.
//
// actionlint is the pinned copy that `npm run ci:fetch-tool -- actionlint`
// installs, else the one on PATH; it finds `.github/workflows/` and
// `.github/actionlint.yaml` itself from the repository it runs in. zizmor is
// the one on PATH (a workstation installs it with `uv tool install`); it gets
// the directories `.github/workflows` and `.github/actions` that exist.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { findOnPath, findTool, PINS_FILE, readPins } from './pins.ts';

/** The command that installs the pinned actionlint release. */
export const FETCH_ACTIONLINT = 'npm run ci:fetch-tool -- actionlint';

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

const USAGE = `Usage: npm run ci:workflow-lint [-- --repo <dir>]

Runs actionlint over .github/workflows/, then zizmor --offline --persona
pedantic over .github/workflows and .github/actions where zizmor is installed.
Under CI it runs actionlint only: the workflow-lint job runs zizmor as its
pinned Action.

Options:
  --repo <dir>  the repository to lint (default: the current directory)
  --help        print this help

actionlint is the pinned copy that ${FETCH_ACTIONLINT} installs, else the one
on PATH; zizmor is the one on PATH.
Exit codes: 0 clean, 1 findings, 2 usage error, 3 a tool missing, failing to
start or killed by a signal.
`;

function isDirectory(dir: string): boolean {
  try {
    return fs.statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

/** ci: whether CI is set (env.CI non-empty and not 'false'). */
export function planWorkflowLint(options: { repo: string; ci: boolean; actionlint?: string; zizmor?: string }): LintPlan {
  if (options.actionlint === undefined) {
    return { commands: [], notes: [], error: `actionlint is not installed; run \`${FETCH_ACTIONLINT}\` to install the pinned release` };
  }
  const commands: LintCommand[] = [{ tool: 'actionlint', argv: [options.actionlint, '-no-color'] }];
  const notes: string[] = [];
  if (options.ci) {
    notes.push('zizmor skipped under CI: the workflow-lint job runs zizmor as its pinned Action');
  } else if (options.zizmor !== undefined) {
    const dirs = ['workflows', 'actions'].map((name) => path.join(options.repo, '.github', name)).filter(isDirectory);
    commands.push({ tool: 'zizmor', argv: [options.zizmor, '--offline', '--persona', 'pedantic', ...dirs] });
  } else {
    // The version comes from the pins file, so a pin bump moves this note with it.
    const version = readPins(PINS_FILE).actions.zizmor?.version;
    if (version === undefined) throw new Error(`the pins file ${PINS_FILE} pins no zizmor version under "actions"`);
    notes.push(`zizmor is not on PATH, so it was skipped; install the pinned release with \`uv tool install zizmor==${version}\``);
  }
  return { commands, notes };
}

/** True when env.CI is set, non-empty and not 'false'. */
export function isCi(env: NodeJS.ProcessEnv): boolean {
  const value = env.CI;
  return value !== undefined && value !== '' && value !== 'false';
}

/**
 * Runs each command in `repo`; returns the exit code: 0 all passed, 1 a
 * command exited non-zero, 3 a spawn error, a command killed by a signal, or
 * plan.error. Every command runs, whatever the ones before it returned.
 */
export function runWorkflowLint(plan: LintPlan, repo: string, run: Runner): number {
  if (plan.error !== undefined) {
    process.stderr.write(`ci:workflow-lint: ${plan.error}\n`);
    return 3;
  }
  let code = 0;
  for (const command of plan.commands) {
    const result = run(command.argv, repo);
    if (result.error !== undefined) {
      process.stderr.write(`ci:workflow-lint: ${command.tool} did not start: ${result.error.message}\n`);
      code = 3;
    } else if (result.status === null) {
      process.stderr.write(`ci:workflow-lint: ${command.tool} was killed by a signal\n`);
      code = 3;
    } else if (result.status !== 0) {
      process.stderr.write(`ci:workflow-lint: ${command.tool} exited ${result.status}\n`);
      code = Math.max(code, 1);
    }
  }
  return code;
}

const OPTIONS = {
  repo: { type: 'string' },
  help: { type: 'boolean' },
} as const;

/** Spawns argv[0] with the rest as its arguments in `cwd`, its output going to this process's. */
const spawnRunner: Runner = (argv, cwd) => {
  const r = spawnSync(argv[0], argv.slice(1), { cwd, stdio: 'inherit' });
  return { status: r.status, error: r.error };
};

/** Lints the workflows the command line names and returns the exit code; `run` starts each command. */
export function main(argv: string[], cwd: string = process.cwd(), env: NodeJS.ProcessEnv = process.env, run: Runner = spawnRunner): number {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
  } catch (e) {
    process.stderr.write(`ci:workflow-lint: ${(e as Error).message}\n\n${USAGE}`);
    return 2;
  }
  if (parsed.values.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  const repo = path.resolve(cwd, parsed.values.repo ?? '.');
  if (!isDirectory(repo)) {
    process.stderr.write(`ci:workflow-lint: the repository ${repo} is not a directory\n\n${USAGE}`);
    return 2;
  }
  const plan = planWorkflowLint({ repo, ci: isCi(env), actionlint: findTool('actionlint', env), zizmor: findOnPath('zizmor', env) });
  for (const note of plan.notes) process.stderr.write(`ci:workflow-lint: ${note}\n`);
  return runWorkflowLint(plan, repo, run);
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`ci:workflow-lint: ${(e as Error).message}\n`);
    process.exitCode = 3;
  }
}
