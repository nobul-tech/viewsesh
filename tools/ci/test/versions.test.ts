// Tests for `npm run ci:versions` (tools/ci/src/versions.ts), RFC-0008
// REQ-BLD-104: the versions a repository pins (`.node-version`, the floor
// and each release's SQLite in `.github/tool-pins.json`, `.python-version`),
// the comparison with the versions a runtime reports, and the CLI, which
// prints the three versions, appends them to the job summary and exits 1
// naming each difference. Each repository is generated under os.tmpdir();
// the expected values come from the files a test writes, its own constants
// and `process.versions` of this test's Node.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { compareVersions, type Expected, expectedVersions } from '../src/versions.ts';
import { cleanEnv, REPO_ROOT, tempDir } from './git-fixture.ts';

const CLI = path.join(REPO_ROOT, 'tools', 'ci', 'src', 'versions.ts');

// The generated repository's pins: a current release and a floor, each with
// its own SQLite, so a test can tell which release a value came from.
const CURRENT = '26.1.2';
const CURRENT_SQLITE = '3.51.1';
const FLOOR = '24.3.4';
const FLOOR_SQLITE = '3.47.2';

interface RepoFiles {
  nodeVersion?: string;
  pythonVersion?: string;
  releases?: Record<string, string>;
  floor?: string;
}

/** A pins file holding `releases` (release -> sqlite) and `floor`, with the objects readPins needs. */
function pinsText(releases: Record<string, string>, floor: string): string {
  const node: { floor: string; releases: Record<string, unknown> } = { floor, releases: {} };
  for (const [release, sqlite] of Object.entries(releases)) {
    node.releases[release] = { archives: {}, record: 'docs/engineering/tool-evaluations/node.md', sqlite };
  }
  return `${JSON.stringify({ actions: {}, node, tools: {} }, null, 2)}\n`;
}

/** A generated repository with `.node-version`, `.python-version` and `.github/tool-pins.json`; a version file given as '' is left out. */
function repoWith(t: TestContext, files: RepoFiles = {}): string {
  const repo = tempDir(t, 'viewsesh-versions-');
  const { nodeVersion = `${CURRENT}\n`, pythonVersion = '3.15.3\n', releases = { [CURRENT]: CURRENT_SQLITE, [FLOOR]: FLOOR_SQLITE }, floor = FLOOR } = files;
  if (nodeVersion !== '') fs.writeFileSync(path.join(repo, '.node-version'), nodeVersion);
  if (pythonVersion !== '') fs.writeFileSync(path.join(repo, '.python-version'), pythonVersion);
  fs.mkdirSync(path.join(repo, '.github'));
  fs.writeFileSync(path.join(repo, '.github', 'tool-pins.json'), pinsText(releases, floor));
  return repo;
}

test('REQ-BLD-104 expectedVersions gives the .node-version release, the SQLite the pins record for it, and the major.minor of .python-version', (t) => {
  const repo = repoWith(t);
  assert.deepEqual(expectedVersions(repo, false), { node: CURRENT, sqlite: CURRENT_SQLITE, pythonMinor: '3.15' });
});

test('REQ-BLD-104 expectedVersions with floor gives the floor release the pins name and its SQLite', (t) => {
  const repo = repoWith(t);
  assert.deepEqual(expectedVersions(repo, true), { node: FLOOR, sqlite: FLOOR_SQLITE, pythonMinor: '3.15' });
});

test('REQ-BLD-104 expectedVersions reads the pins file it is given in place of the repository one', (t) => {
  const repo = repoWith(t);
  const other = path.join(tempDir(t, 'viewsesh-versions-pins-'), 'pins.json');
  fs.writeFileSync(other, pinsText({ [CURRENT]: '3.99.9', '24.9.9': '3.88.8' }, '24.9.9'));
  assert.deepEqual(expectedVersions(repo, false, other), { node: CURRENT, sqlite: '3.99.9', pythonMinor: '3.15' });
  assert.deepEqual(expectedVersions(repo, true, other), { node: '24.9.9', sqlite: '3.88.8', pythonMinor: '3.15' });
});

test('REQ-BLD-104 expectedVersions throws naming a release the pins file does not hold', (t) => {
  const missing = repoWith(t, { nodeVersion: '26.9.9\n' });
  assert.throws(() => expectedVersions(missing, false), /26\.9\.9/);
  const missingFloor = repoWith(t, { floor: '24.0.1' });
  assert.throws(() => expectedVersions(missingFloor, true), /24\.0\.1/);
});

test('REQ-BLD-104 expectedVersions throws naming a missing .node-version', (t) => {
  const repo = repoWith(t, { nodeVersion: '' });
  assert.throws(() => expectedVersions(repo, false), /\.node-version/);
});

