// Strict RFC YAML frontmatter, zero-dependency parser, and cross-RFC validation tests
// (RFC-0040 REQ-GOV-060, REQ-GOV-061, REQ-GOV-062; TC-0040-02, EX-0040-01).

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findDisallowedCodePoint,
  hasDisallowedCodePoint,
  type ParsedFrontmatter,
  parseFrontmatter,
  type RfcStatus,
  stripDisallowedCodePoints,
} from '../src/frontmatter.ts';
import { type CrossRfcInput, validateCrossRfcs, validateRfcFile } from '../src/rfcs.ts';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from './prop-seed.ts';

function buildValidRfcDoc(opts: {
  rfc: string;
  status: RfcStatus;
  acceptedDate?: string;
  acceptedBy?: string;
  created?: string;
  version?: string;
  targetLines?: string;
  description?: string;
  authorsLines?: string;
  requiresLines?: string;
  supersedesLines?: string;
  supersededByLines?: string;
  title?: string;
  versionsLine?: string;
  eol?: '\n' | '\r\n';
}): string {
  const eol = opts.eol ?? '\n';
  const version = opts.version ?? '1.0';
  const lines = ['---', `rfc: "${opts.rfc}"`, `status: ${opts.status}`];
  if (opts.acceptedDate !== undefined) lines.push(`accepted_date: "${opts.acceptedDate}"`);
  if (opts.acceptedBy !== undefined) lines.push(`accepted_by: ${opts.acceptedBy}`);
  lines.push(
    `created: "${opts.created ?? '2026-12-27'}"`,
    `version: "${version}"`,
    opts.targetLines ?? 'target: v0.0',
    `description: "${opts.description ?? 'Valid plain-text RFC summary description for governance testing.'}"`,
    opts.authorsLines ?? 'authors:\n  - "mission M1062-011 for session commander 1062"',
    opts.requiresLines ?? 'requires: []',
    opts.supersedesLines ?? 'supersedes: []',
    opts.supersededByLines ?? 'superseded_by: []',
    '---',
    '',
    `# RFC-${opts.rfc}: ${opts.title ?? 'Sample governance specification'}`,
    '',
    'Versions:',
    '',
    opts.versionsLine ?? `- v${version} (2026-12-27, mission test) initial specification.`,
    '',
    '## Summary',
    '',
    'Concise summary body.',
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    '| REQ-TST-001 | The tool shall validate governance files. [example] | v0.0 |',
    '',
  );
  return lines.join('\n').replaceAll('\n', eol);
}

function makeParsedFrontmatter(overrides: Partial<ParsedFrontmatter> & { rfc: string; status: RfcStatus }): ParsedFrontmatter {
  const isAcceptedLike = overrides.status === 'Accepted' || overrides.status === 'Implemented';
  return {
    rfc: overrides.rfc,
    status: overrides.status,
    accepted_date: overrides.accepted_date ?? (isAcceptedLike ? '2026-12-28' : undefined),
    accepted_by: overrides.accepted_by ?? (isAcceptedLike ? 'D1062-002' : undefined),
    created: overrides.created ?? '2026-12-27',
    version: overrides.version ?? '1.0',
    target: overrides.target ?? ['v0.0'],
    description: overrides.description ?? 'Valid plain-text RFC summary description for cross-RFC testing.',
    authors: overrides.authors ?? ['mission test'],
    requires: overrides.requires ?? [],
    supersedes: overrides.supersedes ?? [],
    superseded_by: overrides.superseded_by ?? [],
    raw: overrides.raw ?? new Map(),
    keyLines: overrides.keyLines ?? new Map(),
    endLine: overrides.endLine ?? 12,
    bodyStartOffset: overrides.bodyStartOffset ?? 200,
    newline: overrides.newline ?? '\n',
  };
}

function assertHasActionableDiagnostics(
  ok: boolean,
  diagnostics: ReadonlyArray<{ file: string; line?: number; column?: number; message: string; owner: string; fix: string }>,
  label: string,
): void {
  assert.equal(ok, false, `${label}: expected ok=false`);
  assert.ok(diagnostics.length > 0, `${label}: expected at least one diagnostic`);
  for (const d of diagnostics) {
    assert.ok(d.file.length > 0, `${label}: diagnostic must include file`);
    assert.ok(d.message.length > 0, `${label}: diagnostic must include message`);
    assert.ok(d.owner.length > 0, `${label}: diagnostic must include owner`);
    assert.ok(d.fix.length > 0, `${label}: diagnostic must include fix`);
    if (d.line !== undefined) assert.ok(d.line >= 1, `${label}: diagnostic line must be >= 1`);
  }
}

