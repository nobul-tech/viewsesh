// Tests for the harness files and the generated harness matrix (RFC-0017
// REQ-HEN-001, 003, 004, 005, 006, 007 and 011). The checks run when
// tools/harness-eval/models.json exists. Each fixture repository is created
// under os.tmpdir() and removed after its test; fixture harnesses are
// synthetic (alpha, gamma and beta, in that models.json order).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { runSync, type SyncResult } from '../src/sync.ts';
import { withFixtureRoster } from './fixture-roster.ts';

type Tree = Record<string, string>;
type Json = { [key: string]: unknown };
type Harnesses = Record<string, Json>;

const MATRIX = 'docs/engineering/harness-matrix.md';
const GOLDEN = path.join(import.meta.dirname, 'fixtures', 'harness-matrix.golden.md');

// Base tree: the sources the rest of runSync needs (copied from sync.test.ts).

const DOC_REVIEWER_PROMPT = `---
name: doc-reviewer
description: Independent review of one Markdown file.
---

# Doc reviewer

Review one Markdown file and return a verdict.

Edit only the file under review (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const CODE_REVIEWER_PROMPT = `---
name: code-reviewer
description: Independent, read-only review of one change.
---

# Code reviewer

Review the diff and tests without editing files.

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const COMPLIANCE_VERIFIER_PROMPT = `---
name: compliance-verifier
description: Independent, read-only compliance check against RFCs and decisions.
---

# Compliance verifier

Verify compliance with RFCs, settled decisions and design principles.

Write only review records (\`REQ-HRN-187\`); leave \`git add\`, \`commit\` and \`push\` to the calling session or mission.
`;

const RFC_WRITER_PROMPT = `---
name: rfc-writer
description: Saved prompt for writing compliant RFCs.
---

# RFC writer

Write compliant RFCs following RFC-0000.
`;

const DEFAULT_PRINCIPLES = `# viewsesh design principles

v1.1 (2026-12-10): initial fixture version.

Earlier entries: [design-principles-history.md](design-principles-history.md).

- **P1 Example.** See [decisions.md](decisions.md).
`;

const DEFAULT_AGENTS = `# viewsesh agent guide

@docs/design-principles.md

## Process for every task

Follow TDD.
`;

const DEFAULT_CLAUDE = `@AGENTS.md
@docs/design-principles.md

## Claude Code

Start sessions at the repository root.
`;

function baseTree(overrides: Tree = {}): Tree {
  return {
    'AGENTS.md': DEFAULT_AGENTS,
    'CLAUDE.md': DEFAULT_CLAUDE,
    'docs/design-principles.md': DEFAULT_PRINCIPLES,
    'docs/design-principles-history.md': '# History\n',
    'agents/prompts/doc-reviewer.md': DOC_REVIEWER_PROMPT,
    'agents/prompts/code-reviewer.md': CODE_REVIEWER_PROMPT,
    'agents/prompts/compliance-verifier.md': COMPLIANCE_VERIFIER_PROMPT,
    'agents/prompts/rfc-writer.md': RFC_WRITER_PROMPT,
    ...overrides,
  };
}

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-harness-matrix-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(withFixtureRoster(files))) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

