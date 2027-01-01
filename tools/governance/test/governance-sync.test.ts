// RFC-0040 REQ-GOV-052, REQ-GOV-072, REQ-GOV-074 to REQ-GOV-078 tests for tools/governance/src/governance-sync.ts
// (EX-0040-02, TC-0040-01, TC-0040-02; D2ffd-001, D2ffd-004, D2882-019, D2f16-048, D40ff-008).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import {
  ACTIVE_DECISIONS_WARN_BYTES,
  type GovernanceSyncFsOps,
  type GovernanceSyncJsonEnvelope,
  OUTPUT_FILES,
  RFC_SUMMARY_MAX_CHARS,
  RFC_SUMMARY_MAX_ROW_CHARS,
  runGovernanceSync,
} from '../src/governance-sync.ts';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from './prop-seed.ts';

const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'governance-sync.ts');

const EXPECTED_RFC_SUMMARY_HEADER = [
  '<!-- Generated from rfcs/ by npm run governance:sync (RFC-0040 REQ-GOV-077);',
  '     edit the source and run npm run governance:sync. -->',
  '',
  '# RFC summary',
  '',
  'Query full sections with `npm run --silent rfc -- <N> --toc|--section|--req|--full`',
  'or machine index `docs/engineering/rfc-index.json`.',
  '',
  '| RFC | Status | Ver | Requirements | Description |',
  '| --- | --- | --- | --- | --- |',
  '',
].join('\n');

const ALL_GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
].join('\n');

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function withEphemeralTempDir<T>(prefix: string, fn: (dir: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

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

function assertSanitizedFailureStderr(label: string, stderr: string, root: string): void {
  assert.ok(stderr.trim().length > 0, `${label}: expected non-empty stderr diagnostic`);
  assert.equal(stderr.includes(root), false, `${label}: stderr must not leak absolute root path`);
  for (const line of stderr.split('\n')) {
    assert.equal(findDisallowedCodePointInline(line), undefined, `${label}: stderr leaked disallowed code point: ${JSON.stringify(line)}`);
  }
}

function writeRel(base: string, rel: string, content: string): string {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return abs;
}

function runCliProc(cwd: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  const res = spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.ifError(res.error);
  assert.equal(res.signal, null);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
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

type SyntheticRfcSpec = {
  rfc: string;
  slug: string;
  title: string;
  status: 'Proposed' | 'Accepted' | 'Implemented' | 'Rejected' | 'Superseded';
  acceptedDate?: string;
  acceptedBy?: string;
  created?: string;
  version?: string;
  target?: string | string[];
  description: string;
  authors?: string[];
  requires?: string[];
  supersedes?: string[];
  supersededBy?: string[];
  summary?: string;
  extraBody?: string;
  reqs?: Array<{ id: string; text: string; target?: string }>;
  unresolvedQuestions?: string[];
  eol?: '\n' | '\r\n';
};

function renderRfc(spec: SyntheticRfcSpec): string {
  const eol = spec.eol ?? '\n';
  const version = spec.version ?? '1.0';
  const created = spec.created ?? '2026-12-20';
  const authors = spec.authors ?? ['mission M1000-001 synthetic author'];
  const requires = spec.requires ?? [];
  const supersedes = spec.supersedes ?? [];
  const supersededBy = spec.supersededBy ?? [];
  const target = spec.target ?? ['v0.0'];

  const fmLines: string[] = ['---', `rfc: "${spec.rfc}"`, `status: ${spec.status}`];
  if (spec.acceptedDate !== undefined) fmLines.push(`accepted_date: "${spec.acceptedDate}"`);
  if (spec.acceptedBy !== undefined) fmLines.push(`accepted_by: ${spec.acceptedBy}`);
  fmLines.push(`created: "${created}"`);
  fmLines.push(`version: "${version}"`);
  if (typeof target === 'string') {
    fmLines.push(`target: ${target}`);
  } else {
    fmLines.push('target:');
    for (const t of target) fmLines.push(`  - ${t}`);
  }
  const escapedDesc = spec.description.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
  fmLines.push(`description: "${escapedDesc}"`);
  fmLines.push('authors:');
  for (const a of authors) fmLines.push(`  - "${a.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`);

  const emitStrList = (key: string, items: readonly string[]): void => {
    if (items.length === 0) {
      fmLines.push(`${key}: []`);
    } else {
      fmLines.push(`${key}:`);
      for (const item of items) fmLines.push(`  - "${item}"`);
    }
  };
  emitStrList('requires', requires);
  emitStrList('supersedes', supersedes);
  emitStrList('superseded_by', supersededBy);
  fmLines.push('---');

  const bodyLines: string[] = [
    '',
    `# RFC-${spec.rfc}: ${spec.title}`,
    '',
    'Versions:',
    '',
    `- v${version} (${created}, mission M1000-001) synthetic specification revision.`,
    '',
    '## Summary',
    '',
    spec.summary ?? 'Synthetic RFC summary for governance sync verification.',
  ];

  if (spec.extraBody !== undefined) {
    bodyLines.push('', spec.extraBody);
  }

  if (spec.reqs !== undefined && spec.reqs.length > 0) {
    bodyLines.push('', '## Requirements', '', '| ID | Requirement (EARS) | Target |', '| --- | --- | --- |');
    for (const r of spec.reqs) {
      bodyLines.push(`| ${r.id} | ${r.text} | ${r.target ?? 'v0.0'} |`);
    }
  }

  if (spec.unresolvedQuestions !== undefined) {
    bodyLines.push('', '## Unresolved questions', '');
    for (const q of spec.unresolvedQuestions) bodyLines.push(q);
  }

  return `${[...fmLines, ...bodyLines].join(eol)}${eol}`;
}

type SyntheticDecisionRow = {
  id: string;
  decision: string;
  date: string;
  by: string;
  source: string;
  rationale: string;
  supersededBy?: string;
};

function renderDecisionsMd(rows: readonly SyntheticDecisionRow[]): string {
  const lines = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const r of rows) {
    lines.push(`| ${r.id} | ${r.decision} | ${r.date} | ${r.by} | ${r.source} | ${r.rationale} | ${r.supersededBy ?? ''} |`);
  }
  return `${lines.join('\n')}\n`;
}

function renderRfcsReadme(rfcs: readonly { rfc: string; fileName: string; title: string; status: string }[]): string {
  const lines = ['# RFCs', '', '| RFC | Title | Status |', '| --- | --- | --- |'];
  for (const r of rfcs) {
    lines.push(`| [${r.rfc}](${r.fileName}) | ${r.title.replaceAll('|', '\\|')} | ${r.status} |`);
  }
  lines.push('', '## Requirement ID ranges', '', '| Range | RFC |', '| --- | --- |', '| `REQ-ALP-001` to `099` | 0001 |');
  return `${lines.join('\n')}\n`;
}

type MinimalRepoFixture = {
  root: string;
  rfcs: SyntheticRfcSpec[];
  decisions: SyntheticDecisionRow[];
  features: unknown[];
  principlesMd: string;
  gitattributes: string;
  workspaces: string[];
  tests: Record<string, string>;
  supplements: Record<string, string>;
};

function seedMinimalRepo(t: TestContext, prefix: string, overrides?: Partial<Omit<MinimalRepoFixture, 'root'>>): MinimalRepoFixture {
  const root = tempDir(t, prefix);
  const rfcs: SyntheticRfcSpec[] = overrides?.rfcs ?? [
    {
      rfc: '0001',
      slug: 'alpha',
      title: 'Alpha spec',
      status: 'Accepted',
      acceptedDate: '2026-12-20',
      acceptedBy: 'D1000-001',
      version: '1.2',
      target: ['v0.0'],
      description: 'Core alpha specification with deterministic em-dash output.',
      reqs: [
        {
          id: 'REQ-ALP-001',
          text: 'The alpha service shall emit structured records (`D1000-002`). [example]',
          target: 'v0.0',
        },
      ],
      unresolvedQuestions: ['None.'],
    },
  ];
  const decisions: SyntheticDecisionRow[] = overrides?.decisions ?? [
    {
      id: 'D1000-001',
      decision: 'Accept RFC-0001 alpha specification',
      date: '2026-12-20',
      by: 'commander',
      source: 'commander prompt: "accept alpha"',
      rationale: 'Alpha defines the baseline verification contract cleanly.',
    },
    {
      id: 'D1000-002',
      decision: 'Emit structured records for alpha operations (#101)',
      date: '2026-12-21',
      by: 'commander',
      source: 'commander prompt: "structured alpha records"',
      rationale: 'Structured records enable deterministic offline verification across tools.',
    },
  ];
  const features = overrides?.features ?? [
    {
      id: 'F-ALP-001',
      title: 'Alpha baseline feature',
      requirements: ['REQ-ALP-001'],
      status: 'passing',
      tests: ['tools/alpha/test/alpha.test.ts'],
      note: 'Tracked in #101.',
    },
  ];
  const principlesMd =
    overrides?.principlesMd ??
    [
      '# viewsesh design principles',
      '',
      'Standalone constitution.',
      '',
      '## Product',
      '',
      '- **P1 A viewer anyone can screenshot.** Friendly desktop browser.',
      '',
      '## Agents and documentation',
      '',
      '- **P17 Maintain one source.** Link concise Markdown and structured data.',
      '',
    ].join('\n');
  const gitattributes = overrides?.gitattributes ?? `${ALL_GENERATED_GITATTRIBUTES}\n`;
  const workspaces = overrides?.workspaces ?? ['tools/*'];
  const tests = overrides?.tests ?? {
    'tools/alpha/test/alpha.test.ts': "import test from 'node:test';\ntest('REQ-ALP-001 alpha record emission', () => {});\n",
  };
  const supplements = overrides?.supplements ?? {};

  writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces }, null, 2)}\n`);
  writeRel(root, '.gitattributes', gitattributes);
  writeRel(root, 'docs/design-principles.md', principlesMd);
  writeRel(root, 'docs/decisions.md', renderDecisionsMd(decisions));
  writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features }, null, 2)}\n`);

  const readmeRows: Array<{ rfc: string; fileName: string; title: string; status: string }> = [];
  for (const r of rfcs) {
    const fileName = `${r.rfc}-${r.slug}.md`;
    writeRel(root, `rfcs/${fileName}`, renderRfc(r));
    readmeRows.push({ rfc: r.rfc, fileName, title: r.title, status: r.status });
  }
  readmeRows.sort((a, b) => Number.parseInt(a.rfc, 10) - Number.parseInt(b.rfc, 10));
  writeRel(root, 'rfcs/README.md', renderRfcsReadme(readmeRows));

  for (const [rel, content] of Object.entries(tests)) writeRel(root, rel, content);
  for (const [rel, content] of Object.entries(supplements)) writeRel(root, rel, content);

  return { root, rfcs, decisions, features, principlesMd, gitattributes, workspaces, tests, supplements };
}

test('REQ-GOV-052 enforces upward canonical links, active Accepted/Implemented feature mapping, and seven D2882-019 evidence stages', (t) => {
  // 1. Positive control: Accepted + Implemented mapped; Proposed/Rejected/Superseded unmapped; superseded row in Accepted unmapped
  const valid = seedMinimalRepo(t, 'viewsesh-gov052-ok-', {
    decisions: [
      {
        id: 'D1000-001',
        decision: 'Accept RFC-0001 and RFC-0002',
        date: '2026-12-20',
        by: 'commander',
        source: 'commander prompt: "accept"',
        rationale: 'Establish baseline specifications for testing upward governance edges.',
      },
      {
        id: 'D1000-002',
        decision: 'Operational retention policy (#205)',
        date: '2026-12-21',
        by: 'commander',
        source: 'commander prompt: "retention"',
        rationale: 'Track operational retention directly against its GitHub issue.',
      },
    ],
    rfcs: [
      {
        rfc: '0001',
        slug: 'accepted',
        title: 'Accepted core',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        supersedes: ['0004'],
        description: 'Accepted core specification for upward link verification.',
        reqs: [
          { id: 'REQ-ALP-001', text: 'Core shall validate inputs (`D1000-002`). [example]' },
          { id: 'REQ-ALP-002', text: 'Superseded by REQ-ALP-001.' },
        ],
      },
      {
        rfc: '0002',
        slug: 'implemented',
        title: 'Implemented engine',
        status: 'Implemented',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        description: 'Implemented specification with active feature coverage.',
        reqs: [{ id: 'REQ-IMP-001', text: 'Engine shall preserve bytes (`D1000-002`). [example]' }],
      },
      {
        rfc: '0003',
        slug: 'proposed',
        title: 'Proposed future work',
        status: 'Proposed',
        description: 'Proposed RFC whose unmapped requirements are allowed.',
        reqs: [{ id: 'REQ-PRO-001', text: 'Future service may index metadata (`D1000-002`). [example]' }],
      },
      {
        rfc: '0004',
        slug: 'superseded',
        title: 'Superseded old spec',
        status: 'Superseded',
        acceptedDate: '2026-12-19',
        acceptedBy: 'D1000-001',
        supersededBy: ['0001'],
        description: 'Superseded specification whose unmapped requirements are allowed.',
        reqs: [{ id: 'REQ-OLD-001', text: 'Legacy behavior replaced by RFC-0001. [example]' }],
      },
      {
        rfc: '0005',
        slug: 'rejected',
        title: 'Rejected proposal',
        status: 'Rejected',
        description: 'Rejected proposal whose unmapped requirements are allowed.',
        reqs: [{ id: 'REQ-REJ-001', text: 'Rejected draft requirement. [example]' }],
      },
    ],
    features: [
      {
        id: 'F-ALP-001',
        title: 'Core and engine',
        requirements: ['REQ-ALP-001', 'REQ-IMP-001'],
        status: 'passing',
        tests: ['tools/alpha/test/alpha.test.ts'],
        note: 'Tracked in #205.',
      },
    ],
    tests: {
      'tools/alpha/test/alpha.test.ts': [
        "import test from 'node:test';",
        "test('REQ-ALP-001 validates inputs', () => {});",
        "test('REQ-IMP-001 preserves bytes', () => {});",
      ].join('\n'),
    },
  });

  const okRes = runGovernanceSync({ root: valid.root, check: false });
  assert.equal(okRes.exitCode, 0, `valid upward graph must exit 0, stderr=${okRes.stderr}`);
  assert.ok(okRes.compiled !== null, 'compiled outputs must be returned on success');
  const idx = JSON.parse(okRes.compiled.governanceIndexJson) as {
    decisions: Record<string, { linked_issues: string[]; linked_requirements: string[] }>;
    requirements: Record<string, { evidence: Record<string, unknown> }>;
  };
  assert.deepEqual(idx.decisions['D1000-002']?.linked_issues, ['#205']);
  assert.deepEqual(
    Object.keys(idx.requirements['REQ-ALP-001']?.evidence ?? {}).sort(),
    ['acceptance', 'execution', 'implementation', 'operationalVerification', 'proof', 'specification', 'testExistence'],
    'all seven D2882-019 evidence stages must be recorded independently',
  );

  // 2. Negative control: unmapped active Accepted requirement exits 1
  const unmappedAccepted = seedMinimalRepo(t, 'viewsesh-gov052-unmapped-acc-', { features: [] });
  const accFail = runGovernanceSync({ root: unmappedAccepted.root, check: true });
  assert.equal(accFail.exitCode, 1, 'unmapped active Accepted requirement must exit 1');
  assert.ok(accFail.envelope.diagnostics.length > 0, 'expected diagnostic for unmapped Accepted requirement');
  const accDiagText = accFail.envelope.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
  assert.match(accDiagText, /REQ-ALP-001/);
  assert.match(accDiagText, /governance:sync/i);

  // 3. Negative control: unmapped active Implemented requirement exits 1
  const unmappedImplemented = seedMinimalRepo(t, 'viewsesh-gov052-unmapped-imp-', {
    rfcs: [
      {
        rfc: '0001',
        slug: 'impl',
        title: 'Implemented spec',
        status: 'Implemented',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        description: 'Implemented RFC with unmapped requirement.',
        reqs: [{ id: 'REQ-IMP-009', text: 'Shall remain mapped (`D1000-002`). [example]' }],
      },
    ],
    features: [],
  });
  const impFail = runGovernanceSync({ root: unmappedImplemented.root, check: true });
  assert.equal(impFail.exitCode, 1, 'unmapped active Implemented requirement must exit 1');
  const impDiagText = impFail.envelope.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
  assert.match(impDiagText, /REQ-IMP-009/);
  assert.match(impDiagText, /governance:sync/i);

  // 4. Negative control: REQ-* citing nonexistent D* exits 1
  const badDecLink = seedMinimalRepo(t, 'viewsesh-gov052-bad-dec-', {
    rfcs: [
      {
        rfc: '0001',
        slug: 'alpha',
        title: 'Alpha spec',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        description: 'Spec citing a nonexistent decision identifier.',
        reqs: [{ id: 'REQ-ALP-001', text: 'Shall enforce nonexistent ruling (`Ddead-999`). [example]' }],
      },
    ],
  });
  const decFail = runGovernanceSync({ root: badDecLink.root, check: true });
  assert.equal(decFail.exitCode, 1, 'undefined REQ -> D upward link must exit 1');
  const decDiagText = decFail.envelope.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
  assert.match(decDiagText, /Ddead-999/);
  assert.match(decDiagText, /rfcs\/0001-alpha\.md/);

  // 5. Negative control: features.json citing nonexistent REQ-* exits 1
  const badFeatLink = seedMinimalRepo(t, 'viewsesh-gov052-bad-feat-', {
    features: [
      {
        id: 'F-ALP-001',
        title: 'Alpha baseline feature',
        requirements: ['REQ-ALP-001', 'REQ-NONE-999'],
        status: 'failing',
        tests: [],
        note: 'Tracked in #101.',
      },
    ],
  });
  const featFail = runGovernanceSync({ root: badFeatLink.root, check: true });
  assert.equal(featFail.exitCode, 1, 'undefined F -> REQ upward link must exit 1');
  const featDiagText = featFail.envelope.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
  assert.match(featDiagText, /REQ-NONE-999/);
  assert.match(featDiagText, /docs\/features\.json/);
});

