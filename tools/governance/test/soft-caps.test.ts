// RFC-0040 REQ-GOV-077 and REQ-GOV-078 (test plan rows of docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md):
// soft caps on docs/engineering/rfc-summary.md and the `overflows` record in
// docs/engineering/governance-index.json (D2f16-048). Fixture repositories live under os.tmpdir()
// and are removed after each test; git runs only in throwaway repositories created here, and an
// inherited GIT_DIR is passed only to a child process.
//
// Expected interface for tools/governance/src/governance-sync.ts (pinned by these tests):
// - A row over 1,000 or a file over 40,000 UTF-16 code units is a `warnings[]` entry, code
//   `rfc-summary-row-cap` or `rfc-summary-total-cap`, file `docs/engineering/rfc-summary.md`,
//   never a diagnostic: write, --check and --json exit 0 when nothing else fails, and the file is
//   written. The text form prints each warning on one line.
// - governance-index.json carries `overflows`: an array of `{ excess, limit, since, size, subject }`
//   (keys byte-order sorted), `[]` when nothing is over, in byte order of `subject`; `subject` is
//   `docs/engineering/rfc-summary.md` for the file and `docs/engineering/rfc-summary.md#RFC-<NNNN>`
//   for a row.
// - `since` is the first 12 lowercase hex characters of HEAD at the first write, `none` when HEAD
//   names no commit, when the root is not the top level of a checkout, or when git cannot run;
//   the lookup ignores inherited GIT_* variables. A valid `since` on disk (including `none`) is
//   carried forward; a malformed one is written anew. --check accepts any valid `since` without
//   looking it up in history (shallow clones, detached HEAD) and fails a missing, stale or
//   malformed entry naming its subject and `npm run governance:sync`.
// - A write run that replaces a missing, empty or malformed `since` adds exactly one `warnings[]`
//   entry with code `overflow-since-rewritten`, whose file and message name the subject, the
//   reason, `since` and the commit of docs/engineering/governance-index.json, without the value it
//   replaced (REQ-HRN-071). The first write of an entry and a run that carries a valid `since`
//   (including `none`) add no such entry.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { type GovernanceSyncJsonEnvelope, runGovernanceSync } from '../src/governance-sync.ts';
import { assertInvalidPropSeedsFailClosed, createSeededProp, runWithSeededReplay } from './prop-seed.ts';

const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'governance-sync.ts');
const SUMMARY = 'docs/engineering/rfc-summary.md';
const INDEX = 'docs/engineering/governance-index.json';
const OUTPUTS = ['docs/engineering/active-decisions.md', INDEX, 'docs/engineering/rfc-index.json', SUMMARY] as const;
const ROW_CAP = 1_000;
const FILE_CAP = 40_000;
const SINCE_REWRITTEN = 'overflow-since-rewritten';

type Overflow = { excess: number; limit: number; since: string; size: number; subject: string };
type RfcSpec = { rfc: string; slug: string; title: string; description: string; area: string; reqCount: number };

const GITATTRIBUTES = `${[...OUTPUTS, 'docs/traceability.md'].map((f) => `${f} linguist-generated=true`).join('\n')}\n`;
const PRINCIPLES =
  '# viewsesh design principles\n\nStandalone constitution.\n\n## Agents and documentation\n\n- **P17 Maintain one source.** Link concise Markdown and structured data.\n';
const DECISIONS = [
  '# viewsesh decision log',
  '',
  '| ID | Decision | Date | By | Source | rationale | superseded_by |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| D1000-001 | Accept the synthetic fixture RFCs | 2026-12-20 | commander | commander prompt: "accept" | Fixture decision with a plain rationale. | |',
  '| D1000-002 | Emit structured fixture records (#101) | 2026-12-21 | commander | commander prompt: "records" | Structured records keep the fixture deterministic. | |',
  '',
].join('\n');

