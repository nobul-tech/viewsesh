// Spike 7141-67, S5: compare s5-bitid.ts outputs. Reads any number of log
// files (local stdout captures or `gh run view --log` / job-log downloads,
// whose line prefixes it skips), groups the vectors by model, run, config
// and text, and prints JSON with:
//   - within each run: each config against "alone" of the same run
//   - across runs: each run's every config against the reference run's
//     same config (default reference: the first run read)
// For each comparison: texts compared, identical float32 / int8 / binary
// codes, and over the differing vectors the largest absolute difference and
// the largest difference in units in the last place (ULP).
//
// Usage: node s5-compare.ts [--ref <label substring>] <log>...
// Throwaway spike code, never merged.
import { readFileSync } from "node:fs";

export interface Vec {
  f: string;
  i8: string;
  bin: string;
  b64: string | null;
}

export interface Run {
  key: string;
  head: Record<string, unknown>;
  configs: Map<string, Vec[]>;
}

export function parseLogs(files: string[]): Map<string, Run[]> {
  const byModel = new Map<string, Run[]>();
  for (const file of files) {
    let cur: Run | null = null;
    // Electron's main process can write its own line into the middle of a
    // relayed utility-process line ("...<hash>electron-main: utility exit 0"
    // then the rest of the line). Rejoin such a line before parsing; in a
    // GitHub job log the continuation carries a timestamp prefix to drop.
    let pending = "";
    for (const raw of readFileSync(file, "utf8").split("\n")) {
      let line = raw.replace(/\r$/, "");
      if (pending !== "") {
        line = pending + line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /, "");
        pending = "";
      }
      const cut = line.indexOf("electron-main:");
      if (cut > 0 && line.includes("S5V\t") && line.indexOf("S5V\t") < cut) {
        pending = line.slice(0, cut);
        continue;
      }
      const h = line.indexOf("=====S5-HEAD===== ");
      if (h >= 0) {
        const head = JSON.parse(line.slice(h + 18)) as Record<string, unknown>;
        const key = `${head.label}|${head.runtime}|t${head.threads}`;
        cur = { key, head, configs: new Map() };
        const list = byModel.get(String(head.model)) ?? [];
        list.push(cur);
        byModel.set(String(head.model), list);
        continue;
      }
      const v = line.indexOf("S5V\t");
      if (v >= 0 && cur !== null) {
        const [, model, config, idx, f, i8, bin, b64] = line.slice(v).split("\t");
        if (model !== cur.head.model) throw new Error(`${file}: S5V for ${model} inside a ${cur.head.model} block`);
        const list = cur.configs.get(config as string) ?? [];
        list[Number(idx)] = { f: f as string, i8: i8 as string, bin: bin as string, b64: b64 === "-" || b64 === undefined ? null : b64 };
        cur.configs.set(config as string, list);
      }
      if (line.includes("=====S5-END=====")) cur = null;
    }
  }
  return byModel;
}

export function decode(b64: string): Float32Array {
  const b = Buffer.from(b64, "base64");
  const out = new Float32Array(b.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = b.readFloatLE(i * 4);
  return out;
}

/** Float32 as a signed integer whose order matches the float order. */
function ordered(x: number): number {
  const b = new DataView(new ArrayBuffer(4));
  b.setFloat32(0, x);
  const i = b.getInt32(0);
  return i < 0 ? -(i & 0x7fffffff) : i;
}

export function vectorOf(run: Run, config: string, i: number): Float32Array | null {
  const v = run.configs.get(config)?.[i];
  if (v === undefined) return null;
  if (v.b64 !== null) return decode(v.b64);
  const a = run.configs.get("alone")?.[i];
  if (a !== undefined && a.f === v.f && a.b64 !== null) return decode(a.b64);
  return null;
}

export interface Cmp {
  texts: number;
  f32Same: number;
  int8Same: number;
  binSame: number;
  maxAbs: number;
  maxUlp: number;
  /** Differing float32 components, over all differing vectors. */
  diffComponents: number;
  components: number;
  binBitsDiffer: number;
  int8MaxStep: number;
  unrecoverable: number;
}

function int8Of(v: Float32Array): Int8Array {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += (v[i] as number) * (v[i] as number);
  const n = Math.sqrt(s);
  const u = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) u[i] = n > 0 ? (v[i] as number) / n : 0;
  let m = 0;
  for (let i = 0; i < u.length; i++) m = Math.max(m, Math.abs(u[i] as number));
  const out = new Int8Array(u.length);
  for (let i = 0; i < u.length; i++) out[i] = m === 0 ? 0 : Math.max(-127, Math.min(127, Math.round(((u[i] as number) * 127) / m)));
  return out;
}