function writeRel(dir: string, rel: string, content: string): void {
  const abs = path.join(dir, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

// Harness RFCs (RFC-0017 Design, "Fixed sections" and "Evaluation launch").

const FIXED_HEADINGS: readonly string[] = [
  '### Harness and versions',
  '### Loading order',
  '### Sign-in',
  '### Permission model',
  '### Subagent channel',
  '### Attestation adapter',
  '### Artifact delivery',
  '#### `guides`',
  '#### `principles`',
  '#### `area-rules`',
  '#### `hooks`',
  '#### `subagents`',
  '#### `skills`',
  '#### `saved-prompts`',
  '#### `context-profiles`',
  '#### `permissions`',
  '### Evaluation launch',
  '### Gaps and compensating controls',
];

const LAUNCH_ROWS: readonly string[] = [
  'When',
  'Where',
  'Command and flags',
  'Environment',
  'Sign-in',
  'Model',
  'Allow list',
  'Timeouts',
  'Output format',
  'Working directory',
];

type RfcOptions = { headings?: readonly string[]; launchRows?: readonly string[]; afterLoadingOrder?: string; trailing?: string };

function harnessRfc(num: string, title: string, area: string, opts: RfcOptions = {}): string {
  const design: string[] = [];
  for (const heading of opts.headings ?? FIXED_HEADINGS) {
    design.push(heading, '');
    if (heading === '### Evaluation launch') {
      design.push('| Row | Value |', '| --- | --- |', ...(opts.launchRows ?? LAUNCH_ROWS).map((row) => `| ${row} | See the harness file. |`), '');
    } else {
      design.push(`Fixture text for ${heading.replace(/^#+ /, '')}.`, '');
    }
    if (heading === '### Loading order' && opts.afterLoadingOrder !== undefined) design.push(opts.afterLoadingOrder, '');
  }
  if (opts.trailing !== undefined) design.push(opts.trailing, '');
  return [
    `# RFC-${num}: ${title} harness`,
    '',
    '- Status: Proposed',
    '',
    '## Summary',
    '',
    `Synthetic ${title} harness RFC for agent-sync tests.`,
    '',
    '## Requirements',
    '',
    '| ID | Requirement (EARS) |',
    '| ---- | -------------------- |',
    `| REQ-${area}-001 | \`npm run harness:live\` shall start ${title} and report the files it loads. [example] |`,
    `| REQ-${area}-002 | ${title} shall keep its settings file. [example] |`,
    '',
    '## Design',
    '',
    ...design,
    '## Alternatives',
    '',
    'None.',
    '',
  ].join('\n');
}

// RFC-0014's live-loading tier: REQ-HRN-210 is a live probe, REQ-HRN-211 is
// superseded and REQ-HRN-230 sits in another tier's table.
const RFC_0014 = [
  '# RFC-0014: Harness evaluation',
  '',
  '- Status: Accepted',
  '',
  '## Requirements',
  '',
  '### Live-loading tier',
  '',
  '| ID | Requirement (EARS) |',
  '| ---- | -------------------- |',
  '| REQ-HRN-210 | `npm run harness:live` shall build a temporary repository and run every probe there. [example] |',
  '| REQ-HRN-211 | Superseded by REQ-HAL-001 (RFC-0101) |',
  '',
  '### Behavioural tier',
  '',
  '| ID | Requirement (EARS) |',
  '| ---- | -------------------- |',
  '| REQ-HRN-230 | `npm run harness:eval` shall score each behavioural scenario. [example] |',
  '',
].join('\n');

// Harness files (RFC-0017 Design, "Harness file").

type ModelEntry = [key: string, model: string];

const MODELS: readonly ModelEntry[] = [
  ['alpha', 'alpha-small'],
  ['gamma', 'gamma-lite'],
  ['beta', 'beta-fast'],
];

function modelsJson(entries: readonly ModelEntry[]): string {
  const harnesses = Object.fromEntries(entries.map(([key, model]) => [key, { model, reportsCostUsd: true, rationale: `Fixture model for ${key}.` }]));
  return `${JSON.stringify({ schemaVersion: 1, harnesses }, null, 2)}\n`;
}

const delivered = (delivery: string, enforcement: string, verifiedVersion: string, probe: string): Json => ({ delivery, enforcement, verifiedVersion, probe });

function validHarnesses(): Harnesses {
  return {
    alpha: {
      schemaVersion: 1,
      harness: 'alpha',
      name: 'Alpha CLI (alpha)',
      rfc: 'rfcs/0101-harness-alpha.md',
      versionLine: '1.x',
      verifiedVersion: '1.4.0',
      artifacts: {
        guides: delivered('Root AGENTS.md at session start', 'advises', '1.4.0', 'REQ-HAL-001'),
        principles: delivered('Generated always-on rule file', 'advises', '1.4.0', 'REQ-HRN-210'),
        'area-rules': delivered('Path-scoped rule files', 'advises', '1.4.0', 'REQ-HRN-210'),
        hooks: { enforcement: 'absent', gap: 'No hook runs', compensatingControl: 'Pre-commit and CI checks' },
        subagents: delivered('Generated reviewer subagents', 'advises', '1.4.0', 'REQ-HRN-210'),
        skills: delivered('Skills listed by description', 'advises', '1.4.0', 'REQ-HRN-210'),
        'saved-prompts': delivered('Named in the delegation prompt', 'advises', '1.4.0', 'REQ-HRN-210'),
        'context-profiles': delivered('Quoted in the delegation prompt', 'advises', '1.4.0', 'REQ-HRN-210'),
        permissions: delivered('Deny rules in settings', 'blocks', '1.4.0', 'REQ-HRN-210'),
      },
      evaluationLaunch: {
        when: ['Daily under the scheduled run', 'On demand'],
        where: "The maintainer's Mac",
        command: 'alpha',
        args: ['-p', '<prompt>', '--model', '<model>'],
        environment: { set: { ALPHA_TRUST: '0', HOME: 'empty run directory' }, unset: ['ALPHA_*', 'API_KEY'], launchAgent: 'launchd PATH only' },
        signIn: 'Subscription login, checked before each run',
        model: 'alpha-small',
        allowList: 'Per-probe list in the fixture configuration',
        timeouts: '300 seconds per session',
        outputFormat: 'stream-json',
        workingDirectory: 'Temporary repository, SHA-256',
      },
    },
    gamma: {
      schemaVersion: 1,
      harness: 'gamma',
      name: 'Gamma IDE (gamma)',
      rfc: 'rfcs/0103-harness-gamma.md',
      versionLine: '3.x',
      verifiedVersion: '3.0.1',
      artifacts: {
        guides: delivered('Root AGENTS.md as an always-on rule', 'advises', '3.0.1', 'REQ-HGA-001'),
        principles: delivered('Generated rule, always on', 'advises', '3.0.1', 'REQ-HRN-210'),
        'area-rules': delivered('Rules the model picks by description', 'advises', '3.0.1', 'REQ-HRN-210'),
        hooks: delivered('hooks.json wiring', 'blocks', '3.0.1', 'REQ-HRN-210'),
        subagents: { enforcement: 'absent', gap: 'No subagent files', compensatingControl: 'Reviewers start from saved prompts' },
        skills: delivered('Skills folder read on demand', 'advises', '3.0.1', 'REQ-HRN-210'),
        'saved-prompts': delivered('Named in the delegation prompt', 'advises', '3.0.1', 'REQ-HRN-210'),
        'context-profiles': delivered('Quoted in the delegation prompt', 'advises', '3.0.1', 'REQ-HRN-210'),
        // A pipe and a whitespace run, which the matrix escapes and collapses.
        permissions: delivered('settings.json deny | allow\n  rules', 'blocks', '3.0.1', 'REQ-HRN-210'),
      },
      evaluationLaunch: {
        when: ['Weekly'],
        where: 'CI job harness-gamma',
        command: 'gamma',
        args: ['run', '--prompt', '<prompt>', '--model', '<model>'],
        environment: { set: {}, unset: [], launchAgent: 'None in CI' },
        signIn: 'CI federation token',
        model: 'gamma-lite',
        allowList: 'Allow list file in the temporary repository',
        timeouts: '600 seconds per run',
        outputFormat: 'json',
        workingDirectory: 'Temporary repository, SHA-1',
      },
    },
    beta: {
      schemaVersion: 1,
      harness: 'beta',
      name: 'Beta Agent (beta)',
      rfc: 'rfcs/0102-harness-beta.md',
      versionLine: '2.x',
      verifiedVersion: '2.2.0',
      artifacts: {
        guides: delivered('Root AGENTS.md and CLAUDE.md', 'advises', '2.2.0', 'REQ-HBE-001'),
        principles: delivered('Generated always-on rule file', 'advises', '2.2.0', 'REQ-HRN-210'),
        'area-rules': {
          delivery: 'All rules load at start',
          enforcement: 'advises',
          verifiedVersion: '2.2.0',
          probe: 'REQ-HBE-001',
          gap: 'No path scoping',
          compensatingControl: 'Always-loaded budget check',
        },
        hooks: delivered('settings.json hook wiring', 'blocks', '2.2.0', 'REQ-HRN-210'),
        subagents: delivered('Generated reviewer subagents', 'advises', '2.2.0', 'REQ-HRN-210'),
        skills: delivered('Skills listed by description', 'advises', '2.2.0', 'REQ-HRN-210'),
        'saved-prompts': delivered('Named in the delegation prompt', 'advises', '2.2.0', 'REQ-HRN-210'),
        'context-profiles': delivered('Quoted in the delegation prompt', 'advises', '2.2.0', 'REQ-HRN-210'),
        permissions: delivered('Deny rules in settings', 'blocks', '2.2.0', 'REQ-HRN-210'),
      },
      evaluationLaunch: {
        when: ['Daily under the scheduled run'],
        where: "The maintainer's Mac",
        command: 'beta',
        args: ['--print', '<prompt>', '--model', '<model>', '--allow', '<allow-list>'],
        allowListOnCommandLine: true,
        environment: { set: { BETA_HOME: 'run home' }, unset: ['BETA_*'], launchAgent: 'launchd PATH only' },
        signIn: 'Subscription login',
        model: 'beta-fast',
        allowList: '--allow per entry',
        timeouts: '300 seconds per session',
        outputFormat: 'stream-json',
        workingDirectory: 'Temporary repository, SHA-256',
        isolationGap: 'User-scope hooks still load, listed as information',
      },
    },
  };
}

/** A fourth harness for REQ-HEN-011, with its RFC at rfcs/0104-harness-delta.md. */
function deltaHarness(): Json {
  const delta = structuredClone(validHarnesses().alpha);
  delta.harness = 'delta';
  delta.name = 'Delta Shell (delta)';
  delta.rfc = 'rfcs/0104-harness-delta.md';
  (delta.artifacts as Json).guides = delivered('Root AGENTS.md at start', 'advises', '1.4.0', 'REQ-HDE-001');
  const launch = delta.evaluationLaunch as Json;
  launch.command = 'delta';
  launch.model = 'delta-mini';
  return delta;
}

const DELTA_RFC = harnessRfc('0104', 'Delta', 'HDE');

const artifactsOf = (h: Harnesses, key: string): Json => h[key].artifacts as Json;
const cellOf = (h: Harnesses, key: string, type: string): Json => artifactsOf(h, key)[type] as Json;
const launchOf = (h: Harnesses, key: string): Json => h[key].evaluationLaunch as Json;
const environmentOf = (h: Harnesses, key: string): Json => launchOf(h, key).environment as Json;

const harnessJson = (value: Json): string => `${JSON.stringify(value, null, 2)}\n`;

type TreeOptions = {
  edit?: (h: Harnesses) => void;
  models?: readonly ModelEntry[] | null;
  extra?: Record<string, string | null>;
};

/** Base tree plus models.json, RFC-0014, four harness RFCs and the harness files; `null` drops a file. */
function matrixTree(opts: TreeOptions = {}): Tree {
  const harnesses = validHarnesses();
  opts.edit?.(harnesses);
  const files: Record<string, string | null> = {
    ...baseTree(),
    'tools/harness-eval/models.json': opts.models === null ? null : modelsJson(opts.models ?? MODELS),
    'rfcs/0014-harness-evaluation.md': RFC_0014,
    'rfcs/0101-harness-alpha.md': harnessRfc('0101', 'Alpha', 'HAL'),
    'rfcs/0102-harness-beta.md': harnessRfc('0102', 'Beta', 'HBE'),
    'rfcs/0103-harness-gamma.md': harnessRfc('0103', 'Gamma', 'HGA'),
    // A harness RFC no harness file names: its harness:live rows are no probes.
    'rfcs/0105-harness-other.md': harnessRfc('0105', 'Other', 'HOT'),
  };
  for (const [key, value] of Object.entries(harnesses)) files[`agents/harnesses/${key}.json`] = harnessJson(value);
  Object.assign(files, opts.extra ?? {});
  return Object.fromEntries(Object.entries(files).filter((entry): entry is [string, string] => entry[1] !== null));
}

function leadingIds(message: string): string[] {
  const m = /^((?:REQ-[A-Z]+-\d+ )+)/.exec(message);
  return m === null ? [] : m[1].trim().split(' ');
}

/** Asserts a failure with one error that starts with every ID in `ids` and holds every needle. */
function assertError(r: SyncResult, label: string, ids: readonly string[], needles: readonly (string | RegExp)[]): void {
  assert.equal(r.ok, false, `${label}: expected the check to fail; it passed with errors [${r.errors.join(' | ')}]`);
  const hit = r.errors.find((e) => ids.every((id) => leadingIds(e).includes(id)) && needles.every((n) => (typeof n === 'string' ? e.includes(n) : n.test(e))));
  assert.ok(
    hit !== undefined,
    `${label}: expected an error starting with ${ids.join(' ')} and naming ${needles.map(String).join(', ')}; errors:\n${r.errors.join('\n')}`,
  );
}

function assertOk(r: SyncResult, label: string): void {
  assert.equal(r.ok, true, `${label}: expected success; errors:\n${r.errors.join('\n')}`);
}

function matrixPath(dir: string): string {
  return path.join(dir, ...MATRIX.split('/'));
}

function readMatrix(dir: string): string {
  assert.ok(fs.existsSync(matrixPath(dir)), `expected ${MATRIX} to be generated`);
  return fs.readFileSync(matrixPath(dir), 'utf8');
}

const syncTree = (t: TestContext, tree: Tree): SyncResult => runSync(createFixtureRepo(t, tree), { check: false });

// REQ-HEN-001: each harness file names an existing harness RFC

test('REQ-HEN-001 fails naming the harness and rfcs/TEMPLATE.md when the rfc is missing, empty or names no file', (t) => {
  const cases: [string, (h: Harnesses) => void][] = [
    ['rfc removed', (h) => Reflect.deleteProperty(h.alpha, 'rfc')],
    ['rfc empty', (h) => Object.assign(h.alpha, { rfc: '' })],
    ['rfc names a missing file', (h) => Object.assign(h.alpha, { rfc: 'rfcs/0199-harness-missing.md' })],
  ];
  for (const [label, edit] of cases) {
    assertError(syncTree(t, matrixTree({ edit })), label, ['REQ-HEN-001', 'REQ-HEN-011'], ['alpha', 'rfcs/TEMPLATE.md']);
  }
});

test('REQ-HEN-001 passes three harness files with their RFCs and generates the matrix', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync');
  assert.ok(readMatrix(dir).includes('| Artifact type | Alpha CLI (alpha) | Gamma IDE (gamma) | Beta Agent (beta) |\n'), 'one column per harness');
});

// REQ-HEN-003: fixed headings and Evaluation launch rows of each harness RFC

test('REQ-HEN-003 fails naming the RFC and the heading when a fixed heading is missing', (t) => {
  const headings = FIXED_HEADINGS.filter((h) => h !== '### Permission model');
  const tree = matrixTree({ extra: { 'rfcs/0102-harness-beta.md': harnessRfc('0102', 'Beta', 'HBE', { headings }) } });
  assertError(syncTree(t, tree), 'missing heading', ['REQ-HEN-003'], ['rfcs/0102-harness-beta.md', 'Permission model']);
});

test('REQ-HEN-003 fails naming the RFC and the first misplaced heading when two fixed headings are swapped', (t) => {
  const headings = [...FIXED_HEADINGS];
  const sign = headings.indexOf('### Sign-in');
  const perm = headings.indexOf('### Permission model');
  [headings[sign], headings[perm]] = [headings[perm], headings[sign]];
  const tree = matrixTree({ extra: { 'rfcs/0101-harness-alpha.md': harnessRfc('0101', 'Alpha', 'HAL', { headings }) } });
  assertError(syncTree(t, tree), 'swapped headings', ['REQ-HEN-003'], ['rfcs/0101-harness-alpha.md', 'Sign-in']);
});

test('REQ-HEN-003 fails naming the RFC and the subsection when an artifact subsection is missing', (t) => {
  const headings = FIXED_HEADINGS.filter((h) => h !== '#### `skills`');
  const tree = matrixTree({ extra: { 'rfcs/0103-harness-gamma.md': harnessRfc('0103', 'Gamma', 'HGA', { headings }) } });
  assertError(syncTree(t, tree), 'missing artifact subsection', ['REQ-HEN-003'], ['rfcs/0103-harness-gamma.md', 'skills']);
});

test('REQ-HEN-003 fails naming the RFC and the row when the Evaluation launch table lacks a row', (t) => {
  const launchRows = LAUNCH_ROWS.filter((r) => r !== 'Timeouts');
  const tree = matrixTree({ extra: { 'rfcs/0101-harness-alpha.md': harnessRfc('0101', 'Alpha', 'HAL', { launchRows }) } });
  assertError(syncTree(t, tree), 'missing launch row', ['REQ-HEN-003'], ['rfcs/0101-harness-alpha.md', 'Timeouts']);
});

test('REQ-HEN-003 passes a complete RFC whose fenced code holds headings and whose fixed sections are followed by more', (t) => {
  const rfc = harnessRfc('0101', 'Alpha', 'HAL', {
    afterLoadingOrder: '```markdown\n### Fenced example\n#### `skills`\n```',
    trailing: '### Notes\n\nA section after the fixed ones.',
  });
  const dir = createFixtureRepo(t, matrixTree({ extra: { 'rfcs/0101-harness-alpha.md': rfc } }));
  assertOk(runSync(dir, { check: false }), 'complete RFC');
  readMatrix(dir);
});

// REQ-HEN-004: one schema-1 harness file per models.json harness

test('REQ-HEN-004 fails naming the file when a models.json harness has no harness file', (t) => {
  const tree = matrixTree({ extra: { 'agents/harnesses/beta.json': null } });
  assertError(syncTree(t, tree), 'missing harness file', ['REQ-HEN-004', 'REQ-HEN-011'], ['agents/harnesses/beta.json']);
});

test('REQ-HEN-004 fails naming the file when a harness file belongs to no models.json harness', (t) => {
  const omega = { ...validHarnesses().alpha, harness: 'omega', name: 'Omega (omega)' };
  const tree = matrixTree({ extra: { 'agents/harnesses/omega.json': harnessJson(omega) } });
  assertError(syncTree(t, tree), 'harness file without key', ['REQ-HEN-004', 'REQ-HEN-011'], ['agents/harnesses/omega.json']);
});

test('REQ-HEN-004 fails naming the file when a harness file is not valid JSON', (t) => {
  const tree = matrixTree({ extra: { 'agents/harnesses/alpha.json': '{ "schemaVersion": 1,\n' } });
  assertError(syncTree(t, tree), 'unparsable JSON', ['REQ-HEN-004'], ['agents/harnesses/alpha.json']);
});

test('REQ-HEN-004 fails naming the file and schemaVersion when schemaVersion is 2', (t) => {
  const tree = matrixTree({ edit: (h) => Object.assign(h.gamma, { schemaVersion: 2 }) });
  assertError(syncTree(t, tree), 'schemaVersion 2', ['REQ-HEN-004'], ['agents/harnesses/gamma.json', 'schemaVersion']);
});

test('REQ-HEN-004 fails naming the file and field when harness, name, versionLine or verifiedVersion is wrong', (t) => {
  const cases: [string, string, (h: Harnesses) => void][] = [
    ['harness differs from the file name', 'harness', (h) => Object.assign(h.alpha, { harness: 'beta' })],
    ['name empty', 'name', (h) => Object.assign(h.alpha, { name: '' })],
    ['versionLine missing', 'versionLine', (h) => Reflect.deleteProperty(h.alpha, 'versionLine')],
    ['verifiedVersion empty', 'verifiedVersion', (h) => Object.assign(h.alpha, { verifiedVersion: '' })],
  ];
  for (const [label, field, edit] of cases) {
    assertError(syncTree(t, matrixTree({ edit })), label, ['REQ-HEN-004'], ['agents/harnesses/alpha.json', new RegExp(`\\b${field}\\b`)]);
  }
});

test('REQ-HEN-004 checks harness files only when tools/harness-eval/models.json exists', (t) => {
  const plain = createFixtureRepo(t, baseTree());
  assertOk(runSync(plain, { check: false }), 'base tree');
  assert.equal(fs.existsSync(matrixPath(plain)), false, 'no matrix without models.json');

  const edit = (h: Harnesses): void => {
    Object.assign(h.alpha, { schemaVersion: 2 });
  };
  const inactive = createFixtureRepo(t, matrixTree({ edit, models: null }));
  assertOk(runSync(inactive, { check: false }), 'invalid harness file without models.json');
  assert.equal(fs.existsSync(matrixPath(inactive)), false, 'no matrix without models.json');

  assertError(syncTree(t, matrixTree({ edit })), 'invalid harness file with models.json', ['REQ-HEN-004'], ['agents/harnesses/alpha.json', 'schemaVersion']);
});

// REQ-HEN-005: the nine artifact cells

test('REQ-HEN-005 fails naming harness, artifact type and field when a delivered cell lacks or empties a field', (t) => {
  for (const field of ['delivery', 'enforcement', 'verifiedVersion', 'probe']) {
    for (const mode of ['removed', 'emptied'] as const) {
      const edit = (h: Harnesses): void => {
        const cell = cellOf(h, 'alpha', 'principles');
        if (mode === 'removed') Reflect.deleteProperty(cell, field);
        else cell[field] = '';
      };
      assertError(syncTree(t, matrixTree({ edit })), `principles ${field} ${mode}`, ['REQ-HEN-005'], ['alpha', 'principles', field]);
    }
  }
});

test('REQ-HEN-005 fails naming harness, artifact type and field when a gap cell lacks or empties a field', (t) => {
  const cases: [string, string, (cell: Json) => void][] = [
    ['gap removed', 'gap', (c) => Reflect.deleteProperty(c, 'gap')],
    ['gap emptied', 'gap', (c) => Object.assign(c, { gap: '' })],
    ['compensatingControl removed', 'compensatingControl', (c) => Reflect.deleteProperty(c, 'compensatingControl')],
    ['compensatingControl emptied', 'compensatingControl', (c) => Object.assign(c, { compensatingControl: '' })],
    ['enforcement removed', 'enforcement', (c) => Reflect.deleteProperty(c, 'enforcement')],
    ['delivery present but empty', 'delivery', (c) => Object.assign(c, { delivery: '' })],
    ['verifiedVersion present but empty', 'verifiedVersion', (c) => Object.assign(c, { verifiedVersion: '' })],
    ['probe present but empty', 'probe', (c) => Object.assign(c, { probe: '' })],
  ];
  for (const [label, field, change] of cases) {
    const tree = matrixTree({ edit: (h) => change(cellOf(h, 'gamma', 'subagents')) });
    assertError(syncTree(t, tree), label, ['REQ-HEN-005'], ['gamma', 'subagents', field]);
  }
});

test('REQ-HEN-005 fails naming field delivery for an empty cell', (t) => {
  const tree = matrixTree({ edit: (h) => Object.assign(artifactsOf(h, 'beta'), { skills: {} }) });
  assertError(syncTree(t, tree), 'empty cell', ['REQ-HEN-005'], ['beta', 'skills', 'delivery']);
});

test('REQ-HEN-005 fails naming harness and artifact type for an extra or a missing artifact key', (t) => {
  const extra = matrixTree({ edit: (h) => Object.assign(artifactsOf(h, 'alpha'), { plugins: delivered('Plugin folder', 'advises', '1.4.0', 'REQ-HRN-210') }) });
  assertError(syncTree(t, extra), 'extra artifact key', ['REQ-HEN-005'], ['alpha', 'plugins']);
  const missing = matrixTree({ edit: (h) => Reflect.deleteProperty(artifactsOf(h, 'gamma'), 'context-profiles') });
  assertError(syncTree(t, missing), 'missing artifact key', ['REQ-HEN-005'], ['gamma', 'context-profiles']);
});

test('REQ-HEN-005 fails naming field enforcement for an enforcement value outside blocks, advises and absent', (t) => {
  const partial = matrixTree({ edit: (h) => Object.assign(cellOf(h, 'beta', 'hooks'), { enforcement: 'partial' }) });
  assertError(syncTree(t, partial), 'delivered cell enforcement partial', ['REQ-HEN-005'], ['beta', 'hooks', 'enforcement']);
  const gapPartial = matrixTree({ edit: (h) => Object.assign(cellOf(h, 'gamma', 'subagents'), { enforcement: 'partial' }) });
  assertError(syncTree(t, gapPartial), 'gap cell enforcement partial', ['REQ-HEN-005'], ['gamma', 'subagents', 'enforcement']);
  const absentNoGap = matrixTree({ edit: (h) => Object.assign(cellOf(h, 'alpha', 'guides'), { enforcement: 'absent' }) });
  assertError(syncTree(t, absentNoGap), 'absent without a gap', ['REQ-HEN-005'], ['alpha', 'guides', /enforcement|gap/]);
});

test('REQ-HEN-005 fails naming field probe for a superseded or unknown probe', (t) => {
  const cases: [string, string, string, string][] = [
    ['superseded live-loading row', 'alpha', 'principles', 'REQ-HRN-211'],
    ['row of another RFC-0014 table', 'gamma', 'skills', 'REQ-HRN-230'],
    ['harness RFC row that names no harness:live', 'beta', 'subagents', 'REQ-HAL-002'],
    ['harness:live row of an RFC no harness file names', 'alpha', 'skills', 'REQ-HOT-001'],
    ['ID defined nowhere', 'gamma', 'principles', 'REQ-ZZZ-999'],
    ['unknown probe on a gap cell', 'alpha', 'hooks', 'REQ-ZZZ-999'],
  ];
  for (const [label, harness, type, probe] of cases) {
    const tree = matrixTree({ edit: (h) => Object.assign(cellOf(h, harness, type), { probe }) });
    assertError(syncTree(t, tree), label, ['REQ-HEN-005'], [harness, type, 'probe']);
  }
});

test('REQ-HEN-005 passes gap cells and a harness-RFC probe that names npm run harness:live', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'valid cells');
  const matrix = readMatrix(dir);
  for (const row of [
    '| `guides` | `advises`: Root AGENTS.md at session start; verified 1.4.0; probe REQ-HAL-001 | `advises`: Root AGENTS.md as an always-on rule; verified 3.0.1; probe REQ-HGA-001 | `advises`: Root AGENTS.md and CLAUDE.md; verified 2.2.0; probe REQ-HBE-001 |',
    '| `area-rules` | `advises`: Path-scoped rule files; verified 1.4.0; probe REQ-HRN-210 | `advises`: Rules the model picks by description; verified 3.0.1; probe REQ-HRN-210 | `advises`: All rules load at start; gap No path scoping; control Always-loaded budget check; verified 2.2.0; probe REQ-HBE-001 |',
    '| `hooks` | `absent`: gap No hook runs; control Pre-commit and CI checks | `blocks`: hooks.json wiring; verified 3.0.1; probe REQ-HRN-210 | `blocks`: settings.json hook wiring; verified 2.2.0; probe REQ-HRN-210 |',
  ]) {
    assert.ok(matrix.includes(`${row}\n`), `expected matrix row:\n${row}\nin:\n${matrix}`);
  }
});

