// Unit tests for RFC-0008 REQ-BLD-120 signedBuild constant enforcement and RFC-0010 REQ-SEC-312 single embedded public key record.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type * as Inst from '../src/main/update-install.ts';
import type * as Ver from '../src/updates/verify.ts';

const loadInstall = (): Promise<typeof Inst> =>
  import('../src/main/update-install.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));
const loadVerify = (): Promise<typeof Ver> => import('../src/updates/verify.ts').catch((e: unknown): never => assert.fail(`Not implemented: ${String(e)}`));

test('REQ-BLD-120 assertSignedBuildConstant enforces build-time signedBuild agreement and rejects mismatched artifacts', async () => {
  const inst = await loadInstall();
  assert.doesNotThrow(() => inst.assertSignedBuildConstant('viewsesh-darwin-arm64.zip', true, true));
  assert.doesNotThrow(() => inst.assertSignedBuildConstant('viewsesh-darwin-arm64-unsigned.zip', false, false));
  assert.throws(() => inst.assertSignedBuildConstant('viewsesh-darwin-arm64.zip', true, false), /viewsesh-darwin-arm64\.zip/);
  assert.throws(() => inst.assertSignedBuildConstant('viewsesh-darwin-arm64-adhoc.zip', false, true), /viewsesh-darwin-arm64-adhoc\.zip/);
});

test('REQ-UPD-007 macOS automatic route requires build-time signedBuild constant and valid run location, ignoring ad hoc signatures', async () => {
  const inst = await loadInstall();
  const r = inst.resolveInstallRoute;
  assert.equal(r({ platform: 'darwin', flavour: 'release', signedBuild: true, installLayout: 'macos-bundle', macosLocationOk: true }), 'squirrel-mac');
  assert.equal(r({ platform: 'darwin', flavour: 'release', signedBuild: false, installLayout: 'macos-bundle', macosLocationOk: true }), 'notify');
  assert.equal(r({ platform: 'darwin', flavour: 'release', signedBuild: true, installLayout: 'macos-bundle', macosLocationOk: false }), 'notify');
  assert.equal(
    r({ platform: 'win32', flavour: 'release', signedBuild: false, installLayout: 'squirrel-windows', windowsSpikesPassed: true }),
    'squirrel-windows',
  );
  assert.equal(r({ platform: 'linux', flavour: 'release', signedBuild: true, installLayout: 'linux-deb' }), 'notify');
});

test('REQ-SEC-312 update-keys.json holds exactly one valid Ed25519 public key record and zero private key material', async () => {
  const ver = await loadVerify();
  const keysPath = path.resolve(import.meta.dirname, '..', 'src', 'main', 'update-keys.json');
  assert.equal(fs.existsSync(keysPath), true, `missing committed key record: ${keysPath}`);
  const raw = fs.readFileSync(keysPath, 'utf8');
  assert.equal(/PRIVATE\s+KEY/i.test(raw), false);
  const record = JSON.parse(raw) as Ver.UpdateKeyRecord;
  assert.equal(record.v, 1);
  const embedded = await ver.validateEmbeddedKeyList(record.keys);
  const rawPub = new Uint8Array(Buffer.from(embedded.publicKey, 'base64'));
  assert.deepEqual([embedded.lost, rawPub.length, await ver.computeKeyId(rawPub)], [false, 32, embedded.id]);
});
