// TypeScript checks: REQ-BLD-016 to 018 (RFC-0008, "TypeScript, lint and
// format"; Design, "Toolchain", the TypeScript bullet, and "Repository
// model" for the fixture generators).
//
// - checkTsconfigs(root): every workspace that the root package.json's
//   `workspaces` globs name, and `fixtures/synthetic/generators/` when it
//   exists, has a `tsconfig.json` whose `extends` names the root
//   `tsconfig.base.json` by a relative path (REQ-BLD-016); the base exists
//   and sets `compilerOptions.strict` true (REQ-BLD-016), `noEmit` true
//   (REQ-BLD-017) and `erasableSyntaxOnly` true (REQ-BLD-018); a config
//   that sets `strict`, `noEmit` or `erasableSyntaxOnly` false in its own
//   `compilerOptions` fails under the same IDs. Each finding's `path` is
//   the config at fault and its message names it; `checked` lists
//   `tsconfig.base.json` and each `<dir>/tsconfig.json` inspected.
// - typecheckProject(dir): type-checks the project whose `tsconfig.json`
//   is in `dir`, the way `npm run typecheck` runs the repository's type
//   checker: the TypeScript compiler installed in the repository's
//   `node_modules`, spawned by `process.execPath` (the typescript record,
//   "Install method": `node node_modules/typescript/bin/tsc`), never a
//   global one; it emits nothing, and its output names each file with an
//   error.
//
// Run as a script (`npm run typecheck`), it runs checkTsconfigs over the
// repository (or the one `--root <dir>` names, which tests use), then
// typecheckProject over each project config it lists,
// one `tsc -p` per project: the projects are not `composite`, so a
// solution config built with `tsc -b` would have to emit build info.
// Exit codes: 0 clean, 1 findings or type errors, 2 usage error, 3
// internal error (no TypeScript 7 in node_modules).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abs, discoverWorkspaces, isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding, ToolRun } from './types.ts';

/** The repository this module belongs to: its `node_modules` holds the compiler. */
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The fixture generators: not a workspace, but under the same rules ("Repository model"). */
const GENERATORS = 'fixtures/synthetic/generators';

const BASE = 'tsconfig.base.json';

/** The `compilerOptions` each requirement needs true, in the base and never false below it. */
const REQUIRED: readonly (readonly [option: string, req: string])[] = [
  ['strict', 'REQ-BLD-016'],
  ['noEmit', 'REQ-BLD-017'],
  ['erasableSyntaxOnly', 'REQ-BLD-018'],
];

/** The project directories whose configs must extend the base: each workspace, then the generators. */
function projectDirs(root: string): string[] {
  const dirs = discoverWorkspaces(root).map((w) => w.dir);
  if (fs.existsSync(abs(root, GENERATORS))) dirs.push(GENERATORS);
  return dirs;
}

/** The `compilerOptions` object of a config, or an empty one. */
function compilerOptions(config: Record<string, unknown>): Record<string, unknown> {
  return isObject(config.compilerOptions) ? config.compilerOptions : {};
}

/** True when `ext`, an `extends` entry of `<dir>/tsconfig.json`, names the root base by a relative path. */
function extendsBase(dir: string, ext: unknown): boolean {
  if (typeof ext !== 'string' || !(ext.startsWith('./') || ext.startsWith('../'))) return false;
  return path.posix.normalize(path.posix.join(dir, ext)) === BASE;
}

