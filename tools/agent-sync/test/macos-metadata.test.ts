// REQ-BLD-184 (RFC-0008, "macOS metadata files"; D65ce-036): `npm run
// agents:sync` lists agents/, rfcs/, the generated directories and the
// code it checks area-rule coverage of without reading a macOS metadata
// file (`.DS_Store`, or a name starting with `._`). Each test runs sync over
// a copy of the repository (fixture data left out, no .git, so the coverage
// walk lists the tree itself) under os.tmpdir(), then over a second copy
// with both planted beside the files sync reads, and the results are equal.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { trackedFiles } from '../../repo-check/src/repo.ts';
import { runSync } from '../src/sync.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

/**
 * A directory under os.tmpdir() holding a copy of every tracked file of the
 * repository except fixture data and agents/gate-modes.json, whose check
 * needs the repository's git history and lists no directory.
 */
function copyRepository(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const rel of trackedFiles(REPO_ROOT)) {
    if (rel.startsWith('fixtures/synthetic/') || rel === 'package-lock.json' || rel === 'agents/gate-modes.json') continue;
    const from = path.join(REPO_ROOT, ...rel.split('/'));
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) continue;
    const to = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
  return dir;
}

/** Each planted path, relative to the root. */
function plant(root: string): string[] {
  const dirs: Record<string, string[]> = {
    agents: ['hard-rules.json'],
    'agents/rules': ['build.md'],
    'agents/profiles': ['code-agent.md'],
    'agents/prompts': ['doc-reviewer.md'],
    'agents/skills': ['tdd'],
    'agents/skills/tdd': ['SKILL.md', 'notes.md'],
    rfcs: ['0008-repository-build-release.md'],
    '.claude/rules': ['build.md'],
    '.claude/skills/tdd': ['SKILL.md'],
    '.cursor/rules': ['build.mdc'],
    '.agents/rules': ['build.md'],
    '.agents/skills/tdd': ['SKILL.md'],
    'tools/agent-sync/src': ['sync.ts'],
    'packages/core/src': ['index.ts'],
  };
  const planted: string[] = [];
  for (const [dir, names] of Object.entries(dirs)) {
    const at = dir.split('/');
    fs.mkdirSync(path.join(root, ...at), { recursive: true });
    for (const name of ['.DS_Store', ...names.map((n) => `._${n}`)]) {
      fs.writeFileSync(path.join(root, ...at, name), APPLE_DOUBLE);
      planted.push(`${dir}/${name}`);
    }
  }
  return planted;
}

test('REQ-BLD-184 agents:sync --check gives the same result with ._* and .DS_Store beside its sources, outputs and checked code', (t) => {
  const clean = runSync(copyRepository(t), { check: true });
  assert.ok(clean.ok && clean.alwaysLoaded.claude.total > 0, `sync passes over the clean copy: ${clean.errors.join('\n')}`);
  const planted = copyRepository(t);
  plant(planted);
  assert.deepEqual(runSync(planted, { check: true }), clean);
});

test('REQ-BLD-184 agents:sync writes and removes the same files with ._* and .DS_Store planted, and leaves each planted file in place', (t) => {
  const clean = runSync(copyRepository(t), { check: false });
  const root = copyRepository(t);
  const planted = plant(root);
  const r = runSync(root, { check: false });
  assert.deepEqual(r, clean);
  for (const rel of planted) assert.ok(fs.existsSync(path.join(root, ...rel.split('/'))), `${rel} is left in place`);
  // agents/skills/tdd/._notes.md is copied into no generated skill directory.
  for (const rel of ['.claude/skills/tdd/._notes.md', '.agents/skills/tdd/._notes.md']) {
    assert.equal(fs.existsSync(path.join(root, ...rel.split('/'))), false, `${rel} is generated`);
  }
});
