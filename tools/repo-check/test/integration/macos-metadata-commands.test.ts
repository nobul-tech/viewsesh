// REQ-BLD-185 (RFC-0008, "macOS metadata files"; D65ce-036): the format
// check, lint, Markdown lint and test commands read no macOS metadata file
// (`.DS_Store`, or a name starting with `._`), so an untracked one fails
// none of them. Each test plants AppleDouble files beside clean files in a
// tree under os.tmpdir() and runs the command the way its npm script does:
// Biome through lint-format.ts (which applies biome.jsonc to a generated
// tree), markdownlint-cli2 with the repository configuration through
// lint-md.ts, and `node --test` with the globs of the root `test` and
// `test:unit` scripts.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { lintMd } from '../../../md-lint/src/lint-md.ts';
import { formatCheck, lintFiles } from '../../src/lint-format.ts';
import { REPO_ROOT } from '../fixture-repo.ts';

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

const CLEAN_TS = 'export const a = 1;\n';
const CLEAN_JSON = '{ "a": 1 }\n';
const CLEAN_MD = '# A\n\nA clean file.\n';
const CLEAN_TEST = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n\ntest('a', () => {\n  assert.equal(1, 1);\n});\n";

function tempDir(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-commands-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeFile(root: string, rel: string, content: string | Buffer): void {
  const p = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

/** Writes each clean file, and beside it its AppleDouble `._<name>` and a `.DS_Store`. */
function plantTree(root: string, clean: Record<string, string>): void {
  for (const [rel, content] of Object.entries(clean)) {
    writeFile(root, rel, content);
    const slash = rel.lastIndexOf('/');
    const dir = slash === -1 ? '' : rel.slice(0, slash + 1);
    writeFile(root, `${dir}._${rel.slice(slash + 1)}`, APPLE_DOUBLE);
    writeFile(root, `${dir}.DS_Store`, APPLE_DOUBLE);
  }
}

/** A tree of clean TypeScript, JSON and Markdown files at the root and two levels down, with metadata files planted. */
function sourceTree(t: TestContext): string {
  const dir = tempDir(t);
  plantTree(dir, {
    'a.ts': CLEAN_TS,
    'a.json': CLEAN_JSON,
    'a.md': CLEAN_MD,
    'src/b/a.ts': CLEAN_TS,
    'src/b/a.test.ts': CLEAN_TEST,
    'docs/a.md': CLEAN_MD,
  });
  return dir;
}

test('REQ-BLD-185 Biome format check reads no planted ._* or .DS_Store file and passes the clean files', (t) => {
  const run = formatCheck(sourceTree(t));
  assert.equal(run.code, 0, run.output);
  assert.doesNotMatch(run.output, /\._a|\.DS_Store/, run.output);
  // a.ts, a.json, src/b/a.ts and src/b/a.test.ts.
  assert.match(run.output, /Checked 4 files/, run.output);
});

test('REQ-BLD-185 Biome lint reads no planted ._* or .DS_Store file and passes the clean files', (t) => {
  const run = lintFiles(sourceTree(t));
  assert.equal(run.code, 0, run.output);
  assert.doesNotMatch(run.output, /\._a|\.DS_Store/, run.output);
});

test('REQ-BLD-185 markdownlint with the repository configuration reads no planted ._*.md file', (t) => {
  const run = lintMd({ root: sourceTree(t) });
  assert.equal(run.code, 0, run.output);
  assert.doesNotMatch(run.output, /\._a/, run.output);
  // a.md and docs/a.md.
  assert.match(run.output, /Linting: 2 files/, run.output);
});

/** The quoted globs of a root package.json script. */
function scriptGlobs(name: string): string[] {
  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const script = manifest.scripts[name];
  // The test scripts load the test-isolation module before --test (REQ-BLD-210).
  assert.match(script ?? '', /^node (?:--import \.\/tools\/repo-check\/src\/test-isolation\.ts )?--test /, `the ${name} script runs node --test: ${script}`);
  return [...script.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

for (const name of ['test', 'test:unit']) {
  test(`REQ-BLD-185 node --test with the ${name} script's globs runs the clean test files only`, (t) => {
    const globs = scriptGlobs(name);
    const dir = tempDir(t);
    // One clean test file per glob, its wildcard directories named `x`.
    const clean: Record<string, string> = {};
    for (const glob of globs) clean[glob.replace('*.test.ts', 'a.test.ts').replaceAll('*', 'x')] = CLEAN_TEST;
    plantTree(dir, clean);
    // The child is a test run of its own, not part of this one.
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...globs], { cwd: dir, env, encoding: 'utf8', maxBuffer: 1 << 26 });
    const output = `${r.stdout}${r.stderr}`;
    assert.equal(r.status, 0, output);
    assert.match(output, new RegExp(`^# tests ${Object.keys(clean).length}$`, 'm'), output);
    assert.doesNotMatch(output, /\._a/, output);
  });
}
