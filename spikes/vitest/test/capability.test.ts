// RFC-0001 REQ-STO-005 capability probe as a Vitest test: node:sqlite with
// FTS5 (contentless delete), JSONB and WAL, in the runtime that runs it.
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';

type Row = Record<string, unknown>;

describe('REQ-STO-005 node:sqlite capabilities', () => {
  it('REQ-STO-005 FTS5 with contentless delete', () => {
    const db = new DatabaseSync(':memory:');
    const opts = (db.prepare('pragma compile_options').all() as Row[]).map((r) => r.compile_options);
    expect(opts).toContain('ENABLE_FTS5');
    db.exec(
      "create virtual table record_fts using fts5(text, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0')",
    );
    db.exec("insert into record_fts(rowid, text) values (1, 'synthetic alpha'), (2, 'synthetic beta')");
    const ids = () =>
      (db.prepare("select rowid from record_fts where record_fts match 'synthetic' order by rowid").all() as Row[]).map(
        (r) => Number(r.rowid),
      );
    expect(ids()).toEqual([1, 2]);
    expect({ ...(db.prepare('select text from record_fts where rowid = 1').get() as Row) }).toEqual({ text: null });
    db.exec('delete from record_fts where rowid = 1');
    expect(ids()).toEqual([2]);
    db.close();
  });

  it('REQ-STO-005 JSONB', () => {
    const db = new DatabaseSync(':memory:');
    const row = db
      .prepare(
        `select typeof(jsonb('{"a":1,"b":[1,2]}')) as t, json(jsonb('{"a":1,"b":[1,2]}')) as j, jsonb_extract(jsonb('{"a":1,"b":[1,2]}'), '$.b[1]') as e`,
      )
      .get() as Row;
    expect({ ...row }).toEqual({ t: 'blob', j: '{"a":1,"b":[1,2]}', e: 2 });
    db.close();
  });

  it('REQ-STO-005 WAL', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'vt-wal-'));
    try {
      const db = new DatabaseSync(path.join(dir, 'library.db'));
      expect({ ...(db.prepare('pragma journal_mode = wal').get() as Row) }).toEqual({ journal_mode: 'wal' });
      db.exec('create table t(x); insert into t values (1)');
      expect(readdirSync(dir).sort()).toEqual(['library.db', 'library.db-shm', 'library.db-wal']);
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('REQ-STO-005 SQLite version matches the runtime', () => {
    const db = new DatabaseSync(':memory:');
    const v = (db.prepare('select sqlite_version() as v').get() as Row).v;
    expect(v).toBe(process.versions.sqlite);
    db.close();
  });
});
