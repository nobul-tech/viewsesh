// Spike 7141-67, S5 (research 7141-61 section 14): are embeddings, and the
// int8 and binary codes derived from them, bit-identical across platforms,
// runtimes, thread counts and batch composition?
//
// One process embeds one fixed synthetic text set per model at one thread
// count (onnxruntime-web reads numThreads once, when its WebAssembly module
// starts, so each thread count needs its own process) in these
// configurations:
//
//   alone        each text in a batch of its own
//   alone-again  the same, a second time in the same process
//   batch8       the first --batch-texts texts in consecutive batches of 8,
//                each padded to its longest text
//   padded       each of the first --padded-texts texts in a batch of 2
//                beside a fixed text of up to 512 tokens (pads it to that
//                length); the short text's vector is kept
//   dup2         each of the first --padded-texts texts twice in one batch
//                (no padding); the first row's vector is kept
//
// Output, on stdout, between marker lines: one S5-HEAD JSON line per model,
// then one tab-separated S5V line per vector:
//   S5V <model> <config> <index> <sha256 f32> <sha256 int8> <sha256 binary> <base64 f32 | ->
// The float32 bytes (little-endian on every target) are printed in full for
// "alone" and for any vector whose hash differs from "alone" for the same text.
//
// Codes, from the L2-normalised vector u (granite-small is normalised here,
// its modules.json having no Normalize module):
//   binary  bit i = u[i] > 0, packed most significant bit first
//   int8    round(u[i] * 127 / max|u|), symmetric per-vector scale
//
// Usage: node s5-bitid.ts --models-dir <dir> [--model <id>]... --threads <n>
//          [--texts 200] [--batch-texts 64] [--padded-texts 32] [--label <s>]
// Runs under plain Node or in Electron's utility process (parentPort).
// Synthetic text only. Throwaway spike code, never merged.
import { createHash } from "node:crypto";
import { arch, cpus, platform, release } from "node:os";
import { join, resolve } from "node:path";
import { type Embedder, loadModel } from "../embed.ts";
import { makeText, rng } from "../synthetic.ts";

const DEFAULT_MODELS = ["granite-97m-multilingual-r2", "granite-small-english-r2", "blink-8m"];

/**
 * S6's length mix of embeddable texts (granite-97m tokens, 892 texts): over
 * 64 / 128 / 256 / 512 tokens 34.0 / 27.8 / 21.1 / 13.3 %. A text over 512
 * tokens is embedded as 256-token windows under S6's proposed chunking, so
 * that share becomes 256-token inputs. Counts for 200 texts; scaled for others.
 */
const BUCKETS = [
  { name: "le64", share: 0.66, lo: 4, hi: 64 },
  { name: "65-128", share: 0.062, lo: 65, hi: 128 },
  { name: "129-256", share: 0.067, lo: 129, hi: 256 },
  { name: "257-512", share: 0.078, lo: 257, hi: 512 },
  { name: "window256", share: 0.133, lo: 256, hi: 256 },
];

interface Args {
  modelsDir: string;
  models: string[];
  threads: number;
  texts: number;
  batchTexts: number;
  paddedTexts: number;
  label: string;
}

function parseArgs(argv: string[]): Args {
  const o: Args = { modelsDir: "", models: [], threads: 1, texts: 200, batchTexts: 64, paddedTexts: 32, label: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = argv[i + 1];
    if (a === "--help") {
      process.stdout.write("Usage: s5-bitid.ts --models-dir <dir> [--model <id>]... --threads <n> [--texts 200] [--batch-texts 64] [--padded-texts 32] [--label <s>]\n");
      process.exit(0);
    }
    if (v === undefined) throw new Error(`missing value for ${a}`);
    if (a === "--models-dir") o.modelsDir = resolve(v);
    else if (a === "--model") o.models.push(v);
    else if (a === "--threads") o.threads = Number(v);
    else if (a === "--texts") o.texts = Number(v);
    else if (a === "--batch-texts") o.batchTexts = Number(v);
    else if (a === "--padded-texts") o.paddedTexts = Number(v);
    else if (a === "--label") o.label = v;
    else throw new Error(`unknown argument ${a}`);
    i++;
  }
  if (o.modelsDir === "") throw new Error("--models-dir is required");
  if (o.models.length === 0) o.models = DEFAULT_MODELS;
  if (o.batchTexts % 8 !== 0) throw new Error("--batch-texts must be a multiple of 8");
  return o;
}

/** Target token counts in S6's mix, shuffled with a fixed seed. */
export function targets(count: number): { bucket: string; tokens: number }[] {
  const r = rng(5141);
  const out: { bucket: string; tokens: number }[] = [];
  let left = count;
  BUCKETS.forEach((b, k) => {
    const n = k === BUCKETS.length - 1 ? left : Math.round(b.share * count);
    left -= n;
    for (let i = 0; i < n; i++) out.push({ bucket: b.name, tokens: b.lo + Math.floor(r() * (b.hi - b.lo + 1)) });
  });
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j] as { bucket: string; tokens: number }, out[i] as { bucket: string; tokens: number }];
  }
  return out;
}

function sha(b: Uint8Array): string {
  return createHash("sha256").update(b).digest("hex");
}

function f32bytes(v: Float32Array): Uint8Array {
  return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}

/** L2-normalised copy, computed in float64, stored as float32. */
export function unit(v: Float32Array): Float32Array {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += (v[i] as number) * (v[i] as number);
  const n = Math.sqrt(s);
  const u = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) u[i] = n > 0 ? (v[i] as number) / n : 0;
  return u;
}

export function binaryCode(u: Float32Array): Uint8Array {
  const out = new Uint8Array(Math.ceil(u.length / 8));
  for (let i = 0; i < u.length; i++) if ((u[i] as number) > 0) out[i >> 3] = (out[i >> 3] as number) | (0x80 >> (i & 7));
  return out;
}

