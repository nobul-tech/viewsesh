// Spike 7141-67, S1 runner: runs s1-smoke.ts in every runtime S1 names on
// the machine it runs on and prints each run between marker lines:
//   - each given Node under --permission, read grants for the harness and
//     the models only, numThreads 1
//   - Electron 45.6.2's utility process (no permission flags), and the same
//     with --permission in the utility process's execArgv
// On Linux, each run goes under strace (connect/sendto/sendmsg) when strace
// is present, as the network audit; Electron runs under xvfb-run and with
// --ozone-platform=headless, with and without Chromium's sandbox.
//
// Usage: node s1-runner.ts --models-dir <dir> --electron <exe> --label <s>
//          [--node <path>]...
// Always exits 0 once it has run everything; read the verdict from the
// summary block. Throwaway spike code, never merged.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { cpus, loadavg, platform, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const smoke = join(here, "s1-smoke.ts");
const appDir = join(here, "electron");

interface RunResult {
  variant: string;
  exit: number | null;
  signal: string | null;
  ms: number;
  smokeOk: number;
  smokeFail: number;
  inetConnects: number | null;
  note: string;
}

function args(): { modelsDir: string; electron: string; label: string; nodes: string[] } {
  const a = process.argv.slice(2);
  let modelsDir = "";
  let electron = "";
  let label = "";
  const nodes: string[] = [];
  for (let i = 0; i < a.length; i++) {
    const v = a[i + 1];
    if (a[i] === "--models-dir" && v) modelsDir = resolve(v);
    else if (a[i] === "--electron" && v) electron = resolve(v);
    else if (a[i] === "--label" && v) label = v;
    else if (a[i] === "--node" && v) nodes.push(resolve(v));
    else throw new Error(`bad argument ${a[i]}`);
    i++;
  }
  if (modelsDir === "") throw new Error("--models-dir is required");
  return { modelsDir, electron, label, nodes: nodes.length > 0 ? nodes : [process.execPath] };
}

