// Probe: a process that owns work/<id>/owner.lock (BEGIN EXCLUSIVE) and can run the cleanup scan on itself.
// Copied from the 7141-44 probes (design review dcbb-1); spike 4647-1-lock changed only
// the parent-directory computation (path.dirname instead of a "/"-only regex, for Windows).
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const lockPath = process.argv[2];
const db = new DatabaseSync(lockPath);
db.exec("PRAGMA busy_timeout=0");
db.exec("BEGIN EXCLUSIVE");
console.log("owner held");

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (cmd) => {
  if (cmd === "self-scan") {
    // What a REQ-SEC-068 cleanup in this same process does to its own owner.lock.
    const d2 = new DatabaseSync(lockPath);
    d2.exec("PRAGMA busy_timeout=0");
    let got = false;
    try { d2.exec("BEGIN EXCLUSIVE"); got = true; d2.exec("ROLLBACK"); } catch (e) { /* expected busy */ }
    d2.close();
    console.log("done self-scan acquired=" + got);
  } else if (cmd === "fs-stat-readdir") {
    fs.statSync(lockPath);
    fs.readdirSync(path.dirname(lockPath));
    console.log("done fs-stat-readdir");
  }
});
setInterval(() => {}, 1000);
