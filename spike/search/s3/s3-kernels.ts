// Spike 7141-67 S3: kernels for the query path of research 7141-61 section 7.
// Binary codes (one bit per dimension, set when the value is above zero),
// packed 12 32-bit words per 384-dim vector; a Hamming scan that also builds
// a histogram of distances; exact top-k selection by (distance, id); and
// rescoring of the candidates by the float32 query against stored int8
// vectors. Plain TypeScript, no addon. Throwaway spike code, never merged.

export const DIMS = 384;
export const WORDS = DIMS / 32; // 12 words of 32 bits
export const CODE_BYTES = DIMS / 8; // 48 bytes
export const MAX_DIST = DIMS;

/** xorshift32 filling a byte buffer; seeded, identical on every platform. */
export function fillRandom(seed: number, out: Uint8Array): number {
  let x = seed >>> 0 || 0x9e3779b9;
  const n4 = out.length >>> 2;
  const v = new DataView(out.buffer, out.byteOffset, out.byteLength);
  for (let i = 0; i < n4; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    v.setUint32(i * 4, x, true);
  }
  for (let i = n4 * 4; i < out.length; i++) {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    out[i] = x & 0xff;
  }
  return x;
}

/** Binary code of one int8 vector at v[off .. off + DIMS) into out[outOff .. outOff + WORDS). */
export function codeOfInt8(v: Int8Array, off: number, out: Uint32Array, outOff: number): void {
  for (let w = 0; w < WORDS; w++) {
    let x = 0;
    const base = off + w * 32;
    for (let b = 0; b < 32; b++) if ((v[base + b] as number) > 0) x |= 1 << b;
    out[outOff + w] = x >>> 0;
  }
}

/** Binary code of a float query, same bit rule as codeOfInt8. */
export function codeOfFloat(q: Float32Array): Uint32Array {
  const out = new Uint32Array(WORDS);
  for (let w = 0; w < WORDS; w++) {
    let x = 0;
    for (let b = 0; b < 32; b++) if ((q[w * 32 + b] as number) > 0) x |= 1 << b;
    out[w] = x >>> 0;
  }
  return out;
}

function pop(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

/**
 * Hamming distance of q to each of nVec codes in codes[codeOff ..], written to
 * dist[distOff ..]; hist[d] counts the vectors at distance d.
 */
export function hammingScan(codes: Uint32Array, codeOff: number, nVec: number, q: Uint32Array, dist: Uint16Array, distOff: number, hist: Uint32Array): void {
  const q0 = q[0] as number;
  const q1 = q[1] as number;
  const q2 = q[2] as number;
  const q3 = q[3] as number;
  const q4 = q[4] as number;
  const q5 = q[5] as number;
  const q6 = q[6] as number;
  const q7 = q[7] as number;
  const q8 = q[8] as number;
  const q9 = q[9] as number;
  const q10 = q[10] as number;
  const q11 = q[11] as number;
  let p = codeOff;
  for (let i = 0; i < nVec; i++, p += 12) {
    const d =
      pop((codes[p] as number) ^ q0) +
      pop((codes[p + 1] as number) ^ q1) +
      pop((codes[p + 2] as number) ^ q2) +
      pop((codes[p + 3] as number) ^ q3) +
      pop((codes[p + 4] as number) ^ q4) +
      pop((codes[p + 5] as number) ^ q5) +
      pop((codes[p + 6] as number) ^ q6) +
      pop((codes[p + 7] as number) ^ q7) +
      pop((codes[p + 8] as number) ^ q8) +
      pop((codes[p + 9] as number) ^ q9) +
      pop((codes[p + 10] as number) ^ q10) +
      pop((codes[p + 11] as number) ^ q11);
    dist[distOff + i] = d;
    hist[d] = (hist[d] as number) + 1;
  }
}

export interface Candidates {
  ids: Int32Array;
  dists: Uint16Array;
}

/**
 * The k nearest by (distance, id): every id below the threshold distance T,
 * then ids at T in ascending order. dist[i] belongs to id idBase + i.
 */
export function selectTopK(dist: Uint16Array, n: number, hist: Uint32Array, k: number, idBase: number): Candidates {
  const want = Math.min(k, n);
  let cum = 0;
  let t = MAX_DIST;
  for (let d = 0; d <= MAX_DIST; d++) {
    cum += hist[d] as number;
    if (cum >= want) {
      t = d;
      break;
    }
  }
  let needAtT = want - (cum - (hist[t] as number));
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const d = dist[i] as number;
    if (d < t) pairs.push([d, idBase + i]);
    else if (d === t && needAtT > 0) {
      pairs.push([d, idBase + i]);
      needAtT--;
    }
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const ids = new Int32Array(pairs.length);
  const dists = new Uint16Array(pairs.length);
  pairs.forEach((p, i) => {
    dists[i] = p[0];
    ids[i] = p[1];
  });
  return { ids, dists };
}

/** Merge per-range candidate lists into the global top k by (distance, id). */
export function mergeTopK(parts: Candidates[], k: number): Candidates {
  const pairs: Array<[number, number]> = [];
  for (const c of parts) for (let i = 0; i < c.ids.length; i++) pairs.push([c.dists[i] as number, c.ids[i] as number]);
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const m = Math.min(k, pairs.length);
  const ids = new Int32Array(m);
  const dists = new Uint16Array(m);
  for (let i = 0; i < m; i++) {
    dists[i] = (pairs[i] as [number, number])[0];
    ids[i] = (pairs[i] as [number, number])[1];
  }
  return { ids, dists };
}

/** First k of a sorted candidate list. */
export function firstK(c: Candidates, k: number): Candidates {
  return { ids: c.ids.subarray(0, k), dists: c.dists.subarray(0, k) };
}

/** Dot product of the float query with each int8 vector; top `top` by (score desc, id asc). */
export function rescore(q: Float32Array, ids: Int32Array, vecs: Int8Array[], top: number): { ids: Int32Array; scores: Float64Array } {
  const scored: Array<[number, number]> = [];
  for (let j = 0; j < ids.length; j++) {
    const v = vecs[j] as Int8Array;
    let s = 0;
    for (let d = 0; d < DIMS; d++) s += (q[d] as number) * (v[d] as number);
    scored.push([s, ids[j] as number]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const m = Math.min(top, scored.length);
  const outIds = new Int32Array(m);
  const outScores = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    outScores[i] = (scored[i] as [number, number])[0];
    outIds[i] = (scored[i] as [number, number])[1];
  }
  return { ids: outIds, scores: outScores };
}

/** A Uint32Array view of a BLOB, copying only when it is not 4-byte aligned. */
export function u32View(u8: Uint8Array): Uint32Array {
  if (u8.byteOffset % 4 === 0) return new Uint32Array(u8.buffer, u8.byteOffset, u8.byteLength >>> 2);
  const c = new Uint8Array(u8.byteLength);
  c.set(u8);
  return new Uint32Array(c.buffer);
}

export function median(xs: number[]): number {
  if (xs.length === 0) return Number.NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

/** Nearest-rank percentile. */
export function percentile(xs: number[], p: number): number {
  if (xs.length === 0) return Number.NaN;
  const s = [...xs].sort((a, b) => a - b);
  const r = Math.max(1, Math.ceil((p / 100) * s.length));
  return s[r - 1] as number;
}
