// Property tests for RFC-0003's [property] record-mapping requirements
// REQ-ING-006, 008, 011, 026 and 028 (mission 65ce-25-1). Every input comes
// from a seeded Rng (fixtures/synthetic/generators/lib/rng.ts), so a failing
// case replays from the seed and case index in its assertion message. Every
// expected value comes from the generated input and from RFC-0002's
// "Locators" table, never from the adapters under test (REQ-BLD-098).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { Rng } from '../../../fixtures/synthetic/generators/lib/rng.ts';
import {
  CURSOR_CLI_ADAPTER_VERSION,
  type ParsedRecord,
  type ParsedTranscriptResult,
  parseAntigravityArtifact,
  parseClaudeCodeJsonl,
  parseCodexJsonl,
  parseCursorCliArtifact,
  parseForeignSqliteInWorkerSync,
  type SqliteColumnCell,
  type SqliteTableDump,
  type SqliteTableRow,
  type SqliteWorkerSuccess,
} from '../src/index.ts';

const SEED = '65ce-25-1-record-properties';
// Cases per JSON Lines adapter; each parses in memory.
const JSONL_CASES = 25;
// Sets per SQLite family (24 in all, shared by the three SQLite properties);
// each set spawns one parse worker, so the count stays small enough for
// `npm run check` to finish under 60 s.
const SQLITE_SETS = 8;
const SYNTHETIC_CWD = '/synthetic/viewsesh-fixture/project';
const FIXTURE_MARK = 'viewsesh-synthetic-fixture';

const UTF8 = new TextEncoder();
const sha = (b: Uint8Array | string): string => createHash('sha256').update(b).digest('hex');
const hexOf = (s: string): string => Buffer.from(s, 'utf8').toString('hex');
const bytesHex = (b: Uint8Array): string => Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('hex');
const cmpBytes = (a: string, b: string): number => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
const cmpBig = (a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0);

// ---------------------------------------------------------------- JSON values

type JNode =
  | { t: 'num'; text: string }
  | { t: 'str'; v: string }
  | { t: 'lit'; v: boolean | null }
  | { t: 'arr'; items: JNode[] }
  | { t: 'obj'; entries: [string, JNode][] };
type Seg = string | number;
type Leaf = { path: string; segs: Seg[]; node: JNode };

// Number tokens whose text a JavaScript number cannot keep: digits past 2^53,
// a negative zero, trailing zeros, exponents and an overflow (RFC-0003 test
// plan, `claude-code/json-numbers`).
const NUMBER_TEXTS = [
  '0',
  '-0',
  '0.10',
  '1.0',
  '1e400',
  '-1E-7',
  '2.5e+3',
  '9007199254740993',
  '-9007199254740993',
  '9223372036854775809',
  '18446744073709551617',
  '123456789012345678901234567890',
  '3.14159265358979323846264338327950288',
];
// Strings a coercing reader would turn into another type (RFC-0003 test plan).
const AMBIGUOUS_STRINGS = ['true', 'false', 'null', '1', '0', '-0', '1e5', '0.10', '9007199254740993', 'NaN', '[]', '{}', ' 1', '01', ''];
const WORDS = ['lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur'];
// Keys include the characters a field path uses (`.`, `[`, `]`, `\`) and the
// empty key, so two values can share a path unless each key is escaped
// (REQ-ING-008).
const KEYS = ['alpha', 'beta', 'gamma', 'delta', 'n', 'v', 'k1', 'lorem', 'ipsum', 'cl\u{E9}', 'k\u{1F600}', 'a.b', 'x[0]', '[', ']', '\\', 'p\\q', ''];

const s = (v: string): JNode => ({ t: 'str', v });
const num = (text: string): JNode => ({ t: 'num', text });
const obj = (...entries: [string, JNode][]): JNode => ({ t: 'obj', entries });
const arr = (...items: JNode[]): JNode => ({ t: 'arr', items });

function genNumberText(rng: Rng): string {
  if (rng.int(3) > 0) return rng.pick(NUMBER_TEXTS);
  let digits = String(rng.range(1, 9));
  for (let i = rng.range(1, 40); i > 1; i -= 1) digits += String(rng.int(10));
  const frac = rng.int(3) === 0 ? `.${rng.range(0, 99_999)}` : '';
  return `${rng.int(2) === 0 ? '-' : ''}${digits}${frac}`;
}

function genObj(rng: Rng, depth: number, n: number): [string, JNode][] {
  const keys = [...KEYS];
  return Array.from({ length: Math.min(n, keys.length) }, () => [keys.splice(rng.int(keys.length), 1)[0], genNode(rng, depth + 1)] as [string, JNode]);
}

function genNode(rng: Rng, depth: number): JNode {
  const r = rng.int(depth >= 3 ? 3 : 5);
  if (r === 0) return num(genNumberText(rng));
  if (r === 1) return s(rng.int(3) === 0 ? rng.pick(WORDS) : rng.pick(AMBIGUOUS_STRINGS));
  if (r === 2) return { t: 'lit', v: rng.pick([true, false, null]) };
  if (r === 3) return { t: 'arr', items: Array.from({ length: rng.int(4) }, () => genNode(rng, depth + 1)) };
  return { t: 'obj', entries: genObj(rng, depth, rng.int(4)) };
}

function ser(n: JNode, sp: boolean): string {
  const sep = sp ? ', ' : ',';
  switch (n.t) {
    case 'num':
      return n.text;
    case 'str':
    case 'lit':
      return JSON.stringify(n.v);
    case 'arr':
      return `[${n.items.map((x) => ser(x, sp)).join(sep)}]`;
    case 'obj':
      return `{${n.entries.map(([k, v]) => `${JSON.stringify(k)}:${sp ? ' ' : ''}${ser(v, sp)}`).join(sep)}}`;
  }
}