test('REQ-GOV-060 property: valid generated RFC frontmatter headers across all five statuses pass schema and body checks', () => {
  const DEFAULT_SEED = 0x0040_0060;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const statuses: readonly RfcStatus[] = ['Proposed', 'Accepted', 'Implemented', 'Rejected', 'Superseded'];
    const validDates = ['2024-02-29', '2026-12-08', '2026-12-15', '2026-12-27', '2026-12-28'];
    const validVersions = ['0.1', '1.0', '1.8', '2.15', '10.0'];
    const targetVariants: ReadonlyArray<{ raw: string; expected: string[] }> = [
      { raw: 'target: v0.0', expected: ['v0.0'] },
      { raw: 'target: v0.1', expected: ['v0.1'] },
      { raw: 'target: v0.2', expected: ['v0.2'] },
      { raw: 'target:\n  - v0.0\n  - v0.1', expected: ['v0.0', 'v0.1'] },
      { raw: 'target: [v0.0, v0.1, v0.2]', expected: ['v0.0', 'v0.1', 'v0.2'] },
    ];

    for (let i = 0; i < 120; i += 1) {
      const status = statuses[i % statuses.length];
      const rfc = String(100 + i).padStart(4, '0');
      const file = `rfcs/${rfc}-generated.md`;
      const tv = prop.pick(targetVariants);
      const version = prop.pick(validVersions);
      const created = prop.pick(validDates);
      const eol: '\n' | '\r\n' = i % 2 === 0 ? '\n' : '\r\n';

      const includeAcceptance = status === 'Accepted' || status === 'Implemented' || (status === 'Superseded' && i % 2 === 0);
      const acceptedDate = includeAcceptance ? '2026-12-28' : undefined;
      const acceptedBy = includeAcceptance ? `D1062-${String((i % 900) + 1).padStart(3, '0')}` : undefined;

      const desc =
        i === 0 ? 'Ten chars!' : i === 1 ? 'A'.repeat(250) : `Generated RFC ${rfc} summary with escaped \\"quotes\\" and \\\\ slash for status ${status}.`;
      const authorsLines =
        i % 3 === 0 ? 'authors: ["mission alpha", "mission beta"]' : `authors:\n  - "mission alpha (${rfc})"\n  - "${'B'.repeat(i === 2 ? 200 : 30)}"`;
      const requiresLines = i % 2 === 0 ? 'requires: []' : 'requires:\n  - "0000"\n  - "0005"';
      const supersedesLines = i % 4 === 0 ? 'supersedes: ["0001"]' : 'supersedes: []';
      const supersededByLines = status === 'Superseded' ? 'superseded_by:\n  - "0040"' : 'superseded_by: []';

      const doc = buildValidRfcDoc({
        rfc,
        status,
        acceptedDate,
        acceptedBy,
        created,
        version,
        targetLines: tv.raw,
        description: desc,
        authorsLines,
        requiresLines,
        supersedesLines,
        supersededByLines,
        title: `Generated specification ${rfc}`,
        eol,
      });

      const parsed = parseFrontmatter(doc, { file, filenameRfc: rfc });
      assert.equal(parsed.ok, true, `case ${i} (${status}): expected parseFrontmatter ok=true`);
      if (!parsed.ok) continue;
      assert.equal(parsed.frontmatter.rfc, rfc);
      assert.equal(parsed.frontmatter.status, status);
      assert.equal(parsed.frontmatter.created, created);
      assert.equal(parsed.frontmatter.version, version);
      assert.deepEqual(parsed.frontmatter.target, tv.expected);
      assert.equal(parsed.frontmatter.accepted_date, acceptedDate);
      assert.equal(parsed.frontmatter.accepted_by, acceptedBy);
      assert.ok(parsed.frontmatter.raw instanceof Map);
      assert.equal(parsed.warnings.length, 0);

      const fileRes = validateRfcFile(doc, file);
      assert.equal(fileRes.ok, true, `case ${i} (${status}): expected validateRfcFile ok=true`);
      if (!fileRes.ok) continue;
      assert.equal(fileRes.title, `Generated specification ${rfc}`);
      assert.equal(fileRes.frontmatter.rfc, rfc);
      assert.equal(fileRes.warnings.length, 0);
    }
  });
});

