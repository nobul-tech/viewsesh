// Integration tests for the bootstrap script twins (`scripts/bootstrap.sh`
// and `scripts/bootstrap.ps1`): RFC-0008 REQ-BLD-005, REQ-BLD-071 and
// REQ-BLD-072 (D7141-035, D7141-058, D7141-083, D40ff-008).
//
// Each behavioral test copies the repository's bootstrap scripts into a
// throwaway workspace under os.tmpdir() with a test `.node-version` and
// stubbed `node` and `npm` commands first on PATH, so the real repository's
// `node_modules` and installed toolchain are never touched. On POSIX
// (macOS and Linux), `bootstrap.sh` runs under `/bin/bash` (macOS bash 3.2)
// and `bootstrap.ps1` also runs whenever `pwsh` is installed; on Windows,
// `bootstrap.ps1` runs under `pwsh` with `.cmd` stubs and `bootstrap.sh` is
// syntax-checked with Git Bash when installed.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { REPO_ROOT } from '../fixture-repo.ts';

const BOOTSTRAP_SH = path.join(REPO_ROOT, 'scripts', 'bootstrap.sh');
const BOOTSTRAP_PS1 = path.join(REPO_ROOT, 'scripts', 'bootstrap.ps1');
const NODE_DOWNLOAD_URL = 'https://nodejs.org/en/download';
const TIMEOUT = 30_000;

type ShellKind = 'sh' | 'ps1';

interface ShellRun {
  code: number | null;
  stdout: string;
  stderr: string;
  output: string;
}

interface StubOptions {
  nodeVersion?: string;
  nodeExitCode?: number;
  includeNode?: boolean;
  includeNpm?: boolean;
  failCi?: boolean;
  failSmoke?: boolean;
}

interface FixtureWorkspace {
  dir: string;
  repo: string;
  bin: string;
  callsFile: string;
  cwdsFile: string;
  shPath: string;
  ps1Path: string;
}

/** Resolves an executable's absolute path so tests can override PATH cleanly. */
function resolveExecutable(candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    if (path.isAbsolute(candidate)) {
      if (fs.existsSync(candidate)) {
        const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8', timeout: TIMEOUT });
        if (probe.status === 0) return candidate;
      }
      continue;
    }
    const locator = process.platform === 'win32' ? 'where.exe' : 'which';
    const found = spawnSync(locator, [candidate], { encoding: 'utf8', timeout: TIMEOUT });
    if (found.status === 0) {
      const first = (found.stdout ?? '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l !== '');
      if (first !== undefined && fs.existsSync(first)) {
        const probe = spawnSync(first, ['--version'], { encoding: 'utf8', timeout: TIMEOUT });
        if (probe.status === 0) return first;
      }
    }
  }
  return undefined;
}

const BASH_EXE = resolveExecutable(
  process.platform === 'win32' ? [path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'bin', 'bash.exe'), 'bash'] : ['/bin/bash', 'bash'],
);

const PWSH_EXE = resolveExecutable(['pwsh']);

/** Active behavioral test targets on the current OS. */
function activeTargets(): ShellKind[] {
  const targets: ShellKind[] = [];
  if (process.platform === 'win32') {
    assert.ok(PWSH_EXE !== undefined, 'Windows tests require pwsh on PATH');
    targets.push('ps1');
  } else {
    assert.ok(BASH_EXE !== undefined, 'POSIX tests require bash on PATH');
    targets.push('sh');
    if (PWSH_EXE !== undefined) targets.push('ps1');
  }
  return targets;
}

/** Builds a clean environment with a case-normalized PATH override. */
function buildEnv(customPath: string): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key.toUpperCase() === 'PATH') continue;
    if (key.startsWith('npm_') || key === 'NODE_TEST_CONTEXT') continue;
    env[key] = value;
  }
  env.PATH = customPath;
  return env;
}

/** Canonicalizes a directory path for cross-platform cwd assertions. */
function canonicalDir(p: string): string {
  const real = fs.realpathSync.native(p);
  return process.platform === 'win32' ? real.toLowerCase() : real;
}

/** Reads non-empty lines from a log file created by stub commands. */
function readLogLines(file: string): string[] {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '');
}

/** Returns true when `output` contains the exact official Node.js download URL (parsed via `URL`). */
function hasOfficialDownloadUrl(output: string): boolean {
  const candidates = output.match(/https:\/\/[^\s)]+/g) ?? [];
  return candidates.some((raw) => {
    try {
      const parsed = new URL(raw.replace(/[.,;:]+$/, ''));
      return parsed.protocol === 'https:' && parsed.hostname === 'nodejs.org' && parsed.pathname === '/en/download';
    } catch {
      return false;
    }
  });
}

