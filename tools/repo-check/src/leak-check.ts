// The leak check (RFC-0008 "Test isolation", REQ-BLD-214 to 217; Design, "Test
// isolation and the leak check"; RFC-0005 REQ-HRN-306 and 307; D65ce-043, D65ce-051).
// `npm run check` runs `check:leaks -- --before` first and `check:leaks -- --after`
// last. --before lists the watched places into a state file under os.tmpdir();
// --after lists them again, fails naming each path added since, fails naming each
// misnamed file in <git-common-dir>/agent-attestation/ with the command that removes
// it, reports new and old session files as information, and removes its state file.
// Apart from its own state file, the check deletes nothing.

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };

const USAGE =
  'Usage: node tools/repo-check/src/leak-check.ts --before | --after | --help\n' +
  '  --before  Record every path in the watched places (RFC-0008, "Test isolation and the leak check")\n' +
  '            in a state file under the OS temporary directory (REQ-BLD-215).\n' +
  '  --after   List the watched places again, fail naming each path added since --before (REQ-BLD-216)\n' +
  '            and each misnamed file in <git-common-dir>/agent-attestation/, and remove the state file.\n' +
  '  Exit: 0 clean, 1 findings, 2 usage error or missing or foreign state, 3 read error.\n';

const ACTION_216 =
  'Action (REQ-BLD-216): find the writer by running the suspect test files one at a time between\n' +
  '  `npm run check:leaks -- --before` and `npm run check:leaks -- --after`, each with\n' +
  '  `node --import ./tools/repo-check/src/test-isolation.ts --test <file>`;\n' +
  '  remove the file once it is known to hold no real state, and re-run `npm run check`\n' +
  '  when a harness session or another program wrote it during the run.\n';

const ACTION_306 =
  "Action (REQ-HRN-306): the session commander checks that each file holds no live session's values\n" +
  '  and removes it at once with the command shown on its line.\n';

const OLD_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const OLD_NAMES_SHOWN = 10;

// A lowercase RFC 9562 UUID followed by .json; the first group 00000000 marks a test pattern.
const SESSION_FILE = /^([0-9a-f]{8})-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.json$/;
const TEST_PATTERN_GROUP = '00000000';

// The top-level names git writes in its common directory (Design table).
const GIT_NAMES = new Set([
  'HEAD',
  'config',
  'description',
  'index',
  'packed-refs',
  'shallow',
  'hooks',
  'info',
  'logs',
  'objects',
  'refs',
  'worktrees',
  'modules',
  'lfs',
  'rr-cache',
  'rebase-apply',
  'rebase-merge',
  'sequencer',
  'COMMIT_EDITMSG',
  'TAG_EDITMSG',
  'SQUASH_MSG',
  'MERGE_MSG',
  'MERGE_MODE',
  'MERGE_RR',
  'AUTO_MERGE',
  'gc.log',
  'gc.pid',
]);
const ATTESTATION = 'agent-attestation';
const GIT_VIEWSESH = 'viewsesh';
const HOME_PLACE = 'HOME';
const VIEWSESH_DIRS_PLACE = 'viewsesh directories in ';

// The named exclusions of REQ-BLD-218 (RFC-0008 Design, "Test isolation and the leak
// check"): files that programs outside the run write to viewsesh's directories. Each
// addition they match is reported with its entry, and the check passes. Both entries
// are temporary (issue #253): they exempt the leak class this check exists for, and go
// once every active branch has merged the test-isolation module, or give way to
// attribution of each file to the run.
// LEAK-X1: a product log file (RFC-0013; the core logger's LOG_FILE_NAME_PATTERN) in a
// logs/ directory, which every run of the viewsesh CLI or app writes.
const PRODUCT_LOG = /^viewsesh-\d{4}-\d{2}-\d{2}-(?:main|utility|cli)-[1-9]\d*(?:-(?:[2-9]|[1-9]\d+))?\.jsonl$/;
// LEAK-X2: a SQLite parse worker's copy in work/viewsesh-sqlite-work-*/, which the core
// removes when the worker ends.
const SQLITE_WORK_PREFIX = 'viewsesh-sqlite-work-';