// Raw-number paths: keys joined by `.`, array indexes as `[i]` (`a.b[1].c`),
// with `\`, `.`, `[` and `]` inside a key escaped by `\`, so every path names
// one value: the key `a.b` is `a\.b`, the key `` under `x` is `x.`.
const escKey = (k: string): string => k.replace(/[\\.[\]]/g, '\\$&');
const pathOf = (segs: readonly Seg[]): string =>
  segs.reduce<string>((p, seg, i) => (typeof seg === 'number' ? `${p}[${seg}]` : i === 0 ? escKey(seg) : `${p}.${escKey(seg)}`), '');

// A dotted key beside a nested one, an indexed key beside an array, and an
// empty key beside its child's name: pairs that share a path unless keys are
// escaped.
const collidingPairs = (rng: Rng): [string, JNode][] => [
  ['a.b', num(genNumberText(rng))],
  ['a', obj(['b', num(genNumberText(rng))])],
  ['x[0]', num(genNumberText(rng))],
  ['x', arr(num(genNumberText(rng)))],
  ['', obj(['m', num(genNumberText(rng))])],
  ['m', num(genNumberText(rng))],
];

// Repeated keys: a JSON object keeps each key's last member (RFC 8259 leaves
// it open; JSON.parse and the adapters keep the last), so an earlier member's
// numbers leave the parsed output.
const repeatedKeys = (rng: Rng): [string, JNode][] => [
  ['d', num(genNumberText(rng))],
  ['d', s(rng.pick(AMBIGUOUS_STRINGS))],
  ['e', obj(['b', num(genNumberText(rng))], ['c', arr(num(genNumberText(rng)))])],
  ['e', s(rng.pick(WORDS))],
  ['f', s(rng.pick(AMBIGUOUS_STRINGS))],
  ['f', num(genNumberText(rng))],
];

// The leaves the parsed value holds: for a repeated key, its last member only.
function leaves(n: JNode, segs: Seg[] = [], out: Leaf[] = []): Leaf[] {
  if (n.t === 'obj') n.entries.forEach(([k, v], i) => void (n.entries.findLastIndex(([k2]) => k2 === k) === i && leaves(v, [...segs, k], out)));
  else if (n.t === 'arr') n.items.forEach((v, i) => void leaves(v, [...segs, i], out));
  else out.push({ path: pathOf(segs), segs, node: n });
  return out;
}

