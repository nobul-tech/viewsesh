// Decision log schema, all-or-nothing supersession chain, placeholder detection,
// and unified linear O(n) countSentences() grammar & ReDoS tests
// (RFC-0040 REQ-GOV-051, REQ-GOV-070; D8efc-001, D1062-005; TC-0040-02).

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { countSentences, isPlaceholderText, parseDecisions } from '../src/decisions.ts';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from './prop-seed.ts';

function buildDecisionsMd(rows: ReadonlyArray<readonly [string, string, string, string, string, string, string]>): string {
  const lines = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
    ...rows.map((r) => `| ${r.join(' | ')} |`),
    '',
  ];
  return lines.join('\n');
}

const PRE_CUTOFF_ROW: readonly [string, string, string, string, string, string, string] = [
  'D7141-001',
  'Project name is viewsesh.',
  '2026-12-08',
  'commander',
  'founding prompt',
  '',
  '',
];

const CUTOFF_ROW: readonly [string, string, string, string, string, string, string] = [
  'D8efc-001',
  'Add rationale and all-or-nothing superseded_by columns.',
  '2026-12-25',
  'commander',
  'session 8efc',
  'Recording concise rationale and single-target supersession keeps every decision active status unambiguous.',
  '',
];

test('REQ-GOV-051 property: valid generated decision logs with grandfathered pre-D8efc-001 rows and valid all-or-nothing chains pass', () => {
  const DEFAULT_SEED = 0x0040_0051;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    // Placeholder blocklist positive and negative checks
    const placeholders = ['none', 'None.', '- none', '* N/A.', 'na', 'TBD', 'todo', 'Fix Later.', 'pending', 'WIP', '-', '--', '---', '...', '   '];
    for (const p of placeholders) {
      assert.equal(isPlaceholderText(p), true, `expected placeholder ${JSON.stringify(p)} to be detected`);
    }
    assert.equal(isPlaceholderText('Single canonical source prevents silent ledger drift across checks.'), false);
    assert.equal(isPlaceholderText('None — historical backfill preserving existing obligations.'), false);

    const rows: Array<readonly [string, string, string, string, string, string, string]> = [
      PRE_CUTOFF_ROW,
      ['D7141-050', 'Legacy pre-cutoff decision backfilled.', '2026-12-08', 'commander', 'founding prompt', '', 'D2ffd-001'],
      CUTOFF_ROW,
      [
        'D2ffd-001',
        'Retire manual CSV shadow ledgers.',
        '2026-12-27',
        'commander',
        'session 2ffd',
        'Shadow CSV files drifted immediately and carried zero agent visibility. Compiled indexes eliminate drift.',
        '',
      ],
    ];

    // Generate 24 valid post-D8efc-001 rows including cross-day and same-day valid supersession chains
    for (let i = 1; i <= 24; i += 1) {
      const id = `D1062-${String(i).padStart(3, '0')}`;
      const day = String(27 + Math.floor((i - 1) / 12)).padStart(2, '0');
      const sentenceCount = (i % 3) + 1;
      const rationale =
        sentenceCount === 1
          ? `Policy ruling ${i} keeps governance artifacts deterministic across every platform.`
          : sentenceCount === 2
            ? `Policy ruling ${i} keeps v0.0 tooling concise at 34.9 KB. Automated checks validate merge.yml and progress.ts.`
            : `Policy ruling ${i} covers e.g. frontmatter and i.e. indexes. Verification runs offline. Retests confirm parity.`;
      // Chain odd rows within same day to next row (same date, oldIndex < newIndex), and row 6 across days to row 13
      const supersededBy = i === 6 ? 'D1062-013' : i % 4 === 1 && i < 24 ? `D1062-${String(i + 1).padStart(3, '0')}` : '';
      rows.push([id, `Generated governance decision ${i}.`, `2026-12-${day}`, 'commander', `session 1062 #${i}`, rationale, supersededBy]);
    }

    const content = buildDecisionsMd(rows);
    const res = parseDecisions(content, 'docs/decisions.md');
    assert.equal(res.ok, true, `expected valid decision log to pass, got diagnostics: ${JSON.stringify(res.diagnostics)}`);
    assert.equal(res.diagnostics.length, 0);
    assert.equal(res.rows.length, rows.length);
    assert.equal(res.rows[0].id, 'D7141-001');
    assert.equal(res.rows[0].rationale, '');
    assert.equal(res.rows[1].supersededBy, 'D2ffd-001');
    assert.equal(res.rows[2].id, 'D8efc-001');
    assert.equal(res.rows[2].line, 7);

    // 100 seeded valid generated decision logs with pre-cutoff rows, post-cutoff 1..3 sentence rationales, valid forward chains, and LF/CRLF
    const validPostDates = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];
    const rationaleFragments = [
      'Deterministic offline indexing keeps every governance view aligned across v0.0 tools.',
      'Canonical records stay compact at 34.9 KB while checking progress.ts and merge.yml cleanly.',
      'Shared schemas cover e.g. frontmatter and i.e. derived indexes without duplication.',
      'Automated checks validate [spec](docs/rfc.md) and `a.b.c!` reliably on every OS.',
    ];
    for (let trial = 0; trial < 100; trial += 1) {
      let sidNum = 0x1000 + ((prop.nextInt(0, 0x7fff) + trial * 31) % 0x7fff);
      if (sidNum === 0x7141 || sidNum === 0x8efc) sidNum += 1;
      const sid4 = sidNum.toString(16).padStart(4, '0');
      const preCount = prop.nextInt(1, 3);
      const postCount = prop.nextInt(3, 7);
      const trialRows: Array<[string, string, string, string, string, string, string]> = [];

      for (let p = 0; p < preCount; p += 1) {
        const preId = `D7141-${String(10 + p).padStart(3, '0')}`;
        const preDay = String(1 + p).padStart(2, '0');
        const preRat = prop.nextInt(0, 1) === 0 ? '' : 'Grandfathered pre-cutoff rationale note with sufficient clarity.';
        trialRows.push([preId, `Pre-cutoff decision ${trial}-${p}.`, `2026-12-${preDay}`, 'commander', `session 7141 #${p}`, preRat, '']);
      }
      trialRows.push([...CUTOFF_ROW]);

      let dateCursor = 0;
      const postIds: string[] = [];
      for (let q = 0; q < postCount; q += 1) {
        const id = `D${sid4}-${String(q + 1).padStart(3, '0')}`;
        postIds.push(id);
        dateCursor = Math.min(validPostDates.length - 1, dateCursor + prop.nextInt(0, 1));
        const sentenceCount = prop.nextInt(1, 3);
        const pickedSentences: string[] = [];
        for (let s = 0; s < sentenceCount; s += 1) pickedSentences.push(prop.pick(rationaleFragments));
        trialRows.push([
          id,
          `Seeded governance decision ${trial}-${q}.`,
          validPostDates[dateCursor],
          prop.pick(['commander', 'session commander']),
          `session ${sid4} #${q + 1}`,
          pickedSentences.join(' '),
          '',
        ]);
      }

      // Add valid forward-only supersession links (strictly later row with >= date)
      if (prop.nextInt(0, 1) === 1 && preCount > 0) {
        trialRows[0][6] = postIds[prop.nextInt(0, postIds.length - 1)];
      }
      for (let q = 0; q < postCount - 1; q += 1) {
        if (prop.nextInt(0, 2) === 0) {
          const targetIdx = prop.nextInt(q + 1, postCount - 1);
          trialRows[preCount + 1 + q][6] = postIds[targetIdx];
        }
      }

      const md = buildDecisionsMd(trialRows);
      const raw = trial % 2 === 1 ? md.replaceAll('\n', '\r\n') : md;
      const trialRes = parseDecisions(raw, 'docs/decisions.md');
      assert.equal(trialRes.ok, true, `trial ${trial}: expected valid decision log, got ${JSON.stringify(trialRes.diagnostics)}`);
      assert.equal(trialRes.diagnostics.length, 0, `trial ${trial}: expected zero diagnostics`);
      assert.equal(trialRes.rows.length, trialRows.length, `trial ${trial}: row count mismatch`);
    }
  });
});

