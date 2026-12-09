// Spike 7141-74 S2, child: build a file database of 300,000 rows of 1 KiB
// random hex text in <db-dir>, then run a sort that spills to disk
// (cache_size -512, ORDER BY over an unindexed column). Synthetic data only.
// Usage: node s2-child.ts <db-dir> <variant> [<pragma-dir>]
//   variant "pragma-dir": PRAGMA temp_store_directory = '<pragma-dir>'
//   variant "memory":     PRAGMA temp_store = MEMORY
//   any other variant:    no pragma (the parent sets the environment)
// Prints "@@S2C <json>" lines. Throwaway, never merged.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [dbDir, variant, pragmaDir] = process.argv.slice(2);
if (dbDir === undefined || variant === undefined || dbDir === "--help") {
  process.stdout.write("Usage: node s2-child.ts <db-dir> <variant> [<pragma-dir>]\n");
  process.exit(dbDir === "--help" ? 0 : 2);
}
const ROWS = 300_000;

function say(what: string, data: Record<string, unknown>): void {
  process.stdout.write(`@@S2C ${JSON.stringify({ variant, what, ...data })}\n`);
}

mkdirSync(dbDir, { recursive: true });
const db = new DatabaseSync(join(dbDir, `s2-${variant}.db`));
const one = (sql: string): unknown => Object.values(db.prepare(sql).get() ?? {})[0];
say("versions", {
  node: process.version,
  sqlite_version: one("SELECT sqlite_version()"),
  processVersionsSqlite: process.versions.sqlite,
});
if (variant === "none") {
  const opts = db.prepare("PRAGMA compile_options").all().map((r) => Object.values(r)[0]);
  say("compile_options", { compile_options: opts });
}
say("env", {
  SQLITE_TMPDIR: process.env.SQLITE_TMPDIR ?? null,
  TMPDIR: process.env.TMPDIR ?? null,
  TMP: process.env.TMP ?? null,
  TEMP: process.env.TEMP ?? null,
});
say("temp_store before", { temp_store: one("PRAGMA temp_store"), temp_store_directory: one("PRAGMA temp_store_directory") ?? null });
if (variant === "pragma-dir") {
  try {
    db.exec(`PRAGMA temp_store_directory = '${String(pragmaDir).replace(/'/g, "''")}'`);
    say("pragma temp_store_directory", { accepted: true, readBack: one("PRAGMA temp_store_directory") ?? null });
  } catch (e) {
    say("pragma temp_store_directory", { accepted: false, error: String((e as Error).message) });
  }
}
if (variant === "memory") {
  db.exec("PRAGMA temp_store = MEMORY");
  say("pragma temp_store", { readBack: one("PRAGMA temp_store") });
}

let t = Date.now();
db.exec("CREATE TABLE t(x TEXT)");
db.exec(
  `INSERT INTO t(x) WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM c WHERE i < ${ROWS}) SELECT hex(randomblob(512)) FROM c`,
);
say("built", { rows: one("SELECT count(*) FROM t"), ms: Date.now() - t, maxRSSKiB: process.resourceUsage().maxRSS });
db.exec("PRAGMA cache_size = -512");
say("cache_size", { cache_size: one("PRAGMA cache_size") });

process.stdout.write("@@S2C-SORT-START\n");
t = Date.now();
let n = 0;
let prev = "";
let ordered = true;
for (const row of db.prepare("SELECT x FROM t ORDER BY x").iterate()) {
  const x = (row as { x: string }).x;
  if (x < prev) ordered = false;
  prev = x;
  n += 1;
}
const sortMs = Date.now() - t;
process.stdout.write("@@S2C-SORT-END\n");
db.close();
say("sorted", { rows: n, ordered, ms: sortMs, maxRSSKiB: process.resourceUsage().maxRSS });