function valueAt(data: unknown, segs: readonly Seg[]): unknown {
  let cur: unknown = data;
  for (const seg of segs) {
    if (cur === null || typeof cur !== 'object' || !Object.hasOwn(cur, seg)) return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

// REQ-ING-008: every number leaf's source text is the record's raw number at its path.
function checkNumbers(rec: ParsedRecord, node: JNode, where: string): number {
  let n = 0;
  for (const leaf of leaves(node)) {
    if (leaf.node.t !== 'num') continue;
    assert.equal(rec.rawNumbers[leaf.path], leaf.node.text, `${where}: number at ${leaf.path} keeps its source text`);
    assert.equal(typeof valueAt(rec.data, leaf.segs), 'number', `${where}: number at ${leaf.path} stays a number`);
    n += 1;
  }
  // The raw numbers are exactly the parsed value's numbers: none from a member a repeated key replaced.
  const want = leaves(node)
    .filter((l) => l.node.t === 'num')
    .map((l) => l.path)
    .sort();
  assert.deepEqual(Object.keys(rec.rawNumbers).sort(), want, `${where}: raw numbers name exactly the parsed value's numbers`);
  return n;
}

// REQ-ING-028: every string, boolean and null leaf keeps its type and value.
function checkTypes(rec: ParsedRecord, node: JNode, where: string): number {
  let n = 0;
  for (const leaf of leaves(node)) {
    if (leaf.node.t === 'str') {
      assert.equal(valueAt(rec.data, leaf.segs), leaf.node.v, `${where}: string ${JSON.stringify(leaf.node.v)} at ${leaf.path} stays a string`);
      assert.equal(Object.hasOwn(rec.rawNumbers, leaf.path), false, `${where}: string at ${leaf.path} is not read as a number`);
      n += 1;
    } else if (leaf.node.t === 'lit') {
      assert.equal(valueAt(rec.data, leaf.segs), leaf.node.v, `${where}: ${String(leaf.node.v)} at ${leaf.path} keeps its type`);
      n += 1;
    }
  }
  return n;
}

// ------------------------------------------------------------ JSON Lines files

type JsonlAdapter = 'claude-code' | 'codex' | 'cursor-cli' | 'antigravity';
const JSONL_ADAPTERS: readonly JsonlAdapter[] = ['claude-code', 'codex', 'cursor-cli', 'antigravity'];
const JSONL_PARSERS: Readonly<Record<JsonlAdapter, (b: Uint8Array) => ParsedTranscriptResult>> = {
  'claude-code': (b) => parseClaudeCodeJsonl(b),
  codex: (b) => parseCodexJsonl(b),
  'cursor-cli': (b) => parseCursorCliArtifact({ kind: 'jsonl', bytes: b }),
  antigravity: (b) => parseAntigravityArtifact({ kind: 'jsonl', bytes: b }),
};
// Lines that are not JSON objects; each still owns one record.
const MALFORMED = ['', '   ', 'not json', '{"type":', '[1,2,3]', '{"a":1}}'];
const CC_TYPES = ['user', 'assistant', 'system', 'progress', 'attachment', 'mystery-type'];
const CODEX_TYPES = ['session_meta', 'turn_context', 'response_item', 'event_msg', 'compacted', 'mystery_type'];

type GenLine = { text: string; node: JNode | null };
type JsonlCase = { adapter: JsonlAdapter; seed: string; lines: GenLine[]; offsets: number[]; result: ParsedTranscriptResult };

const tsAt = (k: number): string => `2026-01-01T00:${String(Math.floor(k / 60) % 60).padStart(2, '0')}:${String(k % 60).padStart(2, '0')}.000Z`;
const extra = (rng: Rng): JNode => ({
  t: 'obj',
  entries: [
    ...genObj(rng, 1, rng.range(1, 5)),
    ...(rng.int(2) === 0 ? [['pair', obj(...collidingPairs(rng))] as [string, JNode]] : []),
    ...(rng.int(2) === 0 ? [['rep', obj(...repeatedKeys(rng))] as [string, JNode]] : []),
  ],
});
const textParts = (rng: Rng): JNode => arr(...Array.from({ length: rng.range(1, 3) }, () => obj(['type', s('text')], ['text', s(rng.pick(WORDS))])));

function lineObject(adapter: JsonlAdapter, rng: Rng, k: number, sessionId: string): JNode {
  if (adapter === 'claude-code') {
    const message = obj(['role', s(rng.pick(['user', 'assistant']))], ['content', textParts(rng)], ['extra', extra(rng)]);
    return obj(
      ['type', s(rng.pick(CC_TYPES))],
      ['uuid', s(`00000000-0000-4000-8000-${rng.hex(12)}`)],
      ['sessionId', s(sessionId)],
      ['cwd', s(SYNTHETIC_CWD)],
      ['timestamp', s(tsAt(k))],
      ['message', message],
      ['extra', extra(rng)],
    );
  }
  if (adapter === 'codex')
    return obj(['timestamp', s(tsAt(k))], ['type', s(rng.pick(CODEX_TYPES))], ['payload', obj(['cwd', s(SYNTHETIC_CWD)], ...genObj(rng, 1, 4))]);
  if (adapter === 'cursor-cli') {
    const message = obj(['content', textParts(rng)], ['viewsesh_fixture', s(FIXTURE_MARK)], ...genObj(rng, 1, 3));
    return obj(['role', s(rng.pick(['user', 'assistant', 'tool', 'robot']))], ['message', message]);
  }
  return obj(
    ['step_index', num(String(k))],
    ['source', s(rng.pick(['MODEL', 'USER_EXPLICIT', 'SYSTEM', 'OTHER']))],
    ['type', s(rng.pick(['GENERIC', 'PLANNER_RESPONSE']))],
    ['status', s('DONE')],
    ['created_at', s(tsAt(k))],
    ['viewsesh_fixture', s(FIXTURE_MARK)],
    ['content', s(rng.pick(WORDS))],
    ['extra', extra(rng)],
  );
}

// One part of a Claude Code API response split over several lines that share
// `message.id` (REQ-ING-011).
function splitPart(rng: Rng, k: number, sessionId: string, messageId: string): JNode {
  const message = obj(
    ['id', s(messageId)],
    ['role', s('assistant')],
    ['content', textParts(rng)],
    ['usage', obj(['output_tokens', num(String(rng.range(1, 999)))])],
  );
  const head: [string, JNode][] = [
    ['type', s('assistant')],
    ['uuid', s(`00000000-0000-4000-8000-${rng.hex(12)}`)],
    ['sessionId', s(sessionId)],
  ];
  return obj(...head, ['cwd', s(SYNTHETIC_CWD)], ['timestamp', s(tsAt(k))], ['message', message]);
}

function genJsonlCase(adapter: JsonlAdapter, c: number): JsonlCase {
  const seed = `${SEED}/jsonl/${adapter}/${c}`;
  const rng = new Rng(seed);
  const sessionId = `00000000-0000-4000-8000-${rng.hex(12)}`;
  const groups = [`msg_${rng.hex(8)}`, `msg_${rng.hex(8)}`];
  const lines: GenLine[] = [];
  for (let k = 0, n = rng.range(1, 30); k < n; k += 1) {
    const r = rng.int(10);
    if (r === 0 && lines.length > 0) lines.push({ ...lines[rng.int(lines.length)] });
    else if (r === 1) lines.push({ text: rng.pick(MALFORMED), node: null });
    else {
      const node = r <= 3 && adapter === 'claude-code' ? splitPart(rng, k, sessionId, rng.pick(groups)) : lineObject(adapter, rng, k, sessionId);
      // At the top level an empty key's child once shared its sibling's path.
      if (node.t === 'obj' && rng.int(3) === 0) node.entries.push(...collidingPairs(rng));
      lines.push({ text: ser(node, rng.int(4) === 0), node });
    }
  }
  const bom = rng.int(8) === 0;
  const parts: Uint8Array[] = bom ? [new Uint8Array([0xef, 0xbb, 0xbf])] : [];
  const offsets: number[] = [];
  let off = bom ? 3 : 0;
  lines.forEach((ln, k) => {
    const last = k === lines.length - 1;
    const eol = last ? (ln.text === '' ? '\n' : rng.pick(['', '\n', '\r\n'])) : rng.pick(['\n', '\r\n']);
    const b = UTF8.encode(ln.text + eol);
    offsets.push(off);
    parts.push(b);
    off += b.byteLength;
  });
  const result = JSONL_PARSERS[adapter](new Uint8Array(Buffer.concat(parts)));
  return { adapter, seed, lines, offsets, result };
}

let jsonlCorpus: JsonlCase[] | null = null;
const jsonlCases = (): JsonlCase[] => (jsonlCorpus ??= JSONL_ADAPTERS.flatMap((a) => Array.from({ length: JSONL_CASES }, (_, c) => genJsonlCase(a, c))));

// ----------------------------------------------------------------- SQLite sets

type SqlVal = bigint | number | string | Uint8Array | null;
type Row = { rowid: bigint | null; values: SqlVal[]; json: JNode | null };
type TableSpec = {
  name: string;
  ddl: string;
  columns: string[];
  withoutRowid: boolean;
  // Rowid tables whose integer primary key is the rowid insert it as a column.
  rowidIsColumn: boolean;
  pkCols: number[];
  kv: { key: number; value: number } | null;
  rows: Row[];
};
type Family = 'cursor-cli-1x' | 'cursor-cli-2x' | 'antigravity';
type SqliteCase = { family: Family; seed: string; tables: TableSpec[]; dump: SqliteWorkerSuccess; result: ParsedTranscriptResult };

const FAMILIES: readonly Family[] = ['cursor-cli-1x', 'cursor-cli-2x', 'antigravity'];
// Extra table names: SQLite-like prefixes that are not `sqlite_`, the phrase
// `without rowid` in a rowid table's name, and a code point above U+FFFF
// beside one in U+E000 to U+FFFF, whose UTF-8 byte order and UTF-16 order
// differ (REQ-ING-026).
const EXTRA_NAMES = [
  'notes',
  'Zeta',
  'aux_rows',
  'sqliteX',
  'sqlitedata',
  'SQLiteNotes',
  '\u{E000}pua',
  '\u{FFFD}rep',
  '\u{10000}astral',
  '\u{1F600}smile',
  '\u{E9}t\u{E9}',
  'x without rowid',
  'a"quote',
  'with space',
];
const INTS = [0n, 1n, -1n, 9_007_199_254_740_993n, -9_223_372_036_854_775_808n, 9_223_372_036_854_775_807n];
const REALS = [0.1, -2.5, 1e300, Math.PI, 5e-324];
const quoteIdent = (n: string): string => `"${n.replaceAll('"', '""')}"`;
const uuid = (rng: Rng): string => `${rng.hex(8)}-${rng.hex(4)}-4${rng.hex(3)}-8${rng.hex(3)}-${rng.hex(12)}`;

function genCell(rng: Rng): SqlVal {
  const r = rng.int(5);
  if (r === 0) return rng.int(2) === 0 ? rng.pick(INTS) : BigInt(rng.range(-1000, 1000));
  if (r === 1) return rng.pick(REALS);
  if (r === 2) return rng.int(2) === 0 ? rng.pick(AMBIGUOUS_STRINGS) : rng.pick(WORDS);
  if (r === 3) return new Uint8Array(rng.bytes(rng.range(0, 12)));
  return null;
}

function genRowids(rng: Rng, n: number, positive = false): bigint[] {
  const pool = positive ? [1n, 2n ** 53n + 1n, 9_223_372_036_854_775_807n] : [0n, -1n, 2n ** 53n + 1n, 9_223_372_036_854_775_807n, -9_223_372_036_854_775_808n];
  const out = new Set<bigint>();
  while (out.size < n) out.add(rng.int(4) === 0 ? rng.pick(pool) : BigInt(positive ? rng.range(1, 500) : rng.range(-200, 300)));
  return [...out];
}

// A key-value value: a JSON message, opaque bytes, a JPEG-like value, text
// bytes, or a repeat of an earlier value (a rewritten blob or a repeated state
// snapshot, REQ-ING-011).
function kvValue(rng: Rng, prev: readonly Row[], valueCol: number): { value: SqlVal; json: JNode | null } {
  const r = rng.int(5);
  if (r === 0 && prev.length > 0) {
    const p = prev[rng.int(prev.length)];
    return { value: p.values[valueCol], json: p.json };
  }
  if (r === 1) return { value: new Uint8Array(rng.bytes(rng.range(1, 40))), json: null };
  if (r === 2) return { value: new Uint8Array([0xff, 0xd8, 0xff, ...rng.bytes(8)]), json: null };
  const json = obj(
    ['role', s(rng.pick(['user', 'assistant', 'tool']))],
    ['id', s(uuid(rng))],
    ['content', s(rng.pick(WORDS))],
    ['viewsesh_fixture', s(FIXTURE_MARK)],
    ['extra', extra(rng)],
  );
  return { value: r === 3 ? UTF8.encode(ser(json, false)) : ser(json, rng.int(2) === 0), json };
}

function kvTable(rng: Rng, name: string, keyCol: string, valCol: string, keyType: string, rowidDdl: string, keys: string[], first?: Row): TableSpec {
  const wr = rng.int(3) === 0;
  const ddl = wr ? `CREATE TABLE ${name} (${keyCol} ${keyType} PRIMARY KEY, ${valCol} BLOB) WITHOUT ROWID` : rowidDdl;
  const rowids = genRowids(rng, keys.length + 1);
  const rows: Row[] = first ? [{ ...first, rowid: wr ? null : rowids[keys.length] }] : [];
  keys.forEach((key, i) => {
    const v = kvValue(rng, rows, 1);
    rows.push({ rowid: wr ? null : rowids[i], values: [key, v.value], json: v.json });
  });
  return { name, ddl, columns: [keyCol, valCol], withoutRowid: wr, rowidIsColumn: false, pkCols: wr ? [0] : [], kv: { key: 0, value: 1 }, rows };
}

function requiredTables(family: Family, rng: Rng): TableSpec[] {
  const nKeys = rng.range(0, 8);
  if (family === 'cursor-cli-1x') {
    const ident = obj(
      ['agentId', s(uuid(rng))],
      ['createdAt', num(String(rng.range(1, 2) * 1_700_000_000_000))],
      ['name', s(rng.pick(WORDS))],
      ['extra', extra(rng)],
    );
    const metaFirst: Row = { rowid: null, values: ['0', hexOf(ser(ident, false))], json: ident };
    const metaKeys = Array.from({ length: rng.range(0, 3) }, (_, i) => `k${i}`);
    const meta = kvTable(rng, 'meta', 'key', 'value', 'TEXT', 'CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT)', metaKeys, metaFirst);
    // meta values are text: a JSON message's bytes become its text.
    for (const r of meta.rows) if (r.values[1] instanceof Uint8Array) r.values[1] = r.json ? ser(r.json, false) : hexOf(bytesHex(r.values[1]));
    // Only row `0` holds hex-encoded JSON; a copy of it under another key is plain text.
    for (const r of meta.rows.slice(1)) if (r.values[1] === metaFirst.values[1]) r.json = null;
    const blobKeys = Array.from({ length: nKeys }, () => rng.hex(64));
    return [kvTable(rng, 'blobs', 'id', 'data', 'TEXT', 'CREATE TABLE blobs (id TEXT PRIMARY KEY, data BLOB)', blobKeys), meta];
  }
  if (family === 'cursor-cli-2x') {
    const ident = obj(['sessionId', s(uuid(rng))], ['createdAtMs', num(String(1_700_000_000_000 + rng.range(0, 99_999)))], ['extra', extra(rng)]);
    const first: Row = { rowid: null, values: ['agentHost:sessionManifest', ser(ident, false)], json: ident };
    const itemKeys = Array.from({ length: rng.range(0, 3) }, (_, i) => `agentHost:k${i}`);
    const rowidDdl = (n: string) => `CREATE TABLE ${n} (key TEXT UNIQUE ON CONFLICT REPLACE, value BLOB)`;
    const blobKeys = Array.from({ length: nKeys }, () => `agentKv:blob:${rng.hex(64)}`);
    return [
      kvTable(rng, 'ItemTable', 'key', 'value', 'TEXT', rowidDdl('ItemTable'), itemKeys, first),
      kvTable(rng, 'cursorDiskKV', 'key', 'value', 'TEXT', rowidDdl('cursorDiskKV'), blobKeys),
    ];
  }
  const metaRow: Row = { rowid: genRowids(rng, 1)[0], values: [uuid(rng), uuid(rng), 1n, BigInt(rng.range(0, 9))], json: null };
  const trajectoryMeta: TableSpec = {
    name: 'trajectory_meta',
    ddl: 'CREATE TABLE trajectory_meta (trajectory_id TEXT, cascade_id TEXT, trajectory_type INTEGER, source INTEGER)',
    columns: ['trajectory_id', 'cascade_id', 'trajectory_type', 'source'],
    withoutRowid: false,
    rowidIsColumn: false,
    pkCols: [],
    kv: null,
    rows: [metaRow],
  };
  const wr = rng.int(3) === 0;
  const rowids = genRowids(rng, nKeys);
  const idxs = genRowids(rng, nKeys);
  const steps: TableSpec = {
    name: 'steps',
    ddl: wr
      ? 'CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB) WITHOUT ROWID'
      : 'CREATE TABLE steps (idx INTEGER, step_type INTEGER, status INTEGER, metadata BLOB)',
    columns: ['idx', 'step_type', 'status', 'metadata'],
    withoutRowid: wr,
    rowidIsColumn: false,
    pkCols: wr ? [0] : [],
    kv: null,
    rows: [],
  };
  for (let i = 0; i < nKeys; i += 1) {
    const meta =
      rng.int(3) === 0 && steps.rows.length > 0
        ? steps.rows[rng.int(steps.rows.length)].values[3]
        : rng.int(4) === 0
          ? null
          : new Uint8Array(rng.bytes(rng.range(0, 16)));
    steps.rows.push({ rowid: wr ? null : rowids[i], values: [idxs[i], BigInt(rng.pick([132, 15, 23])), 3n, meta], json: null });
  }
  return [steps, trajectoryMeta];
}

function extraTable(rng: Rng, name: string): TableSpec {
  const q = quoteIdent(name);
  const kind = rng.int(4);
  const n = rng.range(0, 8);
  if (kind === 0) {
    // Untyped rowid table; repeated rows stay their own records (REQ-ING-011).
    const rowids = genRowids(rng, n);
    const rows: Row[] = [];
    for (let i = 0; i < n; i += 1) {
      const values = rng.int(4) === 0 && rows.length > 0 ? [...rows[rng.int(rows.length)].values] : [genCell(rng), genCell(rng), genCell(rng)];
      rows.push({ rowid: rowids[i], values, json: null });
    }
    return { name, ddl: `CREATE TABLE ${q} (c0, c1, c2)`, columns: ['c0', 'c1', 'c2'], withoutRowid: false, rowidIsColumn: false, pkCols: [], kv: null, rows };
  }
  if (kind === 1) {
    // A rowid table with a text primary key whose CREATE text holds the words
    // WITHOUT ROWID: its records follow rowid order, not key order.
    const rowids = genRowids(rng, n);
    const keys = new Set<string>();
    while (keys.size < n) keys.add(`k${rng.hex(4)}`);
    const rows = [...keys].map((k, i): Row => ({ rowid: rowids[i], values: [k, genCell(rng), 'kept WITHOUT ROWID text'], json: null }));
    const ddl = `CREATE TABLE ${q} (k TEXT PRIMARY KEY, c1, note DEFAULT 'kept WITHOUT ROWID text')`;
    return { name, ddl, columns: ['k', 'c1', 'note'], withoutRowid: false, rowidIsColumn: false, pkCols: [], kv: null, rows };
  }
  if (kind === 2) {
    // WITHOUT ROWID with a composite key declared in the other column order.
    const k1s = genRowids(rng, n);
    const rows = k1s.map((k1): Row => ({ rowid: null, values: [genCell(rng), k1, rng.pick(['a', 'b', 'c']), genCell(rng)], json: null }));
    const ddl = `CREATE TABLE ${q} (c0, k1 INTEGER, k2 TEXT, c3, PRIMARY KEY (k2, k1)) WITHOUT ROWID`;
    return { name, ddl, columns: ['c0', 'k1', 'k2', 'c3'], withoutRowid: true, rowidIsColumn: false, pkCols: [2, 1], kv: null, rows };
  }
  // AUTOINCREMENT makes SQLite's own `sqlite_sequence` table, which gives no record.
  const ids = genRowids(rng, n, true);
  const rows = ids.map((id): Row => ({ rowid: id, values: [id, genCell(rng)], json: null }));
  return {
    name,
    ddl: `CREATE TABLE ${q} (id INTEGER PRIMARY KEY AUTOINCREMENT, c1)`,
    columns: ['id', 'c1'],
    withoutRowid: false,
    rowidIsColumn: true,
    pkCols: [],
    kv: null,
    rows,
  };
}

function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildDb(dbPath: string, tables: readonly TableSpec[], rng: Rng): void {
  const db = new DatabaseSync(dbPath);
  try {
    for (const t of tables) {
      db.exec(t.ddl);
      const cols = t.columns.map(quoteIdent);
      const withRowid = !t.withoutRowid && !t.rowidIsColumn;
      const sql = `INSERT INTO ${quoteIdent(t.name)} (${[...(withRowid ? ['rowid'] : []), ...cols].join(', ')}) VALUES (${[...(withRowid ? ['?'] : []), ...cols.map(() => '?')].join(', ')})`;
      const stmt = db.prepare(sql);
      // `lastInsertRowid` of a 64-bit rowid needs a bigint.
      stmt.setReadBigInts(true);
      // Insertion order differs from rowid and key order.
      for (const row of shuffled(rng, t.rows)) stmt.run(...(withRowid ? [row.rowid as bigint] : []), ...row.values);
    }
    if (rng.int(3) === 0) db.exec('ANALYZE');
  } finally {
    db.close();
  }
}

function genSqliteCase(family: Family, c: number, workRoot: string): SqliteCase {
  const seed = `${SEED}/sqlite/${family}/${c}`;
  const rng = new Rng(seed);
  const tables = requiredTables(family, rng);
  const names = shuffled(rng, EXTRA_NAMES).slice(0, rng.range(1, 3));
  if (c % 3 === 0) for (const forced of ['\u{E000}pua', '\u{10000}astral']) if (!names.includes(forced)) names.push(forced);
  for (const name of names) tables.push(extraTable(rng, name));
  const dbPath = path.join(workRoot, `${family}-${c}.db`);
  buildDb(dbPath, tables, rng.fork('insert'));
  const dump = parseForeignSqliteInWorkerSync({ db: new Uint8Array(fs.readFileSync(dbPath)) }, { workRoot: path.join(workRoot, 'work') });
  assert.equal(dump.ok, true, `seed ${seed} case ${c}: the parse worker reads the generated set (${dump.ok ? '' : dump.detail})`);
  const result = family === 'antigravity' ? parseAntigravityArtifact({ kind: 'sqlite', dump }) : parseCursorCliArtifact({ kind: 'sqlite', dump });
  return { family, seed, tables, dump, result };
}

let sqliteCorpus: SqliteCase[] | null = null;
function sqliteCases(): SqliteCase[] {
  if (sqliteCorpus) return sqliteCorpus;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-recprop-'));
  try {
    sqliteCorpus = FAMILIES.flatMap((f) => Array.from({ length: SQLITE_SETS }, (_, c) => genSqliteCase(f, c, root)));
  } finally {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 });
  }
  return sqliteCorpus;
}

