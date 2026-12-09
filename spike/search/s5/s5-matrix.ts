// Spike 7141-67, S5: identity matrix over s5-bitid.ts outputs. For each
// model, one row per run (runner label, runtime, threads): per config, the
// count of float32 / int8 / binary codes identical to the reference run's
// same config and text, and the count identical to the same run's "alone"
// vector of the same text. Prints Markdown tables; --json writes the detail.
//
// Usage: node s5-matrix.ts --ref <label substring> [--json <file>] <log>...
// Throwaway spike code, never merged.
import { writeFileSync } from "node:fs";
import { compare, parseLogs } from "./s5-compare.ts";

const argv = process.argv.slice(2);
let ref = "";
let jsonOut = "";
const files: string[] = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--ref") ref = argv[++i] ?? "";
  else if (argv[i] === "--json") jsonOut = argv[++i] ?? "";
  else files.push(argv[i] as string);
}
const CONFIGS = ["alone", "alone-again", "batch8", "padded", "dup2"];
const byModel = parseLogs(files);
const json: Record<string, unknown> = {};
for (const [model, runs] of byModel) {
  const r0 = runs.find((r) => r.key.includes(ref)) ?? runs[0];
  if (r0 === undefined) continue;
  const textsets = [...new Set(runs.map((r) => String(r.head.textsetSha)))];
  process.stdout.write(`\n### ${model}\n\nreference: ${r0.key}; runs ${runs.length}; text sets ${textsets.length} (${textsets.map((t) => t.slice(0, 12)).join(", ")})\n\n`);
  process.stdout.write(`| Run | ${CONFIGS.map((c) => `${c} f32/int8/bin = ref`).join(" | ")} | ${CONFIGS.slice(1).map((c) => `${c} f32 = own alone`).join(" | ")} |\n`);
  process.stdout.write(`|---|${CONFIGS.map(() => "---").join("|")}|${CONFIGS.slice(1).map(() => "---").join("|")}|\n`);
  const rows: Record<string, unknown>[] = [];
  let worst = { maxAbs: 0, maxUlp: 0 };
  for (const r of runs) {
    const cells: string[] = [];
    const own: string[] = [];
    const row: Record<string, unknown> = { key: r.key, cpuModel: r.head.cpuModel, osRelease: r.head.osRelease, node: r.head.node, electron: r.head.electron, v8: r.head.v8, stats: r.head.stats };
    for (const c of CONFIGS) {
      const x = compare(r, c, r0, c);
      row[`${c}~ref`] = x;
      cells.push(x === null ? "n/a" : `${x.f32Same}/${x.int8Same}/${x.binSame} of ${x.texts}`);
      if (x !== null) worst = { maxAbs: Math.max(worst.maxAbs, x.maxAbs), maxUlp: Math.max(worst.maxUlp, x.maxUlp) };
      if (c !== "alone") {
        const y = compare(r, c, r, "alone");
        row[`${c}~alone`] = y;
        own.push(y === null ? "n/a" : `${y.f32Same} of ${y.texts}`);
      }
    }
    rows.push(row);
    process.stdout.write(`| ${r.key} | ${cells.join(" | ")} | ${own.join(" | ")} |\n`);
  }
  process.stdout.write(`\nlargest difference from the reference's same config: abs ${worst.maxAbs}, ULP ${worst.maxUlp}\n`);
  json[model] = { reference: r0.key, textsets, rows, worst };
}
if (jsonOut !== "") writeFileSync(jsonOut, `${JSON.stringify(json, null, 1)}\n`);
