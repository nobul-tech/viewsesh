// Unit tests for RFC-0010 update scheduler cadence, off switches, first-run gate, About snapshot, and version-change logging.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import type { Platform } from '@viewsesh/core/paths';
import type * as Sched from '../src/main/update-scheduler.ts';
import type { UpdateWorkerRequest, UpdateWorkerResult } from '../src/updates/worker.ts';

const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : 'linux';
const load = (): Promise<typeof Sched> => import('../src/main/update-scheduler.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const KEY = { id: 'cb05c9fac26332f9', publicKey: 'WGZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmY=', createdAt: '2026-01-01T00:00:00Z', lost: false };
const tmpDir = (t: TestContext, p: string): string => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), p));
  t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }));
  return d;
};

function makeTimers() {
  let id = 1;
  const [active, history] = [new Map<number, { fn: () => void; ms: number }>(), [] as number[]];
  const setTimeout = (fn: () => void, ms: number): unknown => {
    const h = id++;
    active.set(h, { fn, ms });
    history.push(ms);
    return h;
  };
  const fireNext = async (): Promise<void> => {
    const first = [...active.entries()][0];
    assert.ok(first, 'expected scheduled timer');
    active.delete(first[0]);
    first[1].fn();
    await new Promise<void>((r) => setImmediate(r));
  };
  return { active, history, timers: { setTimeout, clearTimeout: (h: unknown): void => void active.delete(h as number) }, fireNext };
}

type SchedDeps = Parameters<typeof Sched.createUpdateScheduler>[0];
const makeDeps = (tmp: string, fake: ReturnType<typeof makeTimers>, runCheck: SchedDeps['runCheck'], extra: Partial<SchedDeps> = {}): SchedDeps => {
  const a = { runningVersion: '0.1.0', buildHash: 'a'.repeat(64), platform: HOST_PLATFORM, arch: 'x64', flavour: 'release', route: 'notify' } as const;
  return { ...a, embeddedKey: KEY, userDataDir: tmp, cacheDir: path.join(tmp, 'cache'), env: {}, timers: fake.timers, jitterMs: () => 0, runCheck, ...extra };
};

test('REQ-UPD-002 REQ-UPD-005 REQ-SEC-043 scheduler gates on first-run notice, checks at 60 s then 24 h, enforces 1 h min gap, and persists per-key high-water mark', async (t) => {
  const [sched, tmp] = [await load(), tmpDir(t, 'viewsesh-sched-cadence-')];
  assert.deepEqual([sched.INITIAL_CHECK_DELAY_MS, sched.CHECK_INTERVAL_MS, sched.MIN_CHECK_GAP_MS], [60_000, 86_400_000, 3_600_000]);
  let now = 1_700_000_000_000;
  const [fake, seen] = [makeTimers(), [] as UpdateWorkerRequest[]];
  const url = 'https://github.com/nobul-tech/viewsesh/releases/tag/v0.2.0';
  const notifyRes: UpdateWorkerResult = { status: 'notify-available', version: '0.2.0', tag: 'v0.2.0', releaseUrl: url, verifiedKeyId: KEY.id };
  const runCheck: SchedDeps['runCheck'] = async (req) => {
    seen.push(req);
    return notifyRes;
  };
  const s = sched.createUpdateScheduler(makeDeps(tmp, fake, runCheck, { firstRunNoticeShown: false, now: () => now }));
  s.start();
  assert.deepEqual([fake.history.length, await s.triggerCheck()], [0, null]);
  s.markFirstRunNoticeShown();
  assert.deepEqual(fake.history, [60_000]);
  now += 60_000;
  await fake.fireNext();
  assert.deepEqual([seen.length, seen[0]!.highestVerifiedVersion, fake.history.at(-1)], [1, null, 86_400_000]);
  now += 1_800_000;
  assert.equal(await s.triggerCheck(), null, 'must never check twice within 1 hour');
  now += 1_800_001;
  await s.triggerCheck();
  assert.deepEqual([seen.length, seen[1]!.highestVerifiedVersion], [2, '0.2.0']);
  assert.equal((await sched.readUpdateState(tmp, HOST_PLATFORM)).highestVerifiedByKey[KEY.id], '0.2.0');
  s.stop();
  assert.equal(fake.active.size, 0);
});

