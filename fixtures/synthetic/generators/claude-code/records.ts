// Claude Code record-type fixtures (research 7141-1 section 9.1): the tree
// records, the uuid-less metadata types, every attachment, system and
// progress subtype, compaction, polymorphic fields, an unknown type and the
// two timestamp-order cases. Key names and key order come from the research
// field catalog and from local transcripts read for key names only
// (D7141-029); every value comes from the seed (fixtures/synthetic/README.md
// rules 3 and 4).

import type { CaseSpec } from '../lib/case.ts';
import { jsonl } from '../lib/jsonl.ts';
import type { Rng } from '../lib/rng.ts';
import { EMAIL, epochMs, fixturePath, isoAt, sentence, words } from '../lib/values.ts';
import { CcSession, GENERATOR_DIR, MODEL, base64, textBlock, thinkingBlock, toolResultBlock, toolUseBlock, type Rec } from './common.ts';

const GENERATOR = `${GENERATOR_DIR}/records.ts`;

const MARKER_NOTE =
  'Marker (G3): every tree record (user, assistant, attachment, system, progress) carries its own `cwd` under the fixture root /synthetic/viewsesh-fixture/projects/demo; the uuid-less metadata records hold fewer than three envelope keys, so they are not record shapes and need none.';
const VALUES_NOTE =
  'Values are seeded: UUIDs from fixtureUuid, times from the fixed epoch, text from the lorem vocabulary, ids and hashes from the seed. Identifier values of fields for which the catalog gives no enum (hook names, task types, reminder types and similar) are invented placeholders, not harness vocabulary.';

/** A file-relative path the edit and file-history records name. */
const TRACKED = 'src/lorem.ts';
const SKILL = 'lorem-skill';

function caseOf(o: { name: string; requirements: string[]; purpose: string; expected: string; notes?: string[]; records: unknown[] }): CaseSpec {
  return {
    harness: 'claude-code',
    name: o.name,
    generator: GENERATOR,
    requirements: o.requirements,
    purpose: o.purpose,
    expected: o.expected,
    notes: [...(o.notes ?? []), MARKER_NOTE, VALUES_NOTE],
    files: [{ path: `input/cc-${o.name}.jsonl`, content: jsonl(o.records) }],
  };
}

function uuidOf(r: Rec): string {
  return r.uuid as string;
}

/** Usage counts from the session's seed; `output` overrides the output tokens. */
function usageOf(s: CcSession, output?: number): Rec {
  return s.usage({
    input: s.rng.range(3, 60),
    output: output ?? s.rng.range(20, 600),
    cacheCreate: s.rng.range(100, 4000),
    cacheRead: s.rng.range(1000, 60000),
  });
}

/** One assistant record of its own API response (new message id and request id). */
function reply(s: CcSession, parentUuid: string, block: Rec, stopReason: string | null, o: { timestamp?: string; stopSequence?: string | null } = {}): Rec {
  return s.assistant({
    parentUuid,
    block,
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usageOf(s),
    stopReason,
    stopSequence: o.stopSequence,
    timestamp: o.timestamp,
  });
}

/** A Bash tool result as Claude Code records it in `toolUseResult`. */
function bashResult(stdout: string): Rec {
  return { stdout, stderr: '', interrupted: false, isImage: false, noOutputExpected: false };
}

/** A user tool_result record (current era: with permissionDecision). */
function toolResult(s: CcSession, call: Rec, o: { content: unknown; toolUseResult: unknown; promptId?: string; isError?: boolean; timestamp?: string }): Rec {
  const block = ((call.message as Rec).content as Rec[])[0];
  const post: Rec = { toolUseResult: o.toolUseResult, sourceToolAssistantUUID: uuidOf(call) };
  if (s.era === 'current') post.permissionDecision = { decision: 'accept', source: 'config', reasonType: 'rule' };
  return s.user({
    parentUuid: uuidOf(call),
    content: [toolResultBlock(block.id as string, o.content, o.isError ?? false)],
    promptId: o.promptId,
    timestamp: o.timestamp,
    post,
  });
}

/** An attachment record; rendered text, its role and the rarer render keys in Claude Code's order. */
function attachment(
  s: CcSession,
  parentUuid: string,
  payload: Rec,
  o: { rendered?: string; role?: 'system' | 'user'; inHumanTurn?: string; besideToolResult?: boolean; timestamp?: string } = {},
): Rec {
  const r: Rec = { ...s.head(parentUuid), attachment: payload, type: 'attachment', uuid: s.nextUuid(), timestamp: o.timestamp ?? s.now() };
  if (o.rendered !== undefined) {
    r.rendered = [{ content: o.rendered }];
    if (o.inHumanTurn !== undefined) r.renderedInHumanTurn = [{ content: o.inHumanTurn }];
    r.renderedRole = o.role ?? 'system';
    if (o.besideToolResult !== undefined) r.renderedBesideToolResult = o.besideToolResult;
  }
  return { ...r, ...s.tail() };
}

// ------------------------------------------------------------------ cases

function minMain(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/min-main' });
  const t = s.rng.fork('text');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const a = reply(s, uuidOf(u), textBlock(sentence(t, 8, 20)), 'end_turn');
  return caseOf({
    name: 'min-main',
    requirements: ['REQ-ING-007', 'REQ-PRV-013'],
    purpose:
      'The smallest main transcript: one typed prompt and one assistant text reply, each with the full current-era envelope (7141-1 section 9.1, cc-min-main).',
    expected:
      'Two records: kind `user`, role `user`, natural key its `uuid`, a root (`parentUuid` null); then kind `assistant`, role `assistant`, linked to the first by `parentUuid`, with `message.usage` and `requestId`. Identity `claude-code:<sessionId>:main`; harness version 2.1.339; primary timestamps from each `timestamp`.',
    records: [u, a],
  });
}

