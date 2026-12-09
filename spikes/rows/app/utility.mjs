// Throwaway spike code, mission 7141-65 / 4647-4-rows; never merged.
// The utility process: owns the library (node:sqlite) and answers the
// main process's open, page and search requests. Pages follow RFC-0001
// REQ-SEC-012: at most 256 KiB per field and 4 MiB per page; a larger
// field is not sent and the row shows a REQ-UI-006 marker instead.
import { DatabaseSync } from 'node:sqlite';

const FIELD_CAP = 256 * 1024;
const PAGE_CAP = 4 * 1024 * 1024;
const SNIPPET = 160;

const db = new DatabaseSync(process.env.ROWS_DB);
db.exec('PRAGMA journal_mode=WAL');
const sqlite = db.prepare('SELECT sqlite_version() AS v').get().v;
const fileHash = db.prepare('SELECT hex(sha256) AS h FROM source_file WHERE id = 1').get().h.toLowerCase();

const outlineStmt = db.prepare(
  'SELECT r.seq, sl.byte_offset AS off, b.size AS size, r.content_len AS clen, r.nl_count AS nl ' +
  'FROM record r JOIN source_line sl ON sl.file_id = r.file_id AND sl.line_no = r.line_no ' +
  'JOIN blob b ON b.sha256 = sl.line_sha256 WHERE r.version_id = ? ORDER BY r.seq');
const pageStmt = db.prepare(
  'SELECT r.seq, r.line_no, sl.byte_offset AS off, hex(r.record_sha256) AS h, r.kind, r.role, r.model, r.ts_raw, ' +
  'b.size AS size, CASE WHEN b.size <= ? THEN b.data END AS data ' +
  'FROM record r JOIN source_line sl ON sl.file_id = r.file_id AND sl.line_no = r.line_no ' +
  'JOIN blob b ON b.sha256 = sl.line_sha256 WHERE r.version_id = ? AND r.seq >= ? AND r.seq < ? ORDER BY r.seq');
const byIdStmt = db.prepare(
  'SELECT r.seq, r.line_no, sl.byte_offset AS off, hex(r.record_sha256) AS h, r.kind, r.role, ' +
  'b.size AS size, CASE WHEN b.size <= ? THEN b.data END AS data ' +
  'FROM record r JOIN source_line sl ON sl.file_id = r.file_id AND sl.line_no = r.line_no ' +
  'JOIN blob b ON b.sha256 = sl.line_sha256 WHERE r.id = ?');
const ftsStmt = db.prepare('SELECT rowid FROM record_fts WHERE record_fts MATCH ? ORDER BY rowid LIMIT ?');

const decoder = new TextDecoder('utf-8');

function rowFromDb(r) {
  const row = {
    seq: r.seq, line: r.line_no, off: r.off, hash: r.h.slice(0, 12).toLowerCase(),
    kind: r.kind, role: r.role, model: r.model, size: r.size,
  };
  if (r.data == null) {
    row.hidden = { bytes: r.size, reason: 'field over 256 KiB loads on demand (REQ-SEC-012)' };
    return row;
  }
  const rec = JSON.parse(decoder.decode(r.data));
  const text = rec.message && typeof rec.message.content === 'string' ? rec.message.content : '';
  if (text.length > FIELD_CAP) {
    row.hidden = { bytes: text.length, reason: 'field over 256 KiB loads on demand (REQ-SEC-012)' };
  } else {
    row.text = text;
  }
  return row;
}

function open({ version = 1 }) {
  const t0 = performance.now();
  const rows = outlineStmt.all(version);
  const n = rows.length;
  const offsets = new Float64Array(n);
  const sizes = new Int32Array(n);
  const clen = new Int32Array(n);
  const nl = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    offsets[i] = r.off; sizes[i] = r.size; clen[i] = r.clen; nl[i] = r.nl;
  }
  const outlineMs = performance.now() - t0;
  return { count: n, fileHash: fileHash.slice(0, 12), offsets, sizes, clen, nl, outlineMs };
}

function page({ version = 1, start, end }) {
  const t0 = performance.now();
  const rows = [];
  let total = 0;
  let next = end;
  for (const r of pageStmt.iterate(FIELD_CAP, version, start, end)) {
    const row = rowFromDb(r);
    const cost = (row.text ? row.text.length * 2 : 0) + 256;
    if (rows.length > 0 && total + cost > PAGE_CAP) { next = row.seq; break; }
    total += cost;
    rows.push(row);
  }
  return { start, end: next, rows, bytes: total, ms: performance.now() - t0 };
}

function snippet(text, query) {
  const needle = query.replace(/[*"]/g, '').toLowerCase();
  const at = text.toLowerCase().indexOf(needle);
  const from = Math.max(0, at - 60);
  return (from > 0 ? '…' : '') + text.slice(from, from + SNIPPET);
}

function search({ query, advanced, limit = 50 }) {
  const t0 = performance.now();
  const match = advanced ? query : `"${query.replace(/"/g, '""')}"`;
  const ids = ftsStmt.all(match, limit).map((r) => r.rowid);
  const ftsMs = performance.now() - t0;
  const results = [];
  for (const id of ids) {
    const r = byIdStmt.get(FIELD_CAP, id);
    const row = rowFromDb(r);
    results.push({ seq: row.seq, line: row.line, off: row.off, hash: row.hash, kind: row.kind, role: row.role,
      snippet: row.text != null ? snippet(row.text, query) : `[${row.hidden.bytes} bytes: loads on demand]` });
  }
  return { query, match, count: ids.length, results, ftsMs, totalMs: performance.now() - t0 };
}

const OPS = { open, page, search };

process.parentPort.on('message', (e) => {
  const { id, op, args } = e.data;
  try {
    const result = OPS[op](args);
    process.parentPort.postMessage({ id, result });
  } catch (err) {
    process.parentPort.postMessage({ id, error: String(err && err.stack || err) });
  }
});
process.parentPort.postMessage({ ready: true, sqlite, node: process.versions.node });
