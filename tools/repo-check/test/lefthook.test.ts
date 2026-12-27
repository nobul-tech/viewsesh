// Tests for tools/repo-check/src/lefthook.ts (REQ-HRN-017, REQ-SEC-154;
// docs/engineering/tool-evaluations/lefthook.md; D7141-063).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { checkLefthook } from '../src/lefthook.ts';
import { REPO_ROOT, assertChecked, assertFinding, assertNoFinding, fixtureRepo, json } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const REQ_HRN_017 = 'REQ-HRN-017';
const REQ_SEC_154 = 'REQ-SEC-154';
const LEFTHOOK_YML = 'lefthook.yml';
const PKG = 'package.json';

function validLefthookYml(): string {
  return [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    '',
    'commit-msg:',
    '  jobs:',
    '    - name: attest',
    '      run: npm run attest -- commit-msg "{1}"',
    '',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
}

function validPkg(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: '@viewsesh/repo',
    private: true,
    devDependencies: { lefthook: '2.2.1' },
    allowScripts: { 'lefthook@2.2.1': true },
    ...overrides,
  };
}

function tree(overrides: Partial<Tree> = {}): Tree {
  const base: Tree = { [LEFTHOOK_YML]: validLefthookYml(), [PKG]: json(validPkg()) };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) base[key] = value;
  }
  return base;
}

function check(t: TestContext, files: Tree = tree()) {
  return checkLefthook(fixtureRepo(t, files));
}

function cleanCliEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GIT_') && key !== 'LEFTHOOK' && key !== 'LEFTHOOK_CONFIG') env[key] = value;
  }
  return env;
}

test('REQ-HRN-017 valid generated lefthook.yml and root package.json pass checkLefthook and are checked', (t) => {
  const r = check(t);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [LEFTHOOK_YML, PKG]);
});

test('REQ-HRN-017 missing or malformed lefthook.yml fails checkLefthook naming the file', (t) => {
  const missing: Tree = { [PKG]: json(validPkg()) };
  assertFinding(check(t, missing), REQ_HRN_017, LEFTHOOK_YML, LEFTHOOK_YML);

  const malformed = tree({ [LEFTHOOK_YML]: 'pre-commit:\n  jobs: a: b: c\n' });
  assertFinding(check(t, malformed), REQ_HRN_017, LEFTHOOK_YML, 'YAML');
});

test('REQ-HRN-017 lefthook.yml missing pre-commit guard or pre-push check fails checkLefthook', (t) => {
  const noGuard = [
    'pre-commit:',
    '  jobs:',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: noGuard })), REQ_HRN_017, LEFTHOOK_YML, 'guard -- --staged');

  const noPrePush = [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    '',
  ].join('\n');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: noPrePush })), REQ_HRN_017, LEFTHOOK_YML, 'npm run check');
});

test('REQ-HRN-017 lefthook.yml with stage_fixed, quoted staged_files, or npx fails checkLefthook', (t) => {
  const withStageFixed = validLefthookYml().replace('      run: npm run guard -- --staged', '      run: npm run guard -- --staged\n      stage_fixed: true');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: withStageFixed })), REQ_HRN_017, LEFTHOOK_YML, 'stage_fixed');

  const withDoubleQuoted = `${validLefthookYml()}    - name: extra\n      run: node tools/check.ts "{staged_files}"\n`;
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: withDoubleQuoted })), REQ_HRN_017, LEFTHOOK_YML, '{staged_files}');

  const withSingleQuoted = `${validLefthookYml()}    - name: extra\n      run: node tools/check.ts '{staged_files}'\n`;
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: withSingleQuoted })), REQ_HRN_017, LEFTHOOK_YML, '{staged_files}');

  const withNpx = `${validLefthookYml()}    - name: extra\n      run: npx biome check .\n`;
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: withNpx })), REQ_HRN_017, LEFTHOOK_YML, 'npx');
});

