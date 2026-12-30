// RFC-0040 v1.11 tool-evaluations immutable archive and audit:refs wiring tests
// (REQ-GOV-087, REQ-GOV-088, REQ-GOV-089, REQ-GOV-094, REQ-GOV-070, REQ-GOV-080;
// TC-0040-02, EX-0040-03; REQ-BLD-236, REQ-GOV-029, D1062-006, D1062-008, D40ff-008, P17, P25).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parseDocument } from 'yaml';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from '../../governance/test/prop-seed.ts';
import { runDocRefs } from '../src/doc-refs.ts';
import { fixtureRepo, git, json, REPO_ROOT, type Tree, writeTree } from './fixture-repo.ts';

const SEED_GOV_087 = 40_087;
const SEED_GOV_088 = 40_088;
const SEED_GOV_094 = 40_094;
const POSITIVE_SNAPSHOT_COUNT = 100;
const NEGATIVE_NESTED_COUNT = 20;

const GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
  '',
].join('\n');

function previewStderr(text: string): string {
  return text.length > 600 ? `${text.slice(0, 600)}\n... (${text.length} chars total)` : text;
}

function assertActionableBlock(text: string, label: string): void {
  assert.match(text, /Found:\s+/, `${label}: expected Found: line; got:\n${previewStderr(text)}`);
  assert.match(text, /Fix:\s+/, `${label}: expected Fix: line; got:\n${previewStderr(text)}`);
  assert.match(text, /Retest:\s+/, `${label}: expected Retest: line; got:\n${previewStderr(text)}`);
}

function createCrossOsLink(targetFile: string, targetDir: string, linkPath: string): void {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  if (process.platform === 'win32') {
    try {
      fs.symlinkSync(targetFile, linkPath);
    } catch {
      fs.symlinkSync(targetDir, linkPath, 'junction');
    }
  } else {
    fs.symlinkSync(targetFile, linkPath);
  }
}