function toolRoundtrip(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/tool-roundtrip' });
  const t = s.rng.fork('text');
  const promptId = s.id('prompt-1');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId });
  const msgId = s.msgId();
  const requestId = s.requestId();
  const usage = usageOf(s);
  const think = s.assistant({
    parentUuid: uuidOf(u),
    block: thinkingBlock(base64(s.rng, 384)),
    msgId,
    requestId,
    usage,
    pre: { thinkingDurationMs: s.rng.range(200, 4000) },
  });
  const call = s.assistant({
    parentUuid: uuidOf(think),
    block: toolUseBlock(s.toolUseId(), 'Bash', { command: `ls ${TRACKED}`, description: sentence(t, 3, 6) }),
    msgId,
    requestId,
    usage,
    stopReason: 'tool_use',
  });
  const out = TRACKED;
  const result = toolResult(s, call, { content: out, toolUseResult: bashResult(out), promptId });
  const done = reply(s, uuidOf(result), textBlock(sentence(t, 6, 16)), 'end_turn');
  return caseOf({
    name: 'tool-roundtrip',
    requirements: ['REQ-ING-011', 'REQ-ING-014'],
    purpose:
      'One tool round trip: a prompt, a response split over a thinking record and a tool_use record (one message.id and requestId), the tool_result with toolUseResult, sourceToolAssistantUUID and permissionDecision, and a final text reply (7141-1 section 9.1, cc-tool-roundtrip).',
    expected:
      'Five records in file order, each its own record (no merge): `user` (role `user`), two `assistant` records of one API message (grouped by `message.id` for usage, counted once), a `user` record of role `tool` (every block a tool_result), and an `assistant` text reply. Links: each `parentUuid` to the record before it (`id`); the tool_result to its tool_use by `tool_use_id` and by `sourceToolAssistantUUID` (`id`). The thinking block is empty with its signature kept.',
    records: [u, think, call, result, done],
  });
}

function splitUsage(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/split-usage' });
  const t = s.rng.fork('text');
  const promptId = s.id('prompt-1');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId });
  const msgId = s.msgId();
  const requestId = s.requestId();
  const counts = { input: s.rng.range(3, 60), output: s.rng.range(20, 200), cacheCreate: s.rng.range(100, 4000), cacheRead: s.rng.range(1000, 60000) };
  const first = s.assistant({ parentUuid: uuidOf(u), block: thinkingBlock(base64(s.rng, 256)), msgId, requestId, usage: s.usage(counts) });
  const second = s.assistant({ parentUuid: uuidOf(first), block: textBlock(sentence(t, 6, 14)), msgId, requestId, usage: s.usage(counts) });
  const third = s.assistant({
    parentUuid: uuidOf(second),
    block: toolUseBlock(s.toolUseId(), 'Read', { file_path: fixturePath('projects', 'demo', ...TRACKED.split('/')) }),
    msgId,
    requestId,
    usage: s.usage({ ...counts, output: counts.output + s.rng.range(40, 300) }),
    stopReason: 'tool_use',
  });
  const text = words(t, 12);
  const result = toolResult(s, third, {
    content: text,
    toolUseResult: {
      type: 'text',
      file: { filePath: fixturePath('projects', 'demo', ...TRACKED.split('/')), content: text, numLines: 1, startLine: 1, totalLines: 1 },
    },
    promptId,
  });
  const done = reply(s, uuidOf(result), textBlock(sentence(t, 6, 16)), 'end_turn');
  return caseOf({
    name: 'split-usage',
    requirements: ['REQ-PRV-038', 'REQ-ING-011'],
    purpose:
      'One API response split over three assistant records (thinking, text, tool_use) with one message.id and requestId, usage identical on the first two and output_tokens grown on the third (7141-1 section 9.1, cc-split-usage; E10).',
    expected:
      'Six records, none merged or dropped. The three split `assistant` records keep their own `uuid` and `usage`; the API message key (`requestId`, `message.id`) groups them, and the session usage counts that message once, from the record whose `output_tokens` grew (REQ-PRV-038), never as the sum of three. The Read tool_result is role `tool`; the last reply is its own message.',
    records: [u, first, second, third, result, done],
  });
}

