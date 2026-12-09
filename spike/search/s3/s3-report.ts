// Spike 7141-67 S3: summarise s3-runner.ts logs. Reads one or more logs,
// takes every S3-BUILD and S3-QUERY block, and prints Markdown tables:
// build and size per count; cold start per count and variant (median and
// range over processes); warm p50 and p95 per stage (all warm queries of all
// processes) with the range of per-process p50s; a linear fit of the warm
// total (k = 400) against the vector count, and where it crosses 500 ms.
//
// Usage: node s3-report.ts <log>... [--json <out.json>]
// Throwaway spike code, never merged.
import { readFileSync, writeFileSync } from "node:fs";
import { median, percentile } from "./s3-kernels.ts";

interface PerK {
  k: number;
  fetchMs: number;
  scoreMs: number;
  totalMs: number;
  topHash: string;
}
interface Q {
  i: number;
  tokens: number;
  embedMs: number;
  codeMs: number;
  readMs: number;
  scanMs: number;
  selectMs: number;
  scanStageMs: number;
  perK: PerK[];
}
interface QueryBlock {
  label: string;
  nVec: number;
  mode: string;
  workers: number;
  loadavg: number[];
  permission: boolean;
  coldStartMs: number;
  modelLoadMs: number;
  setupMs: number;
  memory: { rss: number; maxRSSkB: number };
  queries: Q[];
  node: string;
  platform: string;
  cpuModel: string;
}
interface BuildBlock {
  count: number;
  fileBytes: number;
  tables: Array<{ name: string; bytes: number }>;
  genMs: number;
  insertMs: number;
  totalMs: number;
}

const argv = process.argv.slice(2);
let jsonOut = "";
const logs: string[] = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--json") jsonOut = argv[++i] as string;
  else if (argv[i] === "--help") {
    process.stdout.write("Usage: node s3-report.ts <log>... [--json <out.json>]\n");
    process.exit(0);
  } else logs.push(argv[i] as string);
}

const builds: BuildBlock[] = [];
const qs: QueryBlock[] = [];
const loads: number[] = [];
for (const f of logs) {
  const text = readFileSync(f, "utf8").replace(/\r/g, "");
  for (const m of text.matchAll(/=====S3-BUILD-BEGIN=====\n(.*)\n=====S3-BUILD-END=====/g)) builds.push(JSON.parse(m[1] as string));
  for (const m of text.matchAll(/=====S3-QUERY-BEGIN=====\n(.*)\n=====S3-QUERY-END=====/g)) qs.push(JSON.parse(m[1] as string));
  for (const m of text.matchAll(/loadavg-before ([0-9.]+)/g)) loads.push(Number(m[1]));
}

const variantOf = (q: QueryBlock): string => `${q.workers > 0 ? "4w" : "1t"}-${q.mode}`;
const counts = [...new Set(qs.map((q) => q.nVec))].sort((a, b) => a - b);
const variants = ["1t-read", "1t-resident", "4w-read", "4w-resident"].filter((v) => qs.some((q) => variantOf(q) === v));
const r0 = (x: number): string => (Number.isFinite(x) ? (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)) : "-");
const mb = (b: number): string => (b / 1e6).toFixed(1);
const out: Record<string, unknown> = {};
const p = (s: string): void => {
  process.stdout.write(`${s}\n`);
};

if (qs.length > 0) {
  const q0 = qs[0] as QueryBlock;
  p(`Machine: ${q0.platform}, ${q0.cpuModel}, Node ${q0.node}; ${qs.length} query processes; one-minute load average before each: ${loads.length > 0 ? `${r0(Math.min(...loads))} to ${r0(Math.max(...loads))}, median ${r0(median(loads))}` : "not recorded"}.`);
  p("");
}

// Hash agreement: every process of a count must return the same top 50 per query and k.
const disagreements: string[] = [];
for (const n of counts) {
  const ref = new Map<string, string>();
  for (const q of qs.filter((x) => x.nVec === n)) {
    for (const r of q.queries) {
      for (const k of r.perK) {
        const key = `${r.i}:${k.k}`;
        const h = ref.get(key);
        if (h === undefined) ref.set(key, k.topHash);
        else if (h !== k.topHash) disagreements.push(`${n} ${key} ${q.label}`);
      }
    }
  }
}
p(`Top-50 agreement across all processes and variants of a count: ${disagreements.length === 0 ? "all equal" : `${disagreements.length} differences`}.`);
out.disagreements = disagreements;
p("");