/** Creates a throwaway workspace holding copies of the bootstrap scripts and stubbed tools. */
function createWorkspace(t: TestContext, nodeVersionContent: string | undefined, stubs: StubOptions): FixtureWorkspace {
  assert.ok(fs.existsSync(BOOTSTRAP_SH), `expected ${BOOTSTRAP_SH} to exist`);
  assert.ok(fs.existsSync(BOOTSTRAP_PS1), `expected ${BOOTSTRAP_PS1} to exist`);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-bootstrap-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  const repo = path.join(dir, 'repo');
  const scriptsDir = path.join(repo, 'scripts');
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.mkdirSync(bin, { recursive: true });

  const shPath = path.join(scriptsDir, 'bootstrap.sh');
  const ps1Path = path.join(scriptsDir, 'bootstrap.ps1');
  fs.copyFileSync(BOOTSTRAP_SH, shPath);
  fs.copyFileSync(BOOTSTRAP_PS1, ps1Path);
  if (process.platform !== 'win32') fs.chmodSync(shPath, 0o755);

  if (nodeVersionContent !== undefined) {
    fs.writeFileSync(path.join(repo, '.node-version'), nodeVersionContent);
  }

  const callsFile = path.join(dir, 'npm-calls.log');
  const cwdsFile = path.join(dir, 'npm-cwds.log');
  fs.writeFileSync(callsFile, '');
  fs.writeFileSync(cwdsFile, '');

  const includeNode = stubs.includeNode ?? true;
  const includeNpm = stubs.includeNpm ?? true;
  const nodeVersion = stubs.nodeVersion ?? '26.15.0';
  const nodeExit = stubs.nodeExitCode ?? 0;

  if (process.platform === 'win32') {
    if (includeNode) {
      const nodeStub = ['@echo off', `echo v${nodeVersion}`, `exit /b ${nodeExit}`, ''].join('\r\n');
      fs.writeFileSync(path.join(bin, 'node.cmd'), nodeStub);
    }
    if (includeNpm) {
      const npmStub = [
        '@echo off',
        `echo %*>>"${callsFile}"`,
        `echo %CD%>>"${cwdsFile}"`,
        stubs.failCi ? 'if "%1"=="ci" exit /b 1' : 'rem ci passes',
        stubs.failSmoke ? 'if "%1"=="run" if "%2"=="smoke" exit /b 1' : 'rem smoke passes',
        'exit /b 0',
        '',
      ].join('\r\n');
      fs.writeFileSync(path.join(bin, 'npm.cmd'), npmStub);
    }
  } else {
    if (includeNode) {
      const nodeStub = ['#!/bin/sh', `printf 'v%s\\n' '${nodeVersion}'`, `exit ${nodeExit}`, ''].join('\n');
      fs.writeFileSync(path.join(bin, 'node'), nodeStub, { mode: 0o755 });
    }
    if (includeNpm) {
      const npmStub = [
        '#!/bin/sh',
        `printf '%s\\n' "$*" >> '${callsFile}'`,
        `pwd >> '${cwdsFile}'`,
        stubs.failCi ? 'if [ "$1" = "ci" ]; then exit 1; fi' : ':',
        stubs.failSmoke ? 'if [ "$1" = "run" ] && [ "$2" = "smoke" ]; then exit 1; fi' : ':',
        'exit 0',
        '',
      ].join('\n');
      fs.writeFileSync(path.join(bin, 'npm'), npmStub, { mode: 0o755 });
    }
  }

  return { dir, repo, bin, callsFile, cwdsFile, shPath, ps1Path };
}

/** Runs `bootstrap.sh` or `bootstrap.ps1` with stubbed PATH. */
function runBootstrap(kind: ShellKind, ws: FixtureWorkspace, opts: { args?: string[]; cwd?: string; isolatedPath?: boolean } = {}): ShellRun {
  const args = opts.args ?? [];
  const cwd = opts.cwd ?? ws.repo;
  const basePath = opts.isolatedPath ? ws.bin : `${ws.bin}${path.delimiter}${process.env.PATH ?? ''}`;
  const env = buildEnv(basePath);

  let r: ReturnType<typeof spawnSync>;
  if (kind === 'sh') {
    assert.ok(BASH_EXE !== undefined, 'bash executable must be resolved');
    r = spawnSync(BASH_EXE, [ws.shPath, ...args], { cwd, env, encoding: 'utf8', timeout: TIMEOUT });
  } else {
    assert.ok(PWSH_EXE !== undefined, 'pwsh executable must be resolved');
    const pwshArgs = ['-NoProfile', '-NonInteractive', ...(process.platform === 'win32' ? ['-ExecutionPolicy', 'Bypass'] : []), '-File', ws.ps1Path, ...args];
    r = spawnSync(PWSH_EXE, pwshArgs, { cwd, env, encoding: 'utf8', timeout: TIMEOUT });
  }

  assert.equal(r.error, undefined, `${kind} bootstrap failed to spawn: ${r.error?.message}`);
  const stdout = typeof r.stdout === 'string' ? r.stdout : '';
  const stderr = typeof r.stderr === 'string' ? r.stderr : '';
  return { code: r.status, stdout, stderr, output: `${stdout}${stderr}` };
}

