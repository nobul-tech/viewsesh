// Spike 4647-5-pdf (mission 7141-65; throwaway, never merged).
// Synthetic content generators and an approximation of RFC-0001's text
// renderer: UTF-8 decoding with invalid bytes as hex markers (REQ-UI-027),
// JSON unescaping, REQ-UI-026 code-point markers, run collapse
// (REQ-UI-051), 1 MiB byte windows for a record larger than a chunk, and
// fixed-width printed lines with a continuation mark (REQ-UI-058).
// Every byte is generated here from a seed; no corpus is read.

export const MI = 1024 * 1024;
export const COLS = 100; // printed columns per line (8 pt monospace, A4)
export const WINDOW_BYTES = MI;

// Encoded line format passed to the export window:
//   \u0004<text>          a header line (record or window label)
//   \u0003 at the start   a continuation line (REQ-UI-058 mark)
//   \u0001<label>\u0002   a marker element
// After the text renderer, rendered text never holds U+0001 to U+0004:
// every C0 control is a marker (REQ-UI-026), so the encoding is safe.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- records

class PatternRecord {
  constructor(index, size, pattern, json) {
    this.index = index;
    this.size = size;
    this.pattern = pattern;
    this.json = json;
  }
  slice(a, b) {
    const n = b - a;
    const buf = Buffer.allocUnsafe(n);
    if (n === 0) return buf;
    const p = this.pattern;
    const phase = a % p.length;
    const rot = phase === 0 ? p : Buffer.concat([p.subarray(phase), p.subarray(0, phase)]);
    buf.fill(rot);
    return buf;
  }
}

class BufferRecord {
  constructor(index, buf, json) {
    this.index = index;
    this.buf = buf;
    this.size = buf.length;
    this.json = json;
  }
  slice(a, b) {
    return this.buf.subarray(a, b);
  }
}

const WORDS = (
  'the of and to in is that for it as with was on be by this are from or at an ' +
  'function return const let value error file line test build check record ' +
  'session export render chunk window marker byte range page layout print ' +
  'memory process main renderer utility parse store verify hash content root ' +
  'custody anchor locator source transcript harness model tool call result ' +
  'command output assistant user system message text code block column width ' +
  'npm node electron chromium sqlite json markdown table header footer index ' +
  'alpha beta gamma delta epsilon zeta theta lambda sigma omega north south ' +
  'east west red green blue black white small large quick slow first last next'
).split(' ');

// REQ-UI-009 profile: 100,000 records, p50 1.7 KB, p99 70 KB, ten 2 MB lines.
// Sizes are log-normal with median 1,700 bytes and p99 70,000 bytes
// (sigma = (ln 70000 - ln 1700) / 2.3263), clamped to [200, 1,500,000];
// records 5,000 + 10,000 k (k = 0..9) are exactly 2,000,000 bytes.
export const BENIGN_RECORDS = 100000;
const LN_MED = Math.log(1700);
const SIGMA = (Math.log(70000) - Math.log(1700)) / 2.3263478740408408;