function which(cmd: string): string | null {
  const r = spawnSync("sh", ["-c", `command -v ${cmd}`], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

const a = args();
const work = join(tmpdir(), "s1-runner");
mkdirSync(work, { recursive: true });
const strace = platform() === "linux" ? which("strace") : null;
const xvfb = platform() === "linux" ? which("xvfb-run") : null;
const results: RunResult[] = [];

function run(variant: string, cmd: string[], env: Record<string, string>, note: string): void {
  const outFile = join(work, `${variant}.out`);
  const traceFile = join(work, `${variant}.strace`);
  const full = strace !== null ? [strace, "-f", "-qq", "-e", "trace=connect,sendto,sendmsg", "-o", traceFile, ...cmd] : cmd;
  process.stdout.write(`=====S1-RUN-BEGIN ${variant}=====\n$ ${full.join(" ")}\n`);
  const t0 = Date.now();
  const r = spawnSync(full[0] as string, full.slice(1), {
    encoding: "utf8",
    env: { ...process.env, ...env, SPIKE_OUT: outFile },
    timeout: 15 * 60 * 1000,
    maxBuffer: 64 * 1024 * 1024,
  });
  const ms = Date.now() - t0;
  let text = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (!text.includes("S1-SMOKE-BEGIN") && existsSync(outFile)) text += `\n[from SPIKE_OUT]\n${readFileSync(outFile, "utf8")}`;
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
  let inetConnects: number | null = null;
  if (strace !== null && existsSync(traceFile)) {
    const lines = readFileSync(traceFile, "utf8").split("\n");
    const inet = lines.filter((l) => /AF_INET6?\b/.test(l) && /\b(connect|sendto|sendmsg)\(/.test(l));
    inetConnects = inet.length;
    process.stdout.write(`strace: ${lines.length - 1} traced calls, ${inet.length} with AF_INET/AF_INET6\n`);
    for (const l of inet.slice(0, 20)) process.stdout.write(`strace-inet: ${l}\n`);
  }
  const smokeOk = (text.match(/"ok":true/g) ?? []).length;
  const smokeFail = (text.match(/"ok":false/g) ?? []).length;
  results.push({ variant, exit: r.status, signal: r.signal, ms, smokeOk, smokeFail, inetConnects, note: r.error ? `${note}; spawn error ${r.error.message}` : note });
  process.stdout.write(`=====S1-RUN-END ${variant} exit=${r.status} signal=${r.signal} ms=${ms}=====\n`);
}

// Positive control for the strace audit: a loopback connect (port 9, nothing
// leaves the machine) must show up as one AF_INET call.
if (strace !== null) {
  run("control-loopback-connect", [process.execPath, "-e", 'require("node:net").connect(9,"127.0.0.1").on("error",()=>{})'], {}, "audit positive control: expect inetConnects >= 1");
}

const smokeArgs = ["--models-dir", a.modelsDir, "--threads", "1"];
const grants = [`--allow-fs-read=${here}`, `--allow-fs-read=${a.modelsDir}`];
// A shared install outside the harness directory (local runs) needs its own grant.
if (process.env.SPIKE_NODE_MODULES !== undefined && process.env.SPIKE_NODE_MODULES !== "") {
  grants.push(`--allow-fs-read=${resolve(process.env.SPIKE_NODE_MODULES)}`);
}

for (const node of a.nodes) {
  const v = spawnSync(node, ["--version"], { encoding: "utf8" }).stdout.trim();
  const variant = `node-${v}-perm`;
  run(variant, [node, "--permission", ...grants, smoke, ...smokeArgs, "--label", `${a.label}:${variant}`], {}, "Node permission model, no --allow-* but fs-read");
}

if (a.electron !== "") {
  const base = (variant: string, execArgv: string[]): Record<string, string> => ({
    SPIKE_SMOKE_SCRIPT: smoke,
    SPIKE_SMOKE_ARGS: JSON.stringify([...smokeArgs, "--label", `${a.label}:${variant}`]),
    SPIKE_UTILITY_EXECARGV: JSON.stringify(execArgv),
    SPIKE_USER_DATA: join(work, `userdata-${variant}`),
  });
  const permArgv = ["--permission", ...grants];
  if (platform() === "linux") {
    if (xvfb !== null) {
      run("electron-xvfb-nosandbox", [xvfb, "-a", a.electron, "--no-sandbox", appDir], base("electron-xvfb-nosandbox", []), "xvfb-run, Chromium sandbox off");
      run("electron-xvfb-sandbox", [xvfb, "-a", a.electron, appDir], base("electron-xvfb-sandbox", []), "xvfb-run, Chromium sandbox on (unzipped chrome-sandbox is not setuid)");
      run("electron-xvfb-nosandbox-utilperm", [xvfb, "-a", a.electron, "--no-sandbox", appDir], base("electron-xvfb-nosandbox-utilperm", permArgv), "utility execArgv --permission");
    }
    run("electron-headless-nosandbox", [a.electron, "--ozone-platform=headless", "--no-sandbox", appDir], base("electron-headless-nosandbox", []), "no display, ozone headless, sandbox off");
  } else {
    run("electron", [a.electron, appDir], base("electron", []), "plain");
    run("electron-utilperm", [a.electron, appDir], base("electron-utilperm", permArgv), "utility execArgv --permission");
  }
}

const summary = {
  label: a.label,
  platform: `${process.platform}-${process.arch}`,
  cpus: cpus().length,
  cpuModel: cpus()[0]?.model ?? null,
  loadavg: loadavg(),
  strace: strace !== null,
  xvfb: xvfb !== null,
  results,
};
process.stdout.write(`=====S1-SUMMARY-BEGIN=====\n${JSON.stringify(summary)}\n=====S1-SUMMARY-END=====\n`);
