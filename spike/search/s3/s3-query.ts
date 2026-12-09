// Spike 7141-67 S3: the semantic query path end to end, in one process, the
// way the app's utility process or the CLI would run it (research 7141-61
// section 7): load granite-embedding-97m-multilingual-r2 (onnxruntime-web,
// WebAssembly, one thread), embed a short synthetic query, take its binary
// code, scan the binary codes read from node:sqlite BLOBs (or held in
// memory), select the top k by Hamming distance, rescore the top k (one
// depth per query, rotated: 400, 100, 1,000 in blocks of three) with the
// int8 vectors read from the database, return the top 50.
//
// The first query of the process is the cold one; the rest are warm.
//
// Usage: node s3-query.ts --db <file> --models-dir <dir> [--model <id>]
//          [--mode read|resident] [--workers 0|4] [--queries 24]
//          [--ks 400,100,1000] [--top 50] [--label <s>]
// Prints one JSON object between =====S3-QUERY-BEGIN===== and -END markers.
// Throwaway spike code, never merged.
import { createHash } from "node:crypto";
import { cpus, loadavg } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Worker } from "node:worker_threads";
import {
  type Candidates,
  codeOfFloat,
  firstK,
  hammingScan,
  MAX_DIST,
  mergeTopK,
  rescore,
  selectTopK,
  u32View,
  WORDS,
} from "./s3-kernels.ts";

const bootstrapMs = performance.now();

interface Opts {
  db: string;
  modelsDir: string;
  model: string;
  mode: "read" | "resident";
  workers: number;
  queries: number;
  ks: number[];
  top: number;
  label: string;
}

function args(): Opts {
  const a = process.argv.slice(2);
  if (a.includes("--help")) {
    process.stdout.write(
      "Usage: node s3-query.ts --db <file> --models-dir <dir> [--model <id>] [--mode read|resident] [--workers 0|4] [--queries 24] [--ks 400,100,1000] [--top 50] [--label <s>]\n",
    );
    process.exit(0);
  }
  const o: Opts = { db: "", modelsDir: "", model: "granite-97m-multilingual-r2", mode: "read", workers: 0, queries: 24, ks: [400, 100, 1000], top: 50, label: "" };
  for (let i = 0; i < a.length; i += 2) {
    const v = a[i + 1] as string;
    if (a[i] === "--db") o.db = v;
    else if (a[i] === "--models-dir") o.modelsDir = v;
    else if (a[i] === "--model") o.model = v;
    else if (a[i] === "--mode") o.mode = v === "resident" ? "resident" : "read";
    else if (a[i] === "--workers") o.workers = Number(v);
    else if (a[i] === "--queries") o.queries = Number(v);
    else if (a[i] === "--ks") o.ks = v.split(",").map(Number);
    else if (a[i] === "--top") o.top = Number(v);
    else if (a[i] === "--label") o.label = v;
    else throw new Error(`bad argument ${a[i]}`);
  }
  if (o.db === "" || o.modelsDir === "") throw new Error("--db and --models-dir are required");
  return o;
}

const o = args();
const kMax = Math.max(...o.ks);

const i0 = performance.now();
const { loadModel } = await import("../embed.ts");
const { makeText } = await import("../synthetic.ts");
const importMs = performance.now() - i0;

const m0 = performance.now();
const model = await loadModel(o.model, join(o.modelsDir, o.model), { numThreads: 1 });
const modelLoadMs = performance.now() - m0;

const d0 = performance.now();
const db = new DatabaseSync(o.db, { readOnly: true });
const meta = Object.fromEntries(
  (db.prepare("SELECT key, value FROM meta").all() as Array<{ key: string; value: string }>).map((r) => [r.key, r.value]),
);
const nVec = Number(meta.count);
const blockSize = Number(meta.block);
const nBlocks = Math.ceil(nVec / blockSize);
const allBlocks = db.prepare("SELECT first_id, n, codes FROM code_block ORDER BY block");
const getVec = db.prepare("SELECT v FROM vec_i8 WHERE id = ?");
const openMs = performance.now() - d0;

// Setup: resident codes, or workers.
const s0 = performance.now();
let resident: Uint32Array | null = null;
let dist: Uint16Array | null = null;
const workers: Worker[] = [];
const workerInit: number[] = [];
if (o.workers === 0) {
  dist = new Uint16Array(nVec);
  if (o.mode === "resident") {
    resident = new Uint32Array(nVec * WORDS);
    for (const row of allBlocks.iterate()) {
      const r = row as { first_id: number; n: number; codes: Uint8Array };
      resident.set(u32View(r.codes), r.first_id * WORDS);
    }
  }
} else {
  const sab = o.mode === "resident" ? new SharedArrayBuffer(nVec * WORDS * 4) : undefined;
  const per = Math.ceil(nBlocks / o.workers);
  const ready: Promise<void>[] = [];
  for (let w = 0; w < o.workers; w++) {
    const b0 = w * per;
    const b1 = Math.min(nBlocks, b0 + per);
    if (b0 >= b1) break;
    const firstId = b0 * blockSize;
    const lastId = Math.min(nVec, b1 * blockSize);
    const worker = new Worker(new URL("./s3-worker.ts", import.meta.url), {
      workerData: { db: o.db, b0, b1, firstId, nVec: lastId - firstId, mode: o.mode, sab },
    });
    workers.push(worker);
    worker.on("error", (err) => {
      process.stderr.write(`worker ${w} failed: ${String(err)}\n`);
      process.exit(1);
    });
    ready.push(
      new Promise((res) => {
        worker.once("message", (msg: { initMs: number }) => {
          workerInit.push(msg.initMs);
          res();
        });
      }),
    );
  }
  await Promise.all(ready);
}
const setupMs = performance.now() - s0;

