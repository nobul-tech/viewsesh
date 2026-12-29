// Dual-format YAML frontmatter and legacy RFC parsing tests for tools/governance/src/trace.ts
// (RFC-0040 REQ-GOV-070; TC-0040-02).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseRfcs, runTrace, scanTestFile, type TestIdMatch } from '../src/trace.ts';

function yamlRfc(num: string, status: string, title: string, reqRows: ReadonlyArray<readonly [string, string]>): string {
  const lines = ['---', `rfc: "${num}"`, `status: ${status}`];
  if (status === 'Accepted' || status === 'Implemented') {
    lines.push('accepted_date: "2026-12-28"', 'accepted_by: D1062-002');
  }
  lines.push(
    'created: "2026-12-27"',
    'version: "1.0"',
    'target: v0.0',
    'description: "Synthetic RFC fixture for parseRfcs dual-format status and line testing."',
    'authors:',
    '  - "mission test"',
    'requires: []',
    'supersedes: []',
    status === 'Superseded' ? 'superseded_by:\n  - "0001"' : 'superseded_by: []',
    '---',
    '',
    `# RFC-${num}: ${title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-27, mission test) initial version.',
    '',
    '## Summary',
    '',
    'Fixture summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...reqRows.map(([id, text]) => `| ${id} | ${text} | v0.0 |`),
    '',
  );
  return lines.join('\n');
}

function legacyRfc(num: string, status: string, title: string, reqRows: ReadonlyArray<readonly [string, string]>): string {
  return [
    `# RFC-${num}: ${title}`,
    '',
    `- Status: ${status}`,
    '- Created: 2026-12-08',
    '- Authors: mission test',
    '',
    '## Summary',
    '',
    'Legacy fixture summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) |',
    '| --- | --- |',
    ...reqRows.map(([id, text]) => `| ${id} | ${text} |`),
    '',
  ].join('\n');
}

function exactLineOf(content: string, token: string): number {
  const idx = content.split('\n').findIndex((l) => l.includes(token));
  assert.ok(idx >= 0, `expected line containing ${token}`);
  return idx + 1;
}

test('REQ-GOV-070: parseRfcs reads status and requirement rows with exact 1-based line numbers from both YAML-frontmatter and legacy RFCs', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-gov-trace-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const rfcsDir = path.join(root, 'rfcs');
  fs.mkdirSync(rfcsDir, { recursive: true });

  const fixtures: Array<{ filename: string; content: string; expectedStatus: string; expectedTitle: string }> = [
    {
      filename: '0001-yaml-accepted.md',
      content: yamlRfc('0001', 'Accepted', 'YAML Accepted', [
        ['REQ-TST-001', 'Active accepted requirement. [example]'],
        ['REQ-TST-002', 'Superseded by REQ-TST-001. Old requirement.'],
      ]),
      expectedStatus: 'Accepted',
      expectedTitle: 'YAML Accepted',
    },
    {
      filename: '0002-yaml-implemented.md',
      content: yamlRfc('0002', 'Implemented', 'YAML Implemented', [['REQ-TST-003', 'Implemented requirement. [example]']]),
      expectedStatus: 'Implemented',
      expectedTitle: 'YAML Implemented',
    },
    {
      filename: '0003-yaml-superseded.md',
      content: yamlRfc('0003', 'Superseded', 'YAML Superseded', [['REQ-TST-004', 'Superseded RFC requirement. [example]']]),
      expectedStatus: 'Superseded',
      expectedTitle: 'YAML Superseded',
    },
    {
      filename: '0004-yaml-rejected.md',
      content: yamlRfc('0004', 'Rejected', 'YAML Rejected', [['REQ-TST-005', 'Rejected RFC requirement. [example]']]),
      expectedStatus: 'Rejected',
      expectedTitle: 'YAML Rejected',
    },
    {
      filename: '0005-yaml-proposed.md',
      content: yamlRfc('0005', 'Proposed', 'YAML Proposed', [['REQ-TST-006', 'Proposed RFC requirement. [example]']]),
      expectedStatus: 'Proposed',
      expectedTitle: 'YAML Proposed',
    },
    {
      filename: '0006-legacy-accepted.md',
      content: legacyRfc('0006', 'Accepted', 'Legacy Accepted', [['REQ-TST-007', 'Legacy accepted requirement. [example]']]),
      expectedStatus: 'Accepted',
      expectedTitle: 'Legacy Accepted',
    },
  ];

  for (const fx of fixtures) {
    fs.writeFileSync(path.join(rfcsDir, fx.filename), fx.content, 'utf8');
  }

  const parsed = parseRfcs(root);
  assert.equal(parsed.length, fixtures.length);

  for (let i = 0; i < fixtures.length; i += 1) {
    const fx = fixtures[i];
    const doc = parsed[i];
    assert.equal(doc.file, `rfcs/${fx.filename}`);
    assert.equal(doc.title, fx.expectedTitle, `${fx.filename}: title mismatch`);
    assert.equal(doc.status, fx.expectedStatus, `${fx.filename}: expected status ${fx.expectedStatus}, got ${doc.status}`);
    for (const req of doc.reqs) {
      assert.equal(req.status, fx.expectedStatus, `${req.id}: req.status must match RFC status ${fx.expectedStatus}`);
      assert.equal(req.line, exactLineOf(fx.content, `| ${req.id} |`), `${req.id}: exact 1-based line number mismatch`);
    }
  }

  assert.equal(parsed[0].reqs[0].superseded, false);
  assert.equal(parsed[0].reqs[1].superseded, true);
});

