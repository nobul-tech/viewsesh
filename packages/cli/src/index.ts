// Public API and main command dispatcher for @viewsesh/cli (RFC-0001 REQ-CLI-001..028; RFC-0013 REQ-CLI-100..113; agents/rules/cli.md CLI-1..6).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as core from '@viewsesh/core';
import { parseShownVersionSpecs, runExportCommand } from './commands-export.ts';
import { runSearchCommand } from './commands-search.ts';
import { parseExpectLogHead, runVerifyCommand } from './commands-verify.ts';
import {
  CATALOGUED_SEARCH_FIELDS,
  collectDiagnostics,
  indexRecordsIntoFts,
  isSqliteLockError,
  listLibrarySessions,
  probeLibrary,
  readSessionRecords,
} from './library.ts';
import { checkLibraryLocation, type LocationCheckDeps, readCliSettings, resolveCliPaths } from './location.ts';
import { defaultStdioFlags, EXIT_CODE, type ExitCode, formatTerminalText, resolveExitCode, serializeSafeJsonLine, writeStderr, writeStdout } from './output.ts';

export * from './commands-export.ts';
export * from './commands-search.ts';
export * from './commands-verify.ts';
export * from './library.ts';
export * from './location.ts';
export * from './output.ts';

export const CLI_VERSION = '0.0.0';
export const JSONL_SCHEMA_VERSION = 1 as const;

type Ro<T> = Readonly<T>;
type Io1 = Ro<{ stdout: (text: string) => void; stdoutBytes?: (bytes: Uint8Array) => void; stderr: (text: string) => void }>;
type Io2 = Ro<{ stdoutIsTTY: boolean; stderrIsTTY: boolean; env: Ro<Record<string, string | undefined>>; cwd: string; homedir: string }>;
type Io3 = Ro<{ platform: core.Platform; flavour?: core.BuildFlavour; version?: string; buildHash?: string }>;
export type CliIo = Io1 &
  Io2 &
  Io3 &
  Ro<{ locationDeps?: LocationCheckDeps; loggerFsOps?: core.LoggerFsOps; exportFsOps?: core.ExportFsOps; targetSchemaVersion?: number; now?: () => Date }>;
type ExportLogStage = 'init' | 'mkdir' | 'session' | 'index-and-zip' | 'commit' | 'rename';
const normalizeExportStage = (raw: string): ExportLogStage =>
  raw.startsWith('session-') ? 'session' : raw === 'init' || raw === 'mkdir' || raw === 'index-and-zip' || raw === 'commit' || raw === 'rename' ? raw : 'init';
type Command = 'ingest' | 'list' | 'show' | 'export' | 'search' | 'verify' | 'diagnostics';
type BoolKey = 'quiet' | 'debug' | 'noColor' | 'json' | 'raw' | 'allowSynced' | 'migrate' | 'help' | 'fullRecords' | 'newest' | 'nearSpellings' | 'report';
type ParseE1 = Ro<{ format: core.ExportFormat; sessions: readonly string[]; shownVersions: readonly string[]; outDir?: string; zone: string; limit: number }>;
type ParseE2 = Ro<{ contextLines?: number; semanticFlag?: boolean; modelDir?: string; expectRoot?: string; expectLogHead?: string; manifestPath?: string }>;
type ParseOk = Ro<{ kind: 'ok'; command: Command; positionals: readonly string[]; custodian?: string; library?: string; waitSeconds: number }> &
  Record<BoolKey, boolean> &
  ParseE1 &
  ParseE2 &
  Ro<{ writeManifestPath?: string }>;
type ParseResult = ParseOk | Ro<{ kind: 'help'; command?: Command }> | Ro<{ kind: 'version' }> | Ro<{ kind: 'error'; message: string }>;