function metaRecords(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/meta-records' });
  const t = s.rng.fork('text');
  const sid = s.sessionId;
  const promptText = sentence(t);
  const promptId = s.id('prompt-1');
  const userUuid = s.id('record-1');
  const enqueue = { type: 'queue-operation', operation: 'enqueue', timestamp: s.now(200), sessionId: sid, content: promptText };
  const dequeue = { type: 'queue-operation', operation: 'dequeue', timestamp: s.now(200), sessionId: sid };
  const permission = { type: 'permission-mode', permissionMode: 'default', sessionId: sid };
  const mode = { type: 'mode', mode: 'normal', sessionId: sid };
  const owner = { type: 'session-owner', accountUuid: s.id('account'), organizationUuid: s.id('organization'), sessionId: sid };
  const latch = { type: 'atis-latch', atis: s.rng.hex(16), sessionId: sid };
  const snapTime = s.now(100);
  const backupName = `${s.rng.hex(16)}@v1`;
  const snapshot = {
    type: 'file-history-snapshot',
    messageId: userUuid,
    snapshot: { messageId: userUuid, trackedFileBackups: { [TRACKED]: { backupFileName: backupName, version: 1, backupTime: snapTime } }, timestamp: snapTime },
    isSnapshotUpdate: false,
  };
  const u = s.user({ parentUuid: null, content: promptText, promptId });
  const a = s.assistant({
    parentUuid: uuidOf(u),
    block: toolUseBlock(s.toolUseId(), 'Edit', {
      file_path: fixturePath('projects', 'demo', ...TRACKED.split('/')),
      old_string: words(t, 3),
      new_string: words(t, 3),
    }),
    msgId: s.msgId(),
    requestId: s.requestId(),
    usage: usageOf(s),
    stopReason: 'tool_use',
  });
  const delta = {
    type: 'file-history-delta',
    messageId: uuidOf(a),
    snapshotMessageId: userUuid,
    trackingPath: TRACKED,
    backup: { backupFileName: `${backupName.slice(0, 16)}@v2`, version: 2, backupTime: s.now(100), realParentDir: fixturePath('projects', 'demo', 'src') },
    timestamp: s.now(100),
  };
  const title = { type: 'ai-title', aiTitle: sentence(t, 3, 6), sessionId: sid };
  const custom = { type: 'custom-title', customTitle: sentence(t, 2, 4), sessionId: sid };
  const agentName = { type: 'agent-name', agentName: words(t, 2).replace(' ', '-'), sessionId: sid };
  const last = { type: 'last-prompt', lastPrompt: promptText, leafUuid: uuidOf(a), sessionId: sid };
  const pr = {
    type: 'pr-link',
    sessionId: sid,
    prNumber: 7,
    prUrl: 'https://example.com/fixture-user/demo/pull/7',
    prRepository: 'fixture-user/demo',
    timestamp: s.now(100),
  };
  const cost = {
    type: 'cost-state',
    sessionId: sid,
    totalCostUSD: 0.42,
    totalAPIDuration: 8125,
    totalAPIDurationWithoutRetries: 8125,
    totalToolDuration: 412,
    totalLinesAdded: 3,
    totalLinesRemoved: 1,
    totalDuration: 15000,
    startTime: epochMs(0),
    modelUsage: {
      [MODEL]: {
        inputTokens: 120,
        outputTokens: 480,
        thinkingTokens: 0,
        cacheReadInputTokens: 24000,
        cacheCreationInputTokens: 3000,
        cacheCreationEphemeral5mInputTokens: 0,
        cacheCreationEphemeral1hInputTokens: 3000,
        webSearchRequests: 0,
        costUSD: 0.42,
      },
    },
    hasUnknownModelCost: false,
  };
  const tools = { type: 'tools-used', tools: ['Edit'], sessionId: sid };
  const frame = { type: 'frame-link', artifactCount: 0, sessionId: sid, timestamp: s.now(100) };
  const artifact = s.id('artifact-1');
  const ledger = {
    type: 'artifact-autoreact-ledger',
    v: 1,
    sessionId: sid,
    accountUuid: s.id('account'),
    artifacts: {
      [artifact]: { savedAt: epochMs(s.clockMs), stampHighWater: null, everBaselined: true, everHadThreads: false, turnTimestamps: [], threads: [] },
    },
  };
  const monitor = {
    type: 'artifact-comment-monitor',
    v: 1,
    sessionId: sid,
    artifacts: { [artifact]: { state: 'idle', writtenAtMs: epochMs(s.clockMs), title: sentence(t, 2, 4) } },
  };
  const flow = { type: 'data-flow-records', v: 1, sessionId: sid, records: [{ response_id: (a.message as Rec).id, listed: [(a.message as Rec).id] }] };
  const incomplete = { type: 'data-flow-incomplete', v: 1, sessionId: sid, codes: [1] };
  if (uuidOf(u) !== userUuid) throw new Error('meta-records: the prompt uuid moved');
  return caseOf({
    name: 'meta-records',
    requirements: ['REQ-ING-007', 'REQ-ING-012'],
    purpose:
      'The uuid-less record types of 7141-1 section 9.1 (cc-meta-records) around a prompt and a tool call, plus the rare types no other case holds: frame-link, artifact-autoreact-ledger, artifact-comment-monitor, data-flow-records and data-flow-incomplete.',
    expected:
      'Twenty-two records in file order. The two tree records are role `user` and `assistant` with natural key `uuid`; every metadata record is kind its `type`, role `harness`, natural key null (keyed by ordinal and line hash), primary timestamp its `timestamp` where it has one (queue-operation, file-history-delta, pr-link, frame-link) and none otherwise. Identity `claude-code:<sessionId>:main` from the tree records; `last-prompt.leafUuid` resolves to the tool call; the file-history records name the prompt by `messageId`.',
    notes: [
      'session-owner, credential and ledger account values are fixture UUIDs; the pr-link URL is under example.com; cost figures are invented.',
      'Dynamic keys (trackedFileBackups, modelUsage, artifacts) hold one entry each.',
    ],
    records: [
      enqueue,
      dequeue,
      permission,
      mode,
      owner,
      latch,
      snapshot,
      u,
      a,
      delta,
      title,
      custom,
      agentName,
      last,
      pr,
      cost,
      tools,
      frame,
      ledger,
      monitor,
      flow,
      incomplete,
    ],
  });
}

