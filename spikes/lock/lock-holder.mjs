// Probe: holds BEGIN EXCLUSIVE on a rollback-journal SQLite file; reacts to stdin commands.
// Copied unchanged from the 7141-44 probes (design review dcbb-1); spike 4647-1-lock.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import readline from "node:readline";

const path = process.argv[2];
const db = new DatabaseSync(path);
db.exec("PRAGMA busy_timeout=0");
const mode = db.prepare("PRAGMA journal_mode").get();
db.exec("BEGIN EXCLUSIVE");
console.log("held journal_mode=" + JSON.stringify(mode));

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (cmd) => {
  try {
    if (cmd === "second-conn") {
      const d2 = new DatabaseSync(path);
      try { d2.prepare("PRAGMA user_version").get(); } catch (e) { console.log("second-conn read err " + e.message); }
      d2.close();
      console.log("done second-conn");
    } else if (cmd === "fs-open-close") {
      const fd = fs.openSync(path, "r");
      fs.closeSync(fd);
      console.log("done fs-open-close");
    } else if (cmd === "ls") {
      console.log("files " + JSON.stringify(fs.readdirSync(process.argv[3])));
    }
  } catch (e) {
    console.log("cmd error " + cmd + " " + e.message);
  }
});
setInterval(() => {}, 1000);
