// Tests for `npm run ci:fetch-tool -- <name>` (tools/ci/src/fetch-tool.ts),
// RFC-0008 REQ-BLD-091 and its Test plan row: a local HTTP server on
// 127.0.0.1 serves generated archives, and a generated tool-pins.json points
// at it. The CLI runs as a child process of this test's Node; fetchTool is
// also called in-process. Destinations live under os.tmpdir() and are
// removed after each test.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { after, before, test } from 'node:test';
import { FetchError, fetchTool } from '../src/fetch-tool.ts';
import { assertBytes, concat, sampleBytes, tarGz, zip } from './archives.ts';

const CLI = path.resolve(import.meta.dirname, '..', 'src', 'fetch-tool.ts');

// The runner's OS and architecture, as the pins file keys them (contract 1).
const HOST = `${process.platform}-${process.arch}`;

const DEMO_BIN = concat([new TextEncoder().encode('#!/bin/sh\necho demo\n'), sampleBytes(3000, 7)]);
const DEMO_EXE = sampleBytes(2048, 8);
const HOSTED_BIN = sampleBytes(1500, 9);

const DEMO_TGZ = tarGz([
  { name: 'demo_1.2.3/', type: '5' },
  { name: 'demo_1.2.3/bin/', type: '5' },
  { name: 'demo_1.2.3/bin/demo', data: DEMO_BIN, mode: 0o755 },
  { name: 'demo_1.2.3/README.md', data: 'demo\n' },
]);
const DEMO_ZIP = zip([
  { name: 'bin/', method: 0 },
  { name: 'bin/demo.exe', data: DEMO_EXE, method: 8, descriptor: true },
  { name: 'LICENSE', data: 'MIT\n', method: 8 },
]);
const HOSTED_TGZ = tarGz([{ name: 'hosted', data: HOSTED_BIN, mode: 0o755 }]);

// The tampered archive: the pin records the original's SHA-256, the server
// serves a copy with one byte changed.
const TAMPERED_ORIGINAL = tarGz([{ name: 'tampered', data: sampleBytes(800, 10), mode: 0o755 }]);
const TAMPERED_SERVED = Uint8Array.from(TAMPERED_ORIGINAL);
TAMPERED_SERVED[TAMPERED_SERVED.length - 20] ^= 0x01;

function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

const ROUTES: Record<string, Uint8Array> = {
  '/demo_1.2.3_linux_x64.tar.gz': DEMO_TGZ,
  '/demo_1.2.3_windows_x64.zip': DEMO_ZIP,
  '/hosted_4.5.6.tar.gz': HOSTED_TGZ,
  '/tampered_9.9.9.tar.gz': TAMPERED_SERVED,
};

let server: http.Server;
let base = '';
const requests: string[] = [];

