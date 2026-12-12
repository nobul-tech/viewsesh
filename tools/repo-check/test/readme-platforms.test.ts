// Tests for tools/repo-check README supported-platforms check (RFC-0008 REQ-BLD-067).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { checkReadmePlatforms, runCli } from '../src/readme-platforms.ts';
import { REPO_ROOT, assertChecked, assertFinding, fixtureRepo } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const REQ = 'REQ-BLD-067';
const README_PATH = 'README.md';
const RFC_PATH = 'rfcs/0008-repository-build-release.md';
const CI_PATH = '.github/workflows/ci.yml';
const PLATFORMS_PATH = '.github/workflows/platforms.yml';
const ALL_PATHS = [README_PATH, RFC_PATH, CI_PATH, PLATFORMS_PATH];

const SAMPLE_RFC = `# RFC-0008

## Design

### Supported platforms

| OS | Versions | Architectures | CI runner | Smoke-tested by |
|----|----------|---------------|-----------|-----------------|
| macOS | 27 Golden Gate, the current release | arm64 | \`xcode-27\` (macOS 27.0.1) | CI |
| Windows | 11, the two newest feature updates (25H2 and 26H2; D7141-101) | x64 | none: Windows Server only | manual |
| Windows | 11, as above | arm64 | \`windows-11-arm\` (25H2) | CI |
| Ubuntu | 26.04 LTS | x64 | \`ubuntu-26.04\` | CI |
| Ubuntu | 26.04 LTS | arm64 | \`ubuntu-26.04-arm\` | CI |
`;

const DEFAULT_README_ROWS = [
  '| macOS | 27, the current release | arm64 | CI-tested | `xcode-27` runner |',
  '| Windows | 11, the two newest feature updates (25H2 and 26H2) | x64 | untested | manual planned |',
  '| Windows | 11, as above | arm64 | untested | CI planned |',
  '| Ubuntu | 26.04 LTS | x64 | CI-tested | `ubuntu-26.04` runner |',
  '| Ubuntu | 26.04 LTS | arm64 | untested | CI planned |',
];

const readmeDoc = (rows: readonly string[]): string =>
  `# viewsesh\n\n## Supported platforms\n\n| OS | Version | Architecture | Status | Notes |\n|---|---|---|---|---|\n${rows.join('\n')}\n`;

const expr = (name: string): string => '$' + '{{ ' + name + ' }}';

const SAMPLE_CI = `name: ci\njobs:\n  guard:\n    runs-on: ubuntu-24.04\n  test:\n    runs-on: ${expr('matrix.os')}\n    strategy:\n      matrix:\n        os: [ubuntu-24.04, ubuntu-26.04]\n`;
const SAMPLE_PLATFORMS = `name: platforms\njobs:\n  test:\n    runs-on: ${expr('matrix.os')}\n    strategy:\n      matrix:\n        os: [xcode-27, windows-2025]\n`;

const validTree = (): Tree => ({
  [README_PATH]: readmeDoc(DEFAULT_README_ROWS),
  [RFC_PATH]: SAMPLE_RFC,
  [CI_PATH]: SAMPLE_CI,
  [PLATFORMS_PATH]: SAMPLE_PLATFORMS,
});

const repo = (t: TestContext, overrides: Tree = {}): string => fixtureRepo(t, { ...validTree(), ...overrides });

function captureCli(argv: readonly string[]): { code: number; stdout: string; stderr: string } {
  let stdout = '';
  let stderr = '';
  const code = runCli(argv, {
    stdout: (s) => {
      stdout += s;
    },
    stderr: (s) => {
      stderr += s;
    },
  });
  return { code, stdout, stderr };
}

test('REQ-BLD-067 valid README platform table matching RFC-0008 and CI matrix passes and checks all four files', (t) => {
  const r = checkReadmePlatforms(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, ALL_PATHS);
});

test('REQ-BLD-067 omitting an RFC-0008 Supported platforms row from README fails with actionable remediation', (t) => {
  const r = checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(DEFAULT_README_ROWS.slice(0, -1)) }));
  assertFinding(r, REQ, README_PATH, 'Ubuntu', '26.04', 'arm64', 'add');
});

test('REQ-BLD-067 status outside the three allowed phrases fails with exact-phrase remediation', (t) => {
  const rows = [...DEFAULT_README_ROWS];
  rows[0] = '| macOS | 27, the current release | arm64 | supported | `xcode-27` runner |';
  rows[3] = '| Ubuntu | 26.04 LTS | x64 | ci-tested | `ubuntu-26.04` runner |';
  const r = checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows) }));
  assertFinding(r, REQ, README_PATH, 'supported', 'CI-tested', 'tested by a recorded manual run', 'untested');
  assertFinding(r, REQ, README_PATH, 'ci-tested', 'CI-tested');
});

test('REQ-BLD-067 marking CI-tested a row whose RFC CI runner is none fails', (t) => {
  const rows = [...DEFAULT_README_ROWS];
  rows[1] = '| Windows | 11, the two newest feature updates (25H2 and 26H2) | x64 | CI-tested | bogus |';
  assertFinding(checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows) })), REQ, README_PATH, 'Windows', 'x64', 'none');
});

