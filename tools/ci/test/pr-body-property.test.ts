// Property test for the shared PR-body parser (RFC-0016 REQ-DLV-010, tagged
// [property]; RFC-0008 REQ-BLD-137 names it `REQ-DLV-010 property: ...`):
// over deterministically generated bodies, every check that reads a PR body
// reads the same sections, fields and entries as tools/ci/src/pr-body.ts, and
// the comparison names any consumer that does not. Specification until
// RFC-0016 lands: mission 65ce-12-2's shared contract v1.1, section 9.7. The
// generator and the comparison live in ./pr-body-consumers.ts.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePrBody, REQUIRED_SECTIONS, stripHtmlComments } from '../src/pr-body.ts';
import { tempDir } from './git-fixture.ts';
import { type Consumer, compareConsumers, formatDivergence, generateBodies, OPENING_VARIANTS, prBodyConsumers, VARIANT_KINDS } from './pr-body-consumers.ts';

const BODY_COUNT = 420;
const SHOWN = 3;

test('REQ-DLV-010 property: every PR-body consumer reads the sections, fields and entries pr-body.ts finds in generated bodies', (t) => {
  const generated = generateBodies(BODY_COUNT);

  // The generator writes every heading variant for every required section.
  for (const name of REQUIRED_SECTIONS) {
    const used = new Set(generated.map((g) => g.variants.get(name)));
    assert.deepEqual(
      VARIANT_KINDS.filter((kind) => !used.has(kind)),
      [],
      `the generator writes every heading variant of "${name}"`,
    );
  }

  // The module opens exactly the sections whose heading is an exact level-2 line outside fences and comments.
  const misread = generated.flatMap(({ body, variants }) => {
    const sections = parsePrBody(body).sections;
    return REQUIRED_SECTIONS.filter((name) => sections.has(name) !== OPENING_VARIANTS.has(variants.get(name) ?? 'exact')).map(
      (name) => `"## ${name}" written as ${variants.get(name)}: pr-body.ts ${sections.has(name) ? 'opens' : 'misses'} it in\n${body}`,
    );
  });
  assert.deepEqual(misread.slice(0, SHOWN), [], `${misread.length} sections misread`);

  const divergences = compareConsumers(
    generated.map((g) => g.body),
    prBodyConsumers(tempDir(t, 'viewsesh-pr-body-property-')),
  );
  assert.equal(divergences.length, 0, divergences.slice(0, SHOWN).map(formatDivergence).join('\n\n'));
});

// A planted consumer with a heading rule of its own: it opens Test changes
// only at "## Test changes" spelled with this exact letter case, as consumers
// did before RFC-0016 v1.2. The comparison has to report it by name.

const PLANTED = 'planted case-sensitive Test changes reader';

function caseSensitiveTestChanges(body: string): string[] {
  const lines: string[] = [];
  let fence: { ch: string; len: number } | undefined;
  let inSection = false;
  for (const raw of stripHtmlComments(body).split('\r\n').join('\n').split('\n')) {
    const trimmed = raw.trim();
    const ch = trimmed[0];
    let len = 0;
    while ((ch === '`' || ch === '~') && trimmed[len] === ch) len += 1;
    const marker = len >= 3 && ch !== undefined ? { ch, len } : undefined;
    if (fence !== undefined) {
      if (marker !== undefined && marker.ch === fence.ch && marker.len >= fence.len) fence = undefined;
    } else if (marker !== undefined) {
      fence = marker;
    } else if (/^## Test changes(?:[ \t]+#+)?$/.test(trimmed)) {
      inSection = true;
      continue;
    } else if (/^#{1,2}(?:[ \t]|$)/.test(trimmed)) {
      inSection = false;
      continue;
    }
    if (inSection && trimmed !== '') lines.push(trimmed);
  }
  return lines;
}

test('REQ-DLV-010 the consumer comparison reports a planted reader with its own heading rule by name, heading and body', () => {
  const planted: Consumer = {
    name: PLANTED,
    part: 'Test changes',
    read: caseSensitiveTestChanges,
    expect: (body) => (parsePrBody(body).sections.get('Test changes') ?? []).map((line) => line.trim()).filter((line) => line !== ''),
  };
  const divergences = compareConsumers(
    generateBodies(BODY_COUNT).map((g) => g.body),
    [planted],
  );
  assert.ok(divergences.length > 0, 'the planted reader diverges on some generated body');
  for (const d of divergences) {
    const text = formatDivergence(d);
    assert.ok(text.includes(PLANTED), `the report names the consumer:\n${text}`);
    assert.ok(text.includes('Test changes'), `the report names the heading:\n${text}`);
    assert.ok(text.includes(`| ${d.body.split('\n')[0] ?? ''}`), `the report quotes the body:\n${text}`);
  }
  assert.ok(
    divergences.every((d) => /^## (?:test changes|TEST CHANGES)$/m.test(d.body)),
    'the planted reader diverges only where the heading differs from "## Test changes" in letter case',
  );
});