/** The REQ-BLD-218 exclusion entry an added path matches, or undefined. */
function exclusionOf(place: string, p: string): string | undefined {
  if (!place.startsWith(VIEWSESH_DIRS_PLACE)) return undefined;
  const segs = path.relative(place.slice(VIEWSESH_DIRS_PLACE.length), p).split(path.sep);
  if (segs[0] !== 'viewsesh' && segs[0] !== 'viewsesh-dev') return undefined;
  if (segs.length >= 3 && segs[segs.length - 2] === 'logs' && PRODUCT_LOG.test(segs[segs.length - 1])) return 'LEAK-X1';
  for (let i = 1; i + 2 < segs.length; i += 1) {
    if (segs[i] === 'work' && segs[i + 1].startsWith(SQLITE_WORK_PREFIX)) return 'LEAK-X2';
  }
  return undefined;
}

/** True for a name git writes in its common directory, or one of the two directories listed on their own. */
function isGitName(name: string): boolean {
  return (
    GIT_NAMES.has(name) ||
    name === ATTESTATION ||
    name === GIT_VIEWSESH ||
    name.endsWith('_HEAD') ||
    name.endsWith('.lock') ||
    name.startsWith('BISECT_') ||
    name.startsWith('fsmonitor--daemon') ||
    name.startsWith('sharedindex.')
  );
}

/** macOS .DS_Store and AppleDouble ._* files, left out in every place (D65ce-036). */
function isMacosMetadata(name: string): boolean {
  return name === '.DS_Store' || name.startsWith('._');
}

/** A failure to read a watched place (or to write the state file): exit 3 naming the path. */
class ReadError extends Error {
  readonly where: string;
  constructor(where: string, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause));
    this.where = where;
  }
}

/** A problem with the state file: exit 2 naming it. */
class StateError extends Error {}

/** This process's environment without GIT_* in any case, so git reads the repository of the working directory. */
function gitEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(key)) env[key] = value;
  }
  return env;
}

function runGit(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, env: gitEnv(), encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error !== undefined || r.status !== 0) {
    throw new ReadError(cwd, `git ${args.join(' ')} failed: ${r.error?.message ?? r.stderr.trim()}`);
  }
  return r.stdout;
}

/** The entries of `dir`, or none when it does not exist. */
function readDir(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return [];
    throw new ReadError(dir, err);
  }
}

/** Every file (every entry that is not a directory) under `dir`, recursively, without macOS metadata files. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readDir(dir)) {
    if (isMacosMetadata(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(p));
    else out.push(p);
  }
  return out;
}

/** The top-level entries of `dir` that `keep` accepts, without macOS metadata files. */
function topLevel(dir: string, keep: (name: string) => boolean = () => true): string[] {
  return readDir(dir)
    .filter((e) => !isMacosMetadata(e.name) && keep(e.name))
    .map((e) => path.join(dir, e.name));
}

/** The untracked files git does not ignore, as absolute paths. */
function untrackedFiles(root: string): string[] {
  const tokens = runGit(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all']).split('\0');
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.length < 4) continue;
    const xy = t.slice(0, 2);
    // A rename or copy entry is followed by its source path.
    if (xy.includes('R') || xy.includes('C')) i += 1;
    if (xy !== '??') continue;
    const rel = t.slice(3);
    if (isMacosMetadata(path.posix.basename(rel.replace(/\/$/, '')))) continue;
    out.push(path.join(root, ...rel.split('/')));
  }
  return out;
}

/** The directories under which viewsesh keeps its files (RFC-0013), on every OS, from the real home and the check's environment. */
function viewseshParents(home: string): string[] {
  const parents = [
    path.join(home, 'Library', 'Application Support'),
    path.join(home, 'Library', 'Caches'),
    path.join(home, '.config'),
    path.join(home, '.local', 'share'),
    path.join(home, '.local', 'state'),
    path.join(home, '.cache'),
    path.join(home, 'AppData', 'Local', 'nobul'),
  ];
  for (const key of ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME']) {
    const value = process.env[key];
    if (value !== undefined && value !== '' && path.isAbsolute(value)) parents.push(value);
  }
  const local = process.env.LOCALAPPDATA;
  if (local !== undefined && local !== '' && path.isAbsolute(local)) parents.push(path.join(local, 'nobul'));
  return [...new Set(parents.map((p) => path.resolve(p)))];
}

interface Places {
  root: string;
  commonDir: string;
  attestation: string;
  home: string;
  /** Watched place name to the absolute paths listed in it. */
  listings: Record<string, string[]>;
}

