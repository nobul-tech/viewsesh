// Pure Electron main-process bootstrap with ZERO node:sqlite or node:crypto imports
// (RFC-0001 REQ-STO-001, 003, 004, 006..009, 054..056; REQ-SEC-008, 017, 019, 020, 031, 032, 350; RFC-0013 REQ-PTH-009..011, REQ-SEC-500).
import fs from 'node:fs/promises';
import path from 'node:path';
import { createProductLogger, type ProductLogger, resolveLogDirectory } from '@viewsesh/core/logging';
import { type BuildFlavour, type Platform, type ResolvedPaths, resolvePaths, writeFileAtomic } from '@viewsesh/core/paths';
import * as sec from './security.ts';
import { createUpdateScheduler, type EffectiveUpdateMode } from './update-scheduler.ts';
import { buildApplicationMenuTemplate, type MenuItemSpec, type ShellLike } from './window-menu.ts';

export type MainBootstrapDeps = Readonly<{
  platform: Platform;
  homedir: string;
  env: Readonly<Record<string, string | undefined>>;
  argv: readonly string[];
  flavour: BuildFlavour;
  sourceRoot?: string;
  rendererRootDir: string;
  appVersion: string;
  buildHash: string;
  globalTarget: Record<string, unknown>;
  app: sec.AppEventsLike & { setPath(name: string, value: string): void; exit(code: number): void };
  menu: { setApplicationMenu(template: readonly MenuItemSpec[]): void };
  protocol: sec.ElectronProtocolLike;
  session: sec.ElectronSessionLike;
  shell: ShellLike;
  crashReporter: sec.CrashReporterLike;
  createMainWindow: () => void;
  onCommand?: (commandId: string) => void;
  onNetworkBlocked?: (entry: sec.NetworkBlockLogEntry) => void;
  onNetworkGlobalBlocked?: (globalName: string) => void;
  mkdir?: (dir: string, options: { recursive: true; mode: number }) => Promise<unknown>;
  updates?: Omit<
    Parameters<typeof createUpdateScheduler>[0],
    'runningVersion' | 'buildHash' | 'platform' | 'flavour' | 'userDataDir' | 'cacheDir' | 'env' | 'initialMode'
  >;
}>;
export type MainBootstrapResult = Readonly<{
  exited: boolean;
  exitCode: number;
  paths?: ResolvedPaths;
  userDataDir?: string;
  sessionDataDir?: string;
  logDirectory?: string;
  launchArgs?: readonly string[];
  logger?: ProductLogger;
  shell?: ShellLike;
  blockedRequests?: readonly sec.NetworkBlockLogEntry[];
  blockedGlobals?: readonly string[];
  updateScheduler?: ReturnType<typeof createUpdateScheduler>;
  updateMode?: EffectiveUpdateMode;
}>;

