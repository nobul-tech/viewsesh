// RFC-0040 REQ-GOV-050, REQ-GOV-055, REQ-GOV-080, REQ-GOV-085 to REQ-GOV-089, REQ-GOV-094 tests for tools/repo-check/src/doc-refs.ts
// (EX-0040-03, TC-0040-01, TC-0040-02; D1062-001, D2ffd-001, D2ffd-002, D8326-024, D8efc-001, D40ff-008, D2432-001, P11, P25).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from '../../governance/test/prop-seed.ts';
import {
  ACTIVE_TEXT_MAX_BYTES,
  type CliIo,
  DECISIONS_MAX_BYTES,
  DECISIONS_WARN_BYTES,
  type DocRefFinding,
  type DocRefsJsonEnvelope,
  formatFindingText,
  runCli,
  runDocRefs,
  sanitizeDiagnosticText,
} from '../src/doc-refs.ts';
import { fixtureRepo, git, json, type Tree, writeTree } from './fixture-repo.ts';

const DOC_REFS_SRC = path.resolve(import.meta.dirname, '..', 'src', 'doc-refs.ts');
const REPO_SRC = path.resolve(import.meta.dirname, '..', 'src', 'repo.ts');
const GOVERNANCE_SRC_DIR = path.resolve(import.meta.dirname, '..', '..', 'governance', 'src');

const ALL_GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
  '',
].join('\n');

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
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

function assertKeysByteSorted(value: unknown, trail = '$'): void {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) assertKeysByteSorted(value[i], `${trail}[${i}]`);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    const keys = Object.keys(value);
    const sorted = [...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    assert.deepEqual(keys, sorted, `JSON object keys at ${trail} must be byte-order sorted`);
    for (const k of keys) assertKeysByteSorted((value as Record<string, unknown>)[k], `${trail}.${k}`);
  }
}

function captureCli(argv: readonly string[]): { code: number; stdout: string; stderr: string } {
  let stdout = '';
  let stderr = '';
  const io: CliIo = {
    stdout: (text: string) => {
      stdout += text;
    },
    stderr: (text: string) => {
      stderr += text;
    },
  };
  const code = runCli(argv, io);
  return { code, stdout, stderr };
}

function runCliProc(
  scriptPath: string,
  cwd: string,
  args: string[],
  extraEnv?: Record<string, string>,
): { status: number | null; stdout: string; stderr: string } {
  const env: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(k)) env[k] = v;
  }
  if (extraEnv !== undefined) Object.assign(env, extraEnv);
  const res = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.ifError(res.error);
  assert.equal(res.signal, null);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

function assertActionableBlock(text: string, label: string): void {
  assert.match(text, /Found:\s+/, `${label}: expected Found: line`);
  assert.match(text, /Fix:\s+/, `${label}: expected Fix: line`);
  assert.match(text, /Retest:\s+/, `${label}: expected Retest: line`);
}

function hasDisallowedCodePoint(text: string): boolean {
  for (let i = 0; i < text.length; ) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    if (
      (cp >= 0x0000 && cp <= 0x001f) ||
      (cp >= 0x007f && cp <= 0x009f) ||
      cp === 0x061c ||
      (cp >= 0x200b && cp <= 0x200f) ||
      (cp >= 0x2028 && cp <= 0x202e) ||
      (cp >= 0x2060 && cp <= 0x2069) ||
      cp === 0xfeff
    ) {
      return true;
    }
    i += cp > 0xffff ? 2 : 1;
  }
  return false;
}

function assertNoDisallowedPerLine(text: string, label: string): void {
  for (const line of text.split('\n')) {
    assert.equal(hasDisallowedCodePoint(line), false, label);
  }
}

function makeDesignPrinciples(options?: { versionHeader?: string; p1Extra?: string; p25Extra?: string }): string {
  const header = options?.versionHeader ?? 'v1.0 (2026-12-28, M1062-005) establishes standalone governance principles (`D1062-002`).';
  const lines = ['# viewsesh design principles', '', 'Standalone constitution for every change.', '', header, '', '## Principles', ''];
  for (let n = 1; n <= 25; n += 1) {
    const extra = n === 1 && options?.p1Extra ? ` ${options.p1Extra}` : n === 25 && options?.p25Extra ? ` ${options.p25Extra}` : '';
    lines.push(`- **P${n} Principle ${n}.** Concise standalone repository rule number ${n}.${extra}`);
  }
  lines.push('');
  return lines.join('\n');
}

function makeDecisionsMd(extraRows: readonly string[] = [], changelogLine?: string): string {
  const changelog = changelogLine ?? 'v1.1 (2026-12-28, M1062-001) records consolidated policies replacing D7141-050.';
  const rows = [
    '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
    '| D7141-050 | Legacy principle citation parity rule. | 2026-12-08 | commander | founding prompt | | D2ffd-002 |',
    '| D65ce-056 | Committed historical row mentioning RFI 65ce-12 and D7141-050 in prose. | 2026-12-14 | commander | session log RFI 65ce-12 | | |',
    '| D2432-002 | Legacy shadow spreadsheet tracking rule. | 2026-12-18 | commander | review note | | D2ffd-001 |',
    '| D8efc-001 | Require rationale and all-or-nothing superseded_by on subsequent rows. | 2026-12-26 | commander | governance review | Captures decision intent inline so future maintainers understand why each ruling exists. | |',
    '| D2ffd-001 | Unify governance entities via inline links and compiled indexes for #424. | 2026-12-27 | commander | session log RFI 2ffd-1 | Eliminates manual ledger drift by compiling derived views directly from canonical sources. | |',
    '| D2ffd-002 | Keep design principles standalone without parenthetical decision citation lists (P20). | 2026-12-27 | commander | session log RFI 2ffd-2 | Preserves always-loaded rule budget while keeping rationale in the decision log. | |',
    '| D2ffd-003 | Interim citation guideline later replaced by P25. | 2026-12-27 | commander | session log | Established initial citation hygiene prior to formal P25 adoption. | D1062-001 |',
    '| D2ffd-004 | Adopt strict RFC YAML frontmatter and governance workspace, historically noting D7141-050. | 2026-12-27 | commander | session log | Enables deterministic zero-dependency parsing and compact passive indexes. | |',
    '| D1062-001 | Adopt P25 upward-only permanent immutable citations across repository governance. | 2026-12-28 | commander | commander ruling | Prevents churn in historical decision prose while keeping active specifications fresh. | |',
    '| D1062-002 | Accept RFC-0000, RFC-0001, RFC-0005, and RFC-0011 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes implementation of the unified governance lifecycle specifications. | |',
    '| D1062-003 | Reserve additional active decision slot for feature retirement checks. | 2026-12-28 | commander | commander ruling | Provides an adopted decision anchor for verifying retired features cleanly. | |',
    ...extraRows,
  ];
  return [
    '# viewsesh decision log',
    '',
    changelog,
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

function makeRfc(spec: {
  rfc: string;
  title: string;
  status: 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';
  acceptedDate?: string;
  acceptedBy?: string;
  created?: string;
  version?: string;
  requires?: string[];
  supersedes?: string[];
  supersededBy?: string[];
  versionsBody?: string;
  summaryBody?: string;
  reqRows?: string[];
  sourcesBody?: string;
}): string {
  const fm = ['---', `rfc: "${spec.rfc}"`, `status: ${spec.status}`];
  if (spec.acceptedDate !== undefined) fm.push(`accepted_date: "${spec.acceptedDate}"`);
  if (spec.acceptedBy !== undefined) fm.push(`accepted_by: ${spec.acceptedBy}`);
  fm.push(
    `created: "${spec.created ?? '2026-12-27'}"`,
    `version: "${spec.version ?? '1.0'}"`,
    'target: v0.0',
    `description: "${spec.title} specification for deterministic governance testing."`,
    'authors:',
    '  - "fixture author"',
    `requires: [${(spec.requires ?? []).map((r) => `"${r}"`).join(', ')}]`,
    `supersedes: [${(spec.supersedes ?? []).map((r) => `"${r}"`).join(', ')}]`,
    `superseded_by: [${(spec.supersededBy ?? []).map((r) => `"${r}"`).join(', ')}]`,
    '---',
  );
  const lines = [
    ...fm,
    '',
    `# RFC-${spec.rfc}: ${spec.title}`,
    '',
    'Versions:',
    '',
    spec.versionsBody ?? `- v${spec.version ?? '1.0'} (2026-12-28) initial fixture specification.`,
    '',
    '## Summary',
    '',
    spec.summaryBody ?? `Summary prose for RFC-${spec.rfc}.`,
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...(spec.reqRows ?? []),
  ];
  if (spec.sourcesBody !== undefined) {
    lines.push('', '## Sources', '', spec.sourcesBody);
  }
  lines.push('');
  return lines.join('\n');
}

function makeRfcsReadme(): string {
  return [
    '# RFCs',
    '',
    'Specification index for synthetic fixture testing.',
    '',
    '| RFC | Title | Status |',
    '| --- | --- | --- |',
    '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
    '| [0001](0001-governance.md) | Unified governance lifecycle | Accepted |',
    '| [0005](0005-agent-harness.md) | Agent harness | Accepted |',
    '| [0011](0011-user-interface.md) | User interface | Accepted |',
    '| [0032](0032-rejected-hook.md) | Hook decision-consistency | Rejected |',
    '| [0034](0034-superseded-spec.md) | Superseded legacy spec | Superseded |',
    '',
    '## Requirement ID ranges',
    '',
    'RFC-0039 (`0039-harness-opencode.md`, `REQ-HOC-001` and up) is reserved for OpenCode harness support.',
    'RFC-0041 (`REQ-ISS-001` to `099`) and RFC-0042 (`REQ-HOK-600` to `649`) are reserved for issue governance.',
    '',
    '| Range | RFC |',
    '| --- | --- |',
    '| `REQ-GOV-001` to `049` | 0000 (process) |',
    '| `REQ-GOV-050` to `149` | 0001 (governance lifecycle) |',
    '| `REQ-HRN-001` to `049`, `170` to `199` | 0005 (shared harness) |',
    '| `REQ-UI-200` to `299` | 0011 (user interface) |',
    '| `REQ-UI-243` to `259` | 0011 (reserved desktop sub-range) |',
    '| `REQ-HOK-400` to `449` | 0032 (Rejected) |',
    '| `REQ-OLD-001` to `049` | 0034 (Superseded) |',
    '| `REQ-HOC-001` and up | 0039 (reserved OpenCode harness) |',
    '| `REQ-ISS-001` to `099` | 0041 (reserved issue governance) |',
    '| `REQ-HOK-600` to `649` | 0042 (reserved issue-preflight) |',
    '',
    '## Reservation history',
    '',
    'Historical reservation notes citing REQ-FAKE-777, D7141-050, and RFI 65ce-88 stay exempt below Requirement ID ranges.',
    '',
  ].join('\n');
}

function makeCleanTree(overrides: Tree = {}): Tree {
  const base: Tree = {
    'package.json': json({
      name: '@viewsesh/fixture',
      version: '0.0.0',
      private: true,
      type: 'module',
      workspaces: ['packages/*', 'tools/*'],
    }),
    '.gitattributes': ALL_GENERATED_GITATTRIBUTES,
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
          requirements: ['REQ-GOV-050', 'REQ-GOV-051', 'REQ-GOV-080'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #424.',
        },
        {
          id: 'F-HRN-001',
          title: 'Harness foundation',
          requirements: ['REQ-HRN-001', 'REQ-HRN-171'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #201.',
        },
        {
          id: 'F-UI-200',
          title: 'Desktop interface',
          requirements: ['REQ-UI-200'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #204.',
        },
        {
          id: 'F-HRN-028',
          title: 'Legacy superseded feature',
          requirements: ['REQ-HRN-028'],
          status: 'superseded',
          tests: [],
          supersededBy: ['F-HRN-001'],
          note: 'Historical entry citing REQ-HRN-028, D7141-050, and RFI 65ce-9.',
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
    'docs/guide.md': [
      '# Governance guide',
      '',
      'Follow [RFC-0001](../rfcs/0001-governance.md#summary), [EX-0001-01](engineering/rfcs/0001-governance-examples.md#ex-0001-01),',
      '[FIG-0001-01](engineering/rfcs/0001-governance-examples.md#fig-0001-01), [REF-0001-01](engineering/rfcs/0001-governance-examples.md#ref-0001-01),',
      'and [TC-0001-01](engineering/rfcs/0001-governance-examples.md#tc-0001-01).',
      'Active identifiers: D1062-001, P25, REQ-GOV-050, F-GOV-003, RFC-0001.',
      '',
    ].join('\n'),
    'docs/engineering/357-baseline.md': [
      '# 357 baseline snapshot',
      '',
      'Historical prose snapshot linking [Replacements](357-replacements.csv) and [plan](../plans/357-rfc-consolidation.md).',
      'Historical tokens D7141-050, REQ-FAKE-555, RFI 7141-55, and Option A remain immutable here.',
      '',
    ].join('\n'),
    'docs/engineering/357-consolidation-report.md': [
      '# 357 consolidation report',
      '',
      'Immutable prose snapshot citing [Endpoints](357-endpoints.csv) and RFI 8326-7.',
      '',
    ].join('\n'),
    'docs/engineering/rfc-summary.md': [
      '<!-- Generated file marked linguist-generated=true -->',
      '',
      '# RFC summary',
      '',
      'Generated content with REQ-FAKE-888 and RFI 8888-1 must be skipped.',
      '',
    ].join('\n'),
    'docs/engineering/rfcs/0001-governance-examples.md': [
      '# RFC-0001 Examples',
      '',
      '## FIG-0001-01',
      '',
      'Figure example.',
      '',
      '## EX-0001-01',
      '',
      'Worked example.',
      '',
      '## REF-0001-01',
      '',
      'Reference table.',
      '',
      '## TC-0001-01',
      '',
      'Verification case.',
      '',
    ].join('\n'),
    'docs/engineering/rfcs/0001-governance-test-plan.md': [
      '# RFC-0001 Test plan',
      '',
      '## TC-0001-02',
      '',
      '| Case | Proves |',
      '| --- | --- |',
      '| Active check for `REQ-GOV-050` | REQ-GOV-050 |',
      '| Superseded by REQ-GOV-050: historical row mentioning REQ-HRN-028, D7141-050, and RFI 65ce-5 | REQ-GOV-050 |',
      '',
    ].join('\n'),
    'docs/engineering/rfcs/0001-governance-history.md': [
      '# RFC-0001 History',
      '',
      'Immutable archive citing D7141-050, REQ-FAKE-111, RFI 7141-11, and Option A.',
      '',
    ].join('\n'),
    'docs/engineering/rfcs/0032-rejected-hook-reference.md': [
      '# RFC-0032 Reference',
      '',
      'Companion supplement of a Rejected RFC citing REQ-HOK-400, REQ-FAKE-332, and RFI 7141-32.',
      '',
    ].join('\n'),
    'docs/engineering/rfcs/0034-superseded-spec-examples.md': [
      '# RFC-0034 Examples',
      '',
      'Companion supplement of a Superseded RFC citing REQ-OLD-001, REQ-FAKE-334, and RFI 7141-34.',
      '',
    ].join('\n'),
    'rfcs/README.md': makeRfcsReadme(),
    'rfcs/TEMPLATE.md': ['# RFC-NNNN: Template title', '', 'Template placeholder citing REQ-FAKE-000, D7141-050, RFI 0000-1, and Option A.', ''].join('\n'),
    'rfcs/0000-rfc-process.md': makeRfc({
      rfc: '0000',
      title: 'RFC-lite process',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      versionsBody: '- v1.0 (2026-12-28) notes historical D7141-050, REQ-GOV-004, and RFI 7141-1.',
      reqRows: [
        '| REQ-GOV-001 | Requirements shall be written before code (`D7141-001`). [example] | v0.0 |',
        '| REQ-GOV-004 | Superseded by REQ-GOV-001 (`D1062-001`, replacing D7141-050 and RFI 7141-4). [example] | v0.0 |',
      ],
      sourcesBody: '- S1: Historical source citing D7141-050, REQ-FAKE-404, and RFI 7141-2.',
    }),
    'rfcs/0001-governance.md': makeRfc({
      rfc: '0001',
      title: 'Unified governance lifecycle',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      requires: ['0000'],
      supersedes: ['0034'],
      reqRows: [
        '| REQ-GOV-050 | Principles stay standalone (`D2ffd-002`). [example] | v0.0 |',
        '| REQ-GOV-051 | Decisions stay well-formed (`D8efc-001`). [property] | v0.0 |',
        '| REQ-GOV-080 | Reference checker runs offline (`D1062-001`). [example] [environment] | v0.0 |',
      ],
    }),
    'rfcs/0005-agent-harness.md': makeRfc({
      rfc: '0005',
      title: 'Agent harness',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      requires: ['0000'],
      reqRows: [
        '| REQ-HRN-001 | Harness artifacts sync from one source (`D7141-001`). [example] | v0.0 |',
        '| REQ-HRN-028 | Superseded by REQ-HRN-001 (`D2ffd-002`). [example] | v0.0 |',
        '| REQ-HRN-171 | Active amendment requirement (`D2ffd-002`). [example] | v0.0 |',
      ],
    }),
    'rfcs/0011-user-interface.md': makeRfc({
      rfc: '0011',
      title: 'User interface',
      status: 'Accepted',
      acceptedDate: '2026-12-28',
      acceptedBy: 'D1062-002',
      requires: ['0000'],
      reqRows: ['| REQ-UI-200 | Render transcripts safely (`D7141-001`). [example] | v0.1 |'],
    }),
    'rfcs/0032-rejected-hook.md': makeRfc({
      rfc: '0032',
      title: 'Hook decision-consistency',
      status: 'Rejected',
      requires: ['0000'],
      summaryBody: 'Rejected proposal mentioning REQ-FAKE-320 and RFI 7141-32.',
      reqRows: ['| REQ-HOK-400 | Legacy rejected hook check (`D7141-050`). [example] | v0.0 |'],
    }),
    'rfcs/0034-superseded-spec.md': makeRfc({
      rfc: '0034',
      title: 'Superseded legacy spec',
      status: 'Superseded',
      acceptedDate: '2026-12-27',
      acceptedBy: 'D2ffd-001',
      requires: ['0000'],
      supersededBy: ['0001'],
      summaryBody: 'Superseded spec mentioning REQ-FAKE-340 and RFI 7141-34.',
      reqRows: ['| REQ-OLD-001 | Legacy superseded requirement (`D7141-050`). [example] | v0.0 |'],
    }),
    'tools/sample/package.json': json({ name: '@viewsesh/sample', version: '0.0.0', private: true, type: 'module' }),
    'tools/sample/src/helper.ts': '// Active helper citing REQ-GOV-050 and D1062-001.\nexport const SAMPLE_FIXTURE = "Option A TBD";\n',
    'tools/sample/test/sample.test.ts': [
      "import test from 'node:test';",
      "test('REQ-GOV-001 sample test', () => {",
      "  const synthetic = 'REQ-FAKE-999 RFI 7141-82 Option A TBD D7141-050';",
      '  void synthetic;',
      '});',
      '',
    ].join('\n'),
  };
  return { ...base, ...overrides };
}

// ============================================================================
// REQ-GOV-050: Standalone docs/design-principles.md
// ============================================================================

test('REQ-GOV-050 standalone design-principles passes clean and rejects parenthetical decision citations, stale header IDs, and nonexistent IDs', (t) => {
  const cleanRoot = fixtureRepo(t, makeCleanTree());
  const cleanRes = runDocRefs({ root: cleanRoot, files: ['docs/design-principles.md'] });
  assert.equal(cleanRes.exitCode, 0, `expected clean design-principles exit 0; stderr=${cleanRes.stderr}`);
  assert.equal(cleanRes.envelope.blockingCount, 0);
  assert.deepEqual(cleanRes.envelope.findings, []);

  // Negative control 1: parenthetical (D*) citation inside P1 body
  const p1Root = fixtureRepo(
    t,
    makeCleanTree({
      'docs/design-principles.md': makeDesignPrinciples({ p1Extra: '(D2ffd-001)' }),
    }),
  );
  const p1Res = runDocRefs({ root: p1Root, files: ['docs/design-principles.md'] });
  assert.equal(p1Res.exitCode, 1, 'parenthetical (D*) inside P1 must exit 1');
  assert.ok(
    p1Res.envelope.findings.some((f) => f.rule === 'design-principles-citation' && f.severity === 'error' && f.file === 'docs/design-principles.md'),
    `expected design-principles-citation finding; got ${JSON.stringify(p1Res.envelope.findings)}`,
  );
  assertActionableBlock(p1Res.stderr, 'REQ-GOV-050 P1 citation');

  // Negative control 2: parenthetical multi-decision citation inside P25 body
  const p25Root = fixtureRepo(
    t,
    makeCleanTree({
      'docs/design-principles.md': makeDesignPrinciples({ p25Extra: '(D7141-001, D2ffd-002)' }),
    }),
  );
  const p25Res = runDocRefs({ root: p25Root, files: ['docs/design-principles.md'] });
  assert.equal(p25Res.exitCode, 1, 'parenthetical (D*) inside P25 must exit 1');
  assert.ok(
    p25Res.envelope.findings.some((f) => f.rule === 'design-principles-citation' && f.severity === 'error'),
    `expected design-principles-citation finding on P25; got ${JSON.stringify(p25Res.envelope.findings)}`,
  );

  // Negative control 3: superseded D* ID in docs/design-principles.md version header (excluded from changelog exemption)
  const staleHdrRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/design-principles.md': makeDesignPrinciples({
        versionHeader: 'v1.1 (2026-12-28, M1062-005) cites stale `D7141-050` in latest header.',
      }),
    }),
  );
  const staleHdrRes = runDocRefs({ root: staleHdrRoot, files: ['docs/design-principles.md'] });
  assert.equal(staleHdrRes.exitCode, 1, 'superseded D* in design-principles version header must exit 1');
  assert.ok(
    staleHdrRes.envelope.findings.some((f) => f.rule === 'superseded-decision' && f.severity === 'error' && f.token === 'D7141-050'),
    `expected superseded-decision finding in design-principles header; got ${JSON.stringify(staleHdrRes.envelope.findings)}`,
  );

  // Negative control 4: nonexistent D* ID in docs/design-principles.md
  const missingIdRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/design-principles.md': makeDesignPrinciples({
        versionHeader: 'v1.2 (2026-12-28, M1062-005) cites nonexistent `D9999-999`.',
      }),
    }),
  );
  const missingIdRes = runDocRefs({ root: missingIdRoot, files: ['docs/design-principles.md'] });
  assert.equal(missingIdRes.exitCode, 1, 'nonexistent D* in design-principles must exit 1');
  assert.ok(
    missingIdRes.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.severity === 'error' && f.token === 'D9999-999'),
    `expected nonexistent-id finding; got ${JSON.stringify(missingIdRes.envelope.findings)}`,
  );
});

// ============================================================================
// REQ-GOV-055: Retired 357 CSV ledger files and active links
// ============================================================================

test('REQ-GOV-055 clean repo with retained 357 prose snapshots passes while planted 357 CSV files and active links fail', (t) => {
  const cleanRoot = fixtureRepo(t, makeCleanTree());
  const cleanRes = runDocRefs({ root: cleanRoot, all: true });
  assert.equal(cleanRes.exitCode, 0, `expected clean audit:refs exit 0 with preserved 357 prose snapshots; stderr=${cleanRes.stderr}`);
  assert.equal(cleanRes.envelope.blockingCount, 0);

  // Negative control 1: planted tracked retired CSV ledger
  const csvRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/engineering/357-replacements.csv': 'From,To\nREQ-HRN-028,REQ-HRN-001\n',
    }),
  );
  const csvRes = runDocRefs({ root: csvRoot, all: true });
  assert.equal(csvRes.exitCode, 1, 'planted 357-*.csv file must fail audit:refs with exit 1');
  assert.ok(
    csvRes.envelope.findings.some((f) => f.rule === 'retired-csv-file' && f.severity === 'error' && f.file === 'docs/engineering/357-replacements.csv'),
    `expected retired-csv-file finding; got ${JSON.stringify(csvRes.envelope.findings)}`,
  );
  assertActionableBlock(csvRes.stderr, 'REQ-GOV-055 retired CSV file');

  // Negative control 2: active non-archive Markdown link to retired CSV ledger
  const linkRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/guide.md': '# Guide\n\nSee [Replacements](engineering/357-replacements.csv) for old rows.\n',
    }),
  );
  const linkRes = runDocRefs({ root: linkRoot, files: ['docs/guide.md'] });
  assert.equal(linkRes.exitCode, 1, 'active non-archive link to 357-*.csv must exit 1');
  assert.ok(
    linkRes.envelope.findings.some((f) => f.rule === 'retired-csv-link' && f.severity === 'error' && f.file === 'docs/guide.md'),
    `expected retired-csv-link finding; got ${JSON.stringify(linkRes.envelope.findings)}`,
  );
  assertActionableBlock(linkRes.stderr, 'REQ-GOV-055 active CSV link');
});

// ============================================================================
// REQ-GOV-080: Zero-dep boundary, CLI flags, scope, caps, containment, environment
// ============================================================================