// Tests for @viewsesh/governance trace (RFC-0000, RFC-0008 REQ-BLD-037 to 042, 137, 200, D40ff-008).

const TRACE_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'trace.ts');

const DEFAULT_README = [
  '# RFCs',
  '',
  '## Requirement ID ranges',
  '',
  '| Range | RFC |',
  '|-------|-----|',
  '| `REQ-TST-001` and up | 0001 |',
  '| `REQ-IMP-001` and up | 0002 |',
  '| `REQ-PRO-001` and up | 0003 |',
  '',
].join('\n');

type FixtureSpec = {
  readme?: string;
  rfcs?: Record<string, string>;
  files?: Record<string, string>;
  features?: unknown;
  workspaces?: string[];
};

function makeRepo(t: TestContext, spec: FixtureSpec): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-trace-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const writeRel = (rel: string, content: string): void => {
    const abs = path.join(root, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  };

  writeRel('package.json', JSON.stringify({ name: '@test/repo', private: true, workspaces: spec.workspaces ?? ['tools/*', 'packages/*'] }, null, 2) + '\n');
  writeRel('rfcs/README.md', spec.readme ?? DEFAULT_README);
  for (const [name, content] of Object.entries(spec.rfcs ?? {})) {
    writeRel(`rfcs/${name}`, content);
  }
  if (spec.features !== undefined) {
    writeRel('docs/features.json', JSON.stringify(spec.features, null, 2) + '\n');
  }
  for (const [rel, content] of Object.entries(spec.files ?? {})) {
    writeRel(rel, content);
  }
  return root;
}

function makeRfc(num: string, title: string, status: string, rows: ReadonlyArray<[string, string]>): string {
  const lines = [`# RFC-${num}: ${title}`, '', `- Status: ${status}`, '', '| ID | Requirement (EARS) |', '|----|--------------------|'];
  for (const [id, req] of rows) {
    lines.push(`| ${id} | ${req} |`);
  }
  lines.push('');
  return lines.join('\n');
}

test('REQ-BLD-037 fails on a test name citing an unknown or malformed requirement ID, naming ID, file, line, and Action', (t) => {
  const root = makeRepo(t, {
    rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [['REQ-TST-001', 'The tool shall work.']]) },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': [
        "import test from 'node:test';",
        "test('REQ-TST-001 valid test', () => {});",
        "test('REQ-ZZZ-999 unknown id', () => {});",
        "test('REQ-BAD malformed id', () => {});",
        '',
      ].join('\n'),
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  const unknown = res.findings.find((f) => f.code === 'REQ-BLD-037' && f.message.includes('REQ-ZZZ-999'));
  assert.ok(unknown, `expected REQ-BLD-037 finding for REQ-ZZZ-999, got ${JSON.stringify(res.findings)}`);
  assert.match(unknown.message, /tools\/sample\/test\/a\.test\.ts/);
  assert.match(unknown.message, /:3\b|line 3\b/);
  assert.ok(unknown.action.length > 0);
  const malformed = res.findings.find((f) => f.code === 'REQ-BLD-037' && f.message.includes('REQ-BAD'));
  assert.ok(malformed, `expected REQ-BLD-037 finding for REQ-BAD, got ${JSON.stringify(res.findings)}`);
  assert.match(malformed.message, /:4\b|line 4\b/);
  assert.match(res.stderr, /Action:/);
});

