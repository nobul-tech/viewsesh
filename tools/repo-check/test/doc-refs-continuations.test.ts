// RFC-0040 REQ-GOV-087 and REQ-GOV-085 tests for tools/repo-check/src/doc-refs.ts: a bare three-digit number
// continuing a comma or `and` list after a full requirement ID or range end resolves to the full ID of the same
// area and takes the nonexistent and superseded checks (#477; D1062-001, D40ff-008, P25). A lineage keyword
// exempts only the ID immediately after it, so continuations after a lineage head take the normal checks, exactly
// as a second full ID in the same list does. Fixture text lives in string literals only.

import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { type DocRefFinding, type DocRefsResult, runDocRefs } from '../src/doc-refs.ts';
import { fixtureRepo, json, type Tree } from './fixture-repo.ts';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from './prop-seed.ts';

const GENERATED_GITATTRIBUTES = [
  'docs/engineering/active-decisions.md linguist-generated=true',
  'docs/engineering/governance-index.json linguist-generated=true',
  'docs/engineering/rfc-index.json linguist-generated=true',
  'docs/engineering/rfc-summary.md linguist-generated=true',
  'docs/traceability.md linguist-generated=true',
  '',
].join('\n');

function makeDesignPrinciples(): string {
  const lines = [
    '# viewsesh design principles',
    '',
    'Standalone constitution for every change.',
    '',
    'v1.0 (2026-12-28) establishes standalone governance principles (`D1062-002`).',
    '',
    '## Principles',
    '',
  ];
  for (let n = 1; n <= 25; n += 1) lines.push(`- **P${n} Principle ${n}.** Concise standalone repository rule number ${n}.`);
  lines.push('');
  return lines.join('\n');
}

function makeDecisionsMd(): string {
  return [
    '# viewsesh decision log',
    '',
    'v1.1 (2026-12-28) records consolidated policies.',
    '',
    '| ID | Decision | Date | By | Source | rationale | superseded_by |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| D7141-001 | Project name viewsesh and MIT license. | 2026-12-08 | commander | founding prompt | | |',
    '| D1062-001 | Adopt P25 upward-only permanent immutable citations across repository governance. | 2026-12-28 | commander | commander ruling | Prevents churn in historical decision prose while keeping active specifications fresh. | |',
    '| D1062-002 | Accept RFC-0000, RFC-0005, RFC-0008 and RFC-0014 for implementation. | 2026-12-28 | commander | commander ruling | Authorizes implementation of the synthetic fixture specifications. | |',
    '',
  ].join('\n');
}

function makeRfc(rfc: string, title: string, reqRows: readonly string[]): string {
  return [
    '---',
    `rfc: "${rfc}"`,
    'status: Accepted',
    'accepted_date: "2026-12-28"',
    'accepted_by: D1062-002',
    'created: "2026-12-27"',
    'version: "1.0"',
    'target: v0.0',
    `description: "${title} specification for deterministic continuation testing."`,
    'authors:',
    '  - "fixture author"',
    `requires: [${rfc === '0000' ? '' : '"0000"'}]`,
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    `# RFC-${rfc}: ${title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-28) initial fixture specification.',
    '',
    '## Summary',
    '',
    `Summary prose for RFC-${rfc}.`,
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) | Target |',
    '| --- | --- | --- |',
    ...reqRows,
    '',
  ].join('\n');
}

const pad3 = (n: number): string => String(n).padStart(3, '0');

// Synthetic build-area registry: actives, superseded rows with recorded successors, and undefined numbers.
const BLD_ACTIVE: readonly number[] = [8, 9, 10, 11, 12, 13, 43, 128, 131, ...Array.from({ length: 20 }, (_, i) => 200 + i)];
const BLD_SUPERSEDED: ReadonlyMap<number, number> = new Map<number, number>([
  [44, 128],
  [88, 131],
  ...Array.from({ length: 20 }, (_, i): [number, number] => [220 + i, 200 + i]),
]);
const BLD_UNDEFINED: readonly number[] = [45, ...Array.from({ length: 50 }, (_, i) => 240 + i)];

function bldRows(): string[] {
  const rows: string[] = [];
  const all = [...BLD_ACTIVE.map((n) => [n, 0] as const), ...[...BLD_SUPERSEDED.entries()]].sort((a, b) => a[0] - b[0]);
  for (const [n, succ] of all) {
    rows.push(
      succ === 0
        ? `| REQ-BLD-${pad3(n)} | Active synthetic build obligation ${n} (\`D7141-001\`). [example] | v0.0 |`
        : `| REQ-BLD-${pad3(n)} | Superseded by REQ-BLD-${pad3(succ)} (\`D1062-001\`). [example] | v0.0 |`,
    );
  }
  return rows;
}

function makeRfcsReadme(): string {
  return [
    '# RFCs',
    '',
    'Specification index for synthetic fixture testing.',
    '',
    '| RFC | Title | Status |',
    '| --- | --- | --- |',
    '| [0000](0000-rfc-process.md) | RFC-lite process | Accepted |',
    '| [0005](0005-agent-harness.md) | Agent harness | Accepted |',
    '| [0008](0008-repository-build-release.md) | Repository build and release | Accepted |',
    '| [0014](0014-harness-evaluation.md) | Harness evaluation | Accepted |',
    '',
    '## Requirement ID ranges',
    '',
    '| Range | RFC |',
    '| --- | --- |',
    '| `REQ-GOV-001` to `049` | 0000 (process) |',
    '| `REQ-HRN-001` to `099`, `170` to `199` | 0005 (shared harness) |',
    '| `REQ-BLD-001` to `299` | 0008 (build) |',
    '| `REQ-HRN-200` to `299` | 0014 (harness evaluation) |',
    '',
  ].join('\n');
}

/** A clean synthetic repository whose registry the continuation fixtures cite. */
function makeTree(docs: Tree = {}): Tree {
  return {
    'package.json': json({ name: '@viewsesh/fixture', version: '0.0.0', private: true, type: 'module', workspaces: ['tools/*'] }),
    '.gitattributes': GENERATED_GITATTRIBUTES,
    'README.md': '# Fixture repo\n\nSee [RFC-0008](rfcs/0008-repository-build-release.md#summary).\n',
    'docs/design-principles.md': makeDesignPrinciples(),
    'docs/decisions.md': makeDecisionsMd(),
    'docs/features.json': json({
      features: [
        {
          id: 'F-GOV-001',
          title: 'Core RFC process',
          requirements: ['REQ-GOV-001'],
          status: 'failing',
          tests: [],
          note: 'Tracked in #424.',
        },
      ],
    }),
    'rfcs/README.md': makeRfcsReadme(),
    'rfcs/0000-rfc-process.md': makeRfc('0000', 'RFC-lite process', [
      '| REQ-GOV-001 | Requirements shall be written before code (`D7141-001`). [example] | v0.0 |',
    ]),
    'rfcs/0005-agent-harness.md': makeRfc('0005', 'Agent harness', [
      '| REQ-HRN-001 | Harness artifacts sync from one source (`D7141-001`). [example] | v0.0 |',
      '| REQ-HRN-081 | Active harness review gate (`D7141-001`). [example] | v0.0 |',
      '| REQ-HRN-171 | Active amendment requirement (`D7141-001`). [example] | v0.0 |',
    ]),
    'rfcs/0008-repository-build-release.md': makeRfc('0008', 'Repository build and release', bldRows()),
    'rfcs/0014-harness-evaluation.md': makeRfc('0014', 'Harness evaluation', [
      '| REQ-HRN-263 | Active gate review schedule (`D7141-001`). [example] | v0.0 |',
      '| REQ-HRN-264 | Superseded by REQ-HRN-081 (`D1062-001`). [example] | v0.0 |',
    ]),
    'tools/sample/package.json': json({ name: '@viewsesh/sample', version: '0.0.0', private: true, type: 'module' }),
    ...docs,
  };
}

