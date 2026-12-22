// Unit tests for tools/repo-check governance checks:
// - RFC-0015 REQ-PRC-006: agents/risk-tiers.json schema and required Tier-3 categories.
// - RFC-0008 REQ-BLD-070: .github/CODEOWNERS covers every Tier-3 path with an owner.
// - RFC-0015 REQ-PRC-005: .github/PULL_REQUEST_TEMPLATE.md headings, prompts and thresholds.

import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { checkCodeowners, checkGovernanceFiles, checkPrTemplate, checkRiskTiers, checkTrackedOwners, runCli } from '../src/codeowners.ts';
import type { CliIo } from '../src/codeowners.ts';
import { REPO_ROOT, assertChecked, assertFinding, fixtureRepo, json } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const RISK_TIERS = 'agents/risk-tiers.json';
const CODEOWNERS = '.github/CODEOWNERS';
const PR_TEMPLATE = '.github/PULL_REQUEST_TEMPLATE.md';

const REQ_CODEOWNERS = 'REQ-BLD-070';
const REQ_TEMPLATE = 'REQ-PRC-005';
const REQ_TIERS = 'REQ-PRC-006';

function validRiskTiersObject(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    thresholds: { general: 1500, tier3: 800 },
    precedence: ['tier3', 'tier2', 'tier1'],
    defaultTier: 'tier2',
    tiers: {
      tier3: {
        description: 'High-impact security, custody, parsing and CI paths',
        categories: {
          'provenance-and-hashing': ['packages/core/src/provenance/**'],
          'store-custody-and-export': ['packages/core/src/store/**', 'packages/core/src/export/**'],
          dedup: ['packages/core/src/dedup/**'],
          'ingest-and-parsers': ['packages/core/src/ingest/**', 'packages/core/src/adapters/**'],
          'electron-security': ['apps/desktop/src/main/**', 'apps/desktop/src/preload/**'],
          'leak-guards-and-hooks': ['tools/agent-hooks/**', 'fixtures/**', '.guard-allow', '.gitignore', '.gitattributes'],
          'credential-deny-and-harness-hooks': ['.claude/settings.json', '.cursor/cli.json', '.cursor/hooks.json', '.cursorignore', '.agents/hooks.json'],
          'ci-and-rulesets': ['.github/**'],
        },
      },
      tier2: { description: 'Remaining product code, tools and docs', paths: ['packages/**', 'apps/**', 'tools/**'] },
      tier1: { description: 'Typos and automated dependency updates', paths: [] },
    },
  };
}

const ALL_TIER3_GLOBS: readonly string[] = Object.values(
  (validRiskTiersObject().tiers as { tier3: { categories: Record<string, string[]> } }).tier3.categories,
).flat();

const VALID_CODEOWNERS = ['# Maintainers', '* @nobul-tech/maintainers', ...ALL_TIER3_GLOBS.map((g) => `${g} @nobul-tech/maintainers`), ''].join('\n');

const VALID_PR_TEMPLATE = [
  '## Summary',
  'Depends on: <!-- none or #N (state) -->',
  'Agent-Session: <!-- full session ID -->',
  '## Requirements',
  '## Tests',
  '## Test changes',
  '## Review after',
  '## Evidence',
  '## Doc review',
  '## Compliance review',
  '## AI assistance',
  'Soft thresholds: 1,500 general and 800 Tier-3 lines.',
  '',
].join('\n');

function validTree(): Tree {
  return { [RISK_TIERS]: json(validRiskTiersObject()), [CODEOWNERS]: VALID_CODEOWNERS, [PR_TEMPLATE]: VALID_PR_TEMPLATE };
}

function repo(t: TestContext, overrides: Tree = {}): string {
  return fixtureRepo(t, { ...validTree(), ...overrides });
}

function captureIo(): { io: CliIo; out: () => string; err: () => string } {
  const stdout: string[] = [];
  const stderr: string[] = [];
  return { io: { stdout: (s) => void stdout.push(s), stderr: (s) => void stderr.push(s) }, out: () => stdout.join(''), err: () => stderr.join('') };
}