test('REQ-GOV-080 zero-dependency import boundary forbids yaml, workflows.ts, and third-party packages while exposing constants and help', () => {
  assert.equal(ACTIVE_TEXT_MAX_BYTES, 1_048_576);
  assert.equal(DECISIONS_MAX_BYTES, 4_194_304);
  assert.equal(DECISIONS_WARN_BYTES, 768_000);

  const src = fs.readFileSync(DOC_REFS_SRC, 'utf8');
  const specifiers: string[] = [];
  for (const m of src.matchAll(/\b(?:import|export)\s+(?:type\s+)?[\s\S]*?\bfrom\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(m[1]);
  }
  for (const m of src.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(m[1]);
  }
  assert.ok(specifiers.length > 0, 'doc-refs.ts must have at least one Node built-in import');
  for (const spec of specifiers) {
    const allowed = spec.startsWith('node:') || spec === './repo.ts' || spec.startsWith('../../governance/src/');
    assert.equal(allowed, true, `disallowed import "${spec}" in doc-refs.ts (must use Node built-ins, ./repo.ts, or ../../governance/src/* only)`);
    assert.equal(spec.includes('yaml'), false, 'doc-refs.ts must never import yaml');
    assert.equal(spec.includes('workflows'), false, 'doc-refs.ts must never import workflows.ts');
  }

  const help = captureCli(['--help']);
  assert.equal(help.code, 0, '--help must exit 0');
  assert.equal(help.stderr, '');
  assert.match(help.stdout, /--all/);
  assert.match(help.stdout, /--staged/);
  assert.match(help.stdout, /--diff/);
  assert.match(help.stdout, /--strict/);
  assert.match(help.stdout, /--json/);
  assert.match(help.stdout, /--root/);
});

test('REQ-GOV-080 CLI flag matrix, mode conflicts, split-endpoint diff validation, and error exit codes', (t) => {
  const root = fixtureRepo(t, makeCleanTree());

  // -h exits 0 with usage on stdout
  const shortHelp = captureCli(['-h']);
  assert.equal(shortHelp.code, 0);
  assert.notEqual(shortHelp.stdout.trim(), '');
  assert.equal(shortHelp.stderr, '');

  // Usage errors (exit 2, empty stdout, Found:/Fix:/Retest: on stderr)
  const usageCases: Array<{ label: string; argv: string[] }> = [
    { label: 'zero targets', argv: ['--root', root] },
    { label: 'unknown flag', argv: ['--root', root, '--unknown-flag'] },
    { label: 'mix --all and --staged', argv: ['--root', root, '--all', '--staged'] },
    { label: 'mix --all and positional file', argv: ['--root', root, '--all', 'docs/guide.md'] },
    { label: 'mix --staged and --diff', argv: ['--root', root, '--staged', '--diff', 'HEAD~1..HEAD'] },
    { label: 'mix --diff and positional file', argv: ['--root', root, '--diff', 'HEAD~1..HEAD', 'docs/guide.md'] },
    { label: 'missing --diff value', argv: ['--root', root, '--diff'] },
    { label: 'missing --root value', argv: ['--root'] },
    { label: 'diff leading dash on head', argv: ['--root', root, '--diff', 'main..--output=/tmp/pwn'] },
    { label: 'diff leading dash on base', argv: ['--root', root, '--diff', '--all..HEAD'] },
    { label: 'diff empty head endpoint', argv: ['--root', root, '--diff', 'main..'] },
    { label: 'diff empty base endpoint', argv: ['--root', root, '--diff', '..HEAD'] },
    { label: 'diff missing separator', argv: ['--root', root, '--diff', 'HEAD'] },
    { label: 'diff multiple separators', argv: ['--root', root, '--diff', 'a..b..c'] },
    { label: 'diff whitespace in endpoint', argv: ['--root', root, '--diff', 'main..bad ref'] },
    { label: 'diff control char in endpoint', argv: ['--root', root, '--diff', 'main..bad\x00ref'] },
    { label: 'diff equals-syntax invalid endpoint', argv: ['--root', root, '--diff=main..--exec=1'] },
  ];
  for (const c of usageCases) {
    const res = captureCli(c.argv);
    assert.equal(res.code, 2, `${c.label}: expected exit 2; got ${res.code} (stderr=${res.stderr})`);
    assert.equal(res.stdout, '', `${c.label}: expected empty stdout on exit 2`);
    assertActionableBlock(res.stderr, `REQ-GOV-080 usage (${c.label})`);
  }

  // Exit 3 internal/I/O/Git errors
  const missingRoot = path.join(os.tmpdir(), `viewsesh-missing-root-${Date.now()}`);
  const badRootRes = captureCli(['--root', missingRoot, '--all']);
  assert.equal(badRootRes.code, 3, 'nonexistent --root must exit 3');
  assert.equal(badRootRes.stdout, '');
  assertActionableBlock(badRootRes.stderr, 'REQ-GOV-080 nonexistent root');

  const badRefRes = captureCli(['--root', root, '--diff', 'nonexistent_base_ref..HEAD']);
  assert.equal(badRefRes.code, 3, 'unresolvable git ref in --diff must exit 3');
  assert.equal(badRefRes.stdout, '');
  assertActionableBlock(badRefRes.stderr, 'REQ-GOV-080 unresolvable git ref');

  // Negative control: invalid UTF-8 file exits 3 with empty stdout, sanitized repo-relative Found/Fix/Retest stderr, and zero raw payload or host path echo
  const invalidUtf8Payload = Buffer.concat([Buffer.from('# Invalid UTF-8 '), Buffer.from([0xff, 0xfe]), Buffer.from(' RAW-INVALID-UTF8-SECRET-PAYLOAD\n')]);
  const invalidUtf8Root = fixtureRepo(t, makeCleanTree({ 'docs/bad-utf8.md': invalidUtf8Payload }));
  for (const [label, argv] of [
    ['invalid-utf8 text', ['--root', invalidUtf8Root, 'docs/bad-utf8.md']],
    ['invalid-utf8 json', ['--root', invalidUtf8Root, '--json', 'docs/bad-utf8.md']],
  ] as const) {
    const res = captureCli(argv);
    assert.equal(res.code, 3, `${label}: invalid UTF-8 must exit 3; got ${res.code}`);
    assert.equal(res.stdout, '', `${label}: exit 3 must leave stdout empty`);
    assertActionableBlock(res.stderr, `REQ-GOV-080 ${label}`);
    assert.ok(res.stderr.includes('docs/bad-utf8.md'), `${label}: stderr must name repo-relative docs/bad-utf8.md; got:\n${res.stderr}`);
    assert.ok(res.stderr.includes('[invalid-utf8]'), `${label}: stderr must name [invalid-utf8] rule; got:\n${res.stderr}`);
    assert.match(res.stderr, /invalid UTF-8/i, `${label}: stderr must state invalid UTF-8 reason; got:\n${res.stderr}`);
    assert.match(res.stderr, /re-encod|valid UTF-8/i, `${label}: stderr must state re-encode remediation; got:\n${res.stderr}`);
    assert.ok(res.stderr.includes('npm run check:refs -- docs/bad-utf8.md'), `${label}: stderr must include Retest command; got:\n${res.stderr}`);
    assert.equal(res.stderr.includes(invalidUtf8Root), false, `${label}: stderr must not leak host repository path`);
    assert.equal(res.stderr.includes(os.homedir()), false, `${label}: stderr must not leak home directory`);
    assert.equal(res.stderr.includes('RAW-INVALID-UTF8-SECRET-PAYLOAD'), false, `${label}: stderr must not echo raw file payload`);
    assertNoDisallowedPerLine(res.stderr, `REQ-GOV-080 ${label} stderr`);
  }
  const invalidUtf8Proc = runCliProc(DOC_REFS_SRC, invalidUtf8Root, ['--root', invalidUtf8Root, 'docs/bad-utf8.md']);
  assert.equal(invalidUtf8Proc.status, 3, 'subprocess invalid-utf8 must exit 3');
  assert.equal(invalidUtf8Proc.stdout, '', 'subprocess invalid-utf8 must leave stdout empty');
  assertActionableBlock(invalidUtf8Proc.stderr, 'REQ-GOV-080 subprocess invalid-utf8');
  assert.ok(invalidUtf8Proc.stderr.includes('docs/bad-utf8.md'));
  assert.equal(invalidUtf8Proc.stderr.includes(invalidUtf8Root), false);
  assert.equal(invalidUtf8Proc.stderr.includes('RAW-INVALID-UTF8-SECRET-PAYLOAD'), false);

  // Negative control: explicit missing-file target exits 3 with empty stdout, sanitized repo-relative Found/Fix/Retest stderr, and zero host path leak
  for (const [label, argv] of [
    ['explicit missing-file text', ['--root', root, 'docs/does-not-exist.md']],
    ['explicit missing-file json', ['--root', root, '--json', 'docs/does-not-exist.md']],
  ] as const) {
    const res = captureCli(argv);
    assert.equal(res.code, 3, `${label}: missing explicit file must exit 3; got ${res.code}`);
    assert.equal(res.stdout, '', `${label}: exit 3 must leave stdout empty`);
    assertActionableBlock(res.stderr, `REQ-GOV-080 ${label}`);
    assert.ok(res.stderr.includes('docs/does-not-exist.md'), `${label}: stderr must name repo-relative docs/does-not-exist.md; got:\n${res.stderr}`);
    assert.ok(res.stderr.includes('[missing-file]'), `${label}: stderr must name [missing-file] rule; got:\n${res.stderr}`);
    assert.match(res.stderr, /does not exist/i, `${label}: stderr must state missing-file reason; got:\n${res.stderr}`);
    assert.match(res.stderr, /verifies the path|reruns/i, `${label}: stderr must state verification remediation; got:\n${res.stderr}`);
    assert.ok(res.stderr.includes('npm run check:refs -- docs/does-not-exist.md'), `${label}: stderr must include Retest command; got:\n${res.stderr}`);
    assert.equal(res.stderr.includes(root), false, `${label}: stderr must not leak host repository path`);
    assert.equal(res.stderr.includes(os.homedir()), false, `${label}: stderr must not leak home directory`);
    assertNoDisallowedPerLine(res.stderr, `REQ-GOV-080 ${label} stderr`);
  }
  const missingHostileRes = captureCli(['--root', root, 'docs/missing-\u202E-target.md']);
  assert.equal(missingHostileRes.code, 3, 'missing explicit file with disallowed bidi code point must exit 3');
  assert.equal(missingHostileRes.stdout, '');
  assertActionableBlock(missingHostileRes.stderr, 'REQ-GOV-080 missing-file bidi sanitization');
  assert.ok(missingHostileRes.stderr.includes('[missing-file]'));
  assert.equal(missingHostileRes.stderr.includes(root), false);
  assertNoDisallowedPerLine(missingHostileRes.stderr, 'REQ-GOV-080 missing-file bidi stderr');

  const missingProc = runCliProc(DOC_REFS_SRC, root, ['--root', root, 'docs/does-not-exist.md']);
  assert.equal(missingProc.status, 3, 'subprocess explicit missing-file must exit 3');
  assert.equal(missingProc.stdout, '', 'subprocess explicit missing-file must leave stdout empty');
  assertActionableBlock(missingProc.stderr, 'REQ-GOV-080 subprocess explicit missing-file');
  assert.ok(missingProc.stderr.includes('docs/does-not-exist.md'));
  assert.equal(missingProc.stderr.includes(root), false);
});

test('REQ-GOV-080 scanning scope skips linguist-generated, .scratch, macOS metadata, binaries with count, and test string literals while checking TS comments, test titles, and features.json', (t) => {
  const binaryPayload = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01, 0x02, 0x03]), Buffer.from('RAW-BINARY-SECRET-PAYLOAD')]);
  const root = fixtureRepo(
    t,
    makeCleanTree({
      'docs/sample.bin': binaryPayload,
      '.DS_Store': binaryPayload,
      'docs/._guide.md': binaryPayload,
    }),
    {
      '.scratch/session-temp/notes.md': '# Scratch\n\nREQ-FAKE-999 RFI 7141-99 Option A\n',
    },
  );

  const auditRes = runDocRefs({ root, all: true });
  assert.equal(auditRes.exitCode, 0, `expected clean audit with binary/metadata/generated skips; stderr=${auditRes.stderr}`);
  assert.equal(auditRes.envelope.command, 'audit:refs');
  assert.ok(auditRes.envelope.filesScanned > 0, 'filesScanned must count scanned active files');
  assert.ok(auditRes.envelope.filesSkippedBinary >= 1, `expected filesSkippedBinary >= 1; got ${auditRes.envelope.filesSkippedBinary}`);
  assert.equal(auditRes.envelope.filesSkippedBinary, 1, `expected exactly 1 skipped binary file; got ${auditRes.envelope.filesSkippedBinary}`);
  assert.match(auditRes.stdout, /binary/i, 'non-JSON stdout must report skipped binary count per REQ-HRN-071');
  assert.match(auditRes.stdout, /Notice:\s+skipped 1 binary file\(s\)/, `non-JSON stdout must report exact skipped binary count; got:\n${auditRes.stdout}`);
  assert.match(auditRes.stdout, /NUL byte in first 8 KiB/, `binary notice must state NUL-byte detection reason; got:\n${auditRes.stdout}`);
  assert.match(
    auditRes.stdout,
    /confirm binary files belong outside active text documentation/i,
    `binary notice must state operator action; got:\n${auditRes.stdout}`,
  );
  assert.equal(auditRes.stdout.includes('RAW-BINARY-SECRET-PAYLOAD'), false, 'binary notice stdout must not echo raw binary payload');
  assert.equal(auditRes.stderr.includes('RAW-BINARY-SECRET-PAYLOAD'), false, 'binary notice stderr must not echo raw binary payload');
  assert.equal(auditRes.stdout.includes(root), false, 'binary notice stdout must not leak host repository path');
  assertNoDisallowedPerLine(auditRes.stdout, 'REQ-GOV-080 binary notice stdout');

  // Targeted multi-file scan reports exact filesScanned count
  const twoFileRes = runDocRefs({ root, files: ['docs/guide.md', 'README.md'] });
  assert.equal(twoFileRes.exitCode, 0);
  assert.equal(twoFileRes.envelope.command, 'check:refs');
  assert.equal(twoFileRes.envelope.filesScanned, 2);

  // Negative control 1: TS comment outside string literal citing nonexistent REQ-* fails
  const tsCommentRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/sample/src/helper.ts': '// Tracks nonexistent REQ-FAKE-999 in a source comment.\nexport const ok = 1;\n',
    }),
  );
  const tsCommentRes = runDocRefs({ root: tsCommentRoot, files: ['tools/sample/src/helper.ts'] });
  assert.equal(tsCommentRes.exitCode, 1, 'nonexistent REQ-* in TS comment must exit 1');
  assert.ok(
    tsCommentRes.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-999'),
    `expected nonexistent-id in TS comment; got ${JSON.stringify(tsCommentRes.envelope.findings)}`,
  );

  // Negative control 2: leading test-title ID citing nonexistent REQ-* fails via trace.ts lexer
  const tsTitleRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/sample/test/sample.test.ts': "import test from 'node:test';\ntest('REQ-FAKE-999 unknown requirement title', () => {});\n",
    }),
  );
  const tsTitleRes = runDocRefs({ root: tsTitleRoot, files: ['tools/sample/test/sample.test.ts'] });
  assert.equal(tsTitleRes.exitCode, 1, 'nonexistent leading test-title REQ-* must exit 1');
  assert.ok(
    tsTitleRes.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-999'),
    `expected nonexistent-id in leading test title; got ${JSON.stringify(tsTitleRes.envelope.findings)}`,
  );

  // Negative control 3: invalid docs/features.json schema entry fails structurally
  const badFeatureRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/features.json': json({
        features: [{ id: 'F-GOV-001', title: 'Bad status', requirements: ['REQ-GOV-001'], status: 'archived', tests: [] }],
      }),
    }),
  );
  const badFeatureRes = runDocRefs({ root: badFeatureRoot, files: ['docs/features.json'] });
  assert.equal(badFeatureRes.exitCode, 1, 'invalid features.json status must exit 1');
  assert.ok(
    badFeatureRes.envelope.findings.some((f) => f.rule === 'feature-schema' && f.severity === 'error'),
    `expected feature-schema finding; got ${JSON.stringify(badFeatureRes.envelope.findings)}`,
  );
});

test('REQ-GOV-080 file size caps enforce 1 MiB active fail-closed, 4 MiB decisions cap, and 750 KiB decisions advisory notice', (t) => {
  // Exact 1 MiB active text file passes
  const exactPayload = `${'# Exact cap\n\n'}${'a'.repeat(ACTIVE_TEXT_MAX_BYTES - '# Exact cap\n\n'.length)}`;
  assert.equal(Buffer.byteLength(exactPayload, 'utf8'), ACTIVE_TEXT_MAX_BYTES);
  const exactRoot = fixtureRepo(t, makeCleanTree({ 'docs/exact-cap.md': exactPayload }));
  const exactRes = runDocRefs({ root: exactRoot, files: ['docs/exact-cap.md'] });
  assert.equal(exactRes.exitCode, 0, `file at exact 1 MiB cap must exit 0; stderr=${exactRes.stderr}`);

  // 1 MiB + 1 byte active text file fails closed with exit 1
  const overPayload = `${exactPayload}x`;
  assert.equal(Buffer.byteLength(overPayload, 'utf8'), ACTIVE_TEXT_MAX_BYTES + 1);
  const overRoot = fixtureRepo(t, makeCleanTree({ 'docs/over-cap.md': overPayload }));
  const overRes = runDocRefs({ root: overRoot, files: ['docs/over-cap.md'] });
  assert.equal(overRes.exitCode, 1, 'active text file > 1 MiB must exit 1');
  assert.ok(
    overRes.envelope.findings.some((f) => f.rule === 'file-too-large' && f.severity === 'error' && f.file === 'docs/over-cap.md'),
    `expected file-too-large finding; got ${JSON.stringify(overRes.envelope.findings)}`,
  );
  assertActionableBlock(overRes.stderr, 'REQ-GOV-080 >1 MiB active file');

  // docs/decisions.md > 750 KiB (768,000 bytes) and <= 4 MiB emits advisory notice (exit 0)
  const fillerChunk = 'Archived governance policy statement for size testing without forbidden tokens. '.repeat(500).trim();
  const warnRows: string[] = [];
  for (let i = 1; i <= 22; i += 1) {
    const id = `D0001-${String(i).padStart(3, '0')}`;
    warnRows.push(`| ${id} | ${fillerChunk} | 2026-12-07 | commander | historical log | | |`);
  }
  const baseDecisions = makeDecisionsMd();
  const tableHeaderMarker = '| D7141-001 |';
  const warnDecisions = baseDecisions.replace(tableHeaderMarker, `${warnRows.join('\n')}\n${tableHeaderMarker}`);
  assert.ok(Buffer.byteLength(warnDecisions, 'utf8') > DECISIONS_WARN_BYTES, 'fixture decisions.md must exceed 750 KiB');
  assert.ok(Buffer.byteLength(warnDecisions, 'utf8') <= DECISIONS_MAX_BYTES, 'fixture decisions.md must stay <= 4 MiB');

  const warnRoot = fixtureRepo(t, makeCleanTree({ 'docs/decisions.md': warnDecisions }));
  const warnRes = runDocRefs({ root: warnRoot, files: ['docs/decisions.md'] });
  assert.equal(warnRes.exitCode, 0, `docs/decisions.md between 750 KiB and 4 MiB must exit 0; stderr=${warnRes.stderr}`);
  assert.equal(warnRes.envelope.blockingCount, 0);
  const notice = warnRes.envelope.findings.find((f) => f.rule === 'decisions-size-notice' && f.severity === 'warning');
  assert.ok(notice !== undefined, `expected decisions-size-notice warning; got ${JSON.stringify(warnRes.envelope.findings)}`);
  assert.match(notice.fix, /session commander/i, 'decisions-size-notice must name session commander as owner');
  assert.match(notice.fix, /shard|archive/i, 'decisions-size-notice must direct filing sharding/archive issue');
  assert.equal(notice.retest, 'npm run check:refs -- docs/decisions.md');
  assertActionableBlock(warnRes.stdout, 'REQ-GOV-080 750 KiB decisions notice');

  // docs/decisions.md > 4 MiB fails closed with exit 1
  const hugeRows: string[] = [];
  for (let i = 1; i <= 115; i += 1) {
    const id = `D0002-${String(i).padStart(3, '0')}`;
    hugeRows.push(`| ${id} | ${fillerChunk} | 2026-12-07 | commander | historical log | | |`);
  }
  const hugeDecisions = baseDecisions.replace(tableHeaderMarker, `${hugeRows.join('\n')}\n${tableHeaderMarker}`);
  assert.ok(Buffer.byteLength(hugeDecisions, 'utf8') > DECISIONS_MAX_BYTES, 'fixture decisions.md must exceed 4 MiB');
  const hugeRoot = fixtureRepo(t, makeCleanTree({ 'docs/decisions.md': hugeDecisions }));
  const hugeRes = runDocRefs({ root: hugeRoot, files: ['docs/decisions.md'] });
  assert.equal(hugeRes.exitCode, 1, 'docs/decisions.md > 4 MiB must exit 1');
  assert.ok(
    hugeRes.envelope.findings.some((f) => f.rule === 'file-too-large' && f.severity === 'error' && f.file === 'docs/decisions.md'),
    `expected file-too-large on >4 MiB decisions.md; got ${JSON.stringify(hugeRes.envelope.findings)}`,
  );
});

test('REQ-GOV-080 realpath containment and component-wise non-symlink regular-file enforcement', (t) => {
  const root = fixtureRepo(t, makeCleanTree());
  const outsideDir = tempDir(t, 'viewsesh-doc-refs-outside-');
  const outsideFile = path.join(outsideDir, 'outside.md');
  fs.writeFileSync(outsideFile, '# Outside\n\nExternal file.\n', 'utf8');

  // Leaf symlink inside repo
  const leafLink = path.join(root, 'docs', 'leaf-link.md');
  createCrossOsLink(path.join(root, 'docs', 'guide.md'), path.join(root, 'docs'), leafLink);
  const leafRes = runDocRefs({ root, files: ['docs/leaf-link.md'] });
  assert.equal(leafRes.exitCode, 1, 'leaf symlink target must exit 1');
  assert.ok(
    leafRes.envelope.findings.some((f) => f.rule === 'symlink-escape' && f.severity === 'error'),
    `expected symlink-escape on leaf symlink; got ${JSON.stringify(leafRes.envelope.findings)}`,
  );
  assertActionableBlock(leafRes.stderr, 'REQ-GOV-080 leaf symlink');

  // Intermediate directory symlink escaping repo root
  const dirLink = path.join(root, 'docs', 'linked-dir');
  createDirLink(outsideDir, dirLink);
  const interRes = runDocRefs({ root, files: ['docs/linked-dir/outside.md'] });
  assert.equal(interRes.exitCode, 1, 'intermediate symlink directory must exit 1');
  assert.ok(
    interRes.envelope.findings.some((f) => f.rule === 'symlink-escape' && f.severity === 'error'),
    `expected symlink-escape on intermediate dir symlink; got ${JSON.stringify(interRes.envelope.findings)}`,
  );
  assertActionableBlock(interRes.stderr, 'REQ-GOV-080 intermediate symlink');

  // Direct relative path traversal outside repo root
  const escapeRes = runDocRefs({ root, files: ['../outside.md'] });
  assert.equal(escapeRes.exitCode, 1, 'repo-escaping relative path target must exit 1');
  assert.ok(
    escapeRes.envelope.findings.some((f) => f.rule === 'symlink-escape' && f.severity === 'error'),
    `expected symlink-escape on path traversal; got ${JSON.stringify(escapeRes.envelope.findings)}`,
  );
});