async function readJsonObject(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = JSON.parse(await fs.readFile(filePath, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('REQ-STO-051: settings.json must hold a JSON object.');
    return parsed as Record<string, unknown>;
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return null;
    throw err;
  }
}

/** Atomically updates `settings.json` via `writeFileAtomic`, preserving unknown keys (REQ-STO-008, 009, 050). @pre Absolute `settingsFile`. @post Merges `patch` and writes atomically. @undefinedBehaviour Propagates parse errors on corrupt files (REQ-STO-051, 052). */
export async function updateSettingsFile(
  settingsFile: string,
  patch: Readonly<Record<string, unknown>>,
  platform?: Platform,
): Promise<Record<string, unknown>> {
  const merged: Record<string, unknown> = { v: 1, ...(await readJsonObject(settingsFile)), ...patch };
  await writeFileAtomic(settingsFile, `${JSON.stringify(merged, null, 2)}\n`, { platform });
  return merged;
}

/** Bootstraps the main process in strict security order without opening `viewsesh.db` (REQ-STO-001, 003, 004, 006..009, 054..056; REQ-SEC-008, 017, 019, 020, 031, 032, 350; REQ-PTH-009..011, REQ-SEC-500). @pre Injected Electron primitives. @post Exits on release debug switches; else creates config/sessionData dirs (0o700), sets userData/sessionData, wires launch/network/shell guards, menu, protocol, session, and opens window. @undefinedBehaviour None. */
export async function bootstrapMainProcess(deps: MainBootstrapDeps): Promise<MainBootstrapResult> {
  const [blockedRequests, blockedGlobals]: [sec.NetworkBlockLogEntry[], string[]] = [[], []];
  sec.blockNetworkGlobals(deps.globalTarget, (name) => {
    blockedGlobals.push(name);
    deps.onNetworkGlobalBlocked?.(name);
  });
  if (sec.hasForbiddenDebugSwitch(deps.argv, deps.flavour) !== null) {
    deps.app.exit(1);
    return { exited: true, exitCode: 1, blockedRequests, blockedGlobals };
  }
  sec.configureCrashReporter(deps.crashReporter, deps.flavour);
  const launchArgs = sec.ignoreGuiLaunchPaths(deps.argv, false);
  sec.attachGuiLaunchGuards(deps.app);
  const pathOpts = { platform: deps.platform, homedir: deps.homedir, env: deps.env, flavour: deps.flavour, sourceRoot: deps.sourceRoot };
  const basePaths = resolvePaths(pathOpts);
  const joinPath = deps.platform === 'win32' ? path.win32.join : path.posix.join;
  const settingsObj = await readJsonObject(joinPath(basePaths.config, 'settings.json'));
  const settingsLibraryPath = typeof settingsObj?.library === 'string' && settingsObj.library.length > 0 ? settingsObj.library : undefined;
  const paths = settingsLibraryPath ? resolvePaths({ ...pathOpts, settingsLibraryPath }) : basePaths;
  const sessionDataDir = joinPath(paths.cache, 'chromium');
  const mkdir = deps.mkdir ?? ((dir, opts) => fs.mkdir(dir, opts));
  await mkdir(paths.config, { recursive: true, mode: 0o700 });
  await mkdir(sessionDataDir, { recursive: true, mode: 0o700 });
  deps.app.setPath('userData', paths.config);
  deps.app.setPath('sessionData', sessionDataDir);
  const logDirectory = resolveLogDirectory({ kind: 'state', stateDir: paths.state }, deps.platform);
  const logger = createProductLogger({
    proc: 'main',
    target: { kind: 'state', stateDir: paths.state },
    appVersion: deps.appVersion,
    buildHash: deps.buildHash,
    platform: deps.platform,
  });
  const safeShell = sec.createSafeShell(deps.shell);
  sec.registerAppProtocol(deps.protocol, deps.rendererRootDir);
  sec.hardenSession(deps.session, (entry) => {
    blockedRequests.push(entry);
    deps.onNetworkBlocked?.(entry);
  });
  deps.menu.setApplicationMenu(
    buildApplicationMenuTemplate({
      platform: deps.platform,
      flavour: deps.flavour,
      onCommand: deps.onCommand ?? (() => {}),
      shell: safeShell,
      getLogDirectory: () => logDirectory,
    }),
  );
  const initialMode =
    settingsObj?.updates === 'automatic' || settingsObj?.updates === 'notify' || settingsObj?.updates === 'off' ? settingsObj.updates : 'automatic';
  const updateScheduler = deps.updates
    ? createUpdateScheduler({
        ...deps.updates,
        runningVersion: deps.appVersion,
        buildHash: deps.buildHash,
        platform: deps.platform,
        flavour: deps.flavour,
        userDataDir: paths.config,
        cacheDir: paths.cache,
        env: deps.env,
        initialMode,
      })
    : undefined;
  deps.createMainWindow();
  return {
    exited: false,
    exitCode: 0,
    paths,
    userDataDir: paths.config,
    sessionDataDir,
    logDirectory,
    launchArgs,
    logger,
    shell: safeShell,
    blockedRequests,
    blockedGlobals,
    ...(updateScheduler ? { updateScheduler, updateMode: updateScheduler.getEffectiveMode() } : {}),
  };
}
