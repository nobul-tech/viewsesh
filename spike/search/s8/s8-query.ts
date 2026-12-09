// Spike 7141-67 S8: the query process (standing in for the app's utility
// process) that runs keyword and semantic queries in a loop and times each.
//
// Usage: node s8-query.ts --db <path> --models-dir <dir> [--rounds 2]
//          [--duration-s 0] [--gap-ms 100] [--query-threads 1]
//          [--inproc-threads <n> --inproc-batch <n> [--inproc-delete-frac 0]
//           [--inproc-infer-batch 8]] [--min-added 0] [--max-s 300]
// Runs at least --rounds rounds, until --duration-s seconds have passed and
// until --min-added new vectors have reached the cache, but stops at --max-s.
//
// Each round: four keyword queries for their first 50 results (a rare
// token, a common token ranked by bm25, the same token newest first, a
// prefix ranked by bm25), then two semantic queries (embed with
// granite-97m, refresh the in-memory binary-code cache from new vector rows
// and tombstones, Hamming scan for 400 candidates, int8 rescoring read from
// SQLite, top 50). A query's latency runs from the moment it was due (the
// end of the gap) to its last result, so time the event loop spent blocked
// before it could start is counted.
//
// With --inproc-*, the same process also runs the embedding job
// (s8-writer-lib.ts) on the one loaded model, model use serialised by a
// lock: the one-process layout of the S8 brief's step 4.
// Prints "=====S8-QUERY-BEGIN=====", one JSON object, "=====S8-QUERY-END=====".
// Throwaway spike code, never merged.
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { loadModel } from "../embed.ts";
import { arg, binaryCode, CODE_WORDS, DIMS, l2normalize, makePool, nowMs, openLibrary, popcount32, RARE_TOKEN } from "./s8-lib.ts";
import { runWriter, type WriterSummary } from "./s8-writer-lib.ts";

const dbPath = arg("--db");
const modelsDir = arg("--models-dir");
const rounds = Number(arg("--rounds", "2"));
const durationS = Number(arg("--duration-s", "0"));
const inprocInfer = Number(arg("--inproc-infer-batch", "8"));
// Keep querying until the cache has taken in this many new vectors (at least
// one commit of the embedding job), within --max-s seconds.
const minAdded = Number(arg("--min-added", "0"));
const maxS = Number(arg("--max-s", "300"));
let totalAdded = 0;
const gapMs = Number(arg("--gap-ms", "100"));
const queryThreads = Number(arg("--query-threads", "1"));
const inprocThreads = Number(arg("--inproc-threads", "0"));
const inprocBatch = Number(arg("--inproc-batch", "32"));
const inprocDel = Number(arg("--inproc-delete-frac", "0"));
const CANDIDATES = 400;
const TOP = 50;

const rssMB = (): number => Math.round(process.memoryUsage().rss / 1048576);
const rss0 = rssMB();
const tl = nowMs();
// One-process mode loads one model with the writer's thread count.
const embedder = await loadModel("granite-97m-multilingual-r2", join(modelsDir, "granite-97m-multilingual-r2"), { numThreads: inprocThreads > 0 ? inprocThreads : queryThreads });
const modelLoadMs = nowMs() - tl;
const rssModel = rssMB();
const db = openLibrary(dbPath, DatabaseSync);

// Model lock (FIFO promise chain).
let chain: Promise<unknown> = Promise.resolve();
function lock<T>(fn: () => Promise<T>): Promise<T> {
  const p = chain.then(fn, fn);
  chain = p.catch(() => undefined);
  return p;
}

// In-memory binary-code cache, grown and pruned incrementally.
let cap = 1 << 18;
let n = 0;
let codes = new Uint32Array(cap * CODE_WORDS);
let vecIds = new Float64Array(cap);
let recIds = new Float64Array(cap);
let alive = new Uint8Array(cap);
let maxVec = 0;
let maxTomb = 0;
const selNew = db.prepare("SELECT id, record_id, code FROM vec_bin WHERE id > ? ORDER BY id");
const selTomb = db.prepare("SELECT seq, vec_id FROM vec_tombstone WHERE seq > ? ORDER BY seq");
const selI8 = db.prepare("SELECT scale, v FROM vec_i8 WHERE id = ?");

function grow(): void {
  cap *= 2;
  const c2 = new Uint32Array(cap * CODE_WORDS);
  c2.set(codes);
  codes = c2;
  const v2 = new Float64Array(cap);
  v2.set(vecIds);
  vecIds = v2;
  const r2 = new Float64Array(cap);
  r2.set(recIds);
  recIds = r2;
  const a2 = new Uint8Array(cap);
  a2.set(alive);
  alive = a2;
}

