// Spike 7141-67 S8: build the synthetic library.
//
// Usage: node s8-build.ts --db <path> [--records 200000] [--seed 8141]
//
// One node:sqlite database in WAL mode: record_fts (as RFC-0002) over the
// synthetic records, and one binary and one int8 vector per record. Base
// vectors are seeded random unit vectors, not model output: the scan and
// rescoring cost depends on the count and size of the codes, not on their
// values. Records the writer adds later carry real embeddings.
// Throwaway spike code, never merged.
import { existsSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { binaryCode, composeRecord, countWords, int8Code, MODEL_ID, makePool, nowMs, openLibrary, RARE_TOKEN, randomUnit, rng, SCHEMA, arg } from "./s8-lib.ts";

const dbPath = arg("--db");
const records = Number(arg("--records", "200000"));
const seed = Number(arg("--seed", "8141"));
if (existsSync(dbPath)) throw new Error(`${dbPath} exists; refusing to overwrite`);

const t0 = nowMs();
const db = openLibrary(dbPath, DatabaseSync);
db.exec(SCHEMA);
const pool = makePool(seed);
const tPool = nowMs();
const r = rng(seed + 1);
const rv = rng(seed + 2);
const insFts = db.prepare("INSERT INTO record_fts(rowid, text) VALUES (?, ?)");
const insRec = db.prepare("INSERT INTO record(id, words, embedded) VALUES (?, ?, 1)");
const insBin = db.prepare("INSERT INTO vec_bin(id, record_id, model_id, code) VALUES (?, ?, ?, ?)");
const insI8 = db.prepare("INSERT INTO vec_i8(id, scale, v) VALUES (?, ?, ?)");
// The rare token goes into 7 records spread over the id range.
const rareIds = new Set([11, 20011, 50011, 90011, 130011, 170011, records - 11]);
let words = 0;
let bytes = 0;
const BATCH = 5000;
for (let start = 1; start <= records; start += BATCH) {
  db.exec("BEGIN");
  for (let id = start; id < start + BATCH && id <= records; id++) {
    let text = composeRecord(pool, r, id);
    if (rareIds.has(id)) text += ` ${RARE_TOKEN}`;
    const w = countWords(text);
    words += w;
    bytes += Buffer.byteLength(text);
    insFts.run(id, text);
    insRec.run(id, w);
    const v = randomUnit(rv);
    insBin.run(id, id, MODEL_ID, binaryCode(v));
    const { scale, q } = int8Code(v);
    insI8.run(id, scale, new Uint8Array(q.buffer));
  }
  db.exec("COMMIT");
}
db.prepare("INSERT OR REPLACE INTO meta(k, v) VALUES (?, ?)").run("base_records", String(records));
db.prepare("INSERT OR REPLACE INTO meta(k, v) VALUES (?, ?)").run("seed", String(seed));
db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
const tEnd = nowMs();
db.close();
const out = {
  db: dbPath,
  sqlite: process.versions.sqlite,
  node: process.version,
  records,
  words,
  textBytes: bytes,
  vectors: records,
  rareRecords: [...rareIds].length,
  poolMs: Math.round(tPool - t0),
  buildMs: Math.round(tEnd - t0),
  dbBytes: statSync(dbPath).size,
};
process.stdout.write(`=====S8-BUILD-BEGIN=====\n${JSON.stringify(out)}\n=====S8-BUILD-END=====\n`);