const rowSubject = (rfc: string): string => `${SUMMARY}#RFC-${rfc}`;
const head12 = (hash: string): string => hash.slice(0, 12);
const rfcNum = (i: number): string => String(i).padStart(4, '0');
const areaFor = (i: number): string => `B${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + Math.floor(i / 26))}`;

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function withEphemeralTempDir<T>(prefix: string, fn: (dir: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

function writeRel(base: string, rel: string, content: string): void {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function readRel(base: string, rel: string): string {
  return fs.readFileSync(path.join(base, ...rel.split('/')), 'utf8');
}

function reqCell(area: string, count: number): string {
  if (count === 0) return '—';
  const nums = Array.from({ length: count }, (_, i) => String(2 * i + 1).padStart(3, '0'));
  return `${area}-${nums[0]}${nums
    .slice(1)
    .map((n) => `, ${n}`)
    .join('')}`;
}

/** The compiled rfc-summary.md row of `spec` (the 5-column row format of REQ-GOV-077). */
function rowOf(spec: RfcSpec): string {
  return `| [${spec.rfc}](../../rfcs/${spec.rfc}-${spec.slug}.md) | Proposed | v1.0 | ${reqCell(spec.area, spec.reqCount)} | **${spec.title}** — ${spec.description} |`;
}

/** An RFC whose rfc-summary.md row is exactly `target` UTF-16 code units long. */
function rfcWithRow(rfc: string, target: number, area: string): RfcSpec {
  const slug = `r${rfc}`;
  for (let reqCount = 0; reqCount < 400; reqCount += 1) {
    const base = rowOf({ rfc, slug, title: '', description: '', area, reqCount }).length;
    const avail = target - base;
    assert.ok(avail >= 11, `fixture builder: row target ${target} is too short for RFC-${rfc}`);
    if (avail > 160 + 250) continue;
    const descLen = Math.min(250, avail - 1);
    return { rfc, slug, title: 'T'.repeat(avail - descLen), description: 'D'.repeat(descLen), area, reqCount };
  }
  throw new Error(`fixture builder: no layout gives a ${target}-character row`);
}

function renderRfc(spec: RfcSpec): string {
  const reqs = Array.from(
    { length: spec.reqCount },
    (_, i) => `| REQ-${spec.area}-${String(2 * i + 1).padStart(3, '0')} | The fixture shall hold (\`D1000-002\`). [example] | v0.0 |`,
  );
  return [
    '---',
    `rfc: "${spec.rfc}"`,
    'status: Proposed',
    'created: "2026-12-20"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    `description: "${spec.description}"`,
    'authors:',
    '  - "mission M1000-001 synthetic author"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    `# RFC-${spec.rfc}: ${spec.title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-20, mission M1000-001) synthetic specification revision.',
    '',
    '## Summary',
    '',
    'Synthetic RFC summary for soft cap verification.',
    ...(reqs.length > 0 ? ['', '## Requirements', '', '| ID | Requirement (EARS) | Target |', '| --- | --- | --- |', ...reqs] : []),
    '',
  ].join('\n');
}

function writeRfcs(root: string, specs: readonly RfcSpec[]): void {
  const rfcDir = path.join(root, 'rfcs');
  if (fs.existsSync(rfcDir)) {
    for (const name of fs.readdirSync(rfcDir)) if (/^\d{4}-.*\.md$/.test(name)) fs.rmSync(path.join(rfcDir, name));
  }
  for (const spec of specs) writeRel(root, `rfcs/${spec.rfc}-${spec.slug}.md`, renderRfc(spec));
  const rows = [...specs]
    .sort((a, b) => Number(a.rfc) - Number(b.rfc))
    .map((s) => `| [${s.rfc}](${s.rfc}-${s.slug}.md) | ${s.title.replaceAll('|', '\\|')} | Proposed |`);
  writeRel(root, 'rfcs/README.md', `${['# RFCs', '', '| RFC | Title | Status |', '| --- | --- | --- |', ...rows].join('\n')}\n`);
}

function seedRepoAt(root: string, specs: readonly RfcSpec[], decisions = DECISIONS): void {
  writeRel(root, 'package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
  writeRel(root, '.gitattributes', GITATTRIBUTES);
  writeRel(root, 'docs/design-principles.md', PRINCIPLES);
  writeRel(root, 'docs/decisions.md', decisions);
  writeRel(root, 'docs/features.json', `${JSON.stringify({ version: 1, features: [] }, null, 2)}\n`);
  writeRfcs(root, specs);
}

function seedRepo(t: TestContext, prefix: string, specs: readonly RfcSpec[], decisions = DECISIONS): string {
  const root = tempDir(t, prefix);
  seedRepoAt(root, specs, decisions);
  return root;
}

/** RFCs whose rows, after the `lead` RFCs, make rfc-summary.md exactly `total` UTF-16 code units long. */
function rfcsForTotal(headerLen: number, total: number, lead: readonly RfcSpec[] = []): RfcSpec[] {
  const used = headerLen + lead.reduce((sum, s) => sum + rowOf(s).length + 1, 0);
  const rest = total - used;
  const n = Math.ceil(rest / 431);
  const per = Math.floor(rest / n) - 1;
  const extra = rest - n * (per + 1);
  const fillers = Array.from({ length: n }, (_, i) => rfcWithRow(rfcNum(lead.length + i + 1), per + (i < extra ? 1 : 0), areaFor(lead.length + i)));
  return [...lead, ...fillers];
}

/** The length of the rfc-summary.md header (everything before the first row), measured on a one-RFC compile. */
function headerLength(t: TestContext): number {
  const spec = rfcWithRow('0001', 500, areaFor(0));
  const root = seedRepo(t, 'viewsesh-soft-caps-header-', [spec]);
  const res = runGovernanceSync({ root, check: false });
  assert.ok(res.compiled !== null, `fixture calibration: governance:sync compiles; stderr=${res.stderr}`);
  const md = res.compiled.rfcSummaryMd;
  assert.ok(md.endsWith(`${rowOf(spec)}\n`), `fixture calibration: the compiled row matches the REQ-GOV-077 row format; got:\n${md}`);
  return md.length - rowOf(spec).length - 1;
}

function overflowsOnDisk(root: string): unknown {
  return (JSON.parse(readRel(root, INDEX)) as { overflows?: unknown }).overflows;
}

function entry(subject: string, size: number, limit: number, since: string): Overflow {
  return { excess: size - limit, limit, since, size, subject };
}

function editIndex(root: string, edit: (index: { overflows: Record<string, unknown>[] } & Record<string, unknown>) => void): void {
  const index = JSON.parse(readRel(root, INDEX)) as { overflows: Record<string, unknown>[] } & Record<string, unknown>;
  assert.ok(Array.isArray(index.overflows), `REQ-GOV-078: ${INDEX} carries an overflows array before the edit`);
  edit(index);
  writeRel(root, INDEX, `${JSON.stringify(index, null, 2)}\n`);
}

function outputsSnapshot(root: string): string[] {
  return OUTPUTS.map((f) => (fs.existsSync(path.join(root, ...f.split('/'))) ? readRel(root, f) : '<missing>'));
}

function cli(root: string, args: string[], env: NodeJS.ProcessEnv = process.env): { status: number; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, [CLI_PATH, '--root', root, ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 24, env });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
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

function commitAll(dir: string, message: string): string {
  gitOk(dir, ['add', '-A']);
  gitOk(dir, ['commit', '-q', '--no-verify', '--allow-empty', '-m', message]);
  return gitOk(dir, ['rev-parse', 'HEAD']);
}

function assertOutsideCheckout(dir: string): void {
  assert.notEqual(
    git(dir, ['rev-parse', '--is-inside-work-tree']).stdout,
    'true',
    `fixture precondition: ${path.basename(dir)} must lie outside any git checkout`,
  );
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

function capWarnings(res: { envelope: GovernanceSyncJsonEnvelope }, code: 'rfc-summary-row-cap' | 'rfc-summary-total-cap' | typeof SINCE_REWRITTEN) {
  return res.envelope.warnings.filter((w) => w.code === code);
}

function assertKeysByteSorted(value: unknown, trail = '$'): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => {
      assertKeysByteSorted(v, `${trail}[${i}]`);
    });
    return;
  }
  if (typeof value === 'object' && value !== null) {
    const keys = Object.keys(value);
    assert.deepEqual(
      keys,
      [...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      `REQ-GOV-078: keys at ${trail} are byte-order sorted`,
    );
    for (const k of keys) assertKeysByteSorted((value as Record<string, unknown>)[k], `${trail}.${k}`);
  }
}

/**
 * Runs write, --check and --json for a fixture with an over-cap subject and checks the one-line
 * report of REQ-GOV-077: exit 0 in every form, one warning with the code, and the facts.
 */
function assertSoftCap(root: string, code: 'rfc-summary-row-cap' | 'rfc-summary-total-cap', size: number, cap: number, names: string): void {
  for (const check of [false, true]) {
    const form = check ? 'governance:sync -- --check' : 'governance:sync';
    const res = runGovernanceSync({ root, check });
    assert.equal(res.exitCode, 0, `REQ-GOV-077 ${form}: a ${size}-unit subject over its ${cap} cap exits 0; stderr=${res.stderr}`);
    const warns = capWarnings(res, code);
    assert.equal(warns.length, 1, `REQ-GOV-077 ${form}: one ${code} warning; got ${JSON.stringify(res.envelope.warnings)}`);
    assertFacts('REQ-GOV-077', form, `${warns[0].file} ${warns[0].message}`, [size, cap, size - cap], [SUMMARY, names, /tighten/i, /author/i]);
    const lines = res.stdout.split('\n').filter((l) => hasNumber(l, size) && l.includes(names));
    assert.equal(lines.length, 1, `REQ-GOV-077 ${form}: the text form prints one line for the overflow; stdout=${res.stdout}`);
    const json = runGovernanceSync({ root, check, json: true });
    assert.equal(json.exitCode, 0, `REQ-GOV-077 ${form} --json: exit 0`);
    const envelope = JSON.parse(json.stdout) as GovernanceSyncJsonEnvelope;
    assert.equal(envelope.warnings.filter((w) => w.code === code).length, 1, `REQ-GOV-077 ${form} --json: one ${code} entry in warnings[]`);
  }
}

// REQ-GOV-077

test('REQ-GOV-077 REQ-GOV-078 a 1,000-unit row and a 40,000-unit file report nothing and leave overflows empty', (t) => {
  const rowRoot = seedRepo(t, 'viewsesh-soft-caps-row1000-', [rfcWithRow('0001', ROW_CAP, areaFor(0))]);
  const rowRes = runGovernanceSync({ root: rowRoot, check: false });
  assert.equal(rowRes.exitCode, 0, `REQ-GOV-077: a 1,000-unit row passes; stderr=${rowRes.stderr}`);
  assert.equal(
    rowRes.compiled?.rfcSummaryMd.split('\n').find((l) => l.startsWith('| [0001]'))?.length,
    ROW_CAP,
    'fixture precondition: the row is 1,000 units',
  );
  assert.equal(capWarnings(rowRes, 'rfc-summary-row-cap').length, 0, 'REQ-GOV-077: a 1,000-unit row reports nothing');

  const header = headerLength(t);
  const fileRoot = seedRepo(t, 'viewsesh-soft-caps-file40000-', rfcsForTotal(header, FILE_CAP));
  const fileRes = runGovernanceSync({ root: fileRoot, check: false });
  assert.equal(fileRes.compiled?.rfcSummaryMd.length, FILE_CAP, 'fixture precondition: rfc-summary.md is 40,000 units');
  assert.equal(fileRes.exitCode, 0, `REQ-GOV-077: a 40,000-unit file passes; stderr=${fileRes.stderr}`);
  assert.equal(capWarnings(fileRes, 'rfc-summary-total-cap').length, 0, 'REQ-GOV-077: a 40,000-unit file reports nothing');

  assert.deepEqual(overflowsOnDisk(rowRoot), [], 'REQ-GOV-078: overflows is [] when nothing is over its cap');
  assert.deepEqual(overflowsOnDisk(fileRoot), [], 'REQ-GOV-078: overflows is [] for a file at its cap');
});

test('REQ-GOV-077 a row over 1,000 units leaves write, --check and --json at exit 0 with one line naming the row, size, cap, excess and the tighten remedy, and is an overflows entry', (t) => {
  // Boundary: 1,001 units.
  const edge = seedRepo(t, 'viewsesh-soft-caps-row1001-', [rfcWithRow('0001', ROW_CAP + 1, areaFor(0))]);
  const edgeRes = runGovernanceSync({ root: edge, check: false });
  assert.equal(
    edgeRes.compiled?.rfcSummaryMd.split('\n').find((l) => l.startsWith('| [0001]'))?.length,
    ROW_CAP + 1,
    'fixture precondition: the row is 1,001 units',
  );
  assert.equal(edgeRes.exitCode, 0, `REQ-GOV-077: a 1,001-unit row exits 0; stderr=${edgeRes.stderr}`);
  assert.equal(capWarnings(edgeRes, 'rfc-summary-row-cap').length, 1, 'REQ-GOV-077: a 1,001-unit row is reported');
  assert.ok(fs.existsSync(path.join(edge, ...SUMMARY.split('/'))), 'REQ-GOV-077: rfc-summary.md is written with a row over its cap');
  assert.deepEqual(
    overflowsOnDisk(edge),
    [entry(rowSubject('0001'), 1001, ROW_CAP, 'none')],
    'REQ-GOV-077 REQ-GOV-078: the 1,001-unit row is an overflows entry',
  );

  // A distinct excess of 37 so each number is checked on its own.
  const root = seedRepo(t, 'viewsesh-soft-caps-row1037-', [rfcWithRow('0001', 1037, areaFor(0))]);
  assertSoftCap(root, 'rfc-summary-row-cap', 1037, ROW_CAP, 'RFC-0001');
  assert.deepEqual(overflowsOnDisk(root), [entry(rowSubject('0001'), 1037, ROW_CAP, 'none')], 'REQ-GOV-078: the row entry with subject <file>#RFC-0001');
  for (const args of [[], ['--check']]) {
    const c = cli(root, args);
    assert.equal(c.status, 0, `REQ-GOV-077 npm run governance:sync ${args.join(' ')}: exit 0 with a row over its cap; stderr=${c.stderr}`);
  }
});

test('REQ-GOV-077 a file over 40,000 units leaves write, --check and --json at exit 0 with one line naming the file, size, cap, excess and the tighten remedy, and is an overflows entry', (t) => {
  const header = headerLength(t);
  const edge = seedRepo(t, 'viewsesh-soft-caps-file40001-', rfcsForTotal(header, FILE_CAP + 1));
  const edgeRes = runGovernanceSync({ root: edge, check: false });
  assert.equal(edgeRes.compiled?.rfcSummaryMd.length, FILE_CAP + 1, 'fixture precondition: rfc-summary.md is 40,001 units');
  assert.equal(edgeRes.exitCode, 0, `REQ-GOV-077: a 40,001-unit file exits 0; stderr=${edgeRes.stderr}`);
  assert.equal(capWarnings(edgeRes, 'rfc-summary-total-cap').length, 1, 'REQ-GOV-077: a 40,001-unit file is reported');
  assert.deepEqual(
    overflowsOnDisk(edge),
    [entry(SUMMARY, FILE_CAP + 1, FILE_CAP, 'none')],
    'REQ-GOV-077 REQ-GOV-078: the 40,001-unit file is an overflows entry',
  );

  const root = seedRepo(t, 'viewsesh-soft-caps-file40123-', rfcsForTotal(header, 40_123));
  assertSoftCap(root, 'rfc-summary-total-cap', 40_123, FILE_CAP, SUMMARY);
  assert.deepEqual(
    overflowsOnDisk(root),
    [entry(SUMMARY, 40_123, FILE_CAP, 'none')],
    'REQ-GOV-078: the file entry with subject docs/engineering/rfc-summary.md',
  );
});

test('REQ-GOV-077 REQ-GOV-078 a file and a row over their caps at once give two lines and two overflows entries in byte order of subject', (t) => {
  const header = headerLength(t);
  const lead = [rfcWithRow('0001', 1037, areaFor(0))];
  const root = seedRepo(t, 'viewsesh-soft-caps-both-', rfcsForTotal(header, 40_123, lead));
  const res = runGovernanceSync({ root, check: false });
  assert.equal(res.compiled?.rfcSummaryMd.length, 40_123, 'fixture precondition: rfc-summary.md is 40,123 units');
  assert.equal(res.exitCode, 0, `REQ-GOV-077: a file and a row over their caps exit 0; stderr=${res.stderr}`);
  assert.equal(capWarnings(res, 'rfc-summary-row-cap').length, 1, 'REQ-GOV-077: one row warning');
  assert.equal(capWarnings(res, 'rfc-summary-total-cap').length, 1, 'REQ-GOV-077: one file warning');
  assert.deepEqual(
    overflowsOnDisk(root),
    [entry(SUMMARY, 40_123, FILE_CAP, 'none'), entry(rowSubject('0001'), 1037, ROW_CAP, 'none')],
    'REQ-GOV-078: one entry per over-cap file or row, in byte order of subject',
  );
  assert.equal(runGovernanceSync({ root, check: true }).exitCode, 0, 'REQ-GOV-077: --check passes on the regenerated outputs');
});

test('REQ-GOV-077 REQ-GOV-078 an unescaped pipe and a stale committed summary fail --check with the drift and the rerun direction, and after the rerun the index holds an empty overflows', (t) => {
  const spec = { ...rfcWithRow('0001', 400, areaFor(0)), title: 'Pipe | Title' };
  const root = seedRepo(t, 'viewsesh-soft-caps-drift-', [spec]);
  const first = runGovernanceSync({ root, check: false });
  assert.equal(first.exitCode, 0, `REQ-GOV-077 setup: the fixture compiles; stderr=${first.stderr}`);
  const good = readRel(root, SUMMARY);
  assert.ok(good.includes('Pipe \\| Title'), 'REQ-GOV-077: a pipe in the title is escaped');

  for (const [label, text] of [
    ['unescaped pipe', good.replace('Pipe \\| Title', 'Pipe | Title')],
    ['stale summary', `${good}<!-- stale -->\n`],
  ] as const) {
    writeRel(root, SUMMARY, text);
    const res = runGovernanceSync({ root, check: true });
    assert.equal(res.exitCode, 1, `REQ-GOV-077 ${label}: --check exits 1`);
    assertFacts('REQ-GOV-077', label, res.stderr, [], [SUMMARY, 'npm run governance:sync']);
    assert.equal(readRel(root, SUMMARY), text, `REQ-GOV-077 ${label}: --check writes nothing`);
    assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, `REQ-GOV-077 ${label}: the rerun succeeds`);
    assert.equal(runGovernanceSync({ root, check: true }).exitCode, 0, `REQ-GOV-077 ${label}: --check passes after the rerun`);
  }
  assert.deepEqual(overflowsOnDisk(root), [], 'REQ-GOV-078: overflows is [] when nothing is over its cap');
});

// REQ-GOV-078

test('REQ-GOV-078 since records HEAD at the first write, keeps it after a further commit and while the subject stays over, and the entry goes once the subject is within its cap', (t) => {
  const root = seedRepo(t, 'viewsesh-soft-caps-since-', [rfcWithRow('0001', 900, areaFor(0))]);
  gitInit(root);
  commitAll(root, 'fixture');
  assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, 'REQ-GOV-078 setup: the fixture compiles');
  const head1 = commitAll(root, 'synced');

  writeRfcs(root, [rfcWithRow('0001', 1037, areaFor(0))]);
  const first = runGovernanceSync({ root, check: false });
  assert.equal(first.exitCode, 0, `REQ-GOV-078: a row over its cap compiles; stderr=${first.stderr}`);
  assert.deepEqual(
    overflowsOnDisk(root),
    [entry(rowSubject('0001'), 1037, ROW_CAP, head12(head1))],
    'REQ-GOV-078: since is the first 12 lowercase hex of HEAD at the first write',
  );

  const head2 = commitAll(root, 'record the overflow');
  assert.notEqual(head12(head2), head12(head1), 'fixture precondition: the further commit moves HEAD');
  assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, 'REQ-GOV-078: rerun after a further commit');
  assert.equal((overflowsOnDisk(root) as Overflow[])[0]?.since, head12(head1), 'REQ-GOV-078: a run after a further commit keeps since');
  assert.equal(runGovernanceSync({ root, check: true }).exitCode, 0, 'REQ-GOV-078: --check accepts a committed since other than the current HEAD');

  writeRfcs(root, [rfcWithRow('0001', 1040, areaFor(0))]);
  assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, 'REQ-GOV-078: a changed size while still over compiles');
  assert.deepEqual(
    overflowsOnDisk(root),
    [entry(rowSubject('0001'), 1040, ROW_CAP, head12(head1))],
    'REQ-GOV-078: while the subject stays over, the entry follows the run and keeps since',
  );

  writeRfcs(root, [rfcWithRow('0001', ROW_CAP, areaFor(0))]);
  assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, 'REQ-GOV-078: back within the cap compiles');
  assert.deepEqual(overflowsOnDisk(root), [], 'REQ-GOV-078: the entry goes once the subject is within its cap');
  assert.equal(runGovernanceSync({ root, check: true }).exitCode, 0, 'REQ-GOV-078: --check passes after the entry goes');
});

