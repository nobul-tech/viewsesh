import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkFeatures, type CheckFeaturesResult, type FeatureFinding, type TestRunResult } from '../src/features-check.ts';

const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'features-check.ts');
// The REQ-BLD-049 fixtures name REQ-BLD-049 in their tests and define it [example] in an RFC, so REQ-BLD-138 and 139 hold for them.
const PASS_TEST = "import assert from 'node:assert/strict';\nimport test from 'node:test';\ntest('REQ-BLD-049 real pass', () => { assert.equal(1, 1); });\n";
const FAIL_TEST = "import assert from 'node:assert/strict';\nimport test from 'node:test';\ntest('REQ-BLD-049 real fail', () => { assert.equal(1, 2); });\n";
const NAMED_049_TEST = "import test from 'node:test';\ntest('REQ-BLD-049 fixture test', () => {});\n";
const RFC_README = [
  '# RFCs',
  '',
  '## Requirement ID ranges',
  '',
  '| Range | RFC |',
  '|-------|-----|',
  '| `REQ-TST-001` and up | 0001 |',
  '| `REQ-BLD-001` and up | 0008 |',
  '',
].join('\n');

function rfcMarkdown(num: string, rows: ReadonlyArray<readonly [string, string]>): string {
  const lines = [`# RFC-${num}: Sample`, '', '- Status: Accepted', '', '## Requirements', '', '| ID | Requirement (EARS) |', '|----|--------------------|'];
  for (const [id, text] of rows) lines.push(`| ${id} | ${text} |`);
  lines.push('');
  return lines.join('\n');
}

const RFC_FILES: Record<string, string> = {
  'rfcs/README.md': RFC_README,
  'rfcs/0008-build.md': rfcMarkdown('0008', [['REQ-BLD-049', 'When a feature is passing, the check shall run its tests. [example]']]),
};

async function withTempRepo(files: Record<string, string>, fn: (root: string) => Promise<void> | void): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-features-'));
  try {
    for (const [rel, content] of Object.entries(files)) {
      const full = path.join(root, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
    }
    await fn(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function feat(id: string, status: string, tests: string[]): Record<string, unknown> {
  return { id, requirements: ['REQ-BLD-049'], status, tests };
}

function featuresJson(features: unknown[]): string {
  return JSON.stringify({ version: 1, features }, null, 2);
}

function findingsFor(result: CheckFeaturesResult, req: string): FeatureFinding[] {
  return result.findings.filter((f) => String(f.req) === req);
}

function proofFeat(id: string, status: string, requirements: string[], tests: string[]): Record<string, unknown> {
  return { id, requirements, status, tests };
}

function testSource(names: readonly string[]): string {
  return ["import test from 'node:test';", ...names.map((n) => `test(${JSON.stringify(n)}, () => {});`), ''].join('\n');
}

const OK_RUNNER = { runTestFile: async (): Promise<TestRunResult> => ({ code: 0, output: 'ok', durationMs: 1 }) };

// A finding names the feature and the requirement and carries an action whose fix includes setting the feature to failing.
function assertNamesFeatureRequirementAndFix(
  finding: FeatureFinding | undefined,
  featureId: string,
  reqId: string,
  all: readonly FeatureFinding[],
): asserts finding {
  assert.ok(finding, `expected a finding for ${featureId} ${reqId}, got ${JSON.stringify(all)}`);
  assert.equal(finding.featureId, featureId);
  assert.match(finding.message, new RegExp(featureId));
  assert.match(finding.message, new RegExp(reqId));
  assert.match(finding.message, /Action:/);
  assert.match(finding.message, /failing/);
}

function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [CLI_PATH, ...args], { encoding: 'utf8', env });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('REQ-BLD-049: passing feature with existing passing test succeeds', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([feat('F-EX-001', 'passing', ['tools/ex/test/ok.test.ts'])]),
      'tools/ex/test/ok.test.ts': NAMED_049_TEST,
    },
    async (root) => {
      const seen: string[] = [];
      const result = await checkFeatures(root, {
        runTestFile: async (absPath): Promise<TestRunResult> => {
          seen.push(absPath);
          return { code: 0, output: 'ok', durationMs: 1 };
        },
      });
      assert.equal(result.findings.length, 0);
      assert.equal(result.passingFeatures, 1);
      assert.equal(result.skippedFailingFeatures, 0);
      assert.deepEqual(result.executedTests, ['tools/ex/test/ok.test.ts']);
      assert.equal(seen.length, 1);
    },
  );
});

test('REQ-BLD-049: passing feature with missing test file fails naming feature, test file, and remediation', async () => {
  await withTempRepo({ ...RFC_FILES, 'docs/features.json': featuresJson([feat('F-EX-002', 'passing', ['tools/ex/test/missing.test.ts'])]) }, async (root) => {
    let ran = 0;
    const result = await checkFeatures(root, {
      runTestFile: async () => {
        ran++;
        return { code: 0, output: '', durationMs: 0 };
      },
    });
    assert.equal(ran, 0);
    const findings049 = findingsFor(result, 'REQ-BLD-049');
    assert.equal(findings049.length, 1);
    const finding = findings049[0]!;
    assert.equal(finding.req, 'REQ-BLD-049');
    assert.equal(finding.featureId, 'F-EX-002');
    assert.equal(finding.path, 'tools/ex/test/missing.test.ts');
    assert.match(finding.message, /F-EX-002/);
    assert.match(finding.message, /tools\/ex\/test\/missing\.test\.ts/);
    assert.match(finding.message, /Action:/);
  });
});

test('REQ-BLD-049: passing feature with failing test fails naming feature, test file, and remediation', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([feat('F-EX-003', 'passing', ['tools/ex/test/bad.test.ts'])]),
      'tools/ex/test/bad.test.ts': NAMED_049_TEST,
    },
    async (root) => {
      const result = await checkFeatures(root, { runTestFile: async () => ({ code: 1, output: 'AssertionError', durationMs: 2 }) });
      assert.equal(result.findings.length, 1);
      const finding = result.findings[0]!;
      assert.equal(finding.req, 'REQ-BLD-049');
      assert.equal(finding.featureId, 'F-EX-003');
      assert.equal(finding.path, 'tools/ex/test/bad.test.ts');
      assert.match(finding.message, /F-EX-003/);
      assert.match(finding.message, /tools\/ex\/test\/bad\.test\.ts/);
      assert.match(finding.message, /Action:/);
    },
  );
});

