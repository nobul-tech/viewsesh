// Behavioral tests for platforms.yml's report-failure job (RFC-0008
// REQ-BLD-239 and REQ-BLD-237, with their Test plan rows):
// - evaluates the real `jobs.report-failure.if` expression from
//   `.github/workflows/platforms.yml` over generated run contexts (failed job,
//   timed-out job (`cancelled`), job that never got a runner (`abandoned`, the
//   value GitHub gives dependents for it), clean run, run cancelled as a whole,
//   other branch, fork); as on GitHub, the `needs` context holds only the jobs
//   report-failure's `needs:` lists, so a best-effort macOS job's result never
//   reaches the condition;
// - executes the real `Open or update the failure issue` bash step against a
//   recorded fake `gh` CLI (evaluating the step's `--jq` filter with `jq`) to
//   prove opening an issue with the fixed title and run/event/commit body and
//   commenting on an existing open issue without opening a duplicate.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { parse } from 'yaml';
import { lintIssue } from '../src/issue-lint.ts';
import { REPO_ROOT } from './fixture-repo.ts';

const PLATFORMS = path.join(REPO_ROOT, '.github', 'workflows', 'platforms.yml');
const FIXED_TITLE = 'platforms: macOS or Windows tests fail on main';

interface WorkflowStep {
  name?: string;
  env?: Record<string, string>;
  run?: string;
}

interface WorkflowJob {
  if?: string;
  needs?: string | string[];
  'continue-on-error'?: unknown;
  'runs-on'?: unknown;
  strategy?: { matrix?: unknown };
  steps?: WorkflowStep[];
}

// The required jobs of platforms.yml today: every job on no macOS runner (a
// label starting xcode- or macos-), report-failure excepted (RFC-0008 Design,
// "CI workflows").
const REQUIRED_JOBS = ['bootstrap', 'test'];

function loadJobs(): Record<string, WorkflowJob> {
  const doc = parse(fs.readFileSync(PLATFORMS, 'utf8')) as { jobs?: Record<string, WorkflowJob> };
  assert.ok(doc.jobs !== undefined && doc.jobs !== null, 'platforms.yml must define jobs');
  return doc.jobs;
}

function loadReportFailure(): { ifExpr: string; step: WorkflowStep; needs: string[] } {
  const job = loadJobs()['report-failure'];
  assert.ok(job && typeof job.if === 'string', 'platforms.yml must define jobs.report-failure.if');
  const step = (job.steps ?? []).find((s) => s.name === 'Open or update the failure issue');
  assert.ok(step && typeof step.run === 'string', 'platforms.yml must define the issue-reporting step');
  const needs = typeof job.needs === 'string' ? [job.needs] : Array.isArray(job.needs) ? job.needs : [];
  return { ifExpr: job.if, step, needs };
}

/** A runner label written out: a non-empty string holding no `${{` expression. */
function isLabel(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '' && !v.includes('${{');
}

function unresolvable(id: string, runsOn: unknown): never {
  assert.fail(`cannot resolve the runners of platforms.yml job ${id}: runs-on ${JSON.stringify(runsOn)}`);
}

/**
 * The runner labels a job runs on: a written-out `runs-on` label or list, or
 * every value of the matrix key a `${{ matrix.<key> }}` runs-on reads, from the
 * key's own list and from `matrix.include` entries. Any other shape fails,
 * naming the job and its runs-on, so an unreadable runner cannot pass as "no
 * macOS runner".
 */
