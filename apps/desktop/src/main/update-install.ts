// Main-process update installer: sole Electron autoUpdater importer, install routes, signedBuild check, writing-job deferral, local-only handoff (RFC-0010 REQ-UPD-007..010; REQ-SEC-308..310; RFC-0008 REQ-BLD-120).
import path from 'node:path';
import type { BuildFlavour, Platform } from '@viewsesh/core/paths';
import type { UpdateMode } from '../shared/ipc-contracts.ts';
import { buildNotifyReleaseUrl, type UpdateInstallRoute, verifyDownloadedFile } from '../updates/verify.ts';

export type InstallLayout = 'squirrel-windows' | 'macos-bundle' | 'linux-deb' | 'portable-zip';
export type AutoUpdaterLike = Readonly<{ setFeedURL(options: { url: string }): void; checkForUpdates(): void; quitAndInstall(): void }>;
export type StagedUpdate = Readonly<{
  version: string;
  stagingDir: string;
  files: readonly Readonly<{ localName: string; filePath: string; size: number; sha256: string }>[];
}>;
export type InstallActionResult = Readonly<{ status: 'installed' | 'waiting-for-writing-job' | 'refused'; reason?: string; message?: string }>;
type RouteInput = Readonly<{
  platform: Platform;
  flavour: BuildFlavour;
  signedBuild: boolean;
  installLayout: InstallLayout;
  macosLocationOk?: boolean;
  windowsSpikesPassed?: boolean;
}>;
type InstallerDeps = Readonly<{ route: UpdateInstallRoute; getEffectiveMode: () => UpdateMode; hasActiveOrQueuedWritingJob: () => boolean }> &
  Readonly<{ onWritingJobsDrained?: (cb: () => void) => void; autoUpdater?: AutoUpdaterLike; openUrl?: (url: string) => void; repository?: string }>;

function isLocalAbsolutePath(p: string): boolean {
  const isWinDrive = /^[A-Za-z]:[\\/]/.test(p);
  if (!isWinDrive && (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(p) || p.startsWith('//'))) return false;
  return isWinDrive || path.posix.isAbsolute(p);
}
/** Resolves platform install route from OS, flavour, signedBuild constant, layout, and spike gates (REQ-UPD-007). @pre Route inputs. @post Install route. @undefinedBehaviour None. */
export function resolveInstallRoute(i: RouteInput): UpdateInstallRoute {
  if (i.flavour === 'dev') return 'notify';
  if (i.platform === 'win32' && i.installLayout === 'squirrel-windows' && (i.signedBuild || i.windowsSpikesPassed === true)) return 'squirrel-windows';
  return i.platform === 'darwin' && i.installLayout === 'macos-bundle' && i.signedBuild && i.macosLocationOk === true ? 'squirrel-mac' : 'notify';
}
/** Asserts that a packaged artifact's embedded `signedBuild` constant matches configuration (REQ-BLD-120). @pre Artifact name + booleans. @post Silent on match. @undefinedBehaviour Throws on mismatch. */
export function assertSignedBuildConstant(artifactName: string, expected: boolean, observed: boolean): void {
  if (expected !== observed)
    throw new Error(`REQ-BLD-120: signedBuild mismatch for ${artifactName} (expected ${String(expected)}, observed ${String(observed)}).`);
}
const resolveAutoUpdater = async (injected?: AutoUpdaterLike): Promise<AutoUpdaterLike> => injected ?? (await import('electron')).autoUpdater;
/** Creates the main-process installer coordinating writing-job deferral, re-verification, local-only autoUpdater handoff, and notify URL opening (REQ-UPD-008..010, REQ-SEC-308..310). @pre Installer deps. @post Installer facade. @undefinedBehaviour None. */
export function createUpdateInstaller(deps: InstallerDeps) {
  let [staged, waitingForDrain, drainCancelled]: [StagedUpdate | null, boolean, boolean] = [null, false, false];
  let inFlight: Promise<InstallActionResult> | null = null;
  const runInstall = async (isQuit: boolean): Promise<InstallActionResult> => {
    if (deps.route === 'notify') return { status: 'refused', reason: 'notify-route' };
    if (deps.getEffectiveMode() !== 'automatic') return { status: 'refused', reason: 'mode-not-automatic' };
    if (!staged?.files.length) return { status: 'refused', reason: 'no-staged-update' };
    if (!isLocalAbsolutePath(staged.stagingDir)) return { status: 'refused', reason: 'network-feed-forbidden' };
    if (deps.hasActiveOrQueuedWritingJob()) {
      if (!waitingForDrain && !isQuit && deps.onWritingJobsDrained) {
        [waitingForDrain, drainCancelled] = [true, false];
        deps.onWritingJobsDrained(() => {
          waitingForDrain = false;
          if (!drainCancelled && staged && deps.getEffectiveMode() === 'automatic') void applyInstall(false);
        });
      }
      return { status: 'waiting-for-writing-job', message: 'Waiting for active writing jobs to finish before restarting to install the update.' };
    }
    for (const f of staged.files) {
      const check = await verifyDownloadedFile(f.filePath, f.size, f.sha256);
      if (!check.ok) return { status: 'refused', reason: check.code };
    }
    const updater = await resolveAutoUpdater(deps.autoUpdater);
    updater.setFeedURL({ url: staged.stagingDir });
    updater.checkForUpdates();
    updater.quitAndInstall();
    return { status: 'installed' };
  };
  const applyInstall = (isQuit: boolean): Promise<InstallActionResult> => {
    if (inFlight !== null) return inFlight;
    const p = runInstall(isQuit).finally(() => {
      if (inFlight === p) inFlight = null;
    });
    inFlight = p;
    return p;
  };
  return {
    stageUpdate(s: StagedUpdate): void {
      [staged, drainCancelled] = [s, false];
    },
    clearStagedUpdate(): void {
      [staged, waitingForDrain, drainCancelled] = [null, false, true];
    },
    getPendingUpdate: (): StagedUpdate | null => staged,
    restartToInstall: (): Promise<InstallActionResult> => applyInstall(false),
    installOnQuit: (): Promise<InstallActionResult> => applyInstall(true),
    openNotifyReleasePage(verifiedVersion: string): string {
      const url = buildNotifyReleaseUrl(verifiedVersion, deps.repository);
      deps.openUrl?.(url);
      return url;
    },
  };
}