/** The payload of each of the 42 attachment subtypes, its render keys, in subtype order. */
function attachmentPayloads(
  s: CcSession,
  t: Rng,
): { payload: Rec; rendered?: boolean; role?: 'system' | 'user'; inHumanTurn?: boolean; besideToolResult?: boolean }[] {
  const project = (...p: string[]): string => fixturePath('projects', 'demo', ...p);
  const file = project(...TRACKED.split('/'));
  const hook = (event: string): Rec => ({ hookName: event, toolUseID: s.toolUseId(), hookEvent: event });
  const plan = fixturePath('plans', 'lorem-plan.md');
  const text = words(t, 8);
  return [
    {
      payload: {
        type: 'agent_listing_delta',
        addedTypes: ['general-purpose'],
        addedLines: [`- general-purpose: ${sentence(t)}`],
        builtInTypes: ['general-purpose'],
        builtInPluginTypes: [],
        removedTypes: [],
        isInitial: true,
        showConcurrencyNote: false,
      },
      rendered: true,
    },
    { payload: { type: 'auto_mode', autoModeConsentFlow: false, bashFirst: false, bashFirstSteer: 'off', steerOnly: false, bypass: false }, rendered: true },
    { payload: { type: 'command_permissions', allowedTools: ['Bash', 'Read'] } },
    { payload: { type: 'compact_file_reference', filename: file, displayPath: TRACKED }, rendered: true },
    { payload: { type: 'credential_org', organizationUuid: s.id('organization') } },
    { payload: { type: 'date', date: '2000-01-01' }, rendered: true },
    { payload: { type: 'date_change', newDate: '2000-01-02' } },
    {
      payload: {
        type: 'deferred_tools_delta',
        addedNames: ['WebSearch'],
        addedLines: ['WebSearch'],
        removedNames: [],
        wireHiddenNames: [],
        readdedNames: [],
        surfacedNames: [],
        surfacedDefinitions: [],
      },
      rendered: true,
    },
    {
      payload: {
        type: 'deferred_tools_record',
        entries: [{ name: 'WebSearch', description: sentence(t), eager_input_streaming: false, defer_loading: true }],
        toolInputCopies: [{ id: s.toolUseId(), copy: 'full' }],
      },
    },
    { payload: { type: 'dynamic_skill', skillDir: project('.claude', 'skills'), skillNames: [SKILL], displayPath: '.claude/skills' }, rendered: true },
    { payload: { type: 'edited_text_file', filename: file, snippet: words(t, 6) }, rendered: true },
    {
      payload: {
        type: 'environment',
        snapshot: {
          workingDirectory: project(),
          isWorktree: false,
          isGitRepo: true,
          additionalWorkingDirectories: [],
          platform: 'darwin',
          shell: 'zsh',
          osVersion: 'Synthetic 1.0',
          scratchpadDirectory: fixturePath('tmp', 'scratchpad'),
        },
      },
      rendered: true,
    },
    {
      payload: {
        type: 'file',
        filename: file,
        content: { type: 'text', file: { filePath: file, content: text, numLines: 1, startLine: 1, totalLines: 1 } },
        displayPath: TRACKED,
      },
      rendered: true,
    },
    { payload: { type: 'hook_additional_context', content: [sentence(t)], ...hook('UserPromptSubmit') }, rendered: true },
    {
      payload: {
        type: 'hook_non_blocking_error',
        ...hook('PostToolUse'),
        stderr: sentence(t),
        stdout: '',
        exitCode: 1,
        command: 'fixture-hook --check',
        durationMs: s.rng.range(5, 900),
      },
    },
    {
      payload: {
        type: 'hook_success',
        ...hook('SessionStart'),
        content: '',
        stdout: '',
        stderr: '',
        exitCode: 0,
        command: 'fixture-hook --start',
        durationMs: s.rng.range(5, 900),
      },
      rendered: true,
    },
    { payload: { type: 'hook_system_message', content: sentence(t), ...hook('Stop') } },
    { payload: { type: 'instructions', files: [{ path: project('CLAUDE.md'), type: 'Project', content: sentence(t) }] }, rendered: true, role: 'user' },
    { payload: { type: 'invoked_skills', skills: [{ name: SKILL, path: SKILL, content: sentence(t) }] }, rendered: true },
    { payload: { type: 'mcp_instructions_delta', addedNames: ['fixture-server'], addedBlocks: [sentence(t)], removedNames: [] }, rendered: true },
    {
      payload: { type: 'model', identity: { modelId: MODEL, marketingName: 'Fixture Model', knowledgeCutoff: 'January 2000' }, text: sentence(t) },
      rendered: true,
    },
    {
      payload: {
        type: 'nested_memory',
        path: project('src', 'CLAUDE.md'),
        content: { path: project('src', 'CLAUDE.md'), type: 'Project', content: sentence(t), contentDiffersFromDisk: false },
        displayPath: 'src/CLAUDE.md',
      },
      rendered: true,
    },
    { payload: { type: 'plan_file_reference', planFilePath: plan, planContent: sentence(t) }, rendered: true },
    { payload: { type: 'plan_mode', reminderType: 'full', isSubAgent: false, planFilePath: plan, planExists: false }, rendered: true },
    { payload: { type: 'plan_mode_exit', planFilePath: plan, planExists: true }, rendered: true },
    {
      payload: { type: 'prompt_snapshot', systemPrompt: [sentence(t), sentence(t)], reminderFold: true, echoWireToolInputs: true, contextRendering: 'inline' },
    },
    {
      payload: {
        type: 'queued_command',
        prompt: sentence(t),
        source_uuid: s.id('queued-source'),
        delivery_id: s.id('delivery-1'),
        commandMode: 'prompt',
        origin: { kind: 'human' },
        timestamp: isoAt(s.clockMs),
      },
      rendered: true,
      inHumanTurn: true,
    },
    { payload: { type: 'read_truncation_notice', banner: sentence(t), toolUseID: s.toolUseId() }, rendered: true },
    {
      payload: {
        type: 'remote_session_change',
        url: 'https://example.com/fixture-user/demo/session/1',
        commit: s.rng.hex(7),
        pr: '#7',
        sendUserFileHint: false,
        managedCommit: false,
        managedPr: false,
      },
      rendered: true,
      role: 'user',
      besideToolResult: false,
    },
    { payload: { type: 'session_context', context: { userEmail: EMAIL, gitStatus: sentence(t) } }, rendered: true, role: 'user' },
    { payload: { type: 'session_cron_carry', tasks: [] } },
    { payload: { type: 'silent_turn_reminder', text: sentence(t) }, rendered: true },
    {
      payload: { type: 'skill_listing', content: `- ${SKILL}: ${sentence(t)}`, skillCount: 1, isInitial: true, names: [SKILL], digests: [s.rng.hex(16)] },
      rendered: true,
    },
    { payload: { type: 'skill_mention', skillName: SKILL }, rendered: true },
    { payload: { type: 'structured_output', data: { summary: sentence(t), ok: true }, toolUseID: s.toolUseId() } },
    {
      payload: {
        type: 'task_reminder',
        content: [
          { id: '1', subject: sentence(t, 2, 4), description: sentence(t), activeForm: sentence(t, 2, 4), status: 'pending', blocks: [], blockedBy: [] },
        ],
        itemCount: 1,
      },
      rendered: true,
    },
    {
      payload: {
        type: 'task_status',
        taskId: s.rng.hex(8),
        taskType: 'local_bash',
        description: sentence(t, 3, 6),
        status: 'completed',
        deltaSummary: null,
        outputFilePath: fixturePath('tmp', 'tasks', 'task-1.output'),
        canContinueAgent: false,
      },
      rendered: true,
    },
    {
      payload: {
        type: 'thinking_drop',
        requestId: s.requestId(),
        model: MODEL,
        querySource: 'repl_main_thread',
        thinkingBlocksSent: 2,
        thinkingTurnsSent: 1,
        newlyDropped: { blockCount: 1, turnCount: 1, reason: 'fixture', first: {}, last: {}, reasonCounts: {} },
        blockHashes: [s.rng.hex(16)],
        firstReportForThreadInProcess: true,
        clientChange: { kinds: 'system', firstChangedMessageIndex: 0, baseline: 'first', callNumber: 1 },
      },
    },
    { payload: { type: 'total_tokens_reminder', text: sentence(t) }, rendered: true },
    { payload: { type: 'ultra_effort_enter', reminderType: 'enter' } },
    { payload: { type: 'ultrathink_effort' }, rendered: true },
    { payload: { type: 'workflow_keyword_request' }, rendered: true },
  ];
}

