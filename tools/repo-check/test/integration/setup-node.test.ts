// Integration tests for the Node setup action's download step
// (.github/actions/setup-node/action.yml, step `node`; RFC-0008 REQ-BLD-010
// and its Test plan row, "a generated archive with one changed byte fails the
// setup step"; contract 305f-15-ci section 4). The step's run script is read
// from the action and run the way GitHub runs a `shell: bash` step
// (`bash --noprofile --norc -eo pipefail <file>`), in a generated workspace
// holding `.node-version` and `.github/tool-pins.json`, with RUNNER_OS,
// RUNNER_ARCH, RUNNER_TEMP, GITHUB_PATH and NODE_DIST_URL set by the test.
// NODE_DIST_URL points at a local HTTP server on 127.0.0.1 that serves
// generated archives at `/v<release>/<file>`, as nodejs.org/dist lays them
// out. The step needs bash, curl and jq; the success cases also need tar with
// xz. A missing tool fails the test, naming it.

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { after, before, test } from 'node:test';
import { parse } from 'yaml';
import { REPO_ROOT } from '../fixture-repo.ts';

const ACTION = path.join(REPO_ROOT, '.github', 'actions', 'setup-node', 'action.yml');
const TIMEOUT = 60_000;

// RUNNER_OS and RUNNER_ARCH by platform key (contract section 4).
const RUNNERS: Record<string, [string, string]> = {
  'darwin-arm64': ['macOS', 'ARM64'],
  'linux-arm64': ['Linux', 'ARM64'],
  'linux-x64': ['Linux', 'X64'],
  'win32-arm64': ['Windows', 'ARM64'],
  'win32-x64': ['Windows', 'X64'],
};

// The official archive name ending of each platform key.
const ENDINGS: Record<string, string> = {
  'darwin-arm64': 'darwin-arm64.tar.xz',
  'linux-arm64': 'linux-arm64.tar.xz',
  'linux-x64': 'linux-x64.tar.xz',
  'win32-arm64': 'win-arm64.zip',
  'win32-x64': 'win-x64.zip',
};

const HOST = `${process.platform}-${process.arch}`;

// The success cases run a generated `bin/node` shell script, so they run
// where the runner image extracts a .tar.xz and runs a script as `node`.
const SUCCESS_SKIP: string | false =
  process.platform === 'win32'
    ? 'the generated node is a shell script; on Windows the step runs node.exe from a .zip'
    : Object.hasOwn(RUNNERS, HOST)
      ? false
      : `no official Node archive platform for ${HOST}`;

function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Deterministic bytes standing in for an archive the step never extracts. */
function sampleBytes(length: number, seed: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 31 + seed * 17 + 7) & 0xff);
}

function archiveFile(release: string, platform: string): string {
  return `node-v${release}-${ENDINGS[platform]}`;
}

// The bash GitHub runs for `shell: bash`: Git Bash on Windows, else PATH's.
function bashCommand(): string {
  if (process.platform !== 'win32') return 'bash';
  const gitBash = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'bin', 'bash.exe');
  return fs.existsSync(gitBash) ? gitBash : 'bash';
}

const BASH = bashCommand();

/** Fails, naming the tool, when one the step needs does not run. */
function requireTools(): void {
  for (const [name, command] of [
    ['bash', BASH],
    ['curl', 'curl'],
    ['jq', 'jq'],
  ]) {
    const r = spawnSync(command, ['--version'], { encoding: 'utf8' });
    assert.equal(r.status, 0, `the setup action test needs ${name} (${command}): ${r.error?.message ?? r.stderr}`);
  }
}

// The local server: routes are added by each test before it runs the step.
const routes = new Map<string, Uint8Array>();
const requests: string[] = [];
let server: http.Server;
let base = '';