// REQ-HEN-006: evaluationLaunch

const LAUNCH_FIELDS: readonly string[] = [
  'when',
  'where',
  'command',
  'args',
  'environment',
  'signIn',
  'model',
  'allowList',
  'timeouts',
  'outputFormat',
  'workingDirectory',
];

test('REQ-HEN-006 fails naming harness and field when an evaluationLaunch field is missing', (t) => {
  for (const field of LAUNCH_FIELDS) {
    const tree = matrixTree({ edit: (h) => Reflect.deleteProperty(launchOf(h, 'beta'), field) });
    assertError(syncTree(t, tree), `${field} missing`, ['REQ-HEN-006'], ['beta', `evaluationLaunch.${field}`]);
  }
  for (const field of ['set', 'unset', 'launchAgent']) {
    const tree = matrixTree({ edit: (h) => Reflect.deleteProperty(environmentOf(h, 'beta'), field) });
    assertError(syncTree(t, tree), `environment.${field} missing`, ['REQ-HEN-006'], ['beta', `evaluationLaunch.environment.${field}`]);
  }
  const whole = matrixTree({ edit: (h) => Reflect.deleteProperty(h.beta, 'evaluationLaunch') });
  assertError(syncTree(t, whole), 'evaluationLaunch missing', ['REQ-HEN-006'], ['beta', 'evaluationLaunch']);
});