function attachments(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/attachments' });
  const t = s.rng.fork('text');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const out: Rec[] = [u];
  let parent = uuidOf(u);
  for (const p of attachmentPayloads(s, t)) {
    const r = attachment(s, parent, p.payload, {
      rendered: p.rendered === true ? sentence(t) : undefined,
      role: p.role,
      inHumanTurn: p.inHumanTurn === true ? sentence(t, 3, 6) : undefined,
      besideToolResult: p.besideToolResult,
    });
    out.push(r);
    parent = uuidOf(r);
  }
  out.push(reply(s, parent, textBlock(sentence(t, 6, 16)), 'end_turn'));
  return caseOf({
    name: 'attachments',
    requirements: ['REQ-ING-007'],
    purpose:
      'One attachment record of each of the 42 attachment subtypes of the research catalog, each payload with the catalog keys of its subtype group, between a prompt and a reply (7141-1 section 9.1, cc-attachments).',
    expected:
      'Forty-four records: the prompt (role `user`), 42 `attachment` records (kind `attachment`, role `harness`, natural key `uuid`, each a child of the record before it), and the reply (role `assistant`). The `rendered[].content` text, `renderedRole`, `renderedInHumanTurn` and `renderedBesideToolResult` are kept as written; payload paths the field map does not interpret are listed as uninterpreted.',
    notes: [
      'rendered[] and renderedRole are written for each subtype whose catalog group lists rendered; command_permissions, credential_org, date_change, deferred_tools_record, hook_non_blocking_error, hook_system_message, prompt_snapshot, session_cron_carry, structured_output, thinking_drop and ultra_effort_enter carry none (resolution of the 7141-1 9.1 wording by f498-1-claude-code).',
      'Each payload uses the key order most frequent in local transcripts and the most common key subset; optional keys (toolLimits, hookKinds, digests of every kind) are left out where the common shape has none.',
      'Open-schema subtrees the catalog cuts (thinking_drop newlyDropped.first and .last, reasonCounts, session_cron_carry tasks[]) are empty objects or arrays; deferred_tools_record entries[] has no input_schema because the catalog lists none.',
      'Hook, read-truncation and structured-output toolUseID values name no tool call in the file: they are dangling ids (REQ-ING-014 reports them as derived, unresolved).',
    ],
    records: out,
  });
}

function systemSubtypes(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/system-subtypes' });
  const t = s.rng.fork('text');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const a = reply(s, uuidOf(u), textBlock(sentence(t, 6, 16)), 'end_turn');
  const hookSummary = s.system({
    parentUuid: uuidOf(a),
    subtype: 'stop_hook_summary',
    fields: {
      hookCount: 1,
      hookInfos: [{ command: 'fixture-hook --stop', durationMs: s.rng.range(5, 900) }],
      hookErrors: [],
      preventedContinuation: false,
      stopReason: '',
      hasOutput: false,
      level: 'suggestion',
    },
    post: { toolUseID: s.id('stop-hook-1') },
  });
  const duration = s.system({
    parentUuid: uuidOf(hookSummary),
    subtype: 'turn_duration',
    fields: { durationMs: s.rng.range(1000, 90000), messageCount: 2 },
    post: { isMeta: false },
  });
  const local = s.system({
    parentUuid: uuidOf(duration),
    subtype: 'local_command',
    fields: { content: sentence(t, 2, 5), level: 'info' },
    post: { isMeta: false },
  });
  const info = s.system({ parentUuid: uuidOf(local), subtype: 'informational', fields: { content: sentence(t), isMeta: false }, post: { level: 'notice' } });
  const apiError = s.system({
    parentUuid: uuidOf(info),
    subtype: 'api_error',
    fields: {
      level: 'error',
      error: { message: sentence(t, 3, 6), formatted: sentence(t, 3, 6), connection: null, isNetworkDown: false, rateLimits: null },
      retryInMs: 512.5,
      retryAttempt: 1,
      maxRetries: 10,
    },
  });
  // model_refusal_no_fallback writes uuid before timestamp, unlike the other subtypes.
  const refusal: Rec = {
    ...s.head(uuidOf(apiError)),
    type: 'system',
    subtype: 'model_refusal_no_fallback',
    content: '',
    level: 'warning',
    originalModel: MODEL,
    requestId: s.requestId(),
    apiRefusalCategory: 'fixture_category',
    apiRefusalExplanation: sentence(t),
    refusedUserMessageUuid: uuidOf(u),
    isMeta: false,
    uuid: s.nextUuid(),
    timestamp: s.now(),
    ...s.tail(),
  };
  const away = s.system({ parentUuid: uuidOf(refusal), subtype: 'away_summary', fields: { content: sentence(t) }, post: { isMeta: false } });
  const fire = s.system({ parentUuid: uuidOf(away), subtype: 'scheduled_task_fire', fields: { content: sentence(t), isMeta: false } });
  const boundary = s.system({
    parentUuid: null,
    logicalParentUuid: uuidOf(fire),
    subtype: 'compact_boundary',
    fields: { content: sentence(t, 2, 4), isMeta: false },
    post: { level: 'info', compactMetadata: { trigger: 'manual', preTokens: s.rng.range(20000, 180000) } },
  });
  const next = s.user({ parentUuid: uuidOf(boundary), content: sentence(t), promptId: s.id('prompt-2') });
  return caseOf({
    name: 'system-subtypes',
    requirements: ['REQ-ING-007'],
    purpose:
      'One system record of each of the 9 system subtypes of the research catalog with its subtype fields, after a prompt and a reply; the compact_boundary is a root whose logicalParentUuid resolves to an earlier record (7141-1 section 9.1, cc-system-subtypes; section 5.5).',
    expected:
      'Twelve records. Each `system` record is kind `system`, role `harness`, natural key `uuid`, primary timestamp its `timestamp`. The compact_boundary has no parent (a second root) and a `logicalParentUuid` link to the scheduled_task_fire record (`id`); the refusal names the prompt by `refusedUserMessageUuid`. The api_error `retryInMs` keeps its source text 512.5.',
    notes: [
      'Key order per subtype follows the most frequent order in local transcripts; model_refusal_no_fallback is built in this module because it writes uuid before timestamp.',
      'Optional subtype keys (commandRun, hookAdditionalContext, pendingBackgroundAgentCount, compactMetadata beyond trigger and preTokens) are left out.',
    ],
    records: [u, a, hookSummary, duration, local, info, apiError, refusal, away, fire, boundary, next],
  });
}

