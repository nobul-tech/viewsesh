// Tests for `npm run ci:workflow-lint` (tools/ci/src/workflow-lint.ts), the
// RFC-0008 "Script contract" row of `ci:workflow-lint` (RFC-0004
// REQ-SEC-152): the plan of commands and notes for each mix of CI and
// installed tools, the run of a plan through a fake runner, the reading of
// `CI`, and the CLI's help and its exit when actionlint is missing. The
// expected argv, notes and fetch command come from the contract text, the
// zizmor pin of the repository's `.github/tool-pins.json` and the inputs
// each test builds.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { isCi, type LintPlan, planWorkflowLint, type Runner, runWorkflowLint } from '../src/workflow-lint.ts';
import { main } from '../src/workflow-lint.ts';
import { cleanEnv, REPO_ROOT, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'workflow-lint.ts');
const FETCH_ACTIONLINT = 'npm run ci:fetch-tool -- actionlint';
const ACTIONLINT = path.join('tools', 'bin', 'actionlint');
const ZIZMOR = path.join('tools', 'bin', 'zizmor');

/** zizmor's pinned version, read by this test from the repository's pins file. */
const ZIZMOR_VERSION: string = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.github', 'tool-pins.json'), 'utf8')).actions.zizmor.version;

/** A new directory standing for a repository, holding the `.github` subdirectories named in `dirs`. */
function repoWith(t: TestContext, dirs: string[]): string {
  const repo = tempDir(t, 'viewsesh-workflow-lint-');
  for (const dir of dirs) fs.mkdirSync(path.join(repo, '.github', dir), { recursive: true });
  return repo;
}

/** The tools of a plan's commands, in order. */
function tools(plan: LintPlan): string[] {
  return plan.commands.map((c) => c.tool);
}

/** Asserts `argv` is zizmor's offline pedantic run over exactly `expected` (absolute paths), in that order; each argument after the flags may be absolute or relative to `repo`. */
function assertZizmorArgv(argv: string[], repo: string, expected: string[]): void {
  assert.deepEqual(argv.slice(0, 4), [ZIZMOR, '--offline', '--persona', 'pedantic'], `zizmor argv: ${argv.join(' ')}`);
  const dirs = argv.slice(4).map((arg) => fs.realpathSync(path.resolve(repo, arg)));
  assert.deepEqual(
    dirs,
    expected.map((dir) => fs.realpathSync(dir)),
    `zizmor inputs: ${argv.slice(4).join(' ')}`,
  );
}

test('REQ-SEC-152 with no actionlint the plan holds no command and an error naming the command that fetches it', (t) => {
  const repo = repoWith(t, ['workflows', 'actions']);
  const plan = planWorkflowLint({ repo, ci: false, zizmor: ZIZMOR });
  assert.ok(
    // biome-ignore lint/complexity/useOptionalChain: the assertion keeps its explicit undefined check as written.
    plan.error !== undefined && plan.error.includes(FETCH_ACTIONLINT),
    `expected an error naming "${FETCH_ACTIONLINT}", got ${JSON.stringify(plan.error)}`,
  );
  assert.deepEqual(plan.commands, []);
});

test('REQ-SEC-152 with actionlint the plan runs it first, without colour, and has no error', (t) => {
  const repo = repoWith(t, ['workflows']);
  for (const ci of [true, false]) {
    for (const zizmor of [ZIZMOR, undefined]) {
      const plan = planWorkflowLint({ repo, ci, actionlint: ACTIONLINT, zizmor });
      assert.equal(plan.error, undefined, `ci ${ci}, zizmor ${zizmor}`);
      assert.deepEqual(plan.commands[0], { tool: 'actionlint', argv: [ACTIONLINT, '-no-color'] }, `ci ${ci}, zizmor ${zizmor}`);
    }
  }
});

