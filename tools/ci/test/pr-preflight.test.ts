// Tests for `npm run pr:preflight` (tools/ci/src/pr-preflight.ts): RFC-0016
// REQ-DLV-013 (run every body- or title-reading pr.yml job locally over a
// synthetic pull_request event) and REQ-DLV-014 (parity with
// .github/workflows/pr.yml), D65ce-020. Until RFC-0016 lands, the
// specification is mission 65ce-12-2's shared contract, section 6. Every
// runPreflight test injects the runner, so no CI script runs and nothing
// reaches the network; the default revParse tests run git on a throwaway
// repository only.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import {
  buildEvent,
  checkParity,
  main,
  PREFLIGHT_JOBS,
  type PreflightDeps,
  type PreflightOptions,
  type Runner,
  type RunResult,
  runPreflight,
} from '../src/pr-preflight.ts';
import { cleanEnv, commitFiles, fixtureRepo, git, head, newBranch, REPO_ROOT, tempDir, writeFiles } from './git-fixture.ts';

const BASE_SHA = '1111111111111111111111111111111111111111';
const HEAD_SHA = '2222222222222222222222222222222222222222';
const DEV_SHA = '3333333333333333333333333333333333333333';
const TITLE = 'feat(ci): add a synthetic preflight title';
const BODY = [
  '## Summary',
  '',
  'Synthetic pull request body for the pr:preflight tests.',
  '',
  'Depends on: none',
  'Agent-Session: 00000000-0000-4000-8000-000000000000',
  '',
  '## Evidence',
  '',
  'Synthetic evidence line.',
  '',
].join('\n');

/** The root package.json scripts the preflight jobs name, as the repository defines them. */
const FIXTURE_SCRIPTS: Record<string, string> = {
  'ci:pr-metadata': 'node tools/ci/src/pr-metadata.ts',
  'ci:pr-title': 'node tools/ci/src/pr-metadata.ts --title-only',
  'ci:pr-provenance': 'node tools/ci/src/pr-metadata.ts --provenance-only',
  'ci:pr-size': 'node tools/ci/src/pr-size.ts',
  'ci:red-first': 'node tools/ci/src/red-first.ts',
  'ci:test-integrity': 'node tools/ci/src/test-integrity.ts',
  'ci:features-diff': 'node tools/ci/src/features-diff.ts',
  'ci:doc-review': 'node tools/md-lint/src/pr-review-check.ts',
  'ci:dependency-gate': 'node tools/ci/src/dependency-gate.ts',
};

/** The jobs of pr.yml that pr:preflight mirrors, in pr.yml order (pr-ok aggregates them). */
const PR_YML_JOBS = [
  'pr-base',
  'pr-title',
  'pr-provenance',
  'pr-metadata',
  'pr-size',
  'red-first',
  'test-integrity',
  'features-diff',
  'doc-review',
  'dependency-gate',
];
const JOBS_WITHOUT_NETWORK = PR_YML_JOBS.slice(0, 9);

const PASS_LINE =
  'pr:preflight: pass (pr-base, pr-title, pr-provenance, pr-metadata, pr-size, red-first, test-integrity, features-diff, doc-review); skipped: dependency-gate (pass --network to run it)';
const PASS_LINE_NETWORK =
  'pr:preflight: pass (pr-base, pr-title, pr-provenance, pr-metadata, pr-size, red-first, test-integrity, features-diff, doc-review, dependency-gate)';
const FETCH_ACTION = 'run "git fetch origin" or pass --range';

type Call = { job: string; command: string; args: string[]; cwd: string; env: NodeJS.ProcessEnv; event: string | undefined };

/** Names the pr.yml job a runner call belongs to, from the script file and its extra tokens. */
function jobOf(args: readonly string[]): string {
  const file = path.basename(args[0] ?? '');
  if (file === 'pr-metadata.ts') {
    if (args.includes('--base-only')) return 'pr-base';
    if (args.includes('--title-only')) return 'pr-title';
    if (args.includes('--provenance-only')) return 'pr-provenance';
    return 'pr-metadata';
  }
  const byFile: Record<string, string> = {
    'pr-size.ts': 'pr-size',
    'red-first.ts': 'red-first',
    'test-integrity.ts': 'test-integrity',
    'features-diff.ts': 'features-diff',
    'pr-review-check.ts': 'doc-review',
    'dependency-gate.ts': 'dependency-gate',
  };
  return byFile[file] ?? `unknown:${file}`;
}

/** A runner that records each call (and the event file as it stood then) and returns the result given for its job. */
function fakeRunner(results: Record<string, RunResult> = {}): { run: Runner; calls: Call[] } {
  const calls: Call[] = [];
  const run: Runner = (command, args, options) => {
    const job = jobOf(args);
    const eventPath = options.env.GITHUB_EVENT_PATH;
    const event = eventPath !== undefined && fs.existsSync(eventPath) ? fs.readFileSync(eventPath, 'utf8') : undefined;
    calls.push({ job, command, args: [...args], cwd: options.cwd, env: { ...options.env }, event });
    return results[job] ?? { status: 0, stdout: '', stderr: '' };
  };
  return { run, calls };
}

/** A revParse over a fixed ref table; an unknown ref throws, as git rev-parse --verify fails. */
function fakeRevParse(refs: Record<string, string>): { revParse: (root: string, ref: string) => string; roots: string[] } {
  const roots: string[] = [];
  const revParse = (root: string, ref: string): string => {
    roots.push(root);
    const sha = refs[ref];
    if (sha === undefined) throw new Error(`fatal: Needed a single revision: ${ref}`);
    return sha;
  };
  return { revParse, roots };
}

const MAIN_REFS = { 'origin/main': BASE_SHA, HEAD: HEAD_SHA };

/** A root directory holding only a package.json with `scripts`, and a body file beside it. */
function fixtureRoot(t: TestContext, scripts: Record<string, string> = FIXTURE_SCRIPTS): { root: string; bodyFile: string } {
  const root = tempDir(t, 'viewsesh-preflight-root-');
  writeFiles(root, { 'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-fixture', private: true, scripts }, null, 2)}\n` });
  const bodyDir = tempDir(t, 'viewsesh-preflight-body-');
  const bodyFile = path.join(bodyDir, 'pr-body.md');
  fs.writeFileSync(bodyFile, BODY);
  return { root, bodyFile };
}

function options(root: string, bodyFile: string, extra: Partial<PreflightOptions> = {}): PreflightOptions {
  return { root, bodyFile, title: TITLE, base: 'main', network: false, ...extra };
}

/** PreflightDeps with the contract 10.2 branch-name reader (undefined: unreadable), so these tests typecheck before and after it lands. */
type HeadRefDeps = PreflightDeps & { headRefOf?: (root: string) => string | undefined };

/** The branch name the injected reader of deps() returns, so a fixture root outside git raises no unreadable-branch warning. */
const FIXTURE_BRANCH = 'feature/fixture';

function deps(run: Runner, refs: Record<string, string> = MAIN_REFS, env?: NodeJS.ProcessEnv): PreflightDeps {
  const d: HeadRefDeps = { run, revParse: fakeRevParse(refs).revParse, headRefOf: () => FIXTURE_BRANCH };
  if (env !== undefined) d.env = env;
  return d;
}

function nonBlankLines(text: string): string[] {
  return text.split(/\r?\n/).filter((line) => line.trim() !== '');
}

function callFor(calls: Call[], job: string): Call {
  const call = calls.find((c) => c.job === job);
  assert.ok(call !== undefined, `expected a run of ${job}; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  return call;
}

function eventPathOf(call: Call): string {
  const eventPath = call.env.GITHUB_EVENT_PATH;
  assert.equal(typeof eventPath, 'string', `${call.job} gets GITHUB_EVENT_PATH`);
  return eventPath as string;
}

/** Runs `fn` with every GIT_* variable removed from process.env, so git resolves refs in the fixture, never an outer repository. */
function withoutGitEnv<T>(fn: () => T): T {
  const saved: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith('GIT_') && value !== undefined) {
      saved[key] = value;
      delete process.env[key];
    }
  }
  try {
    return fn();
  } finally {
    Object.assign(process.env, saved);
  }
}

// REQ-DLV-013: the job table.