test('REQ-GOV-060 property: invalid generated RFC frontmatter headers and body structures fail with actionable diagnostics', () => {
  const DEFAULT_SEED = 0x0040_0061;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const file = 'rfcs/0040-governance-lifecycle.md';
    const base = { rfc: '0040', status: 'Proposed' as RfcStatus };

    const frontmatterCases: Array<{ name: string; doc: string }> = [
      { name: 'forbidden title key', doc: buildValidRfcDoc(base).replace('status: Proposed', 'status: Proposed\ntitle: "RFC-0040"') },
      { name: 'forbidden decisions key', doc: buildValidRfcDoc(base).replace('status: Proposed', 'status: Proposed\ndecisions: ["D2ffd-001"]') },
      { name: 'forbidden not_for key', doc: buildValidRfcDoc(base).replace('status: Proposed', 'status: Proposed\nnot_for: "other"') },
      { name: 'unquoted rfc', doc: buildValidRfcDoc(base).replace('rfc: "0040"', 'rfc: 0040') },
      { name: 'unquoted created', doc: buildValidRfcDoc(base).replace('created: "2026-12-27"', 'created: 2026-12-27') },
      { name: 'unquoted version', doc: buildValidRfcDoc(base).replace('version: "1.0"', 'version: 1.0') },
      { name: 'unquoted requires item', doc: buildValidRfcDoc({ ...base, requiresLines: 'requires:\n  - 0000' }) },
      { name: 'leading-zero major version', doc: buildValidRfcDoc({ ...base, version: '01.0', versionsLine: '- v01.0 (2026-12-27) bad.' }) },
      { name: 'leading-zero minor version', doc: buildValidRfcDoc({ ...base, version: '1.01', versionsLine: '- v1.01 (2026-12-27) bad.' }) },
      { name: 'description 9 chars', doc: buildValidRfcDoc({ ...base, description: 'Too short' }) },
      { name: 'description 251 chars', doc: buildValidRfcDoc({ ...base, description: 'X'.repeat(251) }) },
      { name: 'description inline markdown link', doc: buildValidRfcDoc({ ...base, description: 'See [RFC-0000](0000-rfc-process.md) for details.' }) },
      { name: 'description reference markdown link', doc: buildValidRfcDoc({ ...base, description: 'See [RFC-0000][ref] for details.' }) },
      { name: 'description angle bracket tag', doc: buildValidRfcDoc({ ...base, description: 'Avoid <script> tags inside descriptions.' }) },
      { name: 'accepted_by on Proposed', doc: buildValidRfcDoc({ ...base, acceptedBy: 'D1062-002' }) },
      { name: 'accepted_date on Proposed', doc: buildValidRfcDoc({ ...base, acceptedDate: '2026-12-28' }) },
      { name: 'accepted pair on Rejected', doc: buildValidRfcDoc({ rfc: '0040', status: 'Rejected', acceptedDate: '2026-12-28', acceptedBy: 'D1062-002' }) },
      { name: 'missing accepted_date on Accepted', doc: buildValidRfcDoc({ rfc: '0040', status: 'Accepted', acceptedBy: 'D1062-002' }) },
      { name: 'missing accepted_by on Accepted', doc: buildValidRfcDoc({ rfc: '0040', status: 'Accepted', acceptedDate: '2026-12-28' }) },
      { name: 'missing acceptance pair on Implemented', doc: buildValidRfcDoc({ rfc: '0040', status: 'Implemented' }) },
      { name: 'unpaired accepted_date on Superseded', doc: buildValidRfcDoc({ rfc: '0040', status: 'Superseded', acceptedDate: '2026-12-28' }) },
      { name: 'unpaired accepted_by on Superseded', doc: buildValidRfcDoc({ rfc: '0040', status: 'Superseded', acceptedBy: 'D1062-002' }) },
      { name: 'invalid calendar date Feb 30', doc: buildValidRfcDoc({ ...base, created: '2026-02-30' }) },
      { name: 'invalid non-leap Feb 29', doc: buildValidRfcDoc({ ...base, created: '2025-02-29' }) },
      { name: 'empty authors list', doc: buildValidRfcDoc({ ...base, authorsLines: 'authors: []' }) },
      { name: 'author exceeding 200 chars', doc: buildValidRfcDoc({ ...base, authorsLines: `authors:\n  - "${'A'.repeat(201)}"` }) },
      { name: 'invalid target v0.9', doc: buildValidRfcDoc({ ...base, targetLines: 'target: v0.9' }) },
      { name: 'duplicate target list', doc: buildValidRfcDoc({ ...base, targetLines: 'target: [v0.0, v0.0]' }) },
      { name: 'missing requires key', doc: buildValidRfcDoc(base).replace('requires: []\n', '') },
      { name: 'missing supersedes key', doc: buildValidRfcDoc(base).replace('supersedes: []\n', '') },
      { name: 'missing superseded_by key', doc: buildValidRfcDoc(base).replace('superseded_by: []\n', '') },
    ];

    for (const tc of frontmatterCases) {
      const res = parseFrontmatter(tc.doc, { file, filenameRfc: '0040' });
      assertHasActionableDiagnostics(res.ok, res.ok ? [] : res.diagnostics, `parseFrontmatter(${tc.name})`);
    }

    const bodyCases: Array<{ name: string; doc: string }> = [
      {
        name: 'version mismatch vs Versions bullet',
        doc: buildValidRfcDoc({ ...base, version: '1.8', versionsLine: '- v1.7 (2026-12-27, mission test) stale.' }),
      },
      { name: 'H1 RFC number mismatch', doc: buildValidRfcDoc(base).replace('# RFC-0040: Sample governance specification', '# RFC-0099: Wrong number') },
      { name: 'missing H1', doc: buildValidRfcDoc(base).replace('# RFC-0040: Sample governance specification\n\n', '') },
      { name: 'duplicate H1', doc: `${buildValidRfcDoc(base)}\n# Second H1 Heading\n` },
      { name: 'H1 title over 160 chars', doc: buildValidRfcDoc({ ...base, title: 'T'.repeat(165) }) },
      { name: 'H1 title with REQ-HRN-108 bidi char', doc: buildValidRfcDoc({ ...base, title: 'Bad title \u202e hidden' }) },
      { name: 'missing Versions before Summary', doc: buildValidRfcDoc(base).replace(/Versions:\n\n- v1\.0[^\n]*\n\n/, '') },
      { name: 'missing Summary heading', doc: buildValidRfcDoc(base).replace('## Summary', '## Overview') },
    ];

    for (const tc of bodyCases) {
      const res = validateRfcFile(tc.doc, file);
      assertHasActionableDiagnostics(res.ok, res.ok ? [] : res.diagnostics, `validateRfcFile(${tc.name})`);
    }

    // 100 seeded invalid frontmatter and body cases across all defect families
    for (let trial = 0; trial < 100; trial += 1) {
      const rfc = String(prop.nextInt(100, 9999)).padStart(4, '0');
      const trialFile = `rfcs/${rfc}-invalid.md`;
      const eol: '\n' | '\r\n' = trial % 2 === 0 ? '\n' : '\r\n';
      const kind = trial % 10;
      let doc = '';

      if (kind === 0) {
        const keyLine = prop.pick([`title: "RFC-${rfc}"`, 'decisions: ["D2ffd-001"]', 'not_for: "other"']);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', eol }).replace('status: Proposed', `status: Proposed${eol}${keyLine}`);
      } else if (kind === 1) {
        const sub = prop.nextInt(0, 2);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', eol });
        if (sub === 0) doc = doc.replace(`rfc: "${rfc}"`, `rfc: ${rfc}`);
        else if (sub === 1) doc = doc.replace('created: "2026-12-27"', 'created: 2026-12-27');
        else doc = doc.replace('version: "1.0"', 'version: 1.0');
      } else if (kind === 2) {
        const badVer = prop.pick(['01.0', '1.01', 'v1.0', '1', '1.0.0']);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', version: badVer, versionsLine: `- v${badVer} (2026-12-27) bad.`, eol });
      } else if (kind === 3) {
        const badDesc = prop.pick([
          'Short',
          'X'.repeat(prop.nextInt(251, 280)),
          'Contains [link](0000-rfc-process.md) inline.',
          'Contains <b>html</b> angle brackets.',
        ]);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', description: badDesc, eol });
      } else if (kind === 4) {
        const sub = prop.nextInt(0, 2);
        if (sub === 0) {
          doc = buildValidRfcDoc({ rfc, status: prop.pick(['Proposed', 'Rejected'] as const), acceptedBy: 'D1062-002', eol });
        } else if (sub === 1) {
          doc = buildValidRfcDoc({ rfc, status: prop.pick(['Accepted', 'Implemented'] as const), eol });
        } else {
          doc = buildValidRfcDoc({ rfc, status: 'Superseded', acceptedDate: '2026-12-28', eol });
        }
      } else if (kind === 5) {
        const badDate = prop.pick(['2025-02-29', '2026-02-30', '2026-04-31', '2026-13-01']);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', created: badDate, eol });
      } else if (kind === 6) {
        const badAuthors = prop.nextInt(0, 1) === 0 ? 'authors: []' : `authors:\n  - "${'A'.repeat(prop.nextInt(201, 230))}"`;
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', authorsLines: badAuthors, eol });
      } else if (kind === 7) {
        const badTarget = prop.pick(['target: v0.9', 'target: v1.0', 'target: [v0.0, v0.0]']);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', targetLines: badTarget, eol });
      } else if (kind === 8) {
        const dropKey = prop.pick(['requires: []', 'supersedes: []', 'superseded_by: []']);
        doc = buildValidRfcDoc({ rfc, status: 'Proposed', eol }).replace(`${dropKey}${eol}`, '');
      } else {
        const sub = prop.nextInt(0, 2);
        if (sub === 0) {
          doc = buildValidRfcDoc({ rfc, status: 'Proposed', version: '2.0', versionsLine: '- v1.9 (2026-12-27) diverged.', eol });
        } else if (sub === 1) {
          doc = buildValidRfcDoc({ rfc, status: 'Proposed', eol }).replace('## Summary', '## Details');
        } else {
          doc = buildValidRfcDoc({ rfc, status: 'Proposed', title: 'T'.repeat(prop.nextInt(161, 185)), eol });
        }
      }

      const res = kind === 9 ? validateRfcFile(doc, trialFile) : parseFrontmatter(doc, { file: trialFile, filenameRfc: rfc });
      assertHasActionableDiagnostics(res.ok, res.ok ? [] : res.diagnostics, `seeded invalid trial ${trial} (kind ${kind})`);
    }
  });
});

