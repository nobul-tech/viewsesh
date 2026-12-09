// Spike 7141-67 S8 probe: does an embedding loop in the same process let
// timers run? Loads granite-97m, then embeds 8 synthetic texts per call in a
// loop for --seconds, awaiting each call; a 100 ms timer is armed at the
// start. Reports when the timer fired and how many embed calls ran first.
// --yield adds `await setImmediate` after each call.
//
// Usage: node s8-starve.ts --models-dir <dir> [--threads 1] [--seconds 20]
//          [--yield] [--tokens 128]
// Throwaway spike code, never merged.
import { join } from "node:path";
import { loadModel } from "../embed.ts";
import { arg, makePool, nowMs } from "./s8-lib.ts";

const modelsDir = arg("--models-dir");
const threads = Number(arg("--threads", "1"));
const seconds = Number(arg("--seconds", "20"));
const tokens = Number(arg("--tokens", "128"));
const doYield = process.argv.includes("--yield");
const m = await loadModel("granite-97m-multilingual-r2", join(modelsDir, "granite-97m-multilingual-r2"), { numThreads: threads });
const pool = makePool(9);
const texts = Array.from({ length: 8 }, (_, i) => `${pool[i]} ${pool[i + 8]} ${pool[i + 16]}`);
let calls = 0;
let firedAt: number | null = null;
let callsBeforeFire: number | null = null;
const t0 = nowMs();
setTimeout(() => {
  firedAt = nowMs() - t0;
  callsBeforeFire = calls;
}, 100);
while (nowMs() - t0 < seconds * 1000) {
  await m.embed(texts, tokens);
  calls++;
  if (doYield) await new Promise<void>((res) => setImmediate(res));
}
const loopEnd = nowMs() - t0;
// Let the timer fire if it has not.
await new Promise<void>((res) => setTimeout(res, 0));
const out = { threads, tokens, yield: doYield, seconds, calls, loopEndMs: Math.round(loopEnd), timerDueMs: 100, timerFiredMs: firedAt === null ? null : Math.round(firedAt), callsBeforeTimer: callsBeforeFire, msPerCall: Math.round(loopEnd / calls) };
process.stdout.write(`S8-STARVE ${JSON.stringify(out)}\n`);
process.exit(0);
