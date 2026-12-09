// Spike 7141-67, S5: do the vector differences S5 finds change top-50
// rankings? Embeds a synthetic set of --db texts (S6's length mix, as
// s5-bitid.ts) twice with one model: "alone" (each text in a batch of its
// own) and "batch8" (texts sorted by token count, then batches of 8, as a
// throughput-minded indexer would), and --queries short synthetic queries
// (4 to 24 tokens) alone. For every query it ranks both stores and reports
// how far the two top-50 lists agree:
//   exact    cosine over float32 vectors, ties broken by text index
//   pipeline binary Hamming scan for the top 400, rescored by the dot
//            product of the float32 query with the int8 codes times their
//            scale (max|u| / 127), top 50; ties broken by text index
// Writes a JSON summary to --out and each store's float32 vectors beside it
// (<out>.<variant>.f32, little-endian, texts in index order).
//
// Usage: node s5-rank.ts --models-dir <dir> --model <id> --threads <n>
//          --out <file> [--db 20000] [--queries 200]
// Synthetic text only. Throwaway spike code, never merged.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadModel } from "../embed.ts";
import { makeText, rng } from "../synthetic.ts";
import { binaryCode, int8Code, targets, unit } from "./s5-codes.ts";

const o = { modelsDir: "", model: "", threads: 4, out: "", db: 20000, queries: 200 };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const k = argv[i];
  const v = argv[++i];
  if (k === "--help") {
    process.stdout.write("Usage: node s5-rank.ts --models-dir <dir> --model <id> --threads <n> --out <file> [--db 20000] [--queries 200]\n");
    process.exit(0);
  }
  if (v === undefined) throw new Error(`missing value for ${k}`);
  if (k === "--models-dir") o.modelsDir = resolve(v);
  else if (k === "--model") o.model = v;
  else if (k === "--threads") o.threads = Number(v);
  else if (k === "--out") o.out = resolve(v);
  else if (k === "--db") o.db = Number(v);
  else if (k === "--queries") o.queries = Number(v);
  else throw new Error(`unknown argument ${k}`);
}
if (o.modelsDir === "" || o.model === "" || o.out === "") throw new Error("--models-dir, --model and --out are required");

const log = (s: string): void => {
  process.stderr.write(`${new Date().toISOString()} s5-rank ${s}\n`);
};

const m = await loadModel(o.model, join(o.modelsDir, o.model), { numThreads: o.threads });
const tg = targets(o.db);
const texts = tg.map((t, i) => makeText(500000 + i, t.tokens, (s) => m.countTokens(s)));
const tokens = texts.map((t) => m.countTokens(t));
const qr = rng(4242);
const queries = Array.from({ length: o.queries }, (_, i) => makeText(900000 + i, 4 + Math.floor(qr() * 21), (s) => m.countTokens(s)));
log(`texts ready: ${texts.length} db, ${queries.length} queries`);

async function embedAlone(xs: string[]): Promise<Float32Array[]> {
  const out: Float32Array[] = [];
  for (let i = 0; i < xs.length; i++) {
    out.push((await m.embed([xs[i] as string], 512))[0] as Float32Array);
    if (i % 2000 === 1999) log(`alone ${i + 1}`);
  }
  return out;
}

async function embedBatch8Sorted(xs: string[]): Promise<Float32Array[]> {
  const order = xs.map((_, i) => i).sort((a, b) => (tokens[a] as number) - (tokens[b] as number) || a - b);
  const out: Float32Array[] = new Array(xs.length);
  for (let s = 0; s < order.length; s += 8) {
    const idx = order.slice(s, s + 8);
    const vs = await m.embed(
      idx.map((i) => xs[i] as string),
      512,
    );
    idx.forEach((i, k) => {
      out[i] = vs[k] as Float32Array;
    });
    if (s % 2000 === 1992) log(`batch8 ${s + 8}`);
  }
  return out;
}

const t0 = performance.now();
const qv = (await embedAlone(queries)).map(unit);
const dbA = await embedAlone(texts);
const t1 = performance.now();
const dbB = await embedBatch8Sorted(texts);
const t2 = performance.now();
log(`embedded: alone ${Math.round((t1 - t0) / 1000)} s, batch8 ${Math.round((t2 - t1) / 1000)} s`);

interface Store {
  u: Float32Array[];
  bin: Uint8Array[];
  i8: Int8Array[];
  scale: number[];
}

function store(vs: Float32Array[]): Store {
  const u = vs.map(unit);
  return {
    u,
    bin: u.map(binaryCode),
    i8: u.map(int8Code),
    scale: u.map((x) => {
      let mx = 0;
      for (let i = 0; i < x.length; i++) mx = Math.max(mx, Math.abs(x[i] as number));
      return mx / 127;
    }),
  };
}

const POP = new Uint8Array(256).map((_, i) => {
  let c = 0;
  for (let x = i; x > 0; x >>= 1) c += x & 1;
  return c;
});

function topK(scores: Float64Array, k: number, higherBetter: boolean, among?: number[]): number[] {
  const ids = among ?? Array.from(scores.keys());
  return ids
    .slice()
    .sort((a, b) => (higherBetter ? (scores[b] as number) - (scores[a] as number) : (scores[a] as number) - (scores[b] as number)) || a - b)
    .slice(0, k);
}

