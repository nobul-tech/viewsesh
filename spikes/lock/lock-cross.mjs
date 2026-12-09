// Probe driver (spike 4647-1-lock): lock-run.mjs's steps with the holder and the tryer
// under two given runtimes, such as Electron's Node (ELECTRON_RUN_AS_NODE=1) and plain Node.
// Usage: <any runtime> lock-cross.mjs <holder executable> <tryer executable>
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [holderExec, tryerExec] = process.argv.slice(2);
if (!holderExec || !tryerExec) {
  console.error("usage: lock-cross.mjs <holder executable> <tryer executable>");
  process.exit(2);
}
const env = { ...process.env, ELECTRON_RUN_AS_NODE: "1" };
const versionsOf = (exe) => execFileSync(exe, ["-p", "JSON.stringify({node: process.versions.node, electron: process.versions.electron || null, sqlite: process.versions.sqlite})"], { env }).toString().trim();
console.log("holder runtime: " + versionsOf(holderExec));
console.log("tryer runtime: " + versionsOf(tryerExec));

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vscross-"));
const lock = path.join(dir, "viewsesh.lock");
const tryLock = (label) => {
  const out = execFileSync(tryerExec, [path.join(here, "lock-try.mjs"), lock], { env }).toString().trim();
  console.log(label + ": " + out);
};
const holder = spawn(holderExec, [path.join(here, "lock-holder.mjs"), lock, dir], { stdio: ["pipe", "pipe", "inherit"], env });
const waitFor = (text) => new Promise((resolve) => {
  const onData = (d) => { const s = d.toString(); process.stdout.write("holder> " + s); if (s.includes(text)) { holder.stdout.off("data", onData); resolve(); } };
  holder.stdout.on("data", onData);
});
const send = async (cmd, done) => { const p = waitFor(done); holder.stdin.write(cmd + "\n"); await p; };

await waitFor("held");
tryLock("while held");
await send("second-conn", "done second-conn");
tryLock("after holder opened+closed a 2nd sqlite connection");
await send("fs-open-close", "done fs-open-close");
tryLock("after holder fs.open+close of the lock file");
const t0 = Date.now();
holder.kill("SIGKILL");
await new Promise((r) => holder.on("exit", r));
tryLock("after SIGKILL of holder (" + (Date.now() - t0) + " ms)");
fs.rmSync(dir, { recursive: true, force: true });
