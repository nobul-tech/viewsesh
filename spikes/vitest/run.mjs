// Throwaway spike driver, 4647-6-vitest (mission 7141-65; never merged).
// Runs `vitest run` under Electron 45.6.2's Node (ELECTRON_RUN_AS_NODE=1)
// against the unfused npm binary, per pool, and records each run's exit
// code and the runtime of Vitest's main process and of its workers.
//
// Usage (from this directory, under the .node-version Node):
//   node run.mjs unfused   pools x pass/fail, plain-Node control, fuse read
//   node run.mjs fused     a copy of the binary with RunAsNode off
// Output: one "RESULT {json}" line per case and a final "SUMMARY {json}".
// SPIKE_OUT_ROOT: where per-case records and the fused copy go (default:
// <os.tmpdir()>/vitest-spike-out).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const electronBin = require('electron');
const vitestEntry = path.join(here, 'node_modules', 'vitest', 'vitest.mjs');
const mode = process.argv[2] ?? 'unfused';
const outRoot = process.env.SPIKE_OUT_ROOT ?? path.join(os.tmpdir(), 'vitest-spike-out');
const caseTimeoutMs = Number(process.env.SPIKE_CASE_TIMEOUT_MS ?? 240000);

if (process.argv.includes('--help') || !['unfused', 'fused'].includes(mode)) {
  console.log('usage: node run.mjs unfused|fused  (see the header of run.mjs)');
  process.exit(mode === '--help' ? 0 : 2);
}

const { getCurrentFuseWire, flipFuses, FuseVersion, FuseV1Options } = await import('@electron/fuses');

function stamp() {
  return new Date().toISOString();
}

async function readFuses(bin) {
  const wire = await getCurrentFuseWire(bin);
  const fuses = {};
  for (const [k, v] of Object.entries(wire)) {
    if (k === 'version') continue;
    const name = FuseV1Options[Number(k)] ?? `fuse${k}`;
    fuses[name] = { 0x31: 'ENABLE', 0x30: 'DISABLE', 0x72: 'REMOVED', 0x90: 'INHERIT' }[v] ?? `0x${v.toString(16)}`;
  }
  return { version: wire.version, fuses };
}

function killTree(child) {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  } else {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch (e) {
      console.log(`[${stamp()}] kill group ${child.pid}: ${e.code}`);
    }
  }
}

function runProcess(exe, args, env, timeoutMs) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(exe, args, {
      cwd: here,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: process.platform !== 'win32',
      windowsHide: true,
    });
    let output = '';
    child.stdout.on('data', (d) => {
      output += d;
    });
    child.stderr.on('data', (d) => {
      output += d;
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeoutMs);
    child.on('error', (e) => {
      output += `\n[spawn error] ${e.code} ${e.message}\n`;
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ pid: child.pid, code, signal, timedOut, ms: Date.now() - started, output });
    });
  });
}

