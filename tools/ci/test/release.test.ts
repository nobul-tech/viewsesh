// Tests for `npm run ci:release` and `.github/workflows/release.yml`
// (RFC-0008 REQ-BLD-059, 064, 066, 084, 085, 119; RFC-0004 REQ-SEC-153).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parseDocument } from 'yaml';
import {
  checkReleaseAssets,
  generateChecksums,
  generateSbom,
  main,
  renderReleaseNotes,
  validateReleaseTag,
  verifyChecksums,
  verifyReleaseManifest,
} from '../src/release.ts';
import { REPO_ROOT, tempDir, writeFiles } from './git-fixture.ts';

const HELLO_SHA256 = '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03';
const WORLD_SHA256 = 'e258d248fda94c63753607f7c4494ee0fcbe92f1a76bfdac795c9d84101eb317';
const ASAR_SHA256 = 'a'.repeat(64);
const OTHER_ASAR_SHA256 = 'b'.repeat(64);
const CHECKOUT_PIN = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';
const ATTEST_PIN = 'actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6';
const FORBIDDEN_APPLE_RE =
  /\b(?:codesign|notarytool|stapler|osxSign|osxNotarize)\b|security\s+(?:import|create-keychain|unlock-keychain)|\b(?:APPLE_ID|APPLE_API_KEY|APPLE_CERTIFICATE|CSC_LINK|CSC_KEY_PASSWORD|DEVELOPER_ID)\b/i;

test('REQ-BLD-059: validateReleaseTag accepts matching SemVer tag and workspaces and rejects drift or ref mismatch', (t) => {
  const repo = tempDir(t, 'viewsesh-release-tag-');
  writeFiles(repo, {
    'package.json': JSON.stringify({ name: '@viewsesh/repo', version: '0.1.0', workspaces: ['packages/*', 'tools/*'] }),
    'packages/core/package.json': JSON.stringify({ name: '@viewsesh/core', version: '0.1.0' }),
    'tools/ci/package.json': JSON.stringify({ name: '@viewsesh/ci', version: '0.1.0' }),
  });

  const ok = validateReleaseTag({ tag: 'v0.1.0', repoRoot: repo, ref: 'refs/tags/v0.1.0' });
  assert.equal(ok.ok, true, ok.errors.join('\n'));
  assert.equal(ok.version, '0.1.0');
  assert.deepEqual(ok.workspaces, ['packages/core/package.json', 'tools/ci/package.json']);
  assert.equal(main(['--help'], repo), 0);

  const badTag = validateReleaseTag({ tag: '0.1.0', repoRoot: repo });
  assert.equal(badTag.ok, false);
  assert.ok(badTag.errors.some((e) => e.includes('0.1.0') && /v<major>\.<minor>\.<patch>|SemVer/i.test(e)));

  const badRef = validateReleaseTag({ tag: 'v0.1.0', repoRoot: repo, ref: 'refs/heads/main' });
  assert.equal(badRef.ok, false);
  assert.ok(badRef.errors.some((e) => e.includes('refs/tags/v0.1.0') && e.includes('--ref')));

  writeFiles(repo, { 'packages/core/package.json': JSON.stringify({ name: '@viewsesh/core', version: '0.2.0' }) });
  const drift = validateReleaseTag({ tag: 'v0.1.0', repoRoot: repo });
  assert.equal(drift.ok, false);
  assert.ok(drift.errors.some((e) => e.includes('packages/core/package.json') && e.includes('0.2.0') && e.includes('0.1.0')));
});

