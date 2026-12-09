// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Electron main process: one window (sandboxed renderer), one utility
// process that owns the library, and an IPC router between them. The main
// process never opens the database (RFC-0001 REQ-STO-007).
// Environment: ROWS_DB (library file), ROWS_OUT (result JSON file),
// ROWS_RUN (label), ROWS_WIDTH/ROWS_HEIGHT (window, default 1280x800),
// ROWS_QUERIES (queries.json), ROWS_SCROLL_MS (default 10000),
// ROWS_SPEED (px/s, default 5000), ROWS_MANUAL=1 (no automatic run),
// ROWS_TRACE=1 (record a Chromium trace through CDP around each scripted
// scroll and count the compositor's frame reports).
import { app, BrowserWindow, ipcMain, utilityProcess } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const out = env.ROWS_OUT;
const userData = path.join(path.dirname(path.resolve(out || 'rows-out.json')), `userdata-${env.ROWS_RUN || 'x'}`);
app.setPath('userData', userData);
const tStart = performance.now();
const log = (...a) => console.log(`[main +${Math.round(performance.now() - tStart)}ms]`, ...a);

const consoleLines = [];
let util;
let utilReady;
const pending = new Map();
let nextId = 1;

function startUtility() {
  util = utilityProcess.fork(path.join(here, 'utility.mjs'), [], {
    serviceName: 'rows-store',
    stdio: 'inherit',
    env: { ...process.env, ROWS_DB: env.ROWS_DB },
  });
  utilReady = new Promise((resolve, reject) => {
    util.once('exit', (code) => reject(new Error(`utility exited ${code}`)));
    util.on('message', (m) => {
      if (m && m.ready) { resolve(m); return; }
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      if (m.error) p.reject(new Error(m.error)); else p.resolve(m.result);
    });
  });
}

function callUtility(op, args) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    util.postMessage({ id, op, args });
  });
}

const OPS = new Set(['open', 'page', 'search']);

// Count the compositor's frame reports in a Chromium JSON trace: each
// PipelineReporter async slice carries a frame state (presented, dropped,
// partially presented); its duration is the frame's pipeline latency.
function summarizeTrace(file) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const events = Array.isArray(raw) ? raw : raw.traceEvents || [];
  const names = new Map();
  const states = {};
  const flags = {};
  const begins = new Map();
  const durations = [];
  const byStream = {};
  let sample = null;
  const findState = (o, depth = 0) => {
    if (!o || typeof o !== 'object' || depth > 4) return null;
    for (const [k, v] of Object.entries(o)) {
      if (k === 'state' && typeof v === 'string') return v;
      const s = findState(v, depth + 1);
      if (s) return s;
    }
    return null;
  };
  const procNames = new Map();
  for (const ev of events) {
    if (ev.ph === 'M' && ev.name === 'process_name' && ev.args) procNames.set(ev.pid, ev.args.name);
  }
  const streams = {};
  for (const ev of events) {
    if (/Pipeline|Frame|Present|Draw|Swap/.test(ev.name || '')) names.set(ev.name, (names.get(ev.name) || 0) + 1);
    if (ev.name !== 'PipelineReporter') continue;
    const key = `${ev.id || ''}${ev.id2 ? JSON.stringify(ev.id2) : ''}:${ev.pid}`;
    if (ev.ph === 'b') {
      const st = findState(ev.args) || 'unknown';
      states[st] = (states[st] || 0) + 1;
      const fr = ev.args && ev.args.frame_reporter;
      // One stream per process and layer tree: the window's renderer
      // compositor and any other compositor the trace caught.
      const sk = `${procNames.get(ev.pid) || 'pid'}:${ev.pid}:tree${fr ? fr.layer_tree_host_id : '?'}`;
      streams[sk] = streams[sk] || {};
      streams[sk][st] = (streams[sk][st] || 0) + 1;
      // A dropped or partial frame that Chromium marks as affecting
      // smoothness counts again under "<state>+affects_smoothness".
      if (fr && fr.affects_smoothness === true) {
        const sm = `${st}+affects_smoothness`;
        streams[sk][sm] = (streams[sk][sm] || 0) + 1;
      }
      if (fr) {
        for (const k of ['has_missing_content', 'checkerboarded_needs_raster', 'checkerboarded_needs_record', 'has_high_latency']) {
          if (fr[k] === true) flags[k] = (flags[k] || 0) + 1;
        }
      }
      if (!sample) sample = ev.args;
      begins.set(key, { ts: ev.ts, sk });
    } else if (ev.ph === 'e' && begins.has(key)) {
      const b = begins.get(key);
      const d = (ev.ts - b.ts) / 1000;
      durations.push(d);
      (byStream[b.sk] = byStream[b.sk] || []).push(d);
      begins.delete(key);
    }
  }
  const qs = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    const q = (p) => (s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 100) / 100 : null);
    return { n: s.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1) };
  };
  return {
    file: path.basename(file),
    events: events.length,
    names: Object.fromEntries([...names.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)),
    pipelineStates: states,
    pipelineStreams: streams,
    frameFlags: flags,
    pipelineLatencyMs: qs(durations),
    pipelineLatencyByStreamMs: Object.fromEntries(Object.entries(byStream).map(([k, v]) => [k, qs(v)])),
    sampleArgs: sample ? JSON.stringify(sample).slice(0, 600) : null,
  };
}