const SLEEP_ARR = new Int32Array(new SharedArrayBuffer(4));
const COMMANDS = new Set<Command>(['ingest', 'list', 'show', 'export', 'search', 'verify', 'diagnostics']);
const EXPORT_FORMATS = new Set<core.ExportFormat>(['html', 'markdown', 'json']);
const BOOL_MAP = new Map<string, BoolKey>(
  (
    '--help:help -h:help --quiet:quiet -q:quiet --debug:debug --no-color:noColor --json:json --raw:raw ' +
    '--allow-synced:allowSynced --migrate:migrate --full-records:fullRecords --newest:newest --near-spellings:nearSpellings --report:report'
  )
    .split(' ')
    .map((s) => s.split(':') as [string, BoolKey]),
);
const USAGE: Record<Command | 'root', string> = {
  root:
    'Usage: viewsesh <ingest|list|show|export|search|verify|diagnostics> [options]\n\n' +
    'Global flags: --help, -h, --version, --quiet, -q, --debug, --no-color, --library <dir>\n',
  ingest: 'Usage: viewsesh ingest <path> [--library <dir>] [--custodian <text>] [--wait <seconds>] [--allow-synced] [--migrate] [--json]\n',
  list: 'Usage: viewsesh list [--library <dir>] [--json] [--wait <seconds>] [--allow-synced] [--migrate]\n',
  show: 'Usage: viewsesh show <selector> [--library <dir>] [--json | --raw] [--wait <seconds>] [--allow-synced] [--migrate]\n',
  export:
    'Usage: viewsesh export --format <html|markdown|json> --session <selector> [--session <selector> ...] ' +
    '[--shown-version <identity>=<prefix> ...] --out <folder> [--full-records] [--zone <IANA zone>] ' +
    '[--library <dir>] [--wait <seconds>] [--allow-synced] [--migrate] [--json]\n',
  search:
    'Usage: viewsesh search <query> [--library <dir>] [--session <selector>] [--limit <n>] [--newest] [--context <1..10>] ' +
    '[--near-spellings] [--semantic | --no-semantic] [--model-dir <dir>] [--allow-synced] [--migrate] [--json]\n\n' +
    "Model sources for --model-dir: the mirror prerelease's assets, or an installed app's model directory.\n",
  verify:
    'Usage: viewsesh verify [--library <dir>] [--expect-root <sha256>] [--expect-log-head <seq:sha256>] ' +
    '[--manifest <path>] [--write-manifest <path>] [--report] [--wait <seconds>] [--allow-synced] [--migrate] [--json]\n',
  diagnostics: 'Usage: viewsesh diagnostics [--library <dir>] [--json]\n',
};

type StrKey1 = 'custodian' | 'library' | 'wait' | 'format' | 'outDir' | 'zone' | 'limit';
type StrKey = StrKey1 | 'contextLines' | 'modelDir' | 'expectRoot' | 'expectLogHead' | 'manifestPath' | 'writeManifestPath';
const STR_FLAGS = new Map<string, StrKey>(
  (
    '--custodian:custodian --library:library --wait:wait --format:format --out:outDir --zone:zone --limit:limit ' +
    '--context:contextLines --model-dir:modelDir --expect-root:expectRoot --expect-log-head:expectLogHead ' +
    '--manifest:manifestPath --write-manifest:writeManifestPath'
  )
    .split(' ')
    .map((s) => s.split(':') as [string, StrKey]),
);

