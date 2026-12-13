// Main-process update scheduler: cadence, off switches, first-run gate, About snapshot, per-key state, version logging (RFC-0010 REQ-UPD-002..006, 011..015; REQ-SEC-043, 305).
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { type BuildFlavour, type Platform, writeFileAtomic } from '@viewsesh/core/paths';
import type { UpdateMode } from '../shared/ipc-contracts.ts';
import { compareSemver, type UpdateInstallRoute, type UpdateKeyEntry } from '../updates/verify.ts';
import type { UpdateWorkerRequest, UpdateWorkerResult } from '../updates/worker.ts';

export const [INITIAL_CHECK_DELAY_MS, CHECK_INTERVAL_MS, MIN_CHECK_GAP_MS] = [60_000, 86_400_000, 3_600_000];
export type UpdateModeSource = 'setting' | 'env' | 'file' | 'flavour';
export type EffectiveUpdateMode = Readonly<{ mode: UpdateMode; source: UpdateModeSource; reason?: string }>;
export type UpdateStateRecord = Readonly<{ v: 1; highestVerifiedByKey: Readonly<Record<string, string>>; lastRunVersion?: string; lastRunBuildHash?: string }>;
type AboutA = Readonly<{ runningVersion: string; buildHash: string; mode: UpdateMode; modeSource: UpdateModeSource; modeSourceDetail?: string }>;
export type AboutUpdateSnapshot = AboutA & Readonly<{ lastCheckAt: string | null; lastCheckOutcome: string | null }>;
export type UpdateLogSink = Readonly<{
  logCheckOutcome(o: Readonly<{ status: string; code?: string; hostSha256?: string }>): void;
  logVersionChange(c: Readonly<{ oldVersion: string; oldBuildHash: string; newVersion: string; newBuildHash: string }>): void;
}>;
type TimersLike = { setTimeout(fn: () => void, ms: number): unknown; clearTimeout(h: unknown): void };
type EnvMap = Readonly<Record<string, string | undefined>>;
type ModeA = Readonly<{ settingMode: UpdateMode; env: EnvMap; userDataDir: string; flavour: BuildFlavour }>;
type ModeInput = ModeA & Readonly<{ testFeedUrl?: string; isCliMode?: boolean; existsSync?: (p: string) => boolean; platform?: Platform }>;
type D1 = Readonly<{ runningVersion: string; buildHash: string; platform: Platform; arch: 'x64' | 'arm64' }>;
type D2 = Readonly<{ flavour: BuildFlavour; route: UpdateInstallRoute; embeddedKey: UpdateKeyEntry; userDataDir: string; cacheDir: string }>;
type D3 = Readonly<{ env: EnvMap; initialMode?: UpdateMode; testFeedUrl?: string; isCliMode?: boolean; firstRunNoticeShown?: boolean }>;
type D4 = Readonly<{ now?: () => number; timers?: TimersLike; jitterMs?: () => number; runCheck: (r: UpdateWorkerRequest) => Promise<UpdateWorkerResult> }>;
type D5 = Readonly<{ onDeletePending?: () => Promise<void> | void; onCheckResult?: (r: UpdateWorkerResult) => void; logSink?: UpdateLogSink }>;
const EMPTY_STATE: UpdateStateRecord = { v: 1, highestVerifiedByKey: {} };
const stateFile = (dir: string): string => path.join(dir, 'update-state.json');

