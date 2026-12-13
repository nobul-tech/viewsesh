// Unit tests for RFC-0010 install routes, writing-job deferral, local-only autoUpdater handoff, and notify-route worker flow.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import type { Platform } from '@viewsesh/core/paths';
import type * as Inst from '../src/main/update-install.ts';
import type { UpdateMode } from '../src/shared/ipc-contracts.ts';
import type * as Worker from '../src/updates/worker.ts';

const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : 'linux';
const loadInstall = (): Promise<typeof Inst> =>
  import('../src/main/update-install.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const loadWorker = (): Promise<typeof Worker> => import('../src/updates/worker.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const tmpDir = (t: TestContext, p: string): string => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), p));
  t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }));
  return d;
};
// True when `p` settles first, false after `ms`: a bound for the failure path only, so a passing run never waits on the timer.
const settlesWithin = async (p: Promise<unknown>, ms: number): Promise<boolean> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const bound = new Promise<boolean>((r) => {
    timer = setTimeout(r, ms, false);
  });
  try {
    return await Promise.race([p.then(() => true), bound]);
  } finally {
    clearTimeout(timer);
  }
};

test('REQ-UPD-007 resolveInstallRoute selects automatic only for eligible signed macOS or spike-approved Windows Squirrel builds', async () => {
  const inst = await loadInstall();
  const r = inst.resolveInstallRoute;
  const cases: Array<[Parameters<typeof r>[0], string]> = [
    [{ platform: 'win32', flavour: 'release', signedBuild: false, installLayout: 'squirrel-windows', windowsSpikesPassed: true }, 'squirrel-windows'],
    [{ platform: 'win32', flavour: 'release', signedBuild: false, installLayout: 'squirrel-windows', windowsSpikesPassed: false }, 'notify'],
    [{ platform: 'win32', flavour: 'release', signedBuild: true, installLayout: 'portable-zip', windowsSpikesPassed: true }, 'notify'],
    [{ platform: 'darwin', flavour: 'release', signedBuild: true, installLayout: 'macos-bundle', macosLocationOk: true }, 'squirrel-mac'],
    [{ platform: 'darwin', flavour: 'release', signedBuild: false, installLayout: 'macos-bundle', macosLocationOk: true }, 'notify'],
    [{ platform: 'darwin', flavour: 'release', signedBuild: true, installLayout: 'macos-bundle', macosLocationOk: false }, 'notify'],
    [{ platform: 'linux', flavour: 'release', signedBuild: true, installLayout: 'linux-deb' }, 'notify'],
    [{ platform: 'linux', flavour: 'release', signedBuild: false, installLayout: 'portable-zip' }, 'notify'],
  ];
  for (const [input, expected] of cases) assert.equal(r(input), expected);
});

test('REQ-UPD-008 REQ-UPD-009 REQ-SEC-308 installer defers while writing jobs run, hands only verified local paths to autoUpdater, and refuses if mode turns off', async (t) => {
  const [inst, tmp] = [await loadInstall(), tmpDir(t, 'viewsesh-inst-')];
  const [filePath, body] = [path.join(tmp, 'viewsesh-0.2.0-full.nupkg'), enc('verified-package-content')];
  fs.writeFileSync(filePath, body);
  const sha256 = crypto.createHash('sha256').update(body).digest('hex');
  const [calls, drainedCbs] = [[] as string[], [] as Array<() => void>];
  let [feedUrl, mode, busy] = ['', 'automatic' as UpdateMode, true];
  const setFeedURL: Inst.AutoUpdaterLike['setFeedURL'] = ({ url }) => {
    feedUrl = url;
    calls.push('setFeedURL');
  };
  const autoUpdater: Inst.AutoUpdaterLike = {
    setFeedURL,
    checkForUpdates: () => void calls.push('checkForUpdates'),
    quitAndInstall: () => void calls.push('quitAndInstall'),
  };
  const onDrain = (cb: () => void) => void drainedCbs.push(cb);
  const installer = inst.createUpdateInstaller({
    route: 'squirrel-windows',
    getEffectiveMode: () => mode,
    hasActiveOrQueuedWritingJob: () => busy,
    onWritingJobsDrained: onDrain,
    autoUpdater,
  });
  installer.stageUpdate({ version: '0.2.0', stagingDir: tmp, files: [{ localName: 'viewsesh-0.2.0-full.nupkg', filePath, size: body.length, sha256 }] });
  assert.deepEqual(calls, []);
  const waitRes = await installer.restartToInstall();
  assert.ok(waitRes.status === 'waiting-for-writing-job' && Boolean(waitRes.message) && calls.length === 0);
  busy = false;
  for (const cb of drainedCbs.splice(0)) cb();
  assert.equal((await installer.restartToInstall()).status, 'installed');
  assert.deepEqual(calls, ['setFeedURL', 'checkForUpdates', 'quitAndInstall']);
  assert.ok(!/^https?:/i.test(feedUrl) && feedUrl.includes(path.basename(tmp)));
  calls.length = 0;
  mode = 'off';
  assert.deepEqual([(await installer.installOnQuit()).status, calls], ['refused', []]);
  mode = 'automatic';
  fs.writeFileSync(filePath, enc('tampered-after-staging!!'));
  assert.deepEqual([(await installer.restartToInstall()).status, calls], ['refused', []]);
});

