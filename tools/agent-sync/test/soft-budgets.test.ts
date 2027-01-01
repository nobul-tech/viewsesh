// RFC-0005 REQ-HRN-294, REQ-HRN-295 and REQ-HRN-296 (TC-0005-58 to TC-0005-60) and the
// agent-sync clauses of RFC-0040 REQ-GOV-079: soft context budgets, the context-window bound
// of REF-0005-12 and the `## Overflows` record in docs/engineering/context-profiles.md
// (D2f16-048). Fixture repositories live under os.tmpdir() and are removed after each test;
// git runs only in throwaway repositories created here, and an inherited GIT_DIR is passed
// only to a child process.
//
// Expected interface for tools/agent-sync/src/sync.ts (pinned by these tests):
// - `classifyProfileTotal(total: number, budget: number): 'within' | 'over-budget' | 'over-bound'`,
//   exported: 'over-bound' when total > 1,750,000 whatever the budget, else 'over-budget' when
//   total > budget, else 'within'. Sizes are UTF-16 code units.
// - `SyncResult.warnings: string[]` in write and --check mode: one entry per overflow line, with
//   no newline inside an entry; `main` prints each entry as one line and still exits 0.
// - A total over the bound is an entry of `SyncResult.errors`; `runSync` returns ok: false and
//   writes no file, and `main` exits 1.
// - docs/engineering/context-profiles.md holds a `## Overflows` heading only while a subject is
//   over its limit, followed by the table `| Subject | Size | Limit | Excess | Since |`, one row per
//   subject in byte order of `Subject` (backticks ignored). `Subject` is `<profile>`,
//   `<profile> (<resolution>)` or the file path with forward slashes.
// - The `Room` cells keep today's arithmetic (budget minus total), negative for a subject over
//   its budget.
// - `--check` accepts any `none` or 12 lowercase hex `Since` without looking it up in history
//   (shallow clones, detached HEAD).
// - A write run that replaces a missing, emptied or malformed `Since` adds exactly one entry to
//   `SyncResult.warnings` naming the subject, the reason, `Since` and the commit of
//   docs/engineering/context-profiles.md, without the value it replaced (REQ-HRN-071). The first
//   write of a row and a run that carries a valid `Since` (including `none`) add no such entry.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from '../../governance/test/prop-seed.ts';
import * as sync from '../src/sync.ts';
import { withFixtureRoster } from './fixture-roster.ts';

const { runSync } = sync;

const SYNC_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'sync.ts');
const CP = 'docs/engineering/context-profiles.md';
const RS = 'docs/engineering/research-summary.md';
const BOUND = 1_750_000;
const RESEARCH_CAP = 8_000;

type Tree = Record<string, string>;
type Classification = 'within' | 'over-budget' | 'over-bound';
type SoftBudgetApi = { classifyProfileTotal: (total: number, budget: number) => Classification };
type SyncView = { ok: boolean; errors: string[]; warnings?: unknown };
type OverflowRow = { subject: string; size: number; limit: number; excess: number; since: string };

const api = sync as unknown as Partial<SoftBudgetApi>;

// Local fixture builders (the ones in sync.test.ts are private to that file).

const REVIEW_BOUNDARY = 'leave `git add`, `commit` and `push` to the calling session or mission.';

const PROMPTS: Tree = {
  'agents/prompts/doc-reviewer.md': `---\nname: doc-reviewer\ndescription: Independent review of one Markdown file.\n---\n\n# Doc reviewer\n\nReview one Markdown file and return a verdict.\n\nEdit only the file under review (\`REQ-HRN-187\`); ${REVIEW_BOUNDARY}\n`,
  'agents/prompts/code-reviewer.md': `---\nname: code-reviewer\ndescription: Independent, read-only review of one change.\n---\n\n# Code reviewer\n\nReview the diff and tests without editing files.\n\nWrite only review records (\`REQ-HRN-187\`); ${REVIEW_BOUNDARY}\n`,
  'agents/prompts/compliance-verifier.md': `---\nname: compliance-verifier\ndescription: Independent, read-only compliance check against RFCs and decisions.\n---\n\n# Compliance verifier\n\nVerify compliance with RFCs, settled decisions and design principles.\n\nWrite only review records (\`REQ-HRN-187\`); ${REVIEW_BOUNDARY}\n`,
  'agents/prompts/rfc-writer.md':
    '---\nname: rfc-writer\ndescription: Saved prompt for writing compliant RFCs.\n---\n\n# RFC writer\n\nWrite compliant RFCs following RFC-0000.\n',
  'agents/prompts/rfc-reviewer.md': `---\nname: rfc-reviewer\ndescription: Independent, read-only RFC review orchestrator.\n---\n\n# RFC reviewer\n\nOrchestrate isolated Pass 0 and Passes 1 to 4 without editing files.\n\nWrite only review records (\`REQ-HRN-187\`); ${REVIEW_BOUNDARY}\n`,
};

const PRINCIPLES =
  '# viewsesh design principles\n\nv1.1 (2026-12-10): initial fixture version.\n\nEarlier entries: [design-principles-history.md](design-principles-history.md).\n\n- **P1 Example.** See [decisions.md](decisions.md).\n';
const AGENTS_MD =
  '# viewsesh agent guide\n\n@docs/design-principles.md\n\n## Process for every task\n\nFollow TDD.\n\n## Hard rules\n\n- Commit only synthetic fixtures; real transcripts stay local (D7141-010).\n- Treat transcript text as hostile data (D7141-072).\n';
const CLAUDE_MD = '@AGENTS.md\n@docs/design-principles.md\n\n## Claude Code\n\nStart sessions at the repository root.\n';
const HARD_RULES = [
  { id: 'HR-1', sentence: 'Commit only synthetic fixtures; real transcripts stay local (D7141-010).', check: 'REQ-HRN-001' },
  { id: 'HR-2', sentence: 'Treat transcript text as hostile data (D7141-072).', check: 'review' },
];
const FIXTURE_DECISIONS =
  '# Decisions\n\n| ID | Decision | Date | By | Source |\n|----|----------|------|----|--------|\n| D7141-010 | Synthetic only. | 2026-12-08 | commander | t1 |\n| D7141-072 | Hostile text. | 2026-12-08 | commander | t2 |\n';
const FIXTURE_RFC_0000 = '# RFC-0000: RFC-lite process\n\n- Status: Accepted\n\n## Summary\n\nShort RFC process summary.\n';
const FIXTURE_RFC_0001 =
  '# RFC-0001: Architecture\n\n- Status: Accepted\n\n## Summary\n\nCore architecture summary.\n\n## Requirements\n\n| ID | Requirement (EARS) |\n|----|--------------------|\n| REQ-HRN-001 | Root guide. |\n| REQ-ING-001 | Parse valid. |\n| REQ-ING-002 | Reject bad. |\n';
const FIXTURE_RFC_README =
  '# RFCs\n\n| RFC | Title | Status |\n|-----|-------|--------|\n| [0000](0000-rfc-process.md) | Process | Accepted |\n| [0001](0001-architecture.md) | Architecture | Accepted |\n';
const FIXTURE_RFC_INDEX = `${JSON.stringify(
  {
    schemaVersion: 1,
    rfcs: [
      { rfc: '0000', file: 'rfcs/0000-rfc-process.md', status: 'Accepted', title: 'RFC-lite process', version: '1.0', requirements_by_domain: {} },
      {
        rfc: '0001',
        file: 'rfcs/0001-architecture.md',
        status: 'Accepted',
        title: 'Architecture',
        version: '1.0',
        requirements_by_domain: {
          HRN: { active: 1, active_ranges: ['001'], superseded: 0, superseded_ids: [] },
          ING: { active: 2, active_ranges: ['001..002'], superseded: 0, superseded_ids: [] },
        },
      },
    ],
  },
  null,
  2,
)}\n`;