function parseUpdateState(raw: string): UpdateStateRecord {
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (typeof p !== 'object' || p === null || Array.isArray(p) || p.v !== 1) return EMPTY_STATE;
    const byKey: Record<string, string> = {};
    const rawMap = p.highestVerifiedByKey;
    if (typeof rawMap === 'object' && rawMap !== null && !Array.isArray(rawMap)) {
      for (const [k, v] of Object.entries(rawMap as Record<string, unknown>)) if (typeof v === 'string') byKey[k] = v;
    }
    const ver = typeof p.lastRunVersion === 'string' ? { lastRunVersion: p.lastRunVersion } : {};
    return { v: 1, highestVerifiedByKey: byKey, ...ver, ...(typeof p.lastRunBuildHash === 'string' ? { lastRunBuildHash: p.lastRunBuildHash } : {}) };
  } catch {
    return EMPTY_STATE;
  }
}
/** Resolves effective update mode across CLI, flavour, `VIEWSESH_UPDATES=off`, `updates-off`, and setting (REQ-UPD-003, 004, 014, 015). @pre Mode inputs. @post Mode + source. @undefinedBehaviour None. */
export function resolveEffectiveUpdateMode(i: ModeInput): EffectiveUpdateMode {
  if (i.isCliMode) return { mode: 'off', source: 'flavour', reason: 'cli' };
  if (i.flavour === 'dev' || (i.flavour === 'test' && !i.testFeedUrl)) return { mode: 'off', source: 'flavour', reason: i.flavour };
  if (i.env.VIEWSESH_UPDATES?.trim().toLowerCase() === 'off') return { mode: 'off', source: 'env', reason: 'VIEWSESH_UPDATES=off' };
  if ((i.existsSync ?? fsSync.existsSync)(path.join(i.userDataDir, 'updates-off'))) return { mode: 'off', source: 'file', reason: 'updates-off' };
  return { mode: i.settingMode, source: 'setting' };
}
/** Reads `update-state.json` from userDataDir (REQ-SEC-305). @pre userDataDir. @post Parsed v1 state. @undefinedBehaviour None. */
export const readUpdateState = (userDataDir: string, _platform?: Platform): Promise<UpdateStateRecord> =>
  fs.readFile(stateFile(userDataDir), 'utf8').then(parseUpdateState, () => EMPTY_STATE);
/** Atomically writes `update-state.json` via `writeFileAtomic` (REQ-SEC-305, REQ-PTH-020). @pre userDataDir + state. @post Persisted file. @undefinedBehaviour Propagates FS errors. */
export const writeUpdateState = (userDataDir: string, state: UpdateStateRecord, platform?: Platform): Promise<void> =>
  writeFileAtomic(stateFile(userDataDir), `${JSON.stringify(state, null, 2)}\n`, { platform });