test('REQ-BLD-037 counts a requirement whose only test is in fixtures/synthetic/generators/test as tested', (t) => {
  const root = makeRepo(t, {
    rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Implemented', [['REQ-TST-001', 'The generator shall run.']]) },
    files: {
      'fixtures/synthetic/generators/test/gen.test.ts': "test('REQ-TST-001 generator coverage', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 0, res.stderr);
  assert.strictEqual(res.findings.length, 0);
  assert.match(res.markdown, /REQ-TST-001/);
  assert.match(res.markdown, /fixtures\/synthetic\/generators\/test\/gen\.test\.ts/);
});

test('REQ-BLD-037 static lexer ignores comments, strings, templates, regexes, member calls, and non-leading mentions while extracting multi-ID titles', () => {
  const src = [
    "// test('REQ-ZZZ-001 in line comment')",
    "/* it('REQ-ZZZ-002 in block comment') */",
    'const s1 = "test(\'REQ-ZZZ-003 in double quotes\')";',
    'const s2 = \'it("REQ-ZZZ-004 in single quotes")\';',
    "const s3 = `describe('REQ-ZZZ-005 in template')`;",
    "const re = /test\\('REQ-ZZZ-006'\\)/;",
    "re.test('REQ-ZZZ-007 member call');",
    "maybe?.test('REQ-ZZZ-008 optional member call');",
    "test('non-leading (REQ-ZZZ-009) ignored', () => {});",
    "test('REQ-TST-001, REQ-TST-002 comma separated (REQ-ZZZ-010)', () => {});",
    'it("REQ-TST-003 REQ-TST-004 space separated", () => {});',
    'describe(`REQ-TST-005/REQ-TST-006 and REQ-TST-007 slash and word`, () => {});',
    '',
  ].join('\n');

  const file = 'tools/x/test/sample.test.ts';
  // Compares the location fields only; REQ-BLD-137's additive `kind` field is checked by its own test.
  const matches = scanTestFile(src, file).map(({ id, file: f, line }) => ({ id, file: f, line }));
  assert.deepStrictEqual(matches, [
    { id: 'REQ-TST-001', file, line: 10 },
    { id: 'REQ-TST-002', file, line: 10 },
    { id: 'REQ-TST-003', file, line: 11 },
    { id: 'REQ-TST-004', file, line: 11 },
    { id: 'REQ-TST-005', file, line: 12 },
    { id: 'REQ-TST-006', file, line: 12 },
    { id: 'REQ-TST-007', file, line: 12 },
  ]);
});

test('REQ-BLD-038 fails when a requirement ID is defined in more than one requirement table, naming ID, locations, and Action', (t) => {
  const dupRfc = [
    '# RFC-0001: Dup',
    '',
    '- Status: Accepted',
    '',
    '| ID | Requirement (EARS) |',
    '|----|--------------------|',
    '| REQ-TST-001 | First definition. |',
    '',
    '## Second section',
    '',
    '| ID | Requirement (EARS) |',
    '|----|--------------------|',
    '| REQ-TST-001 | Duplicate definition. |',
    '',
  ].join('\n');

  const root = makeRepo(t, {
    rfcs: { '0001-dup.md': dupRfc },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 tested', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  const dup = res.findings.find((f) => f.code === 'REQ-BLD-038');
  assert.ok(dup, `expected REQ-BLD-038 finding, got ${JSON.stringify(res.findings)}`);
  assert.match(dup.message, /REQ-TST-001/);
  assert.match(dup.message, /rfcs\/0001-dup\.md:7/);
  assert.match(dup.message, /rfcs\/0001-dup\.md:13/);
  assert.match(res.stderr, /Action:/);
});

test('REQ-BLD-039 fails on IDs outside rfcs/README.md reserved ranges and supports all four range forms, skipping code fences and non-requirement tables', (t) => {
  const readme = [
    '# RFCs',
    '',
    '## Requirement ID ranges',
    '',
    '| Range | RFC |',
    '|-------|-----|',
    '| `REQ-SEC-001` to `049`, `400` to `449` | 0001 (app) |',
    '| `REQ-BLD-001` and up | 0002 (build) |',
    '| `REQ-PRV`, `REQ-DED` | 0003 |',
    '| `REQ-PTH-001` and up, `REQ-LOG-001` and up | 0004 |',
    '',
  ].join('\n');

  const rfc1 = [
    makeRfc('0001', 'App', 'Accepted', [
      ['REQ-SEC-010', 'Valid first range.'],
      ['REQ-SEC-420', 'Valid continuation range.'],
      ['REQ-SEC-050', 'Out of range for 0001.'],
    ]),
    '```markdown',
    '| ID | Requirement (EARS) |',
    '|----|--------------------|',
    '| REQ-SEC-999 | Inside fenced code block; ignored. |',
    '```',
    '',
    '| ID | Threat | STRIDE |',
    '|----|--------|--------|',
    '| T-001 | Non-requirement table; ignored. | Tampering |',
    '',
  ].join('\n');

  const root = makeRepo(t, {
    readme,
    rfcs: {
      '0001-app.md': rfc1,
      '0002-build.md': makeRfc('0002', 'Build', 'Accepted', [['REQ-BLD-120', 'Open-ended range.']]),
      '0003-data.md': makeRfc('0003', 'Data', 'Accepted', [
        ['REQ-PRV-001', 'Whole-area PRV.'],
        ['REQ-DED-002', 'Whole-area DED.'],
      ]),
      '0004-files.md': makeRfc('0004', 'Files', 'Accepted', [
        ['REQ-PTH-001', 'Multi-area PTH.'],
        ['REQ-LOG-001', 'Multi-area LOG.'],
      ]),
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  const rangeFindings = res.findings.filter((f) => f.code === 'REQ-BLD-039');
  assert.strictEqual(rangeFindings.length, 1, JSON.stringify(res.findings));
  assert.match(rangeFindings[0].message, /REQ-SEC-050/);
  assert.match(rangeFindings[0].message, /0001/);
  assert.match(res.stderr, /Action:/);
});

test('REQ-BLD-040 generates deterministic LF-only docs/traceability.md and --check fails when missing or stale', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [
        ['REQ-TST-010', 'Tenth requirement.'],
        ['REQ-TST-002', 'Second requirement.'],
        ['REQ-TST-001', 'First requirement.'],
        ['REQ-TST-003', 'Untested requirement.'],
      ]),
    },
    files: {
      'tools/b/package.json': '{"name":"@test/b","private":true}\n',
      'tools/b/test/b.test.ts': "test('REQ-TST-001 b', () => {});\ntest('REQ-TST-010 b', () => {});\n",
      'tools/a/package.json': '{"name":"@test/a","private":true}\n',
      'tools/a/test/a.test.ts': "test('REQ-TST-001 a1', () => {});\ntest('REQ-TST-001 a2', () => {});\ntest('REQ-TST-002 a', () => {});\n",
    },
  });

  const missing = runTrace({ root, check: true });
  assert.strictEqual(missing.exitCode, 1);
  assert.ok(missing.findings.some((f) => f.code === 'REQ-BLD-040' && f.message.includes('docs/traceability.md')));
  assert.match(missing.stderr, /Action:.*npm run trace/);

  const first = runTrace({ root });
  assert.strictEqual(first.exitCode, 0, first.stderr);
  const tracePath = path.join(root, 'docs', 'traceability.md');
  const content = fs.readFileSync(tracePath, 'utf8');
  assert.ok(content.startsWith('<!-- Generated by npm run trace'));
  assert.ok(content.includes('Do not edit by hand; run npm run trace. -->'));
  assert.ok(content.includes('# Requirement Traceability'));
  assert.ok(!content.includes('\r'), 'generated markdown must be LF-only');
  assert.ok(content.endsWith('\n') && !content.endsWith('\n\n'), 'single trailing LF');

  for (const line of content.split('\n')) {
    if (!line.startsWith('|')) {
      assert.ok(line.length <= 80, `non-table line exceeds 80 chars (${line.length}): ${line}`);
    }
  }

  const idx1 = content.indexOf('| REQ-TST-001 |');
  const idx2 = content.indexOf('| REQ-TST-002 |');
  const idx10 = content.indexOf('| REQ-TST-010 |');
  assert.ok(idx1 > 0 && idx1 < idx2 && idx2 < idx10, 'tested requirements sorted numerically');
  const req1Row = content.split('\n').find((l) => l.startsWith('| REQ-TST-001 |')) ?? '';
  assert.strictEqual(req1Row.match(/tools\/a\/test\/a\.test\.ts/g)?.length, 1, 'deduplicates test paths');
  assert.ok(req1Row.indexOf('tools/a/test/a.test.ts') < req1Row.indexOf('tools/b/test/b.test.ts'), 'sorts test paths');

  const second = runTrace({ root });
  assert.strictEqual(second.exitCode, 0);
  assert.strictEqual(fs.readFileSync(tracePath, 'utf8'), content);

  const cleanCheck = runTrace({ root, check: true });
  assert.strictEqual(cleanCheck.exitCode, 0, cleanCheck.stderr);

  fs.writeFileSync(tracePath, content + '\nstale\n', 'utf8');
  const staleCheck = runTrace({ root, check: true });
  assert.strictEqual(staleCheck.exitCode, 1);
  assert.ok(staleCheck.findings.some((f) => f.code === 'REQ-BLD-040' && f.message.includes('docs/traceability.md')));
  assert.match(staleCheck.stderr, /Action:.*npm run trace/);
});

test('REQ-BLD-041 fails on an untested non-superseded requirement of an Implemented RFC', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0002-impl.md': makeRfc('0002', 'Impl', 'Implemented', [
        ['REQ-IMP-001', 'Tested req.'],
        ['REQ-IMP-002', 'Untested req.'],
      ]),
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-IMP-001 ok', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  const finding = res.findings.find((f) => f.code === 'REQ-BLD-041' && f.message.includes('REQ-IMP-002'));
  assert.ok(finding, `expected REQ-BLD-041 for REQ-IMP-002, got ${JSON.stringify(res.findings)}`);
  assert.match(finding.message, /0002/);
  assert.match(res.stderr, /Action:/);
});

