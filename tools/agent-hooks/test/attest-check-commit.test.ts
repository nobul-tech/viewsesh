// Tests for `attest check-commit` (RFC-0007 v1.3, "Squash merges";
// REQ-HRN-101): the pure core, then the command line against throwaway git
// repositories in the OS temp directory, as corpus-guard-git.test.ts does,
// and a text check that ci.yml runs it on each push to `main`.
//
// Fixtures are synthetic: people at example.com, the agent identity
// info@nobul.tech, a noreply-shaped merging account at example.com (the
// squash author of D7141-104; never the real one), and the Dependabot
// address read at run time from the repository's own
// `.github/bot-authors.json`. Shared contract v1.1 items A to G.

import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkCommit, type CheckOptions } from '../src/attest/check-commit.ts';
import { runAttest, type AttestIo, type ProcResult } from '../src/attest/cli.ts';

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
const OPTS: CheckOptions = { agentEmail: AGENT, bots: [BOT] };
const WITH_AUTHOR: CheckOptions = { agentEmail: AGENT, bots: [BOT], author: MERGER };

const ATTESTED = [
  'Assisted-by: claude-code:example-model-a',
  'Agent-Session: 00000000-0000-4000-8000-000000000001',
  'Agent-Attestation: v=1; harness=claude-code/2.1.0; model=example-model-a; env=local; os=darwin-arm64; role=session',
  `Co-Authored-By: Example Model A <${VENDOR}>`,
].join('\n');

function message(subject: string, ...paragraphs: string[]): string {
  return [subject, ...paragraphs].join('\n\n') + '\n';
}

const AGENT_MSG = message('feat: synthetic agent change', 'Description.', ATTESTED);
const PERSON_MSG = message('fix: synthetic person change', 'Description.', `Signed-off-by: Pat Doe <${PAT}>`);
const BOT_MSG = message('chore(deps): bump a synthetic package', 'Bumps it from 1.0.0 to 1.0.1.');
const SQUASH_MSG = message(
  'feat: synthetic pull request (#42)',
  '- fix: synthetic person change\n- feat: synthetic agent change',
  `Signed-off-by: Pat Doe <${PAT}>\n${ATTESTED}`,
);
const UNATTESTED_MSG = message('feat: synthetic change', 'Description.', `Co-Authored-By: Example Model A <${VENDOR}>`);
const BARE_MSG = message('fix: synthetic change', 'No trailers at all.');
const WRONG_SIGNOFF_MSG = message('fix: synthetic change', 'Description.', `Signed-off-by: Sam Roe <${SAM}>`);

function passes(authorEmail: string, msg: string, opts: CheckOptions = OPTS): void {
  const r = checkCommit({ authorEmail, message: msg }, opts);
  assert.deepEqual(r, { ok: true, findings: [] });
}

function fails(authorEmail: string, msg: string, rule: RegExp, opts: CheckOptions = OPTS): void {
  const r = checkCommit({ authorEmail, message: msg }, opts);
  assert.equal(r.ok, false, JSON.stringify(r));
  assert.ok(r.findings.length > 0, 'at least one finding');
  assert.ok(r.findings.some((f) => rule.test(f)), `a finding names ${rule}: ${JSON.stringify(r.findings)}`);
}

// ---- the core ----

test('REQ-HRN-101 checkCommit passes an attested agent commit', () => {
  passes(AGENT, AGENT_MSG);
});

test("REQ-HRN-101 checkCommit passes a person's commit signed off under the author's address", () => {
  passes(PAT, PERSON_MSG);
});

test("REQ-HRN-101 checkCommit passes an allow-listed bot's commit with neither trailer", () => {
  passes(BOT, BOT_MSG);
});

test('REQ-HRN-101 checkCommit passes an agent squash commit carrying Signed-off-by beside its attestations', () => {
  passes(AGENT, SQUASH_MSG);
});

test('REQ-HRN-101 checkCommit fails an agent-identity commit without an attestation (REQ-HRN-021)', () => {
  fails(AGENT, UNATTESTED_MSG, /REQ-HRN-021/);
  fails(AGENT, BARE_MSG, /REQ-HRN-021/);
});

test('REQ-HRN-101 checkCommit fails an attested commit whose author is not the agent identity', () => {
  fails(PAT, AGENT_MSG, /REQ-(HRN|BLD)-\d{3}/);
});

test("REQ-HRN-101 checkCommit fails a person's commit with no or a mismatched Signed-off-by (REQ-HRN-022, REQ-BLD-054)", () => {
  fails(PAT, BARE_MSG, /REQ-HRN-022|REQ-BLD-054/);
  fails(PAT, WRONG_SIGNOFF_MSG, /REQ-HRN-022|REQ-BLD-054/);
  fails(OTHER_AGENT, BOT_MSG, /REQ-HRN-022|REQ-BLD-054/);
});