test('REQ-DLV-013 PREFLIGHT_JOBS lists the ten pr.yml jobs with their scripts, args and flags in pr.yml order', () => {
  const table = PREFLIGHT_JOBS.map((j) => ({
    job: j.job,
    script: j.script,
    args: [...j.args],
    advisory: j.advisory === true,
    network: j.network === true,
  }));
  const range2 = ['--range', '{BASE_SHA}..{HEAD_SHA}'];
  const range3 = ['--range', '{BASE_SHA}...{HEAD_SHA}'];
  const event = ['--base', '{BASE_SHA}', '--head', '{HEAD_SHA}', '--event-file', '{EVENT_PATH}'];
  assert.deepEqual(table, [
    { job: 'pr-base', script: 'ci:pr-metadata', args: ['--base-only'], advisory: false, network: false },
    { job: 'pr-title', script: 'ci:pr-title', args: [], advisory: false, network: false },
    { job: 'pr-provenance', script: 'ci:pr-provenance', args: range2, advisory: false, network: false },
    { job: 'pr-metadata', script: 'ci:pr-metadata', args: range2, advisory: false, network: false },
    { job: 'pr-size', script: 'ci:pr-size', args: range3, advisory: true, network: false },
    { job: 'red-first', script: 'ci:red-first', args: event, advisory: false, network: false },
    { job: 'test-integrity', script: 'ci:test-integrity', args: event, advisory: false, network: false },
    { job: 'features-diff', script: 'ci:features-diff', args: event, advisory: false, network: false },
    { job: 'doc-review', script: 'ci:doc-review', args: range3, advisory: false, network: false },
    { job: 'dependency-gate', script: 'ci:dependency-gate', args: event, advisory: false, network: true },
  ]);
});

// REQ-DLV-013: which jobs run, and how.

test('REQ-DLV-013 without --network runPreflight runs the nine jobs in pr.yml order and skips dependency-gate', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = runPreflight(options(root, bodyFile), deps(run));
  assert.deepEqual(
    calls.map((c) => c.job),
    JOBS_WITHOUT_NETWORK,
  );
  assert.equal(result.code, 0);
});

test('REQ-DLV-013 with --network runPreflight also runs dependency-gate, last', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = runPreflight(options(root, bodyFile, { network: true }), deps(run));
  assert.deepEqual(
    calls.map((c) => c.job),
    PR_YML_JOBS,
  );
  assert.equal(result.code, 0);
});

test('REQ-DLV-013 each job runs node on the root-resolved script path with its extra tokens and the job args, in root', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  runPreflight(options(root, bodyFile, { network: true }), deps(run));
  assert.equal(calls.length, 10, `expected ten runs; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  const ev = eventPathOf(calls[0] as Call);
  const meta = 'tools/ci/src/pr-metadata.ts';
  const eventArgs = ['--base', BASE_SHA, '--head', HEAD_SHA, '--event-file', ev];
  const expected: [string, string, string[]][] = [
    ['pr-base', meta, ['--base-only']],
    ['pr-title', meta, ['--title-only']],
    ['pr-provenance', meta, ['--provenance-only', '--range', `${BASE_SHA}..${HEAD_SHA}`]],
    ['pr-metadata', meta, ['--range', `${BASE_SHA}..${HEAD_SHA}`]],
    ['pr-size', 'tools/ci/src/pr-size.ts', ['--range', `${BASE_SHA}...${HEAD_SHA}`]],
    ['red-first', 'tools/ci/src/red-first.ts', eventArgs],
    ['test-integrity', 'tools/ci/src/test-integrity.ts', eventArgs],
    ['features-diff', 'tools/ci/src/features-diff.ts', eventArgs],
    ['doc-review', 'tools/md-lint/src/pr-review-check.ts', ['--range', `${BASE_SHA}...${HEAD_SHA}`]],
    ['dependency-gate', 'tools/ci/src/dependency-gate.ts', eventArgs],
  ];
  for (const [job, script, rest] of expected) {
    const call = callFor(calls, job);
    assert.equal(call.command, process.execPath, `${job} runs node itself, with no shell and no npm`);
    assert.equal(path.resolve(call.args[0] ?? ''), path.resolve(root, script), `${job} script path`);
    assert.deepEqual(call.args.slice(1), rest, `${job} args`);
    assert.equal(path.resolve(call.cwd), path.resolve(root), `${job} cwd`);
  }
});

test('REQ-DLV-013 every job gets GITHUB_EVENT_PATH and GITHUB_STEP_SUMMARY in one fresh temp directory removed afterwards', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  runPreflight(options(root, bodyFile, { network: true }), deps(run));
  assert.equal(calls.length, 10, `expected ten runs; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  const eventPath = eventPathOf(calls[0] as Call);
  const dir = path.dirname(eventPath);
  assert.equal(path.basename(eventPath), 'event.json');
  assert.ok(path.basename(dir).startsWith('viewsesh-pr-preflight-'), `temp directory name: ${dir}`);
  assert.equal(path.resolve(path.dirname(dir)), path.resolve(os.tmpdir()));
  for (const call of calls) {
    assert.equal(call.env.GITHUB_EVENT_PATH, eventPath, `${call.job} GITHUB_EVENT_PATH`);
    assert.equal(path.resolve(call.env.GITHUB_STEP_SUMMARY ?? ''), path.resolve(dir, 'summary.md'), `${call.job} GITHUB_STEP_SUMMARY`);
    assert.notEqual(call.event, undefined, `${call.job} finds the event file while it runs`);
  }
  assert.equal(fs.existsSync(dir), false, 'the temp directory is removed after the run');
});

test('REQ-DLV-013 the event file holds the body file text, the title, the base ref and both SHAs', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  runPreflight(options(root, bodyFile), deps(run));
  const call = callFor(calls, 'red-first');
  assert.notEqual(call.event, undefined, 'red-first finds the event file while it runs');
  const parsed = JSON.parse(call.event as string) as { pull_request?: Record<string, unknown> };
  const pr = parsed.pull_request;
  assert.ok(pr !== undefined, 'the event has a pull_request object');
  assert.equal(pr.title, TITLE);
  assert.equal(pr.body, BODY);
  assert.equal(pr.number, null);
  assert.deepEqual(pr.user, { login: 'pr-preflight' });
  assert.deepEqual(pr.base, { ref: 'main', sha: BASE_SHA });
  const headRef = (pr.head as { ref?: unknown; sha?: unknown } | undefined)?.ref;
  assert.equal((pr.head as { sha?: unknown } | undefined)?.sha, HEAD_SHA);
  assert.equal(typeof headRef, 'string');
  assert.notEqual(headRef, '');
});

