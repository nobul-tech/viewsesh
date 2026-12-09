// Spike 7141-67 S3: one scan worker. It owns the code blocks [b0, b1) of the
// store; in "read" mode it reads them from node:sqlite on each query, in
// "resident" mode it loads them once into its slice of a SharedArrayBuffer.
// Each query returns its range's top k by (distance, id). Throwaway spike
// code, never merged.
import { DatabaseSync } from "node:sqlite";
import { parentPort, workerData } from "node:worker_threads";
import { hammingScan, MAX_DIST, selectTopK, u32View, WORDS } from "./s3-kernels.ts";

interface Init {
  db: string;
  b0: number;
  b1: number;
  firstId: number;
  nVec: number;
  mode: "read" | "resident";
  sab?: SharedArrayBuffer;
}

const w = workerData as Init;
const port = parentPort;
if (port === null) throw new Error("s3-worker must run as a worker");

const t0 = performance.now();
const db = new DatabaseSync(w.db, { readOnly: true });
const blocksStmt = db.prepare("SELECT first_id, n, codes FROM code_block WHERE block >= ? AND block < ? ORDER BY block");
const dist = new Uint16Array(w.nVec);
let resident: Uint32Array | null = null;
if (w.mode === "resident") {
  if (w.sab === undefined) throw new Error("resident mode needs a SharedArrayBuffer");
  const all = new Uint32Array(w.sab);
  resident = all.subarray(w.firstId * WORDS, (w.firstId + w.nVec) * WORDS);
  for (const row of blocksStmt.iterate(w.b0, w.b1)) {
    const r = row as { first_id: number; n: number; codes: Uint8Array };
    all.set(u32View(r.codes), r.first_id * WORDS);
  }
}
port.postMessage({ ready: true, initMs: performance.now() - t0 });

port.on("message", (m: { q: Uint32Array; k: number } | { quit: true }) => {
  if ("quit" in m) {
    db.close();
    process.exit(0);
  }
  const hist = new Uint32Array(MAX_DIST + 1);
  let readMs = 0;
  let scanMs = 0;
  if (resident !== null) {
    const s0 = performance.now();
    hammingScan(resident, 0, w.nVec, m.q, dist, 0, hist);
    scanMs = performance.now() - s0;
  } else {
    const it = blocksStmt.iterate(w.b0, w.b1);
    let r0 = performance.now();
    for (const row of it) {
      const r = row as { first_id: number; n: number; codes: Uint8Array };
      const s0 = performance.now();
      readMs += s0 - r0;
      hammingScan(u32View(r.codes), 0, r.n, m.q, dist, r.first_id - w.firstId, hist);
      r0 = performance.now();
      scanMs += r0 - s0;
    }
    readMs += performance.now() - r0;
  }
  const s1 = performance.now();
  const c = selectTopK(dist, w.nVec, hist, m.k, w.firstId);
  const selectMs = performance.now() - s1;
  port.postMessage({ ids: c.ids, dists: c.dists, readMs, scanMs, selectMs });
});
