#!/usr/bin/env node
// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// Builds a warm node:sqlite library (WAL) from a generated JSONL session,
// in a simplified form of RFC-0002 "Storage": blob, source_file,
// source_line, record and the contentless FTS5 table record_fts.
// Run under Electron's Node so the library is written by the SQLite the
// app reads with: ELECTRON_RUN_AS_NODE=1 <electron> build-db.mjs --in <jsonl> --db <file>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { DatabaseSync } from 'node:sqlite';

const HELP = `build-db.mjs: build the spike library from a generated JSONL session
  --in <file.jsonl>   generated session (gen/gen.mjs)
  --db <file>         library database to create (must not exist)
  --help              this text`;

const o = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--help') { console.log(HELP); process.exit(0); }
  else if (a === '--in') o.in = process.argv[++i];
  else if (a === '--db') o.db = process.argv[++i];
  else { console.error(`unknown flag ${a}\n${HELP}`); process.exit(2); }
}
if (!o.in || !o.db) { console.error(HELP); process.exit(2); }
if (fs.existsSync(o.db)) { console.error(`refusing: ${o.db} exists`); process.exit(2); }
fs.mkdirSync(path.dirname(path.resolve(o.db)), { recursive: true });

const t0 = performance.now();
const db = new DatabaseSync(o.db);
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;
CREATE TABLE blob(sha256 BLOB PRIMARY KEY, size INTEGER NOT NULL, codec TEXT NOT NULL CHECK (codec IN ('none','br')), data BLOB);
CREATE TABLE source_file(id INTEGER PRIMARY KEY, sha256 BLOB UNIQUE, size INTEGER, line_count INTEGER);
CREATE TABLE source_line(file_id INTEGER NOT NULL, line_no INTEGER NOT NULL, byte_offset INTEGER NOT NULL, line_sha256 BLOB NOT NULL REFERENCES blob(sha256), eol TEXT NOT NULL, PRIMARY KEY (file_id, line_no));
CREATE TABLE record(id INTEGER PRIMARY KEY, version_id INTEGER NOT NULL, file_id INTEGER NOT NULL, line_no INTEGER NOT NULL, locator TEXT NOT NULL, record_sha256 BLOB NOT NULL, seq INTEGER NOT NULL, kind TEXT, role TEXT, model TEXT, ts_raw TEXT, content_len INTEGER NOT NULL, nl_count INTEGER NOT NULL);
CREATE UNIQUE INDEX record_version_seq ON record(version_id, seq);
CREATE VIRTUAL TABLE record_fts USING fts5(text, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0');
`);

const insBlob = db.prepare('INSERT OR IGNORE INTO blob(sha256, size, codec, data) VALUES (?, ?, \'none\', ?)');
const insLine = db.prepare('INSERT INTO source_line(file_id, line_no, byte_offset, line_sha256, eol) VALUES (1, ?, ?, ?, ?)');
const insRec = db.prepare('INSERT INTO record(id, version_id, file_id, line_no, locator, record_sha256, seq, kind, role, model, ts_raw, content_len, nl_count) VALUES (?, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
const insFts = db.prepare('INSERT INTO record_fts(rowid, text) VALUES (?, ?)');

const fileHash = crypto.createHash('sha256');
const rl = readline.createInterface({ input: fs.createReadStream(o.in, { encoding: 'latin1' }), crlfDelay: Infinity });
let n = 0;
let offset = 0;
let ftsMs = 0;
db.exec('BEGIN');
for await (const line of rl) {
  const bytes = Buffer.from(line, 'latin1');
  fileHash.update(bytes);
  fileHash.update('\n');
  const h = crypto.createHash('sha256').update(bytes).digest();
  insBlob.run(h, bytes.length, bytes);
  const lineNo = n + 1;
  insLine.run(lineNo, offset, h, '\n');
  const rec = JSON.parse(line);
  const text = rec.message.content;
  let nl = 0;
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) nl++;
  insRec.run(lineNo, lineNo, JSON.stringify({ line: lineNo, offset }), h, n, rec.type, rec.message.role, rec.message.model, rec.timestamp, text.length, nl);
  const f0 = performance.now();
  insFts.run(lineNo, text);
  ftsMs += performance.now() - f0;
  offset += bytes.length + 1;
  n++;
  if (n % 10000 === 0) {
    db.exec('COMMIT');
    db.exec('BEGIN');
    console.log(JSON.stringify({ progress: n, ms: Math.round(performance.now() - t0) }));
  }
}
db.prepare('INSERT INTO source_file(id, sha256, size, line_count) VALUES (1, ?, ?, ?)').run(fileHash.digest(), offset, n);
db.exec('COMMIT');
const loadMs = performance.now() - t0;
const c0 = performance.now();
const ckpt = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
const ckptMs = performance.now() - c0;
const segs = db.prepare("SELECT count(*) AS n FROM record_fts_data").get();
const pages = db.prepare('PRAGMA page_count').get();
const psize = db.prepare('PRAGMA page_size').get();
db.close();
const st = fs.statSync(o.db);
console.log(JSON.stringify({
  records: n,
  sourceBytes: offset,
  dbBytes: st.size,
  pageCount: pages.page_count,
  pageSize: psize.page_size,
  ftsDataRows: segs.n,
  loadMs: Math.round(loadMs),
  ftsInsertMs: Math.round(ftsMs),
  checkpoint: ckpt,
  checkpointMs: Math.round(ckptMs),
  versions: process.versions.electron ? { electron: process.versions.electron, node: process.versions.node, sqlite: process.versions.sqlite } : { node: process.versions.node, sqlite: process.versions.sqlite },
}));