test('REQ-GOV-078 since is none outside a checkout, for a root nested in another checkout and when HEAD names no commit, and a none carries forward', (t) => {
  const over = (): RfcSpec[] => [rfcWithRow('0001', 1037, areaFor(0))];

  const outside = seedRepo(t, 'viewsesh-soft-caps-outside-', over());
  assertOutsideCheckout(outside);
  assert.equal(runGovernanceSync({ root: outside, check: false }).exitCode, 0, 'REQ-GOV-078: a row over its cap outside a checkout compiles');
  assert.equal((overflowsOnDisk(outside) as Overflow[] | undefined)?.[0]?.since, 'none', 'REQ-GOV-078: since is none outside a checkout');
  assert.equal(runGovernanceSync({ root: outside, check: true }).exitCode, 0, 'REQ-GOV-078: --check accepts none');

  const outer = tempDir(t, 'viewsesh-soft-caps-outer-');
  gitInit(outer);
  const nested = path.join(outer, 'nested');
  seedRepoAt(nested, over());
  commitAll(outer, 'outer checkout holds the nested root');
  assert.equal(runGovernanceSync({ root: nested, check: false }).exitCode, 0, 'REQ-GOV-078: a nested root compiles');
  assert.equal((overflowsOnDisk(nested) as Overflow[])[0]?.since, 'none', 'REQ-GOV-078: since is none when the root is not the top level of a checkout');

  const fresh = seedRepo(t, 'viewsesh-soft-caps-fresh-', over());
  gitInit(fresh);
  assert.equal(runGovernanceSync({ root: fresh, check: false }).exitCode, 0, 'REQ-GOV-078: a repository without commits compiles');
  assert.equal((overflowsOnDisk(fresh) as Overflow[])[0]?.since, 'none', 'REQ-GOV-078: since is none when HEAD names no commit');
  commitAll(fresh, 'first commit');
  assert.equal(runGovernanceSync({ root: fresh, check: false }).exitCode, 0, 'REQ-GOV-078: rerun after the first commit');
  assert.equal((overflowsOnDisk(fresh) as Overflow[])[0]?.since, 'none', 'REQ-GOV-078: a valid none carries forward unchanged once HEAD names a commit');
});

