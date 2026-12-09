// Spike 7141-67 S3 runner: for each vector count, build a synthetic store
// (s3-build.ts), check the kernels on the smallest one (s3-check.ts), then run
// s3-query.ts in four variants, each in a new process, --reps times:
//   1t-read      one thread, codes read from node:sqlite on every query,
//                under node --permission (the CLI's path)
//   1t-resident  one thread, codes loaded into memory once, --permission
//   4w-read      scan split over 4 worker threads, each reading its blocks
//                (no --permission: workers need --allow-worker)
//   4w-resident  4 worker threads over codes held in a SharedArrayBuffer
// On Linux, when `sudo -n` works, the page cache is dropped before each
// process, so its first query is cold from disk; elsewhere only the process
// is new. Prints every child's output between marker lines.
//
// Usage: node s3-runner.ts --models-dir <dir> --work-dir <dir> --label <s>
//          [--counts 84000,370000,...] [--reps 3] [--queries 24]
//          [--variants 1t-read,1t-resident,4w-read,4w-resident]
//          [--delete-after]
// Throwaway spike code, never merged.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { cpus, freemem, loadavg, platform, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const harness = resolve(here, "..");

interface Opts {
  modelsDir: string;
  workDir: string;
  label: string;
  counts: number[];
  reps: number;
  queries: number;
  variants: string[];
  deleteAfter: boolean;
}

function args(): Opts {
  const a = process.argv.slice(2);
  if (a.includes("--help")) {
    process.stdout.write("Usage: node s3-runner.ts --models-dir <dir> --work-dir <dir> --label <s> [--counts n,...] [--reps 3] [--queries 24] [--variants ...] [--delete-after]\n");
    process.exit(0);
  }
  const o: Opts = {
    modelsDir: "",
    workDir: "",
    label: "",
    counts: [84000, 370000, 1900000, 5000000, 12000000],
    reps: 3,
    queries: 24,
    variants: ["1t-read", "1t-resident", "4w-read", "4w-resident"],
    deleteAfter: false,
  };
  for (let i = 0; i < a.length; i++) {
    const v = a[i + 1] as string;
    if (a[i] === "--delete-after") {
      o.deleteAfter = true;
      continue;
    }
    if (a[i] === "--models-dir") o.modelsDir = resolve(v);
    else if (a[i] === "--work-dir") o.workDir = resolve(v);
    else if (a[i] === "--label") o.label = v;
    else if (a[i] === "--counts") o.counts = v.split(",").map(Number);
    else if (a[i] === "--reps") o.reps = Number(v);
    else if (a[i] === "--queries") o.queries = Number(v);
    else if (a[i] === "--variants") o.variants = v.split(",");
    else throw new Error(`bad argument ${a[i]}`);
    i++;
  }
  if (o.modelsDir === "" || o.workDir === "") throw new Error("--models-dir and --work-dir are required");
  return o;
}

const o = args();
mkdirSync(o.workDir, { recursive: true });

function sh(cmd: string[]): { status: number | null; out: string } {
  const r = spawnSync(cmd[0] as string, cmd.slice(1), { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  return { status: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

const canDrop = platform() === "linux" && sh(["sudo", "-n", "true"]).status === 0;

function dropCaches(): string {
  if (!canDrop) return "not dropped";
  const r = sh(["sudo", "-n", "sh", "-c", "sync; echo 3 > /proc/sys/vm/drop_caches"]);
  return r.status === 0 ? "dropped" : `drop failed: ${r.out.trim()}`;
}

function run(tag: string, cmd: string[]): void {
  const la = loadavg();
  process.stdout.write(`=====S3-RUN-BEGIN ${tag}=====\n$ ${cmd.join(" ")}\nloadavg-before ${la.map((x) => x.toFixed(2)).join(" ")} freemem ${freemem()}\n`);
  const t0 = Date.now();
  const r = spawnSync(cmd[0] as string, cmd.slice(1), { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 60 * 60 * 1000 });
  const ms = Date.now() - t0;
  const text = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
  process.stdout.write(`=====S3-RUN-END ${tag} exit=${r.status} signal=${r.signal} wallMs=${ms}=====\n`);
}

process.stdout.write(
  `=====S3-ENV-BEGIN=====\n${JSON.stringify({
    label: o.label,
    node: process.version,
    sqlite: process.versions.sqlite,
    platform: `${process.platform}-${process.arch}`,
    cpus: cpus().length,
    cpuModel: cpus()[0]?.model ?? null,
    totalmem: totalmem(),
    canDropCaches: canDrop,
    opts: o,
  })}\n=====S3-ENV-END=====\n`,
);

const node = process.execPath;
const grants = [`--allow-fs-read=${harness}`, `--allow-fs-read=${o.modelsDir}`, `--allow-fs-read=${o.workDir}`];
if (process.env.SPIKE_NODE_MODULES !== undefined && process.env.SPIKE_NODE_MODULES !== "") grants.push(`--allow-fs-read=${resolve(process.env.SPIKE_NODE_MODULES)}`);

for (const [ci, count] of o.counts.entries()) {
  const db = join(o.workDir, `s3-${count}.db`);
  if (!existsSync(db)) run(`build-${count}`, [node, join(here, "s3-build.ts"), "--db", db, "--count", String(count)]);
  else process.stdout.write(`S3 reuse ${db}\n`);
  if (ci === 0) run(`check-${count}`, [node, join(here, "s3-check.ts"), "--db", db]);
  for (let rep = 1; rep <= o.reps; rep++) {
    for (const v of o.variants) {
      const [threads, mode] = v.split("-") as [string, string];
      const perm = threads === "1t" ? ["--permission", ...grants] : [];
      const workers = threads === "4w" ? "4" : "0";
      const cache = dropCaches();
      run(`query-${count}-${v}-rep${rep} cache=${cache}`, [
        node,
        ...perm,
        join(here, "s3-query.ts"),
        "--db",
        db,
        "--models-dir",
        o.modelsDir,
        "--mode",
        mode,
        "--workers",
        workers,
        "--queries",
        String(o.queries),
        "--label",
        `${o.label}:${count}:${v}:rep${rep}:cache-${cache.replace(/\s+/g, "-")}`,
      ]);
    }
  }
  if (o.deleteAfter) {
    for (const f of [db, `${db}-wal`, `${db}-shm`]) rmSync(f, { force: true });
    process.stdout.write(`S3 deleted ${db}\n`);
  }
}
process.stdout.write("=====S3-DONE=====\n");