test('REQ-BLD-041 fails on an untested non-superseded requirement of a passing feature in docs/features.json', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [
        ['REQ-TST-001', 'Tested req.'],
        ['REQ-TST-002', 'Untested passing feature req.'],
        ['REQ-TST-003', 'Untested failing feature req.'],
      ]),
    },
    features: {
      version: 1,
      features: [
        { id: 'F-TST-001', title: 'Passing', requirements: ['REQ-TST-001', 'REQ-TST-002'], status: 'passing', tests: [] },
        { id: 'F-TST-002', title: 'Failing', requirements: ['REQ-TST-003'], status: 'failing', tests: [] },
      ],
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 ok', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  const finding = res.findings.find((f) => f.code === 'REQ-BLD-041' && f.message.includes('REQ-TST-002'));
  assert.ok(finding, `expected REQ-BLD-041 for REQ-TST-002, got ${JSON.stringify(res.findings)}`);
  assert.match(finding.message, /F-TST-001/);
  assert.ok(!res.findings.some((f) => f.message.includes('REQ-TST-003')), 'failing feature must not fail REQ-BLD-041');
  assert.match(res.stderr, /Action:/);
});

test('REQ-BLD-042 passes on untested requirements of an Accepted RFC and lists them in docs/traceability.md and stdout without listing Proposed RFCs', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0001-acc.md': makeRfc('0001', 'Accepted RFC', 'Accepted (2026-12-10, D7141-158)', [
        ['REQ-TST-001', 'Tested.'],
        ['REQ-TST-002', 'Untested accepted.'],
      ]),
      '0003-prop.md': makeRfc('0003', 'Proposed RFC', 'Proposed', [['REQ-PRO-001', 'Untested proposed.']]),
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 ok', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 0, res.stderr);
  assert.strictEqual(res.findings.length, 0);
  assert.deepStrictEqual(res.untestedAccepted, ['REQ-TST-002']);
  assert.match(res.markdown, /REQ-TST-002/);
  assert.match(res.stdout, /REQ-TST-002/);
  assert.ok(!res.untestedAccepted.includes('REQ-PRO-001'));
});

