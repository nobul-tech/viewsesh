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
//   on any finding at any level, information included (REQ-BLD-019): Biome
//   exits non-zero on errors, `--error-on-warnings` adds warnings, and the
//   count of information-level diagnostics comes from Biome's JSON report
//   (`--reporter=json`, written to a temporary file beside the concise
//   report the output shows). Its output names each file with a finding,
//   and each finding names its rule or, for a GritQL plugin, starts its
//   message with the requirement ID the plugin enforces (REQ-BLD-021).
// - formatCheck(dir): checks the same files against the formatter and exits
//   non-zero, naming each file that differs (REQ-BLD-020); it changes no
//   file.
//
// Run as a script, `lint` lints the repository (`npm run lint`). The root
// package.json's `format` and `format:check` scripts run the same Biome
// directly with the same configuration.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

/** The diagnostic counts of a Biome JSON report, or undefined when the report cannot be read. */
function reportCounts(file: string): { errors: number; warnings: number; infos: number } | undefined {
  try {
    const report: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    const summary = (report as { summary?: Record<string, unknown> }).summary;
    if (summary === undefined) return undefined;
    const { errors, warnings, infos } = summary;
    if (typeof errors !== 'number' || typeof warnings !== 'number' || typeof infos !== 'number') return undefined;
    return { errors, warnings, infos };
  } catch {
    return undefined;
  }
}

/** Lints the first-party files under `dir` with the repository's configuration. */
export function lintFiles(dir: string): ToolRun {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-lint-report-'));
  try {
    const report = path.join(tmp, 'biome-lint.json');
    const run = runBiome(dir, ['lint', '--error-on-warnings', '--reporter=concise', '--reporter=json', `--reporter-file=${report}`]);
    const counts = reportCounts(report);
    if (counts === undefined) {
      return { code: run.code === 0 ? 3 : run.code, output: `${run.output}lint: Biome wrote no readable JSON report (${report})\n` };
    }
    if (run.code === 0 && counts.infos > 0) {
      return { code: 1, output: `${run.output}lint: ${counts.infos} information-level finding(s); every finding fails lint (REQ-BLD-019)\n` };
    }
    return run;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
}

/** Checks the formatting of the first-party files under `dir`, changing none. */
export function formatCheck(dir: string): ToolRun {
  return runBiome(dir, ['format']);
}

const USAGE = `Usage: node tools/repo-check/src/lint-format.ts lint [--help]

lint  Lints every first-party TypeScript, JavaScript, JSON and CSS file of
      the repository with its Biome and biome.jsonc, and fails on any
      finding, information-level ones included (REQ-BLD-019 to 021;
      npm run lint).

Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error
(no readable Biome report: run npm ci).
`;

function main(args: string[]): number {
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (args.length !== 1 || args[0] !== 'lint') {
    process.stderr.write(`${args.length === 0 ? 'missing command' : `unknown argument: ${args.join(' ')}`}\n\n${USAGE}`);
    return 2;
  }
  const run = lintFiles(REPO_ROOT);
  process.stdout.write(run.output);
  return run.code;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`lint: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
