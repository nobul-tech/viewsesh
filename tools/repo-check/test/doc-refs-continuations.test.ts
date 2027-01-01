// RFC-0040 REQ-GOV-087, REQ-GOV-088 and REQ-GOV-085 tests for tools/repo-check/src/doc-refs.ts: a bare three-digit
// number continuing a comma or `and` list after a full requirement ID or range end resolves to the full ID of the
// same area and takes the nonexistent and superseded checks, and TypeScript test titles take the session question
// label check (#477; D1062-001, D40ff-008, D8326-024, P25). Fixture text lives in string literals only.

import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { type DocRefFinding, type DocRefsResult, runDocRefs } from '../src/doc-refs.ts';
import { fixtureRepo, json, type Tree } from './fixture-repo.ts';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from './prop-seed.ts';

// The session question label is built at run time so this file's own titles and lines stay free of one.
const QUESTION_PREFIX = ['R', 'F', 'I'].join('');
const SESSION_LABEL = `${QUESTION_PREFIX} 7141-64`;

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

  const wrappedRes = runDocRefs({ root, files: ['docs/forms/wrapped.md'] });
  assert.equal(wrappedRes.exitCode, 1, `a continuation wrapped onto the next prose line must exit 1; findings=${describeFindings(wrappedRes)}`);
  assert.ok(
    wrappedRes.envelope.findings.some((f) => f.rule === 'superseded-req' && f.token === 'REQ-BLD-044'),
    `wrapped continuation: expected superseded-req for REQ-BLD-044; got ${describeFindings(wrappedRes)}`,
  );
});

