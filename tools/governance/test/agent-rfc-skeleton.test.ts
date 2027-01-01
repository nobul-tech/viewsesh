// Tests for RFC-0044 REQ-AGT-009 (D2f16-021, D40ff-008), TC-0044-01 cases 09a and 09b and the "Real sources" note:
// `npm run governance:sync -- --check` reads the skeleton fence of REF-0044-01 from
// docs/engineering/rfcs/0044-agent-types-reference.md and fails naming a roster-named agent RFC that lacks a skeleton
// heading, or the supplement when the fence is absent. It also fails naming the supplement when the roster exists and the
// supplement is absent, and, under RFC-0005 REQ-HRN-071, prints a `Warning:` notice with item, reason and owning check
// (REQ-AGT-001 or REQ-AGT-008, `npm run agents:sync -- --check`) for each roster state it leaves to those requirements,
// exiting 0.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type TestContext, test } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'governance-sync.ts');
const SUPPLEMENT_REL = 'docs/engineering/rfcs/0044-agent-types-reference.md';
const ROSTER_REL = 'agents/agent-types.json';
const AGENT_RFC_REL = 'rfcs/9001-agent-researcher.md';

type Run = { status: number | null; stdout: string; stderr: string };

/** Unmet expectations of one test, reported together by one assertion at its end. */
class Expectations {
  readonly unmet: string[] = [];

  ok(condition: boolean, message: string): void {
    if (!condition) this.unmet.push(message);
  }

  passes(label: string, run: Run): void {
    this.ok(run.status === 0, `${label}: expected exit 0, got ${run.status}; stderr:\n${run.stderr}`);
  }

  /** A failing exit other than the internal-error status 3, with one diagnostic line that holds every needle. */
  failsNaming(label: string, run: Run, needles: readonly string[]): void {
    this.ok(run.status !== 0 && run.status !== null && run.status !== 3, `${label}: expected a failing exit, got ${run.status}; stderr:\n${run.stderr}`);
    const hit = run.stderr.split(/\r?\n/).some((line) => needles.every((n) => line.includes(n)));
    this.ok(hit, `${label}: expected one diagnostic line naming ${needles.join(' and ')}; stderr:\n${run.stderr}`);
  }

  /**
   * Exit 0 with one `Warning:` line on stdout that holds every needle: the non-failing notice form governance:sync
   * already prints for advisories (`Warning: <file> [<code>] <message>`).
   */
  warnsNaming(label: string, run: Run, needles: readonly string[]): void {
    this.ok(run.status === 0, `${label}: expected exit 0 with the notice alone, got ${run.status}; stderr:\n${run.stderr}`);
    const hit = run.stdout.split(/\r?\n/).some((line) => line.startsWith('Warning: ') && needles.every((n) => line.includes(n)));
    this.ok(hit, `${label}: expected one stdout line starting "Warning: " naming ${needles.join(' and ')}; stdout:\n${run.stdout}`);
  }

  assertNone(): void {
    assert.equal(this.unmet.length, 0, `${this.unmet.length} expectation(s) not met:\n- ${this.unmet.join('\n- ')}`);
  }
}