// REQ-BLD-071: presence, LF endings, executable mode, syntax checks.

test('REQ-BLD-071 both bootstrap scripts exist, use LF line endings, pass syntax checks, and bootstrap.sh is executable', () => {
  assert.ok(fs.existsSync(BOOTSTRAP_SH), `expected ${BOOTSTRAP_SH} to exist`);
  assert.ok(fs.existsSync(BOOTSTRAP_PS1), `expected ${BOOTSTRAP_PS1} to exist`);

  const shBytes = fs.readFileSync(BOOTSTRAP_SH);
  const ps1Bytes = fs.readFileSync(BOOTSTRAP_PS1);
  assert.equal(shBytes.includes(0x0d), false, 'scripts/bootstrap.sh must use LF line endings without CR bytes');
  assert.equal(ps1Bytes.includes(0x0d), false, 'scripts/bootstrap.ps1 must use LF line endings without CR bytes');

  const shText = shBytes.toString('utf8');
  assert.ok(shText.startsWith('#!/usr/bin/env bash\n'), 'scripts/bootstrap.sh must start with #!/usr/bin/env bash');
  assert.ok(shText.includes('set -euo pipefail'), 'scripts/bootstrap.sh must enable set -euo pipefail');

  if (process.platform !== 'win32') {
    const mode = fs.statSync(BOOTSTRAP_SH).mode;
    assert.notEqual(mode & 0o111, 0, 'scripts/bootstrap.sh must have executable mode bits');
  }

  const lsFiles = spawnSync('git', ['-C', REPO_ROOT, 'ls-files', '-s', '--', 'scripts/bootstrap.sh'], { encoding: 'utf8', timeout: TIMEOUT });
  assert.equal(lsFiles.status, 0, `git ls-files failed: ${lsFiles.stderr}`);
  const trackedLine = (lsFiles.stdout ?? '').trim();
  if (trackedLine !== '') {
    assert.ok(trackedLine.startsWith('100755 '), `scripts/bootstrap.sh must be tracked as 100755 in git index; got ${trackedLine}`);
  }

  if (BASH_EXE !== undefined) {
    const syntax = spawnSync(BASH_EXE, ['-n', BOOTSTRAP_SH], { encoding: 'utf8', timeout: TIMEOUT });
    assert.equal(syntax.status, 0, `${BASH_EXE} -n scripts/bootstrap.sh failed:\n${syntax.stderr}`);
  }

  if (PWSH_EXE !== undefined) {
    const parseCmd = [
      '$tokens = $null',
      '$errors = $null',
      '[void][System.Management.Automation.Language.Parser]::ParseFile($env:BOOTSTRAP_PS1_PATH, [ref]$tokens, [ref]$errors)',
      'if ($errors.Count -gt 0) { foreach ($e in $errors) { [Console]::Error.WriteLine($e.ToString()) }; exit 1 }',
    ].join('; ');
    const env = { ...process.env, BOOTSTRAP_PS1_PATH: BOOTSTRAP_PS1 };
    const syntax = spawnSync(PWSH_EXE, ['-NoProfile', '-NonInteractive', '-Command', parseCmd], { env, encoding: 'utf8', timeout: TIMEOUT });
    assert.equal(syntax.status, 0, `pwsh syntax check failed for scripts/bootstrap.ps1:\n${syntax.stdout}${syntax.stderr}`);
  }
});

