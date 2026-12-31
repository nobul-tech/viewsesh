// `npm run ci:local-mac-check`: the local macOS check (RFC-0008 REQ-BLD-240,
// REQ-BLD-241; D1062-009, D717a-017, D2f16-013, D40ff-008). A run clones
// `main` of the public repository anonymously into a new temporary directory
// and runs the bootstrap, the tool fetch, the version check, `npm test` and
// the git-preservation tests there with a temporary HOME and an allow-listed
// environment. It keeps two files in a state directory, `check.log` and
// `status.json`, removes the temporary directory and exits 0 when every
// stage passes, 1 when a stage fails and 2 on a refused option, a run as
// root or an error of the command itself. `--print-launchd` prints the
// LaunchDaemon that runs the check daily as a dedicated account and writes,
// installs and starts nothing.

import { type SpawnSyncOptions, type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

export type Env = Record<string, string | undefined>;

/** One stage after `clone`: a command and its arguments, started without a shell in the clone. */
export interface Step {
  name: string;
  command: string;
  args: string[];
}

/** One stage run, `clone` first. `exitCode` is null when the process did not start or ended on a signal. */
export interface StepResult {
  name: string;
  exitCode: number | null;
  durationMs: number;
}

export interface RunResult {
  ok: boolean;
  /** The full commit ID of the clone, or null when the clone failed. */
  revision: string | null;
  steps: StepResult[];
  failedStep: string | null;
  logPath: string;
  statusPath: string;
  /** The result line: the last non-empty line of check.log, printed by the CLI. */
  summary: string;
}

export interface RunOptions {
  repo: string;
  ref?: string;
  stateDir: string;
  tmpRoot?: string;
  steps?: Step[];
  parentEnv?: Env;
  now?: () => Date;
}

export interface LaunchdOptions {
  nodePath: string;
  npmCliPath: string;
  /** The account the job runs as (`UserName`); its HOME is `/Users/<user>`. */
  user: string;
  /** The account's own primary group (`GroupName`). */
  group: string;
  repoRoot: string;
  stateDir: string;
  /** The Node, git and python3 folders, in that order; system folders and repeats are dropped before the system folders are added. */
  pathDirs: string[];
  hour: number;
  minute: number;
}

export interface LaunchdRender {
  plist: string;
  /** Copy the plist into /Library/LaunchDaemons, then bootstrap it into the system domain. */
  installCommands: string[];
  removeCommand: string;
}

/** Shaped like `child_process.spawnSync`. */
export type SpawnLike = (command: string, args?: readonly string[], options?: object) => unknown;

export interface MainDeps {
  parentEnv?: Env;
  steps?: Step[];
  tmpRoot?: string;
  now?: () => Date;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
  /** Starts every child process `main` starts; the default is `spawnSync`. */
  spawn?: SpawnLike;
  /** The Node binary for the plist; the default is `process.execPath`. */
  nodePath?: string;
  /** The npm CLI script for the plist; the default is the one that ran the command (`npm_execpath`). */
  npmCliPath?: string;
  /** The git folder for the plist PATH; the default is the first folder on PATH holding `git`. */
  gitDir?: string;
  /** The user ID the run path checks against 0 (root); the default is `process.getuid()` where it exists. */
  uid?: number;
  /** The user name the run path records on the first line of check.log; the default is `os.userInfo().username`. */
  userName?: string;
  /**
   * The group name the run path records beside the user on the first line of check.log; the default is the
   * process's primary group name as `id -gn` prints it, and the word `none` on Windows.
   */
  groupName?: string;
  /** The checkout the command runs from; the default is the checkout that holds this file. */
  checkoutRoot?: string;
}

export const DEFAULT_REPO = 'https://github.com/nobul-tech/viewsesh.git';
export const DEFAULT_REF = 'main';
export const RERUN_COMMAND = 'npm run ci:local-mac-check';
export const LAUNCHD_LABEL = 'tech.nobul.viewsesh.local-mac-check';
export const DAEMON_PLIST_PATH = `/Library/LaunchDaemons/${LAUNCHD_LABEL}.plist`;

/** The stages after `clone`, in order, as the `test` job of `platforms.yml` runs its steps. */
export const DEFAULT_STEPS: Step[] = [
  { name: 'bootstrap', command: 'bash', args: ['scripts/bootstrap.sh'] },
  { name: 'fetch-gitleaks', command: 'npm', args: ['run', 'ci:fetch-tool', '--', 'gitleaks'] },
  { name: 'versions', command: 'npm', args: ['run', 'ci:versions'] },
  { name: 'test', command: 'npm', args: ['test'] },
  { name: 'git-preservation', command: 'npm', args: ['run', 'test:git-preservation'] },
];

const LOCALE_KEYS = ['LANG', 'LANGUAGE', 'LC_ALL', 'LC_COLLATE', 'LC_CTYPE', 'LC_MESSAGES', 'LC_MONETARY', 'LC_NUMERIC', 'LC_TIME'];
const SYSTEM_PATH_DIRS = ['/usr/bin', '/bin', '/usr/sbin', '/sbin'];
const DEFAULT_USER = 'viewsesh-check';
const DEFAULT_AT = '11:17';

/** The checkout that holds this file. */
const CHECKOUT_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const USAGE = `Usage: npm run ci:local-mac-check -- [--state-dir <dir>] [--repo <url-or-path>] [--ref <name>]
       npm run ci:local-mac-check -- --print-launchd [--at <HH:MM>] [--user <name>] [--group <name>]
                                     [--repo-root <dir>] [--state-dir <dir>] [--python-dir <dir>]

Run (RFC-0008 REQ-BLD-240): clones <ref> of <repo> anonymously into a new
temporary directory and runs, in order and stopping at the first failure:
clone, bootstrap, fetch-gitleaks, versions, test, git-preservation. Writes
check.log and status.json in the state directory and nothing else outside the
temporary directory, which it removes. Refuses to run as root.

  --repo <url-or-path>  an https:// URL or an absolute local path (default: ${DEFAULT_REPO})
  --ref <name>          a branch or tag name (default: ${DEFAULT_REF})
  --state-dir <dir>     an absolute path (default: viewsesh/local-mac-check in the
                        common git directory of this checkout)

Print (REQ-BLD-241): --print-launchd prints the LaunchDaemon property list on
standard output and its install, load and unload commands on standard error;
it writes, installs and starts nothing.

  --at <HH:MM>          daily local start time, 24-hour (default: ${DEFAULT_AT})
  --user <name>         the dedicated account (default: ${DEFAULT_USER})
  --group <name>        the account's own primary group, not staff, admin, wheel or
                        everyone (default: the --user value)
  --repo-root <dir>     the account's checkout (default: /Users/<user>/viewsesh)
  --state-dir <dir>     (default: <repo-root>/.git/viewsesh/local-mac-check)
  --python-dir <dir>    the folder of the account's python3 (default: /Users/<user>/.local/bin)

  --help                print this help

Exit codes: 0 every stage passed or the plist was printed, 1 a stage failed,
2 a refused option, a run as root or an error of the command itself.
`;

/** An error of the command itself, reported with exit status 2. */
export class LocalMacCheckError extends Error {
  exitCode: number;

  constructor(message: string, exitCode = 2) {
    super(message);
    this.name = 'LocalMacCheckError';
    this.exitCode = exitCode;
  }
}

const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// ------------------------------------------------------------------ environment

/** The value of `name` in `env`, matched without regard to case on Windows. */
function lookup(env: Env, name: string, platform: NodeJS.Platform): string | undefined {
  if (platform !== 'win32') return env[name];
  for (const [key, value] of Object.entries(env)) {
    if (key.toUpperCase() === name && value !== undefined) return value;
  }
  return undefined;
}

const pathKey = (platform: NodeJS.Platform): string => (platform === 'win32' ? 'Path' : 'PATH');
const pathSeparator = (platform: NodeJS.Platform): string => (platform === 'win32' ? ';' : ':');

/**
 * The environment of every child process: PATH and the locale variables of
 * the caller, HOME and TMPDIR (and on Windows USERPROFILE, TEMP and TMP) set
 * to the run's temporary directories, and git without its system
 * configuration or terminal prompts. Every other caller variable is dropped.
 */
export function buildChildEnv(parentEnv: Env, dirs: { home: string; tmp: string }, platform: NodeJS.Platform = process.platform): Env {
  const env: Env = {};
  const pathValue = lookup(parentEnv, 'PATH', platform);
  if (pathValue !== undefined) env[pathKey(platform)] = pathValue;
  for (const key of LOCALE_KEYS) {
    const value = lookup(parentEnv, key, platform);
    if (value !== undefined) env[key] = value;
  }
  env.HOME = dirs.home;
  env.TMPDIR = dirs.tmp;
  if (platform === 'win32') {
    env.USERPROFILE = dirs.home;
    env.TEMP = dirs.tmp;
    env.TMP = dirs.tmp;
  }
  env.GIT_CONFIG_NOSYSTEM = '1';
  env.GIT_TERMINAL_PROMPT = '0';
  return env;
}

/** The names of the caller's variables whose values do not reach a child: dropped, or replaced by the run's own. */
function droppedNames(parentEnv: Env, platform: NodeJS.Platform): string[] {
  const kept = new Set(['PATH', ...LOCALE_KEYS]);
  const names = Object.entries(parentEnv)
    .filter(([key, value]) => value !== undefined && !kept.has(platform === 'win32' ? key.toUpperCase() : key))
    .map(([key]) => key);
  return [...new Set(names)].sort();
}

/** Prepends each directory of `dirs` to the PATH of `env` in turn, so the last one leads; each directory appears once. */
function prependPath(env: Env, dirs: string[], platform: NodeJS.Platform): void {
  const key = pathKey(platform);
  const sep = pathSeparator(platform);
  const current = env[key];
  let entries = current === undefined ? [] : current.split(sep);
  for (const dir of dirs) entries = [dir, ...entries.filter((entry) => entry !== dir)];
  env[key] = entries.join(sep);
}

// ------------------------------------------------------------------ run

interface RunContext {
  spawn: SpawnLike;
  parentEnv: Env;
  steps: Step[];
  tmpRoot: string;
  now: () => Date;
  checkoutRoot: string;
  userName: string;
  /** The group name for the first log line; undefined looks up the process's primary group. */
  groupName: string | undefined;
  platform: NodeJS.Platform;
}

type ChildResult = SpawnSyncReturns<string | Buffer>;

function spawnChild(ctx: RunContext, command: string, args: string[], options: SpawnSyncOptions): ChildResult {
  return ctx.spawn(command, args, { windowsHide: true, ...options }) as ChildResult;
}

type Captured = { ok: true; out: string } | { ok: false; why: string; status: number | null };

/**
 * Runs a short command through the spawner with the child environment and captures its trimmed standard output.
 * Success needs exit status 0 and non-empty output; otherwise `why` describes the failure (the start error, or
 * the exit status, signal and standard error), and `status` is the exit status, or null when there was none or
 * the command printed nothing.
 */
function capture(ctx: RunContext, command: string, args: string[], env: Env, cwd?: string): Captured {
  const r = spawnChild(ctx, command, args, { cwd, env: { ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const out = String(r.stdout ?? '').trim();
  if (r.error === undefined && r.status === 0 && out !== '') return { ok: true, out };
  if (r.error !== undefined) return { ok: false, why: r.error.message, status: null };
  if (r.status === 0) return { ok: false, why: 'exit status 0 with empty output', status: null };
  const signal = r.signal ? `, signal ${r.signal}` : '';
  return { ok: false, why: `exit status ${r.status ?? 'none'}${signal}: ${String(r.stderr ?? '').trim()}`, status: r.status ?? null };
}

/** Runs git in `cwd`; on failure `detail` names the git command and the cause. */
function gitOutput(ctx: RunContext, cwd: string, args: string[], env: Env): { ok: true; out: string } | { ok: false; detail: string; status: number | null } {
  const r = capture(ctx, 'git', args, env, cwd);
  return r.ok ? r : { ok: false, detail: `git ${args.join(' ')} failed (${r.why})`, status: r.status };
}

/**
 * The process's primary group name, as `id -gn` prints it, started by its absolute path `/usr/bin/id` on macOS
 * and Linux (the account's own `~/.local/bin` comes earlier on the job's PATH) through the spawner with the
 * child environment; `none` on Windows, which has no POSIX primary group. A failed lookup is recorded as
 * `unknown (<cause>)` on the first line of check.log.
 */
function primaryGroupName(ctx: RunContext, env: Env): string {
  if (ctx.platform === 'win32') return 'none';
  const id = ctx.platform === 'darwin' || ctx.platform === 'linux' ? '/usr/bin/id' : 'id';
  const r = capture(ctx, id, ['-gn'], env);
  return r.ok ? r.out : `unknown (${id} -gn failed: ${r.why})`;
}

/** The default state directory: viewsesh/local-mac-check in the common git directory of the checkout. */
function defaultStateDir(ctx: RunContext, env: Env): string {
  const r = gitOutput(ctx, ctx.checkoutRoot, ['rev-parse', '--path-format=absolute', '--git-common-dir'], env);
  if (!r.ok) throw new LocalMacCheckError(`cannot find the state directory: ${ctx.checkoutRoot} is no git checkout: ${r.detail}`);
  return path.join(r.out, 'viewsesh', 'local-mac-check');
}

interface TempLayout {
  root: string;
  home: string;
  tmp: string;
  githubPath: string;
  clone: string;
}

function makeTemp(tmpRoot: string): TempLayout {
  let root: string;
  try {
    root = fs.mkdtempSync(path.join(tmpRoot, 'viewsesh-local-mac-check-'));
  } catch (e) {
    throw new LocalMacCheckError(`cannot create a temporary directory under ${tmpRoot}: ${errorText(e)}`);
  }
  const layout: TempLayout = {
    root,
    home: path.join(root, 'home'),
    tmp: path.join(root, 'tmp'),
    githubPath: path.join(root, 'github-path'),
    clone: path.join(root, 'repo'),
  };
  try {
    fs.mkdirSync(layout.home);
    fs.mkdirSync(layout.tmp);
    fs.writeFileSync(layout.githubPath, '');
  } catch (e) {
    const cleanup = removeTemp(root);
    throw new LocalMacCheckError(`cannot prepare the temporary directory ${root}: ${errorText(e)}${cleanup ? `; ${cleanup}` : ''}`);
  }
  return layout;
}

/** Removes the temporary directory; returns a description of the failure, or undefined. */
function removeTemp(root: string): string | undefined {
  try {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 });
    return undefined;
  } catch (e) {
    return `could not remove the temporary directory ${root}: ${errorText(e)}`;
  }
}

/** Reads the directories the last stage wrote to the GITHUB_PATH file, then empties the file. */
function takeGithubPath(file: string): string[] {
  const text = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, '');
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

const timestamp = (now: () => Date): string => now().toISOString();

function runCheck(repo: string, ref: string, stateDirOption: string | undefined, ctx: RunContext): RunResult {
  const startedAt = ctx.now();
  const temp = makeTemp(ctx.tmpRoot);
  const env = buildChildEnv(ctx.parentEnv, { home: temp.home, tmp: temp.tmp }, ctx.platform);
  env.GITHUB_PATH = temp.githubPath;

  let fd: number;
  let state: { logPath: string; statusPath: string };
  try {
    const rev = gitOutput(ctx, ctx.checkoutRoot, ['rev-parse', 'HEAD'], env);
    const checker = rev.ok ? rev.out : `unknown (${rev.detail})`;
    const group = ctx.groupName ?? primaryGroupName(ctx, env);
    const stateDir = stateDirOption ?? defaultStateDir(ctx, env);
    state = { logPath: path.join(stateDir, 'check.log'), statusPath: path.join(stateDir, 'status.json') };
    try {
      fs.mkdirSync(stateDir, { recursive: true });
    } catch (e) {
      throw new LocalMacCheckError(`cannot create the state directory ${stateDir}: ${errorText(e)}`);
    }
    try {
      // Opened for append and closed, so an unwritable status.json (or a directory in its place) stops the run
      // before any stage while the previous run's status stays as it was until this run writes its own.
      fs.closeSync(fs.openSync(state.statusPath, 'a'));
    } catch (e) {
      throw new LocalMacCheckError(`cannot write ${state.statusPath} in the state directory: ${errorText(e)}`);
    }
    try {
      fs.writeFileSync(
        state.logPath,
        `${startedAt.toISOString()} local-mac-check: checker revision ${checker}, running as user ${ctx.userName}, group ${group}\n`,
      );
      fd = fs.openSync(state.logPath, 'a');
    } catch (e) {
      throw new LocalMacCheckError(`cannot write ${state.logPath} in the state directory: ${errorText(e)}`);
    }
  } catch (e) {
    const cleanup = removeTemp(temp.root);
    if (cleanup !== undefined && e instanceof Error) e.message = `${e.message}; ${cleanup}`;
    throw e;
  }

  const log = (line: string): void => {
    fs.writeSync(fd, `${timestamp(ctx.now)} local-mac-check: ${line}\n`);
  };

  const steps: StepResult[] = [];
  let revision: string | null = null;
  let failed: StepResult | undefined;
  let stageError: unknown;
  let current = 'clone';
  try {
    const dropped = droppedNames(ctx.parentEnv, ctx.platform);
    log(`caller variables dropped or replaced (names only): ${dropped.length > 0 ? dropped.join(', ') : 'none'}`);

    const runStage = (name: string, command: string, args: string[], cwd: string): StepResult => {
      current = name;
      log(`stage ${name} starts`);
      const started = performance.now();
      const r = spawnChild(ctx, command, args, { cwd, env: { ...env }, stdio: ['ignore', fd, fd] });
      const durationMs = Math.max(0, Math.round(performance.now() - started));
      const exitCode = typeof r.status === 'number' ? r.status : null;
      const detail = r.error !== undefined ? ` (${r.error.message})` : r.signal ? ` (signal ${r.signal})` : '';
      log(`stage ${name} ended with exit status ${exitCode ?? 'none'}${detail} after ${durationMs} ms`);
      prependPath(env, takeGithubPath(temp.githubPath), ctx.platform);
      return { name, exitCode, durationMs };
    };

    const clone = runStage('clone', 'git', ['-c', 'credential.helper=', 'clone', '--branch', ref, '--single-branch', '--', repo, temp.clone], temp.root);
    steps.push(clone);
    if (clone.exitCode === 0) {
      const head = gitOutput(ctx, temp.clone, ['rev-parse', 'HEAD'], env);
      if (head.ok) {
        revision = head.out;
        log(`cloned ${ref} at revision ${revision}`);
      } else {
        log(`cannot read the cloned revision: ${head.detail}`);
        clone.exitCode = head.status ?? null;
        failed = clone;
      }
    } else {
      failed = clone;
    }
    if (failed === undefined) {
      for (const step of ctx.steps) {
        const result = runStage(step.name, step.command, [...step.args], temp.clone);
        steps.push(result);
        if (result.exitCode !== 0) {
          failed = result;
          break;
        }
      }
    }
  } catch (e) {
    stageError = e;
  }

  const cleanup = removeTemp(temp.root);
  // An internal error (a child process that could not be started through the spawner, an unreadable GITHUB_PATH
  // file) still replaces status.json, with ok: false, so a stale passing status does not stand.
  const internal = stageError !== undefined ? `internal error in stage ${current}: ${errorText(stageError)}` : undefined;
  if (internal !== undefined && failed === undefined) {
    failed = { name: current, exitCode: null, durationMs: 0 };
    if (steps.at(-1)?.name !== current) steps.push(failed);
  }
  const ok = failed === undefined;
  const summary = ok
    ? `local-mac-check: ok: clone and ${steps.length - 1} stages passed at revision ${revision}`
    : `local-mac-check: failed: stage ${failed?.name} failed at revision ${revision ?? 'none'} with exit status ${failed?.exitCode ?? 'none'}; rerun: ${RERUN_COMMAND}`;
  const status = {
    schema: 1,
    ok,
    repo,
    ref,
    revision,
    startedAt: startedAt.toISOString(),
    finishedAt: timestamp(ctx.now),
    steps,
    failedStep: failed?.name ?? null,
    rerun: RERUN_COMMAND,
  };
  // status.json first, then any error lines, then the result line last in check.log.
  let statusError: string | undefined;
  try {
    fs.writeFileSync(state.statusPath, `${JSON.stringify(status, null, 2)}\n`);
  } catch (e) {
    statusError = `cannot write ${state.statusPath}: ${errorText(e)}`;
  }
  let logError: string | undefined;
  try {
    for (const problem of [internal, cleanup, statusError]) if (problem !== undefined) log(`error: ${problem}`);
    fs.writeSync(fd, `${summary}\n`);
  } catch (e) {
    logError = `cannot write ${state.logPath}: ${errorText(e)}`;
  } finally {
    try {
      fs.closeSync(fd);
    } catch (e) {
      logError ??= `cannot close ${state.logPath}: ${errorText(e)}`;
    }
  }
  const problems = [internal, cleanup, statusError, logError].filter((p): p is string => p !== undefined);
  // Under launchd standard error goes nowhere, so the same problems are in check.log too when it can be written.
  if (problems.length > 0) throw new LocalMacCheckError(`${problems.join('; ')}; the stages' result: ${summary}`);
  return { ok, revision, steps, failedStep: status.failedStep, logPath: state.logPath, statusPath: state.statusPath, summary };
}

function currentUserName(): string {
  try {
    return os.userInfo().username;
  } catch (e) {
    return `unknown (${errorText(e)})`;
  }
}

/**
 * Runs the check (REQ-BLD-240): clones `ref` (main) of `repo` into a new
 * temporary directory under `tmpRoot` (the OS temporary directory), runs
 * `steps` (DEFAULT_STEPS) there, writes check.log and status.json in
 * `stateDir`, and removes the temporary directory. Throws LocalMacCheckError
 * on an error of the command itself, such as a state directory it cannot
 * create or write.
 */
export function runLocalMacCheck(options: RunOptions): RunResult {
  return runCheck(options.repo, options.ref ?? DEFAULT_REF, options.stateDir, {
    spawn: spawnSync as SpawnLike,
    parentEnv: options.parentEnv ?? process.env,
    steps: options.steps ?? DEFAULT_STEPS,
    tmpRoot: options.tmpRoot ?? os.tmpdir(),
    now: options.now ?? (() => new Date()),
    checkoutRoot: CHECKOUT_ROOT,
    userName: currentUserName(),
    groupName: undefined,
    platform: process.platform,
  });
}

// ------------------------------------------------------------------ launchd

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** The LaunchDaemon property list of REQ-BLD-241 and its install, load and unload commands. */
export function renderLaunchd(options: LaunchdOptions): LaunchdRender {
  const { hour, minute } = options;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError(`renderLaunchd: ${hour}:${minute} is no 24-hour time`);
  }
  const dirs: string[] = [];
  for (const dir of options.pathDirs) {
    if (dir !== '' && !SYSTEM_PATH_DIRS.includes(dir) && !dirs.includes(dir)) dirs.push(dir);
  }
  const pathValue = [...dirs, ...SYSTEM_PATH_DIRS].join(':');
  const str = (value: string): string => `<string>${escapeXml(value)}</string>`;
  const program = [options.nodePath, options.npmCliPath, 'run', 'ci:local-mac-check', '--', '--state-dir', options.stateDir];
  const plist = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
    '  <key>Label</key>',
    `  ${str(LAUNCHD_LABEL)}`,
    '  <key>UserName</key>',
    `  ${str(options.user)}`,
    '  <key>GroupName</key>',
    `  ${str(options.group)}`,
    '  <key>ProgramArguments</key>',
    '  <array>',
    ...program.map((arg) => `    ${str(arg)}`),
    '  </array>',
    '  <key>WorkingDirectory</key>',
    `  ${str(options.repoRoot)}`,
    '  <key>EnvironmentVariables</key>',
    '  <dict>',
    '    <key>HOME</key>',
    `    ${str(`/Users/${options.user}`)}`,
    '    <key>PATH</key>',
    `    ${str(pathValue)}`,
    '  </dict>',
    '  <key>StartCalendarInterval</key>',
    '  <dict>',
    '    <key>Hour</key>',
    `    <integer>${hour}</integer>`,
    '    <key>Minute</key>',
    `    <integer>${minute}</integer>`,
    '  </dict>',
    '</dict>',
    '</plist>',
    '',
  ].join('\n');
  return {
    plist,
    installCommands: [`sudo install -m 644 -o root -g wheel <file> ${DAEMON_PLIST_PATH}`, `sudo launchctl bootstrap system ${DAEMON_PLIST_PATH}`],
    removeCommand: `sudo launchctl bootout system/${LAUNCHD_LABEL}`,
  };
}