function parseArgs(argv: readonly string[]): ParseResult {
  const err = (message: string): ParseResult => ({ kind: 'error', message });
  if (argv.length === 0) return err('Missing command. Run with --help for usage.');
  const f = Object.fromEntries([...new Set(BOOL_MAP.values())].map((k) => [k, false])) as Record<BoolKey, boolean>;
  const sv: Partial<Record<StrKey, string>> = {};
  let [command, version, sawSem, sawNoSem]: [Command | undefined, boolean, boolean, boolean] = [undefined, false, false, false];
  const [sessions, shownVersions, positionals]: [string[], string[], string[]] = [[], [], []];

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i] ?? '';
    const bk = BOOL_MAP.get(a);
    if (bk) f[bk] = true;
    else if (a === '--version' && !command) version = true;
    else if (a === '--semantic') sawSem = true;
    else if (a === '--no-semantic') sawNoSem = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const [name, val] = [eq === -1 ? a : a.slice(0, eq), eq === -1 ? argv[i + 1] : a.slice(eq + 1)];
      const sk = STR_FLAGS.get(name);
      if (sk || name === '--session' || name === '--shown-version') {
        if (eq === -1) i += 1;
        if (val === undefined || (name !== '--custodian' && name !== '--wait' && val === '')) return err(`Missing value for ${name}`);
        if (name === '--session') sessions.push(val);
        else if (name === '--shown-version') shownVersions.push(val);
        else if (sk) sv[sk] = val;
      } else return err(`Unknown flag: ${a}`);
    } else if (a.startsWith('-')) return err(`Unknown flag: ${a}`);
    else if (!command) {
      if (!COMMANDS.has(a as Command)) return err(`Unknown command: ${a}`);
      command = a as Command;
    } else positionals.push(a);
  }
  if (f.help) return { kind: 'help', command };
  if (version) return { kind: 'version' };
  if (!command) return err('Missing command. Run with --help for usage.');
  const waitSeconds = sv.wait === undefined ? 0 : sv.wait.trim() !== '' ? Number(sv.wait) : Number.NaN;
  if (!Number.isFinite(waitSeconds) || waitSeconds < 0) return err(`Invalid --wait value: ${sv.wait ?? ''}`);
  const format = (sv.format ?? 'html') as core.ExportFormat;
  if (sv.format !== undefined && !EXPORT_FORMATS.has(format)) return err(`Invalid --format value: ${sv.format}`);
  const limit = sv.limit === undefined ? 20 : /^\d+$/.test(sv.limit) ? Number(sv.limit) : Number.NaN;
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) return err(`Invalid --limit value (expected 1..1000): ${sv.limit ?? ''}`);
  const contextLines = sv.contextLines === undefined ? undefined : /^\d+$/.test(sv.contextLines) ? Number(sv.contextLines) : Number.NaN;
  if (contextLines !== undefined && (!Number.isInteger(contextLines) || contextLines < 1 || contextLines > 10)) {
    return err(`Invalid --context value (expected 1..10): ${sv.contextLines ?? ''}`);
  }
  const zone = sv.zone ?? 'UTC';
  if (f.raw && (command !== 'show' || f.json)) return err('--raw is valid only on show without --json');
  if (sv.custodian !== undefined && command !== 'ingest') return err('--custodian is valid only on ingest');
  if ((f.allowSynced || f.migrate) && command === 'diagnostics') return err('Library flag is not valid for diagnostics');
  const hasExp = sv.format !== undefined || sv.outDir !== undefined || shownVersions.length > 0 || f.fullRecords || sv.zone !== undefined;
  const hasSrc = sv.limit !== undefined || sv.contextLines !== undefined || f.newest || f.nearSpellings || sawSem || sawNoSem || sv.modelDir !== undefined;
  const hasVer =
    sv.expectRoot !== undefined || sv.expectLogHead !== undefined || sv.manifestPath !== undefined || sv.writeManifestPath !== undefined || f.report;
  if (hasExp && command !== 'export') return err('Export flag is valid only on export');
  if (hasSrc && command !== 'search') return err('Search flag is valid only on search');
  if (hasVer && command !== 'verify') return err('Verify flag is valid only on verify');
  if (sessions.length > 0 && command !== 'export' && command !== 'search') return err('--session is valid only on export or search');
  if (command === 'search' && sessions.length > 1) return err('search accepts at most one --session selector');
  if (sawSem && sawNoSem) return err('--semantic and --no-semantic are mutually exclusive');
  if (command === 'export') {
    if (!sv.format) return err('export requires --format <html|markdown|json>');
    if (!sv.outDir) return err('export requires --out <folder>');
    if (positionals.length > 0) return err('Unexpected argument for export (use --session <selector>)');
    if (sessions.length === 0) return err('export requires at least one --session <selector>');
    const svCheck = parseShownVersionSpecs(shownVersions);
    if (!svCheck.ok) return err(svCheck.message);
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: zone });
    } catch {
      return err(`Invalid IANA time zone: ${zone}`);
    }
  }
  if (command === 'search') {
    if (positionals.length !== 1) return err('Command search requires one query argument');
    const pq = core.parseSearchQuery(positionals[0] ?? '', CATALOGUED_SEARCH_FIELDS);
    if (!pq.ok) return err(`Refused search query: ${pq.reason}`);
  }
  if (command === 'verify') {
    if (positionals.length > 0) return err('Unexpected argument for verify');
    if (sv.expectRoot !== undefined && !core.SHA256_HEX_RE.test(sv.expectRoot)) return err(`Invalid --expect-root SHA-256 value: ${sv.expectRoot}`);
    if (sv.expectLogHead !== undefined && !parseExpectLogHead(sv.expectLogHead))
      return err(`Invalid --expect-log-head value (expected <seq>:<sha256>): ${sv.expectLogHead}`);
  }
  if ((command === 'ingest' || command === 'show') && positionals.length !== 1) return err(`Command ${command} requires one argument`);
  if ((command === 'list' || command === 'diagnostics') && positionals.length > 0) return err(`Unexpected argument for ${command}`);
  const semanticFlag = sawSem ? true : sawNoSem ? false : undefined;
  const p1 = { kind: 'ok' as const, command, positionals, custodian: sv.custodian, library: sv.library, waitSeconds, format, sessions, shownVersions };
  const p2 = { outDir: sv.outDir, zone, limit, contextLines, semanticFlag, modelDir: sv.modelDir, expectRoot: sv.expectRoot };
  return { ...p1, ...p2, expectLogHead: sv.expectLogHead, manifestPath: sv.manifestPath, writeManifestPath: sv.writeManifestPath, ...f };
}