/** Checks the TypeScript configurations of the repository at `root`. */
export function checkTsconfigs(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked: string[] = [BASE];

  const base = readManifest(root, BASE);
  if (base === 'missing') {
    findings.push({ req: 'REQ-BLD-016', path: BASE, message: `${BASE} is missing at the repository root` });
  } else if (base === 'invalid') {
    findings.push({ req: 'REQ-BLD-016', path: BASE, message: `${BASE} is not a JSON object` });
  } else {
    const opts = compilerOptions(base);
    for (const [option, req] of REQUIRED) {
      if (opts[option] !== true) {
        findings.push({ req, path: BASE, message: `${BASE} must set compilerOptions.${option} to true` });
      }
    }
  }

  for (const dir of projectDirs(root)) {
    const rel = `${dir}/tsconfig.json`;
    checked.push(rel);
    const config = readManifest(root, rel);
    if (config === 'missing') {
      findings.push({ req: 'REQ-BLD-016', path: rel, message: `${dir} has no tsconfig.json (${rel}) extending ${BASE}` });
      continue;
    }
    if (config === 'invalid') {
      findings.push({ req: 'REQ-BLD-016', path: rel, message: `${rel} is not a JSON object` });
      continue;
    }
    const exts = Array.isArray(config.extends) ? config.extends : [config.extends];
    if (!exts.some((e) => extendsBase(dir, e))) {
      findings.push({
        req: 'REQ-BLD-016',
        path: rel,
        message: `${rel} must extend the root ${BASE} by a relative path; its extends is ${JSON.stringify(config.extends)}`,
      });
    }
    const opts = compilerOptions(config);
    for (const [option, req] of REQUIRED) {
      if (opts[option] === false) {
        findings.push({ req, path: rel, message: `${rel} turns compilerOptions.${option} off` });
      }
    }
  }
  return { findings, checked };
}

/** The compiler of this repository: `node_modules/typescript/bin/tsc`, run by Node. */
function tscPath(): string {
  return path.join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
}

/** Type-checks the project whose `tsconfig.json` is in `dir`, emitting nothing. */
export function typecheckProject(dir: string): ToolRun {
  const r = spawnSync(process.execPath, [tscPath(), '-p', dir, '--noEmit', '--pretty', 'false'], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error === undefined ? '' : r.error.message}`;
  return { code: r.status ?? 1, output };
}

/** The version of the compiler in this repository's node_modules, or undefined when none is installed. */
function tscVersion(): string | undefined {
  const m = readManifest(REPO_ROOT, 'node_modules/typescript/package.json');
  return typeof m !== 'string' && typeof m.version === 'string' ? m.version : undefined;
}

const USAGE = `Usage: node tools/repo-check/src/typescript.ts [--root <dir>] [--help]

Checks that every workspace and the fixture generators have a tsconfig.json
extending the strict root tsconfig.base.json (REQ-BLD-016 to 018), then
type-checks each of those projects with the repository's TypeScript 7,
emitting nothing (npm run typecheck).

Options:
  --root <dir>  Check the repository at <dir> instead of this one; the
                compiler is still this repository's.
  --help, -h    Print this text.

Exit codes: 0 clean, 1 findings or type errors, 2 usage error,
3 internal error (TypeScript 7 is not installed: run npm ci).
`;

/** The repository root the arguments name, or a usage error. */
function parseRoot(args: string[]): { root: string } | { error: string } {
  let root = REPO_ROOT;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--root') {
      const value = args[i + 1];
      if (value === undefined || value === '') return { error: '--root needs a directory' };
      if (!fs.existsSync(value) || !fs.statSync(value).isDirectory()) return { error: `--root ${value} is not a directory` };
      root = path.resolve(value);
      i++;
    } else {
      return { error: `unknown argument: ${args[i]}` };
    }
  }
  return { root };
}

function main(args: string[]): number {
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE);
    return 0;
  }
  const parsed = parseRoot(args);
  if ('error' in parsed) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return 2;
  }
  const { root } = parsed;
  const version = tscVersion();
  if (version === undefined || !version.startsWith('7.')) {
    process.stderr.write(`typecheck: TypeScript 7 is not installed in node_modules (found ${version ?? 'none'}); run npm ci\n`);
    return 3;
  }
  const result = checkTsconfigs(root);
  for (const f of result.findings) process.stderr.write(`${f.req} ${f.path}: ${f.message}\n`);
  let failed = result.findings.length > 0;
  for (const rel of result.checked) {
    if (rel === BASE || !fs.existsSync(abs(root, rel))) continue;
    const dir = path.posix.dirname(rel);
    const run = typecheckProject(abs(root, dir));
    if (run.code === 0) {
      process.stdout.write(`typecheck: ${dir} clean\n`);
    } else {
      failed = true;
      process.stdout.write(`typecheck: ${dir} failed (exit ${run.code})\n${run.output}`);
    }
  }
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`typecheck: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
