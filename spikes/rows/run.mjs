#!/usr/bin/env node
// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Launches the spike app once per run (warm-up runs first, discarded),
// collects each run's result JSON and prints medians and spreads.
// On Linux run it under one virtual display: xvfb-run -a node run.mjs ...
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HELP = `run.mjs: run the rows spike app N times and summarize
  --db <file>        library built by build-db.mjs (required)
  --queries <file>   queries.json from gen/gen.mjs (required)
  --out <dir>        result directory (required)
  --runs <n>         measured runs (default 5)
  --warmup <n>       discarded warm-up runs (default 1)
  --electron <path>  Electron binary (default: require('electron'))
  --switch <s>       extra Chromium switch for Electron, repeatable
  --help             this text`;

const here = path.dirname(fileURLToPath(import.meta.url));
const o = { runs: 5, warmup: 1, switches: [] };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  const v = () => process.argv[++i];
  if (a === '--help') { console.log(HELP); process.exit(0); }
  else if (a === '--db') o.db = path.resolve(v());
  else if (a === '--queries') o.queries = path.resolve(v());
  else if (a === '--out') o.out = path.resolve(v());
  else if (a === '--runs') o.runs = Number(v());
  else if (a === '--warmup') o.warmup = Number(v());
  else if (a === '--electron') o.electron = v();
  else if (a === '--switch') o.switches.push(v());
  else { console.error(`unknown flag ${a}\n${HELP}`); process.exit(2); }
}
if (!o.db || !o.queries || !o.out) { console.error(HELP); process.exit(2); }
if (!o.electron) o.electron = createRequire(path.join(here, 'package.json'))('electron');
fs.mkdirSync(o.out, { recursive: true });

function once(label) {
  const outFile = path.join(o.out, `${label}.json`);
  if (fs.existsSync(outFile)) fs.rmSync(outFile);
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(o.electron, [...o.switches, path.join(here, 'app', 'main.mjs')], {
      env: { ...process.env, ROWS_DB: o.db, ROWS_OUT: outFile, ROWS_RUN: label, ROWS_QUERIES: o.queries },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const lines = [];
    const take = (buf) => {
      for (const l of buf.toString().split('\n')) if (l.trim()) { lines.push(l); console.log(`  [${label}] ${l.slice(0, 400)}`); }
    };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    const timer = setTimeout(() => { console.log(`  [${label}] timeout; killing`); child.kill('SIGKILL'); }, 180000);
    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      const ok = fs.existsSync(outFile);
      resolve({ label, code, signal, ms: Date.now() - t0, result: ok ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : null });
    });
  });
}

const sorted = (a) => [...a].sort((x, y) => x - y);
const med = (a) => { const s = sorted(a); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);
const spread = (a) => ({ median: r1(med(a)), min: r1(Math.min(...a)), max: r1(Math.max(...a)), values: a.map(r1) });

const warm = [];
for (let i = 1; i <= o.warmup; i++) warm.push(await once(`warmup-${i}`));
const runs = [];
for (let i = 1; i <= o.runs; i++) runs.push(await once(`run-${i}`));

