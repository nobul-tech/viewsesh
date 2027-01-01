// RFC-0040 REQ-GOV-078 tests verifying that governance:sync extracts requirements[id].superseded_by
// strictly from the leading `Superseded by` clause before the first `.`, `(`, or newline
// (RFC-0000 REQ-GOV-026, D1062-001, D2ffd-001).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { runGovernanceSync } from '../src/governance-sync.ts';

const ALL_GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
].join('\n');

type RequirementIndexEntry = {
  active: boolean;
  superseded_by: string[];
};

type GovernanceIndexDoc = {
  requirements: Record<string, RequirementIndexEntry>;
};

function writeRel(base: string, rel: string, content: string): void {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function seedSupersededRepo(t: TestContext, prefix: string, reqRows: ReadonlyArray<{ id: string; text: string }>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

  const activeIds = reqRows.filter((row) => !/^Superseded by\b/i.test(row.text)).map((row) => row.id);

  writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
  writeRel(root, '.gitattributes', `${ALL_GENERATED_GITATTRIBUTES}\n`);
  writeRel(
    root,
    'docs/design-principles.md',
    ['# viewsesh design principles', '', '## Product', '', '- **P1 A viewer anyone can screenshot.** Friendly desktop browser.', ''].join('\n'),
  );
  writeRel(
    root,
    'docs/decisions.md',
    [
      '# viewsesh decision log',
      '',
      '| ID | Decision | Date | By | Source | rationale | superseded_by |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      '| D1000-001 | Accept RFC-0001 alpha specification | 2026-12-20 | commander | commander prompt: "accept alpha" | Establishes baseline alpha requirements. | |',
      '| D1000-002 | Preserve superseded requirement wording (#101) | 2026-12-21 | commander | commander prompt: "preserve superseded wording" | Preserved wording maintains historical auditability. | |',
      '',
    ].join('\n'),
  );
  writeRel(
    root,
    'docs/features.json',
    `${JSON.stringify(
      {
        version: 1,
        features: [
          {
            id: 'F-ALP-001',
            title: 'Alpha baseline feature',
            requirements: activeIds,
            status: 'passing',
            tests: ['tools/alpha/test/alpha.test.ts'],
            note: 'Tracked in #101.',
          },
        ],
      },
      null,
      2,
    )}\n`,
  );

  const testLines = activeIds.map((id) => `test('${id} baseline synthetic coverage', () => {});`);
  writeRel(root, 'tools/alpha/test/alpha.test.ts', `import test from 'node:test';\n${testLines.join('\n')}\n`);

  const rfcLines = [
    '---',
    'rfc: "0001"',
    'status: Accepted',
    'accepted_date: "2026-12-20"',
    'accepted_by: D1000-001',
    'created: "2026-12-20"',
    'version: "1.11"',
    'target:',
    '  - v0.0',
    'description: "Synthetic alpha RFC verifying leading Superseded by clause extraction."',
    'authors:',
    '  - "mission M1000-001 synthetic author"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    '# RFC-0001: Alpha spec',
    '',
    'Versions:',
    '',
    '- v1.11 (2026-12-21, mission M1000-001) synthetic revision superseding frozen rows.',
    '',
    '## Summary',
    '',
    'Synthetic RFC summary for superseded_by leading-clause verification.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...reqRows.map((row) => `| ${row.id} | ${row.text} | v0.0 |`),
    '',
    '## Unresolved questions',
    '',
    'None.',
    '',
  ];
  writeRel(root, 'rfcs/0001-alpha.md', rfcLines.join('\n'));
  writeRel(
    root,
    'rfcs/README.md',
    [
      '# RFCs',
      '',
      '| RFC | Title | Status |',
      '| --- | --- | --- |',
      '| [0001](0001-alpha.md) | Alpha spec | Accepted |',
      '',
      '## Requirement ID ranges',
      '',
      '| Range | RFC |',
      '| --- | --- |',
      '| `REQ-ALP-001` to `099` | 0001 |',
      '',
    ].join('\n'),
  );

  return root;
}

test('REQ-GOV-078 extracts single-successor superseded_by strictly before the first period or opening parenthesis', (t) => {
  const root = seedSupersededRepo(t, 'viewsesh-gov073-single-', [
    { id: 'REQ-ALP-002', text: 'Active successor alpha obligation referencing REQ-ALP-003 (`D1000-002`). [example]' },
    { id: 'REQ-ALP-003', text: 'Unrelated sibling requirement three (`D1000-002`). [example]' },
    { id: 'REQ-ALP-004', text: 'Unrelated sibling requirement four (`D1000-002`). [example]' },
    { id: 'REQ-ALP-005', text: 'Unrelated sibling requirement five (`D1000-002`). [example]' },
    {
      id: 'REQ-ALP-010',
      text: 'Superseded by REQ-ALP-002 (v1.11). Preserved obligation citing REQ-ALP-003, `REQ-ALP-004`, and REQ-ALP-005 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-011',
      text: 'Superseded by REQ-ALP-002 (v1.11, replacing notes on REQ-ALP-004). Preserved body citing REQ-ALP-005 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-012',
      text: 'Superseded by REQ-ALP-002. Preserved sentence after period mentioning REQ-ALP-003 and REQ-ALP-004 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-013',
      text: 'Superseded by RFC-0001 (v1.11). Preserved obligation citing REQ-ALP-003 and REQ-ALP-004 (`D1000-002`). [example]',
    },
  ]);

  const res = runGovernanceSync({ root, check: false });
  assert.equal(res.exitCode, 0, `governance:sync failed unexpectedly: ${res.stderr}`);
  assert.ok(res.compiled !== null, 'expected compiled governance outputs');

  const idx = JSON.parse(res.compiled.governanceIndexJson) as GovernanceIndexDoc;

  assert.equal(idx.requirements['REQ-ALP-002']?.active, true);
  assert.deepEqual(idx.requirements['REQ-ALP-002']?.superseded_by, []);

  assert.equal(idx.requirements['REQ-ALP-010']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-010']?.superseded_by, ['REQ-ALP-002']);

  assert.equal(idx.requirements['REQ-ALP-011']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-011']?.superseded_by, ['REQ-ALP-002']);

  assert.equal(idx.requirements['REQ-ALP-012']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-012']?.superseded_by, ['REQ-ALP-002']);

  assert.equal(idx.requirements['REQ-ALP-013']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-013']?.superseded_by, []);
});

test('REQ-GOV-078 extracts multi-successor superseded_by from leading clause while excluding body and self REQ IDs', (t) => {
  const root = seedSupersededRepo(t, 'viewsesh-gov073-multi-', [
    { id: 'REQ-ALP-002', text: 'Active successor two (`D1000-002`). [example]' },
    { id: 'REQ-ALP-003', text: 'Active successor three (`D1000-002`). [example]' },
    { id: 'REQ-ALP-004', text: 'Unrelated requirement four mentioned only in body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-005', text: 'Active successor five (`D1000-002`). [example]' },
    {
      id: 'REQ-ALP-020',
      text: 'Superseded by `REQ-ALP-005`, REQ-ALP-002 and REQ-ALP-003 (v1.7). Preserved body referencing REQ-ALP-004 and REQ-ALP-020 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-021',
      text: 'Superseded by REQ-ALP-003, REQ-ALP-002. Preserved sentence after period mentioning REQ-ALP-004 and REQ-ALP-005 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-022',
      text: 'superseded by REQ-ALP-022, REQ-ALP-005, and REQ-ALP-002 (v1.8). Preserved text citing REQ-ALP-003 and REQ-ALP-004 (`D1000-002`). [example]',
    },
  ]);

  const res = runGovernanceSync({ root, check: false });
  assert.equal(res.exitCode, 0, `governance:sync failed unexpectedly: ${res.stderr}`);
  assert.ok(res.compiled !== null, 'expected compiled governance outputs');

  const idx = JSON.parse(res.compiled.governanceIndexJson) as GovernanceIndexDoc;

  assert.equal(idx.requirements['REQ-ALP-020']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-020']?.superseded_by, ['REQ-ALP-002', 'REQ-ALP-003', 'REQ-ALP-005']);

  assert.equal(idx.requirements['REQ-ALP-021']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-021']?.superseded_by, ['REQ-ALP-002', 'REQ-ALP-003']);

  assert.equal(idx.requirements['REQ-ALP-022']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-022']?.superseded_by, ['REQ-ALP-002', 'REQ-ALP-005']);
});