function runnersOf(id: string, job: WorkflowJob): string[] {
  const runsOn = job['runs-on'];
  if (isLabel(runsOn)) return [runsOn.trim()];
  if (Array.isArray(runsOn)) {
    if (runsOn.length === 0 || !runsOn.every(isLabel)) return unresolvable(id, runsOn);
    return runsOn.map((l) => l.trim());
  }
  const key = typeof runsOn === 'string' ? /^\$\{\{\s*matrix\.([A-Za-z0-9_-]+)\s*\}\}$/.exec(runsOn.trim())?.[1] : undefined;
  const matrix = job.strategy?.matrix;
  if (key === undefined || matrix === null || typeof matrix !== 'object' || Array.isArray(matrix)) return unresolvable(id, runsOn);
  const labels: string[] = [];
  const values = (matrix as Record<string, unknown>)[key];
  if (values !== undefined) {
    if (!Array.isArray(values) || !values.every(isLabel)) return unresolvable(id, runsOn);
    labels.push(...values);
  }
  const include = (matrix as Record<string, unknown>).include;
  if (include !== undefined) {
    if (!Array.isArray(include)) return unresolvable(id, runsOn);
    for (const entry of include) {
      if (entry === null || typeof entry !== 'object') return unresolvable(id, runsOn);
      const value = (entry as Record<string, unknown>)[key];
      if (value === undefined) continue;
      if (!isLabel(value)) return unresolvable(id, runsOn);
      labels.push(value);
    }
  }
  if (labels.length === 0) return unresolvable(id, runsOn);
  return labels.map((l) => l.trim());
}

const isMacRunner = (label: string): boolean => /^(xcode|macos)-/.test(label);

interface GitHubContext {
  ref: string;
  repository: string;
  event_name: string;
  run_attempt: string;
}

interface RunContext {
  cancelled: boolean;
  needs: Record<string, { result: string }>;
  github: GitHubContext;
}

const MAIN: GitHubContext = { ref: 'refs/heads/main', repository: 'nobul-tech/viewsesh', event_name: 'push', run_attempt: '1' };

interface ReportOptions {
  cancelled?: boolean;
  github?: GitHubContext;
}

/**
 * The context report-failure's `if` sees. As on GitHub, `needs` holds only the
 * jobs report-failure's `needs:` lists: a result given for any other job is
 * dropped, and a listed job left out of `results` ended in `success`.
 */
function reportContext(results: Record<string, string>, o: ReportOptions = {}): RunContext {
  const needs: Record<string, { result: string }> = {};
  for (const id of loadReportFailure().needs) needs[id] = { result: results[id] ?? 'success' };
  return { cancelled: o.cancelled ?? false, needs, github: o.github ?? MAIN };
}

/** Whether report-failure runs for these needed-job results. */
function reports(results: Record<string, string>, o: ReportOptions = {}): boolean {
  return evalActionsIf(loadReportFailure().ifExpr, reportContext(results, o));
}

// Small recursive-descent evaluator for GitHub Actions boolean `if:` expressions
// (||, &&, !, parentheses, ==, !=, single-quoted strings, cancelled(), dotted paths).
function evalActionsIf(raw: string, ctx: RunContext): boolean {
  const src = raw
    .trim()
    .replace(/^\$\{\{\s*/, '')
    .replace(/\s*\}\}$/, '');
  const tokens: string[] = [];
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i])) {
      i++;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '&&' || two === '||' || two === '==' || two === '!=') {
      tokens.push(two);
      i += 2;
      continue;
    }
    if (src[i] === '!' || src[i] === '(' || src[i] === ')') {
      tokens.push(src[i]);
      i++;
      continue;
    }
    if (src[i] === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== "'") j++;
      if (j >= src.length) throw new Error(`unterminated string in expression: ${src}`);
      tokens.push(src.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    const m = /^[A-Za-z0-9_.-]+(\(\))?/.exec(src.slice(i));
    if (m === null) throw new Error(`unexpected token at ${i} in expression: ${src}`);
    tokens.push(m[0]);
    i += m[0].length;
  }

  let pos = 0;
  const peek = (): string | undefined => tokens[pos];
  const take = (): string => tokens[pos++];

  // Only what the evaluator models resolves: cancelled() (the run-level flag),
  // true and false, needs.<job>.result (missing jobs read as GitHub's null) and
  // the modelled github fields. Anything else throws, so a condition built on
  // unmodelled syntax (always(), failure(), contains(...), github.event.*)
  // cannot evaluate silently to a wrong value.
  function lookup(pathExpr: string): unknown {
    if (pathExpr === 'cancelled()') return ctx.cancelled;
    if (pathExpr === 'true') return true;
    if (pathExpr === 'false') return false;
    if (pathExpr.endsWith('()')) throw new Error(`unmodelled function ${pathExpr} in expression: ${src}`);
    const parts = pathExpr.split('.');
    if (parts[0] === 'github') {
      if (parts.length !== 2 || !Object.hasOwn(ctx.github, parts[1])) throw new Error(`unmodelled context ${pathExpr} in expression: ${src}`);
      return ctx.github[parts[1] as keyof GitHubContext];
    }
    if (parts[0] !== 'needs' || parts.length !== 3 || parts[2] !== 'result') throw new Error(`unmodelled context ${pathExpr} in expression: ${src}`);
    return Object.hasOwn(ctx.needs, parts[1]) ? ctx.needs[parts[1]].result : undefined;
  }

  function parseOr(): unknown {
    let left = parseAnd();
    while (peek() === '||') {
      take();
      const right = parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  }

  function parseAnd(): unknown {
    let left = parseEq();
    while (peek() === '&&') {
      take();
      const right = parseEq();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  }

  function parseEq(): unknown {
    let left = parseUnary();
    while (peek() === '==' || peek() === '!=') {
      const op = take();
      const right = parseUnary();
      left = op === '==' ? left === right : left !== right;
    }
    return left;
  }

  function parseUnary(): unknown {
    if (peek() === '!') {
      take();
      return !parseUnary();
    }
    if (peek() === '(') {
      take();
      const val = parseOr();
      assert.equal(take(), ')', `expected ) in expression: ${src}`);
      return val;
    }
    const tok = take();
    if (tok === undefined) throw new Error(`unexpected end of expression: ${src}`);
    if (tok.startsWith("'") && tok.endsWith("'")) return tok.slice(1, -1);
    if (peek() === '(') throw new Error(`unmodelled function ${tok}(...) in expression: ${src}`);
    return lookup(tok);
  }

  const result = Boolean(parseOr());
  assert.equal(pos, tokens.length, `unconsumed tokens in expression: ${tokens.slice(pos).join(' ')}`);
  return result;
}

function bashCommand(): string {
  if (process.platform !== 'win32') return 'bash';
  const gitBash = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'bin', 'bash.exe');
  return fs.existsSync(gitBash) ? gitBash : 'bash';
}

