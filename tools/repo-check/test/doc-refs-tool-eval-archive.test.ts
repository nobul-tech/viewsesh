// RFC-0040 v1.11 tool-evaluations immutable archive and audit:refs wiring tests
// (REQ-GOV-087, REQ-GOV-088, REQ-GOV-089, REQ-GOV-094, REQ-GOV-070, REQ-GOV-080;
// TC-0040-02, EX-0040-03; REQ-BLD-236, REQ-GOV-029, D1062-006, D1062-008, D40ff-008, P17, P25).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { parseDocument } from 'yaml';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from '../../governance/test/prop-seed.ts';
import { type DocRefsResult, runDocRefs } from '../src/doc-refs.ts';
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

const TOOL_EVAL_DIR = 'docs/engineering/tool-evaluations';
const RESEARCH_DIR = 'docs/research';

// Explicit check:refs targets whose case differs from the on-disk entry, paired with the exact on-disk path the Fix line
// must name. Every pair runs against CLEAN active files so content findings cannot mask a missing case check on APFS/NTFS.
const TOOL_EVAL_CASE_MISMATCH_TARGETS: ReadonlyArray<readonly [string, string]> = [
  [`${TOOL_EVAL_DIR}/readme.md`, `${TOOL_EVAL_DIR}/README.md`],
  [`${TOOL_EVAL_DIR}/README.MD`, `${TOOL_EVAL_DIR}/README.md`],
  [`${TOOL_EVAL_DIR}/Readme.md`, `${TOOL_EVAL_DIR}/README.md`],
  [`${TOOL_EVAL_DIR}/agents.md`, `${TOOL_EVAL_DIR}/AGENTS.md`],
  [`${TOOL_EVAL_DIR}/claude.md`, `${TOOL_EVAL_DIR}/CLAUDE.md`],
];
const RESEARCH_CASE_MISMATCH_TARGETS: ReadonlyArray<readonly [string, string]> = [
  [`${RESEARCH_DIR}/readme.md`, `${RESEARCH_DIR}/README.md`],
  [`${RESEARCH_DIR}/README.MD`, `${RESEARCH_DIR}/README.md`],
  [`${RESEARCH_DIR}/agents.md`, `${RESEARCH_DIR}/AGENTS.md`],
  [`${RESEARCH_DIR}/claude.md`, `${RESEARCH_DIR}/CLAUDE.md`],
];

// RFC-0040 fixes no rule name for a path-case mismatch, so these tests assert a stable observable: every blocking
// finding carries a rule containing "case" (for example `path-case-mismatch`) and none of the content or containment
// rules below, zero files are scanned, the finding names the rejected target, and Fix names the exact on-disk path.
const CASE_MISMATCH_RULE_RE = /case/i;
const NON_CASE_RULES: ReadonlySet<string> = new Set([
  'broken-anchor',
  'broken-link',
  'nonexistent-id',
  'rejected-rfc',
  'retired-csv-link',
  'retired-feature',
  'rfi-citation',
  'session-shorthand',
  'skipped-explicit-target',
  'superseded-decision',
  'superseded-feature',
  'superseded-req',
  'superseded-rfc',
  'symlink-escape',
]);

function fixtureRootVariants(root: string): string[] {
  return [...new Set([root, path.resolve(root), fs.realpathSync(root)])];
}

function assertCaseMismatchBlock(res: DocRefsResult, root: string, badTarget: string, exactPath: string, label: string): void {
  assert.equal(
    res.exitCode,
    1,
    `${label}: case-mismatch explicit target "${badTarget}" must fail closed with exit 1; got ${res.exitCode}:\n${previewStderr(res.stderr)}`,
  );
  assert.equal(
    res.envelope.filesScanned,
    0,
    `${label}: case-mismatch target "${badTarget}" must be rejected before any content scan (filesScanned === 0); got ${res.envelope.filesScanned}`,
  );
  const blocking = res.envelope.findings.filter((f) => f.severity === 'error');
  assert.ok(blocking.length >= 1, `${label}: case-mismatch target "${badTarget}" must record at least one blocking finding`);
  for (const f of blocking) {
    assert.ok(
      CASE_MISMATCH_RULE_RE.test(f.rule) && !NON_CASE_RULES.has(f.rule),
      `${label}: every blocking finding must carry a path-case mismatch rule (matching ${CASE_MISMATCH_RULE_RE}), not a content or containment rule; got ${JSON.stringify(f)}`,
    );
  }
  const named = blocking.find((f) => f.file === badTarget || f.token === badTarget);
  assert.ok(
    named !== undefined,
    `${label}: expected a case-mismatch finding naming rejected target "${badTarget}" in file or token; got ${JSON.stringify(blocking)}`,
  );
  assert.ok(named.fix.includes(exactPath), `${label}: Fix must name exact on-disk path "${exactPath}"; got: ${named.fix}`);
  assert.ok(res.stderr.includes(badTarget), `${label}: stderr must name rejected target "${badTarget}"; got:\n${previewStderr(res.stderr)}`);
  assertActionableBlock(res.stderr, label);
  const serialized = `${res.stdout}\n${res.stderr}\n${JSON.stringify(res.envelope)}`;
  for (const hostPath of fixtureRootVariants(root)) {
    assert.equal(serialized.includes(hostPath), false, `${label}: diagnostics must not leak the fixture root host path`);
  }
}

