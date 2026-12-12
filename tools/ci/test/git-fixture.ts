// Helpers for the tools/ci integration tests (RFC-0008, "Test plan"):
// throwaway git repositories made in a new directory under os.tmpdir() and
// removed when the test ends, and fake secrets built at run time. Every
// fixture starts with a commit holding a copy of the repository's
// `.gitleaks.toml`, as the real repository does. git runs with every
// `GIT_*` variable removed, so a hook that runs these tests for the outer
// repository leaves the fixtures alone.

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';

/** The root of the repository these tests live in. */
export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The repository's gitleaks configuration, copied into every fixture. */
export const GITLEAKS_CONFIG = path.join(REPO_ROOT, '.gitleaks.toml');

/** The allow-list marker of `.gitleaks.toml`; fake secrets leave it out. */
export const SYNTHETIC_MARKER = 'viewseshsynthetic';

/** Repository-relative POSIX path to file content. */
export type Files = Record<string, string>;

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
  // A directory that never exists, so no hook of the user's git configuration runs in a fixture.
  '-c',
  'core.hooksPath=.git/viewsesh-no-hooks',
];

/** process.env with every `GIT_*` variable and NODE_TEST_CONTEXT removed. */
export function cleanEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GIT_') && key !== 'NODE_TEST_CONTEXT') env[key] = value;
  }
  return env;
}

/** Runs git in `cwd` and returns the whole result, whatever its exit code. */
export function gitRun(cwd: string, args: string[], input?: string): SpawnSyncReturns<string> {
  return spawnSync('git', [...GIT_CONFIG, ...args], { cwd, input, env: cleanEnv(), encoding: 'utf8' });
}

/** Runs git in `cwd`, asserts it exits 0 and returns its trimmed standard output. */
export function git(cwd: string, args: string[], input?: string): string {
  const r = gitRun(cwd, args, input);
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.error?.message ?? ''} ${r.stderr ?? ''}`);
  return r.stdout.trim();
}

/** Writes each file of `files` under `dir`, creating directories as needed. */
export function writeFiles(dir: string, files: Files): void {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
}

/** Removes each repository-relative file of `rels` under `dir`. */
export function removeFiles(dir: string, rels: string[]): void {
  for (const rel of rels) fs.rmSync(path.join(dir, ...rel.split('/')));
}

/** A new empty directory under os.tmpdir(), removed after the test. */
export function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/**
 * Makes a git repository on branch `main` whose first commit holds a copy of
 * the repository's `.gitleaks.toml` and `files`. Removed after the test.
 */
export function fixtureRepo(t: TestContext, files: Files = {}): string {
  const dir = tempDir(t, 'viewsesh-secret-scan-');
  git(dir, ['init', '-q']);
  fs.copyFileSync(GITLEAKS_CONFIG, path.join(dir, '.gitleaks.toml'));
  writeFiles(dir, files);
  commitAll(dir, 'fixture');
  return dir;
}

/** Stages every change in the working tree, commits it and returns the new commit's ID. */
export function commitAll(dir: string, message: string): string {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-m', message]);
  return head(dir);
}

/** Writes `files`, then commits every change; returns the new commit's ID. */
export function commitFiles(dir: string, files: Files, message: string): string {
  writeFiles(dir, files);
  return commitAll(dir, message);
}

/** The full ID of the commit HEAD names. */
export function head(dir: string): string {
  return git(dir, ['rev-parse', 'HEAD']);
}

/** Creates branch `name` at HEAD and checks it out. */
export function newBranch(dir: string, name: string): void {
  git(dir, ['checkout', '-q', '-b', name]);
}

/** Checks out the existing branch `name`. */
export function checkout(dir: string, name: string): void {
  git(dir, ['checkout', '-q', name]);
}

/**
 * Merges `branch` into the checked-out branch with `--no-ff`, asserting the
 * merge stops on a conflict in `file`; the caller resolves it and commits
 * with commitMerge.
 */
export function mergeExpectingConflict(dir: string, branch: string, file: string): void {
  const r = gitRun(dir, ['merge', '--no-ff', '--no-edit', branch]);
  assert.notEqual(r.status, 0, `expected the merge of ${branch} to stop on a conflict: ${r.stdout} ${r.stderr}`);
  const unmerged = git(dir, ['diff', '--name-only', '--diff-filter=U']).split('\n');
  assert.deepEqual(unmerged, [file], `expected a conflict in ${file} only`);
}

/** Writes the conflict resolution, stages it and commits the merge; returns the merge commit's ID. */
export function commitMerge(dir: string, resolution: Files): string {
  writeFiles(dir, resolution);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--no-verify', '--no-edit']);
  const parents = git(dir, ['rev-list', '--parents', '-n', '1', 'HEAD']).split(' ');
  assert.equal(parents.length, 3, 'the commit is a merge with two parents');
  return head(dir);
}

const TOKEN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
let tokenCount = 0;

/**
 * A fake GitHub personal access token, different on every call: the
 * prefix, then 36 characters drawn by a linear congruential generator from
 * a seed. Built at run time, so no tracked file holds a token-shaped
 * literal. It never holds the allow-list marker, so gitleaks reports it.
 */
export function fakeToken(): string {
  tokenCount += 1;
  let state = (0x9e3779b1 ^ Math.imul(tokenCount, 0x85ebca6b)) >>> 0;
  let body = '';
  for (let i = 0; i < 36; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    body += TOKEN_CHARS[(state >>> 16) % TOKEN_CHARS.length];
  }
  const token = 'gh' + 'p_' + body;
  assert.ok(!token.toLowerCase().includes(SYNTHETIC_MARKER), 'a fake token leaves out the allow-list marker');
  return token;
}

/** One line of a `.env`-style file holding `token`. */
export function tokenLine(token: string): string {
  return `GITHUB_TOKEN=${token}\n`;
}
