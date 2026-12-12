// Codex CLI rollout fixtures, built from the shapes of the openai/codex
// source (RFC-0003 test plan; research 7141-3 section 3; D7141-053), and the
// router's claim-pattern tree (codex/claim-patterns.ts). Each case is seeded
// with `new Rng('<harness>/<case>')`; every value is a reserved one
// (fixtures/synthetic/README.md rule 4).

import zlib from 'node:zlib';

import type { CaseSpec } from './lib/case.ts';
import { jsonl } from './lib/jsonl.ts';
import { Rng } from './lib/rng.ts';
import { MARKER_KEY, epochMs, fixtureUuid, isoAt, sentence } from './lib/values.ts';
import { CLAIM_EXPECTATIONS, claimPatternsCase } from './codex/claim-patterns.ts';
import {
  CLI_VERSION,
  DAY_MS,
  ROLLOUT_ITEM_TYPES,
  ROOT_AGENT,
  Rollout,
  WORKER_AGENT,
  dynamicTool,
  gitInfo,
  message,
  reasoning,
  rolloutPath,
  sessionMeta,
  text,
  tokenUsage,
  tokenUsageRecord,
  turnContext,
  unixSeconds,
} from './codex/rollout.ts';

export { CLAIM_EXPECTATIONS, ROLLOUT_ITEM_TYPES };

const GENERATOR = 'fixtures/synthetic/generators/codex.ts';
/** zstd level of the codex-rs rollout compressor (`COMPRESSION_LEVEL`). */
const ZSTD_LEVEL = 3;

const MARKER_NOTE =
  `Synthetic marker (G3): session_meta and turn_context lines carry it as payload.cwd under /synthetic/viewsesh-fixture/; ` +
  `every other line carries a top-level "${MARKER_KEY}" key, which Codex does not write and an adapter lists as uninterpreted.`;
const SOURCE_NOTE =
  'Shapes from openai/codex at 4355728bf549baeb399a9918fab58c5c27cb1f9e (codex-rs/history/src/lib.rs and rollout_payload.rs, ' +
  'codex-rs/protocol/src/protocol.rs and models.rs, codex-rs/rollout/src/recorder.rs and rollout_file_name.rs); field names as facts, no source text (D7141-053).';
const VALUES_NOTE =
  'Thread, session and turn IDs are name-based UUIDs (version 5) from the fixture namespace where Codex writes version 7; ' +
  'the date directory and file name use UTC where Codex uses local time.';

function closeTurn(r: Rollout, turnId: string, startedMs: number, lastMessage: string): void {
  r.event('task_complete', {
    turn_id: turnId,
    last_agent_message: lastMessage,
    started_at: unixSeconds(startedMs),
    completed_at: unixSeconds(r.now + 750),
    duration_ms: r.now + 750 - startedMs,
  });
}