function lineOf(content: string, needle: string): number {
  const idx = content.split('\n').findIndex((l) => l.includes(needle));
  assert.ok(idx >= 0, `fixture bug: ${JSON.stringify(needle)} not found`);
  return idx + 1;
}

function describeFindings(res: DocRefsResult): string {
  return JSON.stringify(res.envelope.findings.map((f) => ({ file: f.file, line: f.line, rule: f.rule, token: f.token })));
}

/** Asserts a blocking finding of `rule` for `token` at `file:line` with the Found/Fix/Retest contract (D40ff-008). */
function assertBlockingFinding(
  res: DocRefsResult,
  spec: { file: string; line: number; rule: string; token: string; successor?: string; label: string },
): DocRefFinding {
  const hit = res.envelope.findings.find((f) => f.file === spec.file && f.line === spec.line && f.rule === spec.rule && f.token === spec.token);
  assert.ok(hit !== undefined, `${spec.label}: expected ${spec.rule} for ${spec.token} at ${spec.file}:${spec.line}; got ${describeFindings(res)}`);
  assert.equal(hit.severity, 'error', `${spec.label}: ${spec.token} must block`);
  if (spec.successor !== undefined) {
    assert.ok(hit.fix.includes(spec.successor), `${spec.label}: Fix must name active successor ${spec.successor}; got ${JSON.stringify(hit.fix)}`);
  }
  assert.equal(hit.retest, `npm run check:refs -- ${spec.file}`, `${spec.label}: Retest must rerun check:refs on the file`);
  assert.ok(
    res.stderr.includes(`Found: ${spec.file}:${spec.line} [${spec.rule}]`),
    `${spec.label}: stderr must carry the Found: line for ${spec.token}; got ${JSON.stringify(res.stderr)}`,
  );
  assert.match(res.stderr, /\nFix: /, `${spec.label}: stderr must carry a Fix: line`);
  assert.ok(res.stderr.includes(`Retest: npm run check:refs -- ${spec.file}`), `${spec.label}: stderr must carry the Retest: line`);
  return hit;
}

function assertClean(res: DocRefsResult, label: string): void {
  assert.equal(res.exitCode, 0, `${label}: expected exit 0; stderr=${res.stderr}; findings=${describeFindings(res)}`);
  assert.deepEqual(
    res.envelope.findings.filter((f) => f.severity === 'error'),
    [],
    `${label}: expected no blocking findings`,
  );
}

// ============================================================================
// REQ-GOV-087: the three #477 citation shapes
// ============================================================================

test('REQ-GOV-087 reports the three #477 continuation citations as superseded-req with Found, Fix naming the successor, and Retest', (t: TestContext) => {
  const agentic = ['# Agentic development', '', '- The red-first check keeps its evidence and', '  survives squash merges (REQ-BLD-043, 044).', ''].join('\n');
  const toolEvals = [
    '# Tool evaluations',
    '',
    '| Tool | Version | Requirements | Status |',
    '| --- | --- | --- | --- |',
    '| [Node.js](node.md) | 26.15.0 | `.node-version`, every CI Node job, the floor job (REQ-BLD-008 to 013, 088) | approved (D7141-001) |',
    '',
  ].join('\n');
  const rollout = [
    '# RFC-0014 rollout',
    '',
    'The schedule job stays with the review gate owned',
    'by REQ-HRN-081, and adds `gates:review` (REQ-HRN-263, 264). Still to',
    'come: the weekly issue.',
    '',
  ].join('\n');
  const root = fixtureRepo(
    t,
    makeTree({
      'docs/engineering/agentic-development.md': agentic,
      'docs/engineering/tool-evaluations/README.md': toolEvals,
      'docs/engineering/rfcs/0014-harness-evaluation-rollout.md': rollout,
      'docs/engineering/registry-sanity.md': '# Registry sanity\n\nCites REQ-BLD-044, REQ-BLD-088, REQ-HRN-264 and REQ-BLD-045 in full.\n',
    }),
  );

  // Fixture sanity: the synthetic registry already blocks the same IDs written in full.
  const sanity = runDocRefs({ root, files: ['docs/engineering/registry-sanity.md'] });
  assert.equal(sanity.exitCode, 1, `full-ID citations must block in this registry; findings=${describeFindings(sanity)}`);
  for (const [rule, token] of [
    ['superseded-req', 'REQ-BLD-044'],
    ['superseded-req', 'REQ-BLD-088'],
    ['superseded-req', 'REQ-HRN-264'],
    ['nonexistent-id', 'REQ-BLD-045'],
  ] as const) {
    assert.ok(
      sanity.envelope.findings.some((f) => f.rule === rule && f.token === token),
      `registry sanity: expected ${rule} ${token}; got ${describeFindings(sanity)}`,
    );
  }

  const cases = [
    { file: 'docs/engineering/agentic-development.md', content: agentic, needle: 'REQ-BLD-043, 044', token: 'REQ-BLD-044', successor: 'REQ-BLD-128' },
    {
      file: 'docs/engineering/tool-evaluations/README.md',
      content: toolEvals,
      needle: 'REQ-BLD-008 to 013, 088',
      token: 'REQ-BLD-088',
      successor: 'REQ-BLD-131',
    },
    {
      file: 'docs/engineering/rfcs/0014-harness-evaluation-rollout.md',
      content: rollout,
      needle: 'REQ-HRN-263, 264',
      token: 'REQ-HRN-264',
      successor: 'REQ-HRN-081',
    },
  ];
  for (const c of cases) {
    const res = runDocRefs({ root, files: [c.file] });
    assert.equal(res.exitCode, 1, `${c.needle} in ${c.file} must exit 1; findings=${describeFindings(res)}`);
    assertBlockingFinding(res, {
      file: c.file,
      line: lineOf(c.content, c.needle),
      rule: 'superseded-req',
      token: c.token,
      successor: c.successor,
      label: c.needle,
    });
  }
});

