// JSON Lines router fixtures (RFC-0003 REQ-ING-004 and "Content signatures";
// REQ-SEC-055). Each case holds files whose lines satisfy one content
// signature, none, or one only after the 64-line window or the parse limit.
//
// Other harnesses' lines carry only the keys their signatures name plus
// fields their research notes list (Codex: 7141-3 section 3; Antigravity:
// 7141-17 section 6.3; agent CLI plain transcripts: 7141-2 section 2 and
// 7141-20 section 6.3); their own fixture missions own the full shapes.

import type { CaseSpec } from '../lib/case.ts';
import { jsonl } from '../lib/jsonl.ts';
import { Rng } from '../lib/rng.ts';
import { fixturePath, fixtureUuid, isoAt, LOREM, MARKER, MARKER_KEY, sentence, words } from '../lib/values.ts';
import { CcSession, GENERATOR_DIR, PARSE_LIMIT, textBlock, type Rec } from './common.ts';

const GENERATOR = `${GENERATOR_DIR}/router.ts`;
const CWD = fixturePath('projects', 'demo');
/** The router reads at most this many lines (REQ-ING-004). */
const WINDOW = 64;

/** A Claude Code prompt record: its `type` is in the claude-code catalog, its own cwd is the marker. */
function ccLine(seed: string, startMs = 0): Rec {
  const s = new CcSession({ seed, startMs });
  return s.user({ parentUuid: null, content: sentence(s.rng), promptId: s.id('prompt-1'), timestamp: s.now() });
}

function ccReply(seed: string, parentUuid: string): Rec {
  const s = new CcSession({ seed: `${seed}/reply`, sessionId: fixtureUuid(seed, 'session'), startMs: 1000 });
  return s.assistant({
    parentUuid,
    block: textBlock(sentence(s.rng, 6, 14)),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: s.usage({ input: s.rng.range(3, 900), output: s.rng.range(5, 600) }),
    stopReason: 'end_turn',
    timestamp: s.now(),
  });
}

/** A Codex rollout `session_meta` line (7141-3 section 3): marker in `payload.cwd`. */
function codexSessionMeta(rng: Rng, extra: Rec = {}): Rec {
  const t = isoAt(0);
  return {
    timestamp: t,
    type: 'session_meta',
    payload: { id: fixtureUuid(rng.seed, 'thread'), timestamp: t, cwd: CWD, cli_version: '0.0.0', ...extra },
  };
}

/** A Codex rollout `turn_context` line: marker in `payload.cwd`. */
function codexTurnContext(rng: Rng): Rec {
  return {
    timestamp: isoAt(1000),
    type: 'turn_context',
    payload: { turn_id: fixtureUuid(rng.seed, 'turn-1'), cwd: CWD, approval_policy: 'never', model: 'fixture-model', effort: 'medium' },
  };
}

/** An Antigravity plain transcript line (7141-17 section 6.3), with the marker key. */
function agyLine(i: number, source: string, type: string, content: string): Rec {
  return {
    step_index: i,
    source,
    type,
    status: 'DONE',
    created_at: isoAt(i * 1000).replace('.000Z', 'Z'),
    content,
    [MARKER_KEY]: MARKER,
  };
}

/** An agent CLI plain transcript line: exactly `{role, message}`, the marker inside `message`. */
function roleLine(role: 'user' | 'assistant', content: Rec[]): Rec {
  return { role, message: { content, [MARKER_KEY]: MARKER } };
}

function shellCall(rng: Rng): Rec {
  return { type: 'tool_use', id: fixtureUuid(rng.seed, `tool-${rng.hex(8)}`), name: 'Shell', input: { command: 'ls', description: words(rng, 3) } };
}

/** A JSON object line that satisfies no content signature: no `type`, `timestamp`, `payload`, `step_index`, `role` or `message`. */
function unknownLine(rng: Rng, seq: number): Rec {
  return { seq, level: rng.pick(['debug', 'info', 'warn']), event: words(rng, 2), detail: sentence(rng, 3, 8), log: fixturePath('logs', 'events.log') };
}