/** The first folder on `pathValue` that holds `tool`, or undefined. */
function folderOnPath(tool: string, pathValue: string, platform: NodeJS.Platform): string | undefined {
  const exts = platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  return pathValue
    .split(pathSeparator(platform))
    .filter((dir) => dir !== '')
    .find((dir) => exts.some((ext) => fs.existsSync(path.join(dir, tool + ext))));
}

// ------------------------------------------------------------------ options

const VALUE_OPTIONS = ['--repo', '--ref', '--state-dir', '--at', '--user', '--group', '--repo-root', '--python-dir'];
const FLAG_OPTIONS = ['--print-launchd', '--help'];
const RUN_ONLY = ['--repo', '--ref'];
const PRINT_ONLY = ['--at', '--user', '--group', '--repo-root', '--python-dir'];

const NAME_FORM = 'a plain short name matching ^[a-z][a-z0-9_-]{0,31}$, other than root';
const POSIX_DIR_FORM = 'an absolute POSIX path of letters, digits, ., _, - and /';
const FORMS: Record<string, string> = {
  '--repo': 'an https:// URL or an absolute local path',
  '--ref': 'a branch or tag name of letters, digits, ., _, / and - that starts with a letter or digit',
  '--state-dir': 'an absolute path',
  '--at': 'a 24-hour time HH:MM',
  '--user': NAME_FORM,
  '--group': NAME_FORM,
  '--repo-root': POSIX_DIR_FORM,
  '--python-dir': POSIX_DIR_FORM,
};