test('REQ-GOV-087 resolves superseded and nonexistent IDs in comma, range-end, and, Oxford, backticked, chained and wrapped continuations', (t: TestContext) => {
  const forms: ReadonlyArray<{ label: string; text: string; token: string; rule: 'superseded-req' | 'nonexistent-id'; successor?: string }> = [
    { label: 'comma superseded', text: 'Cites REQ-BLD-043, 044 here.', token: 'REQ-BLD-044', rule: 'superseded-req', successor: 'REQ-BLD-128' },
    { label: 'comma nonexistent', text: 'Cites REQ-BLD-043, 045 here.', token: 'REQ-BLD-045', rule: 'nonexistent-id' },
    { label: 'range end superseded', text: 'Cites REQ-BLD-008 to 013, 088 here.', token: 'REQ-BLD-088', rule: 'superseded-req', successor: 'REQ-BLD-131' },
    { label: 'range end nonexistent', text: 'Cites REQ-BLD-008 to 013, 045 here.', token: 'REQ-BLD-045', rule: 'nonexistent-id' },
    { label: 'and superseded', text: 'Cites REQ-BLD-043 and 044 here.', token: 'REQ-BLD-044', rule: 'superseded-req', successor: 'REQ-BLD-128' },
    { label: 'and nonexistent', text: 'Cites REQ-BLD-043 and 045 here.', token: 'REQ-BLD-045', rule: 'nonexistent-id' },
    { label: 'chained list', text: 'Cites REQ-BLD-043, 128 and 088 here.', token: 'REQ-BLD-088', rule: 'superseded-req', successor: 'REQ-BLD-131' },
    { label: 'Oxford comma', text: 'Cites REQ-BLD-043, 128, and 044 here.', token: 'REQ-BLD-044', rule: 'superseded-req', successor: 'REQ-BLD-128' },
    { label: 'backticked', text: 'Cites `REQ-BLD-043`, `044` here.', token: 'REQ-BLD-044', rule: 'superseded-req', successor: 'REQ-BLD-128' },
    {
      label: 'backticked range end',
      text: 'Cites `REQ-BLD-008` to `013`, `088` here.',
      token: 'REQ-BLD-088',
      rule: 'superseded-req',
      successor: 'REQ-BLD-131',
    },
    { label: 'other area', text: 'Cites REQ-HRN-263, 264 here.', token: 'REQ-HRN-264', rule: 'superseded-req', successor: 'REQ-HRN-081' },
  ];
  const docs: Tree = {};
  forms.forEach((f, i) => {
    docs[`docs/forms/form-${i}.md`] = `# Form ${i}\n\n${f.text}\n`;
  });
  const wrapped = '# Wrapped\n\nThe squash merge keeps REQ-BLD-043,\n044 in one paragraph.\n';
  docs['docs/forms/wrapped.md'] = wrapped;
  const root = fixtureRepo(t, makeTree(docs));

  forms.forEach((f, i) => {
    const file = `docs/forms/form-${i}.md`;
    const res = runDocRefs({ root, files: [file] });
    assert.equal(res.exitCode, 1, `${f.label} (${f.text}) must exit 1; findings=${describeFindings(res)}`);
    assertBlockingFinding(res, { file, line: 3, rule: f.rule, token: f.token, successor: f.successor, label: f.label });
  });

  // The finding sits on the line that carries the bare continuation number (line 4), not the anchor line.
  const wrappedRes = runDocRefs({ root, files: ['docs/forms/wrapped.md'] });
  assert.equal(wrappedRes.exitCode, 1, `a continuation wrapped onto the next prose line must exit 1; findings=${describeFindings(wrappedRes)}`);
  assertBlockingFinding(wrappedRes, {
    file: 'docs/forms/wrapped.md',
    line: lineOf(wrapped, '044 in one paragraph'),
    rule: 'superseded-req',
    token: 'REQ-BLD-044',
    successor: 'REQ-BLD-128',
    label: 'wrapped continuation',
  });
});

test('REQ-GOV-087 keeps valid continuations, years, short counts, lineage heads, list boundaries, reserved ranges, fences, archives and other ID families unflagged while continuations take the checks', (t: TestContext) => {
  const negatives: Tree = {
    'docs/neg/valid.md': '# Valid\n\nCites REQ-BLD-043, 128 and 131, and REQ-BLD-008 to 013, 043.\n',
    'docs/neg/years.md': '# Years\n\nCites REQ-BLD-043, 2026 and REQ-BLD-043 and 2027 releases.\n',
    'docs/neg/counts.md': '# Counts\n\nCites REQ-BLD-043, 12 cases and REQ-BLD-043 and 7 more.\n',
    // The lineage keyword exempts the superseded head ID; the active continuation after it stays clean.
    'docs/neg/lineage.md': '# Lineage\n\nThis rule replaces REQ-BLD-044, 128 and retires REQ-BLD-088 and 131.\n',
    // A sentence end, a semicolon or an intervening word ends the list, so 044 and 045 below are not continuations.
    'docs/neg/sentence-end.md': '# Sentence end\n\nCites REQ-BLD-043. 044 runs were counted. Cites REQ-BLD-043. 045 more.\n',
    'docs/neg/semicolon.md': '# Semicolon\n\nCites REQ-BLD-043; 044 runs were counted, and REQ-BLD-043; 045 more.\n',
    'docs/neg/intervening.md': '# Intervening words\n\nCites REQ-BLD-043 with 044 retries and REQ-BLD-043 and then 045 more.\n',
    'docs/neg/reserved.md': '# Reserved\n\nHarness IDs `REQ-HRN-001` to `099`, `170` to `199` stay reserved.\n',
    'docs/neg/fenced.md': '# Fenced\n\n```text\nREQ-BLD-043, 044 and 045\n```\n',
    'docs/neg/other-ids.md': '# Other IDs\n\nCites D7141-001, 999 and RFC-0008, 0099 without requirement continuations.\n',
    'docs/engineering/rfcs/0008-repository-build-release-history.md': '# RFC-0008 History\n\nImmutable archive citing REQ-BLD-043, 044 and 045.\n',
  };
  const root = fixtureRepo(t, makeTree(negatives));

  // Negative controls first: each must pass before and after the continuation check lands.
  for (const file of Object.keys(negatives)) {
    assertClean(runDocRefs({ root, files: [file] }), file);
  }

  // The same registry with a plain continuation blocks, so the controls above are not vacuous.
  const positive = 'docs/neg/positive.md';
  const posRoot = fixtureRepo(t, makeTree({ [positive]: '# Positive\n\nCites REQ-BLD-043, 044 and 045.\n' }));
  const posRes = runDocRefs({ root: posRoot, files: [positive] });
  assert.equal(posRes.exitCode, 1, `plain continuations must block; findings=${describeFindings(posRes)}`);
  assertBlockingFinding(posRes, {
    file: positive,
    line: 3,
    rule: 'superseded-req',
    token: 'REQ-BLD-044',
    successor: 'REQ-BLD-128',
    label: 'positive superseded',
  });
  assertBlockingFinding(posRes, { file: positive, line: 3, rule: 'nonexistent-id', token: 'REQ-BLD-045', label: 'positive nonexistent' });
});

test('REQ-GOV-087 exempts only the ID immediately after a lineage keyword, so a superseded or nonexistent continuation after a lineage head blocks', (t: TestContext) => {
  const files: Tree = {
    'docs/lineage/sanity-head.md': '# Lineage head\n\nThis rule replaces REQ-BLD-044 outright.\n',
    'docs/lineage/sanity-full-list.md': '# Lineage full list\n\nThis rule replaces REQ-BLD-043, REQ-BLD-044 outright.\n',
    'docs/lineage/replaces.md': '# Replaces\n\nThis rule replaces REQ-BLD-043, 044 outright.\n',
    'docs/lineage/retires.md': '# Retires\n\nThis rule retires REQ-BLD-043 and 088 outright.\n',
    'docs/lineage/replaces-nonexistent.md': '# Replaces nonexistent\n\nThis rule replaces REQ-BLD-043, 045 outright.\n',
  };
  const root = fixtureRepo(t, makeTree(files));

  // Registry sanity (passes today): the keyword exempts the head ID, and a second full ID in the list still blocks.
  assertClean(runDocRefs({ root, files: ['docs/lineage/sanity-head.md'] }), 'lineage head');
  const full = runDocRefs({ root, files: ['docs/lineage/sanity-full-list.md'] });
  assert.equal(full.exitCode, 1, `a second full ID after a lineage head must block; findings=${describeFindings(full)}`);
  assertBlockingFinding(full, {
    file: 'docs/lineage/sanity-full-list.md',
    line: 3,
    rule: 'superseded-req',
    token: 'REQ-BLD-044',
    successor: 'REQ-BLD-128',
    label: 'full-ID list after lineage head',
  });

  // Continuations take the same checks as the full-ID list above.
  const cases = [
    { file: 'docs/lineage/replaces.md', rule: 'superseded-req', token: 'REQ-BLD-044', successor: 'REQ-BLD-128' },
    { file: 'docs/lineage/retires.md', rule: 'superseded-req', token: 'REQ-BLD-088', successor: 'REQ-BLD-131' },
    { file: 'docs/lineage/replaces-nonexistent.md', rule: 'nonexistent-id', token: 'REQ-BLD-045', successor: undefined },
  ] as const;
  for (const c of cases) {
    const res = runDocRefs({ root, files: [c.file] });
    assert.equal(res.exitCode, 1, `${c.file}: a continuation after a lineage head must block; findings=${describeFindings(res)}`);
    assertBlockingFinding(res, { file: c.file, line: 3, rule: c.rule, token: c.token, successor: c.successor, label: c.file });
  }
});

