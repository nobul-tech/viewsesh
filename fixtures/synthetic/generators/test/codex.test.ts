// Tests of the Codex rollout fixtures and the claim-pattern tree (RFC-0003
// test plan rows "Codex fixtures from the openai/codex source shapes" and "A
// fixture tree with every claim pattern"; research 7141-3 section 3;
// D7141-053). The claim rules below are an independent reading of RFC-0003
// "Claim rules" and RFC-0002 "Credential list", checked against the table
// the generator writes.
//
// Run: node --test fixtures/synthetic/generators/test/codex.test.ts

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';

import * as codex from '../codex.ts';
import { materializeCase } from '../lib/build.ts';
import { renderCase, type CaseSpec } from '../lib/case.ts';
import { FIXTURE_ROOT, MARKER, MARKER_KEY } from '../lib/values.ts';

type Rec = Record<string, unknown>;
type Obj = Record<string, unknown>;

/** The 13 `RolloutItem` variants, serialized in snake case (7141-3 section 3; openai/codex history crate). */
const VARIANTS = [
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
];

const CODEX_CASES = ['compaction', 'fork', 'rollout', 'unknown-role', 'zst-preserved'];
const ROLLOUT_RE =
  /^input\/sessions\/(\d{4})\/(\d{2})\/(\d{2})\/rollout-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl(\.zst)?$/;
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function allCases(): CaseSpec[] {
  const list = codex.cases as CaseSpec[] | undefined;
  return list ?? [];
}

function getCase(harness: string, name: string): CaseSpec {
  const found = allCases().find((c) => c.harness === harness && c.name === name);
  assert.ok(found, `case ${harness}/${name} exists`);
  return found;
}

function textOf(content: Buffer | string): string {
  return Buffer.isBuffer(content) ? content.toString('utf8') : content;
}

/** Parses JSON Lines text: every line ends in LF and is one JSON object. */
function parseJsonl(text: string, where: string): Rec[] {
  assert.ok(text.endsWith('\n'), `${where} ends with a line feed`);
  assert.ok(!text.includes('\r'), `${where} has LF line endings only`);
  return text
    .slice(0, -1)
    .split('\n')
    .map((l, i) => {
      const v = JSON.parse(l) as unknown;
      assert.ok(v !== null && typeof v === 'object' && !Array.isArray(v), `${where}:${i + 1} is an object`);
      return v as Rec;
    });
}