function readRecords(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

const results = [];

async function vitestCase({ name, exe, runtime, pool, dir, expectExit }) {
  const out = path.join(outRoot, name);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const env = {
    ...process.env,
    NO_COLOR: '1',
    SPIKE_OUT: out,
    SPIKE_POOL: pool,
    SPIKE_EXPECT: runtime,
    SPIKE_EXE: exe,
  };
  if (runtime === 'electron') env.ELECTRON_RUN_AS_NODE = '1';
  else delete env.ELECTRON_RUN_AS_NODE;
  const args = [vitestEntry, 'run', '--pool', pool, '--dir', dir, '--reporter', 'verbose'];
  console.log(`\n===== CASE ${name} [${stamp()}]`);
  console.log(`$ ${runtime === 'electron' ? 'ELECTRON_RUN_AS_NODE=1 ' : ''}"${exe}" ${args.join(' ')}`);
  const r = await runProcess(exe, args, env, caseTimeoutMs);
  console.log(r.output.trimEnd());
  const records = readRecords(out);
  const main = records.filter((x) => x.kind === 'main');
  const workers = records.filter((x) => x.kind === 'worker');
  const checks = {
    exitAsExpected: !r.timedOut && r.code === expectExit,
    mainIsSpawnedProcess: main.length === 1 && main[0].pid === r.pid,
    workersRecorded: dir === 'failing' ? null : workers.length > 0,
    workersInVitestProcessTree:
      dir === 'failing'
        ? null
        : workers.every((w) => (pool.toLowerCase().includes('fork') ? w.ppid === r.pid : w.pid === r.pid)),
  };
  const ok = Object.values(checks).every((v) => v === null || v === true);
  const result = {
    name,
    runtime,
    pool,
    dir,
    expectExit,
    exit: r.code,
    signal: r.signal,
    timedOut: r.timedOut,
    ms: r.ms,
    vitestPid: r.pid,
    main,
    workers,
    checks,
    ok,
  };
  results.push(result);
  console.log(`RESULT ${JSON.stringify(result)}`);
}

async function probeCase({ name, exe, expectNote }) {
  // A one-line script run the way `vitest run` is run: tells whether the
  // binary honours ELECTRON_RUN_AS_NODE (process.type null) or starts as
  // Electron's main process (process.type "browser").
  const probe = path.join(outRoot, 'probe-runasnode.cjs');
  fs.mkdirSync(outRoot, { recursive: true });
  fs.writeFileSync(
    probe,
    [
      "const info = { type: process.type ?? null, electron: process.versions.electron ?? null, node: process.versions.node, runAsNode: process.env.ELECTRON_RUN_AS_NODE ?? null };",
      "console.log('PROBE ' + JSON.stringify(info));",
      "if (process.type === 'browser') { const { app } = require('electron'); app.whenReady().then(() => app.quit()); }",
      '',
    ].join('\n'),
  );
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' };
  console.log(`\n===== PROBE ${name} [${stamp()}]`);
  console.log(`$ ELECTRON_RUN_AS_NODE=1 "${exe}" ${probe}`);
  const r = await runProcess(exe, [probe], env, 60000);
  console.log(r.output.trimEnd());
  const line = r.output.split(/\r?\n/).find((l) => l.startsWith('PROBE '));
  const result = {
    name,
    exit: r.code,
    signal: r.signal,
    timedOut: r.timedOut,
    ms: r.ms,
    probe: line ? JSON.parse(line.slice(6)) : null,
    note: expectNote,
  };
  results.push(result);
  console.log(`RESULT ${JSON.stringify(result)}`);
}

console.log(`[${stamp()}] mode=${mode} platform=${process.platform}-${process.arch} driver node=${process.version}`);
console.log(`electron binary: ${electronBin}`);
console.log(`vitest entry: ${vitestEntry}`);
console.log(`out root: ${outRoot}`);
fs.mkdirSync(outRoot, { recursive: true });

if (mode === 'unfused') {
  const fuses = await readFuses(electronBin);
  console.log(`FUSES ${JSON.stringify({ binary: 'npm electron (unfused)', ...fuses })}`);
  results.push({ name: 'fuses-npm-binary', ...fuses });
  await probeCase({ name: 'probe-unfused', exe: electronBin, expectNote: 'RunAsNode on: type null' });
  await vitestCase({ name: 'node-forks-pass', exe: process.execPath, runtime: 'node', pool: 'forks', dir: 'test', expectExit: 0 });
  for (const pool of ['forks', 'threads', 'vmForks', 'vmThreads']) {
    await vitestCase({ name: `electron-${pool}-pass`, exe: electronBin, runtime: 'electron', pool, dir: 'test', expectExit: 0 });
  }
  for (const pool of ['forks', 'threads']) {
    await vitestCase({ name: `electron-${pool}-fail`, exe: electronBin, runtime: 'electron', pool, dir: 'failing', expectExit: 1 });
  }
} else {
  const distDir = path.join(here, 'node_modules', 'electron', 'dist');
  const copyDir = path.join(outRoot, 'fused-dist');
  fs.rmSync(copyDir, { recursive: true, force: true });
  fs.cpSync(distDir, copyDir, { recursive: true, verbatimSymlinks: true });
  const copyBin = path.join(copyDir, path.relative(distDir, electronBin));
  console.log(`fused copy: ${copyBin}`);
  const before = await readFuses(copyBin);
  console.log(`FUSES ${JSON.stringify({ binary: 'copy, before flip', ...before })}`);
  await flipFuses(copyBin, {
    version: FuseVersion.V1,
    [FuseV1Options.RunAsNode]: false,
    resetAdHocDarwinSignature: process.platform === 'darwin',
  });
  const after = await readFuses(copyBin);
  console.log(`FUSES ${JSON.stringify({ binary: 'copy, RunAsNode flipped off', ...after })}`);
  results.push({ name: 'fuses-copy-before', ...before }, { name: 'fuses-copy-after', ...after });
  await probeCase({ name: 'probe-fused', exe: copyBin, expectNote: 'RunAsNode off: ELECTRON_RUN_AS_NODE ignored' });
  for (const pool of ['forks', 'threads']) {
    // Same command as the unfused runs; the outcome is observed, not asserted.
    await vitestCase({ name: `fused-${pool}-pass`, exe: copyBin, runtime: 'electron', pool, dir: 'test', expectExit: 0 });
  }
}

const failures = results.filter((r) => r.ok === false).map((r) => r.name);
console.log(`\nSUMMARY ${JSON.stringify({ mode, platform: `${process.platform}-${process.arch}`, failures, at: stamp() })}`);
// In unfused mode a missed expectation fails the job; fused mode only observes.
process.exit(mode === 'unfused' && failures.length > 0 ? 1 : 0);
