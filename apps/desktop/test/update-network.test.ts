// Unit tests for RFC-0010 update network allow-list, headers, timeouts, resume, and safe updates dir.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { hashPath, type Platform } from '@viewsesh/core/paths';
import type * as Net from '../src/updates/network.ts';

const HOST_PLATFORM: Platform = process.platform === 'win32' ? 'win32' : 'linux';
const [REPO, GH, RA] = ['nobul-tech/viewsesh', 'https://github.com/nobul-tech/viewsesh', 'https://release-assets.githubusercontent.com'];
const load = (): Promise<typeof Net> => import('../src/updates/network.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const resp = (status: number, body = new Uint8Array(), headers: Record<string, string> = {}): Net.UpdateTransportResponse => ({ status, headers, body });
const redir = (location: string): Net.UpdateTransportResponse => resp(302, new Uint8Array(), { location });
const tmpDir = (t: TestContext, p: string): string => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), p));
  t.after(() => fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }));
  return d;
};

test('REQ-SEC-301 REQ-SEC-300 validateUpdateUrl and fetchWithAllowList enforce HTTPS port 443 exact host allow-list, 5-hop cap, and SHA-256 host refusal', async () => {
  const net = await load();
  assert.deepEqual([[...net.ALLOWED_UPDATE_HOSTS].sort(), net.MAX_REDIRECTS], [['github.com', 'release-assets.githubusercontent.com'], 5]);
  for (const u of [`https://GitHub.COM/${REPO}/releases/latest`, `${RA}/pkg.zip`]) assert.equal(net.validateUpdateUrl(u).ok, true);
  const bad =
    'not a url|invalid-url,http://github.com/a|scheme,https://github.com:8443/a|port,https://user:@github.com/a|userinfo,https://github.com./a|host-denied,https://raw.githubusercontent.com/a|host-denied,https://evil.example/a|host-denied,https://xn--gthub-8sa.com/a|host-denied';
  for (const pair of bad.split(',')) {
    const [raw, reason] = pair.split('|') as [string, string];
    const r = net.validateUpdateUrl(raw);
    assert.ok(!r.ok && r.reason === reason, `expected ${reason} for ${raw}`);
  }
  const evil = net.validateUpdateUrl('https://evil.example/payload');
  assert.ok(!evil.ok && evil.hostSha256 === hashPath('evil.example'));
  const url = `${GH}/releases/download/v0.2.0/a.zip`;
  let hops = 0;
  const tx5: Net.UpdateTransport = async () => (++hops <= 5 ? redir(`${RA}/h${hops}`) : resp(200, new Uint8Array([1, 2])));
  const ok5 = await net.fetchWithAllowList({ url, maxBytes: 64, transport: tx5 });
  assert.ok(ok5.ok && ok5.redirects === 5);
  assert.deepEqual(await net.fetchWithAllowList({ url, maxBytes: 64, transport: async () => redir(`${RA}/loop`) }), { ok: false, code: 'redirect-limit' });
  const badR = await net.fetchWithAllowList({ url, maxBytes: 64, transport: async () => redir('https://attacker.invalid/p') });
  assert.ok(!badR.ok && badR.code === 'host-denied' && badR.hostSha256 === hashPath('attacker.invalid'));
});

test('REQ-SEC-302 REQ-SEC-314 update requests send GET with exact minimal headers, no Electron session/partition, and DoH disabled', async () => {
  const net = await load();
  assert.equal(net.UPDATE_HOST_RESOLVER_CONFIG.secureDnsMode, 'off');
  const expected = { Host: 'github.com', 'User-Agent': 'viewsesh-updater', Accept: '*/*' };
  assert.deepEqual(net.buildUpdateRequestHeaders('github.com'), expected);
  const rh = net.buildUpdateRequestHeaders('release-assets.githubusercontent.com', 512);
  assert.deepEqual(rh, { Host: 'release-assets.githubusercontent.com', 'User-Agent': 'viewsesh-updater', Accept: '*/*', Range: 'bytes=512-' });
  const seen: Net.UpdateTransportRequest[] = [];
  const transport: Net.UpdateTransport = async (req) => {
    seen.push(req);
    return resp(200, new TextEncoder().encode('{}'));
  };
  const r = await net.fetchWithAllowList({ url: `${GH}/releases/download/v0.2.0/viewsesh-update.json`, maxBytes: 1024, transport });
  assert.ok(r.ok && seen.length === 1);
  assert.deepEqual(
    [seen[0]!.method, seen[0]!.session, seen[0]!.partition, seen[0]!.dnsOverHttps, seen[0]!.headers],
    ['GET', undefined, undefined, false, expected],
  );
});