function buildContext(version: string, buildHash: string): core.CustodyRuntimeContext {
  let osUser = 'unknown';
  try {
    osUser = os.userInfo().username || 'unknown';
  } catch {
    osUser = 'unknown';
  }
  return { osUser, host: os.hostname() || 'unknown', runtime: `node/${process.versions.node}`, toolVersion: version, buildHash };
}

function runWithLockWait<T>(waitSeconds: number, fn: () => T): T {
  const deadline = Date.now() + Math.max(0, Math.round(waitSeconds * 1000));
  for (;;) {
    try {
      return fn();
    } catch (err) {
      if (!isSqliteLockError(err) || Date.now() >= deadline) throw err;
      Atomics.wait(SLEEP_ARR, 0, 0, Math.min(25, Math.max(1, deadline - Date.now())));
    }
  }
}

/** Executes a `viewsesh` CLI invocation over `@viewsesh/core` with strict exit-code precedence, stream discipline, hostile-text escaping, and RFC-0013 location/logging guards (REQ-CLI-001..028, REQ-CLI-100..113, REQ-STO-021, REQ-STO-036, CLI-1..6).
 * @pre `argv` holds CLI arguments after executable/script; optional `overrides` overrides streams, TTY flags, env, paths, and probes. @post Parses args before opening any log, refuses `--raw` on TTY (`exit 2`, zero output), enforces location guards and exit-code precedence via `resolveExitCode`, writes results to stdout and diagnostics/errors to stderr, appends log path on non-0/non-2 exits, and returns `ExitCode`. @undefinedBehaviour Never throws uncaught exceptions; internal failures return `1`. */