function rankExact(s: Store, q: Float32Array): number[] {
  const sc = new Float64Array(s.u.length);
  s.u.forEach((v, i) => {
    let d = 0;
    for (let j = 0; j < v.length; j++) d += (v[j] as number) * (q[j] as number);
    sc[i] = d;
  });
  return topK(sc, 50, true);
}

function rankPipeline(s: Store, q: Float32Array): number[] {
  const qb = binaryCode(q);
  const ham = new Float64Array(s.bin.length);
  s.bin.forEach((b, i) => {
    let h = 0;
    for (let j = 0; j < b.length; j++) h += POP[(b[j] as number) ^ (qb[j] as number)] as number;
    ham[i] = h;
  });
  const cand = topK(ham, 400, false);
  const sc = new Float64Array(s.bin.length);
  for (const i of cand) {
    const c = s.i8[i] as Int8Array;
    let d = 0;
    for (let j = 0; j < c.length; j++) d += (c[j] as number) * (q[j] as number);
    sc[i] = d * (s.scale[i] as number);
  }
  return topK(sc, 50, true, cand);
}

function agree(a: number[], b: number[]): { overlap: number; sameOrder: boolean; top1: boolean; top10: number } {
  const sb = new Set(b);
  const s10 = new Set(b.slice(0, 10));
  return {
    overlap: a.filter((x) => sb.has(x)).length,
    sameOrder: a.length === b.length && a.every((x, i) => x === b[i]),
    top1: a[0] === b[0],
    top10: a.slice(0, 10).filter((x) => s10.has(x)).length,
  };
}

function summarize(rows: ReturnType<typeof agree>[]): Record<string, number> {
  const ov = rows.map((r) => r.overlap).sort((x, y) => x - y);
  const t10 = rows.map((r) => r.top10).sort((x, y) => x - y);
  return {
    queries: rows.length,
    identicalTop50: rows.filter((r) => r.sameOrder).length,
    sameTop1: rows.filter((r) => r.top1).length,
    overlap50Mean: Math.round((ov.reduce((x, y) => x + y, 0) / ov.length) * 100) / 100,
    overlap50Min: ov[0] as number,
    overlap50Median: ov[Math.floor(ov.length / 2)] as number,
    top10OverlapMean: Math.round((t10.reduce((x, y) => x + y, 0) / t10.length) * 100) / 100,
    top10OverlapMin: t10[0] as number,
  };
}

const A = store(dbA);
const B = store(dbB);
const exact = qv.map((q) => agree(rankExact(A, q), rankExact(B, q)));
const pipe = qv.map((q) => agree(rankPipeline(A, q), rankPipeline(B, q)));
// Each store's own pipeline against its own exact ranking, for scale.
const pipeVsExactA = qv.map((q) => agree(rankPipeline(A, q), rankExact(A, q)));

const cosAB = A.u
  .map((v, i) => {
    const w = B.u[i] as Float32Array;
    let d = 0;
    for (let j = 0; j < v.length; j++) d += (v[j] as number) * (w[j] as number);
    return d;
  })
  .sort((x, y) => x - y);
const sha = (v: Float32Array): string => createHash("sha256").update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)).digest("hex");
const f32Same = dbA.filter((v, i) => sha(v) === sha(dbB[i] as Float32Array)).length;
let binBitsDiffer = 0;
A.bin.forEach((b, i) => {
  const c = B.bin[i] as Uint8Array;
  for (let j = 0; j < b.length; j++) binBitsDiffer += POP[(b[j] as number) ^ (c[j] as number)] as number;
});

const q = (p: number): number => cosAB[Math.min(cosAB.length - 1, Math.floor(p * cosAB.length))] as number;
const summary = {
  model: o.model,
  method: m.method,
  threads: o.threads,
  db: texts.length,
  queries: queries.length,
  dbTextsetSha: createHash("sha256").update(JSON.stringify(texts)).digest("hex"),
  embedSeconds: { alone: Math.round((t1 - t0) / 1000), batch8Sorted: Math.round((t2 - t1) / 1000) },
  storeDiff: {
    f32Same,
    binBitsDiffer,
    binBitsTotal: A.bin.length * (A.u[0]?.length ?? 0),
    cosine: { min: q(0), p01: q(0.01), p10: q(0.1), median: q(0.5), max: cosAB[cosAB.length - 1] },
  },
  exactAloneVsBatch8: summarize(exact),
  pipelineAloneVsBatch8: summarize(pipe),
  pipelineVsExactAlone: summarize(pipeVsExactA),
};
writeFileSync(o.out, `${JSON.stringify(summary, null, 1)}\n`);
for (const [name, vs] of [
  ["alone", dbA],
  ["batch8", dbB],
] as const) {
  const buf = Buffer.alloc(vs.length * (vs[0]?.length ?? 0) * 4);
  let off = 0;
  for (const v of vs) for (const x of v) off = buf.writeFloatLE(x, off);
  writeFileSync(`${o.out}.${name}.f32`, buf);
}
process.stdout.write(`${JSON.stringify(summary)}\n`);
process.exit(0);
