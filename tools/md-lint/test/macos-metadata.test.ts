// REQ-BLD-184 (RFC-0008, "macOS metadata files"; D65ce-036): the directory
// walker of tools/md-lint (generated.ts walkFiles, behind lint:dupes and
// lint:instructions) skips every macOS metadata file (`.DS_Store`, or a name
// starting with `._`). Each test runs over a copy of the repository's
// Markdown and agents/ files under os.tmpdir(), then over a second copy
// with both planted beside them, and the results are equal.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { trackedFiles } from '../../repo-check/src/repo.ts';
import { checkDupes } from '../src/dupes.ts';
import { isAgentFacingFile, walkFiles, walkMarkdownFiles } from '../src/generated.ts';
import { checkInstructions } from '../src/instructions.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The start of an AppleDouble header (magic, version 2), then its filler and some text. */
const APPLE_DOUBLE = Buffer.concat([
  Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]),
  Buffer.from('Mac OS X        ', 'latin1'),
  Buffer.from('\n# Planted\n\nYou MUST NOT read this planted metadata file in any lint run at all.\n', 'utf8'),
]);

/** A directory under os.tmpdir() holding a copy of the repository's Markdown files and agents/ tree. */
function copyMarkdown(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-md-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const rel of trackedFiles(REPO_ROOT)) {
    if (!rel.endsWith('.md') && !rel.startsWith('agents/')) continue;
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

const PLANTED = {
  '': ['README.md', 'AGENTS.md'],
  docs: ['progress.md', 'design-principles.md'],
  'agents/rules': ['build.md'],
  'agents/skills/tdd': ['SKILL.md'],
};

test('REQ-BLD-184 walkMarkdownFiles and the agent-facing walk list no ._* or .DS_Store file', (t) => {
  const clean = copyMarkdown(t);
  const md = walkMarkdownFiles(clean);
  const agentFacing = walkFiles(clean, isAgentFacingFile);
  assert.ok(md.includes('docs/progress.md') && agentFacing.includes('agents/rules/build.md'), 'the copy holds the walked files');
  const planted = copyMarkdown(t);
  plant(planted, PLANTED);
  assert.deepEqual(walkMarkdownFiles(planted), md);
  assert.deepEqual(walkFiles(planted, isAgentFacingFile), agentFacing);
});

test('REQ-BLD-184 lint:dupes and lint:instructions give the same result with ._* and .DS_Store planted', (t) => {
  const clean = copyMarkdown(t);
  const dupes = checkDupes(clean);
  const instructions = checkInstructions(clean);
  const planted = copyMarkdown(t);
  plant(planted, PLANTED);
  assert.deepEqual(checkDupes(planted), dupes);
  assert.deepEqual(checkInstructions(planted), instructions);
});