export async function runCli(argv: readonly string[], overrides?: Partial<CliIo>): Promise<ExitCode> {
  const pathInputs = core.readPathInputs();
  const tty = defaultStdioFlags();
  const ioA = { stdout: (t: string) => writeStdout(t), stderr: writeStderr, stdoutIsTTY: tty.stdoutIsTTY, stderrIsTTY: tty.stderrIsTTY };
  const ioB = { env: pathInputs.env, cwd: process.cwd(), homedir: pathInputs.homedir, platform: pathInputs.platform };
  const ioC = { flavour: 'release' as core.BuildFlavour, version: CLI_VERSION, buildHash: '0'.repeat(64), targetSchemaVersion: core.CURRENT_SCHEMA_VERSION };
  const io = { ...ioA, ...ioB, ...ioC, now: () => new Date(), ...overrides };
  const emitRaw = (bytes: Uint8Array): void => {
    if (io.stdoutBytes) io.stdoutBytes(bytes);
    else if (overrides?.stdout) io.stdout(Buffer.from(bytes).toString('utf8'));
    else writeStdout(bytes);
  };
  const writeErr = (msg: string): void => io.stderr(`${formatTerminalText(msg)}\n`);
  const emit = (fn: (s: string) => void, msg: string, code: ExitCode): ExitCode => {
    fn(msg);
    return code;
  };
  const parsed = parseArgs(argv);
  if (parsed.kind === 'help') return emit(io.stdout, USAGE[parsed.command ?? 'root'], EXIT_CODE.OK);
  if (parsed.kind === 'version') return emit(io.stdout, `viewsesh ${io.version}\n`, EXIT_CODE.OK);
  if (parsed.kind === 'error') return emit(writeErr, parsed.message, EXIT_CODE.USAGE);
  if (parsed.command === 'show' && parsed.raw && io.stdoutIsTTY) return EXIT_CODE.USAGE;
  if (parsed.command === 'export') {
    const absOut = path.resolve(io.cwd, parsed.outDir ?? '');
    let outIsDir = false;
    try {
      outIsDir = fs.statSync(absOut).isDirectory();
    } catch {
      outIsDir = false;
    }
    if (!outIsDir) return emit(writeErr, `Export destination is not an existing directory: ${parsed.outDir ?? ''}`, EXIT_CODE.USAGE);
  }

  const pIn = { platform: io.platform, homedir: io.homedir, env: io.env, flavour: io.flavour, sourceRoot: io.cwd };
  const settingsRes = readCliSettings(resolveCliPaths(pIn).settingsFile);
  const settingsLib = settingsRes.kind === 'ok' ? settingsRes.library : undefined;
  const paths = resolveCliPaths({ ...pIn, settingsLibraryPath: settingsLib });
  const libraryDir = parsed.library ? path.resolve(io.cwd, parsed.library) : paths.defaultLibrary;
  const conf = settingsRes.kind === 'ok' ? settingsRes.confirmedLocations : undefined;
  const locOpts = { platform: io.platform, homedir: io.homedir, env: io.env, confirmedLocations: conf, deps: io.locationDeps };
  const loc = checkLibraryLocation(libraryDir, locOpts);
  if (parsed.command === 'diagnostics') {
    const pOpt = { targetSchemaVersion: io.targetSchemaVersion };
    const probe = loc.locationClass === 'network' ? { status: 'missing' as const } : probeLibrary(libraryDir, pOpt);
    const logDir = probe.status === 'ok' ? path.join(libraryDir, 'logs') : path.join(paths.state, 'logs');
    const d1 = { version: io.version, buildHash: io.buildHash, flavour: io.flavour, platform: io.platform, configDir: paths.config, logDir };
    const refusal = loc.locationClass === 'network' ? `network file system (${loc.fsType ?? 'unknown'})` : null;
    const d2 = { settings: settingsRes, libraryPathSha256: loc.checkedPathSha256, locationClass: loc.locationClass, locationRefusalReason: refusal, probe };
    return emit(io.stdout, serializeSafeJsonLine(collectDiagnostics({ ...d1, ...d2 })), EXIT_CODE.OK);
  }

  const logA = { proc: 'cli' as const, target: { kind: 'state' as const, stateDir: paths.state }, appVersion: io.version, buildHash: io.buildHash };
  const sink = parsed.debug ? (l: string) => io.stderr(l) : undefined;
  const logger = core.createProductLogger({ ...logA, platform: io.platform, verbose: parsed.debug, now: io.now, fsOps: io.loggerFsOps, debugSink: sink });
  const pendingLogs: Promise<unknown>[] = [];
  const queueLog = (p: Promise<unknown>): void => {
    pendingLogs.push(p.catch(() => undefined));
  };
  const runState: { code: ExitCode } = { code: EXIT_CODE.FAILURE };
  const done = (code: ExitCode, msg?: string): ExitCode => {
    if (msg) writeErr(msg);
    runState.code = code;
    return code;
  };
  const enterLibLogs = async (): Promise<void> => {
    await logger.setTarget({ kind: 'library', libraryRoot: libraryDir });
    if (io.platform === 'win32') await logger.log('library.acl-unchecked', { path_sha256: loc.checkedPathSha256 });
  };
  const lockMsg = (): string =>
    `Another viewsesh process is writing to the library (lock timeout after ${parsed.waitSeconds}s); retry or pass --wait <seconds>`;
  try {
    await logger.open();
    await logger.log('location.checked', { path_sha256: loc.checkedPathSha256, location_class: loc.locationClass });
    const pMod = io.platform === 'win32' ? path.win32 : path.posix;
    const hasAbsHomeEnv = Boolean(io.env.VIEWSESH_HOME && pMod.isAbsolute(io.env.VIEWSESH_HOME));
    const usingSettingsLib = !parsed.library && io.flavour === 'release' && !hasAbsHomeEnv;
    if (usingSettingsLib && settingsRes.kind === 'error') return done(EXIT_CODE.UNREADABLE, settingsRes.reason);
    if (loc.locationClass === 'network') {
      await logger.log('location.refused', { path_sha256: loc.checkedPathSha256, location_class: 'network' });
      return done(EXIT_CODE.UNREADABLE, `Refused library location: ${loc.reason ?? 'network file system'}`);
    }
    if (loc.locationClass === 'synced' || loc.locationClass === 'unknown') {
      if (!loc.syncedConfirmed && !parsed.allowSynced) {
        await logger.log('location.refused', { path_sha256: loc.checkedPathSha256, location_class: loc.locationClass });
        return done(EXIT_CODE.UNREADABLE, `Refused unconfirmed ${loc.locationClass} library location: sync/unknown corruption risk; pass --allow-synced`);
      }
      writeErr(`Caution: opening ${loc.locationClass} library location (sync or unknown file-system risk)`);
    }
    if (loc.outsideWindowsProfile) writeErr('Caution: library location is outside the user profile directory; ACL inherits from its parent folder');

    const dbPath = path.join(libraryDir, 'viewsesh.db');
    if (usingSettingsLib && settingsLib && !fs.existsSync(dbPath)) return done(EXIT_CODE.UNREADABLE, 'Configured library location holds no viewsesh.db');
    const pOpt = { migrate: parsed.migrate, waitSeconds: parsed.waitSeconds, targetSchemaVersion: io.targetSchemaVersion };
    const probe = probeLibrary(libraryDir, pOpt);
    const errors: { code: ExitCode; message: string }[] = [];
    if (probe.status === 'refused') errors.push({ code: probe.exitCode, message: `Cannot open library: ${probe.reason}` });

    let ingestTargetAbs = '';
    let ingestStat: fs.Stats | null = null;
    if (parsed.command === 'ingest') {
      const targetArg = parsed.positionals[0] ?? '';
      ingestTargetAbs = path.resolve(io.cwd, targetArg);
      try {
        ingestStat = fs.statSync(ingestTargetAbs);
      } catch {
        errors.push({ code: EXIT_CODE.UNREADABLE, message: `Cannot read target: ${targetArg}` });
      }
    }
    if (parsed.command === 'verify' && parsed.manifestPath !== undefined) {
      const absMan = path.resolve(io.cwd, parsed.manifestPath);
      try {
        if (!fs.statSync(absMan).isFile()) errors.push({ code: EXIT_CODE.UNREADABLE, message: `Cannot read manifest file: ${parsed.manifestPath}` });
      } catch {
        errors.push({ code: EXIT_CODE.UNREADABLE, message: `Cannot read manifest file: ${parsed.manifestPath}` });
      }
    }
    if (errors.length > 0) {
      const winner = resolveExitCode(errors.map((e) => e.code));
      const msg = errors.find((e) => e.code === winner)?.message ?? 'Cannot complete command';
      return done(winner, msg);
    }

    if (parsed.command === 'ingest' && ingestStat) {
      const [t0, ctx, custodian] = [Date.now(), buildContext(io.version, io.buildHash), parsed.custodian ?? 'unspecified'];
      const isDir = ingestStat.isDirectory();
      const res = runWithLockWait(parsed.waitSeconds, () => {
        const store = core.LibraryStore.open(dbPath);
        try {
          const iOpt = { context: ctx, custodian, libraryDir };
          const ingested = isDir ? core.ingestDirectory(store, ingestTargetAbs, iOpt) : core.ingestFile(store, ingestTargetAbs, iOpt);
          indexRecordsIntoFts(dbPath, store, ingested.records);
          return ingested;
        } finally {
          store.close();
        }
      });
      await enterLibLogs();
      await logger.log('ingest.done', { sources: res.occurrences.length, ms: Math.max(0, Date.now() - t0) });
      const ingJson = { v: JSONL_SCHEMA_VERSION, type: 'ingest', files: res.files.length, records: res.records.length, custodian };
      io.stdout(parsed.json ? serializeSafeJsonLine(ingJson) : formatTerminalText(`Ingested ${res.files.length} files, ${res.records.length} records\n`));
      return done(EXIT_CODE.OK);
    }

    if (probe.status === 'missing') return done(EXIT_CODE.UNREADABLE, 'Cannot open library: viewsesh.db not found');
    await enterLibLogs();
    if (parsed.command === 'list') {
      for (const s of listLibrarySessions(libraryDir)) {
        const txt = formatTerminalText(`${s.id}\t${s.harness}\t${s.nativeId}\t${s.recordCount}\t${s.firstTs ?? 'unknown'}\t${s.lastTs ?? 'unknown'}\n`);
        io.stdout(parsed.json ? serializeSafeJsonLine({ v: JSONL_SCHEMA_VERSION, type: 'session', ...s }) : txt);
      }
      return done(EXIT_CODE.OK);
    }
    if (parsed.command === 'export') {
      const e1 = { libraryDir, cwd: io.cwd, platform: io.platform, format: parsed.format, selectors: parsed.sessions, outDir: parsed.outDir ?? '' };
      const e2 = {
        shownVersions: parsed.shownVersions,
        fullRecords: parsed.fullRecords,
        zone: parsed.zone,
        waitSeconds: parsed.waitSeconds,
        json: parsed.json,
      };
      const onFailureLog: core.ExportOptions['onFailureLog'] = (e) => {
        const firstHash = e.partialPathHashes[0];
        const attrs = {
          stage: normalizeExportStage(e.stage),
          error: core.sanitizeLogError({ code: e.errorCode }).error,
          undeleted_count: e.partialPathHashes.length,
          ...(typeof firstHash === 'string' && core.SHA256_HEX_RE.test(firstHash) ? { partial_sha256: firstHash } : {}),
        };
        queueLog(logger.log('export.failed', attrs));
      };
      const fsOpt = io.exportFsOps ? { fsOps: io.exportFsOps } : {};
      return done(
        await runExportCommand({
          ...e1,
          ...e2,
          ...fsOpt,
          context: buildContext(io.version, io.buildHash),
          now: io.now,
          stdout: io.stdout,
          writeErr,
          onFailureLog,
        }),
      );
    }
    if (parsed.command === 'search') {
      const s1 = { libraryDir, query: parsed.positionals[0] ?? '', sessionSelector: parsed.sessions[0], limit: parsed.limit, newest: parsed.newest };
      const s2 = { nearSpellings: parsed.nearSpellings, contextLines: parsed.contextLines, semanticFlag: parsed.semanticFlag, modelDir: parsed.modelDir };
      const onSearchLog = (e: core.SearchLogEntry): void => {
        const attrs = {
          keyword_count: Math.max(0, Math.trunc(e.keywordCount)),
          semantic_count: Math.max(0, Math.trunc(e.semanticCount)),
          total_results: Math.max(0, Math.trunc(e.totalResults)),
          keyword_ms: Math.max(0, Math.round(e.keywordMs)),
          semantic_ms: Math.max(0, Math.round(e.semanticMs)),
          total_ms: Math.max(0, Math.round(e.totalMs)),
          incomplete: Boolean(e.incomplete),
        };
        queueLog(logger.log('search.completed', attrs));
      };
      return done(
        await runSearchCommand({ ...s1, ...s2, quiet: parsed.quiet, json: parsed.json, settings: settingsRes, stdout: io.stdout, writeErr, onSearchLog }),
      );
    }
    if (parsed.command === 'verify') {
      const v1 = { libraryDir, cwd: io.cwd, expectRoot: parsed.expectRoot, expectLogHead: parsed.expectLogHead, manifestPath: parsed.manifestPath };
      const v2 = { writeManifestPath: parsed.writeManifestPath, report: parsed.report, json: parsed.json, version: io.version, buildHash: io.buildHash };
      return done(await runVerifyCommand({ ...v1, ...v2, now: io.now, stdout: io.stdout, writeErr }));
    }

    const selector = parsed.positionals[0] ?? '';
    const shown = readSessionRecords(libraryDir, selector);
    if (shown.kind === 'not-found') return done(EXIT_CODE.USAGE, `Session not found: ${selector}`);
    if (shown.kind === 'ambiguous') return done(EXIT_CODE.USAGE, `Session selector is ambiguous (${shown.matches.length} matches): ${selector}`);
    const sMeta = { v: JSONL_SCHEMA_VERSION, type: 'record', sessionId: shown.session.id, harness: shown.session.harness, nativeId: shown.session.nativeId };
    for (const r of shown.records) {
      const { rawBytes: _, ...rest } = r;
      if (parsed.raw) emitRaw(r.rawBytes);
      else if (parsed.json) io.stdout(serializeSafeJsonLine({ ...sMeta, ...rest }));
      else io.stdout(formatTerminalText(`${r.seq}\t${r.kind}\t${r.role}\t${r.tsUtc ?? 'none'}\t${r.content}\n`));
    }
    return done(EXIT_CODE.OK);
  } catch (err) {
    return isSqliteLockError(err)
      ? done(EXIT_CODE.LOCK_TIMEOUT, lockMsg())
      : done(EXIT_CODE.FAILURE, err instanceof Error && err.message ? err.message : 'Unexpected CLI failure');
  } finally {
    await Promise.allSettled(pendingLogs);
    const logPath = logger.currentFilePath;
    await logger.close().catch(() => undefined);
    if (runState.code !== EXIT_CODE.OK && runState.code !== EXIT_CODE.USAGE && logPath) writeErr(`Log: ${logPath}`);
  }
}
