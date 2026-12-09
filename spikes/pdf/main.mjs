// Spike 4647-5-pdf (mission 7141-65; throwaway, never merged).
// Electron main process: one hidden, sandboxed export window; for each
// chunk of at most SPIKE_CHUNK_MI Mi rendered code units it builds the
// chunk's DOM, waits for fonts and layout, prints it with printToPDF,
// writes the PDF, empties the DOM, and samples app.getAppMetrics() every
// SPIKE_SAMPLE_MS (default 50 ms). One JSON line per chunk and one
// summary line go to stdout, each prefixed "SPIKE ".
//
// Environment:
//   SPIKE_KIND       benign | ff | zwsp | bidi-lit | bidi-esc | bad-alt | mix
//   SPIKE_CHUNK_MI   chunk size in Mi rendered code units (default 32)
//   SPIKE_RANGE_MI   stop after this many Mi rendered code units (default: all)
//   SPIKE_BYTES      size of a hostile record in bytes (default 1 GiB)
//   SPIKE_RECORDS    benign record count (default 100000)
//   SPIKE_SEED       generator seed (default 4647)
//   SPIKE_OUT        directory for PDFs (default: OS temp dir)
//   SPIKE_KEEP_PDF   1 to keep PDFs (default: delete after measuring)
//   SPIKE_MAX_S      start no new chunk after this many seconds
//   SPIKE_TAG        free text copied into every line
import { app, BrowserWindow, ipcMain } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MI, recordsOf, renderLines } from './gen.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const KIND = env.SPIKE_KIND || 'benign';
const CHUNK_UNITS = Math.round(Number(env.SPIKE_CHUNK_MI || 32) * MI);
const RANGE_UNITS = env.SPIKE_RANGE_MI ? Math.round(Number(env.SPIKE_RANGE_MI) * MI) : Number.POSITIVE_INFINITY;
const BYTES = Number(env.SPIKE_BYTES || 1024 * MI);
const RECORDS = Number(env.SPIKE_RECORDS || 100000);
const SEED = Number(env.SPIKE_SEED || 4647);
const OUT = env.SPIKE_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'spike-pdf-'));
const KEEP = env.SPIKE_KEEP_PDF === '1';
const MAX_S = Number(env.SPIKE_MAX_S || 1e9);
const SAMPLE_MS = Number(env.SPIKE_SAMPLE_MS || 50);
const TAG = env.SPIKE_TAG || '';
const FRESH = env.SPIKE_FRESH === '1'; // a new export window (process) per chunk
const MARKER_MIN = Number(env.SPIKE_MARKER_MIN || 0); // units a marker counts at least
const PAGE_UNITS = MI; // IPC page: at most ~1 Mi code units of lines
const T0 = Date.now();
// Unquantized performance.memory in the export window (a measuring aid).
app.commandLine.appendSwitch('enable-precise-memory-info');

const log = (obj) => console.log(`SPIKE ${JSON.stringify({ tag: TAG, kind: KIND, chunkMi: CHUNK_UNITS / MI, fresh: FRESH, markerMin: MARKER_MIN, ...obj })}`);

// ------------------------------------------------------------ sampling
let exportPid = -1;
const KEYS = ['export', 'main', 'gpu', 'other', 'all'];
const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
let phasePeak = zero();
const overallPeak = zero();
const byName = {}; // peak per process type and name, whole run
let samples = 0;
let lastSample = zero();

function sample() {
  let ms;
  try {
    ms = app.getAppMetrics();
  } catch {
    return;
  }
  const cur = zero();
  for (const m of ms) {
    const kb = m.memory.workingSetSize;
    let key = 'other';
    if (m.pid === exportPid) key = 'export';
    else if (m.type === 'Browser') key = 'main';
    else if (m.type === 'GPU') key = 'gpu';
    cur[key] += kb;
    cur.all += kb;
    const nm = `${m.type}${m.name ? `:${m.name}` : ''}${m.serviceName ? `:${m.serviceName}` : ''}`;
    if (!(byName[nm] >= kb)) byName[nm] = kb;
  }
  for (const k of KEYS) {
    if (cur[k] > phasePeak[k]) phasePeak[k] = cur[k];
    if (cur[k] > overallPeak[k]) overallPeak[k] = cur[k];
  }
  lastSample = cur;
  samples++;
  if (samples % 4 === 0) memoryGuard();
}