test('REQ-GOV-078 REQ-HRN-071 a write run that replaces a missing, empty or malformed since writes it anew from HEAD and reports one overflow-since-rewritten warning naming the subject, the reason and the commit of governance-index.json, without the value it replaced', (t) => {
  const subject = rowSubject('0001');
  const root = seedRepo(t, 'viewsesh-soft-caps-rewrite-', [rfcWithRow('0001', 1037, areaFor(0))]);
  gitInit(root);
  const head = commitAll(root, 'fixture');
  const first = runGovernanceSync({ root, check: false });
  assert.equal(first.exitCode, 0, `REQ-GOV-078 setup: a row over its cap compiles; stderr=${first.stderr}`);
  assert.equal((overflowsOnDisk(root) as Overflow[] | undefined)?.[0]?.since, head12(head), 'REQ-GOV-078 setup: the first write records since from HEAD');
  assert.equal(capWarnings(first, SINCE_REWRITTEN).length, 0, `REQ-HRN-071 control: the first write of since reports no ${SINCE_REWRITTEN}`);
  const carried = runGovernanceSync({ root, check: false });
  assert.equal(carried.exitCode, 0, `REQ-GOV-078: rerun with a valid since; stderr=${carried.stderr}`);
  assert.equal(capWarnings(carried, SINCE_REWRITTEN).length, 0, `REQ-HRN-071 control: carrying a valid since forward reports no ${SINCE_REWRITTEN}`);

  const cases: { label: string; reason: RegExp; edit: (e: Record<string, unknown>) => void; replaced?: string }[] = [
    {
      label: 'since key removed',
      reason: /missing|empty/i,
      edit: (e) => {
        delete e.since;
      },
    },
    {
      label: 'since empty',
      reason: /missing|empty/i,
      edit: (e) => {
        e.since = '';
      },
    },
    // HEAD is also the word for where the new value comes from, so no echo check for this value.
    {
      label: 'malformed since HEAD',
      reason: /malformed|invalid/i,
      edit: (e) => {
        e.since = 'HEAD';
      },
    },
    {
      label: 'malformed since 0123456789AB',
      reason: /malformed|invalid/i,
      edit: (e) => {
        e.since = '0123456789AB';
      },
      replaced: '0123456789AB',
    },
    {
      label: 'malformed since 0123456789abc',
      reason: /malformed|invalid/i,
      edit: (e) => {
        e.since = '0123456789abc';
      },
      replaced: '0123456789abc',
    },
  ];
  for (const c of cases) {
    editIndex(root, (index) => {
      assert.ok(index.overflows[0] !== undefined, `REQ-GOV-078 ${c.label}: an overflows entry to edit`);
      c.edit(index.overflows[0]);
    });
    const res = runGovernanceSync({ root, check: false });
    assert.equal(res.exitCode, 0, `REQ-GOV-078 ${c.label}: the write run succeeds; stderr=${res.stderr}`);
    assert.equal((overflowsOnDisk(root) as Overflow[])[0]?.since, head12(head), `REQ-GOV-078 ${c.label}: since is written anew from HEAD`);
    const warns = capWarnings(res, SINCE_REWRITTEN);
    assert.equal(warns.length, 1, `REQ-HRN-071 ${c.label}: one ${SINCE_REWRITTEN} warning; got ${JSON.stringify(res.envelope.warnings)}`);
    const text = `${warns[0].file} ${warns[0].message}`;
    assert.equal(text.includes('\n'), false, `REQ-HRN-071 ${c.label}: the warning is one line`);
    assertFacts('REQ-HRN-071', c.label, text, [], [subject, /since/i, c.reason, /commit/i, INDEX]);
    if (c.replaced !== undefined) {
      assert.equal(text.includes(c.replaced), false, `REQ-HRN-071 ${c.label}: the warning leaves out the value it replaced`);
    }
    const next = runGovernanceSync({ root, check: false });
    assert.equal(next.exitCode, 0, `REQ-GOV-078 ${c.label}: the next write run succeeds; stderr=${next.stderr}`);
    assert.equal(capWarnings(next, SINCE_REWRITTEN).length, 0, `REQ-HRN-071 ${c.label}: the next run, with a valid since, reports no ${SINCE_REWRITTEN}`);
  }

  // Control: a valid none on disk is carried forward without a warning.
  editIndex(root, (index) => {
    assert.ok(index.overflows[0] !== undefined, 'REQ-GOV-078: an overflows entry to edit');
    index.overflows[0].since = 'none';
  });
  const keep = runGovernanceSync({ root, check: false });
  assert.equal(keep.exitCode, 0, `REQ-GOV-078: rerun with since none; stderr=${keep.stderr}`);
  assert.equal((overflowsOnDisk(root) as Overflow[])[0]?.since, 'none', 'REQ-GOV-078: a valid none is carried forward unchanged');
  assert.equal(capWarnings(keep, SINCE_REWRITTEN).length, 0, `REQ-HRN-071 control: carrying a valid none forward reports no ${SINCE_REWRITTEN}`);
});

