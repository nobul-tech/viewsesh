// Claude Code directory layout, copy and identity fixtures (research 7141-1
// sections 2, 3, 8, 9 and 9.1; RFC-0003 "Identity" and "Links"; RFC-0002
// REQ-DED-003). Directory cases play one project directory
// (`projects/<encoded-cwd>/`) of the live layout, or one flat project
// directory of the archive layout, under `input/cc-<case>/`.
//
// Key order follows common.ts; the `.meta.json`, `journal.jsonl`,
// `continued-in` and `derived-from` key orders were read from local files by
// key name only (D7141-029). Every value comes from the seed.

import type { CaseSpec } from '../lib/case.ts';
import { jsonl } from '../lib/jsonl.ts';
import { fixturePath, isoAt, sentence, words } from '../lib/values.ts';
import { CcSession, GENERATOR_DIR, textBlock, toolResultBlock, toolUseBlock, type Rec } from './common.ts';

const GENERATOR = `${GENERATOR_DIR}/layouts.ts`;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The marker note shared by every Claude Code case of this module. */
const CC_MARKER =
  'Marker: every tree record carries its own cwd under /synthetic/viewsesh-fixture/ (the G3 marker field); metadata records carry no cwd and are not record shapes.';

// ------------------------------------------------------------------ record helpers

interface Call {
  rec: Rec;
  id: string;
}

function usage(s: CcSession): Rec {
  return s.usage({ input: s.rng.range(3, 900), output: s.rng.range(5, 600), cacheCreate: s.rng.range(0, 4000), cacheRead: s.rng.range(0, 40000) });
}

function uuidOf(r: Rec): string {
  return r.uuid as string;
}

/** A typed prompt: a `user` record with string content. */
function prompt(s: CcSession, parentUuid: string | null, promptId: string, text?: string, step = SECOND): Rec {
  return s.user({ parentUuid, content: text ?? sentence(s.rng), promptId, timestamp: s.now(step) });
}

/** An `assistant` text reply that ends the turn. */
function reply(s: CcSession, parentUuid: string, o: { text?: string; uuid?: string } = {}): Rec {
  return s.assistant({
    parentUuid,
    block: textBlock(o.text ?? sentence(s.rng, 6, 16)),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usage(s),
    stopReason: 'end_turn',
    uuid: o.uuid,
    timestamp: s.now(),
  });
}

/** An `assistant` tool call; `step` is the time the tool then runs before the next record. */
function toolCall(s: CcSession, parentUuid: string, name: string, input: Rec, step = SECOND): Call {
  const id = s.toolUseId();
  const rec = s.assistant({
    parentUuid,
    block: toolUseBlock(id, name, input),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usage(s),
    stopReason: 'tool_use',
    timestamp: s.now(step),
  });
  return { rec, id };
}

/** The `user` tool result of a call, with its structured `toolUseResult`. */
function toolResult(s: CcSession, call: Call, promptId: string, content: unknown, toolUseResult: unknown): Rec {
  return s.user({
    parentUuid: uuidOf(call.rec),
    content: [toolResultBlock(call.id, content)],
    promptId,
    timestamp: s.now(),
    post: { toolUseResult, sourceToolAssistantUUID: uuidOf(call.rec) },
  });
}

function bashResult(s: CcSession): Rec {
  return { stdout: words(s.rng, 8), stderr: '', interrupted: false, isImage: false };
}

/** One prompt turn with a Bash call: prompt, call, result, reply (4 records). */
function bashTurn(s: CcSession, parentUuid: string | null, label: string): Rec[] {
  const pid = s.id(`prompt-${label}`);
  const p = prompt(s, parentUuid, pid);
  const call = toolCall(s, uuidOf(p), 'Bash', { command: 'ls', description: words(s.rng, 3) });
  const result = toolResult(s, call, pid, words(s.rng, 8), bashResult(s));
  return [p, call.rec, result, reply(s, uuidOf(result))];
}