test('REQ-HEN-006 fails naming harness and field when an evaluationLaunch value is empty or of the wrong type', (t) => {
  const cases: [string, string, (launch: Json, env: Json) => void][] = [
    ['when empty array', 'when', (l) => Object.assign(l, { when: [] })],
    ['when holds an empty string', 'when', (l) => Object.assign(l, { when: [''] })],
    ['where empty', 'where', (l) => Object.assign(l, { where: '' })],
    ['command empty', 'command', (l) => Object.assign(l, { command: '' })],
    ['args empty array', 'args', (l) => Object.assign(l, { args: [] })],
    ['signIn empty', 'signIn', (l) => Object.assign(l, { signIn: '' })],
    ['model empty', 'model', (l) => Object.assign(l, { model: '' })],
    ['allowList empty', 'allowList', (l) => Object.assign(l, { allowList: '' })],
    ['timeouts empty', 'timeouts', (l) => Object.assign(l, { timeouts: '' })],
    ['outputFormat empty', 'outputFormat', (l) => Object.assign(l, { outputFormat: '' })],
    ['workingDirectory empty', 'workingDirectory', (l) => Object.assign(l, { workingDirectory: '' })],
    ['isolationGap present but empty', 'isolationGap', (l) => Object.assign(l, { isolationGap: '' })],
    ['environment.launchAgent empty', 'environment.launchAgent', (_l, e) => Object.assign(e, { launchAgent: '' })],
    ['environment.set a string', 'environment.set', (_l, e) => Object.assign(e, { set: 'ALPHA_TRUST=0' })],
    ['environment.unset a string', 'environment.unset', (_l, e) => Object.assign(e, { unset: 'ALPHA_*' })],
  ];
  for (const [label, field, change] of cases) {
    const tree = matrixTree({ edit: (h) => change(launchOf(h, 'alpha'), environmentOf(h, 'alpha')) });
    assertError(syncTree(t, tree), label, ['REQ-HEN-006'], ['alpha', `evaluationLaunch.${field}`]);
  }
});