test('REQ-GOV-080 environment: real subprocess CLI runs with node_modules absent, staged, diff, leading-dash via --, and inherited GIT_DIR isolation', (t) => {
  // 1. Subprocess run with node_modules/ completely absent (simulates ci.yml guard job)
  const isolated = tempDir(t, 'viewsesh-doc-refs-nomodules-');
  const tree = makeCleanTree({
    'docs/crlf.md': '# CRLF document\r\n\r\nActive reference to REQ-GOV-050 and D1062-001.\r\n',
    'docs/asset.bin': Uint8Array.from([0x00, 0x01, 0x02, 0x03]),
    '-leading-dash.md': '# Leading dash file\n\nCites active REQ-GOV-050.\n',
  });
  git(isolated, ['init', '-q']);
  writeTree(isolated, tree);

  // Copy doc-refs.ts, repo.ts, and all tools/governance/src/*.ts into isolated tree with NO node_modules/
  const isoDocRefs = path.join(isolated, 'tools', 'repo-check', 'src', 'doc-refs.ts');
  const isoRepo = path.join(isolated, 'tools', 'repo-check', 'src', 'repo.ts');
  const isoGovDir = path.join(isolated, 'tools', 'governance', 'src');
  fs.mkdirSync(path.dirname(isoDocRefs), { recursive: true });
  fs.mkdirSync(isoGovDir, { recursive: true });
  fs.copyFileSync(DOC_REFS_SRC, isoDocRefs);
  fs.copyFileSync(REPO_SRC, isoRepo);
  for (const name of fs.readdirSync(GOVERNANCE_SRC_DIR)) {
    if (name.endsWith('.ts')) {
      fs.copyFileSync(path.join(GOVERNANCE_SRC_DIR, name), path.join(isoGovDir, name));
    }
  }
  assert.equal(fs.existsSync(path.join(isolated, 'node_modules')), false, 'isolated temp dir must contain no node_modules');

  // Track fixture files (excluding copied tooling src so we only scan the fixture repo files)
  git(isolated, ['add', '--', ...Object.keys(tree)]);
  git(isolated, ['commit', '-q', '--no-verify', '-m', 'base fixture']);

  // Run with poisoned inherited GIT_DIR and lowercase git_dir to prove case-insensitive /^GIT_/i stripping
  const auditProc = runCliProc(isoDocRefs, isolated, ['--all', '--json', '--root', isolated], {
    GIT_DIR: '/nonexistent/poison-git-dir',
    git_dir: '/nonexistent/poison-lowercase-git-dir',
    GIT_WORK_TREE: '/nonexistent/poison-work-tree',
  });
  assert.equal(auditProc.status, 0, `node_modules-absent audit:refs must exit 0; stderr=${auditProc.stderr}`);
  assert.equal(auditProc.stderr, '', '--json exit 0 must keep stderr empty');
  assert.notEqual(auditProc.stdout.trim(), '', '--json must emit JSON envelope on stdout');
  const auditEnv = JSON.parse(auditProc.stdout) as DocRefsJsonEnvelope;
  assert.equal(auditEnv.schemaVersion, 1);
  assert.equal(auditEnv.command, 'audit:refs');
  assert.equal(auditEnv.blockingCount, 0);
  assert.ok(auditEnv.filesScanned > 0);
  assert.ok(auditEnv.filesSkippedBinary >= 1, 'binary file with NUL in first 8 KiB must be counted');

  // 2. Leading-dash filename passed via --
  const dashClean = runCliProc(isoDocRefs, isolated, ['--root', isolated, '--', '-leading-dash.md']);
  assert.equal(dashClean.status, 0, `leading-dash clean file via -- must exit 0; stderr=${dashClean.stderr}`);

  fs.writeFileSync(path.join(isolated, '-leading-dash.md'), '# Leading dash\n\nCites nonexistent REQ-FAKE-999.\n', 'utf8');
  const dashFail = runCliProc(isoDocRefs, isolated, ['--root', isolated, '--', '-leading-dash.md']);
  assert.equal(dashFail.status, 1, 'leading-dash file with nonexistent ID must exit 1');
  assert.match(dashFail.stderr, /-leading-dash\.md/);
  assertActionableBlock(dashFail.stderr, 'REQ-GOV-080 leading-dash fail');

  // 3. --staged and --diff (both two-dot A..B and three-dot A...B) via real subprocess
  git(isolated, ['add', '--', '-leading-dash.md']);
  const stagedFail = runCliProc(isoDocRefs, isolated, ['--staged', '--json', '--root', isolated]);
  assert.equal(stagedFail.status, 1, '--staged with bad file must exit 1');
  assert.equal(stagedFail.stderr, '');
  const stagedEnv = JSON.parse(stagedFail.stdout) as DocRefsJsonEnvelope;
  assert.equal(stagedEnv.command, 'check:refs');
  assert.ok(stagedEnv.findings.some((f) => f.file === '-leading-dash.md' && f.rule === 'nonexistent-id'));

  const baseSha = git(isolated, ['rev-parse', 'HEAD']);
  git(isolated, ['commit', '-q', '--no-verify', '-m', 'bad ref commit']);
  const headSha = git(isolated, ['rev-parse', 'HEAD']);

  const diffTwoDot = runCliProc(isoDocRefs, isolated, ['--diff', `${baseSha}..${headSha}`, '--json', '--root', isolated]);
  assert.equal(diffTwoDot.status, 1, '--diff base..head must exit 1');
  const diffThreeDot = runCliProc(isoDocRefs, isolated, ['--diff', `${baseSha}...${headSha}`, '--json', '--root', isolated]);
  assert.equal(diffThreeDot.status, 1, '--diff base...head must exit 1');

  // 4. Split-endpoint --diff rejection via real subprocess (exit 2)
  const badDiffProc = runCliProc(isoDocRefs, isolated, ['--diff', 'main..--output=pwn', '--root', isolated]);
  assert.equal(badDiffProc.status, 2, 'split-endpoint invalid --diff must exit 2');
  assert.equal(badDiffProc.stdout, '');
  assertActionableBlock(badDiffProc.stderr, 'REQ-GOV-080 subprocess bad --diff');

  // 5. Intermediate symlink directory rejection via real subprocess (exit 1)
  const outsideDir = tempDir(t, 'viewsesh-doc-refs-proc-out-');
  fs.writeFileSync(path.join(outsideDir, 'note.md'), '# External\n', 'utf8');
  createDirLink(outsideDir, path.join(isolated, 'docs', 'sym-escape'));
  const symProc = runCliProc(isoDocRefs, isolated, ['--root', isolated, '--', 'docs/sym-escape/note.md']);
  assert.equal(symProc.status, 1, 'intermediate symlink dir subprocess must exit 1');
  assertActionableBlock(symProc.stderr, 'REQ-GOV-080 subprocess symlink');
});

// ============================================================================
// REQ-GOV-087 [property]: Nonexistent, Superseded/Retired/Rejected, Reserved,
// Lineage, Closed Exemptions, P25 decisions.md Keying, Changelogs
// ============================================================================

test('REQ-GOV-087 property: nonexistent and superseded/retired/Rejected IDs fail across generated active documents while fences, reserved ranges, lineage syntax, and closed exemptions pass', (t) => {
  const defaultSeed = 40_081;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, rng, pick } = createSeededProp(defaultSeed);

  runWithSeededReplay(seed, () => {
    // Property trials across all 5 ID domains (nonexistent + superseded/retired/Rejected)
    const nonexistentTokens = ['D9999-999', 'P99', 'REQ-FAKE-999', 'REQ-GOV-999', 'F-FAKE-999', 'RFC-0999'];
    const staleExpectations: Array<{ token: string; rule: string; successor?: string }> = [
      { token: 'D7141-050', rule: 'superseded-decision', successor: 'D2ffd-002' },
      { token: 'REQ-HRN-028', rule: 'superseded-req', successor: 'REQ-HRN-001' },
      { token: 'REQ-HOK-400', rule: 'superseded-req' },
      { token: 'REQ-OLD-001', rule: 'superseded-req' },
      { token: 'F-HRN-028', rule: 'superseded-feature', successor: 'F-HRN-001' },
      { token: 'F-OLD-001', rule: 'retired-feature' },
      { token: 'RFC-0034', rule: 'superseded-rfc', successor: 'RFC-0001' },
      { token: 'RFC-0032', rule: 'rejected-rfc' },
    ];

    const baseRoot = fixtureRepo(t, makeCleanTree());
    const trials: Array<{ rel: string; missingTok: string; staleCase: (typeof staleExpectations)[number] }> = [];
    const totalTrials = 104;

    // Cover every deterministic boundary pair across all 6 nonexistent tokens and 8 stale cases first, then randomized combinations to >= 100
    for (let trial = 0; trial < totalTrials; trial += 1) {
      const missingTok =
        trial < nonexistentTokens.length * staleExpectations.length ? nonexistentTokens[Math.floor(trial / staleExpectations.length)] : pick(nonexistentTokens);
      const staleCase =
        trial < nonexistentTokens.length * staleExpectations.length ? staleExpectations[trial % staleExpectations.length] : pick(staleExpectations);
      const nl = (trial < 48 ? trial % 2 === 0 : rng() < 0.5) ? '\n' : '\r\n';
      const wrapMissing = rng() < 0.5 ? `\`${missingTok}\`` : missingTok;
      const wrapStale = rng() < 0.5 ? `\`${staleCase.token}\`` : staleCase.token;
      const doc = [
        `# Generated trial ${trial}`,
        '',
        `Active prose citing ${wrapMissing} and ${wrapStale} alongside valid REQ-GOV-050 and D1062-001.`,
        '',
        '```markdown',
        'Fenced code block citing REQ-FAKE-777, D9999-888, D7141-050, RFC-0032, and F-OLD-001.',
        '```',
        '',
        '~~~text',
        'Tilde fence citing P88, REQ-HRN-028, and RFC-0034.',
        '~~~',
        '',
      ].join(nl);
      const rel = `docs/gen-${String(trial).padStart(3, '0')}.md`;
      fs.writeFileSync(path.join(baseRoot, ...rel.split('/')), doc, 'utf8');
      trials.push({ rel, missingTok, staleCase });
    }

    assert.ok(trials.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const batchRes = runDocRefs({ root: baseRoot, files: trials.map((item) => item.rel) });
    assert.equal(batchRes.exitCode, 1, `${seedTag} generated active documents batch must exit 1`);
    const findingsByFile = new Map<string, DocRefFinding[]>();
    for (const f of batchRes.envelope.findings) {
      const list = findingsByFile.get(f.file) ?? [];
      list.push(f);
      findingsByFile.set(f.file, list);
    }

    for (let trial = 0; trial < trials.length; trial += 1) {
      const { rel, missingTok, staleCase } = trials[trial];
      const fileFindings = findingsByFile.get(rel) ?? [];
      assert.ok(
        fileFindings.some((f) => f.rule === 'nonexistent-id' && f.token === missingTok),
        `${seedTag} trial ${trial}: expected nonexistent-id for ${missingTok}; got ${JSON.stringify(fileFindings)}`,
      );
      const staleHit = fileFindings.find((f) => f.rule === staleCase.rule && f.token === staleCase.token);
      assert.ok(staleHit !== undefined, `${seedTag} trial ${trial}: expected ${staleCase.rule} for ${staleCase.token}; got ${JSON.stringify(fileFindings)}`);
      if (staleCase.successor !== undefined) {
        assert.ok(
          staleHit.fix.includes(staleCase.successor),
          `${seedTag} trial ${trial}: Fix for ${staleCase.token} must name active successor ${staleCase.successor}; got "${staleHit.fix}"`,
        );
      }
      assert.equal(staleHit.retest, `npm run check:refs -- ${rel}`);
      // Ensure fenced tokens were NOT reported
      assert.equal(
        fileFindings.some((f) => f.token === 'REQ-FAKE-777' || f.token === 'D9999-888' || f.token === 'P88'),
        false,
        `${seedTag} trial ${trial}: fenced code block IDs must not be flagged`,
      );
    }

    // Reserved RFC numbers and reserved REQ-<AREA>-<NNN> range starts (EX-0040-03 positive + negative fixtures)
    const reservedOkDoc = [
      '# Reserved ranges',
      '',
      'Reserved RFCs: RFC-0039, RFC-0041, RFC-0042.',
      'Open range: REQ-HOC-001 and up, and backticked `REQ-HOC-001` and up.',
      'Bounded ranges: `REQ-ISS-001` to `099`, `REQ-ISS-001`\u2013`099`, `REQ-HOK-600` to `649`, `REQ-HOK-600`-`649`.',
      'Existing RFC sub-ranges: REQ-UI-243 to 259, `REQ-UI-243` to `259`, REQ-HRN-170 to 199.',
      '',
    ].join('\n');
    fs.writeFileSync(path.join(baseRoot, 'docs', 'reserved-ok.md'), reservedOkDoc, 'utf8');
    const reservedOkRes = runDocRefs({ root: baseRoot, files: ['docs/reserved-ok.md'] });
    assert.equal(reservedOkRes.exitCode, 0, `${seedTag} valid reserved range starts must pass; stderr=${reservedOkRes.stderr}`);

    const reservedBadCases = [
      { name: 'bare unpaired reserved start', text: '# Bad\n\nBare REQ-HOC-001 without range syntax.\n', token: 'REQ-HOC-001' },
      { name: 'unreserved start with range', text: '# Bad\n\nUnreserved REQ-HOC-002 to 099.\n', token: 'REQ-HOC-002' },
      { name: 'nonexistent area with range', text: '# Bad\n\nUnknown REQ-FAKE-999 to 999.\n', token: 'REQ-FAKE-999' },
    ];
    for (const c of reservedBadCases) {
      const rel = 'docs/reserved-bad.md';
      fs.writeFileSync(path.join(baseRoot, ...rel.split('/')), c.text, 'utf8');
      const res = runDocRefs({ root: baseRoot, files: [rel] });
      assert.equal(res.exitCode, 1, `${seedTag} ${c.name}: must exit 1`);
      assert.ok(
        res.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === c.token),
        `${seedTag} ${c.name}: expected nonexistent-id for ${c.token}; got ${JSON.stringify(res.envelope.findings)}`,
      );
    }

    // Automatic lineage syntax (single-line, cross-line within block, optional [, backticks, RFC-NNNN bridge)
    const lineageKeywords = [
      'supersedes D7141-050',
      'superseding\nD2432-002',
      'superseded `REQ-HRN-028`',
      'superseded by\nREQ-HRN-028',
      'replaces RFC-0034 REQ-OLD-001',
      'replacing superseded REQ-HRN-028',
      'replaced `D7141-050`',
      'retires F-OLD-001',
      'retiring\nF-HRN-028',
      'retired F-OLD-001',
      'Rejected [RFC-0032](../rfcs/0032-rejected-hook.md)',
      'folded into\nREQ-HRN-028',
    ];
    const lineageDoc = ['# Lineage examples', '', ...lineageKeywords.flatMap((line) => [line, ''])].join('\n');
    fs.writeFileSync(path.join(baseRoot, 'docs', 'lineage-ok.md'), lineageDoc, 'utf8');
    const lineageOkRes = runDocRefs({ root: baseRoot, files: ['docs/lineage-ok.md'] });
    assert.equal(lineageOkRes.exitCode, 0, `${seedTag} valid automatic lineage syntax must pass; stderr=${lineageOkRes.stderr}`);

    // Negative control: lineage keyword separated by blank line (cross-block) must NOT exempt
    fs.writeFileSync(
      path.join(baseRoot, 'docs', 'lineage-cross-block.md'),
      '# Cross block\n\nThis paragraph says supersedes.\n\nREQ-HRN-028 stands alone.\n',
      'utf8',
    );
    const crossBlockRes = runDocRefs({ root: baseRoot, files: ['docs/lineage-cross-block.md'] });
    assert.equal(crossBlockRes.exitCode, 1, `${seedTag} lineage keyword across block boundary must not exempt REQ-HRN-028`);
    assert.ok(crossBlockRes.envelope.findings.some((f) => f.rule === 'superseded-req' && f.token === 'REQ-HRN-028'));

    // Full closed exemption paths (archives, Rejected/Superseded RFCs + supplements, TEMPLATE, README ranges)
    const exemptRoot = fixtureRepo(
      t,
      makeCleanTree({
        'docs/decisions-history.md': '# History\n\nCites REQ-FAKE-101, D7141-050, and RFI 7141-10.\n',
        'docs/research/README-history.md': '# Research history\n\nCites REQ-FAKE-102 and D7141-050.\n',
        'docs/engineering/tool-evaluations/README-history.md': '# Eval history\n\nCites REQ-FAKE-103 and D7141-050.\n',
        'docs/progress-history/2026-12.md': '# Progress archive\n\nCites REQ-FAKE-104 and D7141-050.\n',
        'docs/research/2ffd-1-note.md': '# Research note\n\nCites REQ-FAKE-105 and D7141-050.\n',
        'docs/plans/completed/357-archive.md': '# Completed plan\n\nCites REQ-FAKE-106 and D7141-050.\n',
        'docs/engineering/reviews/rfcs/REV-0001-01.md': '# Review archive\n\nCites REQ-FAKE-107 and D7141-050.\n',
      }),
    );
    const exemptRes = runDocRefs({ root: exemptRoot, all: true });
    assert.equal(exemptRes.exitCode, 0, `${seedTag} all closed exemption paths must pass audit:refs; stderr=${exemptRes.stderr}`);
  });
});

test('REQ-GOV-087 property: docs/decisions.md P25 row keying and non-RFC inline version-changelog paragraphs separate superseded exemptions from nonexistent and new-row blocks', (t) => {
  const defaultSeed = 40_081_100;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, rng, pick, nextInt } = createSeededProp(defaultSeed);

  runWithSeededReplay(seed, () => {
    // 1. Committed docs/decisions.md rows pass superseded IDs; blank-rationale backfill on pre-existing row stays unflagged under --staged and --diff
    const root = fixtureRepo(
      t,
      makeCleanTree({
        'docs/research/README.md':
          '# Research index\n\nv1.2 (2026-12-28, M1062-001) updates index after D7141-050 and REQ-HRN-028.\n\n## Notes\n\nActive REQ-GOV-050.\n',
        'docs/engineering/tool-evaluations/README.md':
          '# Tool evaluations\n\nv1.3 (2026-12-28, M1062-001) notes D7141-050 and RFC-0032.\n\n## Records\n\nActive D1062-001.\n',
        'docs/plans/active-plan.md':
          '# Active plan\n\nv1.4 (2026-12-28, M1062-001) transitions off D2432-002 and REQ-HRN-028.\n\n## Steps\n\nActive REQ-GOV-080.\n',
        'agents/prompts/sample.md': '# Sample prompt\n\nv1.8 (2026-12-28, M1062-001) updates guidance off D7141-050.\n\n## Instructions\n\nActive P25.\n',
      }),
    );

    const baselineAudit = runDocRefs({ root, all: true });
    assert.equal(baselineAudit.exitCode, 0, `${seedTag} committed decisions + 5 non-RFC changelog headers must pass; stderr=${baselineAudit.stderr}`);

    // Backfill blank rationale on pre-existing committed row whose Decision cites a superseded decision
    const baseSha = git(root, ['rev-parse', 'HEAD']);
    const origDecisions = fs.readFileSync(path.join(root, 'docs', 'decisions.md'), 'utf8');
    const backfilled = origDecisions.replace(
      '| D65ce-056 | Committed historical row mentioning RFI 65ce-12 and D7141-050 in prose. | 2026-12-14 | commander | session log RFI 65ce-12 | | |',
      '| D65ce-056 | Committed historical row mentioning RFI 65ce-12 and D7141-050 in prose. | 2026-12-14 | commander | session log RFI 65ce-12 | Backfilled rationale explaining historical context cleanly. | |',
    );
    fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), backfilled, 'utf8');
    git(root, ['add', 'docs/decisions.md']);
    const backfillStaged = runDocRefs({ root, staged: true });
    assert.equal(backfillStaged.exitCode, 0, `${seedTag} pre-existing row backfill must pass --staged; stderr=${backfillStaged.stderr}`);
    git(root, ['commit', '-q', '--no-verify', '-m', 'backfill rationale']);
    const backfillDiff = runDocRefs({ root, diff: `${baseSha}..HEAD` });
    assert.equal(backfillDiff.exitCode, 0, `${seedTag} pre-existing row backfill must pass --diff; stderr=${backfillDiff.stderr}`);

    // 2. Newly added + decision row (ID absent from HEAD / mergeBase) citing superseded/Rejected ID outside lineage MUST exit 1
    const beforeNewSha = git(root, ['rev-parse', 'HEAD']);
    const withBadNewRow = makeDecisionsMd([
      '| D1062-010 | New policy citing stale D7141-050 and REQ-HRN-028 directly. | 2026-12-28 | commander | session log | Explains why the new policy was added cleanly. | |',
    ]);
    fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), withBadNewRow, 'utf8');
    git(root, ['add', 'docs/decisions.md']);
    const newRowStaged = runDocRefs({ root, staged: true });
    assert.equal(newRowStaged.exitCode, 1, `${seedTag} new + decision row citing superseded ID must fail --staged`);
    assert.ok(
      newRowStaged.envelope.findings.some((f) => f.rule === 'superseded-decision' && f.token === 'D7141-050'),
      `${seedTag} expected superseded-decision on new row; got ${JSON.stringify(newRowStaged.envelope.findings)}`,
    );
    assert.ok(
      newRowStaged.envelope.findings.some((f) => f.rule === 'superseded-req' && f.token === 'REQ-HRN-028'),
      `${seedTag} expected superseded-req on new row; got ${JSON.stringify(newRowStaged.envelope.findings)}`,
    );
    git(root, ['commit', '-q', '--no-verify', '-m', 'new bad decision row']);
    const newRowDiff = runDocRefs({ root, diff: `${beforeNewSha}..HEAD` });
    assert.equal(newRowDiff.exitCode, 1, `${seedTag} new + decision row citing superseded ID must fail --diff`);

    // 3. Newly added + decision row using explicit lineage phrasing passes
    const beforeLineageSha = git(root, ['rev-parse', 'HEAD']);
    const withLineageRow = makeDecisionsMd([
      '| D1062-011 | New policy that supersedes D7141-050 cleanly. | 2026-12-28 | commander | session log | Explains the replacement of the legacy policy cleanly. | |',
    ]);
    fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), withLineageRow, 'utf8');
    git(root, ['add', 'docs/decisions.md']);
    const lineageRowStaged = runDocRefs({ root, staged: true });
    assert.equal(lineageRowStaged.exitCode, 0, `${seedTag} new + decision row with lineage syntax must pass; stderr=${lineageRowStaged.stderr}`);
    git(root, ['commit', '-q', '--no-verify', '-m', 'lineage decision row']);
    assert.equal(runDocRefs({ root, diff: `${beforeLineageSha}..HEAD` }).exitCode, 0);

    // 4. Nonexistent ID in committed docs/decisions.md OR inside non-RFC v<M>.<N> changelog paragraph MUST exit 1
    const badCommittedRoot = fixtureRepo(
      t,
      makeCleanTree({
        'docs/decisions.md': makeDecisionsMd([
          '| D1062-012 | Committed row citing nonexistent REQ-FAKE-999. | 2026-12-28 | commander | session log | Records a test fixture with a broken requirement ID. | |',
        ]),
      }),
    );
    const badCommittedRes = runDocRefs({ root: badCommittedRoot, files: ['docs/decisions.md'] });
    assert.equal(badCommittedRes.exitCode, 1, `${seedTag} nonexistent ID in committed docs/decisions.md must exit 1`);
    assert.ok(badCommittedRes.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-999'));

    const badChangelogRoot = fixtureRepo(
      t,
      makeCleanTree({
        'docs/plans/active-plan.md': '# Active plan\n\nv1.5 (2026-12-28, M1062-001) mentions nonexistent REQ-FAKE-999.\n\n## Steps\n\nActive.\n',
      }),
    );
    const badChangelogRes = runDocRefs({ root: badChangelogRoot, files: ['docs/plans/active-plan.md'] });
    assert.equal(badChangelogRes.exitCode, 1, `${seedTag} nonexistent ID in non-RFC changelog paragraph must exit 1`);
    assert.ok(badChangelogRes.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-999'));

    // 5. Seeded >= 100 generated P25 row-keying and non-RFC changelog inputs (boundary, malformed, and randomized)
    const stalePool: ReadonlyArray<{ token: string; rule: string }> = [
      { token: 'D7141-050', rule: 'superseded-decision' },
      { token: 'D2432-002', rule: 'superseded-decision' },
      { token: 'REQ-HRN-028', rule: 'superseded-req' },
      { token: 'F-HRN-028', rule: 'superseded-feature' },
      { token: 'F-OLD-001', rule: 'retired-feature' },
      { token: 'RFC-0034', rule: 'superseded-rfc' },
      { token: 'RFC-0032', rule: 'rejected-rfc' },
    ];
    const nonexistentPool = ['REQ-FAKE-901', 'D9999-901', 'F-FAKE-901', 'RFC-0991', 'P98'] as const;
    const lineageVerbs = ['supersedes', 'replaces', 'retires'] as const;

    // 5a. 60 generated decision rows (20 pre-existing committed rows backfilled cleanly + 20 new lineage rows + 20 new stale-citation rows)
    const preRows: string[] = [];
    const preRowsBackfilled: string[] = [];
    for (let i = 0; i < 20; i += 1) {
      const id = `D65ce-${String(100 + i)}`;
      const stale = stalePool[i % stalePool.length];
      preRows.push(`| ${id} | Committed historical record mentioning ${stale.token} in archived context. | 2026-12-14 | commander | session log | | |`);
      preRowsBackfilled.push(
        `| ${id} | Committed historical record mentioning ${stale.token} in archived context. | 2026-12-14 | commander | session log | Backfilled rationale for historical item ${i} referencing #424 cleanly. | |`,
      );
    }

    const propDecBase = makeDecisionsMd().replace(
      '| D65ce-056 | Committed historical row mentioning RFI 65ce-12 and D7141-050 in prose. | 2026-12-14 | commander | session log RFI 65ce-12 | | |',
      [
        '| D65ce-056 | Committed historical row mentioning RFI 65ce-12 and D7141-050 in prose. | 2026-12-14 | commander | session log RFI 65ce-12 | | |',
        ...preRows,
      ].join('\n'),
    );
    const propRoot = fixtureRepo(t, makeCleanTree({ 'docs/decisions.md': propDecBase }));
    const propBaseSha = git(propRoot, ['rev-parse', 'HEAD']);

    const cleanNewRows: string[] = [];
    const expectedBadRows: Array<{ id: string; token: string; rule: string }> = [];
    const badNewRows: string[] = [];

    for (let i = 0; i < 20; i += 1) {
      const id = `D1062-${String(200 + i)}`;
      const stale = pick(stalePool);
      const verb = pick(lineageVerbs);
      cleanNewRows.push(
        `| ${id} | Active ruling that ${verb} ${stale.token} under #424. | 2026-12-28 | commander | commander ruling | Explains why the updated ruling replaces the older policy cleanly. | |`,
      );
    }
    for (let i = 0; i < 20; i += 1) {
      const id = `D1062-${String(300 + i)}`;
      const stale = stalePool[i % stalePool.length];
      const inRationale = rng() < 0.5;
      expectedBadRows.push({ id, token: stale.token, rule: stale.rule });
      if (inRationale) {
        badNewRows.push(
          `| ${id} | Active ruling aligned with #424 governance lifecycle. | 2026-12-28 | commander | commander ruling | Rationale cites ${stale.token} directly without lineage syntax. | |`,
        );
      } else {
        badNewRows.push(
          `| ${id} | Active ruling citing ${stale.token} directly without lineage syntax. | 2026-12-28 | commander | commander ruling | Rationale explains governance alignment cleanly under #424. | |`,
        );
      }
    }

    // Apply clean backfills + 20 clean new lineage rows first: must pass --staged and --diff
    let propDecClean = propDecBase;
    for (let i = 0; i < 20; i += 1) {
      propDecClean = propDecClean.replace(preRows[i], preRowsBackfilled[i]);
    }
    propDecClean = `${propDecClean.trimEnd()}\n${cleanNewRows.join('\n')}\n`;
    fs.writeFileSync(path.join(propRoot, 'docs', 'decisions.md'), propDecClean, 'utf8');
    git(propRoot, ['add', 'docs/decisions.md']);
    const propCleanStaged = runDocRefs({ root: propRoot, staged: true });
    assert.equal(propCleanStaged.exitCode, 0, `${seedTag} 20 clean backfills + 20 lineage new rows must exit 0; stderr=${propCleanStaged.stderr}`);

    // Now append 20 bad new rows citing stale IDs outside lineage: every single one must be caught by exact line/rule/token
    const propDecWithBad = `${propDecClean.trimEnd()}\n${badNewRows.join('\n')}\n`;
    const propLines = propDecWithBad.split('\n');
    fs.writeFileSync(path.join(propRoot, 'docs', 'decisions.md'), propDecWithBad, 'utf8');
    git(propRoot, ['add', 'docs/decisions.md']);
    const propBadStaged = runDocRefs({ root: propRoot, staged: true });
    assert.equal(propBadStaged.exitCode, 1, `${seedTag} 20 bad new rows must exit 1 under --staged`);
    git(propRoot, ['commit', '-q', '--no-verify', '-m', 'seeded P25 decision rows']);
    const propBadDiff = runDocRefs({ root: propRoot, diff: `${propBaseSha}..HEAD` });
    assert.equal(propBadDiff.exitCode, 1, `${seedTag} 20 bad new rows must exit 1 under --diff`);

    for (const [label, res] of [
      ['--staged', propBadStaged],
      ['--diff', propBadDiff],
    ] as const) {
      for (const exp of expectedBadRows) {
        const expLine = propLines.findIndex((l) => l.startsWith(`| ${exp.id} |`)) + 1;
        assert.ok(
          res.envelope.findings.some((f) => f.file === 'docs/decisions.md' && f.line === expLine && f.rule === exp.rule && f.token === exp.token),
          `${seedTag} ${label}: expected [${exp.rule}] on ${exp.id} line ${expLine} (${exp.token}); got ${JSON.stringify(res.envelope.findings.filter((f) => f.line === expLine))}`,
        );
      }
      // Verify all 20 backfilled committed rows and 20 clean lineage new rows produced zero blocking errors
      for (let i = 0; i < 20; i += 1) {
        const preLine = propLines.findIndex((l) => l.startsWith(`| D65ce-${String(100 + i)} |`)) + 1;
        const cleanLine = propLines.findIndex((l) => l.startsWith(`| D1062-${String(200 + i)} |`)) + 1;
        assert.equal(
          res.envelope.findings.some((f) => f.severity === 'error' && (f.line === preLine || f.line === cleanLine)),
          false,
          `${seedTag} ${label}: committed backfill line ${preLine} and lineage row line ${cleanLine} must emit zero blocking errors`,
        );
      }
    }

    // 5b. 44 generated non-RFC changelog files (22 valid top-of-file superseded headers + 22 malformed/post-H2/nonexistent failures)
    const clPassFiles: string[] = [];
    const clFailCases: Array<{ rel: string; expectedRule: string; expectedToken: string }> = [];
    fs.mkdirSync(path.join(propRoot, 'docs', 'plans'), { recursive: true });
    fs.mkdirSync(path.join(propRoot, 'agents', 'prompts'), { recursive: true });

    for (let i = 0; i < 22; i += 1) {
      const dir = i % 2 === 0 ? 'docs/plans' : 'agents/prompts';
      const rel = `${dir}/prop-cl-ok-${String(i).padStart(2, '0')}.md`;
      const stale = pick(stalePool);
      const major = nextInt(1, 5);
      const minor = nextInt(0, 99);
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const doc = [
        `# Changelog fixture ${i}`,
        '',
        `v${major}.${minor} (2026-12-28, M1062-001) transitions off ${stale.token} cleanly.`,
        '',
        '## Active section',
        '',
        'Active reference REQ-GOV-080 and D1062-001.',
        '',
      ].join(nl);
      fs.writeFileSync(path.join(propRoot, ...rel.split('/')), doc, 'utf8');
      clPassFiles.push(rel);
    }

    for (let i = 0; i < 22; i += 1) {
      const dir = i % 2 === 0 ? 'docs/plans' : 'agents/prompts';
      const rel = `${dir}/prop-cl-bad-${String(i).padStart(2, '0')}.md`;
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const major = nextInt(1, 5);
      const minor = nextInt(0, 99);
      if (i % 2 === 0) {
        // Nonexistent ID inside valid top-of-file changelog header must still fail
        const missing = pick(nonexistentPool);
        const doc = [
          `# Bad changelog ${i}`,
          '',
          `v${major}.${minor} (2026-12-28, M1062-001) mentions nonexistent ${missing}.`,
          '',
          '## Active section',
          '',
          'Clean body.',
          '',
        ].join(nl);
        fs.writeFileSync(path.join(propRoot, ...rel.split('/')), doc, 'utf8');
        clFailCases.push({ rel, expectedRule: 'nonexistent-id', expectedToken: missing });
      } else {
        // v<M>.<N> paragraph placed AFTER first H2 heading is NOT exempt from superseded checks
        const stale = pick(stalePool);
        const doc = [`# Post-H2 changelog ${i}`, '', '## Section', '', `v${major}.${minor} (2026-12-28, M1062-001) cites ${stale.token} after H2.`, ''].join(
          nl,
        );
        fs.writeFileSync(path.join(propRoot, ...rel.split('/')), doc, 'utf8');
        clFailCases.push({ rel, expectedRule: stale.rule, expectedToken: stale.token });
      }
    }

    assert.ok(60 + clPassFiles.length + clFailCases.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const clPassRes = runDocRefs({ root: propRoot, files: clPassFiles });
    assert.equal(clPassRes.exitCode, 0, `${seedTag} all 22 valid non-RFC changelog files must pass; stderr=${clPassRes.stderr}`);
    assert.deepEqual(clPassRes.envelope.findings, []);

    const clFailRes = runDocRefs({ root: propRoot, files: clFailCases.map((c) => c.rel) });
    assert.equal(clFailRes.exitCode, 1, `${seedTag} all 22 bad changelog files must fail`);
    for (const c of clFailCases) {
      assert.ok(
        clFailRes.envelope.findings.some((f) => f.file === c.rel && f.rule === c.expectedRule && f.token === c.expectedToken),
        `${seedTag} ${c.rel}: expected [${c.expectedRule}] on ${c.expectedToken}; got ${JSON.stringify(clFailRes.envelope.findings.filter((f) => f.file === c.rel))}`,
      );
    }
  });
});