class UsageError extends Error {}

/** Each option given, at most once, with its value (`true` for a flag). */
function parseOptions(argv: string[]): Map<string, string | true> {
  const seen = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? '';
    const isFlag = FLAG_OPTIONS.includes(token);
    if (!isFlag && !VALUE_OPTIONS.includes(token)) {
      throw new UsageError(token.startsWith('-') ? `unknown option ${token}` : `unexpected argument ${JSON.stringify(token)}`);
    }
    if (seen.has(token)) throw new UsageError(`${token} is given more than once; give it at most once`);
    if (isFlag) {
      seen.set(token, true);
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined) throw new UsageError(`${token} needs a value: ${FORMS[token]}`);
    seen.set(token, value);
    i++;
  }
  return seen;
}

const REF_FORM = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const AT_FORM = /^([01][0-9]|2[0-3]):([0-5][0-9])$/;
const SHORT_NAME = /^[a-z][a-z0-9_-]{0,31}$/;
const POSIX_DIR = /^\/[A-Za-z0-9._/-]*$/;
/** Groups other accounts belong to; the job's account needs a primary group of its own (D2f16-013). */
const SHARED_GROUPS = ['staff', 'admin', 'wheel', 'everyone'];

const refused = (option: string, value: string, form: string | undefined = FORMS[option]): UsageError =>
  new UsageError(`${option} ${JSON.stringify(value)} is refused: expected ${form}`);