test('REQ-HRN-101 checkCommit reads trailers from the last paragraph only', () => {
  const early = message('fix: synthetic change', `Signed-off-by: Pat Doe <${PAT}>`, 'Prose after the sign-off.');
  fails(PAT, early, /REQ-HRN-022|REQ-BLD-054/);
});

test('REQ-HRN-101 checkCommit honours the agent identity it is given (--agent-email)', () => {
  const other: CheckOptions = { agentEmail: OTHER_AGENT, bots: [BOT] };
  passes(OTHER_AGENT, AGENT_MSG, other);
  fails(OTHER_AGENT, UNATTESTED_MSG, /REQ-HRN-021/, other);
  fails(AGENT, AGENT_MSG, /REQ-(HRN|BLD)-\d{3}/, other);
});

test('REQ-HRN-101 checkCommit passes an attested commit by the --author address, Signed-off-by included (D7141-104)', () => {
  passes(MERGER, AGENT_MSG, WITH_AUTHOR);
  passes(MERGER, SQUASH_MSG, WITH_AUTHOR);
  passes(AGENT, SQUASH_MSG, WITH_AUTHOR);
  fails(MERGER, SQUASH_MSG, /REQ-(HRN|BLD)-\d{3}/);
  fails(MERGER, BARE_MSG, /REQ-HRN-022|REQ-BLD-054/, WITH_AUTHOR);
  fails(PAT, AGENT_MSG, /REQ-(HRN|BLD)-\d{3}/, WITH_AUTHOR);
});

test('REQ-HRN-101 checkCommit compares addresses without regard to case', () => {
  passes(AGENT.toUpperCase(), AGENT_MSG);
  passes('Pat.Doe' + AT + 'Example.COM', PERSON_MSG);
  passes(MERGER.toUpperCase(), SQUASH_MSG, WITH_AUTHOR);
  passes(BOT.toUpperCase(), BOT_MSG);
  fails(AGENT.toUpperCase(), UNATTESTED_MSG, /REQ-HRN-021/);
});

test('REQ-HRN-101 checkCommit reads a Signed-off-by address from inside < and >', () => {
  const nameIsAnAddress = message('fix: synthetic change', 'Description.', `Signed-off-by: ${SAM} <${PAT}>`);
  passes(PAT, nameIsAnAddress);
  fails(SAM, nameIsAnAddress, /REQ-HRN-022|REQ-BLD-054/);
  fails(PAT, message('fix: synthetic change', 'Description.', `Signed-off-by: ${PAT}`), /REQ-HRN-022|REQ-BLD-054/);
});

// ---- the command line over generated git repositories ----

interface Run {
  status: number | null;
  out: string;
}

const TMP_DIRS: string[] = [];

function tmp(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}

after(() => {
  for (const dir of TMP_DIRS) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
});

function git(cwd: string, args: string[], input?: string): string {
  const r = spawnSync(
    'git',
    ['-c', 'user.name=Fixture Committer', '-c', 'user.email=committer@example.com', '-c', 'commit.gpgsign=false', ...args],
    { cwd, encoding: 'utf8', input },
  );
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function repo(): string {
  const dir = tmp('viewsesh-attest-check-');
  git(dir, ['init', '-q', '-b', 'main']);
  return dir;
}

/** Commits with the given author (the committer stays the fixture committer) and returns the SHA. */
function commitAs(dir: string, authorEmail: string, msg: string): string {
  git(dir, ['commit', '-q', '--allow-empty', '--author', `Fixture Author <${authorEmail}>`, '-F', '-'], msg);
  return git(dir, ['rev-parse', 'HEAD']);
}

function botsFile(): string {
  const p = path.join(tmp('viewsesh-attest-bots-'), 'bot-authors.json');
  fs.writeFileSync(p, JSON.stringify({ version: 1, bots: [{ role: 'dependabot', author_email: BOT }] }));
  return p;
}

function check(cwd: string, args: string[]): Run {
  const r = spawnSync(process.execPath, [CLI, 'check-commit', ...args], { cwd, encoding: 'utf8' });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

test("REQ-HRN-101 check-commit passes an agent commit, a person's signed-off commit and a bot commit", () => {
  const dir = repo();
  const bots = botsFile();
  for (const [author, msg] of [
    [AGENT, AGENT_MSG],
    [PAT, PERSON_MSG],
    [BOT, BOT_MSG],
  ]) {
    const sha = commitAs(dir, author, msg);
    const r = check(dir, [sha, '--bots', bots]);
    assert.equal(r.status, 0, `${author}: ${r.out}`);
  }
});

test('REQ-HRN-101 check-commit passes an agent squash commit carrying Signed-off-by lines', () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, SQUASH_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 0, r.out);
});

