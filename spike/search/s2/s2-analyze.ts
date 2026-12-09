// S2 analysis (scratch, throwaway): parse S2-CELL / S2-PROC lines from the
// Mac logs and the runner job logs, aggregate over repeats (median, range),
// and project build times. Usage: node s2-analyze.ts <log>... > tables.log
import { readFileSync } from "node:fs";

interface Cell {
  label: string;
  model: string;
  threads: number;
  seq: string;
  batch: number;
  embPerSec: number;
  tokPerSec: number;
  meanLen: number;
  realTokens: number;
  paddedTokens: number;
  cpuPerWall: number;
  rssMB: number;
  batches: number;
  embeddings: number;
}
interface Proc {
  label: string;
  model: string;
  threads: number;
  loadMs: number;
  maxRssMB: number;
  rssAfterLoadMB: number;
  cpus: number;
  cpuModel: string;
  loadavgBefore: number[];
  ortThreads: number | null;
}

const cells: Cell[] = [];
const procs: Proc[] = [];
for (const f of process.argv.slice(2)) {
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const i = line.indexOf("S2-CELL {");
    const j = line.indexOf("S2-PROC {");
    if (i >= 0) cells.push(JSON.parse(line.slice(i + 8)) as Cell);
    else if (j >= 0) procs.push(JSON.parse(line.slice(j + 8)) as Proc);
  }
}
const machine = (label: string): string => label.replace(/-?rep\d+$/, "");
const med = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? (s[m] as number) : ((s[m - 1] as number) + (s[m] as number)) / 2;
};
const r = (x: number, d = 1): string => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(d) : x.toFixed(d + 1));
const fmt = (xs: number[]): string => (xs.length === 1 ? r(xs[0] as number) : `${r(med(xs))} (${r(Math.min(...xs))}-${r(Math.max(...xs))})`);

function group<T>(xs: T[], key: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of xs) {
    const k = key(x);
    const g = m.get(k);
    if (g) g.push(x);
    else m.set(k, [x]);
  }
  return m;
}

const machines = [...new Set(cells.map((c) => machine(c.label)))];
const models = ["granite-97m-multilingual-r2", "granite-small-english-r2", "blink-8m"];
const seqs = ["64", "128", "256", "512", "mix"];
const batchesList = [1, 8, 32];

const out: string[] = [];
out.push(`cells ${cells.length}, procs ${procs.length}, machines ${machines.join(", ")}`);
const reps = group(procs, (p) => machine(p.label));
for (const [m, ps] of reps) out.push(`${m}: labels ${[...new Set(ps.map((p) => p.label))].join(" ")}; cpu ${ps[0]?.cpuModel} x${ps[0]?.cpus}; loadavg1 before runs ${ps.map((p) => p.loadavgBefore[0]).join(",")}`);

out.push("\n## Throughput: embeddings per second, median (range) over repeats; tokens/s at batch 8 in last column");
out.push("| Machine | Model | Thr | Seq | b1 emb/s | b8 emb/s | b32 emb/s | b8 tok/s | mean len | cpu/wall b8 |");
out.push("|---|---|---:|---|---:|---:|---:|---:|---:|---:|");
const byKey = group(cells, (c) => `${machine(c.label)}|${c.model}|${c.threads}|${c.seq}|${c.batch}`);
for (const mc of machines)
  for (const mo of models)
    for (const t of [1, 4])
      for (const s of seqs) {
        const row = batchesList.map((b) => byKey.get(`${mc}|${mo}|${t}|${s}|${b}`) ?? []);
        if (row.every((x) => x.length === 0)) continue;
        const b8 = row[1] ?? [];
        out.push(`| ${mc} | ${mo} | ${t} | ${s} | ${row.map((x) => (x.length ? fmt(x.map((c) => c.embPerSec)) : "-")).join(" | ")} | ${b8.length ? fmt(b8.map((c) => c.tokPerSec)) : "-"} | ${b8[0]?.meanLen ?? "-"} | ${b8.length ? r(med(b8.map((c) => c.cpuPerWall))) : "-"} |`);
      }

out.push("\n## Load time and memory per process: median (range)");
out.push("| Machine | Model | Thr | load ms | RSS after load MB | peak RSS MB | n |");
out.push("|---|---|---:|---:|---:|---:|---:|");
const byProc = group(procs, (p) => `${machine(p.label)}|${p.model}|${p.threads}`);
for (const mc of machines)
  for (const mo of models)
    for (const t of [1, 4]) {
      const ps = byProc.get(`${mc}|${mo}|${t}`);
      if (!ps) continue;
      out.push(`| ${mc} | ${mo} | ${t} | ${fmt(ps.map((p) => p.loadMs))} | ${fmt(ps.map((p) => p.rssAfterLoadMB))} | ${fmt(ps.map((p) => p.maxRssMB))} | ${ps.length} |`);
    }

