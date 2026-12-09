// Spike 7141-67 S8 runner: query latency while an embedding job runs.
//
// Usage: node s8-run.ts --db <path> --models-dir <dir> --label <s>
//          [--records 200000] [--rounds 2] [--duration-s 60] [--repeats 1]
//          [--conditions idle,bg-t1-b32,...] [--cover-commit]
//
// Builds the synthetic library if --db does not exist, then for each
// repeat and condition starts the processes the condition names and prints
// one block between "=====S8-COND-BEGIN <name>=====" and
// "=====S8-COND-END=====", then a summary. Condition names:
//   idle                      the query process alone
//   bg-t<T>-b<B>[-p<P>][-i<I>]  plus a separate writer process: T threads,
//                             write batches of B, priority P (default 19),
//                             inference groups of I texts (default 8)
//   del-t<T>-b<B>[...]        the same, also deleting 25% of B per batch
//   one-t<T>-b<B>[-i<I>]      one process that queries and embeds
//   onedel-t<T>-b<B>[-i<I>]   the same, with deletes
// Always exits 0 once it has run everything. Throwaway spike code.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus, loadavg, platform, release, tmpdir, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { arg, pct } from "./s8-lib.ts";

const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(arg("--db"));
const modelsDir = resolve(arg("--models-dir"));
const label = arg("--label", "local");
const records = arg("--records", "200000");
const rounds = arg("--rounds", "2");
const durationS = arg("--duration-s", "60");
// --cover-commit: each condition with a writer queries until at least one of
// its write batches has reached the query cache (at most 400 s).
const coverCommit = process.argv.includes("--cover-commit");
const repeats = Number(arg("--repeats", "1"));
const conditions = arg("--conditions", "idle,bg-t1-b32,bg-t1-b256,bg-t4-b32,bg-t4-b256,del-t1-b32,del-t4-b256,bg-t4-b32-p0,one-t1-b32,one-t4-b32,one-t4-b32-i1,onedel-t4-b32").split(",");
const node = process.execPath;
const work = mkdtempSync(join(tmpdir(), "s8-"));

function line(s: string): void {
  process.stdout.write(`${s}\n`);
}

function loadavgStr(): string {
  const r = spawnSync("sysctl", ["-n", "vm.loadavg"], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : loadavg().map((x) => x.toFixed(2)).join(" ");
}

if (!existsSync(dbPath)) {
  mkdirSync(dirname(dbPath), { recursive: true });
  const r = spawnSync(node, [join(here, "s8-build.ts"), "--db", dbPath, "--records", records], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024 });
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  if (r.status !== 0) throw new Error(`build failed: ${r.status}`);
}

interface Proc {
  out: string;
  code: Promise<number | null>;
  kill: () => void;
}

