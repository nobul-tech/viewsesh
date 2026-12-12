// Tests of the Claude Code and JSON Lines router fixtures: every fixture of
// research 7141-1 section 9.1 and the router cases of RFC-0003 exist, keep
// their file names, follow the field catalog, and hold the shape each
// requirement needs (RFC-0003 test plan rows 1, 5 and the router row;
// RFC-0002 rows for cc-broken-record, cc-truncated-tail, cc-split-usage and
// cc-api-log*; RFC-0001 REQ-UI-021).
//
// Run: node --test fixtures/synthetic/generators/test/claude-code.test.ts

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isUtf8 } from 'node:buffer';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { cases } from '../claude-code.ts';
import { blobHash, PARSE_LIMIT, type Rec } from '../claude-code/common.ts';
import type { CaseSpec } from '../lib/case.ts';
import { FIXTURE_ROOT } from '../lib/values.ts';

const SYNTH = fileURLToPath(new URL('../../', import.meta.url));
const REPO = path.resolve(SYNTH, '..', '..');
const CATALOG = JSON.parse(fs.readFileSync(path.join(REPO, 'docs', 'research', '7141-1-cc-format-field-catalog.json'), 'utf8')) as {
  groups: Record<string, { paths: Record<string, unknown> }>;
};
const GROUPS = Object.keys(CATALOG.groups);

/** The 30 Claude Code record types (7141-1 section 4), without the two non-Claude-Code shapes. */
const CC_TYPES = GROUPS.filter((g) => !g.includes('/') && g !== '<missing>' && g !== 'turn_ended').sort();
const subtypes = (t: string): string[] =>
  GROUPS.filter((g) => g.startsWith(`${t}/`))
    .map((g) => g.slice(t.length + 1))
    .sort();
const ATTACHMENT_SUBTYPES = subtypes('attachment');
const SYSTEM_SUBTYPES = subtypes('system');
const PROGRESS_SUBTYPES = subtypes('progress');
const TREE_TYPES = new Set(['user', 'assistant', 'attachment', 'system', 'progress']);
/** The uuid-less types of cc-meta-records in 7141-1 section 9.1. */
const META_9_1 = [
  'ai-title',
  'custom-title',
  'agent-name',
  'last-prompt',
  'mode',
  'permission-mode',
  'session-owner',
  'pr-link',
  'cost-state',
  'tools-used',
  'queue-operation',
  'atis-latch',
  'file-history-snapshot',
  'file-history-delta',
];
/** Codex RolloutItem variants (7141-3 section 3) in snake case, as rollout lines name them. */
const CODEX_TYPES = new Set([
  'session_meta',
  'dynamic_tools_updated',
  'response_item',
  'inter_agent_communication',
  'inter_agent_communication_metadata',
  'compacted',
  'turn_context',
  'token_usage_record',
  'world_state',
  'security_risk_score',
  'retained_context',
  'event_msg',
  'realtime_item',
]);
const ANTIGRAVITY_KEYS = ['step_index', 'source', 'type', 'status', 'created_at'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FIXTURE_TIME_RE = /^2000-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const HEX64_RE = /^[0-9a-f]{64}$/;

// ------------------------------------------------------------------ helpers

const byKey = new Map(cases.map((c) => [`${c.harness}/${c.name}`, c]));

function spec(key: string): CaseSpec {
  const c = byKey.get(key);
  assert.ok(c !== undefined, `case ${key} is missing`);
  return c;
}

function contentOf(c: CaseSpec, p: string): Buffer {
  const f = c.files.find((x) => x.path === p);
  if (f !== undefined) return Buffer.isBuffer(f.content) ? f.content : Buffer.from(f.content, 'utf8');
  const b = (c.builtAtTest ?? []).find((x) => x.path === p);
  assert.ok(b !== undefined, `${c.harness}/${c.name}: no input ${p}`);
  return b.build();
}

/** Input paths of a case, committed and built. */
function inputs(c: CaseSpec): string[] {
  return [...c.files.map((f) => f.path), ...(c.builtAtTest ?? []).map((b) => b.path)].sort();
}

/** The lines of a JSON Lines buffer, without their LF; a final LF ends the last line. */
function lines(buf: Buffer): Buffer[] {
  const out: Buffer[] = [];
  let start = 0;
  while (start < buf.length) {
    let end = buf.indexOf(0x0a, start);
    if (end === -1) end = buf.length;
    out.push(buf.subarray(start, end));
    start = end + 1;
  }
  return out;
}

/** A line parsed as JSON (a leading BOM and a trailing CR removed), or undefined. */
function parse(line: Buffer): unknown {
  let b = line;
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) b = b.subarray(3);
  if (b.length > 0 && b[b.length - 1] === 0x0d) b = b.subarray(0, b.length - 1);
  if (!isUtf8(b)) return undefined;
  try {
    return JSON.parse(b.toString('utf8'));
  } catch {
    return undefined;
  }
}