/** A prompt turn without tools: prompt, reply (2 records). */
function talkTurn(s: CcSession, parentUuid: string | null, label: string): Rec[] {
  const p = prompt(s, parentUuid, s.id(`prompt-${label}`));
  return [p, reply(s, uuidOf(p))];
}

interface AgentSpawn {
  records: Rec[];
  call: Call;
  promptText: string;
  description: string;
}

/** An `Agent` tool call and its result naming `agentId`; the agent runs for `runMs` in between. */
function agentSpawn(s: CcSession, parentUuid: string, promptId: string, agentId: string, runMs: number): AgentSpawn {
  const description = words(s.rng, 3);
  const promptText = sentence(s.rng, 8, 14);
  const call = toolCall(s, parentUuid, 'Agent', { description, prompt: promptText, subagent_type: 'general-purpose' }, runMs);
  const answer = sentence(s.rng, 6, 12);
  const result = toolResult(s, call, promptId, [textBlock(answer)], {
    status: 'completed',
    prompt: promptText,
    agentId,
    agentType: 'general-purpose',
    content: [textBlock(answer)],
    totalDurationMs: runMs,
    totalTokens: s.rng.range(1000, 90000),
    totalToolUseCount: s.rng.range(1, 30),
  });
  return { records: [call.rec, result], call, promptText, description };
}

/** A subagent file's session: same `sessionId` as its main file, its own `agentId`. */
function agentSession(seed: string, sessionId: string, agentId: string, startMs: number): CcSession {
  return new CcSession({ seed, sessionId, agentId, startMs });
}