test('REQ-GOV-051 property: duplicate IDs, schema defects, rationale defects, invalid chains, cycles, and REQ-HRN-108 chars fail with exact diagnostics', () => {
  const DEFAULT_SEED = 0x0040_0052;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    // 1. Duplicate ID must report BOTH exact 1-based line numbers (otherLine and line)
    const dupDoc = buildDecisionsMd([
      PRE_CUTOFF_ROW,
      CUTOFF_ROW,
      ['D2ffd-001', 'First ruling.', '2026-12-27', 'commander', 'session 2ffd', 'First rationale with sufficient length and clarity.', ''],
      ['D2ffd-001', 'Duplicate ruling.', '2026-12-28', 'commander', 'session 1062', 'Second rationale with sufficient length and clarity.', ''],
    ]);
    const dupRes = parseDecisions(dupDoc, 'docs/decisions.md');
    assert.equal(dupRes.ok, false, 'duplicate decision ID must fail');
    assert.ok(dupRes.diagnostics.length > 0, 'duplicate decision ID must produce diagnostic');
    const dupDiag = dupRes.diagnostics.find((d) => d.rowId === 'D2ffd-001');
    assert.ok(dupDiag !== undefined, 'duplicate diagnostic must name rowId D2ffd-001');
    assert.equal(dupDiag.otherLine, 7, 'duplicate diagnostic must report first occurrence line (7)');
    assert.equal(dupDiag.line, 8, 'duplicate diagnostic must report second occurrence line (8)');
    assert.ok(dupDiag.owner.length > 0 && dupDiag.fix.length > 0);

    // 2. Post-D8efc-001 schema, rationale, chain, cycle, and temporal negative controls
    const invalidCases: Array<{ name: string; rows: Array<readonly [string, string, string, string, string, string, string]> }> = [
      {
        name: 'missing rationale post-D8efc-001',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-12-27', 'commander', 'session 2ffd', '', '']],
      },
      {
        name: 'placeholder rationale TBD',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-12-27', 'commander', 'session 2ffd', 'TBD', '']],
      },
      {
        name: 'short rationale under 20 non-whitespace chars',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-12-27', 'commander', 'session 2ffd', 'Too short note.', '']],
      },
      {
        name: '4-sentence rationale post-D8efc-001',
        rows: [
          CUTOFF_ROW,
          [
            'D2ffd-001',
            'Decision text.',
            '2026-12-27',
            'commander',
            'session 2ffd',
            'First sentence is clear. Second sentence adds context. Third sentence explains tradeoffs. Fourth sentence breaches cap.',
            '',
          ],
        ],
      },
      {
        name: 'missing Decision cell post-D8efc-001',
        rows: [CUTOFF_ROW, ['D2ffd-001', '', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', '']],
      },
      {
        name: 'invalid calendar Date 2026-02-30',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-02-30', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', '']],
      },
      {
        name: 'missing By cell',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-12-27', '', 'session 2ffd', 'Valid rationale explaining the decision clearly.', '']],
      },
      {
        name: 'missing Source cell',
        rows: [CUTOFF_ROW, ['D2ffd-001', 'Decision text.', '2026-12-27', 'commander', '', 'Valid rationale explaining the decision clearly.', '']],
      },
      {
        name: 'partial supersession marker',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Old decision.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', 'D2ffd-002 (partial)'],
          ['D2ffd-002', 'New decision.', '2026-12-28', 'commander', 'session 2ffd', 'Valid rationale explaining the replacement clearly.', ''],
        ],
      },
      {
        name: 'multiple IDs in superseded_by',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Old decision.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', 'D2ffd-002, D2ffd-003'],
          ['D2ffd-002', 'New decision A.', '2026-12-28', 'commander', 'session 2ffd', 'Valid rationale explaining replacement A clearly.', ''],
          ['D2ffd-003', 'New decision B.', '2026-12-28', 'commander', 'session 2ffd', 'Valid rationale explaining replacement B clearly.', ''],
        ],
      },
      {
        name: 'dangling superseded_by target',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Old decision.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', 'D9999-999'],
        ],
      },
      {
        name: 'self-loop in superseded_by',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Self loop.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining the decision clearly.', 'D2ffd-001'],
        ],
      },
      {
        name: '2-node cycle in superseded_by',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Cycle A.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining cycle node A clearly.', 'D2ffd-002'],
          ['D2ffd-002', 'Cycle B.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining cycle node B clearly.', 'D2ffd-001'],
        ],
      },
      {
        name: '3-node cycle in superseded_by',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Cycle A.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining cycle node A clearly.', 'D2ffd-002'],
          ['D2ffd-002', 'Cycle B.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining cycle node B clearly.', 'D2ffd-003'],
          ['D2ffd-003', 'Cycle C.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining cycle node C clearly.', 'D2ffd-001'],
        ],
      },
      {
        name: 'temporal violation old.date > new.date',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Older date target.', '2026-12-26', 'commander', 'session 2ffd', 'Valid rationale explaining earlier decision clearly.', ''],
          [
            'D2ffd-002',
            'Newer date superseded by older.',
            '2026-12-28',
            'commander',
            'session 2ffd',
            'Valid rationale explaining later decision clearly.',
            'D2ffd-001',
          ],
        ],
      },
      {
        name: 'same-day reverse order violation',
        rows: [
          CUTOFF_ROW,
          ['D2ffd-001', 'Earlier row.', '2026-12-27', 'commander', 'session 2ffd', 'Valid rationale explaining earlier decision clearly.', ''],
          [
            'D2ffd-002',
            'Later row superseded by earlier same-day row.',
            '2026-12-27',
            'commander',
            'session 2ffd',
            'Valid rationale explaining later decision clearly.',
            'D2ffd-001',
          ],
        ],
      },
    ];

    // 3. REQ-HRN-108 disallowed code points across every cell column
    const hostileChars = ['\u0007', '\u007f', '\u009b', '\u061c', '\u200b', '\u2028', '\u202e', '\u2066', '\ufeff'];
    for (let col = 0; col < 7; col += 1) {
      const ch = hostileChars[col % hostileChars.length];
      const baseRow = ['D2ffd-099', 'Clean decision text.', '2026-12-27', 'commander', 'session 2ffd', 'Clean rationale with more than twenty characters.', ''];
      baseRow[col] = col === 6 ? `D2ffd-100${ch}` : `${baseRow[col]}${ch}`;
      const targetRow: readonly [string, string, string, string, string, string, string] = [
        'D2ffd-100',
        'Successor row.',
        '2026-12-28',
        'commander',
        'session 2ffd',
        'Clean successor rationale with sufficient length.',
        '',
      ];
      invalidCases.push({
        name: `REQ-HRN-108 disallowed char in column ${col}`,
        rows: [CUTOFF_ROW, baseRow as unknown as readonly [string, string, string, string, string, string, string], targetRow],
      });
    }

    for (const tc of invalidCases) {
      const res = parseDecisions(buildDecisionsMd(tc.rows), 'docs/decisions.md');
      assert.equal(res.ok, false, `${tc.name}: expected ok=false`);
      assert.ok(res.diagnostics.length > 0, `${tc.name}: expected at least one diagnostic`);
      for (const d of res.diagnostics) {
        assert.equal(d.file, 'docs/decisions.md');
        assert.ok(d.line >= 1);
        assert.ok(d.owner.length > 0);
        assert.ok(d.fix.length > 0);
        assert.ok(d.message.length > 0);
      }
    }

    // 4. 100 seeded malformed decision-log cases covering duplicates, schema defects, rationale defects, chains, cycles, and disallowed chars
    const badPlaceholders = ['none', 'N/A', 'TBD', 'todo', 'pending', 'WIP', '---', '...'];
    const badDates = ['2025-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '2026-00-10', 'invalid-date'];
    for (let trial = 0; trial < 100; trial += 1) {
      let sidNum = 0x2000 + ((prop.nextInt(0, 0x6fff) + trial * 19) % 0x6fff);
      if (sidNum === 0x7141 || sidNum === 0x8efc) sidNum += 1;
      const sid4 = sidNum.toString(16).padStart(4, '0');
      const kind = trial % 10;
      let md = '';
      let expectedCode: string | undefined;

      if (kind === 0) {
        const dupId = `D${sid4}-001`;
        const padRows = prop.nextInt(0, 2);
        const rows: Array<readonly [string, string, string, string, string, string, string]> = [CUTOFF_ROW];
        rows.push([dupId, 'First copy.', '2026-12-27', 'commander', `session ${sid4}`, 'First copy rationale with clear explanation.', '']);
        for (let p = 0; p < padRows; p += 1) {
          rows.push([`D${sid4}-05${p}`, `Spacer ${p}.`, '2026-12-27', 'commander', `session ${sid4}`, 'Spacer rationale with clear explanation.', '']);
        }
        rows.push([dupId, 'Second copy.', '2026-12-28', 'commander', `session ${sid4}`, 'Second copy rationale with clear explanation.', '']);
        md = buildDecisionsMd(rows);
        expectedCode = 'duplicate-id';
      } else if (kind === 1) {
        const ph = prop.pick(badPlaceholders);
        md = buildDecisionsMd([CUTOFF_ROW, [`D${sid4}-001`, 'Decision text.', '2026-12-27', 'commander', `session ${sid4}`, ph, '']]);
        expectedCode = 'invalid-rationale';
      } else if (kind === 2) {
        const shortText = 'Short '.repeat(prop.nextInt(1, 2)).trim();
        md = buildDecisionsMd([CUTOFF_ROW, [`D${sid4}-001`, 'Decision text.', '2026-12-27', 'commander', `session ${sid4}`, `${shortText}.`, '']]);
        expectedCode = 'short-rationale';
      } else if (kind === 3) {
        const nSentences = prop.nextInt(4, 6);
        const longRat = Array.from({ length: nSentences }, (_, s) => `Sentence number ${s + 1} adds extra detail cleanly.`).join(' ');
        md = buildDecisionsMd([CUTOFF_ROW, [`D${sid4}-001`, 'Decision text.', '2026-12-27', 'commander', `session ${sid4}`, longRat, '']]);
        expectedCode = 'rationale-sentence-count';
      } else if (kind === 4) {
        const badDate = prop.pick(badDates);
        md = buildDecisionsMd([
          CUTOFF_ROW,
          [`D${sid4}-001`, 'Decision text.', badDate, 'commander', `session ${sid4}`, 'Valid rationale with sufficient non-whitespace characters.', ''],
        ]);
        expectedCode = 'invalid-date';
      } else if (kind === 5) {
        const badSup = prop.pick([`D${sid4}-002 (partial)`, `D${sid4}-002, D${sid4}-003`, `D${sid4}-002 and D${sid4}-003`]);
        md = buildDecisionsMd([
          CUTOFF_ROW,
          [`D${sid4}-001`, 'Old ruling.', '2026-12-27', 'commander', `session ${sid4}`, 'Valid rationale with sufficient non-whitespace characters.', badSup],
          [`D${sid4}-002`, 'New ruling.', '2026-12-28', 'commander', `session ${sid4}`, 'Valid successor rationale with clear explanation.', ''],
        ]);
        expectedCode = 'invalid-superseded-by';
      } else if (kind === 6) {
        const selfLoop = prop.nextInt(0, 1) === 0;
        const target = selfLoop ? `D${sid4}-001` : 'D9999-999';
        md = buildDecisionsMd([
          CUTOFF_ROW,
          [`D${sid4}-001`, 'Broken link.', '2026-12-27', 'commander', `session ${sid4}`, 'Valid rationale with sufficient non-whitespace characters.', target],
        ]);
        expectedCode = selfLoop ? 'self-superseded-by' : 'dangling-superseded-by';
      } else if (kind === 7) {
        const cycleLen = prop.nextInt(2, 4);
        const rows: Array<readonly [string, string, string, string, string, string, string]> = [CUTOFF_ROW];
        for (let c = 0; c < cycleLen; c += 1) {
          const curId = `D${sid4}-${String(c + 1).padStart(3, '0')}`;
          const nextId = `D${sid4}-${String(((c + 1) % cycleLen) + 1).padStart(3, '0')}`;
          rows.push([curId, `Cycle node ${c}.`, '2026-12-27', 'commander', `session ${sid4}`, 'Cycle node rationale with sufficient length.', nextId]);
        }
        md = buildDecisionsMd(rows);
        expectedCode = 'superseded-by-cycle';
      } else if (kind === 8) {
        const sameDay = prop.nextInt(0, 1) === 0;
        md = buildDecisionsMd([
          CUTOFF_ROW,
          [
            `D${sid4}-001`,
            'Earlier row.',
            sameDay ? '2026-12-27' : '2026-12-26',
            'commander',
            `session ${sid4}`,
            'Earlier row rationale with clear detail.',
            '',
          ],
          [
            `D${sid4}-002`,
            'Later row pointing backwards.',
            sameDay ? '2026-12-27' : '2026-12-28',
            'commander',
            `session ${sid4}`,
            'Later row rationale with clear detail.',
            `D${sid4}-001`,
          ],
        ]);
        expectedCode = 'temporal-order-violation';
      } else {
        const ch = prop.pick(hostileChars);
        const col = prop.nextInt(0, 7);
        const cells = [
          `D${sid4}-001`,
          'Clean decision text.',
          '2026-12-27',
          'commander',
          `session ${sid4}`,
          'Clean rationale with sufficient non-whitespace length.',
          '',
        ];
        if (col === 7) {
          cells.push(`extra ${ch} payload`);
        } else {
          cells[col] = col === 6 ? `D${sid4}-002${ch}` : `${cells[col]}${ch}`;
        }
        md = [
          '# viewsesh decision log',
          '',
          '| ID | Decision | Date | By | Source | rationale | superseded_by |',
          '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
          `| ${CUTOFF_ROW.join(' | ')} |`,
          `| ${cells.join(' | ')} |`,
          `| D${sid4}-002 | Successor text. | 2026-12-28 | commander | session ${sid4} | Successor rationale with sufficient clarity. | |`,
          '',
        ].join('\n');
        expectedCode = 'disallowed-code-point';
      }

      const res = parseDecisions(md, 'docs/decisions.md');
      assert.equal(res.ok, false, `trial ${trial} (kind ${kind}): expected ok=false`);
      assert.ok(res.diagnostics.length > 0, `trial ${trial} (kind ${kind}): expected diagnostic`);
      assert.ok(
        res.diagnostics.some((d) => d.code === expectedCode),
        `trial ${trial} (kind ${kind}): expected diagnostic code ${expectedCode}, got ${JSON.stringify(res.diagnostics)}`,
      );
      for (const d of res.diagnostics) {
        assert.equal(d.file, 'docs/decisions.md');
        assert.ok(d.line >= 1);
        assert.ok(d.owner.length > 0 && d.fix.length > 0 && d.message.length > 0);
      }
    }
  });
});

