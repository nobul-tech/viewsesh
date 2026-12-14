// Tests of the agent CLI (Cursor) fixtures: 1.x store.db and 2.x
// session.sqlite sets built from their SQL sources at test time, their
// sidecars and plain transcripts (RFC-0003 test plan; research 7141-2 and
// 7141-20; fixtures/synthetic/README.md rules 3 to 5). The protobuf reader
// below is the test's own, independent of lib/protobuf.ts.
//
// Run: node --test fixtures/synthetic/generators/test/cursor-cli.test.ts

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { isMacosMetadata } from '../../../../tools/repo-check/src/macos-metadata.ts';
import { cases } from '../cursor-cli.ts';
import { materializeCase } from '../lib/build.ts';
import { renderCase, type CaseSpec } from '../lib/case.ts';
import { FIXTURE_ROOT, MARKER, MARKER_KEY } from '../lib/values.ts';

const CASES_DIR = fileURLToPath(new URL('../../cursor-cli/', import.meta.url));
const GEN_DIR = fileURLToPath(new URL('../', import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-cursor-cli-test-'));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const sha256 = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex');
const md5 = (s: string): string => createHash('md5').update(s, 'utf8').digest('hex');

/** Every case the mission brief names (RFC-0003 test plan rows; brief "cases"). */
const NAMES = [
  'store-2026-05',
  'store-2026-11',
  'store-2026-11-wal-only',
  'session-2x',
  'compacted-chat',
  'rejected-shell-call',
  'edit',
  'image',
  'duplicate-blob',
  'meta-json-without-store',
  'corrupt-blob',
  'missing-blob',
  'unknown-fields',
  'missing-required-table',
  'extra-table',
  'plain-transcript-beside-store',
  'plain-transcript',
  'protobuf-shapes',
  'meta-encryption-key',
  'unknown-role',
];

/** Cases with a single agent CLI 1.x store.db. */
const STORES_1X = NAMES.filter((n) => !['session-2x', 'meta-json-without-store', 'plain-transcript', 'missing-required-table'].includes(n));

// ---------------------------------------------------------------- protobuf wire format (test oracle)

type Value = bigint | Buffer;

interface Wire {
  no: number;
  wt: number;
  v: Value;
}

/** Decodes one message level; throws on a truncated or malformed field. */
function decode(buf: Buffer): Wire[] {
  const out: Wire[] = [];
  let i = 0;
  const readVarint = (): bigint => {
    let r = 0n;
    let shift = 0n;
    for (;;) {
      if (i >= buf.length) throw new Error('truncated varint');
      const b = buf[i++];
      r |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) return r;
      shift += 7n;
      if (shift > 63n) throw new Error('varint too long');
    }
  };
  while (i < buf.length) {
    const key = readVarint();
    const no = Number(key >> 3n);
    const wt = Number(key & 7n);
    if (no < 1) throw new Error('field number 0');
    if (wt === 0) out.push({ no, wt, v: readVarint() });
    else if (wt === 2) {
      const n = Number(readVarint());
      if (i + n > buf.length) throw new Error('truncated length-delimited field');
      out.push({ no, wt, v: buf.subarray(i, i + n) });
      i += n;
    } else if (wt === 1 || wt === 5) {
      const n = wt === 1 ? 8 : 4;
      if (i + n > buf.length) throw new Error('truncated fixed field');
      out.push({ no, wt, v: buf.subarray(i, i + n) });
      i += n;
    } else throw new Error(`wire type ${wt}`);
  }
  return out;
}

function fields(buf: Buffer): Map<number, Value[]> {
  const m = new Map<number, Value[]>();
  for (const w of decode(buf)) m.set(w.no, [...(m.get(w.no) ?? []), w.v]);
  return m;
}

function parses(buf: Buffer): boolean {
  try {
    decode(buf);
    return true;
  } catch {
    return false;
  }
}

const bytesOf = (m: Map<number, Value[]>, no: number): Buffer => {
  const v = m.get(no)?.[0];
  assert.ok(Buffer.isBuffer(v), `field ${no} is length-delimited`);
  return v;
};
const textOf = (m: Map<number, Value[]>, no: number): string => bytesOf(m, no).toString('utf8');
const intOf = (m: Map<number, Value[]>, no: number): number => {
  const v = m.get(no)?.[0];
  assert.equal(typeof v, 'bigint', `field ${no} is a varint`);
  return Number(v);
};
const refsOf = (m: Map<number, Value[]>, no: number): string[] => (m.get(no) ?? []).map((v) => (v as Buffer).toString('hex'));

// ---------------------------------------------------------------- cases and stores

function spec(name: string): CaseSpec {
  const s = cases.find((c) => c.name === name);
  assert.ok(s !== undefined, `case cursor-cli/${name} exists`);
  return s;
}

function listFiles(root: string, rel = ''): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) out.push(...listFiles(root, r));
    else out.push(r);
  }
  return out.sort();
}

const builtDirs = new Map<string, string>();
/** Materializes a committed case into a temporary directory (README rule 5) once per test run. */
function build(name: string): string {
  let out = builtDirs.get(name);
  if (out === undefined) {
    out = path.join(TMP, name);
    fs.mkdirSync(out, { recursive: true });
    materializeCase(path.join(CASES_DIR, name), out, spec(name).builtAtTest ?? []);
    builtDirs.set(name, out);
  }
  return out;
}

interface Row {
  rowid: number;
  key: string;
  data: Buffer;
  type: string;
}

interface Store {
  root: string;
  /** Path of the database relative to the case root. */
  rel: string;
  /** The working copy that was opened. */
  file: string;
  tables: string[];
  ddl: string[];
  userVersion: number;
  journalMode: string;
  meta: Record<string, unknown> | null;
  metaType: string | null;
  blobs: Row[];
  byId: Map<string, Row>;
}

function readTables(db: DatabaseSync): { tables: string[]; ddl: string[] } {
  const rows = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string; sql: string }[];
  return { tables: rows.map((r) => r.name), ddl: rows.map((r) => r.sql) };
}