before(async () => {
  server = http.createServer((req, res) => {
    const url = req.url ?? '';
    requests.push(url);
    const body = ROUTES[url];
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

/** The requests the server saw while `fn` ran. */
async function requestsDuring<T>(fn: () => Promise<T>): Promise<{ value: T; seen: string[] }> {
  const start = requests.length;
  const value = await fn();
  return { value, seen: requests.slice(start) };
}

function pinsJson(): unknown {
  return {
    actions: {},
    node: { floor: '24.24.0', releases: {} },
    tools: {
      demo: {
        platforms: {
          'darwin-arm64': { path: 'demo_1.2.3/bin/demo', sha256: sha256(DEMO_TGZ), url: `${base}/missing_1.2.3.tar.gz` },
          'linux-arm64': { path: 'demo_1.2.3/bin/absent', sha256: sha256(DEMO_TGZ), url: `${base}/demo_1.2.3_linux_x64.tar.gz` },
          'linux-x64': { path: 'demo_1.2.3/bin/demo', sha256: sha256(DEMO_TGZ), url: `${base}/demo_1.2.3_linux_x64.tar.gz` },
          'win32-x64': { path: 'bin/demo.exe', sha256: sha256(DEMO_ZIP), url: `${base}/demo_1.2.3_windows_x64.zip` },
        },
        record: 'docs/engineering/tool-evaluations/demo.md',
        version: '1.2.3',
      },
      hosted: {
        platforms: { [HOST]: { path: 'hosted', sha256: sha256(HOSTED_TGZ), url: `${base}/hosted_4.5.6.tar.gz` } },
        record: 'docs/engineering/tool-evaluations/hosted.md',
        version: '4.5.6',
      },
      tampered: {
        platforms: { 'linux-x64': { path: 'tampered', sha256: sha256(TAMPERED_ORIGINAL), url: `${base}/tampered_9.9.9.tar.gz` } },
        record: 'docs/engineering/tool-evaluations/tampered.md',
        version: '9.9.9',
      },
    },
  };
}

interface Fixture {
  pinsFile: string;
  dest: string;
  dir: string;
}

/** A temp directory holding a generated pins file and an empty destination. */
function fixture(t: TestContext): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-fetch-tool-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const pinsFile = path.join(dir, 'tool-pins.json');
  fs.writeFileSync(pinsFile, `${JSON.stringify(pinsJson(), null, 2)}\n`);
  const dest = path.join(dir, 'dest');
  fs.mkdirSync(dest);
  return { pinsFile, dest, dir };
}

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the CLI asynchronously, so this process's server can answer it. */
function runCli(args: string[], extraEnv: Record<string, string> = {}): Promise<Run> {
  const env: Record<string, string | undefined> = { ...process.env, ...extraEnv };
  delete env.NODE_TEST_CONTEXT;
  if (extraEnv.GITHUB_PATH === undefined) delete env.GITHUB_PATH;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d: string) => {
      stdout += d;
    });
    child.stderr.on('data', (d: string) => {
      stderr += d;
    });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

function fetchArgs(f: Fixture, name: string, platform?: string): string[] {
  const args = [name, '--pins', f.pinsFile, '--dest', f.dest];
  return platform === undefined ? args : [...args, '--platform', platform];
}

function describeRun(r: Run): string {
  return `status ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`;
}

function assertIncludes(text: string, needles: string[], what: string): void {
  for (const n of needles) assert.ok(text.includes(n), `expected ${what} to name ${n}; got: ${text}`);
}

test('REQ-BLD-091 the CLI fetches the pinned tar.gz member, keeps it under <dest>/<name>-<version>/ and prints its path', async (t) => {
  const f = fixture(t);
  const { value: r, seen } = await requestsDuring(() => runCli(fetchArgs(f, 'demo', 'linux-x64')));
  assert.equal(r.status, 0, describeRun(r));
  const expected = path.join(f.dest, 'demo-1.2.3', 'demo');
  assert.equal(r.stdout.trim(), expected);
  assert.equal(r.stdout.split('\n').filter((l) => l.length > 0).length, 1, `one line on stdout: ${r.stdout}`);
  assertBytes(fs.readFileSync(expected), DEMO_BIN, expected);
  assert.deepEqual(fs.readdirSync(f.dest), ['demo-1.2.3']);
  assert.deepEqual(fs.readdirSync(path.join(f.dest, 'demo-1.2.3')), ['demo'], 'no temporary file is left beside the binary');
  assertIncludes(r.stderr, ['demo', '1.2.3', 'linux-x64', 'SHA-256'], 'the stderr note');
  assert.deepEqual(seen, ['/demo_1.2.3_linux_x64.tar.gz'], 'only the pinned URL is downloaded');
});

test('REQ-BLD-091 the fetched binary is executable (mode 0755) where the OS has POSIX modes', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'linux-x64'));
  assert.equal(r.status, 0, describeRun(r));
  const file = path.join(f.dest, 'demo-1.2.3', 'demo');
  assert.ok(fs.existsSync(file), `expected ${file}`);
  if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o755);
});