// The set's rows in REQ-ING-026 order: table name in UTF-8 byte order, then
// rowid, or the primary key for a WITHOUT ROWID table.
function expectedRows(tables: readonly TableSpec[]): { t: TableSpec; row: Row }[] {
  const cmpVal = (a: SqlVal, b: SqlVal): number => (typeof a === 'bigint' && typeof b === 'bigint' ? cmpBig(a, b) : cmpBytes(String(a), String(b)));
  const order = (t: TableSpec): Row[] =>
    [...t.rows].sort((a, b) => {
      if (!t.withoutRowid) return cmpBig(a.rowid as bigint, b.rowid as bigint);
      for (const i of t.pkCols) {
        const d = cmpVal(a.values[i], b.values[i]);
        if (d !== 0) return d;
      }
      return 0;
    });
  return [...tables].sort((a, b) => cmpBytes(a.name, b.name)).flatMap((t) => order(t).map((row) => ({ t, row })));
}

// RFC-0002 "Locators", sqlite-row record bytes: int as decimal, real as
// IEEE-754 hex, text and blob as hex, null as null.
type Cell = { name: string; t: 'int' | 'real' | 'text' | 'blob' | 'null'; v: string | null };
function expectedCell(name: string, v: SqlVal): Cell {
  if (v === null) return { name, t: 'null', v: null };
  if (typeof v === 'bigint') return { name, t: 'int', v: v.toString() };
  if (typeof v === 'number') {
    const b = Buffer.alloc(8);
    b.writeDoubleBE(v, 0);
    return { name, t: 'real', v: b.toString('hex') };
  }
  if (typeof v === 'string') return { name, t: 'text', v: hexOf(v) };
  return { name, t: 'blob', v: bytesHex(v) };
}
const valueBytes = (v: SqlVal): Uint8Array => (typeof v === 'string' ? UTF8.encode(v) : v instanceof Uint8Array ? v : new Uint8Array());
const isKvRecordTable = (family: Family, t: TableSpec): boolean => family !== 'antigravity' && t.kv !== null;