test('REQ-BLD-104 expectedVersions throws naming a .python-version that is missing or holds no major.minor version', (t) => {
  for (const pythonVersion of ['', 'three\n', '3\n']) {
    const repo = repoWith(t, { pythonVersion });
    assert.throws(() => expectedVersions(repo, false), /\.python-version/, `.python-version ${JSON.stringify(pythonVersion)}`);
  }
});

const EXPECTED: Expected = { node: '26.15.0', sqlite: '3.54.1', pythonMinor: '3.15' };

/** Asserts `messages` is one message that names `runtime` (case-insensitive) and each of `values`. */
function assertOneMessage(messages: string[], runtime: string, values: string[]): void {
  assert.equal(messages.length, 1, `expected one message; got ${JSON.stringify(messages)}`);
  assert.match(messages[0], new RegExp(runtime, 'i'), `the message names ${runtime}`);
  for (const value of values) assert.ok(messages[0].includes(value), `expected ${value} in ${JSON.stringify(messages[0])}`);
}

test('REQ-BLD-104 compareVersions gives one message for each runtime that differs, naming it with the actual and expected values, and none when all match', () => {
  assertOneMessage(compareVersions({ node: '26.3.1', sqlite: '3.54.1', python: '3.15.3' }, EXPECTED), 'node', ['26.3.1', '26.15.0']);
  assertOneMessage(compareVersions({ node: '26.15.0', sqlite: '3.53.2', python: '3.15.3' }, EXPECTED), 'sqlite', ['3.53.2', '3.54.1']);
  assertOneMessage(compareVersions({ node: '26.15.0', sqlite: '3.54.1', python: '3.14.2' }, EXPECTED), 'python', ['3.14.2', '3.15']);
  assert.deepEqual(compareVersions({ node: '26.15.0', sqlite: '3.54.1', python: '3.15.3' }, EXPECTED), []);
});

test('REQ-BLD-104 compareVersions compares Python by its major.minor version only', () => {
  for (const python of ['3.15.0', '3.15.3', '3.15.12']) {
    assert.deepEqual(compareVersions({ node: '26.15.0', sqlite: '3.54.1', python }, EXPECTED), [], `python ${python}`);
  }
  for (const python of ['3.150.0', '3.1.5', '4.15.0']) {
    assertOneMessage(compareVersions({ node: '26.15.0', sqlite: '3.54.1', python }, EXPECTED), 'python', [python, '3.15']);
  }
});

test('REQ-BLD-104 compareVersions reports a missing Python as a difference', () => {
  assertOneMessage(compareVersions({ node: '26.15.0', sqlite: '3.54.1' }, EXPECTED), 'python', ['3.15']);
});