const UPPER_ACTIVE_BASENAMES = ['README.md', 'AGENTS.md', 'CLAUDE.md'] as const;
const ACTIVE_BASENAME_VARIANTS = {
  lower: ['readme.md', 'agents.md', 'claude.md'],
  mixed: ['Readme.md', 'Agents.md', 'Claude.md'],
} as const;
type ActiveBasenameVariant = keyof typeof ACTIVE_BASENAME_VARIANTS;
const ACTIVE_BASENAME_VARIANT_KEYS: readonly ActiveBasenameVariant[] = ['lower', 'mixed'];

/**
 * Asserts that actual on-disk lowercase and mixed-case active basenames (case-insensitive ASCII `readme.md`, `agents.md`,
 * `claude.md`) stay active under audit:refs and exact-case check:refs, so a hardcoded literal set cannot pass.
 */
function assertActiveBasenameVariantsBlock(
  t: TestContext,
  spec: { label: string; dirs: readonly string[]; nestedResearch: boolean; body: string; rules: readonly string[]; strict: boolean },
): void {
  for (const variant of ACTIVE_BASENAME_VARIANT_KEYS) {
    const tree = makeMinimalGovernanceTree();
    const rels: string[] = [];
    for (const dir of spec.dirs) {
      for (const upper of UPPER_ACTIVE_BASENAMES) delete tree[`${dir}/${upper}`];
      for (const name of ACTIVE_BASENAME_VARIANTS[variant]) rels.push(`${dir}/${name}`);
    }
    if (spec.nestedResearch) rels.push(`${RESEARCH_DIR}/sub/${ACTIVE_BASENAME_VARIANTS[variant][0]}`);
    for (const rel of rels) tree[rel] = spec.body;
    const variantRoot = fixtureRepo(t, tree);

    const auditLabel = `${spec.label} ${variant}-case on-disk audit:refs${spec.strict ? ' --strict' : ''}`;
    const audit = runDocRefs({ root: variantRoot, all: true, strict: spec.strict });
    assert.equal(audit.exitCode, 1, `${auditLabel} must exit 1; got ${audit.exitCode}:\n${previewStderr(audit.stderr)}`);
    assertActionableBlock(audit.stderr, auditLabel);
    for (const rel of rels) {
      for (const rule of spec.rules) {
        assert.ok(
          audit.envelope.findings.some((f) => f.file === rel && f.rule === rule && f.severity === 'error'),
          `${auditLabel} must report blocking ${rule} for active basename ${rel}; got ${JSON.stringify(audit.envelope.findings.filter((f) => f.file === rel))}`,
        );
      }
      const exactLabel = `${spec.label} ${variant}-case exact check:refs${spec.strict ? ' --strict' : ''} ${rel}`;
      const exactRes = runDocRefs({ root: variantRoot, files: [rel], strict: spec.strict });
      assert.equal(exactRes.exitCode, 1, `${exactLabel} must exit 1; got ${exactRes.exitCode}:\n${previewStderr(exactRes.stderr)}`);
      for (const rule of spec.rules) {
        assert.ok(
          exactRes.envelope.findings.some((f) => f.file === rel && f.rule === rule && f.severity === 'error'),
          `${exactLabel} must report blocking ${rule}; got ${JSON.stringify(exactRes.envelope.findings)}`,
        );
      }
      assertActionableBlock(exactRes.stderr, exactLabel);
    }
  }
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

    // Negative control 1 (CLEAN active files, before any mutation): exact on-disk path-case mismatches on explicit
    // check:refs targets fail closed with exit 1, zero files scanned, a case-mismatch finding naming the rejected target,
    // exact-case remediation and no host-path leakage.
    const caseMismatchTargets: ReadonlyArray<readonly [string, string]> = [
      ...TOOL_EVAL_CASE_MISMATCH_TARGETS,
      [`${TOOL_EVAL_DIR}/BIOME.md`, `${TOOL_EVAL_DIR}/biome.md`],
      [`${TOOL_EVAL_DIR}/biome.MD`, `${TOOL_EVAL_DIR}/biome.md`],
      ['Docs/engineering/tool-evaluations/README.md', `${TOOL_EVAL_DIR}/README.md`],
      ...RESEARCH_CASE_MISMATCH_TARGETS,
    ];
    for (const [badTarget, exactPath] of caseMismatchTargets) {
      assertCaseMismatchBlock(runDocRefs({ root, files: [badTarget] }), root, badTarget, exactPath, `${seedTag} REQ-GOV-087 case-mismatch ${badTarget}`);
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
      readmeSupRes.envelope.findings.some(
        (f) => f.file === `${TOOL_EVAL_DIR}/README.md` && f.line === 5 && f.rule === 'superseded-decision' && f.severity === 'error',
      ),
      `${seedTag} expected superseded-decision error on README.md body line 5; got ${JSON.stringify(readmeSupRes.envelope.findings)}`,
    );
    assert.equal(
      readmeSupRes.envelope.findings.some((f) => f.line === 3 && f.rule === 'superseded-decision'),
      false,
      `${seedTag} top-of-file changelog line 3 stays exempt from superseded-decision; got ${JSON.stringify(readmeSupRes.envelope.findings)}`,
    );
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
    assert.ok(
      readmeNonexistRes.envelope.findings.some(
        (f) => f.file === `${TOOL_EVAL_DIR}/README.md` && f.line === 3 && f.rule === 'nonexistent-id' && f.severity === 'error',
      ),
      `${seedTag} expected nonexistent-id error on README.md changelog line 3; got ${JSON.stringify(readmeNonexistRes.envelope.findings)}`,
    );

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
      assert.ok(
        guideRes.envelope.findings.some((f) => f.file === guideRel && f.rule === 'nonexistent-id' && f.severity === 'error'),
        `${seedTag} expected nonexistent-id error on ${guideRel}`,
      );
      assertActionableBlock(guideRes.stderr, `${seedTag} REQ-GOV-087 ${guideRel}`);
    }

    // Negative control 4: actual on-disk lowercase and mixed-case active basenames (readme.md/Readme.md, agents.md/Agents.md,
    // claude.md/Claude.md) across tool-evaluations/ and research/, including nested research sub/ guides, stay active.
    assertActiveBasenameVariantsBlock(t, {
      label: `${seedTag} REQ-GOV-087`,
      dirs: [TOOL_EVAL_DIR, RESEARCH_DIR],
      nestedResearch: true,
      body: '# Active basename variant\n\nCites nonexistent REQ-FAKE-999 and superseded D7141-050.\n',
      rules: ['nonexistent-id', 'superseded-decision'],
      strict: false,
    });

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
    assert.ok(
      dirSymRes.envelope.findings.some((f) => f.rule === 'symlink-escape' && f.severity === 'error'),
      `${seedTag} expected symlink-escape finding for intermediate symlink dir`,
    );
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

    // Negative control 3 (runs first, on CLEAN active files before any mutation): explicit path-case mismatch targets fail
    // closed with exit 1, zero files scanned, a case-mismatch finding, exact-case remediation and no host-path leakage.
    for (const [badTarget, exactPath] of [...TOOL_EVAL_CASE_MISMATCH_TARGETS, ...RESEARCH_CASE_MISMATCH_TARGETS]) {
      assertCaseMismatchBlock(runDocRefs({ root, files: [badTarget] }), root, badTarget, exactPath, `${seedTag} REQ-GOV-088 case-mismatch ${badTarget}`);
    }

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

    // Negative control 4: actual on-disk lowercase and mixed-case active basenames citing RFI across tool-evaluations/ and
    // research/ (including nested research sub/ guides) fail under audit:refs and exact-case check:refs.
    assertActiveBasenameVariantsBlock(t, {
      label: `${seedTag} REQ-GOV-088`,
      dirs: [TOOL_EVAL_DIR, RESEARCH_DIR],
      nestedResearch: true,
      body: '# Active basename variant\n\nCites RFI 7141-55 directly.\n',
      rules: ['rfi-citation'],
      strict: false,
    });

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

  // Negative control 0 (CLEAN active files, before any mutation): explicit path-case mismatch targets (readme.md,
  // README.MD, Readme.md, agents.md, claude.md) fail closed with exit 1, zero files scanned, a case-mismatch finding,
  // exact-case remediation and no host-path leakage.
  for (const [badTarget, exactPath] of TOOL_EVAL_CASE_MISMATCH_TARGETS) {
    assertCaseMismatchBlock(runDocRefs({ root, files: [badTarget] }), root, badTarget, exactPath, `REQ-GOV-089 case-mismatch ${badTarget}`);
  }

  // Negative control 1: flat archive snapshot with any OTHER broken offline relative link exits 1.
  const brokenLinkRel = 'docs/engineering/tool-evaluations/broken-link-tool.md';
  writeTree(root, { [brokenLinkRel]: '# Tool\n\nBroken link to [missing](../does-not-exist.md).\n' });
  const brokenLinkRes = runDocRefs({ root, files: [brokenLinkRel] });
  assert.equal(brokenLinkRes.exitCode, 1, `flat archive with broken non-357 relative link must exit 1; got ${brokenLinkRes.exitCode}`);
  assert.ok(
    brokenLinkRes.envelope.findings.some((f) => f.file === brokenLinkRel && f.rule === 'broken-link' && f.severity === 'error'),
    `expected broken-link error on ${brokenLinkRel}; got ${JSON.stringify(brokenLinkRes.envelope.findings)}`,
  );
  assertActionableBlock(brokenLinkRes.stderr, 'REQ-GOV-089 flat archive broken relative link');

  // Negative control 2: flat archive snapshot with broken heading/permanent-H2 anchor exits 1.
  const brokenAnchorRel = 'docs/engineering/tool-evaluations/broken-anchor-tool.md';
  writeTree(root, { [brokenAnchorRel]: '# Tool\n\nBroken anchor [missing](../rfcs/0001-governance-examples.md#ex-0001-99).\n' });
  const brokenAnchorRes = runDocRefs({ root, files: [brokenAnchorRel] });
  assert.equal(brokenAnchorRes.exitCode, 1, `flat archive with broken anchor must exit 1; got ${brokenAnchorRes.exitCode}`);
  assert.ok(
    brokenAnchorRes.envelope.findings.some((f) => f.file === brokenAnchorRel && f.rule === 'broken-anchor' && f.severity === 'error'),
    `expected broken-anchor error on ${brokenAnchorRel}; got ${JSON.stringify(brokenAnchorRes.envelope.findings)}`,
  );
  assertActionableBlock(brokenAnchorRes.stderr, 'REQ-GOV-089 flat archive broken anchor');

  // Negative control 3: active README.md linking to retired 357-*.csv, pre-archive plan, or broken relative link exits 1.
  const readmeCases: Array<[string, string, string]> = [
    ['357-*.csv', '# Tool evaluations\n\nRetired link [replacements](../357-replacements.csv).\n', 'retired-csv-link'],
    ['357-rfc-consolidation.md', '# Tool evaluations\n\nPre-archive link [plan](../../plans/357-rfc-consolidation.md).\n', 'broken-link'],
    ['broken relative link', '# Tool evaluations\n\nBroken link [missing](no-such-eval.md).\n', 'broken-link'],
  ];
  for (const [label, body, rule] of readmeCases) {
    writeTree(root, { 'docs/engineering/tool-evaluations/README.md': body });
    const res = runDocRefs({ root, files: ['docs/engineering/tool-evaluations/README.md'] });
    assert.equal(res.exitCode, 1, `active README.md linking to ${label} must exit 1; got ${res.exitCode}`);
    assert.ok(
      res.envelope.findings.some((f) => f.file === `${TOOL_EVAL_DIR}/README.md` && f.rule === rule && f.severity === 'error'),
      `expected ${rule} error on README.md linking to ${label}; got ${JSON.stringify(res.envelope.findings)}`,
    );
    assertActionableBlock(res.stderr, `REQ-GOV-089 README.md ${label}`);
  }

  // Negative control 4: active AGENTS.md, CLAUDE.md, and nested sub/notes.md linking to retired 357-*.csv exit 1.
  const active357Cases: Array<[string, string, string]> = [
    ['docs/engineering/tool-evaluations/AGENTS.md', '# Guide\n\nLink to [replacements](../357-replacements.csv).\n', 'retired-csv-link'],
    ['docs/engineering/tool-evaluations/CLAUDE.md', '# Guide\n\nLink to [plan](../../plans/357-rfc-consolidation.md).\n', 'broken-link'],
    ['docs/engineering/tool-evaluations/sub/notes.md', '# Nested\n\nLink to [replacements](../../357-replacements.csv).\n', 'retired-csv-link'],
  ];
  for (const [rel, body, rule] of active357Cases) {
    writeTree(root, { [rel]: body });
    const res = runDocRefs({ root, files: [rel] });
    assert.equal(res.exitCode, 1, `${rel} linking to retired 357-* target must exit 1; got ${res.exitCode}`);
    assert.ok(
      res.envelope.findings.some((f) => f.file === rel && f.rule === rule && f.severity === 'error'),
      `expected ${rule} error on ${rel}; got ${JSON.stringify(res.envelope.findings)}`,
    );
    assertActionableBlock(res.stderr, `REQ-GOV-089 ${rel}`);
  }

  // Negative control 5: on-disk lowercase and mixed-case readme.md/Readme.md, agents.md/Agents.md, claude.md/Claude.md
  // linking to retired 357-*.csv fail under audit:refs and exact-case check:refs with retired-csv-link findings.
  assertActiveBasenameVariantsBlock(t, {
    label: 'REQ-GOV-089',
    dirs: [TOOL_EVAL_DIR],
    nestedResearch: false,
    body: '# Active basename variant\n\nRetired link [replacements](../357-replacements.csv).\n',
    rules: ['retired-csv-link'],
    strict: false,
  });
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

    // Negative control 4 (runs first, on CLEAN active files before any mutation): explicit path-case mismatch targets
    // fail closed under --strict with exit 1, zero files scanned, a case-mismatch finding, exact-case remediation and no
    // host-path leakage.
    for (const [badTarget, exactPath] of [...TOOL_EVAL_CASE_MISMATCH_TARGETS, ...RESEARCH_CASE_MISMATCH_TARGETS]) {
      assertCaseMismatchBlock(
        runDocRefs({ root, files: [badTarget], strict: true }),
        root,
        badTarget,
        exactPath,
        `${seedTag} REQ-GOV-094 --strict case-mismatch ${badTarget}`,
      );
    }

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

    // Negative control 5: actual on-disk lowercase and mixed-case active basenames fail under audit:refs --strict and
    // exact-case check:refs --strict with session-shorthand findings.
    assertActiveBasenameVariantsBlock(t, {
      label: `${seedTag} REQ-GOV-094`,
      dirs: [TOOL_EVAL_DIR],
      nestedResearch: false,
      body: '# Active basename variant\n\nUses Option (b) and R434.\n',
      rules: ['session-shorthand'],
      strict: true,
    });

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
  type CiStep = { name?: string; run?: unknown; if?: unknown; 'continue-on-error'?: unknown };
  const ci = ciDoc.toJS() as {
    jobs?: {
      guard?: { if?: unknown; 'continue-on-error'?: unknown; steps?: CiStep[] };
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

  // The audit:refs step must block every pull request: no step-level if: and no continue-on-error, inside a guard job
  // that is itself unconditional and blocking.
  const guardJob = ci.jobs?.guard;
  assert.equal(guardJob?.if, undefined, 'ci.yml guard job must run unconditionally (no job-level if:)');
  assert.ok(
    guardJob?.['continue-on-error'] === undefined || guardJob['continue-on-error'] === false,
    `ci.yml guard job must block (continue-on-error absent or false); got ${JSON.stringify(guardJob?.['continue-on-error'])}`,
  );
  const auditRefsSteps = guardSteps.filter((s) => typeof s.run === 'string' && s.run.trim() === 'npm run audit:refs');
  assert.equal(auditRefsSteps.length, 1, `ci.yml guard job must hold exactly one npm run audit:refs step; got ${auditRefsSteps.length}`);
  const auditRefsStep = auditRefsSteps[0];
  assert.equal(auditRefsStep.if, undefined, `ci.yml guard audit:refs step must run on every event (no if:); got ${JSON.stringify(auditRefsStep.if)}`);
  assert.ok(
    auditRefsStep['continue-on-error'] === undefined || auditRefsStep['continue-on-error'] === false,
    `ci.yml guard audit:refs step must block (continue-on-error absent or false); got ${JSON.stringify(auditRefsStep['continue-on-error'])}`,
  );
  const npmCiSteps = guardSteps.filter((s) => typeof s.run === 'string' && /\bnpm\s+ci\b/.test(s.run));
  assert.deepEqual(
    npmCiSteps.map((s) => s.name ?? String(s.run)),
    [],
    'ci.yml guard job runs zero-dependency audit:refs without npm ci in any run block (REQ-GOV-080 node_modules-absent guard)',
  );
});