app.whenReady().then(async () => {
  startUtility();
  const ready = await utilReady;
  log('utility ready', JSON.stringify(ready));
  const win = new BrowserWindow({
    width: Number(env.ROWS_WIDTH || 1280),
    height: Number(env.ROWS_HEIGHT || 800),
    useContentSize: true,
    show: true,
    webPreferences: {
      preload: path.join(here, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  win.webContents.on('console-message', (e) => {
    const line = `${e.level}: ${e.message}`;
    consoleLines.push(line.slice(0, 500));
    console.log('[renderer]', line.slice(0, 300));
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  // REQ-SEC-002 in miniature: only this window's main frame, only known ops.
  ipcMain.handle('store', async (e, req) => {
    if (e.sender !== win.webContents || e.senderFrame !== win.webContents.mainFrame) throw new Error('rejected sender');
    if (!req || !OPS.has(req.op)) throw new Error('rejected op');
    return callUtility(req.op, req.args || {});
  });
  ipcMain.handle('config', () => ({
    run: env.ROWS_RUN || 'manual',
    manual: env.ROWS_MANUAL === '1',
    willChange: env.ROWS_WILL_CHANGE === '1',
    trace: env.ROWS_TRACE === '1',
    roundOffset: env.ROWS_ROUND_OFFSET === '1',
    scrollMs: Number(env.ROWS_SCROLL_MS || 10000),
    speed: Number(env.ROWS_SPEED || 5000),
    queries: env.ROWS_QUERIES ? JSON.parse(fs.readFileSync(env.ROWS_QUERIES, 'utf8')) : [],
  }));
  ipcMain.handle('metrics', () => app.getAppMetrics().map((m) => ({
    type: m.type, name: m.name || m.serviceName || '', pid: m.pid,
    workingSetKB: m.memory.workingSetSize, peakWorkingSetKB: m.memory.peakWorkingSetSize,
    privateKB: m.memory.privateBytes,
  })));
  // Chromium tracing through the window's DevTools protocol (CDP
  // Tracing.start with a JSON stream); Electron's contentTracing writes
  // Perfetto protobuf in 45.x, which this spike does not parse.
  const dbg = win.webContents.debugger;
  ipcMain.handle('trace', async (e, cmd, label) => {
    if (cmd === 'start') {
      if (!dbg.isAttached()) dbg.attach('1.3');
      await dbg.sendCommand('Tracing.start', {
        traceConfig: {
          includedCategories: ['benchmark', 'cc', 'viz', 'gpu', 'disabled-by-default-devtools.timeline.frame'],
          excludedCategories: ['*'],
        },
        transferMode: 'ReturnAsStream',
        streamFormat: 'json',
      });
      return { started: true };
    }
    const complete = new Promise((resolve) => {
      const onMsg = (ev, method, params) => {
        if (method === 'Tracing.tracingComplete') { dbg.removeListener('message', onMsg); resolve(params); }
      };
      dbg.on('message', onMsg);
    });
    await dbg.sendCommand('Tracing.end');
    const { stream } = await complete;
    const chunks = [];
    for (;;) {
      const r = await dbg.sendCommand('IO.read', { handle: stream, size: 1 << 20 });
      chunks.push(r.base64Encoded ? Buffer.from(r.data, 'base64') : Buffer.from(r.data, 'utf8'));
      if (r.eof) break;
    }
    await dbg.sendCommand('IO.close', { handle: stream });
    const file = path.join(path.dirname(path.resolve(out || 'rows-out.json')), `trace-${env.ROWS_RUN || 'x'}-${label}.json`);
    fs.writeFileSync(file, Buffer.concat(chunks));
    return summarizeTrace(file);
  });
  ipcMain.on('done', async (e, result) => {
    const gpu = app.getGPUFeatureStatus();
    const full = {
      ...result,
      env: {
        platform: `${process.platform}-${process.arch}`,
        versions: { electron: process.versions.electron, node: process.versions.node, chrome: process.versions.chrome },
        sqlite: ready.sqlite,
        gpu,
        argvSwitches: process.argv.slice(2),
        window: win.getContentSize(),
        scaleFactor: (await import('electron')).screen.getPrimaryDisplay().scaleFactor,
        refreshRate: (await import('electron')).screen.getPrimaryDisplay().displayFrequency,
      },
      console: consoleLines,
      mainMs: Math.round(performance.now() - tStart),
    };
    const text = JSON.stringify(full);
    if (out) fs.writeFileSync(out, text + '\n');
    console.log(`ROWS_RESULT ${JSON.stringify({ run: full.run, summary: full.summary })}`);
    util.kill();
    app.quit();
  });
  await win.loadFile(path.join(here, '..', 'dist', 'renderer', 'index.html'));
  log('window loaded');
});

app.on('window-all-closed', () => app.quit());
