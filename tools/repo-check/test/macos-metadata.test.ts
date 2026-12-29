// Tests for macOS metadata files (RFC-0008, "macOS metadata files";
// D65ce-036): a metadata file is one named `.DS_Store` or whose name starts
// with `._` (an AppleDouble file).
//
// - REQ-BLD-180: the root `.gitignore`, copied into a generated repository
//   whose global excludes file is empty, ignores both at every depth.
// - REQ-BLD-181: the tracked-file check fails on a tracked metadata file,
//   naming its path and `git rm --cached`; the real repository passes.
// - REQ-BLD-235: the one predicate every repository tool uses, and each
//   directory walker of tools/repo-check: over a temporary tree, with both
//   files planted beside the files it reads, a check gives the same result
//   as without them.
//
// Each repository is generated under os.tmpdir() and removed after its test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { checkTrackedOwners } from '../src/codeowners.ts';
import { MACOS_METADATA_PATTERNS, checkMacosMetadata, isMacosMetadata } from '../src/macos-metadata.ts';
import { checkPins } from '../src/pins.ts';
import { discoverWorkspaces, trackedFiles } from '../src/repo.ts';
import { checkThreatTable } from '../src/threat-table.ts';
import { REPO_ROOT, assertFinding, assertNoFinding, findingsOf, fixtureRepo } from './fixture-repo.ts';

// A git hook (lefthook) runs the tests with GIT_DIR and similar set for the
// outer repository; a generated repository must never see them.
function gitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(key)) env[key] = value;
  }
  return env;
}

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/**
 * A git repository holding a byte-for-byte copy of the root `.gitignore`,
 * and the path of an empty file to use as the global excludes file.
 */
function ignoreRepo(t: TestContext): { dir: string; excludes: string } {
  const dir = tempDir(t, 'viewsesh-gitignore-');
  const excludes = path.join(tempDir(t, 'viewsesh-excludes-'), 'empty-excludes');
  fs.writeFileSync(excludes, '');
  const init = spawnSync('git', ['init', '-q'], { cwd: dir, env: gitEnv(), encoding: 'utf8' });
  assert.equal(init.status, 0, `git init failed: ${init.stderr}`);
  fs.copyFileSync(path.join(REPO_ROOT, '.gitignore'), path.join(dir, '.gitignore'));
  return { dir, excludes };
}

/**
 * The `.gitignore` pattern that ignores `rel` in `dir`, or undefined when
 * no pattern ignores it (no match, or a match by a negated `!` pattern).
 */
function ignoringPattern(dir: string, excludes: string, rel: string): string | undefined {
  const r = spawnSync('git', ['-c', `core.excludesFile=${excludes}`, 'check-ignore', '--no-index', '-v', '-n', '--', rel], {
    cwd: dir,
    env: gitEnv(),
    encoding: 'utf8',
  });
  assert.ok(r.status === 0 || r.status === 1, `git check-ignore ${rel} failed: ${r.error?.message ?? ''} ${r.stderr}`);
  // `<source>:<line>:<pattern>\t<path>`; `::\t<path>` when nothing matches.
  const line = r.stdout.split('\n').find((l) => l.endsWith(`\t${rel}`));
  assert.ok(line !== undefined, `git check-ignore printed no line for ${rel}: ${JSON.stringify(r.stdout)}`);
  const [source, , pattern] = line.slice(0, line.lastIndexOf('\t')).split(':');
  if (source === '' || pattern === undefined || pattern.startsWith('!')) return undefined;
  assert.equal(source, '.gitignore', `${rel} is matched by ${source}, not the root .gitignore`);
  return pattern;
}

// REQ-BLD-180

const IGNORED = ['.DS_Store', '._x', 'a/.DS_Store', 'a/._x', 'a/b/c/.DS_Store', 'a/b/c/._x', 'src/._x.ts', 'fixtures/synthetic/x/input/._a.jsonl'];
const NOT_IGNORED = ['.DS_Store.md', 'x._y', 'a/x._y.ts'];

test('REQ-BLD-180 the root .gitignore ignores .DS_Store and ._* at the root, one and three directories down and beside a source file, and not .DS_Store.md or x._y', (t) => {
  const { dir, excludes } = ignoreRepo(t);
  for (const rel of NOT_IGNORED) {
    assert.equal(ignoringPattern(dir, excludes, rel), undefined, `${rel} is ignored`);
  }
  for (const rel of IGNORED) {
    const pattern = ignoringPattern(dir, excludes, rel);
    assert.ok(pattern !== undefined, `${rel} is not ignored by the root .gitignore`);
    assert.ok((MACOS_METADATA_PATTERNS as readonly string[]).includes(pattern), `${rel} is ignored by ${pattern}, not by a metadata pattern`);
  }
});

// REQ-BLD-181

test('REQ-BLD-181 a tracked .DS_Store fails, naming its path, D65ce-036 and git rm --cached', (t) => {
  const r = checkMacosMetadata(fixtureRepo(t, { 'README.md': '# a\n', '.DS_Store': new Uint8Array([0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31]) }));
  assertFinding(r, 'REQ-BLD-181', '.DS_Store', '.DS_Store', 'D65ce-036', 'git rm --cached .DS_Store');
  assert.equal(findingsOf(r, 'REQ-BLD-181').length, 1);
});

test('REQ-BLD-181 a tracked docs/._a.md fails, naming its path and git rm --cached', (t) => {
  const r = checkMacosMetadata(fixtureRepo(t, { 'README.md': '# a\n', 'docs/._a.md': 'x\n' }));
  assertFinding(r, 'REQ-BLD-181', 'docs/._a.md', 'docs/._a.md', 'git rm --cached docs/._a.md');
  assert.equal(findingsOf(r, 'REQ-BLD-181').length, 1);
});