const good = runs.filter((r) => r.result && r.result.steps && r.result.steps.open);
const failed = runs.filter((r) => !(r.result && r.result.steps && r.result.steps.open)).map((r) => ({ label: r.label, code: r.code, signal: r.signal, error: r.result && r.result.error }));
const g = (f) => good.map(f);
const scroll = (k) => ({
  intervalP50: spread(g((r) => r.result.steps[k].interval.p50)),
  intervalP95: spread(g((r) => r.result.steps[k].interval.p95)),
  intervalP99: spread(g((r) => r.result.steps[k].interval.p99)),
  intervalMax: spread(g((r) => r.result.steps[k].interval.max)),
  workP50: spread(g((r) => r.result.steps[k].work.p50)),
  workP95: spread(g((r) => r.result.steps[k].work.p95)),
  workP99: spread(g((r) => r.result.steps[k].work.p99)),
  workMax: spread(g((r) => r.result.steps[k].work.max)),
  frames: spread(g((r) => r.result.steps[k].frames)),
  droppedFrames: spread(g((r) => r.result.steps[k].droppedFrames)),
  intervalsOver16_7: spread(g((r) => r.result.steps[k].over16ms)),
  bandMismatchFrames: spread(g((r) => r.result.steps[k].bandMismatchFrames)),
  bandFullFrames: spread(g((r) => (r.result.steps[k].bandModes || {}).full)),
  bandCoverFrames: spread(g((r) => (r.result.steps[k].bandModes || {}).cover)),
  bandPartialFrames: spread(g((r) => (r.result.steps[k].bandModes || {}).partial)),
  placeholderFrames: spread(g((r) => r.result.steps[k].placeholderFrames)),
  adjustmentFrames: spread(g((r) => r.result.steps[k].adjustmentFrames)),
  scrollTopNonZeroFrames: spread(g((r) => r.result.steps[k].scrollTopNonZeroFrames)),
  distancePx: spread(g((r) => r.result.steps[k].distancePx)),
  longAnimationFrames: spread(g((r) => r.result.steps[k].longAnimationFrames.count)),
});
const mem = (label, pred) => spread(g((r) => {
  const m = r.result.memory.find((x) => x.label === label);
  const p = m && m.processes.find(pred);
  return p ? p.workingSetMB : NaN;
}));
const queries = good.length ? good[0].result.steps.search.map((s) => s.id) : [];
const summary = {
  runs: runs.length,
  good: good.length,
  failed,
  warmup: warm.map((w) => ({ label: w.label, code: w.code, firstFramesMs: w.result ? r1(w.result.firstFramesMs) : null, openToPaintedMs: w.result && w.result.steps && w.result.steps.open ? r1(w.result.steps.open.toPaintedMs) : null })),
  firstFramesMs: spread(g((r) => r.result.firstFramesMs)),
  jumpCold: good.length && good[0].result.steps.jumpCold ? {
    toPaintedMs: spread(g((r) => r.result.steps.jumpCold.toPaintedMs)),
    pagesFetched: g((r) => r.result.steps.jumpCold.pagesFetched),
    loadedBefore: g((r) => r.result.steps.jumpCold.loadedBefore),
    timedOut: g((r) => r.result.steps.jumpCold.timedOut),
    visibleRows: g((r) => r.result.steps.jumpCold.visibleRows),
  } : null,
  traces: good.filter((r) => r.result.steps.scrollTop.trace).map((r) => ({ run: r.label, scrollTop: r.result.steps.scrollTop.trace, scrollBig: r.result.steps.scrollBig.trace })),
  mismatches: good.map((r) => ({ run: r.label, scrollTop: r.result.steps.scrollTop.mismatches, scrollBig: r.result.steps.scrollBig.mismatches })).filter((m) => (m.scrollTop && m.scrollTop.length) || (m.scrollBig && m.scrollBig.length)),
  open: {
    toPaintedMs: spread(g((r) => r.result.steps.open.toPaintedMs)),
    openIpcMs: spread(g((r) => r.result.steps.open.openIpcMs)),
    outlineUtilMs: spread(g((r) => r.result.steps.open.outlineUtilMs)),
    firstCommitMs: spread(g((r) => r.result.steps.open.firstCommitMs)),
    visibleRows: spread(g((r) => r.result.steps.open.visibleRows)),
    timedOut: g((r) => r.result.steps.open.timedOut),
  },
  scrollTop: good.length ? scroll('scrollTop') : null,
  scrollBig: good.length ? scroll('scrollBig') : null,
  jump: good.length ? {
    toPaintedMs: spread(g((r) => r.result.steps.probes.scrollToIndex.toPaintedMs)),
    clamped: g((r) => r.result.steps.probes.scrollToIndex.clamped),
    probes: good[0].result.steps.probes,
  } : null,
  search: Object.fromEntries(queries.map((id) => [id, {
    toPaintedMs: spread(g((r) => r.result.steps.search.find((s) => s.id === id).toPaintedMs)),
    ftsMs: spread(g((r) => r.result.steps.search.find((s) => s.id === id).ftsMs)),
    utilMs: spread(g((r) => r.result.steps.search.find((s) => s.id === id).utilMs)),
    ipcMs: spread(g((r) => r.result.steps.search.find((s) => s.id === id).ipcMs)),
    count: g((r) => r.result.steps.search.find((s) => s.id === id).count),
  }])),
  memoryMB: {
    rendererAfterOpen: mem('afterOpen', (p) => p.type === 'Tab'),
    rendererAfterScrollBig: mem('afterScrollBig', (p) => p.type === 'Tab'),
    rendererAfterSearch: mem('afterSearch', (p) => p.type === 'Tab'),
    utilityAfterOpen: mem('afterOpen', (p) => p.type === 'Utility' && /rows-store/.test(p.name || '')),
    utilityAfterSearch: mem('afterSearch', (p) => p.type === 'Utility' && /rows-store/.test(p.name || '')),
    browserAfterSearch: mem('afterSearch', (p) => p.type === 'Browser'),
    gpuAfterSearch: mem('afterSearch', (p) => p.type === 'GPU'),
    rendererJsHeapAfterSearch: spread(g((r) => r.result.memory.find((x) => x.label === 'afterSearch').rendererJsHeapMB)),
  },
  env: good.length ? good[0].result.env : null,
  layout: good.length ? good[0].result.layout : null,
  consoleWarnings: [...new Set(good.flatMap((r) => r.result.console.filter((c) => /warn|error/i.test(c))))].slice(0, 20),
};
fs.writeFileSync(path.join(o.out, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log('ROWS_SUMMARY_BEGIN');
console.log(JSON.stringify(summary, null, 2));
console.log('ROWS_SUMMARY_END');
process.exit(good.length === runs.length ? 0 : 1);
