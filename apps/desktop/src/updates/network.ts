// Isolated update-process HTTPS client: allow-list, redirects, minimal headers, timeouts, safe updates dir, resume (RFC-0010 REQ-UPD-001, 019; REQ-SEC-300..303, 309, 310, 313, 314, 316).
import fs from 'node:fs/promises';
import https from 'node:https';
import path from 'node:path';
import { type BuildFlavour, hashPath, type Platform } from '@viewsesh/core/paths';
import {
  buildNotifyReleaseUrl,
  isValidUpdateFileName,
  MAX_MANIFEST_BYTES,
  MAX_SIGNATURE_BYTES,
  RELEASE_REPOSITORY,
  SEMVER_RE,
  UPDATE_FILENAME_RE,
} from './verify.ts';

export { buildNotifyReleaseUrl, isValidUpdateFileName, MAX_MANIFEST_BYTES, MAX_SIGNATURE_BYTES, RELEASE_REPOSITORY, SEMVER_RE, UPDATE_FILENAME_RE };
export const ALLOWED_UPDATE_HOSTS: ReadonlySet<string> = new Set(['github.com', 'release-assets.githubusercontent.com']);
export const [MAX_REDIRECTS, IDLE_TIMEOUT_MS, MANIFEST_PHASE_TIMEOUT_MS, PARTIAL_MAX_AGE_MS] = [5, 30_000, 120_000, 7 * 86_400_000];
export const UPDATE_HOST_RESOLVER_CONFIG = Object.freeze({ secureDnsMode: 'off' as const });
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
type HMap = Readonly<Record<string, string | undefined>>;
type ReqBase = Readonly<{ url: string; method: 'GET'; headers: Readonly<Record<string, string>>; idleTimeoutMs: number; maxBytes: number }>;
export type UpdateTransportRequest = ReqBase &
  Readonly<{ session?: undefined; partition?: undefined; dnsOverHttps: false; signal?: AbortSignal; onActivity?: () => void }>;
export type UpdateTransportResponse = Readonly<{ status: number; headers: HMap; body: Uint8Array }>;
export type UpdateTransport = (req: UpdateTransportRequest) => Promise<UpdateTransportResponse>;
type FetchErr = 'host-denied' | 'redirect-limit' | 'size-limit' | 'timeout' | 'http-status' | 'network-error';
type NetOpts = Readonly<{ allowTestOrigin?: string; idleTimeoutMs?: number; deadlineMs?: number; now?: () => number; transport?: UpdateTransport }>;
type FetchRes =
  | { ok: true; status: number; headers: HMap; body: Uint8Array; finalUrl: string; redirects: number }
  | { ok: false; code: FetchErr; hostSha256?: string; status?: number };
type DlRes =
  | { ok: true; filePath: string; bytesWritten: number; resumedFrom: number }
  | { ok: false; code: 'invalid-name' | 'symlink' | FetchErr; hostSha256?: string };
type UrlErr = 'invalid-url' | 'scheme' | 'port' | 'userinfo' | 'host-denied';
class TimeoutError extends Error {}
class SizeLimitError extends Error {}
const hdr = (h: HMap, n: string): string | undefined => Object.entries(h).find(([k]) => k.toLowerCase() === n)?.[1];
const errCode = (e: unknown): unknown => (e as { code?: unknown }).code;
const tryUrl = (raw: string, base?: string): URL | null => {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
};
const isSym = (p: string): Promise<boolean> =>
  fs.lstat(p).then(
    (s) => s.isSymbolicLink(),
    (e: unknown) => (errCode(e) === 'ENOENT' ? false : Promise.reject(e)),
  );