test('REQ-DLV-013 GH_TOKEN and GITHUB_TOKEN reach only dependency-gate; the rest of the caller env reaches every job', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? '',
    GH_TOKEN: 'synthetic-gh-token-value',
    GITHUB_TOKEN: 'synthetic-github-token-value',
    VIEWSESH_PREFLIGHT_PROBE: 'kept',
  };
  runPreflight(options(root, bodyFile, { network: true }), deps(run, MAIN_REFS, env));
  assert.equal(calls.length, 10, `expected ten runs; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  for (const call of calls) {
    assert.equal(call.env.VIEWSESH_PREFLIGHT_PROBE, 'kept', `${call.job} gets the caller env`);
    if (call.job === 'dependency-gate') {
      assert.equal(call.env.GH_TOKEN, 'synthetic-gh-token-value');
      assert.equal(call.env.GITHUB_TOKEN, 'synthetic-github-token-value');
    } else {
      assert.equal(call.env.GH_TOKEN, undefined, `${call.job} gets no GH_TOKEN`);
      assert.equal(call.env.GITHUB_TOKEN, undefined, `${call.job} gets no GITHUB_TOKEN`);
    }
  }
});

// REQ-DLV-013: the range.

test('REQ-DLV-013 the default range resolves origin/main and HEAD in root, and --base dev resolves origin/dev', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const main1 = fakeRunner();
  const refs = fakeRevParse(MAIN_REFS);
  const r1 = runPreflight(options(root, bodyFile), { run: main1.run, revParse: refs.revParse });
  assert.equal(r1.code, 0);
  assert.deepEqual(callFor(main1.calls, 'pr-metadata').args.slice(1), ['--range', `${BASE_SHA}..${HEAD_SHA}`]);
  assert.ok(refs.roots.length > 0, 'revParse is called');
  for (const r of refs.roots) assert.equal(path.resolve(r), path.resolve(root), 'revParse gets the root');

  const dev = fakeRunner();
  const r2 = runPreflight(options(root, bodyFile, { base: 'dev' }), deps(dev.run, { 'origin/dev': DEV_SHA, HEAD: HEAD_SHA }));
  assert.equal(r2.code, 0, r2.stderr);
  assert.deepEqual(callFor(dev.calls, 'pr-metadata').args.slice(1), ['--range', `${DEV_SHA}..${HEAD_SHA}`]);
  assert.deepEqual(callFor(dev.calls, 'pr-size').args.slice(1), ['--range', `${DEV_SHA}...${HEAD_SHA}`]);
  const ev = JSON.parse(callFor(dev.calls, 'red-first').event ?? '{}') as { pull_request?: { base?: unknown } };
  assert.deepEqual(ev.pull_request?.base, { ref: 'dev', sha: DEV_SHA });
});

test('REQ-DLV-013 --range A..B and --range A...B both resolve A and B', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const refs = { 'synthetic-base': BASE_SHA, 'synthetic-head': HEAD_SHA };
  for (const range of ['synthetic-base..synthetic-head', 'synthetic-base...synthetic-head']) {
    const { run, calls } = fakeRunner();
    const result = runPreflight(options(root, bodyFile, { range }), deps(run, refs));
    assert.equal(result.code, 0, `${range}: ${result.stderr}`);
    assert.deepEqual(callFor(calls, 'pr-metadata').args.slice(1), ['--range', `${BASE_SHA}..${HEAD_SHA}`], range);
    assert.deepEqual(callFor(calls, 'doc-review').args.slice(1), ['--range', `${BASE_SHA}...${HEAD_SHA}`], range);
  }
});

// REQ-DLV-013: results.

test('REQ-DLV-013 failing jobs are reported by job with prefixed lines and one summary line, exit 1, and every later job still runs', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner({
    'pr-title': { status: 1, stdout: '', stderr: 'pr-title: the title is not a Conventional Commit\n' },
    'pr-metadata': { status: 0, stdout: 'pr-metadata: ok\n', stderr: '' },
    'doc-review': { status: 1, stdout: 'doc-review: no verdict for README.md\n\n', stderr: 'doc-review: see the Doc review section\n' },
  });
  const result = runPreflight(options(root, bodyFile), deps(run));
  assert.equal(result.code, 1);
  assert.deepEqual(nonBlankLines(result.stderr), [
    '[pr-title] pr-title: the title is not a Conventional Commit',
    '[doc-review] doc-review: see the Doc review section',
    '[doc-review] doc-review: no verdict for README.md',
    'pr:preflight: 2 job(s) failed: pr-title, doc-review. Fix the PR body, title or branch and re-run npm run pr:preflight.',
  ]);
  assert.deepEqual(
    calls.map((c) => c.job),
    JOBS_WITHOUT_NETWORK,
  );
  assert.equal(fs.existsSync(path.dirname(eventPathOf(calls[0] as Call))), false, 'the temp directory is removed after a failed run');
});

test('REQ-DLV-013 a pass without --network prints exactly one line naming the jobs run and the skipped dependency-gate, exit 0', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = runPreflight(options(root, bodyFile), deps(run));
  assert.deepEqual(nonBlankLines(result.stdout), [PASS_LINE]);
  assert.equal(result.code, 0);
  assert.equal(calls.length, 9);
});

test('REQ-DLV-013 a pass with --network prints exactly one line naming all ten jobs, exit 0', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run } = fakeRunner();
  const result = runPreflight(options(root, bodyFile, { network: true }), deps(run));
  assert.deepEqual(nonBlankLines(result.stdout), [PASS_LINE_NETWORK]);
  assert.equal(result.code, 0);
});

test('REQ-DLV-013 the advisory pr-size job never fails and its NON-BLOCKING lines go to stderr prefixed [pr-size]', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const notice = 'NON-BLOCKING: 1,900 changed lines exceed the 1,500-line soft threshold';
  const { run } = fakeRunner({ 'pr-size': { status: 1, stdout: `${notice}\n`, stderr: '' } });
  const result = runPreflight(options(root, bodyFile), deps(run));
  assert.deepEqual(nonBlankLines(result.stdout), [PASS_LINE]);
  assert.ok(nonBlankLines(result.stderr).includes(`[pr-size] ${notice}`), `stderr: ${result.stderr}`);
  assert.equal(result.code, 0);
});

// REQ-DLV-013: internal errors.

test('REQ-DLV-013 an unresolvable ref exits 3 with the fetch action and runs no job', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = runPreflight(options(root, bodyFile), deps(run, { HEAD: HEAD_SHA }));
  assert.equal(result.code, 3);
  assert.ok(result.stderr.includes(FETCH_ACTION), `stderr: ${result.stderr}`);
  assert.deepEqual(calls, []);
});

test('REQ-DLV-013 the default revParse resolves the range with git in the root repository', (t) => {
  const repo = fixtureRepo(t, {
    'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-fixture', private: true, scripts: FIXTURE_SCRIPTS }, null, 2)}\n`,
  });
  const first = head(repo);
  const second = commitFiles(repo, { 'notes.txt': 'second commit\n' }, 'second');
  const { bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = withoutGitEnv(() => runPreflight(options(repo, bodyFile, { range: 'HEAD~1...HEAD' }), { run }));
  assert.equal(result.code, 0, result.stderr);
  assert.deepEqual(callFor(calls, 'pr-metadata').args.slice(1), ['--range', `${first}..${second}`]);
});