function indexOfVec(id: number): number {
  let lo = 0;
  let hi = n - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const x = vecIds[mid] as number;
    if (x === id) return mid;
    if (x < id) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function refresh(): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const row of selNew.iterate(maxVec) as Iterable<{ id: number; record_id: number; code: Uint8Array }>) {
    if (n === cap) grow();
    const c = row.code;
    const view = new DataView(c.buffer, c.byteOffset, c.byteLength);
    for (let w = 0; w < CODE_WORDS; w++) codes[n * CODE_WORDS + w] = view.getUint32(w * 4, true);
    vecIds[n] = row.id;
    recIds[n] = row.record_id;
    alive[n] = 1;
    n++;
    maxVec = row.id;
    added++;
  }
  for (const row of selTomb.iterate(maxTomb) as Iterable<{ seq: number; vec_id: number }>) {
    const i = indexOfVec(row.vec_id);
    if (i >= 0 && alive[i] === 1) {
      alive[i] = 0;
      removed++;
    }
    maxTomb = row.seq;
  }
  return { added, removed };
}

const tc = nowMs();
db.exec("BEGIN");
refresh();
db.exec("COMMIT");
const cacheLoadMs = nowMs() - tc;
const cacheVectors = n;
const rssCache = rssMB();

// Keyword queries, as fixtures/perf/queries.json would hold them (REQ-UI-032).
const KEYWORD: Array<{ kind: string; sql: string; q: string }> = [
  { kind: "kw-rare", sql: "SELECT rowid FROM record_fts WHERE record_fts MATCH ? ORDER BY rank LIMIT 50", q: `"${RARE_TOKEN}"` },
  { kind: "kw-common-rank", sql: "SELECT rowid FROM record_fts WHERE record_fts MATCH ? ORDER BY rank LIMIT 50", q: '"the"' },
  { kind: "kw-common-newest", sql: "SELECT rowid FROM record_fts WHERE record_fts MATCH ? ORDER BY rowid DESC LIMIT 50", q: '"the"' },
  { kind: "kw-prefix", sql: "SELECT rowid FROM record_fts WHERE record_fts MATCH ? ORDER BY rank LIMIT 50", q: '"pars"*' },
];
const kwStmts = KEYWORD.map((k) => ({ ...k, stmt: db.prepare(k.sql) }));
const SEMANTIC = ["the parser fails when the session file is missing", "database is locked while a worker writes a batch", "how do I rebuild a stale index after a migration", "render the export without a duplicate record"];

interface Sample {
  kind: string;
  ms: number;
  startDelayMs: number;
  hits: number;
  embedMs?: number;
  refreshMs?: number;
  scanMs?: number;
  rescoreMs?: number;
  added?: number;
  removed?: number;
  err?: string;
}

function errOf(e: unknown): string {
  const x = e as { errcode?: number; code?: string; message?: string };
  return `${x.errcode ?? x.code ?? "?"} ${x.message ?? String(e)}`.slice(0, 200);
}

async function semantic(text: string): Promise<Omit<Sample, "kind" | "ms" | "startDelayMs">> {
  const te = nowMs();
  const [qv] = await lock(() => embedder.embed([text], 64));
  const q = l2normalize(qv as Float32Array);
  const embedMs = nowMs() - te;
  const tr = nowMs();
  db.exec("BEGIN");
  try {
    const { added, removed } = refresh();
    totalAdded += added;
    const refreshMs = nowMs() - tr;
    // Hamming scan over live codes; keep the CANDIDATES nearest.
    const ts = nowMs();
    const qc = binaryCode(q);
    const qview = new DataView(qc.buffer);
    const qw = new Uint32Array(CODE_WORDS);
    for (let w = 0; w < CODE_WORDS; w++) qw[w] = qview.getUint32(w * 4, true);
    const dist = new Uint16Array(n);
    const hist = new Uint32Array(DIMS + 1);
    for (let i = 0; i < n; i++) {
      if (alive[i] === 0) {
        dist[i] = DIMS;
        continue;
      }
      let d = 0;
      const base = i * CODE_WORDS;
      for (let w = 0; w < CODE_WORDS; w++) d += popcount32(((codes[base + w] as number) ^ (qw[w] as number)) >>> 0);
      dist[i] = d;
      hist[d] = (hist[d] as number) + 1;
    }
    let cut = 0;
    let acc = 0;
    while (cut <= DIMS && acc + (hist[cut] as number) < CANDIDATES) {
      acc += hist[cut] as number;
      cut++;
    }
    const cand: number[] = [];
    for (let i = 0; i < n && cand.length < CANDIDATES; i++) if (alive[i] === 1 && (dist[i] as number) <= cut) cand.push(i);
    const scanMs = nowMs() - ts;
    // Rescore with int8 vectors read from SQLite.
    const tq = nowMs();
    const scored: Array<{ rec: number; s: number }> = [];
    for (const i of cand) {
      const row = selI8.get(vecIds[i] as number) as { scale: number; v: Uint8Array } | undefined;
      if (row === undefined) continue; // deleted after this snapshot's tombstones were read: cannot happen inside one read transaction
      const v8 = new Int8Array(row.v.buffer, row.v.byteOffset, row.v.byteLength);
      let s = 0;
      for (let d = 0; d < DIMS; d++) s += (q[d] as number) * (v8[d] as number);
      scored.push({ rec: recIds[i] as number, s: s * row.scale });
    }
    scored.sort((a, b) => b.s - a.s || a.rec - b.rec);
    const rescoreMs = nowMs() - tq;
    return { hits: Math.min(TOP, scored.length), embedMs, refreshMs, scanMs, rescoreMs, added, removed };
  } finally {
    db.exec("COMMIT");
  }
}

