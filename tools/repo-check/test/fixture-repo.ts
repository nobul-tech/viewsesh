// Helpers for the repo-check tests (RFC-0008, "Test plan"): throwaway git
// repositories made in a new directory under os.tmpdir() and removed when
// the test ends, so nothing committed fails a check. Every file a fixture
// tracks is stored in the index byte for byte (no eol conversion), so a
// test sees the same bytes on macOS, Windows and Linux.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { CheckResult, Finding } from '../src/types.ts';

/** The root of the repository these tests live in. */
export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The npm workspace globs the root package.json declares (REQ-BLD-001). */
export const WORKSPACE_GLOBS = ['packages/*', 'apps/*', 'tools/*'];

/** Repository-relative POSIX path to file content. */
export type Tree = Record<string, string | Uint8Array>;

const GIT_CONFIG = [
  '-c',
  'user.name=viewsesh-test',
  '-c',
  'user.email=info@nobul.tech',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'core.autocrlf=false',
  '-c',
  'core.safecrlf=false',
  '-c',
  'init.defaultBranch=main',
];

// A git hook (lefthook) runs the tests with GIT_DIR, GIT_INDEX_FILE and
// similar set for the outer repository; a fixture must never see them.
function gitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GIT_')) env[key] = value;
  }
  return env;
}

/** Runs git in `cwd` and returns its trimmed standard output. */
export function git(cwd: string, args: string[], input?: string): string {
  const r = spawnSync('git', [...GIT_CONFIG, ...args], { cwd, input, env: gitEnv(), encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.error?.message ?? ''} ${r.stderr ?? ''}`);
  return r.stdout.trim();
}

/** Writes each file of `files` under `dir`. */
export function writeTree(dir: string, files: Tree): void {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
}

/**
 * Makes a git repository with `tracked` committed, byte for byte, and
 * `untracked` written to the working tree only. Removed after the test.
 */
export function fixtureRepo(t: TestContext, tracked: Tree, untracked: Tree = {}): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-repo-check-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  git(dir, ['init', '-q']);
  writeTree(dir, tracked);
  const rels = Object.keys(tracked);
  if (rels.length > 0) {
    const oids = git(dir, ['hash-object', '-w', '--no-filters', '--stdin-paths'], rels.join('\n') + '\n').split('\n');
    assert.equal(oids.length, rels.length, 'one object per tracked file');
    const entries = rels.map((rel, i) => `100644 ${oids[i]}\t${rel}\n`).join('');
    git(dir, ['update-index', '--add', '--index-info'], entries);
  }
  git(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-m', 'fixture']);
  writeTree(dir, untracked);
  return dir;
}

/** A package.json body: two-space JSON with a final newline. */
export function json(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n';
}

/** A workspace manifest named `@viewsesh/<directory name>`, private, at 0.0.0. */
export function manifest(dir: string, extra: Record<string, unknown> = {}): string {
  const base = dir.split('/').pop();
  return json({ name: `@viewsesh/${base}`, version: '0.0.0', private: true, type: 'module', ...extra });
}

/** The findings of one requirement. */
export function findingsOf(result: CheckResult, req: string): Finding[] {
  return result.findings.filter((f) => f.req === req);
}

/**
 * Asserts a `req` finding exists whose `path` is `file` (any path when
 * `file` is undefined) and whose message contains every one of `names`.
 */
export function assertFinding(result: CheckResult, req: string, file: string | undefined, ...names: string[]): void {
  const hit = result.findings.some(
    (f) => f.req === req && (file === undefined || f.path === file) && names.every((n) => f.message.includes(n)),
  );
  const where = file === undefined ? '' : ` at ${file}`;
  assert.ok(hit, `expected a ${req} finding${where} naming ${names.join(', ')}; got ${JSON.stringify(result.findings)}`);
}

/** Asserts the result holds no finding of `req`. */
export function assertNoFinding(result: CheckResult, req: string): void {
  assert.deepEqual(findingsOf(result, req), [], `expected no ${req} finding`);
}

/** Asserts `checked` lists every one of `entries`. */
export function assertChecked(result: CheckResult, entries: string[]): void {
  for (const entry of entries) {
    assert.ok(result.checked.includes(entry), `expected checked to list ${entry}; got ${JSON.stringify(result.checked)}`);
  }
}