test('REQ-HRN-101 check-commit fails an agent-identity commit without an attestation, naming REQ-HRN-021', () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, UNATTESTED_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-HRN-021/);
});

test('REQ-HRN-101 check-commit fails an attested commit by a person, naming the rule', () => {
  const dir = repo();
  const sha = commitAs(dir, PAT, AGENT_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-(HRN|BLD)-\d{3}/);
});

test("REQ-HRN-101 check-commit fails a person's commit with no or a mismatched Signed-off-by", () => {
  const dir = repo();
  const bots = botsFile();
  for (const msg of [BARE_MSG, WRONG_SIGNOFF_MSG]) {
    const sha = commitAs(dir, PAT, msg);
    const r = check(dir, [sha, '--bots', bots]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /REQ-HRN-022|REQ-BLD-054/);
  }
});

test('REQ-HRN-101 check-commit honours --agent-email', () => {
  const dir = repo();
  const bots = botsFile();
  const sha = commitAs(dir, OTHER_AGENT, AGENT_MSG);
  assert.equal(check(dir, [sha, '--bots', bots]).status, 1, 'an attested commit by an address other than the default');
  const r = check(dir, [sha, '--bots', bots, '--agent-email', OTHER_AGENT]);
  assert.equal(r.status, 0, r.out);
});

test('REQ-HRN-101 check-commit --author passes a squash commit by the merging account', () => {
  const dir = repo();
  const bots = botsFile();
  const sha = commitAs(dir, MERGER, SQUASH_MSG);
  const without = check(dir, [sha, '--bots', bots]);
  assert.equal(without.status, 1, without.out);
  const r = check(dir, [sha, '--bots', bots, '--author', MERGER]);
  assert.equal(r.status, 0, r.out);
  assert.equal(check(dir, [sha, '--bots', bots, '--author']).status, 2, '--author without its value');
});

test('REQ-HRN-101 check-commit checks the named revision, not HEAD', () => {
  const dir = repo();
  const bots = botsFile();
  commitAs(dir, AGENT, UNATTESTED_MSG);
  commitAs(dir, AGENT, AGENT_MSG);
  const r = check(dir, ['HEAD~1', '--bots', bots]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-HRN-021/);
  assert.equal(check(dir, ['HEAD', '--bots', bots]).status, 0);
});

test('REQ-HRN-101 check-commit usage errors exit 2 and git failures exit 3', () => {
  const dir = repo();
  const bots = botsFile();
  commitAs(dir, AGENT, AGENT_MSG);
  const none = check(dir, []);
  assert.equal(none.status, 2, none.out);
  assert.match(none.out, /usage/i);
  assert.equal(check(dir, ['HEAD', '--bogus']).status, 2, 'an unknown option');
  assert.equal(check(dir, ['HEAD', '--agent-email']).status, 2, 'an option without its value');
  const injected = path.join(dir, 'injected');
  assert.equal(check(dir, [`--output=${injected}`, '--bots', bots]).status, 2, 'an option-like revision');
  assert.ok(!fs.existsSync(injected), 'no option reached git');
  assert.equal(check(dir, ['no-such-revision', '--bots', bots]).status, 3, 'an unknown revision');
  assert.equal(check(tmp('viewsesh-attest-norepo-'), ['HEAD', '--bots', bots]).status, 3, 'not a git repository');
});

// ---- guard branches (review 9615-12, "Removal is tested") ----

test('REQ-HRN-101 check-commit refuses an extra <rev>, an option given twice or an empty value, and takes --name=value', () => {
  const dir = repo();
  const bots = botsFile();
  const sha = commitAs(dir, MERGER, SQUASH_MSG);
  assert.equal(check(dir, [sha, '--bots', bots, `--author=${MERGER}`]).status, 0, '--author=<address>');
  assert.equal(check(dir, [sha, `--bots=${bots}`, '--author', MERGER]).status, 0, '--bots=<file>');
  for (const args of [
    [sha, 'HEAD', '--bots', bots],
    [sha, '--bots', bots, '--bots', bots],
    [sha, '--bots', bots, '--author', MERGER, `--author=${MERGER}`],
    [sha, '--bots', bots, '--author', ''],
    [sha, '--bots', bots, '--author='],
    [sha, '--bots', bots, '--agent-email='],
  ]) {
    const r = check(dir, args);
    assert.equal(r.status, 2, `${args.slice(1).join(' ')}: ${r.out}`);
  }
});