// REQ-PRC-006: agents/risk-tiers.json schema validation.

test('REQ-PRC-006 valid agents/risk-tiers.json passes and reports checked path', (t) => {
  const r = checkRiskTiers(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RISK_TIERS]);
});

test('REQ-PRC-006 missing or malformed agents/risk-tiers.json fails with actionable remediation', (t) => {
  const missing = fixtureRepo(t, { [CODEOWNERS]: VALID_CODEOWNERS });
  assertFinding(checkRiskTiers(missing), REQ_TIERS, RISK_TIERS, 'missing', RISK_TIERS, CODEOWNERS);
  const malformed = repo(t, { [RISK_TIERS]: '{ invalid json\n' });
  assertFinding(checkRiskTiers(malformed), REQ_TIERS, RISK_TIERS, 'malformed', RISK_TIERS, CODEOWNERS);
});

test('REQ-PRC-006 wrong schemaVersion, thresholds, precedence or defaultTier fails naming each defect', (t) => {
  const bad = validRiskTiersObject();
  bad.schemaVersion = 2;
  bad.thresholds = { general: 400, tier3: 200 };
  bad.precedence = ['tier1', 'tier2', 'tier3'];
  bad.defaultTier = 'tier1';
  const r = checkRiskTiers(repo(t, { [RISK_TIERS]: json(bad) }));
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'schemaVersion', CODEOWNERS);
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'thresholds.general', CODEOWNERS);
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'thresholds.tier3', CODEOWNERS);
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'precedence', CODEOWNERS);
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'defaultTier', CODEOWNERS);
});

test('REQ-PRC-006 missing required Tier-3 category, empty glob list or invalid tier2/tier1 fails', (t) => {
  const bad = validRiskTiersObject();
  const tiers = bad.tiers as Record<string, Record<string, unknown>>;
  const categories = tiers.tier3.categories as Record<string, unknown>;
  delete categories.dedup;
  categories['ci-and-rulesets'] = [];
  tiers.tier2 = 'not-an-object' as unknown as Record<string, unknown>;
  tiers.tier1 = { paths: [42] };
  const r = checkRiskTiers(repo(t, { [RISK_TIERS]: json(bad) }));
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'dedup', 'repair');
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'ci-and-rulesets', 'repair');
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'tier2', 'repair');
  assertFinding(r, REQ_TIERS, RISK_TIERS, 'tier1', 'repair');
});

// REQ-BLD-070: .github/CODEOWNERS parity with Tier-3 paths.

test('REQ-BLD-070 CODEOWNERS covering every Tier-3 path passes and checks both files', (t) => {
  const r = checkCodeowners(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RISK_TIERS, CODEOWNERS]);
});

test('REQ-BLD-070 normalizes leading slash, dir/ recursive equivalence and accepts email owners', (t) => {
  const lines = ALL_TIER3_GLOBS.map((g, i) => {
    const pat = g.endsWith('/**') && i % 2 === 0 ? `/${g.slice(0, -2)}` : `/${g}`;
    const owner = i % 3 === 0 ? 'info@nobul.tech' : '@nobul-jose';
    return `${pat} ${owner}`;
  });
  const root = repo(t, { [CODEOWNERS]: lines.join('\r\n') + '\r\n' });
  assert.deepEqual(checkCodeowners(root).findings, []);
});

test('REQ-BLD-070 non-recursive dir/* and catch-all * do not satisfy recursive dir/** or exact Tier-3 paths', (t) => {
  const lines = ALL_TIER3_GLOBS.filter((g) => g !== '.gitignore').map((g) =>
    g === 'packages/core/src/store/**' ? 'packages/core/src/store/* @nobul-jose' : `${g} @nobul-jose`,
  );
  const root = repo(t, { [CODEOWNERS]: ['* @nobul-jose', ...lines, ''].join('\n') });
  const r = checkCodeowners(root);
  assertFinding(r, REQ_CODEOWNERS, CODEOWNERS, 'packages/core/src/store/**');
  assertFinding(r, REQ_CODEOWNERS, CODEOWNERS, '.gitignore');
});