test('REQ-UPD-003 REQ-UPD-004 REQ-UPD-014 REQ-UPD-015 mode changes delete pending updates, env/file/CLI/dev-test overrides stop checks and report source', async (t) => {
  const [sched, tmp] = [await load(), tmpDir(t, 'viewsesh-sched-modes-')];
  const resolve = (ov: Partial<Parameters<typeof sched.resolveEffectiveUpdateMode>[0]>) =>
    sched.resolveEffectiveUpdateMode({ settingMode: 'automatic', env: {}, userDataDir: tmp, flavour: 'release', platform: HOST_PLATFORM, ...ov });
  assert.equal(resolve({ env: { VIEWSESH_UPDATES: 'off' } }).source, 'env');
  assert.deepEqual([resolve({ flavour: 'dev' }).mode, resolve({ flavour: 'test' }).mode, resolve({ isCliMode: true }).mode], ['off', 'off', 'off']);
  assert.equal(resolve({ flavour: 'test', testFeedUrl: 'https://127.0.0.1:9443' }).mode, 'automatic');
  fs.writeFileSync(path.join(tmp, 'updates-off'), '');
  const fileOff = resolve({});
  assert.deepEqual([fileOff.mode, fileOff.source], ['off', 'file']);
  fs.unlinkSync(path.join(tmp, 'updates-off'));
  let [deleted, checks] = [0, 0];
  const fake = makeTimers();
  const runCheck: SchedDeps['runCheck'] = async () => {
    checks += 1;
    return { status: 'up-to-date', tag: 'v0.1.0', version: '0.1.0' };
  };
  const onDeletePending = () => {
    deleted += 1;
  };
  const s = sched.createUpdateScheduler(makeDeps(tmp, fake, runCheck, { route: 'squirrel-windows', firstRunNoticeShown: true, onDeletePending }));
  s.start();
  assert.deepEqual([s.getEffectiveMode().mode, s.getEffectiveMode().source], ['automatic', 'setting']);
  await s.setMode('notify');
  assert.deepEqual([s.getEffectiveMode().mode, deleted], ['notify', 1]);
  await s.setMode('off');
  assert.deepEqual([await s.triggerCheck(), checks], [null, 0]);
});

test('REQ-UPD-006 REQ-UPD-011 REQ-UPD-012 REQ-UPD-013 About snapshot, quiet failure logging and retry, and version transition logging', async (t) => {
  const [sched, tmp] = [await load(), tmpDir(t, 'viewsesh-sched-about-')];
  const [outcomes, transitions] = [[] as Array<Record<string, unknown>>, [] as Array<Record<string, unknown>>];
  const logSink: Sched.UpdateLogSink = { logCheckOutcome: (o) => outcomes.push(o), logVersionChange: (c) => transitions.push(c) };
  const [h1, h2] = ['1'.repeat(64), '2'.repeat(64)];
  assert.equal(
    (await sched.recordVersionTransition({ userDataDir: tmp, runningVersion: '0.1.0', buildHash: h1, logSink, platform: HOST_PLATFORM })).changed,
    false,
  );
  const t2 = await sched.recordVersionTransition({ userDataDir: tmp, runningVersion: '0.2.0', buildHash: h2, logSink, platform: HOST_PLATFORM });
  assert.deepEqual(t2, { changed: true, previousVersion: '0.1.0', previousBuildHash: h1 });
  assert.deepEqual(transitions, [{ oldVersion: '0.1.0', oldBuildHash: h1, newVersion: '0.2.0', newBuildHash: h2 }]);
  const fake = makeTimers();
  const failCheck: SchedDeps['runCheck'] = async () => ({ status: 'failed', code: 'network-error' });
  const s = sched.createUpdateScheduler(
    makeDeps(tmp, fake, failCheck, { runningVersion: '0.2.0', buildHash: h2, arch: 'arm64', firstRunNoticeShown: true, logSink }),
  );
  s.start();
  assert.deepEqual(await s.triggerCheck(), { status: 'failed', code: 'network-error' });
  const about = s.getAboutSnapshot();
  assert.deepEqual([about.runningVersion, about.buildHash, about.mode, about.modeSource], ['0.2.0', h2, 'automatic', 'setting']);
  assert.ok(about.lastCheckAt && about.lastCheckOutcome?.includes('network-error') && fake.active.size > 0);
  assert.deepEqual(outcomes, [{ status: 'failed', code: 'network-error' }]);
  s.stop();
});

test('REQ-SEC-043 REQ-SEC-300 worker exit or throw resolves as failed check without custody entries and passes only allowed worker fields', async (t) => {
  const [sched, tmp] = [await load(), tmpDir(t, 'viewsesh-sched-exit-')];
  const [outcomes, seenReqs, fake] = [[] as Array<Record<string, unknown>>, [] as UpdateWorkerRequest[], makeTimers()];
  const logSink: Sched.UpdateLogSink = { logCheckOutcome: (o) => outcomes.push(o), logVersionChange: () => {} };
  const crashCheck: SchedDeps['runCheck'] = async (req) => {
    seenReqs.push(req);
    throw new Error('worker crashed');
  };
  const s = sched.createUpdateScheduler(makeDeps(tmp, fake, crashCheck, { firstRunNoticeShown: true, logSink }));
  s.start();
  const res = await s.triggerCheck();
  assert.deepEqual([res, outcomes], [{ status: 'failed', code: 'worker-exit' }, [{ status: 'failed', code: 'worker-exit' }]]);
  assert.deepEqual(Object.keys(seenReqs[0]!).sort(), [
    'arch',
    'embeddedKey',
    'flavour',
    'highestVerifiedVersion',
    'platform',
    'route',
    'runningVersion',
    'updatesDir',
  ]);
  assert.equal(fs.existsSync(path.join(tmp, 'viewsesh.db')), false, 'update check must write no library/custody database');
  s.stop();
});
