// REQ-BLD-184 (RFC-0008, "macOS metadata files"; D65ce-036): the directory
// walkers of tools/ci skip every macOS metadata file (`.DS_Store`, or a
// name starting with `._`). Each test runs a walker over a tree under
// os.tmpdir(), then over a second tree with both planted beside the files
// it reads, and the results are equal:
//
// - release.ts listFiles, behind `ci:release checksums` (SHA256SUMS) and
//   `ci:release check-assets`, over a release asset directory (on the
//   maintainer's Mac, `release:sign` works in such a directory).
// - pin-bump.ts listWorkflows, over the repository's .github/workflows/.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { trackedFiles } from '../../repo-check/src/repo.ts';
import { listWorkflows } from '../src/pin-bump.ts';
import { generateChecksums, main as releaseMain } from '../src/release.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

const VERSION = '1.2.3';
const ASSETS = [`viewsesh-${VERSION}-darwin-arm64.zip`, `viewsesh-${VERSION}-linux-x64.deb`, `viewsesh-${VERSION}.tgz`];

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/** Plants `.DS_Store` in `dir` and an AppleDouble `._<name>` for each of `names`. */
function plant(dir: string, names: readonly string[]): void {
  fs.writeFileSync(path.join(dir, '.DS_Store'), APPLE_DOUBLE);
  for (const name of names) fs.writeFileSync(path.join(dir, `._${name}`), APPLE_DOUBLE);
}

/** A release asset directory holding ASSETS. */
function assetDir(t: TestContext): string {
  const dir = tempDir(t, 'viewsesh-meta-assets-');
  for (const name of ASSETS) fs.writeFileSync(path.join(dir, name), `${name}\n`);
  return dir;
}

test('REQ-BLD-184 ci:release checksums lists no ._* or .DS_Store in SHA256SUMS', (t) => {
  const out = tempDir(t, 'viewsesh-meta-sums-');
  const clean = generateChecksums({ dir: assetDir(t), outFile: path.join(out, 'clean') });
  assert.deepEqual(Object.keys(clean.entries).sort(), [...ASSETS].sort());
  const planted = assetDir(t);
  plant(planted, ASSETS);
  assert.equal(generateChecksums({ dir: planted, outFile: path.join(out, 'planted') }).content, clean.content);
});

test('REQ-BLD-184 ci:release check-assets passes an asset directory with ._* and .DS_Store planted, as it passes the clean one', (t) => {
  // The CLI reports to stdout and stderr; only its exit code is compared.
  t.mock.method(process.stdout, 'write', () => true);
  t.mock.method(process.stderr, 'write', () => true);
  const run = (dir: string): number => releaseMain(['check-assets', '--version', VERSION, '--dir', dir], dir);
  assert.equal(run(assetDir(t)), 0, 'the clean asset directory passes');
  const planted = assetDir(t);
  plant(planted, ASSETS);
  assert.equal(run(planted), 0, 'the planted asset directory passes');
});

test('REQ-BLD-184 pin-bump lists the same workflows with ._* and .DS_Store beside them', (t) => {
  const copy = (): string => {
    const dir = tempDir(t, 'viewsesh-meta-workflows-');
    for (const rel of trackedFiles(REPO_ROOT).filter((r) => r.startsWith('.github/workflows/'))) {
      const to = path.join(dir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(path.join(REPO_ROOT, ...rel.split('/')), to);
    }
    return dir;
  };
  const clean = listWorkflows(copy());
  assert.ok(clean.includes('.github/workflows/ci.yml'), `the copy holds the workflows: ${clean.join(', ')}`);
  const planted = copy();
  plant(path.join(planted, '.github', 'workflows'), ['ci.yml', 'pins.yml']);
  assert.deepEqual(listWorkflows(planted), clean);
});