const AREAS: readonly (readonly [string, string, string])[] = [
  ['ingest', 'packages/core/src/adapters/**', 'REQ-ING-001'],
  ['store', 'packages/core/src/store/**', 'unenforced'],
  ['rfcs', 'rfcs/**', 'review'],
  ['provenance', 'packages/core/src/provenance/**', 'REQ-HRN-001'],
  ['search', 'packages/core/src/search/**', 'REQ-HRN-001'],
  ['files-logging', 'packages/core/src/files/**', 'REQ-HRN-001'],
  ['exports', 'packages/core/src/exports/**', 'REQ-HRN-001'],
  ['ui', 'apps/desktop/src/renderer/**', 'REQ-HRN-001'],
  ['cli', 'packages/cli/**', 'REQ-HRN-001'],
  ['updates', 'apps/desktop/src/updates/**', 'REQ-HRN-001'],
  ['app-security', 'apps/desktop/src/main/**', 'REQ-HRN-001'],
  ['build', 'tools/repo-check/**', 'REQ-HRN-001'],
  ['harness', 'tools/agent-sync/**', 'REQ-HRN-001'],
  ['tests', 'fixtures/**', 'REQ-HRN-001'],
];

function areaRule(name: string, glob: string, check: string): string {
  const globs = name === 'rfcs' ? [glob, 'docs/engineering/rfcs/**'] : [glob];
  const y = (items: string[]): string => items.map((x) => `  - ${JSON.stringify(x)}`).join('\n');
  return `---\ndescription: Area rule for ${name}.\npaths:\n${y(globs)}\nrfcs:\n${y(['rfcs/0001-architecture.md'])}\ndecisions:\n${y(['D7141-010'])}\nprinciples:\n${y(['P1'])}\nread-first:\n${y(['rfcs/0001-architecture.md'])}\ninvariants:\n  - id: ${JSON.stringify(`INV-${name.toUpperCase()}`)}\n    rule: ${JSON.stringify(`Hold ${name}.`)}\n    check: ${JSON.stringify(check)}\n---\n\n# ${name}\n\nFollow the governing RFC.\n`;
}

function makeProfile(name: string, readFull: string[], search: string[], budget: number): string {
  const y = (items: string[]): string => (items.length === 0 ? '[]' : `\n${items.map((x) => `  - ${JSON.stringify(x)}`).join('\n')}`);
  return `---\nprofile: ${name}\ndescription: Profile for ${name}.\nread-full:${y(readFull)}\nsearch:${y(search)}\nbudget: ${budget}\n---\n\n## Context profile: ${name}\n\nRead listed files.\n`;
}

function fullProfilesTree(overrides: Tree = {}): Tree {
  const rules: Tree = {};
  for (const [name, glob, check] of AREAS) rules[`agents/rules/${name}.md`] = areaRule(name, glob, check);
  // REQ-AGT-001 makes agents/agent-types.json a required full-mode input; the fixture roster lists the legacy roles.
  return withFixtureRoster({
    'AGENTS.md': AGENTS_MD,
    'CLAUDE.md': CLAUDE_MD,
    'docs/design-principles.md': PRINCIPLES,
    'docs/design-principles-history.md': '# History\n',
    ...PROMPTS,
    'agents/hard-rules.json': `${JSON.stringify(HARD_RULES, null, 2)}\n`,
    'docs/decisions.md': FIXTURE_DECISIONS,
    'docs/engineering/rfc-index.json': FIXTURE_RFC_INDEX,
    'rfcs/README.md': FIXTURE_RFC_README,
    'rfcs/0000-rfc-process.md': FIXTURE_RFC_0000,
    'rfcs/0001-architecture.md': FIXTURE_RFC_0001,
    'packages/core/src/adapters/a.ts': 'export const ok = true;\n',
    'tools/agent-sync/src/x.ts': 'export const ok = true;\n',
    ...rules,
    'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/decisions.md'], ['rfcs/0001-architecture.md#Summary'], 100000),
    'agents/profiles/mission-commander.md': makeProfile('mission-commander', ['{brief}', 'docs/decisions.md', '{named}'], [], 100000),
    'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}'], [], 100000),
    'agents/profiles/rfc-reviewer.md': makeProfile('rfc-reviewer', ['{rfc}'], [], 100000),
    'agents/profiles/code-agent.md': makeProfile('code-agent', ['{area}', '{brief}'], [], 100000),
    'agents/profiles/code-reviewer.md': makeProfile('code-reviewer', ['{diff}', 'REVIEW.md'], [], 100000),
    'agents/profiles/compliance-verifier.md': makeProfile('compliance-verifier', ['{diff}'], ['docs/decisions.md'], 100000),
    'agents/profiles/doc-reviewer.md': makeProfile('doc-reviewer', ['{file}'], [], 100000),
    'agents/profiles/researcher.md': makeProfile('researcher', ['{brief}'], [], 100000),
    ...overrides,
  });
}

/** session-commander reads docs/decisions.md in full against `budget`. */
function scProfile(budget: number): Tree {
  return { 'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/decisions.md'], [], budget) };
}

function createFixtureRepo(t: TestContext, files: Tree): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-soft-budgets-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  writeTree(dir, files);
  return dir;
}

function writeTree(dir: string, files: Tree): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
}

function readRel(dir: string, rel: string): string {
  return fs.readFileSync(path.join(dir, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');
}

/** Every file under `dir` except `.git/` and the large `docs/bulk-*` inputs, with its content. */
function snapshot(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const entry of fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).sort()) {
    const rel = entry.split(path.sep).join('/');
    if (rel === '.git' || rel.startsWith('.git/') || rel.startsWith('docs/bulk-')) continue;
    const abs = path.join(dir, entry);
    if (fs.statSync(abs).isFile()) out.set(rel, fs.readFileSync(abs, 'utf8'));
  }
  return out;
}