test('REQ-DLV-013 the default revParse exits 3 with the fetch action when origin/main is missing', (t) => {
  const repo = fixtureRepo(t, {
    'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-fixture', private: true, scripts: FIXTURE_SCRIPTS }, null, 2)}\n`,
  });
  const { bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const result = withoutGitEnv(() => runPreflight(options(repo, bodyFile), { run }));
  assert.equal(result.code, 3);
  assert.ok(result.stderr.includes(FETCH_ACTION), `stderr: ${result.stderr}`);
  assert.deepEqual(calls, []);
});

test('REQ-DLV-013 a job whose npm script is missing from package.json exits 3 naming the script', (t) => {
  const scripts = { ...FIXTURE_SCRIPTS };
  delete scripts['ci:doc-review'];
  const { root, bodyFile } = fixtureRoot(t, scripts);
  const { run } = fakeRunner();
  const result = runPreflight(options(root, bodyFile), deps(run));
  assert.equal(result.code, 3);
  assert.ok(result.stderr.includes('ci:doc-review'), `stderr: ${result.stderr}`);
});

// REQ-DLV-013: the command line.

test('REQ-DLV-013 main accepts --body-file and --pr-body-file alike', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  // The same file under both flags is one body file (contract 9.3, REQ-DLV-012).
  const flagSets: [string, string[]][] = [
    ['--body-file', ['--body-file', bodyFile]],
    ['--pr-body-file', ['--pr-body-file', bodyFile]],
    ['both flags, one path', ['--body-file', bodyFile, '--pr-body-file', bodyFile]],
  ];
  for (const [name, flags] of flagSets) {
    const { run, calls } = fakeRunner();
    const code = main([...flags, '--title', TITLE, '--root', root], deps(run));
    assert.equal(code, 0, name);
    assert.deepEqual(
      calls.map((c) => c.job),
      JOBS_WITHOUT_NETWORK,
      name,
    );
    const ev = JSON.parse(callFor(calls, 'features-diff').event ?? '{}') as { pull_request?: { body?: unknown; title?: unknown } };
    assert.equal(ev.pull_request?.body, BODY, name);
    assert.equal(ev.pull_request?.title, TITLE, name);
  }
});

test('REQ-DLV-013 main exits 2 for both body-file flags, a missing --title or a missing body file, and runs no job', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  // Both flags are a usage error only when they name different files (contract 9.3, REQ-DLV-012).
  const otherBodyFile = path.join(path.dirname(bodyFile), 'other-pr-body.md');
  fs.writeFileSync(otherBodyFile, BODY);
  const cases: [string, string[]][] = [
    ['both flags, two paths', ['--body-file', bodyFile, '--pr-body-file', otherBodyFile, '--title', TITLE, '--root', root]],
    ['no --title', ['--body-file', bodyFile, '--root', root]],
    ['no body file', ['--title', TITLE, '--root', root]],
  ];
  for (const [name, argv] of cases) {
    const { run, calls } = fakeRunner();
    assert.equal(main(argv, deps(run)), 2, name);
    assert.deepEqual(calls, [], name);
  }
});

test('REQ-DLV-013 buildEvent returns the synthetic pull_request event', () => {
  assert.deepEqual(buildEvent({ title: TITLE, body: BODY, baseRef: 'main', baseSha: BASE_SHA, headSha: HEAD_SHA, headRef: 'feature/synthetic' }), {
    pull_request: {
      title: TITLE,
      body: BODY,
      number: null,
      user: { login: 'pr-preflight' },
      base: { ref: 'main', sha: BASE_SHA },
      head: { ref: 'feature/synthetic', sha: HEAD_SHA },
    },
  });
});

// REQ-DLV-013, contract v1.1 section 9.6: --head, --range validation, the
// advisory job's exit status and token keys in any letter case.

/** PreflightOptions with the v1.1 `head` field, so these tests typecheck before and after it lands. */
type HeadOptions = PreflightOptions & { head?: string };

const FEATURE_BRANCH = 'feature/synthetic';
const RANGE_USAGE = '--range must be <A>..<B> or <A>...<B>';
const PREFLIGHT_SCRIPT = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-preflight.ts');

function headOf(call: Call): unknown {
  const ev = JSON.parse(call.event ?? '{}') as { pull_request?: { head?: unknown } };
  return ev.pull_request?.head;
}

test('REQ-DLV-013 --head sets the default range to origin/<base>...<head> and the event head.ref to the branch', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const main1 = fakeRunner();
  const opts: HeadOptions = { ...options(root, bodyFile), head: FEATURE_BRANCH };
  const r1 = runPreflight(opts, deps(main1.run, { 'origin/main': BASE_SHA, [FEATURE_BRANCH]: HEAD_SHA }));
  assert.equal(r1.code, 0, r1.stderr);
  assert.deepEqual(callFor(main1.calls, 'pr-metadata').args.slice(1), ['--range', `${BASE_SHA}..${HEAD_SHA}`]);
  assert.deepEqual(callFor(main1.calls, 'pr-size').args.slice(1), ['--range', `${BASE_SHA}...${HEAD_SHA}`]);
  assert.deepEqual(headOf(callFor(main1.calls, 'red-first')), { ref: FEATURE_BRANCH, sha: HEAD_SHA });

  const dev = fakeRunner();
  const devOpts: HeadOptions = { ...options(root, bodyFile, { base: 'dev' }), head: FEATURE_BRANCH };
  const r2 = runPreflight(devOpts, deps(dev.run, { 'origin/dev': DEV_SHA, [FEATURE_BRANCH]: HEAD_SHA }));
  assert.equal(r2.code, 0, r2.stderr);
  assert.deepEqual(callFor(dev.calls, 'pr-metadata').args.slice(1), ['--range', `${DEV_SHA}..${HEAD_SHA}`]);
  assert.deepEqual(headOf(callFor(dev.calls, 'red-first')), { ref: FEATURE_BRANCH, sha: HEAD_SHA });
});

test('REQ-DLV-013 main passes --head through: the default range ends at the branch and the event head.ref names it', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const code = main(
    ['--body-file', bodyFile, '--title', TITLE, '--root', root, '--head', FEATURE_BRANCH],
    deps(run, { 'origin/main': BASE_SHA, [FEATURE_BRANCH]: HEAD_SHA }),
  );
  assert.equal(code, 0);
  assert.deepEqual(
    calls.map((c) => c.job),
    JOBS_WITHOUT_NETWORK,
  );
  assert.deepEqual(callFor(calls, 'pr-metadata').args.slice(1), ['--range', `${BASE_SHA}..${HEAD_SHA}`]);
  assert.deepEqual(headOf(callFor(calls, 'features-diff')), { ref: FEATURE_BRANCH, sha: HEAD_SHA });
});

test('REQ-DLV-013 --range with zero or two separators or an empty side exits 2 with the --range usage message', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const ranges = [
    'synthetic-base',
    'synthetic-base...synthetic-mid...synthetic-head',
    'synthetic-base..synthetic-mid..synthetic-head',
    'synthetic-base..synthetic-mid...synthetic-head',
    '...synthetic-head',
    'synthetic-base..',
  ];
  for (const range of ranges) {
    const r = spawnSync(process.execPath, [PREFLIGHT_SCRIPT, '--body-file', bodyFile, '--title', TITLE, '--root', root, '--range', range], {
      cwd: root,
      env: cleanEnv(),
      encoding: 'utf8',
    });
    assert.equal(r.error, undefined, `${range}: pr:preflight did not run`);
    assert.equal(r.status, 2, `${range}: ${r.stdout}${r.stderr}`);
    assert.ok(r.stderr.includes(RANGE_USAGE), `${range}: stderr names the --range form: ${r.stderr}`);
  }
});

test('REQ-DLV-013 an advisory job that exits non-zero without NON-BLOCKING adds an exited line and its prefixed lines to stderr, and the run passes', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const crashed = fakeRunner({
    'pr-size': { status: 3, stdout: 'ci:pr-size: synthetic partial output\n', stderr: 'ci:pr-size: internal error: synthetic failure\n' },
  });
  const r1 = runPreflight(options(root, bodyFile), deps(crashed.run));
  assert.equal(r1.code, 0, r1.stderr);
  assert.deepEqual(nonBlankLines(r1.stdout), [PASS_LINE]);
  const lines = nonBlankLines(r1.stderr);
  for (const expected of [
    '[pr-size] advisory job exited 3',
    '[pr-size] ci:pr-size: internal error: synthetic failure',
    '[pr-size] ci:pr-size: synthetic partial output',
  ]) {
    assert.ok(lines.includes(expected), `stderr holds "${expected}": ${r1.stderr}`);
  }

  const quiet = fakeRunner({ 'pr-size': { status: 0, stdout: 'ci:pr-size: 12 changed lines\n', stderr: '' } });
  const r2 = runPreflight(options(root, bodyFile), deps(quiet.run));
  assert.equal(r2.code, 0);
  assert.equal(r2.stderr, '', 'an advisory job that exits 0 without NON-BLOCKING adds nothing');
});

test('REQ-DLV-013 GH_TOKEN and GITHUB_TOKEN keys in any letter case reach only dependency-gate', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? '',
    gh_token: 'synthetic-lower-gh-token-value',
    Github_Token: 'synthetic-mixed-github-token-value',
    VIEWSESH_PREFLIGHT_PROBE: 'kept',
  };
  runPreflight(options(root, bodyFile, { network: true }), deps(run, MAIN_REFS, env));
  assert.equal(calls.length, 10, `expected ten runs; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  for (const call of calls) {
    assert.equal(call.env.VIEWSESH_PREFLIGHT_PROBE, 'kept', `${call.job} gets the caller env`);
    const tokenKeys = Object.keys(call.env).filter((k) => ['GH_TOKEN', 'GITHUB_TOKEN'].includes(k.toUpperCase()));
    if (call.job === 'dependency-gate') {
      assert.equal(call.env.gh_token, 'synthetic-lower-gh-token-value');
      assert.equal(call.env.Github_Token, 'synthetic-mixed-github-token-value');
    } else {
      assert.deepEqual(tokenKeys, [], `${call.job} gets no token key in any letter case`);
    }
  }
});

// REQ-DLV-013, contract v1.2 sections 10.2 and 10.3: the unreadable branch
// name is reported, and jobs run without inherited GIT_* variables.

const UNREADABLE_BRANCH_WARNING =
  'pr:preflight: warning: could not read the current branch name; the event\'s head.ref is "HEAD". Pass --head <branch> to name it.';

test('REQ-DLV-013 without --head an unreadable branch name keeps head.ref HEAD and adds one warning line, leaving the exit code as it was', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const readerRoots: string[] = [];
  const unreadable = (r: string): string | undefined => {
    readerRoots.push(r);
    return undefined;
  };

  const passing = fakeRunner();
  const passDeps: HeadRefDeps = { ...deps(passing.run), headRefOf: unreadable };
  const r1 = runPreflight(options(root, bodyFile), passDeps);
  assert.deepEqual(
    nonBlankLines(r1.stderr).filter((line) => line === UNREADABLE_BRANCH_WARNING),
    [UNREADABLE_BRANCH_WARNING],
    `stderr holds the warning once: ${r1.stderr}`,
  );
  assert.equal(r1.code, 0, 'the warning leaves a passing run passing');
  assert.deepEqual(nonBlankLines(r1.stdout), [PASS_LINE]);
  assert.deepEqual(headOf(callFor(passing.calls, 'red-first')), { ref: 'HEAD', sha: HEAD_SHA });
  assert.ok(readerRoots.length > 0, 'the injected branch-name reader is called');
  for (const r of readerRoots) assert.equal(path.resolve(r), path.resolve(root), 'the branch-name reader gets the root');

  const failing = fakeRunner({ 'pr-title': { status: 1, stdout: '', stderr: 'pr-title: synthetic title defect\n' } });
  const failDeps: HeadRefDeps = { ...deps(failing.run), headRefOf: unreadable };
  const r2 = runPreflight(options(root, bodyFile), failDeps);
  assert.equal(r2.code, 1, 'the warning leaves a failing run failing');
  assert.ok(nonBlankLines(r2.stderr).includes(UNREADABLE_BRANCH_WARNING), `stderr holds the warning: ${r2.stderr}`);
});