test('REQ-HRN-101 check-commit exits 3 on an unreadable or malformed bot allow-list', () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, AGENT_MSG);
  const bad = path.join(tmp('viewsesh-attest-badbots-'), 'bot-authors.json');
  for (const content of [undefined, 'not JSON', '{"bots": "none"}', '{"bots": [{"author_email": 7}]}']) {
    if (content !== undefined) fs.writeFileSync(bad, content);
    const r = check(dir, [sha, '--bots', bad]);
    assert.equal(r.status, 3, `${String(content)}: ${r.out}`);
  }
});

// ---- runAttest: check-commit in-process through its io (shared contract v1.2, item K) ----

test("REQ-HRN-101 runAttest check-commit reads the commit through its io's git and exits 3 when git fails", () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, AGENT_MSG);
  const fakeBots = path.join(os.tmpdir(), 'viewsesh-attest-fake-io', 'bot-authors.json');
  const botsJson = JSON.stringify({ version: 1, bots: [{ role: 'dependabot', author_email: BOT }] });
  const gitCalls: { args: string[]; cwd: string }[] = [];
  const out: string[] = [];
  const err: string[] = [];
  const io = (runGit: (args: string[], cwd: string) => ProcResult): AttestIo => ({
    runGh: () => ({ status: 1, stdout: '', stderr: 'fake gh: check-commit runs no gh' }),
    runGit: (args, cwd) => {
      gitCalls.push({ args: [...args], cwd });
      return runGit(args, cwd);
    },
    readFile: (p) => {
      if (p === fakeBots) return botsJson;
      throw Object.assign(new Error(`ENOENT: no such file, open '${p}'`), { code: 'ENOENT' });
    },
    writeFile: () => {
      throw new Error('check-commit writes no file');
    },
    cwd: dir,
    out: (line) => {
      out.push(line);
    },
    err: (line) => {
      err.push(line);
    },
  });
  const realGit = (args: string[], cwd: string): ProcResult => {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
    return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
  };
  assert.equal(runAttest(['check-commit', sha, '--bots', fakeBots], io(realGit)), 0, err.join('\n'));
  assert.ok(gitCalls.length > 0 && gitCalls.every((c) => c.cwd === dir), JSON.stringify(gitCalls));

  const unattested = commitAs(dir, AGENT, UNATTESTED_MSG);
  assert.equal(runAttest(['check-commit', unattested, '--bots', fakeBots], io(realGit)), 1, err.join('\n'));
  assert.match([...out, ...err].join('\n'), /REQ-HRN-021/);

  const broken = (): ProcResult => ({ status: 128, stdout: '', stderr: 'fatal: synthetic git failure' });
  assert.equal(runAttest(['check-commit', sha, '--bots', fakeBots], io(broken)), 3);
});

// ---- CI: the trailers job on a push to main ----

/** A job's lines under `jobs:`: from its `  <job>:` line to the next line indented two spaces or less. */
function jobBlock(yaml: string, job: string): string {
  const lines = yaml.split(/\r?\n/);
  const start = lines.findIndex((l) => l === `  ${job}:`);
  if (start === -1) return '';
  let end = start + 1;
  while (end < lines.length && !/^ {0,2}\S/.test(lines[end])) end++;
  return lines.slice(start, end).join('\n');
}

test("REQ-HRN-101 ci.yml's trailers job runs attest check-commit on a push to main, and ci-ok needs it", () => {
  const yaml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const trailers = jobBlock(yaml, 'trailers');
  assert.ok(trailers !== '', 'ci.yml has a trailers job');
  assert.match(trailers, /npm run attest -- check-commit/);
  assert.match(trailers, /github\.event_name == 'push'/);
  // The squash author is the pushing account's noreply address, built at run
  // time from env values, never from a tracked address (D7141-104; REQ-BLD-053).
  assert.match(trailers, /--author "\$\{?ACTOR_ID\}?\+\$\{?ACTOR\}?@users\.noreply\.github\.com"/);
  assert.match(trailers, /^\s+ACTOR_ID: \$\{\{ github\.actor_id \}\}\s*$/m);
  assert.match(trailers, /^\s+ACTOR: \$\{\{ github\.actor \}\}\s*$/m);
  for (const l of trailers.split('\n')) {
    if (/\$\{\{[^}]*github\.actor/.test(l)) assert.match(l, /^\s+[A-Z][A-Z0-9_]*: \$\{\{/, `only env: entries read github.actor: ${l}`);
  }
  const ciOk = jobBlock(yaml, 'ci-ok');
  const needs = /needs:\s*\[([^\]]*)\]/.exec(ciOk);
  assert.ok(needs !== null, 'ci-ok lists its needs');
  assert.ok(
    needs[1].split(',').map((s) => s.trim()).includes('trailers'),
    `ci-ok needs trailers: ${needs[1]}`,
  );
});