test('REQ-GOV-087 resolves a three-digit count after a REQ list in an active file as an ID of that area (REQ-BLD-043, 500 ms reports nonexistent REQ-BLD-500)', (t: TestContext) => {
  const file = 'docs/perf/three-digit-count.md';
  const files: Tree = {
    'docs/perf/sanity.md': '# Sanity\n\nCites REQ-BLD-500 in full.\n',
    [file]: '# Three-digit count\n\nThe budget in REQ-BLD-043, 500 ms stays fixed.\n',
  };
  const root = fixtureRepo(t, makeTree(files));

  // Registry sanity (passes today): the full ID is nonexistent here.
  const sanity = runDocRefs({ root, files: ['docs/perf/sanity.md'] });
  assert.ok(
    sanity.envelope.findings.some((f) => f.rule === 'nonexistent-id' && f.token === 'REQ-BLD-500'),
    `registry sanity: expected nonexistent-id REQ-BLD-500; got ${describeFindings(sanity)}`,
  );

  // Only three-digit numbers resolve (#477 constraint), so a three-digit count is read as a continuation ID.
  const res = runDocRefs({ root, files: [file] });
  assert.equal(res.exitCode, 1, `a three-digit count after a REQ list must block; findings=${describeFindings(res)}`);
  assertBlockingFinding(res, { file, line: 3, rule: 'nonexistent-id', token: 'REQ-BLD-500', label: 'three-digit count' });
});

// ============================================================================
// REQ-GOV-085: waivers keep their behavior for continuation tokens
// ============================================================================

test('REQ-GOV-085 check-refs-allow waiver naming a resolved continuation ID suppresses its superseded-req finding and is reported as active', (t: TestContext) => {
  const file = 'docs/waived.md';
  const content = [
    '# Waived',
    '',
    '<!-- check-refs-allow: REQ-BLD-044 — historical squash-merge citation kept verbatim for provenance -->',
    'The squash-merge evidence trail cites REQ-BLD-043, 044 as written.',
    '',
  ].join('\n');
  const root = fixtureRepo(t, makeTree({ [file]: content }));
  const res = runDocRefs({ root, files: [file] });
  assert.equal(res.exitCode, 0, `a waiver for the resolved continuation must match its finding and exit 0; stderr=${res.stderr}`);
  assert.equal(res.envelope.blockingCount, 0);
  assert.ok(
    res.envelope.activeWaivers.some((w) => w.file === file && w.token === 'REQ-BLD-044'),
    `expected activeWaivers to record REQ-BLD-044; got ${JSON.stringify(res.envelope.activeWaivers)}`,
  );
});

// ============================================================================
// REQ-GOV-087: continuation ranges, cross-area range ends and hyphenated counts (#477 review)
// ============================================================================

function blockingTokensOn(res: DocRefsResult, file: string, line: number): string[] {
  return res.envelope.findings
    .filter((f) => f.file === file && f.line === line && f.severity === 'error')
    .map((f) => f.token)
    .sort();
}

// The superseded interior and end of REQ-BLD-218 to 222 in the synthetic registry, with their recorded successors.
const BLD_218_TO_222: ReadonlyArray<readonly [string, string]> = [
  ['REQ-BLD-220', 'REQ-BLD-200'],
  ['REQ-BLD-221', 'REQ-BLD-201'],
  ['REQ-BLD-222', 'REQ-BLD-202'],
];

test('REQ-GOV-087 checks the interior and end of a range that starts with a bare continuation for superseded IDs, as a full-ID range does, in to, en dash, hyphen, .., backticked, and-led, after-range, chained, other-area and wrapped forms', (t: TestContext) => {
  const forms: ReadonlyArray<{ label: string; text: string; want: ReadonlyArray<readonly [string, string]> }> = [
    { label: 'to', text: 'Cites REQ-BLD-043, 218 to 222 here.', want: BLD_218_TO_222 },
    { label: 'en dash', text: 'Cites REQ-BLD-043, 218\u2013222 here.', want: BLD_218_TO_222 },
    { label: 'spaced en dash', text: 'Cites REQ-BLD-043, 218 \u2013 222 here.', want: BLD_218_TO_222 },
    { label: 'hyphen', text: 'Cites REQ-BLD-043, 218-222 here.', want: BLD_218_TO_222 },
    { label: 'dots', text: 'Cites REQ-BLD-043, 218..222 here.', want: BLD_218_TO_222 },
    { label: 'backticked en dash', text: 'Cites `REQ-BLD-043`, `218`\u2013`222` here.', want: BLD_218_TO_222 },
    { label: 'backticked to', text: 'Cites `REQ-BLD-043`, `218` to `222` here.', want: BLD_218_TO_222 },
    { label: 'and-led', text: 'Cites REQ-BLD-043 and 218 to 222 here.', want: BLD_218_TO_222 },
    { label: 'after a full-ID range end', text: 'Cites REQ-BLD-008 to 013, 218 to 222 here.', want: BLD_218_TO_222 },
    { label: 'second range in a chain', text: 'Cites REQ-BLD-043, 200 to 205, 218 to 222 here.', want: BLD_218_TO_222 },
    { label: 'superseded end only', text: 'Cites REQ-BLD-043, 210 to 220 here.', want: [['REQ-BLD-220', 'REQ-BLD-200']] },
    // Dedup: the later bare 221 and the range interior 221 on the same line raise one finding, as for full-ID ranges.
    { label: 'dedup with a later continuation', text: 'Cites REQ-BLD-043, 218 to 222, 221 here.', want: BLD_218_TO_222 },
    { label: 'other area', text: 'Cites REQ-HRN-081, 171 to 264 here.', want: [['REQ-HRN-264', 'REQ-HRN-081']] },
  ];
  const docs: Tree = {};
  forms.forEach((f, i) => {
    docs[`docs/cont-range/form-${i}.md`] = `# Continuation range ${i}\n\n${f.text}\n`;
  });
  const wrapped = '# Wrapped continuation range\n\nThe list keeps REQ-BLD-043,\n218 to 222 in one paragraph.\n';
  docs['docs/cont-range/wrapped.md'] = wrapped;
  const sanityFile = 'docs/cont-range/sanity.md';
  docs[sanityFile] = '# Full-ID range sanity\n\nCites REQ-BLD-218 to 222 here.\n\nCites REQ-HRN-171 to 264 here.\n';
  const root = fixtureRepo(t, makeTree(docs));

  // Full-ID sanity (passes today): the same ranges written with a full start ID flag exactly these interior and end IDs.
  const sanity = runDocRefs({ root, files: [sanityFile] });
  assert.deepEqual(
    blockingTokensOn(sanity, sanityFile, 3),
    ['REQ-BLD-220', 'REQ-BLD-221', 'REQ-BLD-222'],
    `full-ID range sanity; got ${describeFindings(sanity)}`,
  );
  assert.deepEqual(blockingTokensOn(sanity, sanityFile, 5), ['REQ-HRN-264'], `full-ID other-area range sanity; got ${describeFindings(sanity)}`);

  forms.forEach((f, i) => {
    const file = `docs/cont-range/form-${i}.md`;
    const res = runDocRefs({ root, files: [file] });
    assert.equal(res.exitCode, 1, `${f.label} (${f.text}) must exit 1; findings=${describeFindings(res)}`);
    assert.deepEqual(
      blockingTokensOn(res, file, 3),
      f.want.map(([token]) => token).sort(),
      `${f.label} (${f.text}) must flag exactly the superseded interior and end, once each; got ${describeFindings(res)}`,
    );
    for (const [token, successor] of f.want) {
      assertBlockingFinding(res, { file, line: 3, rule: 'superseded-req', token, successor, label: `${f.label} ${token}` });
    }
  });

  // The findings sit on the line that carries the continuation range start (line 4), not the anchor line.
  const wrappedFile = 'docs/cont-range/wrapped.md';
  const wrappedRes = runDocRefs({ root, files: [wrappedFile] });
  const wrappedLine = lineOf(wrapped, '218 to 222 in one paragraph');
  assert.deepEqual(
    blockingTokensOn(wrappedRes, wrappedFile, wrappedLine),
    ['REQ-BLD-220', 'REQ-BLD-221', 'REQ-BLD-222'],
    `a continuation range wrapped onto the next prose line; got ${describeFindings(wrappedRes)}`,
  );
});