test('REQ-GOV-061 property: generated LF and CRLF frontmatter blocks parse identically into Map with strict escapes and disallowed code-point helpers', () => {
  const DEFAULT_SEED = 0x0040_0062;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const coercionTraps = ['yes', 'no', 'on', 'off', 'true', 'false', 'null', '0040', '~', '1.0', '2026-12-28'];
    const statuses: readonly RfcStatus[] = ['Proposed', 'Accepted', 'Implemented', 'Rejected', 'Superseded'];
    for (let i = 0; i < 100; i += 1) {
      const trap = prop.pick(coercionTraps);
      const status = statuses[i % statuses.length];
      const includeAcceptance = status === 'Accepted' || status === 'Implemented' || (status === 'Superseded' && prop.nextInt(0, 1) === 1);
      const rfc = String(200 + i).padStart(4, '0');
      const desc = `Escaped \\"${trap}\\" and path\\\\segment check ${i} without YAML coercion.`;
      const lfDoc = buildValidRfcDoc({
        rfc,
        status,
        acceptedDate: includeAcceptance ? '2026-12-28' : undefined,
        acceptedBy: includeAcceptance ? `D1062-${String((i % 900) + 1).padStart(3, '0')}` : undefined,
        description: desc,
        authorsLines: `authors:\n  - "author \\"${trap}\\" \\\\ #${i}"`,
        requiresLines: 'requires:\n  - "0000"',
        supersededByLines: status === 'Superseded' ? 'superseded_by:\n  - "0040"' : 'superseded_by: []',
        eol: '\n',
      });
      const crlfDoc = lfDoc.replaceAll('\n', '\r\n');
      const lf = parseFrontmatter(lfDoc, { file: `rfcs/${rfc}-test.md`, filenameRfc: rfc });
      const crlf = parseFrontmatter(crlfDoc, { file: `rfcs/${rfc}-test.md`, filenameRfc: rfc });

      assert.equal(lf.ok, true, `case ${i}: LF parse must succeed`);
      assert.equal(crlf.ok, true, `case ${i}: CRLF parse must succeed`);
      if (!lf.ok || !crlf.ok) continue;

      assert.equal(lf.frontmatter.newline, '\n');
      assert.equal(crlf.frontmatter.newline, '\r\n');
      assert.ok(lf.frontmatter.raw instanceof Map);
      assert.ok(crlf.frontmatter.raw instanceof Map);
      assert.equal(lf.frontmatter.description, `Escaped "${trap}" and path\\segment check ${i} without YAML coercion.`);
      assert.equal(lf.frontmatter.authors[0], `author "${trap}" \\ #${i}`);

      const stripEnv = (fm: ParsedFrontmatter) => ({
        rfc: fm.rfc,
        status: fm.status,
        accepted_date: fm.accepted_date,
        accepted_by: fm.accepted_by,
        created: fm.created,
        version: fm.version,
        target: fm.target,
        description: fm.description,
        authors: fm.authors,
        requires: fm.requires,
        supersedes: fm.supersedes,
        superseded_by: fm.superseded_by,
        rawEntries: [...fm.raw.entries()],
      });
      assert.deepEqual(stripEnv(lf.frontmatter), stripEnv(crlf.frontmatter));
    }

    // Disallowed code-point helpers across representative REQ-HRN-108 ranges
    assert.equal(hasDisallowedCodePoint('Plain UTF-8 Café text 123'), false);
    assert.equal(findDisallowedCodePoint('Plain UTF-8 Café text 123'), undefined);
    assert.equal(stripDisallowedCodePoints('Plain UTF-8 Café text 123'), 'Plain UTF-8 Café text 123');

    const sampleCodePoints = [
      0x0000, 0x0007, 0x001f, 0x007f, 0x0080, 0x009b, 0x009f, 0x061c, 0x200b, 0x200f, 0x2028, 0x2029, 0x202a, 0x202e, 0x2060, 0x2069, 0xfeff,
    ];
    for (const cp of sampleCodePoints) {
      const ch = String.fromCodePoint(cp);
      const prefixLen = prop.nextInt(1, 6);
      const prefix = 'a'.repeat(prefixLen);
      const suffix = 'z'.repeat(prop.nextInt(1, 6));
      const sample = `${prefix}${ch}${suffix}`;
      assert.equal(hasDisallowedCodePoint(sample), true, `expected U+${cp.toString(16)} to be disallowed`);
      const found = findDisallowedCodePoint(sample);
      assert.ok(found !== undefined, `expected findDisallowedCodePoint hit for U+${cp.toString(16)}`);
      assert.equal(found.index, prefixLen);
      assert.equal(found.codePoint, cp);
      assert.equal(stripDisallowedCodePoints(sample), `${prefix}${suffix}`);
    }
  });
});