test('REQ-GOV-077 compiles compact 5-column passive rfc-summary.md with active multi-domain ranges, pipe escaping, and soft row/file caps', (t) => {
  const fixture = seedMinimalRepo(t, 'viewsesh-gov071-', {
    rfcs: [
      {
        rfc: '0010',
        slug: 'ten',
        title: 'Ten | Pipe Title',
        status: 'Proposed',
        version: '2.4',
        description: 'Handles pipes | cleanly across columns without breaking table layout.',
        reqs: [
          { id: 'REQ-UI-005', text: 'UI fifth rule (`D1000-002`). [example]' },
          { id: 'REQ-UI-001', text: 'UI first rule (`D1000-002`). [example]' },
          { id: 'REQ-UI-002', text: 'UI second rule (`D1000-002`). [example]' },
          { id: 'REQ-SEC-001', text: 'Security rule one (`D1000-002`). [example]' },
          { id: 'REQ-SEC-002', text: 'Security rule two (`D1000-002`). [example]' },
          { id: 'REQ-SEC-003', text: 'Security rule three (`D1000-002`). [example]' },
          { id: 'REQ-SEC-004', text: 'Superseded by REQ-SEC-003.' },
          { id: 'REQ-SEC-400', text: 'Security rule four hundred (`D1000-002`). [example]' },
          { id: 'REQ-SEC-401', text: 'Security rule four hundred one (`D1000-002`). [example]' },
        ],
        unresolvedQuestions: ['- Should this question stay out of rfc-summary.md?'],
      },
      {
        rfc: '0002',
        slug: 'two',
        title: 'Empty active reqs',
        status: 'Proposed',
        version: '1.0',
        description: 'Specification with zero active requirements after supersession.',
        reqs: [{ id: 'REQ-EMP-001', text: 'Superseded by REQ-SEC-001.' }],
      },
    ],
    features: [],
  });

  const res = runGovernanceSync({ root: fixture.root, check: false });
  assert.equal(res.exitCode, 0, `expected exit 0, stderr=${res.stderr}`);
  assert.ok(res.compiled !== null);

  const md = res.compiled.rfcSummaryMd;
  assert.equal(EXPECTED_RFC_SUMMARY_HEADER.length, 372, 'EX-0040-02 header constant must be exact 372 UTF-16 chars');
  assert.ok(md.startsWith(EXPECTED_RFC_SUMMARY_HEADER), `rfc-summary.md must start with exact EX-0040-02 372-char header:\n${md.slice(0, 420)}`);
  assert.equal(md.includes('\r'), false, 'rfc-summary.md must use LF line endings');
  assert.ok(md.endsWith('\n'), 'rfc-summary.md must end with trailing newline');

  const dataRows = md.slice(EXPECTED_RFC_SUMMARY_HEADER.length).trimEnd().split('\n');
  assert.equal(dataRows.length, 2, 'expected ascending integer rows for RFC-0002 then RFC-0010');
  assert.equal(
    dataRows[0],
    '| [0002](../../rfcs/0002-two.md) | Proposed | v1.0 | — | **Empty active reqs** — Specification with zero active requirements after supersession. |',
  );
  assert.equal(
    dataRows[1],
    '| [0010](../../rfcs/0010-ten.md) | Proposed | v2.4 | SEC-001..003, 400..401, UI-001..002, 005 | **Ten \\| Pipe Title** — Handles pipes \\| cleanly across columns without breaking table layout. |',
  );
  assert.equal(md.includes('Out:'), false, 'rfc-summary.md must omit Out: links');
  assert.equal(md.includes('In:'), false, 'rfc-summary.md must omit In: links');
  assert.equal(md.includes('Q:'), false, 'rfc-summary.md must omit Q: counts');
  assert.equal(md.includes('Should this question stay out'), false, 'rfc-summary.md must omit inline question bullets');
  assert.ok(md.length <= RFC_SUMMARY_MAX_CHARS);
  for (const row of dataRows) assert.ok(row.length <= RFC_SUMMARY_MAX_ROW_CHARS);

  // Negative control 1: stale committed summary under --check exits 1 without modifying disk
  const summaryPath = path.join(fixture.root, 'docs', 'engineering', 'rfc-summary.md');
  const staleText = `${md}<!-- stale -->\n`;
  fs.writeFileSync(summaryPath, staleText, 'utf8');
  const driftRes = runGovernanceSync({ root: fixture.root, check: true });
  assert.equal(driftRes.exitCode, 1, 'drifted rfc-summary.md must exit 1 under --check');
  assert.equal(fs.readFileSync(summaryPath, 'utf8'), staleText, '--check must not overwrite drifted summary');

  // Control 2: a > 1,000 UTF-16 char row is a soft overflow: exit 0, one rfc-summary-row-cap warning, files written, overflows entry
  const manyOddReqs: Array<{ id: string; text: string }> = [];
  for (let n = 1; n <= 350; n += 2) {
    manyOddReqs.push({ id: `REQ-BIG-${String(n).padStart(3, '0')}`, text: 'Non-consecutive requirement (`D1000-002`). [example]' });
  }
  const overRowFixture = seedMinimalRepo(t, 'viewsesh-gov071-overrow-', {
    rfcs: [
      {
        rfc: '0001',
        slug: 'overrow',
        title: 'A'.repeat(150),
        status: 'Proposed',
        description: 'B'.repeat(240),
        reqs: manyOddReqs,
      },
    ],
    features: [],
  });
  const overRowRes = runGovernanceSync({ root: overRowFixture.root, check: false });
  assert.equal(overRowRes.exitCode, 0, `row exceeding 1,000 UTF-16 code units must exit 0 under its soft cap; stderr=${overRowRes.stderr}`);
  assert.equal(
    overRowRes.envelope.warnings.filter((w) => w.code === 'rfc-summary-row-cap' && w.message.includes('RFC-0001')).length,
    1,
    'over-cap row must report one rfc-summary-row-cap warning naming RFC-0001',
  );
  assert.equal(fs.existsSync(path.join(overRowFixture.root, 'docs', 'engineering', 'rfc-summary.md')), true, 'over-cap row still writes files');
  assert.deepEqual(
    (
      JSON.parse(fs.readFileSync(path.join(overRowFixture.root, 'docs', 'engineering', 'governance-index.json'), 'utf8')) as {
        overflows: { subject: string }[];
      }
    ).overflows.map((e) => e.subject),
    ['docs/engineering/rfc-summary.md#RFC-0001'],
    'over-cap row is an overflows entry (REQ-GOV-078)',
  );

  // Control 3: a > 40,000 UTF-16 char total file (every row <= 1,000) is a soft overflow: exit 0, one rfc-summary-total-cap warning, files written
  const bulkRfcs: SyntheticRfcSpec[] = [];
  for (let i = 1; i <= 115; i += 1) {
    const rfcNum = String(i).padStart(4, '0');
    bulkRfcs.push({
      rfc: rfcNum,
      slug: `bulk-${rfcNum}`,
      title: `Bulk Specification ${rfcNum} ${'T'.repeat(70)}`,
      status: 'Proposed',
      description: `Specification ${rfcNum} verifying 40,000-char total summary cap enforcement ${'D'.repeat(175)}`,
    });
  }
  const overTotalFixture = seedMinimalRepo(t, 'viewsesh-gov071-overtotal-', { rfcs: bulkRfcs, features: [] });
  const overTotalRes = runGovernanceSync({ root: overTotalFixture.root, check: false });
  assert.equal(overTotalRes.exitCode, 0, `rfc-summary.md exceeding 40,000 UTF-16 code units must exit 0 under its soft cap; stderr=${overTotalRes.stderr}`);
  assert.equal(
    overTotalRes.envelope.warnings.filter((w) => w.code === 'rfc-summary-total-cap').length,
    1,
    'over-cap total must report one rfc-summary-total-cap warning',
  );
  assert.equal(fs.existsSync(path.join(overTotalFixture.root, 'docs', 'engineering', 'rfc-summary.md')), true, 'over-cap total still writes files');
});