// ============================================================================
// REQ-GOV-088 [property]: Specific RFI citation ban
// ============================================================================

test('REQ-GOV-088 property: specific RFI citations fail across LF/CRLF, inline code, cross-line wraps, changelog paragraphs, and new decision rows while preserving block boundaries, generic nouns, and committed decisions', (t) => {
  const defaultSeed = 40_082;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, rng, pick, nextInt } = createSeededProp(defaultSeed);

  runWithSeededReplay(seed, () => {
    const root = fixtureRepo(t, makeCleanTree());

    const positiveSamples = [
      'See RFI 7141-82 for details.',
      'Multiple RFIs 65ce-12 apply here.',
      'Sub-item RFI 65ce-12-3 applies.',
      'Numeric RFI 42 must be replaced.',
      'Inline code `RFI 7141-82` is caught too.',
      'Inline plural `RFIs 65ce-12` is caught too.',
      'Cross-line wrapped RFI\n7141-82 inside one paragraph.',
      'Cross-line wrapped RFIs\r\n65ce-12 inside CRLF paragraph.',
    ];

    const posFiles: Array<{ rel: string; sample: string }> = [];
    for (let i = 0; i < positiveSamples.length; i += 1) {
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const sample = positiveSamples[i].replace(/\r?\n/g, nl);
      const rel = `docs/rfi-pos-${String(i).padStart(3, '0')}.md`;
      fs.writeFileSync(path.join(root, ...rel.split('/')), `# Sample ${i}${nl}${nl}${sample}${nl}`, 'utf8');
      posFiles.push({ rel, sample });
    }

    // Generate randomized positive RFI cases up to 60 total
    while (posFiles.length < 60) {
      const i = posFiles.length;
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const keyword = rng() < 0.5 ? 'RFI' : 'RFIs';
      const sid4 = nextInt(0, 0xffff).toString(16).padStart(4, '0');
      const num1 = nextInt(1, 999);
      const num2 = nextInt(1, 99);
      const idKind = i % 3;
      const rfiId = idKind === 0 ? `${sid4}-${num1}` : idKind === 1 ? `${sid4}-${num1}-${num2}` : `${num1}`;
      const isQuote = rng() < 0.25;
      const sep = rng() < 0.35 ? (isQuote ? `${nl}> ` : nl) : ' ';
      const expr = `${keyword}${sep}${rfiId}`;
      const wrapped = !isQuote && rng() < 0.4 ? `\`${expr}\`` : expr;
      const sample = isQuote ? `> Quoted note citing ${wrapped} in context.` : `Active prose citing ${wrapped} in context.`;
      const rel = `docs/rfi-pos-${String(i).padStart(3, '0')}.md`;
      fs.writeFileSync(path.join(root, ...rel.split('/')), `# Sample ${i}${nl}${nl}${sample}${nl}`, 'utf8');
      posFiles.push({ rel, sample });
    }

    const posBatchRes = runDocRefs({ root, files: posFiles.map((item) => item.rel) });
    assert.equal(posBatchRes.exitCode, 1, `${seedTag} positive RFI batch must exit 1`);
    const posByFile = new Map<string, DocRefFinding[]>();
    for (const f of posBatchRes.envelope.findings) {
      const list = posByFile.get(f.file) ?? [];
      list.push(f);
      posByFile.set(f.file, list);
    }
    for (let i = 0; i < posFiles.length; i += 1) {
      const { rel, sample } = posFiles[i];
      const hits = posByFile.get(rel) ?? [];
      const hit = hits.find((f) => f.rule === 'rfi-citation' && f.severity === 'error');
      assert.ok(hit !== undefined, `${seedTag} sample ${i} (${JSON.stringify(sample)}): expected rfi-citation finding; got ${JSON.stringify(hits)}`);
      assert.match(hit.fix, /D\*|#<n>|permanent/i, `${seedTag} sample ${i}: Fix must direct permanent D* or #<n> replacement`);
      assert.equal(hit.retest, `npm run check:refs -- ${rel}`);
    }

    // Generate 45 randomized benign / boundary negative controls (total >= 105 generated inputs)
    const negFiles: string[] = [];
    const boundaryBreaks = ['\n\n', '\n## ', '\n- ', '\n> ', '\n---\n'] as const;
    for (let i = 0; i < 45; i += 1) {
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const sid4 = nextInt(0, 0xffff).toString(16).padStart(4, '0');
      const n = nextInt(1, 999);
      const kind = i % 4;
      let body: string;
      if (kind === 0) {
        body = `Process guidance allows raising a session RFI or reviewing open RFIs (bare \`rfi\` tag).`;
      } else if (kind === 1) {
        body = `Lowercase rfi ${sid4}-${n} and rfis ${n} stay unflagged as non-uppercase tokens.`;
      } else if (kind === 2) {
        const fence = rng() < 0.5 ? '```text' : '~~~text';
        const close = fence.slice(0, 3);
        body = `${fence}${nl}RFI ${sid4}-${n} and RFIs ${n} inside fence.${nl}${close}`;
      } else {
        const brk = pick(boundaryBreaks).replace(/\n/g, nl);
        body = `Line ends with RFI${brk}${sid4}-${n} starts a separate block.`;
      }
      const rel = `docs/rfi-neg-${String(i).padStart(3, '0')}.md`;
      fs.writeFileSync(path.join(root, ...rel.split('/')), `# Benign ${i}${nl}${nl}${body}${nl}`, 'utf8');
      negFiles.push(rel);
    }

    assert.ok(posFiles.length + negFiles.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const negBatchRes = runDocRefs({ root, files: negFiles });
    assert.equal(negBatchRes.exitCode, 0, `${seedTag} benign RFI batch must exit 0; stderr=${negBatchRes.stderr}`);
    assert.deepEqual(negBatchRes.envelope.findings, []);

    // Non-RFC v<M>.<N> changelog paragraph does NOT exempt specific RFI citations
    const changelogRfiRel = 'docs/plans/rfi-changelog.md';
    fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(
      path.join(root, ...changelogRfiRel.split('/')),
      '# Plan\n\nv1.2 (2026-12-28, M1062-001) resolves RFI 1062-4.\n\n## Steps\n\nClean.\n',
      'utf8',
    );
    const changelogRfiRes = runDocRefs({ root, files: [changelogRfiRel] });
    assert.equal(changelogRfiRes.exitCode, 1, `${seedTag} RFI inside non-RFC changelog paragraph must exit 1`);
    assert.ok(changelogRfiRes.envelope.findings.some((f) => f.rule === 'rfi-citation'));

    // Negative controls: generic nouns, lowercase rfi, fenced blocks, and cross-block boundaries MUST pass
    const benignRfiDoc = [
      '# Benign RFI prose',
      '',
      'Deadlock escalates to a session RFI, and agents reprint open RFIs or raise an RFI when blocked.',
      'The bare `rfi` label and lowercase rfi 7141-82 are not specific uppercase RFI citations.',
      '',
      'This paragraph ends with RFI',
      '',
      '7141-82 starts a new paragraph after a blank line.',
      '',
      'Line ends with RFI',
      '## 7141-82 heading starts a new block',
      '',
      'Line ends with RFI',
      '- 7141-82 list item starts a new block',
      '',
      'Line ends with RFI',
      '> 7141-82 blockquote starts a new block',
      '',
      'Line ends with RFI',
      '---',
      '7141-82 follows a thematic break.',
      '',
      '| Col |',
      '| --- |',
      '| Ends with RFI |',
      '| 7141-82 next table row |',
      '',
      '```text',
      'RFI 7141-82 inside fenced code block is exempt.',
      '```',
      '',
    ].join('\n');
    fs.writeFileSync(path.join(root, 'docs', 'rfi-benign.md'), benignRfiDoc, 'utf8');
    const benignRes = runDocRefs({ root, files: ['docs/rfi-benign.md'] });
    assert.equal(benignRes.exitCode, 0, `${seedTag} benign RFI prose and block boundaries must pass; stderr=${benignRes.stderr}`);

    // Committed docs/decisions.md row passes historical grandfathering while newly added row fails
    const baseSha = git(root, ['rev-parse', 'HEAD']);
    assert.equal(runDocRefs({ root, files: ['docs/decisions.md'] }).exitCode, 0, `${seedTag} committed decisions.md RFI must be grandfathered`);

    const withNewRfiRow = makeDecisionsMd([
      '| D1062-020 | Newly added row citing RFI 1062-99 in Decision. | 2026-12-28 | commander | session log | Explains the new ruling without permanent provenance. | |',
    ]);
    fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), withNewRfiRow, 'utf8');
    git(root, ['add', 'docs/decisions.md']);
    const stagedRfiRes = runDocRefs({ root, staged: true });
    assert.equal(stagedRfiRes.exitCode, 1, `${seedTag} new + decision row citing RFI must fail --staged`);
    assert.ok(stagedRfiRes.envelope.findings.some((f) => f.rule === 'rfi-citation' && f.file === 'docs/decisions.md'));
    git(root, ['commit', '-q', '--no-verify', '-m', 'new rfi decision']);
    const diffRfiRes = runDocRefs({ root, diff: `${baseSha}..HEAD` });
    assert.equal(diffRfiRes.exitCode, 1, `${seedTag} new + decision row citing RFI must fail --diff`);
    assert.ok(diffRfiRes.envelope.findings.some((f) => f.rule === 'rfi-citation' && f.file === 'docs/decisions.md'));
  });
});

// ============================================================================
// REQ-GOV-089: Offline relative links, anchors, case sensitivity, D8efc-001, requires
// ============================================================================

test('REQ-GOV-089 offline relative links, case-sensitive filenames, permanent H2 anchors, archive 357 exemptions, external URLs, decision schema, and RFC requires checks', (t) => {
  const root = fixtureRepo(t, makeCleanTree());

  // Valid relative links, permanent H2 anchors, and external URLs pass
  fs.writeFileSync(
    path.join(root, 'docs', 'links-ok.md'),
    [
      '# Links ok',
      '',
      'Valid [RFC](../rfcs/0001-governance.md#summary), [EX](engineering/rfcs/0001-governance-examples.md#ex-0001-01),',
      '[FIG](engineering/rfcs/0001-governance-examples.md#fig-0001-01), [REF](engineering/rfcs/0001-governance-examples.md#ref-0001-01),',
      '[TC](engineering/rfcs/0001-governance-examples.md#tc-0001-01),',
      'and external [site](https://example.invalid/offline-ignored) plus [mail](mailto:info@nobul.tech).',
      '',
    ].join('\n'),
    'utf8',
  );
  const okRes = runDocRefs({ root, files: ['docs/links-ok.md'] });
  assert.equal(okRes.exitCode, 0, `valid links and external URLs must pass; stderr=${okRes.stderr}`);

  // Broken missing file link
  fs.writeFileSync(path.join(root, 'docs', 'link-missing.md'), '# Missing\n\nSee [nope](does-not-exist.md).\n', 'utf8');
  const missingRes = runDocRefs({ root, files: ['docs/link-missing.md'] });
  assert.equal(missingRes.exitCode, 1);
  assert.ok(missingRes.envelope.findings.some((f) => f.rule === 'broken-link' && f.severity === 'error'));

  // Wrong-case relative file link (must fail even on case-insensitive APFS/NTFS)
  fs.writeFileSync(path.join(root, 'docs', 'link-case.md'), '# Case\n\nSee [wrong case](Guide.md).\n', 'utf8');
  const caseRes = runDocRefs({ root, files: ['docs/link-case.md'] });
  assert.equal(caseRes.exitCode, 1, 'wrong-case link Guide.md (actual guide.md) must exit 1');
  assert.ok(caseRes.envelope.findings.some((f) => f.rule === 'broken-link' && f.severity === 'error'));

  // Repo-escaping relative link
  fs.writeFileSync(path.join(root, 'docs', 'link-escape.md'), '# Escape\n\nSee [hosts](../../../../etc/hosts).\n', 'utf8');
  const escapeRes = runDocRefs({ root, files: ['docs/link-escape.md'] });
  assert.equal(escapeRes.exitCode, 1, 'repo-escaping link must exit 1');
  assert.ok(escapeRes.envelope.findings.some((f) => f.rule === 'broken-link' && f.severity === 'error'));

  // Symlinked target referenced by relative Markdown link
  const symTarget = path.join(root, 'docs', 'sym-target.md');
  createCrossOsLink(path.join(root, 'docs', 'guide.md'), path.join(root, 'docs'), symTarget);
  fs.writeFileSync(path.join(root, 'docs', 'link-symlink.md'), '# Sym\n\nSee [sym](sym-target.md).\n', 'utf8');
  const symRes = runDocRefs({ root, files: ['docs/link-symlink.md'] });
  assert.equal(symRes.exitCode, 1, 'relative link resolving through symlink must exit 1');
  assert.ok(symRes.envelope.findings.some((f) => f.rule === 'broken-link' && f.severity === 'error'));

  // Broken heading / permanent H2 anchor
  fs.writeFileSync(
    path.join(root, 'docs', 'link-anchor.md'),
    '# Anchor\n\nSee [bad anchor](engineering/rfcs/0001-governance-examples.md#ex-0001-99).\n',
    'utf8',
  );
  const anchorRes = runDocRefs({ root, files: ['docs/link-anchor.md'] });
  assert.equal(anchorRes.exitCode, 1, 'broken heading anchor must exit 1');
  assert.ok(anchorRes.envelope.findings.some((f) => f.rule === 'broken-anchor' && f.severity === 'error'));

  // Immutable archive exempts retired CSV and pre-archive plan links, yet still checks other broken offline links
  assert.equal(runDocRefs({ root, files: ['docs/engineering/357-baseline.md'] }).exitCode, 0);
  fs.writeFileSync(
    path.join(root, 'docs', 'engineering', '357-baseline.md'),
    '# 357 baseline\n\nAllowed [csv](357-replacements.csv), broken [other](still-missing.md).\n',
    'utf8',
  );
  const archiveBrokenRes = runDocRefs({ root, files: ['docs/engineering/357-baseline.md'] });
  assert.equal(archiveBrokenRes.exitCode, 1, 'non-357 broken offline link inside archive must still exit 1');
  assert.ok(archiveBrokenRes.envelope.findings.some((f) => f.rule === 'broken-link' && f.token.includes('still-missing.md')));

  // REQ-GOV-089(b): D8efc-001 schema violation in docs/decisions.md exits 1 with rule decision-schema
  const badDecRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/decisions.md': makeDecisionsMd(['| D1062-030 | Missing rationale on post-cutoff row. | 2026-12-28 | commander | session log | | |']),
    }),
  );
  const badDecRes = runDocRefs({ root: badDecRoot, files: ['docs/decisions.md'] });
  assert.equal(badDecRes.exitCode, 1, 'D8efc-001 violation in decisions.md must exit 1');
  assert.ok(badDecRes.envelope.findings.some((f) => f.rule === 'decision-schema' && f.severity === 'error'));

  // REQ-GOV-089(c): Accepted RFC requiring Rejected or Superseded RFC exits 1 with rule rfc-requires-retired
  const badReqRoot = fixtureRepo(
    t,
    makeCleanTree({
      'rfcs/0005-agent-harness.md': makeRfc({
        rfc: '0005',
        title: 'Agent harness',
        status: 'Accepted',
        acceptedDate: '2026-12-28',
        acceptedBy: 'D1062-002',
        requires: ['0000', '0032'],
        reqRows: ['| REQ-HRN-001 | Harness artifacts sync (`D7141-001`). [example] | v0.0 |'],
      }),
    }),
  );
  const badReqRes = runDocRefs({ root: badReqRoot, files: ['rfcs/0005-agent-harness.md'] });
  assert.equal(badReqRes.exitCode, 1, 'Accepted RFC requiring Rejected RFC must exit 1');
  assert.ok(badReqRes.envelope.findings.some((f) => f.rule === 'rfc-requires-retired' && f.severity === 'error'));
});

// ============================================================================
// REQ-GOV-094 [property]: Seven case-sensitive session-relative shorthand classes
// ============================================================================