interface FakeIssue {
  number: number;
  title: string;
}

interface GhCall {
  args: string[];
  body?: string;
  bodyFilePath?: string;
}

function runReportStep(
  t: TestContext,
  openIssues: FakeIssue[],
  vars: { runUrl: string; eventName: string; commitSha: string },
  extraEnv: Record<string, string | undefined> = {},
): { status: number | null; stdout: string; stderr: string; calls: GhCall[] } {
  const { step } = loadReportFailure();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-report-failure-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const binDir = path.join(dir, 'bin');
  fs.mkdirSync(binDir);
  const issuesFile = path.join(dir, 'issues.json');
  const callsFile = path.join(dir, 'calls.jsonl');
  fs.writeFileSync(issuesFile, JSON.stringify(openIssues), 'utf8');
  fs.writeFileSync(callsFile, '', 'utf8');

  const fakeGhJs = path.join(binDir, 'fake-gh.mjs');
  fs.writeFileSync(
    fakeGhJs,
    [
      "import fs from 'node:fs';",
      "import { spawnSync } from 'node:child_process';",
      'const args = process.argv.slice(2);',
      'let body;',
      'let bodyFilePath;',
      "const bfIdx = args.indexOf('--body-file');",
      'if (bfIdx >= 0 && args[bfIdx + 1]) {',
      '  bodyFilePath = args[bfIdx + 1];',
      "  body = fs.readFileSync(bodyFilePath, 'utf8');",
      '} else {',
      "  const bIdx = args.indexOf('--body');",
      '  if (bIdx >= 0 && args[bIdx + 1] !== undefined) body = args[bIdx + 1];',
      '}',
      'fs.appendFileSync(process.env.FAKE_GH_CALLS, JSON.stringify({ args, body, bodyFilePath }) + "\\n");',
      "if (args[0] === 'issue' && args[1] === 'list') {",
      "  const jqIdx = args.indexOf('--jq');",
      '  const data = fs.readFileSync(process.env.FAKE_GH_ISSUES, "utf8");',
      '  if (jqIdx >= 0) {',
      "    const r = spawnSync('jq', ['-r', args[jqIdx + 1]], { input: data, encoding: 'utf8', env: process.env });",
      '    if (r.status !== 0) { process.stderr.write(r.stderr || r.error?.message || "jq failed"); process.exit(1); }',
      "    process.stdout.write(r.stdout.replaceAll('\\r\\n', '\\n'));",
      '  } else {',
      '    process.stdout.write(data);',
      '  }',
      '  process.exit(0);',
      '}',
      "if (args[0] === 'issue' && (args[1] === 'create' || args[1] === 'comment')) {",
      '  process.exit(0);',
      '}',
      'process.stderr.write("unexpected gh args: " + args.join(" "));',
      'process.exit(2);',
      '',
    ].join('\n'),
    'utf8',
  );

  // Use a POSIX sh wrapper so bash on macOS, Linux, and Windows Git Bash invokes Node cleanly.
  const fakeGhSh = path.join(binDir, 'gh');
  const nodeExec = process.execPath.replaceAll('\\', '/');
  const scriptPath = fakeGhJs.replaceAll('\\', '/');
  fs.writeFileSync(fakeGhSh, `#!/usr/bin/env bash\nexec "${nodeExec}" "${scriptPath}" "$@"\n`, { mode: 0o755 });

  const stepFile = path.join(dir, 'step.sh');
  fs.writeFileSync(stepFile, step.run as string, 'utf8');

  const issueTitle = step.env?.ISSUE_TITLE ?? '';
  assert.equal(issueTitle, FIXED_TITLE, 'platforms.yml ISSUE_TITLE must match the fixed title');

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`,
    GITHUB_WORKSPACE: REPO_ROOT,
    GH_TOKEN: 'test-token',
    GH_REPO: 'nobul-tech/viewsesh',
    ISSUE_TITLE: issueTitle,
    RUN_URL: vars.runUrl,
    EVENT_NAME: vars.eventName,
    COMMIT_SHA: vars.commitSha,
    FAKE_GH_ISSUES: issuesFile,
    FAKE_GH_CALLS: callsFile,
    ...extraEnv,
  };
  for (const [k, v] of Object.entries(extraEnv)) {
    if (v === undefined) delete env[k];
  }

  const res = spawnSync(bashCommand(), ['--noprofile', '--norc', '-eo', 'pipefail', stepFile], {
    cwd: dir,
    env,
    encoding: 'utf8',
    timeout: 30_000,
  });
  const lines = fs
    .readFileSync(callsFile, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '');
  const calls = lines.map((l) => JSON.parse(l) as GhCall);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr, calls };
}

// Job-level gating (`jobs.report-failure.if`). Every context gives each job
// report-failure needs a result (`success` unless the test names another), as
// GitHub does.

const OTHER_BRANCH: GitHubContext = { ...MAIN, ref: 'refs/heads/feature/other' };
const FORK: GitHubContext = { ...MAIN, repository: 'fork-owner/viewsesh' };

// The result domain of a needed job (REQ-BLD-239; RFC-0008 Design, "CI
// workflows"): GitHub's documented values, `abandoned` (a job no runner
// acquired) and one synthetic value GitHub has not documented, which
// `!= 'success'` must also report.
const UNLISTED_RESULT = 'unlisted-result-for-test';
const RESULTS = ['success', 'failure', 'cancelled', 'skipped', 'abandoned', UNLISTED_RESULT];

test('REQ-BLD-239 report-failure runs when test fails on main of nobul-tech/viewsesh', () => {
  assert.equal(reports({ test: 'failure' }), true);
});

test('REQ-BLD-239 report-failure runs when test is cancelled (timed out) on main', () => {
  assert.equal(reports({ test: 'cancelled' }), true);
});

test('REQ-BLD-239 report-failure does not run on a clean (success) run', () => {
  assert.equal(reports({ test: 'success' }), false);
});

test('REQ-BLD-239 report-failure does not run when the workflow run is cancelled as a whole', () => {
  assert.equal(reports({ test: 'cancelled' }, { cancelled: true }), false);
});

test('REQ-BLD-239 report-failure does not run on another branch', () => {
  assert.equal(reports({ test: 'failure' }, { github: OTHER_BRANCH }), false);
});

test('REQ-BLD-239 report-failure does not run in a fork repository', () => {
  assert.equal(reports({ test: 'failure' }, { github: FORK }), false);
});

// A job that never gets a hosted runner reaches its dependents as `abandoned`
// (run 52800610785's expression log), a value GitHub's documentation does not
// list; a timed-out job reaches them as `cancelled`.

test('REQ-BLD-239 report-failure runs when the required test job never got a runner (abandoned) on main', () => {
  assert.equal(reports({ test: 'abandoned' }), true);
});

test('REQ-BLD-239 report-failure runs when the required bootstrap job never got a runner (abandoned) on main', () => {
  assert.equal(reports({ bootstrap: 'abandoned' }), true);
});

test('REQ-BLD-239 report-failure runs when the required bootstrap job timed out (cancelled) on main', () => {
  assert.equal(reports({ bootstrap: 'cancelled' }), true);
});

test('REQ-BLD-239 report-failure runs when a required job fails beside a required job that never got a runner', () => {
  assert.equal(reports({ test: 'abandoned', bootstrap: 'failure' }), true);
  assert.equal(reports({ test: 'failure', bootstrap: 'abandoned' }), true);
});

test('REQ-BLD-239 report-failure does not run when every required job succeeds', () => {
  assert.equal(reports({ test: 'success', bootstrap: 'success' }), false);
});

for (const job of ['test', 'bootstrap']) {
  for (const result of ['failure', 'cancelled', 'abandoned']) {
    test(`REQ-BLD-239 report-failure does not run when the run is cancelled as a whole, with ${job} ${result}`, () => {
      assert.equal(reports({ [job]: result }, { cancelled: true }), false);
    });
  }
}

test('REQ-BLD-239 report-failure does not run on another branch or in a fork when a required job never got a runner', () => {
  assert.equal(reports({ test: 'abandoned' }, { github: OTHER_BRANCH }), false);
  assert.equal(reports({ test: 'abandoned' }, { github: FORK }), false);
  assert.equal(reports({ bootstrap: 'abandoned' }, { github: OTHER_BRANCH }), false);
  assert.equal(reports({ bootstrap: 'abandoned' }, { github: FORK }), false);
});

test('REQ-BLD-239 report-failure runs when a required job was skipped or ended in a result GitHub does not document', () => {
  assert.equal(reports({ test: 'skipped' }), true);
  assert.equal(reports({ bootstrap: 'skipped' }), true);
  assert.equal(reports({ test: UNLISTED_RESULT }), true);
  assert.equal(reports({ bootstrap: UNLISTED_RESULT }), true);
});

test('REQ-BLD-239 report-failure decides a workflow_dispatch, schedule or rerun-attempt run on main from the required results alone', () => {
  for (const github of [
    { ...MAIN, event_name: 'workflow_dispatch' },
    { ...MAIN, event_name: 'schedule' },
    { ...MAIN, run_attempt: '2' },
  ]) {
    assert.equal(reports({ test: 'failure' }, { github }), true, JSON.stringify(github));
    assert.equal(reports({ bootstrap: 'abandoned' }, { github }), true, JSON.stringify(github));
    assert.equal(reports({}, { github }), false, JSON.stringify(github));
  }
});

test('REQ-BLD-239 report-failure condition over every required-job result, run cancellation, branch and repository (exhaustive finite domain)', () => {
  const jobs = loadJobs();
  const { needs } = loadReportFailure();
  const required = Object.keys(jobs).filter((id) => id !== 'report-failure' && !runnersOf(id, jobs[id]).some(isMacRunner));
  assert.deepEqual([...needs].sort(), REQUIRED_JOBS, 'report-failure must need exactly the required jobs test and bootstrap');
  assert.deepEqual([...required].sort(), REQUIRED_JOBS, 'the jobs on no macOS runner must be exactly test and bootstrap');
  let cases = 0;
  for (const testResult of RESULTS) {
    for (const bootstrapResult of RESULTS) {
      for (const cancelled of [false, true]) {
        for (const github of [MAIN, OTHER_BRANCH, FORK]) {
          const want = !cancelled && github === MAIN && (testResult !== 'success' || bootstrapResult !== 'success');
          assert.equal(
            reports({ test: testResult, bootstrap: bootstrapResult }, { cancelled, github }),
            want,
            `test ${testResult}, bootstrap ${bootstrapResult}, cancelled ${cancelled}, ${github.repository} ${github.ref}`,
          );
          cases++;
        }
      }
    }
  }
  assert.equal(cases, 216);
});

test('REQ-BLD-237 report-failure needs exactly the required jobs, so no best-effort macOS job can make it run', () => {
  const jobs = loadJobs();
  const { needs } = loadReportFailure();
  const others = Object.keys(jobs).filter((id) => id !== 'report-failure');
  const bestEffort = others.filter((id) => runnersOf(id, jobs[id]).some(isMacRunner));
  const required = others.filter((id) => !bestEffort.includes(id));
  assert.deepEqual([...needs].sort(), [...required].sort(), 'report-failure needs every required job (one on no macOS runner) and no best-effort job');
  for (const id of required) {
    assert.notEqual(jobs[id]['continue-on-error'], true, `required job ${id} must not set continue-on-error: true`);
  }
  assert.ok(bestEffort.length > 0, 'platforms.yml must run its macOS work in a best-effort job');
  for (const id of bestEffort) {
    const other = runnersOf(id, jobs[id]).filter((l) => !isMacRunner(l));
    assert.deepEqual(other, [], `best-effort job ${id} must run only on macOS; move ${other.join(', ')} to a required job`);
    assert.equal(jobs[id]['continue-on-error'], true, `best-effort job ${id} must set continue-on-error: true`);
    for (const result of RESULTS.filter((r) => r !== 'success')) {
      assert.equal(reports({ [id]: result }), false, `${id} ${result} with every required job successful must not run report-failure`);
    }
  }
});

// Step-level issue creation and commenting against a fake `gh`.

function flagValue(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

test('REQ-BLD-239 opens one issue with the fixed title and a body naming run, event and commit when none is open', (t) => {
  const vars = {
    runUrl: 'https://github.com/nobul-tech/viewsesh/actions/runs/90001',
    eventName: 'push',
    commitSha: '1234567890abcdef1234567890abcdef12345678',
  };
  const res = runReportStep(t, [{ number: 7, title: 'unrelated open issue' }], vars);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.calls.length, 2, JSON.stringify(res.calls));
  assert.deepEqual(res.calls[0].args.slice(0, 2), ['issue', 'list']);
  assert.deepEqual(res.calls[1].args.slice(0, 2), ['issue', 'create']);
  assert.equal(flagValue(res.calls[1].args, '--title'), FIXED_TITLE, JSON.stringify(res.calls[1].args));
  assert.equal(flagValue(res.calls[1].args, '--type'), 'Task', JSON.stringify(res.calls[1].args));
  assert.equal(flagValue(res.calls[1].args, '--label'), 'automated', JSON.stringify(res.calls[1].args));
  assert.equal(flagValue(res.calls[1].args, '--milestone'), 'v0.0', JSON.stringify(res.calls[1].args));
  assert.ok(res.calls[1].args.includes('--body-file'), JSON.stringify(res.calls[1].args));
  const body = res.calls[1].body ?? '';
  assert.match(body, /^Outcome:\s*platform-failure$/m);
  assert.match(body, /^Evidence:\s*\S/m);
  assert.match(body, /^Action:\s*\S/m);
  assert.match(body, /^Owner:\s*session commander$/m);
  assert.match(body, /^Due date:\s*\d{4}-\d{2}-\d{2}$/m);
  assert.ok(body.includes(vars.runUrl), body);
  assert.ok(body.includes(vars.eventName), body);
  assert.ok(body.includes(vars.commitSha), body);
});

test('REQ-BLD-239 comments on the existing open failure issue instead of opening a second one', (t) => {
  const vars = {
    runUrl: 'https://github.com/nobul-tech/viewsesh/actions/runs/90002',
    eventName: 'schedule',
    commitSha: 'abcdef1234567890abcdef1234567890abcdef12',
  };
  const res = runReportStep(
    t,
    [
      { number: 7, title: 'unrelated open issue' },
      { number: 42, title: FIXED_TITLE },
    ],
    vars,
  );
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.calls.length, 2, JSON.stringify(res.calls));
  assert.deepEqual(res.calls[0].args.slice(0, 2), ['issue', 'list']);
  assert.deepEqual(res.calls[1].args.slice(0, 3), ['issue', 'comment', '42']);
  assert.ok(res.calls[1].args.includes('--body-file'), JSON.stringify(res.calls[1].args));
  const body = res.calls[1].body ?? '';
  assert.match(body, /^Outcome:\s*platform-failure$/m);
  assert.match(body, /^Owner:\s*session commander$/m);
  assert.match(body, /^Due date:\s*\d{4}-\d{2}-\d{2}$/m);
  assert.ok(body.includes(vars.runUrl), body);
  assert.ok(body.includes(vars.eventName), body);
  assert.ok(body.includes(vars.commitSha), body);
});

test('REQ-ISS-015 platforms.yml report-failure resolves activeOperationalMilestone from REF-0041-05 with env override, computes 7-day ISO Due date, cleans up temp body file, and passes issue-lint Profile 5', (t) => {
  const vars = {
    runUrl: 'https://github.com/nobul-tech/viewsesh/actions/runs/90003',
    eventName: 'push',
    commitSha: 'fedcba9876543210fedcba9876543210fedcba98',
  };

  // 1) Reads custom REF-0041-05 activeOperationalMilestone via GITHUB_WORKSPACE.
  const customRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-platforms-ref-'));
  t.after(() => fs.rmSync(customRoot, { recursive: true, force: true, maxRetries: 5 }));
  const refRel = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
  const srcRef = fs.readFileSync(path.join(REPO_ROOT, refRel), 'utf8').replace('"activeOperationalMilestone": "v0.0"', '"activeOperationalMilestone": "v0.1"');
  fs.mkdirSync(path.join(customRoot, 'docs', 'engineering', 'rfcs'), { recursive: true });
  fs.writeFileSync(path.join(customRoot, refRel), srcRef, 'utf8');

  const beforeDue = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const resCustom = runReportStep(t, [], vars, { GITHUB_WORKSPACE: customRoot, ACTIVE_OPERATIONAL_MILESTONE: undefined });
  const afterDue = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

  assert.equal(resCustom.status, 0, resCustom.stderr);
  assert.equal(resCustom.calls.length, 2, JSON.stringify(resCustom.calls));
  assert.equal(flagValue(resCustom.calls[1].args, '--milestone'), 'v0.1', JSON.stringify(resCustom.calls[1].args));
  assert.equal(flagValue(resCustom.calls[1].args, '--type'), 'Task');
  assert.equal(flagValue(resCustom.calls[1].args, '--label'), 'automated');
  assert.ok(resCustom.calls[1].bodyFilePath !== undefined, 'must pass --body-file');
  assert.equal(fs.existsSync(resCustom.calls[1].bodyFilePath), false, 'temp body file must be removed on exit');

  const customBody = resCustom.calls[1].body ?? '';
  const dueMatch = /^Due date:\s*(\d{4}-\d{2}-\d{2})$/m.exec(customBody);
  assert.ok(dueMatch !== null, `missing ISO Due date in body:\n${customBody}`);
  assert.ok(dueMatch[1] === beforeDue || dueMatch[1] === afterDue, `expected 7-day UTC due date (${beforeDue} or ${afterDue}), got ${dueMatch[1]}`);

  // 2) ACTIVE_OPERATIONAL_MILESTONE env override works cleanly in isolated temp cwd without GITHUB_WORKSPACE.
  const resOverride = runReportStep(t, [], vars, { GITHUB_WORKSPACE: undefined, ACTIVE_OPERATIONAL_MILESTONE: 'v0.2' });
  assert.equal(resOverride.status, 0, resOverride.stderr);
  assert.equal(flagValue(resOverride.calls[1].args, '--milestone'), 'v0.2', JSON.stringify(resOverride.calls[1].args));

  // 3) Emitted issue passes shared RFC-0041 issue-lint Profile 5 cleanly.
  const lintRes = lintIssue({
    mode: 'actions',
    root: REPO_ROOT,
    authorLogin: 'github-actions[bot]',
    authorAssociation: 'NONE',
    type: 'Task',
    milestone: 'v0.0',
    labels: ['automated'],
    title: FIXED_TITLE,
    body: customBody,
    issueNumber: 900,
    action: 'opened',
  });
  assert.equal(lintRes.profile, 5, JSON.stringify(lintRes.findings));
  assert.equal(lintRes.status, 'pass', JSON.stringify(lintRes.findings));
});