/** The rollout files of a case: path and parsed lines. */
function rollouts(spec: CaseSpec): { path: string; text: string; lines: Rec[] }[] {
  return spec.files
    .filter((f) => f.path.endsWith('.jsonl'))
    .map((f) => ({ path: f.path, text: textOf(f.content), lines: parseJsonl(textOf(f.content), f.path) }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

function payloadOf(r: Rec): Obj {
  const p = r.payload;
  assert.ok(p !== null && typeof p === 'object' && !Array.isArray(p), 'payload is an object');
  return p as Obj;
}

function metaOf(file: { lines: Rec[] }): Obj {
  assert.equal(file.lines[0].type, 'session_meta');
  return payloadOf(file.lines[0]);
}

function threadIdInName(p: string): string {
  const m = ROLLOUT_RE.exec(p);
  assert.ok(m, `${p} is a rollout path`);
  return m[10];
}

function codexCases(): CaseSpec[] {
  return CODEX_CASES.map((n) => getCase('codex', n));
}

describe('codex rollout cases (RFC-0003 test plan, Codex row)', () => {
  it('REQ-ING-018: the codex cases are compaction, fork, rollout, unknown-role and zst-preserved', () => {
    const names = allCases()
      .filter((c) => c.harness === 'codex')
      .map((c) => c.name)
      .sort();
    assert.deepEqual(names, CODEX_CASES);
    for (const c of codexCases()) {
      assert.equal(c.generator, 'fixtures/synthetic/generators/codex.ts');
      assert.ok(c.requirements.includes('REQ-ING-018'), `${c.name} serves REQ-ING-018`);
      assert.ok(
        (c.notes ?? []).some((n) => n.includes(MARKER_KEY)),
        `${c.name} notes name the marker field`,
      );
    }
  });

  it('REQ-ING-018: every rollout path is sessions/YYYY/MM/DD/rollout-<time>-<thread id>.jsonl, dated by its name', () => {
    for (const c of codexCases()) {
      const paths = [...c.files.map((f) => f.path), ...(c.builtAtTest ?? []).map((b) => b.path)];
      assert.ok(paths.length > 0, `${c.name} has inputs`);
      for (const p of paths) {
        const m = ROLLOUT_RE.exec(p);
        assert.ok(m, `${c.name}: ${p} follows the rollout layout`);
        assert.deepEqual([m[1], m[2], m[3]], [m[4], m[5], m[6]], `${p}: date directory matches the name`);
      }
    }
  });

  it('REQ-ING-018: every line is a RolloutLine: timestamp (ms, Z), optional ordinal, a known type and an object payload, in that order', () => {
    for (const c of codexCases()) {
      for (const f of rollouts(c)) {
        f.lines.forEach((r, i) => {
          const where = `${c.name} ${f.path}:${i + 1}`;
          const keys = Object.keys(r);
          const head = keys[1] === 'ordinal' ? ['timestamp', 'ordinal', 'type', 'payload'] : ['timestamp', 'type', 'payload'];
          assert.deepEqual(keys.slice(0, head.length), head, `${where} key order`);
          assert.match(String(r.timestamp), TS_RE, `${where} timestamp format`);
          assert.ok(VARIANTS.includes(String(r.type)), `${where} type ${String(r.type)} is a RolloutItem variant`);
          payloadOf(r);
        });
      }
    }
  });

  it('REQ-ING-018: the codex cases hold each of the 13 RolloutItem variants at least once', () => {
    const seen = new Set<string>();
    for (const c of codexCases()) for (const f of rollouts(c)) for (const r of f.lines) seen.add(String(r.type));
    assert.deepEqual([...seen].sort(), [...VARIANTS].sort());
  });

  it('REQ-ING-018: each rollout starts with session_meta naming its thread, session, cwd and CLI version', () => {
    for (const c of codexCases()) {
      for (const f of rollouts(c)) {
        const meta = metaOf(f);
        assert.equal(meta.id, threadIdInName(f.path), `${f.path}: payload.id is the thread id in the name`);
        assert.equal(typeof meta.session_id, 'string', `${f.path}: session_id`);
        assert.equal(typeof meta.cli_version, 'string', `${f.path}: cli_version`);
        assert.ok(String(meta.cwd).startsWith(`${FIXTURE_ROOT}/`), `${f.path}: cwd under the fixture root`);
        assert.equal(meta.timestamp, f.lines[0].timestamp, `${f.path}: session_meta timestamp is the line timestamp`);
        assert.equal(f.lines.filter((r) => r.type === 'session_meta').length, 1, `${f.path}: one session_meta`);
      }
    }
  });

  it('REQ-ING-018: response items hold user, assistant, developer and system messages, reasoning, and a function call with its output', () => {
    const items = rollouts(getCase('codex', 'rollout'))
      .flatMap((f) => f.lines)
      .filter((r) => r.type === 'response_item')
      .map(payloadOf);
    const roles = new Set(items.filter((p) => p.type === 'message').map((p) => String(p.role)));
    assert.deepEqual([...roles].sort(), ['assistant', 'developer', 'system', 'user']);
    assert.ok(
      items.some((p) => p.type === 'reasoning'),
      'a reasoning item',
    );
    const call = items.find((p) => p.type === 'function_call');
    assert.ok(call, 'a function call');
    assert.equal(typeof call.arguments, 'string', 'function call arguments are a JSON string');
    JSON.parse(String(call.arguments));
    const out = items.find((p) => p.type === 'function_call_output');
    assert.ok(out, 'a function call output');
    assert.equal(out.call_id, call.call_id, 'the output names its call');
  });

  it('REQ-ING-018: every line carries the synthetic marker (payload.cwd under the fixture root, or viewsesh_fixture)', () => {
    for (const c of codexCases()) {
      for (const f of rollouts(c)) {
        f.lines.forEach((r, i) => {
          const p = payloadOf(r);
          const byCwd = typeof p.cwd === 'string' && p.cwd.startsWith(`${FIXTURE_ROOT}/`);
          assert.ok(byCwd || r[MARKER_KEY] === MARKER, `${c.name} ${f.path}:${i + 1} carries the marker`);
        });
      }
    }
  });

  it('REQ-ING-018: timestamps never go back within a file, and ordinals, where present, count up by one', () => {
    for (const c of codexCases()) {
      for (const f of rollouts(c)) {
        for (let i = 1; i < f.lines.length; i++) {
          assert.ok(String(f.lines[i].timestamp) >= String(f.lines[i - 1].timestamp), `${f.path}:${i + 1} time order`);
        }
        const ords = f.lines.map((r) => r.ordinal);
        if (ords.every((o) => o === undefined)) continue;
        assert.ok(
          ords.every((o) => Number.isInteger(o)),
          `${f.path}: every line or none has an ordinal`,
        );
        for (let i = 1; i < ords.length; i++) assert.equal(ords[i], (ords[i - 1] as number) + 1, `${f.path}:${i + 1} ordinal`);
      }
    }
  });

  it('REQ-ING-014: compaction holds a compacted item with replacement history, then a context_compacted event and a new turn context', () => {
    const [f] = rollouts(getCase('codex', 'compaction'));
    const at = f.lines.findIndex((r) => r.type === 'compacted');
    assert.ok(at > 0, 'a compacted line');
    const p = payloadOf(f.lines[at]);
    assert.equal(typeof p.message, 'string');
    assert.ok(Array.isArray(p.replacement_history) && p.replacement_history.length > 0, 'replacement history');
    const after = f.lines.slice(at + 1);
    assert.ok(
      after.some((r) => r.type === 'event_msg' && payloadOf(r).type === 'context_compacted'),
      'context_compacted event',
    );
    assert.ok(
      after.some((r) => r.type === 'turn_context'),
      'turn context after the compaction',
    );
  });

  it('REQ-ING-014: a paginated fork names its parent, the inherited ordinals and the exact byte offset of the inherited prefix', () => {
    const files = rollouts(getCase('codex', 'fork'));
    const byId = new Map(files.map((f) => [String(metaOf(f).id), f]));
    const forks = files.filter((f) => metaOf(f).history_base !== undefined);
    assert.equal(forks.length, 1, 'one paginated fork');
    const fork = forks[0];
    const meta = metaOf(fork);
    const parent = byId.get(String(meta.forked_from_id));
    assert.ok(parent, 'forked_from_id names a thread of the case');
    const base = meta.history_base as Obj;
    assert.equal(base.thread_id, meta.forked_from_id);
    const n = Number(base.end_ordinal_exclusive);
    assert.equal(meta.forked_from_ordinal_exclusive, n);
    assert.equal(fork.lines[0].ordinal, n, 'the fork continues the parent ordinals');
    assert.equal(parent.lines[n - 1].ordinal, n - 1);
    const prefix = Buffer.from(
      parent.lines
        .slice(0, n)
        .map((r) => `${JSON.stringify(r)}\n`)
        .join(''),
      'utf8',
    );
    assert.ok(Buffer.from(parent.text, 'utf8').subarray(0, prefix.length).equals(prefix), 'prefix lines are the parent bytes');
    assert.equal(base.end_byte_offset, prefix.length, 'end_byte_offset follows the last inherited line');
  });

  it('REQ-ING-014: a spawned child thread names its parent in parent_thread_id and source, and shares its session_id', () => {
    const files = rollouts(getCase('codex', 'fork'));
    const ids = new Set(files.map((f) => String(metaOf(f).id)));
    const children = files.filter((f) => metaOf(f).parent_thread_id !== undefined);
    assert.equal(children.length, 1, 'one spawned child');
    const meta = metaOf(children[0]);
    assert.ok(ids.has(String(meta.parent_thread_id)), 'parent_thread_id names a thread of the case');
    assert.equal(meta.session_id, meta.parent_thread_id, 'the child shares the root session_id');
    const spawn = ((meta.source as Obj).subagent as Obj).thread_spawn as Obj;
    assert.equal(spawn.parent_thread_id, meta.parent_thread_id);
  });

  it('REQ-ING-014: an orphan fork names a parent thread that no file of the case holds', () => {
    const files = rollouts(getCase('codex', 'fork'));
    const ids = new Set(files.map((f) => String(metaOf(f).id)));
    const orphans = files.filter((f) => metaOf(f).forked_from_id !== undefined && !ids.has(String(metaOf(f).forked_from_id)));
    assert.equal(orphans.length, 1, 'one fork with a dangling forked_from_id');
  });

  it('REQ-ING-020: the .jsonl.zst is built at test time, never committed, and decompresses to a valid rollout', () => {
    const c = getCase('codex', 'zst-preserved');
    assert.ok(c.requirements.includes('REQ-ING-020'));
    assert.equal(c.files.filter((f) => /\.zst$/i.test(f.path)).length, 0, 'no committed .zst');
    const built = c.builtAtTest ?? [];
    assert.equal(built.length, 1);
    assert.match(built[0].path, /\.jsonl\.zst$/);
    const bytes = built[0].build();
    assert.equal(bytes.subarray(0, 4).toString('hex'), '28b52ffd', 'zstd frame magic');
    const plain = zlib.zstdDecompressSync(bytes).toString('utf8');
    const lines = parseJsonl(plain, built[0].path);
    assert.equal(lines[0].type, 'session_meta');
    assert.equal(payloadOf(lines[0]).id, threadIdInName(built[0].path));
    for (const r of lines) assert.ok(VARIANTS.includes(String(r.type)));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-codex-test-'));
    try {
      const made = materializeCase(path.join(dir, 'case'), path.join(dir, 'out'), built);
      assert.deepEqual(made, [built[0].path.slice('input/'.length)]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('REQ-ING-007: unknown-role holds message response items with source roles outside the six', () => {
    const six = new Set(['user', 'assistant', 'tool', 'system', 'harness', 'none']);
    const c = getCase('codex', 'unknown-role');
    assert.ok(c.requirements.includes('REQ-ING-007'));
    const msgs = rollouts(c)
      .flatMap((f) => f.lines)
      .filter((r) => r.type === 'response_item')
      .map(payloadOf)
      .filter((p) => p.type === 'message');
    const roles = new Set(msgs.map((p) => String(p.role)));
    assert.ok(roles.has('user') && roles.has('assistant'), 'includes standard roles');
    assert.ok(
      [...roles].some((r) => !six.has(r)),
      'includes at least one source role outside the six',
    );
  });

  it('REQ-ING-033, REQ-ING-036, REQ-DED-009: codex cases cite their split requirement IDs', () => {
    assert.ok(getCase('codex', 'fork').requirements.includes('REQ-ING-033'));
    const zst = getCase('codex', 'zst-preserved');
    assert.ok(zst.requirements.includes('REQ-ING-036'));
    assert.ok(zst.requirements.includes('REQ-DED-009'));
    assert.match(zst.expected, /preserved:<file hash>/);
    assert.match(zst.expected, /byte-range/);
  });

  it('REQ-BLD-006: building the cases twice gives the same bytes', () => {
    const build = codex.buildCases as (() => CaseSpec[]) | undefined;
    assert.equal(typeof build, 'function', 'buildCases is exported');
    const once = (build as () => CaseSpec[])();
    const twice = (build as () => CaseSpec[])();
    assert.equal(once.length, twice.length);
    once.forEach((c, i) => {
      assert.deepEqual(renderCase(c), renderCase(twice[i]));
      (c.builtAtTest ?? []).forEach((b, j) => {
        assert.ok(b.build().equals((twice[i].builtAtTest ?? [])[j].build()), b.path);
      });
    });
  });
});

// ------------------------------------------------------------ claim rules

/** RFC-0002 "Credential list" plus RFC-0003 REQ-SEC-101 (`unified-install-secret`). */
const CREDENTIAL_NAMES = [
  'state.vscdb',
  'auth.json',
  'credentials.json',
  'secrets.json',
  '.env',
  'id_rsa',
  'id_dsa',
  'id_ecdsa',
  'id_ed25519',
  'oauth_creds.json',
  'mcp-oauth-tokens.json',
  'a2a-oauth-tokens.json',
  'unified-install-secret',
];
/** The list's name patterns (`*` any run of characters); each also matches with a leading dot (REQ-SEC-101). */
const CREDENTIAL_GLOBS = ['state.vscdb.*', 'state.vscdb-*', '.env.*'];
const CREDENTIAL_PATH = '.gemini/config/config.json';

/** A name pattern as a regular expression; `dot` admits the leading-dot form. */
function nameGlobRe(glob: string, dot = true): RegExp {
  const body = glob.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${dot ? '\\.?' : ''}${body}$`);
}

/** Sidecar and preserved-file rows of RFC-0003 "Claim rules": they win over the router row. */
const SIDECAR_OR_PRESERVED: [string, string, string][] = [
  ['**/conversations/*.pb', 'antigravity', 'preserved file'],
  ['**/implicit/*.pb', 'antigravity', 'preserved file'],
  ['**/rollout-*.jsonl.zst', 'codex', 'preserved file'],
  ['**/subagents/**/*.meta.json', 'claude-code', 'sidecar'],
  ['**/subagents/workflows/*/journal.jsonl', 'claude-code', 'sidecar'],
  ['**/tool-results/*.txt', 'claude-code', 'sidecar'],
  ['**/brain/*/.system_generated/messages/*.json', 'antigravity', 'sidecar'],
  ['**/brain/*/.system_generated/steps/*/output.txt', 'antigravity', 'sidecar'],
  ['**/brain/*/.system_generated/tasks/*.log', 'antigravity', 'sidecar'],
  ['**/brain/*/*.md', 'antigravity', 'sidecar'],
  ['**/brain/*/*.md.resolved*', 'antigravity', 'sidecar'],
  ['**/brain/*/*.md.metadata.json', 'antigravity', 'sidecar'],
  ['**/annotations/*.pbtxt', 'antigravity', 'sidecar'],
];
const SOURCE_SETS: [string, string][] = [
  ['**/store.db', 'cursor-cli'],
  ['**/session.sqlite', 'cursor-cli'],
  ['**/conversations/*.db', 'antigravity'],
  ['**/conversations_precompact/*.db', 'antigravity'],
];
const SET_MEMBERS = ['', '-wal', '-shm', '-journal'];
const BESIDE: [string, string, string][] = [
  ['meta.json', 'store.db', 'meta.json beside a store.db'],
  ['prompt_history.json', 'store.db', 'prompt_history.json beside a store.db'],
  ['meta.json', 'session.sqlite', 'meta.json beside a session.sqlite'],
  ['usage.json', 'session.sqlite', 'usage.json beside a session.sqlite'],
];
const ROUTER = ['**/*.jsonl', '**/brain/*/.system_generated/logs/overview.txt'];

function globRe(glob: string): RegExp {
  let re = '';
  for (let i = 0; i < glob.length; ) {
    if (glob.startsWith('**/', i)) {
      re += '(?:.*/)?';
      i += 3;
    } else if (glob[i] === '*') {
      re += '[^/]*';
      i += 1;
    } else {
      re += glob[i].replace(/[.+?^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  return new RegExp(`^${re}$`);
}

interface Claim {
  outcome: string;
  rule: string;
}

/** The claim outcome of one path (relative to the chosen root), given every path of the tree. */
function claimOf(p: string, all: Set<string>): Claim {
  const name = p.slice(p.lastIndexOf('/') + 1).toLowerCase();
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  for (const n of CREDENTIAL_NAMES) {
    if (name === n || name === `.${n}`) return { outcome: 'excluded (credential list)', rule: n };
  }
  if (name.endsWith('.pem')) return { outcome: 'excluded (credential list)', rule: '*.pem' };
  for (const g of CREDENTIAL_GLOBS) {
    if (nameGlobRe(g).test(name)) return { outcome: 'excluded (credential list)', rule: g };
  }
  // A credential path matches as a suffix, segment by segment (RFC-0002 "Credential list").
  const lower = p.toLowerCase();
  if (lower === CREDENTIAL_PATH || lower.endsWith(`/${CREDENTIAL_PATH}`)) return { outcome: 'excluded (credential list)', rule: CREDENTIAL_PATH };
  for (const [g, adapter, as] of SIDECAR_OR_PRESERVED) {
    if (globRe(g).test(p)) return { outcome: `${as} (${adapter})`, rule: g };
  }
  for (const [g, adapter] of SOURCE_SETS) {
    for (const m of SET_MEMBERS) if (globRe(`${g}${m}`).test(p)) return { outcome: `source set (${adapter})`, rule: g };
  }
  for (const [n, beside, rule] of BESIDE) {
    if (name === n && all.has(`${dir}${beside}`)) return { outcome: 'sidecar (cursor-cli)', rule };
  }
  for (const g of ROUTER) if (globRe(g).test(p)) return { outcome: 'transcript candidate (JSON Lines router)', rule: g };
  return { outcome: 'not claimed', rule: 'none' };
}

interface Expectation {
  path: string;
  outcome: string;
  rule: string;
}

function claimCase(): { spec: CaseSpec; table: Expectation[]; paths: string[] } {
  const spec = getCase('router', 'claim-patterns');
  const table = (codex.CLAIM_EXPECTATIONS as Expectation[] | undefined) ?? [];
  const paths = [...spec.files.map((f) => f.path), ...(spec.builtAtTest ?? []).map((b) => b.path)].map((p) => p.slice('input/'.length)).sort();
  return { spec, table, paths };
}

describe('router/claim-patterns (RFC-0003 test plan, claim-rule row)', () => {
  it('REQ-ING-003: one expected claim outcome per path, for every path of the tree, also in the case expected text', () => {
    const { spec, table, paths } = claimCase();
    assert.ok(table.length > 0, 'CLAIM_EXPECTATIONS is exported');
    assert.deepEqual(table.map((e) => e.path).sort(), paths);
    assert.equal(spec.harness, 'router');
    assert.equal(spec.generator, 'fixtures/synthetic/generators/codex/claim-patterns.ts');
    for (const e of table) assert.ok(spec.expected.includes(`${e.path}: ${e.outcome}`), `expected text names ${e.path}`);
  });

  it('REQ-ING-003: each expected outcome is the one the RFC-0003 claim rules give', () => {
    const { table, paths } = claimCase();
    const all = new Set(paths);
    for (const e of table) assert.deepEqual({ path: e.path, ...claimOf(e.path, all) }, e);
  });

  it('REQ-ING-003: every claim pattern of RFC-0003 claims at least one entry', () => {
    const { paths } = claimCase();
    const all = new Set(paths);
    const used = new Set(paths.map((p) => claimOf(p, all).rule));
    const rules = [...SIDECAR_OR_PRESERVED.map(([g]) => g), ...SOURCE_SETS.map(([g]) => g), ...BESIDE.map(([, , r]) => r), ...ROUTER];
    for (const r of rules) assert.ok(used.has(r), `pattern ${r} claims an entry`);
    for (const [g] of SOURCE_SETS) {
      for (const m of SET_MEMBERS.slice(1)) {
        const member = paths.some((p) => globRe(`${g}${m}`).test(p));
        if (g.includes('conversations') && m === '-journal') continue;
        assert.ok(member, `a ${m} member of ${g}`);
      }
    }
  });

  it('REQ-ING-003: the near misses store.db.bak and x.pb.tmp are in the tree and not claimed', () => {
    const { paths } = claimCase();
    const all = new Set(paths);
    for (const suffix of ['/store.db.bak', '.pb.tmp']) {
      const hits = paths.filter((p) => p.endsWith(suffix));
      assert.ok(hits.length > 0, `a near miss ending ${suffix}`);
      for (const p of hits) assert.equal(claimOf(p, all).outcome, 'not claimed', p);
    }
  });

  it('REQ-SEC-101: every credential name and its leading-dot form are in the tree and excluded, also where a claim rule matches', () => {
    const { paths } = claimCase();
    const all = new Set(paths);
    const names = paths.map((p) => p.slice(p.lastIndexOf('/') + 1).toLowerCase());
    for (const n of CREDENTIAL_NAMES) {
      assert.ok(names.includes(n), `${n} is in the tree`);
      if (n !== '.env') assert.ok(names.includes(`.${n}`), `.${n} is in the tree`);
    }
    assert.ok(
      names.some((n) => n.endsWith('.pem') && !n.startsWith('.')),
      'a *.pem file',
    );
    assert.ok(
      names.some((n) => n.endsWith('.pem') && n.startsWith('.')),
      'a leading-dot *.pem file',
    );
    for (const g of CREDENTIAL_GLOBS) {
      assert.ok(
        names.some((n) => nameGlobRe(g, false).test(n)),
        `a ${g} file`,
      );
      if (!g.startsWith('.'))
        assert.ok(
          names.some((n) => nameGlobRe(`.${g}`, false).test(n)),
          `a leading-dot ${g} file`,
        );
    }
    const caseVariant = paths.some((p) => {
      const base = p.slice(p.lastIndexOf('/') + 1);
      return CREDENTIAL_NAMES.includes(base.toLowerCase()) && base !== base.toLowerCase();
    });
    assert.ok(caseVariant, 'a credential name in other letter case (names match case-insensitively)');
    assert.ok(all.has(CREDENTIAL_PATH), `${CREDENTIAL_PATH} is in the tree`);
    const suffixCopy = `backup/${CREDENTIAL_PATH}`;
    assert.ok(all.has(suffixCopy), `${suffixCopy} is in the tree`);
    assert.equal(claimOf(suffixCopy, all).outcome, 'excluded (credential list)', `${suffixCopy} matches ${CREDENTIAL_PATH} as a suffix`);
    const isClaimed = (q: string): boolean => {
      const o = claimOf(q, all).outcome;
      return o !== 'not claimed' && !o.startsWith('excluded');
    };
    const creds = paths.filter((p) => claimOf(p, all).outcome === 'excluded (credential list)');
    // Inside a claimed directory: another entry of the same directory is claimed.
    const insideClaimed = creds.filter((p) => {
      const dir = p.slice(0, p.lastIndexOf('/') + 1);
      return paths.some((q) => q !== p && q.startsWith(dir) && !q.slice(dir.length).includes('/') && isClaimed(q));
    });
    assert.ok(insideClaimed.length >= 5, 'credential names sit inside claimed directories');
    const shadowed = creds.filter((p) => [...SIDECAR_OR_PRESERVED.map(([g]) => g), ...ROUTER].some((g) => globRe(g).test(p)));
    assert.ok(shadowed.length > 0, 'a credential entry that a claim rule also matches');
  });

  it('REQ-ING-015: a sidecar journal.jsonl is claimed by claude-code as a sidecar, not by the router', () => {
    const { paths } = claimCase();
    const all = new Set(paths);
    const journals = paths.filter((p) => p.endsWith('/journal.jsonl') && p.includes('/subagents/workflows/'));
    assert.ok(journals.length > 0);
    for (const p of journals) assert.equal(claimOf(p, all).outcome, 'sidecar (claude-code)');
  });

  it('README rule 5 and G1: database, protobuf, compressed, backup, temporary and Markdown names are built at test time, never committed', () => {
    const { spec } = claimCase();
    const g1 = /\.(db|sqlite|sqlite3|vscdb)([-.][^/]+)?$|\.pb(\.[^/]+)?$|\.zst$|\.bak$|\.tmp$|\.md$/i;
    for (const f of spec.files) assert.ok(!g1.test(f.path), `${f.path} is committed`);
    const built = (spec.builtAtTest ?? []).map((b) => b.path);
    for (const p of built) assert.ok(g1.test(p), `${p} needs to be built at test time`);
    for (const f of spec.files.filter((x) => x.path.endsWith('.jsonl'))) {
      assert.ok(textOf(f.content).includes(`"${MARKER}"`), `${f.path} carries the marker`);
    }
  });

  it('REQ-ING-003, REQ-SEC-106, REQ-SEC-107, REQ-PRV-054: conversations/store.db follows table order and .env.x.jsonl stays excluded under credential-list precedence', () => {
    const { spec, paths } = claimCase();
    const all = new Set(paths);
    const storeInConv = paths.filter((p) => p.endsWith('/conversations/store.db'));
    assert.equal(storeInConv.length, 1, 'conversations/store.db is in the tree');
    assert.deepEqual(claimOf(storeInConv[0], all), { outcome: 'source set (cursor-cli)', rule: '**/store.db' });
    const envJsonl = paths.filter((p) => p.endsWith('/.env.x.jsonl'));
    assert.equal(envJsonl.length, 1, '.env.x.jsonl is in the tree');
    assert.deepEqual(claimOf(envJsonl[0], all), { outcome: 'excluded (credential list)', rule: '.env.*' });
    for (const r of ['REQ-SEC-106', 'REQ-SEC-107', 'REQ-PRV-054']) {
      assert.ok(spec.requirements.includes(r), `router/claim-patterns cites ${r}`);
    }
  });

  it('REQ-ING-003: materializing the case gives exactly the tree of the expectation table', () => {
    const { spec, paths } = claimCase();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-claims-test-'));
    try {
      const caseDir = path.join(dir, 'case');
      for (const f of spec.files) {
        const to = path.join(caseDir, ...f.path.split('/'));
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to, f.content);
      }
      const made = materializeCase(caseDir, path.join(dir, 'out'), spec.builtAtTest ?? []);
      assert.deepEqual(made, paths);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