test('REQ-BLD-091 the CLI replaces a binary already at the destination', async (t) => {
  const f = fixture(t);
  const file = path.join(f.dest, 'demo-1.2.3', 'demo');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'an older copy');
  const r = await runCli(fetchArgs(f, 'demo', 'linux-x64'));
  assert.equal(r.status, 0, describeRun(r));
  assertBytes(fs.readFileSync(file), DEMO_BIN, file);
});

test('REQ-BLD-091 without --platform the CLI fetches the entry of the runner OS and architecture', async (t) => {
  const f = fixture(t);
  const { value: r, seen } = await requestsDuring(() => runCli(fetchArgs(f, 'hosted')));
  assert.equal(r.status, 0, describeRun(r));
  const expected = path.join(f.dest, 'hosted-4.5.6', 'hosted');
  assert.equal(r.stdout.trim(), expected);
  assertBytes(fs.readFileSync(expected), HOSTED_BIN, expected);
  assert.deepEqual(seen, ['/hosted_4.5.6.tar.gz']);
});

test('REQ-BLD-091 a zip member for a win32-x64 entry keeps its .exe name', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'win32-x64'));
  assert.equal(r.status, 0, describeRun(r));
  const expected = path.join(f.dest, 'demo-1.2.3', 'demo.exe');
  assert.equal(r.stdout.trim(), expected);
  assertBytes(fs.readFileSync(expected), DEMO_EXE, expected);
});

test('REQ-BLD-091 an archive with one changed byte exits 1, names both SHA-256s and leaves no file at the destination', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'tampered', 'linux-x64'));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, ['tampered', sha256(TAMPERED_ORIGINAL), sha256(TAMPERED_SERVED), `${base}/tampered_9.9.9.tar.gz`], 'stderr');
  assert.equal(fs.existsSync(path.join(f.dest, 'tampered-9.9.9')), false, 'no <dest>/tampered-9.9.9 directory');
  assert.deepEqual(fs.readdirSync(f.dest), [], 'nothing is written to the destination');
  assert.equal(r.stdout, '', 'no path is printed');
});

test('REQ-BLD-091 an unknown tool exits 2, names it, lists the pinned tools and downloads nothing', async (t) => {
  const f = fixture(t);
  const { value: r, seen } = await requestsDuring(() => runCli(fetchArgs(f, 'nosuchtool', 'linux-x64')));
  assert.equal(r.status, 2, describeRun(r));
  assertIncludes(r.stderr, ['nosuchtool', 'demo', 'hosted', 'tampered'], 'stderr');
  assert.deepEqual(seen, []);
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 a platform the tool lacks exits 1, names tool, platform and the pinned platforms, and downloads nothing', async (t) => {
  const f = fixture(t);
  const { value: r, seen } = await requestsDuring(() => runCli(fetchArgs(f, 'demo', 'freebsd-x64')));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, ['demo', 'freebsd-x64', 'linux-x64', 'win32-x64'], 'stderr');
  assert.deepEqual(seen, []);
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 an HTTP 404 exits 1 naming the URL and status, and leaves no file', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'darwin-arm64'));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, [`${base}/missing_1.2.3.tar.gz`, '404'], 'stderr');
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 a pinned member missing from the archive exits 1 naming the member and URL, and leaves no file', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'linux-arm64'));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, ['demo_1.2.3/bin/absent', `${base}/demo_1.2.3_linux_x64.tar.gz`], 'stderr');
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 with GITHUB_PATH set, the binary directory is appended to that file', async (t) => {
  const f = fixture(t);
  const githubPath = path.join(f.dir, 'github-path');
  fs.writeFileSync(githubPath, '/earlier/entry\n');
  const r = await runCli(fetchArgs(f, 'demo', 'linux-x64'), { GITHUB_PATH: githubPath });
  assert.equal(r.status, 0, describeRun(r));
  assert.equal(fs.readFileSync(githubPath, 'utf8'), `/earlier/entry\n${path.join(f.dest, 'demo-1.2.3')}\n`);
});

