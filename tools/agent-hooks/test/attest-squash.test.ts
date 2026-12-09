// Tests for `attest squash-body` (RFC-0007 v1.3, "Squash merges";
// REQ-HRN-023 and REQ-HRN-100): the pure core over synthetic `gh pr view`
// JSON, and the command line with `--pr-json`, so no test runs `gh` or
// touches the network.
//
// Fixtures are synthetic: people at example.com, the agent identity
// info@nobul.tech, a noreply-shaped merging account at example.com (the
// squash author of D7141-104; never the real one), and the Dependabot
// address read at run time from the repository's own
// `.github/bot-authors.json`. Shared contract v1.1 items A to G.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseTrailers } from '../src/attest/trailers.ts';
import { buildSquash, checkCommitCount, type PrCommit, type PrView, type SquashOptions } from '../src/attest/squash.ts';

const CLI = fileURLToPath(new URL('../src/attest/cli.ts', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const AT = '@';
const AGENT = 'info' + AT + 'nobul.tech';
const VENDOR = 'noreply' + AT + 'anthropic.com';
const PAT = 'pat.doe' + AT + 'example.com';
const SAM = 'sam.roe' + AT + 'example.com';
const OTHER_AGENT = 'agent' + AT + 'example.com';
const MERGER = '12345+merger' + AT + 'users.noreply.example.com';
const BOT: string = JSON.parse(fs.readFileSync(path.join(ROOT, '.github', 'bot-authors.json'), 'utf8')).bots[0].author_email;
const OPTS: SquashOptions = { agentEmail: AGENT, bots: [BOT], author: MERGER };
const NO_AUTHOR: SquashOptions = { agentEmail: AGENT, bots: [BOT] };

const CLAUDE = [
  'Assisted-by: claude-code:example-model-a',
  'Agent-Session: 00000000-0000-4000-8000-000000000001',
  'Agent-Attestation: v=1; harness=claude-code/2.1.0; model=example-model-a; env=local; os=darwin-arm64; role=session',
  `Co-Authored-By: Example Model A <${VENDOR}>`,
];
const CURSOR = [
  'Assisted-by: cursor-cli:example-model-b',
  'Agent-Session: 00000000-0000-4000-8000-000000000002',
  'Agent-Attestation: v=1; harness=cursor-cli/1.0.0; model=example-model-b; env=cloud; os=linux-x64; role=session',
];
const CODEX = [
  'Assisted-by: codex:example-model-c',
  'Agent-Session: 00000000-0000-4000-8000-000000000003',
  'Agent-Attestation: v=1; harness=codex/0.1.0; model=example-model-c; env=local; os=win32-x64; role=subagent; agent=m-1',
];

function oid(n: number): string {
  return createHash('sha1').update(`synthetic-commit-${n}`).digest('hex');
}

const HEAD = oid(999);

function commit(n: number, subject: string, authorEmail: string, paragraphs: string[], coAuthor?: string): PrCommit {
  const authors = [{ email: authorEmail, name: `Fixture Author ${n}` }];
  if (coAuthor !== undefined) authors.push({ email: coAuthor, name: 'Fixture Co-author' });
  return { oid: oid(n), messageHeadline: subject, messageBody: paragraphs.join('\n\n'), authors };
}

function agentCommit(n: number, subject: string, trailers: string[] = CLAUDE, author = AGENT): PrCommit {
  // The vendor's co-author entry comes second, as `gh` lists Co-authored-by names after the git author.
  return commit(n, subject, author, ['Synthetic change description.', trailers.join('\n')], VENDOR);
}

function personCommit(n: number, subject: string, author: string, signoff = author): PrCommit {
  return commit(n, subject, author, ['Synthetic change by a person.', `Signed-off-by: Fixture Person <${signoff}>`]);
}

function botCommit(n: number, subject: string): PrCommit {
  return commit(n, subject, BOT, ['Bumps a synthetic package from 1.0.0 to 1.0.1.']);
}

function pr(commits: PrCommit[], title = 'feat: add the synthetic thing', number = 42): PrView {
  return { number, title, headRefOid: HEAD, commits };
}

function built(view: PrView, opts: SquashOptions = OPTS) {
  const r = buildSquash(view, opts);
  assert.equal(r.ok, true, `expected a squash message, got ${JSON.stringify(r)}`);
  if (!r.ok) throw new Error('unreachable');
  return r;
}

function faulted(view: PrView, opts: SquashOptions = OPTS) {
  const r = buildSquash(view, opts);
  assert.equal(r.ok, false, `expected faults, got ${JSON.stringify(r)}`);
  if (r.ok) throw new Error('unreachable');
  return r.faults;
}

function faultOids(faults: { oid: string }[]): string[] {
  return [...new Set(faults.map((f) => f.oid))].sort();
}

function hasReason(faults: { oid: string; reason: string }[], at: string, rule: RegExp): boolean {
  return faults.some((f) => f.oid === at && rule.test(f.reason));
}

function body(...lines: string[]): string {
  return lines.join('\n');
}

// ---- REQ-HRN-023: the squash commit's subject and body ----

test('REQ-HRN-023 parseTrailers reads only the last paragraph of a message, as git does', () => {
  const message = body(
    'feat: synthetic subject',
    '',
    'Assisted-by: claude-code:early-model',
    '',
    'Prose between the paragraphs.',
    '',
    'Agent-Session: s-1',
    `Signed-off-by: Fixture Person <${PAT}>`,
    '',
  );
  assert.deepEqual(parseTrailers(message), [
    { key: 'Agent-Session', value: 's-1', line: 'Agent-Session: s-1' },
    { key: 'Signed-off-by', value: `Fixture Person <${PAT}>`, line: `Signed-off-by: Fixture Person <${PAT}>` },
  ]);
  assert.deepEqual(parseTrailers('feat: synthetic subject\n\nProse only, no trailers.\n'), []);
  assert.deepEqual(parseTrailers(`Signed-off-by: Fixture Person <${PAT}>`), [], 'the subject line never holds trailers');
});

test('REQ-HRN-023 the subject is the pull request title then (#number), and head is headRefOid', () => {
  const r = built(pr([agentCommit(1, 'feat: a')], 'feat: add squash merges', 42));
  assert.equal(r.subject, 'feat: add squash merges (#42)');
  assert.equal(r.head, HEAD);
});

test("REQ-HRN-023 one agent's commits give the commit list, a blank line, then one trailer block", () => {
  const r = built(pr([agentCommit(1, 'feat: a'), agentCommit(2, 'test: b')]));
  assert.equal(r.body.trimEnd(), body('- feat: a', '- test: b', '', ...CLAUDE));
});

test('REQ-HRN-023 attestations from several harnesses are all carried, in first-seen order', () => {
  const r = built(
    pr([
      agentCommit(1, 'feat: a', CLAUDE),
      agentCommit(2, 'feat: b', CURSOR),
      agentCommit(3, 'feat: c', CODEX),
      agentCommit(4, 'feat: d', CLAUDE),
    ]),
  );
  assert.equal(
    r.body.trimEnd(),
    body('- feat: a', '- feat: b', '- feat: c', '- feat: d', '', ...CLAUDE, ...CURSOR, ...CODEX),
  );
});

test('REQ-HRN-023 a trailer line equal to one already written is dropped', () => {
  const first = [CLAUDE[1], CLAUDE[0], CLAUDE[2]];
  const second = [CLAUDE[0], CURSOR[2], CLAUDE[2], CLAUDE[0]];
  const r = built(pr([agentCommit(1, 'feat: a', first), agentCommit(2, 'feat: b', second)]));
  assert.equal(r.body.trimEnd(), body('- feat: a', '- feat: b', '', CLAUDE[1], CLAUDE[0], CLAUDE[2], CURSOR[2]));
});

test('REQ-HRN-023 trailer keys match without regard to case and lines are kept as written', () => {
  const trailers = [
    'assisted-by: claude-code:example-model-a',
    'AGENT-SESSION: 00000000-0000-4000-8000-000000000004',
    CLAUDE[2],
    `Co-authored-by: Example Model A <${VENDOR}>`,
  ];
  const r = built(pr([agentCommit(1, 'feat: a', trailers)]));
  assert.equal(r.body.trimEnd(), body('- feat: a', '', ...trailers));
});

test('REQ-HRN-023 Co-Authored-By and Signed-off-by are kept; other trailer keys are not carried', () => {
  const agentTrailers = [...CLAUDE, `Reviewed-by: Fixture Reviewer <${SAM}>`, 'Change-Id: I0000000000000000000000000000000000000001'];
  const r = built(pr([agentCommit(1, 'feat: a', agentTrailers), personCommit(2, 'fix: b', PAT)]));
  assert.equal(r.body.trimEnd(), body('- feat: a', '- fix: b', '', ...CLAUDE, `Signed-off-by: Fixture Person <${PAT}>`));
});

test('REQ-HRN-023 trailers outside the last paragraph are not carried', () => {
  const early = body('Assisted-by: claude-code:early-model', `Signed-off-by: Fixture Person <${PAT}>`);
  const c = commit(1, 'feat: a', AGENT, [early, 'Prose after the trailer-like lines.', CLAUDE.join('\n')], VENDOR);
  const r = built(pr([c]));
  assert.equal(r.body.trimEnd(), body('- feat: a', '', ...CLAUDE));
  assert.ok(!r.body.includes('early-model'));
});

test('REQ-HRN-023 with no carried trailer the body is the commit list alone', () => {
  const r = built(pr([botCommit(1, 'chore(deps): bump a'), botCommit(2, 'chore(deps): bump b')]));
  assert.equal(r.body.trimEnd(), body('- chore(deps): bump a', '- chore(deps): bump b'));
});

test('REQ-HRN-023 two runs over one input give identical output', () => {
  const view = pr([agentCommit(1, 'feat: a', CURSOR), personCommit(2, 'fix: b', PAT), agentCommit(3, 'feat: c', CODEX)]);
  const a = built(view);
  const b = built(structuredClone(view));
  assert.deepEqual(a, b);
});

// A small seeded generator (mulberry32), so a failing case can be replayed.
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CARRIED = ['assisted-by', 'agent-session', 'agent-attestation', 'co-authored-by', 'signed-off-by'];

function lastParagraphLines(c: PrCommit): string[] {
  const paragraphs = `${c.messageHeadline}\n\n${c.messageBody}`.trim().split(/\n\s*\n/);
  if (paragraphs.length < 2) return [];
  const lines = paragraphs[paragraphs.length - 1].split('\n');
  return lines.every((l) => /^[A-Za-z0-9-]+: /.test(l)) ? lines : [];
}

test('REQ-HRN-023 property: over generated pull requests the body is the commit list and every distinct carried trailer, never an invented line', () => {
  const agentPool = [...CLAUDE, ...CURSOR, ...CODEX, 'assisted-by: claude-code:example-model-a', `CO-AUTHORED-BY: Example Model B <${VENDOR}>`];
  const otherPool = [`Reviewed-by: Fixture Reviewer <${SAM}>`, 'Change-Id: I0000000000000000000000000000000000000002', 'Fixes: #7'];
  const decoys = ['Assisted-by: decoy-harness:decoy-model', `Signed-off-by: Fixture Decoy <${SAM}>`, 'Agent-Session: decoy-session'];
  for (let seed = 1; seed <= 200; seed++) {
    const next = rng(seed);
    const pick = <T>(xs: T[]): T => xs[Math.floor(next() * xs.length)];
    const commits: PrCommit[] = [];
    const count = 1 + Math.floor(next() * 5);
    for (let i = 0; i < count; i++) {
      const isAgent = i === 0 || next() < 0.6;
      const trailers: string[] = [];
      for (let k = Math.floor(next() * 5); k > 0; k--) trailers.push(pick(next() < 0.7 && isAgent ? agentPool : otherPool));
      if (isAgent) {
        trailers.filter((t) => /^agent-attestation:/i.test(t)).forEach((t) => trailers.splice(trailers.indexOf(t), 1));
        trailers.splice(Math.floor(next() * (trailers.length + 1)), 0, pick([CLAUDE[2], CURSOR[2], CODEX[2]]));
      } else {
        trailers.push(`Signed-off-by: Fixture Person <${PAT}>`);
      }
      const paragraphs: string[] = [];
      if (next() < 0.7) paragraphs.push(`Synthetic description ${seed}-${i}.`);
      if (next() < 0.4) paragraphs.push(pick(decoys), 'Prose after a decoy.');
      paragraphs.push(trailers.join('\n'));
      commits.push(commit(seed * 10 + i, `feat: change ${seed}-${i}`, isAgent ? AGENT : PAT, paragraphs, isAgent ? VENDOR : undefined));
    }
    const view = pr(commits, `feat: generated ${seed}`, seed);
    const r = built(view);

    const summary = commits.map((c) => `- ${c.messageHeadline}`);
    const expected: string[] = [];
    for (const c of commits) {
      for (const line of lastParagraphLines(c)) {
        const key = line.slice(0, line.indexOf(':')).toLowerCase();
        if (CARRIED.includes(key) && !expected.includes(line)) expected.push(line);
      }
    }
    const want = expected.length > 0 ? body(...summary, '', ...expected) : body(...summary);
    assert.equal(r.body.trimEnd(), want, `seed ${seed}`);

    const known = new Set<string>(['', ...summary]);
    for (const c of commits) for (const l of `${c.messageHeadline}\n\n${c.messageBody}`.split('\n')) known.add(l);
    for (const l of r.body.split('\n')) assert.ok(known.has(l), `seed ${seed}: invented line ${JSON.stringify(l)}`);
    assert.equal(r.authorEmail, MERGER, `seed ${seed}`);
  }
});

test('REQ-HRN-023 duplicate trailer lines are compared after trailing whitespace and CR are removed', () => {
  const spaced = CLAUDE.map((l) => `${l}  \t`).join('\n');
  const c1 = commit(1, 'feat: a', AGENT, ['Description.', spaced], VENDOR);
  const c2 = commit(2, 'feat: b', AGENT, ['Description.', CLAUDE.join('\n')], VENDOR);
  c2.messageBody = c2.messageBody.replace(/\n/g, '\r\n');
  const r = built(pr([c1, c2]));
  const lines = r.body.trimEnd().split('\n').map((l) => l.replace(/\s+$/, ''));
  assert.deepEqual(lines, ['- feat: a', '- feat: b', '', ...CLAUDE]);
});

// ---- REQ-HRN-100: the squash commit's author, and commits at fault ----

test('REQ-HRN-100 an agent pull request gets the --author address as author (D7141-104)', () => {
  const r = built(pr([agentCommit(1, 'feat: a'), agentCommit(2, 'feat: b', CURSOR)]));
  assert.equal(r.authorEmail, MERGER);
});

test('REQ-HRN-100 a pull request with an agent commit and no --author asks for one', () => {
  const r = buildSquash(pr([personCommit(1, 'fix: a', PAT), agentCommit(2, 'feat: b')]), NO_AUTHOR);
  assert.equal(r.ok, false, JSON.stringify(r));
  if (r.ok) throw new Error('unreachable');
  assert.equal(r.needsAuthor, true, JSON.stringify(r));
  assert.deepEqual(r.faults, []);
});

test('REQ-HRN-100 commits at fault are reported before a missing --author', () => {
  const unattested = commit(2, 'feat: b', AGENT, ['Change.']);
  const r = buildSquash(pr([agentCommit(1, 'feat: a'), unattested]), NO_AUTHOR);
  assert.equal(r.ok, false, JSON.stringify(r));
  if (r.ok) throw new Error('unreachable');
  assert.deepEqual(faultOids(r.faults), [oid(2)]);
  assert.notEqual(r.needsAuthor, true);
});

test("REQ-HRN-100 a person's or a bot's pull request ignores --author", () => {
  assert.equal(built(pr([personCommit(1, 'fix: a', PAT)])).authorEmail, PAT);
  assert.equal(built(pr([personCommit(1, 'fix: a', PAT)]), NO_AUTHOR).authorEmail, PAT);
  assert.equal(built(pr([botCommit(2, 'chore(deps): bump a')])).authorEmail, BOT);
  assert.equal(built(pr([botCommit(2, 'chore(deps): bump a')]), NO_AUTHOR).authorEmail, BOT);
});

test('REQ-HRN-100 addresses compare without regard to case', () => {
  const person = commit(1, 'fix: a', 'Pat.Doe' + AT + 'Example.COM', ['Change.', `Signed-off-by: Fixture Person <${PAT}>`]);
  assert.equal(built(pr([person])).authorEmail.toLowerCase(), PAT);
  const agent = agentCommit(2, 'feat: b', CLAUDE, AGENT.toUpperCase());
  assert.equal(built(pr([agent])).authorEmail, MERGER);
  assert.equal(built(pr([agent]), { agentEmail: AGENT.toUpperCase(), bots: [BOT], author: MERGER }).authorEmail, MERGER);
  const bot = commit(3, 'chore(deps): bump a', BOT.toUpperCase(), ['Bump.']);
  assert.equal(built(pr([bot])).authorEmail.toLowerCase(), BOT.toLowerCase());
});

test('REQ-HRN-100 a Signed-off-by address is the text inside < and >', () => {
  const line = `Signed-off-by: ${SAM} <${PAT}>`;
  assert.equal(built(pr([commit(1, 'fix: a', PAT, ['Change.', line])])).authorEmail, PAT);
  const bySam = faulted(pr([agentCommit(1, 'feat: a'), commit(2, 'fix: b', SAM, ['Change.', line])]));
  assert.deepEqual(faultOids(bySam), [oid(2)]);
  assert.ok(hasReason(bySam, oid(2), /REQ-BLD-054/), JSON.stringify(bySam));
  const bare = faulted(pr([agentCommit(1, 'feat: a'), commit(3, 'fix: c', PAT, ['Change.', `Signed-off-by: ${PAT}`])]));
  assert.deepEqual(faultOids(bare), [oid(3)], 'a sign-off with no <address> names no address');
});

test("REQ-HRN-100 squash-body checks that gh listed every commit of the pull request", () => {
  const mismatch = checkCommitCount(250, 300);
  assert.equal(typeof mismatch, 'string', 'a mismatch is reported');
  assert.ok(mismatch !== undefined && mismatch.includes('250') && mismatch.includes('300'), String(mismatch));
  assert.equal(checkCommitCount(3, 3), undefined);
});

test("REQ-HRN-100 one person's signed-off commits get that person's address and no attestation", () => {
  // The second authors entry is a Co-authored-by name; the git author is the first.
  const c1 = commit(1, 'fix: a', PAT, ['Change.', `Signed-off-by: Fixture Person <${PAT}>`], SAM);
  const r = built(pr([c1, personCommit(2, 'fix: b', PAT)]));
  assert.equal(r.authorEmail, PAT);
  assert.equal(r.body.trimEnd(), body('- fix: a', '- fix: b', '', `Signed-off-by: Fixture Person <${PAT}>`));
  assert.ok(!/agent-attestation/i.test(r.body));
});

test("REQ-HRN-100 a mixed pull request gets the --author address and keeps the person's Signed-off-by", () => {
  const r = built(pr([personCommit(1, 'fix: a', PAT), agentCommit(2, 'feat: b')]));
  assert.equal(r.authorEmail, MERGER);
  assert.equal(r.body.trimEnd(), body('- fix: a', '- feat: b', '', `Signed-off-by: Fixture Person <${PAT}>`, ...CLAUDE));
});

test("REQ-HRN-100 one allow-listed bot's commits get the bot's address", () => {
  const r = built(pr([botCommit(1, 'chore(deps): bump a'), botCommit(2, 'chore(deps): bump b')]));
  assert.equal(r.authorEmail, BOT);
});

test('REQ-HRN-100 several people and no agent commit: every commit is at fault', () => {
  const faults = faulted(pr([personCommit(1, 'fix: a', PAT), personCommit(2, 'fix: b', SAM)]));
  assert.deepEqual(faultOids(faults), [oid(1), oid(2)].sort());
  assert.ok(faults.every((f) => f.reason.length > 0));
});

test('REQ-HRN-100 a commit with neither trailer, not by an allow-listed bot, is at fault (REQ-HRN-022)', () => {
  const bare = commit(2, 'fix: b', PAT, ['No trailers at all.']);
  const faults = faulted(pr([agentCommit(1, 'feat: a'), bare]));
  assert.deepEqual(faultOids(faults), [oid(2)]);
  assert.ok(hasReason(faults, oid(2), /REQ-HRN-022/), JSON.stringify(faults));
});

test('REQ-HRN-100 a commit with both Agent-Attestation and Signed-off-by is at fault (REQ-HRN-020)', () => {
  const both = agentCommit(2, 'feat: b', [...CLAUDE, `Signed-off-by: Fixture Person <${PAT}>`]);
  const faults = faulted(pr([agentCommit(1, 'feat: a'), both]));
  assert.deepEqual(faultOids(faults), [oid(2)]);
  assert.ok(hasReason(faults, oid(2), /REQ-HRN-020/), JSON.stringify(faults));
});

test('REQ-HRN-100 an agent-identity commit without an attestation is at fault (REQ-HRN-021)', () => {
  const unattested = commit(2, 'feat: b', AGENT, ['Change.', `Co-Authored-By: Example Model A <${VENDOR}>`]);
  const faults = faulted(pr([agentCommit(1, 'feat: a'), unattested]));
  assert.deepEqual(faultOids(faults), [oid(2)]);
  assert.ok(hasReason(faults, oid(2), /REQ-HRN-021/), JSON.stringify(faults));
});

test("REQ-HRN-100 a person's commit signed off under another address is at fault (RFC-0008 REQ-BLD-054)", () => {
  const faults = faulted(pr([agentCommit(1, 'feat: a'), personCommit(2, 'fix: b', PAT, SAM)]));
  assert.deepEqual(faultOids(faults), [oid(2)]);
  assert.ok(hasReason(faults, oid(2), /REQ-BLD-054/), JSON.stringify(faults));
});

test("REQ-HRN-100 --agent-email sets the identity of agents' own commits for the per-commit faults", () => {
  const other: SquashOptions = { agentEmail: OTHER_AGENT, bots: [BOT], author: MERGER };
  const view = pr([agentCommit(1, 'feat: a', CLAUDE, OTHER_AGENT), agentCommit(2, 'feat: b', CURSOR, OTHER_AGENT)]);
  assert.equal(built(view, other).authorEmail, MERGER);
  const faults = faulted(view);
  assert.deepEqual(faultOids(faults), [oid(1), oid(2)].sort(), 'attested commits by an address other than the default agent identity');
  const own = pr([agentCommit(3, 'feat: c')]);
  assert.deepEqual(faultOids(faulted(own, other)), [oid(3)], 'the default identity is no longer the agent');
  const unattested = pr([agentCommit(4, 'feat: d'), commit(5, 'feat: e', OTHER_AGENT, ['Change.'])]);
  assert.ok(hasReason(faulted(unattested, { ...other, agentEmail: OTHER_AGENT }), oid(5), /REQ-HRN-021/), 'REQ-HRN-021 follows --agent-email');
});

// ---- the command line ----

interface Run {
  status: number | null;
  stdout: string;
  out: string;
}

function cli(args: string[], cwd = os.tmpdir()): Run {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout ?? '', out: (r.stdout ?? '') + (r.stderr ?? '') };
}

function tmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-attest-squash-'));
}

