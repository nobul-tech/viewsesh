// Tests for tools/ci/src/pins.ts, which reads `.github/tool-pins.json` and
// finds the pinned tools ci:fetch-tool installs (RFC-0008 REQ-BLD-091,
// "Toolchain pins"). Pins files, tools directories and PATH directories are
// generated under os.tmpdir() and removed after each test.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import type { Pins, ToolPin } from '../src/pins.ts';
import { findOnPath, findTool, hostPlatform, installedPath, PINS_FILE, REPO_ROOT, readPins, toolsDir } from '../src/pins.ts';

const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const EXE = process.platform === 'win32' ? '.exe' : '';
const HEX = 'ab'.repeat(32);

function tempDir(t: TestContext, label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `viewsesh-ci-${label}-`));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeFile(file: string, content: string): string {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const GH_PIN: ToolPin = {
  version: '2.106.0',
  record: 'docs/engineering/tool-evaluations/gh.md',
  platforms: {
    'linux-x64': {
      path: 'gh_2.106.0_linux_amd64/bin/gh',
      sha256: HEX,
      url: 'https://github.com/cli/cli/releases/download/v2.106.0/gh_2.106.0_linux_amd64.tar.gz',
    },
    'win32-x64': {
      path: 'bin/gh.exe',
      sha256: HEX,
      url: 'https://github.com/cli/cli/releases/download/v2.106.0/gh_2.106.0_windows_amd64.zip',
    },
  },
};

const SAMPLE: Pins = {
  actions: { zizmor: { record: 'docs/engineering/tool-evaluations/zizmor.md', version: '1.32.0' } },
  node: {
    floor: '24.24.0',
    releases: {
      '24.24.0': {
        archives: { 'linux-x64': { file: 'node-v24.24.0-linux-x64.tar.xz', sha256: HEX } },
        record: 'docs/engineering/tool-evaluations/node.md',
        sqlite: '3.54.1',
      },
    },
  },
  tools: { gh: GH_PIN },
};

function assertThrowsNaming(fn: () => unknown, ...names: string[]): void {
  assert.throws(fn, (e: unknown) => {
    assert.ok(e instanceof Error, `expected an Error, got ${String(e)}`);
    for (const n of names) assert.ok(e.message.includes(n), `expected the message to name ${n}; got ${e.message}`);
    return true;
  });
}

test('REQ-BLD-091 REPO_ROOT is the repository root and PINS_FILE its .github/tool-pins.json', () => {
  assert.equal(REPO_ROOT, ROOT);
  assert.equal(PINS_FILE, path.join(ROOT, '.github', 'tool-pins.json'));
});

test('REQ-BLD-091 readPins returns the tools, node and actions of a generated pins file', (t) => {
  const file = writeFile(path.join(tempDir(t, 'pins'), 'tool-pins.json'), `${JSON.stringify(SAMPLE, null, 2)}\n`);
  assert.deepEqual(readPins(file), SAMPLE);
});

test('REQ-BLD-091 readPins throws naming the file when it is not JSON', (t) => {
  const file = writeFile(path.join(tempDir(t, 'pins'), 'tool-pins.json'), '{ "tools": {');
  assertThrowsNaming(() => readPins(file), file);
});

test('REQ-BLD-091 readPins throws naming the file when it is missing', (t) => {
  const file = path.join(tempDir(t, 'pins'), 'absent.json');
  assertThrowsNaming(() => readPins(file), file);
});

test('REQ-BLD-091 readPins throws naming the file when it lacks a tools object', (t) => {
  const { tools: _tools, ...rest } = SAMPLE;
  const file = writeFile(path.join(tempDir(t, 'pins'), 'tool-pins.json'), JSON.stringify(rest));
  assertThrowsNaming(() => readPins(file), file);
});

test('REQ-BLD-091 readPins throws naming the file when node or actions is not an object', (t) => {
  const dir = tempDir(t, 'pins');
  const noNode = writeFile(path.join(dir, 'no-node.json'), JSON.stringify({ ...SAMPLE, node: '24.24.0' }));
  assertThrowsNaming(() => readPins(noNode), noNode);
  const noActions = writeFile(path.join(dir, 'no-actions.json'), JSON.stringify({ ...SAMPLE, actions: null }));
  assertThrowsNaming(() => readPins(noActions), noActions);
  const array = writeFile(path.join(dir, 'array.json'), JSON.stringify([SAMPLE]));
  assertThrowsNaming(() => readPins(array), array);
});

test('REQ-BLD-091 hostPlatform is the runner OS and architecture as <process.platform>-<process.arch>', () => {
  assert.equal(hostPlatform(), `${process.platform}-${process.arch}`);
});

test('REQ-BLD-091 toolsDir is VIEWSESH_TOOLS_DIR when set, else .tools under the repository root', (t) => {
  const dir = tempDir(t, 'tools');
  assert.equal(toolsDir({ VIEWSESH_TOOLS_DIR: dir }), dir);
  assert.equal(toolsDir({}), path.join(ROOT, '.tools'));
  assert.equal(toolsDir({ VIEWSESH_TOOLS_DIR: '' }), path.join(ROOT, '.tools'));
});

test('REQ-BLD-091 installedPath is <dir>/<name>-<version>/<last segment of the pinned path>', (t) => {
  const dir = tempDir(t, 'tools');
  assert.equal(installedPath(dir, 'gh', GH_PIN, 'linux-x64'), path.join(dir, 'gh-2.106.0', 'gh'));
  assert.equal(installedPath(dir, 'gh', GH_PIN, 'win32-x64'), path.join(dir, 'gh-2.106.0', 'gh.exe'));
  const flat: ToolPin = { ...GH_PIN, platforms: { 'linux-x64': { ...GH_PIN.platforms['linux-x64'], path: 'gitleaks' } } };
  assert.equal(installedPath(dir, 'gitleaks', { ...flat, version: '8.30.1' }, 'linux-x64'), path.join(dir, 'gitleaks-8.30.1', 'gitleaks'));
});

test('REQ-BLD-091 installedPath is undefined for a platform the pin lacks', (t) => {
  assert.equal(installedPath(tempDir(t, 'tools'), 'gh', GH_PIN, 'freebsd-x64'), undefined);
});

test('REQ-BLD-091 findOnPath returns the first file of that name in PATH order', (t) => {
  const empty = tempDir(t, 'path-empty');
  const first = tempDir(t, 'path-first');
  const second = tempDir(t, 'path-second');
  writeFile(path.join(first, `vstool${EXE}`), 'first');
  writeFile(path.join(second, `vstool${EXE}`), 'second');
  const env = { PATH: [empty, first, second].join(path.delimiter) };
  assert.equal(findOnPath('vstool', env), path.join(first, `vstool${EXE}`));
});

test('REQ-BLD-091 findOnPath passes over a directory that has the name', (t) => {
  const first = tempDir(t, 'path-first');
  const second = tempDir(t, 'path-second');
  fs.mkdirSync(path.join(first, `vstool${EXE}`));
  writeFile(path.join(second, `vstool${EXE}`), 'second');
  assert.equal(findOnPath('vstool', { PATH: [first, second].join(path.delimiter) }), path.join(second, `vstool${EXE}`));
});

test('REQ-BLD-091 findOnPath is undefined for an empty PATH', () => {
  assert.equal(findOnPath('vstool', { PATH: '' }), undefined);
});

function pinsFor(t: TestContext, name: string): string {
  const pin: ToolPin = {
    version: '1.0.0',
    record: 'docs/engineering/tool-evaluations/vstool.md',
    platforms: {
      [`${process.platform}-${process.arch}`]: {
        path: `pkg/bin/${name}${EXE}`,
        sha256: HEX,
        url: 'https://github.com/example/vstool/releases/download/v1.0.0/vstool.tar.gz',
      },
    },
  };
  const pins: Pins = { actions: {}, node: { floor: '24.24.0', releases: {} }, tools: { [name]: pin } };
  return writeFile(path.join(tempDir(t, 'pins'), 'tool-pins.json'), JSON.stringify(pins));
}

test('REQ-BLD-091 findTool prefers the pinned copy in the tools directory over a copy on PATH', (t) => {
  const pinsFile = pinsFor(t, 'vstool');
  const tools = tempDir(t, 'tools');
  const bin = tempDir(t, 'path');
  const pinned = writeFile(path.join(tools, 'vstool-1.0.0', `vstool${EXE}`), 'pinned');
  writeFile(path.join(bin, `vstool${EXE}`), 'on path');
  assert.equal(findTool('vstool', { VIEWSESH_TOOLS_DIR: tools, PATH: bin }, pinsFile), pinned);
});

test('REQ-BLD-091 findTool falls back to PATH when the pinned copy is not installed', (t) => {
  const pinsFile = pinsFor(t, 'vstool');
  const tools = tempDir(t, 'tools');
  const bin = tempDir(t, 'path');
  const onPath = writeFile(path.join(bin, `vstool${EXE}`), 'on path');
  assert.equal(findTool('vstool', { VIEWSESH_TOOLS_DIR: tools, PATH: bin }, pinsFile), onPath);
});

test('REQ-BLD-091 findTool finds a tool the pins file does not name on PATH', (t) => {
  const pinsFile = pinsFor(t, 'vstool');
  const bin = tempDir(t, 'path');
  const onPath = writeFile(path.join(bin, `othertool${EXE}`), 'on path');
  assert.equal(findTool('othertool', { VIEWSESH_TOOLS_DIR: tempDir(t, 'tools'), PATH: bin }, pinsFile), onPath);
});

test('REQ-BLD-091 findTool is undefined when neither a pinned copy nor a PATH copy exists', (t) => {
  const pinsFile = pinsFor(t, 'vstool');
  assert.equal(findTool('vstool', { VIEWSESH_TOOLS_DIR: tempDir(t, 'tools'), PATH: tempDir(t, 'path') }, pinsFile), undefined);
});

// The real pins file (shared contract item 4: the repository itself passes).

test('REQ-BLD-091 the repository pins gitleaks, actionlint and gh for linux-x64 from https://github.com/', () => {
  const pins = readPins(PINS_FILE);
  for (const name of ['gitleaks', 'actionlint', 'gh']) {
    const pin = pins.tools[name];
    assert.ok(pin !== undefined, `expected ${PINS_FILE} to pin ${name}`);
    const linux = pin.platforms['linux-x64'];
    assert.ok(linux !== undefined, `expected ${name} to be pinned for linux-x64`);
    assert.ok(linux.url.startsWith('https://github.com/'), `${name} linux-x64 url: ${linux.url}`);
    assert.ok(linux.url.includes(pin.version), `${name} linux-x64 url names ${pin.version}: ${linux.url}`);
    assert.match(linux.sha256, /^[0-9a-f]{64}$/, `${name} linux-x64 sha256`);
    assert.ok(linux.path.length > 0, `${name} linux-x64 path`);
  }
});

test('REQ-BLD-091 the repository pins the Node release .node-version names and the floor release', () => {
  const pins = readPins(PINS_FILE);
  const current = fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim();
  assert.match(pins.node.floor, /^24\.\d+\.\d+$/, 'the floor is a 24.x release');
  for (const release of [current, pins.node.floor]) {
    const entry = pins.node.releases[release];
    assert.ok(entry !== undefined, `expected ${PINS_FILE} to pin Node ${release}`);
    assert.match(entry.archives['linux-x64']?.sha256 ?? '', /^[0-9a-f]{64}$/, `Node ${release} linux-x64 sha256`);
    assert.match(entry.sqlite, /^\d+\.\d+\.\d+$/, `Node ${release} sqlite`);
  }
});

// Added with the code (305f-15-2-fetch-code): one test per branch the
// tests above leave open.

test('REQ-BLD-091 installedPath is undefined for a platform name inherited from Object', (t) => {
  assert.equal(installedPath(tempDir(t, 'tools'), 'gh', GH_PIN, 'toString'), undefined);
});

test('REQ-BLD-091 findOnPath searches only listed directories, never the current one for an empty entry', (t) => {
  const here = tempDir(t, 'path-cwd');
  writeFile(path.join(here, `vstool${EXE}`), 'in the current directory');
  const before = process.cwd();
  process.chdir(here);
  try {
    assert.equal(findOnPath('vstool', { PATH: ['', tempDir(t, 'path-other')].join(path.delimiter) }), undefined);
  } finally {
    process.chdir(before);
  }
});

test('REQ-BLD-091 findOnPath reads Path when PATH is unset on win32 only', (t) => {
  const bin = tempDir(t, 'path-win');
  const file = writeFile(path.join(bin, `vstool${EXE}`), 'on Path');
  assert.equal(findOnPath('vstool', { Path: bin }), process.platform === 'win32' ? file : undefined);
});

test('REQ-BLD-091 findTool passes over a tool name inherited from Object in the pins file', (t) => {
  const pinsFile = pinsFor(t, 'vstool');
  const bin = tempDir(t, 'path');
  const onPath = writeFile(path.join(bin, `constructor${EXE}`), 'on path');
  assert.equal(findTool('constructor', { VIEWSESH_TOOLS_DIR: tempDir(t, 'tools'), PATH: bin }, pinsFile), onPath);
});