test('REQ-DLV-013 with --head, or with a readable current branch name, no warning is added and head.ref names that branch', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const opts: HeadOptions = { ...options(root, bodyFile), head: FEATURE_BRANCH };
  const headDeps: HeadRefDeps = { ...deps(run, { 'origin/main': BASE_SHA, [FEATURE_BRANCH]: HEAD_SHA }), headRefOf: () => undefined };
  const result = runPreflight(opts, headDeps);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stderr, '', 'no warning when --head names the branch');
  assert.deepEqual(headOf(callFor(calls, 'red-first')), { ref: FEATURE_BRANCH, sha: HEAD_SHA });

  // Without --head, the injected reader's name becomes head.ref and nothing is reported.
  const named = fakeRunner();
  const namedDeps: HeadRefDeps = { ...deps(named.run), headRefOf: () => 'feature/read-name' };
  const r2 = runPreflight(options(root, bodyFile), namedDeps);
  assert.equal(r2.code, 0, r2.stderr);
  assert.equal(r2.stderr, '', 'a readable branch name raises no warning');
  assert.deepEqual(headOf(callFor(named.calls, 'red-first')), { ref: 'feature/read-name', sha: HEAD_SHA });
});

test('REQ-DLV-013 GIT_ variables of the caller env in any letter case reach no job, while the rest of the caller env reaches every job', (t) => {
  const { root, bodyFile } = fixtureRoot(t);
  const { run, calls } = fakeRunner();
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? '',
    GIT_DIR: '/synthetic/outer/.git',
    git_work_tree: '/synthetic/outer',
    Git_Index_File: '/synthetic/outer/.git/index',
    VIEWSESH_PREFLIGHT_PROBE: 'kept',
  };
  runPreflight(options(root, bodyFile, { network: true }), deps(run, MAIN_REFS, env));
  assert.equal(calls.length, 10, `expected ten runs; runs: ${calls.map((c) => c.job).join(', ') || 'none'}`);
  for (const call of calls) {
    assert.equal(call.env.VIEWSESH_PREFLIGHT_PROBE, 'kept', `${call.job} gets the caller env`);
    assert.equal(call.env.PATH, env.PATH, `${call.job} gets PATH`);
    const gitKeys = Object.keys(call.env).filter((k) => k.toUpperCase().startsWith('GIT_'));
    assert.deepEqual(gitKeys, [], `${call.job} gets no GIT_ variable`);
  }
});

// REQ-DLV-014: parity with .github/workflows/pr.yml.

const PR_YML = path.join(REPO_ROOT, '.github', 'workflows', 'pr.yml');
const EXTRA_JOB = [
  '  pr-extra:',
  '    name: pr-extra',
  '    runs-on: ubuntu-26.04',
  '    steps:',
  '      - name: Extra body check',
  '        run: npm run ci:pr-extra',
  '',
].join('\n');
const EXTRA_FINDING =
  'REQ-DLV-014: pr.yml job "pr-extra" runs "npm run ci:pr-extra" but pr:preflight does not; add it to PREFLIGHT_JOBS in tools/ci/src/pr-preflight.ts';

/** pr.yml as committed, ending in a newline so appended lines start a new line. */
function prYml(): string {
  const text = fs.readFileSync(PR_YML, 'utf8');
  return text.endsWith('\n') ? text : `${text}\n`;
}

test('REQ-DLV-014 checkParity is clean on the real pr.yml, whose ten jobs PREFLIGHT_JOBS mirrors', () => {
  assert.deepEqual(
    PREFLIGHT_JOBS.map((j) => j.job),
    PR_YML_JOBS,
  );
  assert.deepEqual(checkParity(REPO_ROOT), []);
});

test('REQ-DLV-014 a pr.yml job running an npm script pr:preflight lacks is one finding naming the job', () => {
  assert.deepEqual(checkParity(REPO_ROOT, prYml() + EXTRA_JOB), [EXTRA_FINDING]);
});

test('REQ-DLV-014 parity reports an extra job with deeper indentation or quoted keys and exempts pr-ok', () => {
  for (const [indent, quote] of [
    ['    ', ''],
    ['  ', '"'],
    ['  ', "'"],
  ] as const) {
    const job = (id: string) =>
      [`${indent}${quote}${id}${quote}:`, `${indent}    runs-on: ubuntu-latest`, `${indent}    steps:`, `${indent}      - run: npm run ci:${id}`].join('\n');
    const workflow = ['jobs:', job('pr-ok'), job('pr-extra'), ''].join('\n');
    const findings = checkParity(REPO_ROOT, workflow);
    assert.equal(findings.length, 1, workflow);
    assert.match(findings[0]!, /pr-extra/);
    assert.doesNotMatch(findings[0]!, /pr-ok/);
    assert.match(findings[0]!, /add|write|change|use |fix/i);
  }
});

// REQ-HRN-071 governs review of these reports. The cases exercise the delivery checks.
test('REQ-DLV-014 quoted run keys expose unmirrored body checks in direct and named steps', () => {
  const missed = [];
  for (const key of ['run', '"run"', "'run'"]) {
    for (const prefix of ['      - ', '      - name: Review body\n        ']) {
      for (const command of ['npm run ci:doc-review', '|\n          npm run ci:doc-review', '>\n          npm run ci:doc-review']) {
        const step = `${prefix}${key}: ${command}`;
        const job = (id: string) => `  ${id}:\n    runs-on: ubuntu-latest\n    steps:\n${step}`;
        const workflow = ['jobs:', job('pr-extra'), job('pr-ok'), ''].join('\n');
        const findings = checkParity(REPO_ROOT, workflow);
        if (findings.length === 0) {
          missed.push(step);
          continue;
        }
        assert.equal(findings.length, 1, workflow);
        const finding = findings[0]!;
        assert.match(finding, /pr-extra/);
        assert.match(finding, /ci:doc-review/);
        assert.match(finding, /add.*PREFLIGHT_JOBS/i);
        assert.doesNotMatch(finding, /pr-ok/);
      }
    }
  }
  assert.deepEqual(missed, [], 'steps skipped by checkParity');
});

/** Exercise the same workflow through the parity API and the command an author runs. */
function parityRejection(t: TestContext, workflow: string): string {
  const root = tempDir(t, 'viewsesh-parity-');
  writeFiles(root, { '.github/workflows/pr.yml': workflow });
  const findings = checkParity(root);
  const result = spawnSync(process.execPath, [PREFLIGHT_SCRIPT, '--check-parity', '--root', root], { cwd: root, env: cleanEnv(), encoding: 'utf8' });
  assert.equal(result.status, 1, `${workflow}\n${result.stdout}${result.stderr}`);
  assert.equal(findings.length, 1, workflow);
  assert.equal(result.stderr.trim(), findings[0]);
  assert.match(findings[0]!, /REQ-DLV-014.*pr\.yml/);
  return findings[0]!;
}

function titleWorkflow(separator: string, step: string): string {
  const job = (id: string) => `  ${id}${separator}\n    runs-on: ubuntu-latest\n    steps:\n      - ${step}`;
  return ['on: pull_request', 'jobs:', job('extra'), job('pr-ok'), ''].join('\n');
}

function assertUnmirroredTitle(t: TestContext, workflow: string): void {
  const finding = parityRejection(t, workflow);
  assert.match(finding, /job "extra".*ci:pr-title/);
  assert.doesNotMatch(finding, /pr-ok/);
  assert.match(finding, /add.*PREFLIGHT_JOBS|cannot parse.*write/i);
}

test('REQ-DLV-014 a space before the job colon cannot hide a title check', (t) => {
  assertUnmirroredTitle(t, titleWorkflow(':', 'run: npm run ci:pr-title'));
  assertUnmirroredTitle(t, titleWorkflow(' :', 'run: npm run ci:pr-title'));
});

test('REQ-DLV-014 a flow mapping step cannot hide a title check', (t) => {
  assertUnmirroredTitle(t, titleWorkflow(':', '{run: npm run ci:pr-title}'));
});

test('REQ-DLV-014 a flow mapping with an unknown script identifies the job and remedy', (t) => {
  const finding = parityRejection(t, titleWorkflow(':', '{run: npm run ci:unknown}'));
  assert.match(finding, /job "extra".*ci:unknown.*(?:add.*PREFLIGHT_JOBS|cannot parse.*write)/i);
});