test('REQ-HEN-006 fails naming field args when args lacks the <prompt> or <model> placeholder', (t) => {
  const noModel = matrixTree({ edit: (h) => Object.assign(launchOf(h, 'alpha'), { args: ['-p', '<prompt>', '--model', 'alpha-small'] }) });
  assertError(syncTree(t, noModel), 'args without <model>', ['REQ-HEN-006'], ['alpha', 'evaluationLaunch.args']);
  const noPrompt = matrixTree({ edit: (h) => Object.assign(launchOf(h, 'alpha'), { args: ['-p', 'fixed text', '--model', '<model>'] }) });
  assertError(syncTree(t, noPrompt), 'args without <prompt>', ['REQ-HEN-006'], ['alpha', 'evaluationLaunch.args']);
});

test('REQ-HEN-006 fails naming field model when the model differs from tools/harness-eval/models.json', (t) => {
  const tree = matrixTree({ edit: (h) => Object.assign(launchOf(h, 'gamma'), { model: 'gamma-heavy' }) });
  assertError(syncTree(t, tree), 'model differs', ['REQ-HEN-006'], ['gamma', 'evaluationLaunch.model']);
});

test('REQ-HEN-006 passes an empty environment.set and unset and an absent isolationGap', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'gamma sets and strips nothing');
  const matrix = readMatrix(dir);
  assert.ok(matrix.includes('| Environment | set: none; unset: none; LaunchAgent: None in CI |\n'), `gamma environment row in:\n${matrix}`);
  assert.ok(
    matrix.includes('| Environment | set: `ALPHA_TRUST=0`, `HOME=empty run directory`; unset: `ALPHA_*`, `API_KEY`; LaunchAgent: launchd PATH only |\n'),
    `alpha environment row without isolation gap in:\n${matrix}`,
  );
});