test('REQ-GOV-094 property: all seven shorthand classes warn by default and block on staged/diff added lines, new files, and --strict while sparing benign prose and exempt contexts', (t) => {
  const defaultSeed = 40_084;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, rng, pick, nextInt } = createSeededProp(defaultSeed);

  runWithSeededReplay(seed, () => {
    const root = fixtureRepo(t, makeCleanTree());

    const positiveTokens: string[] = [
      'Option A',
      'Option D',
      'Option (a)',
      'Option (b)',
      'Wave A',
      'Wave 4A-2',
      'Wave 5F-5a',
      'Wave 3',
      'turn 45',
      'Turn 12',
      'session 8326 step 3',
      'Phase 1',
      'Phase 3',
      'Phase 8',
      'Phase 20',
      'R434',
      'A0815',
      'TBD',
      'TODO',
    ];

    const optLetters = ['A', 'B', 'C', 'D'] as const;
    const optParens = ['a', 'b', 'c', 'd'] as const;
    const waveSuffixes = ['1', '2a', '3b', '5a'] as const;
    const nonTwoPhases = [1, 3, 4, 5, 6, 7, 8, 9, 10, 14, 21, 99] as const;

    while (positiveTokens.length < 65) {
      const cls = positiveTokens.length % 7;
      if (cls === 0) {
        positiveTokens.push(rng() < 0.5 ? `Option ${pick(optLetters)}` : `Option (${pick(optParens)})`);
      } else if (cls === 1) {
        const sub = positiveTokens.length % 3;
        positiveTokens.push(
          sub === 0 ? `Wave ${pick(optLetters)}` : sub === 1 ? `Wave ${nextInt(1, 9)}${pick(optLetters)}-${pick(waveSuffixes)}` : `Wave ${nextInt(1, 40)}`,
        );
      } else if (cls === 2) {
        positiveTokens.push(`${rng() < 0.5 ? 'turn' : 'Turn'} ${nextInt(1, 500)}`);
      } else if (cls === 3) {
        const sid4 = nextInt(0, 0xffff).toString(16).padStart(4, '0');
        positiveTokens.push(`session ${sid4} step ${nextInt(1, 99)}`);
      } else if (cls === 4) {
        positiveTokens.push(`Phase ${pick(nonTwoPhases)}`);
      } else if (cls === 5) {
        positiveTokens.push(rng() < 0.5 ? `R${String(nextInt(0, 999)).padStart(3, '0')}` : `A${String(nextInt(0, 9999)).padStart(4, '0')}`);
      } else {
        positiveTokens.push(rng() < 0.5 ? 'TBD' : 'TODO');
      }
    }

    // Property trials: every positive class warns (exit 0) in default check:refs and blocks (exit 1) under --strict
    const posEntries: Array<{ rel: string; tok: string }> = [];
    for (let i = 0; i < positiveTokens.length; i += 1) {
      const tok = positiveTokens[i];
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const rel = `docs/short-${String(i).padStart(3, '0')}.md`;
      const body = `# Shorthand ${i}${nl}${nl}Active prose referencing ${tok}.${nl}`;
      fs.writeFileSync(path.join(root, ...rel.split('/')), body, 'utf8');
      posEntries.push({ rel, tok });
    }

    const posFilePaths = posEntries.map((e) => e.rel);
    const defRes = runDocRefs({ root, files: posFilePaths });
    assert.equal(defRes.exitCode, 0, `${seedTag} default check:refs on positive shorthand batch must warn (exit 0); stderr=${defRes.stderr}`);
    assert.equal(defRes.envelope.blockingCount, 0);
    assertActionableBlock(defRes.stdout, `${seedTag} REQ-GOV-094 warning batch`);
    const defByFile = new Map<string, DocRefFinding[]>();
    for (const f of defRes.envelope.findings) {
      const list = defByFile.get(f.file) ?? [];
      list.push(f);
      defByFile.set(f.file, list);
    }

    const strictRes = runDocRefs({ root, files: posFilePaths, strict: true });
    assert.equal(strictRes.exitCode, 1, `${seedTag} --strict on positive shorthand batch must exit 1`);
    assertActionableBlock(strictRes.stderr, `${seedTag} REQ-GOV-094 strict batch`);
    const strictByFile = new Map<string, DocRefFinding[]>();
    for (const f of strictRes.envelope.findings) {
      const list = strictByFile.get(f.file) ?? [];
      list.push(f);
      strictByFile.set(f.file, list);
    }

    for (const { rel, tok } of posEntries) {
      const defHits = defByFile.get(rel) ?? [];
      assert.ok(
        defHits.some((f) => f.rule === 'session-shorthand' && f.severity === 'warning'),
        `${seedTag} default check:refs on "${tok}" (${rel}) must emit session-shorthand warning; got ${JSON.stringify(defHits)}`,
      );
      const strictHits = strictByFile.get(rel) ?? [];
      assert.ok(
        strictHits.some((f) => f.rule === 'session-shorthand' && f.severity === 'error'),
        `${seedTag} --strict on "${tok}" (${rel}) must emit session-shorthand error; got ${JSON.stringify(strictHits)}`,
      );
    }

    // Negative controls: 40 generated benign/exempt files (total >= 105 generated inputs)
    const benignTreeExtra: Tree = {
      'docs/benign-shorthand.md': [
        '# Benign prose',
        '',
        'Tool evaluation requires Phase 2 approval and step 6 completion.',
        'Boundary negatives: Option Aword, Option (b)suffix, Option (b)_1, option A, Option E, Option (e), wave 4, phase 8, tbd, todo.',
        'Inline code spans: `Option A`, `Wave 4A-2`, `Turn 45`, `TBD`, `R434`, `A0815`, `Phase 8`.',
        '',
        '```text',
        'Fenced block: Option A, Wave 4A-2, Turn 45, session 8326 step 3, Phase 8, R434, A0815, TBD, TODO.',
        '```',
        '',
      ].join('\n'),
      'docs/plans/active-plan.md': '# Plan\n\nPlanning doc mentioning Option A, Wave 4A-2, Phase 8, and TBD.\n',
      'docs/research/2ffd-1-study.md': '# Study\n\nResearch note mentioning Option A, Turn 12, and R434.\n',
      'tools/sample/src/strings.ts': 'export const LABELS = ["Option A", "Wave 4A-2", "TBD", "TODO", "R434"];\n',
    };

    const benignNegSamples = [
      'Tool evaluation requires Phase 2 approval and step 9 completion.',
      'Boundary negatives: Option Bword, Option (c)suffix, Option (d)_2, option B, Option E, Option (e).',
      'Lowercase words: wave 7, phase 9, tbd, todo.',
    ] as const;

    let benignCount = 4;
    for (let i = 0; i < 36; i += 1) {
      const nl = rng() < 0.5 ? '\n' : '\r\n';
      const tok = pick(positiveTokens);
      const kind = i % 5;
      if (kind === 0) {
        benignTreeExtra[`docs/benign-gen-${String(i).padStart(2, '0')}.md`] = `# Benign ${i}${nl}${nl}${pick(benignNegSamples)}${nl}`;
      } else if (kind === 1) {
        benignTreeExtra[`docs/benign-code-${String(i).padStart(2, '0')}.md`] = `# Inline ${i}${nl}${nl}Inline code \`${tok}\` stays exempt.${nl}`;
      } else if (kind === 2) {
        benignTreeExtra[`docs/plans/benign-plan-${String(i).padStart(2, '0')}.md`] = `# Plan ${i}${nl}${nl}Planning note citing ${tok}.${nl}`;
      } else if (kind === 3) {
        benignTreeExtra[`docs/research/2ffd-gen-${String(i).padStart(2, '0')}.md`] = `# Study ${i}${nl}${nl}Research note citing ${tok}.${nl}`;
      } else {
        benignTreeExtra[`tools/sample/src/str-${String(i).padStart(2, '0')}.ts`] = `export const L_${i} = ${JSON.stringify(tok)};${nl}`;
      }
      benignCount += 1;
    }

    assert.ok(posEntries.length + benignCount >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    const benignRoot = fixtureRepo(t, makeCleanTree(benignTreeExtra));
    const benignAudit = runDocRefs({ root: benignRoot, all: true, strict: true });
    assert.equal(
      benignAudit.exitCode,
      0,
      `${seedTag} benign negatives and exempt contexts must stay unflagged even under --strict; stderr=${benignAudit.stderr}`,
    );
    assert.equal(benignAudit.envelope.warningCount, 0);
    assert.equal(benignAudit.envelope.blockingCount, 0);

    // Mode-dependent enforcement: untouched shorthand stays advisory while + lines and status A new files exit 1
    const modeRoot = fixtureRepo(
      t,
      makeCleanTree({
        'docs/legacy.md': '# Legacy\n\nUntouched Option A on line 3.\nClean line 4.\n',
      }),
    );
    const modeBase = git(modeRoot, ['rev-parse', 'HEAD']);

    // Edit clean line only (pre-existing shorthand stays untouched): --staged must stay exit 0
    fs.writeFileSync(path.join(modeRoot, 'docs', 'legacy.md'), '# Legacy\n\nUntouched Option A on line 3.\nUpdated clean line 4.\n', 'utf8');
    git(modeRoot, ['add', 'docs/legacy.md']);
    const untouchedStaged = runDocRefs({ root: modeRoot, staged: true });
    assert.equal(untouchedStaged.exitCode, 0, `${seedTag} untouched shorthand during clean edit must not block --staged; stderr=${untouchedStaged.stderr}`);
    assert.equal(untouchedStaged.envelope.blockingCount, 0);

    // Add shorthand on a + line: --staged and --diff must exit 1
    fs.writeFileSync(
      path.join(modeRoot, 'docs', 'legacy.md'),
      '# Legacy\n\nUntouched Option A on line 3.\nUpdated clean line 4.\nAdded Wave 4A-2 on line 5.\n',
      'utf8',
    );
    git(modeRoot, ['add', 'docs/legacy.md']);
    const addedLineStaged = runDocRefs({ root: modeRoot, staged: true });
    assert.equal(addedLineStaged.exitCode, 1, `${seedTag} added + shorthand line must exit 1 under --staged`);
    assert.ok(addedLineStaged.envelope.findings.some((f) => f.rule === 'session-shorthand' && f.severity === 'error' && f.line === 5));

    // Brand-new file (status === 'A') with shorthand must exit 1 under --staged and --diff
    fs.writeFileSync(path.join(modeRoot, 'docs', 'brand-new.md'), '# Brand new\n\nIntroduces Phase 8.\n', 'utf8');
    git(modeRoot, ['add', 'docs/brand-new.md']);
    const newFileStaged = runDocRefs({ root: modeRoot, staged: true });
    assert.equal(newFileStaged.exitCode, 1, `${seedTag} newly added file with shorthand must exit 1`);
    assert.ok(newFileStaged.envelope.findings.some((f) => f.file === 'docs/brand-new.md' && f.rule === 'session-shorthand' && f.severity === 'error'));

    git(modeRoot, ['commit', '-q', '--no-verify', '-m', 'add shorthand']);
    const diffRes = runDocRefs({ root: modeRoot, diff: `${modeBase}..HEAD` });
    assert.equal(diffRes.exitCode, 1, `${seedTag} added shorthand lines and new files must exit 1 under --diff`);
  });
});

// ============================================================================
// REQ-GOV-085: Audited single-token waivers (valid + rejected)
// ============================================================================

test('REQ-GOV-085 valid Markdown and TypeScript waivers suppress waivable rules and report activeWaivers while malformed, non-waivable, JSON, wildcard, placeholder, short, and stale waivers fail', (t) => {
  // Valid waivers: Markdown em-dash preceding line, Markdown ASCII -- same line under --strict, TS // and /* */ comments, plus fenced waiver ignored
  const validRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/waived.md': [
        '# Waived examples',
        '',
        '<!-- check-refs-allow: REQ-HRN-028 — historical migration example explaining retired parity hook -->',
        'Historical transition references REQ-HRN-028 cleanly.',
        '',
        'Legacy label Option A stays documented. <!-- check-refs-allow: Option A -- documented migration comparison label -->',
        '',
        '```markdown',
        '<!-- check-refs-allow: REQ-HRN-028 — fenced waiver example is ignored -->',
        '```',
        '',
      ].join('\n'),
      'tools/sample/src/helper.ts': [
        '// check-refs-allow: REQ-HRN-028 — historical adapter note explaining migration',
        '// Keeps compatibility note for REQ-HRN-028.',
        '/* check-refs-allow: D7141-050 -- legacy decision reference in migration comment */',
        '// References D7141-050 in historical explanation.',
        'export const value = 1;',
        '',
      ].join('\n'),
    }),
  );

  const validMdRes = runDocRefs({ root: validRoot, files: ['docs/waived.md'], strict: true });
  assert.equal(validMdRes.exitCode, 0, `valid Markdown waivers must pass even under --strict; stderr=${validMdRes.stderr}`);
  assert.equal(validMdRes.envelope.blockingCount, 0);
  assert.equal(validMdRes.envelope.activeWaivers.length, 2, `expected 2 active Markdown waivers; got ${JSON.stringify(validMdRes.envelope.activeWaivers)}`);
  assert.ok(validMdRes.envelope.activeWaivers.some((w) => w.file === 'docs/waived.md' && w.token === 'REQ-HRN-028'));
  assert.ok(validMdRes.envelope.activeWaivers.some((w) => w.file === 'docs/waived.md' && w.token === 'Option A'));
  assert.match(validMdRes.stdout, /docs\/waived\.md:\d+/, 'non-JSON stdout must list sanitized active waiver locators');

  const validTsRes = runDocRefs({ root: validRoot, files: ['tools/sample/src/helper.ts'] });
  assert.equal(validTsRes.exitCode, 0, `valid TS // and /* */ waivers must pass; stderr=${validTsRes.stderr}`);
  assert.equal(validTsRes.envelope.activeWaivers.length, 2);

  // Negative controls: rejected waivers (each exits 1 with invalid-waiver or stale-waiver)
  const badWaiverCases: Array<{ label: string; rel: string; content: string; rule: 'invalid-waiver' | 'stale-waiver' }> = [
    {
      label: 'waiver targeting non-waivable RFI ban (REQ-GOV-088)',
      rel: 'docs/w-rfi.md',
      content: '# Bad\n\n<!-- check-refs-allow: RFI 7141-82 — keep legacy session label -->\nSee RFI 7141-82.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'waiver targeting non-waivable broken link (REQ-GOV-089)',
      rel: 'docs/w-link.md',
      content: '# Bad\n\n<!-- check-refs-allow: missing.md — tolerate broken offline relative link -->\nSee [x](missing.md).\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'waiver targeting non-waivable retired CSV (REQ-GOV-055)',
      rel: 'docs/w-csv.md',
      content: '# Bad\n\n<!-- check-refs-allow: 357-replacements.csv — tolerate retired csv pointer -->\nSee [c](engineering/357-replacements.csv).\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'waiver targeting non-waivable nonexistent ID (REQ-GOV-087)',
      rel: 'docs/w-missing-id.md',
      content: '# Bad\n\n<!-- check-refs-allow: REQ-FAKE-999 — tolerate undefined requirement identifier -->\nSee REQ-FAKE-999.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'wildcard waiver target',
      rel: 'docs/w-wildcard.md',
      content: '# Bad\n\n<!-- check-refs-allow: * — ignore everything in this section -->\nSee REQ-HRN-028.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'short reason (< 10 non-whitespace chars)',
      rel: 'docs/w-short.md',
      content: '# Bad\n\n<!-- check-refs-allow: REQ-HRN-028 — too short -->\nSee REQ-HRN-028.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'placeholder reason',
      rel: 'docs/w-placeholder.md',
      content: '# Bad\n\n<!-- check-refs-allow: REQ-HRN-028 — fix later -->\nSee REQ-HRN-028.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'malformed syntax missing reason separator',
      rel: 'docs/w-malformed.md',
      content: '# Bad\n\n<!-- check-refs-allow: REQ-HRN-028 -->\nSee REQ-HRN-028.\n',
      rule: 'invalid-waiver',
    },
    {
      label: 'stale waiver matching zero findings',
      rel: 'docs/w-stale.md',
      content:
        '# Bad\n\n<!-- check-refs-allow: REQ-HRN-028 — historical migration example explaining retired parity hook -->\nClean line referencing active REQ-GOV-050 only.\n',
      rule: 'stale-waiver',
    },
  ];

  for (const c of badWaiverCases) {
    const r = fixtureRepo(t, makeCleanTree({ [c.rel]: c.content }));
    const res = runDocRefs({ root: r, files: [c.rel] });
    assert.equal(res.exitCode, 1, `${c.label}: must exit 1`);
    assert.ok(
      res.envelope.findings.some((f) => f.rule === c.rule && f.severity === 'error'),
      `${c.label}: expected ${c.rule}; got ${JSON.stringify(res.envelope.findings)}`,
    );
    assertActionableBlock(res.stderr, `REQ-GOV-085 ${c.label}`);
  }

  // Disallowed waiver inside JSON (docs/features.json)
  const jsonWaiverRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/features.json': json({
        features: [
          {
            id: 'F-GOV-003',
            title: 'Governance lifecycle',
            requirements: ['REQ-GOV-050'],
            status: 'failing',
            tests: [],
            note: 'Tracked in #424. check-refs-allow: REQ-HRN-028 — trying to waive inside JSON',
          },
        ],
      }),
    }),
  );
  const jsonWaiverRes = runDocRefs({ root: jsonWaiverRoot, files: ['docs/features.json'] });
  assert.equal(jsonWaiverRes.exitCode, 1, 'waiver inside JSON must exit 1');
  assert.ok(
    jsonWaiverRes.envelope.findings.some((f) => f.rule === 'invalid-waiver' && f.severity === 'error'),
    `expected invalid-waiver in JSON; got ${JSON.stringify(jsonWaiverRes.envelope.findings)}`,
  );
});

// ============================================================================
// REQ-GOV-086 [property]: P11 sanitization, Found/Fix/Retest, schemaVersion 1 JSON
// ============================================================================

test('REQ-GOV-086 property: diagnostics strip unsafe code points, redact home paths and personal emails, emit POSIX repo-relative paths, format Found/Fix/Retest, and emit deterministic schemaVersion 1 JSON', (t) => {
  const defaultSeed = 40_086;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, pick, nextInt } = createSeededProp(defaultSeed);

  runWithSeededReplay(seed, () => {
    const unsafeChars = [
      '\u0000',
      '\u0007',
      '\u0008',
      '\u000b',
      '\u000c',
      '\u001b',
      '\u007f',
      '\u0085',
      '\u009b',
      '\u061c',
      '\u200b',
      '\u200c',
      '\u200d',
      '\u200e',
      '\u200f',
      '\u2028',
      '\u2029',
      '\u202a',
      '\u202b',
      '\u202c',
      '\u202d',
      '\u202e',
      '\u2060',
      '\u2066',
      '\u2067',
      '\u2068',
      '\u2069',
      '\ufeff',
    ] as const;
    const home = os.homedir();
    const fakeRoot = path.join(home, 'repos', 'viewsesh-test');
    const totalTrials = 105;

    // Property trials over sanitizeDiagnosticText and formatFindingText (>= 100 boundary + randomized inputs)
    for (let trial = 0; trial < totalTrials; trial += 1) {
      const ch1 = trial < unsafeChars.length ? unsafeChars[trial] : pick(unsafeChars);
      const ch2 = pick(unsafeChars);
      const userSlug = `fixture-user-${nextInt(1, 999)}`;
      const lineNum = nextInt(1, 500);
      const raw = [
        `path=${home}/private/doc-${trial}.md`,
        `root=${fakeRoot}/docs/guide.md`,
        `unix=/Users/${userSlug}/secret/a.md`,
        `linux=/home/${userSlug}/work/b.md`,
        `win=C:\\Users\\${userSlug}\\repo\\c.md`,
        `emails=alice${trial}@personal.example bob.smith${trial}@example.com info@nobul.tech jose@nobul.tech`,
        `unsafe=${ch1}token${ch2}`,
      ].join(' ');

      const cleaned = sanitizeDiagnosticText(raw, [fakeRoot]);
      assert.equal(hasDisallowedCodePoint(cleaned), false, `${seedTag} trial ${trial}: sanitized output must contain zero REQ-HRN-108 code points`);
      assert.equal(cleaned.includes(home), false, `${seedTag} trial ${trial}: must redact os.homedir()`);
      assert.equal(cleaned.includes(`/Users/${userSlug}`), false, `${seedTag} trial ${trial}: must redact /Users/<name>`);
      assert.equal(cleaned.includes(`/home/${userSlug}`), false, `${seedTag} trial ${trial}: must redact /home/<name>`);
      assert.equal(cleaned.includes(`C:\\Users\\${userSlug}`), false, `${seedTag} trial ${trial}: must redact Windows user home path`);
      assert.equal(cleaned.includes(`alice${trial}@personal.example`), false, `${seedTag} trial ${trial}: must redact personal email`);
      assert.equal(cleaned.includes(`bob.smith${trial}@example.com`), false, `${seedTag} trial ${trial}: must redact non-project example.com email`);
      assert.ok(cleaned.includes('info@nobul.tech'), `${seedTag} trial ${trial}: must preserve published info@nobul.tech`);
      assert.ok(cleaned.includes('jose@nobul.tech'), `${seedTag} trial ${trial}: must preserve commander jose@nobul.tech`);

      const finding: DocRefFinding = {
        file: 'docs/guide.md',
        line: lineNum,
        severity: 'error',
        rule: 'rfi-citation',
        token: `RFI 7141-82${ch1}`,
        found: `cites ${home}/secret RFI 7141-82 from alice${trial}@personal.example${ch2}`,
        fix: 'Author replaces RFI 7141-82 with permanent D* or #<n>.',
        retest: 'npm run check:refs -- docs/guide.md',
      };
      const formatted = formatFindingText(finding);
      assertNoDisallowedPerLine(formatted, `${seedTag} trial ${trial}: formatFindingText must strip disallowed code points`);
      assert.equal(formatted.includes(home), false);
      assert.equal(formatted.includes(`alice${trial}@personal.example`), false);
      assert.match(
        formatted,
        new RegExp(`^Found: docs/guide\\.md:${lineNum} \\[rfi-citation\\] .+\\nFix: .+\\nRetest: npm run check:refs -- docs/guide\\.md$`),
      );
    }

    assert.ok(totalTrials >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    // End-to-end --json envelope and non-JSON text diagnostics on a hostile fixture file
    const hostileRoot = fixtureRepo(
      t,
      makeCleanTree({
        'docs/hostile.md': [
          '# Hostile fixture',
          '',
          `Contact alice@personal.example at ${home}/secret regarding RFI 7141-82\u202e and REQ-FAKE-999.`,
          `<!-- check-refs-allow: REQ-HRN-028 — historical migration note from alice@personal.example at ${home}/secret -->`,
          'Notes REQ-HRN-028 cleanly.',
          '<!-- check-refs-allow: D7141-050 — disallowed waiver note carrying \u200b hidden char -->',
          'Notes D7141-050 cleanly.',
          '',
        ].join('\n'),
      }),
    );

    const jsonRes = runDocRefs({ root: hostileRoot, files: ['docs/hostile.md'], json: true });
    assert.equal(jsonRes.exitCode, 1, `${seedTag} hostile fixture must exit 1`);
    assert.equal(jsonRes.stderr, '', `${seedTag} --json exit 1 must leave stderr empty`);
    assert.ok(jsonRes.stdout.endsWith('\n'), `${seedTag} --json stdout must end with trailing newline`);
    assertNoDisallowedPerLine(jsonRes.stdout, `${seedTag} --json stdout must contain zero disallowed code points`);
    assert.equal(jsonRes.stdout.includes(home), false, `${seedTag} --json stdout must not leak os.homedir()`);
    assert.equal(jsonRes.stdout.includes('alice@personal.example'), false, `${seedTag} --json stdout must not leak personal email`);

    const parsed = JSON.parse(jsonRes.stdout) as DocRefsJsonEnvelope;
    assertKeysByteSorted(parsed);
    assert.equal(
      jsonRes.stdout,
      `${JSON.stringify(parsed, null, 2)}\n`,
      `${seedTag} --json stdout must use deterministic 2-space indent with trailing newline`,
    );
    assert.deepEqual(Object.keys(parsed), [
      'activeWaivers',
      'blockingCount',
      'command',
      'filesScanned',
      'filesSkippedBinary',
      'findings',
      'schemaVersion',
      'strict',
      'warningCount',
    ]);
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.command, 'check:refs');
    assert.equal(parsed.strict, false);
    assert.equal(parsed.filesScanned, 1);
    assert.equal(parsed.blockingCount, parsed.findings.filter((f) => f.severity === 'error').length);
    assert.equal(parsed.warningCount, parsed.findings.filter((f) => f.severity === 'warning').length);
    assert.ok(parsed.blockingCount >= 2);
    assert.equal(parsed.activeWaivers.length, 1);
    assert.equal(parsed.activeWaivers[0]?.token, 'REQ-HRN-028');
    assert.equal(parsed.activeWaivers[0]?.reason.includes(home), false);
    assert.equal(parsed.activeWaivers[0]?.reason.includes('alice@personal.example'), false);
    assert.ok(
      parsed.findings.some((f) => f.rule === 'invalid-waiver' && f.severity === 'error'),
      `${seedTag} waiver carrying disallowed code point must emit sanitized invalid-waiver finding`,
    );
    for (const f of parsed.findings) {
      assert.equal(f.file.includes('\\'), false, `${seedTag} finding file must use POSIX separators`);
      assert.equal(path.isAbsolute(f.file), false, `${seedTag} finding file must be repo-relative`);
      assert.ok(f.found.length > 0 && f.fix.length > 0 && f.retest.length > 0);
    }

    const textRes = runDocRefs({ root: hostileRoot, files: ['docs/hostile.md'], json: false });
    assert.equal(textRes.exitCode, 1);
    assertActionableBlock(textRes.stderr, `${seedTag} REQ-GOV-086 text stderr`);
    assertNoDisallowedPerLine(textRes.stderr, `${seedTag} REQ-GOV-086 text stderr must contain zero disallowed code points`);
    assertNoDisallowedPerLine(textRes.stdout, `${seedTag} REQ-GOV-086 text stdout must contain zero disallowed code points`);
    assert.equal(textRes.stderr.includes(home), false);
    assert.equal(textRes.stderr.includes('alice@personal.example'), false);
  });
});