test('REQ-BLD-070 missing CODEOWNERS or unowned path fails with actionable remediation', (t) => {
  const missing = fixtureRepo(t, { [RISK_TIERS]: json(validRiskTiersObject()) });
  assertFinding(checkCodeowners(missing), REQ_CODEOWNERS, CODEOWNERS, 'missing', CODEOWNERS);
  const unownedLines = ALL_TIER3_GLOBS.map((g) => (g === 'packages/core/src/dedup/**' ? `${g} # @nobody` : `${g} @nobul-jose`));
  const r = checkCodeowners(repo(t, { [CODEOWNERS]: unownedLines.join('\n') + '\n' }));
  assertFinding(r, REQ_CODEOWNERS, CODEOWNERS, 'packages/core/src/dedup/**');
});

// REQ-PRC-005: .github/PULL_REQUEST_TEMPLATE.md checks.

test('REQ-PRC-005 valid PR template with comma or plain thresholds passes and checks template', (t) => {
  const r = checkPrTemplate(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [PR_TEMPLATE]);
  const plain = VALID_PR_TEMPLATE.replace('1,500', '1500').replace(/\n/g, '\r\n');
  assert.deepEqual(checkPrTemplate(repo(t, { [PR_TEMPLATE]: plain })).findings, []);
});

test('REQ-PRC-005 missing required heading or field prompt fails naming each defect', (t) => {
  const broken = [
    '## Summary',
    '<!-- Depends on: none -->',
    '## Test changes',
    '## Review after',
    '## Evidence',
    '## Doc review',
    'Soft thresholds: 1,500 general and 800 Tier-3 lines.',
    '',
  ].join('\n');
  const r = checkPrTemplate(repo(t, { [PR_TEMPLATE]: broken }));
  assertFinding(r, REQ_TEMPLATE, PR_TEMPLATE, 'Compliance review', PR_TEMPLATE);
  assertFinding(r, REQ_TEMPLATE, PR_TEMPLATE, 'Depends on:', PR_TEMPLATE);
  assertFinding(r, REQ_TEMPLATE, PR_TEMPLATE, 'Agent-Session:', PR_TEMPLATE);
});

test('REQ-PRC-005 diverging threshold, legacy 400/200 limit or missing template fails with remediation', (t) => {
  const legacy = VALID_PR_TEMPLATE.replace('1,500 general and 800 Tier-3 lines', '400 general and 200 Tier-3 lines');
  const legacyRes = checkPrTemplate(repo(t, { [PR_TEMPLATE]: legacy }));
  assertFinding(legacyRes, REQ_TEMPLATE, PR_TEMPLATE, '1500', PR_TEMPLATE);
  assertFinding(legacyRes, REQ_TEMPLATE, PR_TEMPLATE, '800', PR_TEMPLATE);
  assertFinding(legacyRes, REQ_TEMPLATE, PR_TEMPLATE, '400', PR_TEMPLATE);
  const customTiers = validRiskTiersObject();
  customTiers.thresholds = { general: 2000, tier3: 900 };
  const divergeRes = checkPrTemplate(repo(t, { [RISK_TIERS]: json(customTiers) }));
  assertFinding(divergeRes, REQ_TEMPLATE, PR_TEMPLATE, '2000', PR_TEMPLATE);
  assertFinding(divergeRes, REQ_TEMPLATE, PR_TEMPLATE, '900', PR_TEMPLATE);
  const missing = fixtureRepo(t, { [RISK_TIERS]: json(validRiskTiersObject()) });
  assertFinding(checkPrTemplate(missing), REQ_TEMPLATE, PR_TEMPLATE, 'missing', PR_TEMPLATE);
});

