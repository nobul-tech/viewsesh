// npm run pr:preflight (RFC-0016 REQ-DLV-013, REQ-DLV-014; D65ce-020): runs
// the body- and title-reading pr.yml jobs locally over a synthetic
// pull_request event, and checks that PREFLIGHT_JOBS stays in step with
// .github/workflows/pr.yml. Until RFC-0016 lands, the specification is
// mission 65ce-12-2's shared contract, sections 6 and 9.6.
//
// Each job runs `node <script> <extra tokens> <job args>` exactly as its root
// package.json script names it (REQ-BLD-030), with no shell and no npm, so
// the same code CI runs runs here on every platform. The command never posts
// to GitHub: the event carries `number: null` and GH_TOKEN / GITHUB_TOKEN
// reach only dependency-gate, which runs only with --network.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { BODY_FILE_OPTIONS, bodyFileFromArgs } from './pr-body.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const USAGE = `Usage: npm run pr:preflight -- --body-file <file> --title <title> [options]
       npm run pr:preflight -- --check-parity [--root <dir>]

Runs the body- and title-reading jobs of .github/workflows/pr.yml locally, in
pr.yml order, over a synthetic pull_request event built from the body file,
the title and the range's SHAs (RFC-0016 REQ-DLV-013).

  --body-file <file>      PR body file (required unless --check-parity)
  --pr-body-file <file>   same as --body-file; when both are given they must name the same file
  --title <title>         PR title (required unless --check-parity)
  --base <branch>         base branch (default: main)
  --head <branch>         head branch: ends the default range and names the event's head ref
                          (default: HEAD and the current branch)
  --range <A...B|A..B>    commits to check (default: origin/<base>...<head>)
  --network               also run dependency-gate, which reads GitHub advisories
  --root <dir>            repository root (default: the repository holding this script)
  --check-parity          only check that PREFLIGHT_JOBS mirrors pr.yml (REQ-DLV-014)
  -h, --help              show this help

