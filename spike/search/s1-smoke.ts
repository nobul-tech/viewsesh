// Spike 7141-67, S1 smoke: embed a fixed set of synthetic texts with each
// pinned model and print, per model, one JSON object between marker lines:
//
//   =====S1-SMOKE-BEGIN=====
//   {"platform":...,"model":...,"embeddings":[{"first4":[...],"sha256":"..."}]}
//   =====S1-SMOKE-END=====
//
// Usage: node [--permission --allow-fs-read=...] s1-smoke.ts --models-dir <dir>
//          [--model <id>]... [--threads <n>] [--max-tokens <n>] [--label <s>]
// Runs under plain Node, Node's permission model, or Electron's utility
// process (process.parentPort). Throwaway spike code, never merged.
import { createHash } from "node:crypto";
import { arch, cpus, platform, release } from "node:os";
import { join, resolve } from "node:path";
import { type Embedder, loadModel, nodeModulesDir } from "./embed.ts";
import { countWords, makeText } from "./synthetic.ts";

const BEGIN = "=====S1-SMOKE-BEGIN=====";
const END = "=====S1-SMOKE-END=====";
const DEFAULT_MODELS = ["granite-97m-multilingual-r2", "granite-small-english-r2", "blink-8m"];
/** Word targets of the fixed text set (seed 7141); the same strings for every model. */
const WORD_TARGETS = [5, 20, 50, 100, 200, 400];

function parseArgs(argv: string[]): { modelsDir: string; models: string[]; threads: number; maxTokens: number; label: string } {
  let modelsDir = "";
  const models: string[] = [];
  let threads = 1;
  let maxTokens = 512;
  let label = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = argv[i + 1];
    if (a === "--help") {
      process.stdout.write("Usage: s1-smoke.ts --models-dir <dir> [--model <id>]... [--threads <n>] [--max-tokens <n>] [--label <s>]\n");
      process.exit(0);
    } else if (a === "--models-dir" && v !== undefined) {
      modelsDir = resolve(v);
      i++;
    } else if (a === "--model" && v !== undefined) {
      models.push(v);
      i++;
    } else if (a === "--threads" && v !== undefined) {
      threads = Number(v);
      i++;
    } else if (a === "--max-tokens" && v !== undefined) {
      maxTokens = Number(v);
      i++;
    } else if (a === "--label" && v !== undefined) {
      label = v;
      i++;
    } else {
      throw new Error(`unknown or incomplete argument: ${a}`);
    }
  }
  if (modelsDir === "") throw new Error("--models-dir is required");
  return { modelsDir, models: models.length > 0 ? models : DEFAULT_MODELS, threads, maxTokens, label };
}

function permissionInfo(paths: Record<string, string>): Record<string, unknown> {
  const p = (process as unknown as { permission?: { has(scope: string, ref?: string): boolean } }).permission;
  if (p === undefined) return { model: false };
  const out: Record<string, unknown> = { model: true };
  for (const [k, ref] of Object.entries(paths)) {
    try {
      out[`fs.read:${k}`] = p.has("fs.read", ref);
    } catch (e) {
      out[`fs.read:${k}`] = `error ${(e as Error).message}`;
    }
  }
  for (const scope of ["fs.write", "child", "worker", "net", "addon", "wasi"]) {
    try {
      out[scope] = p.has(scope);
    } catch (e) {
      out[scope] = `error ${(e as Error).message}`;
    }
  }
  return out;
}

function runtime(): Record<string, unknown> {
  const v = process.versions as Record<string, string | undefined>;
  const isUtility = (process as unknown as { parentPort?: unknown }).parentPort !== undefined;
  return {
    runtime: v.electron !== undefined ? (isUtility ? "electron-utility" : "electron") : "node",
    node: v.node,
    electron: v.electron ?? null,
    v8: v.v8,
    execArgv: process.execArgv,
  };
}

function emit(obj: Record<string, unknown>): void {
  process.stdout.write(`${BEGIN}\n${JSON.stringify(obj)}\n${END}\n`);
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  const texts = WORD_TARGETS.map((w, i) => makeText(7141 + i, w, countWords));
  const common = {
    label: args.label,
    platform: platform(),
    arch: arch(),
    osRelease: release(),
    cpuCount: cpus().length,
    cpuModel: cpus()[0]?.model ?? null,
    ...runtime(),
    numThreads: args.threads,
    maxTokens: args.maxTokens,
    textWords: texts.map(countWords),
  };
  let failures = 0;
  for (const id of args.models) {
    const modelDir = join(args.modelsDir, id);
    const perm = permissionInfo({ models: modelDir, nodeModules: nodeModulesDir });
    try {
      const t0 = performance.now();
      const m: Embedder = await loadModel(id, modelDir, { numThreads: args.threads });
      const t1 = performance.now();
      const vecs = await m.embed(texts, args.maxTokens);
      const t2 = performance.now();
      const vecs2 = await m.embed(texts, args.maxTokens);
      const t3 = performance.now();
      const same = vecs.every((v, i) => Buffer.compare(Buffer.from(v.buffer, v.byteOffset, v.byteLength), Buffer.from((vecs2[i] as Float32Array).buffer)) === 0);
      emit({
        ...common,
        permission: perm,
        model: id,
        ok: true,
        dims: m.dims,
        method: m.method,
        tokens: texts.map((t) => m.countTokens(t)),
        loadMs: Math.round(t1 - t0),
        embedMs: Math.round(t2 - t1),
        embedMsWarm: Math.round(t3 - t2),
        repeatIdentical: same,
        embeddings: vecs.map((v) => ({
          first4: Array.from(v.subarray(0, 4)),
          sha256: createHash("sha256").update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest("hex"),
        })),
      });
    } catch (e) {
      failures++;
      const err = e as Error & { code?: string };
      emit({ ...common, permission: perm, model: id, ok: false, error: `${err.code ?? ""} ${err.message}`.trim(), stack: err.stack?.split("\n").slice(0, 8) });
    }
  }
  return failures;
}

// An Electron utility process stays alive while its parent port is open, so
// exit explicitly once stdout has drained.
function done(code: number): void {
  process.exitCode = code;
  if ((process as unknown as { parentPort?: unknown }).parentPort !== undefined) {
    process.stdout.write("", () => process.exit(code));
  }
}

main().then(
  (failures) => done(failures === 0 ? 0 : 1),
  (e: unknown) => {
    process.stderr.write(`s1-smoke FAILED ${String((e as Error).stack ?? e)}\n`);
    done(2);
  },
);