test('REQ-GOV-072 property: compiles byte-identical sorted rfc-index.json across shuffled RFC/link graphs and LF/CRLF line endings', (t) => {
  const DEFAULT_SEED = 0x0040_0072;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const buildGraph = (subSeed: number, eol: '\n' | '\r\n' = '\n'): { root: string; rawByRfc: Map<string, string> } => {
      const subProp = createSeededProp(subSeed, undefined);
      const root = tempDir(t, `viewsesh-gov072-p${subSeed}-`);
      const decisions: SyntheticDecisionRow[] = [
        {
          id: 'D1111-001',
          decision: 'Accept RFC-0001 and RFC-0002',
          date: '2026-12-20',
          by: 'commander',
          source: 'commander prompt: "accept"',
          rationale: 'Acceptance decision only; must not leak into rfc-index decisions array.',
        },
        {
          id: 'D1111-002',
          decision: 'Superseded row decision only',
          date: '2026-12-20',
          by: 'commander',
          source: 'commander prompt: "superseded only"',
          rationale: 'Cited only on a superseded requirement row; excluded from active decisions.',
        },
        {
          id: 'D1111-003',
          decision: 'Active requirement decision A',
          date: '2026-12-21',
          by: 'commander',
          source: 'commander prompt: "active A"',
          rationale: 'Governing active decision cited directly in requirement rows.',
        },
        {
          id: 'D1111-004',
          decision: 'Active requirement decision B',
          date: '2026-12-21',
          by: 'commander',
          source: 'commander prompt: "active B"',
          rationale: 'Second governing active decision for multi-decision sorting proof.',
        },
      ];

      const linksFor10 = subProp
        .shuffle([
          'See [RFC-0002](0002-beta.md) and [RFC-0001](0001-alpha.md#summary).',
          'Ignore self [self](0010-gamma.md#summary) and supplement [ex](../docs/engineering/rfcs/0003-delta-examples.md#ex-0003-01).',
          '```md\n[fenced](0003-delta.md)\n```',
        ])
        .join('\n\n');

      const reqsFor1 = subProp.shuffle([
        { id: 'REQ-SEC-401', text: 'Sec 401 rule (`D1111-004`). [example]' },
        { id: 'REQ-SEC-400', text: 'Sec 400 rule (`D1111-003`). [example]' },
        { id: 'REQ-SEC-004', text: 'Superseded by REQ-SEC-400 (`D1111-002`).' },
        { id: 'REQ-AAA-001', text: 'AAA rule one (`D1111-003`, `D1111-004`). [example]' },
      ]);

      const rfcs: SyntheticRfcSpec[] = [
        {
          rfc: '0001',
          slug: 'alpha',
          title: 'Alpha foundation',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1111-001',
          version: '1.3',
          target: 'v0.0',
          description: 'Foundation RFC normalized to target array with companion supplements.',
          requires: [],
          reqs: reqsFor1,
          unresolvedQuestions: ['- None.', '- Open question one?', '- Open question two?'],
          eol,
        },
        {
          rfc: '0002',
          slug: 'beta',
          title: 'Beta layer',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1111-001',
          version: '1.0',
          target: ['v0.0', 'v0.1'],
          description: 'Second RFC linking back to alpha.',
          requires: ['0001'],
          extraBody: 'Links to [alpha](0001-alpha.md).',
          reqs: [{ id: 'REQ-BET-001', text: 'Beta obligation (`D1111-003`). [example]' }],
          unresolvedQuestions: ['None.'],
          eol,
        },
        {
          rfc: '0010',
          slug: 'gamma',
          title: 'Gamma integration',
          status: 'Proposed',
          version: '0.9',
          target: ['v0.0', 'v0.2'],
          description: 'Higher-numbered RFC proving ascending integer order and inverse links.',
          requires: subProp.shuffle(['0001', '0002']),
          extraBody: linksFor10,
          reqs: [{ id: 'REQ-GAM-001', text: 'Gamma obligation (`D1111-004`). [example]' }],
          unresolvedQuestions: ['- None'],
          eol,
        },
        {
          rfc: '0003',
          slug: 'delta',
          title: 'Delta isolated',
          status: 'Proposed',
          version: '0.1',
          target: ['v0.1'],
          description: 'Isolated RFC only cited inside a fenced code block in RFC-0010.',
          reqs: [],
          eol,
        },
      ];

      writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
      writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
      writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Keep output deterministic.\n');
      writeRel(root, 'docs/decisions.md', renderDecisionsMd(decisions));
      writeRel(
        root,
        'docs/features.json',
        `${JSON.stringify(
          {
            version: 1,
            features: [
              {
                id: 'F-ALL-001',
                title: 'All accepted reqs',
                requirements: ['REQ-AAA-001', 'REQ-BET-001', 'REQ-SEC-400', 'REQ-SEC-401'],
                status: 'failing',
                tests: [],
                note: 'Tracked in #101.',
              },
            ],
          },
          null,
          2,
        )}\n`,
      );

      const rawByRfc = new Map<string, string>();
      for (const r of subProp.shuffle(rfcs)) {
        const rendered = renderRfc(r);
        rawByRfc.set(r.rfc, rendered);
        writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, rendered);
      }

      const sortedReadme = [...rfcs]
        .sort((a, b) => Number.parseInt(a.rfc, 10) - Number.parseInt(b.rfc, 10))
        .map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }));
      writeRel(root, 'rfcs/README.md', renderRfcsReadme(sortedReadme));

      const supFiles = subProp.shuffle([
        ['docs/engineering/rfcs/0001-alpha-diagrams.md', '# Diagrams\n\n## FIG-0001-01 Graph\n\nBody.\n'],
        ['docs/engineering/rfcs/0001-alpha-examples.md', '# Examples\n\n## EX-0001-02 Second\n\nBody.\n\n## EX-0001-01 First\n\nBody.\n'],
        ['docs/engineering/rfcs/0001-alpha-reference.md', '# Reference\n\n## REF-0001-01 Schema\n\nBody.\n'],
        ['docs/engineering/rfcs/0001-alpha-test-plan.md', '# Test plan\n\n## TC-0001-01 Matrix\n\nBody.\n'],
        ['docs/engineering/rfcs/0001-alpha-history.md', '# History\n\n## Versions\n\n- v1.0 initial.\n'],
        ['docs/engineering/rfcs/0003-delta-examples.md', '# Delta Examples\n\n## EX-0003-01 Sample\n\nBody.\n'],
      ] as const);
      for (const [rel, body] of supFiles) writeRel(root, rel, body);

      return { root, rawByRfc };
    };

    // Run baseline + 8 seeded shuffled LF permutations: every permutation must yield byte-identical rfc-index.json
    const base = buildGraph(prop.nextInt(1, 0x7fff_ffff), '\n');
    const baseRes = runGovernanceSync({ root: base.root, check: false });
    assert.equal(baseRes.exitCode, 0, `baseline REQ-GOV-072 sync failed: ${baseRes.stderr}`);
    assert.ok(baseRes.compiled !== null);

    const rawJson = baseRes.compiled.rfcIndexJson;
    assert.equal(rawJson.includes('\r'), false, 'rfc-index.json must use LF');
    assert.ok(rawJson.endsWith('\n'), 'rfc-index.json must end with trailing newline');
    assert.equal(rawJson.includes(base.root), false, 'rfc-index.json must contain zero local paths');

    const parsed = JSON.parse(rawJson) as {
      schemaVersion: number;
      rfcs: Array<{
        accepted_by: string | null;
        accepted_date: string | null;
        authors: string[];
        chars: number;
        created: string;
        decisions: string[];
        description: string;
        file: string;
        in_links: string[];
        open_questions: number;
        out_links: string[];
        required_by: string[];
        requirements_by_domain: Record<string, { active: number; active_ranges: string[]; superseded: number; superseded_ids: string[] }>;
        requires: string[];
        rfc: string;
        status: string;
        superseded_by: string[];
        supersedes: string[];
        supplements: Array<{ file: string; kind: string; permanentIds: string[] }>;
        target: string[];
        title: string;
        version: string;
      }>;
    };
    assert.equal(rawJson, `${JSON.stringify(parsed, null, 2)}\n`, 'rfc-index.json must use exact 2-space indent + trailing LF');
    assertKeysByteSorted(parsed);
    assert.equal(parsed.schemaVersion, 1);
    assert.deepEqual(
      parsed.rfcs.map((r) => r.rfc),
      ['0001', '0002', '0003', '0010'],
      'rfcs array must be sorted by ascending integer RFC number',
    );

    const r1 = parsed.rfcs[0]!;
    assert.deepEqual(r1.target, ['v0.0'], 'scalar target must normalize to string[]');
    assert.equal(r1.chars, base.rawByRfc.get('0001')!.length, 'chars must equal UTF-16 length of source file');
    assert.equal(r1.open_questions, 2, 'open_questions must exclude bare None.');
    assert.deepEqual(
      r1.decisions,
      ['D1111-003', 'D1111-004'],
      'decisions must derive strictly from active REQ-* rows (excluding accepted_by and superseded rows)',
    );
    assert.deepEqual(r1.required_by, ['0002', '0010']);
    assert.deepEqual(r1.in_links, ['0002', '0010']);
    assert.deepEqual(r1.out_links, []);
    assert.deepEqual(r1.requirements_by_domain, {
      AAA: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
      SEC: { active: 2, active_ranges: ['400..401'], superseded: 1, superseded_ids: ['REQ-SEC-004'] },
    });
    assert.deepEqual(r1.supplements, [
      { file: 'docs/engineering/rfcs/0001-alpha-diagrams.md', kind: 'diagrams', permanentIds: ['FIG-0001-01'] },
      { file: 'docs/engineering/rfcs/0001-alpha-examples.md', kind: 'examples', permanentIds: ['EX-0001-01', 'EX-0001-02'] },
      { file: 'docs/engineering/rfcs/0001-alpha-history.md', kind: 'history', permanentIds: [] },
      { file: 'docs/engineering/rfcs/0001-alpha-reference.md', kind: 'reference', permanentIds: ['REF-0001-01'] },
      { file: 'docs/engineering/rfcs/0001-alpha-test-plan.md', kind: 'test-plan', permanentIds: ['TC-0001-01'] },
    ]);

    const r10 = parsed.rfcs[3]!;
    assert.equal(r10.open_questions, 0, 'bare "- None" must count as 0 open questions');
    assert.deepEqual(r10.requires, ['0001', '0002']);
    assert.deepEqual(r10.out_links, ['0001', '0002'], 'out_links must exclude self, supplements, and fenced code blocks');

    const r3 = parsed.rfcs[2]!;
    assert.deepEqual(r3.in_links, [], 'fenced link to RFC-0003 must not create an in_link');

    for (let permIdx = 0; permIdx < 8; permIdx += 1) {
      const permSeed = prop.nextInt(1, 0x7fff_ffff);
      const perm = buildGraph(permSeed, '\n');
      const permRes = runGovernanceSync({ root: perm.root, check: false });
      assert.equal(permRes.exitCode, 0, `perm ${permIdx} (sub-seed ${permSeed}) failed: ${permRes.stderr}`);
      assert.ok(permRes.compiled !== null);
      assert.equal(permRes.compiled.rfcIndexJson, rawJson, `shuffled graph perm ${permIdx} must compile byte-identical rfc-index.json`);
    }

    // Seeded multi-topology sweep: 5 randomized 12-RFC topologies x 2 shuffles = 120 generated RFC records verifying permutation invariance
    const targetChoices: ReadonlyArray<string | string[]> = ['v0.0', ['v0.0', 'v0.1'], ['v0.1'], ['v0.0', 'v0.2']];
    for (let topo = 0; topo < 5; topo += 1) {
      const decisions: SyntheticDecisionRow[] = [
        {
          id: 'D2222-001',
          decision: 'Accept topology baseline RFCs',
          date: '2026-12-20',
          by: 'commander',
          source: 'prompt',
          rationale: 'Establishes deterministic multi-RFC topology for permutation checks.',
        },
        {
          id: 'D2222-002',
          decision: 'Require deterministic requirement ranges',
          date: '2026-12-21',
          by: 'commander',
          source: 'prompt',
          rationale: 'Confirms ascending order and range compaction across generated topologies.',
        },
      ];
      const baseSpecs: SyntheticRfcSpec[] = [];
      const acceptedReqIds: string[] = [];
      for (let k = 1; k <= 12; k += 1) {
        const rfcNum = String(k).padStart(4, '0');
        const isAccepted = k <= 4;
        const reqCount = prop.nextInt(1, 3);
        const reqs: Array<{ id: string; text: string }> = [];
        for (let r = 0; r < reqCount; r += 1) {
          const reqId = `REQ-T${String.fromCharCode(65 + topo)}${String.fromCharCode(65 + k)}-${String(r + 1).padStart(3, '0')}`;
          reqs.push({ id: reqId, text: `Topology ${topo} RFC-${rfcNum} rule ${r + 1} (\`D2222-002\`). [example]` });
          if (isAccepted) acceptedReqIds.push(reqId);
        }
        const deps: string[] = [];
        if (k > 1 && prop.nextInt(0, 1) === 1) {
          const depMax = isAccepted ? Math.min(k - 1, 4) : k - 1;
          deps.push(String(prop.nextInt(1, depMax)).padStart(4, '0'));
        }
        const linkTargets = deps.map((d) => `[RFC-${d}](${d}-node-${Number.parseInt(d, 10)}.md)`).join(', ');
        baseSpecs.push({
          rfc: rfcNum,
          slug: `node-${k}`,
          title: `Node ${k} spec`,
          status: isAccepted ? 'Accepted' : 'Proposed',
          acceptedDate: isAccepted ? '2026-12-20' : undefined,
          acceptedBy: isAccepted ? 'D2222-001' : undefined,
          version: `${prop.nextInt(1, 3)}.${prop.nextInt(0, 9)}`,
          target: prop.pick(targetChoices),
          description: `Generated topology ${topo} node ${k} verifying deterministic rfc-index sorting.`,
          requires: deps,
          extraBody: linkTargets === '' ? undefined : `References ${linkTargets}.`,
          reqs,
          unresolvedQuestions: prop.nextInt(0, 1) === 0 ? ['None.'] : ['- Open question alpha?'],
        });
      }

      const compileShuffledTopo = (shuffleSeed: number): string => {
        const sp = createSeededProp(shuffleSeed, undefined);
        const root = tempDir(t, `viewsesh-gov072-topo${topo}-s${shuffleSeed}-`);
        writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
        writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
        writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Keep output deterministic.\n');
        writeRel(root, 'docs/decisions.md', renderDecisionsMd(decisions));
        writeRel(
          root,
          'docs/features.json',
          `${JSON.stringify(
            {
              version: 1,
              features: [
                {
                  id: `F-TOP-${String(topo + 1).padStart(3, '0')}`,
                  title: `Topology ${topo} accepted coverage`,
                  requirements: sp.shuffle(acceptedReqIds),
                  status: 'failing',
                  tests: [],
                  note: 'Tracked in #424.',
                },
              ],
            },
            null,
            2,
          )}\n`,
        );
        for (const spec of sp.shuffle(baseSpecs)) {
          const permutedSpec: SyntheticRfcSpec = { ...spec, reqs: spec.reqs ? sp.shuffle(spec.reqs) : [] };
          writeRel(root, `rfcs/${spec.rfc}-${spec.slug}.md`, renderRfc(permutedSpec));
        }
        writeRel(
          root,
          'rfcs/README.md',
          renderRfcsReadme(baseSpecs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
        );
        const r = runGovernanceSync({ root, check: false });
        assert.equal(r.exitCode, 0, `topology ${topo} shuffle ${shuffleSeed} failed: ${r.stderr}`);
        assert.ok(r.compiled !== null);
        return r.compiled.rfcIndexJson;
      };

      const jsonA = compileShuffledTopo(prop.nextInt(1, 0x7fff_ffff));
      const jsonB = compileShuffledTopo(prop.nextInt(1, 0x7fff_ffff));
      assert.equal(jsonA, jsonB, `topology ${topo}: two independent shuffles must emit byte-identical rfc-index.json`);
      const parsedTopo = JSON.parse(jsonA) as { rfcs: Array<{ rfc: string }> };
      assertKeysByteSorted(parsedTopo);
      assert.equal(parsedTopo.rfcs.length, 12);
    }

    // CRLF parity: CRLF RFC sources parse cleanly and produce identical fields
    const crlf = buildGraph(prop.nextInt(1, 0x7fff_ffff), '\r\n');
    const crlfRes = runGovernanceSync({ root: crlf.root, check: false });
    assert.equal(crlfRes.exitCode, 0, `CRLF graph failed: ${crlfRes.stderr}`);
    assert.ok(crlfRes.compiled !== null);
    const crlfParsed = JSON.parse(crlfRes.compiled.rfcIndexJson) as typeof parsed;
    assert.equal(crlfParsed.rfcs.length, parsed.rfcs.length);
    for (let i = 0; i < parsed.rfcs.length; i += 1) {
      const a = parsed.rfcs[i]!;
      const b = crlfParsed.rfcs[i]!;
      const lfLen = base.rawByRfc.get(a.rfc)!.length;
      const crlfLen = crlf.rawByRfc.get(b.rfc)!.length;
      assert.ok(
        b.chars === crlfLen || b.chars === lfLen,
        `CRLF chars for RFC-${b.rfc} must equal raw (${crlfLen}) or LF-normalized (${lfLen}) length, got ${b.chars}`,
      );
      assert.deepEqual({ ...b, chars: 0 }, { ...a, chars: 0 }, `CRLF RFC-${b.rfc} fields must match LF identically`);
    }

    // Negative control: drifted rfc-index.json fails --check (exit 1) without writing
    const idxPath = path.join(base.root, 'docs', 'engineering', 'rfc-index.json');
    const drifted = `${rawJson}\n`;
    fs.writeFileSync(idxPath, drifted, 'utf8');
    const checkDrift = runGovernanceSync({ root: base.root, check: true });
    assert.equal(checkDrift.exitCode, 1, 'drifted rfc-index.json must fail --check with exit 1');
    assert.equal(fs.readFileSync(idxPath, 'utf8'), drifted, '--check must not write over drifted rfc-index.json');

    // Seeded 105-graph property sweep (REQ-BLD-236): 85 distinct valid/boundary graph topologies + 20 generated malformed non-write trials
    const boundaryTargets: ReadonlyArray<string | string[]> = ['v0.0', ['v0.0', 'v0.1'], ['v0.1'], ['v0.0', 'v0.2'], ['v0.1', 'v0.2']];
    const domainPool = ['ALP', 'BET', 'GAM', 'DEL', 'EPS'] as const;
    const baseDecisions72: SyntheticDecisionRow[] = [
      {
        id: 'D8efc-001',
        decision: 'Cutoff decision for rationale validation',
        date: '2026-12-10',
        by: 'commander',
        source: 'prompt',
        rationale: 'Establishes the rationale cutoff for generated RFC graph verification.',
      },
      {
        id: 'D4444-001',
        decision: 'Accept generated RFC graph specifications',
        date: '2026-12-20',
        by: 'commander',
        source: 'prompt',
        rationale: 'Accepts generated baseline RFC specifications deterministically.',
      },
      {
        id: 'D4444-002',
        decision: 'Enforce deterministic RFC indexing across topologies',
        date: '2026-12-21',
        by: 'commander',
        source: 'prompt',
        rationale: 'Active governing decision cited across generated requirement rows.',
      },
    ];

    for (let trial = 0; trial < 85; trial += 1) {
      const rfcCount = prop.nextInt(2, 6);
      const eol: '\n' | '\r\n' = trial % 3 === 0 ? '\r\n' : '\n';
      const numStep = prop.nextInt(1, 5);
      const rfcNums: string[] = [];
      let curNum = 1;
      for (let i = 0; i < rfcCount; i += 1) {
        rfcNums.push(String(curNum).padStart(4, '0'));
        curNum += prop.nextInt(1, numStep);
      }

      const includeSupersededPair = rfcCount >= 3 && trial % 4 === 0;
      const includeRejected = rfcCount >= 4 && trial % 5 === 0;
      const specs: SyntheticRfcSpec[] = [];
      const acceptedActiveReqs: string[] = [];
      const expectedRequires = new Map<string, string[]>();
      const expectedOutLinks = new Map<string, string[]>();
      const expectedActiveCount = new Map<string, number>();
      const expectedSupCount = new Map<string, number>();
      const supplements: Array<[string, string]> = [];

      for (let i = 0; i < rfcCount; i += 1) {
        const rfcNum = rfcNums[i]!;
        let status: SyntheticRfcSpec['status'];
        if (i === 0) status = trial % 2 === 0 ? 'Accepted' : 'Implemented';
        else if (includeSupersededPair && i === rfcCount - 1) status = 'Superseded';
        else if (includeRejected && i === rfcCount - 2) status = 'Rejected';
        else status = prop.pick(['Accepted', 'Implemented', 'Proposed'] as const);

        const isAcceptedLike = status === 'Accepted' || status === 'Implemented';
        const deps: string[] = [];
        for (let j = 0; j < i; j += 1) {
          const cand = specs[j]!;
          const candAccepted = cand.status === 'Accepted' || cand.status === 'Implemented';
          if (isAcceptedLike && !candAccepted) continue;
          if (cand.status === 'Rejected' || cand.status === 'Superseded') continue;
          if (prop.nextInt(0, 2) === 0) deps.push(cand.rfc);
        }
        const sortedDeps = [...new Set(deps)].sort();
        expectedRequires.set(rfcNum, sortedDeps);

        const outSet = new Set<string>();
        const linkParts: string[] = [];
        for (const dep of sortedDeps) {
          if (prop.nextInt(0, 1) === 1) {
            const depIdx = rfcNums.indexOf(dep);
            linkParts.push(`Ref [RFC-${dep}](${dep}-g${trial}-${depIdx}.md#summary).`);
            outSet.add(dep);
          }
        }
        if (i > 0) {
          linkParts.push(`\`\`\`md\n[fenced](${rfcNums[0]}-g${trial}-0.md)\n\`\`\``);
        }
        expectedOutLinks.set(rfcNum, [...outSet].sort());

        const domain = domainPool[(trial + i) % domainPool.length]!;
        const baseSeq = i * 20 + 1;
        const activeCnt = status === 'Proposed' && trial % 7 === 0 ? 0 : prop.nextInt(1, 3);
        const addSupRow = activeCnt > 0 && prop.nextInt(0, 1) === 1;
        const reqs: Array<{ id: string; text: string }> = [];
        for (let r = 0; r < activeCnt; r += 1) {
          const reqNum = baseSeq + (r === 2 && trial % 2 === 1 ? 5 : r);
          const reqId = `REQ-${domain}-${String(reqNum).padStart(3, '0')}`;
          reqs.push({ id: reqId, text: `Graph ${trial} RFC-${rfcNum} rule ${r + 1} (\`D4444-002\`). [example]` });
          if (isAcceptedLike) acceptedActiveReqs.push(reqId);
        }
        if (addSupRow) {
          const supId = `REQ-${domain}-${String(baseSeq + 10).padStart(3, '0')}`;
          reqs.push({ id: supId, text: `Superseded by ${reqs[0]!.id} (\`D4444-002\`).` });
        }
        expectedActiveCount.set(rfcNum, activeCnt);
        expectedSupCount.set(rfcNum, addSupRow ? 1 : 0);

        const openQCount = prop.nextInt(0, 2);
        const unresolvedQuestions = openQCount === 0 ? ['None.'] : Array.from({ length: openQCount }, (_, q) => `- Open item ${q + 1}?`);

        if (i === 0 && trial % 4 === 0) {
          supplements.push([`docs/engineering/rfcs/${rfcNum}-g${trial}-0-examples.md`, `# Examples\n\n## EX-${rfcNum}-01 Sample\n\nBody.\n`]);
        }

        specs.push({
          rfc: rfcNum,
          slug: `g${trial}-${i}`,
          title: `Graph ${trial} Spec ${i}`,
          status,
          acceptedDate: isAcceptedLike || status === 'Superseded' ? '2026-12-20' : undefined,
          acceptedBy: isAcceptedLike || status === 'Superseded' ? 'D4444-001' : undefined,
          supersedes: includeSupersededPair && i === 0 ? [rfcNums[rfcCount - 1]!] : [],
          supersededBy: includeSupersededPair && i === rfcCount - 1 ? [rfcNums[0]!] : [],
          version: `${prop.nextInt(0, 2)}.${prop.nextInt(0, 9)}`,
          target: prop.pick(boundaryTargets),
          description: `Seeded valid graph ${trial} node ${i} verifying rfc-index sorting and links.`,
          requires: sortedDeps,
          extraBody: linkParts.length > 0 ? linkParts.join('\n\n') : undefined,
          reqs,
          unresolvedQuestions,
          eol,
        });
      }

      const compileTrial = (shuffleSeed: number, runCheckAfter: boolean): string =>
        withEphemeralTempDir(`viewsesh-gov072-t${trial}-`, (root) => {
          const sp = createSeededProp(shuffleSeed, undefined);
          writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
          writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
          writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Deterministic indexing.\n');
          writeRel(root, 'docs/decisions.md', renderDecisionsMd(baseDecisions72));
          const featList =
            acceptedActiveReqs.length > 0
              ? [
                  {
                    id: `F-G72-${String(trial + 1).padStart(3, '0')}`,
                    title: `Graph ${trial} accepted coverage`,
                    requirements: sp.shuffle(acceptedActiveReqs),
                    status: 'failing',
                    tests: [],
                    note: `Tracked in #${500 + trial}.`,
                  },
                ]
              : [];
          writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features: featList }, null, 2)}\n`);
          for (const spec of sp.shuffle(specs)) {
            writeRel(root, `rfcs/${spec.rfc}-${spec.slug}.md`, renderRfc({ ...spec, reqs: spec.reqs ? sp.shuffle(spec.reqs) : [] }));
          }
          writeRel(
            root,
            'rfcs/README.md',
            renderRfcsReadme(specs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
          );
          for (const [rel, body] of sp.shuffle(supplements)) writeRel(root, rel, body);

          const res = runGovernanceSync({ root, check: false });
          assert.equal(res.exitCode, 0, `trial ${trial}: expected valid graph to compile cleanly; stderr=${res.stderr}`);
          assert.ok(res.compiled !== null);
          assert.equal(res.compiled.rfcIndexJson.includes(root), false, `trial ${trial}: rfc-index.json must not leak root path`);
          assert.equal(res.compiled.rfcIndexJson.includes('\r'), false, `trial ${trial}: rfc-index.json must use LF`);
          if (runCheckAfter) {
            const checkRes = runGovernanceSync({ root, check: true });
            assert.equal(checkRes.exitCode, 0, `trial ${trial}: immediate --check must exit 0; stderr=${checkRes.stderr}`);
          }
          return res.compiled.rfcIndexJson;
        });

      const jsonA = compileTrial(prop.nextInt(1, 0x7fff_ffff), true);
      const parsedTrial = JSON.parse(jsonA) as typeof parsed;
      assert.equal(jsonA, `${JSON.stringify(parsedTrial, null, 2)}\n`, `trial ${trial}: canonical JSON format mismatch`);
      assertKeysByteSorted(parsedTrial);
      assert.deepEqual(
        parsedTrial.rfcs.map((r) => r.rfc),
        rfcNums,
        `trial ${trial}: rfcs array must remain in ascending integer order`,
      );
      for (const entry of parsedTrial.rfcs) {
        const expectedReqBy = rfcNums.filter((n) => (expectedRequires.get(n) ?? []).includes(entry.rfc)).sort();
        const expectedIn = rfcNums.filter((n) => (expectedOutLinks.get(n) ?? []).includes(entry.rfc)).sort();
        assert.deepEqual(entry.required_by, expectedReqBy, `trial ${trial}: required_by inverse mismatch for RFC-${entry.rfc}`);
        assert.deepEqual(entry.in_links, expectedIn, `trial ${trial}: in_links inverse mismatch for RFC-${entry.rfc}`);
        assert.deepEqual(entry.out_links, expectedOutLinks.get(entry.rfc) ?? [], `trial ${trial}: out_links mismatch for RFC-${entry.rfc}`);
        const totalActive = Object.values(entry.requirements_by_domain).reduce((sum, d) => sum + d.active, 0);
        const totalSup = Object.values(entry.requirements_by_domain).reduce((sum, d) => sum + d.superseded, 0);
        assert.equal(totalActive, expectedActiveCount.get(entry.rfc), `trial ${trial}: active req count mismatch for RFC-${entry.rfc}`);
        assert.equal(totalSup, expectedSupCount.get(entry.rfc), `trial ${trial}: superseded req count mismatch for RFC-${entry.rfc}`);
        assert.ok(Array.isArray(entry.target) && entry.target.length >= 1, `trial ${trial}: target must normalize to non-empty array`);
      }

      if (trial % 5 === 0) {
        const jsonB = compileTrial(prop.nextInt(1, 0x7fff_ffff), false);
        assert.equal(jsonA, jsonB, `trial ${trial}: independent shuffle must yield byte-identical rfc-index.json`);
      }
    }

    // 20 generated malformed / schema-violation non-write trials (write mode check: false must exit 1 and leave disk untouched)
    const hostileCpPool = ['\u202e', '\u200b', '\x1b', '\ufeff'] as const;
    for (let badIdx = 0; badIdx < 20; badIdx += 1) {
      const defectKind = badIdx % 10;
      const rfcA = String(1 + prop.nextInt(0, 3)).padStart(4, '0');
      const rfcB = String(Number.parseInt(rfcA, 10) + prop.nextInt(1, 4)).padStart(4, '0');
      const preSeedSentinels = defectKind === 9;

      withEphemeralTempDir(`viewsesh-gov072-bad${badIdx}-`, (root) => {
        writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
        writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
        writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Deterministic indexing.\n');
        writeRel(root, 'docs/decisions.md', renderDecisionsMd(baseDecisions72));

        const defaultFeatures = [
          {
            id: `F-BAD72-${badIdx}`,
            title: 'Coverage feature',
            requirements: [`REQ-BAD-${String(badIdx + 1).padStart(3, '0')}`],
            status: 'failing',
            tests: [],
            note: `Tracked in #${700 + badIdx}.`,
          },
        ];
        let rfcs: SyntheticRfcSpec[] = [
          {
            rfc: rfcA,
            slug: 'alpha',
            title: 'Alpha spec',
            status: 'Accepted',
            acceptedDate: '2026-12-20',
            acceptedBy: 'D4444-001',
            description: 'Valid baseline alpha specification for negative control setup.',
            reqs: [{ id: `REQ-BAD-${String(badIdx + 1).padStart(3, '0')}`, text: 'Alpha rule (`D4444-002`). [example]' }],
          },
          {
            rfc: rfcB,
            slug: 'beta',
            title: 'Beta spec',
            status: 'Proposed',
            description: 'Valid baseline beta specification for negative control setup.',
            reqs: [],
          },
        ];
        let rawOverride: { rel: string; content: string } | undefined;
        let features: unknown[] = defaultFeatures;
        let readmeSpecs = rfcs;

        if (defectKind === 0 || defectKind === 9) {
          // 2-node requires cycle
          rfcs = [
            { ...rfcs[0]!, status: 'Proposed', acceptedDate: undefined, acceptedBy: undefined, requires: [rfcB] },
            { ...rfcs[1]!, requires: [rfcA] },
          ];
          readmeSpecs = rfcs;
        } else if (defectKind === 1) {
          // Accepted RFC requiring Rejected RFC (blocking maturity monotonicity violation)
          rfcs[1] = { ...rfcs[1]!, status: 'Rejected', acceptedDate: undefined, acceptedBy: undefined };
          rfcs[0] = { ...rfcs[0]!, requires: [rfcB] };
          readmeSpecs = rfcs;
        } else if (defectKind === 2) {
          // Superseded RFC missing reciprocal supersedes link on replacement RFC
          rfcs[1] = { ...rfcs[1]!, status: 'Superseded', acceptedDate: '2026-12-20', acceptedBy: 'D4444-001', supersededBy: [rfcA] };
          readmeSpecs = rfcs;
        } else if (defectKind === 3) {
          // Accepted RFC missing accepted_date / accepted_by (or Proposed with forbidden accepted_by)
          if (badIdx < 10) {
            rfcs[0] = { ...rfcs[0]!, acceptedDate: undefined, acceptedBy: undefined };
          } else {
            rfcs[1] = { ...rfcs[1]!, acceptedDate: '2026-12-20', acceptedBy: 'D4444-001' };
          }
        } else if (defectKind === 4) {
          // Forbidden frontmatter key (title:)
          rawOverride = {
            rel: `rfcs/${rfcA}-alpha.md`,
            content: renderRfc(rfcs[0]!).replace('version: "1.0"', 'version: "1.0"\ntitle: "Forbidden key"'),
          };
        } else if (defectKind === 5) {
          // rfcs/README.md parity drift (mismatched status or omitted row)
          readmeSpecs = badIdx < 10 ? [{ ...rfcs[0]!, status: 'Proposed' }, rfcs[1]!] : [rfcs[0]!];
        } else if (defectKind === 6) {
          // Uncovered active Accepted requirement omitted from docs/features.json
          features = [];
        } else if (defectKind === 7) {
          // REQ-HRN-108 disallowed code point in RFC description or author
          const cp = prop.pick(hostileCpPool);
          if (badIdx < 10) {
            rfcs[0] = { ...rfcs[0]!, description: `Hostile ${cp} description for non-write verification.` };
          } else {
            rfcs[0] = { ...rfcs[0]!, authors: [`hostile ${cp} author`] };
          }
        } else if (defectKind === 8) {
          // Invalid description (Markdown link or >250 chars) or invalid target
          if (badIdx < 10) {
            rfcs[0] = { ...rfcs[0]!, description: 'Contains forbidden [link](0002-beta.md) in description.' };
          } else {
            rfcs[0] = { ...rfcs[0]!, target: ['v9.9'] };
          }
        }

        writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features }, null, 2)}\n`);
        for (const r of rfcs) {
          writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, renderRfc(r));
        }
        if (rawOverride !== undefined) {
          writeRel(root, rawOverride.rel, rawOverride.content);
        }
        writeRel(
          root,
          'rfcs/README.md',
          renderRfcsReadme(readmeSpecs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
        );

        const sentinelIdx = `{"sentinel":"keep-rfc-index-${badIdx}"}\n`;
        const sentinelSum = `# sentinel rfc-summary ${badIdx}\n`;
        if (preSeedSentinels) {
          writeRel(root, 'docs/engineering/rfc-index.json', sentinelIdx);
          writeRel(root, 'docs/engineering/rfc-summary.md', sentinelSum);
        }

        const res = runGovernanceSync({ root, check: false });
        assert.equal(res.exitCode, 1, `bad trial ${badIdx} (kind ${defectKind}): expected exit 1; stdout=${res.stdout} stderr=${res.stderr}`);
        assert.equal(res.compiled, null, `bad trial ${badIdx}: compiled must be null on validation failure`);
        assert.ok(res.envelope.diagnostics.length > 0, `bad trial ${badIdx}: expected non-empty diagnostics`);
        assertSanitizedFailureStderr(`REQ-GOV-072 bad trial ${badIdx} (kind ${defectKind})`, res.stderr, root);

        if (preSeedSentinels) {
          assert.equal(
            fs.readFileSync(path.join(root, 'docs', 'engineering', 'rfc-index.json'), 'utf8'),
            sentinelIdx,
            `bad trial ${badIdx}: pre-seeded rfc-index.json must stay unchanged on schema failure`,
          );
          assert.equal(
            fs.readFileSync(path.join(root, 'docs', 'engineering', 'rfc-summary.md'), 'utf8'),
            sentinelSum,
            `bad trial ${badIdx}: pre-seeded rfc-summary.md must stay unchanged on schema failure`,
          );
        } else {
          for (const outRel of OUTPUT_FILES) {
            assert.equal(
              fs.existsSync(path.join(root, ...outRel.split('/'))),
              false,
              `bad trial ${badIdx} (kind ${defectKind}): failed sync must not write ${outRel}`,
            );
          }
        }
      });
    }
  });
});