test('REQ-BLD-181 untracked metadata files and a tracked x._y pass', (t) => {
  const dir = fixtureRepo(t, { 'README.md': '# a\n', 'docs/x._y': 'x\n' }, { '.DS_Store': 'x', 'docs/._a.md': 'x\n', 'a/b/._c': 'x' });
  const r = checkMacosMetadata(dir);
  assertNoFinding(r, 'REQ-BLD-181');
  assert.ok(r.checked.includes('docs/x._y'), `expected checked to list docs/x._y; got ${JSON.stringify(r.checked)}`);
});

test('REQ-BLD-181 the repository tracks no macOS metadata file', () => {
  const r = checkMacosMetadata(REPO_ROOT);
  assertNoFinding(r, 'REQ-BLD-181');
  assert.ok(r.checked.includes('package.json'), 'the check reads the tracked files');
});

// REQ-BLD-235: the predicate's truth table.

const METADATA = ['.DS_Store', '._x', '._', '._x.ts', 'a/.DS_Store', 'a/b/._x', 'C:\\x\\.DS_Store', 'C:\\x\\._y.md', 'a\\b/._x'];
const NOT_METADATA = ['', 'x._y', '.DS_Store.md', 'DS_Store', '_x', '.x', '._dir/file.ts', 'a/.DS_Store/b', 'C:\\._x\\y.md', 'a/x.DS_Store'];

test('REQ-BLD-235 isMacosMetadata is true exactly for .DS_Store and ._* as the last path segment, split on / and \\', () => {
  for (const name of NOT_METADATA) assert.equal(isMacosMetadata(name), false, name);
  for (const name of METADATA) assert.equal(isMacosMetadata(name), true, name);
});

test('REQ-BLD-235 MACOS_METADATA_PATTERNS names exactly .DS_Store and ._*', () => {
  assert.deepEqual([...MACOS_METADATA_PATTERNS], ['.DS_Store', '._*']);
});

// REQ-BLD-235: the directory walkers of tools/repo-check.

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

/** A plain directory under os.tmpdir() holding a copy of each tracked file of the repository that `include` accepts. */
function copyTracked(t: TestContext, include: (rel: string) => boolean): string {
  const dir = tempDir(t, 'viewsesh-meta-copy-');
  for (const rel of trackedFiles(REPO_ROOT).filter(include)) {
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

test('REQ-BLD-235 the pins check gives the same result with ._* and .DS_Store beside the workflows and the pins file', (t) => {
  const include = (rel: string): boolean =>
    rel.startsWith('.github/') || rel.startsWith('docs/engineering/tool-evaluations/') || ['.node-version', '.python-version', 'package.json'].includes(rel);
  const clean = checkPins(copyTracked(t, include));
  assert.ok(clean.checked.includes('.github/workflows/ci.yml'), `the check reads the workflows: ${JSON.stringify(clean.checked)}`);
  const planted = copyTracked(t, include);
  plant(planted, { '.github': ['tool-pins.json'], '.github/workflows': ['ci.yml', 'platforms.yml'] });
  assert.deepEqual(checkPins(planted), clean);
});

test('REQ-BLD-235 the threat-table check gives the same result with ._* and .DS_Store beside the RFCs', (t) => {
  const include = (rel: string): boolean => rel.startsWith('rfcs/');
  const clean = checkThreatTable(copyTracked(t, include));
  assert.ok(clean.checked.includes('rfcs/0004-threat-model.md'), `the check reads the RFCs: ${JSON.stringify(clean.checked)}`);
  const planted = copyTracked(t, include);
  plant(planted, { rfcs: ['0004-threat-model.md', '0008-repository-build-release.md'] });
  assert.deepEqual(checkThreatTable(planted), clean);
});

test('REQ-BLD-235 the tracked-owners check outside a git repository lists no ._* or .DS_Store as an unowned path', (t) => {
  // A plain directory, so git ls-files fails and the check walks the tree.
  const make = (): string => {
    const dir = tempDir(t, 'viewsesh-meta-owners-');
    fs.mkdirSync(path.join(dir, '.github'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.github', 'CODEOWNERS'), 'docs/** @owner\n.github/** @owner\n');
    fs.mkdirSync(path.join(dir, 'docs', 'a'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs', 'a', 'b.md'), '# b\n');
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'unowned\n');
    return dir;
  };
  const clean = checkTrackedOwners(make());
  assert.deepEqual(
    clean.findings.map((f) => f.message.split(' ')[2]),
    ['notes.txt'],
    'the check walks the plain tree and names its one unowned file',
  );
  const planted = make();
  plant(planted, { '': ['notes.txt'], docs: ['a'], 'docs/a': ['b.md'] });
  assert.deepEqual(checkTrackedOwners(planted), clean);
});

test('REQ-BLD-235 workspace discovery gives the same workspaces with ._* and .DS_Store beside the workspace directories', (t) => {
  const include = (rel: string): boolean => rel === 'package.json' || /^(packages|apps|tools)\/[^/]+\/package\.json$/.test(rel);
  const clean = discoverWorkspaces(copyTracked(t, include));
  assert.ok(clean.length > 3, `the copy holds the workspaces: ${clean.map((w) => w.dir).join(', ')}`);
  const planted = copyTracked(t, include);
  plant(planted, { '': ['packages'], packages: ['core', 'cli'], apps: ['desktop'], tools: ['repo-check', 'governance'] });
  assert.deepEqual(discoverWorkspaces(planted), clean);
});
