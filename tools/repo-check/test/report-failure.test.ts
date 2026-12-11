// Behavioral tests for platforms.yml's report-failure job (RFC-0008 REQ-BLD-095
// and its Test plan row):
// - evaluates the real `jobs.report-failure.if` expression from
//   `.github/workflows/platforms.yml` over generated run contexts (failed job,
//   cancelled/timed-out/no-runner job, clean run, run cancelled as a whole,
//   other branch, fork);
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
import { REPO_ROOT } from './fixture-repo.ts';

const PLATFORMS = path.join(REPO_ROOT, '.github', 'workflows', 'platforms.yml');
const FIXED_TITLE = 'platforms: macOS or Windows tests fail on main';

interface WorkflowStep {
  name?: string;
  env?: Record<string, string>;
  run?: string;
}

interface ReportFailureJob {
  if: string;
  steps: WorkflowStep[];
}

function loadReportFailure(): { ifExpr: string; step: WorkflowStep } {
  const doc = parse(fs.readFileSync(PLATFORMS, 'utf8')) as {
    jobs: { 'report-failure': ReportFailureJob };
  };
  const job = doc.jobs['report-failure'];
  assert.ok(job && typeof job.if === 'string', 'platforms.yml must define jobs.report-failure.if');
  const step = job.steps.find((s) => s.name === 'Open or update the failure issue');
  assert.ok(step && typeof step.run === 'string', 'platforms.yml must define the issue-reporting step');
  return { ifExpr: job.if, step };
}

interface RunContext {
  cancelled: boolean;
  needs: Record<string, { result: string }>;
  github: { ref: string; repository: string };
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

  function lookup(pathExpr: string): unknown {
    if (pathExpr === 'cancelled()') return ctx.cancelled;
    if (pathExpr === 'true') return true;
    if (pathExpr === 'false') return false;
    let cur: unknown = ctx;
    for (const part of pathExpr.split('.')) {
      if (cur === null || typeof cur !== 'object' || !Object.hasOwn(cur, part)) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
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
      return !Boolean(parseUnary());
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
}

function runReportStep(
  t: TestContext,
  openIssues: FakeIssue[],
  vars: { runUrl: string; eventName: string; commitSha: string },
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
      'fs.appendFileSync(process.env.FAKE_GH_CALLS, JSON.stringify({ args }) + "\\n");',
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
    GH_TOKEN: 'test-token',
    GH_REPO: 'nobul-tech/viewsesh',
    ISSUE_TITLE: issueTitle,
    RUN_URL: vars.runUrl,
    EVENT_NAME: vars.eventName,
    COMMIT_SHA: vars.commitSha,
    FAKE_GH_ISSUES: issuesFile,
    FAKE_GH_CALLS: callsFile,
  };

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

// Job-level gating (`jobs.report-failure.if`).

test('REQ-BLD-095 report-failure runs when test fails on main of nobul-tech/viewsesh', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: false,
      needs: { test: { result: 'failure' } },
      github: { ref: 'refs/heads/main', repository: 'nobul-tech/viewsesh' },
    }),
    true,
  );
});

test('REQ-BLD-095 report-failure runs when test is cancelled (timeout or no runner) on main', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: false,
      needs: { test: { result: 'cancelled' } },
      github: { ref: 'refs/heads/main', repository: 'nobul-tech/viewsesh' },
    }),
    true,
  );
});

test('REQ-BLD-095 report-failure does not run on a clean (success) run', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: false,
      needs: { test: { result: 'success' } },
      github: { ref: 'refs/heads/main', repository: 'nobul-tech/viewsesh' },
    }),
    false,
  );
});

test('REQ-BLD-095 report-failure does not run when the workflow run is cancelled as a whole', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: true,
      needs: { test: { result: 'cancelled' } },
      github: { ref: 'refs/heads/main', repository: 'nobul-tech/viewsesh' },
    }),
    false,
  );
});

test('REQ-BLD-095 report-failure does not run on another branch', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: false,
      needs: { test: { result: 'failure' } },
      github: { ref: 'refs/heads/feature/other', repository: 'nobul-tech/viewsesh' },
    }),
    false,
  );
});

test('REQ-BLD-095 report-failure does not run in a fork repository', () => {
  const { ifExpr } = loadReportFailure();
  assert.equal(
    evalActionsIf(ifExpr, {
      cancelled: false,
      needs: { test: { result: 'failure' } },
      github: { ref: 'refs/heads/main', repository: 'fork-owner/viewsesh' },
    }),
    false,
  );
});

// Step-level issue creation and commenting against a fake `gh`.

test('REQ-BLD-095 opens one issue with the fixed title and a body naming run, event and commit when none is open', (t) => {
  const vars = {
    runUrl: 'https://github.com/nobul-tech/viewsesh/actions/runs/90001',
    eventName: 'push',
    commitSha: '1234567890abcdef1234567890abcdef12345678',
  };
  const res = runReportStep(t, [{ number: 7, title: 'unrelated open issue' }], vars);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.calls.length, 2, JSON.stringify(res.calls));
  assert.deepEqual(res.calls[0].args.slice(0, 2), ['issue', 'list']);
  assert.deepEqual(res.calls[1].args.slice(0, 4), ['issue', 'create', '--title', FIXED_TITLE]);
  const bodyIdx = res.calls[1].args.indexOf('--body');
  assert.ok(bodyIdx >= 0, JSON.stringify(res.calls[1].args));
  const body = res.calls[1].args[bodyIdx + 1];
  assert.ok(body.includes(vars.runUrl), body);
  assert.ok(body.includes(vars.eventName), body);
  assert.ok(body.includes(vars.commitSha), body);
});

test('REQ-BLD-095 comments on the existing open failure issue instead of opening a second one', (t) => {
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
  const bodyIdx = res.calls[1].args.indexOf('--body');
  assert.ok(bodyIdx >= 0, JSON.stringify(res.calls[1].args));
  const body = res.calls[1].args[bodyIdx + 1];
  assert.ok(body.includes(vars.runUrl), body);
  assert.ok(body.includes(vars.eventName), body);
  assert.ok(body.includes(vars.commitSha), body);
});
