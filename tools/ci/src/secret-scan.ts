// `npm run ci:secret-scan -- <range>` and `npm run secret-scan` (`--staged`):
// gitleaks over a commit range and the tree of its last commit, or over the
// staged changes (RFC-0008 REQ-BLD-090, REQ-BLD-092, "Script contract";
// RFC-0004 REQ-SEC-154).
//
// CLI: node tools/ci/src/secret-scan.ts --staged [--repo <dir>]
//      node tools/ci/src/secret-scan.ts <a>..<b> | <revision> [--repo <dir>]
// Exit codes: 0 no secrets found, 1 findings, 2 a usage error or a missing
// .gitleaks.toml, 3 gitleaks missing or failing, or a git step failing.
//
// A range scan first resolves each revision of the range to its commit with
// `git rev-parse --verify`, since gitleaks 8.30.1 reports a clean scan when
// its own `git log` fails (an unknown revision included). It then runs two
// gitleaks scans over the resolved commits: `gitleaks git` over every commit
// of the range, each merge commit's changes against its first parent
// included, then `gitleaks dir` over a detached worktree of the range's last
// commit, which holds the tracked files only (export-ignore has no effect).
// Every report is written as JSON to a temporary directory that is removed
// at the end; each finding prints as one line naming the rule, the file and
// the line, never the secret (`--redact`).

import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { findTool } from './pins.ts';

/** The command that installs the pinned gitleaks release (REQ-BLD-092). */
export const FETCH_COMMAND = 'npm run ci:fetch-tool -- gitleaks';

/** The git log options of every range scan; gitleaks splits the value at spaces. */
export const LOG_OPTS = '--full-history --diff-merges=first-parent';

export const USAGE = `Usage: node tools/ci/src/secret-scan.ts --staged [--repo <dir>]
       node tools/ci/src/secret-scan.ts <a>..<b> | <revision> [--repo <dir>]

Scans for secrets with gitleaks and the repository's .gitleaks.toml.

  --staged      scan the staged changes (npm run secret-scan, the pre-commit hook)
  <a>..<b>      scan every commit of the range, merge commits against their
                first parent, then every tracked file of <b>
  <revision>    scan every commit up to <revision>, then its tracked files
  --repo <dir>  the repository to scan (default: the current directory)
  --help        print this help

gitleaks is the pinned copy that ${FETCH_COMMAND} installs, else the one on PATH.
Exit codes: 0 no secrets found, 1 findings, 2 usage error or missing
.gitleaks.toml, 3 gitleaks missing or failing, or a git step failing.
`;

/** What the command line asks for. */
export type Cli =
  | { kind: 'help' }
  | { kind: 'usage'; message: string }
  | { kind: 'staged'; repo: string }
  | { kind: 'range'; repo: string; range: string; revisions: string[] };

/** The three gitleaks runs: the history of a range, a directory, the staged changes. */
export type ScanMode = 'git-range' | 'dir' | 'staged';

export interface GitleaksArgsOptions {
  /** The `.gitleaks.toml` to use. */
  config: string;
  /** Where gitleaks writes its JSON report. */
  reportPath: string;
  /** The repository (git-range, staged) or the directory (dir) to scan. */
  target: string;
  /** The range or revision; git-range only. */
  range?: string;
}

/** One finding of a gitleaks JSON report, with the fields this script prints. */
export interface Finding {
  RuleID: string;
  File: string;
  StartLine: number;
  Commit?: string;
}

/** The outcome of one step: the findings it reported, and a message when it failed. */
interface StepResult {
  findings: number;
  error?: string;
}

const OPTIONS = {
  staged: { type: 'boolean' },
  repo: { type: 'string' },
  help: { type: 'boolean' },
} as const;

/**
 * The revisions of `range` (`[a, b]` for `<a>..<b>`, else `[revision]`), or
 * undefined when the range has another shape: `...`, an empty side, more
 * than two sides, whitespace (gitleaks splits the log options at spaces) or
 * a leading `-` (git would read an option).
 */