test('REQ-GOV-078 property: compiles byte-identical governance-index.json with seven D2882-019 evidence stages across shuffled five-entity graphs', (t) => {
  const DEFAULT_SEED = 0x0040_0073;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const buildFiveEntityRepo = (subSeed: number): { root: string; reqLines: Map<string, number> } => {
      const subProp = createSeededProp(subSeed, undefined);
      const root = tempDir(t, `viewsesh-gov073-p${subSeed}-`);

      const preCutoffDecisions: SyntheticDecisionRow[] = [
        {
          id: 'D1000-001',
          decision: 'Initial architecture direction',
          date: '2026-12-01',
          by: 'commander',
          source: 'founding prompt: "initial"',
          rationale: '',
          supersededBy: 'D1000-002',
        },
        {
          id: 'D1000-002',
          decision: 'Interim refined direction',
          date: '2026-12-02',
          by: 'commander',
          source: 'review prompt: "refine"',
          rationale: 'Refines the initial architecture before final consolidation.',
          supersededBy: 'D1000-003',
        },
        {
          id: 'D8efc-001',
          decision: 'Require 1 to 3 sentence rationale on new decisions',
          date: '2026-12-10',
          by: 'commander',
          source: 'commander prompt: "add rationale column"',
          rationale: 'Preserves decision reasoning inline without separate shadow ledgers.',
        },
      ];
      const postCutoffDecisions: SyntheticDecisionRow[] = subProp.shuffle([
        {
          id: 'D1000-003',
          decision: 'Accept RFC-0001 and RFC-0002 unified design',
          date: '2026-12-15',
          by: 'commander',
          source: 'commander prompt: "accept unified"',
          rationale: 'Final consolidated architecture superseding interim direction.',
        },
        {
          id: 'D1000-004',
          decision: 'Operational audit logging (#424, #101)',
          date: '2026-12-16',
          by: 'commander',
          source: 'commander prompt: "audit log"',
          rationale: 'Tracks operational logging work directly against GitHub issues.',
        },
        {
          id: 'D1000-005',
          decision: 'Retire legacy feature cleanly',
          date: '2026-12-17',
          by: 'commander',
          source: 'commander prompt: "retire legacy"',
          rationale: 'Removes obsolete workflow after migration completes.',
        },
      ]);

      const rfcs: SyntheticRfcSpec[] = [
        {
          rfc: '0001',
          slug: 'core',
          title: 'Core specification',
          status: 'Accepted',
          acceptedDate: '2026-12-15',
          acceptedBy: 'D1000-003',
          supersedes: ['0004'],
          version: '1.1',
          description: 'Accepted core specification exercising all proof tags and evidence stages.',
          reqs: [
            { id: 'REQ-COR-001', text: 'Example req satisfied by property test (`D1000-004`). [example]' },
            { id: 'REQ-COR-002', text: 'Example req satisfied by environment test (`D1000-004`). [example]' },
            { id: 'REQ-COR-003', text: 'Property req missing property test on passing feature (`D1000-004`). [property]' },
            { id: 'REQ-COR-004', text: 'Paired property+env req fully proven (`D1000-004`). [property] [environment]' },
            { id: 'REQ-COR-005', text: 'Property req on failing feature stays unverified (`D1000-004`). [property]' },
            { id: 'REQ-COR-006', text: 'Superseded by REQ-COR-002 and REQ-COR-001.' },
          ],
        },
        {
          rfc: '0002',
          slug: 'impl',
          title: 'Implemented engine',
          status: 'Implemented',
          acceptedDate: '2026-12-15',
          acceptedBy: 'D1000-003',
          version: '1.0',
          description: 'Implemented specification with passing untracked feature.',
          reqs: [{ id: 'REQ-IMP-001', text: 'Engine runs deterministically (`D1000-003`). [example]' }],
        },
        {
          rfc: '0003',
          slug: 'proposed',
          title: 'Proposed roadmap',
          status: 'Proposed',
          version: '0.5',
          description: 'Proposed specification with untracked unmapped requirement.',
          reqs: [{ id: 'REQ-PRO-001', text: 'Future feature may run offline (`D1000-004`). [property]' }],
        },
        {
          rfc: '0004',
          slug: 'superseded',
          title: 'Superseded legacy',
          status: 'Superseded',
          acceptedDate: '2026-12-12',
          acceptedBy: 'D1000-003',
          supersededBy: ['0001'],
          version: '1.0',
          description: 'Superseded specification retaining acceptance history.',
          reqs: [{ id: 'REQ-SUP-001', text: 'Legacy superseded requirement. [example]' }],
        },
        {
          rfc: '0005',
          slug: 'rejected',
          title: 'Rejected draft',
          status: 'Rejected',
          version: '0.1',
          description: 'Rejected proposal with not-applicable operational verification.',
          reqs: [{ id: 'REQ-REJ-001', text: 'Rejected draft obligation. [example]' }],
        },
      ];

      const features = subProp.shuffle([
        {
          id: 'F-COR-001',
          title: 'Core passing feature',
          requirements: subProp.shuffle(['REQ-COR-001', 'REQ-COR-002', 'REQ-COR-003', 'REQ-COR-004']),
          status: 'passing',
          tests: subProp.shuffle(['tools/core/test/a.test.ts', 'tools/core/test/b.test.ts']),
          note: 'Tracked in #424 and #101.',
        },
        {
          id: 'F-COR-002',
          title: 'Core failing feature',
          requirements: ['REQ-COR-005'],
          status: 'failing',
          tests: ['tools/core/test/b.test.ts'],
          note: 'Pending rollout in #424.',
        },
        {
          id: 'F-IMP-001',
          title: 'Implemented passing untracked feature',
          requirements: ['REQ-IMP-001'],
          status: 'passing',
          tests: ['tools/core/test/a.test.ts'],
          note: 'Shipped cleanly without open tracking issues.',
        },
        {
          id: 'F-SUP-001',
          title: 'Superseded feature',
          requirements: ['REQ-COR-001'],
          status: 'superseded',
          supersededBy: ['F-COR-001'],
          tests: [],
        },
        {
          id: 'F-RET-001',
          title: 'Retired feature',
          requirements: ['REQ-COR-006'],
          status: 'retired',
          retiredReason: 'Retired cleanly under adopted D1000-005 after migration.',
          tests: [],
        },
      ]);

      const testFiles: Array<[string, string]> = subProp.shuffle([
        [
          'tools/core/test/a.test.ts',
          subProp
            .shuffle([
              "test('REQ-COR-001 property: property test satisfies example tag', () => {});",
              "test('REQ-COR-002 environment: env test satisfies example tag', () => {});",
              "test('REQ-COR-003 plain example test does not satisfy property tag', () => {});",
              "test('REQ-IMP-001 implemented engine example test', () => {});",
            ])
            .join('\n'),
        ],
        [
          'tools/core/test/b.test.ts',
          subProp
            .shuffle([
              "test('REQ-COR-004 property: paired property half', () => {});",
              "test('REQ-COR-004 environment: paired environment half', () => {});",
              "test('REQ-COR-005 property: property test on failing feature', () => {});",
            ])
            .join('\n'),
        ],
      ] as Array<[string, string]>);

      writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
      writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
      writeRel(
        root,
        'docs/design-principles.md',
        [
          '# viewsesh design principles',
          '',
          '## Product',
          '',
          '- **P1 A viewer anyone can screenshot.** Friendly desktop browser.',
          '',
          '## Agents and documentation',
          '',
          '- **P17 Maintain one source.** Keep canonical text in one file.',
          '',
        ].join('\n'),
      );
      writeRel(root, 'docs/decisions.md', renderDecisionsMd([...preCutoffDecisions, ...postCutoffDecisions]));
      writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features }, null, 2)}\n`);

      const reqLines = new Map<string, number>();
      for (const r of subProp.shuffle(rfcs)) {
        const content = renderRfc(r);
        writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, content);
        const lines = content.split('\n');
        for (const req of r.reqs ?? []) {
          const ln = lines.findIndex((l) => l.startsWith(`| ${req.id} |`)) + 1;
          reqLines.set(req.id, ln);
        }
      }
      const readmeRows = [...rfcs]
        .sort((a, b) => Number.parseInt(a.rfc, 10) - Number.parseInt(b.rfc, 10))
        .map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }));
      writeRel(root, 'rfcs/README.md', renderRfcsReadme(readmeRows));

      for (const [rel, body] of testFiles) {
        writeRel(root, rel, `import test from 'node:test';\n${body}\n`);
      }

      return { root, reqLines };
    };

    const base = buildFiveEntityRepo(prop.nextInt(1, 0x7fff_ffff));
    const baseRes = runGovernanceSync({ root: base.root, check: false });
    assert.equal(baseRes.exitCode, 0, `baseline REQ-GOV-078 sync failed: ${baseRes.stderr}`);
    assert.ok(baseRes.compiled !== null);

    const rawJson = baseRes.compiled.governanceIndexJson;
    assert.equal(rawJson.includes('\r'), false, 'governance-index.json must use LF');
    assert.ok(rawJson.endsWith('\n'), 'governance-index.json must end with trailing newline');
    assert.equal(rawJson.includes(base.root), false, 'governance-index.json must contain zero local paths');

    const idx = JSON.parse(rawJson) as {
      decisions: Record<
        string,
        {
          active: boolean;
          by: string;
          date: string;
          id: string;
          linked_issues: string[];
          linked_requirements: string[];
          rationale: string | null;
          superseded_by: string | null;
          supersedes_back: string[];
        }
      >;
      features: Record<
        string,
        {
          decisions: string[];
          id: string;
          requirements: string[];
          retiredReason: string | null;
          status: string;
          supersededBy: string[] | null;
          tests: string[];
        }
      >;
      principles: Record<string, { anchor: string; id: string; section: string; title: string }>;
      requirements: Record<
        string,
        {
          active: boolean;
          decisions: string[];
          evidence: {
            acceptance: { accepted: boolean; date: string | null; decision: string | null };
            execution: { verifiedBy: string };
            implementation: { featureIds: string[]; hasPassingFeature: boolean };
            operationalVerification: { status: string; trackingIssues: string[] };
            proof: { tagsRequired: string[]; tagsSatisfied: boolean };
            specification: { line: number; rfc: string; status: string };
            testExistence: { files: string[]; kinds: string[] };
          };
          features: string[];
          id: string;
          proof_tags: string[];
          rfc: string;
          superseded_by: string[];
        }
      >;
      rfcs: Record<
        string,
        {
          active_requirements: number;
          file: string;
          rfc: string;
          status: string;
          superseded_requirements: number;
          version: string;
        }
      >;
      schemaVersion: number;
    };

    assert.equal(rawJson, `${JSON.stringify(idx, null, 2)}\n`, 'governance-index.json must use exact 2-space indent + trailing LF');
    assertKeysByteSorted(idx);
    assert.deepEqual(Object.keys(idx), ['decisions', 'features', 'overflows', 'principles', 'requirements', 'rfcs', 'schemaVersion']);
    assert.equal(idx.schemaVersion, 1);

    // Decisions checks: supersession chain, null pre-cutoff rationale, linked_issues, linked_requirements
    assert.equal(idx.decisions['D1000-001']?.active, false);
    assert.equal(idx.decisions['D1000-001']?.rationale, null);
    assert.equal(idx.decisions['D1000-001']?.superseded_by, 'D1000-002');
    assert.deepEqual(idx.decisions['D1000-001']?.supersedes_back, []);
    assert.equal(idx.decisions['D1000-002']?.active, false);
    assert.equal(idx.decisions['D1000-002']?.superseded_by, 'D1000-003');
    assert.deepEqual(idx.decisions['D1000-002']?.supersedes_back, ['D1000-001']);
    assert.equal(idx.decisions['D1000-003']?.active, true);
    assert.equal(idx.decisions['D1000-003']?.superseded_by, null);
    assert.deepEqual(idx.decisions['D1000-003']?.supersedes_back, ['D1000-002']);
    assert.deepEqual(idx.decisions['D1000-004']?.linked_issues, ['#101', '#424']);
    assert.deepEqual(idx.decisions['D1000-004']?.linked_requirements, [
      'REQ-COR-001',
      'REQ-COR-002',
      'REQ-COR-003',
      'REQ-COR-004',
      'REQ-COR-005',
      'REQ-PRO-001',
    ]);

    // Principles checks: standalone constitution without decisions array
    assert.deepEqual(idx.principles.P1, { anchor: 'product', id: 'P1', section: 'Product', title: 'A viewer anyone can screenshot.' });
    assert.deepEqual(idx.principles.P17, { anchor: 'agents-and-documentation', id: 'P17', section: 'Agents and documentation', title: 'Maintain one source.' });
    assert.equal('decisions' in idx.principles.P1, false, 'principles must remain standalone without mandatory decisions array');

    // Features checks across all 4 statuses
    assert.deepEqual(idx.features['F-COR-001'], {
      decisions: ['D1000-004'],
      id: 'F-COR-001',
      requirements: ['REQ-COR-001', 'REQ-COR-002', 'REQ-COR-003', 'REQ-COR-004'],
      retiredReason: null,
      status: 'passing',
      supersededBy: null,
      tests: ['tools/core/test/a.test.ts', 'tools/core/test/b.test.ts'],
    });
    assert.deepEqual(idx.features['F-SUP-001']?.supersededBy, ['F-COR-001']);
    assert.equal(idx.features['F-SUP-001']?.retiredReason, null);
    assert.equal(idx.features['F-RET-001']?.supersededBy, null);
    assert.equal(idx.features['F-RET-001']?.retiredReason, 'Retired cleanly under adopted D1000-005 after migration.');

    // Requirements & all 7 D2882-019 evidence stages
    const req1 = idx.requirements['REQ-COR-001']!;
    assert.equal(req1.active, true);
    assert.deepEqual(req1.features, ['F-COR-001', 'F-SUP-001']);
    assert.deepEqual(req1.evidence.specification, { line: base.reqLines.get('REQ-COR-001')!, rfc: '0001', status: 'Accepted' });
    assert.deepEqual(req1.evidence.acceptance, { accepted: true, date: '2026-12-15', decision: 'D1000-003' });
    assert.deepEqual(req1.evidence.implementation, { featureIds: ['F-COR-001', 'F-SUP-001'], hasPassingFeature: true });
    assert.deepEqual(req1.evidence.testExistence, { files: ['tools/core/test/a.test.ts'], kinds: ['property'] });
    assert.deepEqual(req1.evidence.execution, { verifiedBy: 'features:check' });
    assert.deepEqual(req1.evidence.proof, { tagsRequired: ['example'], tagsSatisfied: true });
    assert.deepEqual(req1.evidence.operationalVerification, { status: 'tracked', trackingIssues: ['#101', '#424'] });

    assert.deepEqual(idx.requirements['REQ-COR-002']?.evidence.proof, { tagsRequired: ['example'], tagsSatisfied: true });
    assert.deepEqual(idx.requirements['REQ-COR-003']?.evidence.execution, { verifiedBy: 'features:check' });
    assert.deepEqual(idx.requirements['REQ-COR-003']?.evidence.proof, { tagsRequired: ['property'], tagsSatisfied: false });
    assert.deepEqual(idx.requirements['REQ-COR-004']?.evidence.testExistence, {
      files: ['tools/core/test/b.test.ts'],
      kinds: ['environment', 'property'],
    });
    assert.deepEqual(idx.requirements['REQ-COR-004']?.evidence.proof, {
      tagsRequired: ['environment', 'property'],
      tagsSatisfied: true,
    });
    assert.deepEqual(idx.requirements['REQ-COR-005']?.evidence.implementation, { featureIds: ['F-COR-002'], hasPassingFeature: false });
    assert.deepEqual(idx.requirements['REQ-COR-005']?.evidence.execution, { verifiedBy: 'unverified' });
    assert.deepEqual(idx.requirements['REQ-COR-005']?.evidence.proof, { tagsRequired: ['property'], tagsSatisfied: false });
    assert.deepEqual(idx.requirements['REQ-COR-005']?.evidence.operationalVerification, { status: 'tracked', trackingIssues: ['#424'] });

    assert.equal(idx.requirements['REQ-COR-006']?.active, false);
    assert.deepEqual(idx.requirements['REQ-COR-006']?.superseded_by, ['REQ-COR-001', 'REQ-COR-002']);
    assert.deepEqual(idx.requirements['REQ-COR-006']?.evidence.operationalVerification, { status: 'not-applicable', trackingIssues: [] });

    assert.deepEqual(idx.requirements['REQ-IMP-001']?.evidence.acceptance, { accepted: true, date: '2026-12-15', decision: 'D1000-003' });
    assert.deepEqual(idx.requirements['REQ-IMP-001']?.evidence.operationalVerification, { status: 'untracked', trackingIssues: [] });

    assert.deepEqual(idx.requirements['REQ-PRO-001']?.evidence.acceptance, { accepted: false, date: null, decision: null });
    assert.deepEqual(idx.requirements['REQ-PRO-001']?.evidence.operationalVerification, { status: 'untracked', trackingIssues: [] });

    assert.deepEqual(idx.requirements['REQ-SUP-001']?.evidence.acceptance, { accepted: false, date: '2026-12-12', decision: 'D1000-003' });
    assert.deepEqual(idx.requirements['REQ-SUP-001']?.evidence.operationalVerification, { status: 'not-applicable', trackingIssues: [] });
    assert.deepEqual(idx.requirements['REQ-REJ-001']?.evidence.operationalVerification, { status: 'not-applicable', trackingIssues: [] });

    assert.deepEqual(idx.rfcs['0001'], {
      active_requirements: 5,
      file: 'rfcs/0001-core.md',
      rfc: '0001',
      status: 'Accepted',
      superseded_requirements: 1,
      version: '1.1',
    });

    // Property check: 8 seeded permutations of the five-entity graph must produce byte-identical governance-index.json
    for (let permIdx = 0; permIdx < 8; permIdx += 1) {
      const permSeed = prop.nextInt(1, 0x7fff_ffff);
      const perm = buildFiveEntityRepo(permSeed);
      const permRes = runGovernanceSync({ root: perm.root, check: false });
      assert.equal(permRes.exitCode, 0, `perm ${permIdx} (sub-seed ${permSeed}) failed: ${permRes.stderr}`);
      assert.ok(permRes.compiled !== null);
      assert.equal(
        permRes.compiled.governanceIndexJson,
        rawJson,
        `shuffled five-entity graph perm ${permIdx} must compile byte-identical governance-index.json`,
      );
    }

    // Seeded scaled five-entity sweep: 5 distinct topologies (each 30+ entities across decisions/RFCs/reqs/features/tests) x 2 shuffles = 300+ generated records
    const tagChoices = ['[example]', '[property]', '[environment]', '[property] [environment]'] as const;
    for (let topo = 0; topo < 5; topo += 1) {
      const decisions: SyntheticDecisionRow[] = [
        {
          id: 'D8efc-001',
          decision: 'Cutoff decision for rationale validation',
          date: '2026-12-10',
          by: 'commander',
          source: 'prompt',
          rationale: 'Establishes the rationale cutoff cleanly for scaled entity generation.',
        },
        {
          id: 'D3333-001',
          decision: `Accept topology ${topo} specifications`,
          date: '2026-12-15',
          by: 'commander',
          source: 'prompt',
          rationale: 'Accepts scaled topology specifications for deterministic indexing checks.',
        },
        {
          id: 'D3333-002',
          decision: `Track scaled checks (#${400 + topo})`,
          date: '2026-12-16',
          by: 'commander',
          source: 'prompt',
          rationale: 'Links operational verification tracking issues deterministically.',
        },
        {
          id: 'D3333-003',
          decision: `Governance rule batch ${topo} A`,
          date: '2026-12-17',
          by: 'commander',
          source: 'prompt',
          rationale: 'First scaled active governance rule for cross-entity testing.',
          supersededBy: 'D3333-004',
        },
        {
          id: 'D3333-004',
          decision: `Governance rule batch ${topo} B`,
          date: '2026-12-18',
          by: 'commander',
          source: 'prompt',
          rationale: 'Supersedes earlier batch rule cleanly in all-or-nothing chain.',
        },
      ];

      const topoReqs: Array<{ id: string; text: string; tag: (typeof tagChoices)[number]; passing: boolean }> = [];
      for (let r = 1; r <= 12; r += 1) {
        const tag = prop.pick(tagChoices);
        const passing = prop.nextInt(0, 1) === 1;
        const decId = prop.pick(['D3333-002', 'D3333-004']);
        topoReqs.push({
          id: `REQ-S${String.fromCharCode(65 + topo)}-${String(r).padStart(3, '0')}`,
          text: `Scaled obligation ${r} (\`${decId}\`). ${tag}`,
          tag,
          passing,
        });
      }

      const topoRfcs: SyntheticRfcSpec[] = [
        {
          rfc: '0001',
          slug: 'alpha',
          title: `Scaled Alpha ${topo}`,
          status: 'Accepted',
          acceptedDate: '2026-12-15',
          acceptedBy: 'D3333-001',
          version: '1.0',
          description: `Scaled accepted RFC A for topology ${topo} five-entity permutation testing.`,
          reqs: topoReqs.slice(0, 6).map(({ id, text }) => ({ id, text })),
        },
        {
          rfc: '0002',
          slug: 'beta',
          title: `Scaled Beta ${topo}`,
          status: 'Implemented',
          acceptedDate: '2026-12-15',
          acceptedBy: 'D3333-001',
          version: '1.0',
          description: `Scaled implemented RFC B for topology ${topo} five-entity permutation testing.`,
          reqs: topoReqs.slice(6, 10).map(({ id, text }) => ({ id, text })),
        },
        {
          rfc: '0003',
          slug: 'gamma',
          title: `Scaled Gamma ${topo}`,
          status: 'Proposed',
          version: '0.2',
          description: `Scaled proposed RFC C for topology ${topo} five-entity permutation testing.`,
          reqs: topoReqs.slice(10, 12).map(({ id, text }) => ({ id, text })),
        },
      ];

      const passingReqs = topoReqs.slice(0, 10).filter((q) => q.passing);
      const failingReqs = topoReqs.slice(0, 10).filter((q) => !q.passing);
      const topoFeatures: Array<Record<string, unknown>> = [];
      if (passingReqs.length > 0) {
        topoFeatures.push({
          id: `F-SC${topo}-001`,
          title: 'Scaled passing batch',
          requirements: passingReqs.map((q) => q.id),
          status: 'passing',
          tests: ['tools/scaled/test/scaled.test.ts'],
          note: `Tracked in #${400 + topo}.`,
        });
      }
      if (failingReqs.length > 0) {
        topoFeatures.push({
          id: `F-SC${topo}-002`,
          title: 'Scaled failing batch',
          requirements: failingReqs.map((q) => q.id),
          status: 'failing',
          tests: ['tools/scaled/test/scaled.test.ts'],
          note: `Pending rollout in #${400 + topo}.`,
        });
      }

      const testLines: string[] = [];
      for (const q of topoReqs) {
        if (prop.nextInt(0, 1) === 1) testLines.push(`test('${q.id} property: scaled check', () => {});`);
        if (prop.nextInt(0, 1) === 1) testLines.push(`test('${q.id} environment: scaled env check', () => {});`);
        testLines.push(`test('${q.id} baseline example check', () => {});`);
      }

      const compileScaled = (shuffleSeed: number): string => {
        const sp = createSeededProp(shuffleSeed, undefined);
        const root = tempDir(t, `viewsesh-gov073-topo${topo}-s${shuffleSeed}-`);
        writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
        writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
        writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Deterministic checks.\n');
        writeRel(root, 'docs/decisions.md', renderDecisionsMd(decisions));
        writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features: sp.shuffle(topoFeatures) }, null, 2)}\n`);
        for (const r of sp.shuffle(topoRfcs)) {
          writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, renderRfc(r));
        }
        writeRel(
          root,
          'rfcs/README.md',
          renderRfcsReadme(topoRfcs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
        );
        writeRel(root, 'tools/scaled/test/scaled.test.ts', `import test from 'node:test';\n${sp.shuffle(testLines).join('\n')}\n`);
        const res = runGovernanceSync({ root, check: false });
        assert.equal(res.exitCode, 0, `scaled topology ${topo} shuffle ${shuffleSeed} failed: ${res.stderr}`);
        assert.ok(res.compiled !== null);
        return res.compiled.governanceIndexJson;
      };

      const govA = compileScaled(prop.nextInt(1, 0x7fff_ffff));
      const govB = compileScaled(prop.nextInt(1, 0x7fff_ffff));
      assert.equal(govA, govB, `scaled topology ${topo}: independent shuffles must produce byte-identical governance-index.json`);
      const parsedScaled = JSON.parse(govA) as { requirements: Record<string, { evidence: Record<string, unknown> }> };
      assertKeysByteSorted(parsedScaled);
      assert.equal(Object.keys(parsedScaled.requirements).length, 12);
      for (const reqRec of Object.values(parsedScaled.requirements)) {
        assert.deepEqual(Object.keys(reqRec.evidence).sort(), [
          'acceptance',
          'execution',
          'implementation',
          'operationalVerification',
          'proof',
          'specification',
          'testExistence',
        ]);
      }
    }

    // Negative controls: cyclic decision supersession, dangling ID, drifted governance-index.json
    const cyclicRepo = seedMinimalRepo(t, 'viewsesh-gov073-cycle-', {
      decisions: [
        {
          id: 'D1000-001',
          decision: 'Cycle A',
          date: '2026-12-20',
          by: 'commander',
          source: 'prompt A',
          rationale: 'Cycle test decision A with sufficient length.',
          supersededBy: 'D1000-002',
        },
        {
          id: 'D1000-002',
          decision: 'Cycle B',
          date: '2026-12-20',
          by: 'commander',
          source: 'prompt B',
          rationale: 'Cycle test decision B with sufficient length.',
          supersededBy: 'D1000-001',
        },
      ],
    });
    const cyclicRes = runGovernanceSync({ root: cyclicRepo.root, check: true });
    assert.equal(cyclicRes.exitCode, 1, 'cyclic decision supersession must fail --check with exit 1');
    assert.equal(fs.existsSync(path.join(cyclicRepo.root, 'docs', 'engineering', 'governance-index.json')), false);

    const danglingRepo = seedMinimalRepo(t, 'viewsesh-gov073-dangling-', {
      decisions: [
        {
          id: 'D1000-001',
          decision: 'Accept RFC-0001',
          date: '2026-12-20',
          by: 'commander',
          source: 'prompt A',
          rationale: 'Decision with dangling superseded_by target.',
          supersededBy: 'D9999-999',
        },
        {
          id: 'D1000-002',
          decision: 'Active record rule',
          date: '2026-12-21',
          by: 'commander',
          source: 'prompt B',
          rationale: 'Active rule cited by RFC-0001.',
        },
      ],
    });
    const danglingRes = runGovernanceSync({ root: danglingRepo.root, check: true });
    assert.equal(danglingRes.exitCode, 1, 'dangling superseded_by ID must fail --check with exit 1');
    assert.equal(fs.existsSync(path.join(danglingRepo.root, 'docs', 'engineering', 'governance-index.json')), false);

    const govIdxPath = path.join(base.root, 'docs', 'engineering', 'governance-index.json');
    const driftedGov = rawJson.replace('"schemaVersion": 1', '"schemaVersion": 99');
    fs.writeFileSync(govIdxPath, driftedGov, 'utf8');
    const driftedGovRes = runGovernanceSync({ root: base.root, check: true });
    assert.equal(driftedGovRes.exitCode, 1, 'drifted governance-index.json must fail --check with exit 1');
    assert.equal(fs.readFileSync(govIdxPath, 'utf8'), driftedGov, '--check must leave drifted governance-index.json untouched');

    // Seeded 105-graph five-entity property sweep (REQ-BLD-236): 85 distinct valid/boundary graphs + 20 generated malformed non-write trials
    const fiveEntityTagChoices = ['[example]', '[property]', '[environment]', '[property] [environment]'] as const;
    const expectedEvidenceKeys = ['acceptance', 'execution', 'implementation', 'operationalVerification', 'proof', 'specification', 'testExistence'];

    for (let trial = 0; trial < 85; trial += 1) {
      const sid4 = (0x5000 + trial).toString(16).padStart(4, '0');
      const dPre = `D7141-${String(100 + trial).padStart(3, '0')}`;
      const dAccept = `D${sid4}-001`;
      const dRetire = `D${sid4}-002`;
      const dChainOld = `D${sid4}-003`;
      const dChainNew = `D${sid4}-004`;
      const issueNum = 600 + trial;
      const includeChain = trial % 2 === 0;
      const includeSupersededFeature = trial % 3 === 0;
      const includeRetiredFeature = trial % 4 === 0;
      const includeSupersededRfc = trial % 5 === 0;
      const includeRejectedRfc = trial % 6 === 0;

      const trialDecisions: SyntheticDecisionRow[] = [
        {
          id: dPre,
          decision: `Pre-cutoff baseline ruling ${trial}`,
          date: '2026-12-05',
          by: 'commander',
          source: 'founding prompt',
          rationale: '',
          supersededBy: includeChain ? dChainNew : undefined,
        },
        {
          id: 'D8efc-001',
          decision: 'Cutoff decision requiring 1 to 3 sentence rationale',
          date: '2026-12-10',
          by: 'commander',
          source: 'cutoff prompt',
          rationale: 'Preserves inline rationale on every post-cutoff governance decision.',
        },
        {
          id: dAccept,
          decision: `Accept five-entity topology ${trial} specs`,
          date: '2026-12-15',
          by: 'commander',
          source: 'prompt',
          rationale: 'Establishes accepted specification baseline for seeded five-entity verification.',
        },
        {
          id: dRetire,
          decision: `Track and retire topology ${trial} workflows (#${issueNum})`,
          date: '2026-12-16',
          by: 'commander',
          source: 'prompt',
          rationale: 'Authorizes retirement and tracks operational verification against GitHub issues.',
        },
      ];
      if (includeChain) {
        trialDecisions.push(
          {
            id: dChainOld,
            decision: `Interim rule for topology ${trial}`,
            date: '2026-12-17',
            by: 'commander',
            source: 'prompt',
            rationale: 'Interim decision superseded forward by the consolidated rule.',
            supersededBy: dChainNew,
          },
          {
            id: dChainNew,
            decision: `Consolidated active rule for topology ${trial}`,
            date: '2026-12-18',
            by: 'commander',
            source: 'prompt',
            rationale: 'Consolidates prior interim and pre-cutoff rules into one active entry.',
          },
        );
      }

      const activeRuleDec = includeChain ? dChainNew : dRetire;
      const reqCount = prop.nextInt(3, 6);
      const area = `G${String.fromCharCode(65 + (trial % 26))}${String.fromCharCode(65 + (Math.floor(trial / 26) % 26))}`;
      const genReqs: Array<{
        id: string;
        text: string;
        tag: (typeof fiveEntityTagChoices)[number];
        passing: boolean;
        rfcStatus: 'Accepted' | 'Implemented' | 'Proposed';
        hasNoteIssue: boolean;
        testKinds: Set<'example' | 'property' | 'environment'>;
      }> = [];

      for (let r = 1; r <= reqCount; r += 1) {
        const tag = prop.pick(fiveEntityTagChoices);
        const rfcStatus: 'Accepted' | 'Implemented' | 'Proposed' =
          r === 1 ? 'Accepted' : r === 2 ? 'Implemented' : prop.pick(['Accepted', 'Implemented', 'Proposed'] as const);
        const passing = rfcStatus !== 'Proposed' && prop.nextInt(0, 1) === 1;
        const hasNoteIssue = !passing && rfcStatus !== 'Proposed' ? true : prop.nextInt(0, 1) === 1;
        const reqId = `REQ-${area}-${String(r).padStart(3, '0')}`;
        const kinds = new Set<'example' | 'property' | 'environment'>();
        if (prop.nextInt(0, 1) === 1) kinds.add('example');
        if (prop.nextInt(0, 1) === 1) kinds.add('property');
        if (prop.nextInt(0, 1) === 1) kinds.add('environment');
        genReqs.push({
          id: reqId,
          text: `Five-entity rule ${trial}-${r} (\`${activeRuleDec}\`). ${tag}`,
          tag,
          passing,
          rfcStatus,
          hasNoteIssue,
          testKinds: kinds,
        });
      }

      const supReqId = `REQ-${area}-090`;
      const acceptedReqs = genReqs.filter((q) => q.rfcStatus === 'Accepted');
      const implReqs = genReqs.filter((q) => q.rfcStatus === 'Implemented');
      const propReqs = genReqs.filter((q) => q.rfcStatus === 'Proposed');

      const trialRfcs: SyntheticRfcSpec[] = [
        {
          rfc: '0001',
          slug: 'acc',
          title: `Accepted ${trial}`,
          status: 'Accepted',
          acceptedDate: '2026-12-15',
          acceptedBy: dAccept,
          supersedes: includeSupersededRfc ? ['0004'] : [],
          version: '1.0',
          description: `Seeded accepted RFC for five-entity graph ${trial}.`,
          reqs: [
            ...acceptedReqs.map((q) => ({ id: q.id, text: q.text })),
            ...(includeRetiredFeature ? [{ id: supReqId, text: `Superseded by ${acceptedReqs[0]!.id}.` }] : []),
          ],
        },
        {
          rfc: '0002',
          slug: 'imp',
          title: `Implemented ${trial}`,
          status: 'Implemented',
          acceptedDate: '2026-12-15',
          acceptedBy: dAccept,
          version: '1.0',
          description: `Seeded implemented RFC for five-entity graph ${trial}.`,
          reqs: implReqs.map((q) => ({ id: q.id, text: q.text })),
        },
      ];
      if (propReqs.length > 0) {
        trialRfcs.push({
          rfc: '0003',
          slug: 'pro',
          title: `Proposed ${trial}`,
          status: 'Proposed',
          version: '0.2',
          description: `Seeded proposed RFC for five-entity graph ${trial}.`,
          reqs: propReqs.map((q) => ({ id: q.id, text: q.text })),
        });
      }
      if (includeSupersededRfc) {
        trialRfcs.push({
          rfc: '0004',
          slug: 'sup',
          title: `Superseded ${trial}`,
          status: 'Superseded',
          acceptedDate: '2026-12-12',
          acceptedBy: dAccept,
          supersededBy: ['0001'],
          version: '1.0',
          description: `Seeded superseded RFC for five-entity graph ${trial}.`,
          reqs: [{ id: `REQ-${area}-095`, text: 'Legacy superseded RFC rule. [example]' }],
        });
      }
      if (includeRejectedRfc) {
        trialRfcs.push({
          rfc: '0005',
          slug: 'rej',
          title: `Rejected ${trial}`,
          status: 'Rejected',
          version: '0.1',
          description: `Seeded rejected RFC for five-entity graph ${trial}.`,
          reqs: [{ id: `REQ-${area}-096`, text: 'Rejected RFC draft rule. [example]' }],
        });
      }

      const trialFeatures: Array<Record<string, unknown>> = [];
      for (let idxReq = 0; idxReq < genReqs.length; idxReq += 1) {
        const q = genReqs[idxReq]!;
        if (q.rfcStatus === 'Proposed') continue;
        trialFeatures.push({
          id: `F-G73-${String(trial).padStart(3, '0')}-${idxReq + 1}`,
          title: `Feature for ${q.id}`,
          requirements: [q.id],
          status: q.passing ? 'passing' : 'failing',
          tests: q.passing ? ['tools/gen73/test/gen73.test.ts'] : [],
          note: q.hasNoteIssue ? `Tracked in #${issueNum}.` : 'No tracking issue needed.',
        });
      }
      if (includeSupersededFeature && trialFeatures.length > 0) {
        const targetFeat = trialFeatures[0]!;
        trialFeatures.push({
          id: `F-G73-${String(trial).padStart(3, '0')}-SUP`,
          title: 'Superseded wrapper feature',
          requirements: targetFeat.requirements,
          status: 'superseded',
          supersededBy: [targetFeat.id],
          tests: [],
        });
      }
      if (includeRetiredFeature) {
        trialFeatures.push({
          id: `F-G73-${String(trial).padStart(3, '0')}-RET`,
          title: 'Retired feature',
          requirements: [supReqId],
          status: 'retired',
          retiredReason: `Retired per adopted ${dRetire} after superseding legacy requirement.`,
          tests: [],
        });
      }

      const trialTestLines: string[] = [];
      for (const q of genReqs) {
        if (q.testKinds.has('example')) trialTestLines.push(`test('${q.id} example check', () => {});`);
        if (q.testKinds.has('property')) trialTestLines.push(`test('${q.id} property: generated check', () => {});`);
        if (q.testKinds.has('environment')) trialTestLines.push(`test('${q.id} environment: real env check', () => {});`);
      }

      const compileFiveEntityTrial = (shuffleSeed: number, runCheckAfter: boolean): string =>
        withEphemeralTempDir(`viewsesh-gov073-t${trial}-`, (root) => {
          const sp = createSeededProp(shuffleSeed, undefined);
          writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
          writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
          writeRel(
            root,
            'docs/design-principles.md',
            '# Principles\n\n## Product\n\n- **P1 Clarity.** Deterministic checks.\n\n## Evidence\n\n- **P8 Proof.** Claim only what is tested.\n',
          );
          writeRel(root, 'docs/decisions.md', renderDecisionsMd(trialDecisions));
          writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features: sp.shuffle(trialFeatures) }, null, 2)}\n`);
          for (const r of sp.shuffle(trialRfcs)) {
            writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, renderRfc(r));
          }
          writeRel(
            root,
            'rfcs/README.md',
            renderRfcsReadme(trialRfcs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
          );
          writeRel(root, 'tools/gen73/test/gen73.test.ts', `import test from 'node:test';\n${sp.shuffle(trialTestLines).join('\n')}\n`);

          const res = runGovernanceSync({ root, check: false });
          assert.equal(res.exitCode, 0, `trial ${trial}: expected valid five-entity graph to compile; stderr=${res.stderr}`);
          assert.ok(res.compiled !== null);
          assert.equal(res.compiled.governanceIndexJson.includes(root), false, `trial ${trial}: governance-index.json must not leak root path`);
          assert.equal(res.compiled.governanceIndexJson.includes('\r'), false, `trial ${trial}: governance-index.json must use LF`);
          if (runCheckAfter) {
            const checkRes = runGovernanceSync({ root, check: true });
            assert.equal(checkRes.exitCode, 0, `trial ${trial}: immediate --check must exit 0; stderr=${checkRes.stderr}`);
          }
          return res.compiled.governanceIndexJson;
        });

      const govA = compileFiveEntityTrial(prop.nextInt(1, 0x7fff_ffff), true);
      const parsedGov = JSON.parse(govA) as typeof idx;
      assert.equal(govA, `${JSON.stringify(parsedGov, null, 2)}\n`, `trial ${trial}: canonical JSON format mismatch`);
      assertKeysByteSorted(parsedGov);
      assert.deepEqual(Object.keys(parsedGov), ['decisions', 'features', 'overflows', 'principles', 'requirements', 'rfcs', 'schemaVersion']);
      assert.equal(parsedGov.decisions[dPre]?.rationale, null, `trial ${trial}: pre-cutoff blank rationale must serialize as null`);
      assert.equal(parsedGov.decisions[dPre]?.active, !includeChain, `trial ${trial}: pre-cutoff active flag mismatch`);
      assert.deepEqual(parsedGov.decisions[dRetire]?.linked_issues, [`#${issueNum}`], `trial ${trial}: linked_issues mismatch`);
      if (includeChain) {
        assert.equal(parsedGov.decisions[dChainOld]?.active, false);
        assert.equal(parsedGov.decisions[dChainNew]?.active, true);
        assert.deepEqual(parsedGov.decisions[dChainNew]?.supersedes_back, [dPre, dChainOld].sort());
      }

      for (const q of genReqs) {
        const rec = parsedGov.requirements[q.id];
        assert.ok(rec !== undefined, `trial ${trial}: missing requirement ${q.id}`);
        assert.deepEqual(Object.keys(rec.evidence).sort(), expectedEvidenceKeys, `trial ${trial}: ${q.id} missing evidence stage keys`);
        const expectedTags = q.tag === '[property] [environment]' ? ['environment', 'property'] : [q.tag.slice(1, -1)];
        const expectedSatisfied =
          q.passing && expectedTags.every((tName) => (tName === 'example' ? q.testKinds.size > 0 : q.testKinds.has(tName as 'property' | 'environment')));
        assert.deepEqual(rec.evidence.proof, { tagsRequired: expectedTags, tagsSatisfied: expectedSatisfied }, `trial ${trial}: ${q.id} proof oracle mismatch`);
        const expectedOpStatus = q.rfcStatus !== 'Proposed' && q.hasNoteIssue ? 'tracked' : 'untracked';
        assert.equal(rec.evidence.operationalVerification.status, expectedOpStatus, `trial ${trial}: ${q.id} operationalVerification mismatch`);
      }
      if (includeRetiredFeature) {
        assert.equal(parsedGov.requirements[supReqId]?.evidence.operationalVerification.status, 'not-applicable');
      }
      if (includeSupersededRfc) {
        assert.equal(parsedGov.requirements[`REQ-${area}-095`]?.evidence.operationalVerification.status, 'not-applicable');
      }
      if (includeRejectedRfc) {
        assert.equal(parsedGov.requirements[`REQ-${area}-096`]?.evidence.operationalVerification.status, 'not-applicable');
      }

      if (trial % 5 === 0) {
        const govB = compileFiveEntityTrial(prop.nextInt(1, 0x7fff_ffff), false);
        assert.equal(govA, govB, `trial ${trial}: independent shuffle must yield byte-identical governance-index.json`);
      }
    }

    // 20 generated malformed / schema-violation non-write five-entity trials (write mode check: false must exit 1 and leave disk untouched)
    const hostileCp73 = ['\u202e', '\u200b', '\x1b', '\ufeff'] as const;
    for (let badIdx = 0; badIdx < 20; badIdx += 1) {
      const defectKind = badIdx % 10;
      const sid4 = (0x6000 + badIdx).toString(16).padStart(4, '0');
      const dAcc = `D${sid4}-001`;
      const dRule = `D${sid4}-002`;
      const preSeedSentinels = defectKind === 9;

      withEphemeralTempDir(`viewsesh-gov073-bad${badIdx}-`, (root) => {
        let decisions: SyntheticDecisionRow[] = [
          {
            id: 'D8efc-001',
            decision: 'Cutoff decision for rationale validation',
            date: '2026-12-10',
            by: 'commander',
            source: 'prompt',
            rationale: 'Establishes the rationale cutoff for generated malformed five-entity checks.',
          },
          {
            id: dAcc,
            decision: 'Accept baseline specification',
            date: '2026-12-15',
            by: 'commander',
            source: 'prompt',
            rationale: 'Accepts baseline specification cleanly for negative control.',
          },
          {
            id: dRule,
            decision: 'Enforce governance invariants',
            date: '2026-12-16',
            by: 'commander',
            source: 'prompt',
            rationale: 'Governs active requirement rows cleanly for negative control.',
          },
        ];
        const reqA = `REQ-NB${String.fromCharCode(65 + (badIdx % 26))}-001`;
        const reqB = `REQ-NB${String.fromCharCode(65 + (badIdx % 26))}-002`;
        const rfcs: SyntheticRfcSpec[] = [
          {
            rfc: '0001',
            slug: 'alpha',
            title: 'Alpha spec',
            status: 'Accepted',
            acceptedDate: '2026-12-15',
            acceptedBy: dAcc,
            description: 'Baseline accepted RFC for generated five-entity negative control.',
            reqs: [
              { id: reqA, text: `First obligation (\`${dRule}\`). [example]` },
              { id: reqB, text: `Second obligation (\`${dRule}\`). [example]` },
            ],
          },
        ];
        let features: Array<Record<string, unknown>> = [
          {
            id: `F-NB-${badIdx}-1`,
            title: 'Baseline feature',
            requirements: [reqA, reqB],
            status: 'failing',
            tests: [],
            note: `Tracked in #${800 + badIdx}.`,
          },
        ];

        if (defectKind === 0) {
          // 2- or 3-node decision superseded_by cycle
          const dC1 = `D${sid4}-010`;
          const dC2 = `D${sid4}-011`;
          const dC3 = `D${sid4}-012`;
          if (badIdx < 10) {
            decisions.push(
              {
                id: dC1,
                decision: 'Cycle node A',
                date: '2026-12-20',
                by: 'commander',
                source: 'prompt',
                rationale: 'Cycle node A rationale with enough length.',
                supersededBy: dC2,
              },
              {
                id: dC2,
                decision: 'Cycle node B',
                date: '2026-12-20',
                by: 'commander',
                source: 'prompt',
                rationale: 'Cycle node B rationale with enough length.',
                supersededBy: dC1,
              },
            );
          } else {
            decisions.push(
              {
                id: dC1,
                decision: 'Cycle node A',
                date: '2026-12-20',
                by: 'commander',
                source: 'prompt',
                rationale: 'Cycle node A rationale with enough length.',
                supersededBy: dC2,
              },
              {
                id: dC2,
                decision: 'Cycle node B',
                date: '2026-12-20',
                by: 'commander',
                source: 'prompt',
                rationale: 'Cycle node B rationale with enough length.',
                supersededBy: dC3,
              },
              {
                id: dC3,
                decision: 'Cycle node C',
                date: '2026-12-20',
                by: 'commander',
                source: 'prompt',
                rationale: 'Cycle node C rationale with enough length.',
                supersededBy: dC1,
              },
            );
          }
        } else if (defectKind === 1) {
          // Dangling superseded_by decision target
          decisions.push({
            id: `D${sid4}-010`,
            decision: 'Dangling target ruling',
            date: '2026-12-20',
            by: 'commander',
            source: 'prompt',
            rationale: 'Points to nonexistent decision ID cleanly for negative control.',
            supersededBy: 'D9999-999',
          });
        } else if (defectKind === 2) {
          // Decision temporal-order violation (old.date > new.date or same-day reverse)
          const sameDay = badIdx >= 10;
          decisions.push(
            {
              id: `D${sid4}-010`,
              decision: 'Earlier target',
              date: sameDay ? '2026-12-20' : '2026-12-19',
              by: 'commander',
              source: 'prompt',
              rationale: 'Earlier decision row with valid rationale.',
            },
            {
              id: `D${sid4}-011`,
              decision: 'Later row pointing backward',
              date: sameDay ? '2026-12-20' : '2026-12-22',
              by: 'commander',
              source: 'prompt',
              rationale: 'Backward temporal supersession edge must fail validation.',
              supersededBy: `D${sid4}-010`,
            },
          );
        } else if (defectKind === 3) {
          // Post-D8efc-001 placeholder or short rationale
          decisions.push({
            id: `D${sid4}-010`,
            decision: 'Invalid post-cutoff rationale row',
            date: '2026-12-20',
            by: 'commander',
            source: 'prompt',
            rationale: badIdx < 10 ? prop.pick(['TBD', 'N/A', 'none', 'WIP']) : 'Too short.',
          });
        } else if (defectKind === 4) {
          // Feature supersededBy self-loop or 2-node cycle
          if (badIdx < 10) {
            features.push({
              id: `F-CYC-${badIdx}`,
              title: 'Self loop',
              requirements: [reqA],
              status: 'superseded',
              supersededBy: [`F-CYC-${badIdx}`],
              tests: [],
            });
          } else {
            features.push(
              { id: `F-CYC-${badIdx}-A`, title: 'Cycle A', requirements: [reqA], status: 'superseded', supersededBy: [`F-CYC-${badIdx}-B`], tests: [] },
              { id: `F-CYC-${badIdx}-B`, title: 'Cycle B', requirements: [reqA], status: 'superseded', supersededBy: [`F-CYC-${badIdx}-A`], tests: [] },
            );
          }
        } else if (defectKind === 5) {
          // Retired feature listing active requirement or citing nonexistent decision
          features.push({
            id: `F-RET-BAD-${badIdx}`,
            title: 'Invalid retired feature',
            requirements: [reqA],
            status: 'retired',
            retiredReason: badIdx < 10 ? `Retired per ${dRule} while active req remains.` : 'Retired per nonexistent D9999-999 ruling.',
            tests: [],
          });
        } else if (defectKind === 6) {
          // Failing Accepted feature missing #<n> tracking issue in note
          features = [
            {
              id: `F-NO-ISSUE-${badIdx}`,
              title: 'Missing issue note',
              requirements: [reqA, reqB],
              status: 'failing',
              tests: [],
              note: 'Pending work without a tracking issue reference.',
            },
          ];
        } else if (defectKind === 7) {
          // Superseded feature with unreplaced active requirement
          features = [
            {
              id: `F-ACT-${badIdx}`,
              title: 'Partial replacement',
              requirements: [reqA],
              status: 'failing',
              tests: [],
              note: `Tracked in #${800 + badIdx}.`,
            },
            {
              id: `F-SUP-GAP-${badIdx}`,
              title: 'Superseded with gap',
              requirements: [reqA, reqB],
              status: 'superseded',
              supersededBy: [`F-ACT-${badIdx}`],
              tests: [],
            },
          ];
        } else if (defectKind === 8) {
          // REQ-HRN-108 disallowed code point in decision cell
          const cp = prop.pick(hostileCp73);
          decisions.push({
            id: `D${sid4}-010`,
            decision: `Hostile ${cp} decision text`,
            date: '2026-12-20',
            by: 'commander',
            source: 'prompt',
            rationale: 'Contains a disallowed code point that must fail closed without writing.',
          });
        } else {
          // Duplicate decision ID or duplicate feature ID with pre-seeded sentinels
          if (badIdx < 10) {
            decisions = [...decisions, { ...decisions[2]!, decision: 'Duplicate decision row' }];
          } else {
            features = [...features, { ...features[0]! }];
          }
        }

        writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
        writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
        writeRel(root, 'docs/design-principles.md', '# Principles\n\n## Product\n\n- **P1 Clarity.** Deterministic checks.\n');
        writeRel(root, 'docs/decisions.md', renderDecisionsMd(decisions));
        writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features }, null, 2)}\n`);
        for (const r of rfcs) writeRel(root, `rfcs/${r.rfc}-${r.slug}.md`, renderRfc(r));
        writeRel(
          root,
          'rfcs/README.md',
          renderRfcsReadme(rfcs.map((r) => ({ rfc: r.rfc, fileName: `${r.rfc}-${r.slug}.md`, title: r.title, status: r.status }))),
        );

        const sentinelGov = `{"sentinel":"keep-governance-index-${badIdx}"}\n`;
        const sentinelAct = `# sentinel active-decisions ${badIdx}\n`;
        if (preSeedSentinels) {
          writeRel(root, 'docs/engineering/governance-index.json', sentinelGov);
          writeRel(root, 'docs/engineering/active-decisions.md', sentinelAct);
        }

        const res = runGovernanceSync({ root, check: false });
        assert.equal(res.exitCode, 1, `bad five-entity trial ${badIdx} (kind ${defectKind}): expected exit 1; stdout=${res.stdout} stderr=${res.stderr}`);
        assert.equal(res.compiled, null, `bad five-entity trial ${badIdx}: compiled must be null on validation failure`);
        assert.ok(res.envelope.diagnostics.length > 0, `bad five-entity trial ${badIdx}: expected non-empty diagnostics`);
        assertSanitizedFailureStderr(`REQ-GOV-078 bad trial ${badIdx} (kind ${defectKind})`, res.stderr, root);

        if (preSeedSentinels) {
          assert.equal(
            fs.readFileSync(path.join(root, 'docs', 'engineering', 'governance-index.json'), 'utf8'),
            sentinelGov,
            `bad five-entity trial ${badIdx}: pre-seeded governance-index.json must stay unchanged`,
          );
          assert.equal(
            fs.readFileSync(path.join(root, 'docs', 'engineering', 'active-decisions.md'), 'utf8'),
            sentinelAct,
            `bad five-entity trial ${badIdx}: pre-seeded active-decisions.md must stay unchanged`,
          );
        } else {
          for (const outRel of OUTPUT_FILES) {
            assert.equal(
              fs.existsSync(path.join(root, ...outRel.split('/'))),
              false,
              `bad five-entity trial ${badIdx} (kind ${defectKind}): failed sync must not write ${outRel}`,
            );
          }
        }
      });
    }
  });
});

