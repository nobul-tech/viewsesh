// Isolated update-process check worker: tag lookup, manifest verify, notify report, verified download (RFC-0010 REQ-UPD-001, 010, 019; REQ-SEC-300..306, 310, 313, 316).
import fs from 'node:fs/promises';
import path from 'node:path';
import type { BuildFlavour, Platform } from '@viewsesh/core/paths';
import {
  downloadVerifiedToDir,
  fetchWithAllowList,
  IDLE_TIMEOUT_MS,
  MANIFEST_PHASE_TIMEOUT_MS,
  resolveFeedConfig,
  resolveLatestTag,
  type UpdateTransport,
} from './network.ts';
import {
  buildNotifyReleaseUrl,
  compareSemver,
  MAX_MANIFEST_BYTES,
  MAX_SIGNATURE_BYTES,
  type UpdateInstallRoute,
  type UpdateKeyEntry,
  verifyDownloadedFile,
  verifySignedManifest,
} from './verify.ts';

type ReqA = Readonly<{ runningVersion: string; platform: Platform; arch: 'x64' | 'arm64'; route: UpdateInstallRoute; highestVerifiedVersion: string | null }>;
export type UpdateWorkerRequest = ReqA & Readonly<{ updatesDir: string; flavour: BuildFlavour; embeddedKey: UpdateKeyEntry; testFeedUrl?: string }>;
type DlFile = Readonly<{ role: string; localName: string; filePath: string; size: number; sha256: string }>;
type ResOk =
  | { status: 'up-to-date'; tag: string; version: string }
  | { status: 'notify-available'; version: string; tag: string; releaseUrl: string; verifiedKeyId: string }
  | { status: 'downloaded'; version: string; tag: string; stagingDir: string; files: readonly DlFile[]; verifiedKeyId: string };
export type UpdateWorkerResult = Readonly<ResOk | { status: 'failed'; code: string; hostSha256?: string }>;
type WorkerDeps = Readonly<{ transport?: UpdateTransport; now?: () => number; idleTimeoutMs?: number; manifestPhaseTimeoutMs?: number }>;
const fail = (code: string, hostSha256?: string): UpdateWorkerResult => ({ status: 'failed', code, ...(hostSha256 ? { hostSha256 } : {}) });

/** Runs one isolated update check cycle without touching any library handle (REQ-SEC-300, REQ-UPD-001, 010, 019). @pre Worker request. @post Result. @undefinedBehaviour None. */
export async function runUpdateCheck(req: UpdateWorkerRequest, deps?: WorkerDeps): Promise<UpdateWorkerResult> {
  try {
    const [now, idleTimeoutMs, phaseMs] = [
      deps?.now ?? Date.now,
      deps?.idleTimeoutMs ?? IDLE_TIMEOUT_MS,
      deps?.manifestPhaseTimeoutMs ?? MANIFEST_PHASE_TIMEOUT_MS,
    ];
    const [startMs, feed] = [now(), resolveFeedConfig(req.flavour, req.testFeedUrl ? { testFeedUrl: req.testFeedUrl } : undefined)];
    const net = () => ({
      allowTestOrigin: feed.testOrigin,
      idleTimeoutMs,
      deadlineMs: Math.max(0, phaseMs - (now() - startMs)),
      now,
      transport: deps?.transport,
    });
    const tagRes = await resolveLatestTag({ baseUrl: feed.baseUrl, ...net() });
    if (!tagRes.ok) return fail(tagRes.code, tagRes.hostSha256);
    if (compareSemver(tagRes.version, req.runningVersion) <= 0) return { status: 'up-to-date', tag: tagRes.tag, version: tagRes.version };
    const dlBase = `${feed.baseUrl}/releases/download/${tagRes.tag}`;
    const mRes = await fetchWithAllowList({ url: `${dlBase}/viewsesh-update.json`, maxBytes: MAX_MANIFEST_BYTES, ...net() });
    if (!mRes.ok) return fail(mRes.code, mRes.hostSha256);
    const sRes = await fetchWithAllowList({ url: `${dlBase}/viewsesh-update.json.sig`, maxBytes: MAX_SIGNATURE_BYTES, ...net() });
    if (!sRes.ok) return fail(sRes.code, sRes.hostSha256);
    const ver = await verifySignedManifest({
      ...req,
      manifestBytes: mRes.body,
      signatureBytes: sRes.body,
      expectedRepository: feed.repository,
      expectedTag: tagRes.tag,
    });
    if (!ver.ok) return fail(ver.code);
    const [version, tag, verifiedKeyId] = [ver.manifest.version, ver.manifest.tag, ver.verifiedKeyId];
    if (req.route === 'notify') return { status: 'notify-available', version, tag, releaseUrl: buildNotifyReleaseUrl(version, feed.repository), verifiedKeyId };
    const rootSt = await fs.lstat(req.updatesDir).catch(() => null);
    if (rootSt?.isSymbolicLink()) return fail('symlink');
    const stagingDir = path.join(req.updatesDir, version);
    await fs.mkdir(stagingDir, { recursive: true, mode: 0o700 });
    if (process.platform !== 'win32') await fs.chmod(stagingDir, 0o700);
    const files: DlFile[] = [];
    for (const f of ver.matchedFiles) {
      const [expectedSize, url] = [Number(f.size), `${dlBase}/${encodeURIComponent(f.asset)}`];
      const dlOpts = { url, destDir: stagingDir, localName: f.local_name, expectedSize, allowTestOrigin: feed.testOrigin, nowMs: now() };
      const dl = await downloadVerifiedToDir({ ...dlOpts, transport: deps?.transport, idleTimeoutMs });
      if (!dl.ok) return fail(dl.code, dl.hostSha256);
      const chk = await verifyDownloadedFile(dl.filePath, expectedSize, f.sha256);
      if (!chk.ok) return fail(chk.code);
      files.push({ role: f.role, localName: f.local_name, filePath: dl.filePath, size: chk.size, sha256: chk.sha256 });
    }
    return { status: 'downloaded', version, tag, stagingDir, files, verifiedKeyId };
  } catch {
    return fail('network-error');
  }
}