test('REQ-BLD-041 REQ-BLD-042 superseded requirements with no test pass and are not listed in Accepted RFCs, Implemented RFCs, or passing features', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0001-acc.md': makeRfc('0001', 'Accepted', 'Accepted', [
        ['REQ-TST-001', 'Active tested.'],
        ['REQ-TST-002', 'Superseded by REQ-TST-001. Old requirement.'],
      ]),
      '0002-impl.md': makeRfc('0002', 'Implemented', 'Implemented', [
        ['REQ-IMP-001', 'Active tested.'],
        ['REQ-IMP-002', 'Superseded by REQ-IMP-001 (v1.2). Old requirement.'],
      ]),
    },
    features: {
      version: 1,
      features: [{ id: 'F-TST-001', title: 'Passing', requirements: ['REQ-TST-001', 'REQ-TST-002'], status: 'passing', tests: [] }],
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 ok', () => {});\ntest('REQ-IMP-001 ok', () => {});\n",
    },
  });

  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 0, res.stderr);
  assert.strictEqual(res.findings.length, 0);
  assert.deepStrictEqual(res.untestedAccepted, []);
  assert.ok(!res.markdown.includes('REQ-TST-002'), 'superseded Accepted req must not be listed');
  assert.ok(!res.markdown.includes('REQ-IMP-002'), 'superseded Implemented req must not be listed');
  assert.ok(!res.stdout.includes('REQ-TST-002'));
  assert.ok(!res.stdout.includes('REQ-IMP-002'));
});

test('REQ-BLD-037 REQ-BLD-040 CLI supports --help, --root, --check, and exits 2 with remediation on usage errors', (t) => {
  const help = spawnSync(process.execPath, [TRACE_CLI, '--help'], { encoding: 'utf8' });
  assert.strictEqual(help.status, 0);
  assert.match(help.stdout, /--root/);
  assert.match(help.stdout, /--check/);
  assert.match(help.stdout, /--help/);

  const badFlag = spawnSync(process.execPath, [TRACE_CLI, '--bogus'], { encoding: 'utf8' });
  assert.strictEqual(badFlag.status, 2);
  assert.match(badFlag.stderr, /--bogus/);
  assert.match(badFlag.stderr, /Action:/);

  const missingRoot = spawnSync(process.execPath, [TRACE_CLI, '--root'], { encoding: 'utf8' });
  assert.strictEqual(missingRoot.status, 2);
  assert.match(missingRoot.stderr, /--root/);
  assert.match(missingRoot.stderr, /Action:/);

  const root = makeRepo(t, {
    rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [['REQ-TST-001', 'Works.']]) },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 ok', () => {});\n",
    },
  });
  const writeRun = spawnSync(process.execPath, [TRACE_CLI, '--root', root], { encoding: 'utf8' });
  assert.strictEqual(writeRun.status, 0, writeRun.stderr);
  assert.ok(fs.existsSync(path.join(root, 'docs', 'traceability.md')));

  const checkRun = spawnSync(process.execPath, [TRACE_CLI, '--root', root, '--check'], { encoding: 'utf8' });
  assert.strictEqual(checkRun.status, 0, checkRun.stderr);
});

