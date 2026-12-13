// Public API and main command dispatcher for @viewsesh/cli (RFC-0001 REQ-CLI-001..028; RFC-0013 REQ-CLI-100..113; agents/rules/cli.md CLI-1..6).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as core from '@viewsesh/core';
import { collectDiagnostics, isSqliteLockError, listLibrarySessions, probeLibrary, readSessionRecords } from './library.ts';
import { checkLibraryLocation, type LocationCheckDeps, readCliSettings, resolveCliPaths } from './location.ts';
import { defaultStdioFlags, EXIT_CODE, type ExitCode, formatTerminalText, resolveExitCode, serializeSafeJsonLine, writeStderr, writeStdout } from './output.ts';

export * from './library.ts';
export * from './location.ts';
export * from './output.ts';

export const CLI_VERSION = '0.0.0';
export const JSONL_SCHEMA_VERSION = 1 as const;

type Ro<T> = Readonly<T>;
type Io1 = Ro<{ stdout: (text: string) => void; stdoutBytes?: (bytes: Uint8Array) => void; stderr: (text: string) => void }>;
type Io2 = Ro<{ stdoutIsTTY: boolean; stderrIsTTY: boolean; env: Ro<Record<string, string | undefined>>; cwd: string; homedir: string }>;
type Io3 = Ro<{ platform: core.Platform; flavour?: core.BuildFlavour; version?: string; buildHash?: string }>;
export type CliIo = Io1 & Io2 & Io3 & Ro<{ locationDeps?: LocationCheckDeps; loggerFsOps?: core.LoggerFsOps; targetSchemaVersion?: number; now?: () => Date }>;
type Command = 'ingest' | 'list' | 'show' | 'diagnostics';
type BoolKey = 'quiet' | 'debug' | 'noColor' | 'json' | 'raw' | 'allowSynced' | 'migrate' | 'help';
type ParseOk = Ro<{ kind: 'ok'; command: Command; positionals: readonly string[]; custodian?: string; library?: string; waitSeconds: number }> &
  Record<BoolKey, boolean>;
type ParseResult = ParseOk | Ro<{ kind: 'help'; command?: Command }> | Ro<{ kind: 'version' }> | Ro<{ kind: 'error'; message: string }>;

const SLEEP_ARR = new Int32Array(new SharedArrayBuffer(4));
const COMMANDS = new Set<Command>(['ingest', 'list', 'show', 'diagnostics']);
const BOOL_MAP = new Map<string, BoolKey>(
  '--help:help -h:help --quiet:quiet -q:quiet --debug:debug --no-color:noColor --json:json --raw:raw --allow-synced:allowSynced --migrate:migrate'
    .split(' ')
    .map((s) => s.split(':') as [string, BoolKey]),
);
const USAGE: Record<Command | 'root', string> = {
  root: 'Usage: viewsesh <ingest|list|show|diagnostics> [options]\n\nGlobal flags: --help, -h, --version, --quiet, -q, --debug, --no-color, --library <dir>\n',
  ingest: 'Usage: viewsesh ingest <path> [--library <dir>] [--custodian <text>] [--wait <seconds>] [--allow-synced] [--migrate] [--json]\n',
  list: 'Usage: viewsesh list [--library <dir>] [--json] [--wait <seconds>] [--allow-synced] [--migrate]\n',
  show: 'Usage: viewsesh show <selector> [--library <dir>] [--json | --raw] [--wait <seconds>] [--allow-synced] [--migrate]\n',
  diagnostics: 'Usage: viewsesh diagnostics [--library <dir>] [--json]\n',
};

function parseArgs(argv: readonly string[]): ParseResult {
  const err = (message: string): ParseResult => ({ kind: 'error', message });
  if (argv.length === 0) return err('Missing command. Run with --help for usage.');
  const f: Record<BoolKey, boolean> = { quiet: false, debug: false, noColor: false, json: false, raw: false, allowSynced: false, migrate: false, help: false };
  let [command, custodian, library, waitSeconds, version]: [Command | undefined, string | undefined, string | undefined, number, boolean] = [
    undefined,
    undefined,
    undefined,
    0,
    false,
  ];
  const positionals: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i] ?? '';
    const bk = BOOL_MAP.get(a);
    if (bk) f[bk] = true;
    else if (a === '--version' && !command) version = true;
    else if (a === '--custodian' || a.startsWith('--custodian=')) {
      const v = a === '--custodian' ? argv[++i] : a.slice(12);
      if (v === undefined) return err('Missing value for --custodian');
      custodian = v;
    } else if (a === '--library' || a.startsWith('--library=')) {
      const v = a === '--library' ? argv[++i] : a.slice(10);
      if (!v) return err('Missing value for --library');
      library = v;
    } else if (a === '--wait' || a.startsWith('--wait=')) {
      const v = a === '--wait' ? argv[++i] : a.slice(7);
      const n = v !== undefined && v.trim() !== '' ? Number(v) : Number.NaN;
      if (!Number.isFinite(n) || n < 0) return err(`Invalid --wait value: ${v ?? ''}`);
      waitSeconds = n;
    } else if (a.startsWith('-')) return err(`Unknown flag: ${a}`);
    else if (!command) {
      if (!COMMANDS.has(a as Command)) return err(`Unknown command: ${a}`);
      command = a as Command;
    } else positionals.push(a);
  }
  if (f.help) return { kind: 'help', command };
  if (version) return { kind: 'version' };
  if (!command) return err('Missing command. Run with --help for usage.');
  if (f.raw && (command !== 'show' || f.json)) return err('--raw is valid only on show without --json');
  if (custodian !== undefined && command !== 'ingest') return err('--custodian is valid only on ingest');
  if ((f.allowSynced || f.migrate) && command === 'diagnostics') return err('Library flag is not valid for diagnostics');
  if ((command === 'ingest' || command === 'show') && positionals.length !== 1) return err(`Command ${command} requires one argument`);
  if ((command === 'list' || command === 'diagnostics') && positionals.length > 0) return err(`Unexpected argument for ${command}`);
  return { kind: 'ok', command, positionals, custodian, library, waitSeconds, ...f };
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
          return isDir ? core.ingestDirectory(store, ingestTargetAbs, iOpt) : core.ingestFile(store, ingestTargetAbs, iOpt);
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
    return isSqliteLockError(err) ? done(EXIT_CODE.LOCK_TIMEOUT, lockMsg()) : done(EXIT_CODE.FAILURE, 'Unexpected CLI failure');
  } finally {
    const logPath = logger.currentFilePath;
    await logger.close().catch(() => undefined);
    if (runState.code !== EXIT_CODE.OK && runState.code !== EXIT_CODE.USAGE && logPath) writeErr(`Log: ${logPath}`);
  }
}
