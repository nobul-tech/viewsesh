import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkFeatures, type TestRunResult } from '../src/features-check.ts';

const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'features-check.ts');
const PASS_TEST = "import assert from 'node:assert/strict';\nimport test from 'node:test';\ntest('real pass', () => { assert.equal(1, 1); });\n";
const FAIL_TEST = "import assert from 'node:assert/strict';\nimport test from 'node:test';\ntest('real fail', () => { assert.equal(1, 2); });\n";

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

function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [CLI_PATH, ...args], { encoding: 'utf8', env });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('REQ-BLD-049: passing feature with existing passing test succeeds', async () => {
  await withTempRepo(
    {
      'docs/features.json': featuresJson([feat('F-EX-001', 'passing', ['tools/ex/test/ok.test.ts'])]),
      'tools/ex/test/ok.test.ts': '// dummy test\n',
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
  await withTempRepo({ 'docs/features.json': featuresJson([feat('F-EX-002', 'passing', ['tools/ex/test/missing.test.ts'])]) }, async (root) => {
    let ran = 0;
    const result = await checkFeatures(root, {
      runTestFile: async () => {
        ran++;
        return { code: 0, output: '', durationMs: 0 };
      },
    });
    assert.equal(ran, 0);
    assert.equal(result.findings.length, 1);
    const finding = result.findings[0]!;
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
      'docs/features.json': featuresJson([feat('F-EX-003', 'passing', ['tools/ex/test/bad.test.ts'])]),
      'tools/ex/test/bad.test.ts': '// failing test\n',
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
  await withTempRepo({ 'docs/features.json': featuresJson([feat('F-EX-004', 'passing', [])]) }, async (root) => {
    const result = await checkFeatures(root);
    assert.equal(result.findings.length, 1);
    const finding = result.findings[0]!;
    assert.equal(finding.featureId, 'F-EX-004');
    assert.match(finding.message, /F-EX-004/);
    assert.match(finding.message, /Action:/);
  });
});

test('REQ-BLD-049: passing feature with path-traversal or absolute test path fails naming path and remediation', async () => {
  await withTempRepo(
    { 'docs/features.json': featuresJson([feat('F-EX-005', 'passing', ['../escape.test.ts', '/abs/path.test.ts', 'C:\\win\\abs.test.ts'])]) },
    async (root) => {
      let ran = 0;
      const result = await checkFeatures(root, {
        runTestFile: async () => {
          ran++;
          return { code: 0, output: '', durationMs: 0 };
        },
      });
      assert.equal(ran, 0);
      assert.equal(result.findings.length, 3);
      for (const finding of result.findings) {
        assert.equal(finding.featureId, 'F-EX-005');
        assert.match(finding.message, /Action:/);
      }
      assert.deepEqual(
        result.findings.map((f) => f.path),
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
      'docs/features.json': featuresJson([
        feat('F-SHR-001', 'passing', ['tools/ex/test/shared.test.ts']),
        feat('F-SHR-002', 'passing', ['tools/ex/test/shared.test.ts']),
      ]),
      'tools/ex/test/shared.test.ts': '// shared failing test\n',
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
    { 'docs/features.json': featuresJson([feat('F-REAL-PASS', 'passing', ['tools/ex/test/real-pass.test.ts'])]), 'tools/ex/test/real-pass.test.ts': PASS_TEST },
    async (root) => {
      const result = await checkFeatures(root);
      assert.equal(result.findings.length, 0);
      assert.deepEqual(result.executedTests, ['tools/ex/test/real-pass.test.ts']);
    },
  );
  await withTempRepo(
    { 'docs/features.json': featuresJson([feat('F-REAL-FAIL', 'passing', ['tools/ex/test/real-fail.test.ts'])]), 'tools/ex/test/real-fail.test.ts': FAIL_TEST },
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
    { 'docs/features.json': featuresJson([feat('F-CLI-001', 'passing', ['tools/ex/test/cli-ok.test.ts'])]), 'tools/ex/test/cli-ok.test.ts': PASS_TEST },
    (root) => {
      const clean = runCli(['--root', root]);
      assert.equal(clean.status, 0);
      assert.match(clean.stdout, /ok/i);
    },
  );

  await withTempRepo({ 'docs/features.json': featuresJson([feat('F-CLI-002', 'passing', ['tools/ex/test/nope.test.ts'])]) }, (root) => {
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