test('REQ-BLD-049: passing feature with empty tests array fails naming feature and remediation', async () => {
  await withTempRepo({ ...RFC_FILES, 'docs/features.json': featuresJson([feat('F-EX-004', 'passing', [])]) }, async (root) => {
    const result = await checkFeatures(root);
    const findings049 = findingsFor(result, 'REQ-BLD-049');
    assert.equal(findings049.length, 1);
    const finding = findings049[0]!;
    assert.equal(finding.featureId, 'F-EX-004');
    assert.match(finding.message, /F-EX-004/);
    assert.match(finding.message, /Action:/);
  });
});

test('REQ-BLD-049: passing feature with path-traversal or absolute test path fails naming path and remediation', async () => {
  await withTempRepo(
    { ...RFC_FILES, 'docs/features.json': featuresJson([feat('F-EX-005', 'passing', ['../escape.test.ts', '/abs/path.test.ts', 'C:\\win\\abs.test.ts'])]) },
    async (root) => {
      let ran = 0;
      const result = await checkFeatures(root, {
        runTestFile: async () => {
          ran++;
          return { code: 0, output: '', durationMs: 0 };
        },
      });
      assert.equal(ran, 0);
      const findings049 = findingsFor(result, 'REQ-BLD-049');
      assert.equal(findings049.length, 3);
      for (const finding of findings049) {
        assert.equal(finding.featureId, 'F-EX-005');
        assert.match(finding.message, /Action:/);
      }
      assert.deepEqual(
        findings049.map((f) => f.path),
        ['../escape.test.ts', '/abs/path.test.ts', 'C:/win/abs.test.ts'],
      );
    },
  );
});

test('REQ-BLD-049: failing features with missing tests are skipped without error', async () => {
  await withTempRepo(
    { 'docs/features.json': featuresJson([feat('F-EX-006', 'failing', ['tools/ex/test/unbuilt.test.ts']), feat('F-EX-007', 'failing', [])]) },
    async (root) => {
      let ran = 0;
      const result = await checkFeatures(root, {
        runTestFile: async () => {
          ran++;
          return { code: 1, output: 'should not run', durationMs: 0 };
        },
      });
      assert.equal(ran, 0);
      assert.equal(result.findings.length, 0);
      assert.equal(result.passingFeatures, 0);
      assert.equal(result.skippedFailingFeatures, 2);
      assert.deepEqual(result.executedTests, []);
    },
  );
});

test('REQ-BLD-049: missing docs/features.json fails with actionable remediation', async () => {
  await withTempRepo({}, async (root) => {
    const result = await checkFeatures(root);
    assert.equal(result.findings.length, 1);
    const finding = result.findings[0]!;
    assert.equal(finding.path, 'docs/features.json');
    assert.match(finding.message, /missing/i);
    assert.match(finding.message, /Action:/);
  });
});

test('REQ-BLD-049: malformed docs/features.json fails with actionable remediation', async () => {
  await withTempRepo({ 'docs/features.json': '{not valid json' }, async (root) => {
    const result = await checkFeatures(root);
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0]!.path, 'docs/features.json');
    assert.match(result.findings[0]!.message, /JSON/i);
    assert.match(result.findings[0]!.message, /Action:/);
  });
  await withTempRepo({ 'docs/features.json': '{"version": 1}' }, async (root) => {
    const result = await checkFeatures(root);
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0]!.path, 'docs/features.json');
    assert.match(result.findings[0]!.message, /features/i);
    assert.match(result.findings[0]!.message, /Action:/);
  });
});

test('REQ-BLD-049: duplicate feature IDs and unknown status fail with actionable remediation', async () => {
  await withTempRepo(
    { 'docs/features.json': featuresJson([feat('F-DUP-001', 'failing', []), feat('F-DUP-001', 'failing', []), feat('F-BAD-STATUS', 'pending', [])]) },
    async (root) => {
      const result = await checkFeatures(root);
      assert.equal(result.findings.length, 2);
      const dup = result.findings.find((f) => f.featureId === 'F-DUP-001');
      const bad = result.findings.find((f) => f.featureId === 'F-BAD-STATUS');
      assert.ok(dup, 'expected duplicate feature ID finding');
      assert.match(dup.message, /duplicate/i);
      assert.match(dup.message, /Action:/);
      assert.ok(bad, 'expected unknown status finding');
      assert.match(bad.message, /pending/);
      assert.match(bad.message, /Action:/);
    },
  );
});

test('REQ-BLD-049: shared test file referenced by multiple passing features runs once and attributes failure to each feature', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([
        feat('F-SHR-001', 'passing', ['tools/ex/test/shared.test.ts']),
        feat('F-SHR-002', 'passing', ['tools/ex/test/shared.test.ts']),
      ]),
      'tools/ex/test/shared.test.ts': NAMED_049_TEST,
    },
    async (root) => {
      const calls: string[] = [];
      const result = await checkFeatures(root, {
        runTestFile: async (absPath) => {
          calls.push(absPath);
          return { code: 1, output: 'boom', durationMs: 1 };
        },
      });
      assert.equal(calls.length, 1);
      assert.deepEqual(result.executedTests, ['tools/ex/test/shared.test.ts']);
      assert.equal(result.findings.length, 2);
      assert.deepEqual(result.findings.map((f) => f.featureId).sort(), ['F-SHR-001', 'F-SHR-002']);
      for (const finding of result.findings) {
        assert.equal(finding.path, 'tools/ex/test/shared.test.ts');
        assert.match(finding.message, /Action:/);
      }
    },
  );
});