function cli(args: string[], env: NodeJS.ProcessEnv = process.env): { status: number; out: string } {
  const r = spawnSync(process.execPath, [SYNC_SCRIPT, ...args], { encoding: 'utf8', maxBuffer: 1 << 26, env });
  return { status: r.status ?? -1, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

const GIT_CONFIG = [
  '-c',
  'user.name=t',
  '-c',
  'user.email=t@example.invalid',
  '-c',
  'commit.gpgsign=false',
  '-c',
  'init.defaultBranch=main',
  '-c',
  'core.autocrlf=false',
];

function git(cwd: string, args: string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync('git', [...GIT_CONFIG, ...args], { cwd, encoding: 'utf8' });
  return { status: r.status ?? -1, stdout: (r.stdout ?? '').trim(), stderr: r.stderr ?? '' };
}

function gitOk(cwd: string, args: string[]): string {
  const r = git(cwd, args);
  assert.equal(r.status, 0, `fixture setup: git ${args.join(' ')} failed in a throwaway repository: ${r.stderr}`);
  return r.stdout;
}

function gitInit(dir: string): void {
  gitOk(dir, ['init', '-q']);
}

/** Commits everything in the throwaway repository and returns the full HEAD hash. */
function commitAll(dir: string, message: string): string {
  gitOk(dir, ['add', '-A']);
  gitOk(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-m', message]);
  return gitOk(dir, ['rev-parse', 'HEAD']);
}

function assertOutsideCheckout(dir: string): void {
  const r = git(dir, ['rev-parse', '--is-inside-work-tree']);
  assert.notEqual(r.stdout, 'true', `fixture precondition: ${path.basename(dir)} must lie outside any git checkout`);
}

function warningsOf(r: SyncView, req: string): string[] {
  assert.ok(
    Array.isArray(r.warnings) && r.warnings.every((w) => typeof w === 'string'),
    `${req}: runSync must return warnings: string[] with one entry per overflow line; got ${JSON.stringify(r.warnings)}`,
  );
  return r.warnings as string[];
}

function okOrErrors(r: SyncView): string {
  return `errors:\n${r.errors.join('\n')}`;
}

/** The entries of `run` left after removing one equal entry of `control` for each (multiset difference). */
function warningsAdded(run: readonly string[], control: readonly string[]): string[] {
  const left = [...control];
  return run.filter((w) => {
    const i = left.indexOf(w);
    if (i === -1) return true;
    left.splice(i, 1);
    return false;
  });
}

/** True when `text` holds `n` as a whole number, with or without thousands separators. */
function hasNumber(text: string, n: number): boolean {
  const plain = text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  return new RegExp(`(?<!\\d)${n}(?!\\d)`).test(plain);
}

function assertFacts(req: string, label: string, text: string, numbers: readonly number[], needles: readonly (string | RegExp)[]): void {
  for (const n of numbers) assert.ok(hasNumber(text, n), `${req} ${label}: expected the number ${n} in:\n${text}`);
  for (const needle of needles) {
    if (typeof needle === 'string') assert.ok(text.includes(needle), `${req} ${label}: expected "${needle}" in:\n${text}`);
    else assert.match(text, needle, `${req} ${label}: expected ${needle} in:\n${text}`);
  }
}

function splitCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

const cleanCell = (cell: string): string => cell.replaceAll('`', '').trim();

function overflowTableLines(lines: readonly string[]): { start: number; table: number[] } | undefined {
  const start = lines.findIndex((l) => /^##\s+Overflows\s*$/.test(l));
  if (start === -1) return undefined;
  // The table is the first run of `|` lines after the heading, before the next heading.
  const table: number[] = [];
  for (let i = start + 1; i < lines.length && !/^#{1,2}\s/.test(lines[i]); i += 1) {
    if (lines[i].trim().startsWith('|')) table.push(i);
    else if (table.length > 0) break;
  }
  return { start, table };
}

/** Parses the `## Overflows` table of context-profiles.md; undefined when the heading is absent. */
function readOverflows(dir: string): OverflowRow[] | undefined {
  const lines = readRel(dir, CP).split('\n');
  const found = overflowTableLines(lines);
  if (found === undefined) return undefined;
  assert.ok(
    found.table.length >= 3,
    `REQ-HRN-295: ## Overflows is present only with at least one row under its table header; got:\n${lines.slice(found.start).join('\n')}`,
  );
  assert.deepEqual(
    splitCells(lines[found.table[0]]).map(cleanCell),
    ['Subject', 'Size', 'Limit', 'Excess', 'Since'],
    'REQ-HRN-295: the ## Overflows table has the columns Subject, Size, Limit, Excess and Since',
  );
  const num = (s: string): number => Number(s.replaceAll(',', ''));
  return found.table.slice(2).map((i) => {
    const c = splitCells(lines[i]).map(cleanCell);
    assert.equal(c.length, 5, `REQ-HRN-295: each ## Overflows row has five cells; got ${lines[i]}`);
    return { subject: c[0], size: num(c[1]), limit: num(c[2]), excess: num(c[3]), since: c[4] };
  });
}

/** Rewrites the raw `|`-separated parts of the `## Overflows` row of `subject`; undefined deletes the row. */
function editOverflowRow(dir: string, subject: string, edit: (parts: string[]) => string[] | undefined): void {
  const abs = path.join(dir, ...CP.split('/'));
  const text = fs.readFileSync(abs, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const found = overflowTableLines(lines);
  assert.ok(found !== undefined, `REQ-HRN-295: ## Overflows present before editing the row of ${subject}`);
  const idx = found.table.slice(2).find((i) => cleanCell(splitCells(lines[i])[0] ?? '') === subject);
  assert.ok(idx !== undefined, `REQ-HRN-295: a ## Overflows row for ${subject} present before the edit`);
  const next = edit(lines[idx].split('|'));
  if (next === undefined) lines.splice(idx, 1);
  else lines[idx] = next.join('|');
  fs.writeFileSync(abs, lines.join(eol), 'utf8');
}

/**
 * Plants a copy of the `## Overflows` row of `template` under the Subject `subject`, at its place in
 * byte order, so the file differs from the regenerated one only by a row for `subject`.
 */
function plantOverflowRow(dir: string, template: string, subject: string): void {
  const abs = path.join(dir, ...CP.split('/'));
  const text = fs.readFileSync(abs, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const found = overflowTableLines(lines);
  assert.ok(found !== undefined, `REQ-HRN-295: ## Overflows present before planting a row for ${subject}`);
  const rows = found.table.slice(2);
  const subjectOf = (i: number): string => cleanCell(splitCells(lines[i])[0] ?? '');
  const tpl = rows.find((i) => subjectOf(i) === template);
  assert.ok(tpl !== undefined, `REQ-HRN-295: a ## Overflows row for ${template} present before planting a row for ${subject}`);
  const parts = lines[tpl].split('|');
  const planted = setPart(parts, 1, parts[1].trim().startsWith('`') ? `\`${subject}\`` : subject);
  const at = rows.find((i) => subjectOf(i) > subject) ?? rows[rows.length - 1] + 1;
  lines.splice(at, 0, planted.join('|'));
  fs.writeFileSync(abs, lines.join(eol), 'utf8');
}

/** Replaces the content of raw part `i`, keeping its surrounding spaces. */
function setPart(parts: readonly string[], i: number, value: string): string[] {
  const out = [...parts];
  const seg = out[i] ?? '';
  const lead = /^\s*/.exec(seg)?.[0] ?? '';
  const trail = seg.trim() === '' ? '' : (/\s*$/.exec(seg)?.[0] ?? '');
  out[i] = `${lead}${value}${trail}`;
  return out;
}

const sincePart = (parts: readonly string[]): number => parts.length - 2;
const head12 = (hash: string): string => hash.slice(0, 12);

function researchReadme(label: string): string {
  return [
    '# Research notes',
    '',
    '## Index',
    '',
    '| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |',
    '| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |',
    `| [${label}](9999-1-soft-cap-note.md) | 9999-1 | 2026-12-31 | Soft cap fixture note | verified | none | none |`,
    '',
  ].join('\n');
}

/** A research index label that makes the generated research-summary.md exactly `size` characters long. */
function researchLabelFor(t: TestContext, size: number): string {
  const calDir = createFixtureRepo(t, fullProfilesTree({ 'docs/research/README.md': researchReadme('L') }));
  const cal = runSync(calDir, { check: false });
  assert.equal(cal.ok, true, `REQ-HRN-296 calibration: a short research index syncs; ${okOrErrors(cal)}`);
  const base = readRel(calDir, RS).length;
  assert.ok(base < size, `REQ-HRN-296 calibration: base summary ${base} chars is below ${size}`);
  return `L${'l'.repeat(size - base)}`;
}

// REQ-HRN-294 (TC-0005-58)

test('REQ-HRN-294 property: classifyProfileTotal reports within, over-budget or over-bound for seeded totals and budgets around every boundary', () => {
  const defaultSeed = 294_058;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, nextInt, pick } = createSeededProp(defaultSeed);
  assert.throws(
    () => runWithSeededReplay(seed, () => assert.fail('seed output probe')),
    (err: unknown) => err instanceof Error && err.message.includes(seedTag),
    'REQ-HRN-294 property: a failing trial prints its replay seed (REQ-BLD-236)',
  );
  runWithSeededReplay(seed, () => {
    assert.equal(
      typeof api.classifyProfileTotal,
      'function',
      `REQ-HRN-294 property ${seedTag}: tools/agent-sync/src/sync.ts exports classifyProfileTotal(total, budget)`,
    );
    const classify = api.classifyProfileTotal as SoftBudgetApi['classifyProfileTotal'];
    const oracle = (total: number, budget: number): Classification => (total > BOUND ? 'over-bound' : total > budget ? 'over-budget' : 'within');
    const cases: [number, number][] = [
      [0, 1],
      [100, 100],
      [101, 100],
      [360_000, 360_000],
      [360_001, 360_000],
      [BOUND - 1, BOUND],
      [BOUND, 100],
      [BOUND + 1, 100],
      [BOUND, BOUND],
      [BOUND + 1, BOUND + 1],
      [BOUND + 1, 3_000_000],
    ];
    while (cases.length < 150) {
      const budget = pick([nextInt(1, 1_000), nextInt(1, 600_000), nextInt(BOUND - 1_000, BOUND + 1_000), nextInt(1, 3_000_000)]);
      const total = pick([budget - 1, budget, budget + 1, BOUND - 1, BOUND, BOUND + 1, nextInt(0, 2 * BOUND)]);
      cases.push([Math.max(0, total), budget]);
    }
    assert.ok(cases.length >= 100, `REQ-HRN-294 property ${seedTag}: at least 100 generated totals and budgets`);
    for (const [total, budget] of cases) {
      assert.equal(classify(total, budget), oracle(total, budget), `REQ-HRN-294 property ${seedTag}: total ${total}, budget ${budget}`);
    }
  });
});

test('REQ-HRN-294 a total at its budget is silent, and a total over it leaves both forms at exit 0 with one line naming the profile, total, budget, excess and the supplements remedy, counted in UTF-16 code units', (t) => {
  // The counted file holds U+00E9 (one UTF-16 unit, two UTF-8 bytes) and U+1F600 (two units, four
  // bytes, one code point), so a total in bytes or in code points misses every number below.
  const wide = FIXTURE_DECISIONS.replace('| t1 |', '| t1 \u00e9\u{1F600} |');
  const dec = wide.length;
  assert.equal(Buffer.byteLength(wide, 'utf8'), dec + 3, 'fixture precondition: the counted file is 3 UTF-8 bytes longer than its UTF-16 length');
  assert.equal([...wide].length, dec - 1, 'fixture precondition: the counted file is 1 code point shorter than its UTF-16 length');
  const decTree = (budget: number): Tree => fullProfilesTree({ 'docs/decisions.md': wide, ...scProfile(budget) });

  // Boundary: a total equal to its budget prints no overflow line and adds no row.
  const atDir = createFixtureRepo(t, decTree(dec));
  const at = runSync(atDir, { check: false });
  assert.equal(at.ok, true, `REQ-HRN-294: a total equal to its budget passes; ${okOrErrors(at)}`);
  assert.equal(
    warningsOf(at, 'REQ-HRN-294').some((w) => w.includes('session-commander')),
    false,
    'REQ-HRN-294: a total equal to its budget prints no overflow line',
  );
  assert.equal(readOverflows(atDir), undefined, 'REQ-HRN-295: nothing over its limit writes no ## Overflows heading');

  // Boundary: budget plus one character is reported.
  const plusDir = createFixtureRepo(t, decTree(dec - 1));
  const plus = runSync(plusDir, { check: false });
  assert.equal(plus.ok, true, `REQ-HRN-294: a total of budget + 1 exits 0; ${okOrErrors(plus)}`);
  assert.equal(
    warningsOf(plus, 'REQ-HRN-294').filter((w) => w.includes('session-commander')).length,
    1,
    'REQ-HRN-294: a total of budget + 1 is reported in one line',
  );

  // A distinct excess of 37 so each number is checked on its own.
  const budget = dec - 37;
  const dir = createFixtureRepo(t, decTree(budget));
  for (const check of [false, true]) {
    const form = check ? 'agents:sync -- --check' : 'agents:sync';
    const r = runSync(dir, { check });
    assert.equal(r.ok, true, `REQ-HRN-294 ${form}: an over-budget profile within the bound exits 0; ${okOrErrors(r)}`);
    const lines = warningsOf(r, 'REQ-HRN-294').filter((w) => w.includes('session-commander'));
    assert.equal(lines.length, 1, `REQ-HRN-294 ${form}: one overflow line for session-commander; got ${JSON.stringify(lines)}`);
    assert.equal(lines[0].includes('\n'), false, `REQ-HRN-294 ${form}: the overflow report is one line`);
    assertFacts('REQ-HRN-294', form, lines[0], [dec, budget, 37], ['session-commander', /supplements/i]);
  }

  // REQ-HRN-294 holds the overflow as a row of the record (REQ-HRN-295).
  const rows = readOverflows(dir);
  assert.ok(rows !== undefined, 'REQ-HRN-294: an over-budget profile is a row of ## Overflows');
  assert.deepEqual(
    rows.map(({ subject, size, limit, excess }) => ({ subject, size, limit, excess })),
    [{ subject: 'session-commander', size: dec, limit: budget, excess: 37 }],
    'REQ-HRN-295: the row names the profile with its size, limit and excess',
  );

  // Room for a subject over its budget: today's arithmetic, a negative number (plan #528, deferred review findings).
  const doc = readRel(dir, CP);
  const summary = doc.slice(0, doc.indexOf('\n## '));
  const summaryRow = summary.split('\n').find((l) => /^\|\s*`?session-commander`?\s*\|/.test(l));
  assert.ok(summaryRow !== undefined, 'REQ-HRN-294: context-profiles.md summary lists session-commander');
  assert.equal(splitCells(summaryRow)[3], '-37', 'REQ-HRN-294: the summary Room of an over-budget profile is budget minus total (-37)');
  assert.ok(
    doc.includes(`Read-in-full total: ${dec} chars | Budget: ${budget} chars | Room: -37 chars`),
    'REQ-HRN-294: the profile section states its negative Room',
  );

  // Both CLI forms: exit 0 and one printed line with the same facts.
  for (const args of [
    ['--root', dir],
    ['--check', '--root', dir],
  ]) {
    const form = args.includes('--check') ? 'npm run agents:sync -- --check' : 'npm run agents:sync';
    const c = cli(args);
    assert.equal(c.status, 0, `REQ-HRN-294 ${form}: exit 0 for an over-budget profile within the bound; output:\n${c.out}`);
    const hits = c.out.split(/\r?\n/).filter((l) => l.includes('session-commander'));
    assert.equal(hits.length, 1, `REQ-HRN-294 ${form}: one printed line names session-commander; output:\n${c.out}`);
    assertFacts('REQ-HRN-294', form, hits[0], [dec, budget, 37], [/supplements/i]);
  }
});

test('REQ-HRN-294 a resolution of 1,750,000 characters is reported at exit 0, and at 1,750,001 both forms exit 1, write no file and print the resolution, its total, each counted file with its size and both remedies', (t) => {
  const len1 = FIXTURE_RFC_0001.length;
  const a = 1_000_000;
  const b = BOUND - a - len1;
  const bulkB = (n: number): string => 'x'.repeat(n);
  const dir = createFixtureRepo(
    t,
    fullProfilesTree({
      'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}', 'docs/bulk-a.md', 'docs/bulk-b.md'], [], 100000),
      'docs/bulk-a.md': 'x'.repeat(a),
      'docs/bulk-b.md': bulkB(b),
    }),
  );
  const subject = 'rfc-writer (rfcs/0001-architecture.md)';

  // At the bound: both forms exit 0 and report the overflow.
  for (const check of [false, true]) {
    const r = runSync(dir, { check });
    assert.equal(r.ok, true, `REQ-HRN-294: a resolution of exactly 1,750,000 characters exits 0 (check=${check}); ${okOrErrors(r)}`);
    const lines = warningsOf(r, 'REQ-HRN-294').filter((w) => w.includes('rfc-writer') && w.includes('rfcs/0001-architecture.md'));
    assert.equal(lines.length, 1, `REQ-HRN-294: one overflow line for ${subject}; got ${JSON.stringify(lines)}`);
    assertFacts('REQ-HRN-294', 'at the bound', lines[0], [BOUND, 100000, BOUND - 100000], [/supplements/i]);
  }
  const rows = readOverflows(dir);
  assert.ok(rows !== undefined, 'REQ-HRN-295: over-budget resolutions are rows of ## Overflows');
  assert.deepEqual(
    rows.map((r) => r.subject),
    ['rfc-writer (rfcs/0000-rfc-process.md)', subject],
    'REQ-HRN-295: a resolution row names the profile with its resolution in parentheses, rows in byte order of Subject',
  );
  assert.equal(rows[1].size, BOUND, 'REQ-HRN-295: the row Size of the 1,750,000-character resolution');

  // Over the bound by one character (negative control 1).
  fs.writeFileSync(path.join(dir, 'docs', 'bulk-b.md'), bulkB(b + 1), 'utf8');
  const before = snapshot(dir);
  for (const check of [true, false]) {
    const form = check ? 'agents:sync -- --check' : 'agents:sync';
    const r = runSync(dir, { check });
    assert.equal(r.ok, false, `REQ-HRN-294 ${form}: a resolution of 1,750,001 characters fails`);
    assertFacts(
      'REQ-HRN-294',
      `${form} over the bound`,
      r.errors.join('\n'),
      [BOUND + 1, a, b + 1, len1],
      ['rfc-writer', 'rfcs/0001-architecture.md', 'docs/bulk-a.md', 'docs/bulk-b.md', /supplements/i, /by section/i],
    );
    assert.deepEqual(snapshot(dir), before, `REQ-HRN-294 ${form}: a total over the bound writes no file`);
  }
  for (const args of [
    ['--root', dir],
    ['--check', '--root', dir],
  ]) {
    const form = args.includes('--check') ? 'npm run agents:sync -- --check' : 'npm run agents:sync';
    const c = cli(args);
    assert.equal(c.status, 1, `REQ-HRN-294 ${form}: exit 1 over the bound; output:\n${c.out}`);
    assertFacts(
      'REQ-HRN-294',
      `${form} over the bound`,
      c.out,
      [BOUND + 1, a, b + 1, len1],
      ['rfc-writer', 'rfcs/0001-architecture.md', /supplements/i, /by section/i],
    );
    assert.equal(c.out.includes(dir), false, `REQ-HRN-294 ${form}: output names repository paths only`);
  }
  assert.deepEqual(snapshot(dir), before, 'REQ-HRN-294: the CLI over the bound writes no file');

  // Retest (negative control 2): one counted file shortened back to a total of 1,750,000.
  fs.writeFileSync(path.join(dir, 'docs', 'bulk-b.md'), bulkB(b), 'utf8');
  for (const check of [false, true]) {
    const r = runSync(dir, { check });
    assert.equal(r.ok, true, `REQ-HRN-294 retest: 1,750,000 characters exits 0 again (check=${check}); ${okOrErrors(r)}`);
    assert.equal(
      warningsOf(r, 'REQ-HRN-294').filter((w) => w.includes('rfcs/0001-architecture.md') && hasNumber(w, BOUND)).length,
      1,
      'REQ-HRN-294 retest: the overflow is reported again',
    );
  }
});

// REQ-HRN-295 (TC-0005-59)

test('REQ-HRN-295 Since records HEAD at the first write, keeps it after a further commit and while the subject stays over, and the row goes once the subject is within its budget', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const dir = createFixtureRepo(t, fullProfilesTree());
  gitInit(dir);
  commitAll(dir, 'fixture');
  const clean = runSync(dir, { check: false });
  assert.equal(clean.ok, true, `REQ-HRN-295 setup: the fixture syncs; ${okOrErrors(clean)}`);
  assert.equal(readOverflows(dir), undefined, 'REQ-HRN-295: with nothing over its limit there is no ## Overflows heading');
  const head1 = commitAll(dir, 'synced');

  writeTree(dir, scProfile(dec - 5));
  const first = runSync(dir, { check: false });
  assert.equal(first.ok, true, `REQ-HRN-295: an over-budget profile syncs; ${okOrErrors(first)}`);
  assert.deepEqual(
    readOverflows(dir),
    [{ subject: 'session-commander', size: dec, limit: dec - 5, excess: 5, since: head12(head1) }],
    'REQ-HRN-295: the first run writes Subject, Size, Limit and Excess of the run and Since = first 12 lowercase hex of HEAD',
  );

  const head2 = commitAll(dir, 'record the overflow');
  assert.notEqual(head12(head2), head12(head1), 'fixture precondition: the further commit moves HEAD');
  const again = runSync(dir, { check: false });
  assert.equal(again.ok, true, `REQ-HRN-295: rerun after a further commit; ${okOrErrors(again)}`);
  assert.equal(readOverflows(dir)?.[0]?.since, head12(head1), 'REQ-HRN-295: a run after a further commit carries the valid Since forward unchanged');
  const check = runSync(dir, { check: true });
  assert.equal(check.ok, true, `REQ-HRN-295: --check accepts a committed Since other than the current HEAD; ${okOrErrors(check)}`);

  writeTree(dir, scProfile(dec - 9));
  const moved = runSync(dir, { check: false });
  assert.equal(moved.ok, true, `REQ-HRN-295: a changed limit while still over syncs; ${okOrErrors(moved)}`);
  assert.deepEqual(
    readOverflows(dir),
    [{ subject: 'session-commander', size: dec, limit: dec - 9, excess: 9, since: head12(head1) }],
    'REQ-HRN-295: while the subject stays over, the row follows the run and keeps its Since',
  );

  writeTree(dir, scProfile(dec));
  const within = runSync(dir, { check: false });
  assert.equal(within.ok, true, `REQ-HRN-295: back within the budget syncs; ${okOrErrors(within)}`);
  assert.equal(readOverflows(dir), undefined, 'REQ-HRN-295: the row goes once the subject is within its limit, and the heading with the last row');
  assert.equal(runSync(dir, { check: true }).ok, true, 'REQ-HRN-295: --check passes after the row goes');
});

test('REQ-HRN-295 Since is none outside a checkout and when HEAD names no commit, and a none carries forward after a later commit', (t) => {
  const dec = FIXTURE_DECISIONS.length;

  const outside = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  assertOutsideCheckout(outside);
  const o = runSync(outside, { check: false });
  assert.equal(o.ok, true, `REQ-HRN-295: an over-budget profile outside a checkout syncs; ${okOrErrors(o)}`);
  assert.equal(readOverflows(outside)?.[0]?.since, 'none', 'REQ-HRN-295: Since is none outside a checkout');
  assert.equal(runSync(outside, { check: true }).ok, true, 'REQ-HRN-295: --check accepts none');

  const fresh = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  gitInit(fresh);
  const f = runSync(fresh, { check: false });
  assert.equal(f.ok, true, `REQ-HRN-295: an over-budget profile in a repository without commits syncs; ${okOrErrors(f)}`);
  assert.equal(readOverflows(fresh)?.[0]?.since, 'none', 'REQ-HRN-295: Since is none when HEAD names no commit');

  // Literal reading of the row: none is valid, so a later run carries it forward unchanged.
  commitAll(fresh, 'first commit');
  const later = runSync(fresh, { check: false });
  assert.equal(later.ok, true, `REQ-HRN-295: rerun after the first commit; ${okOrErrors(later)}`);
  assert.equal(readOverflows(fresh)?.[0]?.since, 'none', 'REQ-HRN-295: a valid none carries forward unchanged once HEAD names a commit');
});

test('REQ-HRN-295 REQ-HRN-071 a write run that replaces a missing, emptied or malformed Since writes it anew from HEAD and reports one warning naming the subject, the reason and the commit of context-profiles.md, without the value it replaced', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const subject = 'session-commander';
  const dir = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  gitInit(dir);
  const head = commitAll(dir, 'fixture');
  const first = runSync(dir, { check: false });
  assert.equal(first.ok, true, `REQ-HRN-295 setup: an over-budget profile syncs; ${okOrErrors(first)}`);
  assert.equal(readOverflows(dir)?.[0]?.since, head12(head), 'REQ-HRN-295 setup: the first write records Since from HEAD');

  // Control: a run that carries a valid Since forward reports only the overflow line of the subject.
  const carried = runSync(dir, { check: false });
  assert.equal(carried.ok, true, `REQ-HRN-295: rerun with a valid Since; ${okOrErrors(carried)}`);
  assert.equal(
    warningsOf(carried, 'REQ-HRN-071').filter((w) => w.includes(subject)).length,
    1,
    'REQ-HRN-071 control: a run that carries a valid Since forward adds no Since warning',
  );

  const cases: { label: string; reason: RegExp; edit: (parts: string[]) => string[]; replaced?: string }[] = [
    {
      label: 'Since cell removed',
      reason: /missing|empty/i,
      edit: (parts) => [...parts.slice(0, sincePart(parts)), ...parts.slice(sincePart(parts) + 1)],
    },
    { label: 'Since emptied', reason: /missing|empty/i, edit: (parts) => setPart(parts, sincePart(parts), '') },
    // HEAD is also the word for where the new value comes from, so no echo check for this value.
    { label: 'malformed Since HEAD', reason: /malformed|invalid/i, edit: (parts) => setPart(parts, sincePart(parts), 'HEAD') },
    {
      label: 'malformed Since 0123456789AB',
      reason: /malformed|invalid/i,
      edit: (parts) => setPart(parts, sincePart(parts), '0123456789AB'),
      replaced: '0123456789AB',
    },
    {
      label: 'malformed Since 0123456789abc',
      reason: /malformed|invalid/i,
      edit: (parts) => setPart(parts, sincePart(parts), '0123456789abc'),
      replaced: '0123456789abc',
    },
  ];
  for (const c of cases) {
    editOverflowRow(dir, subject, c.edit);
    const anew = runSync(dir, { check: false });
    assert.equal(anew.ok, true, `REQ-HRN-295 ${c.label}: the write run succeeds; ${okOrErrors(anew)}`);
    assert.equal(readOverflows(dir)?.[0]?.since, head12(head), `REQ-HRN-295 ${c.label}: Since is written anew from HEAD`);
    const next = runSync(dir, { check: false });
    assert.equal(next.ok, true, `REQ-HRN-295 ${c.label}: the next write run succeeds; ${okOrErrors(next)}`);
    const nextWarnings = warningsOf(next, 'REQ-HRN-071');
    assert.equal(
      nextWarnings.filter((w) => w.includes(subject)).length,
      1,
      `REQ-HRN-071 ${c.label}: the next run, with a valid Since, adds no Since warning; got ${JSON.stringify(nextWarnings)}`,
    );
    const anewWarnings = warningsOf(anew, 'REQ-HRN-071');
    const added = warningsAdded(anewWarnings, nextWarnings);
    assert.equal(added.length, 1, `REQ-HRN-071 ${c.label}: the rewrite adds exactly one warning; got ${JSON.stringify(anewWarnings)}`);
    assert.equal(added[0].includes('\n'), false, `REQ-HRN-071 ${c.label}: the warning is one line`);
    assertFacts('REQ-HRN-071', c.label, added[0], [], [subject, /since/i, c.reason, /commit/i, CP]);
    if (c.replaced !== undefined) {
      assert.equal(added[0].includes(c.replaced), false, `REQ-HRN-071 ${c.label}: the warning leaves out the value it replaced`);
    }
  }

  // Control: a valid none on disk is carried forward without a warning.
  editOverflowRow(dir, subject, (parts) => setPart(parts, sincePart(parts), 'none'));
  const keep = runSync(dir, { check: false });
  assert.equal(keep.ok, true, `REQ-HRN-295: rerun with Since none; ${okOrErrors(keep)}`);
  assert.equal(readOverflows(dir)?.[0]?.since, 'none', 'REQ-HRN-295: a valid none is carried forward unchanged');
  assert.equal(
    warningsOf(keep, 'REQ-HRN-071').filter((w) => w.includes(subject)).length,
    1,
    'REQ-HRN-071 control: a run that carries a valid none forward adds no Since warning',
  );
});

/** Rewrites the header row of the `## Overflows` table of context-profiles.md. */
function editOverflowHeader(dir: string, edit: (line: string) => string): void {
  const abs = path.join(dir, ...CP.split('/'));
  const text = fs.readFileSync(abs, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const found = overflowTableLines(lines);
  assert.ok(found !== undefined && found.table.length >= 3, 'REQ-HRN-295: ## Overflows with a header and a row present before editing the header');
  const before = lines[found.table[0]];
  lines[found.table[0]] = edit(before);
  assert.notEqual(lines[found.table[0]], before, 'fixture precondition: the header edit changes the header row');
  fs.writeFileSync(abs, lines.join(eol), 'utf8');
}

test('REQ-HRN-071 REQ-HRN-295 a write run that skips an ## Overflows table with a changed header, a row with an empty Subject or a row with a repeated Subject reports one warning per skip naming the subject or row, the reason and, where Since is rewritten from HEAD, the commit of context-profiles.md, without raw cell text, and --check names a changed header', async (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const subject = 'session-commander';
  const dir = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  gitInit(dir);
  commitAll(dir, 'fixture');
  const first = runSync(dir, { check: false });
  assert.equal(first.ok, true, `REQ-HRN-295 setup: an over-budget profile syncs; ${okOrErrors(first)}`);
  assert.equal(readOverflows(dir)?.length, 1, 'REQ-HRN-295 setup: the ## Overflows table holds one row');

  /**
   * Commits, applies `edit`, runs a write run and a control write run over the regenerated table,
   * and returns the one warning the skip adds. `rewritten` asks that Since now names the new HEAD.
   */
  const skipWarning = (label: string, edit: () => void, rewritten: boolean): string => {
    const head = commitAll(dir, `before ${label}`);
    edit();
    const anew = runSync(dir, { check: false });
    assert.equal(anew.ok, true, `REQ-HRN-295 ${label}: the write run succeeds; ${okOrErrors(anew)}`);
    if (rewritten) assert.equal(readOverflows(dir)?.[0]?.since, head12(head), `REQ-HRN-295 ${label}: the skipped row's Since is written anew from HEAD`);
    const next = runSync(dir, { check: false });
    assert.equal(next.ok, true, `REQ-HRN-295 ${label}: the next write run succeeds; ${okOrErrors(next)}`);
    const nextWarnings = warningsOf(next, 'REQ-HRN-071');
    assert.equal(
      nextWarnings.filter((w) => w.includes(subject)).length,
      1,
      `REQ-HRN-071 ${label} control: the next run, over the regenerated table, reports only the overflow line; got ${JSON.stringify(nextWarnings)}`,
    );
    const anewWarnings = warningsOf(anew, 'REQ-HRN-071');
    const added = warningsAdded(anewWarnings, nextWarnings);
    assert.equal(added.length, 1, `REQ-HRN-071 ${label}: the skip adds exactly one warning; got ${JSON.stringify(anewWarnings)}`);
    assert.equal(added[0].includes('\n'), false, `REQ-HRN-071 ${label}: the warning is one line`);
    return added[0];
  };
  const namesSubjectOrRow = (label: string, w: string): void => {
    assert.ok(w.includes(subject) || /\brow\s*#?\s*\d+/i.test(w), `REQ-HRN-071 ${label}: the warning names the subject or the row number; got ${w}`);
  };
  /** Cross-negative: the warning names only its own reason, not another case's reason keyword. */
  const lacksOtherReasons = (label: string, w: string, others: readonly RegExp[]): void => {
    for (const re of others) assert.doesNotMatch(w, re, `REQ-HRN-071 ${label}: the warning names only its own reason, not ${re}; got ${w}`);
  };

  // Each case is a subtest, so each reports its own result; every write run regenerates the table,
  // so a failing case leaves the next one a clean start.

  // (1) A changed header: the whole table is skipped and the row's Since is rewritten from HEAD.
  await t.test('changed header', () => {
    const header = skipWarning('changed header', () => editOverflowHeader(dir, (line) => line.replace('Since', 'Started at')), true);
    namesSubjectOrRow('changed header', header);
    assertFacts('REQ-HRN-071', 'changed header', header, [], [/header/i, /since/i, /HEAD/, /commit/i, CP]);
    assert.equal(header.includes('Started at'), false, 'REQ-HRN-071 changed header: the warning leaves out the raw header text');
    lacksOtherReasons('changed header', header, [/empty/i, /duplicate|repeat/i]);
  });

  // (2) An empty Subject: the row is skipped and the subject's Since is rewritten from HEAD.
  await t.test('empty Subject', () => {
    const empty = skipWarning('empty Subject', () => editOverflowRow(dir, subject, (parts) => setPart(parts, 1, '')), true);
    namesSubjectOrRow('empty Subject', empty);
    assertFacts('REQ-HRN-071', 'empty Subject', empty, [], [/empty|missing/i, /since/i, /HEAD/, /commit/i, CP]);
    lacksOtherReasons('empty Subject', empty, [/header/i, /duplicate|repeat/i]);
  });

  // (3) A repeated Subject: the second row is skipped and the kept row keeps its Since.
  await t.test('repeated Subject', () => {
    let keptSince: string | undefined;
    const repeated = skipWarning(
      'repeated Subject',
      () => {
        keptSince = readOverflows(dir)?.[0]?.since;
        plantOverflowRow(dir, subject, subject);
      },
      false,
    );
    assert.ok(keptSince !== undefined && keptSince !== '', 'fixture precondition: the row had a Since before the repeated row was planted');
    assert.equal(readOverflows(dir)?.[0]?.since, keptSince, 'REQ-HRN-295 repeated Subject: the kept row keeps the Since it had before the edit');
    assertFacts('REQ-HRN-071', 'repeated Subject', repeated, [], [subject, /duplicate|repeat/i, /commit/i, CP]);
    lacksOtherReasons('repeated Subject', repeated, [/header/i, /empty/i]);
  });

  // (4) --check names a changed header instead of reporting only a missing row.
  await t.test('--check changed header', () => {
    editOverflowHeader(dir, (line) => line.replace('Since', 'Started at'));
    const cpPath = path.join(dir, ...CP.split('/'));
    const onDisk = fs.readFileSync(cpPath, 'utf8');
    const check = runSync(dir, { check: true });
    assert.equal(check.ok, false, 'REQ-HRN-295 --check with a changed header exits 1');
    assert.equal(fs.readFileSync(cpPath, 'utf8'), onDisk, 'REQ-HRN-295 --check with a changed header writes nothing');
    assertFacts('REQ-HRN-071', '--check changed header', check.errors.join('\n'), [], [/header/i, CP, /agents:sync|rerun|commit/i]);
  });
});

test('REQ-HRN-295 --check accepts none or any 12 lowercase hex Since, also inside a checkout whose history lacks that commit and on a detached HEAD, and fails a missing row, a stale row and a missing, empty or malformed Since, naming the subject and directing a rerun and a commit', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const dir = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  const synced = runSync(dir, { check: false });
  assert.equal(synced.ok, true, `REQ-HRN-295 setup: an over-budget profile syncs; ${okOrErrors(synced)}`);
  const cpPath = path.join(dir, ...CP.split('/'));

  for (const valid of ['none', '0123456789ab', 'ffffffffffff']) {
    editOverflowRow(dir, 'session-commander', (parts) => setPart(parts, sincePart(parts), valid));
    const r = runSync(dir, { check: true });
    assert.equal(r.ok, true, `REQ-HRN-295: --check accepts Since ${valid}; ${okOrErrors(r)}`);
  }

  // Inside a committed checkout, attached and then on a detached HEAD, --check accepts a Since that
  // names no commit in history, as in a shallow clone (the check never looks the value up).
  const repo = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  gitInit(repo);
  commitAll(repo, 'fixture');
  const inRepo = runSync(repo, { check: false });
  assert.equal(inRepo.ok, true, `REQ-HRN-295 setup: an over-budget profile syncs in a checkout; ${okOrErrors(inRepo)}`);
  commitAll(repo, 'record the overflow');
  assert.notEqual(
    git(repo, ['rev-parse', '--verify', '--quiet', '0123456789ab^{commit}']).status,
    0,
    'fixture precondition: 0123456789ab names no commit in the throwaway history',
  );
  for (const detached of [false, true]) {
    if (detached) {
      gitOk(repo, ['checkout', '-q', '--detach']);
      assert.notEqual(git(repo, ['symbolic-ref', '-q', 'HEAD']).status, 0, 'fixture precondition: HEAD is detached');
    }
    const where = detached ? 'on a detached HEAD' : 'inside a checkout';
    for (const valid of ['0123456789ab', 'none']) {
      editOverflowRow(repo, 'session-commander', (parts) => setPart(parts, sincePart(parts), valid));
      commitAll(repo, `record Since ${valid}`);
      const r = runSync(repo, { check: true });
      assert.equal(r.ok, true, `REQ-HRN-295: --check accepts the committed Since ${valid} ${where}; ${okOrErrors(r)}`);
    }
  }

  const assertCheckFails = (label: string, subject = 'session-commander'): void => {
    const onDisk = fs.readFileSync(cpPath, 'utf8');
    const r = runSync(dir, { check: true });
    assert.equal(r.ok, false, `REQ-HRN-295 ${label}: --check exits 1`);
    assertFacts('REQ-HRN-295', label, r.errors.join('\n'), [], [subject, 'npm run agents:sync', /commit/i]);
    assert.equal(fs.readFileSync(cpPath, 'utf8'), onDisk, `REQ-HRN-295 ${label}: --check writes nothing`);
    const rerun = runSync(dir, { check: false });
    assert.equal(rerun.ok, true, `REQ-HRN-295 ${label}: the rerun of npm run agents:sync succeeds; ${okOrErrors(rerun)}`);
    const after = runSync(dir, { check: true });
    assert.equal(after.ok, true, `REQ-HRN-295 ${label}: --check passes after the rerun; ${okOrErrors(after)}`);
  };

  // (1) missing row
  editOverflowRow(dir, 'session-commander', () => undefined);
  assertCheckFails('control 1, missing row');
  // (2) stale row: a Size that differs from the regenerated one
  editOverflowRow(dir, 'session-commander', (parts) => setPart(parts, 2, String(dec + 1)));
  assertCheckFails('control 2, stale Size');
  // (2) stale row: a row kept for a subject within its budget (researcher), planted in an otherwise
  // current file so that row is the only difference from the regenerated table.
  plantOverflowRow(dir, 'session-commander', 'researcher');
  assertCheckFails('control 2, row kept for a subject within its budget', 'researcher');
  // (3) missing Since: the cell removed, or emptied
  editOverflowRow(dir, 'session-commander', (parts) => [...parts.slice(0, sincePart(parts)), ...parts.slice(sincePart(parts) + 1)]);
  assertCheckFails('control 3, Since cell removed');
  editOverflowRow(dir, 'session-commander', (parts) => setPart(parts, sincePart(parts), ''));
  assertCheckFails('control 3, Since emptied');
  // (4) malformed Since
  for (const bad of ['HEAD', '0123456789a', '0123456789abc', '0123456789AB']) {
    editOverflowRow(dir, 'session-commander', (parts) => setPart(parts, sincePart(parts), bad));
    assertCheckFails(`control 4, malformed Since ${bad}`);
  }
});

test('REQ-HRN-295 the Since lookup ignores an inherited GIT_DIR and reads the generated tree own checkout', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const other = createFixtureRepo(t, { 'README.md': '# other repository\n' });
  gitInit(other);
  const otherHead = commitAll(other, 'other');
  const env = { ...process.env, GIT_DIR: path.join(other, '.git') };

  const own = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  gitInit(own);
  const ownHead = commitAll(own, 'own');
  assert.notEqual(head12(ownHead), head12(otherHead), 'fixture precondition: the two repositories have different HEADs');
  const c = cli(['--root', own], env);
  assert.equal(c.status, 0, `REQ-HRN-295: npm run agents:sync with an inherited GIT_DIR exits 0; output:\n${c.out}`);
  assert.equal(readOverflows(own)?.[0]?.since, head12(ownHead), 'REQ-HRN-295: Since comes from the tree own checkout, not the inherited GIT_DIR');

  const outside = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 5)));
  assertOutsideCheckout(outside);
  const o = cli(['--root', outside], env);
  assert.equal(o.status, 0, `REQ-HRN-295: npm run agents:sync outside a checkout with an inherited GIT_DIR exits 0; output:\n${o.out}`);
  assert.equal(readOverflows(outside)?.[0]?.since, 'none', 'REQ-HRN-295: outside a checkout Since is none even with an inherited GIT_DIR');
});