test('REQ-GOV-061 property: malformed syntax, bounds, escapes, invalid UTF-8, and full REQ-HRN-108 code-point set fail closed with P11-sanitized diagnostics', () => {
  const DEFAULT_SEED = 0x0040_0063;
  assertInvalidPropSeedsFailClosed(DEFAULT_SEED);
  const prop = createSeededProp(DEFAULT_SEED);

  runWithSeededReplay(prop.seed, () => {
    const CANARY = 'SYNTHETIC_HOSTILE_CANARY_999';
    const file = 'rfcs/0040-hostile.md';
    const valid = buildValidRfcDoc({ rfc: '0040', status: 'Proposed' });

    const over16KiBAuthors = Array.from({ length: 180 }, (_, idx) => `  - "${CANARY}_${String(idx).padStart(3, '0')}_${'z'.repeat(80)}"`).join('\n');
    const over256LineAuthors = Array.from({ length: 260 }, (_, idx) => `  - "a${idx}"`).join('\n');

    const malformedInputs: Array<{ name: string; input: string | Buffer; canary?: string }> = [
      { name: 'missing byte-0 delimiter (leading newline)', input: `\n${valid}` },
      { name: 'missing byte-0 delimiter (leading space)', input: ` ${valid}` },
      { name: 'no frontmatter at all', input: `# RFC-0040: ${CANARY}\n\n## Summary\n\nBody.\n` },
      { name: 'UTF-8 BOM in Buffer', input: Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(valid, 'utf8')]) },
      { name: 'UTF-8 BOM in string', input: `\uFEFF${valid}` },
      { name: 'header > 16384 bytes', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', authorsLines: `authors:\n${over16KiBAuthors}` }) },
      { name: 'header > 256 lines', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', authorsLines: `authors:\n${over256LineAuthors}` }) },
      { name: 'unclosed frontmatter', input: valid.replace('\n---\n', '\n') },
      { name: 'duplicate key', input: valid.replace('status: Proposed', 'status: Proposed\nstatus: Accepted') },
      { name: 'unknown key with canary', input: valid.replace('status: Proposed', `status: Proposed\nunknown_key: "${CANARY}"`) },
      { name: 'prototype key __proto__', input: valid.replace('status: Proposed', `status: Proposed\n__proto__: "${CANARY}"`) },
      { name: 'single quotes on rfc', input: valid.replace('rfc: "0040"', "rfc: '0040'") },
      {
        name: 'single quotes with canary',
        input: valid.replace('description: "Valid plain-text RFC summary description for governance testing."', `description: '${CANARY} plain text'`),
      },
      { name: 'standalone hash comment', input: valid.replace('status: Proposed', `# ${CANARY}\nstatus: Proposed`) },
      { name: 'trailing hash comment', input: valid.replace('status: Proposed', `status: Proposed # ${CANARY}`) },
      { name: 'empty key value', input: valid.replace('description: "Valid plain-text RFC summary description for governance testing."', 'description:') },
      { name: 'blank line inside frontmatter', input: valid.replace('status: Proposed', 'status: Proposed\n') },
      { name: 'tab list indentation', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', requiresLines: 'requires:\n\t- "0000"' }) },
      { name: '1-space list indentation', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', requiresLines: 'requires:\n - "0000"' }) },
      { name: '3-space list indentation', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', requiresLines: 'requires:\n   - "0000"' }) },
      { name: 'YAML anchor', input: valid.replace('status: Proposed', `status: &a ${CANARY}`) },
      { name: 'YAML alias', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', requiresLines: 'requires:\n  - *alias' }) },
      { name: 'YAML tag', input: valid.replace('status: Proposed', 'status: !!str Proposed') },
      {
        name: 'YAML block scalar pipe',
        input: valid.replace('description: "Valid plain-text RFC summary description for governance testing."', `description: |\n  ${CANARY}`),
      },
      {
        name: 'YAML block scalar folded',
        input: valid.replace('description: "Valid plain-text RFC summary description for governance testing."', `description: >\n  ${CANARY}`),
      },
      { name: 'YAML flow mapping', input: valid.replace('requires: []', `requires: { a: "${CANARY}" }`) },
      { name: 'nested mapping', input: valid.replace('requires: []', `requires:\n  nested: "${CANARY}"`) },
      {
        name: 'unclosed double quote',
        input: valid.replace('description: "Valid plain-text RFC summary description for governance testing."', `description: "${CANARY} unclosed`),
      },
      { name: 'disallowed \\n escape', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Line one\\n${CANARY} line two.` }) },
      { name: 'disallowed \\t escape', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Tab\\t${CANARY} inside string.` }) },
      { name: 'disallowed \\u202e escape', input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Bidi\\u202e${CANARY} smuggling.` }) },
      { name: "disallowed \\' escape", input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Single\\'${CANARY} quote escape.` }) },
      { name: 'invalid UTF-8 Buffer', input: Buffer.from([0x2d, 0x2d, 0x2d, 0x0a, 0xff, 0xfe, 0x0a, 0x2d, 0x2d, 0x2d, 0x0a]) },
    ];

    // Exhaustive REQ-HRN-108 disallowed code-point sweep inside frontmatter string values
    const disallowedRanges: Array<[number, number]> = [
      [0x0000, 0x0009],
      [0x000b, 0x000c],
      [0x000e, 0x001f],
      [0x007f, 0x009f],
      [0x061c, 0x061c],
      [0x200b, 0x200f],
      [0x2028, 0x202e],
      [0x2060, 0x2069],
      [0xfeff, 0xfeff],
    ];
    const allDisallowedCps: number[] = [];
    for (const [lo, hi] of disallowedRanges) {
      for (let cp = lo; cp <= hi; cp += 1) {
        allDisallowedCps.push(cp);
        const ch = String.fromCodePoint(cp);
        malformedInputs.push({
          name: `REQ-HRN-108 U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
          input: buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Hostile ${ch} ${CANARY} payload.` }),
        });
      }
    }

    // 100 seeded randomized malformed inputs with unique canaries proving P11 sanitization under varied placements and line endings
    const badEscapes = ['\\n', '\\r', '\\t', '\\u202e', "\\'", '\\0'];
    for (let trial = 0; trial < 100; trial += 1) {
      const trialCanary = `SYNTHETIC_HOSTILE_SEED_${trial}_${prop.nextInt(1000, 9999)}`;
      const eol: '\n' | '\r\n' = trial % 2 === 0 ? '\n' : '\r\n';
      const baseDoc = buildValidRfcDoc({ rfc: '0040', status: 'Proposed', eol });
      const kind = trial % 5;
      let input: string;
      if (kind === 0) {
        const ch = String.fromCodePoint(prop.pick(allDisallowedCps));
        input = buildValidRfcDoc({ rfc: '0040', status: 'Proposed', authorsLines: `authors:\n  - "${trialCanary} ${ch} author"`, eol });
      } else if (kind === 1) {
        const esc = prop.pick(badEscapes);
        input = buildValidRfcDoc({ rfc: '0040', status: 'Proposed', description: `Escape ${esc} ${trialCanary} text.`, eol });
      } else if (kind === 2) {
        const unkKey = `custom_key_${prop.nextInt(10, 999)}`;
        input = baseDoc.replace('status: Proposed', `status: Proposed${eol}${unkKey}: "${trialCanary}"`);
      } else if (kind === 3) {
        input = baseDoc.replace('status: Proposed', `status: Proposed # ${trialCanary}`);
      } else {
        input = baseDoc.replace('requires: []', `requires: { bad: "${trialCanary}" }`);
      }
      malformedInputs.push({ name: `seeded malformed trial ${trial} (kind ${kind})`, input, canary: trialCanary });
    }

    for (const tc of malformedInputs) {
      const needle = tc.canary ?? CANARY;
      const res = parseFrontmatter(tc.input, { file, filenameRfc: '0040' });
      assert.equal(res.ok, false, `${tc.name}: expected parseFrontmatter ok=false`);
      if (res.ok) continue;
      assert.ok(res.diagnostics.length > 0, `${tc.name}: expected at least one diagnostic`);
      for (const d of res.diagnostics) {
        assert.equal(d.file, file, `${tc.name}: diagnostic must preserve repo-relative path`);
        assert.ok(d.line >= 1, `${tc.name}: line must be >= 1`);
        assert.ok(d.column >= 1, `${tc.name}: column must be >= 1`);
        assert.ok(d.owner.length > 0, `${tc.name}: owner must be non-empty`);
        assert.ok(d.fix.length > 0, `${tc.name}: fix must be non-empty`);
        assert.equal(d.message.includes(needle), false, `${tc.name}: diagnostic message must not echo raw untrusted payload`);
        assert.equal(d.fix.includes(needle), false, `${tc.name}: diagnostic fix must not echo raw untrusted payload`);
      }
    }
  });
});