test('REQ-HRN-071 REQ-GOV-078 a write run that skips an unparsable governance-index.json, a non-array overflows or an overflows entry that is not an object, has no string subject or repeats a subject reports one warning per skip naming the reason and, where since is rewritten from HEAD, the commit of governance-index.json, without raw entry text', async (t) => {
  const subject = rowSubject('0001');
  const root = seedRepo(t, 'viewsesh-soft-caps-skips-', [rfcWithRow('0001', 1037, areaFor(0))]);
  gitInit(root);
  commitAll(root, 'fixture');
  const first = runGovernanceSync({ root, check: false });
  assert.equal(first.exitCode, 0, `REQ-GOV-078 setup: a row over its cap compiles; stderr=${first.stderr}`);
  assert.equal((overflowsOnDisk(root) as Overflow[]).length, 1, 'REQ-GOV-078 setup: overflows holds one entry');

  type Warn = { code: string; file: string; message: string };
  const key = (w: Warn): string => `${w.code} ${w.file} ${w.message}`;
  /** The entries of `run` left after removing one equal entry of `control` for each (multiset difference). */
  const warningsAdded = (run: readonly string[], control: readonly string[]): string[] => {
    const left = [...control];
    return run.filter((w) => {
      const i = left.indexOf(w);
      if (i === -1) return true;
      left.splice(i, 1);
      return false;
    });
  };
  /**
   * Commits, applies `edit`, runs a write run and a control write run over the regenerated index,
   * and returns the one warning the skip adds. `rewritten` asks that since now names the new HEAD.
   */
  const skipWarning = (label: string, edit: () => void, rewritten: boolean): string => {
    const head = commitAll(root, `before ${label}`);
    edit();
    const res = runGovernanceSync({ root, check: false });
    assert.equal(res.exitCode, 0, `REQ-GOV-078 ${label}: the write run succeeds; stderr=${res.stderr}`);
    const after = overflowsOnDisk(root) as Overflow[];
    assert.equal(after.length, 1, `REQ-GOV-078 ${label}: the write run leaves one overflows entry`);
    if (rewritten) assert.equal(after[0]?.since, head12(head), `REQ-GOV-078 ${label}: the lost since is written anew from HEAD`);
    const next = runGovernanceSync({ root, check: false });
    assert.equal(next.exitCode, 0, `REQ-GOV-078 ${label}: the next write run succeeds; stderr=${next.stderr}`);
    assert.equal(
      capWarnings(next, SINCE_REWRITTEN).length,
      0,
      `REQ-HRN-071 ${label} control: the next run, over the regenerated index, reports no ${SINCE_REWRITTEN}`,
    );
    const added = warningsAdded(res.envelope.warnings.map(key), next.envelope.warnings.map(key));
    assert.equal(added.length, 1, `REQ-HRN-071 ${label}: the skip adds exactly one warning; got ${JSON.stringify(res.envelope.warnings)}`);
    assert.equal(added[0].includes('\n'), false, `REQ-HRN-071 ${label}: the warning is one line`);
    return added[0];
  };

  /** The skipped entry's position in overflows, as the agent-sync check names a row number. */
  const ENTRY_POSITION = /entry\s*#?\s*\d+|index\s*\d+|overflows\[\d+\]/i;
  /** Cross-negative: the warning names only its own reason, not another case's reason keyword. */
  const lacksOtherReasons = (label: string, w: string, others: readonly RegExp[]): void => {
    for (const re of others) assert.doesNotMatch(w, re, `REQ-HRN-071 ${label}: the warning names only its own reason, not ${re}; got ${w}`);
  };

  // Each case is a subtest, so each reports its own result; every write run regenerates the index,
  // so a failing case leaves the next one a clean start.

  // (1) An unparsable index: every entry is lost and its since is rewritten from HEAD.
  await t.test('unparsable index', () => {
    const w = skipWarning('unparsable index', () => writeRel(root, INDEX, '{ "overflows": [ RAWTEXT-unparsable\n'), true);
    assertFacts('REQ-HRN-071', 'unparsable index', w, [], [INDEX, /pars|JSON|read/i, /since/i, /HEAD/, /commit/i]);
    assert.equal(w.includes('RAWTEXT-unparsable'), false, 'REQ-HRN-071 unparsable index: the warning leaves out the raw file text');
    lacksOtherReasons('unparsable index', w, [/array/i, /duplicate|repeat/i]);
  });

  // (2) overflows is not an array: every entry is lost and its since is rewritten from HEAD.
  await t.test('non-array overflows', () => {
    const w = skipWarning(
      'non-array overflows',
      () =>
        editIndex(root, (index) => {
          (index as Record<string, unknown>).overflows = { 'RAWKEY-nonarray': true };
        }),
      true,
    );
    assertFacts('REQ-HRN-071', 'non-array overflows', w, [], [INDEX, /array/i, /since/i, /HEAD/, /commit/i]);
    assert.equal(w.includes('RAWKEY-nonarray'), false, 'REQ-HRN-071 non-array overflows: the warning leaves out the raw value');
    lacksOtherReasons('non-array overflows', w, [/duplicate|repeat/i, /\bpars/i]);
  });

  // (3) An entry that is not an object.
  await t.test('entry not an object', () => {
    const w = skipWarning(
      'entry not an object',
      () =>
        editIndex(root, (index) => {
          index.overflows.push('RAWTEXT-entry' as unknown as Record<string, unknown>);
        }),
      false,
    );
    assertFacts('REQ-HRN-071', 'entry not an object', w, [], [INDEX, /entry/i, /object/i, ENTRY_POSITION, /commit/i]);
    assert.equal(w.includes('RAWTEXT-entry'), false, 'REQ-HRN-071 entry not an object: the warning leaves out the raw entry');
    lacksOtherReasons('entry not an object', w, [/duplicate|repeat/i, /\bpars/i]);
  });

  // (4) An entry without a string subject.
  await t.test('entry without a string subject', () => {
    const w = skipWarning(
      'entry without a string subject',
      () =>
        editIndex(root, (index) => {
          index.overflows.push({ since: 'none', subject: 7 });
        }),
      false,
    );
    assertFacts('REQ-HRN-071', 'entry without a string subject', w, [], [INDEX, /entry/i, /subject/i, ENTRY_POSITION, /commit/i]);
    lacksOtherReasons('entry without a string subject', w, [/duplicate|repeat/i, /\bpars/i]);
  });

  // (5) An entry that repeats a subject.
  await t.test('repeated subject', () => {
    const w = skipWarning(
      'repeated subject',
      () =>
        editIndex(root, (index) => {
          index.overflows.push({ ...(index.overflows[0] as Record<string, unknown>) });
        }),
      false,
    );
    assertFacts('REQ-HRN-071', 'repeated subject', w, [], [INDEX, subject, /duplicate|repeat/i, /commit/i]);
    lacksOtherReasons('repeated subject', w, [/object/i, /\bpars/i, /array/i]);
  });
});