test('REQ-BLD-084: checkReleaseAssets accepts RFC-0008 asset and update-feed names and rejects legacy or unknown assets', () => {
  const valid = [
    'viewsesh-0.1.0-darwin-arm64.zip',
    'viewsesh-0.1.0-darwin-arm64.dmg',
    'viewsesh-0.1.0-win32-x64.zip',
    'viewsesh-0.1.0-win32-x64-setup.exe',
    'viewsesh-0.1.0-win32-x64-full.nupkg',
    'viewsesh-0.1.0-win32-arm64.zip',
    'viewsesh-0.1.0-win32-arm64-setup.exe',
    'viewsesh-0.1.0-win32-arm64-full.nupkg',
    'viewsesh-0.1.0-linux-x64.zip',
    'viewsesh-0.1.0-linux-x64.deb',
    'viewsesh-0.1.0-linux-arm64.zip',
    'viewsesh-0.1.0-linux-arm64.deb',
    'SHA256SUMS',
    'viewsesh-0.1.0.tgz',
    'viewsesh-0.1.0-desktop-sbom.cdx.json',
    'viewsesh-0.1.0-desktop-sbom.spdx.json',
    'viewsesh-0.1.0-cli-sbom.cdx.json',
    'viewsesh-0.1.0-cli-sbom.spdx.json',
    'viewsesh-update.json',
    'viewsesh-update.json.sig',
    'RELEASES-win32-x64',
    'RELEASES-win32-arm64',
  ];
  const pass = checkReleaseAssets('0.1.0', valid);
  assert.equal(pass.ok, true, pass.errors.join('\n'));
  assert.deepEqual(pass.invalid, []);

  const fail = checkReleaseAssets('0.1.0', ['SHA256SUMS', 'viewsesh-0.1.0-sbom.json', 'mystery.tar.gz']);
  assert.equal(fail.ok, false);
  assert.deepEqual(fail.invalid, ['viewsesh-0.1.0-sbom.json', 'mystery.tar.gz']);
  assert.ok(fail.errors.some((e) => e.includes('viewsesh-0.1.0-sbom.json') && /rename|remove/i.test(e)));
  assert.ok(fail.errors.some((e) => e.includes('mystery.tar.gz') && /rename|remove/i.test(e)));

  // Live release.yml must enforce check-assets before checksums/attest and emit RFC-0008 SBOM names.
  const wfPath = path.join(REPO_ROOT, '.github', 'workflows', 'release.yml');
  assert.equal(fs.existsSync(wfPath), true, 'expected .github/workflows/release.yml to exist');
  const wfRaw = fs.readFileSync(wfPath, 'utf8');
  assert.equal(wfRaw.includes('viewsesh-sbom.'), false, 'release.yml must not write legacy viewsesh-sbom.* filenames');
  const checkIdx = wfRaw.indexOf('ci:release -- check-assets');
  const sumsIdx = wfRaw.indexOf('ci:release -- checksums');
  const attestIdx = wfRaw.indexOf('actions/attest@');
  assert.ok(checkIdx > 0 && checkIdx < sumsIdx && sumsIdx < attestIdx, 'release.yml must run check-assets before checksums and attest');
});

test('REQ-SEC-153: generateChecksums, verifyChecksums, and generateSbom produce verifiable checksums and CycloneDX/SPDX SBOMs', (t) => {
  const dir = tempDir(t, 'viewsesh-release-sums-');
  writeFiles(dir, { 'b.zip': 'world\n', 'a.zip': 'hello\n' });

  const sums = generateChecksums({ dir });
  assert.equal(sums.outPath, path.join(dir, 'SHA256SUMS'));
  assert.equal(sums.content, `${HELLO_SHA256}  a.zip\n${WORLD_SHA256}  b.zip\n`);
  assert.equal(verifyChecksums(dir, sums.outPath!).ok, true);

  fs.writeFileSync(path.join(dir, 'a.zip'), 'tampered\n');
  const mismatch = verifyChecksums(dir, sums.outPath!);
  assert.equal(mismatch.ok, false);
  assert.ok(mismatch.errors.some((e) => e.includes('a.zip')));

  const badFile = path.join(dir, 'BADSUMS');
  fs.writeFileSync(badFile, 'not-a-valid-line\n');
  assert.equal(verifyChecksums(dir, badFile).ok, false);

  fs.rmSync(path.join(dir, 'b.zip'));
  const missing = verifyChecksums(dir, sums.outPath!);
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.some((e) => e.includes('b.zip')));

  const captured: string[][] = [];
  const fakeOut = path.join(dir, 'desktop.cdx.json');
  const mocked = generateSbom({
    cwd: dir,
    format: 'cyclonedx',
    workspace: 'apps/desktop',
    outFile: fakeOut,
    run: (argv) => {
      captured.push(argv);
      return { status: 0, stdout: JSON.stringify({ bomFormat: 'CycloneDX', specVersion: '1.5', components: [] }), stderr: '' };
    },
  });
  assert.equal(mocked.ok, true, mocked.errors.join('\n'));
  assert.deepEqual(captured[0], ['npm', 'sbom', '--sbom-format', 'cyclonedx', '--sbom-type', 'application', '--workspace', 'apps/desktop']);
  assert.equal(fs.existsSync(fakeOut), true);

  const pkgDir = tempDir(t, 'viewsesh-sbom-real-');
  writeFiles(pkgDir, {
    'package.json': JSON.stringify({ name: 'viewsesh-sbom-fixture', version: '0.1.0', dependencies: {} }),
    'package-lock.json': JSON.stringify({
      name: 'viewsesh-sbom-fixture',
      version: '0.1.0',
      lockfileVersion: 3,
      requires: true,
      packages: { '': { name: 'viewsesh-sbom-fixture', version: '0.1.0' } },
    }),
  });
  const realCdx = generateSbom({ cwd: pkgDir, format: 'cyclonedx', packageLockOnly: true });
  assert.equal(realCdx.ok, true, realCdx.errors.join('\n'));
  assert.equal(realCdx.json?.bomFormat, 'CycloneDX');
  const realSpdx = generateSbom({ cwd: pkgDir, format: 'spdx', packageLockOnly: true });
  assert.equal(realSpdx.ok, true, realSpdx.errors.join('\n'));
  assert.match(String(realSpdx.json?.spdxVersion ?? ''), /^SPDX-/);
});