// REQ-HEN-007: docs/engineering/harness-matrix.md is generated and checked

test('REQ-HEN-007 generates docs/engineering/harness-matrix.md matching the golden file', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync');
  assert.equal(readMatrix(dir), fs.readFileSync(GOLDEN, 'utf8'));
});

test('REQ-HEN-007 fails --check naming the file and npm run agents:sync when the committed matrix is edited', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync');
  assertOk(runSync(dir, { check: true }), '--check right after sync');
  const matrix = readMatrix(dir);
  const edited = matrix.replace('| Timeouts | 600 seconds per run |', '| Timeouts | 900 seconds per run |');
  assert.notEqual(edited, matrix, 'the edit changes the committed matrix');
  fs.writeFileSync(matrixPath(dir), edited, 'utf8');

  const r = runSync(dir, { check: true });
  assertError(r, 'edited matrix', ['REQ-HEN-007'], [MATRIX, 'npm run agents:sync']);
  assert.equal(
    r.errors.some((e) => e.includes(MATRIX) && leadingIds(e).includes('REQ-HRN-006')),
    false,
    `matrix drift is tagged REQ-HEN-007, not REQ-HRN-006:\n${r.errors.join('\n')}`,
  );
});

test('REQ-HEN-007 fails --check naming the file when the committed matrix is missing', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync');
  readMatrix(dir);
  fs.rmSync(matrixPath(dir));
  assertError(runSync(dir, { check: true }), 'missing matrix', ['REQ-HEN-007'], [MATRIX, 'npm run agents:sync']);
});

test('REQ-HEN-007 escapes Markdown syntax in prose cells so the matrix renders each value as written', (t) => {
  const prose = 'Rules .claude/rules/<area>.md and *.md, not *.mdc; tool_name [x] ~/.home \\ `tick`';
  const escaped = 'Rules .claude/rules/\\<area>.md and \\*.md, not \\*.mdc; tool\\_name \\[x\\] \\~/.home \\\\ \\`tick\\`';
  const dir = createFixtureRepo(
    t,
    matrixTree({
      edit: (h) => {
        Object.assign(cellOf(h, 'alpha', 'guides'), { delivery: prose });
        Object.assign(launchOf(h, 'gamma'), { signIn: prose });
        Object.assign(environmentOf(h, 'gamma'), { launchAgent: prose, set: { GAMMA_HOME: '<run home>' } });
      },
    }),
  );
  assertOk(runSync(dir, { check: false }), 'sync');
  const matrix = readMatrix(dir);
  assert.ok(matrix.includes(`| \`guides\` | \`advises\`: ${escaped}; verified 1.4.0; probe REQ-HAL-001 |`), `escaped artifact cell in:\n${matrix}`);
  assert.ok(matrix.includes(`| Sign-in | ${escaped} |\n`), `escaped launch row in:\n${matrix}`);
  assert.ok(
    matrix.includes(`| Environment | set: \`GAMMA_HOME=<run home>\`; unset: none; LaunchAgent: ${escaped} |\n`),
    `code spans kept as written in:\n${matrix}`,
  );
  assert.equal(matrix.includes('/<area>'), false, `no raw HTML-like tag outside code spans in:\n${matrix}`);
});

