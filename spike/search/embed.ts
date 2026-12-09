// Spike 7141-67 harness: load a pinned embedding model and embed texts.
//
//   loadModel(id, modelDir, { numThreads }) -> Embedder
//
// ONNX models run in onnxruntime-web's Node build (WebAssembly backend
// only); the static model (blink-8M) is a plain TypeScript table lookup and
// mean over its safetensors, with no runtime. Pooling and normalisation
// follow each model's own configuration files (sentence-transformers
// modules.json, 1_Pooling/config.json; model2vec config.json), recorded in
// Embedder.method. Throwaway spike code, never merged.
//
// Packages resolve from SPIKE_NODE_MODULES when set (a shared read-only
// install), else from ./node_modules beside this file.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export interface LoadOptions {
  numThreads: number;
}

export interface Embedder {
  id: string;
  dims: number;
  method: string;
  /** Token count of one text as embed() would see it before truncation. */
  countTokens(text: string): number;
  /** One vector per text; each text is cut to at most maxTokens tokens. */
  embed(texts: string[], maxTokens: number): Promise<Float32Array[]>;
}

export const nodeModulesDir: string =
  process.env.SPIKE_NODE_MODULES ?? fileURLToPath(new URL("./node_modules/", import.meta.url));

interface TokenizerLike {
  encode(text: string, options?: { add_special_tokens?: boolean }): { ids: number[] };
  token_to_id(token: string): number | undefined;
}

// biome-ignore lint/suspicious/noExplicitAny: the ORT module is untyped here on purpose
type OrtModule = any;

let ortPromise: Promise<OrtModule> | undefined;

export function loadOrt(): Promise<OrtModule> {
  ortPromise ??= import(pathToFileURL(join(nodeModulesDir, "onnxruntime-web", "dist", "ort.node.min.mjs")).href);
  return ortPromise;
}

async function loadTokenizer(modelDir: string): Promise<TokenizerLike> {
  const mod = await import(pathToFileURL(join(nodeModulesDir, "@huggingface", "tokenizers", "dist", "tokenizers.mjs")).href);
  const tokJson = JSON.parse(readFileSync(join(modelDir, "tokenizer.json"), "utf8"));
  let tokConfig: unknown = {};
  try {
    tokConfig = JSON.parse(readFileSync(join(modelDir, "tokenizer_config.json"), "utf8"));
  } catch {
    tokConfig = {};
  }
  return new mod.Tokenizer(tokJson, tokConfig) as TokenizerLike;
}

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

function l2normalize(v: Float32Array): void {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += (v[i] as number) * (v[i] as number);
  const n = Math.sqrt(s);
  if (n > 0) for (let i = 0; i < v.length; i++) v[i] = (v[i] as number) / n;
}

/** Special-token framing of the tokenizer: how many ids it adds before and after the text. */
function framing(tok: TokenizerLike): { prefix: number; suffix: number } {
  const empty = tok.encode("").ids;
  if (empty.length === 0) return { prefix: 0, suffix: 0 };
  if (empty.length >= 2) return { prefix: 1, suffix: empty.length - 1 };
  const a = tok.encode("a").ids;
  return a[0] === empty[0] ? { prefix: 1, suffix: 0 } : { prefix: 0, suffix: 1 };
}

function truncate(ids: number[], maxTokens: number, frame: { prefix: number; suffix: number }): number[] {
  if (ids.length <= maxTokens) return ids;
  const keepTail = ids.slice(ids.length - frame.suffix);
  return ids.slice(0, maxTokens - frame.suffix).concat(keepTail);
}

