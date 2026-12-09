// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Renderer: a session list that is not a scroll container (overflow: clip,
// scrollTop held at 0); script owns the offset, rows move by one transform
// on the rendered block in the same React commit as the band (RFC-0001
// REQ-UI-034, REQ-UI-050). TanStack Virtual windows the rows through its
// observeElementOffset and scrollToFn overrides. Plain-text rows only: no
// Markdown or marker renderer (a stated simplification).
import React, { memo, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import './style.css';

const LINE_H = 16;
const ROW_PAD = 5; // 2 + 2 padding, 1 border
const GUTTER_LINES = 3;
const FIELD_CAP = 256 * 1024;
const MARKER_H = GUTTER_LINES * LINE_H + ROW_PAD;
const BLOCK = 64;

// ---- script-owned scroll and data store ---------------------------------
const store = {
  offset: 0,
  version: 0,
  isScrolling: false,
  maxOffset: () => 0,
  offsetSubs: new Set(),
  listeners: new Set(),
  outline: null,
  data: [],
  inflight: new Set(),
  pagesFetched: 0,
  pageMs: [],
  stats: { scrollToFn: 0, adjustments: 0, onChange: 0 },
  setOffset(v) {
    const max = this.maxOffset();
    let next = Math.max(0, Math.min(max, v));
    // Optional (ROWS_ROUND_OFFSET=1): keep the offset on whole device
    // pixels, so the band's arithmetic and the painted layout agree at
    // the viewport's edges.
    if (this.roundOffset) next = Math.round(next * window.devicePixelRatio) / window.devicePixelRatio;
    if (next === this.offset) return;
    this.offset = next;
    for (const cb of this.offsetSubs) cb(next, this.isScrolling);
    this.bump();
  },
  setScrolling(s) {
    this.isScrolling = s;
    for (const cb of this.offsetSubs) cb(this.offset, s);
    this.bump();
  },
  bump() {
    this.version++;
    for (const l of this.listeners) l();
  },
  subscribe: (l) => {
    store.listeners.add(l);
    return () => store.listeners.delete(l);
  },
  snapshot: () => store.version,
};

function fetchRange(start, end) {
  const t0 = performance.now();
  return window.rows.store('page', { start, end }).then((res) => {
    store.pagesFetched++;
    store.pageMs.push({ ms: performance.now() - t0, utilMs: res.ms, rows: res.rows.length, bytes: res.bytes });
    for (const row of res.rows) store.data[row.seq] = row;
    store.bump();
    if (res.end < end) return fetchRange(res.end, end);
    return undefined;
  });
}

function ensure(first, last) {
  if (!store.outline) return;
  const n = store.outline.count;
  const b0 = Math.max(0, Math.floor((first - BLOCK) / BLOCK));
  const b1 = Math.min(Math.floor((n - 1) / BLOCK), Math.floor((last + 2 * BLOCK) / BLOCK));
  for (let b = b0; b <= b1; b++) {
    if (store.inflight.has(b)) continue;
    const s = b * BLOCK;
    if (store.data[s] !== undefined && store.data[Math.min(n, s + BLOCK) - 1] !== undefined) continue;
    store.inflight.add(b);
    fetchRange(s, Math.min(n, s + BLOCK)).catch((e) => console.error('page failed', String(e)));
  }
}

// ---- layout estimates ---------------------------------------------------
let charsPerLine = 80;
function estimate(i) {
  const o = store.outline;
  if (!o) return MARKER_H;
  if (o.sizes[i] > FIELD_CAP) return MARKER_H;
  const lines = Math.ceil(o.clen[i] / charsPerLine + 0.5 * (o.nl[i] + 1));
  return ROW_PAD + Math.max(GUTTER_LINES, lines) * LINE_H;
}

// ---- components ---------------------------------------------------------
const Row = memo(function Row({ index, row, measure, est, fileHash, off }) {
  const loaded = row !== undefined;
  return (
    <div className="row" data-index={index} data-loaded={loaded ? '1' : '0'} ref={measure} style={loaded ? undefined : { height: est }}>
      <div className="gutter">
        {`${fileHash} L${index + 1} @${off}\n`}
        {loaded ? `${row.hash} ${row.kind}/${row.role}\n${row.model}` : '…\nloading'}
      </div>
      <div className="content">
        {!loaded ? '' : row.hidden ? <span className="marker">{`[${row.hidden.bytes} bytes not shown: ${row.hidden.reason}]`}</span> : row.text}
      </div>
    </div>
  );
});

let virtualizerRef = null;
let listEl = null;
let blockEl = null;
let bandEl = null;
let onCommit = null;
const searchState = { results: null };

// One rule for the band and for the DOM check (rects relative to the
// viewport top, in CSS px, tolerance 0.5 px):
// full: the first and last fully visible records (REQ-UI-003);
// cover: no record fully visible, one record covers the viewport
// (REQ-UI-044); partial: no record fully visible and none covers it, so
// the viewport shows the end of one record and the start of the next (a
// case the RFC does not name; the band shows both, marked "partial").
const TOL = 0.5;
function classify(rects, vh) {
  let first = -1;
  let last = -1;
  let cover = -1;
  let pFirst = -1;
  let pLast = -1;
  for (const r of rects) {
    if (r.bottom <= TOL || r.top >= vh - TOL) continue;
    if (pFirst < 0) pFirst = r.index;
    pLast = r.index;
    if (r.top >= -TOL && r.bottom <= vh + TOL) {
      if (first < 0) first = r.index;
      last = r.index;
    } else if (r.top <= TOL && r.bottom >= vh - TOL) cover = r.index;
  }
  if (first >= 0) return { mode: 'full', first, last };
  if (cover >= 0) return { mode: 'cover', first: cover, last: cover };
  if (pFirst >= 0) return { mode: 'partial', first: pFirst, last: pLast };
  return { mode: 'none', first: -1, last: -1 };
}

function bandRange(v, offset) {
  const vh = v.scrollRect ? v.scrollRect.height : 0;
  return classify(v.getVirtualItems().map((it) => ({ index: it.index, top: it.start - offset, bottom: it.end - offset })), vh);
}

function App() {
  useSyncExternalStore(store.subscribe, store.snapshot);
  const listRef = useRef(null);
  const o = store.outline;
  const count = o ? o.count : 0;
  const v = useVirtualizer({
    count,
    getScrollElement: () => listRef.current,
    estimateSize: estimate,
    overscan: 4,
    initialOffset: 0,
    observeElementOffset: (inst, cb) => {
      store.offsetSubs.add(cb);
      cb(store.offset, store.isScrolling);
      return () => store.offsetSubs.delete(cb);
    },
    scrollToFn: (offset, opts) => {
      const adj = (opts && opts.adjustments) || 0;
      store.stats.scrollToFn++;
      if (adj) store.stats.adjustments++;
      store.setOffset(offset + adj);
    },
    onChange: () => {
      store.stats.onChange++;
      store.bump();
    },
  });
  virtualizerRef = v;
  store.maxOffset = () => Math.max(0, v.getTotalSize() - (v.scrollRect ? v.scrollRect.height : 0));
  const items = v.getVirtualItems();
  const offset = store.offset;
  const band = bandRange(v, offset);
  const total = v.getTotalSize();
  const loc = (i) => (i < 0 || !o ? '-' : `L${i + 1} @${o.offsets[i]}`);
  const bandText = !o
    ? 'no session open'
    : band.mode === 'full'
      ? `synthetic · session spike-100k · file ${o.fileHash} · ${loc(band.first)} – ${loc(band.last)} · ${count} records`
      : band.mode === 'cover'
        ? `synthetic · session spike-100k · file ${o.fileHash} · in ${loc(band.first)} · ${count} records`
        : `synthetic · session spike-100k · file ${o.fileHash} · partial ${loc(band.first)} – ${loc(band.last)} · ${count} records`;
  const translate = items.length ? items[0].start - offset : 0;
  const trackH = v.scrollRect ? v.scrollRect.height : 0;
  const thumbTop = total > 0 ? Math.round((offset / total) * Math.max(0, trackH - 24)) : 0;

  useLayoutEffect(() => {
    listEl = listRef.current;
    if (items.length) ensure(items[0].index, items[items.length - 1].index);
    if (onCommit) onCommit();
  });

  return (
    <div className="app">
      <div className="band" ref={(n) => { bandEl = n; }} data-mode={band.mode} data-first={band.first} data-last={band.last}>
        {bandText}
        {`\nrender ${new Date().toISOString()} (local clock, unverified) · offset ${Math.round(offset)} of ${Math.round(total)}`}
      </div>
      <div className="main">
        <div className="list" ref={listRef}>
          <div className="block" ref={(n) => { blockEl = n; }} style={{ transform: `translateY(${translate}px)`, willChange: store.willChange ? 'transform' : undefined }}>
            {items.map((it) => (
              <Row
                key={`${it.index}:${store.data[it.index] === undefined ? 0 : 1}`}
                index={it.index}
                row={store.data[it.index]}
                measure={v.measureElement}
                est={it.size}
                fileHash={o.fileHash}
                off={o.offsets[it.index]}
              />
            ))}
          </div>
          {store.sizer ? <div className="sizer" style={{ height: total }} /> : null}
        </div>
        <div className="scrollbar"><div className="thumb" style={{ top: thumbTop }} /></div>
        {searchState.results ? (
          <div className="results">
            <div className="rhead">{`${searchState.results.count} results for ${searchState.results.match} (derived: FTS5 unicode61 remove_diacritics 0)`}</div>
            {searchState.results.results.map((r) => (
              <div className="result" key={r.seq}>
                <div className="rloc">{`L${r.line} @${r.off} ${r.hash} ${r.kind}`}</div>
                <div className="rsnip">{r.snippet}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ---- measurement helpers ------------------------------------------------
function afterPaint() {
  // rAF runs before the next paint; a message posted from it runs after
  // that frame's paint task (approximation, stated in the note).
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => resolve(performance.now());
      ch.port2.postMessage(0);
    });
  });
}

function checkBand() {
  const vp = listEl.getBoundingClientRect();
  let placeholders = 0;
  let visible = 0;
  const rects = [];
  for (const n of blockEl.children) {
    const r = n.getBoundingClientRect();
    if (r.bottom <= vp.top || r.top >= vp.bottom) continue;
    visible++;
    if (n.dataset.loaded !== '1') placeholders++;
    rects.push({ index: Number(n.dataset.index), top: r.top - vp.top, bottom: r.bottom - vp.top });
  }
  const dom = classify(rects, vp.height);
  const { first, last, mode } = dom;
  const cover = mode === 'cover' ? first : -1;
  const d = bandEl.dataset;
  const ok = d.mode === mode && Number(d.first) === first && Number(d.last) === last;
  let edges = null;
  if (!ok) {
    edges = [];
    for (const n of blockEl.children) {
      const r = n.getBoundingClientRect();
      if (r.bottom <= vp.top || r.top >= vp.bottom) continue;
      edges.push([Number(n.dataset.index), Math.round((r.top - vp.top) * 100) / 100, Math.round((r.bottom - vp.top) * 100) / 100]);
    }
    edges.push(['vp', Math.round(vp.height * 100) / 100]);
  }
  return { ok, mode, first, last, cover, placeholders, visible, edges, scrollTop: listEl.scrollTop, scrollLeft: listEl.scrollLeft };
}

function waitSettled(timeoutMs = 10000) {
  // Resolves when a commit leaves every viewport row loaded and the band
  // matching the DOM, then after the next paint.
  return new Promise((resolve) => {
    const t0 = performance.now();
    let done = false;
    const test = () => {
      if (done) return;
      const c = checkBand();
      if ((c.ok && c.placeholders === 0 && c.visible > 0) || performance.now() - t0 > timeoutMs) {
        done = true;
        onCommit = null;
        afterPaint().then((t) => resolve({ t, check: checkBand(), timedOut: performance.now() - t0 > timeoutMs }));
      }
    };
    // Test on the next commits only (the caller changes state after this
    // call), and once per frame in case no commit follows.
    onCommit = test;
    const tick = () => {
      if (done) return;
      test();
      if (!done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function q(sorted, p) {
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
function dist(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const r = (x) => (x == null ? null : Math.round(x * 100) / 100);
  return { n: s.length, p50: r(q(s, 0.5)), p95: r(q(s, 0.95)), p99: r(q(s, 0.99)), max: r(s[s.length - 1]) };
}

let loafs = [];
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      loafs.push({
        start: e.startTime,
        duration: e.duration,
        blocking: e.blockingDuration,
        scriptMs: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)),
        renderToLayoutMs: e.renderStart ? Math.round(e.styleAndLayoutStart - e.renderStart) : null,
        layoutAndPaintMs: e.styleAndLayoutStart ? Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : null,
        scripts: e.scripts.slice(0, 3).map((x) => `${x.invokerType}:${x.invoker}:${Math.round(x.duration)}`),
      });
    }
  }).observe({ type: 'long-animation-frame', buffered: false });
} catch (e) {
  console.warn('no long-animation-frame observer', String(e));
}

function scrollTest(ms, speed) {
  return new Promise((resolve) => {
    const frames = [];
    let startTs = null;
    let last = null;
    const startOffset = store.offset;
    const pages0 = store.pagesFetched;
    const loaf0 = loafs.length;
    const tStart = performance.now();
    store.setScrolling(true);
    const frame = (ts) => {
      const w0 = performance.now();
      if (startTs === null) {
        startTs = ts;
        last = ts;
        requestAnimationFrame(frame);
        return;
      }
      const interval = ts - last;
      last = ts;
      const adj0 = store.stats.adjustments;
      const target = startOffset + (speed * (ts - startTs)) / 1000;
      flushSync(() => store.setOffset(target));
      const c = checkBand();
      frames.push({
        interval, work: performance.now() - w0, ok: c.ok, placeholders: c.placeholders,
        adj: store.stats.adjustments - adj0, offset: store.offset, target, first: c.first, last: c.last, mode: c.mode,
        scrollTop: c.scrollTop,
        mismatch: c.ok ? null : { dom: [c.mode, c.first, c.last], band: [bandEl.dataset.mode, Number(bandEl.dataset.first), Number(bandEl.dataset.last)], edges: c.edges },
      });
      if (ts - startTs < ms) requestAnimationFrame(frame);
      else {
        store.setScrolling(false);
        const intervals = frames.map((f) => f.interval);
        const nominal = q([...intervals].sort((a, b) => a - b), 0.5);
        const windowLoafs = loafs.slice(loaf0).filter((l) => l.start >= tStart);
        resolve({
          frames: frames.length,
          elapsedMs: Math.round(performance.now() - tStart),
          interval: dist(intervals),
          work: dist(frames.map((f) => f.work)),
          nominalIntervalMs: nominal,
          droppedFrames: intervals.filter((x) => x > 1.5 * nominal).length,
          over16ms: intervals.filter((x) => x > 16.7).length,
          workOver16ms: frames.filter((f) => f.work > 16).length,
          bandMismatchFrames: frames.filter((f) => !f.ok).length,
          bandModes: { full: frames.filter((f) => f.mode === 'full').length, cover: frames.filter((f) => f.mode === 'cover').length, partial: frames.filter((f) => f.mode === 'partial').length, none: frames.filter((f) => f.mode === 'none').length },
          placeholderFrames: frames.filter((f) => f.placeholders > 0).length,
          adjustmentFrames: frames.filter((f) => f.adj > 0).length,
          scrollTopNonZeroFrames: frames.filter((f) => f.scrollTop !== 0).length,
          distancePx: Math.round(store.offset - startOffset),
          targetPx: Math.round((speed * ms) / 1000),
          firstIndex: frames.length ? frames[0].first : -1,
          lastIndex: frames.length ? frames[frames.length - 1].last : -1,
          pagesFetched: store.pagesFetched - pages0,
          longAnimationFrames: { count: windowLoafs.length, maxMs: windowLoafs.reduce((m, l) => Math.max(m, l.duration), 0), entries: windowLoafs.slice(0, 8) },
          mismatches: frames.filter((f) => !f.ok).slice(0, 5).map((f) => ({ offset: f.offset, ...f.mismatch })),
          worstFrames: [...frames].sort((a, b) => b.interval - a.interval).slice(0, 5).map((f) => ({ interval: Math.round(f.interval * 10) / 10, work: Math.round(f.work * 10) / 10, first: f.first, adj: f.adj, placeholders: f.placeholders })),
        });
      }
    };
    requestAnimationFrame(frame);
  });
}

function memory(label, metrics) {
  const pick = (m) => ({ type: m.type, name: m.name, workingSetMB: Math.round(m.workingSetKB / 102.4) / 10, peakMB: Math.round(m.peakWorkingSetKB / 102.4) / 10 });
  const pm = performance.memory;
  return { label, processes: metrics.map(pick), rendererJsHeapMB: pm ? Math.round(pm.usedJSHeapSize / 104857.6) / 10 : null };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the automatic run --------------------------------------------------
async function run() {
  const cfg = await window.rows.config();
  const result = { run: cfg.run, willChange: cfg.willChange, roundOffset: cfg.roundOffset, steps: {}, memory: [] };
  store.roundOffset = cfg.roundOffset;
  if (cfg.willChange) flushSync(() => { store.willChange = true; store.bump(); });
  // characters per content line, measured in the content font
  const probe = document.createElement('span');
  probe.className = 'content';
  probe.style.position = 'absolute';
  probe.style.whiteSpace = 'pre';
  probe.textContent = 'x'.repeat(200);
  document.body.appendChild(probe);
  const charW = probe.getBoundingClientRect().width / 200;
  probe.remove();
  const contentW = listEl.getBoundingClientRect().width - 250 - 12 - 1;
  charsPerLine = Math.max(20, Math.floor(contentW / charW));
  result.layout = { charW, contentW, charsPerLine, viewport: { w: window.innerWidth, h: window.innerHeight }, devicePixelRatio: window.devicePixelRatio };
  if (cfg.manual) return;
  // Frames must be flowing before the measured request: a user's open
  // request comes from a window that is already on screen.
  result.firstFramesMs = await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now()))));
  await sleep(500);

  // 1. open-session request to painted viewport rows with gutters and band
  const t0 = performance.now();
  const opened = await window.rows.store('open', { version: 1 });
  const tOpenIpc = performance.now();
  const settled = waitSettled();
  flushSync(() => {
    store.outline = opened;
    store.data = new Array(opened.count);
    store.bump();
  });
  const tFirstCommit = performance.now();
  const s = await settled;
  result.steps.open = {
    openIpcMs: tOpenIpc - t0,
    outlineUtilMs: opened.outlineMs,
    firstCommitMs: tFirstCommit - t0,
    toPaintedMs: s.t - t0,
    timedOut: s.timedOut,
    visibleRows: s.check.visible,
    firstLast: [s.check.mode, s.check.first, s.check.last],
    pages: store.pageMs.slice(),
    totalSizePx: virtualizerRef.getTotalSize(),
    scrollTop: s.check.scrollTop,
  };
  result.memory.push(memory('afterOpen', await window.rows.metrics()));
  await sleep(300);

  // 2. scripted scroll from the top
  if (cfg.trace) await window.rows.trace('start');
  result.steps.scrollTop = await scrollTest(cfg.scrollMs, cfg.speed);
  if (cfg.trace) result.steps.scrollTop.trace = await window.rows.trace('stop', 'scrollTop');
  result.memory.push(memory('afterScrollTop', await window.rows.metrics()));
  await sleep(300);

  // 3. probes for the TanStack record's gap 1 (clamping) and gap 4 (scale)
  const bigIndex = Array.prototype.findIndex.call(opened.sizes, (x) => x >= 1000000);
  const target = Math.max(0, bigIndex - 20);
  const probes = { scrollHeightNoSizer: listEl.scrollHeight, clientHeight: listEl.clientHeight, totalSize: virtualizerRef.getTotalSize() };
  flushSync(() => { store.sizer = true; store.bump(); });
  probes.scrollHeightWithSizer = listEl.scrollHeight;
  probes.sizerOffsetHeight = listEl.querySelector('.sizer').offsetHeight;
  flushSync(() => { store.sizer = false; store.bump(); });
  const cached = virtualizerRef.measurementsCache && virtualizerRef.measurementsCache[target];
  const expected = cached ? cached.start : virtualizerRef.getOffsetForIndex(target, 'start')[0];
  probes.expectedFrom = cached ? 'measurementsCache' : 'getOffsetForIndex';
  const before = store.offset;
  const tj = performance.now();
  const settledJump = waitSettled();
  flushSync(() => virtualizerRef.scrollToIndex(target, { align: 'start' }));
  const landed = store.offset;
  let fallback = false;
  if (Math.abs(landed - expected) > 1) {
    fallback = true;
    flushSync(() => store.setOffset(expected));
  }
  const sj = await settledJump;
  probes.scrollToIndex = { target, bigIndex, expectedStart: expected, offsetBefore: before, landed, clamped: Math.abs(landed - expected) > 1, fallbackUsed: fallback, offsetAfter: store.offset, toPaintedMs: sj.t - tj, scrollTop: listEl.scrollTop };
  result.steps.probes = probes;
  await sleep(300);

  // 4. scripted scroll through the region of a line over 1 MB
  if (cfg.trace) await window.rows.trace('start');
  result.steps.scrollBig = await scrollTest(cfg.scrollMs, cfg.speed);
  if (cfg.trace) result.steps.scrollBig.trace = await window.rows.trace('stop', 'scrollBig');
  result.memory.push(memory('afterScrollBig', await window.rows.metrics()));
  await sleep(300);

  // 4b. jump to a region whose pages are not loaded (record 60,000), to
  // painted rows: the cost of opening a far search result
  {
    const coldTarget = Math.min(opened.count - 1, 60000);
    const c = virtualizerRef.measurementsCache && virtualizerRef.measurementsCache[coldTarget];
    const exp = c ? c.start : null;
    const loadedBefore = store.data[coldTarget] !== undefined;
    const pages0 = store.pagesFetched;
    const t1 = performance.now();
    const st = waitSettled();
    flushSync(() => store.setOffset(exp));
    const sc = await st;
    result.steps.jumpCold = { target: coldTarget, expectedStart: exp, loadedBefore, offsetAfter: store.offset, toPaintedMs: sc.t - t1, timedOut: sc.timedOut, pagesFetched: store.pagesFetched - pages0, visibleRows: sc.check.visible };
  }
  await sleep(300);

  // 5. searches: request to the first 50 results painted
  result.steps.search = [];
  for (const query of cfg.queries) {
    await sleep(200);
    const ts = performance.now();
    const res = await window.rows.store('search', { query: query.query, advanced: query.advanced, limit: 50 });
    const tIpc = performance.now();
    flushSync(() => { searchState.results = res; store.bump(); });
    const tp = await afterPaint();
    result.steps.search.push({ id: query.id, query: query.query, match: res.match, count: res.count, ftsMs: res.ftsMs, utilMs: res.totalMs, ipcMs: tIpc - ts, toPaintedMs: tp - ts, resultNodes: document.querySelectorAll('.result').length });
  }
  result.memory.push(memory('afterSearch', await window.rows.metrics()));
  result.stats = { ...store.stats, pagesFetched: store.pagesFetched, loafTotal: loafs.length };
  result.summary = {
    openToPaintedMs: Math.round(result.steps.open.toPaintedMs),
    scrollTop: { p95Interval: result.steps.scrollTop.interval.p95, p95Work: result.steps.scrollTop.work.p95, dropped: result.steps.scrollTop.droppedFrames, mismatch: result.steps.scrollTop.bandMismatchFrames },
    scrollBig: { p95Interval: result.steps.scrollBig.interval.p95, p95Work: result.steps.scrollBig.work.p95, dropped: result.steps.scrollBig.droppedFrames, mismatch: result.steps.scrollBig.bandMismatchFrames },
    search: result.steps.search.map((x) => [x.id, Math.round(x.toPaintedMs), Math.round(x.ftsMs * 10) / 10]),
  };
  window.rows.done(result);
}

const root = createRoot(document.getElementById('root'));
flushSync(() => root.render(<App />));
document.addEventListener('wheel', (e) => {
  if (!listEl || !listEl.contains(e.target)) return;
  e.preventDefault();
  store.setOffset(store.offset + e.deltaY);
}, { passive: false });
run().catch((e) => {
  console.error('run failed', String(e && e.stack || e));
  window.rows.done({ run: 'failed', error: String(e && e.stack || e), summary: null });
});