test('REQ-GOV-087: interior same-area REQ-* range expansion (<= 200 span) flags superseded interior IDs such as REQ-SEC-257 in REQ-SEC-250 to REQ-SEC-265 without flagging nonexistent gaps', (t) => {
  const secRfc = makeRfc({
    rfc: '0009',
    title: 'Session exports',
    status: 'Accepted',
    acceptedDate: '2026-12-28',
    acceptedBy: 'D1062-002',
    requires: ['0000'],
    reqRows: [
      '| REQ-SEC-250 | Export entry names come strictly from fixed parts and computed values (`D7141-001`). [example] | v0.1 |',
      '| REQ-SEC-257 | Superseded by REQ-SEC-265 (`D1062-001`). [example] | v0.1 |',
      '| REQ-SEC-260 | Active export path guard (`D7141-001`). [example] | v0.1 |',
      '| REQ-SEC-265 | Active replacement export security requirement (`D1062-001`). [example] | v0.1 |',
      '| REQ-SEC-500 | High-number active security requirement for span bound test (`D7141-001`). [example] | v0.1 |',
    ],
  });

  const root = fixtureRepo(
    t,
    makeCleanTree({
      'rfcs/0009-session-exports.md': secRfc,
    }),
  );

  // 1. All five same-area range syntaxes covering superseded interior ID must fail naming it, without flagging nonexistent interior gaps
  const rangeSyntaxes: readonly { label: string; expr: string }[] = [
    { label: 'full prefix to full prefix', expr: 'REQ-SEC-250 to REQ-SEC-265' },
    { label: 'full prefix to bare number', expr: 'REQ-SEC-250 to 265' },
    { label: 'backticked endpoints', expr: '`REQ-SEC-250` to `265`' },
    { label: 'en-dash shorthand', expr: 'REQ-SEC-250\u2013265' },
    { label: 'hyphen shorthand', expr: 'REQ-SEC-250-265' },
  ];

  for (let i = 0; i < rangeSyntaxes.length; i += 1) {
    const c = rangeSyntaxes[i];
    const rel = `docs/range-sup-${i}.md`;
    fs.writeFileSync(path.join(root, ...rel.split('/')), `# Range ${i}\n\nApplies ${c.expr} across exports.\n`, 'utf8');
    const res = runDocRefs({ root, files: [rel] });
    assert.equal(res.exitCode, 1, `${c.label} (${c.expr}): must exit 1 for superseded interior REQ-SEC-257`);
    const hit = res.envelope.findings.find((f) => f.rule === 'superseded-req' && f.severity === 'error' && f.token === 'REQ-SEC-257');
    assert.ok(hit !== undefined, `${c.label}: expected superseded-req finding for REQ-SEC-257; got ${JSON.stringify(res.envelope.findings)}`);
    assert.ok(hit.fix.includes('REQ-SEC-265'), `${c.label}: Fix must name active successor REQ-SEC-265; got "${hit.fix}"`);
    assert.equal(hit.retest, `npm run check:refs -- ${rel}`);
    assert.equal(
      res.envelope.findings.some((f) => f.rule === 'nonexistent-id'),
      false,
      `${c.label}: unallocated interior gap numbers must not emit nonexistent-id findings`,
    );
  }

  // 2. Clean same-area range with nonexistent interior gaps only (261..264 absent) must pass
  const gapRel = 'docs/range-gap-clean.md';
  fs.writeFileSync(path.join(root, ...gapRel.split('/')), '# Clean gap range\n\nApplies REQ-SEC-260 to REQ-SEC-265.\n', 'utf8');
  const gapRes = runDocRefs({ root, files: [gapRel] });
  assert.equal(gapRes.exitCode, 0, `range with nonexistent interior gaps only must pass; stderr=${gapRes.stderr}`);
  assert.deepEqual(gapRes.envelope.findings, []);

  // 3. Span > 200 (250 -> 500 = span 250) stays unexpanded and passes when endpoints are active
  const wideRel = 'docs/range-over-200.md';
  fs.writeFileSync(path.join(root, ...wideRel.split('/')), '# Wide range\n\nSpans REQ-SEC-250 to REQ-SEC-500.\n', 'utf8');
  const wideRes = runDocRefs({ root, files: [wideRel] });
  assert.equal(wideRes.exitCode, 0, `range with span > 200 must stay unexpanded; stderr=${wideRes.stderr}`);
  assert.deepEqual(wideRes.envelope.findings, []);

  // 4. Lineage prefix exempts interior superseded ID inside range
  const lineageRel = 'docs/range-lineage.md';
  fs.writeFileSync(path.join(root, ...lineageRel.split('/')), '# Lineage range\n\nNew rule replaces REQ-SEC-250 to REQ-SEC-265 cleanly.\n', 'utf8');
  const lineageRes = runDocRefs({ root, files: [lineageRel] });
  assert.equal(lineageRes.exitCode, 0, `lineage prefix before range must exempt interior superseded ID; stderr=${lineageRes.stderr}`);
  assert.deepEqual(lineageRes.envelope.findings, []);

  // 5. Audited single-token waiver suppresses interior superseded ID finding and records activeWaivers
  const waivedRel = 'docs/range-waived.md';
  fs.writeFileSync(
    path.join(root, ...waivedRel.split('/')),
    [
      '# Waived range',
      '',
      '<!-- check-refs-allow: REQ-SEC-257 — historical export range summary citing legacy span -->',
      'Historical export range REQ-SEC-250 to REQ-SEC-265 documented here.',
      '',
    ].join('\n'),
    'utf8',
  );
  const waivedRes = runDocRefs({ root, files: [waivedRel] });
  assert.equal(waivedRes.exitCode, 0, `valid waiver for interior superseded ID must exit 0; stderr=${waivedRes.stderr}`);
  assert.equal(waivedRes.envelope.blockingCount, 0);
  assert.ok(
    waivedRes.envelope.activeWaivers.some((w) => w.file === waivedRel && w.token === 'REQ-SEC-257'),
    `expected activeWaivers to record REQ-SEC-257; got ${JSON.stringify(waivedRes.envelope.activeWaivers)}`,
  );
});

// ============================================================================
// REQ-GOV-080 / REQ-GOV-087: Golden tool test fixtures, reserved range END tokens,
// and natural lineage phrasing (REQ-BLD-236 seeded property suite)
// ============================================================================

const DEFAULT_DOC_REFS_PROP_SEED = 40_081_236;

test('REQ-GOV-080 environment: audit:refs and check:refs --staged exclude non-guide Markdown fixtures under tools/*/test/fixtures/** while checking tools/AGENTS.md, tool guides, and TypeScript source/test files', (t) => {
  // Negative controls first: verify real tools guides and TypeScript source/test files remain strictly checked
  const badToolsGuideRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/AGENTS.md': '# Tools guide\n\nCites undefined REQ-FAKE-999 in directory guide.\n',
    }),
  );
  const badGuideProc = runCliProc(DOC_REFS_SRC, badToolsGuideRoot, ['--all', '--root', badToolsGuideRoot]);
  assert.equal(badGuideProc.status, 1, 'tools/AGENTS.md citing nonexistent requirement must exit 1 under audit:refs');
  assert.match(badGuideProc.stderr, /tools\/AGENTS\.md/);
  assert.match(badGuideProc.stderr, /REQ-FAKE-999/);
  assert.match(badGuideProc.stderr, /nonexistent-id/);
  assertActionableBlock(badGuideProc.stderr, 'REQ-GOV-080 tools/AGENTS.md negative control');

  const badWorkspaceClaudeRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/sample/CLAUDE.md': '# Sample workspace guide\n\nCites undefined REQ-FAKE-998.\n',
    }),
  );
  const badClaudeRes = runDocRefs({ root: badWorkspaceClaudeRoot, all: true });
  assert.equal(badClaudeRes.exitCode, 1, 'tools/*/CLAUDE.md citing nonexistent requirement must exit 1');
  assert.ok(
    badClaudeRes.envelope.findings.some((f) => f.file === 'tools/sample/CLAUDE.md' && f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-998'),
    `expected nonexistent-id on tools/sample/CLAUDE.md; got ${JSON.stringify(badClaudeRes.envelope.findings)}`,
  );
  assertActionableBlock(badClaudeRes.stderr, 'REQ-GOV-080 tools/*/CLAUDE.md negative control');

  const badToolTestRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/sample/test/sample.test.ts': [
        "import test from 'node:test';",
        '// Comment citing nonexistent REQ-FAKE-997 outside string literals.',
        "test('REQ-FAKE-996 nonexistent leading title', () => {});",
        '',
      ].join('\n'),
      'tools/sample/src/helper.ts': '// Source comment citing nonexistent REQ-FAKE-995.\nexport const v = 1;\n',
    }),
  );
  const badToolTestRes = runDocRefs({ root: badToolTestRoot, all: true });
  assert.equal(badToolTestRes.exitCode, 1, 'tools/*/test/*.test.ts and tools/*/src/*.ts defects must exit 1');
  assert.ok(
    badToolTestRes.envelope.findings.some((f) => f.file === 'tools/sample/test/sample.test.ts' && f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-997'),
    `expected TS comment defect on tools/sample/test/sample.test.ts; got ${JSON.stringify(badToolTestRes.envelope.findings)}`,
  );
  assert.ok(
    badToolTestRes.envelope.findings.some((f) => f.file === 'tools/sample/test/sample.test.ts' && f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-996'),
    `expected leading test-title defect on tools/sample/test/sample.test.ts; got ${JSON.stringify(badToolTestRes.envelope.findings)}`,
  );
  assert.ok(
    badToolTestRes.envelope.findings.some((f) => f.file === 'tools/sample/src/helper.ts' && f.rule === 'nonexistent-id' && f.token === 'REQ-FAKE-995'),
    `expected TS comment defect on tools/sample/src/helper.ts; got ${JSON.stringify(badToolTestRes.envelope.findings)}`,
  );
  assertActionableBlock(badToolTestRes.stderr, 'REQ-GOV-080 tools TS negative control');

  // Positive controls: real subprocess audit:refs and check:refs --staged exclude Markdown golden fixtures under tools/*/test/fixtures/**
  const goldenFixture = [
    '# Harness matrix golden fixture',
    '',
    '| Artifact | Alpha | Beta | Gamma |',
    '| --- | --- | --- | --- |',
    '| guides | probe REQ-HAL-001 | probe REQ-HBE-001 | probe REQ-HGA-001 |',
    '',
  ].join('\n');
  const nestedGoldenFixture = ['# Nested tool fixture', '', 'Synthetic output referencing REQ-HGA-001, D9999-999, and RFC-0032.', ''].join('\n');

  const cleanRoot = fixtureRepo(
    t,
    makeCleanTree({
      'tools/AGENTS.md': '# Tools guide\n\nFollow REQ-GOV-080 and D1062-001.\n',
      'tools/sample/CLAUDE.md': '# Sample workspace guide\n\nFollow P25 and REQ-GOV-050.\n',
      'tools/agent-sync/test/fixtures/harness-matrix.golden.md': goldenFixture,
      'tools/sample/test/fixtures/nested/output.golden.md': nestedGoldenFixture,
    }),
  );

  const auditProc = runCliProc(DOC_REFS_SRC, cleanRoot, ['--all', '--json', '--root', cleanRoot]);
  assert.equal(
    auditProc.status,
    0,
    `audit:refs must exclude tools/*/test/fixtures/** Markdown golden fixtures; stdout=${auditProc.stdout} stderr=${auditProc.stderr}`,
  );
  assert.equal(auditProc.stderr, '', '--json exit 0 must leave stderr empty');
  const auditEnv = JSON.parse(auditProc.stdout) as DocRefsJsonEnvelope;
  assert.equal(auditEnv.blockingCount, 0, `expected 0 blocking findings; got ${JSON.stringify(auditEnv.findings)}`);
  assert.equal(auditEnv.warningCount, 0, `expected 0 warning findings; got ${JSON.stringify(auditEnv.findings)}`);
  assert.equal(
    auditEnv.findings.some((f) => f.file.includes('/test/fixtures/')),
    false,
    `golden Markdown fixtures under tools/*/test/fixtures/** must emit zero findings; got ${JSON.stringify(auditEnv.findings)}`,
  );

  // Staged golden fixture edit must also stay excluded under check:refs --staged
  const goldenPath = path.join(cleanRoot, 'tools', 'agent-sync', 'test', 'fixtures', 'harness-matrix.golden.md');
  fs.writeFileSync(goldenPath, `${goldenFixture}\nSynthetic trailing row citing REQ-HAL-001.\n`, 'utf8');
  git(cleanRoot, ['add', 'tools/agent-sync/test/fixtures/harness-matrix.golden.md']);
  const stagedProc = runCliProc(DOC_REFS_SRC, cleanRoot, ['--staged', '--json', '--root', cleanRoot]);
  assert.equal(
    stagedProc.status,
    0,
    `check:refs --staged must exclude tools/*/test/fixtures/** Markdown golden fixtures; stdout=${stagedProc.stdout} stderr=${stagedProc.stderr}`,
  );
  const stagedEnv = JSON.parse(stagedProc.stdout) as DocRefsJsonEnvelope;
  assert.equal(stagedEnv.blockingCount, 0, `expected 0 blocking staged findings; got ${JSON.stringify(stagedEnv.findings)}`);
});

test('REQ-GOV-087 property: declared reserved range END tokens and natural lineage phrasings pass while unpaired/unreserved IDs and bare or cross-block retired citations fail across >= 100 seeded inputs', (t) => {
  // 1. REQ-BLD-236 + REQ-HRN-071: verify deterministic replay-seed validation fails closed on malformed seeds
  assertInvalidPropSeedsFailClosed(DEFAULT_DOC_REFS_PROP_SEED);
  const { seed, seedTag, rng, pick } = createSeededProp(DEFAULT_DOC_REFS_PROP_SEED);

  runWithSeededReplay(seed, () => {
    const extendedReadme = makeRfcsReadme()
      .replace(
        '| `REQ-HOK-600` to `649` | 0042 (reserved issue-preflight) |',
        ['| `REQ-HOK-600` to `649` | 0042 (reserved issue-preflight) |', '| `REQ-RES-010` to `050` | 0043 (reserved unwritten spec) |'].join('\n'),
      )
      .replace(
        '| [0034](0034-superseded-spec.md) | Superseded legacy spec | Superseded |',
        [
          '| [0034](0034-superseded-spec.md) | Superseded legacy spec | Superseded |',
          '| [0038](0038-rejected-tdd.md) | Rejected verification spec | Rejected |',
          '| [0041](0041-issue-governance.md) | Issue governance | Accepted |',
          '| [0042](0042-issue-preflight.md) | Issue preflight hook | Accepted |',
        ].join('\n'),
      );

    const root = fixtureRepo(
      t,
      makeCleanTree({
        'rfcs/README.md': extendedReadme,
        'rfcs/0038-rejected-tdd.md': makeRfc({
          rfc: '0038',
          title: 'Rejected verification spec',
          status: 'Rejected',
          requires: ['0000'],
          reqRows: ['| REQ-TDD-001 | Rejected verification clause (`D7141-050`). [example] | v0.0 |'],
        }),
        'rfcs/0041-issue-governance.md': makeRfc({
          rfc: '0041',
          title: 'Issue governance',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-002',
          requires: ['0000'],
          reqRows: [
            '| REQ-ISS-001 | Issue templates compile cleanly (`D1062-002`). [example] | v0.0 |',
            '| REQ-ISS-002 | Issue check verifies templates (`D1062-002`). [example] | v0.0 |',
          ],
        }),
        'rfcs/0042-issue-preflight.md': makeRfc({
          rfc: '0042',
          title: 'Issue preflight hook',
          status: 'Accepted',
          acceptedDate: '2026-12-28',
          acceptedBy: 'D1062-002',
          requires: ['0000', '0041'],
          reqRows: [
            '| REQ-HOK-600 | Preflight evaluates issue commands (`D1062-002`). [example] | v0.0 |',
            '| REQ-HOK-601 | Preflight checks issue create flags (`D1062-002`). [example] | v0.0 |',
          ],
        }),
      }),
    );

    type NegativeCase = {
      rel: string;
      label: string;
      content: string;
      expectedRule: string;
      expectedToken: string;
    };
    type PositiveCase = {
      rel: string;
      label: string;
      content: string;
    };

    const negativeCases: NegativeCase[] = [];
    const addNeg = (label: string, body: string, expectedRule: string, expectedToken: string, eol: '\n' | '\r\n' = '\n'): void => {
      const idx = negativeCases.length;
      const rel = `docs/prop-neg-${String(idx).padStart(3, '0')}.md`;
      const content = `# Negative case ${idx}${eol}${eol}${body.replace(/\r?\n/g, eol)}${eol}`;
      negativeCases.push({ rel, label, content, expectedRule, expectedToken });
    };

    // Deterministic boundary & malformed negative cases: unpaired/mismatched/off-by-one/cross-area/cross-block reserved END tokens
    addNeg('unpaired REQ-ISS-099', 'Bare REQ-ISS-099 without range start.', 'nonexistent-id', 'REQ-ISS-099');
    addNeg('unpaired backticked REQ-HOK-649', 'Bare `REQ-HOK-649` without range start.', 'nonexistent-id', 'REQ-HOK-649');
    addNeg('unpaired REQ-UI-259', 'Bare REQ-UI-259 stands alone.', 'nonexistent-id', 'REQ-UI-259');
    addNeg('unpaired REQ-RES-050', 'Bare REQ-RES-050 stands alone.', 'nonexistent-id', 'REQ-RES-050');
    addNeg('defined non-start REQ-ISS-002 paired with REQ-ISS-099', 'Spans `REQ-ISS-002` to `REQ-ISS-099` improperly.', 'nonexistent-id', 'REQ-ISS-099');
    addNeg('defined non-start REQ-HOK-601 paired with REQ-HOK-649', 'Spans `REQ-HOK-601` to `REQ-HOK-649` improperly.', 'nonexistent-id', 'REQ-HOK-649');
    addNeg('defined non-start REQ-UI-200 paired with REQ-UI-259', 'Spans REQ-UI-200 to REQ-UI-259 improperly.', 'nonexistent-id', 'REQ-UI-259');
    addNeg('off-by-one end REQ-ISS-098', 'Spans `REQ-ISS-001` to `REQ-ISS-098`.', 'nonexistent-id', 'REQ-ISS-098');
    addNeg('off-by-one end REQ-ISS-100', 'Spans `REQ-ISS-001` to `REQ-ISS-100`.', 'nonexistent-id', 'REQ-ISS-100');
    addNeg('off-by-one end REQ-HOK-648', 'Spans `REQ-HOK-600` to `REQ-HOK-648`.', 'nonexistent-id', 'REQ-HOK-648');
    addNeg('off-by-one end REQ-HOK-650', 'Spans `REQ-HOK-600` to `REQ-HOK-650`.', 'nonexistent-id', 'REQ-HOK-650');
    addNeg('cross-area start/end REQ-ISS-001 to REQ-HOK-649', 'Spans `REQ-ISS-001` to `REQ-HOK-649`.', 'nonexistent-id', 'REQ-HOK-649');
    addNeg('cross-area start/end REQ-HOK-600 to REQ-ISS-099', 'Spans `REQ-HOK-600` to `REQ-ISS-099`.', 'nonexistent-id', 'REQ-ISS-099');
    addNeg(
      'cross-block split REQ-ISS-001 to / blank / REQ-ISS-099',
      'Reserve REQ-ISS-001 to\n\nREQ-ISS-099 across paragraphs.',
      'nonexistent-id',
      'REQ-ISS-099',
    );
    addNeg(
      'cross-heading split REQ-HOK-600 to / H2 / REQ-HOK-649',
      'Reserve REQ-HOK-600 to\n## Next\nREQ-HOK-649 below heading.',
      'nonexistent-id',
      'REQ-HOK-649',
    );
    addNeg('malformed separator slash REQ-ISS-001 / REQ-ISS-099', 'Lists REQ-ISS-001 / REQ-ISS-099 without range.', 'nonexistent-id', 'REQ-ISS-099');
    addNeg('malformed separator comma REQ-HOK-600, REQ-HOK-649', 'Lists REQ-HOK-600, REQ-HOK-649 without range.', 'nonexistent-id', 'REQ-HOK-649');
    addNeg('unreserved pair REQ-FAKE-001 to REQ-FAKE-099', 'Spans REQ-FAKE-001 to REQ-FAKE-099.', 'nonexistent-id', 'REQ-FAKE-099');
    addNeg('unpaired reserved start REQ-HOC-001', 'Bare REQ-HOC-001 without range suffix.', 'nonexistent-id', 'REQ-HOC-001');
    addNeg('unpaired reserved start REQ-UI-243', 'Bare REQ-UI-243 without range suffix.', 'nonexistent-id', 'REQ-UI-243');

    // Deterministic boundary & malformed negative cases: bare retired citations, cross-block lineage splits, and false-friend non-lineage prose
    addNeg('bare superseded feature F-HRN-028', 'Active text cites F-HRN-028 directly.', 'superseded-feature', 'F-HRN-028');
    addNeg('bare superseded req REQ-HRN-028', 'Active text cites REQ-HRN-028 directly.', 'superseded-req', 'REQ-HRN-028');
    addNeg('bare superseded decision D7141-050', 'Active text cites D7141-050 directly.', 'superseded-decision', 'D7141-050');
    addNeg('bare rejected RFC-0032', 'Active text cites RFC-0032 directly.', 'rejected-rfc', 'RFC-0032');
    addNeg('bare rejected RFC-0038', 'Active text cites RFC-0038 directly.', 'rejected-rfc', 'RFC-0038');
    addNeg('bare superseded RFC-0034', 'Active text cites RFC-0034 directly.', 'superseded-rfc', 'RFC-0034');
    addNeg('bare retired feature F-OLD-001', 'Active text cites F-OLD-001 directly.', 'retired-feature', 'F-OLD-001');
    addNeg('cross-block supersede F-HRN-028', 'We will supersede\n\nF-HRN-028 in another paragraph.', 'superseded-feature', 'F-HRN-028');
    addNeg('cross-block supersessions (D7141-050)', 'Prior supersessions\n\n(D7141-050) in another paragraph.', 'superseded-decision', 'D7141-050');
    addNeg('cross-block marking F-HRN-028 / blank / superseded', 'Marking F-HRN-028\n\nsuperseded in another paragraph.', 'superseded-feature', 'F-HRN-028');
    addNeg(
      'cross-block compound rejected RFC-0032 per D2ffd-002 / blank / and RFC-0038',
      'Rejected RFC-0032 per D2ffd-002\n\nand RFC-0038 in another paragraph.',
      'rejected-rfc',
      'RFC-0038',
    );
    addNeg('cross-heading marking / H2 / REQ-HRN-028 superseded', 'Marking\n## Section\nREQ-HRN-028 active here.', 'superseded-req', 'REQ-HRN-028');
    addNeg('false-friend marking active F-HRN-028', 'Plan keeps marking F-HRN-028 active on cutover.', 'superseded-feature', 'F-HRN-028');
    addNeg('false-friend parenthetical without supersessions', 'Discussion notes (D7141-050) for planning.', 'superseded-decision', 'D7141-050');
    addNeg('false-friend per D and B without rejected', 'Guidance cites per D2ffd-002 and RFC-0038 directly.', 'rejected-rfc', 'RFC-0038');
    addNeg('false-friend later sentence supersede', 'Active rule cites D7141-050. Next sentence mentions supersede.', 'superseded-decision', 'D7141-050');

    // Randomized negative cases to bring negative count to 60
    const unreservedRandomTargets = ['REQ-ISS-050', 'REQ-HOK-625', 'REQ-UI-250', 'REQ-RES-025', 'REQ-HOC-099', 'REQ-ZZZ-777'];
    const retiredPool: readonly { token: string; rule: string }[] = [
      { token: 'F-HRN-028', rule: 'superseded-feature' },
      { token: 'REQ-HRN-028', rule: 'superseded-req' },
      { token: 'D7141-050', rule: 'superseded-decision' },
      { token: 'D2432-002', rule: 'superseded-decision' },
      { token: 'RFC-0032', rule: 'rejected-rfc' },
      { token: 'RFC-0038', rule: 'rejected-rfc' },
      { token: 'RFC-0034', rule: 'superseded-rfc' },
      { token: 'F-OLD-001', rule: 'retired-feature' },
    ];
    const blockBreaks = ['\n\n', '\n## Break\n', '\n- ', '\n> '];
    while (negativeCases.length < 60) {
      const eol: '\n' | '\r\n' = rng() < 0.5 ? '\n' : '\r\n';
      const variant = negativeCases.length % 3;
      if (variant === 0) {
        const tok = pick(unreservedRandomTargets);
        const wrap = rng() < 0.5 ? `\`${tok}\`` : tok;
        addNeg(`randomized unreserved ${tok}`, `Unreserved token ${wrap} cited in active prose.`, 'nonexistent-id', tok, eol);
      } else if (variant === 1) {
        const target = pick(retiredPool);
        const brk = pick(blockBreaks);
        const kw = pick(['supersede', 'supersessions', 'rejected']);
        addNeg(`randomized cross-block ${kw} ${target.token}`, `Context mentions ${kw}${brk}${target.token} outside block.`, target.rule, target.token, eol);
      } else {
        const target = pick(retiredPool);
        const wrap = rng() < 0.5 ? `\`${target.token}\`` : target.token;
        addNeg(`randomized bare ${target.token}`, `Ordinary active documentation references ${wrap} without lineage.`, target.rule, target.token, eol);
      }
    }

    // Build 60 positive cases (deterministic boundary + randomized) covering REQ-GOV-087 reserved range END tokens and natural lineage phrasing
    const positiveCases: PositiveCase[] = [];
    const addPos = (label: string, body: string, eol: '\n' | '\r\n' = '\n'): void => {
      const idx = positiveCases.length;
      const rel = `docs/prop-pos-${String(idx).padStart(3, '0')}.md`;
      const content = `# Positive case ${idx}${eol}${eol}${body.replace(/\r?\n/g, eol)}${eol}`;
      positiveCases.push({ rel, label, content });
    };

    // Deterministic boundary positive cases: REQ-GOV-087 declared reserved range END tokens paired with declared starts
    addPos('REQ-ISS-001 to REQ-ISS-099 backticked', 'Requirements reserve `REQ-ISS-001` to `REQ-ISS-099` in the RFC index.');
    addPos('REQ-HOK-600 to REQ-HOK-649 backticked', 'Requirements reserve `REQ-HOK-600` to `REQ-HOK-649` in the RFC index.');
    addPos('REQ-ISS-001 to REQ-ISS-099 plain', 'Requirements reserve REQ-ISS-001 to REQ-ISS-099 cleanly.');
    addPos('REQ-HOK-600 to REQ-HOK-649 plain', 'Requirements reserve REQ-HOK-600 to REQ-HOK-649 cleanly.');
    addPos('en-dash reserved ends', 'Spans `REQ-ISS-001`\u2013`REQ-ISS-099` and `REQ-HOK-600`\u2013`REQ-HOK-649`.');
    addPos('hyphen reserved ends', 'Spans REQ-ISS-001-REQ-ISS-099 and REQ-HOK-600-REQ-HOK-649.');
    addPos('unwritten sub-range REQ-UI-243 to REQ-UI-259', 'Reserved sub-range `REQ-UI-243` to `REQ-UI-259` stays valid.');
    addPos('unwritten range REQ-RES-010 to REQ-RES-050', 'Reserved unwritten spec range `REQ-RES-010` to `REQ-RES-050` stays valid.');
    addPos('cross-line LF reserved end', 'Requirements reserve `REQ-ISS-001` to\n`REQ-ISS-099` inside one paragraph.', '\n');
    addPos('cross-line CRLF reserved end', 'Requirements reserve `REQ-HOK-600`\nto `REQ-HOK-649` inside one paragraph.', '\r\n');

    // Deterministic boundary positive cases: REQ-GOV-087 natural lineage phrasing
    addPos('infinitive supersede feature', 'Update metadata and supersede F-HRN-028 on cutover.');
    addPos('infinitive supersede backticked req', 'Future rule will supersede `REQ-HRN-028` cleanly.');
    addPos('infinitive supersede decision and RFC', 'Adoption will supersede D7141-050 and supersede RFC-0034.');
    addPos('cross-line infinitive supersede', 'Cutover steps supersede\n`F-HRN-028` cleanly.');
    addPos('noun supersessions (D7141-050)', 'Historical supersessions (D7141-050) remain recorded.');
    addPos('noun supersessions (`REQ-HRN-028`)', 'Recorded supersessions (`REQ-HRN-028`) stay linked cleanly.');
    addPos('noun supersessions (F-HRN-028)', 'Documented supersessions (F-HRN-028) stay traceable.');
    addPos('noun supersession (RFC-0034)', 'Prior supersession (RFC-0034) is logged in frontmatter.');
    addPos('marking feature superseded', 'Cutover finishes marking F-HRN-028 superseded cleanly.');
    addPos('marking backticked feature quoted superseded', 'Cutover finishes marking `F-HRN-028` `"superseded"` cleanly.');
    addPos('marking RFC-0005 req superseded', 'Marking RFC-0005 `REQ-HRN-028` superseded at acceptance.');
    addPos('marking decision superseded', 'Updating table by marking D7141-050 superseded.');
    addPos('cross-line marking superseded', 'Cutover finishes marking `F-HRN-028`\n`"superseded"` cleanly.');
    addPos('compound rejected A per D and B plain', 'Status boundary notes (rejected RFC-0032 per D2ffd-002 and RFC-0038 per D1062-002).');
    addPos('compound rejected A per D and B backticked', 'Status boundary notes (rejected `RFC-0032` per `D2ffd-002` and `RFC-0038` per `D1062-002`).');
    addPos('compound rejected A per D and B without second per', 'Boundary tracks rejected RFC-0032 per D1062-001 and RFC-0038 cleanly.');
    addPos('cross-line compound rejected', 'Status boundary notes (rejected `RFC-0032` per `D2ffd-002`\nand `RFC-0038` per `D1062-002`).', '\r\n');

    // Randomized positive cases to bring positive count to 60 (total >= 120 generated inputs!)
    const reservedPairs: readonly [string, string][] = [
      ['REQ-ISS-001', 'REQ-ISS-099'],
      ['REQ-HOK-600', 'REQ-HOK-649'],
      ['REQ-UI-243', 'REQ-UI-259'],
      ['REQ-RES-010', 'REQ-RES-050'],
    ];
    const rangeSeps = [' to ', '\u2013', '-'] as const;
    const activeDecs = ['D1062-001', 'D1062-002', 'D1062-003', 'D2ffd-001', 'D2ffd-002'] as const;
    const supersedeTargets = ['F-HRN-028', 'REQ-HRN-028', 'D7141-050', 'D2432-002', 'RFC-0034'] as const;

    while (positiveCases.length < 60) {
      const eol: '\n' | '\r\n' = rng() < 0.5 ? '\n' : '\r\n';
      const bt = (tok: string): string => (rng() < 0.5 ? `\`${tok}\`` : tok);
      const kind = positiveCases.length % 5;
      if (kind === 0) {
        const [startTok, endTok] = pick(reservedPairs);
        const sep = pick(rangeSeps);
        const body =
          sep === ' to ' && rng() < 0.35
            ? `Spec reserves ${bt(startTok)} to\n${bt(endTok)} for this area.`
            : `Spec reserves ${bt(startTok)}${sep}${bt(endTok)} for this area.`;
        addPos(`randomized reserved pair ${startTok}..${endTok}`, body, eol);
      } else if (kind === 1) {
        const tok = pick(supersedeTargets);
        const joiner = rng() < 0.35 ? '\n' : ' ';
        addPos(`randomized supersede ${tok}`, `Migration steps supersede${joiner}${bt(tok)} cleanly.`, eol);
      } else if (kind === 2) {
        const tok = pick(supersedeTargets);
        addPos(`randomized supersessions (${tok})`, `Audit tracks supersessions (${bt(tok)}) inline.`, eol);
      } else if (kind === 3) {
        const tok = pick(supersedeTargets);
        const supWord = pick(['superseded', '"superseded"', '`"superseded"`']);
        const mid = rng() < 0.3 ? 'RFC-0005 ' : '';
        addPos(`randomized marking ${tok} ${supWord}`, `Migration completes marking ${mid}${bt(tok)} ${supWord} cleanly.`, eol);
      } else {
        const d1 = pick(activeDecs);
        const d2 = pick(activeDecs);
        const joiner = rng() < 0.35 ? '\nand ' : ' and ';
        const tail = rng() < 0.5 ? ` per ${bt(d2)}` : '';
        addPos(`randomized compound rejected (${d1}/${d2})`, `Review notes (rejected ${bt('RFC-0032')} per ${bt(d1)}${joiner}${bt('RFC-0038')}${tail}).`, eol);
      }
    }

    assert.ok(negativeCases.length + positiveCases.length >= 100, `${seedTag} REQ-BLD-236 requires >= 100 generated inputs`);

    for (const c of negativeCases) fs.writeFileSync(path.join(root, ...c.rel.split('/')), c.content, 'utf8');
    for (const c of positiveCases) fs.writeFileSync(path.join(root, ...c.rel.split('/')), c.content, 'utf8');

    // 2. Verify all 60 negative/boundary/malformed inputs fail individually with exact expected rule, token, and Found/Fix/Retest diagnostics
    const negRes = runDocRefs({ root, files: negativeCases.map((c) => c.rel) });
    assert.equal(negRes.exitCode, 1, `${seedTag} negative batch must exit 1`);
    const negByFile = new Map<string, DocRefFinding[]>();
    for (const f of negRes.envelope.findings) {
      const list = negByFile.get(f.file) ?? [];
      list.push(f);
      negByFile.set(f.file, list);
    }
    for (const c of negativeCases) {
      const hits = negByFile.get(c.rel) ?? [];
      const match = hits.find((f) => f.severity === 'error' && f.rule === c.expectedRule && f.token === c.expectedToken);
      assert.ok(
        match !== undefined,
        `${seedTag} negative case "${c.label}" (${c.rel}) expected error [${c.expectedRule}] on ${c.expectedToken}; got ${JSON.stringify(hits)}`,
      );
      assert.equal(match.retest, `npm run check:refs -- ${c.rel}`, `${seedTag} negative case "${c.label}" retest mismatch`);
      assertActionableBlock(formatFindingText(match), `${seedTag} REQ-GOV-087 negative (${c.label})`);
    }

    // 3. Verify all 60 positive inputs pass cleanly with zero findings
    const posRes = runDocRefs({ root, files: positiveCases.map((c) => c.rel) });
    const posByFile = new Map<string, DocRefFinding[]>();
    for (const f of posRes.envelope.findings) {
      const list = posByFile.get(f.file) ?? [];
      list.push(f);
      posByFile.set(f.file, list);
    }
    for (const c of positiveCases) {
      const hits = posByFile.get(c.rel) ?? [];
      assert.deepEqual(hits, [], `${seedTag} positive case "${c.label}" (${c.rel}) must emit 0 findings; got ${JSON.stringify(hits)}`);
    }
    assert.equal(posRes.exitCode, 0, `${seedTag} positive batch must exit 0; stderr=${posRes.stderr}`);
  });
});