test('REQ-UPD-001 REQ-SEC-303 REQ-SEC-310 release feed ignores overrides, resolves latest tag without following redirect, and builds verified notify URL', async () => {
  const net = await load();
  assert.equal(net.RELEASE_REPOSITORY, REPO);
  const ov = {
    env: { VIEWSESH_UPDATE_FEED: 'https://e.x' },
    argv: ['--update-feed=https://e.x'],
    settingFeedUrl: 'https://e.x',
    testFeedUrl: 'https://127.0.0.1:9443',
  };
  const rel = net.resolveFeedConfig('release', ov);
  assert.deepEqual(rel, { repository: REPO, baseUrl: GH });
  assert.equal(net.resolveFeedConfig('test', { testFeedUrl: 'https://127.0.0.1:9443/feed' }).testOrigin, 'https://127.0.0.1:9443');
  const tagTx: Net.UpdateTransport = async (req) => {
    assert.equal(req.url, `${GH}/releases/latest`);
    return redir(`${GH}/releases/tag/v0.2.1`);
  };
  assert.deepEqual(await net.resolveLatestTag({ baseUrl: rel.baseUrl, transport: tagTx }), { ok: true, tag: 'v0.2.1', version: '0.2.1' });
  const badTag = await net.resolveLatestTag({ baseUrl: rel.baseUrl, transport: async () => redir(`${GH}/releases/tag/bad-tag`) });
  assert.equal(badTag.ok, false);
  assert.equal(net.buildNotifyReleaseUrl('0.2.1'), `${GH}/releases/tag/v0.2.1`);
  assert.throws(() => net.buildNotifyReleaseUrl('0.2.1/../../evil'));
});

test('REQ-SEC-313 stalling connection and exceeded manifest deadline fail with timeout', async () => {
  const net = await load();
  assert.deepEqual([net.IDLE_TIMEOUT_MS, net.MANIFEST_PHASE_TIMEOUT_MS], [30_000, 120_000]);
  const url = `${GH}/releases/download/v0.2.0/viewsesh-update.json`;
  let clock = 1_000;
  const slowHop: Net.UpdateTransport = async () => {
    clock += 10_000;
    return redir(`${RA}/m`);
  };
  assert.deepEqual(await net.fetchWithAllowList({ url, maxBytes: 1024, deadlineMs: 5_000, now: () => clock, transport: slowHop }), {
    ok: false,
    code: 'timeout',
  });
  const hang: Net.UpdateTransport = () => new Promise((resolve) => setTimeout(() => resolve(resp(200)), 200).unref());
  assert.deepEqual(await net.fetchWithAllowList({ url, maxBytes: 1024, idleTimeoutMs: 25, transport: hang }), { ok: false, code: 'timeout' });
});

test('REQ-UPD-019 REQ-SEC-316 safe updates dir, filename rules, symlink refusal, range resume, 7-day partial expiry, and stale cleanup', async (t) => {
  const [net, tmp] = [await load(), tmpDir(t, 'viewsesh-upd-net-')];
  for (const good of ['RELEASES', 'viewsesh-0.2.0-full.nupkg', 'a1_b2.zip']) assert.equal(net.isValidUpdateFileName(good), true);
  for (const bad of ['', '../x', 'a/b', 'a\\b', '.hidden', 'a'.repeat(129)]) assert.equal(net.isValidUpdateFileName(bad), false);
  const updatesDir = await net.ensureSafeUpdatesDir(tmp, HOST_PLATFORM);
  assert.equal(updatesDir, path.join(tmp, 'updates'));
  if (process.platform !== 'win32') assert.equal(fs.statSync(updatesDir).mode & 0o777, 0o700);
  const symCache = path.join(tmp, 'sym-cache');
  fs.mkdirSync(symCache);
  fs.symlinkSync(tmp, path.join(symCache, 'updates'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(() => net.ensureSafeUpdatesDir(symCache, HOST_PLATFORM));
  const dest = path.join(updatesDir, '0.2.0');
  fs.mkdirSync(dest, { recursive: true });
  const [url, full] = [`${RA}/pkg.bin`, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])];
  const dl = (localName: string, expectedSize: number, transport?: Net.UpdateTransport, nowMs?: number) =>
    net.downloadVerifiedToDir({ url, destDir: dest, localName, expectedSize, transport, nowMs });
  assert.deepEqual(await dl('../bad', 8), { ok: false, code: 'invalid-name' });
  assert.deepEqual(await dl('over.bin', 4, async () => resp(200, full)), { ok: false, code: 'size-limit' });
  assert.equal((await dl('pkg.bin', 8, async () => resp(200, full.subarray(0, 4)))).ok, false);
  let sawRange: string | undefined;
  const p2 = await dl('pkg.bin', 8, async (req) => {
    sawRange = req.headers.Range;
    return resp(206, full.subarray(4), { 'content-range': 'bytes 4-7/8' });
  });
  assert.ok(p2.ok && sawRange === 'bytes=4-' && p2.resumedFrom === 4 && p2.bytesWritten === 8 && Buffer.compare(fs.readFileSync(p2.filePath), full) === 0);
  assert.equal((await dl('stale.bin', 8, async () => resp(200, full.subarray(0, 3)))).ok, false);
  const oldDate = new Date(Date.now() - net.PARTIAL_MAX_AGE_MS - 60_000);
  for (const f of fs.readdirSync(dest)) if (f.startsWith('stale.bin')) fs.utimesSync(path.join(dest, f), oldDate, oldDate);
  let staleRange: string | undefined = 'unset';
  const fullTx: Net.UpdateTransport = async (req) => {
    staleRange = req.headers.Range;
    return resp(200, full);
  };
  const p4 = await dl('stale.bin', 8, fullTx, Date.now());
  assert.ok(p4.ok && staleRange === undefined && p4.resumedFrom === 0);
  fs.mkdirSync(path.join(updatesDir, '0.1.0'), { recursive: true });
  const removed = await net.cleanupStaleUpdates(updatesDir, new Set(['0.2.0']));
  assert.ok(removed.includes('0.1.0') && !fs.existsSync(path.join(updatesDir, '0.1.0')) && fs.existsSync(dest));
});