test('REQ-BLD-071 bootstrap scripts support --help and reject unknown arguments', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', {});

    const help = runBootstrap(kind, ws, { args: ['--help'] });
    assert.equal(help.code, 0, `${kind} --help should exit 0; output:\n${help.output}`);
    assert.ok(help.output.includes('.node-version'), `${kind} --help should mention .node-version; output:\n${help.output}`);
    assert.ok(help.output.includes('npm ci'), `${kind} --help should mention npm ci; output:\n${help.output}`);
    assert.ok(help.output.includes('npm run smoke'), `${kind} --help should mention npm run smoke; output:\n${help.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), [], `${kind} --help must not invoke npm`);

    const shortHelp = runBootstrap(kind, ws, { args: ['-h'] });
    assert.equal(shortHelp.code, 0, `${kind} -h should exit 0; output:\n${shortHelp.output}`);
    assert.ok(shortHelp.output.includes('.node-version'), `${kind} -h should print usage; output:\n${shortHelp.output}`);

    const bad = runBootstrap(kind, ws, { args: ['--unknown-flag'] });
    assert.notEqual(bad.code, 0, `${kind} unknown argument should exit non-zero; output:\n${bad.output}`);
    assert.ok(bad.output.includes('--unknown-flag'), `${kind} should name the unknown argument; output:\n${bad.output}`);
    assert.ok(bad.output.includes('--help'), `${kind} should direct the user to --help; output:\n${bad.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), [], `${kind} unknown argument must not invoke npm`);
  }
});

test('REQ-BLD-071 with a wrong Node release on PATH, bootstrap scripts exit non-zero naming .node-version, required and observed versions, download page, and remediation without running npm', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '24.10.0' });
    const r = runBootstrap(kind, ws);
    assert.notEqual(r.code, 0, `${kind} should exit non-zero on Node mismatch; output:\n${r.output}`);
    assert.ok(r.output.includes('.node-version'), `${kind} should name .node-version; output:\n${r.output}`);
    assert.ok(r.output.includes('26.15.0'), `${kind} should name required release 26.15.0; output:\n${r.output}`);
    assert.ok(r.output.includes('24.10.0'), `${kind} should name observed release 24.10.0; output:\n${r.output}`);
    assert.ok(hasOfficialDownloadUrl(r.output), `${kind} should name official download page ${NODE_DOWNLOAD_URL}; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include actionable remediation (D40ff-008); output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), [], `${kind} must not run npm when Node version mismatches`);
  }
});

test('REQ-BLD-071 when node is missing from PATH, bootstrap scripts exit non-zero naming .node-version, required release, download page, and remediation', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { includeNode: false, includeNpm: false });
    const r = runBootstrap(kind, ws, { isolatedPath: true });
    assert.notEqual(r.code, 0, `${kind} should exit non-zero when node is missing; output:\n${r.output}`);
    assert.ok(r.output.includes('.node-version'), `${kind} should name .node-version; output:\n${r.output}`);
    assert.ok(r.output.includes('26.15.0'), `${kind} should name required release 26.15.0; output:\n${r.output}`);
    assert.ok(hasOfficialDownloadUrl(r.output), `${kind} should name official download page ${NODE_DOWNLOAD_URL}; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include actionable remediation (D40ff-008); output:\n${r.output}`);
  }
});

test('REQ-BLD-071 when .node-version is missing or malformed, bootstrap scripts exit non-zero with actionable remediation without running npm', (t) => {
  for (const kind of activeTargets()) {
    const missingWs = createWorkspace(t, undefined, { nodeVersion: '26.15.0' });
    const missingRes = runBootstrap(kind, missingWs);
    assert.notEqual(missingRes.code, 0, `${kind} should fail when .node-version is missing; output:\n${missingRes.output}`);
    assert.ok(missingRes.output.includes('.node-version'), `${kind} should name .node-version; output:\n${missingRes.output}`);
    assert.match(missingRes.output, /Action:/, `${kind} should include remediation; output:\n${missingRes.output}`);
    assert.deepEqual(readLogLines(missingWs.callsFile), [], `${kind} must not run npm when .node-version is missing`);

    const emptyWs = createWorkspace(t, '', { nodeVersion: '26.15.0' });
    const emptyRes = runBootstrap(kind, emptyWs);
    assert.notEqual(emptyRes.code, 0, `${kind} should fail when .node-version is empty; output:\n${emptyRes.output}`);
    assert.ok(emptyRes.output.includes('.node-version'), `${kind} should name .node-version; output:\n${emptyRes.output}`);
    assert.match(emptyRes.output, /Action:/, `${kind} should include remediation; output:\n${emptyRes.output}`);
    assert.deepEqual(readLogLines(emptyWs.callsFile), [], `${kind} must not run npm when .node-version is empty`);

    const badWs = createWorkspace(t, 'not-a-release\n', { nodeVersion: '26.15.0' });
    const badRes = runBootstrap(kind, badWs);
    assert.notEqual(badRes.code, 0, `${kind} should fail when .node-version is malformed; output:\n${badRes.output}`);
    assert.ok(badRes.output.includes('not-a-release'), `${kind} should name the malformed value; output:\n${badRes.output}`);
    assert.match(badRes.output, /Action:/, `${kind} should include remediation; output:\n${badRes.output}`);
    assert.deepEqual(readLogLines(badWs.callsFile), [], `${kind} must not run npm when .node-version is malformed`);
  }
});

test('REQ-BLD-071 when node --version exits non-zero, bootstrap scripts exit non-zero naming .node-version, required release, download page, and remediation without running npm', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '26.15.0', nodeExitCode: 2 });
    const r = runBootstrap(kind, ws);
    assert.notEqual(r.code, 0, `${kind} should exit non-zero when node --version fails; output:\n${r.output}`);
    assert.ok(r.output.includes('.node-version'), `${kind} should name .node-version; output:\n${r.output}`);
    assert.ok(r.output.includes('26.15.0'), `${kind} should name required release 26.15.0; output:\n${r.output}`);
    assert.ok(hasOfficialDownloadUrl(r.output), `${kind} should name official download page ${NODE_DOWNLOAD_URL}; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include actionable remediation; output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), [], `${kind} must not run npm when node --version fails`);
  }
});