test('REQ-SEC-152 under CI the plan runs no zizmor, even when it is installed, and notes that the workflow-lint job runs zizmor as its pinned Action', (t) => {
  const repo = repoWith(t, ['workflows', 'actions']);
  for (const zizmor of [ZIZMOR, undefined]) {
    const plan = planWorkflowLint({ repo, ci: true, actionlint: ACTIONLINT, zizmor });
    assert.deepEqual(tools(plan), ['actionlint'], `zizmor ${zizmor}`);
    const note = plan.notes.find((n) => n.includes('zizmor') && n.includes('workflow-lint') && /pinned/i.test(n));
    assert.ok(note !== undefined, `expected a note naming zizmor, the workflow-lint job and its pinned Action; notes: ${JSON.stringify(plan.notes)}`);
  }
});

test('REQ-SEC-152 outside CI with zizmor installed the plan runs actionlint, then zizmor offline with the pedantic persona over .github/workflows and .github/actions, in that order', (t) => {
  const repo = repoWith(t, ['actions', 'workflows']);
  const plan = planWorkflowLint({ repo, ci: false, actionlint: ACTIONLINT, zizmor: ZIZMOR });
  assert.equal(plan.error, undefined);
  assert.deepEqual(tools(plan), ['actionlint', 'zizmor']);
  assertZizmorArgv(plan.commands[1].argv, repo, [path.join(repo, '.github', 'workflows'), path.join(repo, '.github', 'actions')]);
});

test('REQ-SEC-152 outside CI zizmor gets only the directories of .github/workflows and .github/actions that exist', (t) => {
  for (const present of ['workflows', 'actions']) {
    // The other directory is absent, so zizmor does not get it.
    const repo = repoWith(t, [present]);
    const plan = planWorkflowLint({ repo, ci: false, actionlint: ACTIONLINT, zizmor: ZIZMOR });
    assert.deepEqual(tools(plan), ['actionlint', 'zizmor'], `only .github/${present}`);
    assertZizmorArgv(plan.commands[1].argv, repo, [path.join(repo, '.github', present)]);
  }
});

test('REQ-SEC-152 outside CI with neither directory zizmor gets its flags and no directory', (t) => {
  const repo = repoWith(t, []);
  const plan = planWorkflowLint({ repo, ci: false, actionlint: ACTIONLINT, zizmor: ZIZMOR });
  assert.deepEqual(tools(plan), ['actionlint', 'zizmor']);
  assert.deepEqual(plan.commands[1].argv, [ZIZMOR, '--offline', '--persona', 'pedantic']);
});

test('REQ-SEC-152 outside CI without zizmor the plan runs actionlint alone and notes that zizmor was skipped, naming the command that installs the pinned zizmor', (t) => {
  const repo = repoWith(t, ['workflows', 'actions']);
  const plan = planWorkflowLint({ repo, ci: false, actionlint: ACTIONLINT });
  assert.equal(plan.error, undefined);
  assert.deepEqual(tools(plan), ['actionlint']);
  const install = `uv tool install zizmor==${ZIZMOR_VERSION}`;
  const note = plan.notes.find((n) => n.includes(install));
  assert.ok(note !== undefined, `expected a note naming "${install}"; notes: ${JSON.stringify(plan.notes)}`);
  assert.match(note, /skip/i, 'the note says zizmor was skipped');
});

/** A runner that records each call and answers with the next of `results`. */
function fakeRunner(results: ReturnType<Runner>[]): { run: Runner; calls: [string[], string][] } {
  const calls: [string[], string][] = [];
  const run: Runner = (argv, cwd) => {
    calls.push([argv, cwd]);
    const result = results[calls.length - 1];
    assert.ok(result !== undefined, `the runner was called ${calls.length} times, more than the ${results.length} results`);
    return result;
  };
  return { run, calls };
}

const TWO_COMMANDS: LintPlan = {
  commands: [
    { tool: 'actionlint', argv: [ACTIONLINT, '-no-color'] },
    { tool: 'zizmor', argv: [ZIZMOR, '--offline', '--persona', 'pedantic', '.github/workflows'] },
  ],
  notes: [],
};
const REPO = path.resolve('somewhere', 'repo');