test('REQ-UPD-010 REQ-SEC-310 notify route downloads no asset, ignores manifest URLs, and opens release page only on click', async (t) => {
  const [inst, worker, tmp] = [await loadInstall(), await loadWorker(), tmpDir(t, 'viewsesh-notify-')];
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = new Uint8Array(publicKey.export({ type: 'spki', format: 'der' }).subarray(-32));
  const id = crypto.createHash('sha256').update(rawPub).digest('hex').slice(0, 16);
  const embeddedKey = { id, publicKey: Buffer.from(rawPub).toString('base64'), createdAt: '2026-01-01T00:00:00Z', lost: false };
  const meta = { v: 1, repository: 'nobul-tech/viewsesh', version: '0.2.0', tag: 'v0.2.0', build_hash: 'c'.repeat(64), key: id };
  const manifestBytes = enc(JSON.stringify({ ...meta, url: 'https://evil.example', files: [] }));
  const sigBytes = enc(`ed25519 ${id} ${crypto.sign(null, manifestBytes, privateKey).toString('base64')}\n`);
  const [requestedUrls, expectedUrl] = [[] as string[], 'https://github.com/nobul-tech/viewsesh/releases/tag/v0.2.0'];
  const baseReq = { runningVersion: '0.1.0', platform: HOST_PLATFORM, arch: 'x64' as const, route: 'notify' as const, highestVerifiedVersion: null };
  const req: Worker.UpdateWorkerRequest = { ...baseReq, updatesDir: tmp, flavour: 'release', embeddedKey };
  const res = await worker.runUpdateCheck(req, {
    transport: async (r) => {
      requestedUrls.push(r.url);
      if (r.url.endsWith('/releases/latest')) return { status: 302, headers: { location: expectedUrl }, body: new Uint8Array() };
      if (r.url.endsWith('/viewsesh-update.json')) return { status: 200, headers: {}, body: manifestBytes };
      return r.url.endsWith('/viewsesh-update.json.sig') ? { status: 200, headers: {}, body: sigBytes } : { status: 404, headers: {}, body: new Uint8Array() };
    },
  });
  assert.deepEqual(res, { status: 'notify-available', version: '0.2.0', tag: 'v0.2.0', releaseUrl: expectedUrl, verifiedKeyId: id });
  assert.equal(requestedUrls.length, 3);
  const opened: string[] = [];
  const openUrl = (u: string) => void opened.push(u);
  const installer = inst.createUpdateInstaller({ route: 'notify', getEffectiveMode: () => 'notify', hasActiveOrQueuedWritingJob: () => false, openUrl });
  assert.deepEqual(opened, []);
  assert.equal(installer.openNotifyReleasePage('0.2.0'), expectedUrl);
  assert.deepEqual(opened, [expectedUrl]);
  assert.throws(() => installer.openNotifyReleasePage('0.2.0#evil'));
});