test('REQ-BLD-049: real subprocess execution passes on passing test file and fails on failing test file', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([feat('F-REAL-PASS', 'passing', ['tools/ex/test/real-pass.test.ts'])]),
      'tools/ex/test/real-pass.test.ts': PASS_TEST,
    },
    async (root) => {
      const result = await checkFeatures(root);
      assert.equal(result.findings.length, 0);
      assert.deepEqual(result.executedTests, ['tools/ex/test/real-pass.test.ts']);
    },
  );
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([feat('F-REAL-FAIL', 'passing', ['tools/ex/test/real-fail.test.ts'])]),
      'tools/ex/test/real-fail.test.ts': FAIL_TEST,
    },
    async (root) => {
      const result = await checkFeatures(root);
      assert.equal(result.findings.length, 1);
      assert.equal(result.findings[0]!.featureId, 'F-REAL-FAIL');
      assert.equal(result.findings[0]!.path, 'tools/ex/test/real-fail.test.ts');
      assert.match(result.findings[0]!.message, /Action:/);
    },
  );
});

test('REQ-BLD-049: CLI supports --help, --root, and exit codes 0, 1, 2, and 3', async () => {
  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);
  assert.match(help.stdout, /--root/);

  const badFlag = runCli(['--bogus']);
  assert.equal(badFlag.status, 2);
  assert.match(badFlag.stderr, /Action:/);

  const missingDir = runCli(['--root', path.join(os.tmpdir(), 'viewsesh-nonexistent-dir-999999')]);
  assert.equal(missingDir.status, 2);
  assert.match(missingDir.stderr, /Action:/);

  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/features.json': featuresJson([feat('F-CLI-001', 'passing', ['tools/ex/test/cli-ok.test.ts'])]),
      'tools/ex/test/cli-ok.test.ts': PASS_TEST,
    },
    (root) => {
      const clean = runCli(['--root', root]);
      assert.equal(clean.status, 0);
      assert.match(clean.stdout, /ok/i);
    },
  );

  await withTempRepo({ ...RFC_FILES, 'docs/features.json': featuresJson([feat('F-CLI-002', 'passing', ['tools/ex/test/nope.test.ts'])]) }, (root) => {
    const findingRun = runCli(['--root', root]);
    assert.equal(findingRun.status, 1);
    assert.match(findingRun.stderr, /F-CLI-002/);
    assert.match(findingRun.stderr, /tools\/ex\/test\/nope\.test\.ts/);
    assert.match(findingRun.stderr, /Action:/);
  });

  await withTempRepo({}, (root) => {
    fs.mkdirSync(path.join(root, 'docs', 'features.json'), { recursive: true });
    const internalErr = runCli(['--root', root]);
    assert.equal(internalErr.status, 3);
    assert.match(internalErr.stderr, /internal error/i);
    assert.match(internalErr.stderr, /Action:/);
  });
});

// REQ-BLD-137 inputs as features:check reads them: every combination of leading-ID count, separator between IDs
// (the ones `trace` reads) and separator after them (spaces, commas, colons), with property and example tails.
const PROOF_ID_SETS: ReadonlyArray<readonly string[]> = [['REQ-TST-001'], ['REQ-TST-001', 'REQ-TST-002'], ['REQ-TST-001', 'REQ-TST-002', 'REQ-TST-003']];
const PROOF_ID_JOINERS = [' ', ', ', '/', ' and '];
const PROOF_AFTER_IDS = [' ', ': ', ', ', ' : ', ',: '];
const PROPERTY_TAIL = 'property: holds over generated inputs';
const EXAMPLE_TAILS = [
  'example over fixed cases',
  'property without a colon',
  'checks the property: later in the name',
  'properties: plural is not the marker',
  'propertyless: a longer word is not the marker',
  'example case, property: mentioned later',
];
const PROPERTY_RFC = rfcMarkdown('0001', [
  ['REQ-TST-001', 'The tool shall hold for every generated input. [property]'],
  ['REQ-TST-002', 'The tool shall hold for every generated input. [property]'],
  ['REQ-TST-003', 'The tool shall hold for every generated input. [property]'],
]);

test('REQ-BLD-137 REQ-BLD-138: features:check counts a generated name as a property test of each leading ID exactly when its text after the IDs and any spaces, commas or colons begins property:', async () => {
  const files: Record<string, string> = { ...RFC_FILES, 'rfcs/0001-sample.md': PROPERTY_RFC };
  const features: Record<string, unknown>[] = [];
  const expected: { featureId: string; ids: readonly string[] }[] = [];
  let k = 0;
  for (const ids of PROOF_ID_SETS) {
    const joiners = ids.length === 1 ? [' '] : PROOF_ID_JOINERS;
    for (const joiner of joiners) {
      for (const after of PROOF_AFTER_IDS) {
        const lead = ids.join(joiner) + after;
        for (const tail of [PROPERTY_TAIL, ...EXAMPLE_TAILS]) {
          k++;
          const featureId = `F-KND-${String(k).padStart(3, '0')}`;
          const file = `tools/ex/test/kind-${k}.test.ts`;
          files[file] = testSource([lead + tail]);
          features.push(proofFeat(featureId, 'passing', [...ids], [file]));
          if (tail !== PROPERTY_TAIL) expected.push({ featureId, ids });
        }
      }
    }
  }
  files['docs/features.json'] = featuresJson(features);
  assert.ok(expected.length > 0 && expected.length < features.length);

  await withTempRepo(files, async (root) => {
    const result = await checkFeatures(root, OK_RUNNER);
    const found = findingsFor(result, 'REQ-BLD-138');
    assert.deepEqual(
      [...new Set(found.map((f) => f.featureId))].sort(),
      expected.map((e) => e.featureId).sort(),
      'every example-only name fails its feature; every property: name proves all of its leading IDs',
    );
    for (const { featureId, ids } of expected) {
      for (const id of ids) {
        assert.ok(
          found.some((f) => f.featureId === featureId && f.message.includes(id)),
          `expected a REQ-BLD-138 finding naming ${featureId} and ${id}`,
        );
      }
    }
  });
});