test('REQ-BLD-067 marking CI-tested a row whose RFC CI runner is absent from CI workflows fails', (t) => {
  const rows = [...DEFAULT_README_ROWS];
  rows[4] = '| Ubuntu | 26.04 LTS | arm64 | CI-tested | not in CI |';
  assertFinding(checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows) })), REQ, README_PATH, 'Ubuntu', 'arm64', 'ubuntu-26.04-arm');
});

test('REQ-BLD-067 marking CI-tested an extra README row absent from RFC-0008 fails', (t) => {
  const rows = [...DEFAULT_README_ROWS, '| Debian | 13 | x64 | CI-tested | unlisted |'];
  assertFinding(checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows) })), REQ, README_PATH, 'Debian', 'x64');
});

test('REQ-BLD-067 tested by a recorded manual run row is not compared against the CI matrix', (t) => {
  const rows = [...DEFAULT_README_ROWS];
  rows[1] = '| Windows | 11, the two newest feature updates (25H2 and 26H2) | x64 | tested by a recorded manual run | release note |';
  rows[2] = '| Windows | 11, as above | arm64 | tested by a recorded manual run | release note |';
  const r = checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows) }));
  assert.deepEqual(r.findings, []);
  assertChecked(r, ALL_PATHS);
});

test('REQ-BLD-067 YAML scanner parses block matrix lists, direct runs-on values, ignores expressions, and tolerates CRLF', (t) => {
  const blockCi = `name: ci\r\njobs:\r\n  test:\r\n    runs-on: ${expr('matrix.os')}\r\n    strategy:\r\n      matrix:\r\n        os:\r\n          - ubuntu-26.04 # primary\r\n          - "ubuntu-26.04-arm"\r\n`;
  const directPlatforms = `name: platforms\r\njobs:\r\n  mac:\r\n    runs-on: 'xcode-27'\r\n  expr:\r\n    runs-on: ${expr('inputs.runner')}\r\n`;
  const rows = [...DEFAULT_README_ROWS];
  rows[4] = '| Ubuntu | 26.04 LTS | arm64 | CI-tested | block matrix |';
  const okRoot = repo(t, {
    [README_PATH]: readmeDoc(rows).replaceAll('\n', '\r\n'),
    [RFC_PATH]: SAMPLE_RFC.replaceAll('\n', '\r\n'),
    [CI_PATH]: blockCi,
    [PLATFORMS_PATH]: directPlatforms,
  });
  assert.deepEqual(checkReadmePlatforms(okRoot).findings, []);

  const exprOnlyCi = `name: ci\njobs:\n  test:\n    runs-on: ${expr('matrix.os')}\n`;
  assertFinding(checkReadmePlatforms(repo(t, { [README_PATH]: readmeDoc(rows), [CI_PATH]: exprOnlyCi })), REQ, README_PATH, 'ubuntu-26.04-arm');
});

test('REQ-BLD-067 missing required files and missing Supported platforms tables each fail with remediation', (t) => {
  const missingA = validTree();
  delete missingA[README_PATH];
  delete missingA[PLATFORMS_PATH];
  const r1 = checkReadmePlatforms(fixtureRepo(t, missingA));
  assertFinding(r1, REQ, README_PATH, 'missing');
  assertFinding(r1, REQ, PLATFORMS_PATH, 'missing');

  const missingB = validTree();
  delete missingB[RFC_PATH];
  delete missingB[CI_PATH];
  const r2 = checkReadmePlatforms(fixtureRepo(t, missingB));
  assertFinding(r2, REQ, RFC_PATH, 'missing');
  assertFinding(r2, REQ, CI_PATH, 'missing');

  const r3 = checkReadmePlatforms(repo(t, { [README_PATH]: '# viewsesh\n', [RFC_PATH]: '# RFC-0008\n' }));
  assertFinding(r3, REQ, README_PATH, 'Supported platforms');
  assertFinding(r3, REQ, RFC_PATH, 'Supported platforms');
});

test('REQ-BLD-067 CLI supports --help, --root for passing and failing repos, and rejects invalid arguments', (t) => {
  const help = captureCli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /--root/);

  const ok = captureCli(['--root', repo(t)]);
  assert.equal(ok.code, 0);
  assert.ok(ok.stdout.length > 0);

  const fail = captureCli(['--root', repo(t, { [README_PATH]: '# viewsesh\n' })]);
  assert.equal(fail.code, 1);
  assert.match(fail.stderr, /REQ-BLD-067/);

  const bogus = captureCli(['--bogus']);
  assert.equal(bogus.code, 2);
  assert.ok(bogus.stderr.length > 0);

  const missingArg = captureCli(['--root']);
  assert.equal(missingArg.code, 2);
  assert.ok(missingArg.stderr.length > 0);
});

test('REQ-BLD-067 live repository README.md matches RFC-0008 Supported platforms and CI runner matrices', () => {
  const r = checkReadmePlatforms(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, ALL_PATHS);
});
