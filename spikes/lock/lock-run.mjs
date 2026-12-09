// Probe driver: holder vs tryer on one lock file; same-process close effects; SIGKILL release.
// Copied from the 7141-44 probes (design review dcbb-1); spike 4647-1-lock changed only
// how `here` is computed (fileURLToPath, so it works on Windows).
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vslock-"));
const lock = path.join(dir, "viewsesh.lock");
const tryLock = (label) => {
  const out = execFileSync(process.execPath, [path.join(here, "lock-try.mjs"), lock]).toString().trim();
  console.log(label + ": " + out);
};
const holder = spawn(process.execPath, [path.join(here, "lock-holder.mjs"), lock, dir], { stdio: ["pipe", "pipe", "inherit"] });
const waitFor = (text) => new Promise((resolve) => {
  const onData = (d) => { const s = d.toString(); process.stdout.write("holder> " + s); if (s.includes(text)) { holder.stdout.off("data", onData); resolve(); } };
  holder.stdout.on("data", onData);
});
const send = async (cmd, done) => { const p = waitFor(done); holder.stdin.write(cmd + "\n"); await p; };

await waitFor("held");
console.log("files after hold: " + JSON.stringify(fs.readdirSync(dir)) + " size " + fs.statSync(lock).size);
tryLock("while held");
await send("second-conn", "done second-conn");
tryLock("after holder opened+closed a 2nd sqlite connection");
await send("fs-open-close", "done fs-open-close");
tryLock("after holder fs.open+close of the lock file");
const t0 = Date.now();
holder.kill("SIGKILL");
await new Promise((r) => holder.on("exit", r));
tryLock("after SIGKILL of holder (" + (Date.now() - t0) + " ms)");
console.log("files at end: " + JSON.stringify(fs.readdirSync(dir)));
