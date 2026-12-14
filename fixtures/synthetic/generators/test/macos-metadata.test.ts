// REQ-BLD-183 (RFC-0008, "macOS metadata files"; D65ce-036): when the
// fixture generators list a directory, they skip every macOS metadata file
// (`.DS_Store`, or a name starting with `._`), so one neither enters a
// test's input nor counts as a stale fixture. On 2026-12-13 two untracked
// `.DS_Store` files in Antigravity case inputs reached the adapter through
// `materializeCase` and failed ten tests.
//
// Each tree is made under os.tmpdir() by its test and removed after.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { describe, it } from 'node:test';

import { staleFiles } from '../generate.ts';
import { materializeCase } from '../lib/build.ts';

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeFile(root: string, rel: string, content: string | Buffer): void {
  const p = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

/** Every file under `root`, `/`-separated and sorted. */
function listTree(root: string, rel = ''): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) out.push(...listTree(root, r));
    else out.push(r);
  }
  return out.sort();
}

/** Plants `.DS_Store` and an AppleDouble `._<name>` for each name in each directory `dirs` lists. */
function plant(root: string, dirs: Record<string, string[]>): void {
  for (const [dir, names] of Object.entries(dirs)) {
    const prefix = dir === '' ? '' : `${dir}/`;
    writeFile(root, `${prefix}.DS_Store`, Buffer.from([0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31]));
    for (const name of names) writeFile(root, `${prefix}._${name}`, APPLE_DOUBLE);
  }
}

/** A case directory whose `input/` holds a JSON file, a text file and a SQL source. */
function makeCase(t: TestContext): string {
  const caseDir = tempDir(t, 'viewsesh-meta-case-');
  writeFile(caseDir, 'input/a.json', '{"viewsesh_fixture":"viewsesh-synthetic-fixture"}\n');
  writeFile(caseDir, 'input/sub/b.txt', 'b\n');
  writeFile(caseDir, 'input/sub/deep/c.sql', 'CREATE TABLE t (x INTEGER);\n');
  return caseDir;
}

describe('REQ-BLD-183 fixture generators skip macOS metadata files', () => {
  it('REQ-BLD-183 materializeCase copies and builds the case files only when .DS_Store and ._* sit beside them', (t) => {
    const clean = makeCase(t);
    const cleanOut = tempDir(t, 'viewsesh-meta-out-');
    const expected = materializeCase(clean, cleanOut);
    assert.deepEqual(expected, ['a.json', 'sub/b.txt', 'sub/deep/c']);

    const planted = makeCase(t);
    plant(path.join(planted, 'input'), { '': ['a.json'], sub: ['b.txt'], 'sub/deep': ['c.sql'] });
    const out = tempDir(t, 'viewsesh-meta-out-');
    let made: string[] = [];
    assert.doesNotThrow(() => {
      made = materializeCase(planted, out);
    }, 'materializeCase reads an AppleDouble ._c.sql as a SQL source');
    assert.deepEqual(made, expected);
    assert.deepEqual(listTree(out), listTree(cleanOut));
  });

  it('REQ-BLD-183 staleFiles reports neither .DS_Store nor ._* at any depth', (t) => {
    const root = tempDir(t, 'viewsesh-meta-fixtures-');
    writeFile(root, 'README.md', '# fixtures\n');
    writeFile(root, 'harness/case/input/stale.jsonl', '{}\n');
    const out = { files: new Map<string, Buffer>(), manifest: '' };
    const expected = staleFiles(root, out);
    assert.deepEqual(expected, ['harness/case/input/stale.jsonl']);

    plant(root, { '': ['README.md', 'MANIFEST.json'], harness: ['case'], 'harness/case/input': ['stale.jsonl'] });
    assert.deepEqual(staleFiles(root, out), expected);
  });
});