test('REQ-BLD-138: a passing feature whose [property] requirement has only example tests in its listed files, or a property test only in a file it does not list, fails naming the feature, requirement, tag and fix', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': PROPERTY_RFC,
      'docs/features.json': featuresJson([
        proofFeat('F-PRP-001', 'passing', ['REQ-TST-001'], ['tools/ex/test/listed-a.test.ts']),
        proofFeat('F-PRP-002', 'passing', ['REQ-TST-002'], ['tools/ex/test/listed-b.test.ts']),
      ]),
      'tools/ex/test/listed-a.test.ts': testSource(['REQ-TST-001 example case one', 'REQ-TST-001: example case two']),
      'tools/ex/test/listed-b.test.ts': testSource(['REQ-TST-002 example case']),
      'tools/ex/test/unlisted.test.ts': testSource(['REQ-TST-002 property: holds over generated inputs']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const found = findingsFor(result, 'REQ-BLD-138');
      assert.deepEqual(found.map((f) => f.featureId).sort(), ['F-PRP-001', 'F-PRP-002'], JSON.stringify(result.findings));
      for (const [featureId, reqId] of [
        ['F-PRP-001', 'REQ-TST-001'],
        ['F-PRP-002', 'REQ-TST-002'],
      ] as const) {
        const finding = found.find((f) => f.featureId === featureId);
        assertNamesFeatureRequirementAndFix(finding, featureId, reqId, result.findings);
        assert.match(finding.message, /\[property\]/, 'names the tag');
        assert.match(finding.message, /property:/, 'names the fix: a test named <ID> property: ...');
      }

      const cli = runCli(['--root', root]);
      assert.equal(cli.status, 1, cli.stdout + cli.stderr);
      assert.match(cli.stderr, /F-PRP-001/);
      assert.match(cli.stderr, /REQ-TST-001/);
      assert.match(cli.stderr, /Action:/);
    },
  );
});

test('REQ-BLD-138: a [property] requirement passes once a listed file holds a property test, and [property] governs a row that carries both tags', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'The tool shall hold for every generated input. [property]'],
        ['REQ-TST-002', 'The tool shall hold for named cases and every generated input. [example] [property]'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-PRP-010', 'passing', ['REQ-TST-001'], ['tools/ex/test/example.test.ts', 'tools/ex/test/property.test.ts']),
        proofFeat('F-PRP-011', 'passing', ['REQ-TST-002'], ['tools/ex/test/both.test.ts']),
      ]),
      'tools/ex/test/example.test.ts': testSource(['REQ-TST-001 example case']),
      'tools/ex/test/property.test.ts': testSource(['REQ-TST-001 property: holds over generated inputs']),
      'tools/ex/test/both.test.ts': testSource(['REQ-TST-002 example case']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-PRP-010'),
        [],
        'a property test in a listed file proves the [property] requirement',
      );
      const found = findingsFor(result, 'REQ-BLD-138');
      assert.equal(found.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(found[0], 'F-PRP-011', 'REQ-TST-002', result.findings);
      assert.match(found[0].message, /\[property\]/, 'names the governing tag');
    },
  );
});

test('REQ-BLD-139: a passing feature listing a requirement no RFC defines, or one whose row carries no proof tag, fails naming the feature, the requirement and the fix', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [['REQ-TST-002', 'The tool shall work.']]),
      'docs/features.json': featuresJson([
        proofFeat('F-UND-001', 'passing', ['REQ-TST-099'], ['tools/ex/test/undefined.test.ts']),
        proofFeat('F-UNT-001', 'passing', ['REQ-TST-002'], ['tools/ex/test/untagged.test.ts']),
      ]),
      'tools/ex/test/undefined.test.ts': testSource(['REQ-TST-099 example case']),
      'tools/ex/test/untagged.test.ts': testSource(['REQ-TST-002 example case']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const found = findingsFor(result, 'REQ-BLD-139');
      assert.deepEqual(found.map((f) => f.featureId).sort(), ['F-UND-001', 'F-UNT-001'], JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(
        found.find((f) => f.featureId === 'F-UND-001'),
        'F-UND-001',
        'REQ-TST-099',
        result.findings,
      );
      assertNamesFeatureRequirementAndFix(
        found.find((f) => f.featureId === 'F-UNT-001'),
        'F-UNT-001',
        'REQ-TST-002',
        result.findings,
      );
    },
  );
});

test('REQ-BLD-139: an [example] requirement named by no test in the feature listed files fails naming the feature, requirement, tag and fix, and one proved only by a property test passes', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'When a named case runs, the tool shall work. [example]'],
        ['REQ-TST-002', 'When a named case runs, the tool shall work. [example]'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-EXM-001', 'passing', ['REQ-TST-001'], ['tools/ex/test/listed.test.ts']),
        proofFeat('F-EXM-002', 'passing', ['REQ-TST-002'], ['tools/ex/test/property.test.ts']),
      ]),
      'tools/ex/test/listed.test.ts': testSource(['unrelated example case']),
      'tools/ex/test/unlisted.test.ts': testSource(['REQ-TST-001 example case']),
      'tools/ex/test/property.test.ts': testSource(['REQ-TST-002 property: holds over generated inputs']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-EXM-002'),
        [],
        'a property test also proves an [example] requirement',
      );
      const found = findingsFor(result, 'REQ-BLD-139');
      assert.equal(found.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(found[0], 'F-EXM-001', 'REQ-TST-001', result.findings);
      assert.match(found[0].message, /\[example\]/, 'names the tag');
    },
  );
});

test('REQ-BLD-138 REQ-BLD-139: superseded requirements and every requirement of a failing feature are not checked, while a checked requirement in the same repository still fails', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'Superseded by REQ-TST-002. The old requirement.'],
        ['REQ-TST-002', 'The tool shall hold for every generated input. [property]'],
        ['REQ-TST-003', 'The tool shall work.'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-SUP-001', 'passing', ['REQ-TST-001', 'REQ-TST-002'], ['tools/ex/test/sup.test.ts']),
        { ...proofFeat('F-OFF-001', 'failing', ['REQ-TST-002', 'REQ-TST-003', 'REQ-TST-098'], []), note: 'Tracked in #1.' },
        proofFeat('F-CHK-001', 'passing', ['REQ-TST-003'], ['tools/ex/test/chk.test.ts']),
      ]),
      'tools/ex/test/sup.test.ts': testSource(['REQ-TST-002 property: holds over generated inputs']),
      'tools/ex/test/chk.test.ts': testSource(['REQ-TST-003 example case']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-SUP-001' || f.featureId === 'F-OFF-001' || /REQ-TST-001\b/.test(f.message)),
        [],
        'a superseded requirement and a failing feature owe no proof',
      );
      assert.equal(result.skippedFailingFeatures, 1);
      const found = findingsFor(result, 'REQ-BLD-139');
      assert.equal(found.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(found[0], 'F-CHK-001', 'REQ-TST-003', result.findings);
    },
  );
});