// Each cursor-cli key-value row that holds a JSON value, with its record found
// by its locator (table and key), so the number and type properties hold apart
// from the order property.
function jsonKvRecords(sc: SqliteCase): { t: TableSpec; row: Row; rec: ParsedRecord; where: string }[] {
  const out: { t: TableSpec; row: Row; rec: ParsedRecord; where: string }[] = [];
  for (const t of sc.tables) {
    const kv = t.kv;
    if (!isKvRecordTable(sc.family, t) || kv === null) continue;
    const tableHex = hexOf(t.name);
    for (const row of t.rows) {
      if (!row.json) continue;
      const keyVal: SqlVal = row.values[kv.key];
      const key: string = bytesHex(valueBytes(keyVal));
      const where: string = `seed ${sc.seed} table ${JSON.stringify(t.name)} key ${String(keyVal)}`;
      const rec: ParsedRecord | undefined = sc.result.records.find((r) => r.locator?.table === tableHex && r.locator.key === key);
      assert.ok(rec, `${where}: the row has a record`);
      out.push({ t, row, rec, where });
    }
  }
  return out;
}

// ---------------------------------------------------------------------- tests

test('REQ-ING-006, REQ-ING-011 property: generated JSON Lines files give one record per line, in line order, none merged, reordered or dropped (claude-code, codex, cursor-cli and antigravity plain transcripts)', () => {
  let lines = 0;
  for (const jc of jsonlCases()) {
    const where = `seed ${jc.seed}`;
    assert.equal(jc.result.records.length, jc.lines.length, `${where}: one record per line`);
    jc.lines.forEach((ln, k) => {
      const rec = jc.result.records[k];
      assert.equal(rec.lineNo, k + 1, `${where} line ${k + 1}: records keep line order`);
      assert.equal(rec.byteOffset, jc.offsets[k], `${where} line ${k + 1}: record starts at its line's byte offset`);
      assert.equal(rec.recordSha256, sha(ln.text), `${where} line ${k + 1}: record hash is its own line's hash`);
      if (ln.node) assert.equal(JSON.stringify(rec.data), JSON.stringify(JSON.parse(ln.text)), `${where} line ${k + 1}: record holds its own line's content`);
      lines += 1;
    });
  }
  assert.ok(lines > JSONL_ADAPTERS.length * JSONL_CASES, `the generator made ${lines} lines`);
  // The corpus holds the cases the requirements name.
  const all = jsonlCases();
  const has = (what: string, ok: (jc: JsonlCase) => boolean) => assert.ok(all.some(ok), `the generated corpus holds ${what}`);
  has('a repeated line', (jc) => jc.lines.some((a, i) => a.node !== null && jc.lines.findIndex((b) => b.text === a.text) !== i));
  has('a malformed line', (jc) => jc.lines.some((l) => l.node === null));
  has('a split API response', (jc) => jc.adapter === 'claude-code' && jc.lines.filter((l) => l.text.includes('"id":"msg_')).length > 1);
  has('a BOM', (jc) => jc.offsets[0] === 3);
});