export function compare(a: Run, ca: string, b: Run, cb: string): Cmp | null {
  const la = a.configs.get(ca);
  const lb = b.configs.get(cb);
  if (la === undefined || lb === undefined) return null;
  const c: Cmp = { texts: 0, f32Same: 0, int8Same: 0, binSame: 0, maxAbs: 0, maxUlp: 0, diffComponents: 0, components: 0, binBitsDiffer: 0, int8MaxStep: 0, unrecoverable: 0 };
  const n = Math.min(la.length, lb.length);
  for (let i = 0; i < n; i++) {
    const x = la[i];
    const y = lb[i];
    if (x === undefined || y === undefined) continue;
    c.texts++;
    if (x.f === y.f) c.f32Same++;
    if (x.i8 === y.i8) c.int8Same++;
    if (x.bin === y.bin) c.binSame++;
    if (x.f === y.f) continue;
    const vx = vectorOf(a, ca, i);
    const vy = vectorOf(b, cb, i);
    if (vx === null || vy === null) {
      c.unrecoverable++;
      continue;
    }
    const qx = int8Of(vx);
    const qy = int8Of(vy);
    for (let d = 0; d < vx.length; d++) {
      const p = vx[d] as number;
      const q = vy[d] as number;
      c.components++;
      if (p !== q) c.diffComponents++;
      c.maxAbs = Math.max(c.maxAbs, Math.abs(p - q));
      c.maxUlp = Math.max(c.maxUlp, Math.abs(ordered(p) - ordered(q)));
      if (p > 0 !== q > 0) c.binBitsDiffer++;
      c.int8MaxStep = Math.max(c.int8MaxStep, Math.abs((qx[d] as number) - (qy[d] as number)));
    }
  }
  return c;
}

if (process.argv[1]?.endsWith("s5-compare.ts")) {
  const argv = process.argv.slice(2);
  let ref = "";
  const files: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--help") {
      process.stdout.write("Usage: node s5-compare.ts [--ref <label substring>] <log>...\n");
      process.exit(0);
    }
    if (argv[i] === "--ref") ref = argv[++i] ?? "";
    else files.push(argv[i] as string);
  }
  const byModel = parseLogs(files);
  const out: Record<string, unknown> = {};
  for (const [model, runs] of byModel) {
    const r0 = runs.find((r) => ref === "" || r.key.includes(ref)) ?? runs[0];
    if (r0 === undefined) continue;
    const textsets = [...new Set(runs.map((r) => String(r.head.textsetSha)))];
    const within: Record<string, unknown> = {};
    const across: Record<string, unknown> = {};
    for (const r of runs) {
      for (const cfg of r.configs.keys()) {
        if (cfg !== "alone") within[`${r.key} ${cfg}~alone`] = compare(r, cfg, r, "alone");
        if (r !== r0) across[`${r.key} ${cfg}~ref ${cfg}`] = compare(r, cfg, r0, cfg);
      }
    }
    out[model] = { reference: r0.key, runs: runs.map((r) => r.key), textsets, within, across };
  }
  process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
}
