// Spike 7141-67, S5: the text-length mix and the code derivations of
// s5-bitid.ts, copied unchanged so that s5-rank.ts can import them without
// running s5-bitid.ts (which runs on import). Throwaway spike code.
import { rng } from "../synthetic.ts";

const BUCKETS = [
  { name: "le64", share: 0.66, lo: 4, hi: 64 },
  { name: "65-128", share: 0.062, lo: 65, hi: 128 },
  { name: "129-256", share: 0.067, lo: 129, hi: 256 },
  { name: "257-512", share: 0.078, lo: 257, hi: 512 },
  { name: "window256", share: 0.133, lo: 256, hi: 256 },
];

/** Target token counts in S6's mix, shuffled with a fixed seed. */
export function targets(count: number): { bucket: string; tokens: number }[] {
  const r = rng(5141);
  const out: { bucket: string; tokens: number }[] = [];
  let left = count;
  BUCKETS.forEach((b, k) => {
    const n = k === BUCKETS.length - 1 ? left : Math.round(b.share * count);
    left -= n;
    for (let i = 0; i < n; i++) out.push({ bucket: b.name, tokens: b.lo + Math.floor(r() * (b.hi - b.lo + 1)) });
  });
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j] as { bucket: string; tokens: number }, out[i] as { bucket: string; tokens: number }];
  }
  return out;
}

/** L2-normalised copy, computed in float64, stored as float32. */
export function unit(v: Float32Array): Float32Array {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += (v[i] as number) * (v[i] as number);
  const n = Math.sqrt(s);
  const u = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) u[i] = n > 0 ? (v[i] as number) / n : 0;
  return u;
}

export function binaryCode(u: Float32Array): Uint8Array {
  const out = new Uint8Array(Math.ceil(u.length / 8));
  for (let i = 0; i < u.length; i++) if ((u[i] as number) > 0) out[i >> 3] = (out[i >> 3] as number) | (0x80 >> (i & 7));
  return out;
}

export function int8Code(u: Float32Array): Int8Array {
  let m = 0;
  for (let i = 0; i < u.length; i++) m = Math.max(m, Math.abs(u[i] as number));
  const out = new Int8Array(u.length);
  if (m === 0) return out;
  for (let i = 0; i < u.length; i++) out[i] = Math.max(-127, Math.min(127, Math.round(((u[i] as number) * 127) / m)));
  return out;
}