test('REQ-ING-006, REQ-ING-026, REQ-ING-011 property: generated SQLite sets give one record per row of each non-sqlite_* table, in table-name byte order then rowid or primary-key order, none merged, reordered or dropped (cursor-cli 1.x and 2.x, antigravity)', () => {
  let rows = 0;
  for (const sc of sqliteCases()) {
    const where = `seed ${sc.seed}`;
    const expected = expectedRows(sc.tables);
    assert.equal(sc.result.records.length, expected.length, `${where}: one record per row of ${sc.tables.map((t) => JSON.stringify(t.name)).join(', ')}`);
    expected.forEach(({ t, row }, i) => {
      const rec = sc.result.records[i];
      const at = `${where} record ${i + 1} (${JSON.stringify(t.name)})`;
      assert.equal(rec.locator?.table, hexOf(t.name), `${at}: records follow table-name byte order`);
      if (isKvRecordTable(sc.family, t) && t.kv) {
        assert.equal(rec.locator?.key, bytesHex(valueBytes(row.values[t.kv.key])), `${at}: key-value records follow rowid or key order`);
        assert.equal(rec.recordSha256, sha(valueBytes(row.values[t.kv.value])), `${at}: record hash is its own value's hash`);
      } else {
        if (!t.withoutRowid) assert.equal(rec.locator?.rowid, String(row.rowid), `${at}: row records follow rowid order`);
        const cells = t.columns.map((c, j) => expectedCell(c, row.values[j]));
        const canonical = JSON.stringify(cells.map((c) => ({ name: hexOf(c.name), t: c.t, v: c.v })));
        assert.equal(rec.recordSha256, sha(canonical), `${at}: record hash is its own row's hash, in rowid or primary-key order`);
      }
      rows += 1;
    });
  }
  assert.ok(rows > FAMILIES.length * SQLITE_SETS, `the generator made ${rows} rows`);
  // The corpus holds the cases the requirements name.
  const sets = sqliteCases();
  const tables = sets.flatMap((sc) => sc.tables.filter((t) => t.rows.length > 1));
  const has = (what: string, ok: boolean) => assert.ok(ok, `the generated corpus holds ${what}`);
  has(
    'a required WITHOUT ROWID table',
    tables.some((t) => t.withoutRowid && t.kv !== null),
  );
  has(
    'a WITHOUT ROWID table keyed in another column order',
    tables.some((t) => t.withoutRowid && t.pkCols.length === 2),
  );
  has(
    'a rowid table whose CREATE text says WITHOUT ROWID',
    tables.some((t) => !t.withoutRowid && /without rowid/i.test(t.ddl)),
  );
  has(
    'a user table named sqlite plus a character',
    tables.some((t) => /^sqlite[^_]/i.test(t.name)),
  );
  has(
    "SQLite's own sqlite_sequence",
    tables.some((t) => t.ddl.includes('AUTOINCREMENT')),
  );
  has(
    'a repeated row',
    tables.some((t) => new Set(t.rows.map((r) => JSON.stringify(r.values, (_, v) => (typeof v === 'bigint' ? `${v}n` : v)))).size < t.rows.length),
  );
  has(
    'names in U+E000 to U+FFFF and above U+FFFF in one set',
    sets.some((sc) => sc.tables.some((t) => t.name.startsWith('\u{E000}')) && sc.tables.some((t) => t.name.startsWith('\u{10000}'))),
  );
});

