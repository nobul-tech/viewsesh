// Spike 7141-67 S8: shared pieces for the background-indexing spike.
//
// - Synthetic record text built from S1's generator (synthetic.ts): a pool
//   of short texts, composed into records of varied length, each with one
//   unique hex token (so the vocabulary grows like tool output does) and,
//   for a fixed few records, a rare marker token.
// - Vector codes as research 7141-61 section 7 proposes: binary (sign bit
//   per dimension, 384 bits = 48 bytes) for the candidate scan, int8 with a
//   per-vector scale for rescoring.
// - The library schema: an FTS5 table as RFC-0002's record_fts, a minimal
//   record table, and the two vector tables keyed by a vector id, with a
//   tombstone log so readers can drop deleted vectors incrementally.
//
// Throwaway spike code, never merged. Synthetic text only.
import type { DatabaseSync } from "node:sqlite";
import { countWords, makeTexts, rng } from "../synthetic.ts";

export const DIMS = 384;
export const CODE_BYTES = DIMS / 8; // 48
export const CODE_WORDS = CODE_BYTES / 4; // 12
export const RARE_TOKEN = "quokkazeta";
export const MODEL_ID = 1; // granite-97m-multilingual-r2 in this spike

export const SCHEMA = `
CREATE VIRTUAL TABLE IF NOT EXISTS record_fts USING fts5(text, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0');
CREATE TABLE IF NOT EXISTS record(id INTEGER PRIMARY KEY, words INTEGER NOT NULL, embedded INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS vec_bin(id INTEGER PRIMARY KEY, record_id INTEGER NOT NULL, model_id INTEGER NOT NULL, code BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS vec_bin_record ON vec_bin(record_id);
CREATE TABLE IF NOT EXISTS vec_i8(id INTEGER PRIMARY KEY, scale REAL NOT NULL, v BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS vec_tombstone(seq INTEGER PRIMARY KEY, vec_id INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL);
`;

/** Pool of short synthetic texts (S1's generator, word-counted). */
export function makePool(seed: number, count = 1500): string[] {
  return makeTexts({ seed, count, targetTokens: 40, countTokens: countWords });
}

/** Word-count classes: mostly short, a long tail, like S6's token lengths. */
const LENGTHS: Array<[number, number]> = [
  [0.55, 30],
  [0.25, 120],
  [0.15, 400],
  [0.05, 1200],
];

function pickLength(r: () => number): number {
  let x = r();
  for (const [p, words] of LENGTHS) {
    if (x < p) return words;
    x -= p;
  }
  return 30;
}

/** One record's text: pool pieces up to a target word count, plus a unique hex token. */
export function composeRecord(pool: string[], r: () => number, id: number, targetWords?: number): string {
  const want = targetWords ?? pickLength(r);
  const parts: string[] = [];
  let words = 0;
  while (words < want) {
    const p = pool[Math.floor(r() * pool.length)] as string;
    parts.push(p);
    words += countWords(p);
  }
  parts.push(`h${(id * 2654435761 >>> 0).toString(16)}x${Math.floor(r() * 0xffffff).toString(16)}`);
  return parts.join("\n");
}

/** A random unit vector (Box-Muller), seeded: stands in for an embedding in the base library. */
export function randomUnit(r: () => number): Float32Array {
  const v = new Float32Array(DIMS);
  let s = 0;
  for (let i = 0; i < DIMS; i += 2) {
    const u1 = Math.max(r(), 1e-12);
    const u2 = r();
    const m = Math.sqrt(-2 * Math.log(u1));
    const a = m * Math.cos(2 * Math.PI * u2);
    const b = m * Math.sin(2 * Math.PI * u2);
    v[i] = a;
    v[i + 1] = b;
    s += a * a + b * b;
  }
  const n = Math.sqrt(s);
  for (let i = 0; i < DIMS; i++) v[i] = (v[i] as number) / n;
  return v;
}

export function l2normalize(v: Float32Array): Float32Array {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += (v[i] as number) * (v[i] as number);
  const n = Math.sqrt(s);
  if (n > 0) for (let i = 0; i < v.length; i++) v[i] = (v[i] as number) / n;
  return v;
}

/** Sign bit per dimension, packed little-endian into 48 bytes. */
export function binaryCode(v: Float32Array): Uint8Array {
  const out = new Uint8Array(CODE_BYTES);
  for (let i = 0; i < DIMS; i++) if ((v[i] as number) > 0) out[i >> 3] = (out[i >> 3] as number) | (1 << (i & 7));
  return out;
}

/** int8 with one scale per vector (max |x| maps to 127). */
export function int8Code(v: Float32Array): { scale: number; q: Int8Array } {
  let m = 0;
  for (let i = 0; i < DIMS; i++) m = Math.max(m, Math.abs(v[i] as number));
  const scale = m > 0 ? m / 127 : 1;
  const q = new Int8Array(DIMS);
  for (let i = 0; i < DIMS; i++) q[i] = Math.round((v[i] as number) / scale);
  return { scale, q };
}

export function popcount32(x: number): number {
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  x = (x + (x >>> 4)) & 0x0f0f0f0f;
  return Math.imul(x, 0x01010101) >>> 24;
}

export function openLibrary(path: string, DB: typeof DatabaseSync): DatabaseSync {
  // RFC-0002 "One writer": every connection sets a busy timeout of 5 s.
  const db = new DB(path, { timeout: 5000 });
  db.exec("PRAGMA journal_mode=WAL");
  return db;
}

export { countWords, rng };

/** Percentile by nearest rank on a sorted copy. */
export function pct(xs: number[], p: number): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const k = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[k] as number;
}

export function nowMs(): number {
  return Number(process.hrtime.bigint()) / 1e6;
}

export function arg(name: string, fallback?: string): string {
  const a = process.argv;
  const i = a.indexOf(name);
  if (i >= 0 && a[i + 1] !== undefined) return a[i + 1] as string;
  if (fallback !== undefined) return fallback;
  throw new Error(`missing ${name}`);
}
