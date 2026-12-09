// Spike 7141-67, S5 runner: runs s5-bitid.ts on the machine it runs on, once
// per thread count (onnxruntime-web fixes its thread count when its module
// starts), under plain Node (no --permission: more than one thread starts
// worker threads), and, with --electron, in Electron 45.6.2's utility
// process. On Linux each Node run goes under strace (connect, sendto,
// sendmsg) when strace is present, counting AF_INET and AF_INET6 calls.
// Output of every run is relayed between marker lines.
//
// Usage: node s5-runner.ts --models-dir <dir> --label <s> [--model <id>]...
//          [--threads 1,2,4] [--electron <exe>] [--electron-threads 1,4]
//          [--texts 200] [--batch-texts 64] [--padded-texts 32]
// Always exits 0 once it has run everything; read the verdict from the
// S5 blocks and the summary. Throwaway spike code, never merged.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { cpus, platform, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const probe = join(here, "s5-bitid.ts");
const appDir = join(here, "..", "electron");

const a = { modelsDir: "", label: "", models: [] as string[], threads: [1, 2, 4], electron: "", electronThreads: [1, 4], rest: [] as string[] };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const k = argv[i];
  const v = argv[i + 1];
  if (k === "--help") {
    process.stdout.write("Usage: node s5-runner.ts --models-dir <dir> --label <s> [--model <id>]... [--threads 1,2,4] [--electron <exe>] [--electron-threads 1,4] [--texts n] [--batch-texts n] [--padded-texts n]\n");
    process.exit(0);
  }
  if (v === undefined) throw new Error(`missing value for ${k}`);
  if (k === "--models-dir") a.modelsDir = resolve(v);
  else if (k === "--label") a.label = v;
  else if (k === "--model") a.models.push(v);
  else if (k === "--threads") a.threads = v.split(",").map(Number);
  else if (k === "--electron") a.electron = v === "" ? "" : resolve(v);
  else if (k === "--electron-threads") a.electronThreads = v.split(",").map(Number);
  else if (k === "--texts" || k === "--batch-texts" || k === "--padded-texts") a.rest.push(k, v);
  else throw new Error(`unknown argument ${k}`);
  i++;
}
if (a.modelsDir === "") throw new Error("--models-dir is required");

function which(cmd: string): string | null {
  const r = spawnSync("sh", ["-c", `command -v ${cmd}`], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

const work = join(tmpdir(), "s5-runner");
mkdirSync(work, { recursive: true });
const strace = platform() === "linux" ? which("strace") : null;
const results: Record<string, unknown>[] = [];
const modelArgs = a.models.flatMap((m) => ["--model", m]);

function run(variant: string, cmd: string[], env: Record<string, string>): void {
  const outFile = join(work, `${variant}.out`);
  const traceFile = join(work, `${variant}.strace`);
  const full = strace !== null && !variant.startsWith("electron") ? [strace, "-f", "-qq", "-e", "trace=connect,sendto,sendmsg", "-o", traceFile, ...cmd] : cmd;
  process.stdout.write(`=====S5-RUN-BEGIN ${variant}=====\n$ ${full.join(" ")}\n`);
  const t0 = Date.now();
  const r = spawnSync(full[0] as string, full.slice(1), {
    encoding: "utf8",
    env: { ...process.env, ...env, SPIKE_OUT: outFile },
    timeout: 40 * 60 * 1000,
    maxBuffer: 256 * 1024 * 1024,
  });
  const ms = Date.now() - t0;
  let text = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (!text.includes("S5-HEAD") && existsSync(outFile)) text += `\n[from SPIKE_OUT]\n${readFileSync(outFile, "utf8")}`;
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
  let inet: number | null = null;
  if (strace !== null && existsSync(traceFile)) {
    const lines = readFileSync(traceFile, "utf8").split("\n");
    const hits = lines.filter((l) => /AF_INET6?\b/.test(l) && /\b(connect|sendto|sendmsg)\(/.test(l));
    inet = hits.length;
    process.stdout.write(`strace: ${lines.length - 1} traced calls, ${hits.length} with AF_INET/AF_INET6\n`);
  }
  results.push({
    variant,
    exit: r.status,
    signal: r.signal,
    ms,
    heads: (text.match(/=====S5-HEAD=====/g) ?? []).length,
    fails: (text.match(/=====S5-FAIL=====/g) ?? []).length,
    inetCalls: inet,
    error: r.error?.message ?? null,
  });
  process.stdout.write(`=====S5-RUN-END ${variant} exit=${r.status} signal=${r.signal} ms=${ms}=====\n`);
}

if (strace !== null) {
  run("control-loopback-connect", [process.execPath, "-e", 'require("node:net").connect(9,"127.0.0.1").on("error",()=>{})'], {});
}

for (const t of a.threads) {
  const variant = `node-${process.version}-t${t}`;
  run(variant, [process.execPath, probe, "--models-dir", a.modelsDir, ...modelArgs, "--threads", String(t), ...a.rest, "--label", `${a.label}:${variant}`], {});
}

if (a.electron !== "") {
  for (const t of a.electronThreads) {
    const variant = `electron-utility-t${t}`;
    const env = {
      SPIKE_SMOKE_SCRIPT: probe,
      SPIKE_SMOKE_ARGS: JSON.stringify(["--models-dir", a.modelsDir, ...modelArgs, "--threads", String(t), ...a.rest, "--label", `${a.label}:${variant}`]),
      SPIKE_UTILITY_EXECARGV: "[]",
      SPIKE_USER_DATA: join(work, `userdata-${variant}`),
    };
    const cmd = platform() === "linux" ? [a.electron, "--ozone-platform=headless", "--no-sandbox", appDir] : [a.electron, appDir];
    run(variant, cmd, env);
  }
}

const summary = { label: a.label, platform: `${process.platform}-${process.arch}`, cpus: cpus().length, cpuModel: cpus()[0]?.model ?? null, strace: strace !== null, results };
process.stdout.write(`=====S5-SUMMARY-BEGIN=====\n${JSON.stringify(summary)}\n=====S5-SUMMARY-END=====\n`);
