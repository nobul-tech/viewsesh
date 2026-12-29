// Four-status docs/features.json schema validation tests (RFC-0040 REQ-GOV-053; TC-0040-02).

import assert from 'node:assert/strict';
import test from 'node:test';
import { type FeatureSchemaContext, validateFeaturesSchema } from '../src/features-schema.ts';

function makeContext(): FeatureSchemaContext {
  return {
    requirements: new Map([
      ['REQ-TST-001', { rfcStatus: 'Accepted', superseded: false }],
      ['REQ-TST-002', { rfcStatus: 'Implemented', superseded: false }],
      ['REQ-TST-003', { rfcStatus: 'Accepted', superseded: true }],
      ['REQ-TST-004', { rfcStatus: 'Accepted', superseded: false }],
      ['REQ-PRO-001', { rfcStatus: 'Proposed', superseded: false }],
    ]),
    decisions: new Map([
      ['D2ffd-001', { active: true }],
      ['D7141-050', { active: false }],
    ]),
  };
}

function assertInvalidFeature(features: readonly unknown[], ctx: FeatureSchemaContext, expectedFeatureId: string, label: string): void {
  const res = validateFeaturesSchema(features, ctx);
  assert.equal(res.ok, false, `${label}: expected ok=false`);
  assert.ok(res.diagnostics.length > 0, `${label}: expected at least one diagnostic`);
  const matching = res.diagnostics.filter((d) => d.featureId === expectedFeatureId);
  assert.ok(matching.length > 0, `${label}: expected diagnostic naming featureId ${expectedFeatureId}, got ${JSON.stringify(res.diagnostics)}`);
  for (const d of matching) {
    assert.ok(d.owner.length > 0, `${label}: diagnostic must include owner`);
    assert.ok(d.fix.length > 0, `${label}: diagnostic must include fix`);
    assert.ok(d.message.length > 0, `${label}: diagnostic must include message`);
  }
}

test('REQ-GOV-053: validates all four feature statuses including Proposed-only failing features and transitive superseded chains', () => {
  const ctx = makeContext();
  const validFeatures = [
    {
      id: 'F-PAS-001',
      title: 'Active passing feature',
      requirements: ['REQ-TST-001', 'REQ-TST-004'],
      status: 'passing',
      tests: ['tools/governance/test/frontmatter.test.ts'],
    },
    {
      id: 'F-FAI-001',
      title: 'Failing feature on Implemented RFC with tracking issue',
      requirements: ['REQ-TST-002'],
      status: 'failing',
      tests: [],
      note: 'Implementation tracked in #424.',
    },
    {
      id: 'F-FAI-PRO',
      title: 'Failing feature on Proposed RFC without issue reference',
      requirements: ['REQ-PRO-001'],
      status: 'failing',
      tests: [],
      note: 'Awaiting RFC acceptance before opening tracking issue.',
    },
    {
      id: 'F-SUP-001',
      title: 'Superseded feature pointing to active passing feature',
      requirements: ['REQ-TST-003', 'REQ-TST-004'],
      status: 'superseded',
      tests: [],
      supersededBy: ['F-PAS-001'],
    },
    {
      id: 'F-SUP-002',
      title: 'Transitively superseded feature terminating at active feature',
      requirements: ['REQ-TST-004'],
      status: 'superseded',
      tests: [],
      supersededBy: ['F-SUP-001'],
    },
    {
      id: 'F-RET-001',
      title: 'Retired feature with adopted decision and zero active requirements',
      requirements: ['REQ-TST-003'],
      status: 'retired',
      tests: [],
      retiredReason: 'Retired per D2ffd-001 after removing legacy shadow CSV ledgers.',
    },
  ];

  const res = validateFeaturesSchema(validFeatures, ctx);
  assert.equal(res.ok, true, `expected valid 4-status features to pass, got: ${JSON.stringify(res.diagnostics)}`);
  assert.equal(res.diagnostics.length, 0);
  assert.equal(res.entries.length, validFeatures.length);
  assert.deepEqual(
    res.entries.map((e) => e.status),
    ['passing', 'failing', 'failing', 'superseded', 'superseded', 'retired'],
  );
});