function assertNoDisallowedInlinePerLine(text: string, label: string): void {
  for (const line of text.split('\n')) {
    for (let i = 0; i < line.length; i += 1) {
      const c = line.charCodeAt(i);
      const isDisallowed =
        c <= 0x1f ||
        (c >= 0x7f && c <= 0x9f) ||
        c === 0x061c ||
        (c >= 0x200b && c <= 0x200f) ||
        (c >= 0x2028 && c <= 0x202e) ||
        (c >= 0x2060 && c <= 0x2069) ||
        c === 0xfeff;
      assert.equal(isDisallowed, false, `${label}: disallowed code point U+${c.toString(16).toUpperCase().padStart(4, '0')}`);
    }
  }
}

test('REQ-GOV-050 detects cross-line wrapped parenthetical decision citations inside P1-P25 bodies in docs/design-principles.md while allowing non-decision parentheticals', (t) => {
  const decisionsWith048 = makeDecisionsMd([
    '| D7141-048 | Read design principles in full at session start. | 2026-12-08 | commander | founding prompt | Ensures every session loads the repository constitution before editing. | |',
  ]);

  // Positive control: wrapped non-decision parenthetical (see\n  RFC-0000) inside P1 passes with exit 0.
  const cleanPrinciples = makeDesignPrinciples({
    p1Extra: '(see\n  RFC-0000) for process scope.',
  });
  const cleanRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/decisions.md': decisionsWith048,
      'docs/design-principles.md': cleanPrinciples,
    }),
  );
  const cleanRes = runDocRefs({ root: cleanRoot, files: ['docs/design-principles.md'] });
  assert.equal(cleanRes.exitCode, 0, `non-decision wrapped parenthetical must pass; stderr=${cleanRes.stderr}`);
  assert.deepEqual(cleanRes.envelope.findings, []);

  // Negative controls: cross-line wrapped (see\n  D7141-048) in P1 and (history\n  and D7141-048\n  note) in P2 must fail with exact 1-based line numbers.
  const wrappedPrinciples = makeDesignPrinciples({
    p1Extra: '(see\n  D7141-048).',
  }).replace(
    '- **P2 Principle 2.** Concise standalone repository rule number 2.',
    '- **P2 Principle 2.** Concise standalone repository rule number 2 (history\n  and D7141-048\n  note).',
  );
  const wrappedLines = wrappedPrinciples.split('\n');
  const expectedP1Line = wrappedLines.findIndex((line) => line.includes('  D7141-048).')) + 1;
  const expectedP2Line = wrappedLines.findIndex((line) => line.includes('  and D7141-048')) + 1;
  assert.ok(expectedP1Line > 1 && expectedP2Line > expectedP1Line, 'fixture must place wrapped citations on distinct 1-based lines');

  const wrappedRoot = fixtureRepo(
    t,
    makeCleanTree({
      'docs/decisions.md': decisionsWith048,
      'docs/design-principles.md': wrappedPrinciples,
    }),
  );
  const badRes = runDocRefs({ root: wrappedRoot, files: ['docs/design-principles.md'] });
  assert.equal(badRes.exitCode, 1, `cross-line wrapped (D*) citations must fail exit 1; findings=${JSON.stringify(badRes.envelope.findings)}`);

  const dpFindings = badRes.envelope.findings.filter(
    (f) => f.file === 'docs/design-principles.md' && f.severity === 'error' && f.rule === 'design-principles-citation' && f.token === 'D7141-048',
  );
  assert.deepEqual(
    dpFindings.map((f) => f.line),
    [expectedP1Line, expectedP2Line],
    `expected exact 1-based lines [${expectedP1Line}, ${expectedP2Line}] for wrapped (D7141-048); got ${JSON.stringify(badRes.envelope.findings)}`,
  );
  for (const f of dpFindings) {
    assertActionableBlock(formatFindingText(f), `REQ-GOV-050 line ${f.line}`);
    assertNoDisallowedInlinePerLine(formatFindingText(f), `REQ-GOV-050 line ${f.line} sanitized`);
  }
});

test('REQ-GOV-085 rejects check-refs-allow waivers carrying REQ-HRN-108 disallowed code points in reason or token before placeholder and length validation', (t) => {
  const root = fixtureRepo(t, makeCleanTree());

  // Positive control: clean concrete waiver suppresses the superseded fixture decision and records an active waiver.
  const okRel = 'docs/waiver-clean.md';
  fs.writeFileSync(
    path.join(root, ...okRel.split('/')),
    [
      '# Clean waiver control',
      '',
      '<!-- check-refs-allow: D7141-050 \u2014 Historical audit citation retained verbatim for context. -->',
      'Historical citation D7141-050.',
      '',
    ].join('\n'),
    'utf8',
  );
  const okRes = runDocRefs({ root, files: [okRel] });
  assert.equal(okRes.exitCode, 0, `clean waiver positive control must exit 0; stderr=${okRes.stderr}`);
  assert.equal(okRes.envelope.activeWaivers.length, 1);
  assert.equal(okRes.envelope.activeWaivers[0]?.token, 'D7141-050');

  // Negative controls: disallowed code-point padding in reason or token must fail with invalid-waiver and zero activeWaivers.
  const badCases: readonly [string, string, string][] = [
    ['ten U+200B reason', 'docs/waiver-zw-only.md', '<!-- check-refs-allow: D7141-050 \u2014 \u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B\u200B -->'],
    ['placeholder none plus six U+200B', 'docs/waiver-zw-none.md', '<!-- check-refs-allow: D7141-050 \u2014 none\u200B\u200B\u200B\u200B\u200B\u200B -->'],
    ['short plus five U+200B', 'docs/waiver-zw-short.md', '<!-- check-refs-allow: D7141-050 \u2014 short\u200B\u200B\u200B\u200B\u200B -->'],
    ['short plus five U+202E', 'docs/waiver-bidi-short.md', '<!-- check-refs-allow: D7141-050 \u2014 short\u202E\u202E\u202E\u202E\u202E -->'],
    [
      'U+200B inside waiver token',
      'docs/waiver-zw-token.md',
      '<!-- check-refs-allow: D7141\u200B-050 \u2014 Historical audit citation retained verbatim for context. -->',
    ],
  ];

  for (const [label, rel, commentLine] of badCases) {
    fs.writeFileSync(
      path.join(root, ...rel.split('/')),
      ['# Waiver negative control', '', commentLine, 'Historical citation D7141-050.', ''].join('\n'),
      'utf8',
    );
    const res = runDocRefs({ root, files: [rel] });
    assert.equal(res.exitCode, 1, `${label}: expected exit 1, got ${res.exitCode} (activeWaivers=${JSON.stringify(res.envelope.activeWaivers)})`);
    assert.equal(res.envelope.activeWaivers.length, 0, `${label}: must emit zero active waivers, got ${JSON.stringify(res.envelope.activeWaivers)}`);
    const invalidFinding = res.envelope.findings.find((f) => f.file === rel && f.line === 3 && f.severity === 'error' && f.rule === 'invalid-waiver');
    assert.ok(invalidFinding !== undefined, `${label}: expected invalid-waiver finding at line 3; got ${JSON.stringify(res.envelope.findings)}`);
    assertActionableBlock(formatFindingText(invalidFinding), `REQ-GOV-085 ${label}`);
    assertNoDisallowedInlinePerLine(formatFindingText(invalidFinding), `REQ-GOV-085 ${label} sanitized`);
  }
});

test('REQ-GOV-094 scans active docs/decisions.md Decision and rationale cells for session shorthand across audit, check, strict, staged, and diff while keeping untouched committed Decision cells advisory', (t) => {
  const row090Base = '| D7141-090 | Committed historical rule mentioning Option A in prose. | 2026-12-08 | commander | founding prompt | | |';
  const row091Sup =
    '| D7141-091 | Superseded historical rule mentioning Phase 3 and Option B. | 2026-12-08 | commander | founding prompt | Superseded rationale mentioning Wave 2. | D1062-001 |';
  const row1062Active =
    '| D1062-090 | Active policy with permanent wording only. | 2026-12-28 | commander | commander ruling | Rationale referencing Wave 1 sequencing for advisory check. | |';

  const baseDecisions = makeDecisionsMd([row1062Active]).replace(
    '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
    ['| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |', row090Base, row091Sup].join('\n'),
  );

  const root = fixtureRepo(t, makeCleanTree({ 'docs/decisions.md': baseDecisions }));
  const baseSha = git(root, ['rev-parse', 'HEAD']);
  const baseLines = baseDecisions.split('\n');
  const line090 = baseLines.findIndex((l) => l.startsWith('| D7141-090 |')) + 1;
  const line091 = baseLines.findIndex((l) => l.startsWith('| D7141-091 |')) + 1;
  const line1062 = baseLines.findIndex((l) => l.startsWith('| D1062-090 |')) + 1;
  assert.ok(line090 > 0 && line091 > 0 && line1062 > 0);

  // 1. audit:refs emits advisory warnings on active rows carrying shorthand with exit 0 and skips the superseded row.
  const auditRes = runDocRefs({ root, all: true });
  assert.equal(auditRes.exitCode, 0, `audit:refs must exit 0 for advisory shorthand warnings; stderr=${auditRes.stderr}`);
  const auditDec = auditRes.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
  assert.ok(
    auditDec.some((f) => f.severity === 'warning' && f.line === line090 && f.token === 'Option A'),
    `audit:refs must warn on active D7141-090 Option A; got ${JSON.stringify(auditDec)}`,
  );
  assert.ok(
    auditDec.some((f) => f.severity === 'warning' && f.line === line1062 && f.token === 'Wave 1'),
    `audit:refs must warn on active D1062-090 Wave 1; got ${JSON.stringify(auditDec)}`,
  );
  assert.equal(
    auditDec.some((f) => f.line === line091),
    false,
    `audit:refs must skip superseded row D7141-091; got ${JSON.stringify(auditDec)}`,
  );

  // 2. check:refs -- docs/decisions.md emits advisory warnings with exit 0; --strict promotes both to blocking errors with exit 1.
  const fileRes = runDocRefs({ root, files: ['docs/decisions.md'] });
  assert.equal(fileRes.exitCode, 0, `check:refs on docs/decisions.md must exit 0 by default; stderr=${fileRes.stderr}`);
  const fileDec = fileRes.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
  assert.ok(fileDec.some((f) => f.severity === 'warning' && f.line === line090 && f.token === 'Option A'));
  assert.ok(fileDec.some((f) => f.severity === 'warning' && f.line === line1062 && f.token === 'Wave 1'));
  assert.equal(
    fileDec.some((f) => f.line === line091),
    false,
  );

  const strictRes = runDocRefs({ root, files: ['docs/decisions.md'], strict: true });
  assert.equal(strictRes.exitCode, 1, `check:refs --strict on docs/decisions.md must exit 1; findings=${JSON.stringify(strictRes.envelope.findings)}`);
  const strictDec = strictRes.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
  assert.ok(strictDec.some((f) => f.severity === 'error' && f.line === line090 && f.token === 'Option A'));
  assert.ok(strictDec.some((f) => f.severity === 'error' && f.line === line1062 && f.token === 'Wave 1'));
  assert.equal(
    strictDec.some((f) => f.line === line091),
    false,
  );

  // 3. Under --staged and --diff: newly backfilled shorthand in rationale blocks (error, exit 1) while untouched committed Decision shorthand stays advisory (warning).
  const row090BadBackfill =
    '| D7141-090 | Committed historical rule mentioning Option A in prose. | 2026-12-08 | commander | founding prompt | Backfilled rationale referencing Wave 1 details. | |';
  const badBackfillDecisions = baseDecisions.replace(row090Base, row090BadBackfill);
  fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), badBackfillDecisions, 'utf8');
  git(root, ['add', 'docs/decisions.md']);

  const assertBadBackfill = (res: ReturnType<typeof runDocRefs>, modeLabel: string): void => {
    assert.equal(res.exitCode, 1, `${modeLabel}: shorthand in newly backfilled rationale must exit 1`);
    const decHits = res.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
    assert.ok(
      decHits.some((f) => f.severity === 'error' && f.line === line090 && f.token === 'Wave 1'),
      `${modeLabel}: newly backfilled rationale Wave 1 must be blocking error; got ${JSON.stringify(decHits)}`,
    );
    assert.ok(
      decHits.some((f) => f.severity === 'warning' && f.line === line090 && f.token === 'Option A'),
      `${modeLabel}: untouched committed Decision Option A must stay advisory warning (P25); got ${JSON.stringify(decHits)}`,
    );
    assert.equal(
      decHits.some((f) => f.severity === 'error' && f.line === line090 && f.token === 'Option A'),
      false,
      `${modeLabel}: untouched committed Decision Option A must NOT become blocking error`,
    );
  };

  assertBadBackfill(runDocRefs({ root, staged: true }), '--staged bad backfill');
  git(root, ['checkout', '-q', '-B', 'feature/backfill-shorthand']);
  git(root, ['commit', '-q', '--no-verify', '-m', 'docs: backfill rationale with shorthand']);
  const badBackfillSha = git(root, ['rev-parse', 'HEAD']);
  assertBadBackfill(runDocRefs({ root, diff: `${baseSha}..${badBackfillSha}` }), '--diff bad backfill');

  // 4. Positive control under --staged and --diff: backfilling clean rationale exits 0 while untouched committed Decision shorthand stays advisory warning.
  git(root, ['checkout', '-q', '-f', baseSha]);
  const row090CleanBackfill =
    '| D7141-090 | Committed historical rule mentioning Option A in prose. | 2026-12-08 | commander | founding prompt | Backfilled rationale referencing permanent issue #424. | |';
  fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), baseDecisions.replace(row090Base, row090CleanBackfill), 'utf8');
  git(root, ['add', 'docs/decisions.md']);

  const assertCleanBackfill = (res: ReturnType<typeof runDocRefs>, modeLabel: string): void => {
    assert.equal(res.exitCode, 0, `${modeLabel}: clean rationale backfill must exit 0; stderr=${res.stderr}`);
    assert.equal(res.envelope.blockingCount, 0);
    const decHits = res.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
    assert.ok(
      decHits.some((f) => f.severity === 'warning' && f.line === line090 && f.token === 'Option A'),
      `${modeLabel}: untouched committed Decision Option A must remain advisory warning; got ${JSON.stringify(decHits)}`,
    );
  };

  assertCleanBackfill(runDocRefs({ root, staged: true }), '--staged clean backfill');
  git(root, ['checkout', '-q', '-B', 'feature/backfill-clean']);
  git(root, ['commit', '-q', '--no-verify', '-m', 'docs: backfill clean rationale']);
  const cleanBackfillSha = git(root, ['rev-parse', 'HEAD']);
  assertCleanBackfill(runDocRefs({ root, diff: `${baseSha}..${cleanBackfillSha}` }), '--diff clean backfill');

  // 5. Brand-new decision rows carrying shorthand in Decision or rationale emit blocking errors under --staged and --diff while clean brand-new rows pass.
  git(root, ['checkout', '-q', '-f', baseSha]);
  const newRowDecBad =
    '| D1062-095 | New ruling citing Option B directly. | 2026-12-28 | commander | commander ruling | Clean permanent rationale referencing #424. | |';
  const newRowRatBad =
    '| D1062-096 | New ruling with permanent prose only. | 2026-12-28 | commander | commander ruling | New rationale referencing Wave 2 sequencing. | |';
  const newRowClean =
    '| D1062-097 | New ruling with permanent identifier #424. | 2026-12-28 | commander | commander ruling | Clean rationale referencing permanent issue #424. | |';
  const appendedDecisions = `${baseDecisions.trimEnd()}\n${newRowDecBad}\n${newRowRatBad}\n${newRowClean}\n`;
  const appLines = appendedDecisions.split('\n');
  const line095 = appLines.findIndex((l) => l.startsWith('| D1062-095 |')) + 1;
  const line096 = appLines.findIndex((l) => l.startsWith('| D1062-096 |')) + 1;
  const line097 = appLines.findIndex((l) => l.startsWith('| D1062-097 |')) + 1;

  fs.writeFileSync(path.join(root, 'docs', 'decisions.md'), appendedDecisions, 'utf8');
  git(root, ['add', 'docs/decisions.md']);

  const assertNewRows = (res: ReturnType<typeof runDocRefs>, modeLabel: string): void => {
    assert.equal(res.exitCode, 1, `${modeLabel}: brand-new rows with shorthand must exit 1`);
    const decHits = res.envelope.findings.filter((f) => f.file === 'docs/decisions.md' && f.rule === 'session-shorthand');
    assert.ok(
      decHits.some((f) => f.severity === 'error' && f.line === line095 && f.token === 'Option B'),
      `${modeLabel}: brand-new Decision Option B must be blocking error; got ${JSON.stringify(decHits)}`,
    );
    assert.ok(
      decHits.some((f) => f.severity === 'error' && f.line === line096 && f.token === 'Wave 2'),
      `${modeLabel}: brand-new rationale Wave 2 must be blocking error; got ${JSON.stringify(decHits)}`,
    );
    assert.equal(
      decHits.some((f) => f.line === line097),
      false,
      `${modeLabel}: clean brand-new row D1062-097 must emit zero findings`,
    );
    assert.equal(
      decHits.some((f) => f.severity === 'error' && f.line === line090),
      false,
      `${modeLabel}: untouched committed row D7141-090 must stay advisory`,
    );
  };

  assertNewRows(runDocRefs({ root, staged: true }), '--staged new rows');
  git(root, ['checkout', '-q', '-B', 'feature/new-shorthand-rows']);
  git(root, ['commit', '-q', '--no-verify', '-m', 'docs: add new rows with shorthand']);
  const newRowsSha = git(root, ['rev-parse', 'HEAD']);
  assertNewRows(runDocRefs({ root, diff: `${baseSha}..${newRowsSha}` }), '--diff new rows');
});