async function loadOnnx(id: string, modelDir: string, onnxPath: string, opts: LoadOptions): Promise<Embedder> {
  const ort = await loadOrt();
  ort.env.wasm.numThreads = opts.numThreads;
  ort.env.wasm.proxy = false;
  ort.env.logLevel = "error";
  const modules = JSON.parse(readFileSync(join(modelDir, "modules.json"), "utf8")) as Array<{ type: string; path: string }>;
  const poolingModule = modules.find((m) => m.type.endsWith(".Pooling"));
  const normalize = modules.some((m) => m.type.endsWith(".Normalize"));
  const pooling = poolingModule ? readJson(join(modelDir, poolingModule.path, "config.json")) : {};
  const mode = pooling.pooling_mode_cls_token === true ? "cls" : pooling.pooling_mode_mean_tokens === true ? "mean" : "unsupported";
  if (mode === "unsupported") throw new Error(`${id}: pooling mode not supported: ${JSON.stringify(pooling)}`);
  const dims = Number(pooling.word_embedding_dimension);

  const modelBytes = readFileSync(join(modelDir, onnxPath));
  const options: Record<string, unknown> = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
  const dataName = `${onnxPath.split("/").pop()}_data`;
  let externalData = false;
  try {
    const data = readFileSync(join(modelDir, `${onnxPath}_data`));
    options.externalData = [{ path: dataName, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) }];
    externalData = true;
  } catch {
    // no external data file: the graph holds its weights
  }
  const session = await ort.InferenceSession.create(new Uint8Array(modelBytes.buffer, modelBytes.byteOffset, modelBytes.byteLength), options);
  const tok = await loadTokenizer(modelDir);
  const frame = framing(tok);
  const inputNames: string[] = session.inputNames;
  const outputName: string = session.outputNames.includes("last_hidden_state") ? "last_hidden_state" : session.outputNames[0];

  return {
    id,
    dims,
    method: `onnxruntime-web wasm, ${onnxPath}${externalData ? " + external data" : ""}, inputs ${inputNames.join("+")}, output ${outputName}, pooling ${mode} (1_Pooling/config.json), ${normalize ? "L2-normalized (modules.json Normalize)" : "not normalized (no Normalize module in modules.json)"}, truncation keeps ${frame.prefix} leading and ${frame.suffix} trailing special token(s)`,
    countTokens(text: string): number {
      return tok.encode(text).ids.length;
    },
    async embed(texts: string[], maxTokens: number): Promise<Float32Array[]> {
      const encoded = texts.map((t) => truncate(tok.encode(t).ids, maxTokens, frame));
      const seq = Math.max(...encoded.map((e) => e.length));
      const n = encoded.length;
      const ids = new BigInt64Array(n * seq);
      const mask = new BigInt64Array(n * seq);
      encoded.forEach((e, b) => {
        e.forEach((v, i) => {
          ids[b * seq + i] = BigInt(v);
          mask[b * seq + i] = 1n;
        });
      });
      const feeds: Record<string, unknown> = {
        input_ids: new ort.Tensor("int64", ids, [n, seq]),
        attention_mask: new ort.Tensor("int64", mask, [n, seq]),
      };
      if (inputNames.includes("token_type_ids")) feeds.token_type_ids = new ort.Tensor("int64", new BigInt64Array(n * seq), [n, seq]);
      for (const name of inputNames) {
        if (!(name in feeds)) throw new Error(`${id}: unexpected model input ${name}`);
      }
      const out = await session.run(feeds);
      const hidden = out[outputName];
      const [, , h] = hidden.dims as number[];
      const data = hidden.data as Float32Array;
      const result: Float32Array[] = [];
      for (let b = 0; b < n; b++) {
        const v = new Float32Array(h as number);
        const len = (encoded[b] as number[]).length;
        if (mode === "cls") {
          v.set(data.subarray(b * seq * (h as number), b * seq * (h as number) + (h as number)));
        } else {
          for (let i = 0; i < len; i++) {
            const off = (b * seq + i) * (h as number);
            for (let d = 0; d < (h as number); d++) v[d] = (v[d] as number) + (data[off + d] as number);
          }
          for (let d = 0; d < (h as number); d++) v[d] = (v[d] as number) / len;
        }
        if (normalize) l2normalize(v);
        result.push(v);
      }
      return result;
    },
  };
}