Exit codes: 0 pass, 1 findings, 2 usage error, 3 internal error (unknown ref,
missing npm script, spawn failure).
`;

/** One pr.yml job that pr:preflight runs: its root package.json script and args, with {BASE_SHA}, {HEAD_SHA} and {EVENT_PATH} placeholders. */
export type PreflightJob = { job: string; script: string; args: readonly string[]; advisory?: true; network?: true };

const RANGE2 = ['--range', '{BASE_SHA}..{HEAD_SHA}'] as const;
const RANGE3 = ['--range', '{BASE_SHA}...{HEAD_SHA}'] as const;
const EVENT = ['--base', '{BASE_SHA}', '--head', '{HEAD_SHA}', '--event-file', '{EVENT_PATH}'] as const;

/** The pr.yml jobs pr:preflight runs, in pr.yml order. */
export const PREFLIGHT_JOBS: readonly PreflightJob[] = [
  { job: 'pr-base', script: 'ci:pr-metadata', args: ['--base-only'] },
  { job: 'pr-title', script: 'ci:pr-title', args: [] },
  { job: 'pr-provenance', script: 'ci:pr-provenance', args: RANGE2 },
  { job: 'pr-metadata', script: 'ci:pr-metadata', args: RANGE2 },
  { job: 'pr-size', script: 'ci:pr-size', args: RANGE3, advisory: true },
  { job: 'red-first', script: 'ci:red-first', args: EVENT },
  { job: 'test-integrity', script: 'ci:test-integrity', args: EVENT },
  { job: 'features-diff', script: 'ci:features-diff', args: EVENT },
  { job: 'doc-review', script: 'ci:doc-review', args: RANGE3 },
  { job: 'dependency-gate', script: 'ci:dependency-gate', args: EVENT, network: true },
];

export type RunResult = { status: number; stdout: string; stderr: string };

export type Runner = (command: string, args: readonly string[], options: { cwd: string; env: NodeJS.ProcessEnv }) => RunResult;

export type PreflightOptions = { root: string; bodyFile: string; title: string; base: string; head?: string; range?: string; network: boolean };

/** Injected dependencies; headRefOf reads the current branch name of a root and returns undefined when it cannot. */
export type PreflightDeps = {
  run?: Runner;
  revParse?: (root: string, ref: string) => string;
  headRefOf?: (root: string) => string | undefined;
  env?: NodeJS.ProcessEnv;
};

type Result = { code: number; stdout: string; stderr: string };

const FETCH_ACTION = 'run "git fetch origin" or pass --range';
const RANGE_USAGE = '--range must be <A>..<B> or <A>...<B>';
const UNREADABLE_BRANCH_WARNING =
  'pr:preflight: warning: could not read the current branch name; the event\'s head.ref is "HEAD". Pass --head <branch> to name it.';
/** Token variables only dependency-gate receives; matched whatever their letter case. */
const TOKEN_KEYS = new Set(['GH_TOKEN', 'GITHUB_TOKEN']);

/** The env without GIT_* variables (any letter case), so git and every job resolve refs in the given root, never in an outer repository (D65ce-043). */
function withoutGitVars(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !k.toUpperCase().startsWith('GIT_')));
}

function gitEnv(): NodeJS.ProcessEnv {
  return withoutGitVars(process.env);
}

const defaultRun: Runner = (command, args, options) => {
  const r = spawnSync(command, [...args], { cwd: options.cwd, env: options.env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.error !== undefined) throw r.error;
  const signal = r.signal !== null ? `terminated by signal ${r.signal}\n` : '';
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: `${r.stderr ?? ''}${signal}` };
};

function defaultRevParse(root: string, ref: string): string {
  const r = spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { encoding: 'utf8', env: gitEnv() });
  const sha = (r.stdout ?? '').trim();
  if (r.error !== undefined) throw r.error;
  if (r.status !== 0 || sha === '') throw new Error(`git rev-parse could not resolve "${ref}" in ${root}`);
  return sha;
}

/** The current branch name of root (`HEAD` when detached), or undefined when git fails or prints nothing. */
function defaultHeadRefOf(root: string): string | undefined {
  const r = spawnSync('git', ['-C', root, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', env: gitEnv() });
  if (r.error !== undefined || r.status !== 0) return undefined;
  const ref = (r.stdout ?? '').trim();
  return ref === '' ? undefined : ref;
}

/** The synthetic pull_request event the CI scripts read from GITHUB_EVENT_PATH. */
export function buildEvent(input: {
  title: string;
  body: string;
  baseRef: string;
  baseSha: string;
  headSha: string;
  headRef: string;
}): Record<string, unknown> {
  return {
    pull_request: {
      title: input.title,
      body: input.body,
      number: null,
      user: { login: 'pr-preflight' },
      base: { ref: input.baseRef, sha: input.baseSha },
      head: { ref: input.headRef, sha: input.headSha },
    },
  };
}

type ResolvedJob = { spec: PreflightJob; scriptPath: string; extra: string[] };

/** Resolves every job's npm script to `node <path> <tokens>`; returns an error message naming the script when one is missing or not of that form. */
function resolveJobs(root: string): ResolvedJob[] | string {
  let scripts: Record<string, unknown>;
  const pkgPath = path.join(root, 'package.json');
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { scripts?: Record<string, unknown> };
    scripts = pkg.scripts ?? {};
  } catch (e) {
    return `cannot read ${pkgPath}: ${(e as Error).message}. Action: run pr:preflight from the repository root or pass --root.`;
  }
  const resolved: ResolvedJob[] = [];
  for (const spec of PREFLIGHT_JOBS) {
    const text = scripts[spec.script];
    if (typeof text !== 'string') {
      return `package.json has no script "${spec.script}" (job ${spec.job}). Action: restore "${spec.script}" in the root package.json or update PREFLIGHT_JOBS in tools/ci/src/pr-preflight.ts.`;
    }
    const m = /^node (\S+)(.*)$/.exec(text);
    if (m === null) {
      return `package.json script "${spec.script}" (job ${spec.job}) is "${text}", not "node <file> [args]". Action: make the script run node on one file, as REQ-BLD-030 requires.`;
    }
    resolved.push({ spec, scriptPath: path.resolve(root, m[1] ?? ''), extra: (m[2] ?? '').split(/\s+/).filter((t) => t !== '') });
  }
  return resolved;
}

/** Compare local jobs and their shared source and configuration with the requested revision before starting any job. */
function checkCheckout(root: string, sha: string, jobs: ResolvedJob[]): string | undefined {
  const inputs = new Set([
    'package.json',
    '.github/workflows/pr.yml',
    '.github/bot-authors.json',
    'agents/risk-tiers.json',
    '.gitattributes',
    'tools/ci/src/pr-body.ts',
    'tools/ci/src/pr-preflight.ts',
    'tools/md-lint/src/generated.ts',
    'tools/repo-check/src/macos-metadata.ts',
    'tools/repo-check/src/tool-pins.ts',
    'tools/repo-check/src/repo.ts',
    ...jobs.map(({ scriptPath }) => path.relative(root, scriptPath)),
  ]);
  const args = ['-C', root, 'diff', '--name-only', '--no-renames', '-z', sha, '--', ...inputs];
  const result = spawnSync('git', args, { encoding: 'utf8', env: gitEnv() });
  const action = `Check out ${sha} in a clean worktree and re-run npm run pr:preflight there.`;
  if (result.status !== 0) return `cannot compare CI scripts with ${sha}: ${result.error?.message ?? result.stderr.trim()}. ${action}`;
  const changed = result.stdout.split('\0').filter(Boolean);
  return changed.length === 0 ? undefined : `CI inputs differ from ${sha}: ${changed.join(', ')}. ${action}`;
}

/** Splits A...B or A..B into its two refs; undefined unless the range holds exactly one separator (`..` or `...`) with a ref on each side. */
function splitRange(range: string): [string, string] | undefined {
  const runs = [...range.matchAll(/\.{2,}/g)];
  const sep = runs.length === 1 ? runs[0] : undefined;
  if (sep === undefined || sep[0].length > 3) return undefined;
  const left = range.slice(0, sep.index);
  const right = range.slice(sep.index + sep[0].length);
  if (left === '' || right === '') return undefined;
  return [left, right];
}

function prefixed(job: string, ...texts: string[]): string[] {
  return texts
    .flatMap((t) => t.split(/\r?\n/))
    .filter((line) => line.trim() !== '')
    .map((line) => `[${job}] ${line}`);
}

function lines(out: string[]): string {
  return out.length === 0 ? '' : `${out.join('\n')}\n`;
}

/** Runs every PREFLIGHT_JOBS job (dependency-gate only with network) and reports the result. */
export function runPreflight(options: PreflightOptions, deps: PreflightDeps = {}): Result {
  const run = deps.run ?? defaultRun;
  const revParse = deps.revParse ?? defaultRevParse;
  const callerEnv = deps.env ?? process.env;
  const fail = (code: number, message: string): Result => ({ code, stdout: '', stderr: `pr:preflight: ${message}\n` });

  const jobs = resolveJobs(options.root);
  if (typeof jobs === 'string') return fail(3, jobs);

  let body: string;
  try {
    body = fs.readFileSync(options.bodyFile, 'utf8');
  } catch (e) {
    return fail(2, `cannot read the body file ${options.bodyFile}: ${(e as Error).message}. Action: pass an existing --body-file.`);
  }

  const range = options.range ?? `origin/${options.base}...${options.head ?? 'HEAD'}`;
  const refs = splitRange(range);
  if (refs === undefined) return fail(2, `${RANGE_USAGE} (got "${range}"). Action: pass --range <base>...<head>.`);
  let baseSha: string;
  let headSha: string;
  try {
    baseSha = revParse(options.root, refs[0]);
    headSha = revParse(options.root, refs[1]);
  } catch (e) {
    const detail = ((e as Error).message ?? '').split(/\r?\n/)[0];
    return fail(3, `cannot resolve the range "${range}" (${detail}). Action: ${FETCH_ACTION}.`);
  }

  if (deps.run === undefined) {
    const mismatch = checkCheckout(options.root, headSha, jobs);
    if (mismatch !== undefined) return fail(3, mismatch);
  }

  const errLines: string[] = [];
  let headRef = options.head;
  if (headRef === undefined) {
    headRef = (deps.headRefOf ?? defaultHeadRefOf)(options.root);
    if (headRef === undefined) {
      headRef = 'HEAD';
      errLines.push(UNREADABLE_BRANCH_WARNING);
    }
  }
  const event = buildEvent({ title: options.title, body, baseRef: options.base, baseSha, headSha, headRef });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pr-preflight-'));
  try {
    const eventPath = path.join(dir, 'event.json');
    fs.writeFileSync(eventPath, `${JSON.stringify(event, null, 2)}\n`, 'utf8');
    const summaryPath = path.join(dir, 'summary.md');
    const placeholders: Record<string, string> = { BASE_SHA: baseSha, HEAD_SHA: headSha, EVENT_PATH: eventPath };
    const fill = (arg: string): string => arg.replace(/\{(BASE_SHA|HEAD_SHA|EVENT_PATH)\}/g, (_m, name: string) => placeholders[name] ?? '');

    const ran: string[] = [];
    const skipped: string[] = [];
    const failed: string[] = [];
    for (const { spec, scriptPath, extra } of jobs) {
      if (spec.network === true && !options.network) {
        skipped.push(spec.job);
        continue;
      }
      const env: NodeJS.ProcessEnv = { ...withoutGitVars(callerEnv), GITHUB_EVENT_PATH: eventPath, GITHUB_STEP_SUMMARY: summaryPath };
      if (spec.network !== true) {
        for (const key of Object.keys(env)) if (TOKEN_KEYS.has(key.toUpperCase())) delete env[key];
      }
      const args = [scriptPath, ...extra, ...spec.args.map(fill)];
      let result: RunResult;
      try {
        result = run(process.execPath, args, { cwd: options.root, env });
      } catch (e) {
        return fail(3, `job ${spec.job} could not start node (${(e as Error).message}). Action: check the Node install and re-run npm run pr:preflight.`);
      }
      ran.push(spec.job);
      if (spec.advisory === true) {
        // An advisory job never fails the run; its exit status and output still reach the author.
        if (result.status !== 0) errLines.push(`[${spec.job}] advisory job exited ${result.status}`, ...prefixed(spec.job, result.stderr, result.stdout));
        else if (`${result.stdout}${result.stderr}`.includes('NON-BLOCKING')) errLines.push(...prefixed(spec.job, result.stderr, result.stdout));
      } else if (result.status !== 0) {
        failed.push(spec.job);
        errLines.push(...prefixed(spec.job, result.stderr, result.stdout));
      }
    }

    if (failed.length > 0) {
      errLines.push(`pr:preflight: ${failed.length} job(s) failed: ${failed.join(', ')}. Fix the PR body, title or branch and re-run npm run pr:preflight.`);
      return { code: 1, stdout: '', stderr: lines(errLines) };
    }
    const skip = skipped.length > 0 ? `; skipped: ${skipped.join(', ')} (pass --network to run it)` : '';
    return { code: 0, stdout: `pr:preflight: pass (${ran.join(', ')})${skip}\n`, stderr: lines(errLines) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

type WorkflowStep = { job: string; script: string; args: string[] };

/** One pr.yml command line holding `npm run`: its job, the trimmed command, and the step when it has the form pr:preflight mirrors. */
type WorkflowCommand = { job: string; line: string; step?: WorkflowStep };

/** The one `npm run` form pr:preflight mirrors: `npm run <script>`, optionally followed by ` -- <args>`. */
const NPM_RUN = /^npm run (\S+)(?:\s+--\s+(.*))?$/;

/** Normalizes pr.yml step args: quotes removed, $BASE_SHA / $HEAD_SHA / $EVENT_PATH turned into placeholders, split on whitespace. */
function normalizeArgs(text: string): string[] {
  return text
    .replace(/["']/g, '')
    .replace(/\$\{?(BASE_SHA|HEAD_SHA|EVENT_PATH)\}?/g, '{$1}')
    .split(/\s+/)
    .filter((t) => t !== '');
}

/**
 * Every command line holding `npm run` in the jobs under `jobs:` (except the pr-ok aggregate), in file order:
 * the value of a one-line `run:` key, and each line of a `run: |` or `run: >` block.
 */
function workflowCommands(text: string): WorkflowCommand[] {
  const commands: WorkflowCommand[] = [];
  let inJobs = false;
  let job: string | undefined;
  let jobIndent: number | undefined;
  let blockIndent: number | undefined; // column of the `run:` key whose block is open
  const command = (line: string): void => {
    if (job === undefined || job === 'pr-ok' || !line.includes('npm run')) return;
    const m = NPM_RUN.exec(line);
    commands.push(m === null ? { job, line } : { job, line, step: { job, script: m[1] ?? '', args: normalizeArgs(m[2] ?? '') } });
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (blockIndent !== undefined) {
      if (line.trim() === '') continue;
      if (line.length - line.trimStart().length > blockIndent) {
        command(line.trim());
        continue;
      }
      blockIndent = undefined;
    }
    // A blank or comment line, even at column 0, ends no job list or job (a comment may still close a run block above).
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    if (/^\S/.test(line)) {
      inJobs = /^(?:jobs|'jobs'|"jobs"):\s*(?:#.*)?$/.test(line);
      jobIndent = undefined;
      job = undefined;
      continue;
    }
    if (!inJobs) continue;
    const indent = line.length - line.trimStart().length;
    jobIndent ??= indent;
    if (indent === jobIndent) {
      const key = /^(["']?)([A-Za-z0-9_.-]+)\1:\s*(?:#.*)?$/.exec(line.trimStart());
      job = key?.[2];
      continue;
    }
    const run = /^(\s+(?:-\s+)?)(?:run|'run'|"run")\s*:(.*)$/.exec(line);
    if (run === null) continue;
    const value = (run[2] ?? '').trim();
    if (/^[|>][-+]?\d*\s*(?:#.*)?$/.test(value)) blockIndent = (run[1] ?? '').length;
    else command(value);
  }
  return commands;
}

/** Every pr.yml step of the form `npm run <script> [-- <args>]`, in file order. */
function workflowSteps(text: string): WorkflowStep[] {
  return workflowCommands(text).flatMap((c) => (c.step !== undefined ? [c.step] : []));
}

function readWorkflow(root: string, workflowText?: string): string {
  return workflowText ?? fs.readFileSync(path.join(root, '.github', 'workflows', 'pr.yml'), 'utf8');
}

/** REQ-DLV-014 findings: pr.yml jobs whose npm run step PREFLIGHT_JOBS lacks or runs differently, and npm run lines it cannot parse. */
export function checkParity(root: string, workflowText?: string): string[] {
  const findings: string[] = [];
  for (const { job, line, step } of workflowCommands(readWorkflow(root, workflowText))) {
    if (step === undefined) {
      findings.push(`REQ-DLV-014: pr.yml job "${job}" runs "${line}", which pr:preflight cannot parse; write it as "npm run <script> -- <args>"`);
      continue;
    }
    const mirror = PREFLIGHT_JOBS.find((j) => j.job === step.job);
    if (mirror === undefined) {
      findings.push(
        `REQ-DLV-014: pr.yml job "${step.job}" runs "npm run ${step.script}" but pr:preflight does not; add it to PREFLIGHT_JOBS in tools/ci/src/pr-preflight.ts`,
      );
      continue;
    }
    const same = mirror.script === step.script && mirror.args.length === step.args.length && mirror.args.every((a, i) => a === step.args[i]);
    if (!same) {
      const yml = `npm run ${step.script}${step.args.length > 0 ? ` -- ${step.args.join(' ')}` : ''}`;
      const ours = [mirror.script, ...mirror.args].join(' ');
      findings.push(`REQ-DLV-014: pr.yml job "${step.job}" runs "${yml}" but pr:preflight runs "${ours}"; make PREFLIGHT_JOBS match pr.yml`);
    }
  }
  return findings;
}

function usageError(message: string): number {
  process.stderr.write(`pr:preflight: ${message}\n\n${USAGE}`);
  return 2;
}

/** The command line; returns the exit code (0 pass, 1 findings, 2 usage error, 3 internal error). */
export function main(argv: string[], deps: PreflightDeps = {}): number {
  const options = {
    ...BODY_FILE_OPTIONS,
    title: { type: 'string' },
    base: { type: 'string' },
    head: { type: 'string' },
    range: { type: 'string' },
    network: { type: 'boolean' },
    root: { type: 'string' },
    'check-parity': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  } as const;
  let values: ReturnType<typeof parseArgs<{ args: string[]; options: typeof options; strict: true; allowPositionals: false }>>['values'];
  let bodyFile: string | undefined;
  try {
    values = parseArgs({ args: argv, options, strict: true, allowPositionals: false }).values;
    bodyFile = bodyFileFromArgs(values);
  } catch (e) {
    return usageError((e as Error).message);
  }
  if (values.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (values.root === '') return usageError('--root requires a non-empty value');
  const root = values.root !== undefined ? path.resolve(values.root) : REPO_ROOT;

  if (values['check-parity'] === true) {
    let findings: string[];
    let jobs: number;
    try {
      const text = readWorkflow(root);
      findings = checkParity(root, text);
      jobs = new Set(workflowSteps(text).map((s) => s.job)).size;
    } catch (e) {
      process.stderr.write(
        `pr:preflight: cannot read .github/workflows/pr.yml under ${root}: ${(e as Error).message}. Action: pass --root <repository root>.\n`,
      );
      return 3;
    }
    if (findings.length > 0) {
      process.stderr.write(`${findings.join('\n')}\n`);
      return 1;
    }
    process.stdout.write(`pr:preflight: parity clean (${jobs} jobs)\n`);
    return 0;
  }

  if (bodyFile === undefined || bodyFile === '') return usageError('missing required option --body-file (or --pr-body-file)');
  if (values.title === undefined || values.title.trim() === '') return usageError('missing required option --title');
  const base = values.base ?? 'main';
  if (base === '' || base.startsWith('-')) return usageError('--base requires a branch name');
  if (values.head !== undefined && (values.head === '' || values.head.startsWith('-'))) return usageError('--head requires a branch name');
  if (values.range !== undefined && (values.range.startsWith('-') || splitRange(values.range) === undefined)) {
    return usageError(`${RANGE_USAGE} (got "${values.range}")`);
  }
  const bodyPath = path.resolve(bodyFile);
  if (!fs.existsSync(bodyPath)) return usageError(`body file does not exist: ${bodyPath}`);

  const preflight: PreflightOptions = { root, bodyFile: bodyPath, title: values.title, base, network: values.network === true };
  if (values.head !== undefined) preflight.head = values.head;
  if (values.range !== undefined) preflight.range = values.range;
  const result = runPreflight(preflight, deps);
  if (result.stdout !== '') process.stdout.write(result.stdout);
  if (result.stderr !== '') process.stderr.write(result.stderr);
  return result.code;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`pr:preflight: internal error: ${(e as Error).message}. Action: re-run with the same arguments and report the error if it repeats.\n`);
    process.exitCode = 3;
  }
}