/** The value given for a value option, or undefined when the option is absent. */
function optionValue(options: Map<string, string | true>, option: string): string | undefined {
  const value = options.get(option);
  return typeof value === 'string' ? value : undefined;
}

/** The run options, checked against the forms of Design, "Local macOS check". */
function runOptions(options: Map<string, string | true>): { repo: string; ref: string; stateDir: string | undefined } {
  for (const option of PRINT_ONLY) {
    if (options.has(option)) throw new UsageError(`${option} applies only with --print-launchd`);
  }
  const get = (option: string): string | undefined => optionValue(options, option);
  const repo = get('--repo') ?? DEFAULT_REPO;
  if (!(repo.startsWith('https://') || (path.isAbsolute(repo) && !repo.startsWith('-')))) throw refused('--repo', repo);
  const ref = get('--ref') ?? DEFAULT_REF;
  if (!REF_FORM.test(ref)) throw refused('--ref', ref);
  const stateDir = get('--state-dir');
  if (stateDir !== undefined && !path.isAbsolute(stateDir)) throw refused('--state-dir', stateDir);
  return { repo, ref, stateDir };
}

interface PrintOptions {
  hour: number;
  minute: number;
  user: string;
  group: string;
  repoRoot: string;
  stateDir: string;
  pythonDir: string;
}