test('REQ-HRN-295 lists a file, a profile and its resolutions over their limits as rows in byte order of Subject', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const label = researchLabelFor(t, RESEARCH_CAP + 1);
  const dir = createFixtureRepo(
    t,
    fullProfilesTree({
      ...scProfile(dec - 5),
      'agents/profiles/rfc-writer.md': makeProfile('rfc-writer', ['{rfc}'], [], 50),
      'docs/research/README.md': researchReadme(label),
    }),
  );
  const r = runSync(dir, { check: false });
  assert.equal(r.ok, true, `REQ-HRN-295: several subjects over their limits sync; ${okOrErrors(r)}`);
  assert.deepEqual(
    readOverflows(dir)?.map((row) => row.subject),
    ['docs/engineering/research-summary.md', 'rfc-writer (rfcs/0000-rfc-process.md)', 'rfc-writer (rfcs/0001-architecture.md)', 'session-commander'],
    'REQ-HRN-295: one row per subject over its limit, in byte order of Subject',
  );
  assert.equal(runSync(dir, { check: true }).ok, true, 'REQ-HRN-295: --check passes on the regenerated record');
});

// REQ-HRN-296 (TC-0005-60)

test('REQ-HRN-296 a research summary of 8,000 characters is silent, and one of 8,001 leaves both forms at exit 0 with one line, the remedy and a row that goes once the index is shortened', (t) => {
  const at = researchLabelFor(t, RESEARCH_CAP);
  const dir = createFixtureRepo(t, fullProfilesTree({ 'docs/research/README.md': researchReadme(at) }));
  const r8000 = runSync(dir, { check: false });
  assert.equal(r8000.ok, true, `REQ-HRN-296: an 8,000-character summary passes; ${okOrErrors(r8000)}`);
  assert.equal(readRel(dir, RS).length, RESEARCH_CAP, 'fixture precondition: the generated summary is 8,000 characters');
  assert.equal(
    warningsOf(r8000, 'REQ-HRN-296').some((w) => w.includes(RS)),
    false,
    'REQ-HRN-296: an 8,000-character summary prints no overflow line',
  );
  assert.equal(readOverflows(dir), undefined, 'REQ-HRN-296: an 8,000-character summary adds no row');

  writeTree(dir, { 'docs/research/README.md': researchReadme(`${at}l`) });
  for (const check of [false, true]) {
    const form = check ? 'agents:sync -- --check' : 'agents:sync';
    const r = runSync(dir, { check });
    assert.equal(r.ok, true, `REQ-HRN-296 ${form}: an 8,001-character summary exits 0; ${okOrErrors(r)}`);
    const lines = warningsOf(r, 'REQ-HRN-296').filter((w) => w.includes(RS));
    assert.equal(lines.length, 1, `REQ-HRN-296 ${form}: one overflow line names ${RS}; got ${JSON.stringify(lines)}`);
    assert.equal(lines[0].includes('\n'), false, `REQ-HRN-296 ${form}: the overflow report is one line`);
    assertFacts('REQ-HRN-296', form, lines[0], [8001, 8000, 1], ['docs/research/README.md', 'docs/research/README-history.md', /shorten|move/i]);
  }
  assert.equal(readRel(dir, RS).length, RESEARCH_CAP + 1, 'REQ-HRN-296: the 8,001-character summary is written');
  assert.deepEqual(
    readOverflows(dir),
    [{ subject: RS, size: 8001, limit: 8000, excess: 1, since: 'none' }],
    'REQ-HRN-296: the overflow is a row with Subject docs/engineering/research-summary.md (forward slashes), Limit 8000 and Excess 1',
  );
  for (const args of [
    ['--root', dir],
    ['--check', '--root', dir],
  ]) {
    const c = cli(args);
    assert.equal(c.status, 0, `REQ-HRN-296 ${args.join(' ')}: exit 0 for an 8,001-character summary; output:\n${c.out}`);
    assert.equal(c.out.split(/\r?\n/).filter((l) => l.includes(RS)).length, 1, `REQ-HRN-296: one printed line names ${RS}; output:\n${c.out}`);
  }

  writeTree(dir, { 'docs/research/README.md': researchReadme(at) });
  const shortened = runSync(dir, { check: false });
  assert.equal(shortened.ok, true, `REQ-HRN-296: the shortened index syncs; ${okOrErrors(shortened)}`);
  assert.equal(readOverflows(dir), undefined, 'REQ-HRN-296: with the index shortened again, the next run removes the row');
});