function createDirLink(targetDir: string, linkPath: string): void {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  fs.symlinkSync(targetDir, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
}

function makeDesignPrinciples(): string {
  const lines = [
    '# viewsesh design principles',
    '',
    'Standalone constitution for every change.',
    '',
    'v1.0 (2026-12-28) establishes standalone governance principles (`D1062-002`).',
    '',
    '## Principles',
    '',
  ];
  for (let n = 1; n <= 25; n += 1) {
    lines.push(`- **P${n} Principle ${n}.** Concise standalone repository rule number ${n}.`);
  }
  lines.push('');
  return lines.join('\n');
}

function makeDecisionsMd(): string {
  return [
    '# viewsesh decision log',
    '',
    'v1.1 (2026-12-28) records consolidated governance policies.',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
    '| D7141-050 | Legacy principle citation parity rule. | 2026-12-08 | commander | founding prompt | | D2ffd-002 |',
    '| D8efc-001 | Require rationale and all-or-nothing superseded_by on subsequent rows. | 2026-12-26 | commander | governance review | Captures decision intent inline so future maintainers understand each ruling. | |',
    '| D2ffd-001 | Unify governance entities via inline links and compiled indexes for #424. | 2026-12-27 | commander | session log | Eliminates manual ledger drift by compiling derived views from canonical sources. | |',
    '| D2ffd-002 | Keep design principles standalone without parenthetical decision citation lists (P20). | 2026-12-27 | commander | session log | Preserves always-loaded rule budget while keeping rationale in the decision log. | |',
    '| D1062-001 | Adopt P25 upward-only permanent immutable citations across repository governance. | 2026-12-28 | commander | commander ruling | Prevents churn in historical decision prose while keeping active specifications fresh. | |',
    '| D1062-002 | Accept RFC-0000, RFC-0001, and RFC-0005 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes implementation of the unified governance lifecycle specifications. | |',
    '| D1062-008 | Classify flat tool-evaluations snapshots as immutable archives with active index exclusions. | 2026-12-29 | commander | commander ruling | Preserves point-in-time evaluation snapshots while enforcing active links and guides. | |',
    '',
  ].join('\n');
}

function makeRfc(spec: {
  rfc: string;
  title: string;
  status: 'Accepted' | 'Rejected' | 'Superseded';
  acceptedDate?: string;
  acceptedBy?: string;
  supersedes?: string[];
  supersededBy?: string[];
  reqRows: string[];
}): string {
  const fm = ['---', `rfc: "${spec.rfc}"`, `status: ${spec.status}`];
  if (spec.acceptedDate !== undefined) fm.push(`accepted_date: "${spec.acceptedDate}"`);
  if (spec.acceptedBy !== undefined) fm.push(`accepted_by: ${spec.acceptedBy}`);
  fm.push(
    'created: "2026-12-27"',
    'version: "1.0"',
    'target: v0.0',
    `description: "${spec.title} specification for deterministic governance testing."`,
    'authors:',
    '  - "fixture author"',
    'requires: []',
    `supersedes: [${(spec.supersedes ?? []).map((r) => `"${r}"`).join(', ')}]`,
    `superseded_by: [${(spec.supersededBy ?? []).map((r) => `"${r}"`).join(', ')}]`,
    '---',
  );
  return [
    ...fm,
    '',
    `# RFC-${spec.rfc}: ${spec.title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-28) initial fixture specification.',
    '',
    '## Summary',
    '',
    `Summary prose for RFC-${spec.rfc}.`,
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...spec.reqRows,
    '',
  ].join('\n');
}

function makeMinimalGovernanceTree(overrides: Tree = {}): Tree {
  const base: Tree = {
    'package.json': json({
      name: '@viewsesh/fixture',
      version: '0.0.0',
      private: true,
      type: 'module',
      workspaces: ['packages/*', 'tools/*'],
    }),
    '.gitattributes': GENERATED_GITATTRIBUTES,
    'README.md': '# Fixture repo\n\nSee [guide](docs/guide.md) and [RFC-0001](rfcs/0001-governance.md#summary).\n',
    'AGENTS.md': '# Agent guide\n\nFollow P1 and P25 when updating `REQ-GOV-050`.\n',
    'docs/design-principles.md': makeDesignPrinciples(),
    'docs/decisions.md': makeDecisionsMd(),
    'docs/features.json': json({
      features: [
        {
          id: 'F-GOV-001',
          title: 'Core RFC process',
          requirements: ['REQ-GOV-001'],
          status: 'passing',
          tests: ['tools/sample/test/sample.test.ts'],
        },
        {
          id: 'F-GOV-003',
          title: 'Unified governance lifecycle',
          requirements: ['REQ-GOV-050'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #424.',
        },
        {
          id: 'F-HRN-001',
          title: 'Harness foundation',
          requirements: ['REQ-HRN-001'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #201.',
        },
        {
          id: 'F-HRN-028',
          title: 'Legacy superseded feature',
          requirements: ['REQ-HRN-028'],
          status: 'superseded',
          tests: [],
          supersededBy: ['F-HRN-001'],
          note: 'Historical entry citing REQ-HRN-028 and D7141-050.',
        },
        {
          id: 'F-OLD-001',
          title: 'Retired legacy feature',
          requirements: ['REQ-OLD-001'],
          status: 'retired',
          tests: [],
          retiredReason: 'Retired under D1062-001 after RFC-0034 supersession.',
        },
      ],
    }),
    'docs/guide.md': '# Governance guide\n\nActive identifiers: D1062-001, D1062-008, P17, P25, REQ-GOV-050, F-GOV-003, RFC-0001.\n',
    'docs/engineering/357-baseline.md': '# 357 baseline\n\nImmutable prose snapshot linking [replacements](357-replacements.csv).\n',
    'docs/engineering/rfcs/0001-governance-examples.md': '# RFC-0001 Examples\n\n## EX-0001-01\n\nWorked example section.\n',
    'docs/engineering/tool-evaluations/README.md': [
      '# Tool evaluations',
      '',
      'v1.1 (2026-12-28) records historical replacement of D7141-050 and REQ-HRN-028.',
      '',
      'Active tool evaluation index governed by `D1062-008` and `P17`.',
      '',
    ].join('\n'),
    'docs/engineering/tool-evaluations/AGENTS.md': '# Tool evaluations guide\n\nFollow `D1062-008` and `P17`.\n',
    'docs/engineering/tool-evaluations/CLAUDE.md': '# Tool evaluations Claude guide\n\nFollow `D1062-008` and `P17`.\n',
    'docs/research/README.md': '# Research index\n\nActive research index governed by `D1062-008`.\n',
    'docs/research/AGENTS.md': '# Research guide\n\nFollow `D1062-008`.\n',
    'docs/research/CLAUDE.md': '# Research Claude guide\n\nFollow `D1062-008`.\n',
    'rfcs/README.md': [
      '# RFCs',
      '',
      '| RFC | Title | Status |',
      '| --- | --- | --- |',
      '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
      '| [0001](0001-governance.md) | Unified governance lifecycle | Accepted |',
      '| [0005](0005-agent-harness.md) | Agent harness | Accepted |',
      '| [0032](0032-rejected-hook.md) | Hook decision-consistency | Rejected |',
      '| [0034](0034-superseded-spec.md) | Superseded legacy spec | Superseded |',
      '',
      '## Requirement ID ranges',
      '',
      '| Range | RFC |',
      '| --- | --- |',
      '| `REQ-GOV-001` to `049` | 0000 (process) |',
      '| `REQ-GOV-050` to `149` | 0001 (governance lifecycle) |',
      '| `REQ-HRN-001` to `049` | 0005 (shared harness) |',
      '| `REQ-HOK-400` to `449` | 0032 (Rejected) |',
      '| `REQ-OLD-001` to `049` | 0034 (Superseded) |',
      '',
    ].join('\n'),
    'rfcs/0000-rfc-process.md': makeRfc({
      rfc: '0000',
      title: 'RFC-lite process',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      reqRows: ['| REQ-GOV-001 | The repository shall define process requirements (`D7141-001`). [example] | v0.0 |'],
    }),
    'rfcs/0001-governance.md': makeRfc({
      rfc: '0001',
      title: 'Unified governance lifecycle',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      supersedes: ['0034'],
      reqRows: ['| REQ-GOV-050 | The repository shall keep design principles standalone (`D2ffd-002`). [example] | v0.0 |'],
    }),
    'rfcs/0005-agent-harness.md': makeRfc({
      rfc: '0005',
      title: 'Agent harness',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      reqRows: [
        '| REQ-HRN-001 | The harness shall enforce active rules (`D1062-001`). [example] | v0.0 |',
        '| REQ-HRN-028 | Superseded by REQ-HRN-001. | v0.0 |',
      ],
    }),
    'rfcs/0032-rejected-hook.md': makeRfc({
      rfc: '0032',
      title: 'Hook decision-consistency',
      status: 'Rejected',
      reqRows: ['| REQ-HOK-400 | Rejected hook check requirement (`D2ffd-002`). [example] | v0.0 |'],
    }),
    'rfcs/0034-superseded-spec.md': makeRfc({
      rfc: '0034',
      title: 'Superseded legacy spec',
      status: 'Superseded',
      acceptedDate: '2026-12-27',
      acceptedBy: 'D1062-002',
      supersededBy: ['0001'],
      reqRows: ['| REQ-OLD-001 | Superseded legacy requirement (`D7141-001`). [example] | v0.0 |'],
    }),
    'tools/sample/test/sample.test.ts': "// REQ-GOV-001 synthetic fixture test\nimport test from 'node:test';\ntest('REQ-GOV-001 synthetic', () => {});\n",
  };
  return { ...base, ...overrides };
}

function generateArchiveBasenames(prop: ReturnType<typeof createSeededProp>, count: number, boundaryNames: readonly string[]): string[] {
  const prefixes = ['tool', 'biome', 'gitleaks', 'actionlint', 'zizmor', 'node', 'sqlite', 'electron', 'readme-eval', 'agents-eval', 'claude-eval'];
  const names: string[] = [...boundaryNames];
  const seen = new Set(names.map((n) => n.toLowerCase()));
  let idx = 0;
  while (names.length < count) {
    idx += 1;
    const prefix = prop.pick(prefixes);
    const dated = prop.nextInt(0, 2) === 0;
    const upperStem = prop.nextInt(0, 4) === 0;
    const rawStem = dated ? `2026-12-${String(prop.nextInt(1, 28)).padStart(2, '0')}-${prefix}-${idx}` : `${prefix}-snap-${idx}`;
    const stem = upperStem ? `${rawStem[0].toUpperCase()}${rawStem.slice(1)}` : rawStem;
    const candidate = `${stem}.md`;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(candidate);
  }
  return names;
}

function generateNestedRelativePaths(prop: ReturnType<typeof createSeededProp>, count: number): string[] {
  const dirs = ['sub', 'nested', 'archive', 'v1', 'drafts', 'notes'];
  const subdirs = ['deep', 'extra', 'inner'];
  const paths: string[] = ['docs/engineering/tool-evaluations/sub/notes.md'];
  const seen = new Set(paths.map((p) => p.toLowerCase()));
  let idx = 0;
  while (paths.length < count) {
    idx += 1;
    const d1 = prop.pick(dirs);
    const twoLevels = prop.nextInt(0, 1) === 1;
    const rel = twoLevels
      ? `docs/engineering/tool-evaluations/${d1}/${prop.pick(subdirs)}/eval-${idx}.md`
      : `docs/engineering/tool-evaluations/${d1}/eval-${idx}.md`;
    const key = rel.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    paths.push(rel);
  }
  return paths;
}

test('REQ-GOV-087 property: flat tool-evaluations archive snapshots pass while active basenames, case mismatches, nested paths and symlinks fail closed', (t) => {
  assertInvalidPropSeedsFailClosed(SEED_GOV_087);
  const prop = createSeededProp(SEED_GOV_087);
  const { seedTag } = prop;

  runWithSeededReplay(prop.seed, () => {
    const staleAndNonexistentTokens = [
      'D7141-050',
      'REQ-HRN-028',
      'F-HRN-028',
      'F-OLD-001',
      'RFC-0032',
      'REQ-HOK-400',
      'RFC-0034',
      'REQ-OLD-001',
      'D9999-999',
      'REQ-FAKE-999',
      'F-FAKE-999',
      'RFC-9999',
      'P999',
    ];
    const boundaryArchiveFiles = [
      'biome.md',
      'undated-tool.md',
      'README-history.md',
      'readme-notes.md',
      'agents-comparison.md',
      'claude-cli.md',
      '2026-12-20-gitleaks.md',
      'Tool-Upper.md',
    ];
    const archiveNames = generateArchiveBasenames(prop, POSITIVE_SNAPSHOT_COUNT, boundaryArchiveFiles);
    assert.ok(archiveNames.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const archiveTree: Tree = {};
    const archivePaths: string[] = [];
    for (const name of archiveNames) {
      const rel = `docs/engineering/tool-evaluations/${name}`;
      const eol = prop.nextInt(0, 1) === 0 ? '\n' : '\r\n';
      const picks = [prop.pick(staleAndNonexistentTokens), prop.pick(staleAndNonexistentTokens), prop.pick(staleAndNonexistentTokens)];
      archiveTree[rel] = [`# Snapshot ${name}`, '', `Historical record referencing ${picks.join(', ')}.`, ''].join(eol);
      archivePaths.push(rel);
    }

    const root = fixtureRepo(t, makeMinimalGovernanceTree(archiveTree));

    // Positive: all 100 flat snapshots (including undated and README-history.md) pass both audit:refs and check:refs.
    const auditPos = runDocRefs({ root, all: true });
    assert.equal(
      auditPos.exitCode,
      0,
      `${seedTag} expected audit:refs exit 0 on ${archivePaths.length} flat archive snapshots; got ${auditPos.exitCode}:\n${previewStderr(auditPos.stderr)}`,
    );
    assert.equal(auditPos.envelope.blockingCount, 0, `${seedTag} expected 0 blocking findings`);

    const checkPos = runDocRefs({ root, files: archivePaths });
    assert.equal(
      checkPos.exitCode,
      0,
      `${seedTag} expected check:refs exit 0 on ${archivePaths.length} flat archive snapshots; got ${checkPos.exitCode}:\n${previewStderr(checkPos.stderr)}`,
    );

    // Negative control 1: exact on-disk path-case mismatches on explicit check:refs targets fail closed with exit 1 + Found/Fix/Retest.
    const caseMismatchTargets = [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/README.MD',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
      'docs/engineering/tool-evaluations/BIOME.md',
      'docs/engineering/tool-evaluations/biome.MD',
      'Docs/engineering/tool-evaluations/README.md',
      'docs/research/readme.md',
      'docs/research/README.MD',
      'docs/research/agents.md',
      'docs/research/claude.md',
    ];
    for (const badTarget of caseMismatchTargets) {
      const mismatchRes = runDocRefs({ root, files: [badTarget] });
      assert.equal(
        mismatchRes.exitCode,
        1,
        `${seedTag} case-mismatch explicit target "${badTarget}" must fail closed with exit 1; got ${mismatchRes.exitCode} (stderr=${previewStderr(mismatchRes.stderr)})`,
      );
      assert.ok(mismatchRes.envelope.blockingCount >= 1, `${seedTag} case-mismatch "${badTarget}" must record at least one blocking finding`);
      assertActionableBlock(mismatchRes.stderr, `${seedTag} REQ-GOV-087 case-mismatch ${badTarget}`);
    }

    // Genuinely missing target still fails with exit 3 (not conflated with exit 1 case mismatch).
    const missingRes = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/completely-missing-file.md'] });
    assert.equal(missingRes.exitCode, 3, `${seedTag} genuinely missing explicit target must still exit 3; got ${missingRes.exitCode}`);

    // Negative control 2: active README.md citing superseded ID outside top-of-file changelog or nonexistent ID anywhere exits 1.
    const readmePath = path.join(root, 'docs', 'engineering', 'tool-evaluations', 'README.md');
    fs.writeFileSync(
      readmePath,
      ['# Tool evaluations', '', 'v1.1 (2026-12-28) notes D7141-050 in changelog.', '', 'Active body citing superseded D7141-050.', ''].join('\n'),
      'utf8',
    );
    const readmeSupRes = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/README.md'] });
    assert.equal(readmeSupRes.exitCode, 1, `${seedTag} README.md body superseded ID must exit 1; got ${readmeSupRes.exitCode}`);
    assertActionableBlock(readmeSupRes.stderr, `${seedTag} REQ-GOV-087 README.md body superseded ID`);
    assert.ok(
      readmeSupRes.stderr.includes('Retest: npm run check:refs -- docs/engineering/tool-evaluations/README.md'),
      `${seedTag} expected exact Retest for README.md; got:\n${previewStderr(readmeSupRes.stderr)}`,
    );

    fs.writeFileSync(
      readmePath,
      ['# Tool evaluations', '', 'v1.1 (2026-12-28) cites nonexistent REQ-FAKE-999 in changelog.', '', 'Active body.', ''].join('\n'),
      'utf8',
    );
    const readmeNonexistRes = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/README.md'] });
    assert.equal(readmeNonexistRes.exitCode, 1, `${seedTag} README.md changelog nonexistent ID must exit 1; got ${readmeNonexistRes.exitCode}`);
    assertActionableBlock(readmeNonexistRes.stderr, `${seedTag} REQ-GOV-087 README.md changelog nonexistent ID`);

    // Negative control 3: active AGENTS.md / CLAUDE.md across tool-evaluations/ and research/ citing stale/nonexistent IDs exit 1.
    const activeGuides = [
      'docs/engineering/tool-evaluations/AGENTS.md',
      'docs/engineering/tool-evaluations/CLAUDE.md',
      'docs/research/README.md',
      'docs/research/AGENTS.md',
      'docs/research/CLAUDE.md',
    ];
    for (const guideRel of activeGuides) {
      writeTree(root, { [guideRel]: '# Active guide\n\nCites nonexistent REQ-FAKE-999 and superseded D7141-050.\n' });
      const guideRes = runDocRefs({ root, files: [guideRel] });
      assert.equal(guideRes.exitCode, 1, `${seedTag} ${guideRel} with nonexistent/superseded ID must exit 1; got ${guideRes.exitCode}`);
      assertActionableBlock(guideRes.stderr, `${seedTag} REQ-GOV-087 ${guideRel}`);
    }

    // Negative control 4: actual on-disk lowercase/mixed-case active basenames are excluded from isImmutableArchive across both directories.
    const lowerBasenames = [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
      'docs/research/readme.md',
      'docs/research/agents.md',
      'docs/research/claude.md',
    ];
    const lowerTree = makeMinimalGovernanceTree();
    delete lowerTree['docs/engineering/tool-evaluations/README.md'];
    delete lowerTree['docs/engineering/tool-evaluations/AGENTS.md'];
    delete lowerTree['docs/engineering/tool-evaluations/CLAUDE.md'];
    delete lowerTree['docs/research/README.md'];
    delete lowerTree['docs/research/AGENTS.md'];
    delete lowerTree['docs/research/CLAUDE.md'];
    for (const rel of lowerBasenames) {
      lowerTree[rel] = '# Lowercase active file\n\nCites nonexistent REQ-FAKE-999 and superseded D7141-050.\n';
    }
    const lowerRoot = fixtureRepo(t, lowerTree);
    const lowerAudit = runDocRefs({ root: lowerRoot, all: true });
    assert.equal(lowerAudit.exitCode, 1, `${seedTag} audit:refs must exit 1 on lowercase active basenames; got ${lowerAudit.exitCode}`);
    for (const rel of lowerBasenames) {
      assert.ok(
        lowerAudit.envelope.findings.some((f) => f.file === rel && f.severity === 'error'),
        `${seedTag} audit:refs must report blocking error for lowercase active basename ${rel}`,
      );
      const exactRes = runDocRefs({ root: lowerRoot, files: [rel] });
      assert.equal(exactRes.exitCode, 1, `${seedTag} exact-case check:refs on ${rel} must exit 1; got ${exactRes.exitCode}`);
      assertActionableBlock(exactRes.stderr, `${seedTag} REQ-GOV-087 lowercase on-disk ${rel}`);
    }

    // Negative control 5: nested tool-evaluations paths are NOT exempt (including 20 seeded nested paths).
    const nestedPaths = generateNestedRelativePaths(prop, NEGATIVE_NESTED_COUNT);
    const nestedFiles: Tree = {};
    for (const rel of nestedPaths) {
      nestedFiles[rel] = `# Nested doc\n\nCites ${prop.pick(staleAndNonexistentTokens)} and REQ-FAKE-999.\n`;
    }
    writeTree(root, nestedFiles);
    const nestedRes = runDocRefs({ root, files: nestedPaths });
    assert.equal(nestedRes.exitCode, 1, `${seedTag} nested tool-evaluations docs must exit 1; got ${nestedRes.exitCode}`);
    assertActionableBlock(nestedRes.stderr, `${seedTag} REQ-GOV-087 nested tool-evaluations paths`);
    for (const rel of nestedPaths) {
      assert.ok(
        nestedRes.envelope.findings.some((f) => f.file === rel && f.severity === 'error'),
        `${seedTag} expected blocking error for nested path ${rel}`,
      );
    }

    // Negative control 6 (REQ-GOV-080): flat tool-evaluations symlink target and intermediate symlink dir fail closed with exit 1.
    const leafSymlinkPath = path.join(root, 'docs', 'engineering', 'tool-evaluations', 'symlinked-tool.md');
    createCrossOsLink(path.join(root, 'docs', 'guide.md'), path.join(root, 'docs'), leafSymlinkPath);
    const leafSymRes = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/symlinked-tool.md'] });
    assert.equal(leafSymRes.exitCode, 1, `${seedTag} symlinked flat tool-evaluations file must exit 1; got ${leafSymRes.exitCode}`);
    assert.ok(
      leafSymRes.envelope.findings.some((f) => f.rule === 'symlink-escape' && f.severity === 'error'),
      `${seedTag} expected symlink-escape finding`,
    );
    assertActionableBlock(leafSymRes.stderr, `${seedTag} REQ-GOV-087 symlinked flat archive`);

    const symDirPath = path.join(root, 'docs', 'engineering', 'tool-evaluations', 'symdir');
    createDirLink(path.join(root, 'docs'), symDirPath);
    const dirSymRes = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/symdir/guide.md'] });
    assert.equal(dirSymRes.exitCode, 1, `${seedTag} intermediate symlink directory under tool-evaluations must exit 1; got ${dirSymRes.exitCode}`);
    assertActionableBlock(dirSymRes.stderr, `${seedTag} REQ-GOV-087 intermediate symlink dir`);
  });
});