const UNKNOWN_NOTE =
  'Unknown lines are JSON objects with seq, level, event, detail and log keys, shaped like a JSON log: no catalogued type, not exactly role and message, no Codex or Antigravity keys.';

// ------------------------------------------------------------------ cases

function onePerSignatureCase(): CaseSpec {
  const seed = 'router/one-per-signature';
  const codexRng = new Rng(`${seed}/codex`);
  const codex = jsonl([codexSessionMeta(codexRng), codexTurnContext(codexRng)]);
  const agyRng = new Rng(`${seed}/antigravity`);
  const agy = jsonl([agyLine(0, 'USER_EXPLICIT', 'USER_INPUT', sentence(agyRng)), agyLine(1, 'MODEL', 'PLANNER_RESPONSE', sentence(agyRng, 6, 14))]);
  const curRng = new Rng(`${seed}/cursor-cli`);
  const cursor = jsonl([roleLine('user', [textBlock(sentence(curRng))]), roleLine('assistant', [textBlock(sentence(curRng, 6, 14)), shellCall(curRng)])]);
  const ccSeed = `${seed}/claude-code`;
  const first = ccLine(ccSeed);
  const cc = jsonl([first, ccReply(ccSeed, first.uuid as string)]);
  return {
    harness: 'router',
    name: 'one-per-signature',
    generator: GENERATOR,
    requirements: ['REQ-ING-004'],
    purpose: 'One small file per content signature, each first line satisfying exactly its adapter\'s row of RFC-0003 "Content signatures".',
    expected:
      "Routing: codex.jsonl to codex (line 1 has timestamp, payload and type session_meta), antigravity.jsonl to antigravity (step_index, source, type, status, created_at), cursor-cli.jsonl to cursor-cli (exactly role and message), claude-code.jsonl to claude-code (type user). Records are the adapters' own (their fixture cases cover them).",
    notes: [
      'Marker: codex lines carry it in payload.cwd (a path under /synthetic/viewsesh-fixture/); antigravity lines in the viewsesh_fixture key; cursor-cli lines inside message (viewsesh_fixture), since the line must keep exactly two keys; the claude-code lines in their own cwd.',
      "Other harnesses' lines hold only the keys their signatures need plus fields their research notes list; cli_version 0.0.0, model fixture-model and approval_policy and effort values are placeholders, not observed values (no real Codex rollout has been seen, D7141-053).",
      'Antigravity created_at has seconds precision with Z, as 7141-17 section 6.3 reports.',
    ],
    files: [
      { path: 'input/codex.jsonl', content: codex },
      { path: 'input/antigravity.jsonl', content: agy },
      { path: 'input/cursor-cli.jsonl', content: cursor },
      { path: 'input/claude-code.jsonl', content: cc },
    ],
  };
}

function otherHarnessCase(): CaseSpec {
  const rng = new Rng('router/other-harness-role-message');
  const lines: Rec[] = [];
  for (let turn = 0; turn < 2; turn++) {
    lines.push(roleLine('user', [textBlock(sentence(rng))]));
    lines.push(roleLine('assistant', [textBlock(sentence(rng, 6, 14)), shellCall(rng)]));
    lines.push(roleLine('assistant', [textBlock(sentence(rng, 6, 14))]));
    lines.push({ type: 'turn_ended', status: 'success' });
  }
  return {
    harness: 'router',
    name: 'other-harness-role-message',
    generator: GENERATOR,
    requirements: ['REQ-ING-004', 'REQ-ING-031'],
    purpose:
      'A JSON Lines file of the agent CLI plain transcript shape found in a Claude Code folder (7141-1 E6): role and message lines and turn_ended lines, none of which satisfies the claude-code signature.',
    expected: `Routing: cursor-cli (line 1 has exactly role and message); never claude-code. Records (cursor-cli plain transcript): ${lines.length} records, kind message with role user or assistant for the role lines; the turn_ended lines are records the cursor-cli adapter keeps (kind and role per its catalog, unknown if not catalogued); identity cursor-cli:anon:<line hash of line 1>.`,
    notes: [
      'Marker: inside message (the viewsesh_fixture key), since a plain transcript line keeps exactly the keys role and message; the turn_ended lines are not record shapes and carry none.',
      'Tool name Shell and the tool_use part keys (id, name, input) follow 7141-20 section 6.3; turn_ended status success is the catalog value of 7141-1.',
    ],
    files: [{ path: 'input/other-harness-role-message.jsonl', content: jsonl(lines) }],
  };
}