test('REQ-GOV-078 the since lookup ignores an inherited GIT_DIR and reads only the root own checkout', (t) => {
  const other = tempDir(t, 'viewsesh-soft-caps-other-');
  writeRel(other, 'README.md', '# other repository\n');
  gitInit(other);
  const otherHead = commitAll(other, 'other');
  const env = { ...process.env, GIT_DIR: path.join(other, '.git') };

  const own = seedRepo(t, 'viewsesh-soft-caps-own-', [rfcWithRow('0001', 1037, areaFor(0))]);
  gitInit(own);
  const ownHead = commitAll(own, 'own');
  assert.notEqual(head12(ownHead), head12(otherHead), 'fixture precondition: the two repositories have different HEADs');
  const c = cli(own, [], env);
  assert.equal(c.status, 0, `REQ-GOV-078: npm run governance:sync with an inherited GIT_DIR exits 0; stderr=${c.stderr}`);
  assert.equal(
    (overflowsOnDisk(own) as Overflow[] | undefined)?.[0]?.since,
    head12(ownHead),
    'REQ-GOV-078: since comes from the root own checkout, not the inherited GIT_DIR',
  );

  const outside = seedRepo(t, 'viewsesh-soft-caps-outside-env-', [rfcWithRow('0001', 1037, areaFor(0))]);
  assertOutsideCheckout(outside);
  const o = cli(outside, [], env);
  assert.equal(o.status, 0, `REQ-GOV-078: npm run governance:sync outside a checkout with an inherited GIT_DIR exits 0; stderr=${o.stderr}`);
  assert.equal(
    (overflowsOnDisk(outside) as Overflow[] | undefined)?.[0]?.since,
    'none',
    'REQ-GOV-078: outside a checkout since is none even with an inherited GIT_DIR',
  );
});