test('REQ-GOV-087 keeps all-active, undefined-end, over-200-span and lineage-exempt full ranges clean while a continuation range after a lineage head still blocks', (t: TestContext) => {
  const negatives: Tree = {
    'docs/cont-range-neg/all-active.md': '# All active\n\nCites REQ-BLD-043, 200 to 219 here.\n',
    // Superseded-only, as for full-ID ranges: an undefined interior or end number (014) stays unflagged.
    'docs/cont-range-neg/undefined-end.md': '# Undefined end\n\nCites REQ-BLD-043, 010 to 014 here.\n',
    // A span over 200 skips the interior check, as for full-ID ranges (220 to 239 stay unflagged).
    'docs/cont-range-neg/wide-span.md': '# Wide span\n\nCites REQ-BLD-043, 009 to 239 here.\n',
    'docs/cont-range-neg/lineage-full-range.md': '# Lineage full range\n\nThis rule replaces REQ-BLD-220 to 222 outright.\n',
    'docs/cont-range-neg/full-all-active.md': '# Full all active\n\nCites REQ-BLD-200 to 219 here.\n',
    'docs/cont-range-neg/full-undefined-end.md': '# Full undefined end\n\nCites REQ-BLD-010 to 014 here.\n',
    'docs/cont-range-neg/full-wide-span.md': '# Full wide span\n\nCites REQ-BLD-009 to 239 here.\n',
  };
  const lineageFile = 'docs/cont-range-neg/lineage-head.md';
  const root = fixtureRepo(t, makeTree({ ...negatives, [lineageFile]: '# Lineage head\n\nThis rule replaces REQ-BLD-044, 218 to 222 outright.\n' }));

  // Negative controls (pass before and after the fix).
  for (const file of Object.keys(negatives)) {
    assertClean(runDocRefs({ root, files: [file] }), file);
  }

  // The lineage keyword exempts only the head ID right after it; the continuation range after it takes the checks.
  const res = runDocRefs({ root, files: [lineageFile] });
  assert.ok(
    !res.envelope.findings.some((f) => f.token === 'REQ-BLD-044' && f.severity === 'error'),
    `the lineage head REQ-BLD-044 stays exempt; got ${describeFindings(res)}`,
  );
  assert.equal(res.exitCode, 1, `a continuation range after a lineage head must block; findings=${describeFindings(res)}`);
  assert.deepEqual(
    blockingTokensOn(res, lineageFile, 3),
    ['REQ-BLD-220', 'REQ-BLD-221', 'REQ-BLD-222'],
    `continuation range after lineage head; got ${describeFindings(res)}`,
  );
  for (const [token, successor] of BLD_218_TO_222) {
    assertBlockingFinding(res, { file: lineageFile, line: 3, rule: 'superseded-req', token, successor, label: `lineage head ${token}` });
  }
});

test('REQ-GOV-087 resolves continuations after a range end that carries its own area to the end ID area, not the first ID area', (t: TestContext) => {
  const sanityFile = 'docs/cross-area/sanity.md';
  const forms: ReadonlyArray<{ label: string; text: string; token: string; successor: string; wrong: string }> = [
    { label: 'BLD to HRN', text: 'Cites REQ-BLD-008 to REQ-HRN-263, 264 here.', token: 'REQ-HRN-264', successor: 'REQ-HRN-081', wrong: 'REQ-BLD-264' },
    {
      label: 'backticked BLD to HRN',
      text: 'Cites `REQ-BLD-008` to `REQ-HRN-263`, `264` here.',
      token: 'REQ-HRN-264',
      successor: 'REQ-HRN-081',
      wrong: 'REQ-BLD-264',
    },
    { label: 'HRN to BLD', text: 'Cites REQ-HRN-081 to REQ-BLD-013, 088 here.', token: 'REQ-BLD-088', successor: 'REQ-BLD-131', wrong: 'REQ-HRN-088' },
    {
      label: 'HRN en dash BLD with and',
      text: 'Cites REQ-HRN-081\u2013REQ-BLD-013 and 088 here.',
      token: 'REQ-BLD-088',
      successor: 'REQ-BLD-131',
      wrong: 'REQ-HRN-088',
    },
  ];
  const docs: Tree = { [sanityFile]: '# Sanity\n\nCites REQ-HRN-264, REQ-BLD-264, REQ-BLD-088 and REQ-HRN-088 in full.\n' };
  forms.forEach((f, i) => {
    docs[`docs/cross-area/form-${i}.md`] = `# Cross-area range ${i}\n\n${f.text}\n`;
  });
  const root = fixtureRepo(t, makeTree(docs));

  // Full-ID sanity (passes today): the end-area IDs are superseded and the first-ID-area IDs are undefined.
  const sanity = runDocRefs({ root, files: [sanityFile] });
  for (const [rule, token] of [
    ['superseded-req', 'REQ-HRN-264'],
    ['nonexistent-id', 'REQ-BLD-264'],
    ['superseded-req', 'REQ-BLD-088'],
    ['nonexistent-id', 'REQ-HRN-088'],
  ] as const) {
    assert.ok(
      sanity.envelope.findings.some((f) => f.rule === rule && f.token === token),
      `registry sanity: expected ${rule} ${token}; got ${describeFindings(sanity)}`,
    );
  }

  forms.forEach((f, i) => {
    const file = `docs/cross-area/form-${i}.md`;
    const res = runDocRefs({ root, files: [file] });
    assert.ok(
      !res.envelope.findings.some((x) => x.token === f.wrong),
      `${f.label} (${f.text}) must not resolve the continuation to the first ID's area (${f.wrong}); got ${describeFindings(res)}`,
    );
    assert.equal(res.exitCode, 1, `${f.label} (${f.text}) must exit 1; findings=${describeFindings(res)}`);
    assert.deepEqual(blockingTokensOn(res, file, 3), [f.token], `${f.label} (${f.text}); got ${describeFindings(res)}`);
    assertBlockingFinding(res, { file, line: 3, rule: 'superseded-req', token: f.token, successor: f.successor, label: f.label });
  });
});