test('REQ-BLD-104 compareVersions gives three messages for three differences, one per runtime', () => {
  const messages = compareVersions({ node: '24.24.0', sqlite: '3.50.4', python: '3.14.2' }, EXPECTED);
  assert.equal(messages.length, 3, JSON.stringify(messages));
  for (const [runtime, actual] of [
    ['node', '24.24.0'],
    ['sqlite', '3.50.4'],
    ['python', '3.14.2'],
  ]) {
    const found = messages.filter((m) => new RegExp(runtime, 'i').test(m) && m.includes(actual));
    assert.equal(found.length, 1, `expected one message naming ${runtime} ${actual}; got ${JSON.stringify(messages)}`);
  }
});

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the CLI with `args` from the repository root, as npm runs it, with GITHUB_STEP_SUMMARY unset unless `extraEnv` sets it. */
function runCli(args: string[], extraEnv: Record<string, string> = {}): Run {
  const env = cleanEnv();
  delete env.GITHUB_STEP_SUMMARY;
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, env: { ...env, ...extraEnv }, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.error, undefined, `the CLI did not run: ${r.error?.message ?? ''}`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function describeRun(r: Run): string {
  return `status ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`;
}

/** The stdout lines of a run. */
function lines(r: Run): string[] {
  return r.stdout.split(/\r?\n/);
}

// A Node release this test's Node is not, so the CLI finds a difference.
const OTHER_NODE = '1.2.3';

test('REQ-BLD-104 the CLI exits 1 when Node differs from .node-version, naming the Node it runs under and the pinned release', (t) => {
  const repo = repoWith(t, { nodeVersion: `${OTHER_NODE}\n`, releases: { [OTHER_NODE]: '3.0.1', [FLOOR]: FLOOR_SQLITE } });
  const r = runCli(['--repo', repo]);
  assert.equal(r.status, 1, describeRun(r));
  assert.ok(r.stderr.includes(process.versions.node), `expected the running Node ${process.versions.node} on stderr; ${describeRun(r)}`);
  assert.ok(r.stderr.includes(OTHER_NODE), `expected the pinned ${OTHER_NODE} on stderr; ${describeRun(r)}`);
  assert.ok(lines(r).includes(`node ${process.versions.node}`), `expected the line "node ${process.versions.node}"; ${describeRun(r)}`);
});

test('REQ-BLD-104 the CLI with --floor compares Node with the floor release the pins name', (t) => {
  const node = process.versions.node;
  const sqlite = process.versions.sqlite ?? '';
  const repo = repoWith(t, { nodeVersion: `${node}\n`, releases: { [node]: sqlite, [OTHER_NODE]: '3.0.1' }, floor: OTHER_NODE });
  const floor = runCli(['--floor', '--repo', repo]);
  assert.equal(floor.status, 1, describeRun(floor));
  assert.ok(floor.stderr.includes(OTHER_NODE), `expected the floor ${OTHER_NODE} on stderr; ${describeRun(floor)}`);
  const current = runCli(['--repo', repo]);
  assert.ok([0, 1].includes(current.status ?? -1), describeRun(current));
  assert.equal(current.stderr.includes(OTHER_NODE), false, `without --floor the floor is not compared; ${describeRun(current)}`);
});

test('REQ-BLD-104 the CLI appends a Markdown table of node, sqlite and python to GITHUB_STEP_SUMMARY', (t) => {
  const repo = repoWith(t, { nodeVersion: `${OTHER_NODE}\n`, releases: { [OTHER_NODE]: '3.0.1', [FLOOR]: FLOOR_SQLITE } });
  const summary = path.join(tempDir(t, 'viewsesh-versions-summary-'), 'summary.md');
  fs.writeFileSync(summary, '# earlier step\n');
  const r = runCli(['--repo', repo], { GITHUB_STEP_SUMMARY: summary });
  assert.notEqual(r.status, null, describeRun(r));
  const text = fs.readFileSync(summary, 'utf8');
  assert.ok(text.startsWith('# earlier step\n'), `the summary keeps what earlier steps wrote; got ${JSON.stringify(text)}`);
  const rows = text.split(/\r?\n/).filter((line) => line.trim().startsWith('|'));
  assert.ok(
    rows.some((row) => /^\|\s*:?-{3,}/.test(row.trim())),
    `expected a Markdown table separator row; got ${JSON.stringify(text)}`,
  );
  // The table may list the runtimes in rows or in columns; it names each and the versions of the two this test knows.
  const table = rows.join('\n');
  for (const runtime of ['node', 'sqlite', 'python']) {
    assert.match(table, new RegExp(runtime, 'i'), `expected the table to name ${runtime}; got ${JSON.stringify(text)}`);
  }
  for (const value of [process.versions.node, process.versions.sqlite ?? '']) {
    assert.ok(table.includes(value), `expected ${value} in the table; got ${JSON.stringify(text)}`);
  }
});

test('REQ-BLD-104 the CLI over the repository root prints the node, sqlite and python lines', () => {
  const r = runCli(['--repo', REPO_ROOT]);
  // This test's Node and Python may differ from the pins (a workstation), so the exit code may be 0 or 1.
  assert.ok([0, 1].includes(r.status ?? -1), describeRun(r));
  const out = lines(r);
  assert.ok(out.includes(`node ${process.versions.node}`), `expected the line "node ${process.versions.node}"; ${describeRun(r)}`);
  assert.ok(out.includes(`sqlite ${process.versions.sqlite}`), `expected the line "sqlite ${process.versions.sqlite}"; ${describeRun(r)}`);
  assert.ok(
    out.some((line) => line.startsWith('python ')),
    `expected a line starting "python "; ${describeRun(r)}`,
  );
});

test('REQ-BLD-104 the CLI exits non-zero naming .node-version when the repository has none', (t) => {
  const repo = repoWith(t, { nodeVersion: '' });
  const r = runCli(['--repo', repo]);
  assert.notEqual(r.status, 0, describeRun(r));
  assert.ok(r.stderr.includes('.node-version'), `expected .node-version named on stderr; ${describeRun(r)}`);
});

test('REQ-BLD-104 the CLI prints its usage for --help and exits 0, and exits 2 for an unknown option', () => {
  const help = runCli(['--help']);
  assert.equal(help.status, 0, describeRun(help));
  assert.match(help.stdout, /usage/i, describeRun(help));
  assert.ok(help.stdout.includes('--floor') && help.stdout.includes('--repo'), `expected the usage to name --floor and --repo; ${describeRun(help)}`);
  const bogus = runCli(['--bogus']);
  assert.equal(bogus.status, 2, describeRun(bogus));
});