// REQ-BLD-072: matching Node runs npm ci then npm run smoke in order and exits 0 only if both pass.

test('REQ-BLD-072 with matching Node release on PATH, bootstrap scripts run npm ci then npm run smoke in repo root and exit 0', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '26.15.0' });
    // Run from parent dir (outside ws.repo) to prove the script resolves repo root from its own location.
    const r = runBootstrap(kind, ws, { cwd: ws.dir });
    assert.equal(r.code, 0, `${kind} should exit 0 when Node matches and npm ci + smoke pass; output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), ['ci', 'run smoke'], `${kind} must run npm ci then npm run smoke in order`);
    const expectedRepo = canonicalDir(ws.repo);
    const actualCwds = readLogLines(ws.cwdsFile).map((d) => canonicalDir(d));
    assert.deepEqual(actualCwds, [expectedRepo, expectedRepo], `${kind} must run npm ci and npm run smoke inside the repository root`);
    assert.match(r.output, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/, `${kind} should log UTC timestamps with Z suffix`);
  }
});

test('REQ-BLD-072 when .node-version has whitespace and CRLF, bootstrap scripts trim it and pass with matching Node', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, ' 26.15.0 \r\n', { nodeVersion: '26.15.0' });
    const r = runBootstrap(kind, ws);
    assert.equal(r.code, 0, `${kind} should tolerate whitespace and CRLF in .node-version; output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), ['ci', 'run smoke']);
  }
});

test('REQ-BLD-072 if npm ci fails, bootstrap scripts exit non-zero and skip npm run smoke', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '26.15.0', failCi: true });
    const r = runBootstrap(kind, ws);
    assert.notEqual(r.code, 0, `${kind} should exit non-zero when npm ci fails; output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), ['ci'], `${kind} must skip npm run smoke when npm ci fails`);
    assert.ok(r.output.includes('npm ci'), `${kind} should name npm ci in its failure message; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include remediation on npm ci failure; output:\n${r.output}`);
  }
});

test('REQ-BLD-072 if npm run smoke fails after npm ci passes, bootstrap scripts exit non-zero', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '26.15.0', failSmoke: true });
    const r = runBootstrap(kind, ws);
    assert.notEqual(r.code, 0, `${kind} should exit non-zero when npm run smoke fails; output:\n${r.output}`);
    assert.deepEqual(readLogLines(ws.callsFile), ['ci', 'run smoke'], `${kind} should have run npm ci then npm run smoke`);
    assert.ok(r.output.includes('npm run smoke'), `${kind} should name npm run smoke in its failure message; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include remediation on smoke failure; output:\n${r.output}`);
  }
});

test('REQ-BLD-072 when npm is missing from PATH with matching Node, bootstrap scripts exit non-zero with actionable remediation', (t) => {
  for (const kind of activeTargets()) {
    const ws = createWorkspace(t, '26.15.0\n', { nodeVersion: '26.15.0', includeNpm: false });
    const r = runBootstrap(kind, ws, { isolatedPath: true });
    assert.notEqual(r.code, 0, `${kind} should exit non-zero when npm is missing; output:\n${r.output}`);
    assert.ok(r.output.includes('npm'), `${kind} should name npm in its failure message; output:\n${r.output}`);
    assert.ok(hasOfficialDownloadUrl(r.output), `${kind} should name download page ${NODE_DOWNLOAD_URL}; output:\n${r.output}`);
    assert.match(r.output, /Action:/, `${kind} should include remediation; output:\n${r.output}`);
  }
});