test('REQ-GOV-051 property: unified linear O(n) countSentences grammar and 100 KB adversarial ReDoS inputs complete in under 100 ms', () => {
  const DEFAULT_SEED = 0x0040_0053;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    // Exact grammar cases (RFC-0040 Design "Decision and feature schemas", D1062-005)
    const cases: Array<[string, number, string]> = [
      ['', 0, 'empty string'],
      ['   \t\n  ', 0, 'whitespace only'],
      ['Single unpunctuated rationale clause', 1, 'trailing unpunctuated text'],
      ['First sentence. Second sentence.', 2, 'two standard sentences'],
      ['First sentence. Trailing clause without period', 2, 'trailing unpunctuated clause +1'],
      ['Keep `foo.bar! baz?` intact. Second sentence follows.', 2, 'inline code span stripped'],
      ['Read [RFC-0040](docs/rfcs/0040.md) carefully. Next step checks links.', 2, 'markdown link target stripped'],
      ['Summary stayed at 34.9 KB after compaction.', 1, 'decimal number masked'],
      ['Ships in v0.0 and hardens in v1.52 across platforms.', 1, 'version tokens masked'],
      ['Updated merge.yml and progress.ts without touching core.json.', 1, 'dotted filenames masked'],
      ['Use permanent IDs, e.g. D2ffd-001 and i.e. canonical rows, etc. for clarity.', 1, 'e.g., i.e., etc. masked'],
      ['Compare tables vs. cards, incl. headers, cf. RFC-0040.', 1, 'vs., incl., cf. masked'],
      ['He wrote "Keep it simple." Then he shipped it.', 2, 'closing double quote after period'],
      ['Validated all rules (see RFC-0040.) Next step runs checks.', 2, 'closing paren after period'],
      ['Done [verified!] Next check passes.', 2, 'closing bracket after bang'],
      ['One. Two! Three? Four.', 4, 'four sentences with mixed terminators'],
    ];

    for (const [text, expected, label] of cases) {
      assert.equal(countSentences(text), expected, `${label}: expected ${expected} sentences for ${JSON.stringify(text)}`);
    }

    // Property sweep over generated 1..4 sentence combinations mixing every masked construct
    const parts = [
      'Measured 34.9 KB on v0.0 using merge.yml and `a.b.c!`.',
      'Compare e.g. tables vs. cards (see [spec](docs/rfc.md) incl. headers.)',
      'Also covers i.e. progress.ts, etc. and cf. v1.52!',
      'Final clause checks "quoted ends."',
    ];
    for (let count = 1; count <= 4; count += 1) {
      const joined = parts.slice(0, count).join(' ');
      assert.equal(countSentences(joined), count, `generated ${count}-sentence combination`);
      assert.equal(countSentences(`${joined} trailing clause`), count + 1, `generated ${count}-sentence + trailing clause`);
    }

    // 100 seeded multi-sentence strings mixing masked versions, decimals, filenames, abbreviations, code spans, links, and terminators
    const maskedTokens = [
      'v0.0',
      'v1.52',
      '34.9 KB',
      '12.75 ms',
      'merge.yml',
      'progress.ts',
      'core.json',
      'e.g. indexes',
      'i.e. rows',
      'etc. items',
      'vs. ledgers',
      'incl. headers',
      'cf. RFC-0040',
      '`foo.bar! baz?`',
      '[guide](docs/rfcs/0040.md)',
    ];
    const endings = ['.', '!', '?', '."', '.)', '!]'];
    for (let trial = 0; trial < 100; trial += 1) {
      const numSentences = prop.nextInt(1, 5);
      const sentences: string[] = [];
      for (let s = 0; s < numSentences; s += 1) {
        const tokA = prop.pick(maskedTokens);
        const tokB = prop.pick(maskedTokens);
        const end = prop.pick(endings);
        const open = end.endsWith('"') ? '"' : end.endsWith(')') ? '(' : end.endsWith(']') ? '[' : '';
        sentences.push(`${open}Check ${tokA} alongside ${tokB} cleanly${end}`);
      }
      const addTail = prop.nextInt(0, 1) === 1;
      const expected = numSentences + (addTail ? 1 : 0);
      const text = addTail ? `${sentences.join(' ')} trailing unpunctuated note` : sentences.join(' ');
      assert.equal(countSentences(text), expected, `trial ${trial}: expected ${expected} sentences for ${JSON.stringify(text)}`);
    }

    // 100 KB adversarial ReDoS inputs (TC-0040-02): every case must finish in < 100 ms
    const randAlphabet = ['.', '!', '?', '`', '](', 'a', '1', ' '];
    const seededChunks: string[] = [];
    let seededLen = 0;
    while (seededLen < 100_000) {
      const piece = prop.pick(randAlphabet);
      seededChunks.push(piece);
      seededLen += piece.length;
    }
    const adversarial: Array<[string, string]> = [
      ['100 KB dots + a', `${'.'.repeat(100_000)}a`],
      ['100 KB letters + bang', `${'a'.repeat(100_000)}!`],
      ['100 KB digits + a', `${'1'.repeat(100_000)}a`],
      ['100 KB repeated link openers ](', ']('.repeat(50_000)],
      ['100 KB unclosed backticks', '`'.repeat(100_000)],
      ['100 KB seeded mixed punctuation/links/backticks', seededChunks.join('')],
    ];
    for (const [label, payload] of adversarial) {
      const start = performance.now();
      const n = countSentences(payload);
      const elapsedMs = performance.now() - start;
      assert.ok(Number.isInteger(n) && n >= 0, `${label}: expected non-negative integer count`);
      assert.ok(elapsedMs < 100, `${label}: took ${elapsedMs.toFixed(1)} ms (must complete in < 100 ms)`);
    }
  });
});