test('verifyReleaseManifest checks release-config, SHA256SUMS cross-check, and Stage 1 macOS appAsarSha256 and buildIdentity', (t) => {
  const dir = tempDir(t, 'viewsesh-release-manifest-');
  const configPath = path.join(dir, 'release-config.json');
  const checksumsPath = path.join(dir, 'SHA256SUMS');
  const manifestPath = path.join(dir, 'viewsesh-update.json');
  const writeFixture = (cfg: { macosSigned: boolean; macosTeamId: string }, macSha: string): void => {
    writeFiles(dir, {
      'release-config.json': JSON.stringify(cfg),
      SHA256SUMS: `${HELLO_SHA256}  viewsesh-0.1.0-darwin-arm64.zip\n${WORLD_SHA256}  viewsesh-0.1.0-linux-x64.zip\n`,
      'viewsesh-update.json': JSON.stringify({
        version: '0.1.0',
        assets: {
          'darwin-arm64': { file: 'viewsesh-0.1.0-darwin-arm64.zip', sha256: macSha },
          'linux-x64': { file: 'viewsesh-0.1.0-linux-x64.zip', sha256: WORLD_SHA256 },
        },
      }),
    });
  };

  const base = { configPath, checksumsPath, manifestPath };
  writeFixture({ macosSigned: false, macosTeamId: '' }, HELLO_SHA256);
  const unsignedOk = verifyReleaseManifest({ ...base, observedMacos: { appAsarSha256: ASAR_SHA256, buildIdentity: '0.1.0+abc', signedBuild: false } });
  assert.equal(unsignedOk.ok, true, unsignedOk.errors.join('\n'));

  const wrongSignedFlag = verifyReleaseManifest({ ...base, observedMacos: { appAsarSha256: ASAR_SHA256, buildIdentity: '0.1.0+abc', signedBuild: true } });
  assert.equal(wrongSignedFlag.ok, false);
  assert.ok(wrongSignedFlag.errors.some((e) => e.includes('signedBuild')));

  writeFixture({ macosSigned: false, macosTeamId: '' }, WORLD_SHA256);
  const shaMismatch = verifyReleaseManifest(base);
  assert.equal(shaMismatch.ok, false);
  assert.ok(shaMismatch.errors.some((e) => e.includes('viewsesh-0.1.0-darwin-arm64.zip')));

  writeFixture({ macosSigned: true, macosTeamId: 'BAD' }, HELLO_SHA256);
  const badTeam = verifyReleaseManifest(base);
  assert.equal(badTeam.ok, false);
  assert.ok(badTeam.errors.some((e) => e.includes('macosTeamId')));

  writeFixture({ macosSigned: true, macosTeamId: 'AB12CD34EF' }, HELLO_SHA256);
  const missingRecord = verifyReleaseManifest(base);
  assert.equal(missingRecord.ok, false);
  assert.ok(missingRecord.errors.some((e) => /Stage 1|build record/i.test(e)));

  const stage1Record = { appAsarSha256: ASAR_SHA256, buildIdentity: '0.1.0+deadbeef', signedBuild: true };
  const signedOk = verifyReleaseManifest({ ...base, stage1Record, observedMacos: { ...stage1Record } });
  assert.equal(signedOk.ok, true, signedOk.errors.join('\n'));

  const asarDrift = verifyReleaseManifest({
    ...base,
    stage1Record,
    observedMacos: { appAsarSha256: OTHER_ASAR_SHA256, buildIdentity: '0.1.0+different', signedBuild: true },
  });
  assert.equal(asarDrift.ok, false);
  assert.ok(asarDrift.errors.some((e) => e.includes('appAsarSha256') && e.includes('release:sign')));
  assert.ok(asarDrift.errors.some((e) => e.includes('buildIdentity') && e.includes('release:sign')));
});