/** Case rollout: one turn that writes 12 of the 13 RolloutItem variants (all but compacted). */
function rolloutCase(): CaseSpec {
  const seed = 'codex/rollout';
  const rng = new Rng(seed);
  const thread = fixtureUuid(seed, 'thread');
  const turn = fixtureUuid(seed, 'turn-1');
  const call = `call_${rng.hex(24)}`;
  const askCall = `call_${rng.hex(24)}`;
  const tool = dynamicTool(rng.fork('tool'));
  const start = 0;
  const r = new Rollout(start);
  r.add(
    'session_meta',
    sessionMeta({
      sessionId: thread,
      id: thread,
      ms: start,
      creator: { userId: 'fixture-user', accountId: fixtureUuid(seed, 'account') },
      threadSource: 'user',
      baseInstructions: { text: sentence(rng), provenance: { type: 'model', model: 'fixture-model' } },
      dynamicTools: [tool],
      git: gitInfo(rng),
    }),
  );
  r.add('dynamic_tools_updated', { thread_id: thread, tools: [tool] });
  r.add('turn_context', turnContext(turn));
  r.event('task_started', { turn_id: turn, started_at: unixSeconds(r.now) });
  const turnStart = r.now;
  r.item(message('developer', sentence(rng)));
  r.item(message('system', sentence(rng)));
  const prompt = sentence(rng);
  r.item(message('user', prompt));
  r.event('user_message', { message: prompt, local_images: [] });
  const thought = sentence(rng);
  r.item(reasoning(thought));
  r.event('agent_reasoning', { text: thought });
  r.item({ type: 'function_call', name: 'shell', arguments: JSON.stringify({ command: ['echo', text(rng, 2)], workdir: '.' }), call_id: call });
  r.add('security_risk_score', { scores: { fixture_classifier: 0.125 }, call_id: call, sampled_at: isoAt(r.now + 250) });
  r.item({ type: 'function_call_output', call_id: call, output: text(rng, 6) });
  r.add('inter_agent_communication', {
    author: ROOT_AGENT,
    recipient: WORKER_AGENT,
    other_recipients: [],
    content: sentence(rng),
    trigger_turn: false,
  });
  r.add('inter_agent_communication_metadata', { trigger_turn: true });
  const answer = sentence(rng);
  r.item(message('assistant', answer, 'final_answer'));
  r.event('agent_message', { message: answer, phase: 'final_answer', memory_citation: null });
  r.add('token_usage_record', tokenUsageRecord(rng.fork('usage'), thread, thread, turn));
  r.event('token_count', {
    info: { total_token_usage: tokenUsage(rng), last_token_usage: tokenUsage(rng), model_context_window: 200000 },
    rate_limits: null,
  });
  r.add('world_state', { full: true, state: { fixture_state: text(rng, 3) } });
  r.add('retained_context', {
    type: 'verified_answer',
    turn_id: turn,
    call_id: askCall,
    questions: [{ question: sentence(rng), answer: text(rng, 3) }],
    acceptance_order: 1,
  });
  r.add('realtime_item', {
    id: `rt_${rng.hex(16)}`,
    realtime_session_id: `rts_${rng.hex(16)}`,
    observed_at_ms: epochMs(r.now + 750),
    type: 'transcript_segment',
    role: 'user',
    text: sentence(rng),
  });
  closeTurn(r, turn, turnStart, answer);
  return {
    harness: 'codex',
    name: 'rollout',
    generator: GENERATOR,
    requirements: ['REQ-ING-018', 'REQ-ING-007', 'REQ-ING-012'],
    purpose:
      'One Codex CLI rollout with session meta, dynamic tools, turn context, developer, system, user and assistant messages, ' +
      'reasoning, a function call and its output, events, and every other RolloutItem variant but compacted.',
    expected:
      `Identity codex:${thread}; session native ID ${thread} (payload.session_id). One record per line (${r.lines.length}), ` +
      'kind = the line type in kebab case (session-meta, dynamic-tools-updated, turn-context, event-msg, response-item, ' +
      'security-risk-score, inter-agent-communication, inter-agent-communication-metadata, token-usage-record, world-state, ' +
      'retained-context, realtime-item); role = payload.role for message response items within the six (system, user, assistant) and none for developer (outside the six, value kept in record bytes), ' +
      'tool for the function_call_output, harness for the others; natural key payload.id on session-meta, else null; primary ' +
      `timestamp = timestamp; harness version ${CLI_VERSION} from session-meta payload.cli_version. Link: the ` +
      'function_call_output names its call by call_id (method id). The top-level viewsesh_fixture key is uninterpreted.',
    notes: [
      MARKER_NOTE,
      SOURCE_NOTE,
      VALUES_NOTE,
      'Legacy history mode: no line has an ordinal (fork case covers paginated ordinals).',
      'Payloads hold the required fields and a few optional ones; payload shapes not settled from the source: world_state.state keys ' +
        '(an open map), turn_context effort spelling, user_message fields beyond message and local_images.',
      'Values that look like keys or IDs (call_, resp_, rt_ prefixes, the commit hash) are hex from the seed.',
    ],
    files: [{ path: `input/${rolloutPath(start, thread)}`, content: r.bytes() }],
  };
}

