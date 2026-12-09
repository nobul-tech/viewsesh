// Spike 7141-67, S5: cosine similarity of each config's vectors to "alone"
// in the same run, per model and run: min, median, max, and the texts'
// token counts at the minimum. Usage: node s5-cosine.ts <log>...
// Throwaway spike code, never merged.
import { parseLogs, vectorOf } from "./s5-compare.ts";

function cos(a: Float32Array, b: Float32Array): number {
  let d = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    d += (a[i] as number) * (b[i] as number);
    na += (a[i] as number) ** 2;
    nb += (b[i] as number) ** 2;
  }
  return d / Math.sqrt(na * nb);
}

const byModel = parseLogs(process.argv.slice(2));
const out: Record<string, unknown> = {};
for (const [model, runs] of byModel) {
  for (const r of runs) {
    for (const cfg of r.configs.keys()) {
      if (cfg === "alone") continue;
      const n = r.configs.get(cfg)?.length ?? 0;
      const cs: { c: number; i: number }[] = [];
      for (let i = 0; i < n; i++) {
        const a = vectorOf(r, "alone", i);
        const b = vectorOf(r, cfg, i);
        if (a !== null && b !== null) cs.push({ c: cos(a, b), i });
      }
      cs.sort((x, y) => x.c - y.c);
      const tokens = r.head.tokens as number[];
      out[`${model} ${r.key} ${cfg}`] = {
        n: cs.length,
        min: cs[0]?.c,
        p10: cs[Math.floor(cs.length * 0.1)]?.c,
        median: cs[Math.floor(cs.length / 2)]?.c,
        max: cs[cs.length - 1]?.c,
        minTextTokens: cs[0] === undefined ? null : tokens[cs[0].i],
        worst5: cs.slice(0, 5).map((x) => ({ i: x.i, tokens: tokens[x.i], cos: x.c })),
      };
    }
  }
}
process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);
