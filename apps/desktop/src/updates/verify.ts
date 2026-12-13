// Update manifest Ed25519 verification, SemVer 2.0.0 ordering, file hash checks, and 12-month key-rotation validation via WebCrypto (RFC-0010 REQ-UPD-017; REQ-SEC-304..306, 311, 312, 315).
import fs from 'node:fs/promises';
import type { Platform } from '@viewsesh/core/paths';
import { isValidUpdateFileName, MAX_MANIFEST_BYTES, MAX_SIGNATURE_BYTES, SEMVER_RE } from './network.ts';

export type UpdateInstallRoute = 'squirrel-windows' | 'squirrel-mac' | 'notify';
export type UpdateKeyEntry = Readonly<{ id: string; publicKey: string; createdAt: string; lost: boolean }>;
export type UpdateKeyRecord = Readonly<{ v: 1; keys: readonly UpdateKeyEntry[] }>;
type FileMeta = Readonly<{ platform: Platform; arch: 'x64' | 'arm64'; route: Exclude<UpdateInstallRoute, 'notify'>; role: string }>;
export type ManifestFileEntry = FileMeta & Readonly<{ asset: string; local_name: string; size: string; sha256: string }>;
type ManifestMeta = Readonly<{ v: 1; repository: string; version: string; tag: string; build_hash: string; key: string }>;
export type UpdateManifest = ManifestMeta & Readonly<{ files: readonly ManifestFileEntry[] }>;
export type ReleaseHistoryEntry = Readonly<{ tag: string; publishedAt: string; keyId: string }>;
type ErrA = 'manifest-too-large' | 'sig-too-large' | 'sig-invalid' | 'json-invalid' | 'schema-invalid' | 'repo-mismatch';
type ErrB = 'tag-mismatch' | 'version-invalid' | 'downgrade' | 'high-water-violation' | 'missing-route-entry' | 'invalid-local-name';
type RotErr = 'missing-required-key' | 'extra-unknown-key' | 'invalid-signature' | 'key-change-unauthenticated';
type VInA = Readonly<{ manifestBytes: Uint8Array; signatureBytes: Uint8Array; embeddedKey: UpdateKeyEntry }>;
type VInB = Readonly<{ expectedRepository: string; expectedTag: string; runningVersion: string; highestVerifiedVersion: string | null }>;
type VInC = Readonly<{ platform: Platform; arch: 'x64' | 'arm64'; route: UpdateInstallRoute; parseJson?: (t: string) => unknown }>;
type VRes = { ok: true; manifest: UpdateManifest; matchedFiles: readonly ManifestFileEntry[]; verifiedKeyId: string } | { ok: false; code: ErrA | ErrB };
type RInA = Readonly<{ manifestBytes: Uint8Array; signatureBytes: Uint8Array; keyRecord: UpdateKeyRecord }>;
type RInB = Readonly<{ previousReleaseKeyId: string | null; history: readonly ReleaseHistoryEntry[]; nowMs: number }>;
type RRes = { ok: true; keyChanged: boolean; summaryNote: string | null } | { ok: false; code: RotErr; detail: string };
type FileRes = { ok: true; size: number; sha256: string } | { ok: false; code: 'read-error' | 'size-mismatch' | 'hash-mismatch'; deleted: boolean };
const [HEX16, HEX64, UINT, B64] = [/^[0-9a-f]{16}$/, /^[0-9a-f]{64}$/, /^(?:0|[1-9]\d*)$/, /^[A-Za-z0-9+/]+={0,2}$/];
const SIG_RE = /^ed25519 ([0-9a-f]{16}) ([A-Za-z0-9+/]+={0,2})$/;
const [PLATS, ARCHS, ROUTES] = [new Set(['darwin', 'win32', 'linux']), new Set(['x64', 'arm64']), new Set(['squirrel-windows', 'squirrel-mac'])];
const UTF8 = new TextDecoder('utf-8', { fatal: true });
const toBuf = (b: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(b);
const decB64 = (s: string): Uint8Array | null => (s && s.length % 4 === 0 && B64.test(s) ? new Uint8Array(Buffer.from(s, 'base64')) : null);
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown, re?: RegExp): v is string => typeof v === 'string' && (!re || re.test(v));
const fail = <C extends string>(code: C) => ({ ok: false as const, code });
const parseJsonBytes = (b: Uint8Array, fn: (t: string) => unknown = JSON.parse): { ok: true; value: unknown } | { ok: false } => {
  try {
    return { ok: true, value: fn(UTF8.decode(b)) };
  } catch {
    return { ok: false };
  }
};
/** Checks valid SemVer 2.0.0 without leading `v` (REQ-SEC-305). @pre Version string. @post Boolean. @undefinedBehaviour None. */
export const isValidSemver = (version: string): boolean => SEMVER_RE.test(version);
/** Compares two SemVer 2.0.0 versions per §11 precedence (REQ-SEC-305). @pre Valid SemVer `a`, `b`. @post `-1`, `0`, or `1`. @undefinedBehaviour Throws on invalid SemVer. */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const [ma, mb] = [SEMVER_RE.exec(a), SEMVER_RE.exec(b)];
  if (!ma || !mb) throw new Error('REQ-SEC-305: invalid SemVer 2.0.0 string.');
  for (let i = 1; i <= 3; i += 1) if (Number(ma[i]) !== Number(mb[i])) return Number(ma[i]) < Number(mb[i]) ? -1 : 1;
  const [pa, pb] = [ma[4], mb[4]];
  if (pa === pb) return 0;
  if (!pa || !pb) return !pa ? 1 : -1;
  const [ia, ib] = [pa.split('.'), pb.split('.')];
  for (let i = 0; i < Math.max(ia.length, ib.length); i += 1) {
    const [sa, sb] = [ia[i], ib[i]];
    if (sa === sb) continue;
    if (sa === undefined || sb === undefined) return sa === undefined ? -1 : 1;
    const [nA, nB] = [/^\d+$/.test(sa), /^\d+$/.test(sb)];
    return nA && nB ? (Number(sa) < Number(sb) ? -1 : 1) : nA !== nB ? (nA ? -1 : 1) : sa < sb ? -1 : 1;
  }
  return 0;
}
/** Computes lowercase 64-char SHA-256 hex digest via WebCrypto (REQ-SEC-306). @pre Bytes. @post Hex digest. @undefinedBehaviour None. */
export const sha256Hex = async (bytes: Uint8Array): Promise<string> =>
  Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', toBuf(bytes))), (b) => b.toString(16).padStart(2, '0')).join('');
