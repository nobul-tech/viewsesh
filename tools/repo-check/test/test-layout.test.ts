// Tests for the test-file layout and the test tiers (RFC-0008, "Tests and
// scripts"; Design, "Repository model" and "Naming conventions"; Test plan
// row for REQ-BLD-031 and 032). Each generated tree is made by its test
// under os.tmpdir() and removed after.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkTestLayout, testScriptArgs } from '../src/test-layout.ts';
import { REPO_ROOT, WORKSPACE_GLOBS, assertChecked, assertFinding, fixtureRepo, json, manifest, writeTree } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const GENERATORS = 'fixtures/synthetic/generators';

const PASSING_TEST = "import { test } from 'node:test';\ntest('passes', () => {});\n";

// A repository whose every test file is where REQ-BLD-031 allows: each
// tier of a tools/ workspace, a .test.tsx in a product workspace, the
// generators' unit and integration tiers, and files in test/ that are not
// test files (a helper, an oracle).
function layoutTree(): Tree {
  return {
    'package.json': json({ name: '@viewsesh/repo', version: '0.0.0', private: true, type: 'module', workspaces: [...WORKSPACE_GLOBS] }),
    'tools/a/package.json': manifest('tools/a'),
    'tools/a/src/a.ts': 'export const a = 1;\n',
    'tools/a/test/unit-tier.test.ts': PASSING_TEST,
    'tools/a/test/helpers.ts': 'export const helper = 1;\n',
    'tools/a/test/oracles/oracle.py': 'print(1)\n',
    'tools/a/test/integration/integration-tier.test.ts': PASSING_TEST,
    'tools/a/test/conformance/conformance-tier.test.ts': PASSING_TEST,
    'tools/a/test/e2e/e2e-tier.test.ts': PASSING_TEST,
    'tools/a/test/corpus/corpus-tier.test.ts': PASSING_TEST,
    'packages/core/package.json': manifest('packages/core'),
    'packages/core/test/view.test.tsx': PASSING_TEST,
    [`${GENERATORS}/generate.ts`]: 'export const generate = 1;\n',
    [`${GENERATORS}/test/generator-unit.test.ts`]: PASSING_TEST,
    [`${GENERATORS}/test/integration/generator-integration.test.ts`]: PASSING_TEST,
  };
}

test('REQ-BLD-031 test files in every tier directory, of a workspace and of the fixture generators, pass and each test directory is checked', (t) => {
  const r = checkTestLayout(fixtureRepo(t, layoutTree()));
  assert.deepEqual(r.findings, []);
  assertChecked(r, ['tools/a/test', 'packages/core/test', `${GENERATORS}/test`]);
});

// Each misplaced file is checked in its own repository, so a finding about
// another file cannot stand in for it.
function assertMisplaced(t: Parameters<typeof fixtureRepo>[0], file: string): void {
  const tree = { ...layoutTree(), [file]: PASSING_TEST };
  assertFinding(checkTestLayout(fixtureRepo(t, tree)), 'REQ-BLD-031', file, file);
}

test('REQ-BLD-031 a test file in a workspace src/ fails and is named', (t) => {
  assertMisplaced(t, 'tools/a/src/in-src.test.ts');
});

test('REQ-BLD-031 a test file in test/unit/ fails and is named', (t) => {
  assertMisplaced(t, 'tools/a/test/unit/in-unit.test.ts');
});

test('REQ-BLD-031 a test file nested below test/integration/ fails and is named', (t) => {
  assertMisplaced(t, 'tools/a/test/integration/deep/nested.test.ts');
});

test("REQ-BLD-031 a test file at a workspace's root fails and is named", (t) => {
  assertMisplaced(t, 'tools/a/at-root.test.ts');
});

test('REQ-BLD-031 a test file in the fixture generators directory but outside its test/ fails and is named', (t) => {
  assertMisplaced(t, `${GENERATORS}/beside-generator.test.ts`);
});

test('REQ-BLD-031 a test file outside every workspace and the fixture generators fails and is named', (t) => {
  assertMisplaced(t, 'docs/stray.test.ts');
});

test('REQ-BLD-031 a JavaScript test file in a tier directory fails and is named', (t) => {
  assertMisplaced(t, 'tools/a/test/javascript.test.js');
});

test('REQ-BLD-031 a .spec.ts file in a tier directory fails and is named', (t) => {
  assertMisplaced(t, 'tools/a/test/named-spec.spec.ts');
});

// The real repository passes (shared contract item 4).

test('REQ-BLD-031 every test file of the repository is in a tier directory', () => {
  const r = checkTestLayout(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, ['tools/agent-hooks/test', 'tools/repo-check/test', `${GENERATORS}/test`]);
});

// ------------------------------------------------------------ REQ-BLD-032

const TIERS = ['unit', 'integration', 'conformance', 'e2e', 'corpus'] as const;
const RUN_TIERS = ['unit', 'integration', 'conformance'];

/** The directory of a tier under a `test/` directory: the unit tier is `test/` itself. */
function tierDir(testDir: string, tier: (typeof TIERS)[number]): string {
  return tier === 'unit' ? testDir : `${testDir}/${tier}`;
}

// A test that records that it ran by creating a file named `mark` in the
// directory VIEWSESH_TEST_TIER_DIR names.
function markingTest(mark: string): string {
  return [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "import { test } from 'node:test';",
    `test('tier ${mark}', () => {`,
    `  fs.writeFileSync(path.join(process.env.VIEWSESH_TEST_TIER_DIR as string, '${mark}'), '');`,
    '});',
    '',
  ].join('\n');
}

test('REQ-BLD-032 the root test script runs exactly the unit, integration and conformance tiers of a tools/ workspace and of the fixture generators', {
  timeout: 60_000,
}, (t) => {
  const args = testScriptArgs(REPO_ROOT);
  assert.ok(args.includes('--test'), `the root test script runs node --test; got the arguments ${JSON.stringify(args)}`);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-test-tiers-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const marks = path.join(dir, '.marks');
  fs.mkdirSync(marks);
  const tree: Tree = {
    'package.json': json({ name: '@viewsesh/repo', private: true, type: 'module', workspaces: [...WORKSPACE_GLOBS] }),
    'tools/a/package.json': manifest('tools/a'),
    // The root test script loads the test-isolation module by its relative path (REQ-BLD-210).
    'tools/repo-check/src/test-isolation.ts': fs.readFileSync(path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'test-isolation.ts'), 'utf8'),
  };
  for (const [owner, testDir] of [
    ['tools', 'tools/a/test'],
    ['generators', `${GENERATORS}/test`],
  ] as const) {
    for (const tier of TIERS) {
      const mark = `${owner}-${tier}`;
      tree[`${tierDir(testDir, tier)}/${mark}.test.ts`] = markingTest(mark);
    }
  }
  writeTree(dir, tree);

  // A nested `node --test` must not report to this test run.
  const env: Record<string, string | undefined> = { ...process.env, VIEWSESH_TEST_TIER_DIR: marks };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, args, { cwd: dir, env, encoding: 'utf8', timeout: 50_000 });
  assert.equal(r.status, 0, `the test script failed: ${r.error?.message ?? ''}\n${r.stdout}\n${r.stderr}`);

  const ran = fs.readdirSync(marks).sort();
  const want = ['tools', 'generators'].flatMap((owner) => RUN_TIERS.map((tier) => `${owner}-${tier}`)).sort();
  assert.deepEqual(ran, want, 'exactly the unit, integration and conformance tests ran, no e2e or corpus test');
});