test('REQ-PRC-005 live .github/PULL_REQUEST_TEMPLATE.md satisfies headings, prompts and thresholds', () => {
  const r = checkPrTemplate(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [PR_TEMPLATE]);
});

// Combined checkGovernanceFiles and runCli.

test('REQ-BLD-070 REQ-PRC-005 REQ-PRC-006 checkGovernanceFiles and runCli aggregate checks and handle flags', (t) => {
  const okRoot = repo(t);
  const okRes = checkGovernanceFiles(okRoot);
  assert.deepEqual(okRes.findings, []);
  assertChecked(okRes, [RISK_TIERS, CODEOWNERS, PR_TEMPLATE]);

  const helpCap = captureIo();
  assert.equal(runCli(['--help'], helpCap.io), 0);
  assert.ok(helpCap.out().includes('--root'));

  const okCap = captureIo();
  assert.equal(runCli(['--root', okRoot], okCap.io), 0);

  const badRoot = fixtureRepo(t, {});
  const badCap = captureIo();
  assert.equal(runCli(['--root', badRoot], badCap.io), 1);
  assert.ok(badCap.err().includes(REQ_TIERS));
  assert.ok(badCap.err().includes(REQ_CODEOWNERS));
  assert.ok(badCap.err().includes(REQ_TEMPLATE));

  assert.equal(runCli(['--unknown'], captureIo().io), 2);
  assert.equal(runCli(['--root'], captureIo().io), 2);
});

// Live repository governance checks (REQ-PRC-006, REQ-BLD-070).

test('REQ-PRC-006 live agents/risk-tiers.json satisfies schema and thresholds', () => {
  const r = checkRiskTiers(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RISK_TIERS]);
});

test('REQ-BLD-070 live .github/CODEOWNERS covers every Tier-3 path in agents/risk-tiers.json', () => {
  const r = checkCodeowners(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RISK_TIERS, CODEOWNERS]);
});

test('REQ-BLD-069 checkGovernanceFiles fails when a tracked path has no owner in CODEOWNERS and passes when covered', (t) => {
  const withoutCatchAll = ALL_TIER3_GLOBS.map((g) => `${g} @nobul-jose`).join('\n') + '\n';
  const unowned = repo(t, { [CODEOWNERS]: withoutCatchAll, 'README.md': '# viewsesh\n' });
  assertFinding(checkGovernanceFiles(unowned), 'REQ-BLD-069', CODEOWNERS, 'README.md');
  const owned = repo(t, { 'README.md': '# viewsesh\n' });
  assert.deepEqual(checkGovernanceFiles(owned).findings, []);
  assert.deepEqual(
    checkGovernanceFiles(REPO_ROOT).findings.filter((f) => f.req === 'REQ-BLD-069'),
    [],
  );
});

test('REQ-BLD-069 REQ-BLD-070 checkTrackedOwners ignores inherited GIT_* env vars inside git hooks or nested repos', (t) => {
  const withoutCatchAll = ALL_TIER3_GLOBS.map((g) => `${g} @nobul-jose`).join('\n') + '\n';
  const target = repo(t, { [CODEOWNERS]: withoutCatchAll, 'README.md': '# viewsesh\n' });
  const outer = fixtureRepo(t, { 'OTHER.md': '# outer\n' });
  const saved = {
    GIT_DIR: process.env.GIT_DIR,
    GIT_WORK_TREE: process.env.GIT_WORK_TREE,
    GIT_INDEX_FILE: process.env.GIT_INDEX_FILE,
  };
  process.env.GIT_DIR = path.join(outer, '.git');
  process.env.GIT_WORK_TREE = outer;
  process.env.GIT_INDEX_FILE = path.join(outer, '.git', 'index');
  try {
    const r = checkTrackedOwners(target);
    assertFinding(r, 'REQ-BLD-069', CODEOWNERS, 'README.md');
    assert.ok(
      r.findings.every((f) => !f.message.includes('OTHER.md')),
      `inherited GIT_* leaked outer repo paths: ${JSON.stringify(r.findings)}`,
    );
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