/** The print options, checked against the forms of Design, "Scheduled job and its account". */
function printOptions(options: Map<string, string | true>): PrintOptions {
  for (const option of RUN_ONLY) {
    if (options.has(option)) {
      throw new UsageError(`${option} cannot be combined with --print-launchd: the scheduled job always tests ${DEFAULT_REF} of ${DEFAULT_REPO}`);
    }
  }
  const get = (option: string): string | undefined => optionValue(options, option);
  const at = get('--at') ?? DEFAULT_AT;
  const time = AT_FORM.exec(at);
  if (time === null) throw refused('--at', at);
  const name = (option: string, fallback: string): string => {
    const value = get(option) ?? fallback;
    if (value === 'root' || !SHORT_NAME.test(value)) throw refused(option, value);
    return value;
  };
  const dir = (option: string, fallback: string): string => {
    const value = get(option) ?? fallback;
    if (!POSIX_DIR.test(value)) throw refused(option, value, POSIX_DIR_FORM);
    return value;
  };
  const user = name('--user', DEFAULT_USER);
  const group = name('--group', user);
  if (SHARED_GROUPS.includes(group)) {
    throw new UsageError(
      `--group ${JSON.stringify(group)} is refused: ${SHARED_GROUPS.join(', ')} are shared groups; give the account a primary group of its own (by default the --user name)`,
    );
  }
  const repoRoot = dir('--repo-root', `/Users/${user}/viewsesh`);
  const stateDir = dir('--state-dir', `${repoRoot}/.git/viewsesh/local-mac-check`);
  const pythonDir = dir('--python-dir', `/Users/${user}/.local/bin`);
  return { hour: Number(time[1]), minute: Number(time[2]), user, group, repoRoot, stateDir, pythonDir };
}