test('REQ-GOV-074 compiles active-decisions.md omitting Source quotes and superseded rows, emits 204,800-byte advisory notice, and rejects REQ-HRN-108 code points', (t) => {
  const SOURCE_SENTINEL = 'VERBATIM_SOURCE_QUOTE_DO_NOT_EMIT_73BF';
  const fixture = seedMinimalRepo(t, 'viewsesh-gov074-', {
    decisions: [
      {
        id: 'D1000-001',
        decision: 'Legacy superseded rule',
        date: '2026-12-10',
        by: 'commander',
        source: `prompt: "${SOURCE_SENTINEL}_OLD"`,
        rationale: 'Replaced by the newer active decision below.',
        supersededBy: 'D1000-002',
      },
      {
        id: 'D1000-002',
        decision: 'Accept RFC-0001 and keep pipe \\| syntax safe',
        date: '2026-12-20',
        by: 'commander',
        source: `prompt: "${SOURCE_SENTINEL}_ACTIVE"`,
        rationale: 'Pipes \\| inside rationale stay properly escaped in Markdown tables.',
      },
    ],
    rfcs: [
      {
        rfc: '0001',
        slug: 'alpha',
        title: 'Alpha spec',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-002',
        description: 'Alpha specification linked to active decision D1000-002.',
        reqs: [{ id: 'REQ-ALP-001', text: 'Shall honor active rule (`D1000-002`). [example]' }],
      },
    ],
  });

  const res = runGovernanceSync({ root: fixture.root, check: false });
  assert.equal(res.exitCode, 0, `expected exit 0, stderr=${res.stderr}`);
  assert.ok(res.compiled !== null);

  const md = res.compiled.activeDecisionsMd;
  assert.equal(md.includes('\r'), false, 'active-decisions.md must use LF');
  assert.ok(md.endsWith('\n'), 'active-decisions.md must end with trailing newline');
  assert.match(md, /Active decisions:\s*1\b/);
  assert.match(md, /Superseded decisions:\s*1\b/);
  assert.ok(md.includes('[docs/decisions.md](../decisions.md)'), 'must include canonical pointer to ../decisions.md');
  assert.ok(md.includes('| ID | Date | By | Decision | Rationale |'), 'must use exact 5-column table header');
  assert.equal(md.includes(SOURCE_SENTINEL), false, 'must omit verbatim Source quotes completely');
  assert.equal(md.includes('Legacy superseded rule'), false, 'must omit superseded decision rows');
  assert.equal(md.includes('| D1000-001 |'), false, 'must omit superseded decision ID row');
  assert.ok(md.includes('keep pipe \\| syntax safe'), 'must escape pipe characters in Decision cell');
  assert.ok(md.includes('Pipes \\| inside rationale'), 'must escape pipe characters in Rationale cell');
  assert.equal(res.envelope.warnings.length, 0, 'small active-decisions.md must emit zero growth warnings');

  // Advisory growth notice when active-decisions.md exceeds 204,800 bytes (exit 0, owned by session commander)
  const bigDecisions: SyntheticDecisionRow[] = [
    {
      id: 'D1000-001',
      decision: 'Accept RFC-0001 baseline',
      date: '2026-12-20',
      by: 'commander',
      source: 'commander prompt: "accept"',
      rationale: 'Baseline acceptance row for the growth-threshold test fixture.',
    },
  ];
  for (let i = 2; i <= 360; i += 1) {
    bigDecisions.push({
      id: `D1000-${String(i).padStart(3, '0')}`,
      decision: `Active governance decision number ${i} ${'policy '.repeat(45).trim()}`,
      date: '2026-12-21',
      by: 'commander',
      source: `prompt ${i}`,
      rationale: `Single sentence rationale ${i} ${'explanation '.repeat(25).trim()}.`,
    });
  }
  const bigFixture = seedMinimalRepo(t, 'viewsesh-gov074-growth-', {
    decisions: bigDecisions,
    rfcs: [
      {
        rfc: '0001',
        slug: 'alpha',
        title: 'Alpha spec',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        description: 'Alpha spec verifying 204,800-byte active-decisions advisory notice.',
        reqs: [{ id: 'REQ-ALP-001', text: 'Shall pass (`D1000-002`). [example]' }],
      },
    ],
  });
  const bigRes = runGovernanceSync({ root: bigFixture.root, check: false });
  assert.equal(bigRes.exitCode, 0, `exceeding 204,800 bytes is advisory (exit 0), stderr=${bigRes.stderr}`);
  assert.ok(bigRes.compiled !== null);
  assert.ok(
    Buffer.byteLength(bigRes.compiled.activeDecisionsMd, 'utf8') > ACTIVE_DECISIONS_WARN_BYTES,
    'fixture must exceed ACTIVE_DECISIONS_WARN_BYTES (204,800 bytes)',
  );
  const growthWarn = bigRes.envelope.warnings.find((w) => w.file === 'docs/engineering/active-decisions.md');
  assert.ok(growthWarn !== undefined, 'must emit advisory warning for docs/engineering/active-decisions.md');
  assert.match(growthWarn.message, /session commander/i, 'growth notice must name session commander as owner');

  // Negative controls: REQ-HRN-108 disallowed code points (bidi U+202E, zero-width U+200B, C1 U+009B) exit 1 without writing
  for (const [label, char] of [
    ['bidi-U+202E', '\u202E'],
    ['zwsp-U+200B', '\u200B'],
    ['c1-U+009B', '\u009B'],
  ] as const) {
    const badFixture = seedMinimalRepo(t, `viewsesh-gov074-${label}-`, {
      decisions: [
        {
          id: 'D1000-001',
          decision: `Accept RFC-0001 with hidden ${char} byte`,
          date: '2026-12-20',
          by: 'commander',
          source: 'prompt',
          rationale: 'Contains disallowed REQ-HRN-108 character that must be rejected.',
        },
        {
          id: 'D1000-002',
          decision: 'Clean decision',
          date: '2026-12-21',
          by: 'commander',
          source: 'prompt',
          rationale: 'Clean second decision with valid length and punctuation.',
        },
      ],
    });
    const priorSentinel = 'PRIOR_COMMITTED_ACTIVE_DECISIONS\n';
    const activePath = path.join(badFixture.root, 'docs', 'engineering', 'active-decisions.md');
    writeRel(badFixture.root, 'docs/engineering/active-decisions.md', priorSentinel);

    const badRes = runGovernanceSync({ root: badFixture.root, check: false });
    assert.equal(badRes.exitCode, 1, `${label} in docs/decisions.md must exit 1`);
    assert.equal(fs.readFileSync(activePath, 'utf8'), priorSentinel, `${label} failure must leave prior committed active-decisions.md byte-identical`);
  }

  // Negative control: drifted active-decisions.md fails --check without writing
  const actPath = path.join(fixture.root, 'docs', 'engineering', 'active-decisions.md');
  const driftedAct = `${md}\n<!-- drifted -->\n`;
  fs.writeFileSync(actPath, driftedAct, 'utf8');
  const driftRes = runGovernanceSync({ root: fixture.root, check: true });
  assert.equal(driftRes.exitCode, 1, 'drifted active-decisions.md must exit 1 under --check');
  assert.equal(fs.readFileSync(actPath, 'utf8'), driftedAct);
});

