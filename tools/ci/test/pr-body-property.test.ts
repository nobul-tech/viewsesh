// Property test for the shared PR-body parser (RFC-0016 REQ-DLV-010, tagged
// [property]; RFC-0008 REQ-BLD-137 names it `REQ-DLV-010 property: ...`):
// over deterministically generated bodies, every check that reads a PR body
// reads the same sections, fields and entries as tools/ci/src/pr-body.ts, and
// the comparison names any consumer that does not. Specification until
// RFC-0016 lands: mission 65ce-12-2's shared contract v1.1, section 9.7. The
// generator and the comparison live in ./pr-body-consumers.ts.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parseComplianceVerdicts, parseDocReviewVerdicts } from '../../md-lint/src/pr-review-check.ts';
import { parsePrBody, REQUIRED_SECTIONS, stripHtmlComments } from '../src/pr-body.ts';
import { cleanEnv, REPO_ROOT, tempDir } from './git-fixture.ts';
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

test('REQ-DLV-010 property: metadata and provenance agree on field presence across generated mixed fences', (t) => {
  const file = path.join(tempDir(t, 'viewsesh-fields-'), 'body.md');
  const env = cleanEnv();
  delete env.GITHUB_EVENT_PATH;
  const seen = new Set<string>();
  for (const { body } of generateBodies(BODY_COUNT)) {
    const { depends, sessions } = parsePrBody(body);
    assert.ok(!depends.includes('invalid') && !sessions.includes('short'), `parser read fenced fields in\n${body}`);
    // Run both CLI modes once per combination of present fields.
    const fields = [depends.length > 0, sessions.length > 0];
    const key = fields.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    fs.writeFileSync(file, body);
    for (const mode of [[], ['--provenance-only']]) {
      const args = [path.join(REPO_ROOT, 'tools/ci/src/pr-metadata.ts'), '--body-file', file, ...mode];
      const { status, stderr } = spawnSync(process.execPath, args, { encoding: 'utf8', env });
      const label = `pr-metadata ${mode.join(' ')} reading Depends on: and Agent-Session: in\n${body}\n${stderr}`;
      assert.ok(status === 0 || status === 1, label);
      assert.deepEqual(
        ['Depends on:', 'Agent-Session:'].map((name) => !stderr.includes(`missing ${name} field`)),
        fields,
        label,
      );
      assert.doesNotMatch(stderr, /"invalid"|"short"/, label);
      if (mode.length > 0) assert.equal(status, fields.every(Boolean) ? 0 : 1, label);
    }
  }
  assert.equal(seen.size, 4);
});

test('REQ-DLV-010 property: review readers treat a shorter or different fence inside a block as literal text', () => {
  for (const ch of ['~', '`']) {
    for (const width of [4, 5, 6]) {
      const fence = ch.repeat(width);
      for (const inner of [fence.slice(1), (ch === '~' ? '`' : '~').repeat(width)]) {
        const doc = ['## Doc review', fence, 'FILE: docs/a.md', inner, 'VERDICT: fixed', fence].join('\n');
        const compliance = ['## Compliance review', fence, 'VERDICT: pass', inner, '### literal', 'TARGET: branch', 'AUTHORITIES: RFC-0016', fence].join('\n');
        assert.deepEqual(
          { docs: [...parseDocReviewVerdicts(doc)], blocks: parseComplianceVerdicts(compliance) },
          { docs: [['docs/a.md', 'fixed']], blocks: [{ verdict: 'pass', target: 'branch', authorities: 'RFC-0016' }] },
          `doc-review FILE and VERDICT in\n${doc}\ncompliance block in\n${compliance}`,
        );
      }
    }
  }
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
