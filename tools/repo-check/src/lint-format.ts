// Lint and format helpers: REQ-BLD-019 to 021 (RFC-0008, "TypeScript,
// lint and format"; Design, "Toolchain", "The approved stack": Biome
// formats and lints, each ban through a built-in rule or a GritQL plugin
// with a must-fail fixture).
//
// Stub, committed with its failing tests (shared contract v1.0, item 5):
// it holds no logic and returns neutral values. The code writer implements
// both with the Biome installed in the repository's `node_modules`, spawned
// by `process.execPath`, never a global one, and with the repository's
// Biome configuration and plugins applied to `dir` as if `dir` were the
// repository root, so the configuration's path-scoped overrides and plugin
// `includes` match the repository-relative paths of the files in `dir`:
//
// - lintFiles(dir): lints every first-party TypeScript, JavaScript, JSON
//   and CSS file under `dir` (none under `node_modules/`) and exits non-zero
//   on any finding, warnings included (REQ-BLD-019); its output names each
//   file with a finding, and each finding names its rule or, for a GritQL
//   plugin, starts its message with the requirement ID the plugin enforces
//   (REQ-BLD-021).
// - formatCheck(dir): checks the same files against the formatter and
//   exits non-zero, naming each file that differs (REQ-BLD-020); it changes
//   no file.

import type { ToolRun } from './types.ts';

/** Lints the first-party files under `dir` with the repository's configuration. */
export function lintFiles(_dir: string): ToolRun {
  return { code: 0, output: '' };
}

/** Checks the formatting of the first-party files under `dir`, changing none. */
export function formatCheck(_dir: string): ToolRun {
  return { code: 0, output: '' };
}