test('REQ-BLD-091 --help prints usage on stdout and exits 0', async () => {
  const r = await runCli(['--help']);
  assert.equal(r.status, 0, describeRun(r));
  assert.match(r.stdout, /usage/i);
  assertIncludes(r.stdout, ['--pins', '--dest', '--platform'], 'the usage');
});

test('REQ-BLD-091 no tool name prints usage on stderr and exits 2', async (t) => {
  const f = fixture(t);
  const r = await runCli(['--pins', f.pinsFile, '--dest', f.dest]);
  assert.equal(r.status, 2, describeRun(r));
  assert.match(r.stderr, /usage/i);
});

test('REQ-BLD-091 an unknown option prints usage on stderr and exits 2', async (t) => {
  const f = fixture(t);
  const r = await runCli([...fetchArgs(f, 'demo', 'linux-x64'), '--bogus']);
  assert.equal(r.status, 2, describeRun(r));
  assert.match(r.stderr, /usage/i);
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 fetchTool in-process returns the kept path and version', async (t) => {
  const f = fixture(t);
  const result = await fetchTool({ name: 'demo', pinsFile: f.pinsFile, destDir: f.dest, platform: 'linux-x64' });
  const expected = path.join(f.dest, 'demo-1.2.3', 'demo');
  assert.deepEqual(result, { path: expected, version: '1.2.3' });
  assertBytes(fs.readFileSync(expected), DEMO_BIN, expected);
});

test('REQ-BLD-091 fetchTool in-process appends the binary directory to githubPath', async (t) => {
  const f = fixture(t);
  const githubPath = path.join(f.dir, 'github-path');
  await fetchTool({ name: 'demo', pinsFile: f.pinsFile, destDir: f.dest, platform: 'win32-x64', githubPath });
  assert.equal(fs.existsSync(githubPath) ? fs.readFileSync(githubPath, 'utf8') : '', `${path.join(f.dest, 'demo-1.2.3')}\n`);
});

test('REQ-BLD-091 fetchTool in-process rejects a SHA-256 mismatch with FetchError exit code 1 and writes nothing', async (t) => {
  const f = fixture(t);
  await assert.rejects(fetchTool({ name: 'tampered', pinsFile: f.pinsFile, destDir: f.dest, platform: 'linux-x64' }), (e: unknown) => {
    assert.ok(e instanceof FetchError, `expected a FetchError, got ${String(e)}`);
    assert.equal(e.exitCode, 1);
    assertIncludes(e.message, [sha256(TAMPERED_ORIGINAL), sha256(TAMPERED_SERVED)], 'the message');
    return true;
  });
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 fetchTool in-process rejects an unknown tool with FetchError exit code 2', async (t) => {
  const f = fixture(t);
  await assert.rejects(fetchTool({ name: 'nosuchtool', pinsFile: f.pinsFile, destDir: f.dest, platform: 'linux-x64' }), (e: unknown) => {
    assert.ok(e instanceof FetchError, `expected a FetchError, got ${String(e)}`);
    assert.equal(e.exitCode, 2);
    return true;
  });
});

// Added with the code (305f-15-2-fetch-code): one test per branch the
// tests above leave open.

/** Adds a tool entry to the fixture's pins file. */
function addPin(f: Fixture, name: string, url: string): void {
  const pins = JSON.parse(fs.readFileSync(f.pinsFile, 'utf8'));
  pins.tools[name] = {
    platforms: { 'linux-x64': { path: name, sha256: sha256(HOSTED_TGZ), url } },
    record: `docs/engineering/tool-evaluations/${name}.md`,
    version: '0.0.1',
  };
  fs.writeFileSync(f.pinsFile, JSON.stringify(pins));
}