/** Case compaction: a turn, a compacted item with replacement history, then the turn continues. */
function compactionCase(): CaseSpec {
  const seed = 'codex/compaction';
  const rng = new Rng(seed);
  const thread = fixtureUuid(seed, 'thread');
  const turn = fixtureUuid(seed, 'turn-1');
  const start = 60 * 60 * 1000;
  const r = new Rollout(start);
  r.add('session_meta', sessionMeta({ sessionId: thread, id: thread, ms: start, source: 'exec' }));
  r.add('turn_context', turnContext(turn));
  r.event('task_started', { turn_id: turn, started_at: unixSeconds(r.now) });
  const turnStart = r.now;
  const asks = [sentence(rng), sentence(rng)];
  for (const ask of asks) {
    r.item(message('user', ask));
    r.event('user_message', { message: ask, local_images: [] });
    const reply = sentence(rng);
    r.item(message('assistant', reply));
    r.event('agent_message', { message: reply, phase: null, memory_citation: null });
  }
  const summary = sentence(rng, 10, 16);
  r.add(
    'compacted',
    {
      message: summary,
      replacement_history: [...asks.map((a) => message('user', a)), message('user', summary)],
      window_number: 1,
      compaction_response_id: null,
      latest_token_usage_record: tokenUsageRecord(rng.fork('usage'), thread, thread, turn),
    },
    1500,
  );
  r.event('context_compacted');
  r.add('turn_context', turnContext(turn));
  const last = sentence(rng);
  r.item(message('assistant', last, 'final_answer'));
  r.event('agent_message', { message: last, phase: 'final_answer', memory_citation: null });
  closeTurn(r, turn, turnStart, last);
  return {
    harness: 'codex',
    name: 'compaction',
    generator: GENERATOR,
    requirements: ['REQ-ING-018', 'REQ-ING-011', 'REQ-ING-014'],
    purpose: 'A rollout compacted mid-turn: the compacted item, its context_compacted event and the turn context written after it.',
    expected:
      `Identity codex:${thread}. One record per line (${r.lines.length}), none merged or dropped (REQ-ING-011): the compacted line ` +
      'is one record of kind compacted, role harness, holding its replacement history as data; messages before it stay their ' +
      'own records. Two turn-context records for the same turn_id.',
    notes: [MARKER_NOTE, SOURCE_NOTE, VALUES_NOTE, 'The compacted payload omits the optional window IDs, guardian history and retained context.'],
    files: [{ path: `input/${rolloutPath(start, thread)}`, content: r.bytes() }],
  };
}

