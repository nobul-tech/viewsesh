// Unit tests for RFC-0010 manifest Ed25519 signature verification, downgrade/replay protection, file hashes, and key rotation.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type * as Ver from '../src/updates/verify.ts';

const [REPO, DAY_MS] = ['nobul-tech/viewsesh', 86_400_000];
const load = (): Promise<typeof Ver> => import('../src/updates/verify.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

function genKey(createdAt = '2026-01-01T00:00:00Z', lost = false) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPub = new Uint8Array(publicKey.export({ type: 'spki', format: 'der' }).subarray(-32));
  const id = crypto.createHash('sha256').update(rawPub).digest('hex').slice(0, 16);
  const entry: Ver.UpdateKeyEntry = { id, publicKey: Buffer.from(rawPub).toString('base64'), createdAt, lost };
  return { entry, rawPub, signLine: (data: Uint8Array): string => `ed25519 ${id} ${crypto.sign(null, data, privateKey).toString('base64')}` };
}

const fEntry = (local_name = 'v-0.2.0.nupkg'): Ver.ManifestFileEntry => {
  const b = { platform: 'win32', arch: 'x64', route: 'squirrel-windows', role: 'package', asset: 'v.nupkg' } as const;
  return { ...b, local_name, size: '16', sha256: 'b'.repeat(64) };
};
const makeManifest = (key: string, ov: Partial<Ver.UpdateManifest> = {}): Uint8Array =>
  enc(JSON.stringify({ v: 1, repository: REPO, version: '0.2.0', tag: 'v0.2.0', build_hash: 'a'.repeat(64), key, files: [fEntry()], ...ov }));
const vArgs = (embeddedKey: Ver.UpdateKeyEntry, manifestBytes: Uint8Array, signatureBytes: Uint8Array) => {
  const a = { expectedRepository: REPO, expectedTag: 'v0.2.0', runningVersion: '0.1.0', highestVerifiedVersion: null as string | null };
  return { ...a, platform: 'win32' as const, arch: 'x64' as const, route: 'squirrel-windows' as const, embeddedKey, manifestBytes, signatureBytes };
};

test('REQ-SEC-304 REQ-SEC-311 manifest size/signature bounds and Ed25519 verification run before JSON parsing', async () => {
  const ver = await load();
  const [k1, k2] = [genKey(), genKey()];
  assert.equal(await ver.computeKeyId(k1.rawPub), k1.entry.id);
  const bytes = makeManifest(k1.entry.id);
  const sigLine = k1.signLine(bytes);
  const sig = enc(`${sigLine}\n`);
  assert.equal(await ver.verifyEd25519Signature(k1.entry.publicKey, bytes, Buffer.from(sigLine.split(' ')[2]!, 'base64')), true);
  let parsed = 0;
  const parseJson = (t: string): unknown => {
    parsed += 1;
    return JSON.parse(t);
  };
  const tampered = new Uint8Array(bytes);
  tampered[0] ^= 0xff;
  const bad: ReadonlyArray<readonly [Uint8Array, Uint8Array, string]> = [
    [new Uint8Array(65_537), sig, 'manifest-too-large'],
    [bytes, new Uint8Array(4_097), 'sig-too-large'],
    [bytes, enc(`${k2.signLine(bytes)}\n`), 'sig-invalid'],
    [tampered, sig, 'sig-invalid'],
  ];
  for (const [m, s, code] of bad) {
    const r = await ver.verifySignedManifest({ ...vArgs(k1.entry, m, s), parseJson });
    assert.ok(!r.ok && r.code === code, `expected ${code}`);
  }
  assert.equal(parsed, 0, 'parseJson must never run before size bounds and Ed25519 signature pass');
  const ok = await ver.verifySignedManifest({ ...vArgs(k1.entry, bytes, sig), parseJson });
  assert.deepEqual([ok.ok, parsed], [true, 1]);
});