test('REQ-BLD-091 a tool name inherited from Object exits 2 as an unknown tool', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'constructor', 'linux-x64'));
  assert.equal(r.status, 2, describeRun(r));
  assertIncludes(r.stderr, ['constructor', 'demo'], 'stderr');
});

test('REQ-BLD-091 a platform name inherited from Object exits 1 as a missing platform', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'toString'));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, ['toString', 'linux-x64'], 'stderr');
});

test('REQ-BLD-091 a pinned URL that names no .tar.gz, .tgz or .zip archive exits 1 and downloads nothing', async (t) => {
  const f = fixture(t);
  addPin(f, 'plain', `${base}/hosted_4.5.6.tar.gz.sig`);
  const { value: r, seen } = await requestsDuring(() => runCli(fetchArgs(f, 'plain', 'linux-x64')));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, [`${base}/hosted_4.5.6.tar.gz.sig`], 'stderr');
  assert.deepEqual(seen, []);
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 a network error exits 1 naming the URL, and leaves no file', async (t) => {
  const f = fixture(t);
  const closed = http.createServer();
  await new Promise<void>((resolve) => closed.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(closed.address() as AddressInfo).port}/gone.tar.gz`;
  await new Promise<void>((resolve) => closed.close(() => resolve()));
  addPin(f, 'gone', url);
  const r = await runCli(fetchArgs(f, 'gone', 'linux-x64'));
  assert.equal(r.status, 1, describeRun(r));
  assertIncludes(r.stderr, [url], 'stderr');
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 an unreadable pins file exits 3 naming the file', async (t) => {
  const f = fixture(t);
  const missing = path.join(f.dir, 'absent.json');
  const r = await runCli(['demo', '--pins', missing, '--dest', f.dest, '--platform', 'linux-x64']);
  assert.equal(r.status, 3, describeRun(r));
  assertIncludes(r.stderr, [missing], 'stderr');
});

test('REQ-BLD-091 two tool names print usage on stderr and exit 2', async (t) => {
  const f = fixture(t);
  const r = await runCli([...fetchArgs(f, 'demo', 'linux-x64'), 'hosted']);
  assert.equal(r.status, 2, describeRun(r));
  assert.match(r.stderr, /usage/i);
  assert.deepEqual(fs.readdirSync(f.dest), []);
});

test('REQ-BLD-091 fetchTool sets mode 0755 under a umask that would clear group and other bits', async (t) => {
  if (process.platform === 'win32') {
    t.skip('Windows has no POSIX modes');
    return;
  }
  const f = fixture(t);
  const previous = process.umask(0o077);
  try {
    const result = await fetchTool({ name: 'demo', pinsFile: f.pinsFile, destDir: f.dest, platform: 'linux-x64' });
    assert.equal(fs.statSync(result.path).mode & 0o777, 0o755);
  } finally {
    process.umask(previous);
  }
});

test('REQ-BLD-091 a failed install exits 3 and leaves no temporary file beside the target', async (t) => {
  const f = fixture(t);
  // A directory in the binary's place makes the final rename fail.
  fs.mkdirSync(path.join(f.dest, 'demo-1.2.3', 'demo'), { recursive: true });
  const r = await runCli(fetchArgs(f, 'demo', 'linux-x64'));
  assert.equal(r.status, 3, describeRun(r));
  assert.deepEqual(fs.readdirSync(path.join(f.dest, 'demo-1.2.3')), ['demo']);
  assert.equal(r.stdout, '');
});

test('REQ-BLD-091 an empty GITHUB_PATH is treated as unset', async (t) => {
  const f = fixture(t);
  const r = await runCli(fetchArgs(f, 'demo', 'linux-x64'), { GITHUB_PATH: '' });
  assert.equal(r.status, 0, describeRun(r));
  assert.equal(r.stdout.trim(), path.join(f.dest, 'demo-1.2.3', 'demo'));
});
