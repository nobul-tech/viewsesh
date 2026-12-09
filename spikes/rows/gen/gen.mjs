#!/usr/bin/env node
// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Seeded generator of a synthetic JSONL session with RFC-0001 REQ-UI-009's
// line-size profile: p50 1.7 KB, p99 70 KB, ten 2 MB lines (KB = 1000 bytes).
// Every byte is synthetic; nothing comes from a real transcript.
//
// Usage: node gen.mjs --out <file.jsonl> [--count 100000] [--seed 4647]
//          [--big 10] [--big-bytes 2000000] [--p50 1700] [--p99 70000]
//          [--cap 1000000] [--min 256]
// Writes <file.jsonl>, <file.jsonl>.stats.json and queries.json beside it.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HELP = `gen.mjs: synthetic JSONL session with the REQ-UI-009 size profile
  --out <file>        output JSONL file (required)
  --count <n>         records (default 100000)
  --seed <n>          PRNG seed (default 4647)
  --big <n>           number of big lines (default 10)
  --big-bytes <n>     size of each big line in bytes (default 2000000)
  --p50 <n>           median line size in bytes (default 1700)
  --p99 <n>           99th percentile line size in bytes (default 70000)
  --cap <n>           largest non-big line in bytes (default 1000000)
  --min <n>           smallest line in bytes (default 256)
  --help              this text`;

function parseArgs(argv) {
  const o = { count: 100000, seed: 4647, big: 10, bigBytes: 2000000, p50: 1700, p99: 70000, cap: 1000000, min: 256 };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const v = () => {
      const x = argv[++i];
      if (x === undefined) throw new Error(`missing value for ${a}`);
      return x;
    };
    if (a === '--help') { console.log(HELP); process.exit(0); }
    else if (a === '--out') o.out = v();
    else if (a === '--count') o.count = Number(v());
    else if (a === '--seed') o.seed = Number(v());
    else if (a === '--big') o.big = Number(v());
    else if (a === '--big-bytes') o.bigBytes = Number(v());
    else if (a === '--p50') o.p50 = Number(v());
    else if (a === '--p99') o.p99 = Number(v());
    else if (a === '--cap') o.cap = Number(v());
    else if (a === '--min') o.min = Number(v());
    else { console.error(`unknown flag ${a}\n${HELP}`); process.exit(2); }
  }
  if (!o.out) { console.error(`--out is required\n${HELP}`); process.exit(2); }
  return o;
}

// mulberry32: small seeded PRNG, deterministic across platforms.
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Acklam's inverse normal CDF (relative error < 1.15e-9).
function invNorm(p) {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p <= 1 - pl) {
    const q = p - 0.5;
    const r = q * q;
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

export const RARE_TOKEN = 'zyxwvrare';
export const QUERIES = [
  { id: 'rare', query: RARE_TOKEN, advanced: false, note: 'a token in exactly 3 records' },
  { id: 'common', query: 'the', advanced: false, note: 'the most frequent token, in nearly every record' },
  { id: 'prefix', query: 'conf*', advanced: true, note: 'a prefix of five mid-frequency words' },
];

const TOP = ['the', 'to', 'and', 'of', 'a', 'in', 'is', 'it', 'that', 'for', 'file', 'error', 'test', 'run', 'with', 'on', 'this', 'be', 'line', 'value'];
const PREFIXED = [[60, 'config'], [150, 'configure'], [400, 'confirm'], [1000, 'conflict'], [2500, 'confusion']];
const SYL = ['ba', 'ke', 'mi', 'lo', 'nu', 'ta', 're', 'si', 'po', 'du', 'ga', 'fe', 'hi', 'jo', 'ku', 'ra', 'se', 'ti', 'vo', 'wu', 'xa', 'ze', 'qi', 'yo', 'pla', 'tre', 'sko', 'bru', 'dri', 'gla'];

function vocabulary(rand, size) {
  const seen = new Set([...TOP, ...PREFIXED.map((p) => p[1]), RARE_TOKEN]);
  const words = [...TOP];
  const pref = new Map(PREFIXED);
  while (words.length < size) {
    const rank = words.length + 1;
    if (pref.has(rank)) { words.push(pref.get(rank)); continue; }
    const n = 2 + Math.floor(rand() * 3);
    let w = '';
    for (let i = 0; i < n; i++) w += SYL[Math.floor(rand() * SYL.length)];
    if (seen.has(w) || w.startsWith('conf')) continue;
    seen.add(w);
    words.push(w);
  }
  return words;
}

// A ~4.5 MB text of Zipf-distributed words (s = 1.07) with a JSON-escaped
// newline every 8 to 16 words; record texts are slices of it.
function corpusText(rand, words, minLength) {
  const s = 1.07;
  const cum = new Float64Array(words.length);
  let acc = 0;
  for (let i = 0; i < words.length; i++) { acc += 1 / Math.pow(i + 1, s); cum[i] = acc; }
  const parts = [];
  let len = 0;
  let untilBreak = 8 + Math.floor(rand() * 9);
  while (len < minLength) {
    const x = rand() * acc;
    let lo = 0;
    let hi = words.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < x) lo = mid + 1; else hi = mid; }
    let w = words[lo];
    if (--untilBreak === 0) { w += '\\n'; untilBreak = 8 + Math.floor(rand() * 9); }
    parts.push(w);
    len += w.length + 1;
  }
  return parts.join(' ');
}

function sizeProfile(o, rand) {
  const mu = Math.log(o.p50);
  const sigma = Math.log(o.p99 / o.p50) / invNorm(0.99);
  const m = o.count - o.big;
  const sizes = new Array(m);
  for (let k = 0; k < m; k++) {
    const v = Math.round(Math.exp(mu + sigma * invNorm((k + 0.5) / m)));
    sizes[k] = Math.min(o.cap, Math.max(o.min, v));
  }
  for (let i = m - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = sizes[i]; sizes[i] = sizes[j]; sizes[j] = t; }
  const bigAt = new Set();
  while (bigAt.size < o.big) bigAt.add(Math.floor(rand() * o.count));
  const out = new Array(o.count);
  let k = 0;
  for (let i = 0; i < o.count; i++) out[i] = bigAt.has(i) ? o.bigBytes : sizes[k++];
  return { sizes: out, mu, sigma, bigAt: [...bigAt].sort((x, y) => x - y) };
}

function pct(sorted, p) { return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]; }

export function generate(o) {
  const rand = prng(o.seed);
  const { sizes, mu, sigma, bigAt } = sizeProfile(o, rand);
  const words = vocabulary(rand, 20000);
  const corpus = corpusText(rand, words, Math.max(4500000, o.bigBytes * 2 + 100000));
  const rareAt = new Set([0.19997, 0.54321, 0.88888].map((f) => Math.floor(f * o.count)));
  for (const i of rareAt) if (bigAt.includes(i)) rareAt.delete(i);
  const kinds = [];
  const fd = fs.openSync(o.out, 'w');
  const hash = crypto.createHash('sha256');
  const base = Date.UTC(2026, 10, 1);
  let buf = [];
  let bufLen = 0;
  let total = 0;
  for (let i = 0; i < o.count; i++) {
    const r = rand();
    const role = r < 0.3 ? 'user' : r < 0.8 ? 'assistant' : 'tool';
    const type = role === 'tool' ? 'tool_result' : role;
    let uuid = '';
    for (let j = 0; j < 4; j++) uuid += Math.floor(rand() * 4294967296).toString(16).padStart(8, '0');
    const ts = new Date(base + i * 1000).toISOString();
    const head = `{"type":"${type}","uuid":"${uuid}","seq":${i},"timestamp":"${ts}","message":{"role":"${role}","model":"synthetic-model-1","content":"`;
    const tail = '"}}';
    const room = sizes[i] - head.length - tail.length;
    if (room < 16) throw new Error(`line ${i}: size ${sizes[i]} too small for the record wrapper`);
    let start = Math.floor(rand() * (corpus.length - room - 64));
    start = corpus.indexOf(' ', start) + 1;
    let text = corpus.substring(start, start + room);
    let bs = 0;
    for (let j = text.length - 1; j >= 0 && text[j] === '\\'; j--) bs++;
    if (bs % 2 === 1) text = text.slice(0, -1) + ' ';
    if (rareAt.has(i)) {
      const mid = Math.max(0, Math.floor(text.length / 2) - 8);
      const tok = ` ${RARE_TOKEN} `;
      let at = mid;
      if (text[at - 1] === '\\') at--;
      text = text.slice(0, at) + tok + text.slice(at + tok.length);
      if (text.length !== room) throw new Error('rare token insertion changed the length');
    }
    const line = head + text + tail + '\n';
    if (line.length - 1 !== sizes[i]) throw new Error(`line ${i}: ${line.length - 1} bytes, wanted ${sizes[i]}`);
    kinds.push(type);
    buf.push(line);
    bufLen += line.length;
    total += line.length;
    if (bufLen > 8 * 1024 * 1024) {
      const b = Buffer.from(buf.join(''), 'latin1');
      hash.update(b);
      fs.writeSync(fd, b);
      buf = [];
      bufLen = 0;
    }
  }
  if (buf.length) { const b = Buffer.from(buf.join(''), 'latin1'); hash.update(b); fs.writeSync(fd, b); }
  fs.closeSync(fd);
  const sorted = [...sizes].sort((x, y) => x - y);
  const stats = {
    generator: 'spikes/rows/gen/gen.mjs',
    seed: o.seed,
    count: o.count,
    fileBytes: total,
    sha256: hash.digest('hex'),
    lineBytes: {
      min: sorted[0], p50: pct(sorted, 0.5), p90: pct(sorted, 0.9), p99: pct(sorted, 0.99), p999: pct(sorted, 0.999), max: sorted[sorted.length - 1],
      mean: Math.round(sizes.reduce((x, y) => x + y, 0) / sizes.length),
      over256KiB: sizes.filter((s) => s > 262144).length,
      bigLines: sizes.filter((s) => s === o.bigBytes).length,
    },
    model: { distribution: 'lognormal, stratified quantiles, seeded shuffle', mu, sigma, p50Target: o.p50, p99Target: o.p99, min: o.min, cap: o.cap },
    bigAt,
    rareAt: [...rareAt].sort((x, y) => x - y),
    kinds: { user: kinds.filter((k) => k === 'user').length, assistant: kinds.filter((k) => k === 'assistant').length, tool_result: kinds.filter((k) => k === 'tool_result').length },
  };
  fs.writeFileSync(`${o.out}.stats.json`, JSON.stringify(stats, null, 2) + '\n');
  fs.writeFileSync(path.join(path.dirname(o.out), 'queries.json'), JSON.stringify(QUERIES, null, 2) + '\n');
  return stats;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const o = parseArgs(process.argv);
  fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
  const t0 = performance.now();
  const stats = generate(o);
  stats.ms = Math.round(performance.now() - t0);
  console.log(JSON.stringify(stats));
}
