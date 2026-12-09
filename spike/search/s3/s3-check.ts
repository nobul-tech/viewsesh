// Spike 7141-67 S3: correctness checks of the kernels against naive oracles,
// on a store built by s3-build.ts. Checks: every stored code equals the code
// of its stored int8 vector; for 20 random queries, selectTopK and the
// four-way mergeTopK equal a full sort by (distance, id) for k = 1, 50, 100,
// 400, 1000; rescore equals a full sort of the dot products.
//
// Usage: node s3-check.ts --db <file>
// Prints S3-CHECK ok|FAIL lines and exits 1 on any failure. Throwaway spike
// code, never merged.
import { DatabaseSync } from "node:sqlite";
import { codeOfFloat, codeOfInt8, DIMS, fillRandom, hammingScan, MAX_DIST, mergeTopK, rescore, selectTopK, u32View, WORDS } from "./s3-kernels.ts";

const a = process.argv.slice(2);
if (a[0] !== "--db" || a[1] === undefined) {
  process.stdout.write("Usage: node s3-check.ts --db <file>\n");
  process.exit(a.includes("--help") ? 0 : 2);
}
const db = new DatabaseSync(a[1], { readOnly: true });
const n = Number((db.prepare("SELECT value FROM meta WHERE key = 'count'").get() as { value: string }).value);
const blockSize = Number((db.prepare("SELECT value FROM meta WHERE key = 'block'").get() as { value: string }).value);
const codes = new Uint32Array(n * WORDS);
for (const row of db.prepare("SELECT first_id, codes FROM code_block ORDER BY block").iterate()) {
  const r = row as { first_id: number; codes: Uint8Array };
  codes.set(u32View(r.codes), r.first_id * WORDS);
}
const vecs: Int8Array[] = [];
for (const row of db.prepare("SELECT id, v FROM vec_i8 ORDER BY id").iterate()) {
  const r = row as { id: number; v: Uint8Array };
  vecs.push(new Int8Array(r.v.buffer, r.v.byteOffset, r.v.byteLength));
}
let fails = 0;
function check(name: string, ok: boolean): void {
  if (!ok) fails++;
  process.stdout.write(`S3-CHECK ${ok ? "ok" : "FAIL"} ${name}\n`);
}

const tmp = new Uint32Array(WORDS);
let codeMismatch = 0;
for (let i = 0; i < n; i++) {
  codeOfInt8(vecs[i] as Int8Array, 0, tmp, 0);
  for (let w = 0; w < WORDS; w++) if (tmp[w] !== codes[i * WORDS + w]) codeMismatch++;
}
check(`stored codes equal codes of stored int8 vectors (${n} vectors)`, codeMismatch === 0 && vecs.length === n);

function naiveDist(q: Uint32Array, i: number): number {
  let d = 0;
  for (let w = 0; w < WORDS; w++) {
    let x = ((codes[i * WORDS + w] as number) ^ (q[w] as number)) >>> 0;
    while (x !== 0) {
      d += x & 1;
      x >>>= 1;
    }
  }
  return d;
}

const raw = new Uint8Array(DIMS * 4);
let state = 99;
for (let t = 0; t < 20; t++) {
  state = fillRandom(state, raw);
  const qf = new Float32Array(DIMS);
  for (let d = 0; d < DIMS; d++) qf[d] = ((raw[d * 4] as number) - 127.5) / 128;
  const q = codeOfFloat(qf);
  const dist = new Uint16Array(n);
  const hist = new Uint32Array(MAX_DIST + 1);
  hammingScan(codes, 0, n, q, dist, 0, hist);
  let distOk = true;
  const all: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const nd = naiveDist(q, i);
    if (nd !== dist[i]) distOk = false;
    all.push([nd, i]);
  }
  all.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  // Four ranges of whole code blocks, as s3-query.ts splits them.
  const per = Math.ceil(Math.ceil(n / blockSize) / 4) * blockSize;
  const parts = [0, 1, 2, 3]
    .filter((p) => p * per < n)
    .map((p) => {
    const lo = p * per;
    const hi = Math.min(n, lo + per);
    const dd = new Uint16Array(hi - lo);
    const hh = new Uint32Array(MAX_DIST + 1);
    hammingScan(codes, lo * WORDS, hi - lo, q, dd, 0, hh);
    return { dd, hh, lo, hi };
  });
  let selOk = true;
  let mergeOk = true;
  for (const k of [1, 50, 100, 400, 1000]) {
    const want = all.slice(0, k).map((x) => x[1]);
    const got = Array.from(selectTopK(dist, n, hist, k, 0).ids);
    if (JSON.stringify(got) !== JSON.stringify(want)) selOk = false;
    const merged = mergeTopK(
      parts.map((p) => selectTopK(p.dd, p.hi - p.lo, p.hh, k, p.lo)),
      k,
    );
    if (JSON.stringify(Array.from(merged.ids)) !== JSON.stringify(want)) mergeOk = false;
  }
  const cand = all.slice(0, 1000).map((x) => x[1]);
  const scored = cand.map((id) => {
    let s = 0;
    const v = vecs[id] as Int8Array;
    for (let d = 0; d < DIMS; d++) s += (qf[d] as number) * (v[d] as number);
    return [s, id] as [number, number];
  });
  scored.sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  const r = rescore(qf, Int32Array.from(cand), cand.map((id) => vecs[id] as Int8Array), 50);
  const rescoreOk = JSON.stringify(Array.from(r.ids)) === JSON.stringify(scored.slice(0, 50).map((x) => x[1]));
  check(`query ${t}: distances, selectTopK, mergeTopK (4 ranges), rescore`, distOk && selOk && mergeOk && rescoreOk);
}
db.close();
process.stdout.write(`S3-CHECK ${fails === 0 ? "PASS" : "FAILED"} (${fails} failures)\n`);
process.exit(fails === 0 ? 0 : 1);
