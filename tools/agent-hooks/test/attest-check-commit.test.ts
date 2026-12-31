// Tests for `attest check-commit` (RFC-0007 v1.4, "Squash merges";
// REQ-HRN-102, which supersedes REQ-HRN-101, and RFC-0008 REQ-BLD-111 and 112;
// earlier regressions retained): the pure core, then the command line against throwaway git
// repositories in the OS temp directory, as corpus-guard-git.test.ts does,
// and a text check that ci.yml runs it on each push to `main`.
//
// Fixtures are synthetic: people at example.com, the agent identity
// info@nobul.tech, a merging account at example.com with a synthetic GitHub
// login (the squash author of D7141-104; never the real one), and the
// Dependabot address read at run time from the repository's own
// `.github/bot-authors.json`. Shared contract v1.1 items A to G; v1.3 items
// O and P (--author-login, resolved through a fake gh).

import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanGitEnv } from '../src/agy-hook.ts';
import { checkCommit, type CheckOptions } from '../src/attest/check-commit.ts';
import { runAttest, type AttestIo, type ProcResult } from '../src/attest/cli.ts';
import { buildSquash, type PrView } from '../src/attest/squash.ts';
import { parseAllTrailerBlocks, parseAttestationPairs, validateAgentAttestation, validateAssistedBy } from '../src/attest/trailers.ts';