// ------------------------------------------------------------------ main

/** The CLI: returns the exit status (0, 1 or 2). */
export function main(argv: string[], deps: MainDeps = {}): number {
  const out = deps.stdout ?? ((text: string) => void process.stdout.write(text));
  const err = deps.stderr ?? ((text: string) => void process.stderr.write(text));
  let options: Map<string, string | true>;
  try {
    options = parseOptions(argv);
    if (options.has('--help')) {
      out(USAGE);
      return 0;
    }
    if (options.has('--print-launchd')) return printLaunchd(printOptions(options), deps, out, err);
    return runFromCli(runOptions(options), deps, out, err);
  } catch (e) {
    if (e instanceof UsageError) {
      err(`ci:local-mac-check: ${e.message} (see --help)\n`);
      return 2;
    }
    throw e;
  }
}

function printLaunchd(o: PrintOptions, deps: MainDeps, out: (text: string) => void, err: (text: string) => void): number {
  const platform = process.platform;
  const hostEnv = deps.parentEnv ?? process.env;
  const nodePath = deps.nodePath ?? process.execPath;
  const npmCliPath = deps.npmCliPath ?? hostEnv.npm_execpath;
  if (npmCliPath === undefined || npmCliPath === '') {
    err(`ci:local-mac-check: npm_execpath is unset, so the npm CLI script is unknown; print through ${RERUN_COMMAND} -- --print-launchd\n`);
    return 2;
  }
  const gitDir = deps.gitDir ?? folderOnPath('git', lookup(hostEnv, 'PATH', platform) ?? '', platform);
  if (gitDir === undefined) {
    err('ci:local-mac-check: git is on no folder of PATH; the plist PATH needs its folder\n');
    return 2;
  }
  const r = renderLaunchd({
    nodePath,
    npmCliPath,
    user: o.user,
    group: o.group,
    repoRoot: o.repoRoot,
    stateDir: o.stateDir,
    pathDirs: [path.dirname(nodePath), gitDir, o.pythonDir],
    hour: o.hour,
    minute: o.minute,
  });
  out(r.plist);
  err(`${[...r.installCommands, r.removeCommand].join('\n')}\n`);
  return 0;
}