// Linux only: end the case before the runner itself runs out of memory.
const GUARD_MIB = Number(env.SPIKE_GUARD_MIB || 1024);
function memoryGuard() {
  if (process.platform !== 'linux') return;
  let avail;
  try {
    const m = fs.readFileSync('/proc/meminfo', 'utf8').match(/^MemAvailable:\s+(\d+) kB/m);
    avail = m ? Number(m[1]) / 1024 : null;
  } catch {
    return;
  }
  if (avail !== null && avail < GUARD_MIB) {
    log({ event: 'memory-guard', memAvailableMiB: Math.round(avail), guardMiB: GUARD_MIB, totalUnits, lastSampleMiB: mibAll(lastSample), overallPeakMiB: mibAll(overallPeak), peakByProcessMiB: mibAll(byName), elapsedS: (Date.now() - T0) / 1000 });
    app.exit(5);
  }
}
const takePhase = () => {
  sample();
  const p = phasePeak;
  phasePeak = zero();
  return p;
};
const mib = (kb) => Math.round((kb / 1024) * 10) / 10;
const mibAll = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mib(v)]));

function procStatus(pid) {
  // Linux only: VmHWM is the process's peak resident set since it started.
  try {
    const s = fs.readFileSync(`/proc/${pid}/status`, 'utf8');
    const get = (k) => {
      const m = s.match(new RegExp(`^${k}:\\s+(\\d+) kB`, 'm'));
      return m ? mib(Number(m[1])) : null;
    };
    return { vmHWM: get('VmHWM'), vmRSS: get('VmRSS') };
  } catch {
    return null;
  }
}

function countPages(buf) {
  const needle = Buffer.from('/Type /Page', 'latin1');
  let n = 0;
  let i = buf.indexOf(needle, 0);
  while (i >= 0) {
    const next = buf[i + needle.length];
    if (next !== 0x73) n++; // not "/Pages"
    i = buf.indexOf(needle, i + needle.length);
  }
  return n;
}

// ------------------------------------------------------------ line source
const opts = { bytes: BYTES, seed: SEED, records: RECORDS };
const it = renderLines(recordsOf(KIND, opts), CHUNK_UNITS, MARKER_MIN);
let carry = null;
let sourceDone = false;
let totalUnits = 0;
let chunkUnits = 0;
let chunkLines = 0;
let chunkRendered = 0;
let chunkOpen = false;

function nextLine() {
  if (carry) {
    const c = carry;
    carry = null;
    return c;
  }
  const r = it.next();
  if (r.done) {
    sourceDone = true;
    return null;
  }
  return r.value;
}

let genMs = 0;
ipcMain.handle('pull', () => {
  if (!chunkOpen) return null;
  const g0 = performance.now();
  const page = [];
  let pageUnits = 0;
  while (pageUnits < PAGE_UNITS) {
    if (totalUnits >= RANGE_UNITS) {
      chunkOpen = false;
      break;
    }
    const ln = nextLine();
    if (!ln) {
      chunkOpen = false;
      break;
    }
    if (chunkUnits > 0 && chunkUnits + ln.u > CHUNK_UNITS) {
      carry = ln;
      chunkOpen = false;
      break;
    }
    page.push(ln.s);
    // rendered code units: the line minus its encoding characters (the
    // continuation mark U+0003 stands for one rendered character)
    let enc = 0;
    for (let k = 0; k < ln.s.length; k++) {
      const c = ln.s.charCodeAt(k);
      if (c === 1 || c === 2 || c === 4) enc++;
    }
    chunkRendered += ln.s.length - enc;
    pageUnits += ln.u;
    chunkUnits += ln.u;
    totalUnits += ln.u;
    chunkLines++;
  }
  genMs += performance.now() - g0;
  return page.length ? page : null;
});

// ------------------------------------------------------------ reports
const waiters = new Map();
const waitFor = (ch) => new Promise((res) => waiters.set(ch, res));
ipcMain.on('report', (_e, ch, obj) => {
  if (ch === 'error') {
    log({ event: 'renderer-error', ...obj });
    app.exit(4);
    return;
  }
  const w = waiters.get(ch);
  if (w) {
    waiters.delete(ch);
    w(obj);
  }
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ run
let closing = false;
async function openWindow() {
  const win = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
      preload: path.join(here, 'preload.cjs'),
    },
  });
  const wc = win.webContents;
  wc.on('render-process-gone', (_e, d) => {
    if (closing) return;
    log({ event: 'render-process-gone', reason: d.reason, exitCode: d.exitCode, totalUnits, elapsedS: (Date.now() - T0) / 1000, overallPeakMiB: mibAll(overallPeak), lastSampleMiB: mibAll(lastSample), peakByProcessMiB: mibAll(byName) });
    app.exit(3);
  });
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (e) => e.preventDefault());
  await win.loadFile(path.join(here, 'export.html'));
  exportPid = wc.getOSProcessId();
  return win;
}

