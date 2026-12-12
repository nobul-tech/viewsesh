// Tests of the Antigravity fixture generator: conversations/*.db sets as SQL
// sources, plain transcripts, preserved .pb files and sidecars (RFC-0003 test
// plan; research 7141-17 sections 5, 6 and 8, and 7141-3 section 2). Each case
// is built from its committed files with materializeCase, then read back with
// node:sqlite and a protobuf wire reader that knows no schema.
//
// Run: node --test fixtures/synthetic/generators/test/antigravity.test.ts

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { cases } from '../antigravity.ts';
import { materializeCase } from '../lib/build.ts';
import { renderCase, type CaseSpec } from '../lib/case.ts';
import { MARKER, MARKER_KEY } from '../lib/values.ts';

const SYNTH = fileURLToPath(new URL('../../', import.meta.url));
const GENERATOR = 'fixtures/synthetic/generators/antigravity.ts';

/** Enum numbers named in 7141-17 section 6.1 and 6.2 (facts, not vendor text). */
const STEP = { USER_INPUT: 14, PLANNER_RESPONSE: 15, ERROR_MESSAGE: 17, SYSTEM_MESSAGE: 101, GENERIC: 132 };
const STATUS = { DONE: 3, ERROR: 7 };
const SOURCE = { MODEL: 2, USER_EXPLICIT: 4, SYSTEM: 5 };
/** The antigravity content signature of RFC-0003. */
const SIGNATURE = ['step_index', 'source', 'type', 'status', 'created_at'];
/** Columns of the seven tables, from the DDL of 7141-17 section 6.1. */
const TABLES: Record<string, string[]> = {
  battle_mode_infos: ['idx', 'data'],
  executor_metadata: ['idx', 'data'],
  gen_metadata: ['idx', 'data', 'size'],
  parent_references: ['idx', 'data'],
  steps: [
    'idx',
    'step_type',
    'status',
    'has_subtrajectory',
    'metadata',
    'error_details',
    'permissions',
    'task_details',
    'render_info',
    'step_payload',
    'step_format',
  ],
  trajectory_meta: ['trajectory_id', 'cascade_id', 'trajectory_type', 'source'],
  trajectory_metadata_blob: ['id', 'data'],
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SECONDS_RE = /^2000-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;

// ---- helpers ----

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-agy-test-'));
after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

function spec(name: string): CaseSpec {
  const s = cases.find((c) => c.name === name);
  assert.ok(s !== undefined, `case antigravity/${name} exists`);
  return s;
}

const builtCases = new Map<string, { root: string; made: string[] }>();

/** Builds a case from its committed files (and its test-time inputs) into a temporary store root. */
function built(name: string): { root: string; made: string[] } {
  let b = builtCases.get(name);
  if (b === undefined) {
    const root = path.join(tmpRoot, name);
    const made = materializeCase(path.join(SYNTH, 'antigravity', name), root, spec(name).builtAtTest ?? []);
    b = { root, made };
    builtCases.set(name, b);
  }
  return b;
}

function at(root: string, rel: string): string {
  return path.join(root, ...rel.split('/'));
}

function openDb(file: string): DatabaseSync {
  return new DatabaseSync(file, { readOnly: true });
}

type Row = Record<string, unknown>;

function rows(db: DatabaseSync, sql: string): Row[] {
  return db.prepare(sql).all() as Row[];
}

function blob(v: unknown): Buffer {
  assert.ok(v instanceof Uint8Array, 'a blob value');
  return Buffer.from(v);
}

interface WireField {
  no: number;
  wireType: number;
  int: bigint | null;
  bytes: Buffer | null;
}

function readVarint(b: Buffer, start: number): [bigint, number] {
  let v = 0n;
  let shift = 0n;
  let i = start;
  for (;;) {
    assert.ok(i < b.length && shift < 70n, 'varint ends inside the buffer');
    const byte = b[i];
    i += 1;
    v |= BigInt(byte & 0x7f) << shift;
    if ((byte & 0x80) === 0) return [v, i];
    shift += 7n;
  }
}

/** Top-level fields of a protobuf message by wire type only (no schema); throws on malformed bytes. */
function wire(b: Buffer): WireField[] {
  const out: WireField[] = [];
  let i = 0;
  while (i < b.length) {
    const [key, next] = readVarint(b, i);
    i = next;
    const no = Number(key >> 3n);
    const wireType = Number(key & 7n);
    assert.ok(no >= 1, 'field number is positive');
    if (wireType === 0) {
      const [v, n] = readVarint(b, i);
      out.push({ no, wireType, int: v, bytes: null });
      i = n;
    } else if (wireType === 1 || wireType === 5) {
      const len = wireType === 1 ? 8 : 4;
      assert.ok(i + len <= b.length, 'fixed field ends inside the buffer');
      out.push({ no, wireType, int: null, bytes: b.subarray(i, i + len) });
      i += len;
    } else if (wireType === 2) {
      const [len, n] = readVarint(b, i);
      const end = n + Number(len);
      assert.ok(end <= b.length, 'length-delimited field ends inside the buffer');
      out.push({ no, wireType, int: null, bytes: b.subarray(n, end) });
      i = end;
    } else {
      assert.fail(`unsupported wire type ${wireType}`);
    }
  }
  return out;
}

function only(fields: WireField[], no: number): WireField {
  const hits = fields.filter((f) => f.no === no);
  assert.equal(hits.length, 1, `exactly one field ${no}`);
  return hits[0];
}

function intOf(fields: WireField[], no: number): number {
  const f = only(fields, no);
  assert.equal(f.wireType, 0, `field ${no} is a varint`);
  return Number(f.int);
}

function bytesOf(fields: WireField[], no: number): Buffer {
  const f = only(fields, no);
  assert.equal(f.wireType, 2, `field ${no} is length-delimited`);
  return f.bytes as Buffer;
}

function jsonLines(file: string): { raw: string[]; parsed: Row[] } {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.endsWith('\n'), `${path.basename(file)} ends with a line feed`);
  assert.ok(!text.includes('\r'), `${path.basename(file)} has LF line endings only`);
  const raw = text.slice(0, -1).split('\n');
  return { raw, parsed: raw.map((l) => JSON.parse(l) as Row) };
}

