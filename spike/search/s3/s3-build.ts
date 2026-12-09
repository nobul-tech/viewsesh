// Spike 7141-67 S3: build a synthetic vector store in node:sqlite, as research
// 7141-61 section 7 proposes it: binary codes packed many to a BLOB for the
// candidate scan, int8 vectors one per row for rescoring. Random vectors
// (seeded), no text. Throwaway spike code, never merged.
//
// Usage: node s3-build.ts --db <file> --count <n> [--block 4096] [--seed 7141]
// Prints one JSON line between =====S3-BUILD-BEGIN===== and -END markers.
import { existsSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { CODE_BYTES, codeOfInt8, DIMS, fillRandom, WORDS } from "./s3-kernels.ts";

function args(): { db: string; count: number; block: number; seed: number } {
  const a = process.argv.slice(2);
  if (a.includes("--help")) {
    process.stdout.write("Usage: node s3-build.ts --db <file> --count <n> [--block 4096] [--seed 7141]\n");
    process.exit(0);
  }
  let db = "";
  let count = 0;
  let block = 4096;
  let seed = 7141;
  for (let i = 0; i < a.length; i += 2) {
    const v = a[i + 1] as string;
    if (a[i] === "--db") db = v;
    else if (a[i] === "--count") count = Number(v);
    else if (a[i] === "--block") block = Number(v);
    else if (a[i] === "--seed") seed = Number(v);
    else throw new Error(`bad argument ${a[i]}`);
  }
  if (db === "" || !(count > 0)) throw new Error("--db and --count are required");
  if (existsSync(db)) throw new Error(`refusing to overwrite ${db}`);
  return { db, count, block, seed };
}

const o = args();
const t0 = performance.now();
const db = new DatabaseSync(o.db);
db.exec("PRAGMA page_size = 4096");
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA synchronous = NORMAL");
db.exec(`CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE code_block(block INTEGER PRIMARY KEY, first_id INTEGER NOT NULL, n INTEGER NOT NULL, codes BLOB NOT NULL);
CREATE TABLE vec_i8(id INTEGER PRIMARY KEY, v BLOB NOT NULL);`);
const insVec = db.prepare("INSERT INTO vec_i8(id, v) VALUES (?, ?)");
const insBlock = db.prepare("INSERT INTO code_block(block, first_id, n, codes) VALUES (?, ?, ?, ?)");
const insMeta = db.prepare("INSERT INTO meta(key, value) VALUES (?, ?)");

let genMs = 0;
let insMs = 0;
let state = o.seed;
const blocks = Math.ceil(o.count / o.block);
const raw = new Uint8Array(o.block * DIMS);
const i8 = new Int8Array(raw.buffer);
db.exec("BEGIN");
for (let b = 0; b < blocks; b++) {
  const first = b * o.block;
  const n = Math.min(o.block, o.count - first);
  const g0 = performance.now();
  state = fillRandom(state, raw.subarray(0, n * DIMS));
  for (let j = 0; j < n * DIMS; j++) if (i8[j] === -128) i8[j] = -127;
  const codes = new Uint32Array(n * WORDS);
  for (let j = 0; j < n; j++) codeOfInt8(i8, j * DIMS, codes, j * WORDS);
  const g1 = performance.now();
  for (let j = 0; j < n; j++) insVec.run(first + j, raw.subarray(j * DIMS, (j + 1) * DIMS));
  insBlock.run(b, first, n, new Uint8Array(codes.buffer, 0, n * CODE_BYTES));
  if (b % 16 === 15) {
    db.exec("COMMIT");
    db.exec("BEGIN");
  }
  insMs += performance.now() - g1;
  genMs += g1 - g0;
}
insMeta.run("count", String(o.count));
insMeta.run("block", String(o.block));
insMeta.run("dims", String(DIMS));
insMeta.run("seed", String(o.seed));
db.exec("COMMIT");
const c0 = performance.now();
db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
const ckMs = performance.now() - c0;
const tables = db.prepare("SELECT name, SUM(pgsize) AS bytes, COUNT(*) AS pages FROM dbstat GROUP BY name ORDER BY name").all();
db.close();
const totalMs = performance.now() - t0;
const out = {
  db: o.db,
  count: o.count,
  block: o.block,
  seed: o.seed,
  node: process.version,
  sqlite: process.versions.sqlite,
  fileBytes: statSync(o.db).size,
  tables,
  genMs: Math.round(genMs),
  insertMs: Math.round(insMs),
  checkpointMs: Math.round(ckMs),
  totalMs: Math.round(totalMs),
  maxRSSkB: process.resourceUsage().maxRSS,
};
process.stdout.write(`=====S3-BUILD-BEGIN=====\n${JSON.stringify(out)}\n=====S3-BUILD-END=====\n`);