/** Derives the 16-hex RFC-0010 key ID from a 32-byte raw Ed25519 public key (REQ-SEC-312). @pre 32-byte key. @post 16-hex ID. @undefinedBehaviour Throws if length !== 32. */
export async function computeKeyId(rawPublicKey: Uint8Array): Promise<string> {
  if (rawPublicKey.byteLength !== 32) throw new Error('REQ-SEC-312: raw Ed25519 public key must be 32 bytes.');
  return (await sha256Hex(rawPublicKey)).slice(0, 16);
}
async function assertValidKey(entry: UpdateKeyEntry): Promise<UpdateKeyEntry> {
  const raw = decB64(entry.publicKey);
  if (entry.lost || raw?.byteLength !== 32 || !HEX16.test(entry.id) || (await computeKeyId(raw)) !== entry.id) throw new Error('REQ-SEC-312: invalid key.');
  return entry;
}
/** Validates that a release build embeds exactly one active Ed25519 key (REQ-SEC-312). @pre Key list. @post Single key. @undefinedBehaviour Throws if count !== 1. */
export async function validateEmbeddedKeyList(keys: readonly UpdateKeyEntry[]): Promise<UpdateKeyEntry> {
  if (keys.length !== 1 || !keys[0]) throw new Error('REQ-SEC-312: release build must embed exactly one manifest key.');
  return assertValidKey(keys[0]);
}
/** Selects the newest non-lost key from the committed key record (REQ-SEC-312). @pre Key record. @post Active key. @undefinedBehaviour Throws if none active. */
export async function selectEmbeddedKey(record: UpdateKeyRecord): Promise<UpdateKeyEntry> {
  if (record.v !== 1 || !Array.isArray(record.keys)) throw new Error('REQ-SEC-312: invalid update key record.');
  const active = record.keys.filter((k) => !k.lost).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (!active[0]) throw new Error('REQ-SEC-312: no active update key in record.');
  return assertValidKey(active[0]);
}
/** Verifies an Ed25519 signature over raw bytes via WebCrypto (REQ-SEC-304). @pre Base64 key, message, signature. @post Boolean. @undefinedBehaviour None. */
export async function verifyEd25519Signature(publicKeyBase64: string, messageBytes: Uint8Array, signatureBytes: Uint8Array): Promise<boolean> {
  const rawPub = decB64(publicKeyBase64);
  if (rawPub?.byteLength !== 32 || signatureBytes.byteLength !== 64) return false;
  try {
    const key = await globalThis.crypto.subtle.importKey('raw', toBuf(rawPub), { name: 'Ed25519' }, false, ['verify']);
    return await globalThis.crypto.subtle.verify({ name: 'Ed25519' }, key, toBuf(signatureBytes), toBuf(messageBytes));
  } catch {
    return false;
  }
}
function parseSigLines(sig: Uint8Array): readonly { keyId: string; sigBytes: Uint8Array }[] | null {
  const dec = parseJsonBytes(sig, (t) => t);
  if (!dec.ok || typeof dec.value !== 'string') return null;
  const out: { keyId: string; sigBytes: Uint8Array }[] = [];
  for (const line of dec.value
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const m = SIG_RE.exec(line);
    const sigBytes = m?.[2] ? decB64(m[2]) : null;
    if (!m?.[1] || sigBytes?.byteLength !== 64) return null;
    out.push({ keyId: m[1], sigBytes });
  }
  return out;
}
function isValidFileEntry(f: unknown): f is ManifestFileEntry {
  if (!isRec(f)) return false;
  const okIds = isStr(f.platform) && PLATS.has(f.platform) && isStr(f.arch) && ARCHS.has(f.arch) && isStr(f.route) && ROUTES.has(f.route);
  const okMeta = isStr(f.role) && f.role.length > 0 && isStr(f.asset) && f.asset.length > 0 && isStr(f.local_name);
  return okIds && okMeta && isStr(f.size, UINT) && isStr(f.sha256, HEX64);
}
/** Verifies bounds and Ed25519 signature BEFORE JSON parsing, then checks repo, tag, SemVer, high-water, route, and `local_name` (REQ-SEC-304, 305, 316). @pre Input. @post Result. @undefinedBehaviour None. */
export async function verifySignedManifest(i: VInA & VInB & VInC): Promise<VRes> {
  if (i.manifestBytes.byteLength > MAX_MANIFEST_BYTES) return fail('manifest-too-large');
  if (i.signatureBytes.byteLength > MAX_SIGNATURE_BYTES) return fail('sig-too-large');
  const sigLines = parseSigLines(i.signatureBytes);
  if (!sigLines?.length) return fail('sig-invalid');
  const matching = sigLines.filter((s) => s.keyId === i.embeddedKey.id);
  if (!(await Promise.all(matching.map((s) => verifyEd25519Signature(i.embeddedKey.publicKey, i.manifestBytes, s.sigBytes)))).some(Boolean))
    return fail('sig-invalid');
  const dec = parseJsonBytes(i.manifestBytes, i.parseJson);
  if (!dec.ok) return fail('json-invalid');
  const p = dec.value;
  if (!isRec(p) || p.v !== 1 || !isStr(p.repository) || !isStr(p.version) || !isStr(p.tag)) return fail('schema-invalid');
  if (!isStr(p.build_hash, HEX64) || !isStr(p.key, HEX16) || !Array.isArray(p.files)) return fail('schema-invalid');
  if (p.repository !== i.expectedRepository) return fail('repo-mismatch');
  if (p.tag !== i.expectedTag) return fail('tag-mismatch');
  if (!isValidSemver(p.version) || p.tag !== `v${p.version}`) return fail('version-invalid');
  if (compareSemver(p.version, i.runningVersion) <= 0) return fail('downgrade');
  if (i.highestVerifiedVersion !== null && compareSemver(p.version, i.highestVerifiedVersion) <= 0) return fail('high-water-violation');
  const files: ManifestFileEntry[] = [];
  for (const f of p.files as unknown[]) {
    if (!isValidFileEntry(f)) return fail('schema-invalid');
    if (!isValidUpdateFileName(f.local_name) || !isValidUpdateFileName(f.asset)) return fail('invalid-local-name');
    files.push(f);
  }
  const matchedFiles = i.route === 'notify' ? [] : files.filter((f) => f.platform === i.platform && f.arch === i.arch && f.route === i.route);
  if (i.route !== 'notify' && matchedFiles.length === 0) return fail('missing-route-entry');
  const manifest: UpdateManifest = { v: 1, repository: p.repository, version: p.version, tag: p.tag, build_hash: p.build_hash, key: p.key, files };
  return { ok: true, manifest, matchedFiles, verifiedKeyId: i.embeddedKey.id };
}
/** Verifies downloaded file size and SHA-256, deleting on mismatch (REQ-SEC-306). @pre Path, size, hash. @post Result with deleted flag. @undefinedBehaviour None. */
export async function verifyDownloadedFile(filePath: string, expectedSize: number, expectedSha256: string): Promise<FileRes> {
  const bytes = await fs.readFile(filePath).then(
    (b) => new Uint8Array(b),
    () => null,
  );
  if (!bytes) return { ok: false, code: 'read-error', deleted: false };
  const rm = (): Promise<boolean> =>
    fs.rm(filePath, { force: true }).then(
      () => true,
      () => false,
    );
  if (bytes.byteLength !== expectedSize) return { ok: false, code: 'size-mismatch', deleted: await rm() };
  const actual = await sha256Hex(bytes);
  return actual === expectedSha256.toLowerCase()
    ? { ok: true, size: bytes.byteLength, sha256: actual }
    : { ok: false, code: 'hash-mismatch', deleted: await rm() };
}
/** Computes required signing key IDs for the current key and non-lost keys embedded in the past 12 months (REQ-SEC-312). @pre Record, history, nowMs. @post Key set. @undefinedBehaviour None. */
export function requiredSigningKeys(record: UpdateKeyRecord, history: readonly ReleaseHistoryEntry[], nowMs: number): ReadonlySet<string> {
  const [byId, req] = [new Map(record.keys.map((k) => [k.id, k])), new Set<string>()];
  const active = record.keys.filter((k) => !k.lost).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (active[0]) req.add(active[0].id);
  const cutoff = new Date(nowMs);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  for (const h of history) {
    const pubMs = Date.parse(h.publishedAt);
    if (Number.isFinite(pubMs) && pubMs >= cutoff.getTime() && pubMs <= nowMs && !byId.get(h.keyId)?.lost) req.add(h.keyId);
  }
  return req;
}
/** Verifies release workflow signatures, rejects unknown/extra keys, and enforces key-rotation authentication (REQ-UPD-017, REQ-SEC-312, 315). @pre Inputs. @post Result. @undefinedBehaviour None. */
export async function verifyReleaseSignaturesAndRotation(i: RInA & RInB): Promise<RRes> {
  const sigLines = parseSigLines(i.signatureBytes);
  if (!sigLines?.length) return { ok: false, code: 'invalid-signature', detail: 'Malformed or empty signature file.' };
  const [reqKeys, byId, verified] = [requiredSigningKeys(i.keyRecord, i.history, i.nowMs), new Map(i.keyRecord.keys.map((k) => [k.id, k])), new Set<string>()];
  for (const s of sigLines) {
    const entry = byId.get(s.keyId);
    if (!entry || !reqKeys.has(s.keyId)) return { ok: false, code: 'extra-unknown-key', detail: `Unexpected signing key ${s.keyId}.` };
    if (!(await verifyEd25519Signature(entry.publicKey, i.manifestBytes, s.sigBytes)))
      return { ok: false, code: 'invalid-signature', detail: `Bad signature ${s.keyId}.` };
    verified.add(s.keyId);
  }
  const dec = parseJsonBytes(i.manifestBytes);
  if (!dec.ok || !isRec(dec.value)) return { ok: false, code: 'invalid-signature', detail: 'Manifest JSON decode failed.' };
  const manifestKeyId = isStr(dec.value.key) ? dec.value.key : '';
  const [prevId, keyChanged] = [i.previousReleaseKeyId, i.previousReleaseKeyId !== null && i.previousReleaseKeyId !== manifestKeyId];
  if (keyChanged && prevId !== null && !byId.get(prevId)?.lost && !verified.has(prevId))
    return { ok: false, code: 'key-change-unauthenticated', detail: `Previous key ${prevId} missing.` };
  for (const reqId of reqKeys) if (!verified.has(reqId)) return { ok: false, code: 'missing-required-key', detail: `Missing required signature ${reqId}.` };
  const reason = prevId !== null && byId.get(prevId)?.lost ? 'previous key marked lost' : 'dual-signed by previous and new keys';
  return { ok: true, keyChanged, summaryNote: keyChanged ? `Manifest signing key changed from ${prevId} to ${manifestKeyId} (${reason}).` : null };
}