test('REQ-UPD-009 REQ-UPD-008 REQ-SEC-308 drain callback auto-resumes deferred restart, installOnQuit succeeds in automatic mode, non-local schemes rejected, and worker downloads verified asset', async (t) => {
  const [inst, worker, tmp] = [await loadInstall(), await loadWorker(), tmpDir(t, 'viewsesh-auto-dl-')];
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = new Uint8Array(publicKey.export({ type: 'spki', format: 'der' }).subarray(-32));
  const id = crypto.createHash('sha256').update(rawPub).digest('hex').slice(0, 16);
  const embeddedKey = { id, publicKey: Buffer.from(rawPub).toString('base64'), createdAt: '2026-01-01T00:00:00Z', lost: false };
  const pkgBytes = enc('auto-update-package-bytes');
  const pkgSha = crypto.createHash('sha256').update(pkgBytes).digest('hex');
  const meta = { v: 1, repository: 'nobul-tech/viewsesh', version: '0.2.0', tag: 'v0.2.0', build_hash: 'd'.repeat(64), key: id };
  const entry = {
    platform: HOST_PLATFORM,
    arch: 'x64',
    route: 'squirrel-windows',
    role: 'package',
    asset: 'pkg.nupkg',
    local_name: 'pkg.nupkg',
    size: String(pkgBytes.length),
    sha256: pkgSha,
  };
  const manifestBytes = enc(JSON.stringify({ ...meta, files: [entry] }));
  const sigBytes = enc(`ed25519 ${id} ${crypto.sign(null, manifestBytes, privateKey).toString('base64')}\n`);
  const dlRes = await worker.runUpdateCheck(
    {
      runningVersion: '0.1.0',
      platform: HOST_PLATFORM,
      arch: 'x64',
      route: 'squirrel-windows',
      highestVerifiedVersion: null,
      updatesDir: tmp,
      flavour: 'release',
      embeddedKey,
    },
    {
      transport: async (r) => {
        if (r.url.endsWith('/releases/latest'))
          return { status: 302, headers: { location: 'https://github.com/nobul-tech/viewsesh/releases/tag/v0.2.0' }, body: new Uint8Array() };
        if (r.url.endsWith('/viewsesh-update.json')) return { status: 200, headers: {}, body: manifestBytes };
        if (r.url.endsWith('/viewsesh-update.json.sig')) return { status: 200, headers: {}, body: sigBytes };
        return { status: 200, headers: {}, body: pkgBytes };
      },
    },
  );
  assert.ok(dlRes.status === 'downloaded' && dlRes.files.length === 1 && dlRes.files[0]!.sha256 === pkgSha);
  const [calls, drainedCbs] = [[] as string[], [] as Array<() => void>];
  let [busy, mode] = [true, 'automatic' as UpdateMode];
  // quitAndInstall is the resumed install's last step; setImmediate lets the install's promise settle before the test continues (D65ce-010).
  let onQuitAndInstall: () => void = () => {};
  const autoUpdater: Inst.AutoUpdaterLike = {
    setFeedURL: () => void calls.push('setFeedURL'),
    checkForUpdates: () => void calls.push('checkForUpdates'),
    quitAndInstall: () => {
      calls.push('quitAndInstall');
      setImmediate(onQuitAndInstall);
    },
  };
  const installer = inst.createUpdateInstaller({
    route: 'squirrel-windows',
    getEffectiveMode: () => mode,
    hasActiveOrQueuedWritingJob: () => busy,
    onWritingJobsDrained: (cb) => void drainedCbs.push(cb),
    autoUpdater,
  });
  for (const badDir of ['ftp://evil.example/dir', 'ws://evil.example/dir', 'file:///tmp/x', '//server/share', 'relative/dir']) {
    installer.stageUpdate({ version: '0.2.0', stagingDir: badDir, files: dlRes.files });
    assert.equal((await installer.restartToInstall()).status, 'refused', `must refuse ${badDir}`);
  }
  installer.stageUpdate({ version: '0.2.0', stagingDir: dlRes.stagingDir, files: dlRes.files });
  assert.equal((await installer.restartToInstall()).status, 'waiting-for-writing-job');
  busy = false;
  // Wait for the drain-resumed install itself, not a fixed delay (D65ce-010, issue #137).
  const resumedInstall = new Promise<void>((r) => {
    onQuitAndInstall = r;
  });
  for (const cb of drainedCbs.splice(0)) cb();
  assert.ok(await settlesWithin(resumedInstall, 10_000), 'drain callback must automatically resume deferred restart');
  assert.deepEqual(calls, ['setFeedURL', 'checkForUpdates', 'quitAndInstall'], 'drain callback must automatically resume deferred restart');
  calls.length = 0;
  assert.equal((await installer.installOnQuit()).status, 'installed');
  assert.deepEqual(calls, ['setFeedURL', 'checkForUpdates', 'quitAndInstall']);
  calls.length = 0;
  busy = true;
  assert.equal((await installer.restartToInstall()).status, 'waiting-for-writing-job');
  installer.clearStagedUpdate();
  busy = false;
  for (const cb of drainedCbs.splice(0)) cb();
  // restartToInstall joins any install the drain started (one install in flight at a time), so this awaits it instead of a fixed delay.
  assert.equal((await installer.restartToInstall()).status, 'refused');
  assert.deepEqual(calls, [], 'clearStagedUpdate must cancel pending deferred restart');
});
