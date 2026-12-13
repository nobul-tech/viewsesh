// Deterministic build-identity generator (RFC-0008 REQ-BLD-024 to 028, REQ-BLD-120); Node 24.24.0+ built-ins only.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export type BuildFlavour = 'release' | 'dev' | 'test';
export type BuildInfoFormat = 'json' | 'ts';
export type BuildInfoOptions = { root?: string; flavour?: BuildFlavour };
export interface BuildInfo {
  readonly version: string;
  readonly build_hash: string;
  readonly build_date: string;
  readonly flavour: BuildFlavour;
}

const FLAVOURS: ReadonlySet<string> = new Set(['release', 'dev', 'test']);
const FORMATS: ReadonlySet<string> = new Set(['json', 'ts']);
const OPTIONS = {
  root: { type: 'string' },
  flavour: { type: 'string' },
  format: { type: 'string' },
  out: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;
const USAGE =
  'Usage: node tools/build-info/src/build-info.ts [--root <dir>] [--flavour release|dev|test] [--format json|ts] [--out <file>] [-h|--help]\n' +
  'Emits deterministic viewsesh build identity (RFC-0008 REQ-BLD-024 to 028, REQ-BLD-120).\n' +
  'Exit codes: 0 success, 1 dirty release tree, 2 usage error, 3 git/config/IO error.\n';

function fail(exitCode: 1 | 2 | 3, message: string): never {
  throw Object.assign(new Error(message), { exitCode });
}

function exitCodeOf(err: unknown): 1 | 2 | 3 | undefined {
  const code = typeof err === 'object' && err !== null ? (err as { exitCode?: unknown }).exitCode : undefined;
  return code === 1 || code === 2 || code === 3 ? code : undefined;
}

function runGit(root: string, args: string[]): string {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const r = spawnSync('git', args, { cwd: root, env, encoding: 'utf8' });
  if (r.error !== undefined || r.status !== 0) {
    const detail = r.error?.message ?? ((r.stderr ?? '').trim() || `exit ${r.status ?? r.signal}`);
    fail(3, `build-info: git ${args.join(' ')} failed (${detail}); verify --root is a git repository with a commit and rerun.`);
  }
  return r.stdout;
}

function readJsonObject(file: string, label: string, optional: boolean): Record<string, unknown> | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (optional && (err as { code?: unknown }).code === 'ENOENT') return undefined;
    fail(3, `build-info: failed to read/parse ${label} (${(err as Error).message}); fix ${label} or --root and rerun.`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) fail(3, `build-info: ${label} must be a JSON object; fix ${label} and rerun.`);
  return parsed as Record<string, unknown>;
}

/** Collects deterministic RFC-0008 build-identity fields for the repository at `options.root`. */
export function collectBuildInfo(options: BuildInfoOptions = {}): BuildInfo {
  const root = path.resolve(options.root ?? process.cwd());
  const flavour = options.flavour ?? 'dev';
  if (!FLAVOURS.has(flavour)) fail(2, `build-info: invalid flavour "${flavour}"; pass --flavour release, dev, or test.`);
  const pkg = readJsonObject(path.join(root, 'package.json'), 'package.json', false);
  const version = typeof pkg?.version === 'string' ? pkg.version.trim() : '';
  if (version.length === 0) fail(3, 'build-info: package.json must declare a non-empty string "version"; update package.json and rerun.');
  const gitSha = runGit(root, ['rev-parse', 'HEAD']).trim();
  if (!/^[0-9a-f]{40,64}$/.test(gitSha)) fail(3, `build-info: unexpected git HEAD id "${gitSha}"; verify git state and rerun.`);
  const epoch = Number(runGit(root, ['show', '-s', '--format=%ct', 'HEAD']).trim());
  if (!Number.isFinite(epoch)) fail(3, 'build-info: could not read UTC commit timestamp from HEAD; verify git history and rerun.');
  const build_date = new Date(epoch * 1000).toISOString().replace(/\.000Z$/, 'Z');
  const lines = runGit(root, ['status', '--porcelain=v1', '--untracked-files=normal']).split(/\r?\n/).filter(Boolean);
  const dirty = lines.length > 0;
  if (flavour === 'release' && dirty) {
    const tracked = lines.some((l) => !l.startsWith('??')) ? 'uncommitted tracked changes' : '';
    const untracked = lines.some((l) => l.startsWith('??')) ? 'unignored untracked files' : '';
    const reasons = [tracked, untracked].filter(Boolean).join(' and ');
    fail(1, `REQ-BLD-028: release build requires a clean tree (dirty: ${reasons}); commit, stash, remove, or gitignore changes and rerun.`);
  }
  const build_hash = dirty ? `${gitSha}-dirty` : gitSha;
  return { version, build_hash, build_date, flavour };
}