test('REQ-GOV-078 --check accepts none or any 12 lowercase hex since, also inside a checkout whose history lacks that commit and on a detached HEAD, and fails cyclic supersession, a dangling ID, a drifted file and a missing, stale or malformed overflows entry without writing, naming the record and the repair', (t) => {
  // Cyclic supersession and a dangling ID: directed to repair the source and recheck.
  const cyclic = DECISIONS.replace('| Fixture decision with a plain rationale. | |', '| Fixture decision with a plain rationale. | D1000-002 |').replace(
    '| Structured records keep the fixture deterministic. | |',
    '| Structured records keep the fixture deterministic. | D1000-001 |',
  );
  const dangling = DECISIONS.replace('| Fixture decision with a plain rationale. | |', '| Fixture decision with a plain rationale. | D9999-999 |');
  for (const [label, decisions] of [
    ['cyclic supersession', cyclic],
    ['dangling ID', dangling],
  ] as const) {
    const root = seedRepo(t, 'viewsesh-soft-caps-source-', [rfcWithRow('0001', 400, areaFor(0))], decisions);
    const res = runGovernanceSync({ root, check: true });
    assert.equal(res.exitCode, 1, `REQ-GOV-078 ${label}: --check exits 1`);
    assertFacts('REQ-GOV-078', label, res.stderr, [], ['docs/decisions.md', 'D1000-001', /--check/]);
    assert.equal(fs.existsSync(path.join(root, ...INDEX.split('/'))), false, `REQ-GOV-078 ${label}: --check writes nothing`);
  }

  // Overflow record controls: directed to rerun npm run governance:sync and recheck, passing after the rerun.
  // RFC-0002 stays within its cap, so only RFC-0001 is an overflows entry.
  const subject = rowSubject('0001');
  const withinSubject = rowSubject('0002');
  const root = seedRepo(t, 'viewsesh-soft-caps-controls-', [rfcWithRow('0001', 1037, areaFor(0)), rfcWithRow('0002', 400, areaFor(1))]);
  const setup = runGovernanceSync({ root, check: false });
  assert.equal(setup.exitCode, 0, `REQ-GOV-078 setup: a row over its cap compiles; stderr=${setup.stderr}`);
  assert.deepEqual(
    (overflowsOnDisk(root) as Overflow[] | undefined)?.map((e) => e.subject),
    [subject],
    'REQ-GOV-078 setup: only the RFC-0001 row is an overflows entry',
  );

  for (const valid of ['none', '0123456789ab', 'ffffffffffff']) {
    editIndex(root, (index) => {
      index.overflows[0].since = valid;
    });
    const res = runGovernanceSync({ root, check: true });
    assert.equal(res.exitCode, 0, `REQ-GOV-078: --check accepts since ${valid}; stderr=${res.stderr}`);
  }

  // Inside a committed checkout, attached and then on a detached HEAD, --check accepts a since that
  // names no commit in history, as in a shallow clone (the check never looks the value up).
  const repo = seedRepo(t, 'viewsesh-soft-caps-controls-git-', [rfcWithRow('0001', 1037, areaFor(0))]);
  gitInit(repo);
  commitAll(repo, 'fixture');
  const inRepo = runGovernanceSync({ root: repo, check: false });
  assert.equal(inRepo.exitCode, 0, `REQ-GOV-078 setup: a row over its cap compiles in a checkout; stderr=${inRepo.stderr}`);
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
      editIndex(repo, (index) => {
        assert.ok(index.overflows[0] !== undefined, `REQ-GOV-078 ${where}: an overflows entry to edit`);
        index.overflows[0].since = valid;
      });
      commitAll(repo, `record since ${valid}`);
      const res = runGovernanceSync({ root: repo, check: true });
      assert.equal(res.exitCode, 0, `REQ-GOV-078: --check accepts the committed since ${valid} ${where}; stderr=${res.stderr}`);
    }
  }

  const assertCheckFails = (label: string, names: string): void => {
    const before = outputsSnapshot(root);
    const res = runGovernanceSync({ root, check: true });
    assert.equal(res.exitCode, 1, `REQ-GOV-078 ${label}: --check exits 1`);
    assertFacts('REQ-GOV-078', label, res.stderr, [], [names, 'npm run governance:sync', /--check|recheck/]);
    assert.deepEqual(outputsSnapshot(root), before, `REQ-GOV-078 ${label}: --check writes nothing`);
    assert.equal(runGovernanceSync({ root, check: false }).exitCode, 0, `REQ-GOV-078 ${label}: the rerun succeeds`);
    assert.equal(runGovernanceSync({ root, check: true }).exitCode, 0, `REQ-GOV-078 ${label}: --check passes after the rerun`);
  };

  editIndex(root, (index) => {
    index.schemaVersion = 99;
  });
  assertCheckFails('drifted file', INDEX);
  editIndex(root, (index) => {
    index.overflows = [];
  });
  assertCheckFails('missing entry', subject);
  editIndex(root, (index) => {
    index.overflows[0].size = 1038;
  });
  assertCheckFails('stale entry size', subject);
  // An entry kept for a subject within its cap (the RFC-0002 row), planted in an otherwise current
  // index so that entry is the only difference from the regenerated one.
  editIndex(root, (index) => {
    assert.ok(index.overflows[0] !== undefined, 'REQ-GOV-078: an overflows entry to copy');
    index.overflows.push({ ...index.overflows[0], subject: withinSubject });
  });
  assertCheckFails('entry kept for a subject within its cap', withinSubject);
  editIndex(root, (index) => {
    delete index.overflows[0].since;
  });
  assertCheckFails('since key removed', subject);
  editIndex(root, (index) => {
    index.overflows[0].since = '';
  });
  assertCheckFails('since empty', subject);
  for (const bad of ['HEAD', '0123456789a', '0123456789abc', '0123456789AB']) {
    editIndex(root, (index) => {
      index.overflows[0].since = bad;
    });
    assertCheckFails(`malformed since ${bad}`, subject);
  }
});

