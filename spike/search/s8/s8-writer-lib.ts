// Spike 7141-67 S8: the embedding job's loop, shared by the separate writer
// process (s8-writer.ts) and the one-process mode of s8-query.ts.
//
// Each write batch: make `batch` new synthetic records, embed them in
// inference groups of `inferBatch` texts (sorted by length, so padding stays
// small), then in one transaction insert their record_fts rows, record rows
// and binary and int8 vectors; when `deleteFrac` > 0, the same transaction
// deletes round(batch * deleteFrac) older records: FTS5 contentless delete,
// both vector rows removed, one tombstone row per removed vector.
// Throwaway spike code, never merged.
import type { DatabaseSync } from "node:sqlite";
import type { Embedder } from "../embed.ts";
import { binaryCode, composeRecord, int8Code, l2normalize, MODEL_ID, nowMs, rng } from "./s8-lib.ts";

export interface WriterOptions {
  db: DatabaseSync;
  embedder: Embedder;
  batch: number;
  inferBatch: number;
  maxTokens: number;
  deleteFrac: number;
  seed: number;
  pool: string[];
  shouldStop: () => boolean;
  /** Serialises model use when queries share the embedder (one-process mode). */
  lock?: <T>(fn: () => Promise<T>) => Promise<T>;
  /** Yield to the event loop after each inference group (one-process mode). */
  yieldEach?: boolean;
  emit: (o: Record<string, unknown>) => void;
}

export interface WriterSummary {
  batches: number;
  vectors: number;
  deleted: number;
  embedMs: number;
  writeMs: number;
  wallMs: number;
  writeMsMax: number;
  inferMsMax: number;
  busy: number;
  errors: string[];
}

export async function runWriter(o: WriterOptions): Promise<WriterSummary> {
  const { db } = o;
  const r = rng(o.seed);
  const maxRow = db.prepare("SELECT max(id) AS m FROM record").get() as { m: number | null };
  let nextId = (maxRow.m ?? 0) + 1;
  const maxVec = db.prepare("SELECT max(id) AS m FROM vec_bin").get() as { m: number | null };
  let nextVec = (maxVec.m ?? 0) + 1;
  const minRow = db.prepare("SELECT min(id) AS m FROM record").get() as { m: number | null };
  let nextDelete = minRow.m ?? 1;
  const insFts = db.prepare("INSERT INTO record_fts(rowid, text) VALUES (?, ?)");
  const insRec = db.prepare("INSERT INTO record(id, words, embedded) VALUES (?, ?, 1)");
  const insBin = db.prepare("INSERT INTO vec_bin(id, record_id, model_id, code) VALUES (?, ?, ?, ?)");
  const insI8 = db.prepare("INSERT INTO vec_i8(id, scale, v) VALUES (?, ?, ?)");
  const delFts = db.prepare("DELETE FROM record_fts WHERE rowid = ?");
  const delRec = db.prepare("DELETE FROM record WHERE id = ?");
  const vecsOf = db.prepare("SELECT id FROM vec_bin WHERE record_id = ?");
  const delBin = db.prepare("DELETE FROM vec_bin WHERE id = ?");
  const delI8 = db.prepare("DELETE FROM vec_i8 WHERE id = ?");
  const insTomb = db.prepare("INSERT INTO vec_tombstone(vec_id) VALUES (?)");
  const recExists = db.prepare("SELECT 1 AS x FROM record WHERE id = ?");
  // A contentless-delete FTS5 DELETE leaves last_insert_rowid() at a rowid of
  // the index's %_data table, above 2^53; node:sqlite's run() then throws
  // "Value is too large to be represented as a JavaScript number" for that
  // statement and every later write on the connection (seen in the second
  // smoke run). BigInt results avoid it.
  for (const s of [insFts, insRec, insBin, insI8, delFts, delRec, delBin, delI8, insTomb]) s.setReadBigInts(true);
  const lock = o.lock ?? (<T>(fn: () => Promise<T>) => fn());

  const s: WriterSummary = { batches: 0, vectors: 0, deleted: 0, embedMs: 0, writeMs: 0, wallMs: 0, writeMsMax: 0, inferMsMax: 0, busy: 0, errors: [] };
  const t0 = nowMs();
  while (!o.shouldStop()) {
    const ids: number[] = [];
    const texts: string[] = [];
    for (let i = 0; i < o.batch; i++) {
      const id = nextId++;
      ids.push(id);
      texts.push(composeRecord(o.pool, r, id));
    }
    const lens = texts.map((t) => o.embedder.countTokens(t));
    const order = ids.map((_, i) => i).sort((a, b) => (lens[a] as number) - (lens[b] as number));
    const vecs: Float32Array[] = new Array(texts.length);
    const te = nowMs();
    let stopped = false;
    for (let g = 0; g < order.length; g += o.inferBatch) {
      if (o.shouldStop()) {
        stopped = true;
        break;
      }
      const idx = order.slice(g, g + o.inferBatch);
      const ti = nowMs();
      const out = await lock(() => o.embedder.embed(idx.map((i) => texts[i] as string), o.maxTokens));
      const dt = nowMs() - ti;
      s.inferMsMax = Math.max(s.inferMsMax, dt);
      idx.forEach((i, k) => {
        vecs[i] = l2normalize(out[k] as Float32Array);
      });
      // Yield a macrotask turn: onnxruntime-web's single-threaded run
      // resolves through microtasks only, so without this a one-process job
      // starves every timer and I/O callback (seen in the first smoke run).
      if (o.yieldEach) await new Promise<void>((res) => setImmediate(res));
    }
    s.embedMs += nowMs() - te;
    if (stopped) break;
    const tw = nowMs();
    try {
      db.exec("BEGIN IMMEDIATE");
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i] as number;
        const v = vecs[i] as Float32Array;
        insFts.run(id, texts[i] as string);
        insRec.run(id, texts[i]?.split(/\s+/).length ?? 0);
        insBin.run(nextVec, id, MODEL_ID, binaryCode(v));
        const { scale, q } = int8Code(v);
        insI8.run(nextVec, scale, new Uint8Array(q.buffer));
        nextVec++;
      }
      const nDel = Math.round(o.batch * o.deleteFrac);
      let done = 0;
      while (done < nDel && nextDelete < nextId) {
        const id = nextDelete++;
        if (recExists.get(id) === undefined) continue;
        delFts.run(id);
        delRec.run(id);
        for (const row of vecsOf.all(id) as Array<{ id: number }>) {
          delBin.run(row.id);
          delI8.run(row.id);
          insTomb.run(row.id);
        }
        done++;
      }
      db.exec("COMMIT");
      s.deleted += done;
      s.vectors += ids.length;
      s.batches++;
    } catch (e) {
      const err = e as { errcode?: number; message?: string };
      if (err.errcode === 5) s.busy++;
      s.errors.push(`${err.errcode ?? "?"} ${err.message ?? String(e)}`.slice(0, 200));
      try {
        db.exec("ROLLBACK");
      } catch {
        // no transaction open
      }
    }
    const wdt = nowMs() - tw;
    s.writeMs += wdt;
    s.writeMsMax = Math.max(s.writeMsMax, wdt);
    o.emit({ ev: "batch", n: s.batches, vectors: s.vectors, deleted: s.deleted, writeMs: Math.round(wdt * 10) / 10 });
  }
  s.wallMs = nowMs() - t0;
  return s;
}