function files(view: PrView | string) {
  const dir = tmp();
  const prJson = path.join(dir, 'pr.json');
  fs.writeFileSync(prJson, typeof view === 'string' ? view : JSON.stringify(view, null, 2));
  const bots = path.join(dir, 'bot-authors.json');
  fs.writeFileSync(bots, JSON.stringify({ version: 1, bots: [{ role: 'dependabot', author_email: BOT }] }));
  return { dir, prJson, bots, bodyFile: path.join(dir, 'squash-body.txt') };
}

function lineOf(stdout: string, key: string): string | undefined {
  return stdout.split(/\r?\n/).find((l) => l.startsWith(`${key}: `))?.slice(key.length + 2);
}

test('REQ-HRN-100 squash-body writes the body file and prints subject, author-email and head', () => {
  const view = pr([agentCommit(1, 'feat: a'), personCommit(2, 'fix: b', PAT)], 'feat: add squash merges', 42);
  const f = files(view);
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots, '--author', MERGER]);
  assert.equal(r.status, 0, r.out);
  assert.equal(lineOf(r.stdout, 'subject'), 'feat: add squash merges (#42)');
  assert.equal(lineOf(r.stdout, 'author-email'), MERGER);
  assert.equal(lineOf(r.stdout, 'head'), HEAD);
  assert.equal(fs.readFileSync(f.bodyFile, 'utf8').trimEnd(), built(view).body.trimEnd());
});