before(async () => {
  server = http.createServer((req, res) => {
    const url = req.url ?? '';
    requests.push(url);
    const body = routes.get(url);
    if (body === undefined) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': String(body.length) });
    res.end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

/** The run script of the action's `node` step. */
function nodeStepScript(): string {
  const action = parse(fs.readFileSync(ACTION, 'utf8')) as { runs?: { steps?: { id?: unknown; run?: unknown }[] } };
  const step = action.runs?.steps?.find((s) => s.id === 'node');
  assert.ok(step !== undefined && typeof step.run === 'string', `${ACTION} has a step with id node and a run script`);
  return step.run;
}

interface Workspace {
  dir: string;
  /** The checkout: .node-version and .github/tool-pins.json. */
  repo: string;
  /** RUNNER_TEMP. */
  temp: string;
  /** GITHUB_PATH, created empty. */
  githubPath: string;
}

type Archives = Record<string, { file: string; sha256: string }>;

/** A workspace whose .node-version names `release` and whose pins hold `archives` for that release. */
function workspace(t: TestContext, release: string, pinnedRelease: string, archives: Archives): Workspace {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-setup-node-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const repo = path.join(dir, 'repo');
  const temp = path.join(dir, 'runner-temp');
  fs.mkdirSync(path.join(repo, '.github'), { recursive: true });
  fs.mkdirSync(temp);
  fs.writeFileSync(path.join(repo, '.node-version'), `${release}\n`);
  const pins = {
    actions: {},
    node: {
      floor: '28.3.4',
      releases: { [pinnedRelease]: { archives, record: 'docs/engineering/tool-evaluations/node.md', sqlite: '3.60.2' } },
    },
    tools: {},
  };
  fs.writeFileSync(path.join(repo, '.github', 'tool-pins.json'), `${JSON.stringify(pins, null, 2)}\n`);
  const githubPath = path.join(dir, 'github-path');
  fs.writeFileSync(githubPath, '');
  return { dir, repo, temp, githubPath };
}

interface StepRun {
  code: number | null;
  output: string;
  /** The server requests made while the step ran. */
  seen: string[];
}

/** Runs the `node` step in `ws` as GitHub runs a bash step, with the runner's OS and architecture. */
async function runNodeStep(ws: Workspace, runnerOs: string, runnerArch: string): Promise<StepRun> {
  requireTools();
  const script = path.join(ws.dir, 'node-step.sh');
  fs.writeFileSync(script, nodeStepScript());
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('GITHUB_') && !key.startsWith('RUNNER_') && key !== 'NODE_DIST_URL' && key !== 'NODE_TEST_CONTEXT') env[key] = value;
  }
  Object.assign(env, {
    RUNNER_OS: runnerOs,
    RUNNER_ARCH: runnerArch,
    RUNNER_TEMP: ws.temp,
    GITHUB_PATH: ws.githubPath,
    NODE_DIST_URL: base,
    NO_PROXY: '127.0.0.1',
    no_proxy: '127.0.0.1',
  });
  const start = requests.length;
  return await new Promise<StepRun>((resolve, reject) => {
    const child = spawn(BASH, ['--noprofile', '--norc', '-eo', 'pipefail', script], { cwd: ws.repo, env });
    let output = '';
    child.stdout.on('data', (d: Buffer) => {
      output += d.toString('utf8');
    });
    child.stderr.on('data', (d: Buffer) => {
      output += d.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output, seen: requests.slice(start) }));
  });
}

function githubPathText(ws: Workspace): string {
  return fs.readFileSync(ws.githubPath, 'utf8');
}

function assertFailed(r: StepRun, ws: Workspace): void {
  assert.notEqual(r.code, 0, `expected the node step to fail; output:\n${r.output}`);
  assert.equal(githubPathText(ws), '', 'expected nothing appended to GITHUB_PATH');
}

/** An official-shaped .tar.xz: `node-v<release>-<platform>/bin/node`, a script printing `v<printed>`, built with the system tar. */
function nodeArchive(ws: Workspace, release: string, platform: string, printed: string): Uint8Array {
  const top = `node-v${release}-${platform}`;
  const build = path.join(ws.dir, 'build');
  fs.mkdirSync(path.join(build, top, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(build, top, 'bin', 'node'), `#!/bin/sh\necho v${printed}\n`, { mode: 0o755 });
  const out = path.join(ws.dir, archiveFile(release, platform));
  const r = spawnSync('tar', ['-cJf', out, '-C', build, top], { encoding: 'utf8', env: { ...process.env, COPYFILE_DISABLE: '1' } });
  assert.equal(r.status, 0, `the setup action test needs tar with xz (tar -cJf): ${r.error?.message ?? r.stderr}`);
  return fs.readFileSync(out);
}

// Test titles stay literal strings: `trace` reads each test's first string argument.
test('REQ-BLD-010 one changed byte in the archive fails the node step, naming both SHA-256s, with no archive left and nothing on PATH', {
  timeout: TIMEOUT,
}, async (t) => {
  const release = '30.1.2';
  const platform = 'linux-x64';
  const file = archiveFile(release, platform);
  const original = sampleBytes(4096, 1);
  const served = Uint8Array.from(original);
  served[2000] ^= 0x01;
  routes.set(`/v${release}/${file}`, served);
  const ws = workspace(t, release, release, { [platform]: { file, sha256: sha256(original) } });
  const r = await runNodeStep(ws, 'Linux', 'X64');
  assertFailed(r, ws);
  assert.ok(r.seen.includes(`/v${release}/${file}`), `expected a request for /v${release}/${file}; saw ${JSON.stringify(r.seen)}`);
  assert.ok(r.output.includes(sha256(original)), `expected the output to name the pinned SHA-256; output:\n${r.output}`);
  assert.ok(r.output.includes(sha256(served)), `expected the output to name the actual SHA-256; output:\n${r.output}`);
  assert.equal(fs.existsSync(path.join(ws.temp, 'viewsesh-node', file)), false, 'expected the archive removed');
});

for (const [runnerOs, runnerArch, named] of [
  ['Linux', 'S390X', 'S390X'],
  ['FreeBSD', 'X64', 'FreeBSD'],
]) {
  test(`REQ-BLD-010 a runner ${runnerOs} ${runnerArch} with no Node archive platform fails the node step, naming ${named}`, { timeout: TIMEOUT }, async (t) => {
    const release = '30.1.2';
    const archives: Archives = {};
    for (const platform of Object.keys(ENDINGS)) archives[platform] = { file: archiveFile(release, platform), sha256: sha256(sampleBytes(64, 2)) };
    const ws = workspace(t, release, release, archives);
    const r = await runNodeStep(ws, runnerOs, runnerArch);
    assertFailed(r, ws);
    assert.ok(r.output.includes(named), `expected the output to name ${named}; output:\n${r.output}`);
  });
}

test('REQ-BLD-010 a .node-version release that tool-pins.json does not pin fails the node step, naming it', { timeout: TIMEOUT }, async (t) => {
  const ws = workspace(t, '99.0.0', '30.1.2', { 'linux-x64': { file: archiveFile('30.1.2', 'linux-x64'), sha256: sha256(sampleBytes(64, 3)) } });
  const r = await runNodeStep(ws, 'Linux', 'X64');
  assertFailed(r, ws);
  assert.ok(r.output.includes('99.0.0'), `expected the output to name 99.0.0; output:\n${r.output}`);
  assert.deepEqual(r.seen, [], 'expected no download');
});

test('REQ-BLD-010 a platform the pinned release has no archive for fails the node step, naming the release and platform', { timeout: TIMEOUT }, async (t) => {
  const release = '30.2.2';
  const ws = workspace(t, release, release, { 'linux-x64': { file: archiveFile(release, 'linux-x64'), sha256: sha256(sampleBytes(64, 4)) } });
  const r = await runNodeStep(ws, 'Linux', 'ARM64');
  assertFailed(r, ws);
  assert.ok(r.output.includes(release), `expected the output to name ${release}; output:\n${r.output}`);
  assert.ok(r.output.includes('linux-arm64'), `expected the output to name linux-arm64; output:\n${r.output}`);
  assert.deepEqual(r.seen, [], 'expected no download');
});

test('REQ-BLD-010 an archive the server does not have (404) fails the node step with nothing appended to GITHUB_PATH', { timeout: TIMEOUT }, async (t) => {
  const release = '30.4.4';
  const file = archiveFile(release, 'linux-x64');
  const ws = workspace(t, release, release, { 'linux-x64': { file, sha256: sha256(sampleBytes(64, 5)) } });
  const r = await runNodeStep(ws, 'Linux', 'X64');
  assertFailed(r, ws);
  assert.ok(r.seen.includes(`/v${release}/${file}`), `expected a request for /v${release}/${file}; saw ${JSON.stringify(r.seen)}`);
});

test('REQ-BLD-010 a matching official-shaped archive installs: its bin directory goes to GITHUB_PATH and the archive is removed', {
  timeout: TIMEOUT,
  skip: SUCCESS_SKIP,
}, async (t) => {
  const release = '30.7.7';
  const platform = HOST;
  const file = archiveFile(release, platform);
  const ws = workspace(t, release, release, {});
  const bytes = nodeArchive(ws, release, platform, release);
  const pinsFile = path.join(ws.repo, '.github', 'tool-pins.json');
  const pins = JSON.parse(fs.readFileSync(pinsFile, 'utf8'));
  pins.node.releases[release].archives[platform] = { file, sha256: sha256(bytes) };
  fs.writeFileSync(pinsFile, `${JSON.stringify(pins, null, 2)}\n`);
  routes.set(`/v${release}/${file}`, bytes);
  const [runnerOs, runnerArch] = RUNNERS[platform];
  const r = await runNodeStep(ws, runnerOs, runnerArch);
  assert.equal(r.code, 0, `expected the node step to pass; output:\n${r.output}`);
  assert.ok(r.seen.includes(`/v${release}/${file}`), `expected a request for /v${release}/${file}; saw ${JSON.stringify(r.seen)}`);
  const bin = path.join(ws.temp, 'viewsesh-node', `node-v${release}-${platform}`, 'bin');
  assert.deepEqual(githubPathText(ws).split('\n').filter((l) => l !== ''), [bin]);
  assert.equal(fs.existsSync(path.join(ws.temp, 'viewsesh-node', file)), false, 'expected the archive removed');
});

test('REQ-BLD-010 a matching archive whose node prints another version fails the node step', { timeout: TIMEOUT, skip: SUCCESS_SKIP }, async (t) => {
  const release = '30.8.8';
  const platform = HOST;
  const file = archiveFile(release, platform);
  const ws = workspace(t, release, release, {});
  const bytes = nodeArchive(ws, release, platform, '30.8.9');
  const pinsFile = path.join(ws.repo, '.github', 'tool-pins.json');
  const pins = JSON.parse(fs.readFileSync(pinsFile, 'utf8'));
  pins.node.releases[release].archives[platform] = { file, sha256: sha256(bytes) };
  fs.writeFileSync(pinsFile, `${JSON.stringify(pins, null, 2)}\n`);
  routes.set(`/v${release}/${file}`, bytes);
  const [runnerOs, runnerArch] = RUNNERS[platform];
  const r = await runNodeStep(ws, runnerOs, runnerArch);
  assertFailed(r, ws);
  assert.ok(r.seen.includes(`/v${release}/${file}`), `expected a request for /v${release}/${file}; saw ${JSON.stringify(r.seen)}`);
});