// Projections from the mix rate at the best batch size (median over repeats).
// Vectors: S6 note section 6 (whole text to 512 tokens, else 256-token windows).
const VEC: Record<string, { corpus: [number, number]; perGB: [number, number] }> = {
  "granite-97m-multilingual-r2": { corpus: [75430, 83678], perGB: [75430 / 2.16, 83678 / 2.16] },
  "granite-small-english-r2": { corpus: [79772, 88495], perGB: [79772 / 2.16, 88495 / 2.16] },
  "blink-8m": { corpus: [75430, 83678], perGB: [75430 / 2.16, 83678 / 2.16] },
};
const h = (vectors: number, rate: number): number => vectors / rate / 3600;
const hr = (x: number): string => (x < 1 ? `${Math.round(x * 60)} min` : x < 10 ? `${x.toFixed(1)} h` : `${Math.round(x)} h`);
out.push("\n## Projected first build (NL text only, S6 chunking): mix rate at the best batch size");
out.push("| Machine | Model | Thr | best batch | mix emb/s | corpus 2.16 GB | 10 GB | 50 GB | 300 GB |");
out.push("|---|---|---:|---:|---:|---:|---:|---:|---:|");
const proj: Record<string, unknown>[] = [];
for (const mc of machines)
  for (const mo of models)
    for (const t of [1, 4]) {
      let best = 0;
      let bestB = 0;
      for (const b of batchesList) {
        const xs = byKey.get(`${mc}|${mo}|${t}|mix|${b}`);
        if (!xs) continue;
        const v = med(xs.map((c) => c.embPerSec));
        if (v > best) {
          best = v;
          bestB = b;
        }
      }
      if (best === 0) continue;
      const v = VEC[mo] as { corpus: [number, number]; perGB: [number, number] };
      const span = (lo: number, hi: number): string => `${hr(h(lo, best))} to ${hr(h(hi, best))}`;
      out.push(`| ${mc} | ${mo} | ${t} | ${bestB} | ${r(best)} | ${span(v.corpus[0], v.corpus[1])} | ${span(v.perGB[0] * 10, v.perGB[1] * 10)} | ${span(v.perGB[0] * 50, v.perGB[1] * 50)} | ${span(v.perGB[0] * 300, v.perGB[1] * 300)} |`);
      proj.push({ machine: mc, model: mo, threads: t, bestBatch: bestB, mixEmbPerSec: best });
    }
out.push("\nPROJ-JSON " + JSON.stringify(proj));

// Policy rows: batch 1 (one text per inference: the int8 granite files'
// DynamicQuantizeLinear makes a vector depend on its batch-mates, S4/S5).
out.push("\n## Projected first build at batch 1 (policy): NL text only; x11.2 if tool output and tool-call arguments are embedded too");
out.push("| Machine | Model | Thr | b1 mix emb/s | b1 tok/s | corpus 2.16 GB | 10 GB | 50 GB | 300 GB | 10 GB with tool text |");
out.push("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|");
const TOOL = (1463001 + 13143986 + 1804535) / 1463001;
for (const mc of machines)
  for (const mo of models)
    for (const t of [1, 4]) {
      const xs = byKey.get(`${mc}|${mo}|${t}|mix|1`);
      if (!xs) continue;
      const rate = med(xs.map((c) => c.embPerSec));
      const tok = med(xs.map((c) => c.tokPerSec));
      const v = VEC[mo] as { corpus: [number, number]; perGB: [number, number] };
      const span = (lo: number, hi: number): string => `${hr(h(lo, rate))} to ${hr(h(hi, rate))}`;
      out.push(`| ${mc} | ${mo} | ${t} | ${fmt(xs.map((c) => c.embPerSec))} | ${r(tok)} | ${span(v.corpus[0], v.corpus[1])} | ${span(v.perGB[0] * 10, v.perGB[1] * 10)} | ${span(v.perGB[0] * 50, v.perGB[1] * 50)} | ${span(v.perGB[0] * 300, v.perGB[1] * 300)} | ${span(v.perGB[0] * 10 * TOOL, v.perGB[1] * 10 * TOOL)} |`);
    }
out.push(`tool multiplier ${TOOL.toFixed(2)}; tool output only ${((1463001 + 13143986) / 1463001).toFixed(2)}`);

// Batch-1 rows at fixed lengths, 4-thread gain.
out.push("\n## Batch 1, 4-thread gain over 1 thread (median emb/s ratio)");
out.push("| Machine | Model | 64 | 128 | 256 | 512 | mix |");
out.push("|---|---|---:|---:|---:|---:|---:|");
for (const mc of machines)
  for (const mo of models.slice(0, 2)) {
    const g = seqs.map((s) => {
      const a1 = byKey.get(`${mc}|${mo}|1|${s}|1`);
      const a4 = byKey.get(`${mc}|${mo}|4|${s}|1`);
      return a1 && a4 ? (med(a4.map((c) => c.embPerSec)) / med(a1.map((c) => c.embPerSec))).toFixed(2) : "-";
    });
    out.push(`| ${mc} | ${mo} | ${g.join(" | ")} |`);
  }
process.stdout.write(`${out.join("\n")}\n`);