test('REQ-GOV-075 environment: CLI subprocesses verify --help, P11-sanitized usage exit 2, write/--check/--json envelope, UTF-8 byte lengths, untouched --check, and .gitattributes validation', (t) => {
  const fixture = seedMinimalRepo(t, 'viewsesh-gov075-cli-');

  // 1. --help exits 0 with usage text
  const help = runCliProc(fixture.root, ['--help']);
  assert.equal(help.status, 0, `--help must exit 0, stderr=${help.stderr}`);
  assert.equal(help.stderr, '');
  assert.match(help.stdout, /--check/);
  assert.match(help.stdout, /--root/);
  assert.match(help.stdout, /--json/);

  // 2. Usage errors exit 2 with empty stdout and P11-sanitized stderr (zero raw untrusted CLI payload echo)
  const BAD_FLAG_CANARY = '--SYNTHETIC_UNTRUSTED_FLAG_73BF';
  const badFlag = runCliProc(fixture.root, ['--root', fixture.root, BAD_FLAG_CANARY]);
  assert.equal(badFlag.status, 2, `unknown flag must exit 2, got ${badFlag.status} stderr=${badFlag.stderr}`);
  assert.equal(badFlag.stdout, '');
  assert.ok(badFlag.stderr.trim().length > 0);
  assert.equal(badFlag.stderr.includes('SYNTHETIC_UNTRUSTED_FLAG_73BF'), false, 'stderr must not echo raw untrusted flag');
  assert.equal(badFlag.stderr.includes(fixture.root), false, 'stderr must not leak absolute repo path');

  const missingRootArg = runCliProc(fixture.root, ['--root']);
  assert.equal(missingRootArg.status, 2, 'missing --root value must exit 2');
  assert.equal(missingRootArg.stdout, '');
  assert.ok(missingRootArg.stderr.trim().length > 0);

  const POS_CANARY = 'SYNTHETIC_UNTRUSTED_POSITIONAL_73BF';
  const badPos = runCliProc(fixture.root, ['--root', fixture.root, POS_CANARY]);
  assert.equal(badPos.status, 2, 'unexpected positional arg must exit 2');
  assert.equal(badPos.stdout, '');
  assert.equal(badPos.stderr.includes(POS_CANARY), false, 'stderr must not echo raw positional argument');

  // 3. --check before outputs exist: exits 1, leaves disk completely untouched (does not create docs/engineering/)
  const checkMissing = runCliProc(fixture.root, ['--root', fixture.root, '--check', '--json']);
  assert.equal(checkMissing.status, 1, `--check on missing outputs must exit 1, stderr=${checkMissing.stderr}`);
  const missingEnv = JSON.parse(checkMissing.stdout) as GovernanceSyncJsonEnvelope;
  assert.equal(missingEnv.schemaVersion, 1);
  assert.equal(missingEnv.command, 'governance:sync');
  assert.equal(missingEnv.mode, 'check');
  assert.equal(missingEnv.ok, false);
  assert.equal(missingEnv.exitCode, 1);
  assert.deepEqual(
    missingEnv.outputs.map((o) => ({ file: o.file, status: o.status })),
    OUTPUT_FILES.map((file) => ({ file, status: 'missing' })),
  );
  assert.equal(fs.existsSync(path.join(fixture.root, 'docs', 'engineering')), false, '--check must not create missing docs/engineering/ directory');

  // 4. Write run with --json: exits 0, writes all 4 files with exact UTF-8 Buffer.byteLength (verified on multi-byte em-dash)
  const writeRun = runCliProc(fixture.root, ['--root', fixture.root, '--json']);
  assert.equal(writeRun.status, 0, `write run must exit 0, stderr=${writeRun.stderr}`);
  assert.equal(writeRun.stderr, '');
  const writeEnv = JSON.parse(writeRun.stdout) as GovernanceSyncJsonEnvelope;
  assertKeysByteSorted(writeEnv);
  assert.equal(writeEnv.schemaVersion, 1);
  assert.equal(writeEnv.command, 'governance:sync');
  assert.equal(writeEnv.mode, 'write');
  assert.equal(writeEnv.ok, true);
  assert.equal(writeEnv.exitCode, 0);
  assert.deepEqual(writeEnv.diagnostics, []);
  assert.deepEqual(writeEnv.warnings, []);
  assert.deepEqual(
    writeEnv.outputs.map((o) => o.file),
    [...OUTPUT_FILES],
  );
  for (const outRec of writeEnv.outputs) {
    assert.equal(outRec.status, 'written', `${outRec.file} must report status written on initial run`);
    const diskText = fs.readFileSync(path.join(fixture.root, ...outRec.file.split('/')), 'utf8');
    assert.equal(outRec.bytes, Buffer.byteLength(diskText, 'utf8'), `${outRec.file} bytes must equal UTF-8 Buffer.byteLength`);
  }
  const summaryRec = writeEnv.outputs.find((o) => o.file === 'docs/engineering/rfc-summary.md')!;
  const summaryText = fs.readFileSync(path.join(fixture.root, 'docs', 'engineering', 'rfc-summary.md'), 'utf8');
  assert.ok(summaryText.includes('—'), 'rfc-summary.md must include multi-byte UTF-8 em-dash');
  assert.ok(summaryRec.bytes > summaryText.length, 'UTF-8 byte length must strictly exceed UTF-16 length when em-dash is present');

  // 5. Subsequent --check --json exits 0 with all outputs unchanged
  const checkClean = runCliProc(fixture.root, ['--root', fixture.root, '--check', '--json']);
  assert.equal(checkClean.status, 0, `--check on synced outputs must exit 0, stderr=${checkClean.stderr}`);
  const cleanEnv = JSON.parse(checkClean.stdout) as GovernanceSyncJsonEnvelope;
  assert.equal(cleanEnv.mode, 'check');
  assert.equal(cleanEnv.ok, true);
  assert.deepEqual(
    cleanEnv.outputs.map((o) => o.status),
    ['unchanged', 'unchanged', 'unchanged', 'unchanged'],
  );

  // 6. --check on drifted output exits 1 and leaves file untouched with zero temp files
  const summaryAbs = path.join(fixture.root, 'docs', 'engineering', 'rfc-summary.md');
  const driftedContent = `${summaryText}<!-- drifted -->\n`;
  fs.writeFileSync(summaryAbs, driftedContent, 'utf8');
  const checkDrifted = runCliProc(fixture.root, ['--root', fixture.root, '--check', '--json']);
  assert.equal(checkDrifted.status, 1, '--check on drifted output must exit 1');
  const driftedEnv = JSON.parse(checkDrifted.stdout) as GovernanceSyncJsonEnvelope;
  assert.equal(driftedEnv.outputs.find((o) => o.file === 'docs/engineering/rfc-summary.md')?.status, 'drifted');
  assert.equal(fs.readFileSync(summaryAbs, 'utf8'), driftedContent, '--check must not overwrite drifted file');
  assert.equal(fs.readdirSync(path.join(fixture.root, 'docs', 'engineering')).length, 4, '--check must leave zero temp files');

  // Restore clean files before testing .gitattributes missing-marker validation
  fs.writeFileSync(summaryAbs, summaryText, 'utf8');

  // 7. Missing .gitattributes linguist-generated=true for any of the 5 paths exits 1 leaving prior committed files byte-identical
  const requiredAttrPaths = [...OUTPUT_FILES, 'docs/traceability.md'] as const;
  const beforeBuffers = new Map<string, Buffer>(OUTPUT_FILES.map((rel) => [rel, fs.readFileSync(path.join(fixture.root, ...rel.split('/')))]));
  for (const omitPath of requiredAttrPaths) {
    const partialAttrs = requiredAttrPaths
      .filter((p) => p !== omitPath)
      .map((p) => `${p} linguist-generated=true`)
      .join('\n');
    writeRel(fixture.root, '.gitattributes', `${partialAttrs}\n`);

    const attrFail = runCliProc(fixture.root, ['--root', fixture.root, '--json']);
    assert.equal(attrFail.status, 1, `missing .gitattributes marker for ${omitPath} must exit 1`);
    const attrEnv = JSON.parse(attrFail.stdout) as GovernanceSyncJsonEnvelope;
    assert.equal(attrEnv.ok, false);
    assert.ok(
      attrEnv.diagnostics.some((d) => `${d.file} ${d.message} ${d.fix}`.includes(omitPath)),
      `diagnostic must name missing .gitattributes path ${omitPath}`,
    );
    for (const rel of OUTPUT_FILES) {
      const current = fs.readFileSync(path.join(fixture.root, ...rel.split('/')));
      assert.ok(current.equals(beforeBuffers.get(rel)!), `prior committed ${rel} must stay byte-identical when .gitattributes fails`);
    }
  }
});