test('REQ-BLD-139: a proof tag inside an inline code span is a mention, not a tag, and each finding names the absent tag or the missing definition', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'If a row is tagged `[property]`, then the check shall say so. [example]'],
        ['REQ-TST-002', 'The check shall name `[example]` and `[property]` in its messages.'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-SPN-001', 'passing', ['REQ-TST-001'], ['tools/ex/test/span.test.ts']),
        proofFeat('F-SPN-002', 'passing', ['REQ-TST-002'], ['tools/ex/test/span.test.ts']),
        proofFeat('F-SPN-003', 'passing', ['REQ-TST-097'], ['tools/ex/test/span.test.ts']),
      ]),
      'tools/ex/test/span.test.ts': testSource(['REQ-TST-001 example case', 'REQ-TST-002 example case', 'REQ-TST-097 example case']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-SPN-001'),
        [],
        'a [property] mention in a code span does not make an [example] row a [property] one',
      );
      const found = findingsFor(result, 'REQ-BLD-139');
      assert.deepEqual(found.map((f) => f.featureId).sort(), ['F-SPN-002', 'F-SPN-003'], JSON.stringify(result.findings));
      const untagged = found.find((f) => f.featureId === 'F-SPN-002');
      assertNamesFeatureRequirementAndFix(untagged, 'F-SPN-002', 'REQ-TST-002', result.findings);
      assert.match(untagged.message, /no proof tag/, 'names the absence of a proof tag');
      const undefinedReq = found.find((f) => f.featureId === 'F-SPN-003');
      assertNamesFeatureRequirementAndFix(undefinedReq, 'F-SPN-003', 'REQ-TST-097', result.findings);
      assert.match(undefinedReq.message, /no requirement table/, 'names the missing definition');
    },
  );
});

// REQ-BLD-200 inputs as features:check reads them: the REQ-BLD-137 leads with an environment tail, the property
// tail, and tails that only look like an environment marker.
const ENVIRONMENT_TAIL = 'environment: runs where the code really runs';
const NOT_ENVIRONMENT_TAILS = [
  PROPERTY_TAIL,
  'environment without a colon',
  'checks the environment: later in the name',
  'environments: plural is not the marker',
  'environmental: a longer word is not the marker',
  'example case, environment: mentioned later',
];
const ENVIRONMENT_RFC = rfcMarkdown('0001', [
  ['REQ-TST-001', 'The job shall run where it runs. [example] [environment]'],
  ['REQ-TST-002', 'The job shall run where it runs. [example] [environment]'],
  ['REQ-TST-003', 'The job shall run where it runs. [example] [environment]'],
]);

test('REQ-BLD-200 REQ-BLD-201: features:check counts a generated name as an environment test of each leading ID exactly when its text after the IDs and any spaces, commas or colons begins environment:', async () => {
  const files: Record<string, string> = { ...RFC_FILES, 'rfcs/0001-sample.md': ENVIRONMENT_RFC };
  const features: Record<string, unknown>[] = [];
  const expected: { featureId: string; ids: readonly string[] }[] = [];
  let k = 0;
  for (const ids of PROOF_ID_SETS) {
    const joiners = ids.length === 1 ? [' '] : PROOF_ID_JOINERS;
    for (const joiner of joiners) {
      for (const after of PROOF_AFTER_IDS) {
        const lead = ids.join(joiner) + after;
        for (const tail of [ENVIRONMENT_TAIL, ...NOT_ENVIRONMENT_TAILS]) {
          k++;
          const featureId = `F-ENV-${String(k).padStart(3, '0')}`;
          const file = `tools/ex/test/env-${k}.test.ts`;
          files[file] = testSource([lead + tail]);
          features.push(proofFeat(featureId, 'passing', [...ids], [file]));
          if (tail !== ENVIRONMENT_TAIL) expected.push({ featureId, ids });
        }
      }
    }
  }
  files['docs/features.json'] = featuresJson(features);
  assert.ok(expected.length > 0 && expected.length < features.length);

  await withTempRepo(files, async (root) => {
    const result = await checkFeatures(root, OK_RUNNER);
    const found = findingsFor(result, 'REQ-BLD-201');
    assert.deepEqual(
      [...new Set(found.map((f) => f.featureId))].sort(),
      expected.map((e) => e.featureId).sort(),
      'every name without the environment: marker fails its feature; every environment: name proves all of its leading IDs',
    );
    for (const { featureId, ids } of expected) {
      for (const id of ids) {
        assert.ok(
          found.some((f) => f.featureId === featureId && f.message.includes(id)),
          `expected a REQ-BLD-201 finding naming ${featureId} and ${id}`,
        );
      }
    }
    assert.deepEqual(findingsFor(result, 'REQ-BLD-139'), [], 'an environment test also proves the [example] tag beside [environment]');
  });
});

test('REQ-BLD-201: a passing feature whose [environment] requirement has only example or property tests in its listed files, or an environment test only in a file it does not list, fails naming the feature, requirement, tag and fix', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': ENVIRONMENT_RFC,
      'docs/features.json': featuresJson([
        proofFeat('F-ENV-101', 'passing', ['REQ-TST-001'], ['tools/ex/test/listed-a.test.ts']),
        proofFeat('F-ENV-102', 'passing', ['REQ-TST-002'], ['tools/ex/test/listed-b.test.ts']),
      ]),
      'tools/ex/test/listed-a.test.ts': testSource(['REQ-TST-001 example case', 'REQ-TST-001 property: holds over generated inputs']),
      'tools/ex/test/listed-b.test.ts': testSource(['REQ-TST-002 example case']),
      'tools/ex/test/unlisted.test.ts': testSource(['REQ-TST-002 environment: runs under launchd']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const found = findingsFor(result, 'REQ-BLD-201');
      assert.deepEqual(found.map((f) => f.featureId).sort(), ['F-ENV-101', 'F-ENV-102'], JSON.stringify(result.findings));
      for (const [featureId, reqId] of [
        ['F-ENV-101', 'REQ-TST-001'],
        ['F-ENV-102', 'REQ-TST-002'],
      ] as const) {
        const finding = found.find((f) => f.featureId === featureId);
        assertNamesFeatureRequirementAndFix(finding, featureId, reqId, result.findings);
        assert.match(finding.message, /\[environment\]/, 'names the tag');
        assert.match(finding.message, /environment:/, 'names the fix: a test named <ID> environment: ...');
      }

      const cli = runCli(['--root', root]);
      assert.equal(cli.status, 1, cli.stdout + cli.stderr);
      assert.match(cli.stderr, /REQ-BLD-201 F-ENV-101/);
      assert.match(cli.stderr, /REQ-TST-001/);
      assert.match(cli.stderr, /Action:/);
    },
  );
});