const CLI = fileURLToPath(new URL('../src/attest/cli.ts', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const AT = '@';
const AGENT = 'info' + AT + 'nobul.tech';
const VENDOR = 'noreply' + AT + 'anthropic.com';
const PAT = 'pat.doe' + AT + 'example.com';
const SAM = 'sam.roe' + AT + 'example.com';
const OTHER_AGENT = 'agent' + AT + 'example.com';
// The merging account's commit address and GitHub login (D7141-104, contract v1.3 item O): synthetic.
const MERGER = 'merger' + AT + 'example.com';
const MERGER_LOGIN = 'example-merger';
const BOT: string = JSON.parse(fs.readFileSync(path.join(ROOT, '.github', 'bot-authors.json'), 'utf8')).bots[0].author_email;
const OPTS: CheckOptions = { agentEmail: AGENT, bots: [BOT] };
const WITH_LOGIN: CheckOptions = { agentEmail: AGENT, bots: [BOT], authorLogin: MERGER_LOGIN };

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

/** `resolvedLogin` is the GitHub login the commit's author resolves to, as cli.ts reads it from gh (item O). */
function passes(authorEmail: string, msg: string, opts: CheckOptions = OPTS, resolvedLogin?: string): void {
  const r = checkCommit({ authorEmail, message: msg, resolvedLogin }, opts);
  assert.deepEqual(r, { ok: true, findings: [] });
}

function fails(authorEmail: string, msg: string, rule: RegExp, opts: CheckOptions = OPTS, resolvedLogin?: string): void {
  const r = checkCommit({ authorEmail, message: msg, resolvedLogin }, opts);
  assert.equal(r.ok, false, JSON.stringify(r));
  assert.ok(r.findings.length > 0, 'at least one finding');
  assert.ok(
    r.findings.some((f) => rule.test(f)),
    `a finding names ${rule}: ${JSON.stringify(r.findings)}`,
  );
}

// ---- the core ----

test('REQ-HRN-102 checkCommit passes an attested agent commit', () => {
  passes(AGENT, AGENT_MSG);
});

test("REQ-HRN-102 checkCommit passes a person's commit signed off under the author's address", () => {
  passes(PAT, PERSON_MSG);
});

test("REQ-HRN-102 checkCommit passes an allow-listed bot's commit with neither trailer", () => {
  passes(BOT, BOT_MSG);
});

test('REQ-HRN-102 checkCommit passes an agent squash commit carrying Signed-off-by beside its attestations', () => {
  passes(AGENT, SQUASH_MSG);
});

test('REQ-HRN-102 checkCommit fails an agent-identity commit without an attestation (REQ-HRN-021)', () => {
  fails(AGENT, UNATTESTED_MSG, /REQ-HRN-021/);
  fails(AGENT, BARE_MSG, /REQ-HRN-021/);
});

test('REQ-HRN-102 checkCommit fails an attested commit whose author is not the agent identity', () => {
  fails(PAT, AGENT_MSG, /REQ-(HRN|BLD)-\d{3}/);
});

test("REQ-HRN-102 checkCommit fails a person's commit with no or a mismatched Signed-off-by (REQ-HRN-022, REQ-BLD-054)", () => {
  fails(PAT, BARE_MSG, /REQ-HRN-022|REQ-BLD-054/);
  fails(PAT, WRONG_SIGNOFF_MSG, /REQ-HRN-022|REQ-BLD-054/);
  fails(OTHER_AGENT, BOT_MSG, /REQ-HRN-022|REQ-BLD-054/);
});

test('REQ-HRN-102 checkCommit reads trailers from any valid trailer-block paragraph after paragraph 0 (supersedes REQ-HRN-101)', () => {
  const early = message('fix: synthetic change', `Signed-off-by: Pat Doe <${PAT}>`, 'Prose after the sign-off.');
  passes(PAT, early);
  fails(PAT, `Signed-off-by: Pat Doe <${PAT}>\n`, /REQ-HRN-022|REQ-BLD-111/);
  const urlInBlock = message('fix: synthetic change', `Signed-off-by: Pat Doe <${PAT}>\nhttps://example.com/synthetic/1`, 'Prose.');
  fails(PAT, urlInBlock, /REQ-HRN-022|REQ-BLD-111/);
});

test('REQ-HRN-102 checkCommit honours the agent identity it is given (--agent-email)', () => {
  const other: CheckOptions = { agentEmail: OTHER_AGENT, bots: [BOT] };
  passes(OTHER_AGENT, AGENT_MSG, other);
  fails(OTHER_AGENT, UNATTESTED_MSG, /REQ-HRN-021/, other);
  fails(AGENT, AGENT_MSG, /REQ-(HRN|BLD)-\d{3}/, other);
});

test('REQ-HRN-102 checkCommit passes an attested commit whose author resolves to the --author-login account, Signed-off-by included (D7141-104)', () => {
  passes(MERGER, AGENT_MSG, WITH_LOGIN, MERGER_LOGIN);
  passes(MERGER, SQUASH_MSG, WITH_LOGIN, MERGER_LOGIN);
  passes(MERGER, SQUASH_MSG, WITH_LOGIN, MERGER_LOGIN.toUpperCase());
  passes(AGENT, SQUASH_MSG, WITH_LOGIN, 'some-other-account');
  passes(AGENT, SQUASH_MSG, WITH_LOGIN);
});

test('REQ-HRN-102 checkCommit fails an attested non-agent commit unless its resolved login is the --author-login account', () => {
  fails(MERGER, SQUASH_MSG, /REQ-(HRN|BLD)-\d{3}/, WITH_LOGIN, 'some-other-account');
  fails(MERGER, SQUASH_MSG, /REQ-(HRN|BLD)-\d{3}/, WITH_LOGIN);
  fails(MERGER, SQUASH_MSG, /REQ-(HRN|BLD)-\d{3}/, OPTS, MERGER_LOGIN);
  fails(MERGER, SQUASH_MSG, /REQ-(HRN|BLD)-\d{3}/, OPTS);
});

test('REQ-HRN-102 checkCommit leaves unattested commits unaffected by --author-login', () => {
  passes(PAT, PERSON_MSG, WITH_LOGIN, MERGER_LOGIN);
  passes(BOT, BOT_MSG, WITH_LOGIN, MERGER_LOGIN);
  fails(MERGER, BARE_MSG, /REQ-HRN-022|REQ-BLD-054/, WITH_LOGIN, MERGER_LOGIN);
  fails(AGENT, UNATTESTED_MSG, /REQ-HRN-021/, WITH_LOGIN, MERGER_LOGIN);
  fails(PAT, WRONG_SIGNOFF_MSG, /REQ-HRN-022|REQ-BLD-054/, WITH_LOGIN, MERGER_LOGIN);
});

test('REQ-HRN-102 checkCommit compares addresses without regard to case', () => {
  passes(AGENT.toUpperCase(), AGENT_MSG);
  passes('Pat.Doe' + AT + 'Example.COM', PERSON_MSG);
  passes(MERGER.toUpperCase(), SQUASH_MSG, WITH_LOGIN, MERGER_LOGIN);
  passes(BOT.toUpperCase(), BOT_MSG);
  fails(AGENT.toUpperCase(), UNATTESTED_MSG, /REQ-HRN-021/);
});

test('REQ-HRN-102 checkCommit reads a Signed-off-by address from inside < and >', () => {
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
  const r = spawnSync('git', ['-c', 'user.name=Fixture Committer', '-c', 'user.email=committer@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    env: cleanGitEnv(),
    encoding: 'utf8',
    input,
  });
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
  const r = spawnSync(process.execPath, [CLI, 'check-commit', ...args], { cwd, env: cleanGitEnv(), encoding: 'utf8' });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

test("REQ-HRN-102 check-commit passes an agent commit, a person's signed-off commit and a bot commit", () => {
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

test('REQ-HRN-102 check-commit passes an agent squash commit carrying Signed-off-by lines', () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, SQUASH_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 0, r.out);
});

test('REQ-HRN-102 check-commit fails an agent-identity commit without an attestation, naming REQ-HRN-021', () => {
  const dir = repo();
  const sha = commitAs(dir, AGENT, UNATTESTED_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-HRN-021/);
});

test('REQ-HRN-102 check-commit fails an attested commit by a person, naming the rule', () => {
  const dir = repo();
  const sha = commitAs(dir, PAT, AGENT_MSG);
  const r = check(dir, [sha, '--bots', botsFile()]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-(HRN|BLD)-\d{3}/);
});

test("REQ-HRN-102 check-commit fails a person's commit with no or a mismatched Signed-off-by", () => {
  const dir = repo();
  const bots = botsFile();
  for (const msg of [BARE_MSG, WRONG_SIGNOFF_MSG]) {
    const sha = commitAs(dir, PAT, msg);
    const r = check(dir, [sha, '--bots', bots]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /REQ-HRN-022|REQ-BLD-054/);
  }
});

test('REQ-HRN-102 check-commit honours --agent-email', () => {
  const dir = repo();
  const bots = botsFile();
  const sha = commitAs(dir, OTHER_AGENT, AGENT_MSG);
  assert.equal(check(dir, [sha, '--bots', bots]).status, 1, 'an attested commit by an address other than the default');
  const r = check(dir, [sha, '--bots', bots, '--agent-email', OTHER_AGENT]);
  assert.equal(r.status, 0, r.out);
});

// ---- --author-login: GitHub resolves the commit's author (contract v1.3, item O) ----

const FAKE_BOTS = path.join(os.tmpdir(), 'viewsesh-attest-fake-io', 'bot-authors.json');
const FAKE_BOTS_JSON = JSON.stringify({ version: 1, bots: [{ role: 'dependabot', author_email: BOT }] });

function loginArgs(sha: string): string[] {
  return ['api', `repos/{owner}/{repo}/commits/${sha}`, '--jq', '.author.login'];
}

function realGitRun(args: string[], cwd: string): ProcResult {
  const r = spawnSync('git', args, { cwd, env: cleanGitEnv(), encoding: 'utf8' });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** An io over a real git repository with a fake gh; records gh calls and output. */
function loginIo(dir: string, gh: (args: string[]) => ProcResult) {
  const ghCalls: string[][] = [];
  const text: string[] = [];
  const io: AttestIo = {
    runGh: (args) => {
      ghCalls.push([...args]);
      return gh(args);
    },
    runGit: realGitRun,
    readFile: (p) => {
      if (p === FAKE_BOTS) return FAKE_BOTS_JSON;
      throw Object.assign(new Error(`ENOENT: no such file, open '${p}'`), { code: 'ENOENT' });
    },
    writeFile: () => {
      throw new Error('check-commit writes no file');
    },
    cwd: dir,
    out: (line) => {
      text.push(line);
    },
    err: (line) => {
      text.push(line);
    },
  };
  return { io, ghCalls, text: () => text.join('\n') };
}

/** A fake gh that resolves every commit's author login to `login` (stdout as gh prints it). */
function resolvesTo(stdout: string): (args: string[]) => ProcResult {
  return (args) =>
    args.length === 4 &&
    args[0] === 'api' &&
    /^repos\/\{owner\}\/\{repo\}\/commits\/[0-9a-f]{40,64}$/.test(args[1]) &&
    args[2] === '--jq' &&
    args[3] === '.author.login'
      ? { status: 0, stdout, stderr: '' }
      : { status: 1, stdout: '', stderr: `fake gh: unexpected arguments ${JSON.stringify(args)}` };
}

function checkLogin(dir: string, sha: string, gh: (args: string[]) => ProcResult, ...extra: string[]) {
  const f = loginIo(dir, gh);
  const status = runAttest(['check-commit', sha, '--bots', FAKE_BOTS, ...extra], f.io);
  return { status, ghCalls: f.ghCalls, text: f.text() };
}

test('REQ-HRN-102 check-commit --author-login passes an attested commit whose author GitHub resolves to that login, Signed-off-by included', () => {
  const dir = repo();
  const attested = commitAs(dir, MERGER, AGENT_MSG);
  const squash = commitAs(dir, MERGER, SQUASH_MSG);
  for (const sha of [attested, squash]) {
    const r = checkLogin(dir, sha, resolvesTo(`${MERGER_LOGIN}\n`), '--author-login', MERGER_LOGIN);
    assert.equal(r.status, 0, r.text);
    assert.deepEqual(r.ghCalls, [loginArgs(sha)], 'gh api repos/{owner}/{repo}/commits/<full sha> --jq .author.login');
  }
  const eq = checkLogin(dir, squash, resolvesTo(`${MERGER_LOGIN}\n`), `--author-login=${MERGER_LOGIN}`);
  assert.equal(eq.status, 0, eq.text);
});

test('REQ-HRN-102 check-commit --author-login fails an attested commit whose resolved login differs, naming the rule', () => {
  const dir = repo();
  const sha = commitAs(dir, MERGER, SQUASH_MSG);
  const r = checkLogin(dir, sha, resolvesTo('some-other-account\n'), '--author-login', MERGER_LOGIN);
  assert.equal(r.status, 1, r.text);
  assert.match(r.text, /REQ-(HRN|BLD)-\d{3}/);
});

test('REQ-HRN-102 check-commit --author-login exits 3 when gh fails or resolves no login', () => {
  const dir = repo();
  const sha = commitAs(dir, MERGER, SQUASH_MSG);
  const failing = (): ProcResult => ({ status: 1, stdout: '', stderr: 'gh: synthetic failure' });
  assert.equal(checkLogin(dir, sha, failing, '--author-login', MERGER_LOGIN).status, 3, 'gh failing');
  for (const stdout of ['', '\n', 'null\n']) {
    const r = checkLogin(dir, sha, resolvesTo(stdout), '--author-login', MERGER_LOGIN);
    assert.equal(r.status, 3, `${JSON.stringify(stdout)}: ${r.text}`);
  }
});

test('REQ-HRN-102 check-commit without --author-login passes only the agent identity, and runs no gh', () => {
  const dir = repo();
  const byMerger = checkLogin(dir, commitAs(dir, MERGER, SQUASH_MSG), resolvesTo(`${MERGER_LOGIN}\n`));
  assert.equal(byMerger.status, 1, byMerger.text);
  const byAgent = checkLogin(dir, commitAs(dir, AGENT, SQUASH_MSG), resolvesTo(`${MERGER_LOGIN}\n`));
  assert.equal(byAgent.status, 0, byAgent.text);
  assert.deepEqual([...byMerger.ghCalls, ...byAgent.ghCalls], []);
});

test('REQ-HRN-102 check-commit --author-login leaves unattested and agent-identity commits as they were, and asks gh only about other attested commits', () => {
  const dir = repo();
  const failing = (): ProcResult => ({ status: 1, stdout: '', stderr: 'gh: must not be asked' });
  const cases: [string, string, number][] = [
    [PAT, PERSON_MSG, 0],
    [BOT, BOT_MSG, 0],
    [AGENT, AGENT_MSG, 0],
    [AGENT, SQUASH_MSG, 0],
    [PAT, BARE_MSG, 1],
    [MERGER, BARE_MSG, 1],
    [AGENT, UNATTESTED_MSG, 1],
  ];
  for (const [author, msg, want] of cases) {
    const r = checkLogin(dir, commitAs(dir, author, msg), failing, '--author-login', MERGER_LOGIN);
    assert.equal(r.status, want, `${author} ${msg.split('\n')[0]}: ${r.text}`);
    assert.deepEqual(r.ghCalls, [], `${author}: no gh call`);
  }
});

test('REQ-HRN-102 check-commit no longer takes --author: it exits 2', () => {
  const dir = repo();
  const sha = commitAs(dir, MERGER, SQUASH_MSG);
  const r = check(dir, [sha, '--bots', botsFile(), '--author', MERGER]);
  assert.equal(r.status, 2, r.out);
  assert.equal(check(dir, [sha, '--bots', botsFile(), `--author=${MERGER}`]).status, 2, '--author=<address>');
});

test('REQ-HRN-102 check-commit checks the named revision, not HEAD', () => {
  const dir = repo();
  const bots = botsFile();
  commitAs(dir, AGENT, UNATTESTED_MSG);
  commitAs(dir, AGENT, AGENT_MSG);
  const r = check(dir, ['HEAD~1', '--bots', bots]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /REQ-HRN-021/);
  assert.equal(check(dir, ['HEAD', '--bots', bots]).status, 0);
});

test('REQ-HRN-102 check-commit usage errors exit 2 and git failures exit 3', () => {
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

test('REQ-HRN-102 check-commit refuses an extra <rev>, an option given twice or an empty value, and takes --name=value', () => {
  const dir = repo();
  const bots = botsFile();
  const sha = commitAs(dir, AGENT, SQUASH_MSG);
  assert.equal(check(dir, [sha, `--bots=${bots}`]).status, 0, '--bots=<file>');
  assert.equal(check(dir, [sha, '--bots', bots, `--agent-email=${AGENT}`]).status, 0, '--agent-email=<address>');
  for (const args of [
    [sha, 'HEAD', '--bots', bots],
    [sha, '--bots', bots, '--bots', bots],
    [sha, '--bots', bots, '--author-login', MERGER_LOGIN, `--author-login=${MERGER_LOGIN}`],
    [sha, '--bots', bots, '--author-login', ''],
    [sha, '--bots', bots, '--author-login='],
    [sha, '--bots', bots, '--author-login'],
    [sha, '--bots', bots, '--agent-email='],
  ]) {
    const r = check(dir, args);
    assert.equal(r.status, 2, `${args.slice(1).join(' ')}: ${r.out}`);
  }
});

test('REQ-HRN-102 check-commit exits 3 on an unreadable or malformed bot allow-list', () => {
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

test("REQ-HRN-102 runAttest check-commit reads the commit through its io's git and exits 3 when git fails", () => {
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
    const r = spawnSync('git', args, { cwd, env: cleanGitEnv(), encoding: 'utf8' });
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
  const start = lines.indexOf(`  ${job}:`);
  if (start === -1) return '';
  let end = start + 1;
  while (end < lines.length && !/^ {0,2}\S/.test(lines[end])) end++;
  return lines.slice(start, end).join('\n');
}

test("REQ-HRN-102 ci.yml's trailers job runs attest check-commit on a push to main, and ci-ok needs it", () => {
  const yaml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const trailers = jobBlock(yaml, 'trailers');
  assert.ok(trailers !== '', 'ci.yml has a trailers job');
  assert.match(trailers, /github\.event_name == 'push'/);
  // The squash author is checked by the pushing account's GitHub login, read
  // at run time from env values (D7141-104; contract v1.3 item P; REQ-BLD-053).
  const flat = trailers.replace(/\s+/g, ' ');
  assert.match(flat, /npm run attest -- check-commit "\$\{?AFTER_SHA\}?" --author-login "\$\{?ACTOR\}?"/);
  assert.match(trailers, /^\s+AFTER_SHA: \$\{\{ github\.sha \}\}\s*$/m);
  assert.match(trailers, /^\s+ACTOR: \$\{\{ github\.actor \}\}\s*$/m);
  assert.match(trailers, /^\s+GH_TOKEN: \$\{\{ github\.token \}\}\s*$/m);
  for (const l of trailers.split('\n')) {
    // `if:` conditions may use an expression; every other one is an env entry, never a run line.
    if (l.includes('${{') && !/^\s+if:/.test(l)) assert.match(l, /^\s+[A-Z][A-Z0-9_]*: \$\{\{/, `\${{ }} only in env: entries: ${l}`);
  }
  assert.ok(!yaml.includes('actor_id'), 'no actor_id in ci.yml');
  assert.ok(!yaml.includes('users.noreply'), 'no noreply address template in ci.yml');
  const ciOk = jobBlock(yaml, 'ci-ok');
  const needs = /needs:\s*\[([^\]]*)\]/.exec(ciOk);
  assert.ok(needs !== null, 'ci-ok lists its needs');
  assert.ok(
    needs[1]
      .split(',')
      .map((s) => s.trim())
      .includes('trailers'),
    `ci-ok needs trailers: ${needs[1]}`,
  );
});

// ---- RFC-0007 v1.4 REQ-HRN-102 & RFC-0008 v1.19 REQ-BLD-111, REQ-BLD-112 ----

const MERGE_APP_LOGIN = 'viewsesh-release[bot]';
const MERGE_APP_EMAIL = '99999+viewsesh-release[bot]' + AT + 'users.noreply.example.com';
const PR_AUTHOR_LOGIN = 'example-pr-author';

const COMMIT_MESSAGES_MULTI = [
  'feat: synthetic multi-commit squash (#59)',
  '',
  '* test: add synthetic red tests',
  '',
  'First commit description with https://example.com/ref/1',
  '',
  ATTESTED,
  '',
  '* feat: implement synthetic green code',
  '',
  'Second commit prose after earlier trailer block.',
  '',
  `Signed-off-by: Pat Doe <${PAT}>`,
  '',
  'Trailing prose paragraph after final trailer block.',
  '',
].join('\n');

const COMMIT_MESSAGES_AGENT_ONLY_EARLY = [
  'feat: synthetic web squash (#60)',
  '',
  '* test: red commit',
  '',
  ATTESTED,
  '',
  '* docs: trailing note without trailers',
  '',
  'Just prose here.',
  '',
].join('\n');

function mergeAppBotsJson(): string {
  return JSON.stringify({
    version: 1,
    bots: [
      { role: 'dependabot', login: 'dependabot[bot]', author_email: BOT },
      { role: 'release', login: MERGE_APP_LOGIN, author_email: MERGE_APP_EMAIL, merge_app: true },
    ],
  });
}

function customBotsIo(dir: string, botsJson: string, gh: (args: string[]) => ProcResult) {
  const ghCalls: string[][] = [];
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];
  const io: AttestIo = {
    runGh: (args) => {
      ghCalls.push([...args]);
      return gh(args);
    },
    runGit: realGitRun,
    readFile: (p) => {
      if (p === FAKE_BOTS) return botsJson;
      throw Object.assign(new Error(`ENOENT: no such file, open '${p}'`), { code: 'ENOENT' });
    },
    writeFile: () => {
      throw new Error('check-commit writes no file');
    },
    cwd: dir,
    out: (line) => {
      stdoutLines.push(line);
    },
    err: (line) => {
      stderrLines.push(line);
    },
  };
  return { io, ghCalls, stdout: () => stdoutLines.join('\n'), stderr: () => stderrLines.join('\n') };
}

test('REQ-HRN-102 parseAllTrailerBlocks collects trailers across multiple valid trailer-block paragraphs while ignoring subject and non-trailer paragraphs', () => {
  const trailers = parseAllTrailerBlocks(COMMIT_MESSAGES_MULTI.replace(/\n/g, '\r\n'));
  const keys = trailers.map((t) => t.key);
  assert.deepEqual(keys, ['Assisted-by', 'Agent-Session', 'Agent-Attestation', 'Co-Authored-By', 'Signed-off-by']);
  assert.deepEqual(parseAllTrailerBlocks('feat: title-only squash (#52)\n'), []);
  assert.deepEqual(parseAllTrailerBlocks('feat: blank body (#52)\n\n   \n\t\n'), []);
  assert.deepEqual(parseAllTrailerBlocks(`Agent-Attestation: v=1; harness=agy/1.5.28\n`), [], 'subject paragraph never holds trailers');
  const mixedUrl = message('feat: mixed', `${ATTESTED}\nhttps://example.com/not-a-trailer`);
  assert.deepEqual(parseAllTrailerBlocks(mixedUrl), [], 'paragraph containing Key:value with no space is not a trailer block');
  const continuation = message('feat: cont', `${ATTESTED}\n  indented continuation`);
  assert.deepEqual(parseAllTrailerBlocks(continuation), [], 'paragraph containing a continuation line is not a trailer block');
});

test('REQ-HRN-102 REQ-BLD-111 checkCommit accepts multi-paragraph GitHub web COMMIT_MESSAGES squash bodies', () => {
  passes(AGENT, COMMIT_MESSAGES_MULTI);
  passes(MERGER, COMMIT_MESSAGES_MULTI, WITH_LOGIN, MERGER_LOGIN);
  passes(MERGER, COMMIT_MESSAGES_AGENT_ONLY_EARLY, WITH_LOGIN, MERGER_LOGIN);
  fails(PAT, COMMIT_MESSAGES_MULTI, /REQ-HRN-102|REQ-BLD-111/);
});

test('REQ-HRN-102 REQ-BLD-111 check-commit fails loudly on blank or title-only non-bot squash bodies with RFC-0007 recovery guidance and keeps allow-listed bots exempt', () => {
  const dir = repo();
  const bots = botsFile();
  for (const [author, msg] of [
    [MERGER, 'feat: accidental mobile title-only squash (#52)\n'],
    [PAT, 'fix: blank body squash (#53)\n\n   \n'],
    [AGENT, 'feat: title-only agent commit\n'],
  ]) {
    const sha = commitAs(dir, author, msg);
    const r = check(dir, [sha, '--bots', bots]);
    assert.equal(r.status, 1, `${author}: ${r.out}`);
    assert.match(r.out, /REQ-HRN-022|REQ-HRN-021/);
    assert.match(r.out, /REQ-BLD-111/);
    assert.match(r.out, /REQ-HRN-102/);
    assert.match(r.out, /gh pr view <pr> --json commits,mergeCommit,author/);
    assert.match(r.out, /docs\/progress\.md/);
    assert.match(r.out, /COMMIT_MESSAGES/);
    assert.match(r.out, /merge\.yml/);
  }
  const botSha = commitAs(dir, BOT, 'chore(deps): title-only bot commit (#54)\n');
  const botRun = check(dir, [botSha, '--bots', bots]);
  assert.equal(botRun.status, 0, `allow-listed bot title-only commit stays exempt: ${botRun.out}`);
});

test('REQ-HRN-102 REQ-BLD-111 checkCommit accepts merge_app login via mergedPrAuthorLogin (case-insensitive), Signed-off-by included', () => {
  const mergeAppOpts: CheckOptions = {
    agentEmail: AGENT,
    bots: [BOT, MERGE_APP_EMAIL],
    authorLogin: MERGE_APP_LOGIN,
    mergeAppLogins: [MERGE_APP_LOGIN],
  };
  assert.deepEqual(
    checkCommit({ authorEmail: MERGER, message: SQUASH_MSG, resolvedLogin: PR_AUTHOR_LOGIN, mergedPrAuthorLogin: PR_AUTHOR_LOGIN.toUpperCase() }, mergeAppOpts),
    { ok: true, findings: [] },
  );
  assert.deepEqual(
    checkCommit(
      { authorEmail: MERGER, message: COMMIT_MESSAGES_MULTI, resolvedLogin: PR_AUTHOR_LOGIN, mergedPrAuthorLogin: PR_AUTHOR_LOGIN },
      { ...mergeAppOpts, authorLogin: MERGE_APP_LOGIN.toUpperCase() },
    ),
    { ok: true, findings: [] },
  );
  const wrongPrAuthor = checkCommit(
    { authorEmail: MERGER, message: SQUASH_MSG, resolvedLogin: PR_AUTHOR_LOGIN, mergedPrAuthorLogin: 'unrelated-user' },
    mergeAppOpts,
  );
  assert.equal(wrongPrAuthor.ok, false);
  assert.ok(wrongPrAuthor.findings.some((f) => /REQ-HRN-102/.test(f) && /REQ-BLD-111/.test(f)));

  const nonMergeAppOpts: CheckOptions = {
    agentEmail: AGENT,
    bots: [BOT],
    authorLogin: 'dependabot[bot]',
    mergeAppLogins: [MERGE_APP_LOGIN],
  };
  const nonMergeApp = checkCommit(
    { authorEmail: MERGER, message: SQUASH_MSG, resolvedLogin: PR_AUTHOR_LOGIN, mergedPrAuthorLogin: PR_AUTHOR_LOGIN },
    nonMergeAppOpts,
  );
  assert.equal(nonMergeApp.ok, false, 'non-merge_app bot login must not use PR-author fallback');
});

test('REQ-HRN-102 REQ-BLD-111 check-commit with merge_app queries paginated commits/<sha>/pulls and verifies merged_at and merge_commit_sha', () => {
  const dir = repo();
  const sha = commitAs(dir, MERGER, COMMIT_MESSAGES_AGENT_ONLY_EARLY);
  const botsJson = mergeAppBotsJson();
  const pullsArgs = ['api', '--paginate', `repos/{owner}/{repo}/commits/${sha}/pulls`];

  // Multi-page paginated response (`[...][...]`) where page 1 holds an unmerged/other-SHA PR and page 2 holds the merged match.
  const page1 = JSON.stringify([
    { number: 10, merged_at: null, merge_commit_sha: sha, user: { login: PR_AUTHOR_LOGIN } },
    { number: 11, merged_at: '2026-12-10T00:00:00Z', merge_commit_sha: '0'.repeat(sha.length), user: { login: PR_AUTHOR_LOGIN } },
  ]);
  const page2 = JSON.stringify([{ number: 60, merged_at: '2026-12-11T00:00:00Z', merge_commit_sha: sha, user: { login: PR_AUTHOR_LOGIN.toUpperCase() } }]);

  const okGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(sha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    if (JSON.stringify(args) === JSON.stringify(pullsArgs)) return { status: 0, stdout: `${page1}${page2}`, stderr: '' };
    return { status: 1, stdout: '', stderr: `unexpected gh args: ${JSON.stringify(args)}` };
  };
  const passRun = customBotsIo(dir, botsJson, okGh);
  const passStatus = runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], passRun.io);
  assert.equal(passStatus, 0, `${passRun.stdout()}\n${passRun.stderr()}`);
  assert.deepEqual(passRun.ghCalls, [loginArgs(sha), pullsArgs]);

  // Rejects when only an unmerged PR (merged_at: null) matches merge_commit_sha.
  const unmergedGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(sha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    if (JSON.stringify(args) === JSON.stringify(pullsArgs)) return { status: 0, stdout: page1, stderr: '' };
    return { status: 1, stdout: '', stderr: 'unexpected' };
  };
  const unmergedRun = customBotsIo(dir, botsJson, unmergedGh);
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], unmergedRun.io), 1);
  assert.match(unmergedRun.stdout(), /REQ-HRN-102/);
  assert.match(unmergedRun.stdout(), /gh pr view/);

  // Non-merge_app bot (dependabot[bot]) fails without calling /pulls.
  const nonAppRun = customBotsIo(dir, botsJson, okGh);
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', 'dependabot[bot]'], nonAppRun.io), 1);
  assert.deepEqual(nonAppRun.ghCalls, [loginArgs(sha)], 'dependabot[bot] must not trigger /pulls lookup');

  // Exits 3 when /pulls fails or returns non-JSON, or when bot-authors.json has malformed merge_app.
  const failPullsGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(sha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    return { status: 1, stdout: '', stderr: 'gh: api error' };
  };
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], customBotsIo(dir, botsJson, failPullsGh).io), 3);

  const badJsonGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(sha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    return { status: 0, stdout: 'not-json', stderr: '' };
  };
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], customBotsIo(dir, botsJson, badJsonGh).io), 3);

  const badBotsNoLogin = JSON.stringify({ version: 1, bots: [{ role: 'release', author_email: MERGE_APP_EMAIL, merge_app: true }] });
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], customBotsIo(dir, badBotsNoLogin, okGh).io), 3);

  const badBotsType = JSON.stringify({ version: 1, bots: [{ role: 'release', login: MERGE_APP_LOGIN, author_email: MERGE_APP_EMAIL, merge_app: 'yes' }] });
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], customBotsIo(dir, badBotsType, okGh).io), 3);
});

