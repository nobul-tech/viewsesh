// Probe driver for the v1.8 work/<id>/owner.lock cleanup path (REQ-SEC-068).
// Copied from the 7141-44 probes (design review dcbb-1); spike 4647-1-lock changed only
// how `here` is computed (fileURLToPath, so it works on Windows).
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const lib = fs.mkdtempSync(path.join(os.tmpdir(), "vsowner-"));
const dir = path.join(lib, "work", "a".repeat(32));
fs.mkdirSync(dir, { recursive: true });
const lockPath = path.join(dir, "owner.lock");
fs.writeFileSync(path.join(dir, "copy.sqlite"), "");

// Cleaner as specified: take the owner lock; if taken, close and delete the directory.
const cleanup = (label) => {
  const db = new DatabaseSync(lockPath);
  db.exec("PRAGMA busy_timeout=0");
  let free = false;
  try { db.exec("BEGIN EXCLUSIVE"); free = true; db.exec("ROLLBACK"); } catch (e) { /* held */ }
  db.close();
  if (free) fs.rmSync(dir, { recursive: true, force: true });
  console.log(label + ": owner lock free=" + free + ", dir exists after=" + fs.existsSync(dir));
};

const owner = spawn(process.execPath, [path.join(here, "owner-holder.mjs"), lockPath], { stdio: ["pipe", "pipe", "inherit"] });
const waitFor = (text) => new Promise((resolve) => {
  const on = (d) => { const s = d.toString(); process.stdout.write("owner> " + s); if (s.includes(text)) { owner.stdout.off("data", on); resolve(); } };
  owner.stdout.on("data", on);
});
const send = async (cmd, done) => { const p = waitFor(done); owner.stdin.write(cmd + "\n"); await p; };

await waitFor("owner held");
console.log("files in work dir: " + JSON.stringify(fs.readdirSync(dir)));
cleanup("other-process cleanup while owner alive");
await send("self-scan", "done self-scan");
cleanup("other-process cleanup after owner's own SQLite self-scan");
await send("fs-stat-readdir", "done fs-stat-readdir");
cleanup("other-process cleanup after owner's fs.stat + readdir");
owner.kill("SIGKILL");
await new Promise((r) => owner.on("exit", r));
cleanup("other-process cleanup after owner SIGKILL");

// Creation race: directory and owner.lock exist, lock not yet taken by the creator.
fs.mkdirSync(dir, { recursive: true });
new DatabaseSync(lockPath).close();
cleanup("cleanup between creator's mkdir+create and its BEGIN EXCLUSIVE");