test('REQ-BLD-037 extracts valid and unknown IDs from interpolated template-literal test names', (t) => {
  const src = [`test(\`REQ-TST-001 ${'$'}{n} ok\`, () => {});`, `it(\`REQ-ZZZ-999 ${'$'}{m} bad\`, () => {});`].join('\n');
  assert.deepStrictEqual(
    scanTestFile(src, 'tools/sample/test/tpl.test.ts').map((m) => m.id),
    ['REQ-TST-001', 'REQ-ZZZ-999'],
  );
  const root = makeRepo(t, {
    rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [['REQ-TST-001', 'Works.']]) },
    files: { 'tools/sample/package.json': '{"name":"@test/sample","private":true}\n', 'tools/sample/test/tpl.test.ts': `${src}\n` },
  });
  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 1);
  assert.ok(res.findings.some((f) => f.code === 'REQ-BLD-037' && f.message.includes('REQ-ZZZ-999')));
});

test('REQ-BLD-042 excludes tested superseded requirements from docs/traceability.md without failing REQ-BLD-037', (t) => {
  const root = makeRepo(t, {
    rfcs: {
      '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', [
        ['REQ-TST-001', 'Active.'],
        ['REQ-TST-002', 'Superseded by REQ-TST-001.'],
      ]),
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "test('REQ-TST-001 active', () => {});\ntest('REQ-TST-002 legacy', () => {});\n",
    },
  });
  const res = runTrace({ root, write: false });
  assert.strictEqual(res.exitCode, 0, res.stderr);
  assert.ok(res.markdown.includes('| REQ-TST-001 | 0001 |'));
  assert.ok(!res.markdown.includes('REQ-TST-002'), 'superseded requirement with a legacy test must not appear in docs/traceability.md');
});

// REQ-BLD-137 inputs: every combination of leading-ID count, separator between IDs (the ones `trace` reads)
// and separator after them (spaces, commas, colons), with property and example tails.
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

type ProofCase = { name: string; ids: readonly string[]; kind: 'property' | 'example' };

function generateProofCases(): ProofCase[] {
  const cases: ProofCase[] = [];
  for (const ids of PROOF_ID_SETS) {
    const joiners = ids.length === 1 ? [' '] : PROOF_ID_JOINERS;
    for (const joiner of joiners) {
      for (const after of PROOF_AFTER_IDS) {
        const lead = ids.join(joiner) + after;
        cases.push({ name: lead + PROPERTY_TAIL, ids, kind: 'property' });
        for (const tail of EXAMPLE_TAILS) cases.push({ name: lead + tail, ids, kind: 'example' });
      }
    }
  }
  return cases;
}

test('REQ-BLD-137 scanTestFile gives kind property for a name whose text after its leading IDs and any spaces, commas or colons begins property:, example for every other name, and leaves docs/traceability.md unchanged', (t) => {
  // docs/traceability.md is the same whether the tests are property or example tests.
  const rows: ReadonlyArray<[string, string]> = [
    ['REQ-TST-001', 'The tool shall work.'],
    ['REQ-TST-002', 'The tool shall also work.'],
    ['REQ-TST-003', 'The tool shall keep working.'],
  ];
  const repoWithNames = (names: readonly string[]): string =>
    makeRepo(t, {
      rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', rows) },
      files: {
        'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
        'tools/sample/test/a.test.ts': names.map((n) => `test('${n}', () => {});`).join('\n') + '\n',
      },
    });
  const propertyRoot = repoWithNames(['REQ-TST-001 property: holds over generated inputs', 'REQ-TST-002, REQ-TST-003: property: holds over generated inputs']);
  const exampleRoot = repoWithNames(['REQ-TST-001 example one', 'REQ-TST-002, REQ-TST-003: example two']);
  const propertyRun = runTrace({ root: propertyRoot });
  const exampleRun = runTrace({ root: exampleRoot });
  assert.strictEqual(propertyRun.exitCode, 0, propertyRun.stderr);
  assert.strictEqual(exampleRun.exitCode, 0, exampleRun.stderr);
  assert.strictEqual(
    fs.readFileSync(path.join(propertyRoot, 'docs', 'traceability.md'), 'utf8'),
    fs.readFileSync(path.join(exampleRoot, 'docs', 'traceability.md'), 'utf8'),
    'reading the proof kind must leave docs/traceability.md unchanged',
  );

  // scanTestFile reads the kind from each generated name, for test, it and describe and every quote style.
  const cases = generateProofCases();
  const callees = ['test', 'it', 'describe'];
  const quotes = ["'", '"', '`'];
  const src =
    cases.map((c, i) => `${callees[i % callees.length]}(${quotes[i % quotes.length]}${c.name}${quotes[i % quotes.length]}, () => {});`).join('\n') + '\n';
  const expected = cases.flatMap((c, i) => c.ids.map((id) => ({ id, line: i + 1, kind: c.kind })));
  assert.ok(expected.some((e) => e.kind === 'property') && expected.some((e) => e.kind === 'example'));

  const matches = scanTestFile(src, 'tools/sample/test/generated.test.ts');
  assert.deepStrictEqual(
    matches.map((m) => ({ id: m.id, line: m.line })),
    expected.map((e) => ({ id: e.id, line: e.line })),
    'every leading ID of every generated name is read',
  );
  assert.deepStrictEqual(
    matches.map((m) => ({ id: m.id, line: m.line, kind: (m as TestIdMatch & { kind?: string }).kind })),
    expected,
  );
});