function unknownThenCcCase(name: string, unknown: number): CaseSpec {
  const seed = `router/${name}`;
  const rng = new Rng(seed);
  const lines: Rec[] = [];
  for (let i = 0; i < unknown; i++) lines.push(unknownLine(rng, i + 1));
  lines.push(ccLine(`${seed}/claude-code`));
  const routed = unknown < WINDOW;
  return {
    harness: 'router',
    name,
    generator: GENERATOR,
    requirements: routed ? ['REQ-ING-004', 'REQ-ING-027'] : ['REQ-ING-004', 'REQ-ING-023', 'REQ-DED-008'],
    purpose: routed
      ? `${unknown} lines that satisfy no content signature, then a Claude Code line as line ${unknown + 1}: the last line of the 64-line window decides the file.`
      : `${unknown} lines that satisfy no content signature, then a Claude Code line as line ${unknown + 1}: past the 64-line window, so no line decides the file.`,
    expected: routed
      ? `Routing: claude-code (line ${unknown + 1}, inside the window). The claude-code adapter then makes one record per line: ${unknown} of kind unknown, role none, every path uninterpreted, and one user record.`
      : 'Routing: no adapter; the file is stored with a no-identity observation and no version (REQ-DED-008).',
    notes: [
      `Marker: the log value of every unknown line (a path under /synthetic/viewsesh-fixture/) and the cwd of the Claude Code line.`,
      UNKNOWN_NOTE,
      `Exactly ${unknown + 1} lines, each ending in LF.`,
    ],
    files: [{ path: `input/${name}.jsonl`, content: jsonl(lines) }],
  };
}

function overParseLimitCase(): CaseSpec {
  const seed = 'router/first-line-over-parse-limit';
  const build = (): Buffer => {
    const unit = `${LOREM.join(' ')} `;
    const big = unit.repeat(Math.ceil((PARSE_LIMIT + 4096) / unit.length));
    const first = codexSessionMeta(new Rng(`${seed}/codex`), { base_instructions: big });
    return jsonl([first, ccLine(`${seed}/claude-code`)]);
  };
  return {
    harness: 'router',
    name: 'first-line-over-parse-limit',
    generator: GENERATOR,
    requirements: ['REQ-ING-004', 'REQ-ING-022', 'REQ-SEC-055', 'REQ-SEC-077', 'REQ-PRV-060', 'REQ-PRV-074', 'REQ-PRV-092'],
    purpose:
      'Line 1 is a valid Codex session_meta line over the 4 MiB parse limit and line 2 a Claude Code line: a router that skips the over-limit line routes to claude-code, one that parses it would route to codex.',
    expected:
      'Routing: claude-code (line 1 counts toward the 64 lines and is not parsed). The claude-code adapter then makes two records: line 1 unparsed with a parse-limit observation (its raw bytes kept), line 2 a user record.',
    notes: [
      'Marker: payload.cwd of line 1 (a path under /synthetic/viewsesh-fixture/) and the cwd of the Claude Code line.',
      'Built at test time (over 4 MiB, guard G6): base_instructions is the lorem vocabulary repeated to just over the parse limit.',
    ],
    files: [],
    builtAtTest: [
      {
        path: 'input/first-line-over-parse-limit.jsonl',
        description: 'Line 1: a Codex session_meta line just over 4 MiB (payload.base_instructions of repeated lorem words); line 2: a Claude Code user line.',
        build,
      },
    ],
  };
}

export const cases: CaseSpec[] = [
  otherHarnessCase(),
  onePerSignatureCase(),
  unknownThenCcCase('unknown-then-claude-code', WINDOW),
  unknownThenCcCase('unknown-63-then-claude-code', WINDOW - 1),
  overParseLimitCase(),
];
