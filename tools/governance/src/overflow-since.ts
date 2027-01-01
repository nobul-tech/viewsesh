// The `Since` / `since` value of an overflow record (RFC-0005 REQ-HRN-295, RFC-0040 REQ-GOV-078,
// D2f16-048): the first 12 lowercase hexadecimal characters of the commit HEAD names, or `none`.
// One helper for both generators. Plain Node built-ins only.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** A `Since` value a run carries forward: `none` or 12 lowercase hexadecimal characters. */
export const SINCE_RE = /^(?:none|[0-9a-f]{12})$/;

export function isValidSince(value: unknown): value is string {
  return typeof value === 'string' && SINCE_RE.test(value);
}

/** Why a value on disk is not a valid `Since`, worded for a one-line report; the value itself stays out. */
export function sinceDefect(value: unknown): 'missing or empty' | 'malformed (expected none or 12 lowercase hexadecimal characters)' {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
    ? 'missing or empty'
    : 'malformed (expected none or 12 lowercase hexadecimal characters)';
}

/** The environment of the git child: inherited GIT_* variables removed, so only `root`'s own checkout answers. */
function gitEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.toUpperCase().startsWith('GIT_')) env[key] = value;
  }
  return env;
}

function gitOut(root: string, args: readonly string[]): string | undefined {
  const r = spawnSync('git', [...args], { cwd: root, env: gitEnv(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  if (r.error !== undefined || r.status !== 0) return undefined;
  return r.stdout.trim();
}

function sameDir(a: string, b: string): boolean {
  try {
    return fs.realpathSync.native(path.resolve(a)) === fs.realpathSync.native(path.resolve(b));
  } catch {
    return false;
  }
}

/**
 * The `Since` for a subject first written now: the first 12 lowercase hex characters of the commit HEAD
 * names in the checkout whose top level is `root`, or `none` when `root` is not the top level of a
 * checkout, HEAD names no commit, or git cannot run. Only write runs call this; `--check` never does.
 */
export function headSince(root: string): string {
  const top = gitOut(root, ['rev-parse', '--show-toplevel']);
  if (top === undefined || top === '' || !sameDir(top, root)) return 'none';
  const head = gitOut(root, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']);
  if (head === undefined || !/^[0-9a-f]{12,}$/.test(head)) return 'none';
  return head.slice(0, 12);
}

/** A `headSince` for `root` that runs git at most once, and only when a caller asks. */
export function lazyHeadSince(root: string): () => string {
  let cached: string | undefined;
  return () => {
    cached ??= headSince(root);
    return cached;
  };
}