/** Records app version/build-hash transitions to `update-state.json` and logs changes (REQ-UPD-013). @pre Build identity + userDataDir. @post Change flag + prior identity. @undefinedBehaviour None. */
export async function recordVersionTransition(
  i: Readonly<{ userDataDir: string; runningVersion: string; buildHash: string; logSink?: UpdateLogSink; platform?: Platform }>,
): Promise<{ changed: boolean; previousVersion?: string; previousBuildHash?: string }> {
  const prev = await readUpdateState(i.userDataDir, i.platform);
  const changed = prev.lastRunVersion !== undefined && (prev.lastRunVersion !== i.runningVersion || prev.lastRunBuildHash !== i.buildHash);
  if (changed && prev.lastRunVersion !== undefined) {
    i.logSink?.logVersionChange({
      oldVersion: prev.lastRunVersion,
      oldBuildHash: prev.lastRunBuildHash ?? '',
      newVersion: i.runningVersion,
      newBuildHash: i.buildHash,
    });
  }
  await writeUpdateState(i.userDataDir, { ...prev, lastRunVersion: i.runningVersion, lastRunBuildHash: i.buildHash }, i.platform);
  return changed ? { changed: true, previousVersion: prev.lastRunVersion, previousBuildHash: prev.lastRunBuildHash } : { changed: false };
}
/** Creates the main-process update scheduler with first-run gate, 60 s -> 24 h cadence, 1 h min gap, live mode switches, and About snapshot (REQ-UPD-002..006, 011, 012; REQ-SEC-043). @pre Deps. @post Scheduler. @undefinedBehaviour None. */
export function createUpdateScheduler(deps: D1 & D2 & D3 & D4 & D5 & Readonly<{ existsSync?: (p: string) => boolean }>) {
  let [settingMode, noticeShown, started, inFlight] = [deps.initialMode ?? 'automatic', deps.firstRunNoticeShown ?? false, false, false];
  let [timerHandle, lastCheckMs, lastCheckAt, lastCheckOutcome]: [unknown, number | null, string | null, string | null] = [null, null, null, null];
  let [cachedState, persistChain]: [UpdateStateRecord | null, Promise<void>] = [null, Promise.resolve()];
  const [now, jitter] = [deps.now ?? Date.now, deps.jitterMs ?? (() => 0)];
  const defaultTimers: TimersLike = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) };
  const timers = deps.timers ?? defaultTimers;
  const getEffectiveMode = (): EffectiveUpdateMode => resolveEffectiveUpdateMode({ ...deps, settingMode });
  const clearTimer = (): void => {
    if (timerHandle !== null) timers.clearTimeout(timerHandle);
    timerHandle = null;
  };
  const scheduleNext = (baseMs: number): void => {
    clearTimer();
    if (!started || !noticeShown || getEffectiveMode().mode === 'off') return;
    timerHandle = timers.setTimeout(
      () => {
        timerHandle = null;
        void triggerCheck();
      },
      Math.max(0, baseMs + jitter()),
    );
  };
  const triggerCheck = async (): Promise<UpdateWorkerResult | null> => {
    const [eff, nowMs] = [getEffectiveMode(), now()];
    if (!noticeShown || inFlight || eff.mode === 'off' || (lastCheckMs !== null && nowMs - lastCheckMs < MIN_CHECK_GAP_MS)) return null;
    [inFlight, lastCheckMs, lastCheckAt] = [true, nowMs, new Date(nowMs).toISOString()];
    if (cachedState === null) {
      try {
        cachedState = parseUpdateState(fsSync.readFileSync(stateFile(deps.userDataDir), 'utf8'));
      } catch {
        cachedState = EMPTY_STATE;
      }
    }
    const highestVerifiedVersion = cachedState.highestVerifiedByKey[deps.embeddedKey.id] ?? null;
    const route: UpdateInstallRoute = eff.mode === 'automatic' ? deps.route : 'notify';
    const rA = { runningVersion: deps.runningVersion, platform: deps.platform, arch: deps.arch, route, highestVerifiedVersion };
    const rB = { updatesDir: path.join(deps.cacheDir, 'updates'), flavour: deps.flavour, embeddedKey: deps.embeddedKey };
    const req: UpdateWorkerRequest = { ...rA, ...rB, ...(deps.testFeedUrl ? { testFeedUrl: deps.testFeedUrl } : {}) };
    let res: UpdateWorkerResult;
    try {
      res = await deps.runCheck(req);
    } catch {
      res = { status: 'failed', code: 'network-error' };
    } finally {
      inFlight = false;
      scheduleNext(CHECK_INTERVAL_MS);
    }
    lastCheckOutcome = res.status === 'failed' ? `failed:${res.code}` : `${res.status}:${res.version}`;
    if (res.status === 'notify-available' || res.status === 'downloaded') {
      const prevHigh = cachedState.highestVerifiedByKey[res.verifiedKeyId];
      if (prevHigh === undefined || compareSemver(res.version, prevHigh) > 0) {
        const next: UpdateStateRecord = { ...cachedState, highestVerifiedByKey: { ...cachedState.highestVerifiedByKey, [res.verifiedKeyId]: res.version } };
        cachedState = next;
        persistChain = persistChain.then(() => writeUpdateState(deps.userDataDir, next, deps.platform));
      }
    }
    const logObj =
      res.status === 'failed' ? { status: res.status, code: res.code, ...(res.hostSha256 ? { hostSha256: res.hostSha256 } : {}) } : { status: res.status };
    deps.logSink?.logCheckOutcome(logObj);
    deps.onCheckResult?.(res);
    await persistChain;
    return res;
  };
  return {
    start(): void {
      started = true;
      scheduleNext(INITIAL_CHECK_DELAY_MS);
    },
    stop(): void {
      started = false;
      clearTimer();
    },
    markFirstRunNoticeShown(): void {
      noticeShown = true;
      if (started && timerHandle === null) scheduleNext(INITIAL_CHECK_DELAY_MS);
    },
    async setMode(mode: UpdateMode): Promise<void> {
      const prev = getEffectiveMode().mode;
      settingMode = mode;
      if (prev === 'automatic' && mode !== 'automatic') await deps.onDeletePending?.();
      if (getEffectiveMode().mode === 'off') clearTimer();
      else if (started && timerHandle === null) scheduleNext(INITIAL_CHECK_DELAY_MS);
    },
    triggerCheck,
    getEffectiveMode,
    getAboutSnapshot(): AboutUpdateSnapshot {
      const eff = getEffectiveMode();
      const head = { runningVersion: deps.runningVersion, buildHash: deps.buildHash, mode: eff.mode, modeSource: eff.source };
      return { ...head, ...(eff.reason ? { modeSourceDetail: eff.reason } : {}), lastCheckAt, lastCheckOutcome };
    },
  };
}