test('REQ-GOV-087 reads a three-digit number followed by a hyphen and a letter (300-second) as a count, not a continuation, while 500 ms and hyphen-digit ranges still resolve', (t: TestContext) => {
  const sanityFile = 'docs/hyphen-counts/sanity.md';
  const counts: Tree = {
    'docs/hyphen-counts/comma.md': '# Comma\n\nThe probe in REQ-BLD-043, 300-second timeouts stays fixed.\n',
    'docs/hyphen-counts/and-superseded.md': '# And superseded\n\nCites REQ-BLD-043 and 220-series runs.\n',
    'docs/hyphen-counts/after-range.md': '# After range\n\nCites REQ-BLD-008 to 013, 300-second runs.\n',
    'docs/hyphen-counts/chain.md': '# Chain\n\nCites REQ-BLD-043, 128 and 250-item batches.\n',
  };
  const msFile = 'docs/hyphen-counts/ms.md';
  const hyphenRangeFile = 'docs/hyphen-counts/hyphen-range.md';
  const root = fixtureRepo(
    t,
    makeTree({
      ...counts,
      [sanityFile]: '# Sanity\n\nCites REQ-BLD-300, REQ-BLD-220 and REQ-BLD-250 in full.\n',
      [msFile]: '# Milliseconds\n\nThe budget in REQ-BLD-043, 500 ms stays fixed.\n',
      [hyphenRangeFile]: '# Hyphen range\n\nCites REQ-BLD-043, 220-222 here.\n',
    }),
  );

  // Full-ID sanity (passes today): each number written as a full ID blocks in this registry.
  const sanity = runDocRefs({ root, files: [sanityFile] });
  for (const [rule, token] of [
    ['nonexistent-id', 'REQ-BLD-300'],
    ['superseded-req', 'REQ-BLD-220'],
    ['nonexistent-id', 'REQ-BLD-250'],
  ] as const) {
    assert.ok(
      sanity.envelope.findings.some((f) => f.rule === rule && f.token === token),
      `registry sanity: expected ${rule} ${token}; got ${describeFindings(sanity)}`,
    );
  }

  // Positive controls (pass today): a space-separated count still resolves, and a hyphen followed by a digit is a range.
  const ms = runDocRefs({ root, files: [msFile] });
  assertBlockingFinding(ms, { file: msFile, line: 3, rule: 'nonexistent-id', token: 'REQ-BLD-500', label: '500 ms' });
  const hyphenRange = runDocRefs({ root, files: [hyphenRangeFile] });
  assertBlockingFinding(hyphenRange, {
    file: hyphenRangeFile,
    line: 3,
    rule: 'superseded-req',
    token: 'REQ-BLD-220',
    successor: 'REQ-BLD-200',
    label: 'hyphen-digit range start',
  });

  for (const file of Object.keys(counts)) {
    assertClean(runDocRefs({ root, files: [file] }), `${file}: a hyphen-letter suffix marks a count`);
  }
});

// ============================================================================
// REQ-GOV-087 [property]: seeded continuation inputs (REQ-BLD-236)
// ============================================================================

const DEFAULT_CONTINUATION_PROP_SEED = 47_702_087;
const PROP_CASES = 120;

type Expect = { rule: 'superseded-req' | 'nonexistent-id'; token: string; successor?: string };
type PropClass = 'comma' | 'and' | 'range' | 'range-edge' | 'chain' | 'oxford' | 'multi' | 'boundary' | 'malformed' | 'continuation-range';
type PropCase = { cls: PropClass; text: string; expect: Expect[] };

// Cases cycle through every class, so any replay seed covers all of them.
const PROP_CLASSES: readonly PropClass[] = ['comma', 'and', 'range', 'range-edge', 'chain', 'oxford', 'multi', 'boundary', 'malformed'];

// Numbers that block when cited: superseded rows and undefined numbers of the synthetic registry.
const BLD_FLAGGED: readonly number[] = [...BLD_SUPERSEDED.keys(), ...BLD_UNDEFINED];
const BLD_ANY: readonly number[] = [...BLD_ACTIVE, ...BLD_FLAGGED];
// Boundary values: 000 and 999, the lowest defined row 008 and its undefined neighbour 007, the highest defined row
// 239 (superseded) and its undefined neighbour 240, the top undefined number 289 and 290 past it, and the active
// anchor-range edges 200 and 219. 001 stays out: it is the reserved range-start token of the fixture's ranges table.
const BLD_BOUNDARY: readonly number[] = [0, 999, 7, 8, 239, 240, 289, 290, 200, 219];
// The widest range span whose interior takes the superseded check (RFC-0040 REQ-GOV-087 bounded interior checks).
const REQ_RANGE_SPAN_LIMIT = 200;

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

/** The test's own oracle: the findings a citation of REQ-BLD-<n> must raise in the synthetic registry. */
function expectFor(n: number): Expect[] {
  const token = `REQ-BLD-${pad3(n)}`;
  if (BLD_ACTIVE.includes(n)) return [];
  const succ = BLD_SUPERSEDED.get(n);
  if (succ !== undefined) return [{ rule: 'superseded-req', token, successor: `REQ-BLD-${pad3(succ)}` }];
  return [{ rule: 'nonexistent-id', token }];
}