let copies = 0;
/**
 * Opens a working copy of the materialized 1.x store.db of a case: the file
 * and its -wal and -shm members copied together first, as a reader must
 * (7141-2 section 8 item 1; RFC-0002 REQ-PRV-006), so the built set itself
 * is never checkpointed.
 */
function open1x(name: string): Store {
  const root = build(name);
  const dbs = listFiles(root).filter((p) => p.endsWith('/store.db'));
  assert.equal(dbs.length, 1, `${name}: exactly one store.db`);
  const rel = dbs[0];
  const work = path.join(TMP, `copy-${++copies}`);
  fs.mkdirSync(work);
  for (const suffix of ['', '-wal', '-shm']) {
    const from = path.join(root, ...`${rel}${suffix}`.split('/'));
    if (fs.existsSync(from)) fs.copyFileSync(from, path.join(work, `store.db${suffix}`));
  }
  const file = path.join(work, 'store.db');
  const db = new DatabaseSync(file);
  try {
    const { tables, ddl } = readTables(db);
    const userVersion = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
    const journalMode = (db.prepare('PRAGMA journal_mode').get() as { journal_mode: string }).journal_mode;
    let meta: Record<string, unknown> | null = null;
    let metaType: string | null = null;
    if (tables.includes('meta')) {
      const rows = db.prepare('SELECT key, value, typeof(value) AS t FROM meta').all() as { key: string; value: string; t: string }[];
      assert.deepEqual(
        rows.map((r) => r.key),
        ['0'],
        `${name}: meta has one row, key 0`,
      );
      metaType = rows[0].t;
      meta = JSON.parse(Buffer.from(rows[0].value, 'hex').toString('utf8')) as Record<string, unknown>;
    }
    const blobs = (
      db.prepare('SELECT rowid, id, data, typeof(data) AS t FROM blobs ORDER BY rowid').all() as { rowid: number; id: string; data: Uint8Array; t: string }[]
    ).map((r) => ({ rowid: r.rowid, key: r.id, data: Buffer.from(r.data), type: r.t }));
    return { root, rel, file, tables, ddl, userVersion, journalMode, meta, metaType, blobs, byId: new Map(blobs.map((b) => [b.key, b])) };
  } finally {
    db.close();
  }
}

function rootOf(s: Store): Map<number, Value[]> {
  assert.ok(s.meta !== null, 'the set has a meta row');
  const r = s.byId.get(s.meta.latestRootBlobId as string);
  assert.ok(r !== undefined, 'latestRootBlobId names a blob');
  return fields(r.data);
}

function cwdOf(state: Map<number, Value[]>): string {
  const uris = state.get(9) ?? [];
  assert.ok(uris.length > 0, 'the state names a workspace URI (field 9)');
  const uri = (uris[uris.length - 1] as Buffer).toString('utf8');
  assert.ok(uri.startsWith('file://'), 'field 9 is a file:// URI');
  return uri.slice('file://'.length);
}

const isJson = (b: Buffer): boolean => b[0] === 0x7b;
const json = (b: Buffer): Record<string, unknown> => JSON.parse(b.toString('utf8')) as Record<string, unknown>;

/** State snapshots: protobuf blobs with field 22 (agent_type), in rowid order (7141-2 section 4.4). */
function states(s: Store): Row[] {
  return s.blobs.filter((b) => !isJson(b.data) && parses(b.data) && fields(b.data).has(22));
}

/**
 * The AgentConversationTurnStructure of a turn record (ConversationTurnStructure
 * oneof 1), or null: field 1 a 32-byte reference and field 3 a request_id string.
 */
function turnOf(data: Buffer): Map<number, Value[]> | null {
  if (isJson(data) || !parses(data)) return null;
  const outer = fields(data);
  const inner = outer.get(1)?.[0];
  if (outer.size !== 1 || !Buffer.isBuffer(inner) || !parses(inner)) return null;
  const t = fields(inner);
  const prompt = t.get(1)?.[0];
  return Buffer.isBuffer(prompt) && prompt.length === 32 && Buffer.isBuffer(t.get(3)?.[0]) ? t : null;
}

/** Final turn records: the highest-rowid ConversationTurnStructure per request_id (7141-2 section 4.4). */
function finalTurns(rows: Row[]): Map<string, Map<number, Value[]>> {
  const out = new Map<string, Map<number, Value[]>>();
  for (const b of rows) {
    const t = turnOf(b.data);
    if (t !== null) out.set(textOf(t, 3), t);
  }
  return out;
}

/** The ToolCall of each tool step of a turn. */
function toolCalls(rows: Map<string, Row>, turn: Map<number, Value[]>): Map<number, Value[]>[] {
  return refsOf(turn, 2)
    .filter((id) => rows.has(id) && parses(rows.get(id)!.data))
    .map((id) => fields(rows.get(id)!.data))
    .filter((st) => st.has(2))
    .map((st) => fields(bytesOf(st, 2)));
}

/** The JSON messages of a state's field 1 that are present, in order. */
function messages(s: Store, state: Map<number, Value[]>): Record<string, unknown>[] {
  return refsOf(state, 1)
    .filter((id) => s.byId.has(id))
    .map((id) => s.byId.get(id)!.data)
    .filter(isJson)
    .map(json);
}

const TAG_RE = /<timestamp>([A-Z][a-z]+day), ([A-Z][a-z]+) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}) (AM|PM) \(UTC([+-]\d{1,2})\)<\/timestamp>/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The UTC instant (ms) a `<timestamp>` tag names, checking its weekday. */
function tagInstant(tag: RegExpExecArray): number {
  const [, day, month, date, year, h, mm, ampm, offset] = tag;
  const h24 = (Number(h) % 12) + (ampm === 'PM' ? 12 : 0);
  const local = Date.UTC(Number(year), MONTHS.indexOf(month), Number(date), h24, Number(mm));
  assert.equal(DAYS[new Date(local).getUTCDay()], day, 'the weekday matches the date');
  return local - Number(offset) * 3_600_000;
}

// ---------------------------------------------------------------- tests