function runFromCli(
  o: { repo: string; ref: string; stateDir: string | undefined },
  deps: MainDeps,
  out: (text: string) => void,
  err: (text: string) => void,
): number {
  const uid = deps.uid ?? (typeof process.getuid === 'function' ? process.getuid() : undefined);
  if (uid === 0) {
    err('ci:local-mac-check: refusing to run as root (uid 0): no stage needs root, and the code of main must not have it; run as the dedicated account\n');
    return 2;
  }
  let result: RunResult;
  try {
    result = runCheck(o.repo, o.ref, o.stateDir, {
      spawn: deps.spawn ?? (spawnSync as SpawnLike),
      parentEnv: deps.parentEnv ?? process.env,
      steps: deps.steps ?? DEFAULT_STEPS,
      tmpRoot: deps.tmpRoot ?? os.tmpdir(),
      now: deps.now ?? (() => new Date()),
      checkoutRoot: deps.checkoutRoot ?? CHECKOUT_ROOT,
      userName: deps.userName ?? currentUserName(),
      groupName: deps.groupName,
      platform: process.platform,
    });
  } catch (e) {
    err(`ci:local-mac-check: ${errorText(e)}\n`);
    return e instanceof LocalMacCheckError ? e.exitCode : 2;
  }
  if (result.ok) {
    out(`${result.summary}\n`);
    return 0;
  }
  err(`${result.summary}\n`);
  return 1;
}

if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2));
}