function genCase(rand: () => number, cls: PropClass): PropCase {
  const bt = rand() < 0.3 ? '`' : '';
  const q = (s: string): string => `${bt}${s}${bt}`;
  // Range classes keep the anchor below 219 so every range interior and end stays active.
  const rangeClass = cls === 'range' || cls === 'range-edge';
  const anchorNum = pick(
    rand,
    BLD_ACTIVE.filter((n) => n >= 200 && (!rangeClass || n < 219)),
  );
  const anchor = q(`REQ-BLD-${pad3(anchorNum)}`);
  const taken = new Set<number>([anchorNum]);
  const expect: Expect[] = [];
  /** Picks a number not yet on the line, records its expected findings and returns it as a continuation token. */
  const cont = (pool: readonly number[]): string => {
    const n = pick(
      rand,
      pool.filter((x) => !taken.has(x)),
    );
    taken.add(n);
    expect.push(...expectFor(n));
    return q(pad3(n));
  };

  let cite: string;
  switch (cls) {
    case 'comma':
      cite = `${anchor}, ${cont(BLD_ANY)}`;
      break;
    case 'and':
      cite = `${anchor} and ${cont(BLD_ANY)}`;
      break;
    case 'range': {
      const end = anchorNum + 1 + Math.floor(rand() * (219 - anchorNum));
      taken.add(end);
      cite = `${anchor} to ${q(pad3(end))}, ${cont(BLD_ANY)}`;
      break;
    }
    case 'range-edge':
      taken.add(anchorNum + 1);
      cite = `${anchor} to ${q(pad3(anchorNum + 1))}, ${cont(BLD_ANY)}`;
      break;
    case 'chain': {
      const mid = cont(BLD_ANY);
      cite = `${anchor}, ${mid} and ${cont(BLD_ANY)}`;
      break;
    }
    case 'oxford': {
      const mid = cont(BLD_ANY);
      cite = `${anchor}, ${mid}, and ${cont(BLD_ANY)}`;
      break;
    }
    case 'multi': {
      // Two or more flagged continuations on one line, the first two always in the middle of the chain.
      const first = cont(BLD_FLAGGED);
      const second = cont(BLD_FLAGGED);
      cite = `${anchor}, ${first}, ${second} and ${cont(BLD_ANY)}`;
      break;
    }
    case 'boundary':
      cite = `${anchor}${rand() < 0.5 ? ',' : ' and'} ${cont(BLD_BOUNDARY)}`;
      break;
    case 'malformed': {
      // One-, two- and four-digit numbers and years after a REQ list are not continuations and stay unflagged.
      const size = pick(rand, ['one', 'two', 'four', 'year'] as const);
      let n: number;
      if (size === 'one') n = 1 + Math.floor(rand() * 9);
      else if (size === 'two') n = 10 + Math.floor(rand() * 90);
      else if (size === 'four') n = 1000 + Math.floor(rand() * 9000);
      else n = 2019 + Math.floor(rand() * 12);
      const shape = pick(rand, ['comma', 'and', 'after-list'] as const);
      if (shape === 'comma') cite = `${anchor}, ${q(String(n))} cases`;
      else if (shape === 'and') cite = `${anchor} and ${q(String(n))} more`;
      else cite = `${anchor}, ${cont(BLD_ACTIVE)} and ${q(String(n))} releases`;
      break;
    }
    case 'continuation-range': {
      // A bare continuation that starts a range: the start takes the full checks, and the interior and end take the
      // superseded-only check a full-ID range gets (span <= 200, same area); undefined interior numbers stay clean.
      const joiner = rand() < 0.25 ? ' and ' : ', ';
      const start = pick(
        rand,
        BLD_ANY.filter((x) => !taken.has(x) && x <= 280),
      );
      taken.add(start);
      expect.push(...expectFor(start));
      const end = start + 1 + Math.floor(rand() * Math.min(REQ_RANGE_SPAN_LIMIT, 290 - start));
      for (let k = start + 1; k <= end; k += 1) {
        const succ = BLD_SUPERSEDED.get(k);
        if (succ !== undefined) expect.push({ rule: 'superseded-req', token: `REQ-BLD-${pad3(k)}`, successor: `REQ-BLD-${pad3(succ)}` });
      }
      const sep = pick(rand, [' to ', '\u2013', ' \u2013 ', '-', '..'] as const);
      cite = `${anchor}${joiner}${q(pad3(start))}${sep}${q(pad3(end))}`;
      // Half the lines go on after the range end with a continuation outside the range (no dedup overlap).
      if (rand() < 0.5) cite += `, ${cont(BLD_ANY.filter((x) => x < start || x > end))}`;
      break;
    }
    default:
      throw new Error(`unknown property class ${String(cls)}`);
  }
  return { cls, text: `Generated ${cls} citation ${cite} stays in one list.`, expect };
}

test('REQ-GOV-087 property: >= 100 seeded continuation citations across comma, and, range, range-edge, chain, Oxford, multi-target, boundary and malformed classes flag exactly their superseded and nonexistent targets with successor-naming Fix and Retest', (t: TestContext) => {
  assertPropSeedContract(DEFAULT_CONTINUATION_PROP_SEED);
  const seed = resolvePropSeed(DEFAULT_CONTINUATION_PROP_SEED);
  t.diagnostic(`REQ-GOV-087 continuation property ${seedHint(seed)}`);
  const rand = createPrng(seed);

  const cases: PropCase[] = Array.from({ length: PROP_CASES }, (_, i) => genCase(rand, PROP_CLASSES[i % PROP_CLASSES.length]));
  assert.ok(cases.length >= 100, 'property suite must generate at least 100 inputs (REQ-BLD-236)');
  for (const cls of PROP_CLASSES)
    assert.ok(
      cases.some((c) => c.cls === cls),
      `generator must cover class ${cls} ${seedHint(seed)}`,
    );
  assert.ok(
    cases.some((c) => c.expect.some((e) => e.rule === 'superseded-req')) &&
      cases.some((c) => c.expect.some((e) => e.rule === 'nonexistent-id')) &&
      cases.some((c) => c.expect.length === 0) &&
      cases.some((c) => c.expect.length >= 2),
    `generator must cover superseded, nonexistent, clean and multi-target lines ${seedHint(seed)}`,
  );

  const file = 'docs/generated/continuations.md';
  const sanityFile = 'docs/generated/boundary-sanity.md';
  const sanityLines = ['# Boundary sanity', '', ...BLD_BOUNDARY.map((n) => `- Cites REQ-BLD-${pad3(n)} in full.`), ''];
  const lines = ['# Generated continuations', ''];
  const caseLine: number[] = [];
  for (const c of cases) {
    caseLine.push(lines.length + 1);
    lines.push(c.text, '');
  }
  const root = fixtureRepo(t, makeTree({ [file]: lines.join('\n'), [sanityFile]: sanityLines.join('\n') }));

  // Registry sanity (passes today): each boundary value written as a full ID raises exactly the oracle's findings.
  const sanity = runDocRefs({ root, files: [sanityFile] });
  for (const n of BLD_BOUNDARY) {
    const want = expectFor(n);
    const got = sanity.envelope.findings.filter((f) => f.token === `REQ-BLD-${pad3(n)}` && f.severity === 'error');
    assert.deepEqual(
      got.map((f) => f.rule),
      want.map((e) => e.rule),
      `registry sanity for full ID REQ-BLD-${pad3(n)}; got ${describeFindings(sanity)}`,
    );
  }

  const res = runDocRefs({ root, files: [file] });

  const expectedCount = cases.reduce((n, c) => n + c.expect.length, 0);
  assert.equal(res.exitCode, expectedCount > 0 ? 1 : 0, `exit status ${seedHint(seed)}`);
  cases.forEach((c, i) => {
    const line = caseLine[i];
    const got = res.envelope.findings.filter((f) => f.line === line && f.severity === 'error');
    assert.equal(
      got.length,
      c.expect.length,
      `case ${i} (${c.text}) expected ${JSON.stringify(c.expect)}; got ${JSON.stringify(got.map((f) => [f.rule, f.token]))} ${seedHint(seed)}`,
    );
    for (const e of c.expect) {
      const hit = got.find((f) => f.rule === e.rule && f.token === e.token);
      assert.ok(hit !== undefined, `case ${i} (${c.text}) expected ${e.rule} ${e.token} ${seedHint(seed)}`);
      if (e.successor !== undefined) assert.ok(hit.fix.includes(e.successor), `case ${i} Fix must name ${e.successor}; got ${hit.fix} ${seedHint(seed)}`);
      assert.equal(hit.retest, `npm run check:refs -- ${file}`, `case ${i} Retest ${seedHint(seed)}`);
    }
  });
});

