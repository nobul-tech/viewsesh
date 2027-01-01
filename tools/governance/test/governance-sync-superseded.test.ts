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

// The two #477 continuation tests below are examples; they add no [property] proof for REQ-GOV-078.
test('REQ-GOV-078 resolves bare three-digit continuation successors in the leading Superseded by clause to full same-area IDs (#477)', (t) => {
  const root = seedSupersededRepo(t, 'viewsesh-gov078-cont-', [
    { id: 'REQ-ALP-002', text: 'Active successor two (`D1000-002`). [example]' },
    { id: 'REQ-ALP-003', text: 'Active successor three (`D1000-002`). [example]' },
    { id: 'REQ-ALP-005', text: 'Active successor five (`D1000-002`). [example]' },
    { id: 'REQ-ALP-017', text: 'Active successor seventeen (`D1000-002`). [example]' },
    { id: 'REQ-ALP-018', text: 'Active successor eighteen (`D1000-002`). [example]' },
    { id: 'REQ-ALP-024', text: 'Active successor twenty-four (`D1000-002`). [example]' },
    { id: 'REQ-ALP-025', text: 'Active successor twenty-five (`D1000-002`). [example]' },
    { id: 'REQ-ALP-031', text: 'Active successor thirty-one (`D1000-002`). [example]' },
    {
      id: 'REQ-ALP-040',
      text: 'Superseded by REQ-ALP-017, 018, 024 and 025 (v1.11). Preserved body citing REQ-ALP-003 (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-041',
      text: 'Superseded by `REQ-ALP-002`, `003`, and `005` (v1.11). Preserved body (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-042',
      text: 'Superseded by REQ-ALP-031 and 042 (v1.11). Preserved body naming itself (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-043',
      text: 'Superseded by REQ-ALP-002 and 12 follow-ups in 2026 (v1.11). Preserved body (`D1000-002`). [example]',
    },
    {
      id: 'REQ-ALP-044',
      text: 'Superseded by REQ-ALP-003. Preserved body citing REQ-ALP-005, 017 and 018 (`D1000-002`). [example]',
    },
  ]);

  const res = runGovernanceSync({ root, check: false });
  assert.equal(res.exitCode, 0, `governance:sync failed unexpectedly: ${res.stderr}`);
  assert.ok(res.compiled !== null, 'expected compiled governance outputs');
  const idx = JSON.parse(res.compiled.governanceIndexJson) as GovernanceIndexDoc;

  // Negative controls first: counts, years, body continuations and the row's own ID stay out.
  assert.deepEqual(idx.requirements['REQ-ALP-043']?.superseded_by, ['REQ-ALP-002'], 'two- and four-digit numbers are not continuations');
  assert.deepEqual(idx.requirements['REQ-ALP-044']?.superseded_by, ['REQ-ALP-003'], 'continuations in the preserved body are not successors');

  assert.equal(idx.requirements['REQ-ALP-040']?.active, false);
  assert.deepEqual(idx.requirements['REQ-ALP-040']?.superseded_by, ['REQ-ALP-017', 'REQ-ALP-018', 'REQ-ALP-024', 'REQ-ALP-025']);
  assert.deepEqual(idx.requirements['REQ-ALP-041']?.superseded_by, ['REQ-ALP-002', 'REQ-ALP-003', 'REQ-ALP-005']);
  assert.deepEqual(idx.requirements['REQ-ALP-042']?.superseded_by, ['REQ-ALP-031'], 'a continuation naming the row itself is excluded');
});