test('REQ-GOV-062: cross-RFC uniqueness, cycles, Superseded reciprocity, maturity monotonicity, and archived status severity', () => {
  // 1. Clean multi-status graph passes with zero errors and zero warnings
  const cleanGraph: CrossRfcInput[] = [
    { file: 'rfcs/0000-rfc-process.md', filenameRfc: '0000', frontmatter: makeParsedFrontmatter({ rfc: '0000', status: 'Accepted' }) },
    { file: 'rfcs/0001-arch.md', filenameRfc: '0001', frontmatter: makeParsedFrontmatter({ rfc: '0001', status: 'Implemented', requires: ['0000'] }) },
    {
      file: 'rfcs/0002-old.md',
      filenameRfc: '0002',
      frontmatter: makeParsedFrontmatter({ rfc: '0002', status: 'Superseded', superseded_by: ['0003'] }),
    },
    {
      file: 'rfcs/0003-new.md',
      filenameRfc: '0003',
      frontmatter: makeParsedFrontmatter({ rfc: '0003', status: 'Accepted', requires: ['0000'], supersedes: ['0002'] }),
    },
    { file: 'rfcs/0004-rej.md', filenameRfc: '0004', frontmatter: makeParsedFrontmatter({ rfc: '0004', status: 'Rejected' }) },
    { file: 'rfcs/0005-prop.md', filenameRfc: '0005', frontmatter: makeParsedFrontmatter({ rfc: '0005', status: 'Proposed', requires: ['0000'] }) },
  ];
  const cleanRes = validateCrossRfcs(cleanGraph);
  assert.equal(cleanRes.ok, true, 'clean cross-RFC graph must pass');
  assert.equal(cleanRes.diagnostics.length, 0);
  assert.equal(cleanRes.warnings.length, 0);

  // 2. Blocking cross-RFC negative controls
  const blockingCases: Array<{ name: string; graph: CrossRfcInput[] }> = [
    {
      name: 'integer RFC collision (0040 vs 40)',
      graph: [
        { file: 'rfcs/0040-a.md', filenameRfc: '0040', frontmatter: makeParsedFrontmatter({ rfc: '0040', status: 'Proposed' }) },
        { file: 'rfcs/0040-b.md', filenameRfc: '0040', frontmatter: makeParsedFrontmatter({ rfc: '40', status: 'Proposed' }) },
      ],
    },
    {
      name: 'filename prefix mismatch',
      graph: [{ file: 'rfcs/0041-mismatch.md', filenameRfc: '0041', frontmatter: makeParsedFrontmatter({ rfc: '0040', status: 'Proposed' }) }],
    },
    {
      name: 'self-loop in requires',
      graph: [{ file: 'rfcs/0010-self.md', filenameRfc: '0010', frontmatter: makeParsedFrontmatter({ rfc: '0010', status: 'Proposed', requires: ['0010'] }) }],
    },
    {
      name: '2-node cycle in requires',
      graph: [
        { file: 'rfcs/0010-a.md', filenameRfc: '0010', frontmatter: makeParsedFrontmatter({ rfc: '0010', status: 'Proposed', requires: ['0011'] }) },
        { file: 'rfcs/0011-b.md', filenameRfc: '0011', frontmatter: makeParsedFrontmatter({ rfc: '0011', status: 'Proposed', requires: ['0010'] }) },
      ],
    },
    {
      name: '3-node cycle in requires',
      graph: [
        { file: 'rfcs/0010-a.md', filenameRfc: '0010', frontmatter: makeParsedFrontmatter({ rfc: '0010', status: 'Proposed', requires: ['0011'] }) },
        { file: 'rfcs/0011-b.md', filenameRfc: '0011', frontmatter: makeParsedFrontmatter({ rfc: '0011', status: 'Proposed', requires: ['0012'] }) },
        { file: 'rfcs/0012-c.md', filenameRfc: '0012', frontmatter: makeParsedFrontmatter({ rfc: '0012', status: 'Proposed', requires: ['0010'] }) },
      ],
    },
    {
      name: 'self-loop in supersedes',
      graph: [{ file: 'rfcs/0010-s.md', filenameRfc: '0010', frontmatter: makeParsedFrontmatter({ rfc: '0010', status: 'Accepted', supersedes: ['0010'] }) }],
    },
    {
      name: '2-node cycle in superseded_by',
      graph: [
        {
          file: 'rfcs/0010-a.md',
          filenameRfc: '0010',
          frontmatter: makeParsedFrontmatter({ rfc: '0010', status: 'Superseded', supersedes: ['0011'], superseded_by: ['0011'] }),
        },
        {
          file: 'rfcs/0011-b.md',
          filenameRfc: '0011',
          frontmatter: makeParsedFrontmatter({ rfc: '0011', status: 'Superseded', supersedes: ['0010'], superseded_by: ['0010'] }),
        },
      ],
    },
    {
      name: 'Superseded RFC with empty superseded_by',
      graph: [{ file: 'rfcs/0020-old.md', filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status: 'Superseded', superseded_by: [] }) }],
    },
    {
      name: 'Superseded RFC pointing to Proposed RFC',
      graph: [
        { file: 'rfcs/0020-old.md', filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status: 'Superseded', superseded_by: ['0021'] }) },
        { file: 'rfcs/0021-prop.md', filenameRfc: '0021', frontmatter: makeParsedFrontmatter({ rfc: '0021', status: 'Proposed', supersedes: ['0020'] }) },
      ],
    },
    {
      name: 'Superseded RFC pointing to Rejected RFC',
      graph: [
        { file: 'rfcs/0020-old.md', filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status: 'Superseded', superseded_by: ['0021'] }) },
        { file: 'rfcs/0021-rej.md', filenameRfc: '0021', frontmatter: makeParsedFrontmatter({ rfc: '0021', status: 'Rejected', supersedes: ['0020'] }) },
      ],
    },
    {
      name: 'Superseded RFC missing reciprocal supersedes on successor',
      graph: [
        { file: 'rfcs/0020-old.md', filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status: 'Superseded', superseded_by: ['0021'] }) },
        { file: 'rfcs/0021-acc.md', filenameRfc: '0021', frontmatter: makeParsedFrontmatter({ rfc: '0021', status: 'Accepted', supersedes: [] }) },
      ],
    },
    {
      name: 'Accepted RFC requires Rejected RFC',
      graph: [
        { file: 'rfcs/0030-acc.md', filenameRfc: '0030', frontmatter: makeParsedFrontmatter({ rfc: '0030', status: 'Accepted', requires: ['0031'] }) },
        { file: 'rfcs/0031-rej.md', filenameRfc: '0031', frontmatter: makeParsedFrontmatter({ rfc: '0031', status: 'Rejected' }) },
      ],
    },
    {
      name: 'Implemented RFC requires Superseded RFC',
      graph: [
        { file: 'rfcs/0030-imp.md', filenameRfc: '0030', frontmatter: makeParsedFrontmatter({ rfc: '0030', status: 'Implemented', requires: ['0031'] }) },
        { file: 'rfcs/0031-sup.md', filenameRfc: '0031', frontmatter: makeParsedFrontmatter({ rfc: '0031', status: 'Superseded', superseded_by: ['0032'] }) },
        { file: 'rfcs/0032-acc.md', filenameRfc: '0032', frontmatter: makeParsedFrontmatter({ rfc: '0032', status: 'Accepted', supersedes: ['0031'] }) },
      ],
    },
  ];

  for (const tc of blockingCases) {
    const res = validateCrossRfcs(tc.graph);
    assertHasActionableDiagnostics(res.ok, res.diagnostics, `validateCrossRfcs(${tc.name})`);
  }

  // 3. Accepted/Implemented requiring Proposed emits advisory warning (ok=true, warnings > 0)
  const advisoryRes = validateCrossRfcs([
    { file: 'rfcs/0030-acc.md', filenameRfc: '0030', frontmatter: makeParsedFrontmatter({ rfc: '0030', status: 'Accepted', requires: ['0035'] }) },
    { file: 'rfcs/0035-prop.md', filenameRfc: '0035', frontmatter: makeParsedFrontmatter({ rfc: '0035', status: 'Proposed' }) },
  ]);
  assert.equal(advisoryRes.ok, true, 'Accepted requiring Proposed must be advisory (ok=true)');
  assert.equal(advisoryRes.diagnostics.length, 0);
  assert.ok(advisoryRes.warnings.length > 0, 'Accepted requiring Proposed must emit an advisory warning');
  assert.equal(advisoryRes.warnings[0].rfc, '0030');
  assert.equal(advisoryRes.warnings[0].targetRfc, '0035');

  // 4. Archived Rejected / Superseded downgrade non-structural description/target tightenings to advisory warnings
  const archivedRejectedDoc = buildValidRfcDoc({
    rfc: '0032',
    status: 'Rejected',
    description: 'L'.repeat(265),
  });
  const rejRes = validateRfcFile(archivedRejectedDoc, 'rfcs/0032-legacy.md');
  assert.equal(rejRes.ok, true, 'archived Rejected RFC with >250 char description must downgrade to advisory warning');
  assert.ok(rejRes.warnings.length > 0, 'archived Rejected RFC must emit advisory warning for non-structural tightening');

  const archivedSupersededDoc = buildValidRfcDoc({
    rfc: '0033',
    status: 'Superseded',
    supersededByLines: 'superseded_by:\n  - "0040"',
    description: 'M'.repeat(265),
  });
  const supRes = validateRfcFile(archivedSupersededDoc, 'rfcs/0033-legacy.md');
  assert.equal(supRes.ok, true, 'archived Superseded RFC with >250 char description must downgrade to advisory warning');
  assert.ok(supRes.warnings.length > 0, 'archived Superseded RFC must emit advisory warning for non-structural tightening');

  // Structural defect on archived Rejected RFC stays strictly blocking
  const archivedStructuralBad = buildValidRfcDoc({
    rfc: '0032',
    status: 'Rejected',
    description: 'Contains disallowed \u202e bidi character.',
  });
  const badArchived = validateRfcFile(archivedStructuralBad, 'rfcs/0032-legacy.md');
  assertHasActionableDiagnostics(badArchived.ok, badArchived.ok ? [] : badArchived.diagnostics, 'archived Rejected structural REQ-HRN-108 failure');
});