function progressEra(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/progress-era', era: 'progress', slug: 'fixture-lorem-ipsum' });
  const t = s.rng.fork('text');
  const out: Rec[] = [];
  const u = s.user({ parentUuid: null, content: sentence(t) });
  out.push(u);
  const hookId = s.toolUseId();
  out.push(
    s.progress({
      parentUuid: uuidOf(u),
      data: { type: 'hook_progress', hookEvent: 'SessionStart', hookName: 'SessionStart', command: 'fixture-hook --start' },
      toolUseID: hookId,
      parentToolUseID: hookId,
    }),
  );

  // Bash, with its streamed output.
  const bashId = s.toolUseId();
  const bash = reply(s, uuidOf(u), toolUseBlock(bashId, 'Bash', { command: `ls ${TRACKED}`, description: sentence(t, 3, 6) }), 'tool_use');
  out.push(bash);
  out.push(
    s.progress({
      parentUuid: uuidOf(bash),
      data: {
        type: 'bash_progress',
        output: TRACKED,
        fullOutput: TRACKED,
        elapsedTimeSeconds: 2,
        totalLines: 1,
        totalBytes: TRACKED.length,
        taskId: s.rng.hex(9),
      },
      toolUseID: 'bash-progress-0',
      parentToolUseID: bashId,
    }),
  );
  const bashDone = toolResult(s, bash, { content: TRACKED, toolUseResult: bashResult(TRACKED) });
  out.push(bashDone);

  // An agent call: agent_progress nests the subagent's own records; waiting_for_task while it runs.
  const agentCallId = s.toolUseId();
  const agentHex = s.agentHex();
  const agentPrompt = sentence(t);
  const agent = reply(
    s,
    uuidOf(bashDone),
    toolUseBlock(agentCallId, 'Agent', { description: sentence(t, 2, 4), prompt: agentPrompt, subagent_type: 'general-purpose' }),
    'tool_use',
  );
  out.push(agent);
  const nestedUser = { type: 'user', message: { role: 'user', content: agentPrompt }, uuid: s.id('agent-record-1'), timestamp: s.now() };
  const nestedAssistant = {
    type: 'assistant',
    timestamp: s.now(),
    message: {
      model: MODEL,
      id: s.msgId(),
      type: 'message',
      role: 'assistant',
      content: [textBlock(sentence(t, 6, 14))],
      stop_reason: 'end_turn',
      stop_sequence: null,
      usage: usageOf(s),
    },
    requestId: s.requestId(),
    uuid: s.id('agent-record-2'),
  };
  const agentMsgId = `agent_msg_01${s.msgId().slice(6)}`;
  for (const nested of [nestedUser, nestedAssistant]) {
    out.push(
      s.progress({
        parentUuid: uuidOf(agent),
        data: { message: nested, type: 'agent_progress', prompt: agentPrompt, agentId: agentHex },
        toolUseID: agentMsgId,
        parentToolUseID: agentCallId,
      }),
    );
  }
  out.push(
    s.progress({
      parentUuid: uuidOf(agent),
      data: { type: 'waiting_for_task', taskDescription: sentence(t, 2, 4), taskType: 'local_agent' },
      toolUseID: 'task-wait-0',
      parentToolUseID: agentCallId,
    }),
  );
  const agentDone = toolResult(s, agent, {
    content: [textBlock(sentence(t))],
    toolUseResult: {
      status: 'completed',
      prompt: agentPrompt,
      agentId: agentHex,
      content: [textBlock(sentence(t))],
      totalDurationMs: 4200,
      totalTokens: 1800,
      totalToolUseCount: 0,
    },
  });
  out.push(agentDone);

  // An MCP tool call with its progress.
  const mcpId = s.toolUseId();
  const mcp = reply(s, uuidOf(agentDone), toolUseBlock(mcpId, 'mcp__fixture-server__lookup', { query: words(t, 3) }), 'tool_use');
  out.push(mcp);
  out.push(
    s.progress({
      parentUuid: uuidOf(mcp),
      data: { type: 'mcp_progress', status: 'started', serverName: 'fixture-server', toolName: 'lookup' },
      toolUseID: mcpId,
      parentToolUseID: mcpId,
    }),
  );
  out.push(
    s.progress({
      parentUuid: uuidOf(mcp),
      data: { type: 'mcp_progress', status: 'completed', serverName: 'fixture-server', toolName: 'lookup', elapsedTimeMs: 840 },
      toolUseID: mcpId,
      parentToolUseID: mcpId,
    }),
  );
  const mcpText = words(t, 8);
  const mcpDone = toolResult(s, mcp, { content: [textBlock(mcpText)], toolUseResult: [textBlock(mcpText)] });
  out.push(mcpDone);

  // A web search with its query and result progress.
  const searchId = s.toolUseId();
  const query = words(t, 4);
  const search = reply(s, uuidOf(mcpDone), toolUseBlock(searchId, 'WebSearch', { query }), 'tool_use');
  out.push(search);
  out.push(s.progress({ parentUuid: uuidOf(search), data: { type: 'query_update', query }, toolUseID: 'search-progress-1', parentToolUseID: searchId }));
  out.push(
    s.progress({
      parentUuid: uuidOf(search),
      data: { type: 'search_results_received', resultCount: 3, query },
      toolUseID: searchId,
      parentToolUseID: searchId,
    }),
  );
  const searchDone = toolResult(s, search, { content: sentence(t), toolUseResult: { query, results: [], durationSeconds: 1.25 } });
  out.push(searchDone);

  out.push(reply(s, uuidOf(searchDone), textBlock(sentence(t, 6, 16)), 'end_turn'));
  return caseOf({
    name: 'progress-era',
    requirements: ['REQ-ING-007', 'REQ-ING-018'],
    purpose:
      'A 2.1.5x file (envelope first, no record-level telemetry, no attachments) with the 7 progress subtypes; agent_progress nests a user and an assistant record of the subagent (7141-1 section 9.1, cc-progress-era; section 5.6).',
    expected:
      'Every record has harness version 2.1.56. `progress` records are kind `progress`, role `harness`, natural key `uuid`, children of the tool call they report on; their `toolUseID` and `parentToolUseID` link to the tool_use block. The records nested in agent_progress `data.message` stay inside their progress record (no records of their own); the Agent tool_result `toolUseResult.agentId` names the subagent (`id`). Tool results are role `tool`.',
    notes: [
      'The nested records in agent_progress data.message follow the catalog and local transcripts (type, message, uuid, timestamp, and requestId on the assistant one): they carry no envelope and no cwd, so the guard does not read them as record shapes. This departs from the mission brief, which asked for a nested cwd (recorded in the mission AAR).',
      'toolUseID values that are not tool-use ids (bash-progress-0, task-wait-0, search-progress-1, agent_msg_01...) are invented in the shapes the catalog formats allow.',
      'The progress-era tool results carry no permissionDecision, which current-era records add.',
    ],
    records: out,
  });
}

