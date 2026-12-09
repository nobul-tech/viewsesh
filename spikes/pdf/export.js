// Spike 4647-5-pdf (throwaway). Export window script: builds one chunk's
// DOM from pages of encoded lines with createElement and text nodes only
// (no HTML sink, REQ-SEC-011), forces layout, reports, then empties the
// DOM on request.
'use strict';
const root = document.getElementById('root');
let textNodes = 0;

function buildLine(s) {
  const d = document.createElement('div');
  const first = s.charCodeAt(0);
  if (first === 4) {
    d.className = 'h';
    d.append(document.createTextNode(s.slice(1)));
    textNodes++;
    return d;
  }
  d.className = 'l';
  let i = 0;
  if (first === 3) {
    const c = document.createElement('span');
    c.className = 'c';
    c.textContent = '↪';
    textNodes++;
    d.append(c);
    i = 1;
  }
  while (i < s.length) {
    const m = s.indexOf('\u0001', i);
    if (m < 0) {
      d.append(document.createTextNode(s.slice(i)));
      textNodes++;
      break;
    }
    if (m > i) {
      d.append(document.createTextNode(s.slice(i, m)));
      textNodes++;
    }
    const e = s.indexOf('\u0002', m);
    const sp = document.createElement('span');
    sp.className = 'm';
    sp.textContent = s.slice(m + 1, e);
    textNodes++;
    d.append(sp);
    i = e + 1;
  }
  return d;
}

function heap() {
  const m = performance.memory;
  return m ? { used: m.usedJSHeapSize, total: m.totalJSHeapSize } : null;
}

window.spike.onStart(async (info) => {
  try {
    textNodes = 0;
    let lines = 0;
    let pages = 0;
    const t0 = performance.now();
    for (;;) {
      const page = await window.spike.pull();
      if (!page) break;
      pages++;
      const frag = document.createDocumentFragment();
      for (const s of page) frag.append(buildLine(s));
      lines += page.length;
      root.append(frag);
    }
    const t1 = performance.now();
    const height = root.getBoundingClientRect().height; // forces style and layout
    const t2 = performance.now();
    await document.fonts.ready;
    const scrollHeight = document.documentElement.scrollHeight;
    const t3 = performance.now();
    const elements = document.getElementsByTagName('*').length;
    window.spike.report('built', {
      chunk: info.chunk,
      ipcPages: pages,
      lines,
      elements,
      textNodes,
      height,
      scrollHeight,
      buildMs: t1 - t0,
      layoutMs: t2 - t1,
      fontsMs: t3 - t2,
      heap: heap(),
    });
  } catch (err) {
    window.spike.report('error', { message: String(err && err.stack ? err.stack : err) });
  }
});

window.spike.onClear(() => {
  const t0 = performance.now();
  root.replaceChildren();
  const t1 = performance.now();
  window.spike.report('cleared', {
    clearMs: t1 - t0,
    elements: document.getElementsByTagName('*').length,
    heap: heap(),
  });
});