test('REQ-SEC-305 rejects mismatched repo/tag, invalid/equal/older versions, high-water replays, missing auto route entry, and bad local_name', async () => {
  const ver = await load();
  assert.deepEqual([ver.isValidSemver('0.2.0'), ver.isValidSemver('0.2.0-rc.1'), ver.isValidSemver('v0.2.0')], [true, true, false]);
  assert.deepEqual([ver.compareSemver('0.1.0', '0.2.0'), ver.compareSemver('0.2.0', '0.2.0'), ver.compareSemver('1.0.0', '0.9.9')], [-1, 0, 1]);
  const k = genKey();
  type Opts = Partial<Parameters<typeof ver.verifySignedManifest>[0]>;
  const check = (ov: Partial<Ver.UpdateManifest>, opts: Opts = {}) => {
    const m = makeManifest(k.entry.id, ov);
    return ver.verifySignedManifest({ ...vArgs(k.entry, m, enc(`${k.signLine(m)}\n`)), ...opts });
  };
  const rawCases =
    '[{"repository":"evil/viewsesh"},{},"repo-mismatch"],[{"tag":"v0.2.1"},{},"tag-mismatch"],[{"version":"not-semver"},{},"version-invalid"],[{"version":"0.1.0","tag":"v0.1.0"},{"expectedTag":"v0.1.0"},"downgrade"],[{"version":"0.0.9","tag":"v0.0.9"},{"expectedTag":"v0.0.9"},"downgrade"],[{},{"highestVerifiedVersion":"0.2.0"},"high-water-violation"],[{"files":[]},{},"missing-route-entry"]';
  const parsedCases = JSON.parse(`[${rawCases}]`) as Array<[Partial<Ver.UpdateManifest>, Opts, string]>;
  for (const [ov, opts, code] of [...parsedCases, [{ files: [fEntry('../escape.nupkg')] }, {}, 'invalid-local-name'] as const]) {
    const r = await check(ov, opts);
    assert.ok(!r.ok && r.code === code, `expected ${code}`);
  }
  assert.equal((await check({ files: [] }, { platform: 'linux', route: 'notify' })).ok, true);
});

test('REQ-SEC-306 verifyDownloadedFile accepts exact size and SHA-256 and deletes short, long, or altered files', async (t) => {
  const ver = await load();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ver-file-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
  const payload = enc('verified-installer-bytes');
  const hash = await ver.sha256Hex(payload);
  const good = path.join(tmp, 'good.bin');
  fs.writeFileSync(good, payload);
  assert.deepEqual(await ver.verifyDownloadedFile(good, payload.length, hash), { ok: true, size: payload.length, sha256: hash });
  const bad: ReadonlyArray<readonly [string, Uint8Array, string]> = [
    ['short.bin', payload.subarray(0, payload.length - 1), 'size-mismatch'],
    ['long.bin', new Uint8Array([...payload, 0]), 'size-mismatch'],
    ['bad.bin', enc('verified-installer-bytez'), 'hash-mismatch'],
  ];
  for (const [name, data, code] of bad) {
    const p = path.join(tmp, name);
    fs.writeFileSync(p, data);
    assert.deepEqual(await ver.verifyDownloadedFile(p, payload.length, hash), { ok: false, code, deleted: true });
    assert.equal(fs.existsSync(p), false);
  }
});

test('REQ-SEC-312 REQ-SEC-315 REQ-UPD-017 single embedded key, 12-month rotation window, lost-key fallback, and unknown/missing signature rejection', async () => {
  const ver = await load();
  const [kOld, kNew, kExtra] = [genKey('2025-06-01T00:00:00Z'), genKey('2026-01-01T00:00:00Z'), genKey('2026-02-01T00:00:00Z')];
  await assert.rejects(() => ver.validateEmbeddedKeyList([]));
  await assert.rejects(() => ver.validateEmbeddedKeyList([kOld.entry, kNew.entry]));
  assert.equal((await ver.validateEmbeddedKeyList([kNew.entry])).id, kNew.entry.id);
  const nowMs = Date.parse('2026-03-01T00:00:00Z');
  const history: Ver.ReleaseHistoryEntry[] = [{ tag: 'v0.1.0', publishedAt: new Date(nowMs - 60 * DAY_MS).toISOString(), keyId: kOld.entry.id }];
  const record: Ver.UpdateKeyRecord = { v: 1, keys: [kOld.entry, kNew.entry] };
  assert.equal((await ver.selectEmbeddedKey(record)).id, kNew.entry.id);
  assert.deepEqual([...ver.requiredSigningKeys(record, history, nowMs)].sort(), [kOld.entry.id, kNew.entry.id].sort());
  const m = makeManifest(kNew.entry.id);
  const dualSig = `${kOld.signLine(m)}\n${kNew.signLine(m)}\n`;
  for (const key of [kOld.entry, kNew.entry])
    assert.equal((await ver.verifySignedManifest({ ...vArgs(key, m, enc(dualSig)), platform: 'linux', route: 'notify' })).ok, true);
  const rot = (sig: string, keyRecord = record, manifestBytes = m) =>
    ver.verifyReleaseSignaturesAndRotation({ manifestBytes, signatureBytes: enc(sig), keyRecord, previousReleaseKeyId: kOld.entry.id, history, nowMs });
  const rotOk = await rot(dualSig);
  assert.ok(rotOk.ok && rotOk.keyChanged && Boolean(rotOk.summaryNote));
  assert.equal((await rot(`${kNew.signLine(m)}\n`)).ok, false);
  const extra = await rot(`${dualSig}${kExtra.signLine(m)}\n`);
  assert.ok(!extra.ok && extra.code === 'extra-unknown-key');
  const lostRec: Ver.UpdateKeyRecord = { v: 1, keys: [{ ...kOld.entry, lost: true }, kNew.entry] };
  assert.deepEqual([...ver.requiredSigningKeys(lostRec, history, nowMs)], [kNew.entry.id]);
  const lostOk = await rot(`${kNew.signLine(m)}\n`, lostRec);
  assert.ok(lostOk.ok && lostOk.keyChanged && Boolean(lostOk.summaryNote));
  const sameM = makeManifest(kOld.entry.id);
  assert.deepEqual(await rot(`${kOld.signLine(sameM)}\n`, { v: 1, keys: [kOld.entry] }, sameM), { ok: true, keyChanged: false, summaryNote: null });
});

