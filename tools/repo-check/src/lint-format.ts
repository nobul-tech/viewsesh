// Lint and format helpers: REQ-BLD-019 to 021 (RFC-0008, "TypeScript, lint
// and format"; Design, "Toolchain", "The approved stack": Biome formats and
// lints, each ban through a built-in rule or a GritQL plugin with a
// must-fail fixture).
//
// Both helpers run the Biome installed in the repository's `node_modules`
// (`@biomejs/biome`, pinned in the root package.json; its record,
// docs/engineering/tool-evaluations/biome.md), spawned by
// `process.execPath`, never a global one, with the repository's
// `biome.jsonc` applied to `dir` as if `dir` were the repository root. The
// configuration's globs start with `**/` for this: Biome matches globs
// against paths relative to the configuration file, so a glob such as
// `**/packages/cli/src/**` matches the same files in the repository and in
// a generated tree under `os.tmpdir()`. `--config-path` turns off Biome's
// own configuration lookup, so a configuration inside `dir` is not read.
//
// - lintFiles(dir): lints every first-party TypeScript, JavaScript, JSON
//   and CSS file under `dir` (none under `node_modules/`) and exits non-zero
//   on any warning or error (REQ-BLD-019); its output names each file with a
//   finding, and each finding names its rule or, for a GritQL plugin,
//   starts its message with the requirement ID the plugin enforces
//   (REQ-BLD-021). Biome's information-level suggestions do not fail it and
//   are not shown, as in `npm run lint`.
// - formatCheck(dir): checks the same files against the formatter and exits
//   non-zero, naming each file that differs (REQ-BLD-020); it changes no
//   file.
//
// The root package.json's `lint`, `format` and `format:check` scripts run
// the same binary over the repository with the same options.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import type { ToolRun } from './types.ts';

/** The repository this module belongs to: its `node_modules` holds Biome. */
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

/** The repository's Biome configuration. */
const CONFIG = path.join(REPO_ROOT, 'biome.jsonc');

/** Biome's npm launcher, which starts the platform binary: `node_modules/@biomejs/biome/bin/biome`. */
function biomePath(): string {
  return path.join(REPO_ROOT, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
}

/** Options every run shares: the repository's configuration, every diagnostic shown, plain text. */
const COMMON = [`--config-path=${CONFIG}`, '--max-diagnostics=none', '--colors=off', '--no-errors-on-unmatched'];

/** Runs Biome with `args` over `dir`, from `dir`. */
function runBiome(dir: string, args: string[]): ToolRun {
  const r = spawnSync(process.execPath, [biomePath(), ...args, ...COMMON, '.'], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error === undefined ? '' : r.error.message}`;
  return { code: r.status ?? 1, output };
}

/** Lints the first-party files under `dir` with the repository's configuration. */
export function lintFiles(dir: string): ToolRun {
  return runBiome(dir, ['lint', '--error-on-warnings', '--diagnostic-level=warn']);
}

/** Checks the formatting of the first-party files under `dir`, changing none. */
export function formatCheck(dir: string): ToolRun {
  return runBiome(dir, ['format']);
}