function askWorker(w: Worker, q: Uint32Array, k: number): Promise<Candidates & { readMs: number; scanMs: number; selectMs: number }> {
  return new Promise((res) => {
    w.once("message", res);
    w.postMessage({ q, k });
  });
}

// Query texts: 8, 16 and 32 tokens, in turn (generated outside the timings).
const g0 = performance.now();
const targets = [8, 16, 32];
const texts: string[] = [];
for (let i = 0; i < o.queries; i++) texts.push(makeText(71410300 + i, targets[i % 3] as number, (t) => model.countTokens(t)));
const genMs = performance.now() - g0;

interface PerK {
  k: number;
  fetchMs: number;
  scoreMs: number;
  totalMs: number;
  topHash: string;
}
interface QueryResult {
  i: number;
  tokens: number;
  embedMs: number;
  codeMs: number;
  readMs: number;
  scanMs: number;
  selectMs: number;
  scanStageMs: number;
  perK: PerK[];
}

const results: QueryResult[] = [];
for (let i = 0; i < texts.length; i++) {
  const text = texts[i] as string;
  const e0 = performance.now();
  const v = (await model.embed([text], 512))[0] as Float32Array;
  const e1 = performance.now();
  const q = codeOfFloat(v);
  const c1 = performance.now();
  let readMs = 0;
  let scanMs = 0;
  let selectMs = 0;
  let cand: Candidates;
  if (workers.length === 0) {
    const hist = new Uint32Array(MAX_DIST + 1);
    const d = dist as Uint16Array;
    if (resident !== null) {
      hammingScan(resident, 0, nVec, q, d, 0, hist);
      scanMs = performance.now() - c1;
    } else {
      let r0 = performance.now();
      for (const row of allBlocks.iterate()) {
        const r = row as { first_id: number; n: number; codes: Uint8Array };
        const t1 = performance.now();
        readMs += t1 - r0;
        hammingScan(u32View(r.codes), 0, r.n, q, d, r.first_id, hist);
        r0 = performance.now();
        scanMs += r0 - t1;
      }
      readMs += performance.now() - r0;
    }
    const x0 = performance.now();
    cand = selectTopK(d, nVec, hist, kMax, 0);
    selectMs = performance.now() - x0;
  } else {
    const parts = await Promise.all(workers.map((w) => askWorker(w, q, kMax)));
    const x0 = performance.now();
    cand = mergeTopK(parts, kMax);
    selectMs = performance.now() - x0;
    // The slowest worker's own times; the stage time below is wall time.
    readMs = Math.max(...parts.map((p) => p.readMs));
    scanMs = Math.max(...parts.map((p) => p.scanMs));
    selectMs += Math.max(...parts.map((p) => p.selectMs));
  }
  const scanEnd = performance.now();
  const scanStageMs = scanEnd - c1;
  // One rescoring depth per query, so no fetch re-reads rows an earlier
  // depth of the same query already read. Depths rotate in blocks of three
  // queries (each block holds all three query lengths); the first block
  // uses the first depth given, so the cold query runs at that depth.
  const perK: PerK[] = [];
  const kThis = o.ks[Math.floor(i / 3) % o.ks.length] as number;
  for (const k of [kThis]) {
    const ck = firstK(cand, k);
    const f0 = performance.now();
    const order = Array.from(ck.ids).sort((a, b) => a - b);
    const byId = new Map<number, Int8Array>();
    for (const id of order) {
      const row = getVec.get(id) as { v: Uint8Array };
      byId.set(id, new Int8Array(row.v.buffer, row.v.byteOffset, row.v.byteLength));
    }
    const vecs = Array.from(ck.ids, (id) => byId.get(id) as Int8Array);
    const f1 = performance.now();
    const top = rescore(v, ck.ids, vecs, o.top);
    const f2 = performance.now();
    const fetchMs = f1 - f0;
    const scoreMs = f2 - f1;
    perK.push({
      k,
      fetchMs,
      scoreMs,
      totalMs: e1 - e0 + (c1 - e1) + scanStageMs + fetchMs + scoreMs,
      topHash: createHash("sha256").update(Buffer.from(top.ids.buffer, top.ids.byteOffset, top.ids.byteLength)).digest("hex").slice(0, 16),
    });
  }
  results.push({ i, tokens: model.countTokens(text), embedMs: e1 - e0, codeMs: c1 - e1, readMs, scanMs, selectMs, scanStageMs, perK });
}

for (const w of workers) w.postMessage({ quit: true });
const mem = process.memoryUsage();
const out = {
  label: o.label,
  node: process.version,
  sqlite: process.versions.sqlite,
  platform: `${process.platform}-${process.arch}`,
  cpus: cpus().length,
  cpuModel: cpus()[0]?.model ?? null,
  loadavg: loadavg(),
  permission: (process as unknown as { permission?: unknown }).permission !== undefined,
  db: o.db,
  nVec,
  blockSize,
  model: o.model,
  method: model.method,
  mode: o.mode,
  workers: workers.length,
  ks: o.ks,
  top: o.top,
  bootstrapMs,
  importMs,
  modelLoadMs,
  openMs,
  setupMs,
  workerInitMs: workerInit,
  genMs,
  coldStartMs: bootstrapMs + importMs + modelLoadMs + openMs + setupMs,
  memory: { rss: mem.rss, heapUsed: mem.heapUsed, external: mem.external, arrayBuffers: mem.arrayBuffers, maxRSSkB: process.resourceUsage().maxRSS },
  queries: results,
};
db.close();
process.stdout.write(`=====S3-QUERY-BEGIN=====\n${JSON.stringify(out)}\n=====S3-QUERY-END=====\n`);
process.exit(0);