// REQ-BLD-200 inputs: the REQ-BLD-137 leads with an environment tail, and tails that only look like one.
const ENVIRONMENT_TAIL = 'environment: runs where the code really runs';
const NOT_ENVIRONMENT_TAILS = [
  'environment without a colon',
  'checks the environment: later in the name',
  'environments: plural is not the marker',
  'environmental: a longer word is not the marker',
  'example case, environment: mentioned later',
];

type EnvironmentCase = { name: string; ids: readonly string[]; kind: 'property' | 'example' | 'environment' };

function generateEnvironmentCases(): EnvironmentCase[] {
  const cases: EnvironmentCase[] = [];
  for (const ids of PROOF_ID_SETS) {
    const joiners = ids.length === 1 ? [' '] : PROOF_ID_JOINERS;
    for (const joiner of joiners) {
      for (const after of PROOF_AFTER_IDS) {
        const lead = ids.join(joiner) + after;
        cases.push({ name: lead + ENVIRONMENT_TAIL, ids, kind: 'environment' });
        cases.push({ name: lead + PROPERTY_TAIL, ids, kind: 'property' });
        for (const tail of NOT_ENVIRONMENT_TAILS) cases.push({ name: lead + tail, ids, kind: 'example' });
      }
    }
  }
  return cases;
}

test('REQ-BLD-200 scanTestFile gives kind environment for a name whose text after its leading IDs and any spaces, commas or colons begins environment:, keeps property and example for the rest, and leaves docs/traceability.md unchanged', (t) => {
  // docs/traceability.md is the same whether the tests are environment or example tests.
  const rows: ReadonlyArray<[string, string]> = [
    ['REQ-TST-001', 'The job shall run where it runs.'],
    ['REQ-TST-002', 'The hook shall run where it runs.'],
    ['REQ-TST-003', 'The binary shall run where it runs.'],
  ];
  const repoWithNames = (names: readonly string[]): string =>
    makeRepo(t, {
      rfcs: { '0001-sample.md': makeRfc('0001', 'Sample', 'Accepted', rows) },
      files: {
        'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
        'tools/sample/test/a.test.ts': names.map((n) => `test('${n}', () => {});`).join('\n') + '\n',
      },
    });
  const environmentRoot = repoWithNames(['REQ-TST-001 environment: runs under launchd', 'REQ-TST-002, REQ-TST-003: environment: runs as the real binary']);
  const exampleRoot = repoWithNames(['REQ-TST-001 example one', 'REQ-TST-002, REQ-TST-003: example two']);
  const environmentRun = runTrace({ root: environmentRoot });
  const exampleRun = runTrace({ root: exampleRoot });
  assert.strictEqual(environmentRun.exitCode, 0, environmentRun.stderr);
  assert.strictEqual(exampleRun.exitCode, 0, exampleRun.stderr);
  assert.strictEqual(
    fs.readFileSync(path.join(environmentRoot, 'docs', 'traceability.md'), 'utf8'),
    fs.readFileSync(path.join(exampleRoot, 'docs', 'traceability.md'), 'utf8'),
    'reading the environment kind must leave docs/traceability.md unchanged',
  );

  // scanTestFile reads the kind from each generated name, for test, it and describe and every quote style.
  const cases = generateEnvironmentCases();
  const callees = ['test', 'it', 'describe'];
  const quotes = ["'", '"', '`'];
  const src =
    cases.map((c, i) => `${callees[i % callees.length]}(${quotes[i % quotes.length]}${c.name}${quotes[i % quotes.length]}, () => {});`).join('\n') + '\n';
  const expected = cases.flatMap((c, i) => c.ids.map((id) => ({ id, line: i + 1, kind: c.kind })));
  assert.ok(['environment', 'property', 'example'].every((k) => expected.some((e) => e.kind === k)));

  const matches = scanTestFile(src, 'tools/sample/test/generated.test.ts');
  assert.deepStrictEqual(
    matches.map((m) => ({ id: m.id, line: m.line, kind: (m as TestIdMatch & { kind?: string }).kind })),
    expected,
  );
});