test('REQ-BLD-201: an [environment] requirement passes once a listed file holds an environment test, and a row tagged [property] and [environment] needs a test of each kind', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'The job shall run where it runs. [example] [environment]'],
        ['REQ-TST-002', 'The job shall hold for every generated input where it runs. [property] [environment]'],
        ['REQ-TST-003', 'The job shall hold for every generated input where it runs. [property] [environment]'],
        ['REQ-TST-004', 'The job shall hold for every generated input where it runs. [environment] [property]'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-ENV-110', 'passing', ['REQ-TST-001'], ['tools/ex/test/example.test.ts', 'tools/ex/test/env-1.test.ts']),
        proofFeat('F-ENV-111', 'passing', ['REQ-TST-002'], ['tools/ex/test/env-2.test.ts']),
        proofFeat('F-ENV-112', 'passing', ['REQ-TST-003'], ['tools/ex/test/prop-3.test.ts']),
        proofFeat('F-ENV-113', 'passing', ['REQ-TST-004'], ['tools/ex/test/both-4.test.ts']),
      ]),
      'tools/ex/test/example.test.ts': testSource(['REQ-TST-001 example case']),
      'tools/ex/test/env-1.test.ts': testSource(['REQ-TST-001 environment: runs under launchd']),
      'tools/ex/test/env-2.test.ts': testSource(['REQ-TST-002 environment: runs as the real binary']),
      'tools/ex/test/prop-3.test.ts': testSource(['REQ-TST-003 property: holds over generated inputs']),
      'tools/ex/test/both-4.test.ts': testSource(['REQ-TST-004 property: holds over generated inputs', 'REQ-TST-004 environment: runs in a git hook']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-ENV-110' || f.featureId === 'F-ENV-113'),
        [],
        'an environment test in a listed file proves [environment], and a row with both tags passes with one test of each kind',
      );
      const property = findingsFor(result, 'REQ-BLD-138');
      assert.equal(property.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(property[0], 'F-ENV-111', 'REQ-TST-002', result.findings);
      const environment = findingsFor(result, 'REQ-BLD-201');
      assert.equal(environment.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(environment[0], 'F-ENV-112', 'REQ-TST-003', result.findings);
      assert.match(environment[0].message, /\[environment\]/, 'names the tag');
    },
  );
});

test('REQ-BLD-201 REQ-BLD-139: an [environment] mention in a code span is not a tag, superseded rows and failing features owe no environment test, and a row tagged [environment] alone fails naming the missing [example] or [property] tag', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'If a row is tagged `[environment]`, then the check shall say so. [example]'],
        ['REQ-TST-002', 'Superseded by REQ-TST-003. The old job ran where it runs. [example] [environment]'],
        ['REQ-TST-003', 'The job shall run. [example]'],
        ['REQ-TST-004', 'The job shall run where it runs. [example] [environment]'],
        ['REQ-TST-005', 'The job shall run under launchd. [environment]'],
      ]),
      'docs/features.json': featuresJson([
        proofFeat('F-ENV-120', 'passing', ['REQ-TST-001'], ['tools/ex/test/span.test.ts']),
        proofFeat('F-ENV-121', 'passing', ['REQ-TST-002', 'REQ-TST-003'], ['tools/ex/test/sup.test.ts']),
        { ...proofFeat('F-ENV-122', 'failing', ['REQ-TST-004'], []), note: 'Tracked in #1.' },
        proofFeat('F-ENV-123', 'passing', ['REQ-TST-005'], ['tools/ex/test/alone.test.ts']),
      ]),
      'tools/ex/test/span.test.ts': testSource(['REQ-TST-001 example case']),
      'tools/ex/test/sup.test.ts': testSource(['REQ-TST-003 example case']),
      'tools/ex/test/alone.test.ts': testSource(['REQ-TST-005 environment: runs under launchd']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      assert.deepEqual(
        result.findings.filter((f) => f.featureId !== 'F-ENV-123'),
        [],
        'a code-span mention, a superseded row and a failing feature owe no environment test',
      );
      assert.deepEqual(findingsFor(result, 'REQ-BLD-201'), [], 'the environment test proves the [environment] tag');
      const untagged = findingsFor(result, 'REQ-BLD-139');
      assert.equal(untagged.length, 1, JSON.stringify(result.findings));
      assertNamesFeatureRequirementAndFix(untagged[0], 'F-ENV-123', 'REQ-TST-005', result.findings);
      assert.match(untagged[0].message, /\[environment\]/, 'names the [environment] tag the row carries');
      assert.match(untagged[0].message, /\[example\] or \[property\]/, 'names the tag missing beside it');
    },
  );
});

const DECISIONS_WITH_D2FFD_001 = [
  '# viewsesh decision log',
  '',
  '| ID | Decision | Date | By | Source | rationale | superseded_by |',
  '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
  '| D2ffd-001 | Retire shadow CSV ledgers and allow superseded and retired feature statuses. | 2026-12-27 | commander | session 2ffd | Single canonical sources prevent ledger drift across checks. |  |',
  '',
].join('\n');