/** Case fork: a paginated parent, its paginated fork, a spawned child thread and an orphan legacy fork. */
function forkCase(): CaseSpec {
  const seed = 'codex/fork';
  const rng = new Rng(seed);
  const parent = fixtureUuid(seed, 'parent');
  const fork = fixtureUuid(seed, 'fork');
  const child = fixtureUuid(seed, 'child');
  const orphan = fixtureUuid(seed, 'orphan');
  const absent = fixtureUuid(seed, 'absent-parent');
  const day = DAY_MS;

  const p = new Rollout(day, 0);
  const pTurn = fixtureUuid(seed, 'parent-turn-1');
  p.add('session_meta', sessionMeta({ sessionId: parent, id: parent, ms: day, historyMode: 'paginated' }));
  p.add('turn_context', turnContext(pTurn));
  p.item(message('user', sentence(rng)));
  p.item(message('assistant', sentence(rng)));
  p.event('agent_message', { message: sentence(rng), phase: null, memory_citation: null });
  const inherited = p.lines.length;
  const prefixBytes = jsonl(p.lines).length;
  p.item(message('user', sentence(rng)));
  p.add('inter_agent_communication', {
    author: ROOT_AGENT,
    recipient: WORKER_AGENT,
    other_recipients: [],
    content: sentence(rng),
    trigger_turn: true,
  });
  p.item(message('assistant', sentence(rng), 'final_answer'));

  const fStart = day + 10 * 60 * 1000;
  const f = new Rollout(fStart, inherited);
  const fTurn = fixtureUuid(seed, 'fork-turn-1');
  f.add(
    'session_meta',
    sessionMeta({
      sessionId: fork,
      id: fork,
      ms: fStart,
      forkedFromId: parent,
      forkedFromOrdinalExclusive: inherited,
      historyMode: 'paginated',
      historyBase: { threadId: parent, endOrdinalExclusive: inherited, endByteOffset: prefixBytes },
    }),
  );
  f.add('turn_context', turnContext(fTurn));
  f.item(message('user', sentence(rng)));
  f.item(message('assistant', sentence(rng), 'final_answer'));

  const cStart = day + 20 * 60 * 1000;
  const c = new Rollout(cStart);
  const cTurn = fixtureUuid(seed, 'child-turn-1');
  const agent = { nickname: 'fixture-nick', role: 'worker', path: WORKER_AGENT };
  c.add(
    'session_meta',
    sessionMeta({
      sessionId: parent,
      id: child,
      ms: cStart,
      parentThreadId: parent,
      source: {
        subagent: {
          thread_spawn: { parent_thread_id: parent, depth: 1, agent_path: agent.path, agent_nickname: agent.nickname, agent_role: agent.role },
        },
      },
      threadSource: 'subagent',
      agent,
    }),
  );
  c.add('turn_context', turnContext(cTurn));
  c.add('inter_agent_communication', { author: ROOT_AGENT, recipient: WORKER_AGENT, other_recipients: [], content: sentence(rng), trigger_turn: true });
  c.item(message('assistant', sentence(rng), 'final_answer'));

  const oStart = day + 30 * 60 * 1000;
  const o = new Rollout(oStart);
  const oTurn = fixtureUuid(seed, 'orphan-turn-1');
  o.add('session_meta', sessionMeta({ sessionId: orphan, id: orphan, ms: oStart, forkedFromId: absent }));
  o.item(message('user', sentence(rng)));
  o.item(message('assistant', sentence(rng)));
  o.add('turn_context', turnContext(oTurn));
  o.item(message('user', sentence(rng)));
  o.item(message('assistant', sentence(rng), 'final_answer'));

  return {
    harness: 'codex',
    name: 'fork',
    generator: GENERATOR,
    requirements: ['REQ-ING-014', 'REQ-ING-012', 'REQ-ING-018', 'REQ-ING-033'],
    purpose:
      'Thread lineage: a paginated fork with forked_from_id and history_base, a spawned child thread with parent_thread_id, ' +
      'and a fork whose parent is not in the input.',
    expected:
      `Identities codex:${parent} (parent), codex:${fork} (fork), codex:${child} (child), codex:${orphan} (orphan fork). ` +
      `Session native IDs: ${parent} for the parent and the child (child payload.session_id), the fork and orphan their own IDs. ` +
      `Links (method id, derived): fork -> parent from forked_from_id; child -> parent from parent_thread_id; orphan -> ${absent} ` +
      'from forked_from_id, unresolved and reported as derived without failing the ingest. The fork ordinals continue at ' +
      `${inherited}, after the ${inherited} inherited parent lines (end_byte_offset ${prefixBytes}).`,
    notes: [
      MARKER_NOTE,
      SOURCE_NOTE,
      VALUES_NOTE,
      'Unsettled in the source: whether a fork keeps the parent session_id; the fork and the orphan carry their own (a new root), the spawned child the parent one.',
      'The orphan fork is a legacy fork: its first items copy history it inherited, as a legacy fork replays its parent items.',
    ],
    files: [
      { path: `input/${rolloutPath(day, parent)}`, content: p.bytes() },
      { path: `input/${rolloutPath(fStart, fork)}`, content: f.bytes() },
      { path: `input/${rolloutPath(cStart, child)}`, content: c.bytes() },
      { path: `input/${rolloutPath(oStart, orphan)}`, content: o.bytes() },
    ],
  };
}