test('REQ-HEN-007 leaves the matrix ungenerated while a harness file is invalid', (t) => {
  const dir = createFixtureRepo(t, matrixTree({ edit: (h) => Object.assign(cellOf(h, 'beta', 'hooks'), { enforcement: 'partial' }) }));
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, false, `expected the invalid harness file to fail sync; errors: [${r.errors.join(' | ')}]`);
  assert.equal(fs.existsSync(matrixPath(dir)), false, 'no matrix from an invalid harness file');
});

// REQ-HEN-011: models.json, harness files, harness RFCs and matrix columns agree

const WITH_DELTA: readonly ModelEntry[] = [...MODELS, ['delta', 'delta-mini']];

test('REQ-HEN-011 fails naming the harness file when a fourth models.json harness has none', (t) => {
  const tree = matrixTree({ models: WITH_DELTA, extra: { 'rfcs/0104-harness-delta.md': DELTA_RFC } });
  assertError(syncTree(t, tree), 'delta without harness file', ['REQ-HEN-004', 'REQ-HEN-011'], ['agents/harnesses/delta.json', 'delta']);
});

test('REQ-HEN-011 fails naming the harness when a fourth harness has no harness RFC', (t) => {
  const tree = matrixTree({ models: WITH_DELTA, extra: { 'agents/harnesses/delta.json': harnessJson(deltaHarness()) } });
  assertError(syncTree(t, tree), 'delta without RFC', ['REQ-HEN-001', 'REQ-HEN-011'], ['delta', 'rfcs/TEMPLATE.md']);
});

test('REQ-HEN-011 fails --check naming the harness when the committed matrix lacks its column', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync three harnesses');
  readMatrix(dir);
  writeRel(dir, 'tools/harness-eval/models.json', modelsJson(WITH_DELTA));
  writeRel(dir, 'agents/harnesses/delta.json', harnessJson(deltaHarness()));
  writeRel(dir, 'rfcs/0104-harness-delta.md', DELTA_RFC);
  assertError(runSync(dir, { check: true }), 'missing delta column', ['REQ-HEN-011'], ['delta', 'npm run agents:sync']);
});

test('REQ-HEN-011 passes a fourth harness with its RFC, harness file and matrix column', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync three harnesses');
  readMatrix(dir);
  writeRel(dir, 'tools/harness-eval/models.json', modelsJson(WITH_DELTA));
  writeRel(dir, 'agents/harnesses/delta.json', harnessJson(deltaHarness()));
  writeRel(dir, 'rfcs/0104-harness-delta.md', DELTA_RFC);
  assertOk(runSync(dir, { check: false }), 'sync four harnesses');
  assert.ok(
    readMatrix(dir).includes('| Artifact type | Alpha CLI (alpha) | Gamma IDE (gamma) | Beta Agent (beta) | Delta Shell (delta) |\n'),
    'the matrix gains a delta column',
  );
  assert.ok(readMatrix(dir).includes('## Evaluation launch: Delta Shell (delta)\n'), 'the matrix gains a delta launch table');
  assertOk(runSync(dir, { check: true }), '--check after sync');
});

test('REQ-HEN-011 fails naming the harness when a removed harness keeps its harness file', (t) => {
  const tree = matrixTree({ models: MODELS.filter(([key]) => key !== 'beta') });
  assertError(syncTree(t, tree), 'beta removed, file kept', ['REQ-HEN-004', 'REQ-HEN-011'], ['agents/harnesses/beta.json', 'beta']);
});

test('REQ-HEN-011 fails --check naming the harness when a removed harness keeps its matrix column', (t) => {
  const dir = createFixtureRepo(t, matrixTree());
  assertOk(runSync(dir, { check: false }), 'sync three harnesses');
  readMatrix(dir);
  writeRel(dir, 'tools/harness-eval/models.json', modelsJson(MODELS.filter(([key]) => key !== 'beta')));
  fs.rmSync(path.join(dir, 'agents', 'harnesses', 'beta.json'));
  assertError(runSync(dir, { check: true }), 'beta column kept', ['REQ-HEN-011'], ['beta', 'npm run agents:sync']);
});

test('REQ-HEN-006 validate command-line allow-list transport and keep file transport independent', (t) => {
  for (const update of [{ args: ['--print', '<prompt>', '--model', '<model>', '--allow'] }, { allowListOnCommandLine: 'false' }]) {
    const broken = matrixTree({ edit: (h) => Object.assign(launchOf(h, 'beta'), update) });
    assertError(syncTree(t, broken), 'allow-list transport', ['REQ-HEN-006'], ['beta', 'evaluationLaunch.']);
  }
  assertOk(syncTree(t, matrixTree()), 'gamma passes its allow list in a file');
});

test('REQ-HCD-003 a Codex model needs all nine cells, a launch and a generated column even during migration', (t) => {
  const h = deltaHarness();
  h.harness = 'codex';
  h.name = 'Codex CLI';
  const entries: ModelEntry[] = [
    ['claude-code', 'fixture-a'],
    ['cursor', 'fixture-b'],
    ['antigravity', 'fixture-c'],
    ['codex', 'delta-mini'],
  ];
  const tree = matrixTree({ models: entries, extra: { 'rfcs/0104-harness-delta.md': DELTA_RFC } });
  for (const key of ['alpha', 'gamma', 'beta']) delete tree[`agents/harnesses/${key}.json`];
  const file = 'agents/harnesses/codex.json';
  assertError(syncTree(t, tree), 'missing Codex file', ['REQ-HEN-011'], ['codex']);
  tree[file] = harnessJson(h);
  const dir = createFixtureRepo(t, tree);
  assertOk(runSync(dir, { check: false }), 'Codex before legacy enrollment');
  const rendered = readMatrix(dir);
  assert.match(rendered, /\| Artifact type \| Codex CLI \|/);
  for (const key of Object.keys(h.artifacts as Json)) assert.ok(rendered.includes('| `' + key + '` |'), key);
  for (const key of ['claude-code', 'cursor', 'antigravity']) assert.ok(rendered.includes(key), 'missing pending registration ' + key);
  assert.ok(rendered.includes('delta-mini'));
  assert.ok(rendered.includes('Root AGENTS.md at start'));
  writeRel(dir, MATRIX, rendered.replace('Root AGENTS.md at start', 'stale'));
  assert.equal(runSync(dir, { check: true }).ok, false);
  const bad = structuredClone(h);
  Reflect.deleteProperty((bad.artifacts as Json).hooks as Json, 'compensatingControl');
  writeRel(dir, file, harnessJson(bad));
  assertError(runSync(dir, { check: true }), 'gap needs a control', ['REQ-HEN-005'], ['codex', 'hooks', 'compensatingControl']);
});