test('REQ-GOV-078 property: overflows lists exactly the seeded over-cap rows in byte order with valid since values, --check passes on the written index and fails every malformed since', () => {
  const defaultSeed = 78_001;
  assertInvalidPropSeedsFailClosed(defaultSeed);
  const { seed, seedTag, nextInt, pick, shuffle } = createSeededProp(defaultSeed);
  assert.throws(
    () => runWithSeededReplay(seed, () => assert.fail('seed output probe')),
    (err: unknown) => err instanceof Error && err.message.includes(seedTag),
    'REQ-GOV-078 property: a failing trial prints its replay seed (REQ-BLD-236)',
  );
  const hex = (n: number, upper = false): string => {
    const s = Array.from({ length: n }, () => '0123456789abcdef'[nextInt(0, 15)]).join('');
    return upper ? s.toUpperCase().replace(/^[0-9]*/, (d) => (d === '' ? '' : `A${d.slice(1)}`)) : s;
  };
  const forced: number[][] = [[ROW_CAP], [ROW_CAP + 1], [ROW_CAP - 1], [ROW_CAP, ROW_CAP + 1], [ROW_CAP + 2, ROW_CAP + 1, ROW_CAP]];
  let trials = 0;
  runWithSeededReplay(seed, () => {
    for (let trial = 0; trial < 110; trial += 1) {
      const targets = forced[trial] ?? Array.from({ length: nextInt(1, 3) }, () => nextInt(950, 1050));
      const specs = targets.map((len, i) => rfcWithRow(rfcNum(i + 1), len, areaFor(i)));
      withEphemeralTempDir('viewsesh-soft-caps-prop-', (root) => {
        seedRepoAt(root, shuffle(specs));
        const res = runGovernanceSync({ root, check: false });
        assert.equal(res.exitCode, 0, `REQ-GOV-078 property ${seedTag} trial ${trial} rows ${targets.join(',')}: exit 0; stderr=${res.stderr}`);
        const index = JSON.parse(readRel(root, INDEX)) as { overflows?: unknown };
        assertKeysByteSorted(index);
        const expected = targets
          .map((len, i) => ({ len, rfc: rfcNum(i + 1) }))
          .filter(({ len }) => len > ROW_CAP)
          .map(({ len, rfc }) => entry(rowSubject(rfc), len, ROW_CAP, 'none'))
          .sort((a, b) => (a.subject < b.subject ? -1 : a.subject > b.subject ? 1 : 0));
        assert.deepEqual(index.overflows, expected, `REQ-GOV-078 property ${seedTag} trial ${trial} rows ${targets.join(',')}: overflows`);
        assert.equal(
          runGovernanceSync({ root, check: true }).exitCode,
          0,
          `REQ-GOV-078 property ${seedTag} trial ${trial}: --check passes on the written index`,
        );
        if (expected.length === 0) return;
        const victim = pick(expected.map((_, i) => i));
        const valid = pick([true, false]);
        const value = valid ? pick(['none', hex(12)]) : pick(['', 'HEAD', hex(11), hex(13), hex(12, true), `${hex(11)}g`]);
        editIndex(root, (idx) => {
          idx.overflows[victim].since = value;
        });
        const before = outputsSnapshot(root);
        const check = runGovernanceSync({ root, check: true });
        assert.equal(check.exitCode, valid ? 0 : 1, `REQ-GOV-078 property ${seedTag} trial ${trial}: --check on since ${JSON.stringify(value)}`);
        assert.deepEqual(outputsSnapshot(root), before, `REQ-GOV-078 property ${seedTag} trial ${trial}: --check writes nothing`);
        if (!valid) assertFacts('REQ-GOV-078 property', `${seedTag} trial ${trial}`, check.stderr, [], [expected[victim].subject, 'npm run governance:sync']);
      });
      trials += 1;
    }
  });
  assert.ok(trials >= 100, `REQ-GOV-078 property ${seedTag}: at least 100 generated inputs`);
});
