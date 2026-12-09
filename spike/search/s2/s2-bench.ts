// Spike 7141-67, S2 bench: embedding throughput of one pinned model at one
// thread count, over sequence lengths and batch sizes, on synthetic text.
// Prints one line per cell ("S2-CELL <json>") and one per process
// ("S2-PROC <json>"); the runner collects them. Throwaway, never merged.
//
// Usage: node [--permission --allow-fs-read=...] s2-bench.ts
//          --models-dir <dir> --model <id> [--threads <n>] [--seqs 64,128,256,512,mix]
//          [--batches 1,8,32] [--budget-ms <n>] [--min-batches <n>] [--mix-n <n>] [--label <s>]
//
// Sequence length: for the ONNX models, the model input length in tokens,
// special tokens included (the tokenizer's encode() count); for blink-8M,
// tokens without special tokens (it adds none). Each fixed-length cell
// embeds a pool of 32 synthetic texts of exactly that length (the largest
// text not above it, synthetic.ts), cycling through the pool, batch after
// batch, until at least --budget-ms have passed and at least --min-batches
// batches ran.
//
// "mix" is S6's real length mix (research note 7141-67-s6-corpus-counts.md,
// section 4, granite-97m tokenizer, all 892 texts): chunked as S6 proposes
// (a text of at most 512 content tokens is one input, a longer one is cut
// into 256-token windows), its 2,050 vectors have these content lengths,
// reconstructed from the note's published aggregates only:
//   446 of 3..44 tokens (p50 = 44), 143 of 45..64 (589 texts <= 64),
//   55 of 65..128, 60 of 129..256, 69 of 257..512 (773 texts <= 512),
//   119 last partial windows of 1..256 (one per text over 512), and
//   1,158 full windows of 256 (2,050 - 773 - 119).
// Lengths are spread linearly within each range; the content-token total
// this gives (about 373,000) is within 0.3% of S6's measured 372,504.
// --mix-n vectors are taken at evenly spaced quantiles of that mix, sorted
// by length (so a batch pads little, as a length-sorting indexer would),
// and every batch size embeds all of them once.
import { cpus, loadavg, platform, arch, release, totalmem } from "node:os";
import { join, resolve } from "node:path";
import { type Embedder, loadModel, loadOrt } from "../embed.ts";
import { makeText } from "../synthetic.ts";

interface Args {
  modelsDir: string;
  model: string;
  threads: number;
  seqs: string[];
  batches: number[];
  budgetMs: number;
  minBatches: number;
  mixN: number;
  label: string;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { modelsDir: "", model: "", threads: 1, seqs: ["64", "128", "256", "512", "mix"], batches: [1, 8, 32], budgetMs: 5000, minBatches: 2, mixN: 128, label: "" };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === "--help") {
      process.stdout.write("Usage: s2-bench.ts --models-dir <dir> --model <id> [--threads <n>] [--seqs 64,128,256,512,mix] [--batches 1,8,32] [--budget-ms <n>] [--min-batches <n>] [--mix-n <n>] [--label <s>]\n");
      process.exit(0);
    }
    if (v === undefined) throw new Error(`missing value for ${k}`);
    if (k === "--models-dir") a.modelsDir = resolve(v);
    else if (k === "--model") a.model = v;
    else if (k === "--threads") a.threads = Number(v);
    else if (k === "--seqs") a.seqs = v.split(",");
    else if (k === "--batches") a.batches = v.split(",").map(Number);
    else if (k === "--budget-ms") a.budgetMs = Number(v);
    else if (k === "--min-batches") a.minBatches = Number(v);
    else if (k === "--mix-n") a.mixN = Number(v);
    else if (k === "--label") a.label = v;
    else throw new Error(`unknown argument ${k}`);
    i++;
  }
  if (a.modelsDir === "" || a.model === "") throw new Error("--models-dir and --model are required");
  return a;
}

/** S6's vector length mix (content tokens), as documented above. */
const MIX: Array<[count: number, lo: number, hi: number]> = [
  [446, 3, 44],
  [143, 45, 64],
  [55, 65, 128],
  [60, 129, 256],
  [69, 257, 512],
  [119, 1, 256],
  [1158, 256, 256],
];

export function mixLengths(n: number): number[] {
  const total = MIX.reduce((s, [c]) => s + c, 0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let r = ((i + 0.5) / n) * total;
    for (const [c, lo, hi] of MIX) {
      if (r < c) {
        out.push(Math.round(lo + (hi - lo) * (r / c)));
        break;
      }
      r -= c;
    }
  }
  return out.sort((x, y) => x - y);
}