p("| Vectors | File MB | code_block MB | vec_i8 MB | Bytes per vector | Generate ms | Insert ms | Build ms |");
p("|--------:|--------:|--------------:|----------:|-----------------:|------------:|----------:|---------:|");
for (const b of builds.sort((x, y) => x.count - y.count)) {
  const t = (name: string): number => b.tables.find((x) => x.name === name)?.bytes ?? 0;
  p(`| ${b.count.toLocaleString("en")} | ${mb(b.fileBytes)} | ${mb(t("code_block"))} | ${mb(t("vec_i8"))} | ${(b.fileBytes / b.count).toFixed(1)} | ${b.genMs} | ${b.insertMs} | ${b.totalMs} |`);
}
p("");

p("Cold start: process start to ready (model loaded, database open, codes loaded or workers ready), and to the first query's top 50 (k = 400); median (range) over processes.");
p("");
p("| Vectors | Variant | Model load ms | Setup ms | Ready ms | First query ms | Ready + first query ms | RSS MB |");
p("|--------:|---------|--------------:|---------:|---------:|---------------:|-----------------------:|-------:|");
const coldRows: unknown[] = [];
for (const n of counts) {
  for (const v of variants) {
    const ps = qs.filter((q) => q.nVec === n && variantOf(q) === v);
    if (ps.length === 0) continue;
    const first = ps.map((q) => (q.queries[0] as Q).perK.find((k) => k.k === 400)?.totalMs ?? Number.NaN);
    const ready = ps.map((q) => q.coldStartMs);
    const both = ps.map((q, i) => q.coldStartMs + (first[i] as number));
    const fmt = (xs: number[]): string => `${r0(median(xs))} (${r0(Math.min(...xs))}-${r0(Math.max(...xs))})`;
    p(`| ${n.toLocaleString("en")} | ${v} | ${fmt(ps.map((q) => q.modelLoadMs))} | ${fmt(ps.map((q) => q.setupMs))} | ${fmt(ready)} | ${fmt(first)} | ${fmt(both)} | ${mb(median(ps.map((q) => q.memory.rss)))} |`);
    coldRows.push({ n, v, ready: median(ready), first: median(first), both: median(both), rss: median(ps.map((q) => q.memory.rss)) });
  }
}
out.cold = coldRows;
p("");

p("Warm queries (all but each process's first): p50 / p95 in ms over every warm query of every process; in brackets the range of the per-process p50 of the total, then the number of warm queries at that depth.");
p("");
p("| Vectors | Variant | Embed | Read | Scan | Select | Scan stage | Fetch k=100/400/1000 (p50) | Score k=1000 (p50) | Total k=100 | Total k=400 | Total k=1000 |");
p("|--------:|---------|------:|-----:|-----:|-------:|-----------:|------------------------:|-------------------:|------------:|------------:|-------------:|");
const warmRows: Array<{ n: number; v: string; p50: Record<number, number>; p95: Record<number, number>; scanStage50: number; scanStage95: number; embed50: number; embed95: number }> = [];
for (const n of counts) {
  for (const v of variants) {
    const ps = qs.filter((q) => q.nVec === n && variantOf(q) === v);
    if (ps.length === 0) continue;
    const warm = ps.flatMap((q) => q.queries.slice(1));
    const pp = (xs: number[]): string => `${r0(percentile(xs, 50))} / ${r0(percentile(xs, 95))}`;
    // A query carries one depth (or, in logs before the one-depth change,
    // all three); only queries that ran depth k count for k.
    const field = (rs: Q[], k: number, f: (x: PerK) => number): number[] =>
      rs.flatMap((r) => {
        const x = r.perK.find((y) => y.k === k);
        return x === undefined ? [] : [f(x)];
      });
    const tot = (k: number): number[] => field(warm, k, (x) => x.totalMs);
    const fetch = (k: number): number[] => field(warm, k, (x) => x.fetchMs);
    const perProc = (k: number): string => {
      const xs = ps.map((q) => median(field(q.queries.slice(1), k, (x) => x.totalMs)));
      return `[${r0(Math.min(...xs))}-${r0(Math.max(...xs))}] (${tot(k).length})`;
    };
    p(
      `| ${n.toLocaleString("en")} | ${v} | ${pp(warm.map((r) => r.embedMs))} | ${pp(warm.map((r) => r.readMs))} | ${pp(warm.map((r) => r.scanMs))} | ${pp(warm.map((r) => r.selectMs))} | ${pp(warm.map((r) => r.scanStageMs))} | ${r0(percentile(fetch(100), 50))} / ${r0(percentile(fetch(400), 50))} / ${r0(percentile(fetch(1000), 50))} | ${r0(percentile(field(warm, 1000, (x) => x.scoreMs), 50))} | ${pp(tot(100))} ${perProc(100)} | ${pp(tot(400))} ${perProc(400)} | ${pp(tot(1000))} ${perProc(1000)} |`,
    );
    warmRows.push({
      n,
      v,
      p50: { 100: percentile(tot(100), 50), 400: percentile(tot(400), 50), 1000: percentile(tot(1000), 50) },
      p95: { 100: percentile(tot(100), 95), 400: percentile(tot(400), 95), 1000: percentile(tot(1000), 95) },
      scanStage50: percentile(warm.map((r) => r.scanStageMs), 50),
      scanStage95: percentile(warm.map((r) => r.scanStageMs), 95),
      embed50: percentile(warm.map((r) => r.embedMs), 50),
      embed95: percentile(warm.map((r) => r.embedMs), 95),
    });
  }
}
out.warm = warmRows;
p("");