/** Resolves the independent RFC-0008 `signedBuild` constant (REQ-BLD-120) beside build identity. */
export function resolveSignedBuild(options: BuildInfoOptions = {}): boolean {
  const root = path.resolve(options.root ?? process.cwd());
  const flavour = options.flavour ?? 'dev';
  if (!FLAVOURS.has(flavour)) fail(2, `build-info: invalid flavour "${flavour}"; pass --flavour release, dev, or test.`);
  if (flavour !== 'release') return false;
  const cfg = readJsonObject(path.join(root, '.github', 'release-config.json'), '.github/release-config.json', true);
  if (cfg !== undefined && typeof cfg.macosSigned !== 'boolean') {
    fail(3, 'build-info: .github/release-config.json must set boolean "macosSigned"; fix the file and rerun.');
  }
  return cfg?.macosSigned === true;
}

export const formatBuildInfoJson = (info: BuildInfo): string => `${JSON.stringify(info, null, 2)}\n`;

export const formatBuildInfoTs = (info: BuildInfo, signedBuild = false): string =>
  `// Generated by @viewsesh/build-info. Do not edit by hand.\n\nexport const BUILD_INFO = ${JSON.stringify(info, null, 2)} as const;\n\nexport const signedBuild: boolean = ${signedBuild ? 'true' : 'false'};\n`;

/** CLI entry point; returns exit code 0 (ok), 1 (dirty release), 2 (usage), or 3 (error). */
export function main(argv: string[], cwd: string = process.cwd()): number {
  const usageErr = (msg: string): number => {
    process.stderr.write(`build-info: ${msg}\n\n${USAGE}`);
    return 2;
  };
  let v: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>['values'];
  try {
    v = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true }).values;
  } catch (err) {
    return usageErr((err as Error).message);
  }
  if (v.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  const [flavour, format, root] = [v.flavour ?? 'dev', v.format ?? 'json', path.resolve(cwd, v.root ?? '.')];
  if (!FLAVOURS.has(flavour)) return usageErr(`invalid --flavour "${flavour}"; expected release, dev, or test.`);
  if (!FORMATS.has(format)) return usageErr(`invalid --format "${format}"; expected json or ts.`);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) return usageErr(`--root "${v.root ?? '.'}" is not a directory; pass a valid repository path.`);
  try {
    const opts = { root, flavour: flavour as BuildFlavour };
    const info = collectBuildInfo(opts);
    const out = format === 'ts' ? formatBuildInfoTs(info, resolveSignedBuild(opts)) : formatBuildInfoJson(info);
    if (v.out !== undefined) {
      const dest = path.resolve(cwd, v.out);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, out, 'utf8');
    } else process.stdout.write(out);
    return 0;
  } catch (err) {
    const code = exitCodeOf(err);
    const msg = code !== undefined ? (err as Error).message : `build-info: internal error (${err instanceof Error ? err.message : String(err)}); rerun.`;
    process.stderr.write(`${msg}\n`);
    return code ?? 3;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