test('REQ-GOV-087 keeps valid continuations, years, counts, lineage syntax, reserved ranges, fences, archives and other ID families unflagged while continuations take the checks', (t: TestContext) => {
  const negatives: Tree = {
    'docs/neg/valid.md': '# Valid\n\nCites REQ-BLD-043, 128 and 131, and REQ-BLD-008 to 013, 043.\n',
    'docs/neg/years.md': '# Years\n\nCites REQ-BLD-043, 2026 and REQ-BLD-043 and 2027 releases.\n',
    'docs/neg/counts.md': '# Counts\n\nCites REQ-BLD-043, 12 cases and REQ-BLD-043 and 7 more.\n',
    'docs/neg/lineage.md': '# Lineage\n\nThis rule replaces REQ-BLD-043, 044 and retires REQ-BLD-043 and 088.\n',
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
// REQ-GOV-087 [property]: seeded continuation inputs (REQ-BLD-236)
// ============================================================================

const DEFAULT_CONTINUATION_PROP_SEED = 47_702_087;
const PROP_CASES = 120;

type PropCase = { text: string; expect: Array<{ rule: 'superseded-req' | 'nonexistent-id'; token: string; successor?: string }> };

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

function genCase(rand: () => number): PropCase {
  const bt = rand() < 0.3 ? '`' : '';
  const anchorNum = pick(
    rand,
    BLD_ACTIVE.filter((n) => n >= 200),
  );
  const anchor = `${bt}REQ-BLD-${pad3(anchorNum)}${bt}`;
  const kind = pick(rand, ['superseded', 'nonexistent', 'active'] as const);
  let target: number;
  if (kind === 'superseded') target = pick(rand, [...BLD_SUPERSEDED.keys()]);
  else if (kind === 'nonexistent') target = pick(rand, BLD_UNDEFINED);
  else target = pick(rand, BLD_ACTIVE);
  const tgt = `${bt}${pad3(target)}${bt}`;
  const mid = `${bt}${pad3(pick(rand, BLD_ACTIVE))}${bt}`;
  const form = pick(rand, ['comma', 'range', 'and', 'chain', 'oxford'] as const);
  let cite: string;
  if (form === 'comma') cite = `${anchor}, ${tgt}`;
  else if (form === 'and') cite = `${anchor} and ${tgt}`;
  else if (form === 'chain') cite = `${anchor}, ${mid} and ${tgt}`;
  else if (form === 'oxford') cite = `${anchor}, ${mid}, and ${tgt}`;
  else {
    const endNum = anchorNum + 1 + Math.floor(rand() * (219 - anchorNum));
    cite = endNum > anchorNum && endNum <= 219 ? `${anchor} to ${bt}${pad3(endNum)}${bt}, ${tgt}` : `${anchor}, ${tgt}`;
  }
  const token = `REQ-BLD-${pad3(target)}`;
  const expect: PropCase['expect'] = [];
  if (kind === 'superseded') expect.push({ rule: 'superseded-req', token, successor: `REQ-BLD-${pad3(BLD_SUPERSEDED.get(target) ?? 0)}` });
  if (kind === 'nonexistent') expect.push({ rule: 'nonexistent-id', token });
  return { text: `Generated citation ${cite} stays in one list.`, expect };
}

test('REQ-GOV-087 property: >= 100 seeded continuation citations flag exactly their superseded and nonexistent targets with successor-naming Fix and Retest', (t: TestContext) => {
  assertPropSeedContract(DEFAULT_CONTINUATION_PROP_SEED);
  const seed = resolvePropSeed(DEFAULT_CONTINUATION_PROP_SEED);
  t.diagnostic(`REQ-GOV-087 continuation property ${seedHint(seed)}`);
  const rand = createPrng(seed);

  const cases: PropCase[] = Array.from({ length: PROP_CASES }, () => genCase(rand));
  assert.ok(cases.length >= 100, 'property suite must generate at least 100 inputs (REQ-BLD-236)');
  assert.ok(
    cases.some((c) => c.expect.some((e) => e.rule === 'superseded-req')) &&
      cases.some((c) => c.expect.some((e) => e.rule === 'nonexistent-id')) &&
      cases.some((c) => c.expect.length === 0),
    `generator must cover superseded, nonexistent and active targets ${seedHint(seed)}`,
  );

  const file = 'docs/generated/continuations.md';
  const lines = ['# Generated continuations', ''];
  const caseLine: number[] = [];
  for (const c of cases) {
    caseLine.push(lines.length + 1);
    lines.push(c.text, '');
  }
  const root = fixtureRepo(t, makeTree({ [file]: lines.join('\n') }));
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

// ============================================================================
// REQ-GOV-088: test titles carry no session question label
// ============================================================================

test('REQ-GOV-088 fails a TypeScript test, it or describe title citing a session question label while D-ID titles, generic nouns and string literals pass', (t: TestContext) => {
  const labelled = [
    "import test, { describe, it } from 'node:test';",
    `test('REQ-GOV-001 follows ${SESSION_LABEL} for the oracle pick', () => {});`,
    `describe('REQ-GOV-001 group per ${SESSION_LABEL}', () => {`,
    `  it('REQ-GOV-001 case from ${SESSION_LABEL}', () => {});`,
    '});',
    '',
  ].join('\n');
  const clean = [
    "import test from 'node:test';",
    "test('REQ-GOV-001 follows D1062-001 for the oracle pick', () => {});",
    "test('REQ-GOV-001 closes open questions raised as a session question', () => {});",
    `test('REQ-GOV-001 keeps literals inert', () => { const s = '${SESSION_LABEL}'; void s; });`,
    '',
  ].join('\n');
  const labelledFile = 'tools/sample/test/labelled.test.ts';
  const cleanFile = 'tools/sample/test/clean.test.ts';
  const root = fixtureRepo(t, makeTree({ [labelledFile]: labelled, [cleanFile]: clean }));

  assertClean(runDocRefs({ root, files: [cleanFile] }), 'D-ID titles, generic nouns and string literals');

  const res = runDocRefs({ root, files: [labelledFile] });
  assert.equal(res.exitCode, 1, `a test title citing a session question label must exit 1; findings=${describeFindings(res)}`);
  for (const line of [2, 3, 4]) {
    const hit = assertBlockingFinding(res, { file: labelledFile, line, rule: 'rfi-citation', token: SESSION_LABEL, label: `title on line ${line}` });
    assert.match(hit.fix, /D\*|#<n>/, `title on line ${line}: Fix must direct a permanent D* or #<n> identifier; got ${JSON.stringify(hit.fix)}`);
  }
});