export function benignSize(index, seed) {
  if (index % 10000 === 5000) return 2000000;
  const r = mulberry32((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const u1 = Math.max(r(), 1e-12);
  const u2 = r();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const s = Math.round(Math.exp(LN_MED + SIGMA * z));
  return Math.min(1500000, Math.max(200, s));
}

function benignRecord(index, seed) {
  const size = benignSize(index, seed);
  const r = mulberry32((seed ^ Math.imul(index + 7, 0x85ebca6b)) >>> 0);
  const head = `{"i":${index},"type":"assistant","text":"`;
  const tail = '"}';
  const parts = [head];
  let len = head.length + tail.length;
  let col = 0;
  while (len < size) {
    let w = WORDS[Math.floor(r() * WORDS.length)];
    if (col > 60 + Math.floor(r() * 40)) {
      w = '\\n' + w; // a JSON newline escape: a line break after unescaping
      col = 0;
    } else {
      w = ' ' + w;
    }
    parts.push(w);
    len += w.length;
    col += w.length;
  }
  parts.push(tail);
  let s = parts.join('');
  if (s.length > size) {
    // keep the tail; never cut inside an escape
    let cut = size - tail.length;
    while (cut > head.length && s[cut - 1] === '\\') cut--;
    s = s.slice(0, cut) + tail;
  }
  return new BufferRecord(index, Buffer.from(s, 'latin1'), true);
}

const enc = (s) => Buffer.from(s, 'utf8');

// Content kinds. Hostile kinds are one record (one JSONL line) of `bytes`.
export const KINDS = {
  // REQ-UI-009 benign profile
  benign: { records: (o) => benignRecords(o.seed, o.records ?? BENIGN_RECORDS) },
  // test-row hostile kinds
  ff: { pattern: Buffer.from([0xff]), json: false }, // invalid bytes; collapse
  zwsp: { pattern: enc('\u200b'), json: false }, // U+200B literal; collapse
  'bidi-lit': { pattern: enc('\u202e\u2066'), json: false }, // never collapse
  'bidi-esc': { pattern: Buffer.from('\\u202E\\u2066', 'latin1'), json: true },
  // densest marker content under this spike's labels: alternating invalid
  // bytes, one 4-code-unit marker per byte
  'bad-alt': { pattern: Buffer.from([0xfe, 0xff]), json: false },
  // intermediate density: 56 ASCII characters then one U+202E marker
  mix: { pattern: enc(`${'abcdefgh'.repeat(7)}\u202e`), json: false },
};

function* benignRecords(seed, n) {
  for (let i = 0; i < n; i++) yield benignRecord(i, seed);
}

export function* recordsOf(kind, opts) {
  const k = KINDS[kind];
  if (!k) throw new Error(`unknown kind ${kind}`);
  if (k.records) {
    yield* k.records(opts);
    return;
  }
  yield new PatternRecord(0, opts.bytes, k.pattern, k.json);
}

export function benignTotals(seed, n = BENIGN_RECORDS) {
  const sizes = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const s = benignSize(i, seed);
    sizes.push(s);
    total += s;
  }
  sizes.sort((a, b) => a - b);
  const q = (p) => sizes[Math.min(n - 1, Math.floor(p * n))];
  return { n, total, p50: q(0.5), p90: q(0.9), p99: q(0.99), max: sizes[n - 1], over1MB: sizes.filter((s) => s >= 1e6).length };
}

// ------------------------------------------------------------ text renderer

const CFZS = /[\p{Cf}\p{Zs}]/u;
const markCache = new Map();
export function isMarked(cp) {
  if (cp < 0x20) return cp !== 9 && cp !== 10;
  if (cp < 0x7f) return false;
  if (cp <= 0x9f) return true;
  let v = markCache.get(cp);
  if (v !== undefined) return v;
  v =
    (cp >= 0x200b && cp <= 0x200d) ||
    (cp >= 0x202a && cp <= 0x202e) ||
    (cp >= 0x2066 && cp <= 0x2069) ||
    cp === 0xfeff ||
    (cp >= 0xe0000 && cp <= 0xe007f) ||
    cp === 0x2028 ||
    cp === 0x2029 ||
    (cp >= 0xfe00 && cp <= 0xfe0f) ||
    (cp >= 0xe0100 && cp <= 0xe01ef) ||
    cp === 0x115f ||
    cp === 0x1160 ||
    cp === 0x3164 ||
    cp === 0xffa0 ||
    CFZS.test(String.fromCodePoint(cp));
  markCache.set(cp, v);
  return v;
}

const hex = (n, w) => n.toString(16).toUpperCase().padStart(w, '0');

class Lines {
  constructor(out, markerMin = 0) {
    this.out = out;
    this.markerMin = markerMin; // a marker counts at least this many units
    this.parts = [];
    this.col = 0;
    this.units = 0;
    this.cont = false;
  }
  _flush() {
    const s = (this.cont ? '\u0003' : '') + this.parts.join('');
    this.out.push({ s, u: this.units + (this.cont ? 1 : 0) });
    this.parts = [];
    this.units = 0;
  }
  newline() {
    this._flush();
    this.cont = false;
    this.col = 0;
  }
  wrap() {
    this._flush();
    this.cont = true;
    this.col = 1;
  }
  text(str) {
    let i = 0;
    while (i < str.length) {
      const room = COLS - this.col;
      if (room <= 0) {
        this.wrap();
        continue;
      }
      const take = str.slice(i, i + room);
      this.parts.push(take);
      this.col += take.length;
      this.units += take.length;
      i += take.length;
    }
  }
  marker(label) {
    const fresh = this.col === 0 || (this.cont && this.col === 1);
    if (!fresh && this.col + label.length > COLS) this.wrap();
    this.parts.push(`\u0001${label}\u0002`);
    this.col += label.length;
    this.units += Math.max(label.length, this.markerMin);
  }
  header(label) {
    this.out.push({ s: `\u0004${label}`, u: label.length });
  }
  end() {
    if (this.parts.length || this.cont) this.newline();
    this.cont = false;
    this.col = 0;
  }
}

// Decode one window of a record into lines. Returns the bytes consumed:
// the window ends at a code point boundary and never inside an escape,
// so it may stop up to 11 bytes short of `limit` (a surrogate pair).
function decodeWindow(rec, start, limit, L) {
  const end = Math.min(rec.size, start + limit);
  const buf = rec.slice(start, end);
  const atEnd = end === rec.size;
  const json = rec.json;
  const n = buf.length;
  let tx = [];
  let run = null;
  const flushRun = () => {
    if (!run) return;
    L.marker(run.count === 1 ? `⟦${run.name}⟧` : `⟦${run.name} ×${run.count} b${run.b0}-${run.b1}⟧`);
    run = null;
  };
  const flushText = () => {
    if (!tx.length) return;
    const s = tx.join('');
    tx = [];
    const ps = s.split('\n');
    for (let j = 0; j < ps.length; j++) {
      if (j > 0) L.newline();
      if (ps[j]) L.text(ps[j]);
    }
  };
  const mark = (key, name, b0, b1) => {
    flushText();
    if (run && run.key === key) {
      run.count++;
      run.b1 = b1;
    } else {
      flushRun();
      run = { key, name, count: 1, b0, b1 };
    }
  };
  const plain = (s) => {
    if (run) flushRun();
    tx.push(s);
  };
  const cp = (c, b0, b1) => {
    if (c === 10) plain('\n');
    else if (isMarked(c)) mark(`c${c}`, `U+${hex(c, 4)}`, b0, b1);
    else plain(String.fromCodePoint(c));
  };
  const badByte = (b, at) => mark(`b${b}`, hex(b, 2), at, at);
  let i = 0;
  while (i < n) {
    const b = buf[i];
    const abs = start + i;
    if ((b >= 0x20 && b < 0x7f && !(json && b === 0x5c)) || b === 9) {
      let j = i + 1;
      while (j < n) {
        const c = buf[j];
        if ((c >= 0x20 && c < 0x7f && !(json && c === 0x5c)) || c === 9) j++;
        else break;
      }
      plain(buf.toString('latin1', i, j));
      i = j;
      continue;
    }
    if (b < 0x80) {
      if (json && b === 0x5c) {
        if (i + 1 >= n) {
          if (!atEnd) break;
          plain('\\');
          i++;
          continue;
        }
        const e = buf[i + 1];
        const simple = { 0x22: 0x22, 0x5c: 0x5c, 0x2f: 0x2f, 0x62: 8, 0x66: 12, 0x6e: 10, 0x72: 13, 0x74: 9 }[e];
        if (simple !== undefined) {
          cp(simple, abs, abs + 1);
          i += 2;
          continue;
        }
        if (e === 0x75) {
          if (i + 6 > n) {
            if (!atEnd) break;
            plain('\\');
            i++;
            continue;
          }
          const h = buf.toString('latin1', i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(h)) {
            plain('\\');
            i++;
            continue;
          }
          const u = Number.parseInt(h, 16);
          if (u >= 0xd800 && u <= 0xdbff) {
            if (i + 12 > n && !atEnd) break;
            if (i + 12 <= n && buf[i + 6] === 0x5c && buf[i + 7] === 0x75) {
              const h2 = buf.toString('latin1', i + 8, i + 12);
              const u2 = /^[0-9a-fA-F]{4}$/.test(h2) ? Number.parseInt(h2, 16) : -1;
              if (u2 >= 0xdc00 && u2 <= 0xdfff) {
                cp(0x10000 + ((u - 0xd800) << 10) + (u2 - 0xdc00), abs, abs + 11);
                i += 12;
                continue;
              }
            }
            mark(`s${u}`, hex(u, 4), abs, abs + 5);
            i += 6;
            continue;
          }
          if (u >= 0xdc00 && u <= 0xdfff) {
            mark(`s${u}`, hex(u, 4), abs, abs + 5);
            i += 6;
            continue;
          }
          cp(u, abs, abs + 5);
          i += 6;
          continue;
        }
        plain('\\');
        i++;
        continue;
      }
      cp(b, abs, abs); // C0 controls, DEL, LF
      i++;
      continue;
    }
    // multi-byte UTF-8
    let need = 0;
    let lo = 0x80;
    let hi = 0xbf;
    if (b >= 0xc2 && b <= 0xdf) need = 1;
    else if (b >= 0xe0 && b <= 0xef) {
      need = 2;
      if (b === 0xe0) lo = 0xa0;
      if (b === 0xed) hi = 0x9f;
    } else if (b >= 0xf0 && b <= 0xf4) {
      need = 3;
      if (b === 0xf0) lo = 0x90;
      if (b === 0xf4) hi = 0x8f;
    }
    if (need === 0) {
      badByte(b, abs);
      i++;
      continue;
    }
    if (i + need >= n) {
      if (!atEnd) break; // incomplete sequence at the window edge
      badByte(b, abs); // truncated at the end of the record
      i++;
      continue;
    }
    let ok = true;
    {
      const b1 = buf[i + 1];
      if (b1 < lo || b1 > hi) ok = false;
      for (let k = 2; ok && k <= need; k++) if (buf[i + k] < 0x80 || buf[i + k] > 0xbf) ok = false;
    }
    if (!ok) {
      badByte(b, abs);
      i++;
      continue;
    }
    let c = b & (need === 1 ? 0x1f : need === 2 ? 0x0f : 0x07);
    for (let k = 1; k <= need; k++) c = (c << 6) | (buf[i + k] & 0x3f);
    cp(c, abs, abs + need);
    i += need + 1;
  }
  flushText();
  flushRun();
  return i;
}

// Yields encoded lines { s, u } (u = rendered code units, markers at their
// rendered length, the continuation mark counted as 1) for every record.
// A record whose bytes exceed `chunkUnits` renders in 1 MiB byte windows,
// each opened by a header stating its byte range (RFC-0001, "Exports").
// With markerMin > 0 every marker counts at least markerMin units, which
// caps the markers (DOM elements) a chunk can hold at chunkUnits/markerMin.
export function* renderLines(records, chunkUnits, markerMin = 0) {
  for (const rec of records) {
    const windowed = rec.size > chunkUnits;
    let off = 0;
    let w = 0;
    if (rec.size === 0) {
      yield { s: `\u0004record ${rec.index}, 0 bytes`, u: 20 };
      continue;
    }
    while (off < rec.size) {
      const out = [];
      const L = new Lines(out, markerMin);
      const used = decodeWindow(rec, off, windowed ? WINDOW_BYTES : rec.size, L);
      L.end();
      if (used === 0) throw new Error(`no progress at record ${rec.index} offset ${off}`);
      w++;
      const label = windowed
        ? `record ${rec.index}, window ${w}, bytes ${off}-${off + used - 1} of ${rec.size}`
        : `record ${rec.index}, ${rec.size} bytes`;
      yield { s: `\u0004${label}`, u: label.length };
      for (const ln of out) yield ln;
      off += used;
    }
  }
}