test("REQ-BLD-112 REQ-HRN-102 ci.yml's trailers job holds read-only contents: read and pull-requests: read permissions", () => {
  const yaml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const trailers = jobBlock(yaml, 'trailers');
  assert.ok(trailers !== '', 'ci.yml has a trailers job');
  assert.match(trailers, /^\s+contents:\s+read(?:\s+#.*)?\s*$/m, 'trailers holds contents: read');
  assert.match(trailers, /^\s+pull-requests:\s+read(?:\s+#.*)?\s*$/m, 'trailers holds pull-requests: read');
  assert.doesNotMatch(trailers, /:\s+write\b/, 'trailers holds no write permission');
});

test('REQ-HRN-102 REQ-BLD-111 check-commit exit 3 prints RFC-0007 internal-error recovery guidance on stderr (D40ff-008)', () => {
  const dir = repo();
  const sha = commitAs(dir, MERGER, COMMIT_MESSAGES_AGENT_ONLY_EARLY);
  const botsJson = mergeAppBotsJson();
  const failPullsGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(sha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    return { status: 1, stdout: '', stderr: 'gh: api error' };
  };
  const r = customBotsIo(dir, botsJson, failPullsGh);
  assert.equal(runAttest(['check-commit', sha, '--bots', FAKE_BOTS, '--author-login', MERGE_APP_LOGIN], r.io), 3);
  assert.match(r.stderr(), /Recovery \(RFC-0007/);
  assert.match(r.stderr(), /gh authentication/);
  assert.match(r.stderr(), /\.github\/bot-authors\.json/);
  assert.match(r.stderr(), /re-run/i);
});

test('REQ-HRN-102 REQ-BLD-055 REQ-BLD-111 repository .github/bot-authors.json defines viewsesh-bot[bot] as the sole merge_app and passes check-commit', () => {
  const liveBotsPath = path.join(ROOT, '.github', 'bot-authors.json');
  const liveBotsRaw = fs.readFileSync(liveBotsPath, 'utf8');
  const parsed = JSON.parse(liveBotsRaw) as {
    version: unknown;
    note: unknown;
    bots: Array<Record<string, unknown>>;
  };
  assert.equal(parsed.version, 1);
  assert.ok(Array.isArray(parsed.bots), 'bots is an array');

  const releaseBot = parsed.bots.find((b) => b.login === 'viewsesh-bot[bot]');
  assert.deepEqual(releaseBot, {
    role: 'release',
    login: 'viewsesh-bot[bot]',
    author_name: 'viewsesh-bot[bot]',
    author_email: '368325104+viewsesh-bot[bot]' + AT + 'users.noreply.github.com',
    merge_app: true,
  });

  const mergeApps = parsed.bots.filter((b) => b.merge_app === true);
  assert.deepEqual(
    mergeApps.map((b) => b.login),
    ['viewsesh-bot[bot]'],
    'only viewsesh-bot[bot] carries merge_app: true (never dependabot[bot])',
  );

  assert.equal(typeof parsed.note, 'string');
  assert.doesNotMatch(parsed.note as string, /joins when it is created/i, 'note reflects that the GitHub App entry is live');

  const dir = repo();
  const squashSha = commitAs(dir, MERGER, COMMIT_MESSAGES_AGENT_ONLY_EARLY);
  const pullsArgs = ['api', '--paginate', `repos/{owner}/{repo}/commits/${squashSha}/pulls`];
  const mergedPulls = JSON.stringify([{ number: 69, merged_at: '2026-12-12T00:00:00Z', merge_commit_sha: squashSha, user: { login: PR_AUTHOR_LOGIN } }]);
  const liveGh = (args: string[]): ProcResult => {
    if (JSON.stringify(args) === JSON.stringify(loginArgs(squashSha))) return { status: 0, stdout: `${PR_AUTHOR_LOGIN}\n`, stderr: '' };
    if (JSON.stringify(args) === JSON.stringify(pullsArgs)) return { status: 0, stdout: mergedPulls, stderr: '' };
    return { status: 1, stdout: '', stderr: `unexpected gh args: ${JSON.stringify(args)}` };
  };

  const appRun = customBotsIo(dir, liveBotsRaw, liveGh);
  assert.equal(
    runAttest(['check-commit', squashSha, '--bots', FAKE_BOTS, '--author-login', 'viewsesh-bot[bot]'], appRun.io),
    0,
    `${appRun.stdout()}\n${appRun.stderr()}`,
  );
  assert.deepEqual(appRun.ghCalls, [loginArgs(squashSha), pullsArgs]);

  const depRun = customBotsIo(dir, liveBotsRaw, liveGh);
  assert.equal(
    runAttest(['check-commit', squashSha, '--bots', FAKE_BOTS, '--author-login', 'dependabot[bot]'], depRun.io),
    1,
    'dependabot[bot] must not use the merge_app PR-author fallback',
  );
  assert.deepEqual(depRun.ghCalls, [loginArgs(squashSha)]);

  const releaseBotSha = commitAs(dir, '368325104+viewsesh-bot[bot]' + AT + 'users.noreply.github.com', 'chore(release): 0.1.0\n');
  const releaseBotRun = check(dir, [releaseBotSha, '--bots', liveBotsPath]);
  assert.equal(releaseBotRun.status, 0, `viewsesh-bot[bot] commit stays exempt under REQ-BLD-055: ${releaseBotRun.out}`);
});

// ---- REQ-HRN-018 trailer schema validation (Agent-Attestation & Assisted-by) ----

test('REQ-HRN-018 checkCommit validates Agent-Attestation required key-value schema (v=1, harness, model, env, os, role)', () => {
  const minimalValid = message(
    'feat: minimal valid attestation',
    'Description.',
    [
      'Assisted-by: agy:gemini-4-neon',
      'Agent-Session: 00000000-0000-4000-8000-000000000001',
      'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  passes(AGENT, minimalValid);

  const legacyHarnessAndExtension = message(
    'feat: legacy harness without version plus extension key',
    'Description.',
    [
      'Assisted-by: claude-code:claude-opus-5-5',
      'Agent-Session: 00000000-0000-4000-8000-000000000001',
      'Agent-Attestation: v=1; harness=claude-code; model=claude-opus-5-5; env=local; os=darwin-arm64; role=session; x-custom=ok',
    ].join('\n'),
  );
  passes(AGENT, legacyHarnessAndExtension);

  const malformedCases: [string, string][] = [
    ['empty value', 'Agent-Attestation: '],
    ['non key-value text', 'Agent-Attestation: bogus'],
    ['missing v', 'Agent-Attestation: harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['wrong schema version', 'Agent-Attestation: v=2; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['missing harness', 'Agent-Attestation: v=1; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['empty harness', 'Agent-Attestation: v=1; harness=; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['trailing slash harness', 'Agent-Attestation: v=1; harness=agy/; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['missing model', 'Agent-Attestation: v=1; harness=agy/1.5.28; env=local; os=darwin-arm64; role=session'],
    ['empty model', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=; env=local; os=darwin-arm64; role=session'],
    ['missing env', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; os=darwin-arm64; role=session'],
    ['invalid env enum', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=prod; os=darwin-arm64; role=session'],
    ['missing os', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; role=session'],
    ['malformed os without arch', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin; role=session'],
    ['missing role', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64'],
    ['invalid role enum', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=admin'],
    ['duplicate key', 'Agent-Attestation: v=1; v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'],
    ['trailing semicolon', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session;'],
  ];

  for (const [label, trailer] of malformedCases) {
    const msg = message(`feat: bad attestation (${label})`, 'Description.', trailer);
    fails(AGENT, msg, /REQ-HRN-018.*env=<local\|cloud\|ci>.*role=<session\|subagent>/);
  }

  // A squash commit carrying one valid attestation and one malformed attestation still fails REQ-HRN-018.
  const mixed = message('feat: mixed squash (#71)', '- one\n- two', `${ATTESTED}\nAgent-Attestation: v=1; harness=agy/1.5.28`);
  fails(AGENT, mixed, /REQ-HRN-018/);
});

test('REQ-HRN-018 checkCommit validates Assisted-by <harness>:<model> format', () => {
  const validWithTool = message(
    'feat: valid assisted-by with tool token',
    'Description.',
    [
      'Assisted-by: claude-code:example-model-a tool1',
      'Agent-Session: 00000000-0000-4000-8000-000000000001',
      'Agent-Attestation: v=1; harness=claude-code/2.1.0; model=example-model-a; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  passes(AGENT, validWithTool);

  const malformedAssistedBy = [
    'Assisted-by: ',
    'Assisted-by: claude-code',
    'Assisted-by: :example-model-a',
    'Assisted-by: claude-code:',
    'Assisted-by: claude-code / example-model-a',
    'Assisted-by: claude-code:bad/model',
  ];

  for (const line of malformedAssistedBy) {
    const msg = message(
      'feat: malformed assisted-by',
      'Description.',
      [
        line,
        'Agent-Session: 00000000-0000-4000-8000-000000000001',
        'Agent-Attestation: v=1; harness=claude-code/2.1.0; model=example-model-a; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    );
    fails(AGENT, msg, /REQ-HRN-018/);
  }
});

test('REQ-HRN-018 check-commit CLI fails loudly with RFC-0007 recovery guidance on malformed Agent-Attestation or Assisted-by trailers (D40ff-008)', () => {
  const dir = repo();
  const bots = botsFile();
  const badAttestMsg = message('feat: bad attestation', 'Description.', 'Agent-Attestation: v=2; harness=agy/1.5.28');
  const badAssistedMsg = message(
    'feat: bad assisted-by',
    'Description.',
    ['Assisted-by: missing-colon-model', 'Agent-Attestation: v=1; harness=agy/1.5.28; model=gemini-4-neon; env=local; os=darwin-arm64; role=session'].join(
      '\n',
    ),
  );

  for (const msg of [badAttestMsg, badAssistedMsg]) {
    const sha = commitAs(dir, AGENT, msg);
    const r = check(dir, [sha, '--bots', bots]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /REQ-HRN-018/);
    assert.match(r.out, /Recovery \(RFC-0007/);
    assert.match(r.out, /gh pr view <pr> --json commits,mergeCommit,author/);
    assert.match(r.out, /docs\/progress\.md/);
  }
});

// ---- REQ-HRN-108 (supersedes REQ-HRN-107): 8-harness allow-list regressions & per-paragraph subagent distinctness ----

const CANONICAL_HARNESSES = ['claude-code', 'cursor-cli', 'cursor-ide', 'codex', 'gemini-cli', 'agy', 'antigravity-app', 'copilot'] as const;
const SUB_ROOT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const SUB_CHILD_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

test('REQ-HRN-108 canonical allow-list accepts the 8 pre-opencode harness names on Agent-Attestation and Assisted-by', () => {
  for (const name of CANONICAL_HARNESSES) {
    assert.equal(
      validateAgentAttestation(`v=1; harness=${name}; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`),
      undefined,
      `bare ${name}`,
    );
    assert.equal(
      validateAgentAttestation(`v=1; harness=${name}/1.2.3; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`),
      undefined,
      `versioned ${name}/1.2.3`,
    );
    assert.equal(validateAssistedBy(`${name}:synthetic-model-medium`), undefined, `Assisted-by ${name}`);
  }

  for (const badHarness of ['antigravity/2.0', 'Antigravity/2.0', 'antigravity-app/', 'agy/', 'unknown/1.0']) {
    const err = validateAgentAttestation(`v=1; harness=${badHarness}; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`);
    assert.ok(err !== undefined, `must reject harness=${badHarness}`);
    assert.match(err, /REQ-HRN-107|antigravity-app|canonical/i, `${badHarness}: ${err}`);
  }

  for (const badAssisted of ['antigravity:synthetic-model-medium', 'antigravity-app/2.42.0:synthetic-model-medium', 'agy/1.5.28:synthetic-model-medium']) {
    const err = validateAssistedBy(badAssisted);
    assert.ok(err !== undefined, `must reject Assisted-by ${badAssisted}`);
    assert.match(err, /REQ-HRN-107|antigravity-app|canonical/i, `${badAssisted}: ${err}`);
  }

  const badCommitMsg = message(
    'feat: non-canonical harness',
    'Description.',
    [
      'Assisted-by: antigravity:synthetic-model-medium',
      `Agent-Session: ${SUB_ROOT_ID}`,
      'Agent-Attestation: v=1; harness=antigravity/2.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  const res = checkCommit({ authorEmail: AGENT, message: badCommitMsg }, OPTS);
  assert.equal(res.ok, false);
  const combined = res.findings.join('\n');
  assert.match(combined, /REQ-HRN-108/);
  for (const name of CANONICAL_HARNESSES) {
    assert.ok(combined.includes(name), `finding must list canonical harness ${name}: ${combined}`);
  }
});

test('REQ-HRN-108 rejects per-paragraph role=subagent agent == Agent-Session (case-insensitive) in checkCommit and buildSquash, while allowing distinct multi-session trailer paragraphs', () => {
  // Distinct subagent ID passes
  const distinctMsg = message(
    'feat: distinct subagent',
    'Description.',
    [
      'Assisted-by: antigravity-app:synthetic-model-medium',
      `Agent-Session: ${SUB_ROOT_ID}`,
      `Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=${SUB_CHILD_ID}`,
    ].join('\n'),
  );
  passes(AGENT, distinctMsg);

  // Same ID (same case and uppercase) fails in checkCommit naming REQ-HRN-108
  for (const collidingAgent of [SUB_ROOT_ID, SUB_ROOT_ID.toUpperCase()]) {
    const collidingMsg = message(
      'feat: colliding subagent',
      'Description.',
      [
        'Assisted-by: antigravity-app:synthetic-model-medium',
        `Agent-Session: ${SUB_ROOT_ID}`,
        `Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=${collidingAgent}`,
      ].join('\n'),
    );
    fails(AGENT, collidingMsg, /REQ-HRN-108/);
  }

  // Also rejected by buildSquash per constituent commit
  const prView: PrView = {
    number: 999,
    title: 'feat: colliding squash',
    headRefOid: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
    commits: [
      {
        oid: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
        messageHeadline: 'feat: colliding child',
        messageBody: [
          'Assisted-by: antigravity-app:synthetic-model-medium',
          `Agent-Session: ${SUB_ROOT_ID}`,
          `Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=${SUB_ROOT_ID}`,
        ].join('\n'),
        authors: [{ email: AGENT, name: 'Viewsesh Agent' }],
      },
    ],
  };
  const squashRes = buildSquash(prView, { agentEmail: AGENT, bots: [BOT], author: MERGER });
  assert.equal(squashRes.ok, false);
  if (!squashRes.ok) {
    assert.ok(
      squashRes.faults.some((f) => /REQ-HRN-108/.test(f.reason)),
      `expected REQ-HRN-108 fault: ${JSON.stringify(squashRes.faults)}`,
    );
  }

  // Multi-paragraph multi-session squash: paragraph 1 has role=session Agent-Session: SUB_CHILD_ID,
  // paragraph 2 has role=subagent agent=SUB_CHILD_ID with Agent-Session: SUB_ROOT_ID -> PASSES!
  const multiParaSquash = message(
    'feat: multi-paragraph squash (#999)',
    '- feat: first\n- feat: second',
    [
      'Assisted-by: antigravity-app:synthetic-model-medium',
      `Agent-Session: ${SUB_CHILD_ID}`,
      'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
    [
      'Assisted-by: antigravity-app:synthetic-model-medium',
      `Agent-Session: ${SUB_ROOT_ID}`,
      `Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=${SUB_CHILD_ID}`,
    ].join('\n'),
  );
  passes(AGENT, multiParaSquash);
});

test('REQ-HRN-108 rejects control/bidi chars and sanitizes P11/REQ-HRN-024 diagnostics', () => {
  const bidiMsg = message(
    'feat: bidi harness',
    'Description.',
    [
      'Assisted-by: antigravity-app:synthetic-model\u202emedium',
      `Agent-Session: ${SUB_ROOT_ID}`,
      `Agent-Attestation: v=1; harness=/Users/fixture-user/bin; model=synthetic-model\u200b; env=local; os=darwin-arm64; role=session`,
    ].join('\n'),
  );
  const r = checkCommit({ authorEmail: AGENT, message: bidiMsg }, OPTS);
  assert.equal(r.ok, false);
  const joined = r.findings.join('\n');
  assert.match(joined, /REQ-HRN-108/);
  assert.equal(joined.includes('\u202e') || joined.includes('\u200b'), false, `bidi/invisible chars must be stripped/escaped: ${joined}`);
  assert.equal(joined.includes('/Users/fixture-user/bin'), false, `path value must be redacted per P11/REQ-HRN-024: ${joined}`);
});

// ---- REQ-HRN-108 (RFC-0007 v1.10, #161, #431, D8efc-004): 9-harness allow-list, pre-trim raw validation, REQ-HRN-024 redaction, model/bounds/agent, subagent distinctness ----

const CANONICAL_HARNESSES_V10 = ['claude-code', 'cursor-cli', 'cursor-ide', 'codex', 'gemini-cli', 'agy', 'antigravity-app', 'copilot', 'opencode'] as const;
const OPENCODE_ROOT_ID = 'ses_synthetic_opencode_root_001';
const OPENCODE_CHILD_ID = 'ses_synthetic_opencode_child_002';

test('REQ-HRN-108 canonical 9-harness allow-list accepts opencode and rejects non-canonical or versioned Assisted-by names citing REQ-HRN-108 and all 9 names', () => {
  for (const name of CANONICAL_HARNESSES_V10) {
    assert.equal(
      validateAgentAttestation(`v=1; harness=${name}; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`),
      undefined,
      `bare canonical harness ${name} must pass`,
    );
    assert.equal(
      validateAgentAttestation(`v=1; harness=${name}/2.0.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`),
      undefined,
      `versioned canonical harness ${name}/2.0.0 must pass`,
    );
    assert.equal(validateAssistedBy(`${name}:synthetic-model-medium`), undefined, `bare Assisted-by ${name} must pass`);
  }

  const validOpencodeMsg = message(
    'feat: opencode v0.0 bootstrap commit',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model-medium',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session; self=harness,model',
    ].join('\n'),
  );
  passes(AGENT, validOpencodeMsg);

  for (const badHarness of ['OpenCode/2.0', 'opencode-cli/2.0', 'opencode/', 'agy/', 'antigravity/2.0', 'unknown/1.0']) {
    const err = validateAgentAttestation(`v=1; harness=${badHarness}; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session`);
    assert.ok(err !== undefined, `must reject harness=${badHarness}`);
    assert.match(err, /REQ-HRN-108/, `${badHarness}: ${err}`);
    for (const name of CANONICAL_HARNESSES_V10) {
      assert.ok(err.includes(name), `harness error for ${badHarness} must list ${name}: ${err}`);
    }
  }

  for (const badAssisted of ['OpenCode:synthetic-model', 'opencode-cli:synthetic-model', 'opencode/2.0:synthetic-model', 'agy/1.5.28:synthetic-model']) {
    const err = validateAssistedBy(badAssisted);
    assert.ok(err !== undefined, `must reject Assisted-by ${badAssisted}`);
    assert.match(err, /REQ-HRN-108/, `${badAssisted}: ${err}`);
    for (const name of CANONICAL_HARNESSES_V10) {
      assert.ok(err.includes(name), `Assisted-by error for ${badAssisted} must list ${name}: ${err}`);
    }
  }

  const dir = repo();
  const bots = botsFile();
  const badMsg = message(
    'feat: non-canonical OpenCode harness',
    'Description.',
    [
      'Assisted-by: OpenCode:synthetic-model',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      'Agent-Attestation: v=1; harness=OpenCode/2.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  const sha = commitAs(dir, AGENT, badMsg);
  const cliRes = check(dir, [sha, '--bots', bots]);
  assert.equal(cliRes.status, 1, cliRes.out);
  assert.ok(cliRes.out.includes(sha.slice(0, 12)), `CLI output must include 12-char short SHA ${sha.slice(0, 12)}: ${cliRes.out}`);
  assert.match(cliRes.out, /REQ-HRN-108/);
  for (const name of CANONICAL_HARNESSES_V10) {
    assert.ok(cliRes.out.includes(name), `CLI finding must list canonical name ${name}: ${cliRes.out}`);
  }
  assert.match(cliRes.out, /commit-msg|agy-trailers|codex-trailers/i);
});

test('REQ-HRN-108 scopes semicolon and REQ-HRN-024 checks strictly to attestation trailers, leaving non-attestation trailers untouched', () => {
  const nonAttestationExtras = message(
    'feat: non-attestation trailers with semicolons and addresses',
    'Description.',
    [
      'Refs: #1; #2',
      'X-Note: /Users/fixture-user/local-note; see ../other',
      'Assisted-by: opencode:synthetic-model-medium',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
      `Signed-off-by: Pat Doe <${PAT}>`,
      `Co-Authored-By: Example Model A <${VENDOR}>`,
    ].join('\n'),
  );
  passes(AGENT, nonAttestationExtras);

  // Semicolon inside single-value attestation trailers MUST fail citing REQ-HRN-108
  const badSessionSemi = message(
    'feat: semicolon in Agent-Session',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model-medium',
      `Agent-Session: ${OPENCODE_ROOT_ID}; injected=1`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  fails(AGENT, badSessionSemi, /REQ-HRN-108/);

  const badAssistedSemi = message(
    'feat: semicolon in Assisted-by',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model; extra',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  fails(AGENT, badAssistedSemi, /REQ-HRN-108/);
});

test('REQ-HRN-108 runs pre-trim raw safe-char validation rejecting U+FEFF, tab, CR, LF, U+061C, U+009B, U+2028, and U+2029 across all attestation trailers', () => {
  const disallowedChars: [string, string][] = [
    ['leading U+FEFF', '\uFEFF'],
    ['trailing U+FEFF', '\uFEFF'],
    ['tab', '\t'],
    ['bare CR', '\r'],
    ['embedded LF', '\n'],
    ['U+061C ALM (D65ce-015)', '\u061C'],
    ['U+009B C1 control', '\u009B'],
    ['U+2028 line separator', '\u2028'],
    ['U+2029 paragraph separator', '\u2029'],
  ];

  // validateAgentAttestation pre-trim checks (leading, trailing, and interior)
  for (const [label, ch] of disallowedChars) {
    const val = label.startsWith('leading')
      ? `${ch}v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session`
      : label.startsWith('trailing')
        ? `v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session${ch}`
        : `v=1; harness=opencode/2.0.0; model=synthetic${ch}model; env=local; os=darwin-arm64; role=session`;
    const err = validateAgentAttestation(val);
    assert.ok(err !== undefined, `validateAgentAttestation must reject ${label}`);
    assert.match(err, /REQ-HRN-108/, `${label}: ${err}`);
    assert.equal(err.includes(ch), false, `diagnostic must not echo raw ${label}: ${JSON.stringify(err)}`);
  }

  // validateAssistedBy pre-trim checks
  for (const [label, ch] of disallowedChars) {
    const val = label.startsWith('leading')
      ? `${ch}opencode:synthetic-model`
      : label.startsWith('trailing')
        ? `opencode:synthetic-model${ch}`
        : `opencode:synthetic${ch}model`;
    const err = validateAssistedBy(val);
    assert.ok(err !== undefined, `validateAssistedBy must reject ${label}`);
    assert.match(err, /REQ-HRN-108/, `${label}: ${err}`);
    assert.equal(err.includes(ch), false, `diagnostic must not echo raw ${label}: ${JSON.stringify(err)}`);
  }

  // checkCommit and buildSquash pre-trim raw checks on Agent-Session, Assisted-by, and Agent-Attestation
  const commitCases: [string, string][] = [
    [
      'Agent-Session leading U+FEFF',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: \uFEFF${OPENCODE_ROOT_ID}`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    ],
    [
      'Agent-Session trailing tab',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: ${OPENCODE_ROOT_ID}\t`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    ],
    [
      'Assisted-by U+061C',
      [
        'Assisted-by: opencode:synthetic\u061Cmodel',
        `Agent-Session: ${OPENCODE_ROOT_ID}`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    ],
    [
      'Agent-Attestation trailing U+2028',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: ${OPENCODE_ROOT_ID}`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session\u2028',
      ].join('\n'),
    ],
    [
      'Agent-Attestation C1 U+009B',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: ${OPENCODE_ROOT_ID}`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic\u009Bmodel; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    ],
  ];

  for (const [label, trailers] of commitCases) {
    const msg = message(`feat: raw char (${label})`, 'Description.', trailers);
    fails(AGENT, msg, /REQ-HRN-108/);

    const prView: PrView = {
      number: 901,
      title: `feat: squash raw char (${label})`,
      headRefOid: '1234567890abcdef1234567890abcdef12345678',
      commits: [
        {
          oid: '1234567890abcdef1234567890abcdef12345678',
          messageHeadline: `feat: raw char (${label})`,
          messageBody: trailers,
          authors: [{ email: AGENT, name: 'Viewsesh Agent' }],
        },
      ],
    };
    const sq = buildSquash(prView, { agentEmail: AGENT, bots: [BOT], author: MERGER });
    assert.equal(sq.ok, false, `buildSquash must reject ${label}`);
    if (!sq.ok) {
      assert.ok(
        sq.faults.some((f) => /REQ-HRN-108/.test(f.reason)),
        `buildSquash fault for ${label} must cite REQ-HRN-108: ${JSON.stringify(sq.faults)}`,
      );
    }
  }

  // CRLF line endings and ordinary ASCII space padding around valid attestation trailers remain accepted
  const crlfValid = [
    'feat: crlf valid opencode',
    '',
    'Assisted-by: opencode:synthetic-model   ',
    `Agent-Session:  ${OPENCODE_ROOT_ID}  `,
    'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session   ',
    '',
  ].join('\r\n');
  passes(AGENT, crlfValid);
});

test('REQ-HRN-108 REQ-HRN-024 rejects paths, emails, and dot-dot traversal across Agent-Session, Assisted-by, and Agent-Attestation (including agent= and x-*) and redacts PII', () => {
  const piiSamples = [
    `pat.doe${AT}example.com`,
    '/Users/fixture-user/repo',
    '/home/fixture-user/work',
    '/tmp/leak',
    '~/private-notes',
    'C:\\Users\\fixture-user\\model',
    'D:/workspace/secret',
    '\\\\fileserver\\share\\doc',
    '../etc/passwd',
    'foo..bar',
  ];

  for (const pii of piiSamples) {
    // Agent-Attestation x-custom extension key
    const extErr = validateAgentAttestation(`v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session; x-custom=${pii}`);
    assert.ok(extErr !== undefined, `x-custom=${pii} must fail REQ-HRN-024`);
    assert.match(extErr, /REQ-HRN-108/);
    assert.match(extErr, /\[redacted per REQ-HRN-024\]/);
    assert.equal(extErr.includes(pii), false, `must redact raw PII ${pii}: ${extErr}`);

    // Agent-Attestation agent= key on subagent
    const agentErr = validateAgentAttestation(`v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${pii}`);
    assert.ok(agentErr !== undefined, `agent=${pii} must fail REQ-HRN-024`);
    assert.match(agentErr, /REQ-HRN-108/);
    assert.match(agentErr, /\[redacted per REQ-HRN-024\]/);
    assert.equal(agentErr.includes(pii), false, `must redact raw PII ${pii}: ${agentErr}`);

    // Agent-Session in checkCommit
    const sessionMsg = message(
      'feat: pii session',
      'Description.',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: ${pii}`,
        'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      ].join('\n'),
    );
    const sessionRes = checkCommit({ authorEmail: AGENT, message: sessionMsg }, OPTS);
    assert.equal(sessionRes.ok, false, `Agent-Session ${pii} must fail`);
    const joined = sessionRes.findings.join('\n');
    assert.match(joined, /REQ-HRN-108/);
    assert.match(joined, /\[redacted per REQ-HRN-024\]/);
    assert.equal(joined.includes(pii), false, `checkCommit must redact raw PII ${pii}: ${joined}`);

    // Assisted-by in validateAssistedBy
    const assistedErr = validateAssistedBy(`opencode:${pii}`);
    assert.ok(assistedErr !== undefined, `Assisted-by opencode:${pii} must fail`);
    assert.match(assistedErr, /REQ-HRN-108/);
    assert.equal(assistedErr.includes(pii), false, `validateAssistedBy must redact raw PII ${pii}: ${assistedErr}`);
  }
});

test('REQ-HRN-108 enforces bare model token grammar (forbidding slash and auto while permitting mode=auto and colon), field length bounds, and agent= only when role=subagent', () => {
  // Valid model with colon and valid mode=auto pass
  assert.equal(
    validateAgentAttestation('v=1; harness=opencode/2.0.0; model=synthetic-model:2026-12+fast; mode=auto; env=local; os=darwin-arm64; role=session'),
    undefined,
  );
  assert.equal(validateAssistedBy('opencode:synthetic-model:2026-12+fast'), undefined);

  // Provider-prefixed <provider>/<model>, placeholder "auto" (any case), and leading punctuation fail REQ-HRN-108
  for (const badModel of ['anthropic/claude-opus-5-5', 'auto', 'AUTO', 'Auto', '-leading-dash', '.leading-dot']) {
    const attErr = validateAgentAttestation(`v=1; harness=opencode/2.0.0; model=${badModel}; env=local; os=darwin-arm64; role=session`);
    assert.ok(attErr !== undefined, `Agent-Attestation model=${badModel} must fail`);
    assert.match(attErr, /REQ-HRN-108/, `${badModel}: ${attErr}`);

    const assErr = validateAssistedBy(`opencode:${badModel}`);
    assert.ok(assErr !== undefined, `Assisted-by model=${badModel} must fail`);
    assert.match(assErr, /REQ-HRN-108/, `${badModel}: ${assErr}`);
  }

  // Exact field length bounds: 128 passes, 129 fails; Assisted-by 257 passes, 258 fails
  const max128 = 'm'.repeat(128);
  const over129 = 'm'.repeat(129);
  assert.equal(validateAgentAttestation(`v=1; harness=opencode/2.0.0; model=${max128}; env=local; os=darwin-arm64; role=session; x-note=${max128}`), undefined);
  for (const [label, line] of [
    ['model 129', `v=1; harness=opencode/2.0.0; model=${over129}; env=local; os=darwin-arm64; role=session`],
    ['x-note 129', `v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session; x-note=${over129}`],
    ['agent 129', `v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${over129}`],
  ]) {
    const err = validateAgentAttestation(line);
    assert.ok(err !== undefined, `${label} must fail`);
    assert.match(err, /REQ-HRN-108/, `${label}: ${err}`);
  }

  const maxSessionMsg = message(
    'feat: 128-char session',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model',
      `Agent-Session: ${'s'.repeat(128)}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  passes(AGENT, maxSessionMsg);

  const overSessionMsg = message(
    'feat: 129-char session',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model',
      `Agent-Session: ${'s'.repeat(129)}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
    ].join('\n'),
  );
  fails(AGENT, overSessionMsg, /REQ-HRN-108/);

  const baseAssisted = `opencode:${max128} `;
  const assisted257 = `${baseAssisted}${'t'.repeat(257 - baseAssisted.length)}`;
  assert.equal(assisted257.length, 257);
  assert.equal(validateAssistedBy(assisted257), undefined, '257-char Assisted-by must pass');
  const assisted258 = `${assisted257}t`;
  assert.equal(assisted258.length, 258);
  const err258 = validateAssistedBy(assisted258);
  assert.ok(err258 !== undefined, '258-char Assisted-by must fail');
  assert.match(err258, /REQ-HRN-108/);

  // agent= rejected whenever role !== subagent
  const sessionWithAgent = validateAgentAttestation(
    'v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session; agent=sub-1',
  );
  assert.ok(sessionWithAgent !== undefined, 'role=session with agent= must fail');
  assert.match(sessionWithAgent, /REQ-HRN-108/);
});

test('REQ-HRN-108 rejects per-paragraph role=subagent agent collision naming REQ-HRN-108 and 12-char short SHA while preserving multi-session squash paragraphs', () => {
  const distinctMsg = message(
    'feat: opencode distinct subagent',
    'Description.',
    [
      'Assisted-by: opencode:synthetic-model',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      `Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${OPENCODE_CHILD_ID}`,
    ].join('\n'),
  );
  passes(AGENT, distinctMsg);

  const dir = repo();
  const bots = botsFile();
  for (const colliding of [OPENCODE_ROOT_ID, OPENCODE_ROOT_ID.toUpperCase()]) {
    const collidingMsg = message(
      'feat: opencode colliding subagent',
      'Description.',
      [
        'Assisted-by: opencode:synthetic-model',
        `Agent-Session: ${OPENCODE_ROOT_ID}`,
        `Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${colliding}`,
      ].join('\n'),
    );
    fails(AGENT, collidingMsg, /REQ-HRN-108/);

    const sha = commitAs(dir, AGENT, collidingMsg);
    const cliRes = check(dir, [sha, '--bots', bots]);
    assert.equal(cliRes.status, 1, cliRes.out);
    assert.ok(cliRes.out.includes(sha.slice(0, 12)), `must include 12-char short SHA ${sha.slice(0, 12)}: ${cliRes.out}`);
    assert.match(cliRes.out, /REQ-HRN-108/);
    assert.match(cliRes.out, /Agent-Session/);
  }

  // buildSquash rejects constituent commit collision citing 12-char short SHA and REQ-HRN-108
  const fullOid = 'abcdef1234567890abcdef1234567890abcdef12';
  const sq = buildSquash(
    {
      number: 902,
      title: 'feat: colliding opencode squash',
      headRefOid: fullOid,
      commits: [
        {
          oid: fullOid,
          messageHeadline: 'feat: colliding opencode child',
          messageBody: [
            'Assisted-by: opencode:synthetic-model',
            `Agent-Session: ${OPENCODE_ROOT_ID}`,
            `Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${OPENCODE_ROOT_ID}`,
          ].join('\n'),
          authors: [{ email: AGENT, name: 'Viewsesh Agent' }],
        },
      ],
    },
    { agentEmail: AGENT, bots: [BOT], author: MERGER },
  );
  assert.equal(sq.ok, false);
  if (!sq.ok) {
    assert.ok(
      sq.faults.some((f) => f.oid.startsWith(fullOid.slice(0, 12)) && /REQ-HRN-108/.test(f.reason)),
      `expected 12-char SHA and REQ-HRN-108 fault: ${JSON.stringify(sq.faults)}`,
    );
  }

  // Flattened multi-Agent-Session squash-body paragraph skips cross-session collision in checkCommit
  const flattenedSquash = message(
    'feat: flattened squash (#903)',
    '- feat: root commit\n- feat: child commit',
    [
      'Assisted-by: opencode:synthetic-model',
      `Agent-Session: ${OPENCODE_CHILD_ID}`,
      'Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session',
      `Agent-Session: ${OPENCODE_ROOT_ID}`,
      `Agent-Attestation: v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=subagent; agent=${OPENCODE_CHILD_ID}`,
    ].join('\n'),
  );
  passes(AGENT, flattenedSquash);
});

test('REQ-HRN-108 rejects embedded semicolons inside Agent-Attestation key=value segments without "; " delimiter', () => {
  const badAttestations: [string, string][] = [
    ['embedded semicolon injecting extension key', 'v=1; harness=opencode/2.0.0; model=synthetic-model;x-injected=1; env=local; os=darwin-arm64; role=session'],
    ['missing space after semicolon delimiter', 'v=1;harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session'],
    ['embedded semicolon inside model value', 'v=1; harness=opencode/2.0.0; model=foo;bar; env=local; os=darwin-arm64; role=session'],
  ];

  for (const [label, bad] of badAttestations) {
    assert.equal(parseAttestationPairs(bad), undefined, `parseAttestationPairs must reject ${label}`);
    const err = validateAgentAttestation(bad);
    assert.ok(err !== undefined, `validateAgentAttestation must reject ${label}`);
    assert.match(err, /REQ-HRN-108/, `validateAgentAttestation error for ${label} must cite REQ-HRN-108: ${err}`);
    assert.match(err, /semicolon|;/i, `validateAgentAttestation error for ${label} must name disallowed semicolon: ${err}`);

    const badMsg = message(
      `feat: embedded semicolon (${label})`,
      'Description.',
      ['Assisted-by: opencode:synthetic-model', `Agent-Session: ${OPENCODE_ROOT_ID}`, `Agent-Attestation: ${bad}`].join('\n'),
    );
    fails(AGENT, badMsg, /REQ-HRN-108/);
  }

  const valid = 'v=1; harness=opencode/2.0.0; model=synthetic-model; env=local; os=darwin-arm64; role=session';
  const parsed = parseAttestationPairs(valid);
  assert.ok(parsed !== undefined, 'valid "; "-separated Agent-Attestation must parse');
  assert.equal(parsed.get('v'), '1');
  assert.equal(parsed.get('harness'), 'opencode/2.0.0');
  assert.equal(parsed.get('model'), 'synthetic-model');
  assert.equal(validateAgentAttestation(valid), undefined);

  const validMsg = message(
    'feat: valid "; "-separated opencode attestation',
    'Description.',
    ['Assisted-by: opencode:synthetic-model', `Agent-Session: ${OPENCODE_ROOT_ID}`, `Agent-Attestation: ${valid}`].join('\n'),
  );
  passes(AGENT, validMsg);
});