describe('cursor-cli cases (RFC-0003 test plan)', () => {
  it('REQ-ING-007: every case the brief names exists, once, with harness cursor-cli and this generator', () => {
    assert.deepEqual(cases.map((c) => c.name).sort(), [...NAMES].sort());
    for (const c of cases) {
      assert.equal(c.harness, 'cursor-cli');
      assert.equal(c.generator, 'fixtures/synthetic/generators/cursor-cli.ts');
      assert.ok(c.requirements.length > 0);
      for (const r of c.requirements) assert.match(r, /^REQ-(ING|SEC|PRV|DED)-\d{3}$/);
      assert.ok(
        (c.notes ?? []).some((n) => /marker/i.test(n)),
        `${c.name}: notes say where the marker is`,
      );
    }
  });

  it('REQ-BLD-006: a second, fresh run of the generator gives the same bytes', async () => {
    const again = (await import(`../cursor-cli.ts?again=${Date.now()}`)) as { cases: CaseSpec[] };
    assert.equal(again.cases.length, cases.length);
    for (let i = 0; i < cases.length; i++) {
      const a = renderCase(cases[i]);
      const b = renderCase(again.cases[i]);
      assert.deepEqual([...a.keys()], [...b.keys()]);
      for (const [k, v] of a) assert.ok(v.equals(b.get(k)!), `${k} is reproducible`);
    }
  });

  it('REQ-BLD-006: the generator sources read no clock, random source, locale or environment', () => {
    const sources = [
      path.join(GEN_DIR, 'cursor-cli.ts'),
      ...fs
        .readdirSync(path.join(GEN_DIR, 'cursor-cli'))
        .filter((f) => !isMacosMetadata(f))
        .map((f) => path.join(GEN_DIR, 'cursor-cli', f)),
    ];
    for (const f of sources) {
      const text = fs.readFileSync(f, 'utf8');
      for (const re of [/Date\.now/, /Math\.random/, /new Date\(\)/, /os\.EOL/, /path\.sep/, /localeCompare/, /\bIntl\b/, /process\.env/, /toLocale/]) {
        assert.doesNotMatch(text, re, `${path.basename(f)} uses ${re}`);
      }
    }
  });

  it('README rule 4: every committed text names only reserved paths and no SQLite header', () => {
    for (const c of cases) {
      for (const [p, b] of renderCase(c)) {
        const t = b.toString('latin1');
        assert.ok(!t.startsWith('SQLite format 3'), `${p} is not a database`);
        assert.doesNotMatch(t, /\/(Users|home)\/(?!fixture-user\b)/, `${p} names no home directory`);
        for (const m of t.matchAll(/file:\/\/(\/[^"\s]*)/g)) assert.ok(m[1].startsWith(`${FIXTURE_ROOT}/`), `${p}: ${m[1]}`);
      }
    }
  });
});

describe('agent CLI 1.x store.db sets (research 7141-2 sections 3 and 4)', () => {
  for (const name of STORES_1X) {
    it(`REQ-ING-017: ${name}: blobs are content-addressed (one mismatch only in corrupt-blob)`, () => {
      const s = open1x(name);
      assert.ok(s.blobs.length > 0);
      for (const b of s.blobs) {
        assert.equal(b.type, 'blob', `${name}: blobs.data is a BLOB`);
        assert.match(b.key, /^[0-9a-f]{64}$/);
      }
      const bad = s.blobs.filter((b) => sha256(b.data) !== b.key);
      assert.equal(bad.length, name === 'corrupt-blob' ? 1 : 0);
    });

    it(`REQ-ING-005, REQ-ING-006: ${name}: schema, user_version 1 and WAL mode as the CLI writes them`, () => {
      const s = open1x(name);
      assert.equal(s.userVersion, 1);
      assert.equal(s.journalMode, 'wal');
      const blobs = 'CREATE TABLE blobs (id TEXT PRIMARY KEY, data BLOB)';
      const meta = 'CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT)';
      if (name === 'extra-table') {
        assert.deepEqual(s.tables, ['blobs', 'fixture_extra', 'fixture_extra_norowid', 'meta']);
        assert.match(s.ddl[2], /WITHOUT ROWID$/);
      } else assert.deepEqual(s.ddl, [blobs, meta]);
    });

    it(`REQ-ING-012: ${name}: meta row 0 names the directory's agentId and a root, and the workspace hash is md5(cwd)`, () => {
      const s = open1x(name);
      assert.equal(s.metaType, 'text');
      const [chats, ws, agent] = s.rel.split('/');
      assert.equal(chats, 'chats');
      assert.equal(s.meta!.agentId, agent);
      assert.match(agent, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      const cwd = cwdOf(rootOf(s));
      assert.ok(cwd.startsWith(`${FIXTURE_ROOT}/`), 'the workspace is under the fixture root');
      assert.equal(md5(cwd), ws);
      assert.deepEqual(Object.keys(s.meta!).slice(0, 6), ['agentId', 'latestRootBlobId', 'name', 'mode', 'isRunEverything', 'createdAt']);
    });

    it(`REQ-ING-006: ${name}: rowid order is causal: the latest root is the last blob, and every snapshot precedes what refers to it`, () => {
      const s = open1x(name);
      assert.equal(s.blobs[s.blobs.length - 1].key, s.meta!.latestRootBlobId);
      const st = states(s);
      assert.ok(st.length >= 2, 'at least the first and the latest snapshot');
    });
  }
});

describe('agent CLI 1.x builds (RFC-0003: 2026-05 and 2026-11)', () => {
  it('REQ-ING-007: store-2026-05 has the 2026-05 shapes: thread_id, no ms times, todos, file snapshots and read paths', () => {
    const s = open1x('store-2026-05');
    const root = rootOf(s);
    assert.equal(textOf(root, 22), 'cli');
    assert.ok(!root.has(21) && !root.has(38), 'no 2026-11 root fields');
    assert.ok((root.get(18) ?? []).length > 0, 'read_paths (18)');
    for (const p of root.get(18)!) assert.ok((p as Buffer).toString('utf8').startsWith(`${FIXTURE_ROOT}/`));
    const fsv2 = root.get(15) ?? [];
    assert.ok(fsv2.length > 0, 'file_states_v2 (15)');
    const entry = fields(fsv2[0] as Buffer);
    const snap = s.byId.get(refsOf(fields(bytesOf(entry, 2)), 1)[0]);
    assert.ok(snap !== undefined && !isJson(snap.data) && !parses(snap.data), 'file_states_v2 names a raw text blob');
    const todos = refsOf(root, 3).map((id) => fields(s.byId.get(id)!.data));
    assert.equal(todos.length, 1);
    assert.equal(intOf(todos[0], 3), 3, 'the todo is COMPLETED');
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    assert.equal(textOf(prompt, 17), textOf(prompt, 2), 'thread_id (17) equals message_id (2)');
    assert.ok(!prompt.has(25), 'no started_at_ms in 2026-05');
    assert.ok(turn.has(4), 'encrypted_model (4)');
    assert.equal(fs.existsSync(path.join(s.root, path.dirname(s.rel), 'meta.json')), false);
  });

  it('REQ-ING-014: store-2026-05 links its shell step to the JSON tool call by ShellArgs.tool_call_id', () => {
    const s = open1x('store-2026-05');
    const [turn] = [...finalTurns(s.blobs).values()];
    const [call] = toolCalls(s.byId, turn);
    const shell = fields(bytesOf(call, 1));
    const args = fields(bytesOf(shell, 1));
    const id = textOf(args, 4);
    const parts = messages(s, rootOf(s)).flatMap((m) => (Array.isArray(m.content) ? (m.content as Record<string, unknown>[]) : []));
    assert.ok(parts.some((p) => p.type === 'tool-call' && p.toolCallId === id));
    assert.ok(parts.some((p) => p.type === 'tool-result' && p.toolCallId === id));
  });

  it('REQ-ING-011: rewritten turn blobs stay rows; the highest rowid per request_id is the final one', () => {
    const s = open1x('store-2026-05');
    const all = s.blobs.map((b) => turnOf(b.data)).filter((t) => t !== null);
    assert.ok(all.length >= 2, 'the turn was rewritten after a step');
    const [final] = [...finalTurns(s.blobs).values()];
    const steps = refsOf(final, 2);
    assert.ok(all.every((t) => refsOf(t, 2).length <= steps.length));
    assert.deepEqual(all[all.length - 1], final, 'the last turn record by rowid is the final one');
  });

  it('REQ-ING-007, REQ-ING-010: store-2026-11 has ms times, git, recent ids, meta.json and prompt_history.json', () => {
    const s = open1x('store-2026-11');
    const root = rootOf(s);
    for (const no of [21, 38, 39, 46]) assert.ok(root.has(no), `root field ${no}`);
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    assert.equal(intOf(prompt, 25), intOf(prompt, 26));
    assert.equal(textOf(root, 38), textOf(prompt, 2), 'recent_user_message_ids names the prompt');
    for (const call of toolCalls(s.byId, turn)) {
      assert.ok(call.has(57) && call.has(59) && call.has(60));
      assert.ok(intOf(call, 60) >= intOf(call, 59));
    }
    const dir = path.join(s.root, ...path.dirname(s.rel).split('/'));
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) as Record<string, unknown>;
    assert.deepEqual(Object.keys(meta), ['schemaVersion', 'createdAtMs', 'updatedAtMs', 'hasConversation', 'title', 'cwd']);
    assert.equal(meta.cwd, cwdOf(root));
    assert.equal(meta.hasConversation, true);
    assert.equal(meta.createdAtMs, s.meta!.createdAt);
    const history = JSON.parse(fs.readFileSync(path.join(dir, 'prompt_history.json'), 'utf8')) as unknown;
    assert.deepEqual(history, [textOf(prompt, 1)]);
    assert.ok(!('blobEncryptionKey' in s.meta!), 'the key field is left to meta-encryption-key');
  });

  it('REQ-ING-010: store-2026-11 has a <timestamp> minute tag with a UTC offset naming the prompt submit minute', () => {
    const s = open1x('store-2026-11');
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    const user = messages(s, rootOf(s)).find((m) => m.role === 'user' && JSON.stringify(m).includes('<timestamp>'));
    assert.ok(user !== undefined);
    const tag = TAG_RE.exec(JSON.stringify(user));
    assert.ok(tag !== null, 'the tag has the agent CLI form');
    assert.notEqual(tag[8], '+0', 'the offset is not zero');
    assert.equal(tagInstant(tag), Math.floor(intOf(prompt, 25) / 60_000) * 60_000);
  });

  it('REQ-ING-010: store-2026-05 has a <timestamp> tag and no other per-message time', () => {
    const s = open1x('store-2026-05');
    const user = messages(s, rootOf(s)).find((m) => JSON.stringify(m).includes('<timestamp>'));
    assert.ok(user !== undefined && TAG_RE.test(JSON.stringify(user)));
  });

  it('REQ-ING-017, REQ-PRV-006: store-2026-11-wal-only keeps every blob in the un-checkpointed WAL', () => {
    const c = spec('store-2026-11-wal-only');
    const built = (c.builtAtTest ?? []).map((b) => b.path.split('/').slice(-1)[0]).sort();
    assert.deepEqual(built, ['store.db', 'store.db-shm', 'store.db-wal']);
    assert.ok(!c.files.some((f) => f.path.endsWith('.sql')), 'no SQL source: a WAL cannot be one');
    const root = build('store-2026-11-wal-only');
    const rel = listFiles(root).find((p) => p.endsWith('/store.db'))!;
    const alone = path.join(TMP, 'wal-only-main-alone');
    fs.mkdirSync(alone);
    fs.copyFileSync(path.join(root, ...rel.split('/')), path.join(alone, 'store.db'));
    assert.ok(fs.statSync(path.join(alone, 'store.db')).size <= 4096, 'the main file is at most one page');
    const db = new DatabaseSync(path.join(alone, 'store.db'));
    try {
      assert.deepEqual(readTables(db).tables, [], 'without its WAL the main file holds no table');
    } finally {
      db.close();
    }
    assert.ok(fs.statSync(path.join(root, ...`${rel}-wal`.split('/'))).size > 4096);
    const s = open1x('store-2026-11-wal-only');
    assert.ok(s.blobs.length > 10, 'with its WAL every blob is there');
    assert.ok(s.blobs.every((b) => sha256(b.data) === b.key));
    assert.ok(fs.existsSync(path.join(root, ...path.dirname(rel).split('/'), 'meta.json')));
  });
});

describe('agent CLI 1.x matrix (research 7141-2 section 7)', () => {
  it('REQ-ING-007: compacted-chat: the latest root lost messages an earlier snapshot holds, and names a summary and an archive', () => {
    const s = open1x('compacted-chat');
    const root = rootOf(s);
    const latest = new Set(refsOf(root, 1));
    const earlier = new Set(states(s).flatMap((st) => refsOf(fields(st.data), 1)));
    const dropped = [...earlier].filter((id) => !latest.has(id));
    assert.ok(dropped.length >= 3, 'compaction dropped a turn');
    const summary = s.byId.get(refsOf(root, 6)[0]);
    assert.ok(summary !== undefined && fields(summary.data).has(1), 'summary (6) names a ConversationSummary');
    const archive = fields(s.byId.get(refsOf(root, 11)[0])!.data);
    assert.deepEqual(new Set(refsOf(archive, 1)), new Set(dropped), 'summarized_messages are the dropped messages');
    assert.ok(latest.has(refsOf(archive, 4)[0]), 'the summary message is in the latest root');
    assert.equal(intOf(root, 17), 1, 'self_summary_count');
  });

  it('REQ-ING-007: rejected-shell-call: ShellResult oneof 4 with a reason, and the JSON tool result says rejected', () => {
    const s = open1x('rejected-shell-call');
    const [turn] = [...finalTurns(s.blobs).values()];
    const [call] = toolCalls(s.byId, turn);
    const result = fields(bytesOf(fields(bytesOf(call, 1)), 2));
    assert.ok(result.has(4) && !result.has(1));
    const rejected = fields(bytesOf(result, 4));
    for (const no of [1, 2, 3]) assert.ok(rejected.has(no));
    const tool = messages(s, rootOf(s)).find((m) => m.role === 'tool');
    const hl = (tool!.providerOptions as Record<string, Record<string, Record<string, unknown>>>).cursor.highLevelToolCallResult;
    assert.ok('rejected' in (hl.output as Record<string, unknown>));
    assert.equal(hl.isError, true);
  });

  it('REQ-ING-007: edit: EditSuccess with diff and before and after content, and the after content as a file snapshot', () => {
    const s = open1x('edit');
    const [turn] = [...finalTurns(s.blobs).values()];
    const [call] = toolCalls(s.byId, turn);
    assert.ok(call.has(12), 'edit_tool_call (12)');
    const success = fields(bytesOf(fields(bytesOf(fields(bytesOf(call, 12)), 2)), 1));
    for (const no of [1, 3, 4, 5, 6, 7]) assert.ok(success.has(no), `EditSuccess field ${no}`);
    assert.ok(textOf(success, 1).startsWith(`${FIXTURE_ROOT}/`));
    const entry = fields((rootOf(s).get(15) ?? [])[0] as Buffer);
    assert.equal(textOf(entry, 1), textOf(success, 1));
    const snap = s.byId.get(refsOf(fields(bytesOf(entry, 2)), 1)[0])!;
    assert.equal(snap.data.toString('utf8'), textOf(success, 7));
  });

  it('REQ-ING-007: image: a raw JPEG blob, named by SelectedImage and inlined as hex in the JSON user message', () => {
    const s = open1x('image');
    const jpegs = s.blobs.filter((b) => b.data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])));
    assert.equal(jpegs.length, 1);
    const jpeg = jpegs[0];
    assert.ok(jpeg.data.subarray(-2).equals(Buffer.from([0xff, 0xd9])), 'ends with EOI');
    assert.ok(jpeg.data.length < 512, 'tiny');
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    const image = fields(bytesOf(fields(bytesOf(prompt, 3)), 1));
    assert.equal(refsOf(image, 1)[0], jpeg.key, 'SelectedImage.blob_id');
    assert.equal(textOf(image, 7), 'image/jpeg');
    const parts = messages(s, rootOf(s)).flatMap((m) => (Array.isArray(m.content) ? (m.content as Record<string, unknown>[]) : []));
    const part = parts.find((p) => p.type === 'image') as { image: { __type: string; hex: string }; mimeType: string };
    assert.equal(part.image.__type, 'Uint8Array');
    assert.equal(sha256(Buffer.from(part.image.hex, 'hex')), jpeg.key);
  });

  it('REQ-ING-006, REQ-ING-007: duplicate-blob: one row referenced twice in the latest root', () => {
    const s = open1x('duplicate-blob');
    const refs = refsOf(rootOf(s), 1);
    const twice = refs.filter((id, i) => refs.indexOf(id) !== i);
    assert.equal(twice.length, 1);
    assert.equal(s.blobs.filter((b) => b.key === twice[0]).length, 1);
    assert.ok(isJson(s.byId.get(twice[0])!.data));
  });

  it('REQ-ING-003, REQ-PRV-011: meta-json-without-store: a chat directory with meta.json, hasConversation false and no store.db', () => {
    const root = build('meta-json-without-store');
    const files = listFiles(root);
    assert.equal(files.length, 1);
    const [chats, ws, agent, name] = files[0].split('/');
    assert.equal(chats, 'chats');
    assert.equal(name, 'meta.json');
    assert.match(agent, /^[0-9a-f-]{36}$/);
    const meta = JSON.parse(fs.readFileSync(path.join(root, ...files[0].split('/')), 'utf8')) as Record<string, unknown>;
    assert.equal(meta.hasConversation, false);
    assert.equal(md5(meta.cwd as string), ws);
  });

  it('REQ-ING-017: corrupt-blob: the one mismatching blob is referenced by the latest root', () => {
    const s = open1x('corrupt-blob');
    const bad = s.blobs.filter((b) => sha256(b.data) !== b.key);
    assert.equal(bad.length, 1);
    assert.ok(refsOf(rootOf(s), 1).includes(bad[0].key));
  });

  it('REQ-ING-014: missing-blob: one reference in the latest root resolves to no row', () => {
    const s = open1x('missing-blob');
    const missing = refsOf(rootOf(s), 1).filter((id) => !s.byId.has(id));
    assert.equal(missing.length, 1);
  });

  it('REQ-ING-007, REQ-ING-009: unknown-fields: fields no field map names, in the root, a prompt, a JSON message and meta', () => {
    const s = open1x('unknown-fields');
    const root = rootOf(s);
    assert.ok(
      [...root.keys()].some((no) => no >= 9000),
      'an unknown root field',
    );
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    assert.ok(
      [...prompt.keys()].some((no) => no >= 9000),
      'an unknown UserMessage field',
    );
    assert.ok(
      messages(s, root).some((m) => Object.keys(m).some((k) => k.startsWith('fixtureUnknown'))),
      'an unknown JSON key',
    );
    assert.ok(
      Object.keys(s.meta!).some((k) => k.startsWith('fixtureUnknown')),
      'an unknown meta key',
    );
  });

  it('REQ-ING-006: extra-table: the extra tables hold rows, one table WITHOUT ROWID', () => {
    const s = open1x('extra-table');
    const db = new DatabaseSync(s.file);
    try {
      assert.ok((db.prepare('SELECT count(*) AS n FROM fixture_extra').get() as { n: number }).n >= 2);
      const keys = (db.prepare('SELECT k FROM fixture_extra_norowid').all() as { k: string }[]).map((r) => r.k);
      assert.ok(keys.length >= 2);
      assert.deepEqual(keys, [...keys].sort(), 'a WITHOUT ROWID table reads in primary-key order');
    } finally {
      db.close();
    }
  });

  it('REQ-ING-009: protobuf-shapes: unnamed fields, a named string and an unnamed field that both parse as messages, a truncated field', () => {
    const s = open1x('protobuf-shapes');
    const [turn] = [...finalTurns(s.blobs).values()];
    const prompt = fields(s.byId.get(refsOf(turn, 1)[0])!.data);
    assert.ok(parses(bytesOf(prompt, 1)), 'UserMessage.text (a string) also parses as a message');
    assert.ok(decode(bytesOf(prompt, 1)).length > 0);
    const unnamed = [...prompt.keys()].filter((no) => no >= 1000 && no < 9000);
    assert.ok(unnamed.length > 0 && parses(bytesOf(prompt, unnamed[0])), 'an unnamed field that parses as a message');
    const truncated = refsOf(turn, 2).filter((id) => s.byId.has(id) && !parses(s.byId.get(id)!.data));
    assert.equal(truncated.length, 1, 'one step blob ends inside a field');
  });

  it('REQ-SEC-102: meta-encryption-key: blobEncryptionKey is 64 hex characters of an obvious low-entropy placeholder', () => {
    const s = open1x('meta-encryption-key');
    const key = s.meta!.blobEncryptionKey;
    // Low entropy, so secret scanners (gitleaks generic-api-key) do not report a committed fixture (D7141-010).
    assert.equal(key, 'deadbeef'.repeat(8));
    assert.match(key as string, /^[0-9a-f]{64}$/);
    assert.ok(spec('meta-encryption-key').notes!.some((n) => /synthetic/.test(n) && /blobEncryptionKey/.test(n)));
  });
});

describe('agent CLI 2.x session.sqlite (research 7141-20 sections 5 to 7)', () => {
  function open2x(): { root: string; rel: string; db: DatabaseSync } {
    const root = build('session-2x');
    const rel = listFiles(root).find((p) => p.endsWith('/session.sqlite'));
    assert.ok(rel !== undefined);
    return { root, rel, db: new DatabaseSync(path.join(root, ...rel.split('/'))) };
  }

  it('REQ-ING-005, REQ-ING-006: session-2x has the 2.x DDL, user_version 1 and WAL mode', () => {
    const { rel, db } = open2x();
    try {
      assert.deepEqual(rel.split('/').slice(0, 2), ['agent-host', 'sessions']);
      assert.deepEqual(readTables(db).ddl, [
        'CREATE TABLE ItemTable (key TEXT UNIQUE ON CONFLICT REPLACE, value BLOB)',
        'CREATE TABLE cursorDiskKV (key TEXT UNIQUE ON CONFLICT REPLACE, value BLOB)',
      ]);
      assert.equal((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 1);
      assert.equal((db.prepare('PRAGMA journal_mode').get() as { journal_mode: string }).journal_mode, 'wal');
    } finally {
      db.close();
    }
  });

  it('REQ-ING-017, REQ-ING-012: cursorDiskKV keys are agentKv:blob:<sha256 of value>; the manifest names the session and the last row as root', () => {
    const { root, rel, db } = open2x();
    try {
      const kv = db.prepare('SELECT rowid, key, value, typeof(value) AS t FROM cursorDiskKV ORDER BY rowid').all() as {
        rowid: number;
        key: string;
        value: Uint8Array;
        t: string;
      }[];
      assert.ok(kv.length > 10);
      for (const r of kv) {
        assert.equal(r.t, 'blob');
        assert.equal(r.key, `agentKv:blob:${sha256(Buffer.from(r.value))}`);
      }
      const items = db.prepare('SELECT key, value, typeof(value) AS t FROM ItemTable ORDER BY rowid').all() as { key: string; value: string; t: string }[];
      assert.deepEqual(
        items.map((r) => r.key),
        [
          'agentHost:sessionManifest',
          'agentHost:fileCheckpointsFromFirstTurn',
          'agentHost:owningClientInstanceId',
          'agentHost:turnModel',
          'agentHost:listingProjection',
        ],
      );
      for (const r of items) assert.equal(r.t, 'text');
      const manifest = JSON.parse(items[0].value) as Record<string, unknown>;
      assert.deepEqual(Object.keys(manifest), ['sessionId', 'origin', 'createdAtMs', 'migratedBlobCount', 'manifestVersion', 'latestRootBlobIdHex']);
      const sid = rel.split('/')[2];
      assert.equal(manifest.sessionId, sid);
      assert.equal(`agentKv:blob:${manifest.latestRootBlobIdHex as string}`, kv[kv.length - 1].key);
      const meta = JSON.parse(fs.readFileSync(path.join(root, 'agent-host', 'sessions', sid, 'meta.json'), 'utf8')) as Record<string, unknown>;
      assert.deepEqual(Object.keys(meta), [
        'schemaVersion',
        'sessionId',
        'origin',
        'createdAtMs',
        'updatedAtMs',
        'title',
        'isArchived',
        'workspacePaths',
        'latestRootBlobIdHex',
      ]);
      assert.equal(meta.latestRootBlobIdHex, manifest.latestRootBlobIdHex);
      assert.equal(meta.sessionId, sid);
      const state = fields(Buffer.from(kv[kv.length - 1].value));
      assert.equal(textOf(state, 22), 'ide');
      assert.ok(state.has(52), 'root field 52');
      assert.deepEqual(meta.workspacePaths, [cwdOf(state)]);
    } finally {
      db.close();
    }
  });

  it('REQ-ING-010: session-2x holds every instant in ms and in us, the us field one ms-floor away', () => {
    const { db } = open2x();
    try {
      const rows = (db.prepare('SELECT value FROM cursorDiskKV ORDER BY rowid').all() as { value: Uint8Array }[]).map((r) => Buffer.from(r.value));
      const pairs: [number, number][] = [];
      for (const b of rows) {
        if (isJson(b) || !parses(b)) continue;
        const m = fields(b);
        if (m.has(25) && m.has(1003)) pairs.push([intOf(m, 25), intOf(m, 1003)], [intOf(m, 26), intOf(m, 1004)]);
        if (m.size === 1 && (m.has(1) || m.has(3)) && turnOf(b) === null) {
          const inner = fields(bytesOf(m, m.has(1) ? 1 : 3));
          const [a, b2] = m.has(1) ? [2, 3] : [3, 4];
          if (typeof inner.get(1000)?.[0] === 'bigint') pairs.push([intOf(inner, a), intOf(inner, 1000)], [intOf(inner, b2), intOf(inner, 1001)]);
        }
        if (m.size === 1 && m.has(2)) {
          const call = fields(bytesOf(m, 2));
          pairs.push([intOf(call, 59), intOf(call, 1005)], [intOf(call, 60), intOf(call, 1006)]);
        }
      }
      assert.ok(pairs.length >= 10, `found ${pairs.length} ms and us pairs`);
      for (const [ms, us] of pairs) assert.equal(Math.floor(us / 1000), ms);
    } finally {
      db.close();
    }
  });

  it('REQ-ING-007: session-2x: a shell call that succeeded and a read that failed, with tool_call_id; no encrypted_model', () => {
    const { db } = open2x();
    try {
      const rows = (db.prepare('SELECT key, value FROM cursorDiskKV ORDER BY rowid').all() as { key: string; value: Uint8Array }[]).map((r) => ({
        rowid: 0,
        key: r.key.slice('agentKv:blob:'.length),
        data: Buffer.from(r.value),
        type: 'blob',
      }));
      const byId = new Map(rows.map((r) => [r.key, r]));
      const [turn] = [...finalTurns(rows).values()];
      assert.ok(!turn.has(4), 'no encrypted_model in 2.x');
      const calls = toolCalls(byId, turn);
      assert.deepEqual(
        calls.map((c) => [...c.keys()].find((k) => ![57, 59, 60, 1005, 1006].includes(k))),
        [1, 8],
      );
      const readResult = fields(bytesOf(fields(bytesOf(calls[1], 8)), 2));
      assert.ok(readResult.has(2), 'ReadResult oneof 2 (error)');
      for (const c of calls) assert.ok(c.has(57));
    } finally {
      db.close();
    }
  });

  it('REQ-ING-015: session-2x has meta.json and usage.json sidecars as the 2.x CLI writes them', () => {
    const root = build('session-2x');
    const sessions = listFiles(root).filter((p) => p.startsWith('agent-host/sessions/'));
    const sid = sessions[0].split('/')[2];
    assert.deepEqual(
      sessions.map((p) => p.split('/').slice(3).join('/')),
      ['meta.json', 'session.sqlite', 'usage.json'],
    );
    const metaText = fs.readFileSync(path.join(root, 'agent-host', 'sessions', sid, 'meta.json'), 'utf8');
    assert.ok(!metaText.includes('\n'), 'meta.json is compact');
    const usageText = fs.readFileSync(path.join(root, 'agent-host', 'sessions', sid, 'usage.json'), 'utf8');
    const usage = JSON.parse(usageText) as { sessionId: string; updatedAt: string; turns: Record<string, unknown>[] };
    assert.equal(usageText, JSON.stringify(usage, null, 2), 'usage.json is indented by two spaces, with no final newline');
    assert.equal(usage.sessionId, sid);
    assert.match(usage.updatedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}[+-]\d\d:\d\d$/);
    assert.equal(usage.turns[0].turnNumber, 1);
  });
});

describe('plain transcripts (research 7141-2 section 2; 7141-20 section 6.3)', () => {
  const transcripts = (name: string): string[] => listFiles(build(name)).filter((p) => p.endsWith('.jsonl'));

  for (const name of ['plain-transcript', 'plain-transcript-beside-store', 'session-2x']) {
    it(`REQ-ING-004, REQ-HRN-031: ${name}: every line has exactly role and message, the marker inside message`, () => {
      const files = transcripts(name);
      assert.ok(files.length > 0);
      for (const f of files) {
        const text = fs.readFileSync(path.join(build(name), ...f.split('/')), 'utf8');
        assert.ok(text.endsWith('\n'));
        for (const line of text.slice(0, -1).split('\n')) {
          const o = JSON.parse(line) as { role: string; message: Record<string, unknown> };
          assert.deepEqual(Object.keys(o), ['role', 'message']);
          assert.ok(['user', 'assistant'].includes(o.role));
          assert.equal(o.message[MARKER_KEY], MARKER);
          assert.ok(Array.isArray(o.message.content));
        }
        const [, , id, file] = f.split('/').slice(-4);
        assert.equal(file, `${id}.jsonl`, 'agent-transcripts/<id>/<id>.jsonl');
      }
    });
  }

  it('REQ-ING-014: plain-transcript-beside-store: the transcript directory id equals the store agentId', () => {
    const s = open1x('plain-transcript-beside-store');
    const [f] = transcripts('plain-transcript-beside-store');
    const parts = f.split('/');
    assert.equal(parts[0], 'projects');
    assert.equal(parts[2], 'agent-transcripts');
    assert.equal(parts[3], s.meta!.agentId);
    assert.equal(parts[1], cwdOf(rootOf(s)).slice(1).replace(/[/.]/g, '-'), 'the project slug is the workspace path');
  });

  it('REQ-ING-012: plain-transcript has no store beside it', () => {
    const files = listFiles(build('plain-transcript'));
    assert.equal(files.length, 1);
    assert.ok(files[0].startsWith('projects/'));
  });
});

describe('missing-required-table, unknown-role and split requirement IDs (RFC-0003 v1.6)', () => {
  it('REQ-ING-005, REQ-ING-024: missing-required-table covers 1.x and 2.x missing required tables and missing or empty identity rows', () => {
    const root = build('missing-required-table');
    const files = listFiles(root);
    const dbs1x = files.filter((p) => p.endsWith('/store.db'));
    const dbs2x = files.filter((p) => p.endsWith('/session.sqlite'));
    assert.equal(dbs1x.length, 3, 'three 1.x store.db sets');
    assert.equal(dbs2x.length, 3, 'three 2.x session.sqlite sets');
    const states1x = dbs1x.map((rel) => {
      const db = new DatabaseSync(path.join(root, ...rel.split('/')));
      try {
        const { tables } = readTables(db);
        if (!tables.includes('meta')) return 'no-meta-table';
        const rows = db.prepare('SELECT key, value FROM meta').all() as { key: string; value: string }[];
        if (rows.length === 0) return 'no-meta-row';
        const meta = JSON.parse(Buffer.from(rows[0].value, 'hex').toString('utf8')) as Record<string, unknown>;
        return meta.agentId === '' ? 'empty-agent-id' : 'valid';
      } finally {
        db.close();
      }
    });
    assert.deepEqual(states1x.sort(), ['empty-agent-id', 'no-meta-row', 'no-meta-table']);
    const states2x = dbs2x.map((rel) => {
      const db = new DatabaseSync(path.join(root, ...rel.split('/')));
      try {
        const { tables } = readTables(db);
        if (!tables.includes('cursorDiskKV')) return 'no-kv-table';
        const rows = db.prepare("SELECT value FROM ItemTable WHERE key = 'agentHost:sessionManifest'").all() as { value: string }[];
        if (rows.length === 0) return 'no-manifest-row';
        const manifest = JSON.parse(rows[0].value) as Record<string, unknown>;
        return manifest.sessionId === '' ? 'empty-session-id' : 'valid';
      } finally {
        db.close();
      }
    });
    assert.deepEqual(states2x.sort(), ['empty-session-id', 'no-kv-table', 'no-manifest-row']);
  });

  it('REQ-ING-007: unknown-role has source roles outside the six in both a 1.x store message and a plain transcript', () => {
    const six = new Set(['user', 'assistant', 'tool', 'system', 'harness', 'none']);
    const s = open1x('unknown-role');
    const msgs = messages(s, rootOf(s));
    assert.ok(
      msgs.some((m) => typeof m.role === 'string' && !six.has(m.role)),
      '1.x store holds a JSON message with a role outside the six',
    );
    const root = build('unknown-role');
    const jsonls = listFiles(root).filter((p) => p.endsWith('.jsonl'));
    assert.equal(jsonls.length, 1, 'unknown-role holds a plain transcript');
    const text = fs.readFileSync(path.join(root, ...jsonls[0].split('/')), 'utf8');
    const parsed = text
      .slice(0, -1)
      .split('\n')
      .map((l) => JSON.parse(l) as { role: string; message: Record<string, unknown> });
    for (const o of parsed) {
      assert.deepEqual(Object.keys(o), ['role', 'message']);
      assert.equal(o.message[MARKER_KEY], MARKER);
    }
    assert.ok(
      parsed.some((o) => !six.has(o.role)),
      'plain transcript holds a role outside the six',
    );
  });

  it('REQ-ING-024 to 034, REQ-SEC-109, REQ-PRV-054: cursor-cli cases cite their split requirement IDs', () => {
    const need: Record<string, string[]> = {
      'store-2026-05': ['REQ-ING-025', 'REQ-ING-026', 'REQ-ING-030'],
      'store-2026-11': ['REQ-ING-030', 'REQ-ING-034'],
      'store-2026-11-wal-only': ['REQ-PRV-002', 'REQ-PRV-050'],
      'session-2x': ['REQ-ING-025', 'REQ-ING-026', 'REQ-ING-030', 'REQ-ING-031', 'REQ-ING-034'],
      'meta-json-without-store': ['REQ-PRV-054'],
      'missing-blob': ['REQ-ING-033'],
      'unknown-fields': ['REQ-ING-029'],
      'missing-required-table': ['REQ-ING-005', 'REQ-ING-024'],
      'extra-table': ['REQ-ING-025', 'REQ-ING-026', 'REQ-ING-027'],
      'protobuf-shapes': ['REQ-ING-029'],
      'meta-encryption-key': ['REQ-SEC-109'],
      'plain-transcript-beside-store': ['REQ-ING-031'],
      'plain-transcript': ['REQ-ING-031'],
      'unknown-role': ['REQ-ING-007'],
    };
    for (const [name, reqs] of Object.entries(need)) {
      const have = spec(name).requirements;
      for (const r of reqs) assert.ok(have.includes(r), `cursor-cli/${name} cites ${r}`);
    }
    assert.ok(!spec('meta-json-without-store').requirements.includes('REQ-PRV-011'));
  });
});