test('REQ-SEC-152 runWorkflowLint runs every command in order in the repository and returns 0 when all exit 0', () => {
  const { run, calls } = fakeRunner([{ status: 0 }, { status: 0 }]);
  assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, run), 0);
  assert.deepEqual(calls, [
    [TWO_COMMANDS.commands[0].argv, REPO],
    [TWO_COMMANDS.commands[1].argv, REPO],
  ]);
});

test('REQ-SEC-152 runWorkflowLint returns 1 when a command exits non-zero, and still runs the commands after it', () => {
  const first = fakeRunner([{ status: 1 }, { status: 0 }]);
  assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, first.run), 1);
  assert.equal(first.calls.length, 2, 'zizmor runs after actionlint fails');
  const last = fakeRunner([{ status: 0 }, { status: 14 }]);
  assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, last.run), 1);
});

test('REQ-SEC-152 runWorkflowLint returns 3 when a command fails to start', () => {
  const { run } = fakeRunner([{ status: null, error: new Error('spawn actionlint ENOENT') }, { status: 0 }]);
  assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, run), 3);
});

test('REQ-SEC-152 runWorkflowLint returns 3 for a plan with an error and runs nothing', () => {
  const { run, calls } = fakeRunner([]);
  const plan: LintPlan = { ...TWO_COMMANDS, error: `actionlint is not installed; run ${FETCH_ACTIONLINT}` };
  assert.equal(runWorkflowLint(plan, REPO, run), 3);
  assert.deepEqual(calls, []);
});