async function run() {
  let win = await openWindow();
  let wc = win.webContents;
  const timer = setInterval(sample, SAMPLE_MS);
  sample();
  await sleep(500);
  const baseline = takePhase();
  log({ event: 'start', versions: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node }, platform: `${process.platform}-${process.arch}`, cpus: os.cpus().length, totalMemMiB: Math.round(os.totalmem() / MI), bytes: BYTES, records: RECORDS, seed: SEED, rangeMi: RANGE_UNITS / MI, sampleMs: SAMPLE_MS, baselineMiB: mibAll(baseline) });

  let chunk = 0;
  let pdfBytes = 0;
  let pdfPages = 0;
  let renderedTotal = 0;
  let stopReason = 'source-end';
  for (;;) {
    if (sourceDone && !carry) break;
    if (totalUnits >= RANGE_UNITS) {
      stopReason = 'range';
      break;
    }
    if ((Date.now() - T0) / 1000 > MAX_S) {
      stopReason = 'time-limit';
      break;
    }
    chunk++;
    if (FRESH && chunk > 1) {
      closing = true;
      const gone = new Promise((r) => wc.once('destroyed', r));
      win.destroy();
      await gone;
      closing = false;
      win = await openWindow();
      wc = win.webContents;
    }
    chunkUnits = 0;
    chunkLines = 0;
    chunkRendered = 0;
    genMs = 0;
    chunkOpen = true;
    takePhase();
    const builtP = waitFor('built');
    const tb = performance.now();
    wc.send('start', { chunk });
    const built = await builtP;
    const buildWall = performance.now() - tb;
    const pBuild = takePhase();
    if (chunkUnits === 0) {
      chunk--;
      break;
    }
    const tp = performance.now();
    const pdf = await wc.printToPDF({
      pageSize: 'A4',
      printBackground: false,
      margins: { top: 0.4, bottom: 0.8, left: 0.4, right: 0.4 },
    });
    const printMs = performance.now() - tp;
    const pPrint = takePhase();
    const pages = countPages(pdf);
    const file = path.join(OUT, `chunk-${String(chunk).padStart(4, '0')}.pdf`);
    fs.writeFileSync(file, pdf);
    if (!KEEP) fs.unlinkSync(file);
    pdfBytes += pdf.length;
    pdfPages += pages;
    renderedTotal += chunkRendered;
    const clearedP = waitFor('cleared');
    const tc = performance.now();
    wc.send('clear');
    const cleared = await clearedP;
    const clearWall = performance.now() - tc;
    await sleep(500);
    const pClear = takePhase();
    const steady = { ...lastSample };
    log({
      event: 'chunk',
      chunk,
      units: chunkUnits,
      rendered: chunkRendered,
      lines: chunkLines,
      totalUnits,
      elements: built.elements,
      textNodes: built.textNodes,
      ipcPages: built.ipcPages,
      genMs: Math.round(genMs),
      buildMs: Math.round(built.buildMs),
      buildWallMs: Math.round(buildWall),
      layoutMs: Math.round(built.layoutMs),
      fontsMs: Math.round(built.fontsMs),
      printMs: Math.round(printMs),
      clearMs: Math.round(cleared.clearMs),
      elementsAfterClear: cleared.elements,
      clearWallMs: Math.round(clearWall),
      pdfBytes: pdf.length,
      pdfPages: pages,
      heightPx: Math.round(built.height),
      heapBuilt: built.heap,
      heapCleared: cleared.heap,
      peakBuildMiB: mibAll(pBuild),
      peakPrintMiB: mibAll(pPrint),
      peakClearMiB: mibAll(pClear),
      steadyMiB: mibAll(steady),
      mainHeapMiB: mib(process.memoryUsage().heapUsed / 1024),
      mainRssMiB: mib(process.memoryUsage().rss / 1024),
      elapsedS: Math.round((Date.now() - T0) / 100) / 10,
    });
  }
  clearInterval(timer);
  log({
    event: 'summary',
    stopReason,
    chunks: chunk,
    totalUnits,
    renderedTotal,
    pdfBytes,
    pdfPages,
    samples,
    overallPeakMiB: mibAll(overallPeak),
    peakByProcessMiB: mibAll(byName),
    exportProc: procStatus(exportPid),
    mainProc: procStatus(process.pid),
    elapsedS: Math.round((Date.now() - T0) / 100) / 10,
  });
  app.exit(0);
}

// The run ends with app.exit; closing the export window between chunks
// (SPIKE_FRESH) must not quit the app.
app.on('window-all-closed', () => {});
app.whenReady().then(run, (err) => {
  log({ event: 'fatal', message: String(err) });
  app.exit(2);
});
process.on('unhandledRejection', (err) => {
  log({ event: 'fatal', message: String(err && err.stack ? err.stack : err) });
  app.exit(2);
});
