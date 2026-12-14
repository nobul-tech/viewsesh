// Property tests of Claude Code transcript identity over generated inputs
// (RFC-0003 REQ-ING-013, test plan row "Property tests over generated
// inputs": generated `sessionId` and `agentId` multisets, ties included,
// give the most-named value, the smallest in byte order on a tie), with
// REQ-ING-032 (each record keeps its own values) checked on the same inputs.
//
// Inputs come from the seeded `Rng` of the fixture generators, so every run
// sees the same cases; each assertion names its seed and case index. The
// expected identity is computed here from the generated multiset alone
// (RFC-0008 REQ-BLD-098): the largest count, then the smallest value by
// `Buffer.compare` of its UTF-8 bytes on a tie.
//
// Run: node --test packages/core/test/ingest-identity-properties.test.ts

import assert from 'node:assert/strict';
import test from 'node:test';

import { Rng } from '../../../fixtures/synthetic/generators/lib/rng.ts';
import { claudeCodeAdapter } from '../src/index.ts';

const UTF8 = new TextEncoder();
const CASES = 300;
const CWD = '/synthetic/viewsesh-fixture/property';
const FIXED_SESSION = 'property-session';

// Value fragments. Code points at or above U+E000 in the Basic Multilingual
// Plane sort after a supplementary code point in UTF-16 code-unit order but
// before it in UTF-8 byte order, so ties among them separate the two orders.
// Lone surrogates are left out: they have no UTF-8 form.
const FRAGMENTS = ['a', 'b', 'z', '0', '\u{E9}', '\u{3B1}', '\u{E000}', '\u{FF61}', '\u{FFFD}', '\u{10000}', '\u{1F600}', '\u{10FFFD}'];
const BMP_HIGH = '\u{FF61}';
const ASTRAL = '\u{1F600}';

type Field = 'sessionId' | 'agentId';
type Line = { value: string | null; text: string };
type Generated = { values: string[]; counts: Map<string, number>; lines: Line[]; trap: boolean };

/** The value a multiset gives by REQ-ING-013: most named, then smallest UTF-8 bytes; null when empty. */
function expectedDominant(counts: ReadonlyMap<string, number>): string | null {
  let best: string | null = null;
  let bestN = 0;
  for (const [v, n] of counts) {
    const better = n > bestN || (n === bestN && best !== null && Buffer.compare(Buffer.from(v, 'utf8'), Buffer.from(best, 'utf8')) < 0);
    if (better) [best, bestN] = [v, n];
  }
  return best;
}

function genValue(rng: Rng, taken: ReadonlySet<string>): string {
  for (;;) {
    const n = rng.range(1, 3);
    let v = 'v-';
    for (let i = 0; i < n; i += 1) v += rng.pick(FRAGMENTS);
    if (!taken.has(v)) return v;
  }
}