/** Resolves update feed config; release builds ignore overrides (REQ-SEC-303). @pre Flavour. @post Feed config. @undefinedBehaviour Throws on bad testFeedUrl. */
export function resolveFeedConfig(
  flavour: BuildFlavour,
  overrides?: Readonly<{ env?: HMap; argv?: readonly string[]; settingFeedUrl?: string; testFeedUrl?: string }>,
): Readonly<{ repository: string; baseUrl: string; testOrigin?: string }> {
  const baseUrl = `https://github.com/${RELEASE_REPOSITORY}`;
  if (flavour !== 'test' || !overrides?.testFeedUrl) return { repository: RELEASE_REPOSITORY, baseUrl };
  return { repository: RELEASE_REPOSITORY, baseUrl: overrides.testFeedUrl.replace(/\/+$/, ''), testOrigin: new URL(overrides.testFeedUrl).origin };
}
/** Validates an update URL for HTTPS port 443, no userinfo, and exact host allow-list (REQ-SEC-301). @pre Raw URL. @post Parsed URL or refusal. @undefinedBehaviour None. */
export function validateUpdateUrl(
  rawUrl: string,
  allowTestOrigin?: string,
): { ok: true; url: URL; host: string } | { ok: false; reason: UrlErr; hostSha256: string } {
  const url = tryUrl(rawUrl);
  if (!url) return { ok: false, reason: 'invalid-url', hostSha256: hashPath('') };
  const host = url.hostname.toLowerCase();
  const deny = (reason: UrlErr) => ({ ok: false as const, reason, hostSha256: hashPath(host) });
  if (url.protocol !== 'https:') return deny('scheme');
  if (url.username || url.password) return deny('userinfo');
  if (allowTestOrigin !== undefined && url.origin === allowTestOrigin) return { ok: true, url, host };
  if (url.port && url.port !== '443') return deny('port');
  return ALLOWED_UPDATE_HOSTS.has(host) ? { ok: true, url, host } : deny('host-denied');
}
/** Builds minimal update GET headers (REQ-SEC-302). @pre Host and optional offset. @post Headers. @undefinedBehaviour None. */
export const buildUpdateRequestHeaders = (host: string, rangeStart?: number): Readonly<Record<string, string>> =>
  rangeStart !== undefined
    ? { Host: host, 'User-Agent': 'viewsesh-updater', Accept: '*/*', Range: `bytes=${rangeStart}-` }
    : { Host: host, 'User-Agent': 'viewsesh-updater', Accept: '*/*' };
