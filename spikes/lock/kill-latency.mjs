// Probe (spike 4647-1-lock): time from SIGKILL of a lock holder until another process
// takes the lock. This process is the tryer: it keeps one connection to the lock file
// and tries BEGIN EXCLUSIVE (busy timeout 0) every 1 ms (setTimeout(1)) after the kill.
// Per repetition it also times one failed try while the lock is held (heldTryMs), the
// kill call itself (killCallMs) and the first try after the kill (firstTryMs).
// On Windows, Node documents process.kill(pid, 'SIGKILL') as TerminateProcess-like
// ("unconditionally terminate").
// Usage: <tryer runtime> kill-latency.mjs <holder executable> [repetitions, default 20]
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const holderExec = process.argv[2];
const reps = Number(process.argv[3] ?? 20);
if (!holderExec || !Number.isInteger(reps) || reps < 1) {
  console.error("usage: kill-latency.mjs <holder executable> [repetitions]");
  process.exit(2);
}
const env = { ...process.env, ELECTRON_RUN_AS_NODE: "1" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const busy = /locked|busy/i;

let firstError = null;
const tryOnce = (db) => {
  try {
    db.exec("BEGIN EXCLUSIVE");
    db.exec("ROLLBACK");
    return true;
  } catch (e) {
    if (!busy.test(e.message)) throw e;
    if (firstError === null) firstError = e.message;
    if (db.isTransaction) db.exec("ROLLBACK");
    return false;
  }
};

console.log("tryer runtime: " + JSON.stringify({ node: process.versions.node, electron: process.versions.electron || null, sqlite: process.versions.sqlite, platform: process.platform }));
const rows = [];
for (let i = 1; i <= reps; i++) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vskill-"));
  const lock = path.join(dir, "viewsesh.lock");
  const holder = spawn(holderExec, [path.join(here, "lock-holder.mjs"), lock, dir], { stdio: ["pipe", "pipe", "inherit"], env });
  await new Promise((resolve, reject) => {
    holder.stdout.on("data", (d) => { if (d.toString().includes("held")) resolve(); });
    holder.on("exit", () => reject(new Error("holder exited before holding")));
  });
  const db = new DatabaseSync(lock);
  db.exec("PRAGMA busy_timeout=0");
  const h0 = performance.now();
  const heldBefore = !tryOnce(db);
  const heldTryMs = performance.now() - h0;
  let exitMs = null;
  let exitInfo = null;
  const exited = new Promise((r) => holder.on("exit", (code, signal) => { exitMs = performance.now() - t0; exitInfo = { code, signal }; r(); }));
  const t0 = performance.now();
  holder.kill("SIGKILL");
  const killCallMs = performance.now() - t0;
  let acquiredMs = null;
  let firstTryMs = null;
  let attempts = 0;
  while (performance.now() - t0 < 10000) {
    attempts++;
    const a0 = performance.now();
    const got = tryOnce(db);
    if (attempts === 1) firstTryMs = performance.now() - a0;
    if (got) { acquiredMs = performance.now() - t0; break; }
    await sleep(1);
  }
  await exited;
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
  const ms = (x) => (x === null ? null : Number(x.toFixed(3)));
  const row = { rep: i, heldBefore, heldTryMs: ms(heldTryMs), killCallMs: ms(killCallMs), firstTryMs: ms(firstTryMs), acquiredMs: ms(acquiredMs), exitEventMs: ms(exitMs), attempts, exit: exitInfo };
  rows.push(row);
  console.log("rep " + JSON.stringify(row));
}

const stats = (xs) => {
  const s = xs.filter((x) => x !== null).sort((a, b) => a - b);
  if (s.length === 0) return null;
  const rank = (p) => s[Math.min(s.length, Math.ceil(p * s.length)) - 1];
  return { n: s.length, min: s[0], median: s.length % 2 ? s[(s.length - 1) / 2] : Number(((s[s.length / 2 - 1] + s[s.length / 2]) / 2).toFixed(3)), p95: rank(0.95), max: s[s.length - 1] };
};
console.log("summary " + JSON.stringify({
  reps,
  allHeldBefore: rows.every((r) => r.heldBefore),
  notAcquiredWithin10s: rows.filter((r) => r.acquiredMs === null).length,
  heldTryMs: stats(rows.map((r) => r.heldTryMs)),
  killCallMs: stats(rows.map((r) => r.killCallMs)),
  firstTryMs: stats(rows.map((r) => r.firstTryMs)),
  acquiredMs: stats(rows.map((r) => r.acquiredMs)),
  exitEventMs: stats(rows.map((r) => r.exitEventMs)),
  attempts: stats(rows.map((r) => r.attempts)),
  busyMessage: firstError,
}));