export function rangeRevisions(range: string): string[] | undefined {
  if (range.includes('...') || /\s/.test(range)) return undefined;
  const sides = range.split('..');
  if (sides.length > 2) return undefined;
  for (const side of sides) {
    if (side.length === 0 || side.startsWith('-')) return undefined;
  }
  return sides;
}

/** Reads the command line; `cwd` resolves `--repo` and is its default. */
export function parseCli(argv: string[], cwd: string): Cli {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true });
  } catch (e) {
    return { kind: 'usage', message: (e as Error).message };
  }
  const { values, positionals } = parsed;
  if (values.help === true) return { kind: 'help' };
  const repo = path.resolve(cwd, values.repo ?? '.');
  if (values.staged === true) {
    if (positionals.length > 0) return { kind: 'usage', message: '--staged takes no range' };
    return { kind: 'staged', repo };
  }
  if (positionals.length !== 1) return { kind: 'usage', message: `expected one range or --staged, got ${positionals.length} arguments` };
  const range = positionals[0];
  const revisions = rangeRevisions(range);
  if (revisions === undefined) return { kind: 'usage', message: `the range ${range} is neither <a>..<b> nor one revision` };
  return { kind: 'range', repo, range, revisions };
}

/** The gitleaks argv (without the executable) for one scan; every scan redacts and writes a JSON report. */
export function gitleaksArgs(mode: ScanMode, options: GitleaksArgsOptions): string[] {
  const flags = ['--no-banner', '--redact', '--config', options.config, '--report-format', 'json', '--report-path', options.reportPath];
  if (mode === 'staged') return ['git', '--staged', ...flags, options.target];
  if (mode === 'dir') return ['dir', ...flags, options.target];
  if (options.range === undefined) throw new Error('a git-range scan needs a range');
  return ['git', ...flags, `--log-opts=${LOG_OPTS} ${options.range}`, options.target];
}

/** One stdout line for a finding: `<RuleID> <File>:<StartLine>`, plus ` (commit <first 12>)` when the finding names a commit. */
export function formatFinding(finding: Finding): string {
  const commit = finding.Commit !== undefined && finding.Commit.length > 0 ? ` (commit ${finding.Commit.slice(0, 12)})` : '';
  return `${finding.RuleID} ${finding.File}:${finding.StartLine}${commit}`;
}

/** The findings of a gitleaks JSON report, or undefined when the file is missing or holds no JSON array. */
export function readReport(file: string): Finding[] | undefined {
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
  try {
    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? (data as Finding[]) : undefined;
  } catch {
    return undefined;
  }
}

/** `env` with every `GIT_*` variable removed (range scans), or `env` as it is (staged scans, where a hook may set GIT_INDEX_FILE). */
export function scanEnv(env: NodeJS.ProcessEnv, staged: boolean): NodeJS.ProcessEnv {
  if (staged) return env;
  const clean: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith('GIT_')) clean[key] = value;
  }
  return clean;
}

/** The stderr of a run, trimmed, or the spawn error's message. */
function failureText(r: SpawnSyncReturns<string>): string {
  if (r.error !== undefined) return r.error.message;
  const text = (r.stderr ?? '').trim();
  return text.length > 0 ? text : `exit ${r.status ?? r.signal}`;
}

/** Runs git with `args`; returns its trimmed stdout, or an error naming the command and its stderr. */
function runGit(args: string[], env: NodeJS.ProcessEnv): { stdout: string; error?: string } {
  const r = spawnSync('git', args, { env, encoding: 'utf8' });
  if (r.error === undefined && r.status === 0) return { stdout: r.stdout.trim() };
  return { stdout: '', error: `git ${args.join(' ')} failed: ${failureText(r)}` };
}

/** Runs one gitleaks scan, prints its findings and returns their number, with an error when gitleaks failed without a finding. */
function runGitleaks(gitleaks: string, args: string[], report: string, env: NodeJS.ProcessEnv): StepResult {
  const r = spawnSync(gitleaks, args, { env, encoding: 'utf8' });
  const findings = readReport(report);
  if (findings === undefined) {
    return { findings: 0, error: `gitleaks ${args[0]} wrote no report (exit ${r.status ?? r.signal}): ${failureText(r)}` };
  }
  for (const finding of findings) process.stdout.write(`${formatFinding(finding)}\n`);
  if (r.status !== 0 && findings.length === 0) {
    return { findings: 0, error: `gitleaks ${args[0]} exited ${r.status ?? r.signal} with no finding: ${failureText(r)}` };
  }
  return { findings: findings.length };
}

