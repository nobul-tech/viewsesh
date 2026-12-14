// REQ-BLD-184 (RFC-0008, "macOS metadata files"; D65ce-036): `npm run
// trace` lists the repository's RFCs and test files without reading a macOS
// metadata file (`.DS_Store`, or a name starting with `._`). The test runs
// trace over a copy of the repository (fixture data left out) under
// os.tmpdir(), then over a second copy with both planted beside the RFCs
// and the test files, and the results are equal. The planted AppleDouble
// files carry a test call, as an attribute's bytes may, so a walker that
// reads one changes the traceability table.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { trackedFiles } from '../../repo-check/src/repo.ts';
import { runTrace } from '../src/trace.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The start of an AppleDouble header (magic, version 2), then its filler and a requirement-named test. */
const APPLE_DOUBLE = Buffer.concat([
  Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]),
  Buffer.from('Mac OS X        ', 'latin1'),
  Buffer.from("\ntest('REQ-BLD-180 planted metadata', () => {});\ntest('REQ-ZZZ-999 planted metadata', () => {});\n", 'utf8'),
]);

/** A directory under os.tmpdir() holding a copy of every tracked file of the repository except fixture data. */
function copyRepository(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-trace-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const rel of trackedFiles(REPO_ROOT)) {
    if (rel.startsWith('fixtures/synthetic/') && !rel.startsWith('fixtures/synthetic/generators/')) continue;
    if (rel === 'package-lock.json') continue;
    const from = path.join(REPO_ROOT, ...rel.split('/'));
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) continue;
    const to = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
  return dir;
}

/** Plants `.DS_Store` in each directory `dirs` names, and an AppleDouble `._<name>` for each of its names. */
function plant(root: string, dirs: Record<string, string[]>): void {
  for (const [dir, names] of Object.entries(dirs)) {
    const at = dir.split('/').filter((s) => s !== '');
    fs.mkdirSync(path.join(root, ...at), { recursive: true });
    fs.writeFileSync(path.join(root, ...at, '.DS_Store'), APPLE_DOUBLE);
    for (const name of names) fs.writeFileSync(path.join(root, ...at, `._${name}`), APPLE_DOUBLE);
  }
}

function traceOf(root: string): unknown {
  const r = runTrace({ root, write: false });
  return { exitCode: r.exitCode, findings: r.findings, untestedAccepted: r.untestedAccepted, markdown: r.markdown };
}

test('REQ-BLD-184 npm run trace gives the same findings and table with ._* and .DS_Store beside the RFCs and test files', (t) => {
  const clean = traceOf(copyRepository(t));
  assert.match((clean as { markdown: string }).markdown, /tools\/trace\/test\/trace\.test\.ts/, 'trace reads the copied test files');
  const planted = copyRepository(t);
  plant(planted, {
    rfcs: ['0008-repository-build-release.md'],
    'tools/trace/test': ['trace.test.ts', 'macos-metadata.test.ts'],
    'fixtures/synthetic/generators/test': ['core.test.ts'],
    'tools/repo-check/test/integration': ['npm-pack-metadata.test.ts'],
    tools: ['trace'],
  });
  assert.deepEqual(traceOf(planted), clean);
});