test('REQ-SEC-315 REQ-UPD-017 rotation succeeds when previous release is >12 months old, validates manifest.key, and verifies asset size/SHA-256 against SHA256SUMS', async () => {
  const ver = await load();
  const [kOld, kNew] = [genKey('2024-01-01T00:00:00Z'), genKey('2026-01-01T00:00:00Z')];
  const nowMs = Date.parse('2026-06-01T00:00:00Z');
  const oldHist: Ver.ReleaseHistoryEntry[] = [{ tag: 'v0.1.0', publishedAt: '2025-01-01T00:00:00Z', keyId: kOld.entry.id }];
  const record: Ver.UpdateKeyRecord = { v: 1, keys: [kOld.entry, kNew.entry] };
  const m = makeManifest(kNew.entry.id);
  const dualSig = enc(`${kOld.signLine(m)}\n${kNew.signLine(m)}\n`);
  const oldRot = await ver.verifyReleaseSignaturesAndRotation({
    manifestBytes: m,
    signatureBytes: dualSig,
    keyRecord: record,
    previousReleaseKeyId: kOld.entry.id,
    history: oldHist,
    nowMs,
  });
  assert.ok(oldRot.ok && oldRot.keyChanged && Boolean(oldRot.summaryNote), 'dual-signed rotation >12m after prior release must pass');
  const badKeyM = makeManifest(kOld.entry.id);
  const badKeyRes = await ver.verifyReleaseSignaturesAndRotation({
    manifestBytes: badKeyM,
    signatureBytes: enc(`${kOld.signLine(badKeyM)}\n${kNew.signLine(badKeyM)}\n`),
    keyRecord: record,
    previousReleaseKeyId: kOld.entry.id,
    history: oldHist,
    nowMs,
  });
  assert.equal(badKeyRes.ok, false, 'manifest.key differing from newest active key must fail');
  const fn = (ver as unknown as Record<string, unknown>).verifyReleaseAssets as
    | ((i: { manifest: Ver.UpdateManifest; assets: ReadonlyMap<string, Uint8Array>; sha256SumsText: string }) => Promise<{ ok: boolean; code?: string }>)
    | undefined;
  assert.equal(typeof fn, 'function', 'verifyReleaseAssets must be exported for REQ-UPD-017');
  const body = enc('release-asset-bytes');
  const sha = await ver.sha256Hex(body);
  const manifest: Ver.UpdateManifest = {
    v: 1,
    repository: REPO,
    version: '0.2.0',
    tag: 'v0.2.0',
    build_hash: 'a'.repeat(64),
    key: kNew.entry.id,
    files: [{ ...fEntry(), size: String(body.length), sha256: sha }],
  };
  assert.deepEqual(await fn!({ manifest, assets: new Map([['v.nupkg', body]]), sha256SumsText: `${sha}  v.nupkg\n` }), { ok: true });
  assert.equal((await fn!({ manifest, assets: new Map(), sha256SumsText: `${sha}  v.nupkg\n` })).code, 'missing-asset');
  assert.equal((await fn!({ manifest, assets: new Map([['v.nupkg', body.subarray(0, 4)]]), sha256SumsText: `${sha}  v.nupkg\n` })).code, 'size-mismatch');
  assert.equal(
    (await fn!({ manifest, assets: new Map([['v.nupkg', enc('release-asset-bytez')]]), sha256SumsText: `${sha}  v.nupkg\n` })).code,
    'hash-mismatch',
  );
  assert.equal((await fn!({ manifest, assets: new Map([['v.nupkg', body]]), sha256SumsText: `${'0'.repeat(64)}  v.nupkg\n` })).code, 'sha256sums-mismatch');
});
