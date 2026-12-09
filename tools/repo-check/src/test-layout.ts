// Test-file layout and tiers: REQ-BLD-031 and 032 (RFC-0008, "Tests and
// scripts"; Design, "Repository model" for the fixture generators, and
// "Naming conventions", "Tests and oracles").
//
// Stub, committed with its failing tests (shared contract v1.0, item 5):
// it holds no logic and returns neutral values. The code writer implements:
//
// - checkTestLayout(root): every tracked test file (a file whose name ends
//   in `.test.` or `.spec.` and a JavaScript or TypeScript extension) is a
//   `*.test.ts` or `*.test.tsx` file directly in the `test/` directory of a
//   workspace or of `fixtures/synthetic/generators/` (the unit tier), or
//   directly in that directory's `integration/`, `conformance/`, `e2e/` or
//   `corpus/`; any other is a REQ-BLD-031 finding whose `path` is the file.
//   `checked` lists each `<dir>/test` inspected.
// - testScriptArgs(root): the arguments, after `node`, of the root
//   package.json's `test` script, with the shell's quotes removed, so a
//   test can run the script with `process.execPath` and no shell on every
//   OS; it throws when the script is not one `node` command.

import type { CheckResult } from './types.ts';

/** Checks where the test files of the repository at `root` are. */
export function checkTestLayout(_root: string): CheckResult {
  return { findings: [], checked: [] };
}

/** The arguments after `node` of the root package.json's `test` script. */
export function testScriptArgs(_root: string): string[] {
  return [];
}