function median(xs: number[]): number {
  const s = [...xs].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

const mb = (bytes: number): number => Math.round((bytes / 1048576) * 10) / 10;

function emit(tag: string, obj: Record<string, unknown>): void {
  process.stdout.write(`${tag} ${JSON.stringify(obj)}\n`);
}

async function main(): Promise<void> {
  const a = parseArgs(process.argv.slice(2));
  const common = { label: a.label, model: a.model, threads: a.threads, platform: `${platform()}-${arch()}`, node: process.version };
  const isStatic = a.model === "blink-8m";
  const load0 = loadavg();
  const t0 = performance.now();
  const m: Embedder = await loadModel(a.model, join(a.modelsDir, a.model), { numThreads: a.threads });
  const loadMs = performance.now() - t0;
  const rssAfterLoad = process.memoryUsage().rss;
  const ortThreads = isStatic ? null : (await loadOrt()).env.wasm.numThreads;
  // One small warm-up batch, so the first cell does not pay one-time costs.
  const warm = makeText(1, 16, (t) => m.countTokens(t));
  await m.embed([warm], 512);

  for (const seq of a.seqs) {
    let texts: string[];
    if (seq === "mix") {
      const special = isStatic ? 0 : 2;
      texts = mixLengths(a.mixN).map((len, i) => makeText(714100 + i, len + special, (t) => m.countTokens(t)));
    } else {
      const n = Number(seq);
      texts = [];
      for (let i = 0; i < 32; i++) texts.push(makeText(7141 * 1000 + n * 100 + i, n, (t) => m.countTokens(t)));
    }
    const lens = texts.map((t) => Math.min(m.countTokens(t), 512));
    for (const bs of a.batches) {
      const batchMs: number[] = [];
      let embeddings = 0;
      let realTokens = 0;
      let paddedTokens = 0;
      const cpu0 = process.cpuUsage();
      const start = performance.now();
      let next = 0;
      for (;;) {
        let batch: string[];
        let blens: number[];
        if (seq === "mix") {
          if (next >= texts.length) break;
          batch = texts.slice(next, next + bs);
          blens = lens.slice(next, next + bs);
          next += bs;
        } else {
          if (batchMs.length >= a.minBatches && performance.now() - start >= a.budgetMs) break;
          batch = [];
          blens = [];
          for (let j = 0; j < bs; j++) {
            batch.push(texts[(next + j) % texts.length] as string);
            blens.push(lens[(next + j) % texts.length] as number);
          }
          next += bs;
        }
        const b0 = performance.now();
        const out = await m.embed(batch, 512);
        batchMs.push(performance.now() - b0);
        if (out.length !== batch.length) throw new Error("embed returned the wrong count");
        embeddings += batch.length;
        realTokens += blens.reduce((s, x) => s + x, 0);
        paddedTokens += isStatic ? blens.reduce((s, x) => s + x, 0) : Math.max(...blens) * batch.length;
      }
      const wallMs = performance.now() - start;
      const cpu = process.cpuUsage(cpu0);
      const embedMs = batchMs.reduce((s, x) => s + x, 0);
      emit("S2-CELL", {
        ...common,
        seq,
        batch: bs,
        batches: batchMs.length,
        embeddings,
        realTokens,
        paddedTokens,
        meanLen: Math.round((realTokens / embeddings) * 10) / 10,
        embedMs: Math.round(embedMs),
        wallMs: Math.round(wallMs),
        firstBatchMs: Math.round(batchMs[0] as number),
        medianBatchMs: Math.round(median(batchMs)),
        embPerSec: Math.round((embeddings / (embedMs / 1000)) * 100) / 100,
        tokPerSec: Math.round(realTokens / (embedMs / 1000)),
        cpuPerWall: Math.round(((cpu.user + cpu.system) / 1000 / wallMs) * 100) / 100,
        rssMB: mb(process.memoryUsage().rss),
      });
    }
  }
  const ru = process.resourceUsage();
  emit("S2-PROC", {
    ...common,
    ortThreads,
    method: m.method,
    loadMs: Math.round(loadMs),
    rssAfterLoadMB: mb(rssAfterLoad),
    maxRssMB: Math.round((ru.maxRSS / 1024) * 10) / 10,
    loadavgBefore: load0.map((x) => Math.round(x * 100) / 100),
    loadavgAfter: loadavg().map((x) => Math.round(x * 100) / 100),
    cpus: cpus().length,
    cpuModel: cpus()[0]?.model ?? null,
    totalMemGB: Math.round((totalmem() / 1073741824) * 10) / 10,
    osRelease: release(),
    permission: (process as unknown as { permission?: unknown }).permission !== undefined,
  });
}

main().then(
  () => {
    process.exitCode = 0;
  },
  (e: unknown) => {
    process.stderr.write(`s2-bench FAILED ${String((e as Error).stack ?? e)}\n`);
    process.exitCode = 2;
  },
);