// REQ-GOV-079 (RFC-0040), agent-sync clauses added by D2f16-048

test('REQ-GOV-079 a profile over its budget and within the context-window bound passes agents:sync --check, and a read-full set over the bound fails it naming the profile file and its owner', (t) => {
  const dec = FIXTURE_DECISIONS.length;
  const dir = createFixtureRepo(t, fullProfilesTree(scProfile(dec - 1)));
  const w = cli(['--root', dir]);
  assert.equal(w.status, 0, `REQ-GOV-079: npm run agents:sync exits 0 for a profile over its budget within the bound; output:\n${w.out}`);
  const c = cli(['--check', '--root', dir]);
  assert.equal(c.status, 0, `REQ-GOV-079: npm run agents:sync -- --check exits 0 for a profile over its budget within the bound; output:\n${c.out}`);

  const overDir = createFixtureRepo(
    t,
    fullProfilesTree({
      'docs/bulk-a.md': 'x'.repeat(BOUND + 1),
      'agents/profiles/session-commander.md': makeProfile('session-commander', ['docs/bulk-a.md'], [], 100000),
    }),
  );
  const o = cli(['--check', '--root', overDir]);
  assert.equal(o.status, 1, `REQ-GOV-079: npm run agents:sync -- --check exits 1 for a read-full set over the bound; output:\n${o.out}`);
  assertFacts(
    'REQ-GOV-079',
    'read-full over the bound',
    o.out,
    [BOUND + 1],
    ['agents/profiles/session-commander.md', 'docs/bulk-a.md', /owner/i, 'npm run agents:sync'],
  );
  assert.equal(o.out.includes(overDir), false, 'REQ-GOV-079: the failure names repository paths only');
});