test('REQ-GOV-053: rejects unknown status, missing issue note on failing Accepted or Implemented feature, and misplaced status fields', () => {
  const ctx = makeContext();

  assertInvalidFeature([{ id: 'F-BAD-STAT', requirements: ['REQ-TST-001'], status: 'pending', tests: [] }], ctx, 'F-BAD-STAT', 'unknown status');

  assertInvalidFeature(
    [{ id: 'F-FAIL-ACC-NO-NOTE', requirements: ['REQ-TST-001'], status: 'failing', tests: [] }],
    ctx,
    'F-FAIL-ACC-NO-NOTE',
    'failing Accepted feature missing note',
  );

  assertInvalidFeature(
    [{ id: 'F-FAIL-IMP-NO-ISSUE', requirements: ['REQ-TST-002'], status: 'failing', tests: [], note: 'Work in progress without issue number.' }],
    ctx,
    'F-FAIL-IMP-NO-ISSUE',
    'failing Implemented feature missing #<n> in note',
  );

  assertInvalidFeature(
    [{ id: 'F-PAS-SUP', requirements: ['REQ-TST-001'], status: 'passing', tests: ['a.test.ts'], supersededBy: ['F-OTHER'] }],
    ctx,
    'F-PAS-SUP',
    'supersededBy forbidden on passing',
  );

  assertInvalidFeature(
    [{ id: 'F-FAI-SUP', requirements: ['REQ-PRO-001'], status: 'failing', tests: [], supersededBy: ['F-OTHER'] }],
    ctx,
    'F-FAI-SUP',
    'supersededBy forbidden on failing',
  );

  assertInvalidFeature(
    [
      {
        id: 'F-RET-SUP',
        requirements: ['REQ-TST-003'],
        status: 'retired',
        tests: [],
        retiredReason: 'Retired per D2ffd-001 cleanly.',
        supersededBy: ['F-OTHER'],
      },
    ],
    ctx,
    'F-RET-SUP',
    'supersededBy forbidden on retired',
  );

  assertInvalidFeature(
    [{ id: 'F-PAS-RET', requirements: ['REQ-TST-001'], status: 'passing', tests: ['a.test.ts'], retiredReason: 'Retired per D2ffd-001 cleanly.' }],
    ctx,
    'F-PAS-RET',
    'retiredReason forbidden on passing',
  );

  assertInvalidFeature(
    [{ id: 'F-FAI-RET', requirements: ['REQ-PRO-001'], status: 'failing', tests: [], retiredReason: 'Retired per D2ffd-001 cleanly.' }],
    ctx,
    'F-FAI-RET',
    'retiredReason forbidden on failing',
  );

  assertInvalidFeature(
    [
      { id: 'F-ACT', requirements: ['REQ-TST-001'], status: 'passing', tests: ['a.test.ts'] },
      {
        id: 'F-SUP-RET',
        requirements: ['REQ-TST-003'],
        status: 'superseded',
        tests: [],
        supersededBy: ['F-ACT'],
        retiredReason: 'Retired per D2ffd-001 cleanly.',
      },
    ],
    ctx,
    'F-SUP-RET',
    'retiredReason forbidden on superseded',
  );

  // Structural validator negative controls (features-schema.ts: non-object, missing/empty id, requirements, tests, title, note)
  for (const badEntry of [null, 42, ['not-an-object'], 'scalar-entry']) {
    const res = validateFeaturesSchema([badEntry], ctx);
    assert.equal(res.ok, false, `non-object feature entry ${JSON.stringify(badEntry)} must fail`);
    const d = res.diagnostics.find((item) => item.req === 'REQ-BLD-049' && item.field === undefined);
    assert.ok(d !== undefined, `expected structural REQ-BLD-049 diagnostic for non-object entry, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.featureId, undefined);
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /index 0/i);
    assert.match(d.message, /JSON object/i);
    assert.match(d.fix, /features:check/);
  }

  for (const missingIdEntry of [
    { requirements: ['REQ-TST-001'], status: 'failing', tests: [] },
    { id: '   ', requirements: ['REQ-TST-001'], status: 'failing', tests: [] },
    { id: 123, requirements: ['REQ-TST-001'], status: 'failing', tests: [] },
  ]) {
    const res = validateFeaturesSchema([missingIdEntry], ctx);
    assert.equal(res.ok, false, `missing/empty id entry ${JSON.stringify(missingIdEntry)} must fail`);
    const d = res.diagnostics.find((item) => item.req === 'REQ-BLD-049' && item.field === 'id');
    assert.ok(d !== undefined, `expected id structural diagnostic, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.featureId, undefined);
    assert.equal(d.field, 'id');
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /index 0/i);
    assert.match(d.message, /non-empty string "id"/i);
    assert.match(d.fix, /features:check/);
  }

  for (const badReqs of ['REQ-TST-001', [''], [123]]) {
    const res = validateFeaturesSchema([{ id: 'F-BAD-REQS', requirements: badReqs, status: 'failing', tests: [], note: 'Tracked in #1.' }], ctx);
    assert.equal(res.ok, false, `invalid requirements ${JSON.stringify(badReqs)} must fail`);
    const d = res.diagnostics.find((item) => item.featureId === 'F-BAD-REQS' && item.field === 'requirements');
    assert.ok(d !== undefined, `expected requirements structural diagnostic, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.field, 'requirements');
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /F-BAD-REQS/);
    assert.match(d.message, /"requirements".*array/i);
    assert.match(d.fix, /features:check/);
  }

  for (const badTests of ['tools/ex/test/a.test.ts', [42]]) {
    const res = validateFeaturesSchema([{ id: 'F-BAD-TESTS', requirements: ['REQ-PRO-001'], status: 'failing', tests: badTests }], ctx);
    assert.equal(res.ok, false, `invalid tests ${JSON.stringify(badTests)} must fail`);
    const d = res.diagnostics.find((item) => item.featureId === 'F-BAD-TESTS' && item.field === 'tests');
    assert.ok(d !== undefined, `expected tests structural diagnostic, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.field, 'tests');
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /F-BAD-TESTS/);
    assert.match(d.message, /"tests".*array/i);
    assert.match(d.fix, /features:check/);
  }

  {
    const res = validateFeaturesSchema([{ id: 'F-BAD-TITLE', title: 42, requirements: ['REQ-PRO-001'], status: 'failing', tests: [] }], ctx);
    assert.equal(res.ok, false, 'non-string title must fail');
    const d = res.diagnostics.find((item) => item.featureId === 'F-BAD-TITLE' && item.field === 'title');
    assert.ok(d !== undefined, `expected title structural diagnostic, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.field, 'title');
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /F-BAD-TITLE/);
    assert.match(d.message, /"title".*string/i);
    assert.match(d.fix, /features:check/);
  }

  {
    const res = validateFeaturesSchema([{ id: 'F-BAD-NOTE', requirements: ['REQ-PRO-001'], status: 'failing', tests: [], note: ['not-a-string'] }], ctx);
    assert.equal(res.ok, false, 'non-string note must fail');
    const d = res.diagnostics.find((item) => item.featureId === 'F-BAD-NOTE' && item.field === 'note');
    assert.ok(d !== undefined, `expected note structural diagnostic, got ${JSON.stringify(res.diagnostics)}`);
    assert.equal(d.path, 'docs/features.json');
    assert.equal(d.req, 'REQ-BLD-049');
    assert.equal(d.field, 'note');
    assert.ok(d.owner.length > 0);
    assert.match(d.message, /F-BAD-NOTE/);
    assert.match(d.message, /"note".*string/i);
    assert.match(d.fix, /features:check/);
  }
});

test('REQ-GOV-053: rejects invalid superseded chains including self-loops, 2-node and 3-node cycles, missing or retired targets, and unreplaced active requirements', () => {
  const ctx = makeContext();

  assertInvalidFeature(
    [{ id: 'F-SUP-NONE', requirements: ['REQ-TST-003'], status: 'superseded', tests: [] }],
    ctx,
    'F-SUP-NONE',
    'superseded missing supersededBy',
  );

  assertInvalidFeature(
    [{ id: 'F-SUP-EMPTY', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: [] }],
    ctx,
    'F-SUP-EMPTY',
    'superseded empty supersededBy',
  );

  assertInvalidFeature(
    [{ id: 'F-SELF', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-SELF'] }],
    ctx,
    'F-SELF',
    'superseded self-loop',
  );

  assertInvalidFeature(
    [
      { id: 'F-CYC2-A', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-CYC2-B'] },
      { id: 'F-CYC2-B', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-CYC2-A'] },
    ],
    ctx,
    'F-CYC2-A',
    'superseded 2-node cycle',
  );

  assertInvalidFeature(
    [
      { id: 'F-CYC3-A', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-CYC3-B'] },
      { id: 'F-CYC3-B', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-CYC3-C'] },
      { id: 'F-CYC3-C', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-CYC3-A'] },
    ],
    ctx,
    'F-CYC3-A',
    'superseded 3-node cycle',
  );

  assertInvalidFeature(
    [{ id: 'F-SUP-MISS', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-DOES-NOT-EXIST'] }],
    ctx,
    'F-SUP-MISS',
    'superseded target missing',
  );

  assertInvalidFeature(
    [
      { id: 'F-RET-END', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'Retired per D2ffd-001 after deprecation.' },
      { id: 'F-SUP-RET-TGT', requirements: ['REQ-TST-003'], status: 'superseded', tests: [], supersededBy: ['F-RET-END'] },
    ],
    ctx,
    'F-SUP-RET-TGT',
    'superseded target terminates at retired instead of active passing/failing',
  );

  assertInvalidFeature(
    [
      { id: 'F-ACT-PARTIAL', requirements: ['REQ-TST-004'], status: 'passing', tests: ['a.test.ts'] },
      { id: 'F-SUP-UNREPLACED', requirements: ['REQ-TST-001', 'REQ-TST-004'], status: 'superseded', tests: [], supersededBy: ['F-ACT-PARTIAL'] },
    ],
    ctx,
    'F-SUP-UNREPLACED',
    'superseded lists unreplaced active requirement REQ-TST-001',
  );
});

test('REQ-GOV-053: rejects retired features with missing, short, placeholder, or unadopted retiredReason or any active requirement', () => {
  const ctx = makeContext();

  assertInvalidFeature(
    [{ id: 'F-RET-MISSING', requirements: ['REQ-TST-003'], status: 'retired', tests: [] }],
    ctx,
    'F-RET-MISSING',
    'retired missing retiredReason',
  );

  assertInvalidFeature(
    [{ id: 'F-RET-SHORT', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'D2ffd-001' }],
    ctx,
    'F-RET-SHORT',
    'retired reason under 10 non-whitespace chars',
  );

  assertInvalidFeature(
    [{ id: 'F-RET-PLACEHOLDER', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'TBD' }],
    ctx,
    'F-RET-PLACEHOLDER',
    'retired placeholder reason',
  );

  assertInvalidFeature(
    [{ id: 'F-RET-NO-DECISION', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'Retired because no longer needed in product.' }],
    ctx,
    'F-RET-NO-DECISION',
    'retired reason missing D* citation',
  );

  assertInvalidFeature(
    [{ id: 'F-RET-UNKNOWN-D', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'Retired per nonexistent D9999-999 ruling.' }],
    ctx,
    'F-RET-UNKNOWN-D',
    'retired reason citing nonexistent D*',
  );

  assertInvalidFeature(
    [{ id: 'F-RET-INACTIVE-D', requirements: ['REQ-TST-003'], status: 'retired', tests: [], retiredReason: 'Retired per superseded D7141-050 ruling.' }],
    ctx,
    'F-RET-INACTIVE-D',
    'retired reason citing superseded D*',
  );

  assertInvalidFeature(
    [
      {
        id: 'F-RET-ACTIVE-REQ',
        requirements: ['REQ-TST-001'],
        status: 'retired',
        tests: [],
        retiredReason: 'Retired per D2ffd-001 while active requirement remains.',
      },
    ],
    ctx,
    'F-RET-ACTIVE-REQ',
    'retired feature listing active requirement',
  );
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

test('REQ-GOV-053: hostile feature IDs containing REQ-HRN-108 code points, emails, or host paths are sanitized across duplicate and invalid diagnostics', () => {
  const ctx = makeContext();

  // 1. Duplicate entries carrying a hostile id (features-schema.ts:88)
  const hostileDupId = 'F-DUP-\u202e\u200b\x1b-alice@example.invalid-/Users/fixture-user/secret';
  const dupRes = validateFeaturesSchema(
    [
      { id: hostileDupId, requirements: ['REQ-PRO-001'], status: 'failing', tests: [] },
      { id: hostileDupId, requirements: ['REQ-PRO-001'], status: 'failing', tests: [] },
    ],
    ctx,
  );
  assert.equal(dupRes.ok, false, 'duplicate hostile feature IDs must fail');
  assert.ok(dupRes.diagnostics.length > 0, 'duplicate hostile feature IDs must emit diagnostics');
  assert.ok(
    dupRes.diagnostics.some((d) => /duplicate|invalid|id/i.test(d.message) && /features:check/i.test(d.fix)),
    `expected duplicate/invalid ID diagnostic with features:check fix, got ${JSON.stringify(dupRes.diagnostics)}`,
  );
  for (const d of dupRes.diagnostics) {
    assert.equal(d.path, 'docs/features.json');
    assert.ok(d.owner.length > 0 && d.message.length > 0 && d.fix.length > 0);
    for (const field of [d.featureId ?? '', d.message, d.fix, d.owner]) {
      assert.equal(findDisallowedCodePointInline(field), undefined, `duplicate hostile ID leaked REQ-HRN-108 code point in ${JSON.stringify(field)}`);
      assert.equal(field.includes('alice@example.invalid'), false, `duplicate hostile ID echoed synthetic email in ${JSON.stringify(field)}`);
      assert.equal(field.includes('/Users/fixture-user/secret'), false, `duplicate hostile ID echoed host path in ${JSON.stringify(field)}`);
    }
  }

  // 2. Invalid-status entry carrying a hostile id
  const hostileInvalidId = 'F-INV-\u202e\u200b\x1b-bob@example.invalid-/Users/fixture-user/private';
  const invRes = validateFeaturesSchema([{ id: hostileInvalidId, requirements: ['REQ-TST-001'], status: 'bogus', tests: [] }], ctx);
  assert.equal(invRes.ok, false, 'invalid entry with hostile feature ID must fail');
  assert.ok(invRes.diagnostics.length > 0, 'invalid entry with hostile feature ID must emit diagnostics');
  assert.ok(
    invRes.diagnostics.some((d) => /status|invalid|id/i.test(d.message) && /features:check/i.test(d.fix)),
    `expected invalid-status or invalid-ID diagnostic with features:check fix, got ${JSON.stringify(invRes.diagnostics)}`,
  );
  for (const d of invRes.diagnostics) {
    assert.equal(d.path, 'docs/features.json');
    assert.ok(d.owner.length > 0 && d.message.length > 0 && d.fix.length > 0);
    for (const field of [d.featureId ?? '', d.message, d.fix, d.owner]) {
      assert.equal(findDisallowedCodePointInline(field), undefined, `invalid hostile ID leaked REQ-HRN-108 code point in ${JSON.stringify(field)}`);
      assert.equal(field.includes('bob@example.invalid'), false, `invalid hostile ID echoed synthetic email in ${JSON.stringify(field)}`);
      assert.equal(field.includes('/Users/fixture-user/private'), false, `invalid hostile ID echoed host path in ${JSON.stringify(field)}`);
    }
  }
});