function governanceSync(root: string, args: readonly string[] = []): Run {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const r = spawnSync(process.execPath, [CLI_PATH, '--root', root, ...args], { cwd: root, encoding: 'utf8', env, maxBuffer: 16 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** The lines of the skeleton fence: the first four-backtick fence under the heading `## REF-0044-01`, or undefined. */
function skeletonLines(supplement: string): string[] | undefined {
  const lines = supplement.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => /^## REF-0044-01\s*$/.test(l));
  if (start < 0) return undefined;
  let fence: string | undefined;
  for (let i = start + 1; i < lines.length; i += 1) {
    const open = /^(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
    } else if (open !== null && open[1] === '````') {
      const close = lines.findIndex((l, j) => j > i && /^`{4}\s*$/.test(l));
      return close < 0 ? undefined : lines.slice(i + 1, close);
    } else if (open !== null) {
      fence = open[1];
    } else if (/^## /.test(lines[i])) {
      return undefined;
    }
  }
  return undefined;
}

/** The `##` and `###` heading lines of the skeleton. */
function skeletonHeadings(skeleton: readonly string[]): string[] {
  return skeleton.filter((l) => /^#{2,3} /.test(l));
}

/** The heading lines of a Markdown text outside fenced code blocks. */
function headingLines(markdown: string): string[] {
  const found: string[] = [];
  let fence: string | undefined;
  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && line.trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) fence = open[1];
    else if (/^#{1,6} /.test(line)) found.push(line.trimEnd());
  }
  return found;
}

function proposedRfc(num: string, title: string, description: string, body = ''): string {
  return [
    '---',
    `rfc: "${num}"`,
    'status: Proposed',
    'created: "2026-12-31"',
    'version: "1.0"',
    'target:',
    '  - v0.0',
    `description: "${description}"`,
    'authors:',
    '  - "Fixture author"',
    'requires: []',
    'supersedes: []',
    'superseded_by: []',
    '---',
    '',
    `# RFC-${num}: ${title}`,
    '',
    'Versions:',
    '',
    '- v1.0 (2026-12-31, fixture author, #475) states the first proposal and target.',
    '',
    '## Summary',
    '',
    'Fixture RFC for the agent RFC skeleton check.',
    body,
  ].join('\n');
}

/** An agent RFC written from the skeleton: every line kept, the placeholders of its frontmatter and title filled in. */
function agentRfcFromSkeleton(skeleton: readonly string[]): string {
  return `${skeleton
    .join('\n')
    .replaceAll('NNNN', '9001')
    .replaceAll('YYYY-MM-DD', '2026-12-31')
    .replaceAll('<name>', 'researcher')
    .replace('- "Author"', '- "Fixture author"')
    .replace('(2026-12-31, author, issue)', '(2026-12-31, fixture author, #475)')}\n`;
}

type Fixture = { root: string; write: (rel: string, text: string) => void; read: (rel: string) => string };

/**
 * A temporary repository for governance:sync: four Proposed RFCs (the three the skeleton requires and the agent RFC of
 * a researcher type), the supplement, and a roster whose researcher entry names the agent RFC. The fixture RFC-0005 is
 * named by no roster entry and holds no skeleton heading beyond `## Summary`.
 */
function seedRepo(t: TestContext, supplement: string, agentRfc: string): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agent-rfc-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const write = (rel: string, text: string): void => {
    const abs = path.join(root, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text, 'utf8');
  };
  const rfcs: readonly [string, string, string][] = [
    ['0000', 'rfc-process', 'RFC process'],
    ['0005', 'agent-harness', 'Agent harness'],
    ['0044', 'agent-types', 'Agent types'],
  ];
  write('package.json', `${JSON.stringify({ name: '@synthetic/repo', private: true, workspaces: ['tools/*'] }, null, 2)}\n`);
  write(
    '.gitattributes',
    ['active-decisions.md', 'governance-index.json', 'rfc-index.json', 'rfc-summary.md']
      .map((name) => `docs/engineering/${name} linguist-generated=true`)
      .concat('docs/traceability.md linguist-generated=true', '')
      .join('\n'),
  );
  write(
    'docs/design-principles.md',
    '# viewsesh design principles\n\nStandalone constitution.\n\n## Product\n\n- **P1 A viewer anyone can screenshot.** Friendly desktop browser.\n',
  );
  write(
    'docs/decisions.md',
    [
      '# viewsesh decision log',
      '',
      '| ID | Decision | Date | By | Source | rationale | superseded_by |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      '| D1000-001 | Generate agent types from one roster (#475) | 2026-12-31 | commander | commander prompt: "one roster" | One roster keeps every harness in step. |  |',
      '',
    ].join('\n'),
  );
  write('docs/features.json', `${JSON.stringify({ version: 1, features: [] }, null, 2)}\n`);
  for (const [num, slug, title] of rfcs) write(`rfcs/${num}-${slug}.md`, `${proposedRfc(num, title, `Fixture ${title} specification.`)}\n`);
  write(AGENT_RFC_REL, agentRfc);
  write(
    'rfcs/README.md',
    [
      '# RFCs',
      '',
      '| RFC | Title | Status |',
      '| --- | --- | --- |',
      ...rfcs.map(([num, slug, title]) => `| [${num}](${num}-${slug}.md) | ${title} | Proposed |`),
      '| [9001](9001-agent-researcher.md) | Agent — researcher | Proposed |',
      '',
      '## Requirement ID ranges',
      '',
      '| Range | RFC |',
      '| --- | --- |',
      '| `REQ-AGT-001` to `099` | 0044 |',
      '',
    ].join('\n'),
  );
  write(SUPPLEMENT_REL, supplement);
  write(ROSTER_REL, `${JSON.stringify({ types: [{ name: 'researcher', prompt: 'agents/prompts/researcher.md', rfc: AGENT_RFC_REL }] }, null, 2)}\n`);
  write('agents/prompts/researcher.md', '---\nname: researcher\ndescription: Fixture researcher role.\n---\n\n# researcher\n');
  return { root, write, read: (rel) => fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8') };
}

function realSupplement(): string {
  return fs.readFileSync(path.join(REPO_ROOT, ...SUPPLEMENT_REL.split('/')), 'utf8');
}

test('REQ-AGT-009 governance:sync --check passes on a roster-named agent RFC that holds every skeleton heading and fails naming the RFC and a deleted heading', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 09a: an agent RFC copied from the skeleton and named by the roster, the real supplement, and a
  // fixture rfcs/0005-agent-harness.md that no entry names and that holds no skeleton heading of its own.
  const supplement = realSupplement();
  const skeleton = skeletonLines(supplement);
  assert.ok(skeleton !== undefined, `premise: ${SUPPLEMENT_REL} holds a four-backtick skeleton fence under REF-0044-01`);
  x.ok(skeletonHeadings(skeleton).includes('### Evaluation launch'), 'premise: the skeleton holds the heading "### Evaluation launch"');
  const repo = seedRepo(t, supplement, agentRfcFromSkeleton(skeleton));
  x.passes('governance:sync on the fixture', governanceSync(repo.root));
  x.passes('governance:sync --check with every skeleton heading present', governanceSync(repo.root, ['--check']));

  // Negative control: `### Evaluation launch` deleted from the fixture agent RFC. The indexes are rebuilt first, so a
  // stale index is not what the check reports.
  const without = repo
    .read(AGENT_RFC_REL)
    .split('\n')
    .filter((l) => l !== '### Evaluation launch')
    .join('\n');
  x.ok(without !== repo.read(AGENT_RFC_REL), 'premise: the fixture agent RFC holds the line "### Evaluation launch"');
  repo.write(AGENT_RFC_REL, without);
  governanceSync(repo.root);
  x.failsNaming('### Evaluation launch deleted from the agent RFC', governanceSync(repo.root, ['--check']), [AGENT_RFC_REL, 'Evaluation launch']);
  x.assertNone();
});

test('REQ-AGT-009 governance:sync --check fails naming the supplement when REF-0044-01 holds no skeleton fence and passes once the fence is restored', (t) => {
  const x = new Expectations();
  // TC-0044-01 case 09b: a fixture supplement whose REF-0044-01 section holds no four-backtick fence.
  const supplement = realSupplement();
  const skeleton = skeletonLines(supplement);
  assert.ok(skeleton !== undefined, `premise: ${SUPPLEMENT_REL} holds a four-backtick skeleton fence under REF-0044-01`);
  const lines = supplement.replace(/\r\n/g, '\n').split('\n');
  const open = lines.findIndex((l) => /^`{4}(?!`)/.test(l));
  const close = lines.findIndex((l, i) => i > open && /^`{4}\s*$/.test(l));
  x.ok(open > 0 && close > open, 'premise: the real supplement holds one four-backtick fence to remove');
  const withoutFence = [...lines.slice(0, open), ...lines.slice(close + 1)].join('\n');
  x.ok(skeletonLines(withoutFence) === undefined, 'premise: the fixture supplement holds no skeleton fence under REF-0044-01');

  const repo = seedRepo(t, withoutFence, agentRfcFromSkeleton(skeleton));
  governanceSync(repo.root);
  x.failsNaming('REF-0044-01 without a skeleton fence', governanceSync(repo.root, ['--check']), [SUPPLEMENT_REL]);

  repo.write(SUPPLEMENT_REL, supplement);
  x.passes('negative control: governance:sync with the fence restored', governanceSync(repo.root));
  x.passes('negative control: governance:sync --check with the fence restored', governanceSync(repo.root, ['--check']));
  x.assertNone();
});

test('REQ-AGT-009 every agent RFC the roster of this repository names holds every skeleton heading of REF-0044-01', () => {
  const rosterFile = path.join(REPO_ROOT, ...ROSTER_REL.split('/'));
  assert.ok(fs.existsSync(rosterFile), `${ROSTER_REL} must exist: it names the agent RFCs this check reads (REQ-AGT-001, REQ-AGT-009)`);
  const x = new Expectations();
  const skeleton = skeletonLines(realSupplement());
  x.ok(skeleton !== undefined, `${SUPPLEMENT_REL} must hold a four-backtick skeleton fence under REF-0044-01`);
  const wanted = skeletonHeadings(skeleton ?? []);
  const roster = JSON.parse(fs.readFileSync(rosterFile, 'utf8')) as { types?: { name?: string; rfc?: string }[] };
  for (const entry of roster.types ?? []) {
    if (typeof entry.rfc !== 'string') continue;
    const file = path.join(REPO_ROOT, ...entry.rfc.split('/'));
    if (!fs.existsSync(file)) continue;
    const found = headingLines(fs.readFileSync(file, 'utf8'));
    for (const heading of wanted) x.ok(found.includes(heading), `${entry.rfc}: lacks the skeleton heading "${heading}"`);
  }
  x.passes('npm run governance:sync -- --check over this repository', governanceSync(REPO_ROOT, ['--check']));
  x.assertNone();
});

const SKIP_CODE = 'agent-rfc-skeleton-skipped';
const OWNING_CHECK = 'npm run agents:sync -- --check';

/** A fixture whose agent RFC holds every skeleton heading, so only the case's own mutation can make the check speak. */
function seedPassingRepo(t: TestContext): Fixture {
  const supplement = realSupplement();
  const skeleton = skeletonLines(supplement);
  assert.ok(skeleton !== undefined, `premise: ${SUPPLEMENT_REL} holds a four-backtick skeleton fence under REF-0044-01`);
  return seedRepo(t, supplement, agentRfcFromSkeleton(skeleton));
}

test('REQ-AGT-009 governance:sync --check fails naming the supplement and agent-rfc-skeleton-missing when the roster exists and the supplement is absent, and passes once it is restored', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  const supplement = repo.read(SUPPLEMENT_REL);
  fs.rmSync(path.join(repo.root, ...SUPPLEMENT_REL.split('/')));
  x.ok(fs.existsSync(path.join(repo.root, ...ROSTER_REL.split('/'))), `premise: the fixture holds ${ROSTER_REL}`);
  governanceSync(repo.root);
  x.failsNaming('supplement deleted, roster present', governanceSync(repo.root, ['--check']), [SUPPLEMENT_REL, 'agent-rfc-skeleton-missing']);

  // Negative control: the supplement restored; the check passes and reports neither the failure nor a skip notice.
  repo.write(SUPPLEMENT_REL, supplement);
  governanceSync(repo.root);
  const restored = governanceSync(repo.root, ['--check']);
  x.passes('negative control: governance:sync --check with the supplement restored', restored);
  const out = `${restored.stdout}\n${restored.stderr}`;
  x.ok(!out.includes('agent-rfc-skeleton-missing'), `negative control: no agent-rfc-skeleton-missing once restored; output:\n${out}`);
  x.ok(!out.includes(SKIP_CODE), `negative control: no ${SKIP_CODE} notice on a well-formed roster; output:\n${out}`);
  x.assertNone();
});

test('REQ-AGT-009 REQ-HRN-071 governance:sync --check notices an absent roster with item, reason and owning check, and still exits 0', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  fs.rmSync(path.join(repo.root, ...ROSTER_REL.split('/')));
  governanceSync(repo.root);
  x.warnsNaming('roster absent', governanceSync(repo.root, ['--check']), [SKIP_CODE, ROSTER_REL, 'missing', OWNING_CHECK, 'REQ-AGT-001']);
  x.assertNone();
});

test('REQ-AGT-009 REQ-HRN-071 governance:sync --check notices a roster that does not parse with item, reason and owning check, and still exits 0', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  repo.write(ROSTER_REL, '{ "types": [\n');
  governanceSync(repo.root);
  x.warnsNaming('roster not JSON', governanceSync(repo.root, ['--check']), [SKIP_CODE, ROSTER_REL, 'does not parse', OWNING_CHECK, 'REQ-AGT-001']);
  x.assertNone();
});

test('REQ-AGT-009 REQ-HRN-071 governance:sync --check notices a roster whose types is not a list with item, reason and owning check, and still exits 0', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  repo.write(ROSTER_REL, `${JSON.stringify({ types: { researcher: { rfc: AGENT_RFC_REL } } }, null, 2)}\n`);
  governanceSync(repo.root);
  x.warnsNaming('roster types not a list', governanceSync(repo.root, ['--check']), [SKIP_CODE, ROSTER_REL, 'types', 'not a list', OWNING_CHECK, 'REQ-AGT-001']);
  x.assertNone();
});

test('REQ-AGT-009 REQ-HRN-071 governance:sync --check notices a roster entry whose rfc lies outside rfcs/<file>.md with entry, value, reason and owning check, and still exits 0', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  const badRfc = 'docs/agent-researcher.md';
  repo.write(ROSTER_REL, `${JSON.stringify({ types: [{ name: 'researcher', prompt: 'agents/prompts/researcher.md', rfc: badRfc }] }, null, 2)}\n`);
  governanceSync(repo.root);
  x.warnsNaming('entry rfc outside rfcs/<file>.md', governanceSync(repo.root, ['--check']), [
    SKIP_CODE,
    ROSTER_REL,
    'researcher',
    badRfc,
    'rfcs/<file>.md',
    OWNING_CHECK,
    'REQ-AGT-008',
  ]);
  x.assertNone();
});

test('REQ-AGT-009 REQ-HRN-071 governance:sync --check notices a roster entry whose agent RFC file is absent with entry, path, reason and owning check, and still exits 0', (t) => {
  const x = new Expectations();
  const repo = seedPassingRepo(t);
  // A path the roster names and the tree lacks; rfcs/9001-agent-researcher.md stays so the rfcs/README.md parity holds.
  const absentRfc = 'rfcs/9002-agent-researcher.md';
  repo.write(ROSTER_REL, `${JSON.stringify({ types: [{ name: 'researcher', prompt: 'agents/prompts/researcher.md', rfc: absentRfc }] }, null, 2)}\n`);
  x.ok(!fs.existsSync(path.join(repo.root, ...absentRfc.split('/'))), `premise: the fixture lacks ${absentRfc}`);
  governanceSync(repo.root);
  x.warnsNaming('agent RFC file absent', governanceSync(repo.root, ['--check']), [
    SKIP_CODE,
    ROSTER_REL,
    'researcher',
    absentRfc,
    'missing',
    OWNING_CHECK,
    'REQ-AGT-008',
  ]);
  x.assertNone();
});