test('REQ-BLD-037 REQ-GOV-070: parseRfcs and runTrace fail closed on malformed YAML frontmatter instead of silently defaulting to Proposed', (t) => {
  // Positive control: valid YAML frontmatter RFC parses with its real status and passes runTrace cleanly
  const validRoot = makeRepo(t, {
    rfcs: {
      '0001-valid-yaml.md': yamlRfc('0001', 'Accepted', 'Valid YAML RFC', [['REQ-TST-001', 'The tool shall validate frontmatter. [example]']]),
    },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "import test from 'node:test';\ntest('REQ-TST-001 valid yaml coverage', () => {});\n",
    },
  });
  const validParsed = parseRfcs(validRoot);
  assert.strictEqual(validParsed.length, 1);
  assert.strictEqual(validParsed[0].status, 'Accepted');
  const validTrace = runTrace({ root: validRoot, write: false });
  assert.strictEqual(validTrace.exitCode, 0, validTrace.stderr);
  assert.strictEqual(validTrace.findings.length, 0);

  // Negative control 1: malformed LF YAML frontmatter (unquoted rfc + comment carrying hostile canary)
  const CANARY = 'SYNTHETIC_TRACE_YAML_CANARY_8842';
  const malformedYaml = [
    '---',
    'rfc: 0001',
    `# disallowed comment ${CANARY}`,
    'status: Accepted',
    '---',
    '',
    '# RFC-0001: Malformed YAML RFC',
    '',
    '## Summary',
    '',
    'Fixture summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    '| REQ-TST-001 | Active requirement under malformed frontmatter. [example] | v0.0 |',
    '',
  ].join('\n');

  const badLfRoot = makeRepo(t, {
    rfcs: { '0001-malformed-yaml.md': malformedYaml },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "import test from 'node:test';\ntest('REQ-TST-001 malformed yaml coverage', () => {});\n",
    },
  });
  const badLfRes = runTrace({ root: badLfRoot, write: false });
  assert.strictEqual(
    badLfRes.exitCode,
    1,
    `malformed LF YAML frontmatter must fail closed with exitCode 1, got ${badLfRes.exitCode} stderr=${badLfRes.stderr}`,
  );
  assert.ok(badLfRes.findings.length > 0, 'malformed LF YAML frontmatter must emit at least one finding');
  const lfFinding = badLfRes.findings.find(
    (f) => f.message.includes('rfcs/0001-malformed-yaml.md') && /frontmatter|yaml|schema/i.test(`${f.message} ${f.action}`),
  );
  assert.ok(lfFinding !== undefined, `expected finding naming rfcs/0001-malformed-yaml.md and frontmatter error, got ${JSON.stringify(badLfRes.findings)}`);
  assert.ok(lfFinding.action.length > 0, 'finding must include actionable remediation');
  assert.match(badLfRes.stderr, /Action:/);
  assert.strictEqual(badLfRes.stderr.includes(CANARY), false, `stderr must not echo raw untrusted frontmatter payload: ${badLfRes.stderr}`);
  assert.strictEqual(badLfRes.stderr.includes(badLfRoot), false, `stderr must not leak absolute repo root path: ${badLfRes.stderr}`);

  // Negative control 2: CRLF malformed YAML frontmatter (unclosed block on Implemented RFC that must not downgrade to Proposed)
  const unclosedCrlfYaml = [
    '---',
    'rfc: "0002"',
    'status: Implemented',
    `unknown_key: "${CANARY}"`,
    '',
    '# RFC-0002: Unclosed YAML RFC',
    '',
    '## Summary',
    '',
    'Fixture summary.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    '| REQ-IMP-001 | Implemented requirement under unclosed frontmatter. [example] | v0.0 |',
    '',
  ].join('\r\n');

  const badCrlfRoot = makeRepo(t, {
    rfcs: { '0002-unclosed-yaml.md': unclosedCrlfYaml },
    files: {
      'tools/sample/package.json': '{"name":"@test/sample","private":true}\n',
      'tools/sample/test/a.test.ts': "import test from 'node:test';\ntest('REQ-IMP-001 unclosed yaml coverage', () => {});\n",
    },
  });
  const badCrlfRes = runTrace({ root: badCrlfRoot, write: false });
  assert.strictEqual(
    badCrlfRes.exitCode,
    1,
    `unclosed CRLF YAML frontmatter must fail closed with exitCode 1, got ${badCrlfRes.exitCode} stderr=${badCrlfRes.stderr}`,
  );
  assert.ok(badCrlfRes.findings.length > 0, 'unclosed CRLF YAML frontmatter must emit at least one finding');
  const crlfFinding = badCrlfRes.findings.find(
    (f) => f.message.includes('rfcs/0002-unclosed-yaml.md') && /frontmatter|yaml|schema/i.test(`${f.message} ${f.action}`),
  );
  assert.ok(crlfFinding !== undefined, `expected finding naming rfcs/0002-unclosed-yaml.md and frontmatter error, got ${JSON.stringify(badCrlfRes.findings)}`);
  assert.ok(crlfFinding.action.length > 0);
  assert.strictEqual(badCrlfRes.stderr.includes(CANARY), false, `stderr must not echo raw untrusted frontmatter payload: ${badCrlfRes.stderr}`);
  assert.strictEqual(badCrlfRes.stderr.includes(badCrlfRoot), false, `stderr must not leak absolute repo root path: ${badCrlfRes.stderr}`);
});