test('REQ-ING-008 property: generated JSON numbers keep their source text in every adapter that reads JSON (JSON Lines lines and cursor-cli SQLite values)', () => {
  let numbers = 0;
  for (const jc of jsonlCases()) {
    jc.lines.forEach((ln, k) => {
      if (ln.node) numbers += checkNumbers(jc.result.records[k], ln.node, `seed ${jc.seed} line ${k + 1}`);
    });
  }
  for (const sc of sqliteCases()) {
    for (const { row, rec, where } of jsonKvRecords(sc)) numbers += checkNumbers(rec, row.json as JNode, where);
  }
  assert.ok(numbers > 100, `the generator made ${numbers} numbers`);
});

test('REQ-ING-028 property: generated values keep their type, a type-ambiguous string stays a string, and SQLite cells keep their storage class', () => {
  let values = 0;
  for (const jc of jsonlCases()) {
    jc.lines.forEach((ln, k) => {
      if (ln.node) values += checkTypes(jc.result.records[k], ln.node, `seed ${jc.seed} line ${k + 1}`);
    });
  }
  for (const sc of sqliteCases()) {
    for (const { row, rec, where } of jsonKvRecords(sc)) values += checkTypes(rec, row.json as JNode, where);
    for (const t of sc.tables) {
      const dumped = sc.dump.tables.find((d) => d.name === t.name);
      assert.ok(dumped, `seed ${sc.seed}: table ${JSON.stringify(t.name)} is read`);
      // Compared as sorted lists, so this property holds apart from row order (REQ-ING-026).
      const asSorted = (rows: Cell[][]): string[] => rows.map((r) => JSON.stringify(r)).sort();
      const want = asSorted(t.rows.map((row) => t.columns.map((c, j) => expectedCell(c, row.values[j]))));
      const got = asSorted(dumped.rows.map((r) => r.cells.map((c) => ({ name: c.name, t: c.t, v: c.v }))));
      assert.deepEqual(got, want, `seed ${sc.seed} table ${JSON.stringify(t.name)}: every cell keeps its storage class and value`);
      values += want.length;
    }
  }
  assert.ok(values > 100, `the generator made ${values} typed values`);
});

