// Repository helpers shared by the checks of tools/repo-check: tracked
// files from the git index, package.json files, and npm workspace discovery
// (RFC-0008, "Repository and workspaces"). Paths are repository-relative
// POSIX paths; file access goes through `abs`, so Windows paths work too.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** The workspace globs the root package.json declares (REQ-BLD-001). */
export const WORKSPACE_GLOBS: readonly string[] = ['packages/*', 'apps/*', 'tools/*'];

/** The four dependency fields whose entries are workspace edges (REQ-BLD-003). */
export const EDGE_FIELDS: readonly string[] = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
];

/**
 * One Semantic Versioning 2.0.0 version, prerelease and build allowed
 * (semver.org, "Is there a suggested regular expression"), anchored.
 */
export const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

/** A JSON object read from a package.json file. */
export type Manifest = Record<string, unknown>;

/** One npm workspace: its directory and its parsed package.json. */
export interface Workspace {
  /** Repository-relative POSIX directory, for example `tools/agent-hooks`. */
  dir: string;
  /** Repository-relative POSIX path of its package.json. */
  manifestPath: string;
  /** The parsed package.json, or undefined when it is not a JSON object. */
  manifest: Manifest | undefined;
}

/** The absolute path of the repository-relative POSIX path `rel` under `root`. */
export function abs(root: string, rel: string): string {
  return path.join(root, ...rel.split('/'));
}

// A git hook runs with GIT_DIR, GIT_INDEX_FILE and similar set for the
// repository that runs the hook; a check must read the repository it is given.
function gitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GIT_')) env[key] = value;
  }
  return env;
}

/** The paths of the files in the git index of the repository at `root`, in git's order. */
export function trackedFiles(root: string): string[] {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: root, env: gitEnv(), encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error !== undefined || r.status !== 0) {
    const why = r.error?.message ?? r.stderr.trim();
    throw new Error(`git ls-files failed in ${root}: ${why}`);
  }
  return r.stdout.split('\0').filter((p) => p !== '');
}

/** True when `value` is a JSON object (not null, not an array). */
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the JSON object at `rel`: `missing` when there is no file, `invalid`
 * when it is not a JSON object.
 */
export function readManifest(root: string, rel: string): Manifest | 'missing' | 'invalid' {
  let text: string;
  try {
    text = fs.readFileSync(abs(root, rel), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return 'missing';
    throw err;
  }
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : 'invalid';
  } catch {
    return 'invalid';
  }
}

/** The root package.json, or undefined when it is missing or not a JSON object. */
export function rootManifest(root: string): Manifest | undefined {
  const m = readManifest(root, 'package.json');
  return typeof m === 'string' ? undefined : m;
}

/** The workspace globs of a root manifest, or undefined when `workspaces` is not an array of strings. */
export function workspaceGlobs(manifest: Manifest | undefined): string[] | undefined {
  const w = manifest?.workspaces;
  if (!Array.isArray(w) || !w.every((g) => typeof g === 'string')) return undefined;
  return w as string[];
}

// The directories one glob names: `<dir>/*` gives each subdirectory of
// <dir>, a glob without a wildcard gives that directory; other globs give
// none (REQ-BLD-001 fails them, since only the three `<dir>/*` are allowed).
function expandGlob(root: string, glob: string): string[] {
  const g = glob.replace(/\/+$/, '');
  if (!/[*?[\]{}!]/.test(g)) return [g];
  const m = /^([^*?[\]{}!]+)\/\*$/.exec(g);
  if (m === null) return [];
  const parent = m[1];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(abs(root, parent), { withFileTypes: true });
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return [];
    throw err;
  }
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => `${parent}/${e.name}`);
}

/**
 * The npm workspaces of the repository at `root`: each directory a root
 * `workspaces` glob names that holds a package.json, sorted by path.
 */
export function discoverWorkspaces(root: string): Workspace[] {
  const globs = workspaceGlobs(rootManifest(root)) ?? [];
  const dirs = new Set<string>();
  for (const glob of globs) {
    for (const dir of expandGlob(root, glob)) {
      if (fs.existsSync(abs(root, `${dir}/package.json`))) dirs.add(dir);
    }
  }
  return [...dirs].sort().map((dir) => {
    const manifestPath = `${dir}/package.json`;
    const m = readManifest(root, manifestPath);
    return { dir, manifestPath, manifest: typeof m === 'string' ? undefined : m };
  });
}

/** The last segment of a POSIX path. */
export function baseName(rel: string): string {
  const parts = rel.split('/');
  return parts[parts.length - 1];
}