/** Lists every watched place of the repository the working directory is in. */
function listPlaces(cwd: string): Places {
  const root = fs.realpathSync.native(runGit(cwd, ['rev-parse', '--show-toplevel']).trim());
  const commonDir = path.resolve(cwd, runGit(cwd, ['rev-parse', '--git-common-dir']).trim());
  const attestation = path.join(commonDir, ATTESTATION);
  const home = os.homedir();
  const listings: Record<string, string[]> = {
    'working tree': untrackedFiles(root),
    '.viewsesh-dev': filesUnder(path.join(root, '.viewsesh-dev')),
    'common git directory': topLevel(commonDir, (name) => !isGitName(name)),
    [ATTESTATION]: filesUnder(attestation),
    [`common git directory ${GIT_VIEWSESH}`]: filesUnder(path.join(commonDir, GIT_VIEWSESH)),
    [HOME_PLACE]: topLevel(home),
  };
  for (const parent of viewseshParents(home)) {
    listings[`${VIEWSESH_DIRS_PLACE}${parent}`] = [...filesUnder(path.join(parent, 'viewsesh')), ...filesUnder(path.join(parent, 'viewsesh-dev'))];
  }
  for (const key of Object.keys(listings)) listings[key].sort();
  return { root, commonDir, attestation, home, listings };
}

/** The state file for the repository at `root`: <os.tmpdir()>/viewsesh-leak-check/<first 16 hex of SHA-256(root)>.json. */
export function stateFilePath(root: string): string {
  const hex = crypto.createHash('sha256').update(root, 'utf8').digest('hex').slice(0, 16);
  return path.join(os.tmpdir(), 'viewsesh-leak-check', `${hex}.json`);
}

interface State {
  root: string;
  listings: Record<string, string[]>;
}

function readState(file: string, root: string): State {
  const retry = 'run `npm run check`, or `npm run check:leaks -- --before` first';
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    const code = (err as { code?: unknown }).code;
    const why = code === 'ENOENT' ? 'no state file' : `cannot read the state file (${err instanceof Error ? err.message : String(err)})`;
    throw new StateError(`${why} ${file} for ${root}.\n  Action: ${retry}.`);
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (err) {
    throw new StateError(`the state file ${file} is not JSON (${err instanceof Error ? err.message : String(err)}).\n  Action: ${retry}.`);
  }
  const state = value as Partial<State> | null;
  const listings = state?.listings;
  const valid =
    typeof state === 'object' &&
    state !== null &&
    typeof state.root === 'string' &&
    typeof listings === 'object' &&
    listings !== null &&
    Object.values(listings).every((l) => Array.isArray(l) && l.every((p) => typeof p === 'string'));
  if (!valid) throw new StateError(`the state file ${file} does not hold a root and its listings.\n  Action: ${retry}.`);
  if (state.root !== root) {
    throw new StateError(`the state file ${file} was recorded for ${state.root}, not for ${root}.\n  Action: ${retry} in ${root}.`);
  }
  return { root: state.root, listings: listings as Record<string, string[]> };
}

/** The command that removes `file` on this OS, its path quoted. */
function removeCommand(file: string): string {
  if (process.platform === 'win32') return `Remove-Item -LiteralPath '${file.replaceAll("'", "''")}'`;
  return `rm -- '${file.replaceAll("'", "'\\''")}'`;
}

function runBefore(cwd: string, out: (s: string) => void): number {
  const places = listPlaces(cwd);
  const file = stateFilePath(places.root);
  const state: State = { root: places.root, listings: places.listings };
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
  } catch (err) {
    throw new ReadError(file, err);
  }
  const count = Object.values(places.listings).reduce((n, l) => n + l.length, 0);
  out(`check:leaks --before: recorded ${count} paths in ${file}\n`);
  return 0;
}