export function int8Code(u: Float32Array): Int8Array {
  let m = 0;
  for (let i = 0; i < u.length; i++) m = Math.max(m, Math.abs(u[i] as number));
  const out = new Int8Array(u.length);
  if (m === 0) return out;
  for (let i = 0; i < u.length; i++) out[i] = Math.max(-127, Math.min(127, Math.round(((u[i] as number) * 127) / m)));
  return out;
}

function cpuRatio(fn: () => Promise<void>): Promise<{ ms: number; cpuPerWall: number }> {
  const c0 = process.cpuUsage();
  const t0 = performance.now();
  return fn().then(() => {
    const ms = performance.now() - t0;
    const c = process.cpuUsage(c0);
    return { ms: Math.round(ms), cpuPerWall: Math.round(((c.user + c.system) / 1000 / ms) * 100) / 100 };
  });
}

function runtime(): Record<string, unknown> {
  const v = process.versions as Record<string, string | undefined>;
  const isUtility = (process as unknown as { parentPort?: unknown }).parentPort !== undefined;
  return {
    runtime: v.electron !== undefined ? (isUtility ? "electron-utility" : "electron") : "node",
    node: v.node,
    electron: v.electron ?? null,
    v8: v.v8,
  };
}

async function oneModel(a: Args, id: string): Promise<void> {
  const m: Embedder = await loadModel(id, join(a.modelsDir, id), { numThreads: a.threads });
  const tg = targets(a.texts);
  const texts = tg.map((t, i) => makeText(70000 + i, t.tokens, (s) => m.countTokens(s)));
  const longText = makeText(99991, 512, (s) => m.countTokens(s));
  const tokens = texts.map((t) => m.countTokens(t));
  const textsetSha = createHash("sha256").update(JSON.stringify(texts)).digest("hex");
  const vecs: Record<string, Float32Array[]> = {};
  const stats: Record<string, { ms: number; cpuPerWall: number }> = {};

  const embedEach = async (idx: number[], batch: (i: number) => string[], pick: number): Promise<Float32Array[]> => {
    const out: Float32Array[] = [];
    for (const i of idx) out.push((await m.embed(batch(i), 512))[pick] as Float32Array);
    return out;
  };
  const all = texts.map((_, i) => i);
  stats.alone = await cpuRatio(async () => {
    vecs.alone = await embedEach(all, (i) => [texts[i] as string], 0);
  });
  stats["alone-again"] = await cpuRatio(async () => {
    vecs["alone-again"] = await embedEach(all, (i) => [texts[i] as string], 0);
  });
  stats.batch8 = await cpuRatio(async () => {
    const out: Float32Array[] = [];
    for (let s = 0; s < a.batchTexts; s += 8) out.push(...(await m.embed(texts.slice(s, s + 8), 512)));
    vecs.batch8 = out;
  });
  stats.padded = await cpuRatio(async () => {
    vecs.padded = await embedEach(
      all.slice(0, a.paddedTexts),
      (i) => [texts[i] as string, longText],
      0,
    );
  });
  // Diagnostic: the same text twice in one batch (no padding, same values
  // in every row); separates a batch-wide effect from padding.
  stats.dup2 = await cpuRatio(async () => {
    vecs.dup2 = await embedEach(
      all.slice(0, a.paddedTexts),
      (i) => [texts[i] as string, texts[i] as string],
      0,
    );
  });

  const head = {
    label: a.label,
    model: id,
    method: m.method,
    dims: m.dims,
    threads: a.threads,
    platform: platform(),
    arch: arch(),
    osRelease: release(),
    cpuCount: cpus().length,
    cpuModel: cpus()[0]?.model ?? null,
    ...runtime(),
    texts: texts.length,
    textsetSha,
    longTextTokens: m.countTokens(longText),
    buckets: tg.map((t) => t.bucket),
    tokens,
    stats,
  };
  const lines: string[] = [`=====S5-HEAD===== ${JSON.stringify(head)}`];
  const aloneSha = vecs.alone?.map((v) => sha(f32bytes(v))) ?? [];
  for (const [config, list] of Object.entries(vecs)) {
    list.forEach((v, i) => {
      const f = sha(f32bytes(v));
      const u = unit(v);
      const i8 = int8Code(u);
      const b = binaryCode(u);
      const full = config === "alone" || f !== aloneSha[i];
      lines.push(
        ["S5V", id, config, String(i), f, sha(new Uint8Array(i8.buffer)), sha(b), full ? Buffer.from(f32bytes(v)).toString("base64") : "-"].join("\t"),
      );
    });
  }
  lines.push(`=====S5-END===== ${id}`);
  await new Promise<void>((res) => process.stdout.write(`${lines.join("\n")}\n`, () => res()));
}

async function main(): Promise<number> {
  const a = parseArgs(process.argv.slice(2));
  let failures = 0;
  for (const id of a.models) {
    try {
      await oneModel(a, id);
    } catch (e) {
      failures++;
      process.stdout.write(`=====S5-FAIL===== ${JSON.stringify({ label: a.label, model: id, error: String((e as Error).stack ?? e) })}\n`);
    }
  }
  return failures;
}

// An Electron utility process stays alive while its parent port is open, and
// onnxruntime-web's worker threads may keep Node alive, so exit explicitly
// once stdout has drained.
function done(code: number): void {
  process.exitCode = code;
  process.stdout.write("", () => process.exit(code));
}

main().then(
  (f) => done(f === 0 ? 0 : 1),
  (e: unknown) => {
    process.stderr.write(`s5-bitid FAILED ${String((e as Error).stack ?? e)}\n`);
    done(2);
  },
);