const sleep = (ms: number): Promise<void> => new Promise((res) => setTimeout(res, ms));
const samples: Sample[] = [];

async function timed(kind: string, fn: () => Promise<Omit<Sample, "kind" | "ms" | "startDelayMs">>): Promise<void> {
  const due = nowMs() + gapMs;
  await sleep(gapMs);
  const start = nowMs();
  try {
    const r = await fn();
    samples.push({ kind, ms: nowMs() - due, startDelayMs: start - due, ...r });
  } catch (e) {
    samples.push({ kind, ms: nowMs() - due, startDelayMs: start - due, hits: 0, err: errOf(e) });
  }
}

// One-process mode: start the embedding job on this process's model.
let stopInproc = false;
let writerPromise: Promise<WriterSummary> | null = null;
const writerEvents: Array<Record<string, unknown>> = [];
if (inprocThreads > 0) {
  writerPromise = runWriter({
    db: openLibrary(dbPath, DatabaseSync),
    embedder,
    batch: inprocBatch,
    inferBatch: inprocInfer,
    maxTokens: 512,
    deleteFrac: inprocDel,
    seed: 7,
    pool: makePool(507),
    shouldStop: () => stopInproc,
    lock,
    yieldEach: process.env.S8_NO_YIELD !== "1",
    emit: (o) => {
      writerEvents.push(o);
    },
  });
  await sleep(2000); // let the job get going
}

const tLoop = nowMs();
const more = (round: number): boolean => {
  const el = nowMs() - tLoop;
  if (el >= maxS * 1000) return false;
  return round < rounds || el < durationS * 1000 || totalAdded < minAdded;
};
for (let round = 0; more(round); round++) {
  for (const k of kwStmts) {
    await timed(k.kind, async () => ({ hits: (k.stmt.all(k.q) as unknown[]).length }));
  }
  for (let j = 0; j < 2; j++) {
    const text = SEMANTIC[(round * 2 + j) % SEMANTIC.length] as string;
    await timed("semantic", () => semantic(text));
  }
}
const loopMs = nowMs() - tLoop;
let writer: WriterSummary | null = null;
if (writerPromise !== null) {
  stopInproc = true;
  writer = await writerPromise;
}
const out = {
  pid: process.pid,
  node: process.version,
  sqlite: process.versions.sqlite,
  mode: inprocThreads > 0 ? "one-process" : "query-only",
  queryThreads: inprocThreads > 0 ? inprocThreads : queryThreads,
  modelLoadMs: Math.round(modelLoadMs),
  cacheLoadMs: Math.round(cacheLoadMs),
  cacheVectors,
  vectorsAtEnd: n,
  addedDuringLoop: totalAdded,
  rssMB: { start: rss0, afterModel: rssModel, afterCache: rssCache, end: rssMB() },
  loopMs: Math.round(loopMs),
  samples: samples.map((s) => ({ ...s, ms: Math.round(s.ms * 10) / 10, startDelayMs: Math.round(s.startDelayMs * 10) / 10 })),
  writer,
  writerBatches: writerEvents.length,
};
process.stdout.write(`=====S8-QUERY-BEGIN=====\n${JSON.stringify(out)}\n=====S8-QUERY-END=====\n`);
db.close();
process.exit(0);