test('REQ-DLV-014 extra whitespace between npm and run cannot hide a title check', (t) => {
  assertUnmirroredTitle(t, titleWorkflow(':', 'run: npm  run ci:pr-title'));
});

test('REQ-DLV-014 an ambiguous command in a flow step names the job and the supported form', (t) => {
  const finding = parityRejection(t, titleWorkflow(':', '{run: "npm run ci:pr-title && echo done"}'));
  assert.match(finding, /job "extra".*cannot parse.*write.*npm run <script>/i);
});

test('REQ-DLV-014 malformed YAML requires a workflow correction', (t) => {
  const finding = parityRejection(t, 'on: pull_request\njobs: [\n');
  assert.match(finding, /yaml/i);
  assert.match(finding, /\b(?:fix|repair|correct|restore|rewrite)\b/i);
});

test('REQ-DLV-014 missing or empty jobs require a workflow correction', (t) => {
  for (const jobs of ['', 'jobs: {}\n']) {
    const finding = parityRejection(t, `on: pull_request\n${jobs}`);
    assert.match(finding, /jobs/i);
    assert.match(finding, /\b(?:fix|add|define|provide|restore|write|use)\b/i);
  }
});

test('REQ-DLV-014 an unresolved jobs alias points to the YAML repair', (t) => {
  const finding = parityRejection(t, 'on: pull_request\njobs: *unknown\n');
  assert.match(finding, /cannot decode YAML/i);
  assert.match(finding, /fix .*syntax and aliases/i);
});

test('REQ-DLV-014 missing, empty or non-list steps identify the job and required list', (t) => {
  for (const spec of ['{}', '{steps: []}', '{steps: {run: npm run ci:pr-title}}']) {
    const finding = parityRejection(t, `on: pull_request\njobs: {extra: ${spec}}\n`);
    assert.match(finding, /job "extra".*missing or invalid steps/i);
    assert.match(finding, /define a non-empty steps list/i);
  }
});

test('REQ-DLV-014 a non-string run value identifies the job, step and repair', (t) => {
  const finding = parityRejection(t, 'on: pull_request\njobs: {extra: {steps: [{run: 42}]}}\n');
  assert.match(finding, /job "extra" step 1 .*invalid run value/i);
  assert.match(finding, /write a run command or use an action/i);
});

test('REQ-DLV-014 an empty run after an action identifies the second step and repair', (t) => {
  for (const value of ['""', '"  "']) {
    const finding = parityRejection(t, `on: pull_request\njobs: {extra: {steps: [{uses: ./setup}, {run: ${value}}]}}\n`);
    assert.match(finding, /job "extra" step 2 .*invalid run value/i);
    assert.match(finding, /write a run command or use an action/i);
  }
});

test('REQ-DLV-014 a pr.yml job whose args differ from PREFLIGHT_JOBS is one finding naming the job', () => {
  const original = prYml();
  const changed = original.replace(
    'run: npm run ci:doc-review -- --range "$BASE_SHA...$HEAD_SHA"',
    'run: npm run ci:doc-review -- --range "$BASE_SHA..$HEAD_SHA"',
  );
  assert.notEqual(changed, original, 'the doc-review run line was found and changed');
  const findings = checkParity(REPO_ROOT, changed);
  assert.equal(findings.length, 1, `findings: ${JSON.stringify(findings)}`);
  const match =
    /^REQ-DLV-014: pr\.yml job "doc-review" runs "npm run ci:doc-review -- (.+)" but pr:preflight runs "ci:doc-review --range \{BASE_SHA\}\.\.\.\{HEAD_SHA\}"; make PREFLIGHT_JOBS match pr\.yml$/.exec(
      findings[0] ?? '',
    );
  assert.ok(match !== null, `finding: ${findings[0]}`);
  const ymlArgs = match[1] ?? '';
  assert.ok(ymlArgs.includes('--range') && ymlArgs.includes('..') && !ymlArgs.includes('...'), `pr.yml args in the finding: ${ymlArgs}`);
});

test('REQ-DLV-014 the pr-ok aggregate job is ignored', () => {
  // A step appended to the last job, pr-ok, then a new job: only the new job is a finding.
  const prOkStep = ['      - name: Extra aggregate step', '        run: npm run ci:pr-ok-extra', ''].join('\n');
  assert.deepEqual(checkParity(REPO_ROOT, prYml() + prOkStep + EXTRA_JOB), [EXTRA_FINDING]);
});

/** The contract 9.6 finding for a pr.yml line holding `npm run` that pr:preflight cannot parse. */
function unparsableFinding(job: string, line: string): string {
  return `REQ-DLV-014: pr.yml job "${job}" runs "${line}", which pr:preflight cannot parse; write it as "npm run <script> -- <args>"`;
}

/** A pr.yml job with one step whose run text is `runLines` (a one-line `run:` or a block). */
function jobWithRun(job: string, runLines: string[]): string {
  return [`  ${job}:`, `    name: ${job}`, '    runs-on: ubuntu-26.04', '    steps:', `      - name: ${job} step`, ...runLines, ''].join('\n');
}

test('REQ-DLV-014 a run line holding npm run in another form than npm run <script> -- <args> is one finding naming the job', () => {
  const flags = 'npm run ci:pr-extra --range "$BASE_SHA..$HEAD_SHA"';
  const chained = 'npm ci && npm run ci:pr-chained';
  const text = prYml() + jobWithRun('pr-extra', [`        run: ${flags}`]) + jobWithRun('pr-chained', [`        run: ${chained}`]);
  const findings = checkParity(REPO_ROOT, text);
  assert.equal(findings.length, 2, `findings: ${JSON.stringify(findings)}`);
  // The quoted line is the trimmed pr.yml line, read as written with or without its "run:" key.
  for (const [i, job, command] of [
    [0, 'pr-extra', flags],
    [1, 'pr-chained', chained],
  ] as const) {
    const finding = findings[i] ?? '';
    assert.ok([unparsableFinding(job, `run: ${command}`), unparsableFinding(job, command)].includes(finding), `finding ${i}: ${finding}`);
  }
});

test('REQ-DLV-014 an npm run line inside a run block that pr:preflight cannot parse is one finding naming the job', () => {
  const literal = 'npm run ci:pr-block --range "$BASE_SHA..$HEAD_SHA"';
  const folded = 'npm ci && npm run ci:pr-folded';
  const text =
    prYml() +
    jobWithRun('pr-block', ['        run: |', '          echo "synthetic block step"', `          ${literal}`]) +
    jobWithRun('pr-folded', ['        run: >', `          ${folded}`]);
  assert.deepEqual(checkParity(REPO_ROOT, text), [unparsableFinding('pr-block', literal), unparsableFinding('pr-folded', folded)]);
});

test('REQ-DLV-014 a column-0 comment under jobs ends no job list: a later job running an npm script pr:preflight lacks is one finding naming it', () => {
  const comment = '# Synthetic column-0 comment between jobs.\n';
  assert.deepEqual(checkParity(REPO_ROOT, `${prYml()}${comment}${EXTRA_JOB}`), [EXTRA_FINDING], 'comment before the appended job');

  // The same comment right under "jobs:", ahead of every real job, hides none of them.
  const original = prYml();
  const commentedJobs = original.replace(/^jobs:[ \t]*\n/m, `jobs:\n${comment}\n`);
  assert.notEqual(commentedJobs, original, 'the jobs: line was found');
  const changedArgs = commentedJobs.replace(
    'run: npm run ci:doc-review -- --range "$BASE_SHA...$HEAD_SHA"',
    'run: npm run ci:doc-review -- --range "$BASE_SHA..$HEAD_SHA"',
  );
  assert.notEqual(changedArgs, commentedJobs, 'the doc-review run line was found and changed');
  const findings = checkParity(REPO_ROOT, `${changedArgs}${comment}${EXTRA_JOB}`);
  assert.equal(findings.length, 2, `findings: ${JSON.stringify(findings)}`);
  assert.ok((findings[0] ?? '').startsWith('REQ-DLV-014: pr.yml job "doc-review" runs "npm run ci:doc-review -- '), `finding 0: ${findings[0]}`);
  assert.equal(findings[1], EXTRA_FINDING);
});

test('REQ-DLV-014 main --check-parity prints the clean line and exits 0', () => {
  const script = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-preflight.ts');
  const r = spawnSync(process.execPath, [script, '--check-parity'], { cwd: REPO_ROOT, env: cleanEnv(), encoding: 'utf8' });
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  assert.deepEqual(nonBlankLines(r.stdout), ['pr:preflight: parity clean (10 jobs)']);
  assert.equal(main(['--check-parity']), 0);
});