test('REQ-GOV-053: checkFeatures accepts valid superseded and retired features without running their listed test files', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/decisions.md': DECISIONS_WITH_D2FFD_001,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'Superseded by REQ-TST-002. Legacy requirement.'],
        ['REQ-TST-002', 'Active replacement requirement. [example]'],
        ['REQ-TST-003', 'Superseded by REQ-TST-002. Retired requirement.'],
      ]),
      'docs/features.json': featuresJson([
        { id: 'F-ACT-001', requirements: ['REQ-TST-002'], status: 'passing', tests: ['tools/ex/test/active.test.ts'] },
        { id: 'F-SUP-010', requirements: ['REQ-TST-001'], status: 'superseded', tests: ['tools/ex/test/nonexistent-old.test.ts'], supersededBy: ['F-ACT-001'] },
        {
          id: 'F-RET-010',
          requirements: ['REQ-TST-003'],
          status: 'retired',
          tests: ['tools/ex/test/nonexistent-retired.test.ts'],
          retiredReason: 'Retired per D2ffd-001 after removing legacy shadow CSV workflow.',
        },
      ]),
      'tools/ex/test/active.test.ts': testSource(['REQ-TST-002 active test']),
    },
    async (root) => {
      const ran: string[] = [];
      const result = await checkFeatures(root, {
        runTestFile: async (absPath): Promise<TestRunResult> => {
          ran.push(absPath);
          return { code: 0, output: 'ok', durationMs: 1 };
        },
      });
      assert.deepEqual(result.findings, [], `expected zero findings for valid superseded/retired features, got: ${JSON.stringify(result.findings)}`);
      assert.equal(result.passingFeatures, 1);
      assert.deepEqual(result.executedTests, ['tools/ex/test/active.test.ts']);
      assert.equal(ran.length, 1);
    },
  );
});

test('REQ-GOV-053: checkFeatures rejects cyclic supersededBy, missing or unadopted retiredReason, and supersededBy on passing features', async () => {
  await withTempRepo(
    {
      ...RFC_FILES,
      'docs/decisions.md': DECISIONS_WITH_D2FFD_001,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [
        ['REQ-TST-001', 'Superseded by REQ-TST-002. Legacy requirement.'],
        ['REQ-TST-002', 'Active replacement requirement. [example]'],
      ]),
      'docs/features.json': featuresJson([
        { id: 'F-CYC-001', requirements: ['REQ-TST-001'], status: 'superseded', tests: [], supersededBy: ['F-CYC-002'] },
        { id: 'F-CYC-002', requirements: ['REQ-TST-001'], status: 'superseded', tests: [], supersededBy: ['F-CYC-001'] },
        { id: 'F-RET-BAD-1', requirements: ['REQ-TST-001'], status: 'retired', tests: [], retiredReason: 'TBD' },
        { id: 'F-RET-BAD-2', requirements: ['REQ-TST-001'], status: 'retired', tests: [], retiredReason: 'Retired per unadopted D9999-999 ruling.' },
        { id: 'F-PAS-BAD', requirements: ['REQ-TST-002'], status: 'passing', tests: ['tools/ex/test/active.test.ts'], supersededBy: ['F-CYC-001'] },
      ]),
      'tools/ex/test/active.test.ts': testSource(['REQ-TST-002 active test']),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const gov053 = findingsFor(result, 'REQ-GOV-053');
      assert.ok(gov053.length >= 4, `expected REQ-GOV-053 findings for all invalid entries, got: ${JSON.stringify(result.findings)}`);
      assert.ok(
        gov053.some((f) => (f.featureId === 'F-CYC-001' || f.featureId === 'F-CYC-002') && /cycle|supersededBy/i.test(f.message)),
        `expected cyclic supersededBy finding, got: ${JSON.stringify(gov053)}`,
      );
      assert.ok(
        gov053.some((f) => f.featureId === 'F-RET-BAD-1' && /retiredReason/i.test(f.message)),
        `expected placeholder retiredReason finding, got: ${JSON.stringify(gov053)}`,
      );
      assert.ok(
        gov053.some((f) => f.featureId === 'F-RET-BAD-2' && /retiredReason|D9999-999/i.test(f.message)),
        `expected unadopted decision finding, got: ${JSON.stringify(gov053)}`,
      );
      assert.ok(
        gov053.some((f) => f.featureId === 'F-PAS-BAD' && /supersededBy/i.test(f.message)),
        `expected supersededBy-on-passing finding, got: ${JSON.stringify(gov053)}`,
      );
    },
  );
});

test('REQ-GOV-053: checkFeatures rejects failing Accepted-RFC features missing #<n> in note while allowing Proposed-only failing features without #<n>', async () => {
  const proposedRfc = [
    '# RFC-0002: Proposed Sample',
    '',
    '- Status: Proposed',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) |',
    '|----|--------------------|',
    '| REQ-PRO-001 | Proposed requirement. [example] |',
    '',
  ].join('\n');

  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [['REQ-TST-001', 'Accepted requirement. [example]']]),
      'rfcs/0002-proposed.md': proposedRfc,
      'docs/features.json': featuresJson([
        { id: 'F-FAIL-ACC-NO-ISSUE', requirements: ['REQ-TST-001'], status: 'failing', tests: [], note: 'Work in progress without tracking issue.' },
        { id: 'F-FAIL-ACC-OK', requirements: ['REQ-TST-001'], status: 'failing', tests: [], note: 'Tracked in #424.' },
        { id: 'F-FAIL-PRO-OK', requirements: ['REQ-PRO-001'], status: 'failing', tests: [], note: 'Proposed RFC work without tracking issue yet.' },
      ]),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const gov053 = findingsFor(result, 'REQ-GOV-053');
      assert.ok(
        gov053.some((f) => f.featureId === 'F-FAIL-ACC-NO-ISSUE' && /#|issue|note/i.test(f.message)),
        `expected REQ-GOV-053 finding for failing Accepted feature missing #<n> in note, got: ${JSON.stringify(result.findings)}`,
      );
      assert.deepEqual(
        result.findings.filter((f) => f.featureId === 'F-FAIL-ACC-OK' || f.featureId === 'F-FAIL-PRO-OK'),
        [],
        'failing Accepted feature with #<n> and Proposed-only failing feature without #<n> must pass',
      );
    },
  );
});