test('REQ-HRN-100 squash-body exits 2 and asks for --author when an agent pull request has none', () => {
  const f = files(pr([agentCommit(1, 'feat: a')]));
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.out, /--author/);
  assert.ok(!fs.existsSync(f.bodyFile), 'no body file without an author');
});

test("REQ-HRN-100 squash-body ignores --author for a person's pull request", () => {
  const f = files(pr([personCommit(1, 'fix: a', PAT)]));
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots, '--author', MERGER]);
  assert.equal(r.status, 0, r.out);
  assert.equal(lineOf(r.stdout, 'author-email'), PAT);
});

test('REQ-HRN-100 squash-body exits 1, names each commit at fault by short SHA and writes no file', () => {
  const f = files(pr([personCommit(1, 'fix: a', PAT), personCommit(2, 'fix: b', SAM)]));
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots]);
  assert.equal(r.status, 1, r.out);
  assert.ok(r.out.includes(oid(1).slice(0, 7)), r.out);
  assert.ok(r.out.includes(oid(2).slice(0, 7)), r.out);
  assert.ok(!fs.existsSync(f.bodyFile), 'no body file on faults');
});

test("REQ-HRN-100 squash-body --agent-email changes the identity of agents' own commits", () => {
  const f = files(pr([agentCommit(1, 'feat: a', CLAUDE, OTHER_AGENT)]));
  const base = ['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots, '--author', MERGER];
  const without = cli(base);
  assert.equal(without.status, 1, without.out);
  assert.ok(without.out.includes(oid(1).slice(0, 7)), without.out);
  assert.ok(!fs.existsSync(f.bodyFile));
  const withFlag = cli([...base, '--agent-email', OTHER_AGENT]);
  assert.equal(withFlag.status, 0, withFlag.out);
  assert.equal(lineOf(withFlag.stdout, 'author-email'), MERGER);
});

test("REQ-HRN-100 squash-body reads the bot allow-list from the repository's .github/bot-authors.json by default", () => {
  const f = files(pr([botCommit(1, 'chore(deps): bump a')]));
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson], ROOT);
  assert.equal(r.status, 0, r.out);
  assert.equal(lineOf(r.stdout, 'author-email'), BOT);
});