test('REQ-GOV-075 environment: CLI subprocesses reject symlinked canonical inputs, intermediate symlink directories, and symlink/non-regular output destinations with exit 3 and P11-sanitized stderr', (t) => {
  const outside = tempDir(t, 'viewsesh-gov075-outside-');
  const outsideFile = writeRel(outside, 'secret.txt', 'OUTSIDE_SENTINEL_UNTOUCHED\n');
  const outsideDir = path.join(outside, 'outside-dir');
  fs.mkdirSync(outsideDir, { recursive: true });
  writeRel(outsideDir, '0001-alpha.md', renderRfc({ rfc: '0001', slug: 'alpha', title: 'Outside', status: 'Proposed', description: 'Outside directory RFC.' }));

  const assertExit3Sanitized = (label: string, repoRoot: string, args: string[]): void => {
    const res = runCliProc(repoRoot, args);
    assert.equal(res.status, 3, `${label} must exit 3, got ${res.status} stdout=${res.stdout} stderr=${res.stderr}`);
    assert.ok(res.stderr.trim().length > 0, `${label} must emit non-empty P11-sanitized stderr`);
    assert.match(res.stderr, /symlink|regular|containment|directory/i, `${label} stderr must explain containment/file-type failure`);
    assert.equal(res.stderr.includes(repoRoot), false, `${label} stderr must not leak absolute repo root path`);
    assert.equal(res.stderr.includes(outside), false, `${label} stderr must not leak absolute outside path`);
  };

  // 1-7: Leaf symlink on every canonical input class
  const leafInputTargets: Array<[string, string]> = [
    ['symlink RFC file', 'rfcs/0002-sym.md'],
    ['symlink docs/decisions.md', 'docs/decisions.md'],
    ['symlink docs/features.json', 'docs/features.json'],
    ['symlink docs/design-principles.md', 'docs/design-principles.md'],
    ['symlink rfcs/README.md', 'rfcs/README.md'],
    ['symlink .gitattributes', '.gitattributes'],
    ['symlink companion supplement', 'docs/engineering/rfcs/0001-alpha-examples.md'],
  ];

  for (const [label, relPath] of leafInputTargets) {
    const f = seedMinimalRepo(t, 'viewsesh-gov075-in-');
    const absTarget = path.join(f.root, ...relPath.split('/'));
    if (fs.existsSync(absTarget)) fs.unlinkSync(absTarget);
    createCrossOsLink(outsideFile, outsideDir, absTarget);
    assertExit3Sanitized(label, f.root, ['--root', f.root, '--check']);
  }

  // 8: Intermediate symlink directory on canonical input (`rfcs/`)
  const symRfcsRepo = seedMinimalRepo(t, 'viewsesh-gov075-symdir-rfcs-');
  fs.rmSync(path.join(symRfcsRepo.root, 'rfcs'), { recursive: true, force: true });
  createDirLink(outsideDir, path.join(symRfcsRepo.root, 'rfcs'));
  assertExit3Sanitized('intermediate symlink rfcs/', symRfcsRepo.root, ['--root', symRfcsRepo.root, '--check']);

  // 9: Intermediate symlink directory on output directory (`docs/engineering/`)
  const symEngRepo = seedMinimalRepo(t, 'viewsesh-gov075-symdir-eng-');
  createDirLink(outsideDir, path.join(symEngRepo.root, 'docs', 'engineering'));
  assertExit3Sanitized('intermediate symlink docs/engineering/', symEngRepo.root, ['--root', symEngRepo.root]);

  // 10: Leaf symlink at output destination (must exit 3 and leave outside target completely untouched)
  const symOutRepo = seedMinimalRepo(t, 'viewsesh-gov075-symout-');
  const outsideDest = writeRel(outside, 'dest-sentinel.md', 'DEST_TARGET_MUST_STAY_UNTOUCHED\n');
  createCrossOsLink(outsideDest, outsideDir, path.join(symOutRepo.root, 'docs', 'engineering', 'rfc-summary.md'));
  assertExit3Sanitized('leaf symlink output destination', symOutRepo.root, ['--root', symOutRepo.root]);
  assert.equal(fs.readFileSync(outsideDest, 'utf8'), 'DEST_TARGET_MUST_STAY_UNTOUCHED\n', 'symlink output target must never be overwritten');

  // 11: Non-regular file (directory) at output destination
  const dirOutRepo = seedMinimalRepo(t, 'viewsesh-gov075-dirout-');
  fs.mkdirSync(path.join(dirOutRepo.root, 'docs', 'engineering', 'rfc-index.json'), { recursive: true });
  assertExit3Sanitized('non-regular directory at output path', dirOutRepo.root, ['--root', dirOutRepo.root]);
});