test('REQ-GOV-080 REQ-GOV-089 enforces 1 MiB active text cap before reading Markdown anchor targets', (t) => {
  const maxActiveBytes = 1_048_576;
  const header = '# Sec\n\n';
  const exactContent = `${header}${'a'.repeat(maxActiveBytes - header.length)}`;
  const oversizedContent = `${header}${'a'.repeat(maxActiveBytes + 1 - header.length)}`;
  assert.equal(Buffer.byteLength(exactContent, 'utf8'), maxActiveBytes);
  assert.equal(Buffer.byteLength(oversizedContent, 'utf8'), maxActiveBytes + 1);

  const root = fixtureRepo(
    t,
    makeCleanTree({
      'docs/small.md': `${header}Small target within the 1 MiB active text cap.\n`,
      'docs/exact.md': exactContent,
      'docs/big.md': oversizedContent,
      'docs/link-small.md': '# Small link\n\nSee [small](small.md#sec) and [exact](exact.md#sec).\n',
      'docs/link-big.md': '# Oversized anchor link\n\nSee [small](small.md#sec) and [big](big.md#sec).\n',
    }),
  );

  // Positive control: anchor links to targets <= 1 MiB (including exact 1,048,576-byte boundary) resolve cleanly.
  const okRes = runDocRefs({ root, files: ['docs/link-small.md'] });
  assert.equal(okRes.exitCode, 0, `anchor targets <= 1 MiB must resolve cleanly; stderr=${okRes.stderr}`);
  assert.deepEqual(okRes.envelope.findings, []);

  // Negative control: anchor link to target > 1 MiB exits 1 with file-too-large finding naming big.md, byte size, and cap.
  const badRes = runDocRefs({ root, files: ['docs/link-big.md'] });
  assert.equal(badRes.exitCode, 1, `anchor target exceeding 1 MiB cap must fail exit 1; findings=${JSON.stringify(badRes.envelope.findings)}`);
  const tooLarge = badRes.envelope.findings.find((f) => f.file === 'docs/link-big.md' && f.line === 3 && f.severity === 'error' && f.rule === 'file-too-large');
  assert.ok(tooLarge !== undefined, `expected file-too-large finding on docs/link-big.md line 3; got ${JSON.stringify(badRes.envelope.findings)}`);
  assert.match(tooLarge.found, /big\.md/, `finding must name big.md; got "${tooLarge.found}"`);
  assert.ok(tooLarge.found.includes(String(maxActiveBytes + 1)), `finding must report byte size; got "${tooLarge.found}"`);
  assert.ok(tooLarge.found.includes(String(maxActiveBytes)), `finding must report 1 MiB byte cap; got "${tooLarge.found}"`);
  assert.equal(
    badRes.envelope.findings.some((f) => f.token.includes('small.md')),
    false,
    'valid sibling anchor small.md#sec must not produce a finding',
  );
  assertActionableBlock(formatFindingText(tooLarge), 'REQ-GOV-080 REQ-GOV-089 oversized anchor target');
});

test('REQ-GOV-080 fails closed with exit 3 and sanitized stderr when .gitattributes is a symlink escaping repository root while allowing missing or regular .gitattributes', (t) => {
  // Positive control 1: regular .gitattributes passes cleanly.
  const regularRoot = fixtureRepo(t, makeCleanTree());
  assert.equal(runDocRefs({ root: regularRoot, files: ['docs/guide.md'] }).exitCode, 0);

  // Positive control 2: missing .gitattributes stays allowed cleanly.
  const noAttrRoot = fixtureRepo(t, makeCleanTree());
  fs.rmSync(path.join(noAttrRoot, '.gitattributes'));
  const noAttrRes = runDocRefs({ root: noAttrRoot, files: ['docs/guide.md'] });
  assert.equal(noAttrRes.exitCode, 0, `missing .gitattributes must stay allowed; stderr=${noAttrRes.stderr}`);

  // Negative control 1: .gitattributes symlink escaping repository root fails closed with exit 3, empty stdout, and P11-sanitized stderr.
  const outsideDir = tempDir(t, 'viewsesh-doc-refs-gitattrs-out-');
  const outsideAttrs = path.join(outsideDir, 'external-hostile-gitattributes');
  fs.writeFileSync(outsideAttrs, 'docs/guide.md linguist-generated=true\n', 'utf8');

  const escapeRoot = fixtureRepo(t, makeCleanTree());
  fs.rmSync(path.join(escapeRoot, '.gitattributes'));
  createCrossOsLink(outsideAttrs, outsideDir, path.join(escapeRoot, '.gitattributes'));

  const escapeRes = runDocRefs({ root: escapeRoot, files: ['docs/guide.md'] });
  assert.equal(
    escapeRes.exitCode,
    3,
    `symlink-escape .gitattributes must exit 3; got ${escapeRes.exitCode} (stdout=${escapeRes.stdout}, stderr=${escapeRes.stderr})`,
  );
  assert.equal(escapeRes.stdout, '', 'exit 3 must emit empty stdout');
  assertActionableBlock(escapeRes.stderr, 'REQ-GOV-080 .gitattributes symlink-escape');
  assert.match(escapeRes.stderr, /\.gitattributes/, `stderr must name .gitattributes; got:\n${escapeRes.stderr}`);
  assert.match(
    escapeRes.stderr,
    /symlink|symbolic link|outside|uncontained|non-regular/i,
    `stderr must name symlink/containment reason; got:\n${escapeRes.stderr}`,
  );
  assert.match(escapeRes.stderr, /replace|remove|regular file/i, `stderr must state remediation action; got:\n${escapeRes.stderr}`);
  assert.equal(escapeRes.stderr.includes(outsideDir), false, 'stderr must not leak external temp directory');
  assert.equal(escapeRes.stderr.includes(escapeRoot), false, 'stderr must not leak repository host path');
  assert.equal(escapeRes.stderr.includes(os.homedir()), false, 'stderr must not leak home directory');
  assert.equal(escapeRes.stderr.includes('external-hostile-gitattributes'), false, 'stderr must not echo external symlink target filename');
  assertNoDisallowedInlinePerLine(escapeRes.stderr, 'REQ-GOV-080 .gitattributes symlink-escape stderr');

  // Negative control 2: real subprocess CLI fails closed with exit 3 in both text (--all) and --json modes.
  const procAll = runCliProc(DOC_REFS_SRC, escapeRoot, ['--all', '--root', escapeRoot]);
  assert.equal(procAll.status, 3, `subprocess --all with symlink-escape .gitattributes must exit 3; got ${procAll.status}`);
  assert.equal(procAll.stdout, '', 'subprocess exit 3 must leave stdout empty');
  assertActionableBlock(procAll.stderr, 'REQ-GOV-080 subprocess .gitattributes --all');
  assert.match(procAll.stderr, /\.gitattributes/);
  assert.equal(procAll.stderr.includes(outsideDir), false);
  assert.equal(procAll.stderr.includes(escapeRoot), false);
  assertNoDisallowedInlinePerLine(procAll.stderr, 'REQ-GOV-080 subprocess .gitattributes --all stderr');

  const procJson = runCliProc(DOC_REFS_SRC, escapeRoot, ['--json', '--root', escapeRoot, 'docs/guide.md']);
  assert.equal(procJson.status, 3, `subprocess --json with symlink-escape .gitattributes must exit 3; got ${procJson.status}`);
  assert.equal(procJson.stdout, '', 'subprocess --json exit 3 must leave stdout empty');
  assertActionableBlock(procJson.stderr, 'REQ-GOV-080 subprocess .gitattributes --json');
  assert.match(procJson.stderr, /\.gitattributes/);
  assert.equal(procJson.stderr.includes(outsideDir), false);
  assert.equal(procJson.stderr.includes(escapeRoot), false);
  assertNoDisallowedInlinePerLine(procJson.stderr, 'REQ-GOV-080 subprocess .gitattributes --json stderr');

  // Negative control 3: in-repo leaf symlink at .gitattributes also fails closed with exit 3.
  const leafLinkRoot = fixtureRepo(t, makeCleanTree());
  fs.rmSync(path.join(leafLinkRoot, '.gitattributes'));
  createCrossOsLink(path.join(leafLinkRoot, 'README.md'), leafLinkRoot, path.join(leafLinkRoot, '.gitattributes'));
  const leafRes = runDocRefs({ root: leafLinkRoot, files: ['docs/guide.md'] });
  assert.equal(leafRes.exitCode, 3, `in-repo symlink .gitattributes must exit 3; got ${leafRes.exitCode}`);
  assert.equal(leafRes.stdout, '');
  assertActionableBlock(leafRes.stderr, 'REQ-GOV-080 in-repo .gitattributes symlink');
  assert.match(leafRes.stderr, /\.gitattributes/);
});

test('REQ-GOV-080 reports explicit CLI ignored and linguist-generated targets with zero filesScanned and actionable text and JSON diagnostics without echoing file payloads', (t) => {
  const secretPayload = 'raw-ignored-secret-payload \u202E REQ-FAKE-999 RFI 7141-99\n';
  const root = fixtureRepo(
    t,
    makeCleanTree({
      '.DS_Store': secretPayload,
      'docs/._notes.md': secretPayload,
      'docs/engineering/rfc-summary.md': `# Generated summary\n\n${secretPayload}`,
    }),
    {
      '.scratch/session-temp/notes.md': `# Scratch\n\n${secretPayload}`,
      'node_modules/pkg/README.md': `# Package readme\n\n${secretPayload}`,
    },
  );

  // Positive control: repo-wide --all scan skips ignored and generated paths silently without emitting skipped-explicit-target warnings.
  const allRes = runDocRefs({ root, all: true });
  assert.equal(allRes.exitCode, 0, `audit:refs --all must pass cleanly; stderr=${allRes.stderr}`);
  assert.equal(allRes.envelope.blockingCount, 0);
  assert.equal(
    allRes.envelope.warningCount,
    0,
    `audit:refs --all must emit zero warnings on ignored/generated paths; got ${JSON.stringify(allRes.envelope.findings)}`,
  );

  const skippedCases: readonly { label: string; rel: string; reasonRe: RegExp }[] = [
    { label: 'explicit .scratch path', rel: '.scratch/session-temp/notes.md', reasonRe: /ignor|scratch/i },
    { label: 'explicit node_modules path', rel: 'node_modules/pkg/README.md', reasonRe: /ignor|node_modules/i },
    { label: 'explicit .DS_Store metadata', rel: '.DS_Store', reasonRe: /ignor|macos|metadata/i },
    { label: 'explicit AppleDouble ._notes.md metadata', rel: 'docs/._notes.md', reasonRe: /ignor|macos|metadata/i },
    { label: 'explicit linguist-generated=true file', rel: 'docs/engineering/rfc-summary.md', reasonRe: /generat|linguist-generated/i },
  ];

  for (const c of skippedCases) {
    const textRes = runDocRefs({ root, files: [c.rel], json: false });
    assert.equal(textRes.exitCode, 0, `${c.label} (text): expected exit 0 advisory report; stderr=${textRes.stderr}`);
    assert.equal(textRes.envelope.filesScanned, 0, `${c.label} (text): skipped explicit target must leave filesScanned === 0`);
    assert.equal(textRes.envelope.blockingCount, 0, `${c.label} (text): expected 0 blocking findings`);
    assert.equal(
      textRes.envelope.warningCount,
      1,
      `${c.label} (text): expected 1 warning finding for skipped explicit target; got ${JSON.stringify(textRes.envelope.findings)}`,
    );
    const hit = textRes.envelope.findings.find((f) => f.file === c.rel && f.severity === 'warning' && f.rule === 'skipped-explicit-target');
    assert.ok(hit !== undefined, `${c.label} (text): expected skipped-explicit-target warning for ${c.rel}; got ${JSON.stringify(textRes.envelope.findings)}`);
    assert.equal(hit.file.includes('\\'), false, `${c.label}: path must use POSIX separators`);
    assert.equal(path.isAbsolute(hit.file), false, `${c.label}: path must be repo-relative`);
    assert.match(hit.found, c.reasonRe, `${c.label}: Found must explain skip reason; got "${hit.found}"`);
    assert.match(hit.fix, /omit|remove|pass|target|edit|source|active|check:refs|audit:refs/i, `${c.label}: Fix must state caller action; got "${hit.fix}"`);
    assert.ok(hit.retest.includes('npm run'), `${c.label}: Retest must name a rerun command; got "${hit.retest}"`);
    assertActionableBlock(textRes.stdout, `REQ-GOV-080 ${c.label} text stdout`);
    assert.ok(textRes.stdout.includes(c.rel), `${c.label}: text stdout must name ${c.rel}`);
    assert.match(textRes.stdout, c.reasonRe, `${c.label}: text stdout must state skip reason`);
    assert.equal(textRes.stdout.includes(root), false, `${c.label}: text stdout must not leak host path`);
    assert.equal(textRes.stdout.includes(os.homedir()), false, `${c.label}: text stdout must not leak home path`);
    assert.equal(textRes.stdout.includes('raw-ignored-secret-payload'), false, `${c.label}: text stdout must not echo raw file contents`);
    assertNoDisallowedInlinePerLine(textRes.stdout, `REQ-GOV-080 ${c.label} text stdout`);

    const jsonRes = runDocRefs({ root, files: [c.rel], json: true });
    assert.equal(jsonRes.exitCode, 0, `${c.label} (--json): expected exit 0`);
    assert.equal(jsonRes.stderr, '', `${c.label} (--json): expected empty stderr`);
    const env = JSON.parse(jsonRes.stdout) as DocRefsJsonEnvelope;
    assert.equal(env.schemaVersion, 1);
    assert.equal(env.filesScanned, 0, `${c.label} (--json): filesScanned must be 0`);
    assert.equal(env.warningCount, 1, `${c.label} (--json): warningCount must be 1`);
    const jHit = env.findings.find((f) => f.file === c.rel && f.severity === 'warning' && f.rule === 'skipped-explicit-target');
    assert.ok(jHit !== undefined, `${c.label} (--json): JSON findings must report skipped-explicit-target for ${c.rel}`);
    assert.match(jHit.found, c.reasonRe);
    assert.match(jHit.fix, /omit|remove|pass|target|edit|source|active|check:refs|audit:refs/i);
    assert.equal(jsonRes.stdout.includes(root), false);
    assert.equal(jsonRes.stdout.includes('raw-ignored-secret-payload'), false);
    assertNoDisallowedInlinePerLine(jsonRes.stdout, `REQ-GOV-080 ${c.label} json stdout`);
  }

  // Real CLI subprocess with mixed active + skipped explicit targets: counts only active scanned file while reporting each skipped target.
  const mixedProc = runCliProc(DOC_REFS_SRC, root, [
    '--json',
    '--root',
    root,
    'docs/guide.md',
    '.scratch/session-temp/notes.md',
    'docs/engineering/rfc-summary.md',
  ]);
  assert.equal(mixedProc.status, 0, `mixed explicit CLI call must exit 0; stderr=${mixedProc.stderr}`);
  assert.equal(mixedProc.stderr, '');
  const mixedEnv = JSON.parse(mixedProc.stdout) as DocRefsJsonEnvelope;
  assert.equal(mixedEnv.filesScanned, 1, 'mixed explicit batch must count only the 1 scanned active file');
  assert.equal(mixedEnv.blockingCount, 0);
  assert.equal(mixedEnv.warningCount, 2, 'mixed explicit batch must report both skipped explicit targets');
  assert.ok(mixedEnv.findings.some((f) => f.file === '.scratch/session-temp/notes.md' && f.rule === 'skipped-explicit-target'));
  assert.ok(mixedEnv.findings.some((f) => f.file === 'docs/engineering/rfc-summary.md' && f.rule === 'skipped-explicit-target'));
});

test('REQ-GOV-080 reports explicit CLI unsupported file extensions without inflating filesScanned in both text and JSON output', (t) => {
  const secretPayload = 'raw-unsupported-secret-payload \u202E REQ-FAKE-999';
  const root = fixtureRepo(
    t,
    makeCleanTree({
      'docs/notes.txt': `Plain text note: ${secretPayload}\n`,
      'config.yml': `note: ${secretPayload}\n`,
      'data.json': `${JSON.stringify({ note: secretPayload })}\n`,
    }),
  );

  // Positive control 1: --all skips unsupported extensions silently without warnings.
  const allRes = runDocRefs({ root, all: true });
  assert.equal(allRes.exitCode, 0, `audit:refs --all must pass cleanly with unsupported extensions present; stderr=${allRes.stderr}`);
  assert.equal(allRes.envelope.blockingCount, 0);
  assert.equal(allRes.envelope.warningCount, 0, `audit:refs --all must emit 0 warnings on unsupported files; got ${JSON.stringify(allRes.envelope.findings)}`);

  // Positive control 2: explicit supported docs/features.json is still scanned (filesScanned === 1, warningCount === 0).
  const featuresRes = runDocRefs({ root, files: ['docs/features.json'] });
  assert.equal(featuresRes.exitCode, 0, `explicit docs/features.json must scan cleanly; stderr=${featuresRes.stderr}`);
  assert.equal(featuresRes.envelope.filesScanned, 1);
  assert.equal(featuresRes.envelope.warningCount, 0);

  const unsupportedFiles = ['docs/notes.txt', 'config.yml', 'data.json'] as const;
  const reasonRe = /unsupported|extension|file type|not supported/i;
  const actionRe = /supported|markdown|typescript|features\.json|omit|remove|pass|target|check:refs|audit:refs/i;

  for (const rel of unsupportedFiles) {
    const textRes = runDocRefs({ root, files: [rel], json: false });
    assert.equal(textRes.exitCode, 0, `explicit ${rel} (text): expected exit 0 advisory report; stderr=${textRes.stderr}`);
    assert.equal(textRes.envelope.filesScanned, 0, `explicit ${rel} (text): unsupported file must not inflate filesScanned`);
    assert.equal(textRes.envelope.blockingCount, 0, `explicit ${rel} (text): expected 0 blocking findings`);
    assert.equal(
      textRes.envelope.warningCount,
      1,
      `explicit ${rel} (text): expected 1 warning finding for unsupported explicit target; got ${JSON.stringify(textRes.envelope.findings)}`,
    );
    const hit = textRes.envelope.findings.find((f) => f.file === rel && f.severity === 'warning' && f.rule === 'skipped-explicit-target');
    assert.ok(hit !== undefined, `explicit ${rel} (text): expected skipped-explicit-target warning; got ${JSON.stringify(textRes.envelope.findings)}`);
    assert.equal(hit.file.includes('\\'), false, `${rel}: path must use POSIX separators`);
    assert.equal(path.isAbsolute(hit.file), false, `${rel}: path must be repo-relative`);
    assert.match(hit.found, reasonRe, `${rel}: Found must name unsupported file type/extension reason; got "${hit.found}"`);
    assert.match(hit.fix, actionRe, `${rel}: Fix must state caller action; got "${hit.fix}"`);
    assert.ok(hit.retest.includes('npm run'), `${rel}: Retest must name a rerun command; got "${hit.retest}"`);
    assertActionableBlock(textRes.stdout, `REQ-GOV-080 unsupported ${rel} text stdout`);
    assert.ok(textRes.stdout.includes(rel), `${rel}: text stdout must name ${rel}`);
    assert.match(textRes.stdout, reasonRe, `${rel}: text stdout must state unsupported file type/extension reason`);
    assert.equal(textRes.stdout.includes(root), false, `${rel}: text stdout must not leak host path`);
    assert.equal(textRes.stdout.includes(os.homedir()), false, `${rel}: text stdout must not leak home path`);
    assert.equal(textRes.stdout.includes('raw-unsupported-secret-payload'), false, `${rel}: text stdout must not echo raw file contents`);
    assertNoDisallowedInlinePerLine(textRes.stdout, `REQ-GOV-080 unsupported ${rel} text stdout`);

    const jsonRes = runDocRefs({ root, files: [rel], json: true });
    assert.equal(jsonRes.exitCode, 0, `explicit ${rel} (--json): expected exit 0`);
    assert.equal(jsonRes.stderr, '', `explicit ${rel} (--json): expected empty stderr`);
    const env = JSON.parse(jsonRes.stdout) as DocRefsJsonEnvelope;
    assert.equal(env.schemaVersion, 1);
    assert.equal(env.filesScanned, 0, `explicit ${rel} (--json): filesScanned must be 0`);
    assert.equal(env.warningCount, 1, `explicit ${rel} (--json): warningCount must be 1`);
    const jHit = env.findings.find((f) => f.file === rel && f.severity === 'warning' && f.rule === 'skipped-explicit-target');
    assert.ok(jHit !== undefined, `explicit ${rel} (--json): JSON findings must include skipped-explicit-target for ${rel}`);
    assert.match(jHit.found, reasonRe);
    assert.match(jHit.fix, actionRe);
    assert.equal(jsonRes.stdout.includes(root), false);
    assert.equal(jsonRes.stdout.includes('raw-unsupported-secret-payload'), false);
    assertNoDisallowedInlinePerLine(jsonRes.stdout, `REQ-GOV-080 unsupported ${rel} json stdout`);
  }

  // Real CLI subprocess with mixed supported + unsupported explicit files: scans only docs/guide.md and reports all 3 unsupported files.
  const mixedProc = runCliProc(DOC_REFS_SRC, root, ['--json', '--root', root, 'docs/guide.md', 'docs/notes.txt', 'config.yml', 'data.json']);
  assert.equal(mixedProc.status, 0, `mixed unsupported explicit CLI call must exit 0; stderr=${mixedProc.stderr}`);
  assert.equal(mixedProc.stderr, '');
  const mixedEnv = JSON.parse(mixedProc.stdout) as DocRefsJsonEnvelope;
  assert.equal(mixedEnv.filesScanned, 1, 'mixed explicit batch must scan only docs/guide.md');
  assert.equal(mixedEnv.blockingCount, 0);
  assert.equal(mixedEnv.warningCount, 3, 'mixed explicit batch must report all 3 unsupported explicit targets');
  for (const rel of unsupportedFiles) {
    assert.ok(
      mixedEnv.findings.some((f) => f.file === rel && f.rule === 'skipped-explicit-target'),
      `mixed batch must report ${rel}`,
    );
  }
});