test('REQ-GOV-052 REQ-GOV-062: validateCrossRfcs rejects undefined requires or supersedes targets and populated superseded_by on non-Superseded RFCs', () => {
  // Positive control: valid cross-RFC edges with defined targets and empty superseded_by on non-Superseded RFCs pass
  const validGraph: CrossRfcInput[] = [
    { file: 'rfcs/0000-rfc-process.md', filenameRfc: '0000', frontmatter: makeParsedFrontmatter({ rfc: '0000', status: 'Accepted' }) },
    {
      file: 'rfcs/0001-active.md',
      filenameRfc: '0001',
      frontmatter: makeParsedFrontmatter({ rfc: '0001', status: 'Accepted', requires: ['0000'], supersedes: ['0002'] }),
    },
    {
      file: 'rfcs/0002-old.md',
      filenameRfc: '0002',
      frontmatter: makeParsedFrontmatter({ rfc: '0002', status: 'Superseded', superseded_by: ['0001'] }),
    },
    { file: 'rfcs/0003-prop.md', filenameRfc: '0003', frontmatter: makeParsedFrontmatter({ rfc: '0003', status: 'Proposed', requires: ['0000'] }) },
    { file: 'rfcs/0004-imp.md', filenameRfc: '0004', frontmatter: makeParsedFrontmatter({ rfc: '0004', status: 'Implemented', requires: ['0000'] }) },
    { file: 'rfcs/0005-rej.md', filenameRfc: '0005', frontmatter: makeParsedFrontmatter({ rfc: '0005', status: 'Rejected' }) },
  ];
  const validRes = validateCrossRfcs(validGraph);
  assert.equal(validRes.ok, true, 'valid cross-RFC graph with defined targets must pass');
  assert.equal(validRes.diagnostics.length, 0);
  assert.equal(validRes.warnings.length, 0);

  // Undefined target in requires (Proposed and Accepted)
  for (const status of ['Proposed', 'Accepted'] as const) {
    const file = 'rfcs/0010-missing-req-target.md';
    const res = validateCrossRfcs([{ file, filenameRfc: '0010', frontmatter: makeParsedFrontmatter({ rfc: '0010', status, requires: ['9999'] }) }]);
    assertHasActionableDiagnostics(res.ok, res.diagnostics, `undefined requires target on ${status}`);
    const hit = res.diagnostics.find(
      (d) => d.severity === 'error' && d.rfc === '0010' && d.file === file && (d.targetRfc === '9999' || d.message.includes('9999')),
    );
    assert.ok(hit !== undefined, `undefined requires target on ${status} must name source RFC 0010 and target 9999: ${JSON.stringify(res.diagnostics)}`);
  }

  // Undefined target in supersedes (Proposed and Accepted)
  for (const status of ['Proposed', 'Accepted'] as const) {
    const file = 'rfcs/0011-missing-sup-target.md';
    const res = validateCrossRfcs([{ file, filenameRfc: '0011', frontmatter: makeParsedFrontmatter({ rfc: '0011', status, supersedes: ['9999'] }) }]);
    assertHasActionableDiagnostics(res.ok, res.diagnostics, `undefined supersedes target on ${status}`);
    const hit = res.diagnostics.find(
      (d) => d.severity === 'error' && d.rfc === '0011' && d.file === file && (d.targetRfc === '9999' || d.message.includes('9999')),
    );
    assert.ok(hit !== undefined, `undefined supersedes target on ${status} must name source RFC 0011 and target 9999: ${JSON.stringify(res.diagnostics)}`);
  }

  // Populated superseded_by on every non-Superseded status (both existing target and undefined target)
  const existingTarget: CrossRfcInput = {
    file: 'rfcs/0000-rfc-process.md',
    filenameRfc: '0000',
    frontmatter: makeParsedFrontmatter({ rfc: '0000', status: 'Accepted' }),
  };
  for (const status of ['Proposed', 'Accepted', 'Implemented', 'Rejected'] as const) {
    const file = 'rfcs/0020-non-superseded.md';

    const withExistingTarget = validateCrossRfcs([
      existingTarget,
      { file, filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status, superseded_by: ['0000'] }) },
    ]);
    assertHasActionableDiagnostics(withExistingTarget.ok, withExistingTarget.diagnostics, `populated superseded_by (existing target) on ${status}`);
    const existingHit = withExistingTarget.diagnostics.find(
      (d) => d.severity === 'error' && d.rfc === '0020' && d.file === file && /superseded_by/i.test(`${d.code} ${d.message} ${d.fix}`),
    );
    assert.ok(
      existingHit !== undefined,
      `populated superseded_by on ${status} must report source RFC 0020 and superseded_by: ${JSON.stringify(withExistingTarget.diagnostics)}`,
    );

    const withUndefinedTarget = validateCrossRfcs([
      { file, filenameRfc: '0020', frontmatter: makeParsedFrontmatter({ rfc: '0020', status, superseded_by: ['9999'] }) },
    ]);
    assertHasActionableDiagnostics(withUndefinedTarget.ok, withUndefinedTarget.diagnostics, `populated superseded_by (undefined target) on ${status}`);
    const undefDiags = withUndefinedTarget.diagnostics.filter((d) => d.severity === 'error' && d.rfc === '0020' && d.file === file);
    assert.ok(undefDiags.length > 0, `populated undefined superseded_by on ${status} must emit error on source RFC 0020`);
    const undefText = undefDiags.map((d) => `${d.code} ${d.targetRfc ?? ''} ${d.message} ${d.fix}`).join('\n');
    assert.match(undefText, /superseded_by/i, `diagnostics for ${status} with undefined superseded_by must name superseded_by`);
    assert.match(undefText, /9999/, `diagnostics for ${status} with undefined superseded_by must name undefined target 9999`);
  }
});