test('REQ-GOV-075 enforces exclusive wx staging before renames, bounded Windows EPERM/EBUSY retry, finally temp cleanup, and mid-rename rollback with P11-sanitized recovery', (t) => {
  // 1. All 4 uniquely named same-directory temp files are staged via writeExclusive BEFORE the first rename begins
  const stageFixture = seedMinimalRepo(t, 'viewsesh-gov075-stage-');
  const events: Array<{ op: 'writeExclusive' | 'rename' | 'unlink'; filePath: string; target?: string }> = [];
  const stageOps: GovernanceSyncFsOps = {
    writeExclusive: (filePath, content) => {
      events.push({ op: 'writeExclusive', filePath });
      fs.writeFileSync(filePath, content, { encoding: 'utf8', flag: 'wx' });
    },
    rename: (oldPath, newPath) => {
      events.push({ op: 'rename', filePath: oldPath, target: newPath });
      fs.renameSync(oldPath, newPath);
    },
    unlink: (filePath) => {
      events.push({ op: 'unlink', filePath });
      fs.unlinkSync(filePath);
    },
  };

  const stageRes = runGovernanceSync({ root: stageFixture.root, check: false, fsOps: stageOps });
  assert.equal(stageRes.exitCode, 0, `staging run must exit 0, stderr=${stageRes.stderr}`);
  const writes = events.filter((e) => e.op === 'writeExclusive');
  const renames = events.filter((e) => e.op === 'rename');
  assert.equal(writes.length, 4, 'must stage all 4 outputs via writeExclusive');
  assert.equal(renames.length, 4, 'must rename all 4 staged temp files');
  assert.equal(new Set(writes.map((w) => w.filePath)).size, 4, 'all 4 temp paths must be uniquely named');
  const engDir = path.join(stageFixture.root, 'docs', 'engineering');
  const engReal = fs.realpathSync(engDir);
  for (const w of writes) {
    assert.equal(fs.realpathSync(path.dirname(w.filePath)), engReal, 'temp file must be staged in same directory as target');
  }
  const lastWriteIdx = events.findLastIndex((e) => e.op === 'writeExclusive');
  const firstRenameIdx = events.findIndex((e) => e.op === 'rename');
  assert.ok(lastWriteIdx < firstRenameIdx, 'all 4 exclusive temp writes must complete before the first rename begins');
  assert.equal(fs.readdirSync(engDir).length, 4, 'zero temp files may remain after clean write');

  // 2. Bounded Windows EPERM/EBUSY retry on rename (fails twice with EBUSY then EPERM, succeeds on 3rd attempt with 25/50ms sleepSync backoff)
  const retryFixture = seedMinimalRepo(t, 'viewsesh-gov075-retry-');
  const sleeps: number[] = [];
  let firstFileAttempts = 0;
  let trackedTarget: string | null = null;
  const retryOps: GovernanceSyncFsOps = {
    rename: (oldPath, newPath) => {
      if (trackedTarget === null) trackedTarget = newPath;
      if (newPath === trackedTarget) {
        firstFileAttempts += 1;
        if (firstFileAttempts === 1) throw Object.assign(new Error('EBUSY simulated'), { code: 'EBUSY' });
        if (firstFileAttempts === 2) throw Object.assign(new Error('EPERM simulated'), { code: 'EPERM' });
      }
      fs.renameSync(oldPath, newPath);
    },
    sleepSync: (ms) => {
      sleeps.push(ms);
    },
  };
  const retryRes = runGovernanceSync({ root: retryFixture.root, check: false, fsOps: retryOps });
  assert.equal(retryRes.exitCode, 0, `bounded EBUSY/EPERM retry must succeed on 3rd attempt, stderr=${retryRes.stderr}`);
  assert.equal(firstFileAttempts, 3, 'first target must have been attempted 3 times');
  assert.deepEqual(sleeps, [25, 50], 'backoff delays for 2 retries must be 25ms then 50ms');

  // 3. Staging failure on 2nd temp file: unlinks 1st temp in finally (0 leaks), leaves prior committed files untouched, exits 3
  const stageFailFixture = seedMinimalRepo(t, 'viewsesh-gov075-stagefail-');
  const priorRes = runGovernanceSync({ root: stageFailFixture.root, check: false });
  assert.equal(priorRes.exitCode, 0);
  const priorBuffers = new Map<string, Buffer>(OUTPUT_FILES.map((rel) => [rel, fs.readFileSync(path.join(stageFailFixture.root, ...rel.split('/')))]));
  // Modify both docs/decisions.md and rfcs/0001-alpha.md so all 4 outputs differ from prior run
  writeRel(
    stageFailFixture.root,
    'docs/decisions.md',
    renderDecisionsMd([
      ...stageFailFixture.decisions,
      {
        id: 'D1000-003',
        decision: 'Additional decision forcing active-decisions and governance-index updates',
        date: '2026-12-22',
        by: 'commander',
        source: 'prompt',
        rationale: 'Ensures all four compiled outputs change ahead of staging failure.',
      },
    ]),
  );
  writeRel(
    stageFailFixture.root,
    'rfcs/0001-alpha.md',
    renderRfc({
      rfc: '0001',
      slug: 'alpha',
      title: 'Alpha spec',
      status: 'Accepted',
      acceptedDate: '2026-12-20',
      acceptedBy: 'D1000-001',
      version: '1.2',
      target: ['v0.0'],
      description: 'Updated alpha specification description before staging failure.',
      reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
      unresolvedQuestions: ['None.'],
    }),
  );

  let writeCalls = 0;
  let renameCalls = 0;
  const stageFailRes = runGovernanceSync({
    root: stageFailFixture.root,
    check: false,
    fsOps: {
      writeExclusive: (filePath, content) => {
        writeCalls += 1;
        if (writeCalls === 2) throw Object.assign(new Error('ENOSPC simulated'), { code: 'ENOSPC' });
        fs.writeFileSync(filePath, content, { encoding: 'utf8', flag: 'wx' });
      },
      rename: (oldPath, newPath) => {
        renameCalls += 1;
        fs.renameSync(oldPath, newPath);
      },
    },
  });
  assert.equal(stageFailRes.exitCode, 3, 'staging failure must exit 3');
  assert.equal(renameCalls, 0, 'zero renames may run after staging failure');
  assert.ok(stageFailRes.stderr.trim().length > 0, 'staging failure must emit sanitized stderr');
  assert.ok(stageFailRes.envelope.diagnostics.length > 0, 'staging failure must populate diagnostics');
  assert.equal(stageFailRes.stderr.includes(stageFailFixture.root), false, 'stderr must not leak absolute root path');
  assert.equal(
    fs.readdirSync(path.join(stageFailFixture.root, 'docs', 'engineering')).length,
    4,
    'finally block must unlink 1st staged temp file leaving zero temp leaks',
  );
  for (const rel of OUTPUT_FILES) {
    const afterBuf = fs.readFileSync(path.join(stageFailFixture.root, ...rel.split('/')));
    assert.ok(afterBuf.equals(priorBuffers.get(rel)!), `prior committed ${rel} must stay byte-identical after staging failure`);
  }

  // 4. Mid-rename failure on 3rd output: rolls back outputs 1 & 2 from pre-write buffers, unlinks unrenamed temps 3 & 4, exits 3 with sanitized recovery stderr
  const rollbackFixture = seedMinimalRepo(t, 'viewsesh-gov075-rollback-');
  assert.equal(runGovernanceSync({ root: rollbackFixture.root, check: false }).exitCode, 0);
  const preWriteBuffers = new Map<string, Buffer>(OUTPUT_FILES.map((rel) => [rel, fs.readFileSync(path.join(rollbackFixture.root, ...rel.split('/')))]));
  writeRel(
    rollbackFixture.root,
    'docs/decisions.md',
    renderDecisionsMd([
      ...rollbackFixture.decisions,
      {
        id: 'D1000-003',
        decision: 'Additional decision forcing all four outputs to rewrite during rollback test',
        date: '2026-12-22',
        by: 'commander',
        source: 'prompt',
        rationale: 'Ensures all four outputs require rename so failure on 3rd rename triggers rollback.',
      },
    ]),
  );
  writeRel(
    rollbackFixture.root,
    'rfcs/0001-alpha.md',
    renderRfc({
      rfc: '0001',
      slug: 'alpha',
      title: 'Alpha spec',
      status: 'Accepted',
      acceptedDate: '2026-12-20',
      acceptedBy: 'D1000-001',
      version: '1.2',
      target: ['v0.0'],
      description: 'Updated alpha specification description before mid-rename failure.',
      reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
      unresolvedQuestions: ['None.'],
    }),
  );

  let midRenameCount = 0;
  const rollbackRes = runGovernanceSync({
    root: rollbackFixture.root,
    check: false,
    fsOps: {
      rename: (oldPath, newPath) => {
        midRenameCount += 1;
        if (midRenameCount === 3) throw Object.assign(new Error('EIO injected mid-rename'), { code: 'EIO' });
        fs.renameSync(oldPath, newPath);
      },
    },
  });
  assert.equal(rollbackRes.exitCode, 3, 'mid-rename failure must exit 3');
  assert.ok(rollbackRes.stderr.trim().length > 0, 'mid-rename failure must emit sanitized recovery stderr');
  assert.ok(rollbackRes.envelope.diagnostics.length > 0, 'mid-rename failure must record diagnostic');
  assert.equal(rollbackRes.stderr.includes(rollbackFixture.root), false, 'recovery stderr must not leak absolute root path');
  assert.match(rollbackRes.stderr, /docs\/engineering\//, 'recovery stderr must name failing repo-relative path');
  assert.match(rollbackRes.stderr, /npm run governance:sync|git checkout -- docs\/engineering\//, 'recovery stderr must include recovery command');
  assert.equal(
    fs.readdirSync(path.join(rollbackFixture.root, 'docs', 'engineering')).length,
    4,
    'finally block must unlink unrenamed temps 3 & 4 leaving zero temp leaks',
  );
  for (const rel of OUTPUT_FILES) {
    const restored = fs.readFileSync(path.join(rollbackFixture.root, ...rel.split('/')));
    assert.ok(restored.equals(preWriteBuffers.get(rel)!), `rollback must restore ${rel} to pre-write bytes`);
  }

  // 5. Mid-rename failure on first-time write (no pre-existing outputs): rollback unlinks newly created output 1 and leaves 0 files
  const freshRollbackFixture = seedMinimalRepo(t, 'viewsesh-gov075-fresh-rollback-');
  let freshRenameCount = 0;
  const freshRollbackRes = runGovernanceSync({
    root: freshRollbackFixture.root,
    check: false,
    fsOps: {
      rename: (oldPath, newPath) => {
        freshRenameCount += 1;
        if (freshRenameCount === 2) throw Object.assign(new Error('EIO injected on fresh write'), { code: 'EIO' });
        fs.renameSync(oldPath, newPath);
      },
    },
  });
  assert.equal(freshRollbackRes.exitCode, 3, 'fresh mid-rename failure must exit 3');
  assert.ok(freshRollbackRes.stderr.trim().length > 0);
  const freshEngDir = path.join(freshRollbackFixture.root, 'docs', 'engineering');
  const leftover = fs.existsSync(freshEngDir) ? fs.readdirSync(freshEngDir) : [];
  assert.deepEqual(leftover, [], 'rollback on fresh write must unlink newly renamed output 1 and all unrenamed temps');
});

test('REQ-GOV-076 verifies rfcs/README.md parity and rejects missing, orphaned, stale-status, mismatched-title, mismatched-link, out-of-order, and duplicate rows', (t) => {
  const twoRfcs: SyntheticRfcSpec[] = [
    {
      rfc: '0001',
      slug: 'alpha',
      title: 'Alpha spec',
      status: 'Accepted',
      acceptedDate: '2026-12-20',
      acceptedBy: 'D1000-001',
      description: 'First RFC for README parity verification.',
      reqs: [{ id: 'REQ-ALP-001', text: 'Alpha requirement (`D1000-002`). [example]' }],
    },
    {
      rfc: '0002',
      slug: 'beta',
      title: 'Beta spec',
      status: 'Proposed',
      description: 'Second RFC for README parity verification.',
      reqs: [],
    },
  ];

  // Positive control: exact parity passes
  const fixture = seedMinimalRepo(t, 'viewsesh-gov076-', { rfcs: twoRfcs });
  const okRes = runGovernanceSync({ root: fixture.root, check: false });
  assert.equal(okRes.exitCode, 0, `matching rfcs/README.md must exit 0, stderr=${okRes.stderr}`);

  const cases: Array<{ label: string; rows: Array<{ rfc: string; fileName: string; title: string; status: string }>; expectedRfc: RegExp }> = [
    {
      label: 'missing RFC row',
      rows: [{ rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Accepted' }],
      expectedRfc: /0002/,
    },
    {
      label: 'orphaned RFC row',
      rows: [
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Accepted' },
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
        { rfc: '0099', fileName: '0099-ghost.md', title: 'Ghost spec', status: 'Proposed' },
      ],
      expectedRfc: /0099/,
    },
    {
      label: 'stale status',
      rows: [
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Proposed' },
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
      ],
      expectedRfc: /0001/,
    },
    {
      label: 'mismatched title',
      rows: [
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Wrong Alpha Title', status: 'Accepted' },
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
      ],
      expectedRfc: /0001/,
    },
    {
      label: 'mismatched filename link',
      rows: [
        { rfc: '0001', fileName: '0001-wrong-slug.md', title: 'Alpha spec', status: 'Accepted' },
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
      ],
      expectedRfc: /0001/,
    },
    {
      label: 'out-of-order rows',
      rows: [
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Accepted' },
      ],
      expectedRfc: /0001|0002/,
    },
    {
      label: 'duplicate RFC row',
      rows: [
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Accepted' },
        { rfc: '0001', fileName: '0001-alpha.md', title: 'Alpha spec', status: 'Accepted' },
        { rfc: '0002', fileName: '0002-beta.md', title: 'Beta spec', status: 'Proposed' },
      ],
      expectedRfc: /0001/,
    },
  ];

  for (const c of cases) {
    writeRel(fixture.root, 'rfcs/README.md', renderRfcsReadme(c.rows));
    const failRes = runGovernanceSync({ root: fixture.root, check: true });
    assert.equal(failRes.exitCode, 1, `rfcs/README.md ${c.label} must exit 1`);
    assert.ok(failRes.envelope.diagnostics.length > 0, `${c.label} must emit diagnostic`);
    const diagText = failRes.envelope.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
    assert.match(diagText, c.expectedRfc, `${c.label} diagnostic must name offending RFC: ${diagText}`);
    assert.match(diagText, /rfcs\/README\.md/, `${c.label} diagnostic must reference rfcs/README.md`);
  }
});

test('REQ-GOV-074 compiled active-decisions.md places a blank line immediately after # Active decisions (MD022) and --check rejects a missing blank line as drift', (t) => {
  const fixture = seedMinimalRepo(t, 'viewsesh-gov074-md022-', {
    decisions: [
      {
        id: 'D1000-001',
        decision: 'Superseded baseline rule',
        date: '2026-12-19',
        by: 'commander',
        source: 'prompt: "baseline"',
        rationale: 'Replaced by the active decision below for MD022 heading spacing checks.',
        supersededBy: 'D1000-002',
      },
      {
        id: 'D1000-002',
        decision: 'Accept RFC-0001 and emit MD022-compliant active-decisions heading spacing',
        date: '2026-12-20',
        by: 'commander',
        source: 'prompt: "md022 spacing"',
        rationale: 'Ensures generated active-decisions.md passes markdownlint MD022 cleanly.',
      },
    ],
    rfcs: [
      {
        rfc: '0001',
        slug: 'alpha',
        title: 'Alpha spec',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-002',
        description: 'Alpha specification verifying MD022 heading spacing in active-decisions.md.',
        reqs: [{ id: 'REQ-ALP-001', text: 'Shall honor active decisions (`D1000-002`). [example]' }],
      },
    ],
  });

  const writeRes = runGovernanceSync({ root: fixture.root, check: false });
  assert.equal(writeRes.exitCode, 0, `expected governance:sync write exit 0, stderr=${writeRes.stderr}`);
  assert.ok(writeRes.compiled !== null, 'compiled outputs must be populated');

  const activePath = path.join(fixture.root, 'docs', 'engineering', 'active-decisions.md');
  const diskMd = fs.readFileSync(activePath, 'utf8');
  assert.equal(diskMd, writeRes.compiled.activeDecisionsMd, 'written active-decisions.md must match compiled output byte-for-byte');

  // MD022 positive control: blank line immediately before and after `# Active decisions`
  assert.match(
    diskMd,
    /\n\n# Active decisions\n\nActive decisions:\s*1 \| Superseded decisions:\s*1\b/,
    `expected blank line immediately after "# Active decisions" (MD022); got header:\n${diskMd.slice(0, 320)}`,
  );
  assert.ok(diskMd.includes('| ID | Date | By | Decision | Rationale |'), 'must retain exact 5-column table header');

  // Verify every ATX heading in compiled active-decisions.md satisfies MD022 (surrounded by blank lines)
  const lines = diskMd.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (/^#{1,6}\s+/.test(lines[i])) {
      if (i > 0) assert.equal(lines[i - 1], '', `MD022: expected blank line before heading on line ${i + 1}`);
      assert.equal(lines[i + 1], '', `MD022: expected blank line immediately after heading on line ${i + 1}`);
    }
  }

  // Clean --check passes right after write
  const cleanCheck = runGovernanceSync({ root: fixture.root, check: true });
  assert.equal(cleanCheck.exitCode, 0, `clean --check after MD022 write must exit 0; stderr=${cleanCheck.stderr}`);

  // Negative control: remove the blank line after `# Active decisions` and verify CLI --check detects drift without modifying disk
  const missingBlankMd = diskMd.replace('# Active decisions\n\nActive decisions:', '# Active decisions\nActive decisions:');
  assert.notEqual(missingBlankMd, diskMd, 'negative-control mutation must remove the blank line after # Active decisions');
  fs.writeFileSync(activePath, missingBlankMd, 'utf8');

  const driftCli = runCliProc(fixture.root, ['--root', fixture.root, '--check', '--json']);
  assert.equal(driftCli.status, 1, 'missing blank line after # Active decisions must exit 1 under --check');
  const driftEnv = JSON.parse(driftCli.stdout) as GovernanceSyncJsonEnvelope;
  assert.equal(driftEnv.ok, false);
  assert.equal(driftEnv.exitCode, 1);
  assert.equal(
    driftEnv.outputs.find((o) => o.file === 'docs/engineering/active-decisions.md')?.status,
    'drifted',
    `expected active-decisions.md status drifted; got ${JSON.stringify(driftEnv.outputs)}`,
  );
  const driftDiagText = driftEnv.diagnostics.map((d) => `${d.file} ${d.message} ${d.fix}`).join('\n');
  assert.match(driftDiagText, /docs\/engineering\/active-decisions\.md/, `drift diagnostic must name active-decisions.md; got:\n${driftDiagText}`);
  assert.match(driftDiagText, /npm run governance:sync/, `drift diagnostic must direct running npm run governance:sync; got:\n${driftDiagText}`);
  assert.equal(fs.readFileSync(activePath, 'utf8'), missingBlankMd, '--check must not overwrite drifted active-decisions.md');
});

test('REQ-GOV-052 REQ-GOV-062: runGovernanceSync fails closed on undefined requires or supersedes targets and populated superseded_by on non-Superseded RFCs', (t) => {
  // Positive control: valid cross-RFC dependency compiles required_by cleanly
  const valid = seedMinimalRepo(t, 'viewsesh-gov052-cross-ok-', {
    rfcs: [
      {
        rfc: '0001',
        slug: 'alpha',
        title: 'Alpha spec',
        status: 'Accepted',
        acceptedDate: '2026-12-20',
        acceptedBy: 'D1000-001',
        description: 'Accepted baseline specification referenced by RFC-0002.',
        reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
      },
      {
        rfc: '0002',
        slug: 'beta',
        title: 'Beta spec',
        status: 'Proposed',
        requires: ['0001'],
        description: 'Proposed specification requiring existing RFC-0001.',
        reqs: [],
      },
    ],
  });
  const okRes = runGovernanceSync({ root: valid.root, check: false });
  assert.equal(okRes.exitCode, 0, `valid cross-RFC graph must exit 0, stderr=${okRes.stderr}`);
  assert.ok(okRes.compiled !== null);
  const parsedIdx = JSON.parse(okRes.compiled.rfcIndexJson) as { rfcs: Array<{ rfc: string; required_by: string[] }> };
  assert.deepEqual(parsedIdx.rfcs.find((r) => r.rfc === '0001')?.required_by, ['0002']);

  // Negative controls: undefined requires, undefined supersedes, and populated superseded_by on non-Superseded RFCs
  const invalidCases: Array<{ label: string; rfcs: SyntheticRfcSpec[]; expectToken: RegExp }> = [
    {
      label: 'undefined requires target 9999',
      rfcs: [
        {
          rfc: '0001',
          slug: 'alpha',
          title: 'Alpha spec',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1000-001',
          requires: ['9999'],
          description: 'Accepted spec referencing an undefined required RFC.',
          reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
        },
      ],
      expectToken: /9999/,
    },
    {
      label: 'undefined supersedes target 9999',
      rfcs: [
        {
          rfc: '0001',
          slug: 'alpha',
          title: 'Alpha spec',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1000-001',
          supersedes: ['9999'],
          description: 'Accepted spec claiming to supersede an undefined RFC.',
          reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
        },
      ],
      expectToken: /9999/,
    },
    {
      label: 'populated superseded_by on Proposed RFC pointing to existing RFC',
      rfcs: [
        {
          rfc: '0001',
          slug: 'alpha',
          title: 'Alpha spec',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1000-001',
          description: 'Accepted baseline specification.',
          reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
        },
        {
          rfc: '0002',
          slug: 'beta',
          title: 'Beta spec',
          status: 'Proposed',
          supersededBy: ['0001'],
          description: 'Proposed RFC improperly setting superseded_by.',
          reqs: [],
        },
      ],
      expectToken: /superseded_by/i,
    },
    {
      label: 'populated superseded_by on Accepted RFC pointing to undefined RFC 9999',
      rfcs: [
        {
          rfc: '0001',
          slug: 'alpha',
          title: 'Alpha spec',
          status: 'Accepted',
          acceptedDate: '2026-12-20',
          acceptedBy: 'D1000-001',
          supersededBy: ['9999'],
          description: 'Accepted RFC improperly setting undefined superseded_by.',
          reqs: [{ id: 'REQ-ALP-001', text: 'The alpha service shall emit structured records (`D1000-002`). [example]' }],
        },
      ],
      expectToken: /9999/,
    },
  ];

  for (const tc of invalidCases) {
    const f = seedMinimalRepo(t, 'viewsesh-gov052-cross-bad-', { rfcs: tc.rfcs });
    const res = runGovernanceSync({ root: f.root, check: false });
    assert.equal(res.exitCode, 1, `${tc.label}: expected exitCode 1, got ${res.exitCode} stderr=${res.stderr}`);
    assert.equal(res.compiled, null, `${tc.label}: must not compile outputs on cross-RFC failure`);
    assert.ok(res.envelope.diagnostics.length > 0, `${tc.label}: must emit actionable diagnostics`);
    const diagText = res.envelope.diagnostics.map((d) => `${d.file} ${d.code} ${d.message} ${d.fix}`).join('\n');
    assert.match(diagText, tc.expectToken, `${tc.label}: diagnostic must name offending target or field:\n${diagText}`);
    assert.match(diagText, /governance:sync/i, `${tc.label}: diagnostic fix must direct recheck command`);
    assert.equal(fs.existsSync(path.join(f.root, 'docs', 'engineering')), false, `${tc.label}: must not write outputs on failure`);
  }
});

test('REQ-GOV-070 REQ-GOV-075: runGovernanceSync fails closed with sanitized diagnostics on malformed package.json, unsafe workspace or feature test paths, and symlinked test discovery targets', (t) => {
  // Positive control: clean repository discovers tests and exits 0
  const okFixture = seedMinimalRepo(t, 'viewsesh-gov070-disc-ok-');
  const okRes = runGovernanceSync({ root: okFixture.root, check: false });
  assert.equal(okRes.exitCode, 0, `clean test discovery must exit 0, stderr=${okRes.stderr}`);

  const outside = tempDir(t, 'viewsesh-gov070-disc-outside-');
  const outsideWs = path.join(outside, 'ext-ws');
  writeRel(outsideWs, 'test/ext.test.ts', "import test from 'node:test';\ntest('REQ-ALP-001 outside workspace', () => {});\n");
  const outsideTestFile = writeRel(outside, 'ext.test.ts', "import test from 'node:test';\ntest('REQ-ALP-001 outside test file', () => {});\n");

  const assertFailsClosedSanitized = (label: string, repoRoot: string, expectedLocator: RegExp): void => {
    const res = runGovernanceSync({ root: repoRoot, check: false });
    assert.ok(res.exitCode === 1 || res.exitCode === 3, `${label}: expected fail-closed exitCode 1 or 3, got ${res.exitCode} stderr=${res.stderr}`);
    assert.ok(res.envelope.diagnostics.length > 0, `${label}: expected non-empty diagnostics`);
    const combined = `${res.stderr}\n${res.envelope.diagnostics.map((d) => `${d.file} ${d.code} ${d.message} ${d.fix}`).join('\n')}`;
    assert.match(combined, expectedLocator, `${label}: diagnostic must name rejected input:\n${combined}`);
    for (const d of res.envelope.diagnostics) {
      assert.ok(d.file.length > 0 && d.message.length > 0 && d.fix.length > 0, `${label}: diagnostic must include file, message and fix`);
    }
    assert.equal(combined.includes(repoRoot), false, `${label}: output must not leak absolute repo root path:\n${combined}`);
    assert.equal(combined.includes(outside), false, `${label}: output must not leak absolute outside path:\n${combined}`);
    assert.equal(fs.existsSync(path.join(repoRoot, 'docs', 'engineering')), false, `${label}: fail-closed rejection must not write outputs`);
  };

  // 1. Malformed JSON in package.json
  const badPkg = seedMinimalRepo(t, 'viewsesh-gov070-badpkg-');
  writeRel(badPkg.root, 'package.json', '{ "workspaces": [ invalid json\n');
  assertFailsClosedSanitized('malformed package.json', badPkg.root, /package\.json/);

  // 1b. Non-array package.json workspaces and non-string workspaces entry
  const nonArrayWsPkg = seedMinimalRepo(t, 'viewsesh-gov070-nonarrayws-');
  writeRel(nonArrayWsPkg.root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: 'tools/*' }, null, 2)}\n`);
  assertFailsClosedSanitized('non-array package.json workspaces', nonArrayWsPkg.root, /package\.json[\s\S]*workspaces|workspaces[\s\S]*package\.json/i);

  const nonStringWsPkg = seedMinimalRepo(t, 'viewsesh-gov070-nonstringws-');
  writeRel(nonStringWsPkg.root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*', 42] }, null, 2)}\n`);
  assertFailsClosedSanitized(
    'non-string entry in package.json workspaces',
    nonStringWsPkg.root,
    /package\.json[\s\S]*workspaces|workspaces[\s\S]*package\.json/i,
  );

  // 2. Unsafe workspace paths in package.json (parent traversal and absolute path)
  for (const unsafeWs of ['../outside', '/abs/path']) {
    const f = seedMinimalRepo(t, 'viewsesh-gov070-unsafews-', { workspaces: ['tools/*', unsafeWs] });
    assertFailsClosedSanitized(`unsafe workspace ${unsafeWs}`, f.root, /package\.json|workspace/i);
  }

  // 3. Unsafe feat.tests entries in docs/features.json (parent traversal and absolute path)
  for (const unsafeTest of ['../outside.test.ts', '/abs/outside.test.ts']) {
    const f = seedMinimalRepo(t, 'viewsesh-gov070-unsafetest-', {
      features: [
        {
          id: 'F-ALP-001',
          title: 'Alpha baseline feature',
          requirements: ['REQ-ALP-001'],
          status: 'passing',
          tests: ['tools/alpha/test/alpha.test.ts', unsafeTest],
          note: 'Tracked in #101.',
        },
      ],
    });
    assertFailsClosedSanitized(`unsafe feat.tests ${unsafeTest}`, f.root, /features\.json|F-ALP-001/i);
  }

  // 4. Symlinked workspace directory under tools/*
  const symWsRepo = seedMinimalRepo(t, 'viewsesh-gov070-symws-');
  createDirLink(outsideWs, path.join(symWsRepo.root, 'tools', 'linked-ws'));
  assertFailsClosedSanitized('symlinked workspace directory tools/linked-ws', symWsRepo.root, /tools\/linked-ws|symlink/i);

  // 5. Symlinked .test.ts file inside workspace test/ directory
  const symTestRepo = seedMinimalRepo(t, 'viewsesh-gov070-symtest-');
  createCrossOsLink(outsideTestFile, outsideWs, path.join(symTestRepo.root, 'tools', 'alpha', 'test', 'linked.test.ts'));
  assertFailsClosedSanitized('symlinked test file tools/alpha/test/linked.test.ts', symTestRepo.root, /tools\/alpha\/test\/linked\.test\.ts|symlink/i);
});