function compaction(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/compaction' });
  const t = s.rng.fork('text');
  const u1 = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const a1 = reply(s, uuidOf(u1), textBlock(sentence(t, 6, 16)), 'end_turn');
  const u2 = s.user({ parentUuid: uuidOf(a1), content: sentence(t), promptId: s.id('prompt-2') });
  const a2 = reply(s, uuidOf(u2), textBlock(sentence(t, 6, 16)), 'end_turn');
  const boundary = s.system({
    parentUuid: null,
    logicalParentUuid: uuidOf(a2),
    subtype: 'compact_boundary',
    fields: { content: sentence(t, 2, 4), isMeta: false },
    post: { level: 'info', compactMetadata: { trigger: 'auto', preTokens: s.rng.range(100000, 190000) } },
  });
  const summary = s.user({
    parentUuid: uuidOf(boundary),
    content: sentence(t, 12, 24),
    promptId: s.id('prompt-3'),
    pre: { isVisibleInTranscriptOnly: true, isCompactSummary: true },
  });
  const u3 = s.user({ parentUuid: uuidOf(summary), content: sentence(t), promptId: s.id('prompt-4') });
  const a3 = reply(s, uuidOf(u3), textBlock(sentence(t, 6, 16)), 'end_turn');
  return caseOf({
    name: 'compaction',
    requirements: ['REQ-ING-014'],
    purpose:
      'A compaction: two turns, a compact_boundary root whose logicalParentUuid is the last record before it, the isCompactSummary user record, then another turn (7141-1 section 9.1, cc-compaction; E11).',
    expected:
      'Eight records in file order. The boundary is a `system` record with no parent and a derived `logicalParentUuid` link (`id`) to the reply before it; the summary is a `user` record marked `isCompactSummary` and `isVisibleInTranscriptOnly`, child of the boundary; the turn after it continues the tree. One identity, `claude-code:<sessionId>:main`.',
    records: [u1, a1, u2, a2, boundary, summary, u3, a3],
  });
}