test('REQ-BLD-235 the harness walker skips AppleDouble JSON entries', (t) => {
  const tree = matrixTree({ extra: { 'agents/harnesses/._alpha.json': 'not a harness' } });
  assertOk(syncTree(t, tree), 'AppleDouble metadata');
});

test('REQ-HEN-006 a missing or non-string registry model cannot satisfy launch equality', (t) => {
  for (const model of [undefined, null, 15, '', '   ']) {
    const registry = JSON.parse(modelsJson(MODELS));
    registry.harnesses.alpha.model = model;
    const tree = matrixTree({ extra: { 'tools/harness-eval/models.json': harnessJson(registry) } });
    assertError(syncTree(t, tree), 'bad registry model', ['REQ-HEN-006'], ['alpha', 'models.json', 'model', 'Correct']);
  }
});

// These cases test the actual matrix rejections. The reviewer obligation is separate (REQ-HRN-071).
test('REQ-HEN-004 REQ-HEN-005 REQ-HEN-006 malformed inputs name the item and remedy without disclosing values', (t) => {
  const secret = 'SYNTHETIC_SENTINEL';
  const cases: [string, TreeOptions][] = [
    ['args', { edit: (h) => Object.assign(launchOf(h, 'alpha'), { args: ['<prompt>', '', '<model>'] }) }],
    ['schemaVersion', { edit: (h) => Object.assign(h.alpha, { schemaVersion: secret }) }],
    ['harness', { edit: (h) => Object.assign(h.alpha, { harness: secret }) }],
    ['model', { edit: (h) => Object.assign(launchOf(h, 'alpha'), { model: secret }) }],
    ['enforcement', { edit: (h) => Object.assign(cellOf(h, 'alpha', 'skills'), { enforcement: secret }) }],
    ['probe', { edit: (h) => Object.assign(cellOf(h, 'alpha', 'skills'), { probe: secret }) }],
    ['rfc', { edit: (h) => Object.assign(h.alpha, { rfc: secret }) }],
    ['JSON', { extra: { 'agents/harnesses/alpha.json': secret } }],
    ['JSON', { extra: { 'tools/harness-eval/models.json': secret } }],
  ];
  for (const [field, options] of cases) {
    const result = syncTree(t, matrixTree(options));
    assert.equal(result.ok, false, field);
    const errors = result.errors.join('\n');
    assert.ok(errors.includes(field), field);
    assert.match(errors, /alpha|models\.json/);
    assert.match(errors, /Correct|Set|Fill|Write/);
    assert.equal(errors.includes(secret), false, field);
  }
});

test('REQ-HEN-012 operational qualification requires per-surface deployment evidence and rejects gap-only replacement', (t) => {
  const file = 'agents/harnesses/codex.json';
  const tree = matrixTree({
    models: [['codex', 'delta-mini']],
    extra: {
      'rfcs/0104-harness-delta.md': DELTA_RFC,
      'rfcs/0017-harness-engineering.md': '# Harness engineering',
      'tools/demo/test/native.test.ts': "test('REQ-HDE-001 probe', () => {});",
      'docs/evidence.md': 'Measured in a synthetic project.',
    },
  });
  for (const key of ['alpha', 'beta', 'gamma']) delete tree[`agents/harnesses/${key}.json`];
  const h = deltaHarness();
  h.harness = 'codex';
  const cells = h.artifacts as Record<string, Json>;
  for (const type of Object.keys(cells))
    cells[type] = {
      ...delivered('Native ' + type, 'advises', '1.4.0', 'REQ-HDE-001'),
      source: 'AGENTS.md',
      artifact: 'AGENTS.md',
      requirement: 'REQ-HDE-001',
      test: 'tools/demo/test/native.test.ts',
      failure: 'Stop and restore the deployment.',
    };
  const proofs = ['generation', 'discovery', 'loading', 'receipt', 'behaviour', 'transitions', 'negative'];
  const surface = {
    build: '1.4.0',
    status: 'operational',
    owner: 'test owner',
    evidence: 'docs/evidence.md',
    results: Object.fromEntries(Object.keys(cells).map((k) => [k, [...proofs]])),
    review: 'docs/evidence.md',
  };
  const original = { ...h, artifacts: cells, qualification: { cli: surface, desktop: structuredClone(surface) } };
  const dir = createFixtureRepo(t, { ...tree, [file]: harnessJson(original) });
  assertOk(runSync(dir, { check: false }), 'complete synthetic qualification');
  const undeployed = structuredClone(original);
  undeployed.artifacts.hooks.artifact = '.codex/hooks.json';
  writeRel(dir, file, harnessJson(undeployed));
  assertOk(runSync(dir, { check: false }), 'regeneration can precede deployment');
  assertError(runSync(dir, { check: true }), 'missing deployed hooks', ['REQ-HEN-012'], ['codex', 'cli', 'desktop', 'hooks.artifact', /restore|agents:sync/i]);
  writeRel(dir, file, harnessJson(original));
  assertOk(runSync(dir, { check: false }), 'restore complete qualification');
  assertOk(runSync(dir, { check: true }), 'deployed artifacts pass the check');
  const check = (field: string, edit: (value: typeof original) => void) => {
    const copy = structuredClone(original);
    edit(copy);
    writeRel(dir, file, harnessJson(copy));
    assertError(runSync(dir, { check: false }), field, ['REQ-HEN-012'], ['codex', field]);
  };
  check('qualification', (x) => Reflect.deleteProperty(x, 'qualification'));
  check('desktop', (x) => Reflect.deleteProperty(x.qualification, 'desktop'));
  check('owner', (x) => {
    x.qualification.desktop.owner = '';
  });
  check('behaviour', (x) => {
    x.qualification.desktop.results.hooks = proofs.filter((p) => p !== 'behaviour');
  });
  check('build', (x) => {
    x.qualification.cli.build = '1.3.0';
  });
  check('evidence', (x) => {
    x.qualification.cli.evidence = 'missing.md';
  });
  check('source', (x) => {
    x.artifacts.hooks.source = 'absent.json';
  });
  check('test', (x) => {
    x.artifacts.guides.test = 'docs/evidence.md';
  });
  check('hooks', (x) => {
    x.artifacts.hooks = { enforcement: 'absent', gap: 'none', compensatingControl: 'read' };
  });
  check('probe', (x) => {
    x.artifacts.hooks.probe = 'REQ-HRN-210';
  });
  check('review', (x) => {
    x.qualification.desktop.review = '';
  });
  assert.match(readMatrix(dir), /desktop.*operational/);
});