// cursor-cli adapter 0.1.0 read these identity rows' timestamps from the
// empty key's nested `createdAt` / `createdAtMs` (5 and 7), because its raw
// number paths gave an empty top-level key's child its sibling's path.
test('REQ-ING-021, REQ-ING-010: a cursor-cli identity row whose empty key holds its own createdAt takes its timestamp from its top-level field, under an adapter version other than 0.1.0, which stored the nested one', () => {
  const ident = '{"agentId":"00000000-0000-4000-8000-00000000c0de","createdAt":1700000000007,"":{"createdAt":5}}';
  const manifest = '{"sessionId":"00000000-0000-4000-8000-00000000c0df","createdAtMs":1700000000009,"":{"createdAtMs":7}}';
  const text = (name: string, v: string): SqliteColumnCell => ({ name, t: 'text', v: hexOf(v) });
  const kv = (key: string, value: string): SqliteTableRow => ({ rowid: '1', withoutRowid: false, cells: [text('key', key), text('value', value)] });
  const table = (name: string, columns: string[], rows: SqliteTableRow[]): SqliteTableDump => ({ name, withoutRowid: false, columns, rows });
  const sets = [
    {
      label: 'agent CLI 1.x meta row 0',
      key: '0',
      tsRaw: '1700000000007',
      dump: { tables: [table('blobs', ['id', 'data'], []), table('meta', ['key', 'value'], [kv('0', hexOf(ident))])] },
    },
    {
      label: 'agent CLI 2.x agentHost:sessionManifest',
      key: 'agentHost:sessionManifest',
      tsRaw: '1700000000009',
      dump: { tables: [table('ItemTable', ['key', 'value'], [kv('agentHost:sessionManifest', manifest)]), table('cursorDiskKV', ['key', 'value'], [])] },
    },
  ];
  for (const set of sets) {
    const res = parseCursorCliArtifact({ kind: 'sqlite', dump: set.dump });
    const rec = res.records.find((r) => r.locator?.key === hexOf(set.key));
    assert.ok(rec, `${set.label}: the identity row has a record`);
    assert.equal(rec.tsRaw, set.tsRaw, `${set.label}: the primary timestamp comes from the row's own top-level field (REQ-ING-010)`);
    assert.equal(res.adapterVersion, CURSOR_CLI_ADAPTER_VERSION);
    assert.notEqual(
      res.adapterVersion,
      '0.1.0',
      `${set.label}: 0.1.0 stored the nested timestamp for these bytes, so the changed record takes a new version (REQ-ING-021)`,
    );
  }
});