test('REQ-GOV-072: validateRfcFile stops counting openQuestions at ### Answered questions inside ## Unresolved questions', () => {
  const file = 'rfcs/0040-open-questions.md';
  const baseDoc = buildValidRfcDoc({ rfc: '0040', status: 'Proposed' });

  // 1. Open bullet before ### Answered questions counts; answered bullets do not
  const withAnswered = [
    baseDoc,
    '## Unresolved questions',
    '',
    '- Should offline validation stay deterministic across platforms?',
    '',
    '### Answered questions',
    '',
    '- Resolved decision one recorded in the decision log.',
    '- Resolved decision two recorded in the decision log.',
    '',
  ].join('\n');
  const resWithAnswered = validateRfcFile(withAnswered, file);
  assert.equal(resWithAnswered.ok, true, 'valid RFC with ### Answered questions must pass');
  if (resWithAnswered.ok) {
    assert.equal(resWithAnswered.openQuestions, 1, 'openQuestions must count only open bullets before ### Answered questions');
  }

  // 2. Positive control: bullets under another H3 inside ## Unresolved questions still count, and stop at ### Answered Questions
  const withOtherH3 = [
    baseDoc,
    '## Unresolved questions',
    '',
    '- Direct open question one?',
    '',
    '### Pending follow-ups',
    '',
    '- Subsection open question two?',
    '',
    '### Answered Questions',
    '',
    '- Resolved bullet one.',
    '1. Numbered resolved item two.',
    '* Star resolved item three.',
    '',
    '## Sources',
    '',
    '- S1: outside unresolved questions.',
    '',
  ].join('\n');
  const resWithOtherH3 = validateRfcFile(withOtherH3, file);
  assert.equal(resWithOtherH3.ok, true, 'valid RFC with other H3 and ### Answered Questions must pass');
  if (resWithOtherH3.ok) {
    assert.equal(
      resWithOtherH3.openQuestions,
      2,
      'bullets directly under ## Unresolved questions and under non-answered H3 must count, excluding ### Answered Questions',
    );
  }

  // 3. Only answered questions (after None.) yields zero open questions
  const onlyAnswered = [
    baseDoc,
    '## Unresolved questions',
    '',
    'None.',
    '',
    '### Answered questions',
    '',
    '- Already answered item one.',
    '- Already answered item two.',
    '',
  ].join('\n');
  const resOnlyAnswered = validateRfcFile(onlyAnswered, file);
  assert.equal(resOnlyAnswered.ok, true, 'valid RFC with only answered questions must pass');
  if (resOnlyAnswered.ok) {
    assert.equal(resOnlyAnswered.openQuestions, 0, 'only ### Answered questions bullets must yield openQuestions === 0');
  }
});
