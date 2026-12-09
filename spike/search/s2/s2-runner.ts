// Spike 7141-67, S2 runner: runs s2-bench.ts once per model and thread
// count on the machine it runs on, each in its own process, and prints
// every bench line between marker lines.
//   - numThreads 1: under node --permission with read grants for the
//     harness and the models only (the CLI's case)
//   - numThreads 4: without --permission, because onnxruntime-web starts
//     worker threads (the app's utility process's case; RFC-0001 runs the
//     core there, and Electron's utility process does not enforce
//     --permission, S1 section 5)
//   - blink-8M runs at one thread only: it is plain TypeScript, no workers.
//
// Usage: node s2-runner.ts --models-dir <dir> --label <s> [--threads 1,4]
//          [--models <id,...>] [--budget-ms <n>] [--node <path>]
// Exits 0 once it has run everything; read the results from the
// S2-CELL / S2-PROC lines. Throwaway spike code, never merged.
import { spawnSync } from "node:child_process";
import { cpus, loadavg, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const harness = resolve(here, "..");
const bench = join(here, "s2-bench.ts");

function args(): { modelsDir: string; label: string; threads: number[]; models: string[]; budgetMs: string; node: string } {
  const a = process.argv.slice(2);
  const o = { modelsDir: "", label: "", threads: [1, 4], models: ["granite-97m-multilingual-r2", "granite-small-english-r2", "blink-8m"], budgetMs: "5000", node: process.execPath };
  for (let i = 0; i < a.length; i += 2) {
    const k = a[i];
    const v = a[i + 1];
    if (v === undefined) throw new Error(`missing value for ${k}`);
    if (k === "--models-dir") o.modelsDir = resolve(v);
    else if (k === "--label") o.label = v;
    else if (k === "--threads") o.threads = v.split(",").map(Number);
    else if (k === "--models") o.models = v.split(",");
    else if (k === "--budget-ms") o.budgetMs = v;
    else if (k === "--node") o.node = resolve(v);
    else throw new Error(`unknown argument ${k}`);
  }
  if (o.modelsDir === "") throw new Error("--models-dir is required");
  return o;
}

const a = args();
const grants = [`--allow-fs-read=${harness}`, `--allow-fs-read=${a.modelsDir}`];
if (process.env.SPIKE_NODE_MODULES !== undefined && process.env.SPIKE_NODE_MODULES !== "") {
  grants.push(`--allow-fs-read=${resolve(process.env.SPIKE_NODE_MODULES)}`);
}
const nodeVersion = spawnSync(a.node, ["--version"], { encoding: "utf8" }).stdout.trim();
process.stdout.write(`=====S2-MACHINE ${JSON.stringify({ label: a.label, platform: `${process.platform}-${process.arch}`, cpus: cpus().length, cpuModel: cpus()[0]?.model ?? null, totalMemGB: Math.round((totalmem() / 1073741824) * 10) / 10, node: nodeVersion })}=====\n`);

const runs: Array<{ model: string; threads: number; exit: number | null; ms: number }> = [];
for (const model of a.models) {
  for (const threads of a.threads) {
    if (model === "blink-8m" && threads !== 1) continue;
    const benchArgs = [bench, "--models-dir", a.modelsDir, "--model", model, "--threads", String(threads), "--budget-ms", a.budgetMs, "--label", a.label];
    const cmd = threads === 1 ? [a.node, "--permission", ...grants, ...benchArgs] : [a.node, ...benchArgs];
    const variant = `${model}-t${threads}`;
    process.stdout.write(`=====S2-RUN-BEGIN ${variant} loadavg=${loadavg().map((x) => x.toFixed(2)).join(",")}=====\n$ ${cmd.join(" ")}\n`);
    const t0 = Date.now();
    const r = spawnSync(cmd[0] as string, cmd.slice(1), { encoding: "utf8", timeout: 60 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
    const ms = Date.now() - t0;
    process.stdout.write(`${r.stdout ?? ""}${r.stderr ?? ""}`);
    if (r.error) process.stdout.write(`spawn error: ${r.error.message}\n`);
    process.stdout.write(`=====S2-RUN-END ${variant} exit=${r.status} signal=${r.signal} ms=${ms}=====\n`);
    runs.push({ model, threads, exit: r.status, ms });
  }
}
process.stdout.write(`=====S2-SUMMARY ${JSON.stringify({ label: a.label, runs })}=====\n`);