test('REQ-SEC-300 REQ-SEC-309 main process and verify.ts never transitively import updates/network.ts or node:https', () => {
  const srcRoot = path.resolve(import.meta.dirname, '..', 'src');
  const mainDir = path.join(srcRoot, 'main');
  const files = [
    ...fs
      .readdirSync(mainDir)
      .filter((f) => f.endsWith('.ts'))
      .map((f) => path.join(mainDir, f)),
    path.join(srcRoot, 'updates', 'verify.ts'),
  ];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.equal(/from\s+['"][^'"]*network\.ts['"]/.test(src), false, `${path.basename(f)} must not import updates/network.ts`);
    assert.equal(/['"](?:node:)?https?['"]/.test(src), false, `${path.basename(f)} must not import http/https`);
  }
});

test('REQ-SEC-313 REQ-UPD-019 active streaming download exceeds idleTimeoutMs via onActivity, stalled request aborts signal, and 206 requires Content-Range', async (t) => {
  const [net, tmp] = [await load(), tmpDir(t, 'viewsesh-upd-stream-')];
  const url = `${RA}/stream.bin`;
  const streamTx: Net.UpdateTransport = async (req) => {
    for (let i = 0; i < 4; i += 1) {
      await new Promise((r) => setTimeout(r, 20));
      (req as { onActivity?: () => void }).onActivity?.();
    }
    return resp(200, new Uint8Array([1, 2, 3, 4]));
  };
  const okStream = await net.fetchWithAllowList({ url, maxBytes: 64, idleTimeoutMs: 45, transport: streamTx });
  assert.equal(okStream.ok, true, 'active streaming download with chunks < idleTimeoutMs must succeed');
  let aborted = false;
  const stallTx: Net.UpdateTransport = (req) =>
    new Promise((resolve) => {
      (req as { signal?: AbortSignal }).signal?.addEventListener('abort', () => {
        aborted = true;
      });
      setTimeout(() => resolve(resp(200)), 150).unref();
    });
  assert.deepEqual(await net.fetchWithAllowList({ url, maxBytes: 64, idleTimeoutMs: 25, transport: stallTx }), { ok: false, code: 'timeout' });
  assert.equal(aborted, true, 'idle timeout must abort transport signal');
  const full = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(
    (await net.downloadVerifiedToDir({ url, destDir: tmp, localName: 'r.bin', expectedSize: 8, transport: async () => resp(200, full.subarray(0, 3)) })).ok,
    false,
  );
  const bad206 = await net.downloadVerifiedToDir({
    url,
    destDir: tmp,
    localName: 'r.bin',
    expectedSize: 8,
    transport: async () => resp(206, full.subarray(3)),
  });
  assert.equal(bad206.ok, false, '206 without Content-Range must fail');
  assert.equal(
    (await net.downloadVerifiedToDir({ url, destDir: tmp, localName: 'r2.bin', expectedSize: 8, transport: async () => resp(200, full.subarray(0, 3)) })).ok,
    false,
  );
  const restart200 = await net.downloadVerifiedToDir({ url, destDir: tmp, localName: 'r2.bin', expectedSize: 8, transport: async () => resp(200, full) });
  assert.ok(restart200.ok && restart200.resumedFrom === 0 && restart200.bytesWritten === 8);
});
