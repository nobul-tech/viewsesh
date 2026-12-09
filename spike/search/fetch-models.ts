// Spike 7141-67 harness: download pinned model files from the Hugging Face
// Hub and check each one's size and SHA-256 against models.json.
//
// Usage: node fetch-models.ts <dest-dir> [model-id...]
//   Each model lands in <dest-dir>/<model-id>/<path>. A file already present
//   with the right size and SHA-256 is skipped. A mismatch fails the run and
//   leaves no file at the final path. Throwaway spike code, never merged.
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

export interface ModelFile {
  repo: string;
  commit: string;
  path: string;
  size: number;
  sha256: string;
  gitOid?: string;
  lfs: boolean;
}

export interface ModelEntry {
  id: string;
  kind: "onnx" | "static";
  licence: string;
  onnx?: string;
  files: ModelFile[];
}

const here = dirname(fileURLToPath(import.meta.url));

export function readManifest(): ModelEntry[] {
  const raw = JSON.parse(readFileSync(join(here, "models.json"), "utf8")) as { models: ModelEntry[] };
  return raw.models;
}

async function sha256OfFile(path: string): Promise<string> {
  const h = createHash("sha256");
  await pipeline(createReadStream(path), h);
  return h.digest("hex");
}

function log(msg: string): void {
  process.stdout.write(`${new Date().toISOString()} fetch-models ${msg}\n`);
}

async function fetchOne(destDir: string, f: ModelFile): Promise<void> {
  const out = join(destDir, f.path);
  if (existsSync(out) && statSync(out).size === f.size && (await sha256OfFile(out)) === f.sha256) {
    log(`ok (present) ${f.path}`);
    return;
  }
  mkdirSync(dirname(out), { recursive: true });
  const url = `https://huggingface.co/${f.repo}/resolve/${f.commit}/${f.path}`;
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok || res.body === null) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const part = `${out}.part`;
  const hash = createHash("sha256");
  let bytes = 0;
  const body = Readable.fromWeb(res.body as import("node:stream/web").ReadableStream<Uint8Array>);
  body.on("data", (chunk: Buffer) => {
    hash.update(chunk);
    bytes += chunk.length;
  });
  await pipeline(body, createWriteStream(part));
  const got = hash.digest("hex");
  if (bytes !== f.size || got !== f.sha256) {
    rmSync(part, { force: true });
    throw new Error(`mismatch for ${f.repo}@${f.commit}/${f.path}: size ${bytes} (want ${f.size}), sha256 ${got} (want ${f.sha256})`);
  }
  renameSync(part, out);
  log(`ok (fetched ${bytes} bytes) ${f.path} sha256 ${got}`);
}

export async function fetchModels(destRoot: string, ids: string[]): Promise<void> {
  const manifest = readManifest();
  const chosen = ids.length > 0 ? manifest.filter((m) => ids.includes(m.id)) : manifest;
  const unknown = ids.filter((id) => !manifest.some((m) => m.id === id));
  if (unknown.length > 0) {
    throw new Error(`unknown model id(s): ${unknown.join(", ")}`);
  }
  for (const m of chosen) {
    const dir = join(destRoot, m.id);
    log(`model ${m.id} -> ${dir}`);
    for (const f of m.files) {
      await fetchOne(dir, f);
    }
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help")) {
    process.stdout.write("Usage: node fetch-models.ts <dest-dir> [model-id...]\n");
    process.exit(args.length === 0 ? 2 : 0);
  }
  const [dest, ...ids] = args;
  fetchModels(resolve(dest as string), ids).catch((err: unknown) => {
    process.stderr.write(`${new Date().toISOString()} fetch-models FAILED ${String(err)}\n`);
    process.exit(1);
  });
}