/** A claim pattern of RFC-0003 as a regular expression: `**` + `/` is any number of directories, `*` any part of one name. */
function claimRegex(pattern: string): RegExp {
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    if (pattern.startsWith('**/', i)) {
      re += '(?:[^/]+/)*';
      i += 2;
    } else if (pattern[i] === '*') re += '[^/]*';
    else re += pattern[i].replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

const SIDECAR_PATTERNS = [
  '**/brain/*/.system_generated/messages/*.json',
  '**/brain/*/.system_generated/steps/*/output.txt',
  '**/brain/*/.system_generated/tasks/*.log',
  '**/brain/*/*.md',
  '**/brain/*/*.md.resolved*',
  '**/brain/*/*.md.metadata.json',
  '**/annotations/*.pbtxt',
];

// ---- tests ----

describe('antigravity cases', () => {
  it('REQ-ING-012, REQ-ING-019: the module lists the seven RFC-0003 cases, each made by this generator', () => {
    assert.deepEqual(cases.map((c) => c.name).sort(), [
      'conversation-db',
      'missing-required-table',
      'overview-txt',
      'pb-preserved',
      'plain-transcripts',
      'sidecars',
      'unknown-role',
    ]);
    for (const c of cases) {
      assert.equal(c.harness, 'antigravity');
      assert.equal(c.generator, GENERATOR);
      assert.ok((c.notes ?? []).length > 0, `${c.name} has notes`);
      assert.ok(
        (c.notes ?? []).some((n) => /marker/i.test(n)),
        `${c.name} notes say where the marker is`,
      );
    }
  });

  it('REQ-BLD-006: a second import of the module renders the same bytes and builds the same test-time inputs', async () => {
    // A string variable: the query makes a second module instance, which the type checker cannot resolve.
    const specifier: string = '../antigravity.ts?second-import';
    const again = (await import(specifier)) as { cases: CaseSpec[] };
    assert.equal(again.cases.length, cases.length);
    for (const [i, c] of cases.entries()) {
      const a = renderCase(c);
      const b = renderCase(again.cases[i]);
      assert.deepEqual([...a.keys()], [...b.keys()]);
      for (const [k, v] of a) assert.ok(v.equals(b.get(k) as Buffer), `${k} renders the same bytes`);
      const builtA = (c.builtAtTest ?? []).map((x) => x.build());
      const builtB = (again.cases[i].builtAtTest ?? []).map((x) => x.build());
      assert.deepEqual(builtA, builtB);
    }
  });

  it('README rule 5: no committed input is a database, a .pb file or larger than 256 KiB', () => {
    for (const c of cases) {
      for (const [p, bytes] of renderCase(c)) {
        assert.doesNotMatch(p, /\.(db|pb|sqlite)$/, p);
        assert.ok(bytes.length <= 256 * 1024, `${p} is at most 256 KiB`);
        assert.notEqual(bytes.subarray(0, 15).toString('latin1'), 'SQLite format 3', p);
      }
    }
  });
});

describe('conversation-db (7141-17 sections 6.1, 6.2 and 8.6)', () => {
  function steps(): { db: DatabaseSync; cascade: string; list: Row[] } {
    const { root, made } = built('conversation-db');
    assert.equal(made.length, 1, 'one set');
    const m = /^conversations\/([0-9a-f-]+)\.db$/.exec(made[0]);
    assert.ok(m !== null, `${made[0]} is conversations/<cascade_id>.db`);
    const db = openDb(at(root, made[0]));
    return { db, cascade: m[1], list: rows(db, 'SELECT * FROM steps ORDER BY idx') };
  }

  it('REQ-ING-012: one set, conversations/<cascade_id>.db, whose trajectory_meta names its file', () => {
    const { db, cascade } = steps();
    try {
      assert.match(cascade, UUID_RE);
      assert.equal(rows(db, 'PRAGMA user_version')[0].user_version, 1);
      const meta = rows(db, 'SELECT * FROM trajectory_meta');
      assert.equal(meta.length, 1);
      assert.equal(meta[0].cascade_id, cascade);
      assert.match(String(meta[0].trajectory_id), UUID_RE);
      assert.notEqual(meta[0].trajectory_id, cascade);
      assert.equal(meta[0].trajectory_type, 4);
      assert.equal(meta[0].source, 17);
    } finally {
      db.close();
    }
  });

  it('REQ-ING-006: the seven tables of 7141-17 section 6.1, column for column, and its two indexes', () => {
    const { db } = steps();
    try {
      const tables = rows(db, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((r) => r.name);
      assert.deepEqual(tables, Object.keys(TABLES).sort());
      for (const [t, cols] of Object.entries(TABLES)) {
        assert.deepEqual(
          rows(db, `PRAGMA table_info(${t})`).map((r) => r.name),
          cols,
          t,
        );
      }
      const indexes = rows(db, "SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name");
      assert.deepEqual(
        indexes.map((r) => r.name),
        ['idx_steps_status', 'idx_steps_step_type'],
      );
    } finally {
      db.close();
    }
  });

  it('REQ-ING-012: steps run from 0 with no gap and hold a failed tool step, a transient error and a resumed turn', () => {
    const { db, list } = steps();
    try {
      assert.deepEqual(
        list.map((r) => r.idx),
        list.map((_, i) => i),
      );
      const types = list.map((r) => Number(r.step_type));
      for (const t of Object.values(STEP)) assert.ok(types.includes(t), `step type ${t} present`);
      for (const r of list) {
        assert.equal(r.has_subtrajectory, 0);
        assert.equal(r.step_format, 0);
        assert.equal(r.permissions, null);
        assert.equal(r.task_details, null);
        assert.equal(r.render_info, null);
      }
      // The failed tool step: GENERIC, status ERROR, the only row with error_details (fields 2 and 3, strings).
      const failed = list.filter((r) => r.status === STATUS.ERROR);
      assert.equal(failed.length, 1);
      assert.equal(failed[0].step_type, STEP.GENERIC);
      assert.deepEqual(
        list.filter((r) => r.error_details !== null).map((r) => r.idx),
        [failed[0].idx],
      );
      const err = wire(blob(failed[0].error_details));
      assert.deepEqual(
        err.map((f) => f.no),
        [2, 3],
      );
      for (const f of err) assert.equal(f.wireType, 2);
      for (const r of list.filter((x) => x.status !== STATUS.ERROR)) assert.equal(r.status, STATUS.DONE);
      // Every GENERIC step follows a PLANNER_RESPONSE or another GENERIC step.
      list.forEach((r, i) => {
        if (r.step_type === STEP.GENERIC) assert.ok(i > 0 && [STEP.PLANNER_RESPONSE, STEP.GENERIC].includes(Number(list[i - 1].step_type)));
      });
      // The transient error: an ERROR_MESSAGE step, done, between model calls.
      const transient = list.findIndex((r) => r.step_type === STEP.ERROR_MESSAGE);
      assert.ok(transient > 0 && list[transient].status === STATUS.DONE);
      // The resumed turn: a second USER_INPUT followed directly by a SYSTEM_MESSAGE.
      const inputs = list.flatMap((r, i) => (r.step_type === STEP.USER_INPUT ? [i] : []));
      assert.ok(inputs.length >= 2, 'two turns');
      assert.equal(inputs[0], 0);
      assert.equal(list[inputs[1] + 1].step_type, STEP.SYSTEM_MESSAGE);
    } finally {
      db.close();
    }
  });

  it('REQ-ING-010: metadata field 1 holds seconds and nanoseconds; step_payload repeats the plain columns and the metadata', () => {
    const { db, list } = steps();
    try {
      let lastSeconds = 0;
      let subMillisecond = 0;
      for (const r of list) {
        const meta = blob(r.metadata);
        const payload = wire(blob(r.step_payload));
        assert.equal(intOf(payload, 1), r.step_type, `step ${r.idx}: payload field 1 = step_type`);
        assert.equal(intOf(payload, 4), r.status, `step ${r.idx}: payload field 4 = status`);
        assert.ok(bytesOf(payload, 5).equals(meta), `step ${r.idx}: payload field 5 = metadata, byte for byte`);
        const m = wire(meta);
        const created = wire(bytesOf(m, 1));
        const seconds = intOf(created, 1);
        const nanos = intOf(created, 2);
        assert.ok(seconds >= 946684800 && seconds < 946684800 + 86400, `step ${r.idx}: seconds on the fixture day`);
        assert.ok(seconds >= lastSeconds, `step ${r.idx}: time does not go back`);
        lastSeconds = seconds;
        assert.ok(nanos >= 0 && nanos < 1e9, `step ${r.idx}: nanoseconds in range`);
        if (nanos % 1e6 !== 0) subMillisecond += 1;
        const want =
          r.step_type === STEP.USER_INPUT
            ? SOURCE.USER_EXPLICIT
            : r.step_type === STEP.PLANNER_RESPONSE || r.step_type === STEP.GENERIC
              ? SOURCE.MODEL
              : SOURCE.SYSTEM;
        assert.equal(intOf(m, 3), want, `step ${r.idx}: metadata field 3 source`);
      }
      assert.ok(subMillisecond > 0, 'some timestamps need nanosecond precision');
    } finally {
      db.close();
    }
  });

  it('per-call usage on PLANNER_RESPONSE metadata field 9; gen_metadata one row per model call, executor_metadata one per turn', () => {
    const { db, list } = steps();
    try {
      const planner = list.filter((r) => r.step_type === STEP.PLANNER_RESPONSE);
      for (const r of planner) {
        const usage = wire(bytesOf(wire(blob(r.metadata)), 9));
        for (const no of [2, 3, 5]) assert.ok(intOf(usage, no) >= 0);
      }
      for (const r of list.filter((x) => x.step_type !== STEP.PLANNER_RESPONSE)) {
        assert.equal(wire(blob(r.metadata)).filter((f) => f.no === 9).length, 0, `step ${r.idx} has no usage`);
      }
      const gen = rows(db, 'SELECT * FROM gen_metadata ORDER BY idx');
      assert.equal(gen.length, planner.length);
      for (const g of gen) {
        assert.equal(g.size, 0);
        const model = bytesOf(wire(bytesOf(wire(blob(g.data)), 1)), 19).toString('utf8');
        assert.ok(model.startsWith('viewsesh-fixture'), `synthetic model id, not a real one: ${model}`);
      }
      const turns = list.filter((r) => r.step_type === STEP.USER_INPUT).length;
      assert.equal(rows(db, 'SELECT * FROM executor_metadata').length, turns);
      const blobRows = rows(db, 'SELECT * FROM trajectory_metadata_blob');
      assert.deepEqual(
        blobRows.map((r) => r.id),
        ['main'],
      );
      assert.equal(rows(db, 'SELECT * FROM parent_references').length, 0);
      assert.equal(rows(db, 'SELECT * FROM battle_mode_infos').length, 0);
    } finally {
      db.close();
    }
  });
});

describe('missing-required-table (RFC-0003 test plan: SQLite sets)', () => {
  function sets(): { name: string; db: DatabaseSync; tables: string[] }[] {
    const { root, made } = built('missing-required-table');
    assert.equal(made.length, 5, 'five sets');
    return made.map((rel) => {
      assert.match(rel, /^conversations\/[0-9a-f-]+\.db$/);
      const db = openDb(at(root, rel));
      const tables = rows(db, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((r) => String(r.name));
      return { name: path.basename(rel, '.db'), db, tables };
    });
  }

  it('REQ-ING-005, REQ-ING-024: one set lacks the required steps table and keeps trajectory_meta', () => {
    const all = sets();
    try {
      const lacking = all.filter((s) => !s.tables.includes('steps'));
      assert.equal(lacking.length, 1);
      assert.ok(lacking[0].tables.includes('trajectory_meta'));
      assert.equal(rows(lacking[0].db, 'SELECT cascade_id FROM trajectory_meta')[0].cascade_id, lacking[0].name);
    } finally {
      for (const s of all) s.db.close();
    }
  });

  it('REQ-ING-006, REQ-ING-025, REQ-ING-026: one set has all seven tables and one table no adapter knows, with rows', () => {
    const all = sets();
    try {
      const withExtra = all.filter((s) => s.tables.some((t) => !(t in TABLES)));
      assert.equal(withExtra.length, 1);
      const extra = withExtra[0].tables.filter((t) => !(t in TABLES));
      assert.equal(extra.length, 1);
      for (const t of Object.keys(TABLES)) assert.ok(withExtra[0].tables.includes(t), t);
      assert.ok(rows(withExtra[0].db, `SELECT * FROM ${extra[0]}`).length > 0);
      assert.ok(rows(withExtra[0].db, 'SELECT * FROM steps').length > 0);
    } finally {
      for (const s of all) s.db.close();
    }
  });

  it('REQ-ING-024: three sets have all seven tables with missing, empty and duplicate trajectory_meta identity rows', () => {
    const all = sets();
    try {
      const badMeta = all.filter((s) => s.tables.includes('steps') && s.tables.every((t) => t in TABLES));
      assert.equal(badMeta.length, 3);
      const metaSets = badMeta.map((s) => rows(s.db, 'SELECT cascade_id FROM trajectory_meta'));
      assert.equal(metaSets.filter((r) => r.length === 0).length, 1, 'one set with missing trajectory_meta row');
      assert.equal(metaSets.filter((r) => r.length === 1 && r[0].cascade_id === '').length, 1, 'one set with empty cascade_id in trajectory_meta');
      assert.equal(metaSets.filter((r) => r.length === 2).length, 1, 'one set with two trajectory_meta rows');
    } finally {
      for (const s of all) s.db.close();
    }
  });
});

describe('plain-transcripts (7141-17 sections 5 and 6.3)', () => {
  function files(): { root: string; dir: string } {
    const { root, made } = built('plain-transcripts');
    const dirs = new Set(made.map((p) => /^brain\/([0-9a-f-]+)\/\.system_generated\/logs\//.exec(p)?.[1]));
    assert.equal(dirs.size, 1, 'one brain/<cascade_id>/ directory');
    const id = [...dirs][0];
    assert.ok(id !== undefined && UUID_RE.test(id));
    const dir = `brain/${id}/.system_generated/logs`;
    assert.deepEqual(made, [
      `${dir}/chunks/transcript/00000000.jsonl`,
      `${dir}/chunks/transcript_full/00000000.jsonl`,
      `${dir}/transcript.jsonl`,
      `${dir}/transcript_full.jsonl`,
    ]);
    return { root, dir };
  }

  it('REQ-ING-012: transcript.jsonl and transcript_full.jsonl share line 1 and differ only in how tool arguments are typed', () => {
    const { root, dir } = files();
    const plain = jsonLines(at(root, `${dir}/transcript.jsonl`));
    const full = jsonLines(at(root, `${dir}/transcript_full.jsonl`));
    assert.equal(plain.raw.length, full.raw.length);
    assert.equal(plain.raw[0], full.raw[0]);
    let typed = 0;
    let differing = 0;
    plain.parsed.forEach((p, i) => {
      const f = full.parsed[i];
      const { tool_calls: pCalls, ...pRest } = p;
      const { tool_calls: fCalls, ...fRest } = f;
      assert.deepEqual(pRest, fRest, `line ${i + 1}: same apart from tool_calls`);
      if (plain.raw[i] !== full.raw[i]) differing += 1;
      if (pCalls === undefined) {
        assert.equal(fCalls, undefined);
        return;
      }
      const pc = pCalls as { name: string; args: Record<string, unknown> }[];
      const fc = fCalls as { name: string; args: Record<string, unknown> }[];
      assert.deepEqual(
        pc.map((c) => c.name),
        fc.map((c) => c.name),
      );
      pc.forEach((c, j) => {
        assert.deepEqual(Object.keys(c.args), Object.keys(fc[j].args));
        for (const [k, v] of Object.entries(fc[j].args)) {
          assert.equal(typeof c.args[k], 'string', `transcript.jsonl line ${i + 1}: ${k} is a string`);
          assert.equal(c.args[k], typeof v === 'string' ? v : String(v));
          if (typeof v !== 'string') typed += 1;
        }
      });
    });
    assert.ok(typed >= 2, 'transcript_full.jsonl keeps a bool and an int argument');
    assert.ok(differing > 0, 'the files differ on the tool call lines');
    const fullTypes = full.parsed.flatMap((l) =>
      ((l.tool_calls ?? []) as { args: Record<string, unknown> }[]).flatMap((c) => Object.values(c.args).map((v) => typeof v)),
    );
    assert.ok(fullTypes.includes('boolean') && fullTypes.includes('number'));
  });

  it('REQ-ING-004, REQ-ING-012: every line has the five signature keys and the marker at the top level', () => {
    const { root, dir } = files();
    for (const name of ['transcript.jsonl', 'transcript_full.jsonl']) {
      const { parsed } = jsonLines(at(root, `${dir}/${name}`));
      parsed.forEach((l, i) => {
        for (const k of SIGNATURE) assert.ok(k in l, `${name} line ${i + 1} has ${k}`);
        assert.equal(l[MARKER_KEY], MARKER);
        assert.equal(l.step_index, i);
        assert.match(String(l.created_at), SECONDS_RE);
        assert.ok(['MODEL', 'USER_EXPLICIT', 'SYSTEM'].includes(String(l.source)));
        assert.ok(['DONE', 'ERROR'].includes(String(l.status)));
      });
    }
  });

  it('tool results follow their calls, one fails, and each PLANNER_RESPONSE carries the model and token counts', () => {
    const { root, dir } = files();
    const { parsed } = jsonLines(at(root, `${dir}/transcript_full.jsonl`));
    const types = parsed.map((l) => l.type);
    for (const t of ['USER_INPUT', 'PLANNER_RESPONSE', 'GENERIC', 'ERROR_MESSAGE', 'SYSTEM_MESSAGE']) assert.ok(types.includes(t), t);
    parsed.forEach((l, i) => {
      if (l.tool_calls !== undefined) {
        assert.equal(l.type, 'PLANNER_RESPONSE');
        assert.equal(parsed[i + 1].type, 'GENERIC', `line ${i + 2} holds the result of line ${i + 1}`);
      }
      if (l.type === 'PLANNER_RESPONSE') {
        assert.ok(String(l.model).startsWith('viewsesh-fixture'));
        for (const k of ['input_tokens', 'output_tokens', 'cache_read_tokens']) assert.ok(Number.isInteger(l[k]), k);
      } else {
        assert.equal(l.model, undefined);
      }
      if (l.type === 'ERROR_MESSAGE') assert.equal(typeof l.error, 'string');
    });
    const failed = parsed.filter((l) => l.status === 'ERROR');
    assert.equal(failed.length, 1);
    assert.equal(failed[0].type, 'GENERIC');
    assert.equal(typeof failed[0].error, 'string');
  });

  it('the chunk copies are byte-identical to the two files', () => {
    const { root, dir } = files();
    for (const name of ['transcript', 'transcript_full']) {
      const main = fs.readFileSync(at(root, `${dir}/${name}.jsonl`));
      assert.ok(main.equals(fs.readFileSync(at(root, `${dir}/chunks/${name}/00000000.jsonl`))), name);
    }
  });
});

describe('overview-txt (7141-3 section 2.2, App store)', () => {
  it('REQ-ING-004, REQ-ING-012: overview.txt holds only USER_INPUT and PLANNER_RESPONSE lines, with gaps in step_index', () => {
    const { root, made } = built('overview-txt');
    assert.equal(made.length, 1);
    assert.match(made[0], /^brain\/[0-9a-f-]+\/\.system_generated\/logs\/overview\.txt$/);
    const { parsed } = jsonLines(at(root, made[0]));
    assert.ok(parsed.length >= 4);
    let last = -1;
    let gaps = 0;
    for (const l of parsed) {
      for (const k of SIGNATURE) assert.ok(k in l, k);
      assert.equal(l[MARKER_KEY], MARKER);
      assert.ok(['USER_INPUT', 'PLANNER_RESPONSE'].includes(String(l.type)));
      const idx = Number(l.step_index);
      assert.ok(idx > last);
      if (idx > last + 1) gaps += 1;
      last = idx;
      assert.equal(l.model, undefined, 'the App files carry no model id');
      for (const c of (l.tool_calls ?? []) as { args: Record<string, unknown> }[]) {
        for (const v of Object.values(c.args)) assert.equal(typeof v, 'string');
      }
    }
    assert.ok(gaps > 0, 'steps of other types are left out');
  });
});

describe('pb-preserved (REQ-ING-019)', () => {
  it('REQ-ING-019: conversations/*.pb and implicit/*.pb are built at test time from the seed and never committed', () => {
    const s = spec('pb-preserved');
    const paths = (s.builtAtTest ?? []).map((b) => b.path).sort();
    assert.equal(paths.length, 2);
    assert.match(paths[0], /^input\/conversations\/[0-9a-f-]+\.pb$/);
    assert.match(paths[1], /^input\/implicit\/[0-9a-f-]+\.pb$/);
    assert.deepEqual(s.files, []);
    for (const b of s.builtAtTest ?? []) {
      const one = b.build();
      assert.ok(one.equals(b.build()), `${b.path} builds the same bytes every time`);
      assert.ok(one.length >= 64);
      assert.notEqual(one.subarray(0, 15).toString('latin1'), 'SQLite format 3');
      assert.throws(() => JSON.parse(one.toString('utf8')));
    }
  });

  it('REQ-ING-019: materializeCase writes them at their store paths', () => {
    const { root, made } = built('pb-preserved');
    assert.equal(made.length, 2);
    for (const rel of made) assert.ok(fs.statSync(at(root, rel)).size >= 64, rel);
  });
});

describe('sidecars (RFC-0003 claim rules)', () => {
  it('REQ-ING-003, REQ-ING-015: every input matches an antigravity sidecar pattern, each pattern is used, and none is a transcript candidate', () => {
    const { made } = built('sidecars');
    const res = SIDECAR_PATTERNS.map(claimRegex);
    for (const p of made) {
      assert.ok(
        res.some((r) => r.test(p)),
        `${p} is a sidecar`,
      );
      assert.doesNotMatch(p, /\.jsonl$/);
      assert.doesNotMatch(p, /overview\.txt$/);
    }
    SIDECAR_PATTERNS.forEach((pat, i) => {
      assert.ok(
        made.some((p) => res[i].test(p)),
        `a file for ${pat}`,
      );
    });
    assert.ok(
      made.some((p) => /\.md\.resolved\.\d+$/.test(p)),
      'a numbered .md.resolved version',
    );
  });

  it('message sidecars have the 7141-3 keys and read.json maps their ids to booleans', () => {
    const { root, made } = built('sidecars');
    const msgs = made.filter((p) => /\/messages\/[0-9a-f-]+\.json$/.test(p));
    assert.ok(msgs.length >= 1);
    const ids: string[] = [];
    for (const p of msgs) {
      const m = JSON.parse(fs.readFileSync(at(root, p), 'utf8')) as Row;
      assert.deepEqual(Object.keys(m), ['id', 'sender', 'recipient', 'priority', 'timestamp', 'content', 'hideFromUser']);
      assert.equal(`${m.id}.json`, path.basename(p));
      ids.push(String(m.id));
    }
    const readPath = made.find((p) => p.endsWith('/messages/read.json'));
    assert.ok(readPath !== undefined);
    const read = JSON.parse(fs.readFileSync(at(root, readPath), 'utf8')) as Record<string, unknown>;
    assert.deepEqual(Object.keys(read).sort(), ids.sort());
    for (const v of Object.values(read)) assert.equal(typeof v, 'boolean');
  });

  it('annotations hold last_user_view_time in protobuf text format; artifact metadata has the 7141-3 keys', () => {
    const { root, made } = built('sidecars');
    const ann = made.filter((p) => p.startsWith('annotations/'));
    assert.equal(ann.length, 1);
    assert.match(fs.readFileSync(at(root, ann[0]), 'utf8'), /^last_user_view_time \{\n {2}seconds: \d+\n {2}nanos: \d+\n\}\n$/);
    const meta = made.filter((p) => p.endsWith('.md.metadata.json'));
    assert.equal(meta.length, 1);
    const m = JSON.parse(fs.readFileSync(at(root, meta[0]), 'utf8')) as Row;
    assert.deepEqual(Object.keys(m), ['artifactType', 'summary', 'updatedAt', 'requestFeedback']);
    assert.match(String(m.artifactType), /^ARTIFACT_TYPE_[A-Z_]+$/);
  });
});

describe('unknown-role and split requirement IDs (RFC-0003 v1.6)', () => {
  it('REQ-ING-007: unknown-role has a plain transcript and a conversation db with non-GENERIC sources outside the known roles', () => {
    const c = spec('unknown-role');
    assert.ok(c.requirements.includes('REQ-ING-007'));
    const { root, made } = built('unknown-role');
    const jsonlRel = made.find((p) => p.endsWith('/transcript.jsonl'));
    const dbRel = made.find((p) => /^conversations\/[0-9a-f-]+\.db$/.test(p));
    assert.ok(jsonlRel !== undefined, 'has transcript.jsonl');
    assert.ok(dbRel !== undefined, 'has conversations/<id>.db');
    const { parsed } = jsonLines(at(root, jsonlRel));
    for (const l of parsed) {
      for (const k of SIGNATURE) assert.ok(k in l, k);
      assert.equal(l[MARKER_KEY], MARKER);
    }
    const unknownLines = parsed.filter((l) => l.type !== 'GENERIC' && !['MODEL', 'USER_EXPLICIT', 'SYSTEM'].includes(String(l.source)));
    assert.ok(unknownLines.length >= 1, 'plain transcript holds an unknown source value');
    const db = openDb(at(root, dbRel));
    try {
      const stepRows = rows(db, 'SELECT * FROM steps ORDER BY idx');
      const unknownRows = stepRows.filter(
        (r) => r.step_type !== STEP.GENERIC && ![SOURCE.MODEL, SOURCE.USER_EXPLICIT, SOURCE.SYSTEM].includes(intOf(wire(blob(r.metadata)), 3)),
      );
      assert.ok(unknownRows.length >= 1, 'conversation db holds a non-GENERIC step with an unknown metadata source');
    } finally {
      db.close();
    }
  });

  it('REQ-ING-024 to 035: Antigravity cases cite their RFC-0003 v1.6 split requirement IDs', () => {
    const need: Record<string, string[]> = {
      'conversation-db': ['REQ-ING-009', 'REQ-ING-025', 'REQ-ING-026', 'REQ-ING-029', 'REQ-ING-030'],
      'missing-required-table': ['REQ-ING-024', 'REQ-ING-025', 'REQ-ING-026'],
      'plain-transcripts': ['REQ-ING-028', 'REQ-ING-031', 'REQ-ING-033'],
      'overview-txt': ['REQ-ING-031'],
      'pb-preserved': ['REQ-ING-035', 'REQ-DED-009'],
      sidecars: ['REQ-ING-034'],
      'unknown-role': ['REQ-ING-007'],
    };
    for (const [name, reqs] of Object.entries(need)) {
      const have = spec(name).requirements;
      for (const r of reqs) assert.ok(have.includes(r), `antigravity/${name} cites ${r}`);
    }
    assert.match(spec('pb-preserved').expected, /preserved:<file hash>/);
    assert.match(spec('pb-preserved').expected, /byte-range/);
  });
});