test('REQ-GOV-050 REQ-GOV-051: parseDecisions enforces exact 7-column header and row width and scans extra cells for REQ-HRN-108 disallowed code points', () => {
  // Positive control: canonical 7-column header and rows pass
  const validDoc = buildDecisionsMd([
    CUTOFF_ROW,
    [
      'D2ffd-001',
      'Keep principles standalone without a decisions principles column.',
      '2026-12-27',
      'commander',
      'session 2ffd',
      'Standalone principles keep always-loaded context compact and unambiguous.',
      '',
    ],
  ]);
  const validRes = parseDecisions(validDoc, 'docs/decisions.md');
  assert.equal(validRes.ok, true, `canonical 7-column decision log must pass: ${JSON.stringify(validRes.diagnostics)}`);
  assert.equal(validRes.diagnostics.length, 0);
  assert.equal(validRes.rows.length, 2);

  // 1. 8-column header containing forbidden principles column must fail closed
  const principlesHeaderDoc = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by | principles |',
    '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- | ---------- |',
    '| D8efc-001 | Add rationale and all-or-nothing superseded_by columns. | 2026-12-25 | commander | session 8efc | Recording concise rationale keeps status unambiguous. | | P20 |',
    '',
  ].join('\n');
  const principlesRes = parseDecisions(principlesHeaderDoc, 'docs/decisions.md');
  assert.equal(principlesRes.ok, false, '8-column header with forbidden principles column must be rejected');
  assert.ok(principlesRes.diagnostics.length > 0, 'forbidden principles header must emit actionable diagnostic');
  for (const d of principlesRes.diagnostics) {
    assert.equal(d.file, 'docs/decisions.md');
    assert.ok(d.line >= 1);
    assert.ok(d.message.length > 0 && d.owner.length > 0 && d.fix.length > 0);
  }

  // 2. 7-column headers with renamed or swapped columns 4-7 must fail closed
  const badHeaders = [
    {
      label: 'By renamed to Author',
      header: '| ID | Decision | Date | Author | Source | rationale | superseded_by |',
    },
    {
      label: 'swapped rationale and superseded_by',
      header: '| ID | Decision | Date | By | Source | superseded_by | rationale |',
    },
    {
      label: 'Source renamed to Origin',
      header: '| ID | Decision | Date | By | Origin | rationale | superseded_by |',
    },
  ];
  for (const tc of badHeaders) {
    const doc = [
      '# viewsesh decision log',
      '',
      tc.header,
      '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
      `| ${CUTOFF_ROW.join(' | ')} |`,
      '',
    ].join('\n');
    const res = parseDecisions(doc, 'docs/decisions.md');
    assert.equal(res.ok, false, `invalid 7-column header (${tc.label}) must be rejected`);
    assert.ok(res.diagnostics.length > 0, `invalid 7-column header (${tc.label}) must emit diagnostic`);
    for (const d of res.diagnostics) {
      assert.equal(d.file, 'docs/decisions.md');
      assert.ok(d.line >= 1);
      assert.ok(d.message.length > 0 && d.owner.length > 0 && d.fix.length > 0);
    }
  }

  // 3. Row with > 7 columns (8 raw cells) must fail with code === 'column-count' and actionable fix
  const extraColDoc = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
    `| ${CUTOFF_ROW.join(' | ')} |`,
    '| D2ffd-001 | Valid decision text. | 2026-12-27 | commander | session 2ffd | Valid rationale with more than twenty non-whitespace characters. | | unexpected extra cell |',
    '',
  ].join('\n');
  const extraColRes = parseDecisions(extraColDoc, 'docs/decisions.md');
  assert.equal(extraColRes.ok, false, 'row with 8 columns must be rejected');
  const colCountDiag = extraColRes.diagnostics.find((d) => d.code === 'column-count' && d.rowId === 'D2ffd-001');
  assert.ok(colCountDiag !== undefined, `expected column-count diagnostic for 8-column row D2ffd-001, got ${JSON.stringify(extraColRes.diagnostics)}`);
  assert.equal(colCountDiag.file, 'docs/decisions.md');
  assert.equal(colCountDiag.line, 6);
  assert.ok(colCountDiag.owner.length > 0 && colCountDiag.fix.length > 0);

  // 4. Disallowed REQ-HRN-108 code point (U+200B) in extra 8th column (col === 7) must emit code === 'disallowed-code-point'
  const extraColHostileDoc = [
    '# viewsesh decision log',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| ---- | ---------- | ------ | ---- | -------- | --------- | ------------- |',
    `| ${CUTOFF_ROW.join(' | ')} |`,
    '| D2ffd-002 | Valid decision text. | 2026-12-27 | commander | session 2ffd | Valid rationale with more than twenty non-whitespace characters. | | extra \u200B hidden |',
    '',
  ].join('\n');
  const hostileRes = parseDecisions(extraColHostileDoc, 'docs/decisions.md');
  assert.equal(hostileRes.ok, false, '8-column row with U+200B in 8th column must be rejected');
  const cpDiag = hostileRes.diagnostics.find((d) => d.code === 'disallowed-code-point' && d.rowId === 'D2ffd-002');
  assert.ok(cpDiag !== undefined, `expected disallowed-code-point diagnostic for U+200B in 8th column, got ${JSON.stringify(hostileRes.diagnostics)}`);
  assert.equal(cpDiag.file, 'docs/decisions.md');
  assert.equal(cpDiag.line, 6);
  assert.match(cpDiag.message, /U\+200B/i);
  assert.ok(cpDiag.owner.length > 0 && cpDiag.fix.length > 0);
  const hostileColDiag = hostileRes.diagnostics.find((d) => d.code === 'column-count' && d.rowId === 'D2ffd-002');
  assert.ok(hostileColDiag !== undefined, 'expected column-count diagnostic alongside disallowed-code-point for 8-column row D2ffd-002');
});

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

