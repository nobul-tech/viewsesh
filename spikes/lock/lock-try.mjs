// Probe: tries BEGIN EXCLUSIVE with busy timeout 0 and reports.
// Copied unchanged from the 7141-44 probes (design review dcbb-1); spike 4647-1-lock.
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(process.argv[2]);
db.exec("PRAGMA busy_timeout=0");
try {
  db.exec("BEGIN EXCLUSIVE");
  console.log("TRY: acquired");
  db.exec("ROLLBACK");
} catch (e) {
  console.log("TRY: failed " + e.message);
}
db.close();