test('REQ-BLD-066, REQ-BLD-085: renderReleaseNotes reports every supported platform smoke status and unsigned artifact verification steps', () => {
  const unsigned = renderReleaseNotes({ tag: 'v0.1.0', macosSigned: false });
  assert.match(unsigned, /macOS 27/);
  assert.match(unsigned, /Windows 11/);
  assert.match(unsigned, /Ubuntu 26\.04/);
  assert.match(unsigned, /Ubuntu 24\.04/);
  assert.match(unsigned, /\bCI\b/);
  assert.match(unsigned, /\bmanual\b/);
  assert.match(unsigned, /not smoke-tested/);
  assert.match(unsigned, /unsigned/i);
  assert.match(unsigned, /SHA256SUMS/);
  assert.match(unsigned, /gh attestation verify/);

  const signed = renderReleaseNotes({ tag: 'v0.1.0', macosSigned: true });
  assert.match(signed, /Developer ID/i);
  assert.match(signed, /SHA256SUMS/);
});

test('REQ-BLD-064, REQ-BLD-119: live release.yml enforces release environment, SHA-pinned actions, least-privilege permissions, and zero Apple signing creds', () => {
  const workflowPath = path.join(REPO_ROOT, '.github', 'workflows', 'release.yml');
  const configPath = path.join(REPO_ROOT, '.github', 'release-config.json');
  assert.equal(fs.existsSync(workflowPath), true, 'expected .github/workflows/release.yml to exist');
  assert.equal(fs.existsSync(configPath), true, 'expected .github/release-config.json to exist');

  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as Record<string, unknown>;
  assert.equal(typeof cfg.macosSigned, 'boolean');
  assert.equal(typeof cfg.macosTeamId, 'string');

  const raw = fs.readFileSync(workflowPath, 'utf8');
  assert.equal(FORBIDDEN_APPLE_RE.test(raw), false, 'release.yml must not reference Apple signing secrets or commands (REQ-BLD-119)');
  const doc = parseDocument(raw);
  assert.deepEqual(doc.errors, []);
  const wf = doc.toJS() as Record<string, unknown>;
  const onObj = wf.on as Record<string, Record<string, unknown>>;
  assert.ok(Array.isArray(onObj.push?.tags) && onObj.push.tags.includes('v*.*.*'));
  assert.equal(typeof onObj.workflow_dispatch, 'object');
  assert.deepEqual(wf.permissions, {});

  const jobs = wf.jobs as Record<string, Record<string, unknown>>;
  const publish = jobs.publish;
  const attest = jobs.attest;
  assert.equal(publish?.environment, 'release');
  assert.equal(attest?.if, "github.event_name == 'push'");
  assert.equal((publish?.permissions as Record<string, string> | undefined)?.contents, 'write');
  assert.equal((attest?.permissions as Record<string, string> | undefined)?.['id-token'], 'write');
  assert.equal((attest?.permissions as Record<string, string> | undefined)?.attestations, 'write');

  const usesList: string[] = [];
  for (const [id, job] of Object.entries(jobs)) {
    const perms = (job.permissions ?? {}) as Record<string, string>;
    if (id !== 'harness-review') assert.notEqual(perms.issues, 'write', `job ${id} must not hold issues: write`);
    else assert.deepEqual(perms, { contents: 'read', issues: 'write' }, 'harness-review must hold contents: read and issues: write only (REQ-HRN-208)');
    if (id !== 'publish') assert.notEqual(perms.contents, 'write', `only publish may hold contents: write (found on ${id})`);
    const steps = (job.steps ?? []) as Array<Record<string, unknown>>;
    for (const step of steps) {
      if (typeof step.run === 'string') assert.equal(step.run.includes('${{'), false, `job ${id} run step must not interpolate expressions`);
      if (typeof step.uses === 'string') {
        usesList.push(step.uses);
        if (!step.uses.startsWith('./')) assert.match(step.uses, /@[0-9a-f]{40}$/);
        if (step.uses.startsWith('actions/checkout@')) {
          assert.equal((step.with as Record<string, unknown> | undefined)?.['persist-credentials'], false);
        }
      }
    }
  }
  assert.equal(usesList.includes(CHECKOUT_PIN), true);
  assert.equal(usesList.includes('./.github/actions/setup-node'), true);
  assert.equal(usesList.includes(ATTEST_PIN), true);
  assert.equal(
    usesList.some((u) => u.startsWith('actions/upload-artifact@') || u.startsWith('actions/download-artifact@') || u.startsWith('actions/setup-node@')),
    false,
  );
});
