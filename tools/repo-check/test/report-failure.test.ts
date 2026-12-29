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
import { lintIssue } from '../src/issue-lint.ts';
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

function flagValue(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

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