test('REQ-SEC-152 isCi reads CI "true" and "1" as set, and CI unset, "false" or empty as not set', () => {
  assert.equal(isCi({ CI: 'true' }), true, 'CI=true');
  assert.equal(isCi({ CI: '1' }), true, 'CI=1');
  assert.equal(isCi({}), false, 'CI unset');
  assert.equal(isCi({ CI: 'false' }), false, 'CI=false');
  assert.equal(isCi({ CI: '' }), false, 'CI empty');
});

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the CLI with `args` from the repository root, as npm runs it. */
function runCli(args: string[], env: Record<string, string | undefined> = cleanEnv()): Run {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.error, undefined, `the CLI did not run: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function describeRun(r: Run): string {
  return `status ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`;
}

test('REQ-SEC-152 the CLI prints its usage for --help and exits 0', () => {
  const r = runCli(['--help']);
  assert.equal(r.status, 0, describeRun(r));
  assert.match(r.stdout, /usage/i, describeRun(r));
  assert.ok(r.stdout.includes('--repo'), `expected the usage to name --repo; ${describeRun(r)}`);
});

test('REQ-SEC-152 the CLI exits 2 for an unknown option', () => {
  const r = runCli(['--bogus']);
  assert.equal(r.status, 2, describeRun(r));
});

test('REQ-SEC-152 the CLI with no actionlint in the tools directory or on PATH exits 3 and names the command that fetches it', (t) => {
  const dir = tempDir(t, 'viewsesh-no-actionlint-');
  const tools = path.join(dir, 'tools');
  const bin = path.join(dir, 'bin');
  const repo = path.join(dir, 'repo');
  fs.mkdirSync(tools);
  fs.mkdirSync(bin);
  fs.mkdirSync(path.join(repo, '.github', 'workflows'), { recursive: true });
  const env = cleanEnv();
  for (const key of Object.keys(env)) {
    if (key.toUpperCase() === 'PATH' || key === 'CI') delete env[key];
  }
  env.VIEWSESH_TOOLS_DIR = tools;
  env.PATH = bin;
  if (process.platform === 'win32') env.Path = bin;
  const r = runCli(['--repo', repo], env);
  assert.equal(r.status, 3, describeRun(r));
  assert.ok(r.stderr.includes(FETCH_ACTIONLINT), `expected "${FETCH_ACTIONLINT}" on stderr; ${describeRun(r)}`);
});

// Tests added by the code writer (305f-15-8-lintver-code) for branches the
// tests above leave open.

test('REQ-SEC-152 outside CI zizmor gets no .github/actions that is a file rather than a directory', (t) => {
  const repo = repoWith(t, ['workflows']);
  fs.writeFileSync(path.join(repo, '.github', 'actions'), 'not a directory\n');
  const plan = planWorkflowLint({ repo, ci: false, actionlint: ACTIONLINT, zizmor: ZIZMOR });
  assertZizmorArgv(plan.commands[1].argv, repo, [path.join(repo, '.github', 'workflows')]);
});

test('REQ-SEC-152 runWorkflowLint returns 3 for a command killed by a signal (no exit status, no spawn error)', () => {
  const { run, calls } = fakeRunner([{ status: null }, { status: 0 }]);
  assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, run), 3);
  assert.equal(calls.length, 2, 'zizmor runs after actionlint is killed');
});

test('REQ-SEC-152 runWorkflowLint keeps 3 when a command that fails to start comes before one that exits non-zero', () => {
  for (const results of [
    [{ status: null, error: new Error('spawn actionlint ENOENT') }, { status: 1 }],
    [{ status: 1 }, { status: null, error: new Error('spawn zizmor ENOENT') }],
  ]) {
    const { run, calls } = fakeRunner(results);
    assert.equal(runWorkflowLint(TWO_COMMANDS, REPO, run), 3, JSON.stringify(results.map((r) => r.status)));
    assert.equal(calls.length, 2);
  }
});

test('REQ-SEC-152 the CLI exits 2 for a positional argument', () => {
  const r = runCli(['.github/workflows']);
  assert.equal(r.status, 2, describeRun(r));
});

test('REQ-SEC-152 the CLI takes actionlint and zizmor from PATH, runs both in the repository when CI is not set, and actionlint alone under CI', (t) => {
  const dir = tempDir(t, 'viewsesh-workflow-lint-cli-');
  const bin = path.join(dir, 'bin');
  const repo = path.join(dir, 'repo');
  fs.mkdirSync(bin);
  fs.mkdirSync(path.join(repo, '.github', 'workflows'), { recursive: true });
  // Empty files stand for the tools: the fake runner records each argv and starts nothing.
  const actionlint = path.join(bin, 'actionlint');
  const zizmor = path.join(bin, 'zizmor');
  fs.writeFileSync(actionlint, '');
  fs.writeFileSync(zizmor, '');
  const cases: [string | undefined, string[]][] = [
    [undefined, [actionlint, zizmor]],
    ['false', [actionlint, zizmor]],
    ['true', [actionlint]],
  ];
  for (const [ci, expected] of cases) {
    const env: NodeJS.ProcessEnv = { PATH: bin, VIEWSESH_TOOLS_DIR: path.join(dir, 'no-tools') };
    if (ci !== undefined) env.CI = ci;
    const { run, calls } = fakeRunner([{ status: 0 }, { status: 0 }]);
    let stderr = '';
    t.mock.method(process.stderr, 'write', (chunk: string) => {
      stderr += chunk;
      return true;
    });
    let status: number;
    try {
      status = main(['--repo', repo], REPO_ROOT, env, run);
    } finally {
      t.mock.restoreAll();
    }
    assert.equal(status, 0, `CI ${ci}: ${stderr}`);
    assert.deepEqual(
      calls.map(([argv]) => argv[0]),
      expected,
      `CI ${ci}`,
    );
    for (const [, cwd] of calls) assert.equal(cwd, repo, `CI ${ci}: commands run in the repository`);
    if (expected.length === 2) assertZizmorArgv([ZIZMOR, ...calls[1][0].slice(1)], repo, [path.join(repo, '.github', 'workflows')]);
    else assert.match(stderr, /pinned Action/, `CI ${ci}: the note is printed`);
  }
});

test('REQ-SEC-152 the CLI exits 2 when --repo names no directory', (t) => {
  const missing = path.join(tempDir(t, 'viewsesh-workflow-lint-missing-'), 'absent');
  const r = runCli(['--repo', missing]);
  assert.equal(r.status, 2, describeRun(r));
  assert.ok(r.stderr.includes(missing), `expected the missing directory named on stderr; ${describeRun(r)}`);
});