function runAfter(cwd: string, out: (s: string) => void, err: (s: string) => void): number {
  const root = fs.realpathSync.native(runGit(cwd, ['rev-parse', '--show-toplevel']).trim());
  const file = stateFilePath(root);
  const state = readState(file, root);
  const places = listPlaces(cwd);

  const errors: string[] = [];
  const info: string[] = [];
  let added216 = 0;

  // REQ-HRN-306: every misnamed file in agent-attestation, present before the run or not.
  const misnamed = new Set<string>();
  const oldSessions: string[] = [];
  const now = Date.now();
  for (const p of places.listings[ATTESTATION]) {
    const inTop = path.dirname(p) === places.attestation;
    const m = inTop ? SESSION_FILE.exec(path.basename(p)) : null;
    if (m === null || m[1] === TEST_PATTERN_GROUP) {
      misnamed.add(p);
      errors.push(`REQ-HRN-306 ${p}: not a <UUID>.json session file, or a test-pattern UUID; remove it with: ${removeCommand(p)}\n`);
      continue;
    }
    let mtime: number;
    try {
      mtime = fs.statSync(p).mtimeMs;
    } catch (e) {
      // A session file removed since the listing is no longer there to report.
      if ((e as { code?: unknown }).code === 'ENOENT') continue;
      throw new ReadError(p, e);
    }
    if (now - mtime > OLD_DAYS * DAY_MS) oldSessions.push(path.basename(p));
  }

  // REQ-BLD-216: every path added to a watched place since --before, except a new
  // session file (reported) and the named exclusions of REQ-BLD-218 (reported).
  let excluded = 0;
  for (const [place, paths] of Object.entries(places.listings)) {
    const before = new Set(state.listings[place] ?? []);
    for (const p of paths) {
      if (before.has(p)) continue;
      if (place === ATTESTATION && !misnamed.has(p)) {
        info.push(`REQ-BLD-216 info: ${p}: a session file added during the run; a harness session started, so this passes\n`);
        continue;
      }
      const entry = exclusionOf(place, p);
      if (entry !== undefined) {
        excluded += 1;
        info.push(`REQ-BLD-218 info: ${p}: added to ${place} during the run; temporary exclusion ${entry} (RFC-0008, issue #253), so this passes\n`);
        continue;
      }
      added216 += 1;
      const note = place === ATTESTATION ? ' (misnamed: see its REQ-HRN-306 line)' : '';
      errors.push(`REQ-BLD-216 ${p}: added to ${place} during the run${note}\n`);
    }
  }

  // REQ-HRN-307: session files last modified more than 30 days ago, as information.
  if (oldSessions.length > 0) {
    oldSessions.sort();
    const shown = oldSessions.slice(0, OLD_NAMES_SHOWN).join(', ');
    const more = oldSessions.length > OLD_NAMES_SHOWN ? `, and ${oldSessions.length - OLD_NAMES_SHOWN} more` : '';
    info.push(
      `REQ-HRN-307 info: ${oldSessions.length} session files in ${places.attestation} were last modified more than ${OLD_DAYS} days ago ` +
        `(information only; the check deletes none): ${shown}${more}\n`,
    );
  }

  try {
    fs.rmSync(file, { force: true });
  } catch (e) {
    throw new ReadError(file, e);
  }

  for (const line of info) out(line);
  if (errors.length === 0) {
    const count = Object.values(places.listings).reduce((n, l) => n + l.length, 0);
    const summary =
      excluded > 0 ? `OK, with ${excluded} addition(s) matching a named exclusion reported above` : 'OK, nothing added to the watched places since --before';
    out(`check:leaks --after: ${summary} (${count} paths listed)\n`);
    return 0;
  }
  for (const line of errors) err(line);
  if (added216 > 0) err(ACTION_216);
  if (misnamed.size > 0) err(ACTION_306);
  return 1;
}

export function runCli(argv: readonly string[], io?: CliIo, cwd: string = process.cwd()): number {
  const out = io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = io?.stderr ?? ((s: string) => process.stderr.write(s));
  if (argv.includes('--help') || argv.includes('-h')) {
    out(USAGE);
    return 0;
  }
  if (argv.length !== 1 || (argv[0] !== '--before' && argv[0] !== '--after')) {
    err(`check:leaks: expected exactly one of --before or --after, got ${argv.length === 0 ? 'none' : argv.join(' ')}.\n  Action: run with --help.\n`);
    return 2;
  }
  try {
    return argv[0] === '--before' ? runBefore(cwd, out) : runAfter(cwd, out, err);
  } catch (e) {
    if (e instanceof StateError) {
      err(`check:leaks --after (REQ-BLD-217): ${e.message}\n`);
      return 2;
    }
    if (e instanceof ReadError) {
      err(
        `check:leaks ${argv[0]} (REQ-BLD-217): cannot access ${e.where}: ${e.message}\n  Action: make ${e.where} readable (and the state directory writable), then run \`npm run check\` again.\n`,
      );
      return 3;
    }
    err(`check:leaks ${argv[0]}: internal error: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}\n  Action: report it with this output.\n`);
    return 3;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