/** The uncompressed rollout behind the zst-preserved case. */
export function zstSourceRollout(): { path: string; bytes: Buffer } {
  const seed = 'codex/zst-preserved';
  const rng = new Rng(seed);
  const thread = fixtureUuid(seed, 'thread');
  const turn = fixtureUuid(seed, 'turn-1');
  const start = 2 * DAY_MS;
  const r = new Rollout(start);
  r.add('session_meta', sessionMeta({ sessionId: thread, id: thread, ms: start }));
  r.add('turn_context', turnContext(turn));
  r.event('task_started', { turn_id: turn, started_at: unixSeconds(r.now) });
  const turnStart = r.now;
  r.item(message('user', sentence(rng)));
  const answer = sentence(rng);
  r.item(message('assistant', answer, 'final_answer'));
  closeTurn(r, turn, turnStart, answer);
  return { path: rolloutPath(start, thread), bytes: r.bytes() };
}

function zstPreservedCase(): CaseSpec {
  const src = zstSourceRollout();
  return {
    harness: 'codex',
    name: 'zst-preserved',
    generator: GENERATOR,
    requirements: ['REQ-ING-020', 'REQ-ING-036', 'REQ-ING-018', 'REQ-DED-009'],
    purpose: 'A cold rollout compressed in place to .jsonl.zst: claimed by codex as a preserved file and never decompressed.',
    expected:
      'Stored byte for byte as a preserved file with identity preserved:<file hash>, one byte-range record covering the whole file and a preserved observation (REQ-DED-009, REQ-ING-020); ' +
      'never decompressed (REQ-ING-036), and its SHA-256 is that of the compressed bytes.',
    notes: [
      MARKER_NOTE,
      SOURCE_NOTE,
      VALUES_NOTE,
      'The .jsonl.zst cannot be committed (G1, G6; README rule 5): it is built at test time with zlib.zstdCompressSync at level 3, ' +
        'the codex-rs compression level. Compressed bytes may differ between zstd versions; tests compare the decompressed bytes.',
    ],
    files: [],
    builtAtTest: [
      {
        path: `input/${src.path}.zst`,
        description: 'zstd frame (level 3) of the rollout zstSourceRollout() generates',
        build: () => zlib.zstdCompressSync(zstSourceRollout().bytes, { params: { [zlib.constants.ZSTD_c_compressionLevel]: ZSTD_LEVEL } }),
      },
    ],
  };
}

function unknownRoleCase(): CaseSpec {
  const seed = 'codex/unknown-role';
  const rng = new Rng(seed);
  const thread = fixtureUuid(seed, 'thread');
  const turn = fixtureUuid(seed, 'turn-1');
  const start = 3 * DAY_MS;
  const r = new Rollout(start);
  r.add('session_meta', sessionMeta({ sessionId: thread, id: thread, ms: start }));
  r.add('turn_context', turnContext(turn));
  r.item(message('developer', sentence(rng)));
  r.item(message('user', sentence(rng)));
  r.item(message('observer', sentence(rng)));
  r.item(message('assistant', sentence(rng), 'final_answer'));
  return {
    harness: 'codex',
    name: 'unknown-role',
    generator: GENERATOR,
    requirements: ['REQ-ING-007', 'REQ-ING-012', 'REQ-ING-018'],
    purpose:
      'A Codex rollout containing message response items whose payload.role values ("developer", "observer") are outside the six canonical roles (RFC-0003 test plan, REQ-ING-007).',
    expected:
      `Identity codex:${thread}. One record per line (${r.lines.length}): the developer and observer message response items each get role none while keeping their payload.role values in their record bytes; ` +
      'the user and assistant messages keep roles user and assistant.',
    notes: [
      MARKER_NOTE,
      SOURCE_NOTE,
      VALUES_NOTE,
      'Source role "observer" is a synthetic value outside the six; "developer" is a Codex source role outside the six.',
    ],
    files: [{ path: `input/${rolloutPath(start, thread)}`, content: r.bytes() }],
  };
}

/** Every case this module owns: the five codex cases and router/claim-patterns. */
export function buildCases(): CaseSpec[] {
  return [rolloutCase(), compactionCase(), forkCase(), unknownRoleCase(), zstPreservedCase(), claimPatternsCase()];
}

export const cases: CaseSpec[] = buildCases();