test('REQ-GOV-087 property: >= 100 seeded continuation-range citations flag the start by the full checks and exactly the superseded interior and end IDs with successor-naming Fix and Retest', (t: TestContext) => {
  assertPropSeedContract(DEFAULT_CONTINUATION_PROP_SEED);
  const seed = resolvePropSeed(DEFAULT_CONTINUATION_PROP_SEED);
  t.diagnostic(`REQ-GOV-087 continuation-range property ${seedHint(seed)}`);
  const rand = createPrng(seed);

  const cases: PropCase[] = Array.from({ length: PROP_CASES }, () => genCase(rand, 'continuation-range'));
  assert.ok(cases.length >= 100, 'property suite must generate at least 100 inputs (REQ-BLD-236)');
  const interiorFlagged = (c: PropCase): boolean => {
    const startToken = /, `?(\d{3})|and `?(\d{3})/.exec(c.text);
    const start = startToken === null ? '' : `REQ-BLD-${startToken[1] ?? startToken[2]}`;
    return c.expect.some((e) => e.rule === 'superseded-req' && e.token !== start);
  };
  assert.ok(
    cases.some(interiorFlagged) && cases.some((c) => c.expect.length === 0) && cases.some((c) => c.expect.some((e) => e.rule === 'nonexistent-id')),
    `generator must cover superseded interiors, clean ranges and nonexistent starts ${seedHint(seed)}`,
  );

  const file = 'docs/generated/continuation-ranges.md';
  const sanityFile = 'docs/generated/continuation-range-sanity.md';
  const lines = ['# Generated continuation ranges', ''];
  const caseLine: number[] = [];
  for (const c of cases) {
    caseLine.push(lines.length + 1);
    lines.push(c.text, '');
  }
  const root = fixtureRepo(t, makeTree({ [file]: lines.join('\n'), [sanityFile]: '# Full-ID range sanity\n\nCites REQ-BLD-210 to 225 here.\n' }));

  // Full-ID sanity (passes today): a full-ID range flags its superseded interior and end, 220 to 225.
  const sanity = runDocRefs({ root, files: [sanityFile] });
  assert.deepEqual(
    blockingTokensOn(sanity, sanityFile, 3),
    [220, 221, 222, 223, 224, 225].map((n) => `REQ-BLD-${pad3(n)}`),
    `full-ID range sanity; got ${describeFindings(sanity)}`,
  );

  const res = runDocRefs({ root, files: [file] });
  const expectedCount = cases.reduce((n, c) => n + c.expect.length, 0);
  assert.equal(res.exitCode, expectedCount > 0 ? 1 : 0, `exit status ${seedHint(seed)}`);
  cases.forEach((c, i) => {
    const line = caseLine[i];
    const got = res.envelope.findings.filter((f) => f.line === line && f.severity === 'error');
    assert.deepEqual(
      got.map((f) => `${f.rule} ${f.token}`).sort(),
      c.expect.map((e) => `${e.rule} ${e.token}`).sort(),
      `case ${i} (${c.text}) ${seedHint(seed)}`,
    );
    for (const e of c.expect) {
      const hit = got.find((f) => f.rule === e.rule && f.token === e.token);
      assert.ok(hit !== undefined, `case ${i} (${c.text}) expected ${e.rule} ${e.token} ${seedHint(seed)}`);
      if (e.successor !== undefined) assert.ok(hit.fix.includes(e.successor), `case ${i} Fix must name ${e.successor}; got ${hit.fix} ${seedHint(seed)}`);
      assert.equal(hit.retest, `npm run check:refs -- ${file}`, `case ${i} Retest ${seedHint(seed)}`);
    }
  });
});

// ============================================================================
// REQ-GOV-087: Fix names every active successor recorded in a Superseded by clause with bare continuations
// ============================================================================

// Synthetic rows: four active successors, a row superseded by all four written as a continuation list, a backticked
// Oxford-comma variant naming three, and a single-successor row as the negative control. Range tails in a Superseded
// by clause are left out: RFC-0040 Design "Governance index schema" defines `superseded_by` as the direct successor
// IDs of the leading clause and does not make range interiors or ends direct successors.
const MULTI_SUCCESSOR_ROWS: readonly string[] = [
  '| REQ-BLD-065 | Superseded by REQ-BLD-117, 118, 124 and 125 (`D1062-001`). [example] | v0.0 |',
  '| REQ-BLD-066 | Superseded by REQ-BLD-117 (`D1062-001`). [example] | v0.0 |',
  '| REQ-BLD-067 | Superseded by `REQ-BLD-117`, `118`, and `124` (`D1062-001`). [example] | v0.0 |',
  ...[117, 118, 124, 125].map((n) => `| REQ-BLD-${pad3(n)} | Active synthetic successor obligation ${n} (\`D7141-001\`). [example] | v0.0 |`),
];

function multiSuccessorTree(docs: Tree): Tree {
  const rows = [...bldRows(), ...MULTI_SUCCESSOR_ROWS].sort((a, b) => a.slice(0, 15).localeCompare(b.slice(0, 15)));
  return makeTree({ 'rfcs/0008-repository-build-release.md': makeRfc('0008', 'Repository build and release', rows), ...docs });
}

/** The requirement IDs a Found or Fix text names, other than the cited token itself, sorted. */
function namedReqIds(text: string, token: string): string[] {
  return [...new Set([...text.matchAll(/\bREQ-[A-Z]+-\d{3}\b/g)].map((m) => m[0]).filter((id) => id !== token))].sort();
}

test('REQ-GOV-087 names every active continuation successor of a superseded requirement in Found and Fix', (t: TestContext) => {
  const file = 'docs/engineering/multi-successor.md';
  const content = ['# Multi-successor citations', '', 'The floor job follows REQ-BLD-065 here.', '', 'The backticked list follows REQ-BLD-067 here.', ''].join(
    '\n',
  );
  const activeFile = 'docs/engineering/multi-successor-actives.md';
  const root = fixtureRepo(
    t,
    multiSuccessorTree({
      [file]: content,
      [activeFile]: '# Active successors\n\nCites REQ-BLD-117, REQ-BLD-118, REQ-BLD-124 and REQ-BLD-125 in full.\n',
    }),
  );

  // Fixture sanity: the four successors are defined and active, so citing them in full is clean.
  assertClean(runDocRefs({ root, files: [activeFile] }), 'active successors sanity');

  const res = runDocRefs({ root, files: [file] });
  assert.equal(res.exitCode, 1, `superseded citations must exit 1; findings=${describeFindings(res)}`);
  const cases = [
    { needle: 'REQ-BLD-065 here', token: 'REQ-BLD-065', successors: ['REQ-BLD-117', 'REQ-BLD-118', 'REQ-BLD-124', 'REQ-BLD-125'] },
    { needle: 'REQ-BLD-067 here', token: 'REQ-BLD-067', successors: ['REQ-BLD-117', 'REQ-BLD-118', 'REQ-BLD-124'] },
  ];
  for (const c of cases) {
    const hit = assertBlockingFinding(res, { file, line: lineOf(content, c.needle), rule: 'superseded-req', token: c.token, label: c.token });
    assert.deepEqual(namedReqIds(hit.fix, c.token), c.successors, `${c.token}: Fix must name every active successor; got ${JSON.stringify(hit.fix)}`);
    assert.deepEqual(namedReqIds(hit.found, c.token), c.successors, `${c.token}: Found must list every recorded successor; got ${JSON.stringify(hit.found)}`);
  }
});

test('REQ-GOV-087 negative control: a single-successor superseded requirement names exactly that one successor in Found and Fix', (t: TestContext) => {
  const file = 'docs/engineering/single-successor.md';
  const content = ['# Single-successor citation', '', 'The floor job follows REQ-BLD-066 here.', ''].join('\n');
  const root = fixtureRepo(t, multiSuccessorTree({ [file]: content }));

  const res = runDocRefs({ root, files: [file] });
  assert.equal(res.exitCode, 1, `superseded citation must exit 1; findings=${describeFindings(res)}`);
  const hit = assertBlockingFinding(res, {
    file,
    line: lineOf(content, 'REQ-BLD-066 here'),
    rule: 'superseded-req',
    token: 'REQ-BLD-066',
    successor: 'REQ-BLD-117',
    label: 'single successor',
  });
  assert.deepEqual(namedReqIds(hit.fix, 'REQ-BLD-066'), ['REQ-BLD-117'], `Fix must name exactly one successor; got ${JSON.stringify(hit.fix)}`);
  assert.deepEqual(namedReqIds(hit.found, 'REQ-BLD-066'), ['REQ-BLD-117'], `Found must name exactly one successor; got ${JSON.stringify(hit.found)}`);
});