function isRec(v: unknown): v is Rec {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Parsed records of a file, undefined for a line that does not parse. */
function records(buf: Buffer): (Rec | undefined)[] {
  return lines(buf).map((l) => {
    const v = parse(l);
    return isRec(v) ? v : undefined;
  });
}

function recs(buf: Buffer): Rec[] {
  return records(buf).filter((r): r is Rec => r !== undefined);
}

/** RFC-0003 "Content signatures": the adapter whose signature a line satisfies, `over-limit`, or null. */
function signature(line: Buffer): string | null {
  if (line.length > PARSE_LIMIT) return 'over-limit';
  const v = parse(line);
  if (!isRec(v)) return null;
  if ('timestamp' in v && 'payload' in v && typeof v.type === 'string' && CODEX_TYPES.has(v.type)) return 'codex';
  if (ANTIGRAVITY_KEYS.every((k) => k in v)) return 'antigravity';
  const keys = Object.keys(v).sort();
  if (keys.length === 2 && keys[0] === 'message' && keys[1] === 'role') return 'cursor-cli';
  if (typeof v.type === 'string' && CC_TYPES.includes(v.type)) return 'claude-code';
  return null;
}

/** RFC-0003 REQ-ING-004: the first of the first 64 lines that satisfies a signature decides the file. */
function route(buf: Buffer): string | null {
  for (const l of lines(buf).slice(0, 64)) {
    const s = signature(l);
    if (s !== null && s !== 'over-limit') return s;
  }
  return null;
}

/** Every string value in a JSON value, depth first. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const e of v) strings(e, out);
  else if (isRec(v)) for (const e of Object.values(v)) strings(e, out);
  return out;
}

/** The catalog's key names for a record: the first segment of each path of its group (and its type's group). */
function catalogKeys(r: Rec, prefix = ''): Set<string> | null {
  const t = r.type as string;
  const sub =
    t === 'attachment' && isRec(r.attachment)
      ? `attachment/${r.attachment.type as string}`
      : t === 'system'
        ? `system/${r.subtype as string}`
        : t === 'progress' && isRec(r.data)
          ? `progress/${r.data.type as string}`
          : null;
  const groups = [sub, t].filter((g): g is string => g !== null && g in CATALOG.groups);
  if (groups.length === 0) return null;
  const keys = new Set<string>();
  for (const g of groups) {
    for (const p of Object.keys(CATALOG.groups[g].paths)) {
      if (prefix !== '' && !p.startsWith(`${prefix}.`)) continue;
      const rest = prefix === '' ? p : p.slice(prefix.length + 1);
      keys.add(rest.split(/[.[]/)[0]);
    }
  }
  return keys;
}

/** The JSON Lines inputs of every claude-code case (sidecar journals and empty files left out). */
function ccTranscripts(): { key: string; p: string; buf: Buffer }[] {
  const out: { key: string; p: string; buf: Buffer }[] = [];
  for (const c of cases.filter((x) => x.harness === 'claude-code')) {
    for (const p of inputs(c)) {
      if (!p.endsWith('.jsonl') || p.endsWith('/journal.jsonl')) continue;
      const buf = contentOf(c, p);
      if (buf.length > 0) out.push({ key: `${c.harness}/${c.name}`, p, buf });
    }
  }
  return out;
}

function firstIndex(rs: (Rec | undefined)[], pred: (r: Rec) => boolean): number {
  return rs.findIndex((r) => r !== undefined && pred(r));
}

const content0 = (r: Rec): Rec => ((r.message as Rec).content as Rec[])[0];

// ------------------------------------------------------------------ inventory

/** Case -> input paths it must hold (a path ending in `/` names a directory that must hold files). */
const INVENTORY: Record<string, string[]> = {
  'claude-code/min-main': ['input/cc-min-main.jsonl'],
  'claude-code/tool-roundtrip': ['input/cc-tool-roundtrip.jsonl'],
  'claude-code/split-usage': ['input/cc-split-usage.jsonl'],
  'claude-code/meta-records': ['input/cc-meta-records.jsonl'],
  'claude-code/attachments': ['input/cc-attachments.jsonl'],
  'claude-code/system-subtypes': ['input/cc-system-subtypes.jsonl'],
  'claude-code/progress-era': ['input/cc-progress-era.jsonl'],
  'claude-code/api-log': ['input/cc-api-log.jsonl'],
  'claude-code/api-log-tampered': ['input/cc-api-log-tampered.jsonl'],
  'claude-code/compaction': ['input/cc-compaction.jsonl'],
  'claude-code/subagent': ['input/cc-subagent/'],
  'claude-code/legacy-subagent-names': ['input/cc-legacy-subagent-names/'],
  'claude-code/grown-copies': ['input/cc-grown-copies/'],
  'claude-code/divergent-copies': ['input/cc-divergent-copies/'],
  'claude-code/resumed': ['input/cc-resumed/'],
  'claude-code/broken-record': ['input/cc-broken-record.jsonl'],
  'claude-code/truncated-tail': ['input/cc-truncated-tail.jsonl'],
  'claude-code/empty': ['input/cc-empty.jsonl'],
  'claude-code/huge-line': ['input/cc-huge-line.jsonl'],
  'claude-code/polymorphic': ['input/cc-polymorphic.jsonl'],
  'claude-code/mixed-session': ['input/cc-mixed-session.jsonl'],
  'claude-code/mixed-session-tie': ['input/cc-mixed-session-tie.jsonl'],
  'claude-code/dangling-parent': ['input/cc-dangling-parent.jsonl'],
  'claude-code/ts-inversion': ['input/cc-ts-inversion.jsonl'],
  'claude-code/unknown-type': ['input/cc-unknown-type.jsonl'],
  'claude-code/crlf-bom': ['input/cc-crlf-bom.jsonl'],
  'claude-code/empty-middle-line': ['input/cc-empty-middle-line.jsonl'],
  'claude-code/over-parse-limit': ['input/cc-over-parse-limit.jsonl'],
  'claude-code/json-numbers': ['input/cc-json-numbers.jsonl'],
  'claude-code/untimed-beside-timed': ['input/cc-untimed-beside-timed.jsonl'],
  'router/other-harness-role-message': ['input/other-harness-role-message.jsonl'],
  'router/one-per-signature': ['input/codex.jsonl', 'input/antigravity.jsonl', 'input/cursor-cli.jsonl', 'input/claude-code.jsonl'],
  'router/unknown-then-claude-code': ['input/unknown-then-claude-code.jsonl'],
  'router/unknown-63-then-claude-code': ['input/unknown-63-then-claude-code.jsonl'],
  'router/first-line-over-parse-limit': ['input/first-line-over-parse-limit.jsonl'],
};

/** Inputs too large to commit (README rule 5; guard G6): built at test time only. */
const BUILT = ['claude-code/huge-line', 'claude-code/over-parse-limit', 'router/first-line-over-parse-limit'];

describe('inventory (RFC-0003 test plan; 7141-1 section 9.1)', () => {
  it('REQ-ING-007: the research catalog gives 30 types, 42 attachment, 9 system and 7 progress subtypes', () => {
    assert.equal(CC_TYPES.length, 30);
    assert.equal(ATTACHMENT_SUBTYPES.length, 42);
    assert.equal(SYSTEM_SUBTYPES.length, 9);
    assert.equal(PROGRESS_SUBTYPES.length, 7);
  });

  it('REQ-ING-007, REQ-ING-004: every case exists and keeps its fixture file name', () => {
    for (const [key, want] of Object.entries(INVENTORY)) {
      const have = inputs(spec(key));
      for (const p of want) {
        if (p.endsWith('/'))
          assert.ok(
            have.some((h) => h.startsWith(p)),
            `${key}: nothing under ${p}`,
          );
        else assert.ok(have.includes(p), `${key}: no ${p} (has ${have.join(', ')})`);
      }
    }
    for (const key of byKey.keys()) assert.ok(key in INVENTORY, `case ${key} is not in the inventory`);
  });

  it('REQ-HRN-030: each case names its generator module, its marker field and what its records will hold', () => {
    for (const c of cases) {
      assert.match(c.generator, /^fixtures\/synthetic\/generators\/claude-code(\.ts|\/[a-z-]+\.ts)$/, c.name);
      assert.ok(fs.existsSync(path.join(REPO, ...c.generator.split('/'))), `${c.name}: ${c.generator} does not exist`);
      assert.match((c.notes ?? []).join(' '), /marker/i, `${c.harness}/${c.name}: notes do not name the marker field`);
      assert.ok(c.expected.length > 20, `${c.harness}/${c.name}: expected is empty`);
    }
  });

  it('REQ-HRN-030 (G6): committed inputs are at most 256 KiB; large inputs are built at test time', () => {
    for (const c of cases) {
      for (const f of c.files) {
        const n = Buffer.isBuffer(f.content) ? f.content.length : Buffer.byteLength(f.content);
        assert.ok(n <= 256 * 1024, `${c.name} ${f.path}: ${n} bytes`);
      }
    }
    for (const key of BUILT) {
      const c = spec(key);
      for (const p of INVENTORY[key]) {
        assert.ok(!c.files.some((f) => f.path === p), `${key}: ${p} must not be committed`);
        assert.ok(
          (c.builtAtTest ?? []).some((b) => b.path === p),
          `${key}: ${p} is not built at test time`,
        );
      }
    }
  });

  it('REQ-BLD-006: two processes generate the same bytes, built inputs included', () => {
    const mod = new URL('../claude-code.ts', import.meta.url).href;
    const code = [
      `import { createHash } from 'node:crypto';`,
      `const { cases } = await import(${JSON.stringify(mod)});`,
      `const h = createHash('sha256');`,
      `for (const c of cases) {`,
      `  for (const f of c.files) h.update(f.path).update(f.content);`,
      `  for (const b of c.builtAtTest ?? []) h.update(b.path).update(b.build());`,
      `}`,
      `process.stdout.write(h.digest('hex'));`,
    ].join('\n');
    const run = () => spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
    const a = run();
    const b = run();
    assert.equal(a.status, 0, a.stderr);
    assert.match(a.stdout, HEX64_RE);
    assert.equal(a.stdout, b.stdout);
  });
});

// ------------------------------------------------------------------ every Claude Code file

describe('every Claude Code fixture file', () => {
  it('REQ-ING-004: routes to claude-code (journal.jsonl sidecars and the empty file left out)', () => {
    for (const { key, p, buf } of ccTranscripts()) assert.equal(route(buf), 'claude-code', `${key} ${p}`);
  });

  it('REQ-PRV-013: every tree record has the envelope, with cwd under the fixture root (the G3 marker)', () => {
    for (const { key, p, buf } of ccTranscripts()) {
      for (const r of recs(buf)) {
        if (!TREE_TYPES.has(r.type as string)) continue;
        const where = `${key} ${p} ${r.type as string}`;
        assert.ok(typeof r.cwd === 'string' && r.cwd.startsWith(`${FIXTURE_ROOT}/`), `${where}: cwd`);
        assert.match(r.sessionId as string, UUID_RE, `${where}: sessionId`);
        assert.match(r.uuid as string, UUID_RE, `${where}: uuid`);
        assert.ok(r.parentUuid === null || UUID_RE.test(r.parentUuid as string), `${where}: parentUuid`);
        assert.match(r.version as string, /^2\.1\.\d+$/, `${where}: version`);
        assert.equal(typeof r.isSidechain, 'boolean', `${where}: isSidechain`);
      }
    }
  });

  it('README rule 4: every timestamp counts from the fixed epoch', () => {
    for (const { key, p, buf } of ccTranscripts()) {
      for (const r of recs(buf)) {
        if ('timestamp' in r) assert.match(r.timestamp as string, FIXTURE_TIME_RE, `${key} ${p}`);
      }
    }
  });

  it('D7141-029: every absolute path is under the fixture root', () => {
    for (const c of cases) {
      for (const p of inputs(c)) {
        if (!/\.(jsonl|json)$/.test(p)) continue;
        const buf = contentOf(c, p);
        const values = p.endsWith('.json') ? [parse(buf)] : records(buf);
        for (const s of values.flatMap((v) => strings(v))) {
          // Long base64 values (signatures, images) may start with a slash; they are not paths.
          if (s.length >= 64 && /^[A-Za-z0-9+/]+=*$/.test(s)) continue;
          if (s.startsWith('/') && s.indexOf('/', 1) !== -1) {
            assert.ok(s === FIXTURE_ROOT || s.startsWith(`${FIXTURE_ROOT}/`), `${c.harness}/${c.name} ${p}: path outside the fixture root`);
          }
        }
      }
    }
  });

  it('REQ-ING-007, REQ-PRV-017: record keys come from the research field catalog', () => {
    for (const { key, p, buf } of ccTranscripts()) {
      for (const r of recs(buf)) {
        const top = catalogKeys(r);
        if (top === null) continue; // an unknown type (cc-unknown-type) has no catalog group
        const where = `${key} ${p} ${r.type as string}`;
        for (const k of Object.keys(r)) assert.ok(top.has(k), `${where}: key ${k} is not in the catalog`);
        const nested: [string, unknown][] = [
          ['message', r.message],
          ['attachment', r.attachment],
          ['data', r.data],
        ];
        if (r.type === 'assistant' && isRec(r.message)) nested.push(['message.usage', r.message.usage]);
        for (const [prefix, v] of nested) {
          if (!isRec(v)) continue;
          const allowed = catalogKeys(r, prefix) as Set<string>;
          for (const k of Object.keys(v)) assert.ok(allowed.has(k), `${where}: key ${prefix}.${k} is not in the catalog`);
        }
      }
    }
  });

  it('REQ-ING-007: the cases hold every one of the 30 catalogued types', () => {
    const seen = new Set<string>();
    for (const { buf } of ccTranscripts()) for (const r of recs(buf)) seen.add(r.type as string);
    assert.deepEqual(
      CC_TYPES.filter((t) => !seen.has(t)),
      [],
    );
  });

  it('REQ-DED-007: no uuid repeats within a file', () => {
    for (const { key, p, buf } of ccTranscripts()) {
      const ids = recs(buf)
        .map((r) => r.uuid)
        .filter((u) => typeof u === 'string');
      assert.equal(new Set(ids).size, ids.length, `${key} ${p}`);
    }
  });
});

// ------------------------------------------------------------------ record cases

describe('record cases (records.ts)', () => {
  it('REQ-ING-007: cc-min-main is a user prompt and its assistant text reply', () => {
    const rs = recs(contentOf(spec('claude-code/min-main'), 'input/cc-min-main.jsonl'));
    assert.equal(rs.length, 2);
    assert.equal(rs[0].type, 'user');
    assert.equal(rs[0].parentUuid, null);
    assert.equal(typeof (rs[0].message as Rec).content, 'string');
    assert.equal(rs[1].type, 'assistant');
    assert.equal(rs[1].parentUuid, rs[0].uuid);
    assert.equal(content0(rs[1]).type, 'text');
    assert.ok(isRec((rs[1].message as Rec).usage));
  });

  it('REQ-ING-011, REQ-ING-014: cc-tool-roundtrip links a split response, its tool call and its result', () => {
    const rs = recs(contentOf(spec('claude-code/tool-roundtrip'), 'input/cc-tool-roundtrip.jsonl'));
    assert.deepEqual(
      rs.map((r) => r.type),
      ['user', 'assistant', 'assistant', 'user', 'assistant'],
    );
    for (let i = 1; i < rs.length; i++) assert.equal(rs[i].parentUuid, rs[i - 1].uuid, `parent of record ${i}`);
    const [, think, call, result, reply] = rs;
    assert.equal(content0(think).type, 'thinking');
    assert.equal(content0(think).thinking, '');
    assert.ok((content0(think).signature as string).length > 0);
    assert.equal(content0(call).type, 'tool_use');
    assert.equal((call.message as Rec).id, (think.message as Rec).id);
    assert.equal(call.requestId, think.requestId);
    assert.equal(content0(result).type, 'tool_result');
    assert.equal(content0(result).tool_use_id, content0(call).id);
    assert.ok('toolUseResult' in result);
    assert.equal(result.sourceToolAssistantUUID, call.uuid);
    assert.ok(isRec(result.permissionDecision));
    assert.equal(content0(reply).type, 'text');
    assert.equal((reply.message as Rec).stop_reason, 'end_turn');
  });

  it('REQ-PRV-038: cc-split-usage has one message.id over 3 records, usage equal on two and grown on the third', () => {
    const rs = recs(contentOf(spec('claude-code/split-usage'), 'input/cc-split-usage.jsonl'));
    const byId = new Map<string, Rec[]>();
    for (const r of rs.filter((x) => x.type === 'assistant')) {
      const id = (r.message as Rec).id as string;
      byId.set(id, [...(byId.get(id) ?? []), r]);
    }
    const groups = [...byId.values()].filter((g) => g.length === 3);
    assert.equal(groups.length, 1);
    const [a, b, c] = groups[0];
    assert.equal(new Set([a.requestId, b.requestId, c.requestId]).size, 1);
    const u = (r: Rec): Rec => (r.message as Rec).usage as Rec;
    assert.deepEqual(u(a), u(b));
    assert.ok((u(c).output_tokens as number) > (u(b).output_tokens as number));
  });

  it('REQ-ING-007: cc-meta-records holds the uuid-less types of section 9.1', () => {
    const rs = recs(contentOf(spec('claude-code/meta-records'), 'input/cc-meta-records.jsonl'));
    const types = new Set(rs.map((r) => r.type as string));
    for (const t of META_9_1) assert.ok(types.has(t), `no ${t}`);
    for (const r of rs) if (!TREE_TYPES.has(r.type as string)) assert.ok(!('uuid' in r), `${r.type as string} has a uuid`);
  });

  it('REQ-ING-007: cc-attachments holds each of the 42 attachment subtypes once', () => {
    const rs = recs(contentOf(spec('claude-code/attachments'), 'input/cc-attachments.jsonl'));
    const subs = rs
      .filter((r) => r.type === 'attachment')
      .map((r) => (r.attachment as Rec).type as string)
      .sort();
    assert.deepEqual(subs, ATTACHMENT_SUBTYPES);
    // rendered[] exactly where the catalog shows it for the subtype (some subtypes are never rendered).
    for (const r of rs.filter((x) => x.type === 'attachment')) {
      const sub = (r.attachment as Rec).type as string;
      const catalogued = 'rendered' in CATALOG.groups[`attachment/${sub}`].paths;
      assert.equal(Array.isArray(r.rendered), catalogued, `${sub}: rendered[]`);
    }
  });

  it('REQ-ING-007: cc-system-subtypes holds each of the 9 system subtypes', () => {
    const rs = recs(contentOf(spec('claude-code/system-subtypes'), 'input/cc-system-subtypes.jsonl'));
    const subs = [...new Set(rs.filter((r) => r.type === 'system').map((r) => r.subtype as string))].sort();
    assert.deepEqual(subs, SYSTEM_SUBTYPES);
  });

  it('REQ-ING-007: cc-progress-era is a 2.1.5x file with the 7 progress subtypes and a nested record', () => {
    const rs = recs(contentOf(spec('claude-code/progress-era'), 'input/cc-progress-era.jsonl'));
    for (const r of rs) if ('version' in r) assert.match(r.version as string, /^2\.1\.5\d$/);
    const progress = rs.filter((r) => r.type === 'progress');
    assert.deepEqual([...new Set(progress.map((r) => (r.data as Rec).type as string))].sort(), PROGRESS_SUBTYPES);
    const agent = progress.find((r) => (r.data as Rec).type === 'agent_progress') as Rec;
    const nested = (agent.data as Rec).message as Rec;
    assert.ok(isRec(nested) && (nested.type === 'user' || nested.type === 'assistant'), 'agent_progress nests no record');
    assert.ok(isRec(nested.message));
    assert.ok(!rs.some((r) => r.type === 'attachment'), 'attachments start at 2.1.145');
  });

  it('REQ-ING-014: cc-compaction has a boundary root whose logical parent is earlier, then a summary', () => {
    const rs = records(contentOf(spec('claude-code/compaction'), 'input/cc-compaction.jsonl'));
    const b = firstIndex(rs, (r) => r.type === 'system' && r.subtype === 'compact_boundary');
    assert.ok(b > 0);
    const boundary = rs[b] as Rec;
    assert.equal(boundary.parentUuid, null);
    const earlier = new Set(rs.slice(0, b).map((r) => r?.uuid));
    assert.ok(earlier.has(boundary.logicalParentUuid), 'logicalParentUuid does not resolve to an earlier record');
    const s = firstIndex(rs, (r) => r.isCompactSummary === true);
    assert.ok(s > b, 'no isCompactSummary user record after the boundary');
    assert.equal((rs[s] as Rec).type, 'user');
    assert.ok(rs.length > s + 1, 'no records after the summary');
  });

  it('REQ-ING-008: cc-polymorphic keeps each field in each of its shapes', () => {
    const rs = recs(contentOf(spec('claude-code/polymorphic'), 'input/cc-polymorphic.jsonl'));
    const tur = rs.filter((r) => 'toolUseResult' in r).map((r) => r.toolUseResult);
    assert.ok(
      tur.some((v) => typeof v === 'string'),
      'toolUseResult string',
    );
    assert.ok(
      tur.some((v) => Array.isArray(v)),
      'toolUseResult array',
    );
    assert.ok(
      tur.some((v) => isRec(v)),
      'toolUseResult object',
    );
    const inputs2 = rs.filter((r) => r.type === 'assistant' && content0(r).type === 'tool_use').map((r) => content0(r).input as Rec);
    assert.ok(
      inputs2.some((i) => i.run_in_background === true),
      'run_in_background true',
    );
    assert.ok(
      inputs2.some((i) => i.run_in_background === 'true'),
      'run_in_background "true"',
    );
    const seqs = rs.filter((r) => r.type === 'assistant').map((r) => (r.message as Rec).stop_sequence);
    assert.ok(seqs.includes(null) && seqs.includes(''), 'stop_sequence null and empty');
  });

  it('REQ-ING-007, REQ-PRV-016: cc-unknown-type has an uncatalogued type with unknown fields in a Claude Code file', () => {
    const rs = recs(contentOf(spec('claude-code/unknown-type'), 'input/cc-unknown-type.jsonl'));
    const u = rs.find((r) => r.type === 'future-thing');
    assert.ok(u !== undefined);
    assert.ok(!CC_TYPES.includes('future-thing'));
    const known = new Set(GROUPS.flatMap((g) => Object.keys(CATALOG.groups[g].paths).map((p) => p.split(/[.[]/)[0])));
    assert.ok(
      Object.keys(u).some((k) => !known.has(k)),
      'no unknown field',
    );
  });

  it('REQ-UI-021: cc-ts-inversion has a progress record, then a user record with an earlier timestamp', () => {
    const rs = recs(contentOf(spec('claude-code/ts-inversion'), 'input/cc-ts-inversion.jsonl'));
    const i = rs.findIndex((r, n) => r.type === 'progress' && rs[n + 1]?.type === 'user' && (rs[n + 1].timestamp as string) < (r.timestamp as string));
    assert.ok(i >= 0);
  });

  it('REQ-ING-010, REQ-UI-021: cc-untimed-beside-timed has an untimed record between timed ones, the later one earlier', () => {
    const rs = recs(contentOf(spec('claude-code/untimed-beside-timed'), 'input/cc-untimed-beside-timed.jsonl'));
    const i = rs.findIndex((r, n) => n > 0 && !('timestamp' in r) && 'timestamp' in rs[n - 1] && rs[n + 1] !== undefined && 'timestamp' in rs[n + 1]);
    assert.ok(i > 0, 'no untimed record between two timed ones');
    assert.ok((rs[i + 1].timestamp as string) < (rs[i - 1].timestamp as string), 'the record after the untimed one is not earlier than the one before it');
  });
});

// ------------------------------------------------------------------ byte cases

const API_LOG = (): Buffer => contentOf(spec('claude-code/api-log'), 'input/cc-api-log.jsonl');
const API_TAMPERED = (): Buffer => contentOf(spec('claude-code/api-log-tampered'), 'input/cc-api-log-tampered.jsonl');

/** Per api-request-blob line: its 1-based line number and whether its hash verifies (REQ-ING-016). */
function blobChecks(buf: Buffer): { line: number; ok: boolean }[] {
  return records(buf).flatMap((r, i) => (r?.type === 'api-request-blob' ? [{ line: i + 1, ok: r.hash === blobHash(r.message as Rec) }] : []));
}

describe('API request log and byte cases (bytes.ts)', () => {
  it('REQ-ING-016, REQ-PRV-028: every cc-api-log blob hash verifies, string content included', () => {
    const rs = recs(API_LOG());
    const blobs = rs.filter((r) => r.type === 'api-request-blob');
    assert.ok(blobs.length >= 2);
    assert.ok(
      blobs.some((b) => typeof (b.message as Rec).content === 'string'),
      'no string-content blob',
    );
    assert.ok(
      blobs.some((b) => Array.isArray((b.message as Rec).content)),
      'no block-content blob',
    );
    for (const c of blobChecks(API_LOG())) assert.ok(c.ok, `blob on line ${c.line} does not verify`);
  });

  it('REQ-ING-014: cc-api-log references resolve: shapeHash, base, tail and requestRef', () => {
    const rs = recs(API_LOG());
    const shapes = new Set<string>();
    const requests = new Set<string>();
    const blobs = new Set(rs.filter((r) => r.type === 'api-request-blob').map((r) => r.hash as string));
    let bases = 0;
    for (const r of rs) {
      if (r.type === 'api-request-shape') shapes.add(r.shapeHash as string);
      if (r.type === 'api-request') {
        assert.ok(shapes.has(r.shapeHash as string), 'shapeHash resolves to no earlier api-request-shape');
        if ('base' in r) {
          assert.ok(requests.has(r.base as string), 'base resolves to no earlier api-request');
          bases += 1;
        }
        assert.equal(typeof r.keep, 'number');
        const tail = r.tail as string[];
        for (const h of tail) assert.match(h, HEX64_RE);
        assert.ok(
          tail.some((h) => blobs.has(h)),
          'no tail hash names a blob in the file',
        );
        requests.add(r.id as string);
      }
    }
    assert.ok(bases >= 1, 'no api-request with base');
    const refs = rs.filter((r) => r.type === 'assistant' && 'requestRef' in r);
    assert.ok(refs.length >= 1 && refs.every((r) => requests.has(r.requestRef as string)), 'requestRef');
    assert.ok(
      rs.some((r) => r.type === 'api-request-route'),
      'no api-request-route',
    );
  });

  it('REQ-ING-016, REQ-PRV-028: cc-api-log-tampered differs by one byte, in one blob, which then fails', () => {
    const a = API_LOG();
    const b = API_TAMPERED();
    assert.equal(b.length, a.length);
    const diff: number[] = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
    assert.equal(diff.length, 1);
    const checks = blobChecks(b);
    assert.deepEqual(checks.filter((c) => !c.ok).length, 1);
    const bad = checks.find((c) => !c.ok) as { line: number };
    const lineStart = lines(b)
      .slice(0, bad.line - 1)
      .reduce((n, l) => n + l.length + 1, 0);
    assert.ok(diff[0] >= lineStart && diff[0] < lineStart + lines(b)[bad.line - 1].length, 'the changed byte is not in the failing blob');
  });

  // The standard-library Python oracle's test is an integration test:
  // integration/oracle.test.ts (RFC-0008 REQ-BLD-078).

  it('REQ-PRV-013, REQ-PRV-014: cc-broken-record has a fragment cut inside a 3-byte character, mid-value fragments and a valid record between', () => {
    const buf = contentOf(spec('claude-code/broken-record'), 'input/cc-broken-record.jsonl');
    assert.equal(isUtf8(buf), false);
    assert.equal(buf[buf.length - 1], 0x0a);
    const ls = lines(buf);
    const ok = ls.map((l) => isRec(parse(l)));
    const i = ls.findIndex((l, n) => {
      if (l[0] !== 0x7b || ok[n]) return false;
      for (let k = 0; k + 2 < l.length; k++) {
        if (l[k] === 0xe2 && l[k + 1] === 0x80 && (l[k + 2] < 0x80 || l[k + 2] > 0xbf)) return true;
      }
      return false;
    });
    assert.ok(i > 0 && ok.slice(0, i).every(Boolean), 'no { fragment cut after e2 80 with valid lines before it');
    assert.ok(!ok[i + 1] && ls[i + 1][0] !== 0x7b, 'line after the cut is not a mid-value fragment');
    assert.ok(ok[i + 2], 'no complete valid record between the fragments');
    assert.equal((parse(ls[i + 2]) as Rec).type === undefined, false);
    assert.ok(!ok[i + 3] && ls[i + 3][0] !== 0x7b, 'no second mid-value fragment');
    assert.ok(ok.slice(i + 4).length > 0 && ok.slice(i + 4).every(Boolean), 'no valid lines after the fragments');
  });

  it('REQ-PRV-014: cc-truncated-tail ends mid-JSON with no final newline', () => {
    const buf = contentOf(spec('claude-code/truncated-tail'), 'input/cc-truncated-tail.jsonl');
    assert.notEqual(buf[buf.length - 1], 0x0a);
    const rs = records(buf);
    assert.ok(rs.length >= 2);
    assert.equal(rs[rs.length - 1], undefined);
    assert.ok(rs.slice(0, -1).every((r) => r !== undefined));
  });

  it('REQ-DED-008: cc-empty is zero bytes', () => {
    const c = spec('claude-code/empty');
    assert.equal(contentOf(c, 'input/cc-empty.jsonl').length, 0);
  });

  it('REQ-PRV-014: cc-empty-middle-line has an empty line between valid records', () => {
    const buf = contentOf(spec('claude-code/empty-middle-line'), 'input/cc-empty-middle-line.jsonl');
    const ls = lines(buf);
    const e = ls.findIndex((l) => l.length === 0);
    assert.ok(e > 0 && e < ls.length - 1, 'no empty middle line');
    ls.forEach((l, n) => {
      if (n !== e) assert.ok(isRec(parse(l)), `line ${n + 1}`);
    });
    assert.equal(buf[buf.length - 1], 0x0a);
  });

  it('REQ-PRV-013: cc-crlf-bom starts with a UTF-8 BOM and ends every line with CRLF', () => {
    const buf = contentOf(spec('claude-code/crlf-bom'), 'input/cc-crlf-bom.jsonl');
    assert.deepEqual([...buf.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
    const ls = lines(buf);
    assert.ok(ls.length >= 2);
    for (const l of ls) assert.equal(l[l.length - 1], 0x0d);
    assert.equal(buf[buf.length - 1], 0x0a);
    assert.ok(ls.every((l) => isRec(parse(l))));
  });

  it('REQ-ING-008: cc-json-numbers writes 1e400, 0.10, -0, 2^63 + 1 and the string "true" as they are', () => {
    const buf = contentOf(spec('claude-code/json-numbers'), 'input/cc-json-numbers.jsonl');
    const text = buf.toString('utf8');
    for (const tok of ['1e400', '0.10', '-0', '9223372036854775809']) {
      // Every regular-expression metacharacter of the token is escaped
      // (CodeQL js/incomplete-sanitization, mission 305f-15-ci).
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`[:\\[,]${escaped}[,\\]}]`);
      assert.match(text, re, tok);
    }
    assert.match(text, /:"true"[,}]/);
    assert.ok(
      records(buf).every((r) => r !== undefined),
      'every line parses',
    );
  });

  it('REQ-PRV-013: cc-huge-line has a 3 MB base64 image and a 150 KB signature, each line under the parse limit', () => {
    const buf = contentOf(spec('claude-code/huge-line'), 'input/cc-huge-line.jsonl');
    for (const l of lines(buf)) assert.ok(l.length < PARSE_LIMIT, `a line of ${l.length} bytes`);
    const all = records(buf).flatMap((r) => strings(r));
    assert.ok(
      all.some((s) => s.length >= 3_000_000 && /^[A-Za-z0-9+/]+=*$/.test(s)),
      'no 3 MB base64 string',
    );
    const sigs = recs(buf)
      .filter((r) => r.type === 'assistant' && content0(r).type === 'thinking')
      .map((r) => content0(r).signature as string);
    assert.ok(
      sigs.some((s) => s.length >= 150_000),
      'no 150 KB signature',
    );
  });

  it('REQ-SEC-055, REQ-PRV-014: cc-over-parse-limit has one valid line over 4 MiB and nothing damaged', () => {
    const buf = contentOf(spec('claude-code/over-parse-limit'), 'input/cc-over-parse-limit.jsonl');
    const ls = lines(buf);
    const big = ls.filter((l) => l.length > PARSE_LIMIT);
    assert.equal(big.length, 1);
    assert.ok(
      ls.every((l) => isRec(parse(l))),
      'every line, the big one included, is valid JSON',
    );
    assert.equal(buf[buf.length - 1], 0x0a);
  });
});

// ------------------------------------------------------------------ layout cases

/** Files of a case under a directory, as path -> bytes. */
function filesUnder(c: CaseSpec, dir: string): Map<string, Buffer> {
  return new Map(c.files.filter((f) => f.path.startsWith(dir)).map((f) => [f.path, contentOf(c, f.path)]));
}

function sessionIds(buf: Buffer): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of recs(buf)) if (TREE_TYPES.has(r.type as string)) m.set(r.sessionId as string, (m.get(r.sessionId as string) ?? 0) + 1);
  return m;
}

const ARCHIVE_NAME = /^(\d{4}-\d\d-\d\d)_([0-9a-f]{8})(?:_(subagent-\d+|agent-a[0-9a-f]{16}))?\.jsonl$/;

describe('layout cases (layouts.ts)', () => {
  it('REQ-ING-013, REQ-ING-014, REQ-ING-015: cc-subagent links the main file, its agents, a nested agent, a workflow agent and sidecars', () => {
    const c = spec('claude-code/subagent');
    const fs2 = filesUnder(c, 'input/cc-subagent/');
    const mains = [...fs2.keys()].filter((p) => /^input\/cc-subagent\/[0-9a-f-]{36}\.jsonl$/.test(p));
    assert.equal(mains.length, 1);
    const main = recs(fs2.get(mains[0]) as Buffer);
    const sid = main[0].sessionId as string;
    assert.equal(mains[0], `input/cc-subagent/${sid}.jsonl`);
    const call = main.find((r) => r.type === 'assistant' && content0(r).type === 'tool_use' && content0(r).name === 'Agent') as Rec;
    assert.ok(call !== undefined, 'no Agent tool call');
    const result = main.find((r) => isRec(r.toolUseResult) && typeof r.toolUseResult.agentId === 'string') as Rec;
    assert.ok(result !== undefined, 'no toolUseResult.agentId');
    const agentA = (result.toolUseResult as Rec).agentId as string;
    const dir = `input/cc-subagent/${sid}/subagents/`;
    const a = recs(fs2.get(`${dir}agent-${agentA}.jsonl`) as Buffer);
    for (const r of a.filter((x) => TREE_TYPES.has(x.type as string))) {
      assert.equal(r.isSidechain, true);
      assert.equal(r.sessionId, sid);
      assert.equal(r.agentId, agentA);
    }
    const metaA = JSON.parse((fs2.get(`${dir}agent-${agentA}.meta.json`) as Buffer).toString('utf8')) as Rec;
    assert.equal(metaA.toolUseId, content0(call).id);
    const nested = [...fs2.keys()].filter((p) => p.startsWith(dir) && /^agent-a[0-9a-f]{16}\.meta\.json$/.test(p.slice(dir.length)));
    const metas = nested.map((p) => JSON.parse((fs2.get(p) as Buffer).toString('utf8')) as Rec);
    assert.ok(
      metas.some((m) => m.parentAgentId === agentA),
      'no nested agent whose parentAgentId is the first agent',
    );
    const wf = [...fs2.keys()].filter((p) => p.startsWith(`${dir}workflows/wf_`));
    assert.ok(
      wf.some((p) => /\/agent-a[0-9a-f]{16}\.jsonl$/.test(p)),
      'no workflow agent',
    );
    assert.ok(
      wf.some((p) => /\/agent-a[0-9a-f]{16}\.meta\.json$/.test(p)),
      'no workflow agent .meta.json',
    );
    const journal = wf.find((p) => p.endsWith('/journal.jsonl'));
    assert.ok(journal !== undefined, 'no journal.jsonl');
    for (const r of recs(fs2.get(journal) as Buffer)) assert.ok(['launched', 'started', 'result'].includes(r.type as string));
    const sidecars = [...fs2.keys()].filter((p) => p.startsWith(`input/cc-subagent/${sid}/tool-results/`) && p.endsWith('.txt'));
    assert.equal(sidecars.length >= 1, true, 'no tool-results sidecar');
    const all = [...fs2.entries()].filter(([p]) => p.endsWith('.jsonl')).flatMap(([, b]) => recs(b));
    const persisted = all
      .map((r) => (isRec(r.toolUseResult) ? r.toolUseResult.persistedOutputPath : undefined))
      .filter((x) => typeof x === 'string') as string[];
    assert.ok(
      sidecars.some((s) => persisted.some((p) => p.endsWith(`/${sid}/tool-results/${s.split('/').pop() as string}`))),
      'no persistedOutputPath names the sidecar',
    );
  });

  it('REQ-ING-012: cc-legacy-subagent-names has one agent under two names and another agent under a colliding name', () => {
    const fs2 = filesUnder(spec('claude-code/legacy-subagent-names'), 'input/cc-legacy-subagent-names/');
    const names = [...fs2.keys()].map((p) => p.slice('input/cc-legacy-subagent-names/'.length));
    for (const n of names) assert.match(n, ARCHIVE_NAME);
    const legacy = names.filter((n) => n.endsWith('_subagent-1.jsonl'));
    assert.equal(legacy.length, 2);
    const byName = (n: string): Buffer => fs2.get(`input/cc-legacy-subagent-names/${n}`) as Buffer;
    const twin = legacy.find((l) => names.some((n) => n !== l && /_agent-a[0-9a-f]{16}\.jsonl$/.test(n) && byName(n).equals(byName(l))));
    assert.ok(twin !== undefined, 'no _subagent-1 copy byte-identical to an _agent-<id> copy');
    const other = legacy.find((l) => l !== twin) as string;
    assert.notEqual(other.slice(0, 10), twin.slice(0, 10), 'the colliding name should carry another date');
    const ids = (b: Buffer): Set<unknown> => new Set(recs(b).map((r) => r.uuid));
    const shared = [...ids(byName(twin))].filter((u) => ids(byName(other)).has(u));
    assert.deepEqual(shared, []);
  });

  it('REQ-DED-003: cc-grown-copies has three dated copies of one session, each a line prefix of the next', () => {
    const fs2 = filesUnder(spec('claude-code/grown-copies'), 'input/cc-grown-copies/');
    const names = [...fs2.keys()].sort();
    assert.equal(names.length, 3);
    for (const n of names) assert.match(n.split('/').pop() as string, ARCHIVE_NAME);
    const bufs = names.map((n) => fs2.get(n) as Buffer);
    for (let i = 1; i < bufs.length; i++) {
      assert.ok(
        bufs[i].length > bufs[i - 1].length && bufs[i].subarray(0, bufs[i - 1].length).equals(bufs[i - 1]),
        `${names[i - 1]} is not a prefix of ${names[i]}`,
      );
      assert.equal(bufs[i - 1][bufs[i - 1].length - 1], 0x0a);
    }
    assert.equal(new Set(bufs.flatMap((b) => [...sessionIds(b).keys()])).size, 1);
  });

  it('REQ-DED-003: cc-divergent-copies has two copies of one identity that diverge after line 3', () => {
    const fs2 = filesUnder(spec('claude-code/divergent-copies'), 'input/cc-divergent-copies/');
    const bufs = [...fs2.keys()].sort().map((n) => fs2.get(n) as Buffer);
    assert.equal(bufs.length, 2);
    const [x, y] = bufs.map(lines);
    for (let i = 0; i < 3; i++) assert.ok(x[i].equals(y[i]), `line ${i + 1} differs`);
    assert.ok(!x[3].equals(y[3]), 'line 4 is the same');
    assert.equal(new Set(bufs.flatMap((b) => [...sessionIds(b).keys()])).size, 1);
    for (const b of bufs) assert.ok(recs(b).every((r) => r.isSidechain !== true));
  });

  it("REQ-ING-014: cc-resumed links session A forward and session B back, and B copies A's uuids", () => {
    const fs2 = filesUnder(spec('claude-code/resumed'), 'input/cc-resumed/');
    const files = [...fs2.values()].map(recs);
    assert.equal(files.length, 2);
    const a = files.find((rs) => rs.some((r) => r.type === 'continued-in')) as Rec[];
    const b = files.find((rs) => rs.some((r) => r.type === 'derived-from')) as Rec[];
    assert.ok(a !== undefined && b !== undefined && a !== b);
    const sidA = a.find((r) => TREE_TYPES.has(r.type as string))?.sessionId as string;
    const sidB = b.find((r) => r.type === 'derived-from')?.sessionId as string;
    assert.equal(a.find((r) => r.type === 'continued-in')?.continuedInSessionId, sidB);
    const from = (b.find((r) => r.type === 'derived-from') as Rec).sessions as Rec[];
    assert.deepEqual(
      from.map((s) => [s.id, s.type, s.via]),
      [[sidA, 'claude_code_session', 'resume']],
    );
    const uuidsA = new Set(a.map((r) => r.uuid).filter(Boolean));
    const copied = b.filter((r) => uuidsA.has(r.uuid));
    assert.ok(copied.length >= 1, "B copies none of A's uuids");
    for (const r of copied) assert.equal(r.sessionId, sidB);
  });

  it('REQ-ING-013: cc-mixed-session is a subagent file whose records name two sessionIds, one more often', () => {
    const buf = contentOf(spec('claude-code/mixed-session'), 'input/cc-mixed-session.jsonl');
    const counts = [...sessionIds(buf).values()].sort((x, y) => y - x);
    assert.equal(counts.length, 2);
    assert.ok(counts[0] > counts[1]);
    const tree = recs(buf).filter((r) => TREE_TYPES.has(r.type as string));
    assert.ok(tree.every((r) => r.isSidechain === true));
    assert.equal(new Set(tree.map((r) => r.agentId)).size, 1);
  });

  it('REQ-ING-013: cc-mixed-session-tie names two sessionIds equally often (the smaller in byte order wins)', () => {
    const buf = contentOf(spec('claude-code/mixed-session-tie'), 'input/cc-mixed-session-tie.jsonl');
    const counts = [...sessionIds(buf).values()];
    assert.deepEqual(counts.length, 2);
    assert.equal(counts[0], counts[1]);
  });

  it('REQ-ING-014: cc-dangling-parent has a parentUuid and a logicalParentUuid that resolve nowhere', () => {
    const rs = recs(contentOf(spec('claude-code/dangling-parent'), 'input/cc-dangling-parent.jsonl'));
    const ids = new Set(rs.map((r) => r.uuid));
    assert.ok(
      rs.some((r) => typeof r.parentUuid === 'string' && !ids.has(r.parentUuid)),
      'parentUuid',
    );
    assert.ok(
      rs.some((r) => typeof r.logicalParentUuid === 'string' && !ids.has(r.logicalParentUuid)),
      'logicalParentUuid',
    );
  });
});

// ------------------------------------------------------------------ router cases

describe('router cases (router.ts)', () => {
  it('REQ-ING-004: one-per-signature gives each adapter one file whose first line satisfies its signature', () => {
    const c = spec('router/one-per-signature');
    for (const adapter of ['codex', 'antigravity', 'cursor-cli', 'claude-code']) {
      const buf = contentOf(c, `input/${adapter}.jsonl`);
      assert.equal(signature(lines(buf)[0]), adapter, adapter);
      assert.equal(route(buf), adapter, adapter);
    }
  });

  it('REQ-ING-004: other-harness-role-message routes to cursor-cli and holds a turn_ended line', () => {
    const buf = contentOf(spec('router/other-harness-role-message'), 'input/other-harness-role-message.jsonl');
    assert.equal(route(buf), 'cursor-cli');
    const rs = recs(buf);
    assert.ok(rs.some((r) => r.type === 'turn_ended' && 'status' in r));
    assert.ok(
      rs.every((r) => signature(Buffer.from(JSON.stringify(r))) !== 'claude-code'),
      'a line satisfies the claude-code signature',
    );
  });

  it('REQ-ING-004: 64 unknown lines, then a Claude Code line: no adapter', () => {
    const buf = contentOf(spec('router/unknown-then-claude-code'), 'input/unknown-then-claude-code.jsonl');
    const ls = lines(buf);
    assert.equal(ls.length, 65);
    for (const l of ls.slice(0, 64)) assert.equal(signature(l), null);
    assert.equal(signature(ls[64]), 'claude-code');
    assert.equal(route(buf), null);
  });

  it('REQ-ING-004: 63 unknown lines, then a Claude Code line: claude-code', () => {
    const buf = contentOf(spec('router/unknown-63-then-claude-code'), 'input/unknown-63-then-claude-code.jsonl');
    const ls = lines(buf);
    assert.equal(ls.length, 64);
    for (const l of ls.slice(0, 63)) assert.equal(signature(l), null);
    assert.equal(route(buf), 'claude-code');
  });

  it('REQ-ING-004, REQ-SEC-055: a first line over the parse limit counts but is not parsed', () => {
    const buf = contentOf(spec('router/first-line-over-parse-limit'), 'input/first-line-over-parse-limit.jsonl');
    const ls = lines(buf);
    assert.ok(ls[0].length > PARSE_LIMIT);
    // Parsed anyway, line 1 would claim the file for another adapter: a router that parses it routes wrongly.
    const v = JSON.parse(ls[0].toString('utf8')) as Rec;
    assert.equal('timestamp' in v && 'payload' in v && CODEX_TYPES.has(v.type as string), true);
    assert.equal(route(buf), 'claude-code');
  });
});

describe('split requirement IDs (7141-83-accept-id-map, RFC-0003 v1.6)', () => {
  it('REQ-ING-022 to 034, REQ-PRV-059 to 092, REQ-DED-011 to 012, REQ-UI-113: claude-code and router cases cite their split requirement IDs', () => {
    const need: Record<string, string[]> = {
      'claude-code/polymorphic': ['REQ-ING-028'],
      'claude-code/unknown-type': ['REQ-ING-027'],
      'claude-code/untimed-beside-timed': ['REQ-UI-113'],
      'claude-code/broken-record': ['REQ-PRV-059'],
      'claude-code/truncated-tail': ['REQ-PRV-059'],
      'claude-code/empty-middle-line': ['REQ-PRV-059'],
      'claude-code/json-numbers': ['REQ-ING-028'],
      'claude-code/over-parse-limit': ['REQ-PRV-060', 'REQ-PRV-074', 'REQ-PRV-092', 'REQ-SEC-077'],
      'claude-code/subagent': ['REQ-ING-034'],
      'claude-code/grown-copies': ['REQ-DED-011'],
      'claude-code/divergent-copies': ['REQ-DED-011'],
      'claude-code/resumed': ['REQ-DED-012'],
      'claude-code/mixed-session': ['REQ-ING-032'],
      'claude-code/mixed-session-tie': ['REQ-ING-032'],
      'claude-code/dangling-parent': ['REQ-ING-033'],
      'router/other-harness-role-message': ['REQ-ING-031'],
      'router/unknown-63-then-claude-code': ['REQ-ING-027'],
      'router/unknown-then-claude-code': ['REQ-ING-023'],
      'router/first-line-over-parse-limit': ['REQ-ING-022', 'REQ-PRV-060', 'REQ-PRV-074', 'REQ-PRV-092', 'REQ-SEC-077'],
    };
    for (const [key, reqs] of Object.entries(need)) {
      const have = spec(key).requirements;
      for (const r of reqs) assert.ok(have.includes(r), `${key} cites ${r}`);
    }
  });
});
