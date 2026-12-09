// Test-file layout and tiers: REQ-BLD-031 and 032 (RFC-0008, "Tests and
// scripts"; Design, "Repository model" for the fixture generators, and
// "Naming conventions", "Tests and oracles").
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

import fs from 'node:fs';
import { abs, discoverWorkspaces, isObject, rootManifest, trackedFiles } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** The fixture generators: not a workspace, but under the same rules ("Repository model"). */
const GENERATORS = 'fixtures/synthetic/generators';

/** A test file of any JavaScript or TypeScript flavour, by its name. */
const TEST_FILE = /\.(test|spec)\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

/** Where a test file may be, relative to its owner's directory: the unit tier or one tier directory. */
const ALLOWED = /^test\/(?:(?:integration|conformance|e2e|corpus)\/)?[^/]+\.test\.tsx?$/;

/** The directories that own tests: each workspace, then the generators when they exist. */
function owners(root: string): string[] {
  const dirs = discoverWorkspaces(root).map((w) => w.dir);
  if (fs.existsSync(abs(root, GENERATORS))) dirs.push(GENERATORS);
  return dirs;
}

/** Checks where the test files of the repository at `root` are. */
export function checkTestLayout(root: string): CheckResult {
  const dirs = owners(root);
  const findings: Finding[] = [];
  const checked = dirs.map((d) => `${d}/test`).filter((t) => fs.existsSync(abs(root, t)));
  for (const file of trackedFiles(root)) {
    const name = file.slice(file.lastIndexOf('/') + 1);
    if (!TEST_FILE.test(name)) continue;
    const owner = dirs.find((d) => file.startsWith(`${d}/`));
    if (owner !== undefined && ALLOWED.test(file.slice(owner.length + 1))) continue;
    const where =
      owner === undefined ? 'outside every workspace and the fixture generators' : `in ${owner} but not in a tier directory`;
    findings.push({
      req: 'REQ-BLD-031',
      path: file,
      message: `${file} is ${where}: a test file is a *.test.ts or *.test.tsx file directly in test/ or in test/integration/, conformance/, e2e/ or corpus/`,
    });
  }
  return { findings, checked };
}

/** Splits a command line into words the way a POSIX shell or cmd.exe would for plain quoting. */
function words(command: string): string[] {
  const out: string[] = [];
  let word = '';
  let inWord = false;
  let quote: '"' | "'" | undefined;
  for (const ch of command) {
    if (quote !== undefined) {
      if (ch === quote) quote = undefined;
      else word += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      inWord = true;
    } else if (/\s/.test(ch)) {
      if (inWord) out.push(word);
      word = '';
      inWord = false;
    } else if ('&|;<>`$()\\'.includes(ch)) {
      throw new Error(`the root test script is not one plain node command: it uses ${JSON.stringify(ch)}`);
    } else {
      word += ch;
      inWord = true;
    }
  }
  if (quote !== undefined) throw new Error('the root test script has an unclosed quote');
  if (inWord) out.push(word);
  return out;
}

/** The arguments after `node` of the root package.json's `test` script. */
export function testScriptArgs(root: string): string[] {
  const scripts = rootManifest(root)?.scripts;
  const test = isObject(scripts) ? scripts.test : undefined;
  if (typeof test !== 'string') throw new Error('the root package.json has no test script');
  const [cmd, ...args] = words(test);
  if (cmd !== 'node') throw new Error(`the root test script does not start with node: ${JSON.stringify(test)}`);
  return args;
}