test('REQ-GOV-051: missing decision table, clean malformed IDs, and hostile column-0 IDs across both validation loops report line-<n> without echoing raw input or REQ-HRN-108 code points', () => {
  // 1. Missing decision table reports item, reason, owner, and concrete remediation action
  const missingTableRes = parseDecisions('# viewsesh decision log\n\nNo decision table exists in this document.\n', 'docs/decisions.md');
  assert.equal(missingTableRes.ok, false, 'document without a 7-column decision table must fail');
  const missingDiag = missingTableRes.diagnostics.find((d) => d.code === 'missing-decision-table');
  assert.ok(missingDiag !== undefined, `expected missing-decision-table diagnostic, got ${JSON.stringify(missingTableRes.diagnostics)}`);
  assert.equal(missingDiag.file, 'docs/decisions.md');
  assert.equal(missingDiag.line, 1);
  assert.equal(missingDiag.rowId, '(none)');
  assert.match(missingDiag.message, /decision table/i);
  assert.match(missingDiag.message, /docs\/decisions\.md/);
  assert.ok(missingDiag.owner.length > 0);
  assert.match(missingDiag.fix, /restore/i);
  assert.match(missingDiag.fix, /check:refs|governance:sync/i);

  // 2. Clean malformed ID emits invalid-id with rowId === 'line-<n>' and never echoes raw column-0 text
  const cleanMalformedDoc = buildDecisionsMd([
    CUTOFF_ROW,
    [
      'MALFORMED-ID-42',
      'Clean decision text.',
      '2026-12-27',
      'commander',
      'session 1062',
      'Clear rationale with more than twenty non-whitespace characters.',
      '',
    ],
  ]);
  const cleanMalformedRes = parseDecisions(cleanMalformedDoc, 'docs/decisions.md');
  assert.equal(cleanMalformedRes.ok, false, 'malformed decision ID must fail');
  const invalidIdDiag = cleanMalformedRes.diagnostics.find((d) => d.code === 'invalid-id');
  assert.ok(invalidIdDiag !== undefined, `expected invalid-id diagnostic, got ${JSON.stringify(cleanMalformedRes.diagnostics)}`);
  assert.equal(invalidIdDiag.file, 'docs/decisions.md');
  assert.equal(invalidIdDiag.line, 6);
  assert.equal(invalidIdDiag.rowId, 'line-6', `invalid-id rowId must be line-6 instead of raw column-0 text; got ${JSON.stringify(invalidIdDiag.rowId)}`);
  assert.match(invalidIdDiag.message, /line 6/i);
  assert.match(invalidIdDiag.message, /D<sid4>-<nnn>/);
  assert.ok(invalidIdDiag.owner.length > 0);
  assert.match(invalidIdDiag.fix, /D<sid4>-<nnn>/);
  assert.match(invalidIdDiag.fix, /check:refs|governance:sync/i);
  for (const field of [invalidIdDiag.rowId, invalidIdDiag.message, invalidIdDiag.fix, invalidIdDiag.owner]) {
    assert.equal(field.includes('MALFORMED-ID-42'), false, `clean malformed ID must not be echoed in diagnostic field: ${JSON.stringify(field)}`);
  }

  // 3. Hostile column-0 row.id containing REQ-HRN-108 disallowed code points, synthetic email, and host path
  // exercises BOTH validation loops (first loop for schema/rationale defects and second loop for superseded_by defects)
  const hostileCol0Line6 = 'BAD-\u202e\u200b\x1b-alice@example.invalid-/Users/fixture-user/secret';
  const hostileCol0Line7 = 'HOSTILE-\u200b-bob@example.invalid';
  const hostileDoc = buildDecisionsMd([
    CUTOFF_ROW,
    [hostileCol0Line6, '', '2026-02-30', 'commander', 'session 1062', '', 'D9999-999'],
    [
      hostileCol0Line7,
      'Valid decision text.',
      '2026-12-28',
      'commander',
      'session 1062',
      'Valid rationale with more than twenty non-whitespace characters.',
      'D8efc-001 (partial)',
    ],
  ]);
  const hostileIdRes = parseDecisions(hostileDoc, 'docs/decisions.md');
  assert.equal(hostileIdRes.ok, false, 'hostile column-0 IDs must fail');

  const line6Diags = hostileIdRes.diagnostics.filter((d) => d.line === 6);
  const line7Diags = hostileIdRes.diagnostics.filter((d) => d.line === 7);
  for (const requiredCode of ['disallowed-code-point', 'invalid-id', 'missing-decision', 'invalid-date', 'invalid-rationale', 'dangling-superseded-by']) {
    assert.ok(
      line6Diags.some((d) => d.code === requiredCode),
      `expected line-6 diagnostic code ${requiredCode}, got ${JSON.stringify(line6Diags)}`,
    );
  }
  assert.ok(
    line7Diags.some((d) => d.code === 'invalid-superseded-by'),
    `expected line-7 second-loop diagnostic code invalid-superseded-by, got ${JSON.stringify(line7Diags)}`,
  );

  for (const d of line6Diags) {
    assert.equal(d.file, 'docs/decisions.md');
    assert.equal(d.rowId, 'line-6', `line-6 diagnostic ${d.code} must use rowId "line-6", got ${JSON.stringify(d.rowId)}`);
    assert.ok(d.owner.length > 0 && d.message.length > 0 && d.fix.length > 0);
    for (const field of [d.rowId, d.message, d.fix, d.owner]) {
      assert.equal(findDisallowedCodePointInline(field), undefined, `line-6 ${d.code} leaked disallowed code point in ${JSON.stringify(field)}`);
      assert.equal(field.includes('alice@example.invalid'), false, `line-6 ${d.code} echoed synthetic email`);
      assert.equal(field.includes('/Users/fixture-user/secret'), false, `line-6 ${d.code} echoed host path`);
      assert.equal(field.includes('BAD-'), false, `line-6 ${d.code} echoed raw column-0 prefix`);
    }
  }

  for (const d of line7Diags) {
    assert.equal(d.file, 'docs/decisions.md');
    assert.equal(d.rowId, 'line-7', `line-7 diagnostic ${d.code} must use rowId "line-7", got ${JSON.stringify(d.rowId)}`);
    assert.ok(d.owner.length > 0 && d.message.length > 0 && d.fix.length > 0);
    for (const field of [d.rowId, d.message, d.fix, d.owner]) {
      assert.equal(findDisallowedCodePointInline(field), undefined, `line-7 ${d.code} leaked disallowed code point in ${JSON.stringify(field)}`);
      assert.equal(field.includes('bob@example.invalid'), false, `line-7 ${d.code} echoed synthetic email`);
      assert.equal(field.includes('HOSTILE-'), false, `line-7 ${d.code} echoed raw column-0 prefix`);
    }
  }
});