test('REQ-HRN-017 root package.json missing exact lefthook pin or allowScripts entry fails checkLefthook', (t) => {
  const rangePin = tree({ [PKG]: json(validPkg({ devDependencies: { lefthook: '^2.2.1' } })) });
  assertFinding(check(t, rangePin), REQ_HRN_017, PKG, 'lefthook');

  const noAllowScripts = tree({ [PKG]: json(validPkg({ allowScripts: {} })) });
  assertFinding(check(t, noAllowScripts), REQ_HRN_017, PKG, 'allowScripts', 'lefthook@2.2.1');
});

test('REQ-SEC-154 lefthook.yml omitting pre-commit secret-scan fails checkLefthook', (t) => {
  const noSecretScan = [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
  const r = check(t, tree({ [LEFTHOOK_YML]: noSecretScan }));
  assertFinding(r, REQ_SEC_154, LEFTHOOK_YML, 'secret-scan');
  assertNoFinding(r, REQ_HRN_017);
});

test('REQ-SEC-154 repository lefthook.yml passes checkLefthook and validates with the installed lefthook CLI', () => {
  const r = checkLefthook(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [LEFTHOOK_YML, PKG]);

  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, PKG), 'utf8')) as { devDependencies?: Record<string, string> };
  const expectedVersion = pkg.devDependencies?.lefthook;
  assert.equal(typeof expectedVersion, 'string', 'root package.json devDependencies.lefthook must be set');

  const bin = path.join(REPO_ROOT, 'node_modules', 'lefthook', 'bin', 'index.js');
  const env = cleanCliEnv();
  const ver = spawnSync(process.execPath, [bin, 'version'], { cwd: REPO_ROOT, env, encoding: 'utf8' });
  assert.equal(ver.status, 0, `lefthook version failed: ${ver.stderr ?? ver.stdout}`);
  assert.equal(ver.stdout.trim(), expectedVersion);

  const val = spawnSync(process.execPath, [bin, 'validate'], { cwd: REPO_ROOT, env, encoding: 'utf8' });
  assert.equal(val.status, 0, `lefthook validate failed: ${val.stderr ?? val.stdout}`);
  assert.ok(val.stdout.includes('All good'), `expected lefthook validate to report All good; got ${val.stdout}`);
});

test('REQ-HRN-106 checkLefthook requires commit-msg job running npm run attest -- commit-msg "{1}" in lefthook.yml', (t) => {
  const noCommitMsg = [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
  const rMissing = check(t, tree({ [LEFTHOOK_YML]: noCommitMsg }));
  assertFinding(rMissing, 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'npm run attest -- commit-msg "{1}"');

  const wrongCommitMsg = [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    'commit-msg:',
    '  jobs:',
    '    - name: attest',
    '      run: npm run attest -- commit-msg {1}',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
  const rWrong = check(t, tree({ [LEFTHOOK_YML]: wrongCommitMsg }));
  assertFinding(rWrong, 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'add');
});

test('REQ-HRN-109 checkLefthook enforces both name: attest and run: npm run attest -- commit-msg "{1}" on the commit-msg job', (t) => {
  assertNoFinding(check(t), 'REQ-HRN-109');

  const noCommitMsg = [
    'pre-commit:',
    '  jobs:',
    '    - name: corpus-guard',
    '      run: npm run guard -- --staged',
    '    - name: secret-scan',
    '      run: npm run secret-scan',
    'pre-push:',
    '  jobs:',
    '    - name: check',
    '      run: npm run check',
    '',
  ].join('\n');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: noCommitMsg })), 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'attest', 'npm run attest -- commit-msg "{1}"');

  const wrongRun = validLefthookYml().replace('run: npm run attest -- commit-msg "{1}"', 'run: npm run attest -- commit-msg {1}');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: wrongRun })), 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'npm run attest -- commit-msg "{1}"');

  const wrongName = validLefthookYml().replace('name: attest', 'name: custom-attest');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: wrongName })), 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'attest');

  const missingName = validLefthookYml().replace('    - name: attest\n      run:', '    - run:');
  assertFinding(check(t, tree({ [LEFTHOOK_YML]: missingName })), 'REQ-HRN-109', LEFTHOOK_YML, 'commit-msg', 'attest');
});
