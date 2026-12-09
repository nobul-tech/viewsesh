// TypeScript checks: REQ-BLD-016 to 018 (RFC-0008, "TypeScript, lint and
// format"; Design, "Toolchain", the TypeScript bullet, and "Repository
// model" for the fixture generators).
//
// Stub, committed with its failing tests (shared contract v1.0, item 5):
// it holds no logic and returns neutral values. The code writer implements:
//
// - checkTsconfigs(root): every workspace that the root package.json's
//   `workspaces` globs name, and `fixtures/synthetic/generators/` when it
//   exists, has a `tsconfig.json` whose `extends` names the root
//   `tsconfig.base.json` by a relative path (REQ-BLD-016); the base exists
//   and sets `compilerOptions.strict` true (REQ-BLD-016), `noEmit` true
//   (REQ-BLD-017) and `erasableSyntaxOnly` true (REQ-BLD-018); a config
//   that sets `strict` or `erasableSyntaxOnly` false in its own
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

import type { CheckResult, ToolRun } from './types.ts';

/** Checks the TypeScript configurations of the repository at `root`. */
export function checkTsconfigs(_root: string): CheckResult {
  return { findings: [], checked: [] };
}

/** Type-checks the project whose `tsconfig.json` is in `dir`, emitting nothing. */
export function typecheckProject(_dir: string): ToolRun {
  return { code: 0, output: '' };
}