/** `projects/<encoded-cwd>`: the cwd with `/` replaced by `-` (7141-1 section 3). */
function encodedCwd(cwd: string): string {
  return cwd.replace(/\//g, '-');
}

/** The archive date of a copy: `YYYY-MM-DD` of a time after the fixed epoch. */
function archiveDate(ms: number): string {
  return isoAt(ms).slice(0, 10);
}

function sid8(sessionId: string): string {
  return sessionId.slice(0, 8);
}

/** A subagent `.meta.json`: compact JSON, no final newline, as the local files are written. */
function metaJson(m: Rec): string {
  return JSON.stringify(m);
}

// ------------------------------------------------------------------ cc-subagent

function subagentCase(): CaseSpec {
  const seed = 'claude-code/subagent';
  const main = new CcSession({ seed });
  const sid = main.sessionId;
  const agentA = main.agentHex();
  const agentB = main.agentHex();
  const agentC = main.agentHex();
  const base = `input/cc-subagent/${sid}`;

  // Main file: a prompt, an Agent call whose result names agent A, a Bash call whose output was persisted, a reply.
  const pid = main.id('prompt-1');
  const p = prompt(main, null, pid);
  const startA = main.clockMs + MINUTE;
  const spawnA = agentSpawn(main, uuidOf(p), pid, agentA, 10 * MINUTE);
  const bash = toolCall(main, uuidOf(spawnA.records[1]), 'Bash', { command: 'ls -R', description: words(main.rng, 3) });
  const sidecarName = `${bash.id}.txt`;
  const sidecarLines: string[] = [];
  for (let i = 0; i < 120; i++) sidecarLines.push(sentence(main.rng, 6, 14));
  const sidecar = `${sidecarLines.join('\n')}\n`;
  const persistedOutputPath = fixturePath('.claude', 'projects', encodedCwd(main.cwd), sid, 'tool-results', sidecarName);
  const persisted = toolResult(main, bash, pid, sidecarLines.slice(0, 3).join('\n'), {
    stdout: sidecarLines.slice(0, 3).join('\n'),
    stderr: '',
    interrupted: false,
    isImage: false,
    persistedOutputPath,
    persistedOutputSize: Buffer.byteLength(sidecar),
  });
  const mainRecs = [p, ...spawnA.records, bash.rec, persisted, reply(main, uuidOf(persisted))];

  // Agent A: its prompt, an Agent call that spawns the nested agent B, B's result, a reply.
  const a = agentSession(`${seed}/agent-a`, sid, agentA, startA);
  const aPid = a.id('prompt-1');
  const aPrompt = prompt(a, null, aPid, spawnA.promptText);
  const startB = a.clockMs + MINUTE;
  const spawnB = agentSpawn(a, uuidOf(aPrompt), aPid, agentB, 4 * MINUTE);
  const aRecs = [aPrompt, ...spawnB.records, reply(a, uuidOf(spawnB.records[1]))];

  // Agent B, nested (spawnDepth 2): a prompt and a reply.
  const b = agentSession(`${seed}/agent-b`, sid, agentB, startB);
  const bPrompt = prompt(b, null, b.id('prompt-1'), spawnB.promptText);
  const bRecs = [bPrompt, reply(b, uuidOf(bPrompt))];

  // Workflow agent C, one level deeper, with the workflow journal beside it.
  const wfRng = main.rng.fork('workflow');
  const wfDir = `${base}/subagents/workflows/wf_${wfRng.hex(8)}-${wfRng.hex(3)}`;
  const c = agentSession(`${seed}/agent-c`, sid, agentC, startA + 20 * MINUTE);
  const cPrompt = prompt(c, null, c.id('prompt-1'));
  const cRecs = [cPrompt, reply(c, uuidOf(cPrompt))];
  const key = words(wfRng, 2).replace(' ', '-');
  const label = words(wfRng, 3);
  const phase = words(wfRng, 1);
  const journal = jsonl([
    { type: 'launched' },
    { type: 'started', key, agentId: agentC, label, phase },
    { type: 'result', key, agentId: agentC, result: fixturePath('projects', 'demo', 'workflow-result.txt') },
  ]);

  const metaA = metaJson({
    agentType: 'general-purpose',
    isBuiltIn: true,
    launchedWithDefaults: true,
    description: spawnA.description,
    toolUseId: spawnA.call.id,
    spawnDepth: 1,
    requestShape: 'foreground',
    requestNonInteractive: false,
    finished: true,
  });
  const metaB = metaJson({
    agentType: 'general-purpose',
    isBuiltIn: true,
    description: spawnB.description,
    toolUseId: spawnB.call.id,
    parentAgentId: agentA,
    spawnDepth: 2,
    requestShape: 'foreground',
    requestNonInteractive: false,
    finished: true,
  });
  const metaC = metaJson({
    agentType: 'workflow-subagent',
    isBuiltIn: true,
    description: words(wfRng, 3),
    workflowPhase: phase,
    spawnDepth: 1,
    requestShape: 'background',
    requestNonInteractive: true,
    inWorkflowRun: true,
  });

  return {
    harness: 'claude-code',
    name: 'subagent',
    generator: GENERATOR,
    requirements: ['REQ-ING-013', 'REQ-ING-014', 'REQ-ING-015', 'REQ-ING-034', 'REQ-ING-007'],
    purpose:
      'A live project directory with a main transcript, a subagent, a nested subagent, a workflow subagent with its journal, their .meta.json sidecars and a persisted tool output, so discovery, identity and every subagent link can be tested.',
    expected:
      `Four transcripts: claude-code:${sid}:main (the main file), claude-code:${sid}:${agentA} (agent A), claude-code:${sid}:${agentB} (agent B, nested in A) and claude-code:${sid}:${agentC} (workflow agent C), each record kind its type and role by RFC-0003 Records (Agent and Bash results are role tool). ` +
      `Links (derived values): each agent file to the main transcript by the same sessionId (method id); agent A to the main Agent call ${spawnA.call.id} by its .meta.json toolUseId (sidecar-id) and by toolUseResult.agentId (id); ` +
      `agent B to agent A by parentAgentId and to A's Agent call ${spawnB.call.id} (sidecar-id), spawnDepth 2. ` +
      `Sidecars stored without identity (no-identity, REQ-DED-008, REQ-ING-015): the three .meta.json files, workflows/.../journal.jsonl and tool-results/${sidecarName}; the Bash result's persistedOutputPath names the tool-results file by its path suffix, a value derived only with the sidecar's file hash.`,
    notes: [
      CC_MARKER,
      'The journal.jsonl is a sidecar, not a transcript: its marker is the result value of its last line, a path under /synthetic/viewsesh-fixture/ (real result lines hold other values; the key order of launched, started and result lines follows local files, and the launched line holds only its type, as observed).',
      'The .meta.json files carry no marker: they are not record shapes and name no path. They are compact JSON with no final newline, as every local .meta.json is (brief assumption A1, a final newline, falsified by reading 591 local files by key and format only).',
      'Left out: worktreePath, worktreeBranch, model, effort and revivedAt in .meta.json (rare per 7141-1 section 3), the Workflow tool call that launched the workflow agent (its shape is not in the research catalog), and slug, sessionKind and record-level telemetry.',
      `The main file is named by its sessionId; persistedOutputPath is a path under the fixture root that ends with /${sid}/tool-results/${sidecarName}.`,
    ],
    files: [
      { path: `${base}.jsonl`, content: jsonl(mainRecs) },
      { path: `${base}/subagents/agent-${agentA}.jsonl`, content: jsonl(aRecs) },
      { path: `${base}/subagents/agent-${agentA}.meta.json`, content: metaA },
      { path: `${base}/subagents/agent-${agentB}.jsonl`, content: jsonl(bRecs) },
      { path: `${base}/subagents/agent-${agentB}.meta.json`, content: metaB },
      { path: `${wfDir}/agent-${agentC}.jsonl`, content: jsonl(cRecs) },
      { path: `${wfDir}/agent-${agentC}.meta.json`, content: metaC },
      { path: `${wfDir}/journal.jsonl`, content: journal },
      { path: `${base}/tool-results/${sidecarName}`, content: sidecar },
    ],
  };
}

// ------------------------------------------------------------------ cc-legacy-subagent-names

interface SessionWithAgent {
  sessionId: string;
  agentId: string;
  main: Buffer;
  agent: Buffer;
}

/** A main session that spawns one agent, and that agent's file. */
function sessionWithAgent(seed: string, startMs: number): SessionWithAgent {
  const main = new CcSession({ seed, startMs });
  const agentId = main.agentHex();
  const pid = main.id('prompt-1');
  const p = prompt(main, null, pid);
  const agentStart = main.clockMs + MINUTE;
  const spawn = agentSpawn(main, uuidOf(p), pid, agentId, 5 * MINUTE);
  const mainRecs = [p, ...spawn.records, reply(main, uuidOf(spawn.records[1]))];
  const a = agentSession(`${seed}/agent`, main.sessionId, agentId, agentStart);
  const ap = prompt(a, null, a.id('prompt-1'), spawn.promptText);
  const call = toolCall(a, uuidOf(ap), 'Bash', { command: 'ls', description: words(a.rng, 3) });
  const result = toolResult(a, call, a.id('prompt-1'), words(a.rng, 8), bashResult(a));
  const agentRecs = [ap, call.rec, result, reply(a, uuidOf(result))];
  return { sessionId: main.sessionId, agentId, main: jsonl(mainRecs), agent: jsonl(agentRecs) };
}

function legacyNamesCase(): CaseSpec {
  const seed = 'claude-code/legacy-subagent-names';
  const first = sessionWithAgent(`${seed}/first`, 0);
  const second = sessionWithAgent(`${seed}/second`, 3 * DAY);
  const d1 = archiveDate(DAY);
  const d2 = archiveDate(4 * DAY);
  const dir = 'input/cc-legacy-subagent-names';
  const n1 = `${d1}_${sid8(first.sessionId)}`;
  const n2 = `${d2}_${sid8(second.sessionId)}`;
  return {
    harness: 'claude-code',
    name: 'legacy-subagent-names',
    generator: GENERATOR,
    requirements: ['REQ-ING-012', 'REQ-ING-013', 'REQ-DED-007'],
    purpose:
      'An archive-style flat directory where one agent is saved under its legacy positional name and its agent-id name, and a different agent of another session and date has the same positional name, so identity must come from content, never from names.',
    expected:
      `Four transcript identities from content: claude-code:${first.sessionId}:main, claude-code:${first.sessionId}:${first.agentId} (one byte object found under two names, ${n1}_subagent-1.jsonl and ${n1}_agent-${first.agentId}.jsonl: one version, two occurrences), ` +
      `claude-code:${second.sessionId}:main and claude-code:${second.sessionId}:${second.agentId} (${n2}_subagent-1.jsonl). The two _subagent-1 files share no uuid and are two transcripts, never versions of one. ` +
      'Each agent links to its main transcript by sessionId and to its Agent call by toolUseResult.agentId (method id).',
    notes: [
      CC_MARKER,
      'Names follow the archive layout of 7141-1 section 2: <YYYY-MM-DD>_<sid8>.jsonl, <date>_<sid8>_subagent-<n>.jsonl and <date>_<sid8>_agent-<agentId>.jsonl, with dates from the fixed epoch and sid8 the first 8 hex digits of the sessionId.',
      'Left out: .meta.json sidecars (the archive does not keep them, 7141-1 section 3).',
    ],
    files: [
      { path: `${dir}/${n1}.jsonl`, content: first.main },
      { path: `${dir}/${n1}_subagent-1.jsonl`, content: first.agent },
      { path: `${dir}/${n1}_agent-${first.agentId}.jsonl`, content: first.agent },
      { path: `${dir}/${n2}.jsonl`, content: second.main },
      { path: `${dir}/${n2}_subagent-1.jsonl`, content: second.agent },
    ],
  };
}

// ------------------------------------------------------------------ cc-grown-copies

function grownCopiesCase(): CaseSpec {
  const seed = 'claude-code/grown-copies';
  const s = new CcSession({ seed });
  const recs: Rec[] = [];
  const cuts: number[] = [];
  for (let day = 0; day < 3; day++) {
    // Each day's turn starts at 09:00 of that day.
    while (s.clockMs < day * DAY + 9 * HOUR) s.now(HOUR);
    const parent = recs.length === 0 ? null : uuidOf(recs[recs.length - 1]);
    recs.push(...bashTurn(s, parent, `day-${day + 1}`));
    cuts.push(recs.length);
  }
  const dir = 'input/cc-grown-copies';
  const files = cuts.map((n, day) => ({ path: `${dir}/${archiveDate(day * DAY)}_${sid8(s.sessionId)}.jsonl`, content: jsonl(recs.slice(0, n)) }));
  return {
    harness: 'claude-code',
    name: 'grown-copies',
    generator: GENERATOR,
    requirements: ['REQ-DED-002', 'REQ-DED-003', 'REQ-DED-004', 'REQ-DED-007', 'REQ-DED-011'],
    purpose:
      'Three archive copies of one main session taken on three days, each a line prefix of the next, as the archive keeps a session that grew after it was first archived.',
    expected:
      `One transcript, claude-code:${s.sessionId}:main, with three versions of ${cuts.join(', ')} lines; relations: the first extends to the second, the second to the third and the first to the third (extends, shorter to longer), whatever the ingest order. ` +
      `Records: ${recs.length} distinct lines stored once; each record kind its type, role by RFC-0003 Records (Bash results role tool).`,
    notes: [
      CC_MARKER,
      'Each copy ends with LF; the archive date of each copy is the day of its last record (7141-1 section 8.1: the date is the file mtime at archive time).',
    ],
    files,
  };
}

// ------------------------------------------------------------------ cc-divergent-copies

/** One copy of the session: the first 3 lines equal in both variants, line 4 on. */
function divergentCopy(seed: string, variant: 'a' | 'b'): { sessionId: string; buf: Buffer } {
  const s = new CcSession({ seed });
  const pid = s.id('prompt-1');
  const p = prompt(s, null, pid);
  const call = toolCall(s, uuidOf(p), 'Bash', { command: 'ls', description: words(s.rng, 3) });
  const result = toolResult(s, call, pid, words(s.rng, 8), bashResult(s));
  const text = sentence(variant === 'a' ? s.rng : s.rng.fork('variant-b'), 6, 16);
  const fourth = reply(s, uuidOf(result), { text, uuid: variant === 'a' ? undefined : s.id('variant-b-reply') });
  const rest = talkTurn(s, uuidOf(fourth), `variant-${variant}-2`);
  return { sessionId: s.sessionId, buf: jsonl([p, call.rec, result, fourth, ...rest]) };
}

function divergentCopiesCase(): CaseSpec {
  const seed = 'claude-code/divergent-copies';
  const a = divergentCopy(seed, 'a');
  const b = divergentCopy(seed, 'b');
  const dir = 'input/cc-divergent-copies';
  const offset = (() => {
    let i = 0;
    while (i < a.buf.length && a.buf[i] === b.buf[i]) i++;
    return i;
  })();
  return {
    harness: 'claude-code',
    name: 'divergent-copies',
    generator: GENERATOR,
    requirements: ['REQ-DED-003', 'REQ-DED-004', 'REQ-DED-007', 'REQ-DED-011'],
    purpose: 'Two archive copies of one main session whose first 3 lines are equal and whose line 4 differs, so neither extends the other.',
    expected:
      `One transcript, claude-code:${a.sessionId}:main, with two versions recorded as divergent, the smaller version key first, first differing byte offset ${offset} (inside line 4); ` +
      'the 3 shared lines are stored once; both line-4 records are kept (different uuids, so no same-id observation).',
    notes: [
      CC_MARKER,
      'The research corpus held no divergent versions of one transcript (7141-1 section 8.2); this case serves the RFC-0002 divergent rule, built as two branches after line 3.',
    ],
    files: [
      { path: `${dir}/${archiveDate(0)}_${sid8(a.sessionId)}.jsonl`, content: a.buf },
      { path: `${dir}/${archiveDate(DAY)}_${sid8(b.sessionId)}.jsonl`, content: b.buf },
    ],
  };
}

// ------------------------------------------------------------------ cc-resumed

function resumedCase(): CaseSpec {
  const seed = 'claude-code/resumed';
  const a = new CcSession({ seed: `${seed}/a` });
  const b = new CcSession({ seed: `${seed}/b` });
  const aTree = [...bashTurn(a, null, '1')];
  aTree.push(...talkTurn(a, uuidOf(aTree[aTree.length - 1]), '2'));
  // continued-in: key order type, timestamp, sessionId, continuedInSessionId (local files, key names only).
  const continued = { type: 'continued-in', timestamp: a.now(), sessionId: a.sessionId, continuedInSessionId: b.sessionId };
  const aRecs = [...aTree, continued];

  // B starts an hour later; derived-from: key order type, v, sessionId, sessions.
  const derived = { type: 'derived-from', v: 1, sessionId: b.sessionId, sessions: [{ id: a.sessionId, type: 'claude_code_session', via: 'resume' }] };
  const copies = aTree.map((r) => ({ ...r, sessionId: b.sessionId }));
  while (b.clockMs < a.clockMs + HOUR) b.now(MINUTE);
  const bTree = talkTurn(b, uuidOf(copies[copies.length - 1]), '1');
  const bRecs = [derived, ...copies, ...bTree];
  const dir = 'input/cc-resumed';
  return {
    harness: 'claude-code',
    name: 'resumed',
    generator: GENERATOR,
    requirements: ['REQ-ING-014', 'REQ-DED-005', 'REQ-DED-007', 'REQ-DED-012', 'REQ-ING-007'],
    purpose:
      "Session A with a continued-in record naming session B, and session B with a derived-from record naming A and copies of A's records under B's sessionId, so resume links and copied uuids can be tested.",
    expected:
      `Two transcripts: claude-code:${a.sessionId}:main (${aRecs.length} records, the continued-in record kind continued-in, role harness, no uuid) and claude-code:${b.sessionId}:main (${bRecs.length} records, the derived-from record kind derived-from, role harness). ` +
      `Links (method id): A continued in B (continuedInSessionId) and B derived from A (sessions[0], via resume). ` +
      `The ${copies.length} copied records keep A's uuids under B's sessionId: their logical keys (sessionId, main, uuid) differ from A's, so each is a separate record linked as copied from A's record; no same-id observation within a transcript.`,
    notes: [
      CC_MARKER,
      'In the corpus continued-in was written by 2.1.301 to 2.1.306 and derived-from by 2.1.325 to 2.1.331 (7141-1 section 4); both files here use one version of the current era.',
      'Left out: the session-owner and api-request records that precede derived-from in local files.',
    ],
    files: [
      { path: `${dir}/${a.sessionId}.jsonl`, content: jsonl(aRecs) },
      { path: `${dir}/${b.sessionId}.jsonl`, content: jsonl(bRecs) },
    ],
  };
}

// ------------------------------------------------------------------ cc-mixed-session and cc-mixed-session-tie

/** A subagent file whose tree records name two sessionIds: `nFirst` records of the parent's, then `nSecond` of another. */
function mixedSessionFile(seed: string, nFirst: 2 | 4, nSecond: 2): { agentId: string; first: string; second: string; buf: Buffer } {
  const parent = new CcSession({ seed });
  const agentId = parent.agentHex();
  const s1 = new CcSession({ seed: `${seed}/agent`, sessionId: parent.sessionId, agentId });
  const recs = nFirst === 4 ? bashTurn(s1, null, '1') : talkTurn(s1, null, '1');
  const s2 = new CcSession({ seed: `${seed}/agent-second`, agentId, startMs: s1.clockMs + MINUTE });
  recs.push(...talkTurn(s2, uuidOf(recs[recs.length - 1]), '2').slice(0, nSecond));
  return { agentId, first: s1.sessionId, second: s2.sessionId, buf: jsonl(recs) };
}

function mixedSessionCase(): CaseSpec {
  const m = mixedSessionFile('claude-code/mixed-session', 4, 2);
  return {
    harness: 'claude-code',
    name: 'mixed-session',
    generator: GENERATOR,
    requirements: ['REQ-ING-013', 'REQ-ING-012', 'REQ-ING-032'],
    purpose:
      'A subagent file whose tree records name two sessionIds, one more often (7141-1 E8), so identity takes the dominant one and each record keeps its own.',
    expected: `One transcript, claude-code:${m.first}:${m.agentId}: ${m.first} is named by 4 records and ${m.second} by 2; every record keeps its own sessionId, and the file is flagged as naming more than one sessionId.`,
    notes: [CC_MARKER, 'Every tree record is isSidechain true with one agentId; the second sessionId continues the parent chain, as a resumed agent would.'],
    files: [{ path: 'input/cc-mixed-session.jsonl', content: m.buf }],
  };
}

function mixedSessionTieCase(): CaseSpec {
  const m = mixedSessionFile('claude-code/mixed-session-tie', 2, 2);
  // biome-ignore lint/complexity/useMathMinMax: the operands are session ID strings, which Math.min does not compare.
  const smaller = m.first < m.second ? m.first : m.second;
  const larger = smaller === m.first ? m.second : m.first;
  return {
    harness: 'claude-code',
    name: 'mixed-session-tie',
    generator: GENERATOR,
    requirements: ['REQ-ING-013', 'REQ-ING-032'],
    purpose: 'A subagent file whose tree records name two sessionIds equally often, so the tie rule (the smaller in byte order) decides identity.',
    expected: `One transcript, claude-code:${smaller}:${m.agentId}: both sessionIds are named by 2 records, and ${smaller} is smaller in byte order than ${larger}; every record keeps its own sessionId, and the file is flagged as naming more than one sessionId.`,
    notes: [
      CC_MARKER,
      `The first sessionId in file order is ${m.first}, so a rule that took the first value instead of the smaller one would ${m.first === smaller ? 'agree here by chance' : 'differ'}.`,
    ],
    files: [{ path: 'input/cc-mixed-session-tie.jsonl', content: m.buf }],
  };
}

// ------------------------------------------------------------------ cc-dangling-parent

function danglingParentCase(): CaseSpec {
  const seed = 'claude-code/dangling-parent';
  const s = new CcSession({ seed });
  const recs = talkTurn(s, null, '1');
  const missingParent = s.id('missing-parent');
  const missingLogical = s.id('missing-logical-parent');
  // A prompt whose parent is not in the file (7141-1 E12).
  const dangling = prompt(s, missingParent, s.id('prompt-2'));
  recs.push(dangling, reply(s, uuidOf(dangling)));
  // A compaction boundary whose logical parent is not in the file (7141-1 E11).
  const boundary = s.system({
    parentUuid: null,
    logicalParentUuid: missingLogical,
    subtype: 'compact_boundary',
    fields: { content: 'Conversation compacted', isMeta: false },
    timestamp: s.now(),
    post: {
      level: 'info',
      compactMetadata: {
        trigger: 'auto',
        preTokens: s.rng.range(100000, 190000),
        durationMs: s.rng.range(5000, 90000),
        postTokens: s.rng.range(5000, 30000),
        cumulativeDroppedTokens: 0,
      },
    },
  });
  const summary = s.user({
    parentUuid: uuidOf(boundary),
    content: sentence(s.rng, 12, 24),
    promptId: s.id('prompt-3'),
    timestamp: s.now(),
    pre: { isVisibleInTranscriptOnly: true, isCompactSummary: true },
  });
  recs.push(boundary, summary, ...talkTurn(s, uuidOf(summary), '4'));
  return {
    harness: 'claude-code',
    name: 'dangling-parent',
    generator: GENERATOR,
    requirements: ['REQ-ING-014', 'REQ-ING-033', 'REQ-ING-007'],
    purpose:
      'A main file with a parentUuid and a compact_boundary logicalParentUuid that resolve to no record of the file, so unresolved links are reported and never fail the ingest.',
    expected:
      `One transcript, claude-code:${s.sessionId}:main, ${recs.length} records, nothing damaged. Derived links: parentUuid ${missingParent} and logicalParentUuid ${missingLogical} resolve to nothing and are reported as unresolved (method id); ` +
      'two records have a null parentUuid (the first prompt and the boundary) and the dangling prompt hangs from a parent that is not there; the isCompactSummary user record is role user.',
    notes: [CC_MARKER, 'Left out: preservedSegment and preservedMessages in compactMetadata (their uuids would resolve in a real file).'],
    files: [{ path: 'input/cc-dangling-parent.jsonl', content: jsonl(recs) }],
  };
}

export const cases: CaseSpec[] = [
  subagentCase(),
  legacyNamesCase(),
  grownCopiesCase(),
  divergentCopiesCase(),
  resumedCase(),
  mixedSessionCase(),
  mixedSessionTieCase(),
  danglingParentCase(),
];