function defaultHttpsTransport(req: UpdateTransportRequest): Promise<UpdateTransportResponse> {
  return new Promise((resolve, reject) => {
    const cr = https.request(req.url, { method: 'GET', headers: { ...req.headers }, timeout: req.idleTimeoutMs }, (res) => {
      const [chunks, headers]: [Buffer[], Record<string, string | undefined>] = [[], {}];
      let total = 0;
      for (const [k, v] of Object.entries(res.headers)) headers[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : v;
      res.on('data', (c: Buffer) => {
        req.onActivity?.();
        total += c.byteLength;
        if (total > req.maxBytes) cr.destroy(new SizeLimitError());
        else chunks.push(c);
      });
      res.on('end', () => {
        done();
        resolve({ status: res.statusCode ?? 0, headers, body: new Uint8Array(Buffer.concat(chunks)) });
      });
      res.on('error', (e) => {
        done();
        reject(e);
      });
    });
    const onAbort = () => cr.destroy(new TimeoutError());
    const done = () => req.signal?.removeEventListener('abort', onAbort);
    req.signal?.addEventListener('abort', onAbort, { once: true });
    cr.on('timeout', onAbort)
      .on('error', (e) => {
        done();
        reject(e);
      })
      .end();
  });
}
async function runWithIdleAndDeadline(
  tx: UpdateTransport,
  baseReq: Omit<UpdateTransportRequest, 'signal' | 'onActivity'>,
  remainingMs?: number,
): Promise<UpdateTransportResponse> {
  const ac = new AbortController();
  let [idleTimer, deadTimer]: [ReturnType<typeof setTimeout> | undefined, ReturnType<typeof setTimeout> | undefined] = [undefined, undefined];
  try {
    return await new Promise<UpdateTransportResponse>((resolve, reject) => {
      const failTimeout = () => {
        ac.abort();
        reject(new TimeoutError());
      };
      const armIdle = () => {
        if (idleTimer !== undefined) clearTimeout(idleTimer);
        idleTimer = setTimeout(failTimeout, baseReq.idleTimeoutMs);
        idleTimer.unref?.();
      };
      armIdle();
      if (remainingMs !== undefined) {
        deadTimer = setTimeout(failTimeout, Math.max(0, remainingMs));
        deadTimer.unref?.();
      }
      tx({ ...baseReq, signal: ac.signal, onActivity: armIdle }).then(resolve, reject);
    });
  } finally {
    if (idleTimer !== undefined) clearTimeout(idleTimer);
    if (deadTimer !== undefined) clearTimeout(deadTimer);
  }
}
/** Fetches a URL under allow-list, 5-hop redirect cap, size limit, and resettable idle/deadline timeouts (REQ-SEC-301, 302, 313, 314). @pre Options. @post Result. @undefinedBehaviour None. */
export async function fetchWithAllowList(
  o: NetOpts & Readonly<{ url: string; maxBytes: number; rangeStart?: number; followRedirects?: boolean }>,
): Promise<FetchRes> {
  const [follow, idleMs, now, tx] = [o.followRedirects ?? true, o.idleTimeoutMs ?? IDLE_TIMEOUT_MS, o.now ?? Date.now, o.transport ?? defaultHttpsTransport];
  const [startMs, expired] = [now(), () => o.deadlineMs !== undefined && now() - startMs > o.deadlineMs];
  let [url, redirects] = [o.url, 0];
  for (;;) {
    const v = validateUpdateUrl(url, o.allowTestOrigin);
    if (!v.ok) return { ok: false, code: 'host-denied', hostSha256: v.hostSha256 };
    if (expired()) return { ok: false, code: 'timeout' };
    const headers = buildUpdateRequestHeaders(v.host, o.rangeStart);
    const baseReq = {
      url,
      method: 'GET' as const,
      headers,
      idleTimeoutMs: idleMs,
      maxBytes: o.maxBytes,
      session: undefined,
      partition: undefined,
      dnsOverHttps: false as const,
    };
    const remMs = o.deadlineMs !== undefined ? Math.max(0, o.deadlineMs - (now() - startMs)) : undefined;
    let resp: UpdateTransportResponse;
    try {
      resp = await runWithIdleAndDeadline(tx, baseReq, remMs);
    } catch (e) {
      return { ok: false, code: e instanceof TimeoutError ? 'timeout' : e instanceof SizeLimitError ? 'size-limit' : 'network-error' };
    }
    if (expired()) return { ok: false, code: 'timeout' };
    if (resp.body.byteLength > o.maxBytes) return { ok: false, code: 'size-limit' };
    if (REDIRECTS.has(resp.status)) {
      if (!follow) return { ok: true, status: resp.status, headers: resp.headers, body: resp.body, finalUrl: url, redirects };
      const loc = hdr(resp.headers, 'location');
      if (!loc) return { ok: false, code: 'http-status', status: resp.status };
      if (redirects >= MAX_REDIRECTS) return { ok: false, code: 'redirect-limit' };
      const next = tryUrl(loc, url);
      if (!next) return { ok: false, code: 'host-denied', hostSha256: hashPath('') };
      [url, redirects] = [next.toString(), redirects + 1];
      continue;
    }
    return resp.status === 200 || resp.status === 206
      ? { ok: true, status: resp.status, headers: resp.headers, body: resp.body, finalUrl: url, redirects }
      : { ok: false, code: 'http-status', status: resp.status };
  }
}
/** Reads `/releases/latest` without following redirects and parses `v<SemVer>` (REQ-UPD-001, REQ-SEC-301). @pre Feed opts. @post Tag + version. @undefinedBehaviour None. */
export async function resolveLatestTag(
  o: NetOpts & Readonly<{ baseUrl: string }>,
): Promise<{ ok: true; tag: string; version: string } | { ok: false; code: string; hostSha256?: string }> {
  const res = await fetchWithAllowList({ ...o, url: `${o.baseUrl.replace(/\/+$/, '')}/releases/latest`, maxBytes: MAX_MANIFEST_BYTES, followRedirects: false });
  if (!res.ok) return res;
  const loc = hdr(res.headers, 'location');
  if (!REDIRECTS.has(res.status) || !loc) return { ok: false, code: 'invalid-tag' };
  const resolved = validateUpdateUrl(loc, o.allowTestOrigin);
  if (!resolved.ok) return { ok: false, code: 'host-denied', hostSha256: resolved.hostSha256 };
  const tag = /\/releases\/tag\/(v[^/?#]+)$/.exec(resolved.url.pathname)?.[1];
  const version = tag?.slice(1);
  return tag && version && SEMVER_RE.test(version) ? { ok: true, tag, version } : { ok: false, code: 'invalid-tag' };
}
/** Ensures `<cacheDir>/updates` is a non-symlink 0o700 directory (REQ-SEC-316). @pre Cache dir. @post Updates dir. @undefinedBehaviour Throws on symlink/non-dir. */
export async function ensureSafeUpdatesDir(cacheDir: string, platform?: Platform): Promise<string> {
  const dir = path.join(cacheDir, 'updates');
  const check = async (): Promise<void> => {
    const st = await fs.lstat(dir);
    if (st.isSymbolicLink() || !st.isDirectory()) throw new Error('REQ-SEC-316: updates directory must be a non-symlink directory.');
  };
  await check().catch(async (e: unknown) => {
    if (errCode(e) !== 'ENOENT') throw e;
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    await check();
  });
  if ((platform ?? process.platform) !== 'win32') await fs.chmod(dir, 0o700);
  return dir;
}
/** Removes stale entries under `updatesDir` except `keepVersions` (REQ-SEC-316). @pre Updates dir. @post Removed names. @undefinedBehaviour None. */
export async function cleanupStaleUpdates(updatesDir: string, keepVersions?: ReadonlySet<string>): Promise<readonly string[]> {
  const entries = await fs.readdir(updatesDir, { withFileTypes: true }).catch((e: unknown) => (errCode(e) === 'ENOENT' ? [] : Promise.reject(e)));
  const removed = entries.filter((e) => !keepVersions?.has(e.name)).map((e) => e.name);
  for (const name of removed) await fs.rm(path.join(updatesDir, name), { recursive: true, force: true });
  return removed;
}
/** Downloads an asset into `destDir/<localName>` with `.partial` range resume, 7-day expiry, symlink refusal, and size caps (REQ-UPD-019, REQ-SEC-306, 316). @pre DestDir. @post Result. @undefinedBehaviour None. */
export async function downloadVerifiedToDir(
  o: NetOpts & Readonly<{ url: string; destDir: string; localName: string; expectedSize: number; nowMs?: number }>,
): Promise<DlRes> {
  if (!isValidUpdateFileName(o.localName)) return { ok: false, code: 'invalid-name' };
  const [finalPath, partPath] = [path.join(o.destDir, o.localName), path.join(o.destDir, `${o.localName}.partial`)];
  if ((await isSym(o.destDir)) || (await isSym(finalPath)) || (await isSym(partPath))) return { ok: false, code: 'symlink' };
  const rmFail = async (code: 'network-error' | 'size-limit') => {
    await fs.rm(partPath, { force: true });
    return { ok: false as const, code };
  };
  let resumedFrom = 0;
  const st = await fs.lstat(partPath).catch((e: unknown) => (errCode(e) === 'ENOENT' ? null : ('err' as const)));
  if (st === 'err') return { ok: false, code: 'network-error' };
  if (st) {
    if ((o.nowMs ?? Date.now()) - st.mtimeMs > PARTIAL_MAX_AGE_MS || st.size <= 0 || st.size >= o.expectedSize) await fs.rm(partPath, { force: true });
    else resumedFrom = st.size;
  }
  const res = await fetchWithAllowList({ ...o, maxBytes: o.expectedSize, rangeStart: resumedFrom > 0 ? resumedFrom : undefined });
  if (!res.ok) return { ok: false, code: res.code, ...(res.hostSha256 ? { hostSha256: res.hostSha256 } : {}) };
  const isAppend = resumedFrom > 0 && res.status === 206;
  const cr = isAppend ? hdr(res.headers, 'content-range') : undefined;
  if (isAppend && !cr?.startsWith(`bytes ${resumedFrom}-`)) return rmFail('network-error');
  if (!isAppend) resumedFrom = 0;
  const totalWritten = resumedFrom + res.body.byteLength;
  if (totalWritten > o.expectedSize) return rmFail('size-limit');
  await (isAppend ? fs.appendFile(partPath, res.body, { mode: 0o600 }) : fs.writeFile(partPath, res.body, { mode: 0o600 }));
  if (totalWritten < o.expectedSize) return { ok: false, code: 'network-error' };
  await fs.rename(partPath, finalPath);
  return { ok: true, filePath: finalPath, bytesWritten: totalWritten, resumedFrom };
}