function polymorphic(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/polymorphic' });
  const t = s.rng.fork('text');
  const promptId = s.id('prompt-1');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId });
  const cmd = (bg: unknown): Rec => ({ command: `sleep 1`, description: sentence(t, 2, 4), run_in_background: bg });
  const callA = reply(s, uuidOf(u), toolUseBlock(s.toolUseId(), 'Bash', cmd(true)), 'tool_use');
  const err = `Error: ${sentence(t, 3, 6)}`;
  const resA = toolResult(s, callA, { content: err, toolUseResult: err, promptId, isError: true });
  const callB = reply(s, uuidOf(resA), toolUseBlock(s.toolUseId(), 'Bash', cmd('true')), 'tool_use');
  const textB = words(t, 6);
  const resB = toolResult(s, callB, { content: [textBlock(textB)], toolUseResult: [textBlock(textB)], promptId });
  const callC = reply(s, uuidOf(resB), toolUseBlock(s.toolUseId(), 'Bash', { command: `ls ${TRACKED}`, description: sentence(t, 2, 4) }), 'tool_use');
  const resC = toolResult(s, callC, { content: TRACKED, toolUseResult: bashResult(TRACKED), promptId });
  const done = reply(s, uuidOf(resC), textBlock(sentence(t, 6, 16)), 'end_turn', { stopSequence: '' });
  return caseOf({
    name: 'polymorphic',
    requirements: ['REQ-ING-008', 'REQ-ING-028'],
    purpose:
      'Polymorphic fields in each of their shapes: toolUseResult as a string, an array and an object; tool_result content as a string and an array; run_in_background as true and "true"; stop_sequence as null and as an empty string; message.content as a string and an array (7141-1 section 9.1, cc-polymorphic; E9).',
    expected:
      'Eight records whose values keep their source types: no string is coerced to a boolean (`run_in_background` "true" stays a string), a string `toolUseResult` stays a string, an array stays an array; `stop_sequence` null and empty string stay distinct. Roles: prompt `user`, tool calls and replies `assistant`, results `tool`.',
    records: [u, callA, resA, callB, resB, callC, resC, done],
  });
}

function unknownType(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/unknown-type' });
  const t = s.rng.fork('text');
  const u = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const future = {
    type: 'future-thing',
    futureField: sentence(t, 3, 6),
    horizon: { depth: 2, labels: ['alpha', 'beta'] },
    sessionId: s.sessionId,
    timestamp: s.now(),
  };
  const a = reply(s, uuidOf(u), textBlock(sentence(t, 6, 16)), 'end_turn');
  return caseOf({
    name: 'unknown-type',
    requirements: ['REQ-ING-007', 'REQ-ING-027', 'REQ-PRV-016'],
    purpose:
      'A record of a type no catalog lists (future-thing) with fields no catalog group names, between ordinary records of a Claude Code file (7141-1 section 9.1, cc-unknown-type; E18).',
    expected:
      'Three records. The first line routes the file to claude-code. The `future-thing` record is kind `unknown`, role `none`, natural key null, with every path of its value (`futureField`, `horizon.depth`, `horizon.labels[]`, `sessionId`, `timestamp`, `type`) listed as uninterpreted (REQ-PRV-016) and its bytes kept so it round-trips; the other two records map as usual.',
    notes: ['The future-thing record holds only sessionId among the envelope keys, so it is not a record shape for the guard and carries no cwd.'],
    records: [u, future, a],
  });
}

function tsInversion(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/ts-inversion', era: 'progress', slug: 'fixture-lorem-ipsum', startMs: 3_600_000 });
  const t = s.rng.fork('text');
  const u = s.user({ parentUuid: null, content: sentence(t) });
  const bashId = s.toolUseId();
  const bash = reply(s, uuidOf(u), toolUseBlock(bashId, 'Bash', { command: `ls ${TRACKED}`, description: sentence(t, 2, 4) }), 'tool_use');
  const progressMs = s.clockMs + 2000;
  const progress = s.progress({
    parentUuid: uuidOf(bash),
    data: {
      type: 'bash_progress',
      output: TRACKED,
      fullOutput: TRACKED,
      elapsedTimeSeconds: 2,
      totalLines: 1,
      totalBytes: TRACKED.length,
      taskId: s.rng.hex(9),
    },
    toolUseID: 'bash-progress-0',
    parentToolUseID: bashId,
    timestamp: isoAt(progressMs),
  });
  const result = toolResult(s, bash, { content: TRACKED, toolUseResult: bashResult(TRACKED), timestamp: isoAt(progressMs - 1500) });
  const done = reply(s, uuidOf(result), textBlock(sentence(t, 6, 16)), 'end_turn', { timestamp: isoAt(progressMs + 1000) });
  return caseOf({
    name: 'ts-inversion',
    requirements: ['REQ-UI-021'],
    purpose:
      'File order that differs from timestamp order: a progress record followed by the user tool_result whose timestamp is 1.5 s earlier (7141-1 section 9.1, cc-ts-inversion; E15, the most common inversion).',
    expected:
      'Five records in file order, never reordered; each primary timestamp is taken from its own record (REQ-ING-010), so the tool_result is earlier than the progress record before it and the inversion is flagged, not corrected. Harness version 2.1.56.',
    records: [u, bash, progress, result, done],
  });
}

function untimedBesideTimed(): CaseSpec {
  const s = new CcSession({ seed: 'claude-code/untimed-beside-timed', startMs: 60_000 });
  const t = s.rng.fork('text');
  const promptMs = s.clockMs;
  const u = s.user({ parentUuid: null, content: sentence(t), promptId: s.id('prompt-1') });
  const permission = { type: 'permission-mode', permissionMode: 'default', sessionId: s.sessionId };
  const date = attachment(s, uuidOf(u), { type: 'date', date: '2000-01-01' }, { rendered: sentence(t), timestamp: isoAt(promptMs - 2000) });
  const a = reply(s, uuidOf(date), textBlock(sentence(t, 6, 16)), 'end_turn');
  return caseOf({
    name: 'untimed-beside-timed',
    requirements: ['REQ-ING-010', 'REQ-UI-021', 'REQ-UI-113'],
    purpose:
      'An untimed permission-mode record between a timed prompt and a timed attachment that is 2 s earlier than the prompt (the user to attachment inversion of 7141-1 E15).',
    expected:
      'Four records in file order. The permission-mode record has no primary timestamp and takes none from its neighbours (REQ-ING-010); the attachment keeps its own earlier timestamp and the inversion against the prompt is flagged, not reordered (REQ-UI-021).',
    records: [u, permission, date, a],
  });
}

export const cases: CaseSpec[] = [
  minMain(),
  toolRoundtrip(),
  splitUsage(),
  metaRecords(),
  attachments(),
  systemSubtypes(),
  progressEra(),
  compaction(),
  polymorphic(),
  unknownType(),
  tsInversion(),
  untimedBesideTimed(),
];