function f16ToF32(h: number): number {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  let v: number;
  if (e === 0) v = f * 2 ** -24;
  else if (e === 0x1f) v = f === 0 ? Number.POSITIVE_INFINITY : Number.NaN;
  else v = (1 + f / 1024) * 2 ** (e - 15);
  return s === 1 ? -v : v;
}

async function loadStatic(id: string, modelDir: string): Promise<Embedder> {
  const buf = readFileSync(join(modelDir, "model.safetensors"));
  const headerLen = Number(buf.readBigUInt64LE(0));
  const header = JSON.parse(buf.subarray(8, 8 + headerLen).toString("utf8")) as Record<string, { dtype: string; shape: number[]; data_offsets: [number, number] }>;
  const t = header.embeddings;
  if (t === undefined) throw new Error(`${id}: no 'embeddings' tensor in safetensors`);
  if (Object.keys(header).some((k) => k !== "embeddings" && k !== "__metadata__")) {
    throw new Error(`${id}: unexpected tensors ${Object.keys(header).join(",")} (weights or token mapping not supported)`);
  }
  const [rows, dims] = t.shape as [number, number];
  const base = 8 + headerLen + t.data_offsets[0];
  const table = new Float32Array(rows * dims);
  if (t.dtype === "F16") {
    for (let i = 0; i < rows * dims; i++) table[i] = f16ToF32(buf.readUInt16LE(base + i * 2));
  } else if (t.dtype === "F32") {
    for (let i = 0; i < rows * dims; i++) table[i] = buf.readFloatLE(base + i * 4);
  } else {
    throw new Error(`${id}: dtype ${t.dtype} not supported`);
  }
  const config = readJson(join(modelDir, "config.json"));
  const normalize = config.normalize === true;
  const tok = await loadTokenizer(modelDir);
  const tokJson = readJson(join(modelDir, "tokenizer.json"));
  const unkToken = (tokJson.model as Record<string, unknown> | undefined)?.unk_token;
  const unkId = typeof unkToken === "string" ? tok.token_to_id(unkToken) : undefined;
  return {
    id,
    dims,
    method: `static table ${t.dtype} [${rows}x${dims}] (model.safetensors), no special tokens, unk id ${unkId ?? "none"} dropped, mean of token rows, ${normalize ? "L2-normalized (config.json normalize: true)" : "not normalized"}; follows model2vec StaticModel.encode (read at main, 2026-12-09)`,
    countTokens(text: string): number {
      return tok.encode(text, { add_special_tokens: false }).ids.filter((x) => x !== unkId).length;
    },
    async embed(texts: string[], maxTokens: number): Promise<Float32Array[]> {
      return texts.map((text) => {
        const ids = tok
          .encode(text, { add_special_tokens: false })
          .ids.filter((x) => x !== unkId)
          .slice(0, maxTokens);
        const v = new Float32Array(dims);
        if (ids.length === 0) return v;
        for (const r of ids) {
          const off = r * dims;
          for (let d = 0; d < dims; d++) v[d] = (v[d] as number) + (table[off + d] as number);
        }
        for (let d = 0; d < dims; d++) v[d] = (v[d] as number) / ids.length;
        if (normalize) l2normalize(v);
        return v;
      });
    },
  };
}

export async function loadModel(id: string, modelDir: string, opts: LoadOptions): Promise<Embedder> {
  const manifest = JSON.parse(readFileSync(fileURLToPath(new URL("./models.json", import.meta.url)), "utf8")) as {
    models: Array<{ id: string; kind: string; onnx?: string }>;
  };
  const m = manifest.models.find((x) => x.id === id);
  if (m === undefined) throw new Error(`unknown model id ${id}`);
  if (m.kind === "static") return loadStatic(id, modelDir);
  return loadOnnx(id, modelDir, m.onnx as string, opts);
}
