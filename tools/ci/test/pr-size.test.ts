// Unit tests for `npm run ci:pr-size` (tools/ci/src/pr-size.ts):
// RFC-0015 REQ-PRC-007 and REQ-PRC-008 (D40ff-008, D40ff-011).

import assert from 'node:assert/strict';
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { cleanEnv, commitAll, commitFiles, fixtureRepo, git, head, newBranch, REPO_ROOT, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-size.ts');

const RISK_TIERS = {
  schemaVersion: 1,
  thresholds: { general: 1500, tier3: 800 },
  precedence: ['tier3', 'tier2', 'tier1'],
  defaultTier: 'tier2',
  tiers: {
    tier3: {
      description: 'High-impact paths',
      categories: {
        'leak-guards-and-hooks': ['tools/agent-hooks/**', 'fixtures/**', '.gitattributes'],
        'ci-and-rulesets': ['.github/**'],
      },
    },
    tier2: { description: 'Remaining code and docs', paths: ['tools/**', 'docs/**'] },
    tier1: { description: 'Low risk', paths: ['README.md'] },
  },
};

function runSize(args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env: cleanEnv(), encoding: 'utf8' });
}

function linesText(count: number, prefix = 'line'): string {
  return `${Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`).join('\n')}\n`;
}

function setupSizeRepo(t: TestContext): { dir: string; base: string; tiersFile: string } {
  const dir = fixtureRepo(t, {
    '.gitattributes': '.agents/** linguist-generated=true\ngenerated/** linguist-generated\ngenerated/kept.ts -linguist-generated\n',
    'README.md': 'base\n',
  });
  const base = head(dir);
  newBranch(dir, 'feature/size-test');
  const tiersFile = path.join(tempDir(t, 'viewsesh-tiers-'), 'risk-tiers.json');
  fs.writeFileSync(tiersFile, `${JSON.stringify(RISK_TIERS, null, 2)}\n`, 'utf8');
  return { dir, base, tiersFile };
}

test('REQ-PRC-007 diffs at exact soft boundaries (1500 general, 800 tier3) exit 0 quietly', (t) => {
  const { dir, base, tiersFile } = setupSizeRepo(t);
  commitFiles(
    dir,
    {
      'tools/agent-hooks/src/guard.ts': linesText(800, 't3'),
      'tools/ci/src/other.ts': linesText(700, 't2'),
    },
    'feat: exact boundary',
  );
  const r = runSize(['--root', dir, `--range=${base}..${head(dir)}`, '--risk-tiers', tiersFile, '--json']);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const data = JSON.parse(r.stdout) as {
    status: string;
    generalLines: number;
    tier3Lines: number;
    generalExceeded: boolean;
    tier3Exceeded: boolean;
  };
  assert.equal(data.status, 'ok');
  assert.equal(data.generalLines, 1500);
  assert.equal(data.tier3Lines, 800);
  assert.equal(data.generalExceeded, false);
  assert.equal(data.tier3Exceeded, false);
});

test('REQ-PRC-007 excludes package-lock.json, fixtures/synthetic/**, linguist-generated files, and counts binaries as 0', (t) => {
  const { dir, base, tiersFile } = setupSizeRepo(t);
  commitFiles(
    dir,
    {
      'package-lock.json': linesText(2000, 'lock'),
      'fixtures/synthetic/sample.jsonl': linesText(2000, 'fix'),
      '.agents/rules/design-principles.md': linesText(1600, 'gen'),
      'generated/auto.ts': linesText(1600, 'gen2'),
      'generated/kept.ts': linesText(25, 'kept'),
      'tools/ci/src/small.ts': linesText(15, 'code'),
    },
    'feat: exclusions',
  );
  fs.writeFileSync(path.join(dir, 'icon.bin'), Buffer.from([0x00, 0x01, 0x02, 0xff, 0x00, 0xfe]));
  commitAll(dir, 'feat: binary file');

  const r = runSize(['--root', dir, '--range', `${base}..${head(dir)}`, '--risk-tiers', tiersFile, '--json']);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const data = JSON.parse(r.stdout) as { generalLines: number; tier3Lines: number; excludedFiles: string[] };
  assert.equal(data.generalLines, 40);
  assert.equal(data.tier3Lines, 0);
  assert.ok(data.excludedFiles.includes('package-lock.json'));
  assert.ok(data.excludedFiles.includes('fixtures/synthetic/sample.jsonl'));
  assert.ok(data.excludedFiles.includes('.agents/rules/design-principles.md'));
  assert.ok(data.excludedFiles.includes('generated/auto.ts'));
  assert.ok(!data.excludedFiles.includes('generated/kept.ts'));

  const customAttr = path.join(tempDir(t, 'viewsesh-attr-'), '.gitattributes');
  fs.writeFileSync(customAttr, 'tools/ci/src/small.ts linguist-generated=true\n', 'utf8');
  const r2 = runSize(['--root', dir, '--range', `${base}..${head(dir)}`, '--risk-tiers', tiersFile, '--gitattributes', customAttr, '--json']);
  assert.equal(r2.status, 0, `${r2.stdout}\n${r2.stderr}`);
  const data2 = JSON.parse(r2.stdout) as { excludedFiles: string[] };
  assert.ok(data2.excludedFiles.includes('tools/ci/src/small.ts'));
});

test('REQ-PRC-007 handles git diff --numstat -z renames and classifies target path by risk tier', (t) => {
  const { dir, tiersFile } = setupSizeRepo(t);
  commitFiles(dir, { 'docs/old.md': linesText(20, 'orig') }, 'feat: seed file');
  const rangeBase = head(dir);
  fs.mkdirSync(path.join(dir, 'tools', 'agent-hooks'), { recursive: true });
  git(dir, ['mv', 'docs/old.md', 'tools/agent-hooks/moved.md']);
  fs.appendFileSync(path.join(dir, 'tools', 'agent-hooks', 'moved.md'), linesText(5, 'added'));
  commitAll(dir, 'feat: rename into tier3');

  const r = runSize(['--root', dir, '--range', `${rangeBase}..${head(dir)}`, '--risk-tiers', tiersFile, '--json']);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const data = JSON.parse(r.stdout) as { generalLines: number; tier3Lines: number; tier3Files: string[] };
  assert.equal(data.generalLines, 5);
  assert.equal(data.tier3Lines, 5);
  assert.deepEqual(data.tier3Files, ['tools/agent-hooks/moved.md']);
});

test('REQ-PRC-007 REQ-PRC-008 exceeding general threshold exits 0 with NON-BLOCKING advisory and actions', (t) => {
  const { dir, base, tiersFile } = setupSizeRepo(t);
  commitFiles(dir, { 'tools/ci/src/big.ts': linesText(1501, 'g') }, 'feat: large general diff');

  const r = runSize(['--root', dir, '--range', `${base}..${head(dir)}`, '--risk-tiers', tiersFile]);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /NON-BLOCKING/);
  assert.match(r.stdout, /1,?501/);
  assert.match(r.stdout, /1,?500/);
  assert.match(r.stdout, /single-concern justification/i);
  assert.match(r.stdout, /split/i);
});

test('REQ-PRC-007 REQ-PRC-008 exceeding Tier-3 threshold exits 0 with NON-BLOCKING advisory naming Tier 3', (t) => {
  const { dir, base, tiersFile } = setupSizeRepo(t);
  commitFiles(dir, { '.github/workflows/new.yml': linesText(801, 't3') }, 'feat: large tier3 diff');

  const r = runSize(['--root', dir, '--range', `${base}..${head(dir)}`, '--risk-tiers', tiersFile]);
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /NON-BLOCKING/);
  assert.match(r.stdout, /801/);
  assert.match(r.stdout, /800/);
  assert.match(r.stdout, /tier\s*3/i);
  assert.match(r.stdout, /single-concern justification/i);
});

test('REQ-PRC-007 CLI supports --help (exit 0) and rejects missing or flag-like --range (exit 2)', () => {
  const help = runSize(['--help']);
  assert.equal(help.status, 0, `${help.stdout}\n${help.stderr}`);
  assert.match(help.stdout, /Usage:/);

  const missing = runSize([]);
  assert.equal(missing.status, 2, `${missing.stdout}\n${missing.stderr}`);

  const flagRange = runSize(['--range', '--evil']);
  assert.equal(flagRange.status, 2, `${flagRange.stdout}\n${flagRange.stderr}`);
});