/**
 * The range scan: each revision resolved to its commit, the history of the
 * resolved range, then the tracked files of its last commit in a detached
 * worktree under `temp`.
 */
function scanRange(gitleaks: string, cli: { repo: string; revisions: string[] }, config: string, temp: string, env: NodeJS.ProcessEnv): StepResult[] {
  // gitleaks reports a clean scan when its git log fails, so every revision is checked here first.
  const commits: string[] = [];
  for (const revision of cli.revisions) {
    const commit = runGit(['-C', cli.repo, 'rev-parse', '--verify', `${revision}^{commit}`], env);
    if (commit.error !== undefined) return [{ findings: 0, error: commit.error }];
    commits.push(commit.stdout);
  }
  const historyReport = path.join(temp, 'history.json');
  const range = commits.join('..');
  const results = [runGitleaks(gitleaks, gitleaksArgs('git-range', { config, reportPath: historyReport, target: cli.repo, range }), historyReport, env)];

  const tree = path.join(temp, 'tree');
  const added = runGit(['-C', cli.repo, 'worktree', 'add', '--detach', tree, commits[commits.length - 1]], env);
  if (added.error !== undefined) return [...results, { findings: 0, error: added.error }];
  try {
    const treeReport = path.join(temp, 'tree.json');
    results.push(runGitleaks(gitleaks, gitleaksArgs('dir', { config, reportPath: treeReport, target: tree }), treeReport, env));
  } finally {
    const removed = runGit(['-C', cli.repo, 'worktree', 'remove', '--force', tree], env);
    if (removed.error !== undefined) {
      results.push({ findings: 0, error: `${removed.error}; the temporary worktree stays registered until \`git -C ${cli.repo} worktree prune\` runs` });
    }
  }
  return results;
}

/** Runs the scan the command line asks for and returns the exit code. */
export function main(argv: string[], cwd: string = process.cwd(), env: NodeJS.ProcessEnv = process.env): number {
  const cli = parseCli(argv, cwd);
  if (cli.kind === 'help') {
    process.stdout.write(USAGE);
    return 0;
  }
  if (cli.kind === 'usage') {
    process.stderr.write(`secret-scan: ${cli.message}\n\n${USAGE}`);
    return 2;
  }
  const config = path.join(cli.repo, '.gitleaks.toml');
  if (!fs.existsSync(config)) {
    process.stderr.write(`secret-scan: the gitleaks configuration ${config} is missing\n`);
    return 2;
  }
  // gitleaks is looked up before git runs, so its absence is reported even where git is missing too.
  const gitleaks = findTool('gitleaks', env);
  if (gitleaks === undefined) {
    process.stderr.write(`secret-scan: gitleaks is not installed; run \`${FETCH_COMMAND}\` to install the pinned release\n`);
    return 3;
  }
  const childEnv = scanEnv(env, cli.kind === 'staged');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-secret-scan-'));
  let results: StepResult[];
  try {
    if (cli.kind === 'staged') {
      const report = path.join(temp, 'staged.json');
      results = [runGitleaks(gitleaks, gitleaksArgs('staged', { config, reportPath: report, target: cli.repo }), report, childEnv)];
    } else {
      results = scanRange(gitleaks, cli, config, temp, childEnv);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
  for (const result of results) {
    if (result.error !== undefined) process.stderr.write(`secret-scan: ${result.error}\n`);
  }
  if (results.some((result) => result.findings > 0)) return 1;
  if (results.some((result) => result.error !== undefined)) return 3;
  process.stderr.write('no secrets found\n');
  return 0;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`secret-scan: ${(e as Error).message}\n`);
    process.exitCode = 3;
  }
}