// Query embedding by query length, every warm query of every process.
{
  const warm = qs.flatMap((q) => q.queries.slice(1));
  const buckets = [...new Set(warm.map((r) => (r.tokens <= 8 ? 8 : r.tokens <= 16 ? 16 : 32)))].sort((a, b) => a - b);
  p("Query embedding (granite-97m, one thread), warm, by query length in model input tokens (two special tokens included): p50 / p95 ms (count).");
  p("");
  p("| Tokens | Embed p50 / p95 ms | Queries |");
  p("|-------:|-------------------:|--------:|");
  const rows: unknown[] = [];
  for (const b of buckets) {
    const xs = warm.filter((r) => (r.tokens <= 8 ? 8 : r.tokens <= 16 ? 16 : 32) === b).map((r) => r.embedMs);
    const ts = warm.filter((r) => (r.tokens <= 8 ? 8 : r.tokens <= 16 ? 16 : 32) === b).map((r) => r.tokens);
    p(`| ${Math.min(...ts)} to ${Math.max(...ts)} | ${r0(percentile(xs, 50))} / ${r0(percentile(xs, 95))} | ${xs.length} |`);
    rows.push({ bucket: b, p50: percentile(xs, 50), p95: percentile(xs, 95), n: xs.length });
  }
  out.embedByLength = rows;
  p("");
}

// Linear fit t = a + b * n over the counts, per variant; n at 500 ms.
function fit(xs: number[], ys: number[]): { a: number; b: number } {
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += ((xs[i] as number) - mx) * ((ys[i] as number) - my);
    sxx += ((xs[i] as number) - mx) ** 2;
  }
  const b = sxy / sxx;
  return { a: my - b * mx, b };
}
p("Linear fit of warm time against vectors (least squares over the counts): intercept ms + ns per vector; vectors at 500 ms; GB of transcript at 35,000 to 39,000 vectors per GB (S6).");
p("");
p("| Variant | Measure | Intercept ms | ns per vector | Vectors at 500 ms | GB at 500 ms |");
p("|---------|---------|-------------:|--------------:|------------------:|-------------:|");
const fits: unknown[] = [];
for (const v of variants) {
  const rows = warmRows.filter((r) => r.v === v);
  if (rows.length < 2) continue;
  const measures: Array<[string, (r: (typeof rows)[number]) => number]> = [
    ["scan stage p50", (r) => r.scanStage50],
    ["scan stage p95", (r) => r.scanStage95],
    ["total k=400 p50", (r) => r.p50[400] as number],
    ["total k=400 p95", (r) => r.p95[400] as number],
    ["total k=1000 p95", (r) => r.p95[1000] as number],
  ];
  for (const [name, f] of measures) {
    const { a, b } = fit(
      rows.map((r) => r.n),
      rows.map(f),
    );
    // b is ms per vector
    const nAt = b > 0 ? (500 - a) / b : Number.POSITIVE_INFINITY;
    p(`| ${v} | ${name} | ${r0(a)} | ${(b * 1e6).toFixed(1)} | ${Number.isFinite(nAt) ? Math.round(nAt).toLocaleString("en") : "-"} | ${Number.isFinite(nAt) ? `${(nAt / 39000).toFixed(0)} to ${(nAt / 35000).toFixed(0)}` : "-"} |`);
    fits.push({ v, name, a, nsPerVec: b * 1e6, nAt500: nAt });
  }
}
out.fits = fits;
if (jsonOut !== "") writeFileSync(jsonOut, JSON.stringify(out, null, 1));