function findDisallowedCodePointInline(text: string): string | undefined {
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    const disallowed =
      (cp >= 0x0000 && cp <= 0x001f) ||
      (cp >= 0x007f && cp <= 0x009f) ||
      cp === 0x061c ||
      (cp >= 0x200b && cp <= 0x200f) ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2060 && cp <= 0x2069) ||
      cp === 0xfeff;
    if (disallowed) return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    i += cp > 0xffff ? 2 : 1;
  }
  return undefined;
}

test('REQ-GOV-053: checkFeatures surfaces parseRfcs frontmatterErrors and parsedDecisions diagnostics as blocking sanitized findings with Action remediation', async () => {
  // 1. Accepted RFC with malformed YAML frontmatter (missing required accepted_date and accepted_by)
  // must NOT silently downgrade to Proposed and skip the failing-feature #<n> check.
  const brokenAcceptedYamlRfc = [
    '---',
    'rfc: "0001"',
    'status: Accepted',
    'created: "2026-12-27"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    'description: "Accepted RFC intentionally missing acceptance pair to trigger frontmatterErrors."',
    'authors:',
    '  - "tester"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0001: Broken Accepted Sample',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) |',
    '|----|--------------------|',
    '| REQ-TST-001 | Accepted requirement whose RFC has malformed YAML frontmatter. [example] |',
    '',
  ].join('\n');

  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': brokenAcceptedYamlRfc,
      'docs/features.json': featuresJson([
        { id: 'F-FAIL-BROKEN-RFC', requirements: ['REQ-TST-001'], status: 'failing', tests: [], note: 'No issue reference on broken Accepted RFC.' },
      ]),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const fmFindings = result.findings.filter((f) => f.req === 'REQ-GOV-053' && f.path === 'rfcs/0001-sample.md');
      assert.ok(
        fmFindings.length > 0,
        `expected blocking REQ-GOV-053 finding for rfcs/0001-sample.md frontmatterErrors, got ${JSON.stringify(result.findings)}`,
      );
      for (const f of fmFindings) {
        assert.match(f.message, /frontmatter|accepted_date|accepted_by|malformed|invalid/i);
        assert.match(f.message, /Action:/);
        assert.equal(f.message.includes(root), false, 'frontmatter finding must not leak absolute host root path');
        assert.equal(findDisallowedCodePointInline(f.message), undefined, 'frontmatter finding must contain zero REQ-HRN-108 disallowed code points');
      }

      const cli = runCli(['--root', root]);
      assert.equal(cli.status, 1, `CLI must exit 1 on malformed RFC frontmatter; stdout=${cli.stdout} stderr=${cli.stderr}`);
      assert.equal(cli.stdout, '');
      assert.match(cli.stderr, /rfcs\/0001-sample\.md/);
      assert.match(cli.stderr, /Action:/);
      assert.equal(cli.stderr.includes(root), false, 'CLI stderr must not leak absolute host root path');
      for (const line of cli.stderr.split('\n')) {
        assert.equal(findDisallowedCodePointInline(line), undefined, `CLI stderr leaked disallowed code point: ${JSON.stringify(line)}`);
      }
    },
  );

  // 2. Malformed docs/decisions.md (parsedDecisions.diagnostics, including hostile column-0 ID and missing post-D8efc-001 rationale)
  const brokenDecisionsMd = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
    '| D8efc-001 | Add rationale and all-or-nothing superseded_by columns. | 2026-12-25 | commander | session 8efc | Recording concise rationale keeps active status unambiguous. |  |',
    '| BAD-\u202e\u200b\x1b-alice@example.invalid-/Users/fixture-user/secret | Broken post-cutoff decision row. | 2026-12-27 | commander | session 1062 |  |  |',
    '',
  ].join('\n');

  await withTempRepo(
    {
      ...RFC_FILES,
      'rfcs/0001-sample.md': rfcMarkdown('0001', [['REQ-TST-001', 'Accepted requirement. [example]']]),
      'docs/decisions.md': brokenDecisionsMd,
      'docs/features.json': featuresJson([{ id: 'F-FAIL-DEC-ERR', requirements: ['REQ-TST-001'], status: 'failing', tests: [], note: 'Tracked in #424.' }]),
    },
    async (root) => {
      const result = await checkFeatures(root, OK_RUNNER);
      const decFindings = result.findings.filter((f) => f.req === 'REQ-GOV-053' && f.path === 'docs/decisions.md');
      assert.ok(
        decFindings.length > 0,
        `expected blocking REQ-GOV-053 finding for docs/decisions.md parsedDecisions.diagnostics, got ${JSON.stringify(result.findings)}`,
      );
      for (const f of decFindings) {
        assert.match(f.message, /decision|rationale|invalid|line/i);
        assert.match(f.message, /Action:/);
        assert.equal(f.message.includes(root), false, 'decisions finding must not leak absolute host root path');
        assert.equal(f.message.includes('BAD-'), false, 'decisions finding must not echo raw column-0 prefix');
        assert.equal(f.message.includes('alice@example.invalid'), false, 'decisions finding must not echo synthetic email');
        assert.equal(f.message.includes('/Users/fixture-user/secret'), false, 'decisions finding must not echo host path');
        assert.equal(findDisallowedCodePointInline(f.message), undefined, 'decisions finding must contain zero REQ-HRN-108 disallowed code points');
      }

      const cli = runCli(['--root', root]);
      assert.equal(cli.status, 1, `CLI must exit 1 on malformed docs/decisions.md; stdout=${cli.stdout} stderr=${cli.stderr}`);
      assert.equal(cli.stdout, '');
      assert.match(cli.stderr, /docs\/decisions\.md/);
      assert.match(cli.stderr, /Action:/);
      assert.equal(cli.stderr.includes(root), false, 'CLI stderr must not leak absolute host root path');
      assert.equal(cli.stderr.includes('BAD-'), false, 'CLI stderr must not echo raw column-0 prefix');
      assert.equal(cli.stderr.includes('alice@example.invalid'), false, 'CLI stderr must not echo synthetic email');
      assert.equal(cli.stderr.includes('/Users/fixture-user/secret'), false, 'CLI stderr must not echo host path');
      for (const line of cli.stderr.split('\n')) {
        assert.equal(findDisallowedCodePointInline(line), undefined, `CLI stderr leaked disallowed code point: ${JSON.stringify(line)}`);
      }
    },
  );
});