function shuffle<T>(rng: Rng, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = rng.int(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * One generated Claude Code file for case `index`: case 0 names no value,
 * case 1 one value, every third case from 3 on a top tie between two values
 * that differ only in a final U+FF61 or U+1F600, and the rest random
 * multisets of up to five values, half of them with a forced top tie.
 */
function generate(seed: string, index: number, field: Field): Generated {
  const rng = new Rng(`${seed}/${index}`);
  const k = index === 0 ? 0 : index === 1 ? 1 : rng.range(1, 5);
  const values: string[] = [];
  const taken = new Set<string>();
  for (let i = 0; i < k; i += 1) {
    const v = genValue(rng, taken);
    taken.add(v);
    values.push(v);
  }
  const counts = new Map<string, number>(values.map((v) => [v, rng.range(1, 4)]));
  const trap = index >= 3 && index % 3 === 0;
  if (trap) {
    const stem = `v-${rng.pick(FRAGMENTS)}`;
    const [hi, astral] = [`${stem}${BMP_HIGH}`, `${stem}${ASTRAL}`];
    const top = Math.max(0, ...counts.values()) + rng.range(0, 1);
    for (const v of [hi, astral]) {
      counts.delete(v);
      values.push(v);
    }
    counts.set(astral, Math.max(top, 1));
    counts.set(hi, Math.max(top, 1));
  } else if (values.length >= 2 && rng.int(2) === 0) {
    const [a, b] = [values[0], values[1 + rng.int(values.length - 1)]];
    const top = Math.max(...counts.values());
    counts.set(a, top);
    counts.set(b, top);
  }
  const slots: (string | null)[] = [];
  for (const [v, n] of counts) for (let i = 0; i < n; i += 1) slots.push(v);
  for (let i = rng.range(0, 3); i > 0; i -= 1) slots.push(null);
  if (slots.length === 0) slots.push(null);
  const lines = shuffle(rng, slots).map((value, j): Line => {
    const isUser = rng.int(2) === 0;
    const rec: Record<string, unknown> = {
      type: isUser ? 'user' : 'assistant',
      uuid: `property-${index}-${j}`,
      timestamp: '2000-01-01T00:00:00.000Z',
      cwd: CWD,
      isSidechain: field === 'agentId',
      message: { role: isUser ? 'user' : 'assistant', content: 'lorem ipsum' },
    };
    if (field === 'agentId') rec.sessionId = FIXED_SESSION;
    if (value !== null) rec[field] = value;
    return { value, text: JSON.stringify(rec) };
  });
  return { values: [...counts.keys()], counts, lines, trap };
}

/** The counts as ASCII text, every other code point written `\u{X}`, so messages show invisible code points. */
function show(counts: ReadonlyMap<string, number>): string {
  const esc = (s: string) => [...s].map((c) => ((c.codePointAt(0) as number) < 0x80 ? c : `\\u{${(c.codePointAt(0) as number).toString(16)}}`)).join('');
  return [...counts].map(([v, n]) => `${esc(v)}x${n}`).join(' ');
}

function parse(lines: readonly Line[]) {
  return claudeCodeAdapter.parseBytes(UTF8.encode(lines.map((l) => `${l.text}\n`).join('')));
}

test('REQ-ING-013, REQ-ING-032 property: generated sessionId multisets, ties included, give the most-named sessionId, the smallest in UTF-8 byte order on a tie, and each record keeps its own sessionId', () => {
  const seed = 'REQ-ING-013/sessionId';
  let [ties, traps, empties] = [0, 0, 0];
  for (let i = 0; i < CASES; i += 1) {
    const g = generate(seed, i, 'sessionId');
    const want = expectedDominant(g.counts);
    const top = Math.max(0, ...g.counts.values());
    if ([...g.counts.values()].filter((n) => n === top).length > 1) ties += 1;
    if (g.trap) traps += 1;
    if (want === null) empties += 1;
    const parsed = parse(g.lines);
    const where = `seed ${seed} case ${i} (counts ${show(g.counts)})`;
    assert.equal(parsed.identity, want === null ? null : `claude-code:${want}:main`, `${where}: identity`);
    assert.equal(parsed.sessionNativeId, want, `${where}: session native ID`);
    assert.equal(parsed.records.length, g.lines.length, `${where}: one record per line`);
    for (const [j, l] of g.lines.entries()) assert.equal(parsed.records[j].sessionId, l.value, `${where}: record ${j + 1} keeps its own sessionId`);
  }
  assert.ok(
    ties >= CASES / 4 && traps >= CASES / 4 && empties >= 1,
    `seed ${seed}: the cases include ties (${ties}), UTF-16 traps (${traps}) and an empty multiset (${empties})`,
  );
});

test('REQ-ING-013, REQ-ING-032 property: generated agentId multisets on sidechain records, ties included, give the most-named agentId, the smallest in UTF-8 byte order on a tie, and each record keeps its own agentId', () => {
  const seed = 'REQ-ING-013/agentId';
  let [ties, traps, empties] = [0, 0, 0];
  for (let i = 0; i < CASES; i += 1) {
    const g = generate(seed, i, 'agentId');
    const want = expectedDominant(g.counts);
    const top = Math.max(0, ...g.counts.values());
    if ([...g.counts.values()].filter((n) => n === top).length > 1) ties += 1;
    if (g.trap) traps += 1;
    if (want === null) empties += 1;
    const parsed = parse(g.lines);
    const where = `seed ${seed} case ${i} (counts ${show(g.counts)})`;
    assert.equal(parsed.identity, `claude-code:${FIXED_SESSION}:${want ?? 'sidechain'}`, `${where}: identity`);
    assert.equal(parsed.sessionNativeId, FIXED_SESSION, `${where}: session native ID`);
    assert.equal(parsed.records.length, g.lines.length, `${where}: one record per line`);
    g.lines.forEach((l, j) => {
      assert.equal(parsed.records[j].agentId, l.value, `${where}: record ${j + 1} keeps its own agentId`);
      assert.equal(parsed.records[j].sessionId, FIXED_SESSION, `${where}: record ${j + 1} keeps its own sessionId`);
    });
  }
  assert.ok(
    ties >= CASES / 4 && traps >= CASES / 4 && empties >= 1,
    `seed ${seed}: the cases include ties (${ties}), UTF-16 traps (${traps}) and an empty multiset (${empties})`,
  );
});