test('REQ-HRN-100 --help prints the usage of both commands and exits 0', () => {
  const r = cli(['--help']);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /squash-body/);
  assert.match(r.out, /check-commit/);
  assert.match(r.out, /--author/);
  assert.match(r.out, /--agent-email/);
});

test('REQ-HRN-100 squash-body usage errors exit 2', () => {
  const f = files(pr([agentCommit(1, 'feat: a')]));
  const noPr = cli(['squash-body', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots]);
  assert.equal(noPr.status, 2, noPr.out);
  assert.match(noPr.out, /usage/i);
  assert.equal(cli(['squash-body', '42', '--pr-json', f.prJson, '--bots', f.bots]).status, 2, 'no --body-file');
  assert.equal(cli(['squash-body', '42', '--body-file']).status, 2, 'an option without its value');
  assert.equal(cli(['squash-body', '42', '--body-file', f.bodyFile, '--bogus']).status, 2, 'an unknown option');
  assert.equal(cli(['no-such-command']).status, 2, 'an unknown command');
  assert.equal(cli([]).status, 2, 'no command');
  assert.ok(!fs.existsSync(f.bodyFile));
});

test('REQ-HRN-100 squash-body exits 3 when the pull request JSON cannot be read', () => {
  const f = files('this is not JSON');
  const missing = path.join(f.dir, 'missing-pr.json');
  const r = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', missing, '--bots', f.bots]);
  assert.equal(r.status, 3, r.out);
  assert.ok(r.out.includes('missing-pr.json'), r.out);
  const bad = cli(['squash-body', '42', '--body-file', f.bodyFile, '--pr-json', f.prJson, '--bots', f.bots]);
  assert.equal(bad.status, 3, bad.out);
  assert.ok(!fs.existsSync(f.bodyFile));
});