function start(args: string[], onLine?: (l: string) => void): Proc {
  const c = spawn(node, args, { stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const p: Proc = { out: "", code: new Promise((res) => c.on("exit", (code) => res(code))), kill: () => c.kill("SIGKILL") };
  let buf = "";
  c.stdout.on("data", (d: Buffer) => {
    p.out += d.toString();
    buf += d.toString();
    let i = buf.indexOf("\n");
    while (i >= 0) {
      onLine?.(buf.slice(0, i));
      buf = buf.slice(i + 1);
      i = buf.indexOf("\n");
    }
  });
  c.stderr.on("data", (d: Buffer) => {
    p.out += d.toString();
  });
  return p;
}

const sleep = (ms: number): Promise<void> => new Promise((res) => setTimeout(res, ms));

function parse(name: string): { mode: string; threads: number; batch: number; prio: number; infer: number } {
  if (name === "idle") return { mode: "idle", threads: 0, batch: 0, prio: 19, infer: 0 };
  const m = /^(bg|del|one|onedel)-t(\d+)-b(\d+)(?:-p(\d+))?(?:-i(\d+))?$/.exec(name);
  if (m === null) throw new Error(`bad condition ${name}`);
  return { mode: m[1] as string, threads: Number(m[2]), batch: Number(m[3]), prio: m[4] === undefined ? 19 : Number(m[4]), infer: m[5] === undefined ? 8 : Number(m[5]) };
}

interface Stat {
  n: number;
  p50: number | null;
  p95: number | null;
  p99: number | null;
  max: number | null;
  over500: number;
  errors: number;
}

function stats(xs: number[], errors: number): Stat {
  return { n: xs.length, p50: pct(xs, 50), p95: pct(xs, 95), p99: pct(xs, 99), max: xs.length ? Math.max(...xs) : null, over500: xs.filter((x) => x > 500).length, errors };
}

const allRows: Array<Record<string, unknown>> = [];

/** Embedding job's vectors per second: separate writer, or the one-process job. */
function writerRate(r: Record<string, unknown>): number | null {
  const ws = r.writerSummary as { vectorsPerS?: number } | null;
  if (ws?.vectorsPerS !== undefined) return ws.vectorsPerS;
  const inproc = (r.query as { writer?: { vectors: number; wallMs: number } | null }).writer;
  if (inproc && inproc.wallMs > 0) return Math.round((inproc.vectors / inproc.wallMs) * 100000) / 100;
  return null;
}

for (let rep = 1; rep <= repeats; rep++) {
  for (const name of conditions) {
    const c = parse(name);
    const stopFile = join(work, `stop-${rep}-${name}`);
    const la = loadavgStr();
    let writer: Proc | null = null;
    let writerReady: Record<string, unknown> | null = null;
    let writerSummary: Record<string, unknown> | null = null;
    let batches = 0;
    if (c.mode === "bg" || c.mode === "del") {
      let ready: () => void = () => {};
      const readyP = new Promise<void>((res) => {
        ready = res;
      });
      writer = start([join(here, "s8-writer.ts"), "--db", dbPath, "--models-dir", modelsDir, "--threads", String(c.threads), "--batch", String(c.batch), "--delete-frac", c.mode === "del" ? "0.25" : "0", "--priority", String(c.prio), "--infer-batch", String(c.infer), "--seed", String(rep * 100 + conditions.indexOf(name)), "--stop-file", stopFile], (l) => {
        if (!l.startsWith("S8W ")) return;
        const o = JSON.parse(l.slice(4)) as Record<string, unknown>;
        if (o.ev === "ready") {
          writerReady = o;
          ready();
        } else if (o.ev === "summary") writerSummary = o;
        else if (o.ev === "batch") batches++;
      });
      await Promise.race([readyP, sleep(120000)]);
      await sleep(3000); // the job is embedding when queries start
    }
    const qArgs = [join(here, "s8-query.ts"), "--db", dbPath, "--models-dir", modelsDir, "--rounds", rounds, "--duration-s", durationS];
    if (coverCommit && c.mode !== "idle") qArgs.push("--min-added", String(c.batch), "--max-s", "400");
    if (c.mode === "one" || c.mode === "onedel") qArgs.push("--inproc-threads", String(c.threads), "--inproc-batch", String(c.batch), "--inproc-delete-frac", c.mode === "onedel" ? "0.25" : "0", "--inproc-infer-batch", String(c.infer));
    const q = start(qArgs);
    const qCode = await q.code;
    let wCode: number | null = null;
    if (writer !== null) {
      writeFileSync(stopFile, "stop");
      const done = await Promise.race([writer.code, sleep(180000).then(() => "timeout" as const)]);
      if (done === "timeout") {
        writer.kill();
        wCode = -1;
      } else wCode = done;
    }
    const m = /=====S8-QUERY-BEGIN=====\n(.*)\n=====S8-QUERY-END=====/.exec(q.out);
    const res = m ? (JSON.parse(m[1] as string) as { samples: Array<{ kind: string; ms: number; err?: string; startDelayMs: number; embedMs?: number; refreshMs?: number; scanMs?: number; rescoreMs?: number }>; [k: string]: unknown }) : null;
    const byKind: Record<string, Stat> = {};
    const parts: Record<string, Stat> = {};
    if (res !== null) {
      for (const kind of [...new Set(res.samples.map((s) => s.kind))]) {
        const ss = res.samples.filter((s) => s.kind === kind);
        byKind[kind] = stats(ss.filter((s) => s.err === undefined).map((s) => s.ms), ss.filter((s) => s.err !== undefined).length);
      }
      const sem = res.samples.filter((s) => s.kind === "semantic" && s.err === undefined);
      for (const p of ["embedMs", "refreshMs", "scanMs", "rescoreMs", "startDelayMs"] as const) parts[p] = stats(sem.map((s) => (s[p] as number) ?? 0), 0);
      parts.kwStartDelayMs = stats(res.samples.filter((s) => s.kind !== "semantic").map((s) => s.startDelayMs), 0);
    }
    const walPath = `${dbPath}-wal`;
    const row = {
      label,
      repeat: rep,
      condition: name,
      ...c,
      loadavgBefore: la,
      queryExit: qCode,
      writerExit: wCode,
      writerReady,
      writerSummary,
      writerBatches: batches,
      byKind,
      semanticParts: parts,
      walBytesAfter: existsSync(walPath) ? statSync(walPath).size : 0,
      dbBytesAfter: statSync(dbPath).size,
      query: res === null ? { raw: q.out.slice(-4000) } : { ...res, samples: undefined },
      samples: res?.samples.map((s) => [s.kind, s.ms, s.err ?? null]),
    };
    allRows.push(row);
    line(`=====S8-COND-BEGIN ${name} rep=${rep}=====`);
    line(JSON.stringify(row));
    line("=====S8-COND-END=====");
    if (writer !== null && wCode !== 0) line(`writer output tail: ${writer.out.slice(-2000)}`);
  }
}

const summary = {
  label,
  platform: `${platform()}-${process.arch}`,
  osRelease: release(),
  cpus: cpus().length,
  cpuModel: cpus()[0]?.model ?? null,
  memGB: Math.round(totalmem() / 1073741824),
  node: process.version,
  sqlite: process.versions.sqlite,
  table: allRows.map((r) => {
    const bk = r.byKind as Record<string, Stat>;
    return {
      cond: r.condition,
      rep: r.repeat,
      la: r.loadavgBefore,
      ...Object.fromEntries(Object.entries(bk).map(([k, s]) => [k, `${s.p50?.toFixed(1)}/${s.p95?.toFixed(1)}/${s.p99?.toFixed(1)} max ${s.max?.toFixed(1)} >500:${s.over500} err:${s.errors}`])),
      wvps: writerRate(r),
    };
  }),
};
line("=====S8-SUMMARY-BEGIN=====");
line(JSON.stringify(summary));
line("=====S8-SUMMARY-END=====");
rmSync(work, { recursive: true, force: true });