// REQ-DLV-009: local <git-common-dir>/agent-attestation/<id>.json cross-check ([local-attestation]) in pr:preflight.

const LOCAL_SESSION = '33333333-3333-4333-8333-333333333333';
const LOCAL_SUBAGENT = '44444444-4444-4444-8444-444444444444';

function localAttestRepo(
  t: TestContext,
  commits: { file: string; message: string }[],
  sessionFiles: Record<string, string | Record<string, unknown>>,
): { root: string; bodyFile: string; range: string; baseSha: string; headSha: string; attestDir: string } {
  const root = fixtureRepo(t, {
    'package.json': `${JSON.stringify({ name: 'viewsesh-local-attest-fixture', private: true, scripts: FIXTURE_SCRIPTS }, null, 2)}\n`,
  });
  const baseSha = head(root);
  newBranch(root, 'feature/local-attest');
  for (const c of commits) commitFiles(root, { [c.file]: `${c.file}\n` }, c.message);
  const headSha = head(root);
  const attestDir = path.join(root, '.git', 'agent-attestation');
  fs.mkdirSync(attestDir, { recursive: true });
  for (const [id, content] of Object.entries(sessionFiles)) {
    const raw = typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`;
    fs.writeFileSync(path.join(attestDir, `${id}.json`), raw, 'utf8');
  }
  const bodyDir = tempDir(t, 'viewsesh-local-attest-body-');
  const bodyFile = path.join(bodyDir, 'pr-body.md');
  fs.writeFileSync(bodyFile, BODY);
  return { root, bodyFile, range: `${baseSha}..${headSha}`, baseSha, headSha, attestDir };
}

test('REQ-DLV-009 local [local-attestation] cross-check fails on model mismatch, honors modelName -> model precedence, skips auto, and omits absolute paths', (t) => {
  const commitMsg = [
    'feat: mismatched local session model',
    '',
    'Assisted-by: antigravity-app:synthetic-wrong-model',
    `Agent-Session: ${LOCAL_SESSION}`,
    'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-wrong-model; env=local; os=darwin-arm64; role=session',
  ].join('\n');

  // modelName takes precedence over model
  const mismatch = localAttestRepo(t, [{ file: 'a.txt', message: commitMsg }], {
    [LOCAL_SESSION]: { modelName: 'synthetic-model-medium', model: 'synthetic-wrong-model' },
  });
  const { run } = fakeRunner();
  const r = withoutGitEnv(() => runPreflight(options(mismatch.root, mismatch.bodyFile, { range: mismatch.range }), { run }));
  assert.equal(r.code, 1, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stderr, /\[local-attestation\]/);
  assert.match(r.stderr, /synthetic-wrong-model/);
  assert.match(r.stderr, /synthetic-model-medium/);
  assert.match(r.stderr, new RegExp(`<git-common-dir>/agent-attestation/${LOCAL_SESSION}\\.json`));
  assert.equal(r.stderr.includes(mismatch.root), false, `must not leak resolved absolute path: ${r.stderr}`);

  // When models match -> exit 0
  const matchingMsg = commitMsg.replaceAll('synthetic-wrong-model', 'synthetic-model-medium');
  const matched = localAttestRepo(t, [{ file: 'a.txt', message: matchingMsg }], {
    [LOCAL_SESSION]: { modelName: 'auto', model: 'synthetic-model-medium' },
  });
  const rOk = withoutGitEnv(() => runPreflight(options(matched.root, matched.bodyFile, { range: matched.range }), { run }));
  assert.equal(rOk.code, 0, `${rOk.stdout}\n${rOk.stderr}`);
});

test('REQ-DLV-009 local [local-attestation] checks ONLY <agent>.json for role=subagent commits and never falls back to Agent-Session', (t) => {
  const subCommitMsg = [
    'feat: subagent commit',
    '',
    'Assisted-by: antigravity-app:synthetic-subagent-model',
    `Agent-Session: ${LOCAL_SESSION}`,
    `Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-subagent-model; env=local; os=darwin-arm64; role=subagent; agent=${LOCAL_SUBAGENT}`,
  ].join('\n');

  // Only parent session file exists with a different model -> must skip cleanly (exit 0), NEVER fall back to parent!
  const parentOnly = localAttestRepo(t, [{ file: 'a.txt', message: subCommitMsg }], {
    [LOCAL_SESSION]: { modelName: 'synthetic-parent-model' },
  });
  const { run } = fakeRunner();
  const skipRes = withoutGitEnv(() => runPreflight(options(parentOnly.root, parentOnly.bodyFile, { range: parentOnly.range }), { run }));
  assert.equal(skipRes.code, 0, `subagent without <agent>.json must skip cleanly: ${skipRes.stdout}\n${skipRes.stderr}`);

  // When <agent>.json exists and disagrees -> exit 1
  const subDisagree = localAttestRepo(t, [{ file: 'a.txt', message: subCommitMsg }], {
    [LOCAL_SESSION]: { modelName: 'synthetic-subagent-model' },
    [LOCAL_SUBAGENT]: { modelName: 'synthetic-actual-subagent-model' },
  });
  const failRes = withoutGitEnv(() => runPreflight(options(subDisagree.root, subDisagree.bodyFile, { range: subDisagree.range }), { run }));
  assert.equal(failRes.code, 1, `${failRes.stdout}\n${failRes.stderr}`);
  assert.match(failRes.stderr, /\[local-attestation\]/);
  assert.match(failRes.stderr, /synthetic-actual-subagent-model/);
});

test('REQ-DLV-009 local [local-attestation] rejects path traversal, symlink session files, and oversized (>64 KiB) session files', (t) => {
  const { run } = fakeRunner();

  // 1. Path traversal in agent= ID
  const traversalMsg = [
    'feat: traversal id',
    '',
    `Agent-Session: ${LOCAL_SESSION}`,
    'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=subagent; agent=../escape',
  ].join('\n');
  const trav = localAttestRepo(t, [{ file: 'a.txt', message: traversalMsg }], {});
  const travRes = withoutGitEnv(() => runPreflight(options(trav.root, trav.bodyFile, { range: trav.range }), { run }));
  assert.equal(travRes.code, 1, `traversal must fail: ${travRes.stdout}\n${travRes.stderr}`);
  assert.match(travRes.stderr, /\[local-attestation\]/);

  // 2. Symlink target inside agent-attestation/
  const symMsg = [
    'feat: symlink session file',
    '',
    `Agent-Session: ${LOCAL_SESSION}`,
    'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
  ].join('\n');
  const sym = localAttestRepo(t, [{ file: 'a.txt', message: symMsg }], {});
  const targetOutside = path.join(tempDir(t, 'viewsesh-symlink-outside-'), 'secret.json');
  fs.writeFileSync(targetOutside, JSON.stringify({ modelName: 'synthetic-model-medium' }), 'utf8');
  fs.symlinkSync(targetOutside, path.join(sym.attestDir, `${LOCAL_SESSION}.json`));
  const symRes = withoutGitEnv(() => runPreflight(options(sym.root, sym.bodyFile, { range: sym.range }), { run }));
  assert.equal(symRes.code, 1, `symlink session file must fail: ${symRes.stdout}\n${symRes.stderr}`);
  assert.match(symRes.stderr, /\[local-attestation\]/);
  assert.equal(symRes.stderr.includes(targetOutside), false, 'must not leak symlink target path');

  // 3. Oversized (> 65,536 bytes) session file
  const big = localAttestRepo(t, [{ file: 'a.txt', message: symMsg }], {
    [LOCAL_SESSION]: `${' '.repeat(66_000)}`,
  });
  const bigRes = withoutGitEnv(() => runPreflight(options(big.root, big.bodyFile, { range: big.range }), { run }));
  assert.equal(bigRes.code, 1, `oversized session file must fail: ${bigRes.stdout}\n${bigRes.stderr}`);
  assert.match(bigRes.stderr, /\[local-attestation\]/);
});

test('REQ-DLV-009 --ignore-local-model-mismatch boolean flag downgrades ONLY local model mismatches to warning (exit 0), rejects values (exit 2), and never suppresses safety rejections', (t) => {
  const script = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'pr-preflight.ts');

  // Passing a value to boolean flag exits 2
  const badFlag = spawnSync(process.execPath, [script, '--body-file', 'README.md', '--title', TITLE, '--ignore-local-model-mismatch=foo'], {
    cwd: REPO_ROOT,
    env: cleanEnv(),
    encoding: 'utf8',
  });
  assert.equal(badFlag.status, 2, `${badFlag.stdout}\n${badFlag.stderr}`);

  // Downgrades local model mismatch to [local-attestation] warning: on stderr with exit 0
  const commitMsg = [
    'feat: mid-session switch',
    '',
    'Assisted-by: antigravity-app:synthetic-earlier-model',
    `Agent-Session: ${LOCAL_SESSION}`,
    'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-earlier-model; env=local; os=darwin-arm64; role=session',
  ].join('\n');
  const mismatch = localAttestRepo(t, [{ file: 'a.txt', message: commitMsg }], {
    [LOCAL_SESSION]: { modelName: 'synthetic-later-model' },
  });
  const { run } = fakeRunner();
  let capturedStderr = '';
  const origErrWrite = process.stderr.write.bind(process.stderr);
  process.stderr.write = ((chunk: string | Uint8Array): boolean => {
    capturedStderr += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
    return true;
  }) as typeof process.stderr.write;
  let exitCode: number;
  try {
    exitCode = withoutGitEnv(() =>
      main(['--body-file', mismatch.bodyFile, '--title', TITLE, '--root', mismatch.root, '--range', mismatch.range, '--ignore-local-model-mismatch'], {
        run,
      }),
    );
  } finally {
    process.stderr.write = origErrWrite;
  }
  assert.equal(exitCode, 0, `expected exit 0 with --ignore-local-model-mismatch; stderr: ${capturedStderr}`);
  assert.match(capturedStderr, /\[local-attestation\] warning:/);

  // Never suppresses safety rejection (oversized session file still exits 1)
  const big = localAttestRepo(t, [{ file: 'a.txt', message: commitMsg }], {
    [LOCAL_SESSION]: `${' '.repeat(66_000)}`,
  });
  const bigCode = withoutGitEnv(() =>
    main(['--body-file', big.bodyFile, '--title', TITLE, '--root', big.root, '--range', big.range, '--ignore-local-model-mismatch'], { run }),
  );
  assert.equal(bigCode, 1, 'safety rejection must NOT be suppressed by --ignore-local-model-mismatch');
  assert.equal(git(big.root, ['rev-parse', '--is-inside-work-tree']), 'true');
});

test('REQ-DLV-009 REQ-HRN-071 local [local-attestation] emits sanitized warning on malformed or non-object session JSON', (t) => {
  const { run } = fakeRunner();
  const commitMsg = [
    'feat: malformed local session json',
    '',
    'Assisted-by: antigravity-app:synthetic-model-medium',
    `Agent-Session: ${LOCAL_SESSION}`,
    'Agent-Attestation: v=1; harness=antigravity-app/2.42.0; model=synthetic-model-medium; env=local; os=darwin-arm64; role=session',
  ].join('\n');

  // 1. Malformed JSON
  const malformed = localAttestRepo(t, [{ file: 'a.txt', message: commitMsg }], {
    [LOCAL_SESSION]: '{not valid json',
  });
  const rMalformed = withoutGitEnv(() => runPreflight(options(malformed.root, malformed.bodyFile, { range: malformed.range }), { run }));
  assert.equal(rMalformed.code, 0, `${rMalformed.stdout}\n${rMalformed.stderr}`);
  assert.match(rMalformed.stderr, /\[local-attestation\] warning:/);
  assert.match(rMalformed.stderr, new RegExp(`<git-common-dir>/agent-attestation/${LOCAL_SESSION}\\.json`));
  assert.match(rMalformed.stderr, /malformed|invalid json/i);
  assert.match(rMalformed.stderr, /remove|start a fresh session|repair/i);
  assert.equal(rMalformed.stderr.includes(malformed.root), false, `must not leak absolute path: ${rMalformed.stderr}`);

  // 2. Non-object JSON (array)
  const nonObj = localAttestRepo(t, [{ file: 'a.txt', message: commitMsg }], {
    [LOCAL_SESSION]: '["not-an-object"]\n',
  });
  const rNonObj = withoutGitEnv(() => runPreflight(options(nonObj.root, nonObj.bodyFile, { range: nonObj.range }), { run }));
  assert.equal(rNonObj.code, 0, `${rNonObj.stdout}\n${rNonObj.stderr}`);
  assert.match(rNonObj.stderr, /\[local-attestation\] warning:/);
  assert.match(rNonObj.stderr, new RegExp(`<git-common-dir>/agent-attestation/${LOCAL_SESSION}\\.json`));
  assert.match(rNonObj.stderr, /non-object|JSON object/i);
  assert.match(rNonObj.stderr, /remove|start a fresh session|repair/i);
  assert.equal(rNonObj.stderr.includes(nonObj.root), false, `must not leak absolute path: ${rNonObj.stderr}`);
});

// REQ-GOV-090: checkCheckout tracks tools/ci/src/governance-diff.ts and tools/repo-check/src/doc-refs.ts while PREFLIGHT_JOBS stays 1:1 with pr.yml.

test('REQ-GOV-090 checkCheckout rejects uncommitted drift in governance-diff.ts and doc-refs.ts while PREFLIGHT_JOBS stays 1:1 with pr.yml', (t) => {
  assert.deepEqual(
    PREFLIGHT_JOBS.map((j) => j.job),
    PR_YML_JOBS,
  );
  assert.deepEqual(checkParity(REPO_ROOT), []);

  const noopScript = 'process.exit(0);\n';
  const baseFiles: Record<string, string> = {
    'package.json': `${JSON.stringify({ name: 'viewsesh-preflight-checkout-fixture', private: true, scripts: FIXTURE_SCRIPTS }, null, 2)}\n`,
    'tools/ci/src/pr-metadata.ts': noopScript,
    'tools/ci/src/pr-size.ts': noopScript,
    'tools/ci/src/red-first.ts': noopScript,
    'tools/ci/src/test-integrity.ts': noopScript,
    'tools/ci/src/features-diff.ts': noopScript,
    'tools/md-lint/src/pr-review-check.ts': noopScript,
    'tools/ci/src/dependency-gate.ts': noopScript,
    'tools/ci/src/governance-diff.ts': 'export const marker = 1;\n',
    'tools/repo-check/src/doc-refs.ts': 'export const marker = 1;\n',
  };
  const repo = fixtureRepo(t, baseFiles);
  const baseSha = head(repo);
  newBranch(repo, 'feature/checkout-check');
  const headSha = commitFiles(repo, { 'README.md': 'feature commit\n' }, 'docs: touch readme');
  const bodyDir = tempDir(t, 'viewsesh-preflight-checkout-body-');
  const bodyFile = path.join(bodyDir, 'pr-body.md');
  fs.writeFileSync(bodyFile, BODY, 'utf8');

  // Clean working tree passes with real default runner and checkCheckout.
  const cleanRes = withoutGitEnv(() => runPreflight(options(repo, bodyFile, { range: `${baseSha}..${headSha}` })));
  assert.equal(cleanRes.code, 0, `clean checkout must pass:\n${cleanRes.stdout}\n${cleanRes.stderr}`);

  // Uncommitted drift in tools/ci/src/governance-diff.ts must fail checkCheckout with exit 3.
  const govDiffPath = path.join(repo, 'tools', 'ci', 'src', 'governance-diff.ts');
  fs.writeFileSync(govDiffPath, 'export const marker = 2;\n', 'utf8');
  const dirtyGov = withoutGitEnv(() => runPreflight(options(repo, bodyFile, { range: `${baseSha}..${headSha}` })));
  assert.equal(dirtyGov.code, 3, `expected exit 3 on dirty governance-diff.ts, got ${dirtyGov.code}:\n${dirtyGov.stdout}\n${dirtyGov.stderr}`);
  assert.match(dirtyGov.stderr, /tools\/ci\/src\/governance-diff\.ts/);
  fs.writeFileSync(govDiffPath, 'export const marker = 1;\n', 'utf8');

  // Uncommitted drift in tools/repo-check/src/doc-refs.ts must fail checkCheckout with exit 3.
  const docRefsPath = path.join(repo, 'tools', 'repo-check', 'src', 'doc-refs.ts');
  fs.writeFileSync(docRefsPath, 'export const marker = 2;\n', 'utf8');
  const dirtyRefs = withoutGitEnv(() => runPreflight(options(repo, bodyFile, { range: `${baseSha}..${headSha}` })));
  assert.equal(dirtyRefs.code, 3, `expected exit 3 on dirty doc-refs.ts, got ${dirtyRefs.code}:\n${dirtyRefs.stdout}\n${dirtyRefs.stderr}`);
  assert.match(dirtyRefs.stderr, /tools\/repo-check\/src\/doc-refs\.ts/);
});