test('REQ-GOV-078 steps over range ends in the leading Superseded by clause so continuations after a range keep their successors (to, en dash, hyphen, backticked and continuation-started ranges)', (t) => {
  const actives = ['002', '003', '005', '017', '018', '019', '024', '025', '031'];
  const root = seedSupersededRepo(t, 'viewsesh-gov078-range-', [
    ...actives.map((n) => ({ id: `REQ-ALP-${n}`, text: `Active successor ${n} (\`D1000-002\`). [example]` })),
    { id: 'REQ-ALP-049', text: 'Superseded by REQ-ALP-017 to 019, REQ-ALP-024 (v1.11). Preserved body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-050', text: 'Superseded by REQ-ALP-017 to 019, 024 (v1.11). Preserved body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-051', text: 'Superseded by REQ-ALP-017\u2013019 and 025 (v1.11). Preserved body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-052', text: 'Superseded by REQ-ALP-017-019, 031 (v1.11). Preserved body (`D1000-002`). [example]' },
    // `..` stays out: the leading clause ends at the first period (tests above), so `017..019` ends the clause.
    { id: 'REQ-ALP-053', text: 'Superseded by REQ-ALP-017 \u2013 019, 024 (v1.11). Preserved body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-054', text: 'Superseded by `REQ-ALP-017` to `019`, `024` (v1.11). Preserved body (`D1000-002`). [example]' },
    { id: 'REQ-ALP-055', text: 'Superseded by REQ-ALP-002, 017 to 019, 025 (v1.11). Preserved body (`D1000-002`). [example]' },
    {
      id: 'REQ-ALP-056',
      text: 'Superseded by REQ-ALP-017 to 019. Preserved body citing REQ-ALP-003, 005 and 024 (`D1000-002`). [example]',
    },
  ]);

  const res = runGovernanceSync({ root, check: false });
  assert.equal(res.exitCode, 0, `governance:sync failed unexpectedly: ${res.stderr}`);
  assert.ok(res.compiled !== null, 'expected compiled governance outputs');
  const idx = JSON.parse(res.compiled.governanceIndexJson) as GovernanceIndexDoc;

  // Full-ID sanity (passes today): a full ID after the range is a successor.
  const sanity = idx.requirements['REQ-ALP-049']?.superseded_by ?? [];
  assert.ok(sanity.includes('REQ-ALP-017') && sanity.includes('REQ-ALP-024'), `full-ID sanity; got ${JSON.stringify(sanity)}`);
  // Negative control (passes today): continuations in the preserved body after the clause are not successors.
  const body = idx.requirements['REQ-ALP-056']?.superseded_by ?? [];
  assert.ok(body.includes('REQ-ALP-017'), `body control head; got ${JSON.stringify(body)}`);
  for (const id of ['REQ-ALP-003', 'REQ-ALP-005', 'REQ-ALP-024']) {
    assert.ok(!body.includes(id), `body continuation ${id} is not a successor; got ${JSON.stringify(body)}`);
  }

  const cases: ReadonlyArray<{ id: string; label: string; want: readonly string[] }> = [
    { id: 'REQ-ALP-050', label: 'to', want: ['REQ-ALP-017', 'REQ-ALP-024'] },
    { id: 'REQ-ALP-051', label: 'en dash and', want: ['REQ-ALP-017', 'REQ-ALP-025'] },
    { id: 'REQ-ALP-052', label: 'hyphen', want: ['REQ-ALP-017', 'REQ-ALP-031'] },
    { id: 'REQ-ALP-053', label: 'spaced en dash', want: ['REQ-ALP-017', 'REQ-ALP-024'] },
    { id: 'REQ-ALP-054', label: 'backticked to', want: ['REQ-ALP-017', 'REQ-ALP-024'] },
    { id: 'REQ-ALP-055', label: 'continuation-started range', want: ['REQ-ALP-002', 'REQ-ALP-017', 'REQ-ALP-025'] },
  ];
  for (const c of cases) {
    const got = idx.requirements[c.id]?.superseded_by ?? [];
    assert.equal(idx.requirements[c.id]?.active, false, `${c.id} is superseded`);
    for (const want of c.want) {
      assert.ok(got.includes(want), `${c.label} (${c.id}) must keep successor ${want} after the range; got ${JSON.stringify(got)}`);
    }
  }
});

test('REQ-GOV-078 committed governance-index.json records every continuation successor of multi-successor superseded rows (#477)', () => {
  const indexPath = path.resolve(import.meta.dirname, '..', '..', '..', 'docs', 'engineering', 'governance-index.json');
  const idx = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as GovernanceIndexDoc;
  assert.deepEqual(idx.requirements['REQ-BLD-065']?.superseded_by, ['REQ-BLD-117', 'REQ-BLD-118', 'REQ-BLD-124', 'REQ-BLD-125']);
  assert.deepEqual(idx.requirements['REQ-BLD-096']?.superseded_by, ['REQ-BLD-120', 'REQ-BLD-121', 'REQ-BLD-127']);
});
