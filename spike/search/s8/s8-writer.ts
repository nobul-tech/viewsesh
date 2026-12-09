// Spike 7141-67 S8: the background embedding job as its own process.
//
// Usage: node s8-writer.ts --db <path> --models-dir <dir> --threads <n>
//          --batch <n> [--infer-batch 8] [--max-tokens 512]
//          [--delete-frac 0] [--priority 19] [--seed 1] --stop-file <path>
//
// Lowers its own priority first (os.setPriority, before the model starts
// any thread, so ORT's worker threads inherit it on Linux, where nice is
// per thread), then loads granite-97m with --threads WebAssembly threads
// and embeds new synthetic records until --stop-file exists. Prints JSON
// lines: "ready", one "batch" per commit, "summary". Throwaway spike code.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { getPriority, setPriority } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { loadModel } from "../embed.ts";
import { arg, makePool, nowMs, openLibrary } from "./s8-lib.ts";
import { runWriter } from "./s8-writer-lib.ts";

const emit = (o: Record<string, unknown>): void => {
  process.stdout.write(`S8W ${JSON.stringify(o)}\n`);
};

const priority = Number(arg("--priority", "19"));
let prioErr: string | null = null;
try {
  setPriority(0, priority);
} catch (e) {
  prioErr = String(e);
}
const dbPath = arg("--db");
const modelsDir = arg("--models-dir");
const threads = Number(arg("--threads"));
const batch = Number(arg("--batch"));
const stopFile = arg("--stop-file");
const t0 = nowMs();
const embedder = await loadModel("granite-97m-multilingual-r2", join(modelsDir, "granite-97m-multilingual-r2"), { numThreads: threads });
const loadMs = nowMs() - t0;
const db = openLibrary(dbPath, DatabaseSync);
const pool = makePool(Number(arg("--seed", "1")) + 500);
/** Linux: the nice value of every thread of this process (field 19 of /proc/self/task/<tid>/stat). */
function threadNice(): number[] | null {
  if (process.platform !== "linux") return null;
  try {
    return readdirSync("/proc/self/task").map((tid) => {
      const st = readFileSync(`/proc/self/task/${tid}/stat`, "utf8");
      return Number(st.slice(st.lastIndexOf(")") + 2).split(" ")[16]);
    });
  } catch {
    return null;
  }
}
emit({ ev: "ready", pid: process.pid, priority: getPriority(0), prioErr, threads, batch, loadMs: Math.round(loadMs), rssMB: Math.round(process.memoryUsage().rss / 1048576), threadNice: threadNice() });
const summary = await runWriter({
  db,
  embedder,
  batch,
  inferBatch: Number(arg("--infer-batch", "8")),
  maxTokens: Number(arg("--max-tokens", "512")),
  deleteFrac: Number(arg("--delete-frac", "0")),
  seed: Number(arg("--seed", "1")),
  pool,
  shouldStop: () => existsSync(stopFile),
  emit,
});
emit({ ev: "summary", ...summary, vectorsPerS: summary.wallMs > 0 ? Math.round((summary.vectors / summary.wallMs) * 1000 * 100) / 100 : 0, rssMB: Math.round(process.memoryUsage().rss / 1048576) });
db.close();
process.exit(0);
