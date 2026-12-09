// Spike 7141-67 S8 probe: what does node:sqlite's run() return after a
// DELETE on a contentless-delete FTS5 table? In memory, synthetic rows.
// Usage: node s8-fts-rowid-probe.ts. Throwaway spike code, never merged.
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(":memory:");
db.exec("CREATE VIRTUAL TABLE record_fts USING fts5(text, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0'); CREATE TABLE t(x); INSERT INTO t(x) VALUES (0)");
const ins = db.prepare("INSERT INTO record_fts(rowid, text) VALUES (?, ?)");
for (let i = 1; i <= 100; i++) ins.run(i, `synthetic row ${i} alpha beta`);
const out: Record<string, unknown> = { sqlite: process.versions.sqlite, node: process.version };
const del = db.prepare("DELETE FROM record_fts WHERE rowid = ?");
try {
  out.deleteRun = del.run(5);
} catch (e) {
  out.deleteRunError = String(e);
}
const lir = db.prepare("SELECT last_insert_rowid() AS r");
lir.setReadBigInts(true);
out.lastInsertRowid = lir.get();
try {
  out.nextPlainInsert = db.prepare("UPDATE t SET x = 1").run();
} catch (e) {
  out.nextPlainUpdateError = String(e);
}
del.setReadBigInts(true);
out.deleteRunBigInt = del.run(6);
try {
  out.plainUpdateAfter = db.prepare("UPDATE t SET x = 2").run();
} catch (e) {
  out.plainUpdateAfterError = String(e);
}
// Did the statement that threw take effect?
out.tXAfterUpdate = db.prepare("SELECT x FROM t").get();
const del2 = db.prepare("DELETE FROM record_fts WHERE rowid = ?");
try {
  out.plainDeleteRun = del2.run(7);
} catch (e) {
  out.plainDeleteRunError = String(e);
}
out.row7StillMatches = db.prepare("SELECT count(*) AS n FROM record_fts WHERE record_fts MATCH 'synthetic' AND rowid = 7").get();
out.rowsMatching = db.prepare("SELECT count(*) AS n FROM record_fts WHERE record_fts MATCH 'synthetic'").get();
process.stdout.write(`S8-FTS-ROWID ${JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? `${v}n` : v))}\n`);
