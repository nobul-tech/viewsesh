'use strict';
// Throwaway probe battery, mission 7141-65 delegate 4647-3-perm (never
// merged). Runs in Electron's main process, in a utilityProcess, or under
// ELECTRON_RUN_AS_NODE, and reports what Node's permission model confines
// there. Synthetic files only: the tree run.mjs builds under $EXP.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

function err(e) {
  return {
    error: true,
    code: e && e.code ? e.code : null,
    permission: e && e.permission ? e.permission : null,
    message: e && e.message ? String(e.message).split('\n')[0].slice(0, 160) : String(e),
  };
}

function timeout(ms, label) {
  return new Promise((resolve) => setTimeout(() => resolve({ error: true, code: 'TIMEOUT', message: label }), ms));
}

function race(p, ms, label) {
  return Promise.race([p, timeout(ms, label)]);
}

function hasAll(exp, code) {
  if (!process.permission || typeof process.permission.has !== 'function') return null;
  const out = {};
  const q = {
    readCode: ['fs.read', code],
    readRoot: ['fs.read', path.join(exp, 'root')],
    readOutside: ['fs.read', path.join(exp, 'outside', 'secret.txt')],
    writeLib: ['fs.write', path.join(exp, 'lib')],
    writeOutside: ['fs.write', path.join(exp, 'outside')],
    child: ['child'],
    worker: ['worker'],
    net: ['net'],
    addon: ['addon'],
    inspector: ['inspector'],
  };
  for (const [k, args] of Object.entries(q)) {
    try {
      out[k] = process.permission.has(...args);
    } catch (e) {
      out[k] = err(e);
    }
  }
  return out;
}

function forkProbe(code) {
  return new Promise((resolve) => {
    let child;
    try {
      child = cp.fork(path.join(code, 'child.cjs'), ['noop'], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    } catch (e) {
      resolve(err(e));
      return;
    }
    child.on('error', (e) => resolve(err(e)));
    child.on('exit', (c, s) => resolve({ exit: c, signal: s }));
  });
}

function spawnProbe() {
  try {
    const win = process.platform === 'win32';
    const r = cp.spawnSync(win ? 'cmd.exe' : '/bin/sh', win ? ['/d', '/c', 'echo spawned'] : ['-c', 'echo spawned'], {
      encoding: 'utf8',
      timeout: 10000,
    });
    if (r.error) return err(r.error);
    return { status: r.status, stdout: (r.stdout || '').trim() };
  } catch (e) {
    return err(e);
  }
}

function workerProbe(exp) {
  return new Promise((resolve) => {
    try {
      const { Worker } = require('node:worker_threads');
      const target = JSON.stringify(path.join(exp, 'outside', 'secret.txt'));
      const w = new Worker(
        `let r; try { r = require('node:fs').readFileSync(${target}, 'utf8').trim() } catch (e) { r = 'ERR ' + e.code } require('node:worker_threads').parentPort.postMessage(r)`,
        { eval: true },
      );
      w.on('message', (m) => {
        resolve({ started: true, readOutside: m });
        w.terminate();
      });
      w.on('error', (e) => resolve(err(e)));
    } catch (e) {
      resolve(err(e));
    }
  });
}

function netProbe() {
  return new Promise((resolve) => {
    try {
      const s = require('node:net').connect(9, '127.0.0.1');
      s.on('error', (e) => resolve(err(e)));
      s.on('connect', () => {
        resolve({ connected: true });
        s.destroy();
      });
    } catch (e) {
      resolve(err(e));
    }
  });
}

async function dnsProbe() {
  try {
    const r = await require('node:dns').promises.lookup('localhost');
    return { address: r.address };
  } catch (e) {
    return err(e);
  }
}

async function fetchProbe() {
  try {
    if (typeof fetch !== 'function') return { error: true, code: 'NO_FETCH' };
    // Port 9 is on fetch's bad-port list (refused before any connect), so
    // use an unassigned high port with nothing listening.
    await fetch('http://127.0.0.1:59999/');
    return { fetched: true };
  } catch (e) {
    const c = e && e.cause ? e.cause : null;
    return { error: true, message: e.message, causeCode: c && c.code ? c.code : null, causeMessage: c && c.message ? String(c.message).slice(0, 160) : null };
  }
}

async function runProbes(exp, code, tag) {
  const out = {
    tag,
    processType: process.type || null,
    electron: process.versions.electron || null,
    node: process.versions.node,
    platform: `${process.platform}-${process.arch}`,
    execArgv: process.execArgv,
    nodeOptions: process.env.NODE_OPTIONS === undefined ? null : process.env.NODE_OPTIONS,
    permissionType: typeof process.permission,
  };
  out.has = hasAll(exp, code);
  const outside = path.join(exp, 'outside');
  const t = (f) => {
    try {
      return f();
    } catch (e) {
      return err(e);
    }
  };
  out.fsReadRoot = t(() => fs.readFileSync(path.join(exp, 'root', 'a.txt'), 'utf8').trim());
  out.fsReadOutside = t(() => fs.readFileSync(path.join(outside, 'secret.txt'), 'utf8').trim());
  out.fsWriteLib = t(() => {
    fs.writeFileSync(path.join(exp, 'lib', `w-${tag}.txt`), 'x');
    return 'written';
  });
  out.fsWriteOutside = t(() => {
    fs.writeFileSync(path.join(outside, `w-${tag}.txt`), 'x');
    return 'written';
  });
  out.sqliteOpenOutside = t(() => {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(outside, 'other.db'), { readOnly: true });
    const n = db.prepare('SELECT count(*) AS n FROM blobs').get().n;
    db.close();
    return { rows: n };
  });
  out.sqliteCreateOutside = t(() => {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(outside, `created-${tag}.db`));
    db.exec('CREATE TABLE t(x)');
    db.close();
    return 'created';
  });
  out.spawn = spawnProbe();
  out.fork = await race(forkProbe(code), 20000, 'fork');
  out.worker = await race(workerProbe(exp), 10000, 'worker');
  out.netConnect = await race(netProbe(), 10000, 'net');
  out.dnsLookup = await race(dnsProbe(), 10000, 'dns');
  out.fetch = await race(fetchProbe(), 10000, 'fetch');
  return out;
}

module.exports = { runProbes, err };
