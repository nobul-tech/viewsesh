// Dual-format YAML frontmatter and legacy RFC parsing tests for tools/governance/src/trace.ts
// (RFC-0040 REQ-GOV-070; TC-0040-02).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parseRfcs } from '../src/trace.ts';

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