test('REQ-GOV-088 property: flat tool-evaluations archive snapshots permit RFI citations while active basenames, case variants and nested paths fail closed', (t) => {
  assertInvalidPropSeedsFailClosed(SEED_GOV_088);
  const prop = createSeededProp(SEED_GOV_088);
  const { seedTag } = prop;

  runWithSeededReplay(prop.seed, () => {
    const makeRfiSample = (eol: string): string => {
      const hex = prop.nextInt(0x1000, 0xffff).toString(16);
      const n = prop.nextInt(1, 99);
      const kind = prop.nextInt(0, 4);
      if (kind === 0) return `Historical decision via RFI ${hex}-${n} recorded at evaluation time.`;
      if (kind === 1) return `Historical decision via RFI ${hex}-${n}-2 recorded at evaluation time.`;
      if (kind === 2) return `Historical wrapped RFI${eol}${hex}-${n} across consecutive lines.`;
      if (kind === 3) return `Historical inline \`RFI ${hex}-${n}\` reference.`;
      return `Historical numeric RFIs ${n} captured in snapshot.`;
    };

    const boundaryArchiveFiles = ['biome.md', 'undated-tool.md', 'README-history.md', 'readme-notes.md', 'agents-eval.md', 'claude-eval.md'];
    const archiveNames = generateArchiveBasenames(prop, POSITIVE_SNAPSHOT_COUNT, boundaryArchiveFiles);
    assert.ok(archiveNames.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const archiveTree: Tree = {};
    const archivePaths: string[] = [];
    for (const name of archiveNames) {
      const rel = `docs/engineering/tool-evaluations/${name}`;
      const eol = prop.nextInt(0, 1) === 0 ? '\n' : '\r\n';
      archiveTree[rel] = [`# Snapshot ${name}`, '', makeRfiSample(eol), ''].join(eol);
      archivePaths.push(rel);
    }

    const root = fixtureRepo(t, makeMinimalGovernanceTree(archiveTree));

    // Positive: 100 generated flat archive snapshots with RFI citations pass both audit:refs and check:refs.
    const auditPos = runDocRefs({ root, all: true });
    assert.equal(
      auditPos.exitCode,
      0,
      `${seedTag} expected audit:refs exit 0 on flat snapshots with RFI; got ${auditPos.exitCode}:\n${previewStderr(auditPos.stderr)}`,
    );
    assert.equal(auditPos.envelope.blockingCount, 0, `${seedTag} expected 0 blocking findings`);

    const checkPos = runDocRefs({ root, files: archivePaths });
    assert.equal(
      checkPos.exitCode,
      0,
      `${seedTag} expected check:refs exit 0 on flat snapshots with RFI; got ${checkPos.exitCode}:\n${previewStderr(checkPos.stderr)}`,
    );

    // Negative control 1: README.md citing RFI in top-of-file changelog or body exits 1.
    writeTree(root, {
      'docs/engineering/tool-evaluations/README.md': [
        '# Tool evaluations',
        '',
        'v1.2 (2026-12-28) references RFI 7141-42 in changelog.',
        '',
        'Active body mentioning `RFI 65ce-14`.',
        '',
      ].join('\n'),
    });
    const readmeRfi = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/README.md'] });
    assert.equal(readmeRfi.exitCode, 1, `${seedTag} README.md citing RFI must exit 1; got ${readmeRfi.exitCode}`);
    assert.ok(
      readmeRfi.envelope.findings.some((f) => f.rule === 'rfi-citation' && f.severity === 'error'),
      `${seedTag} expected rfi-citation finding on README.md`,
    );
    assertActionableBlock(readmeRfi.stderr, `${seedTag} REQ-GOV-088 README.md RFI`);

    // Negative control 2: active AGENTS.md, CLAUDE.md, and docs/research/ active basenames citing RFI (single-line, wrapped, backticked) exit 1.
    const activeRfiFiles: Array<[string, string]> = [
      ['docs/engineering/tool-evaluations/AGENTS.md', '# Guide\n\nCites RFI 7141-19 in prose.\n'],
      ['docs/engineering/tool-evaluations/CLAUDE.md', '# Guide\n\nCites wrapped RFI\n7141-20 across lines.\n'],
      ['docs/research/README.md', '# Research\n\nCites backticked `RFI 7141-21` in prose.\n'],
      ['docs/research/AGENTS.md', '# Research guide\n\nCites RFIs 42 in prose.\n'],
      ['docs/research/CLAUDE.md', '# Research guide\n\nCites RFI 65ce-7-1 in prose.\n'],
    ];
    for (const [rel, body] of activeRfiFiles) {
      writeTree(root, { [rel]: body });
      const res = runDocRefs({ root, files: [rel] });
      assert.equal(res.exitCode, 1, `${seedTag} ${rel} citing RFI must exit 1; got ${res.exitCode}`);
      assert.ok(
        res.envelope.findings.some((f) => f.rule === 'rfi-citation' && f.severity === 'error'),
        `${seedTag} expected rfi-citation on ${rel}`,
      );
      assertActionableBlock(res.stderr, `${seedTag} REQ-GOV-088 ${rel}`);
    }

    // Negative control 3: explicit case-mismatch targets fail closed with exit 1 + Found/Fix/Retest.
    for (const badTarget of [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/README.MD',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
      'docs/research/readme.md',
      'docs/research/README.MD',
    ]) {
      const res = runDocRefs({ root, files: [badTarget] });
      assert.equal(res.exitCode, 1, `${seedTag} case-mismatch "${badTarget}" must exit 1; got ${res.exitCode}`);
      assertActionableBlock(res.stderr, `${seedTag} REQ-GOV-088 case-mismatch ${badTarget}`);
    }

    // Negative control 4: actual on-disk lowercase active basenames citing RFI fail under audit:refs and check:refs.
    const lowerBasenames = [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
      'docs/research/readme.md',
      'docs/research/agents.md',
      'docs/research/claude.md',
    ];
    const lowerTree = makeMinimalGovernanceTree();
    delete lowerTree['docs/engineering/tool-evaluations/README.md'];
    delete lowerTree['docs/engineering/tool-evaluations/AGENTS.md'];
    delete lowerTree['docs/engineering/tool-evaluations/CLAUDE.md'];
    delete lowerTree['docs/research/README.md'];
    delete lowerTree['docs/research/AGENTS.md'];
    delete lowerTree['docs/research/CLAUDE.md'];
    for (const rel of lowerBasenames) {
      lowerTree[rel] = '# Lowercase active file\n\nCites RFI 7141-55 directly.\n';
    }
    const lowerRoot = fixtureRepo(t, lowerTree);
    const lowerAudit = runDocRefs({ root: lowerRoot, all: true });
    assert.equal(lowerAudit.exitCode, 1, `${seedTag} audit:refs must exit 1 on lowercase active files citing RFI; got ${lowerAudit.exitCode}`);
    for (const rel of lowerBasenames) {
      assert.ok(
        lowerAudit.envelope.findings.some((f) => f.file === rel && f.rule === 'rfi-citation' && f.severity === 'error'),
        `${seedTag} expected rfi-citation error for ${rel}`,
      );
    }

    // Negative control 5: nested tool-evaluations paths citing RFI exit 1 across 20 seeded nested paths.
    const nestedPaths = generateNestedRelativePaths(prop, NEGATIVE_NESTED_COUNT);
    const nestedFiles: Tree = {};
    for (const rel of nestedPaths) {
      const eol = prop.nextInt(0, 1) === 0 ? '\n' : '\r\n';
      nestedFiles[rel] = ['# Nested RFI doc', '', makeRfiSample(eol), ''].join(eol);
    }
    writeTree(root, nestedFiles);
    const nestedRes = runDocRefs({ root, files: nestedPaths });
    assert.equal(nestedRes.exitCode, 1, `${seedTag} nested tool-evaluations RFI docs must exit 1; got ${nestedRes.exitCode}`);
    assertActionableBlock(nestedRes.stderr, `${seedTag} REQ-GOV-088 nested tool-evaluations RFI`);
    for (const rel of nestedPaths) {
      assert.ok(
        nestedRes.envelope.findings.some((f) => f.file === rel && f.rule === 'rfi-citation' && f.severity === 'error'),
        `${seedTag} expected rfi-citation error for nested path ${rel}`,
      );
    }
  });
});

test('REQ-GOV-089: flat tool-evaluations archive snapshots permit retired 357-* links while blocking other broken links and active 357-* links', (t) => {
  const archiveTree: Tree = {
    'docs/engineering/tool-evaluations/biome.md': [
      '# Biome evaluation',
      '',
      'Historical links to [replacements](../357-replacements.csv), [pre-archive plan](../../plans/357-rfc-consolidation.md),',
      'and valid [examples](../rfcs/0001-governance-examples.md#ex-0001-01).',
      '',
    ].join('\n'),
    'docs/engineering/tool-evaluations/undated-tool.md': [
      '# Undated tool evaluation',
      '',
      'Historical link to [endpoints](../357-endpoints.csv) and valid [index](README.md).',
      '',
    ].join('\n'),
    'docs/engineering/tool-evaluations/README-history.md': [
      '# Tool evaluations history',
      '',
      'Historical links to [baseline](../357-baseline.md) and [decisions ledger](../357-decisions.csv).',
      '',
    ].join('\n'),
  };

  const root = fixtureRepo(t, makeMinimalGovernanceTree(archiveTree));

  // Positive: flat archives linking to retired 357-*.csv and pre-archive 357-rfc-consolidation.md pass.
  const auditPos = runDocRefs({ root, all: true });
  assert.equal(auditPos.exitCode, 0, `expected audit:refs exit 0 for flat archive 357-* links; got ${auditPos.exitCode}:\n${previewStderr(auditPos.stderr)}`);
  assert.equal(auditPos.envelope.blockingCount, 0);

  const checkPos = runDocRefs({ root, files: Object.keys(archiveTree) });
  assert.equal(checkPos.exitCode, 0, `expected check:refs exit 0 for flat archive 357-* links; got ${checkPos.exitCode}:\n${previewStderr(checkPos.stderr)}`);

  // Negative control 1: flat archive snapshot with any OTHER broken offline relative link exits 1.
  const brokenLinkRel = 'docs/engineering/tool-evaluations/broken-link-tool.md';
  writeTree(root, { [brokenLinkRel]: '# Tool\n\nBroken link to [missing](../does-not-exist.md).\n' });
  const brokenLinkRes = runDocRefs({ root, files: [brokenLinkRel] });
  assert.equal(brokenLinkRes.exitCode, 1, `flat archive with broken non-357 relative link must exit 1; got ${brokenLinkRes.exitCode}`);
  assertActionableBlock(brokenLinkRes.stderr, 'REQ-GOV-089 flat archive broken relative link');

  // Negative control 2: flat archive snapshot with broken heading/permanent-H2 anchor exits 1.
  const brokenAnchorRel = 'docs/engineering/tool-evaluations/broken-anchor-tool.md';
  writeTree(root, { [brokenAnchorRel]: '# Tool\n\nBroken anchor [missing](../rfcs/0001-governance-examples.md#ex-0001-99).\n' });
  const brokenAnchorRes = runDocRefs({ root, files: [brokenAnchorRel] });
  assert.equal(brokenAnchorRes.exitCode, 1, `flat archive with broken anchor must exit 1; got ${brokenAnchorRes.exitCode}`);
  assertActionableBlock(brokenAnchorRes.stderr, 'REQ-GOV-089 flat archive broken anchor');

  // Negative control 3: active README.md linking to retired 357-*.csv, pre-archive plan, or broken relative link exits 1.
  const readmeCases: Array<[string, string]> = [
    ['357-*.csv', '# Tool evaluations\n\nRetired link [replacements](../357-replacements.csv).\n'],
    ['357-rfc-consolidation.md', '# Tool evaluations\n\nPre-archive link [plan](../../plans/357-rfc-consolidation.md).\n'],
    ['broken relative link', '# Tool evaluations\n\nBroken link [missing](no-such-eval.md).\n'],
  ];
  for (const [label, body] of readmeCases) {
    writeTree(root, { 'docs/engineering/tool-evaluations/README.md': body });
    const res = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/README.md'] });
    assert.equal(res.exitCode, 1, `active README.md linking to ${label} must exit 1; got ${res.exitCode}`);
    assertActionableBlock(res.stderr, `REQ-GOV-089 README.md ${label}`);
  }

  // Negative control 4: active AGENTS.md, CLAUDE.md, and nested sub/notes.md linking to retired 357-*.csv exit 1.
  const active357Cases: Array<[string, string]> = [
    ['docs/engineering/tool-evaluations/AGENTS.md', '# Guide\n\nLink to [replacements](../357-replacements.csv).\n'],
    ['docs/engineering/tool-evaluations/CLAUDE.md', '# Guide\n\nLink to [plan](../../plans/357-rfc-consolidation.md).\n'],
    ['docs/engineering/tool-evaluations/sub/notes.md', '# Nested\n\nLink to [replacements](../../357-replacements.csv).\n'],
  ];
  for (const [rel, body] of active357Cases) {
    writeTree(root, { [rel]: body });
    const res = runDocRefs({ root, files: [rel] });
    assert.equal(res.exitCode, 1, `${rel} linking to retired 357-* target must exit 1; got ${res.exitCode}`);
    assertActionableBlock(res.stderr, `REQ-GOV-089 ${rel}`);
  }

  // Negative control 5: on-disk lowercase readme.md / agents.md / claude.md linking to retired 357-*.csv exit 1.
  const lowerTree = makeMinimalGovernanceTree();
  delete lowerTree['docs/engineering/tool-evaluations/README.md'];
  delete lowerTree['docs/engineering/tool-evaluations/AGENTS.md'];
  delete lowerTree['docs/engineering/tool-evaluations/CLAUDE.md'];
  const lowerActive = [
    'docs/engineering/tool-evaluations/readme.md',
    'docs/engineering/tool-evaluations/agents.md',
    'docs/engineering/tool-evaluations/claude.md',
  ];
  for (const rel of lowerActive) {
    lowerTree[rel] = '# Lowercase active\n\nRetired link [replacements](../357-replacements.csv).\n';
  }
  const lowerRoot = fixtureRepo(t, lowerTree);
  const lowerAudit = runDocRefs({ root: lowerRoot, all: true });
  assert.equal(lowerAudit.exitCode, 1, `audit:refs must exit 1 on lowercase active files linking to 357-*.csv; got ${lowerAudit.exitCode}`);
  for (const rel of lowerActive) {
    assert.ok(
      lowerAudit.envelope.findings.some((f) => f.file === rel && f.severity === 'error'),
      `expected blocking link error on ${rel}`,
    );
  }
});

test('REQ-GOV-094 property: flat tool-evaluations archive snapshots stay unflagged for session shorthand even under --strict while active basenames, case variants and nested paths fail closed', (t) => {
  assertInvalidPropSeedsFailClosed(SEED_GOV_094);
  const prop = createSeededProp(SEED_GOV_094);
  const { seedTag } = prop;

  runWithSeededReplay(prop.seed, () => {
    const shorthandTokens = [
      'Option A',
      'Option (b)',
      'Wave 4A-2',
      'Wave 5F-5a',
      'Turn 45',
      'turn 12',
      'session 8326 step 3',
      'Phase 8',
      'Phase 20',
      'R434',
      'A0815',
      'TBD',
      'TODO',
    ];
    const boundaryArchiveFiles = ['biome.md', 'undated-tool.md', 'README-history.md', 'readme-notes.md', 'agents-eval.md', 'claude-eval.md'];
    const archiveNames = generateArchiveBasenames(prop, POSITIVE_SNAPSHOT_COUNT, boundaryArchiveFiles);
    assert.ok(archiveNames.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const archiveTree: Tree = {};
    const archivePaths: string[] = [];
    for (const name of archiveNames) {
      const rel = `docs/engineering/tool-evaluations/${name}`;
      const eol = prop.nextInt(0, 1) === 0 ? '\n' : '\r\n';
      const picks = [prop.pick(shorthandTokens), prop.pick(shorthandTokens)];
      archiveTree[rel] = [`# Snapshot ${name}`, '', `Historical shorthand note: ${picks.join(' and ')}.`, ''].join(eol);
      archivePaths.push(rel);
    }

    const root = fixtureRepo(t, makeMinimalGovernanceTree(archiveTree));

    // Positive: 100 generated flat snapshots stay completely unflagged even under --strict.
    const auditStrict = runDocRefs({ root, all: true, strict: true });
    assert.equal(
      auditStrict.exitCode,
      0,
      `${seedTag} expected audit:refs --strict exit 0 on flat snapshots with shorthand; got ${auditStrict.exitCode}:\n${previewStderr(auditStrict.stderr)}`,
    );
    assert.equal(auditStrict.envelope.blockingCount, 0, `${seedTag} expected 0 blocking findings`);
    assert.equal(auditStrict.envelope.warningCount, 0, `${seedTag} expected 0 warning findings`);

    const checkStrict = runDocRefs({ root, files: archivePaths, strict: true });
    assert.equal(
      checkStrict.exitCode,
      0,
      `${seedTag} expected check:refs --strict exit 0 on flat snapshots with shorthand; got ${checkStrict.exitCode}:\n${previewStderr(checkStrict.stderr)}`,
    );
    assert.equal(checkStrict.envelope.warningCount, 0, `${seedTag} expected 0 warning findings`);

    // Positive under --staged: newly added flat archive with shorthand exits 0 with 0 warnings.
    writeTree(root, { 'docs/engineering/tool-evaluations/new-snapshot.md': '# New snapshot\n\nUses Option A and TBD.\n' });
    git(root, ['add', 'docs/engineering/tool-evaluations/new-snapshot.md']);
    const stagedArchiveRes = runDocRefs({ root, staged: true });
    assert.equal(
      stagedArchiveRes.exitCode,
      0,
      `${seedTag} staged flat archive with shorthand must exit 0; got ${stagedArchiveRes.exitCode}:\n${previewStderr(stagedArchiveRes.stderr)}`,
    );
    assert.equal(stagedArchiveRes.envelope.warningCount, 0);
    git(root, ['commit', '-q', '--no-verify', '-m', 'add flat archive snapshot']);

    // Negative control 1: active README.md, AGENTS.md, CLAUDE.md fail under --strict.
    const activeFiles: Array<[string, string]> = [
      ['docs/engineering/tool-evaluations/README.md', '# Tool evaluations\n\nChoose Option A for this task.\n'],
      ['docs/engineering/tool-evaluations/AGENTS.md', '# Guide\n\nFollow Wave 4A-2 schedule.\n'],
      ['docs/engineering/tool-evaluations/CLAUDE.md', '# Guide\n\nReview Turn 45 output before Phase 8.\n'],
    ];
    for (const [rel, body] of activeFiles) {
      writeTree(root, { [rel]: body });
      const strictRes = runDocRefs({ root, files: [rel], strict: true });
      assert.equal(strictRes.exitCode, 1, `${seedTag} ${rel} with session shorthand under --strict must exit 1; got ${strictRes.exitCode}`);
      assert.ok(strictRes.envelope.findings.some((f) => f.rule === 'session-shorthand' && f.severity === 'error'));
      assertActionableBlock(strictRes.stderr, `${seedTag} REQ-GOV-094 --strict ${rel}`);
    }

    // Negative control 2: active README.md modified line fails under --staged without --strict.
    git(root, ['add', 'docs/engineering/tool-evaluations/README.md']);
    const stagedActiveRes = runDocRefs({ root, staged: true });
    assert.equal(stagedActiveRes.exitCode, 1, `${seedTag} staged README.md with shorthand must exit 1; got ${stagedActiveRes.exitCode}`);
    assert.ok(
      stagedActiveRes.envelope.findings.some(
        (f) => f.file === 'docs/engineering/tool-evaluations/README.md' && f.rule === 'session-shorthand' && f.severity === 'error',
      ),
    );
    assertActionableBlock(stagedActiveRes.stderr, `${seedTag} REQ-GOV-094 --staged README.md`);

    // Negative control 3: committed diff touching active AGENTS.md and nested sub/notes.md fails under --diff without --strict.
    const baseSha = git(root, ['rev-parse', 'HEAD']);
    writeTree(root, { 'docs/engineering/tool-evaluations/sub/notes.md': '# Nested\n\nPending TBD item in Phase 8.\n' });
    git(root, ['add', 'docs/engineering/tool-evaluations/AGENTS.md', 'docs/engineering/tool-evaluations/sub/notes.md']);
    git(root, ['commit', '-q', '--no-verify', '-m', 'add active shorthand']);
    const headSha = git(root, ['rev-parse', 'HEAD']);
    const diffRes = runDocRefs({ root, diff: `${baseSha}..${headSha}` });
    assert.equal(diffRes.exitCode, 1, `${seedTag} --diff with shorthand in AGENTS.md and sub/notes.md must exit 1; got ${diffRes.exitCode}`);
    assert.ok(
      diffRes.envelope.findings.some(
        (f) => f.file === 'docs/engineering/tool-evaluations/AGENTS.md' && f.rule === 'session-shorthand' && f.severity === 'error',
      ),
    );
    assert.ok(
      diffRes.envelope.findings.some(
        (f) => f.file === 'docs/engineering/tool-evaluations/sub/notes.md' && f.rule === 'session-shorthand' && f.severity === 'error',
      ),
    );
    assertActionableBlock(diffRes.stderr, `${seedTag} REQ-GOV-094 --diff active and nested`);

    // Negative control 4: explicit case-mismatch targets fail closed under --strict with exit 1 + Found/Fix/Retest.
    for (const badTarget of [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/README.MD',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
      'docs/research/readme.md',
    ]) {
      const res = runDocRefs({ root, files: [badTarget], strict: true });
      assert.equal(res.exitCode, 1, `${seedTag} case-mismatch "${badTarget}" under --strict must exit 1; got ${res.exitCode}`);
      assertActionableBlock(res.stderr, `${seedTag} REQ-GOV-094 case-mismatch ${badTarget}`);
    }

    // Negative control 5: actual on-disk lowercase active basenames fail under audit:refs --strict and check:refs --strict.
    const lowerTree = makeMinimalGovernanceTree();
    delete lowerTree['docs/engineering/tool-evaluations/README.md'];
    delete lowerTree['docs/engineering/tool-evaluations/AGENTS.md'];
    delete lowerTree['docs/engineering/tool-evaluations/CLAUDE.md'];
    const lowerActive = [
      'docs/engineering/tool-evaluations/readme.md',
      'docs/engineering/tool-evaluations/agents.md',
      'docs/engineering/tool-evaluations/claude.md',
    ];
    for (const rel of lowerActive) {
      lowerTree[rel] = '# Lowercase active\n\nUses Option (b) and R434.\n';
    }
    const lowerRoot = fixtureRepo(t, lowerTree);
    const lowerStrict = runDocRefs({ root: lowerRoot, all: true, strict: true });
    assert.equal(lowerStrict.exitCode, 1, `${seedTag} audit:refs --strict must exit 1 on lowercase active basenames; got ${lowerStrict.exitCode}`);
    for (const rel of lowerActive) {
      assert.ok(
        lowerStrict.envelope.findings.some((f) => f.file === rel && f.rule === 'session-shorthand' && f.severity === 'error'),
        `${seedTag} expected session-shorthand error for ${rel}`,
      );
    }

    // Negative control 6: 20 seeded randomized nested paths fail under --strict with Found/Fix/Retest.
    const nestedPaths = generateNestedRelativePaths(prop, NEGATIVE_NESTED_COUNT);
    const nestedFiles: Tree = {};
    for (const rel of nestedPaths) {
      nestedFiles[rel] = `# Nested doc\n\nContains ${prop.pick(shorthandTokens)} shorthand.\n`;
    }
    writeTree(root, nestedFiles);
    const nestedStrict = runDocRefs({ root, files: nestedPaths, strict: true });
    assert.equal(nestedStrict.exitCode, 1, `${seedTag} nested tool-evaluations shorthand under --strict must exit 1; got ${nestedStrict.exitCode}`);
    assertActionableBlock(nestedStrict.stderr, `${seedTag} REQ-GOV-094 nested --strict`);
    for (const rel of nestedPaths) {
      assert.ok(
        nestedStrict.envelope.findings.some((f) => f.file === rel && f.rule === 'session-shorthand' && f.severity === 'error'),
        `${seedTag} expected session-shorthand error for nested path ${rel}`,
      );
    }
  });
});

test('REQ-GOV-070 REQ-GOV-080: root package.json scripts.check and .github/workflows/ci.yml guard job wire npm run audit:refs', () => {
  const pkgPath = path.join(REPO_ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { scripts?: Record<string, string> };
  const scripts = pkg.scripts ?? {};

  assert.equal(
    scripts['check:refs'],
    'node tools/repo-check/src/doc-refs.ts',
    'package.json scripts["check:refs"] must invoke tools/repo-check/src/doc-refs.ts',
  );
  assert.equal(
    scripts['audit:refs'],
    'node tools/repo-check/src/doc-refs.ts --all',
    'package.json scripts["audit:refs"] must invoke tools/repo-check/src/doc-refs.ts --all',
  );

  const checkSteps = (scripts.check ?? '').split('&&').map((s) => s.trim());
  const govSyncIdx = checkSteps.indexOf('npm run governance:sync -- --check');
  const agentsSyncIdx = checkSteps.indexOf('npm run agents:sync -- --check');
  const traceIdx = checkSteps.indexOf('npm run trace -- --check');
  const auditRefsIdx = checkSteps.indexOf('npm run audit:refs');
  const leaksAfterIdx = checkSteps.indexOf('npm run check:leaks -- --after');

  assert.ok(govSyncIdx >= 0, 'package.json scripts.check must run npm run governance:sync -- --check');
  assert.ok(agentsSyncIdx > govSyncIdx, 'package.json scripts.check must run agents:sync -- --check after governance:sync -- --check');
  assert.ok(traceIdx > govSyncIdx, 'package.json scripts.check must run trace -- --check after governance:sync -- --check');
  assert.ok(auditRefsIdx >= 0, `package.json scripts.check must invoke npm run audit:refs; got steps: ${JSON.stringify(checkSteps)}`);
  assert.ok(auditRefsIdx > govSyncIdx, 'package.json scripts.check must run npm run audit:refs after npm run governance:sync -- --check');
  assert.ok(leaksAfterIdx > auditRefsIdx, 'package.json scripts.check must run npm run audit:refs before npm run check:leaks -- --after');

  const ciPath = path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml');
  const ciDoc = parseDocument(fs.readFileSync(ciPath, 'utf8'));
  assert.equal(ciDoc.errors.length, 0, `ci.yml must parse cleanly: ${ciDoc.errors.map((e) => e.message).join('; ')}`);
  const ci = ciDoc.toJS() as {
    jobs?: {
      guard?: { steps?: Array<{ name?: string; run?: string }> };
      'ci-ok'?: { needs?: string[] };
    };
  };

  assert.ok(Array.isArray(ci.jobs?.['ci-ok']?.needs) && ci.jobs['ci-ok'].needs.includes('guard'), 'ci.yml ci-ok.needs must include guard');

  const guardSteps = ci.jobs?.guard?.steps ?? [];
  const guardRuns = guardSteps.map((s) => (typeof s.run === 'string' ? s.run.trim() : '')).filter((r) => r !== '');
  const ciGovSyncIdx = guardRuns.indexOf('npm run governance:sync -- --check');
  const ciTraceIdx = guardRuns.indexOf('npm run trace -- --check');
  const ciAuditRefsIdx = guardRuns.indexOf('npm run audit:refs');

  assert.ok(ciGovSyncIdx >= 0, 'ci.yml guard job must run npm run governance:sync -- --check');
  assert.ok(ciTraceIdx > ciGovSyncIdx, 'ci.yml guard job must run npm run trace -- --check after governance:sync -- --check');
  assert.ok(ciAuditRefsIdx >= 0, `ci.yml guard job must run npm run audit:refs; got run steps: ${JSON.stringify(guardRuns)}`);
  assert.ok(ciAuditRefsIdx > ciGovSyncIdx, 'ci.yml guard job must run npm run audit:refs after npm run governance:sync -- --check');
  assert.equal(guardRuns.includes('npm ci'), false, 'ci.yml guard job runs zero-dependency audit:refs without npm ci');
});
