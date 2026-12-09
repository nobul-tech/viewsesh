'use strict';
// Throwaway Electron main entry, mission 7141-65 delegate 4647-3-perm (never
// merged). Runs the probe battery in the main process, then forks
// utilityProcesses with and without Node's permission model and runs the
// battery in each. Configuration through the environment (run.mjs sets it):
// PERM_EXP, PERM_CODE, PERM_TAG, PERM_OUT, PERM_UTIL, PERM_TIMING.
const path = require('node:path');
const fs = require('node:fs');
const { app, utilityProcess } = require('electron');
const { runProbes, err } = require('./probes.cjs');

const exp = process.env.PERM_EXP;
const code = process.env.PERM_CODE || __dirname;
const tag = process.env.PERM_TAG || 'launch';
const utilCases = (process.env.PERM_UTIL || 'U0,U1,U2,U3').split(',').filter(Boolean);
const timingN = Number(process.env.PERM_TIMING || '0');
const childPath = path.join(code, 'child.cjs');
const narrow = ['--permission', `--allow-fs-read=${code}`, `--allow-fs-read=${path.join(exp, 'root')}`];

function utilOptions(c) {
  if (c === 'U1') return { execArgv: narrow };
  if (c === 'U2') return { env: { ...process.env, NODE_OPTIONS: narrow.join(' ') } };
  if (c === 'U3') {
    // A main process under the model starts a utility process whose
    // environment drops NODE_OPTIONS: does the child escape the model?
    const env = { ...process.env };
    delete env.NODE_OPTIONS;
    return { env };
  }
  return {};
}

function runUtility(c) {
  return new Promise((resolve) => {
    const rec = { case: c, options: utilOptions(c) };
    if (rec.options.env) rec.options = { env: { NODE_OPTIONS: rec.options.env.NODE_OPTIONS === undefined ? '(unset)' : rec.options.env.NODE_OPTIONS } };
    const t0 = process.hrtime.bigint();
    const ms = () => Number(process.hrtime.bigint() - t0) / 1e6;
    let child;
    try {
      child = utilityProcess.fork(childPath, ['probe', exp, code, `${tag}-${c}`], { ...utilOptions(c), stdio: 'inherit', serviceName: `perm-${c}` });
    } catch (e) {
      rec.forkError = err(e);
      resolve(rec);
      return;
    }
    const done = setTimeout(() => {
      rec.timeout = true;
      try {
        child.kill();
      } catch {}
      resolve(rec);
    }, 60000);
    child.on('spawn', () => {
      rec.spawnMs = ms();
    });
    child.on('message', (m) => {
      if (m && m.ready) {
        rec.readyMs = ms();
        rec.pingAt = ms();
        child.postMessage({ ping: 1 });
      } else if (m && m.pong === 1) {
        rec.pongRoundTripMs = ms() - rec.pingAt;
      } else if (m && m.result) {
        rec.result = m.result;
      }
    });
    child.on('error', (type, location) => {
      rec.errorEvent = { type, location };
    });
    child.on('exit', (exitCode) => {
      clearTimeout(done);
      rec.exitCode = exitCode;
      rec.totalMs = ms();
      resolve(rec);
    });
  });
}

function median(a) {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function readyOnce(c) {
  return new Promise((resolve) => {
    const t0 = process.hrtime.bigint();
    const ms = () => Number(process.hrtime.bigint() - t0) / 1e6;
    const r = {};
    const child = utilityProcess.fork(childPath, ['ready-only'], { ...utilOptions(c), stdio: 'ignore' });
    child.on('message', (m) => {
      if (m && m.ready) r.readyMs = ms();
    });
    child.on('exit', () => {
      r.exitMs = ms();
      resolve(r);
    });
  });
}

async function timing() {
  const out = {};
  const cases = ['U0', 'U1', 'U2'];
  const acc = Object.fromEntries(cases.map((c) => [c, []]));
  for (let i = 0; i < 3; i++) for (const c of cases) await readyOnce(c);
  for (let i = 0; i < timingN; i++) {
    for (const c of cases) {
      const r = await readyOnce(c);
      if (typeof r.readyMs === 'number') acc[c].push(r.readyMs);
    }
  }
  for (const c of cases) {
    const a = acc[c];
    out[c] = a.length ? { n: a.length, medianReadyMs: +median(a).toFixed(1), minReadyMs: +Math.min(...a).toFixed(1), maxReadyMs: +Math.max(...a).toFixed(1) } : { n: 0 };
  }
  return out;
}

async function main() {
  const report = { launch: tag, isPackaged: app.isPackaged, argv: process.argv.slice(1) };
  try {
    report.main = await runProbes(exp, code, `${tag}-main`);
  } catch (e) {
    report.main = { fatal: String(e && e.stack ? e.stack : e).slice(0, 600) };
  }
  report.utility = {};
  for (const c of utilCases) report.utility[c] = await runUtility(c);
  if (timingN > 0) report.timing = await timing();
  const line = JSON.stringify(report);
  process.stdout.write(`PERMRESULT ${line}\n`);
  if (process.env.PERM_OUT) {
    try {
      fs.writeFileSync(process.env.PERM_OUT, line);
    } catch (e) {
      process.stdout.write(`PERMNOTE could not write PERM_OUT: ${e.code}\n`);
    }
  }
  app.exit(0);
}

setTimeout(() => {
  process.stdout.write(`PERMRESULT ${JSON.stringify({ launch: tag, fatal: 'global timeout 240 s' })}\n`);
  app.exit(3);
}, 240000);

if (app.dock) app.dock.hide();
app.whenReady().then(main, (e) => {
  process.stdout.write(`PERMRESULT ${JSON.stringify({ launch: tag, fatal: String(e) })}\n`);
  app.exit(4);
});