test('REQ-GOV-051, REQ-ISS-005: countSentences returns 0 on punctuation-only zero-content inputs and preserves non-empty controls', () => {
  // Zero-content punctuation-only inputs must return 0 rather than counting standalone terminators.
  assert.equal(countSentences('...'), 0, 'ellipsis-only input must count 0 sentences');
  assert.equal(countSentences('!!! ???'), 0, 'repeated bang/question punctuation must count 0 sentences');
  assert.equal(countSentences('  . . .  '), 0, 'spaced dots without content must count 0 sentences');
  assert.equal(countSentences('"" () []'), 0, 'empty wrappers without content must count 0 sentences');
  assert.equal(countSentences('... Hello.'), 1, 'leading ellipsis before a single sentence must count 1 sentence');

  // Paired clean non-empty controls (1, 2, 3 sentences).
  assert.equal(countSentences('Single clear sentence.'), 1, '1-sentence clean control');
  assert.equal(countSentences('First clear sentence. Second clear sentence!'), 2, '2-sentence clean control');
  assert.equal(countSentences('First sentence. Second sentence? Third sentence.'), 3, '3-sentence clean control');

  // End-to-end parseDecisions() check: post-D8efc-001 row with >= 20 non-whitespace punctuation-only
  // rationale chars must fail with rationale-sentence-count rather than counting 2 sentences.
  const punctOnlyDoc = buildDecisionsMd([
    CUTOFF_ROW,
    ['D2ffd-090', 'Decision with punctuation-only rationale.', '2026-12-27', 'commander', 'session 2ffd', '!!!!!!!!!! ??????????', ''],
  ]);
  const punctRes = parseDecisions(punctOnlyDoc, 'docs/decisions.md');
  assert.equal(punctRes.ok, false, 'punctuation-only rationale must fail parseDecisions()');
  assert.ok(
    punctRes.diagnostics.some((d) => d.code === 'rationale-sentence-count' && d.rowId === 'D2ffd-090'),
    `expected rationale-sentence-count diagnostic for D2ffd-090, got ${JSON.stringify(punctRes.diagnostics)}`,
  );

  // Paired clean 1-sentence rationale row passes parseDecisions().
  const cleanOneSentenceDoc = buildDecisionsMd([
    CUTOFF_ROW,
    [
      'D2ffd-091',
      'Decision with clean one-sentence rationale.',
      '2026-12-27',
      'commander',
      'session 2ffd',
      'Single clear rationale sentence explaining the governance ruling.',
      '',
    ],
  ]);
  const cleanOneSentenceRes = parseDecisions(cleanOneSentenceDoc, 'docs/decisions.md');
  assert.equal(cleanOneSentenceRes.ok, true, `expected clean 1-sentence rationale row to pass, got ${JSON.stringify(cleanOneSentenceRes.diagnostics)}`);
  assert.equal(cleanOneSentenceRes.diagnostics.length, 0);
});
