// One agent CLI chat, written blob by blob in the CLI's causal order: a
// TypeScript port of the research 7141-2 builder (`build_synthetic_store.py`
// v1.0, section 7 "Recipe") extended to the 2.x record graph (7141-20
// section 6.1). Structure comes from the research catalogs and the field
// numbers of the CLI's shipped descriptors, named as facts (D7141-053);
// every value is reserved (README rule 4): workspace paths under the
// fixture root, UUIDs from fixtureUuid, times from epochMs, text from the
// lorem vocabulary, hex and opaque strings from the case's Rng.

import { encode, type Field } from '../lib/protobuf.ts';
import { Rng } from '../lib/rng.ts';
import { epochMs, fixtureUuid, MARKER, MARKER_KEY, sentence, words } from '../lib/values.ts';
import { tinyJpeg } from './jpeg.ts';
import { BlobStore, pb } from './store.ts';
import { timestampTag } from './time.ts';

/** The CLI builds the research distinguishes: 1.x 2026-05 and 2026-11 (7141-2), and 2.x (7141-20). */
export type Format = '2026-05' | '2026-11' | '2x';
export type ToolKind = 'shell-ok' | 'shell-rejected' | 'edit' | 'read-failed';

/** Synthetic model names (no real model id is copied). */
export const MODEL = 'fixture-model';
export const THINKING_MODEL = 'fixture-model-thinking';

export interface ChatOptions {
  format: Format;
  /** `cursor-cli/<case>`: the seed of the Rng and of every fixture UUID. */
  seed: string;
  /** Absolute workspace path under the fixture root. */
  cwd: string;
  /** Time-zone name written in root field 27 (`conversation_started_time_zone`). */
  zone: string;
  /** Whole-hour UTC offset of the prompt `<timestamp>` tag. */
  offsetHours: number;
  /** Chat creation, ms after the fixed epoch. */
  startMs: number;
}

export interface TurnOptions {
  tools?: ToolKind[];
  image?: boolean;
  todo?: boolean;
  /** Store a file snapshot (raw text blob) under root fields 15 and 18, as the 2026-05 build does. */
  snapshotFile?: boolean;
  /** The typed prompt; a lorem sentence by default. */
  prompt?: string;
  /** The final assistant text; a lorem sentence by default. */
  finalText?: string;
  /** Extra UserMessage fields, appended after the known ones. */
  promptExtra?: Field[];
  /** Extra ThinkingMessage fields, appended after the known ones. */
  thinkingExtra?: Field[];
  /** Extra keys on the final assistant JSON message. */
  finalExtra?: Record<string, unknown>;
  /** Cut the assistant-text step blob three bytes short, inside its last field. */
  truncateTextStep?: boolean;
}

/** One line of a plain transcript (7141-2 section 2; 7141-20 section 6.3), marker inside `message`. */
export interface TranscriptLine {
  role: 'user' | 'assistant';
  message: Record<string, unknown>;
}

export interface TurnRecord {
  requestId: string;
  messageId: string;
  prompt: string;
  promptBlob: string;
  /** The JSON messages of the turn, in conversation order. */
  messages: string[];
  /** The tool-result JSON messages of the turn. */
  toolResults: string[];
  /** The final turn record. */
  turn: string;
  /** Instant of the prompt submit and of the turn end, ms after the fixed epoch. */
  submitMs: number;
  endMs: number;
}

interface ToolSpec {
  oneof: number;
  body: Field[];
  name: string;
  args: Record<string, unknown>;
  result: string;
  highLevel: Record<string, unknown>;
  transcriptInput: Record<string, unknown>;
}

export class Chat {
  readonly store = new BlobStore();
  readonly o: ChatOptions;
  readonly rng: Rng;
  /** agentId (1.x) or sessionId (2.x). */
  readonly id: string;
  readonly title: string;
  readonly createdMs: number;
  /** Root field 26 `conversation_started_timestamp_ms`, constant across snapshots. */
  readonly startedMs: number;
  readonly turns: TurnRecord[] = [];
  readonly transcript: TranscriptLine[] = [];
  readonly prompts: string[] = [];
  /** Extra root fields, appended to every snapshot after the known ones. */
  extraState: Field[] = [];
  readonly system: string;
  readonly context: string;
  #messages: string[] = [];
  #turnRefs: string[] = [];
  #todos: string[] = [];
  #fileStates: [string, string][] = [];
  #readPaths: string[] = [];
  #userMessageIds: string[] = [];
  #summary: string | null = null;
  #archives: string[] = [];
  #selfSummaryCount = 0;
  #states: string[] = [];
  #ms: number;
  #us: Rng;

  constructor(o: ChatOptions) {
    this.o = o;
    this.rng = new Rng(o.seed);
    this.#us = this.rng.fork('microseconds');
    this.id = fixtureUuid(o.seed, this.is2x ? 'session' : 'agent');
    this.title = sentence(this.rng.fork('title'), 2, 4);
    this.createdMs = o.startMs;
    this.startedMs = o.startMs + 60_000;
    this.#ms = this.startedMs;
    const sys = sentence(this.rng.fork('system'), 6, 10);
    if (this.is2x) {
      const fp = this.rng.fork('fingerprint');
      this.system = this.store.json(
        {
          role: 'system',
          content: sys,
          providerOptions: {
            cursor: {
              systemPromptFingerprint: { content: fp.hex(8), mode: fp.hex(8), model: fp.hex(8), agentType: fp.hex(8), toolNames: fp.hex(8) },
              requestContextCompleteness: { rules: true, env: true },
              userInfoSummarizationEpoch: 0,
            },
          },
        },
        'system message',
      );
      this.context = this.store.json({ role: 'user', content: `<user_info>\nOS: fixture\nWorkspace: ${o.cwd}\n</user_info>` }, 'context user message');
    } else {
      this.system = this.store.json({ role: 'system', content: sys }, 'system message');
      this.context = this.store.json(
        {
          role: 'user',
          content: `<user_info>\nOS: fixture\nWorkspace: ${o.cwd}\n</user_info>`,
          providerOptions: { cursor: { requestContextCompleteness: { rules: true, env: true } } },
        },
        'context user message',
      );
    }
    this.#messages.push(this.system, this.context);
    this.snapshot('state snapshot 0');
  }

  get is2x(): boolean {
    return this.o.format === '2x';
  }

  /** 2026-11 and 2.x: ms times on prompts and steps (7141-2 section 1 item 8). */
  get timed(): boolean {
    return this.o.format !== '2026-05';
  }

  /** The latest root: the last state snapshot. */
  get root(): string {
    return this.#states[this.#states.length - 1];
  }

  get nowMs(): number {
    return this.#ms;
  }

  /** The current root field 1: message refs in conversation order. */
  get messages(): readonly string[] {
    return this.#messages;
  }

  #tick(ms: number): number {
    this.#ms += ms;
    return this.#ms;
  }

  /** The same instant in microseconds, with sub-millisecond digits from the seed (7141-20 section 6.1). */
  us(ms: number): number {
    return epochMs(ms) * 1000 + this.#us.int(1000);
  }

  #tokenDetails(): Field[] {
    const used = 1000 + 250 * this.#messages.length;
    const category = [pb.str(1, 'conversation'), pb.str(2, 'Conversation'), pb.int(3, used), pb.int(4, used * 4)];
    return [pb.int(1, used), pb.int(2, 200_000), pb.msg(3, [pb.int(1, used), pb.int(2, 200_000), pb.msg(3, category)])];
  }

  /** Writes a `ConversationStateStructure` snapshot of the current lists (7141-2 section 4.3). */
  snapshot(label: string): string {
    const f: Field[] = [];
    for (const m of this.#messages) f.push(pb.ref(1, m));
    for (const t of this.#todos) f.push(pb.ref(3, t));
    f.push(pb.msg(5, this.#tokenDetails()));
    if (this.#summary !== null) f.push(pb.ref(6, this.#summary));
    for (const t of this.#turnRefs) f.push(pb.ref(8, t));
    f.push(pb.str(9, `file://${this.o.cwd}`), pb.int(10, 1));
    for (const a of this.#archives) f.push(pb.ref(11, a));
    for (const [p, ref] of this.#fileStates) f.push(pb.msg(15, [pb.str(1, p), pb.msg(2, [pb.ref(1, ref)])]));
    if (this.#selfSummaryCount > 0) f.push(pb.int(17, this.#selfSummaryCount));
    for (const p of this.#readPaths) f.push(pb.str(18, p));
    if (this.timed) f.push(pb.msg(21, [pb.str(1, this.o.cwd), pb.str(2, 'main')]));
    f.push(pb.str(22, this.is2x ? 'ide' : 'cli'), pb.int(26, epochMs(this.startedMs)), pb.str(27, this.o.zone));
    if (this.timed) {
      for (const id of this.#userMessageIds) f.push(pb.str(38, id));
      f.push(pb.int(39, 0), pb.int(46, 1));
    }
    if (this.is2x) {
      f.push(
        pb.msg(52, [
          pb.str(1, fixtureUuid(this.o.seed, 'root-field-52')),
          pb.int(2, 2),
          pb.int(3, epochMs(this.createdMs)),
          pb.int(4, epochMs(this.#ms)),
          pb.int(5, 1),
          pb.int(1000, this.us(this.createdMs)),
          pb.int(1001, this.us(this.#ms)),
        ]),
      );
    }
    f.push(...this.extraState);
    const id = this.store.proto(f, label);
    this.#states.push(id);
    return id;
  }

  #toolSpec(kind: ToolKind, callId: string, r: Rng): ToolSpec {
    const cwd = this.o.cwd;
    if (kind === 'shell-ok' || kind === 'shell-rejected') {
      const ok = kind === 'shell-ok';
      const command = ok ? 'ls' : `touch ${words(r, 1)}.txt`;
      const description = sentence(r, 2, 4);
      const args = [pb.str(1, command), pb.str(2, cwd), pb.int(3, 30_000), pb.str(4, callId)];
      if (ok) {
        const stdout = `${words(r, 1)}.txt\n`;
        const success = [pb.str(1, command), pb.str(2, cwd), pb.int(3, 0), pb.str(5, stdout), pb.int(7, 1234), pb.int(13, 12)];
        return {
          oneof: 1,
          body: [pb.msg(1, args), pb.msg(2, [pb.msg(1, success), pb.int(102, 0)]), pb.str(3, description)],
          name: 'Shell',
          args: { command },
          result: stdout.trimEnd(),
          highLevel: { output: { success: { exitCode: 0, executionTime: 1234, localExecutionTimeMs: 12 }, isBackground: false }, isError: false },
          transcriptInput: { command, description },
        };
      }
      const reason = sentence(r, 3, 6);
      return {
        oneof: 1,
        body: [pb.msg(1, args), pb.msg(2, [pb.msg(4, [pb.str(1, command), pb.str(2, cwd), pb.str(3, reason)])]), pb.str(3, description)],
        name: 'Shell',
        args: { command },
        result: reason,
        highLevel: { output: { rejected: { command, workingDirectory: cwd, reason } }, isError: true },
        transcriptInput: { command, description },
      };
    }
    if (kind === 'edit') {
      const file = `${cwd}/${words(r, 1)}.txt`;
      const lines = [sentence(r), sentence(r), sentence(r)];
      const before = `${lines[0]}\n${lines[1]}\n`;
      const after = `${before}${lines[2]}\n`;
      const diff = `@@ -1,2 +1,3 @@\n ${lines[0]}\n ${lines[1]}\n+${lines[2]}\n`;
      const message = sentence(r, 2, 4);
      this.#fileStates.push([file, this.store.text(after, 'text file snapshot after the edit')]);
      const success = [pb.str(1, file), pb.int(3, 1), pb.int(4, 0), pb.str(5, diff), pb.str(6, before), pb.str(7, after), pb.str(8, message)];
      return {
        oneof: 12,
        body: [pb.msg(1, [pb.str(1, file)]), pb.msg(2, [pb.msg(1, success)])],
        name: 'Edit',
        args: { path: file },
        result: message,
        highLevel: {
          output: { success: { path: file, linesAdded: 1, linesRemoved: 0, diffString: diff, beforeFullFileContent: before, afterFullFileContent: after } },
          isError: false,
        },
        transcriptInput: { path: file },
      };
    }
    const file = `${cwd}/${words(r, 1)}.txt`;
    const error = sentence(r, 3, 5);
    return {
      oneof: 8,
      body: [pb.msg(1, [pb.str(1, file), pb.str(2, callId)]), pb.msg(2, [pb.msg(2, [pb.str(1, error)])])],
      name: 'Read',
      args: { path: file },
      result: error,
      highLevel: { output: { error: { errorMessage: error } }, isError: true },
      transcriptInput: { path: file },
    };
  }

  /** One user turn: prompt, thinking, tool calls, assistant text, turn records and the closing snapshot. */
  turn(t: TurnOptions = {}): TurnRecord {
    const n = this.turns.length;
    const r = this.rng.fork(`turn-${n}`);
    const label = (what: string): string => `${what} (turn ${n + 1})`;
    const before = this.root;
    const prompt = t.prompt ?? sentence(r.fork('prompt'));
    const messageId = fixtureUuid(this.o.seed, `turn-${n}/user-message`);
    const requestId = fixtureUuid(this.o.seed, `turn-${n}/request`);
    const submit = this.#tick(n === 0 ? 36 : 30_000);
    let msgNo = 0;
    const nextId = (): string => String(++msgNo);
    const turnMessages: string[] = [];
    const toolResults: string[] = [];
    const providerId = (): Record<string, unknown> =>
      this.is2x ? { providerOptions: { cursor: { modelProviderMessageId: `msg_${r.fork(`provider-${msgNo}`).hex(24)}` } } } : {};

    // The prompt: an attachment first (it is referenced), then the UserMessage and its JSON message.
    let selected: Field = pb.raw(3, Buffer.alloc(0));
    const imageParts: Record<string, unknown>[] = [];
    if (t.image === true) {
      const jpeg = tinyJpeg();
      const imageId = this.store.binary(jpeg, label('JPEG attachment'));
      selected = pb.msg(3, [pb.msg(1, [pb.ref(1, imageId), pb.str(2, fixtureUuid(this.o.seed, `turn-${n}/image`)), pb.str(7, 'image/jpeg')])]);
      imageParts.push({ type: 'image', image: { __type: 'Uint8Array', hex: jpeg.toString('hex') }, mimeType: 'image/jpeg' });
    }
    const um: Field[] = [pb.str(1, prompt), pb.str(2, messageId), selected, pb.int(4, 1), pb.ref(10, before)];
    if (this.timed) {
      um.push(pb.int(25, epochMs(submit)), pb.int(26, epochMs(submit)));
      if (this.is2x) {
        const u = this.us(submit);
        um.push(pb.int(1003, u), pb.int(1004, u));
      }
    } else um.push(pb.str(17, messageId));
    um.push(...(t.promptExtra ?? []));
    const promptBlob = this.store.proto(um, label('UserMessage'));
    this.#userMessageIds.push(messageId);
    this.prompts.push(prompt);
    const text = this.is2x ? prompt : `<timestamp>${timestampTag(epochMs(submit), this.o.offsetHours)}</timestamp>\n<user_query>${prompt}</user_query>`;
    const userJson = this.store.json(
      { role: 'user', content: [{ type: 'text', text }, ...imageParts], providerOptions: { cursor: { requestId } } },
      label('user message'),
    );
    turnMessages.push(userJson);
    this.transcript.push({ role: 'user', message: { content: [{ type: 'text', text: prompt }], [MARKER_KEY]: MARKER } });

    const steps: string[] = [];
    let turnBlob = '';
    const writeTurn = (what: string): void => {
      const tf: Field[] = [pb.ref(1, promptBlob), ...steps.map((s) => pb.ref(2, s)), pb.str(3, requestId)];
      if (this.is2x) {
        const names = ['Shell', 'Read', 'Glob'];
        tf.push(pb.int(5, names.length), ...names.map((x) => pb.str(9, x)), pb.str(10, messageId), pb.str(1000, r.fork('turn-field-1000').hex(180)));
      } else tf.push(pb.str(4, r.fork('encrypted-model').bytes(231).toString('base64').slice(0, 307)));
      turnBlob = this.store.proto([pb.msg(1, tf)], label(`turn record, ${what}`));
    };

    // Thinking (ConversationStep 3).
    const thought = sentence(r.fork('thinking'));
    const thinkStart = this.#tick(400);
    const thinkEnd = this.#tick(1500);
    const th: Field[] = [pb.str(1, thought), pb.int(2, thinkEnd - thinkStart)];
    if (this.timed) th.push(pb.int(3, epochMs(thinkStart)), pb.int(4, epochMs(thinkEnd)));
    if (this.is2x) th.push(pb.int(1000, this.us(thinkStart)), pb.int(1001, this.us(thinkEnd)));
    th.push(...(t.thinkingExtra ?? []));
    steps.push(this.store.proto([pb.msg(3, th)], label('thinking step')));
    writeTurn('after the thinking step');

    // Tool calls (ConversationStep 2), each with its JSON tool-call and tool-result messages.
    (t.tools ?? []).forEach((kind, j) => {
      const tr = r.fork(`tool-${j}`);
      const callId = `toolu_${tr.hex(24)}`;
      const spec = this.#toolSpec(kind, callId, tr);
      const start = this.#tick(100);
      const end = this.#tick(300);
      const call: Field[] = [pb.msg(spec.oneof, spec.body)];
      if (this.timed) call.push(pb.str(57, callId), pb.int(59, epochMs(start)), pb.int(60, epochMs(end)));
      if (this.is2x) call.push(pb.int(1005, this.us(start)), pb.int(1006, this.us(end)));
      steps.push(this.store.proto([pb.msg(2, call)], label(`tool step, ${spec.name}`)));
      const asst = this.store.json(
        {
          role: 'assistant',
          id: nextId(),
          content: [
            {
              type: 'reasoning',
              text: thought,
              signature: tr.fork('signature').bytes(24).toString('base64'),
              providerOptions: { cursor: { modelName: THINKING_MODEL } },
            },
            { type: 'tool-call', toolCallId: callId, toolName: spec.name, args: spec.args },
          ],
          ...providerId(),
        },
        label(`assistant message, ${spec.name} call`),
      );
      const result = this.store.json(
        {
          role: 'tool',
          id: nextId(),
          content: [{ type: 'tool-result', toolCallId: callId, toolName: spec.name, result: spec.result }],
          providerOptions: { cursor: { highLevelToolCallResult: spec.highLevel } },
        },
        label(`tool message, ${spec.name} result`),
      );
      turnMessages.push(asst, result);
      toolResults.push(result);
      this.transcript.push({
        role: 'assistant',
        message: { content: [{ type: 'tool_use', name: spec.name, id: callId, input: spec.transcriptInput }], [MARKER_KEY]: MARKER },
      });
      writeTurn(`after the ${spec.name} step`);
    });

    if (t.snapshotFile === true) {
      const file = `${this.o.cwd}/${words(r.fork('snapshot-name'), 1)}.md`;
      const content = `# ${words(r.fork('snapshot'), 3)}\n${sentence(r.fork('snapshot-body'))}\n`;
      this.#fileStates.push([file, this.store.text(content, label('text file snapshot'))]);
      this.#readPaths.push(file);
    }

    // Assistant text (ConversationStep 1) and the final assistant message.
    const finalText = t.finalText ?? sentence(r.fork('final'));
    const textStart = this.#tick(50);
    const textEnd = this.#tick(50);
    const am: Field[] = [pb.str(1, finalText)];
    if (this.timed) am.push(pb.int(2, epochMs(textStart)), pb.int(3, epochMs(textEnd)));
    if (this.is2x) am.push(pb.int(1000, this.us(textStart)), pb.int(1001, this.us(textEnd)));
    const textStep = encode([pb.msg(1, am)]);
    steps.push(
      t.truncateTextStep === true
        ? this.store.put(textStep.subarray(0, textStep.length - 3), 'protobuf', label('assistant-text step cut inside its last field'))
        : this.store.put(textStep, 'protobuf', label('assistant-text step')),
    );
    const final = this.store.json(
      { role: 'assistant', id: nextId(), content: [{ type: 'text', text: finalText }], ...providerId(), ...(t.finalExtra ?? {}) },
      label('final assistant message'),
    );
    turnMessages.push(final);
    this.transcript.push({ role: 'assistant', message: { content: [{ type: 'text', text: finalText }], [MARKER_KEY]: MARKER } });

    if (t.todo === true) {
      const tr = r.fork('todo');
      const created = epochMs(thinkEnd);
      this.#todos.push(
        this.store.proto(
          [pb.str(1, `todo-${tr.hex(8)}`), pb.str(2, sentence(tr, 2, 4)), pb.int(3, 3), pb.int(4, created), pb.int(5, epochMs(textEnd))],
          label('TodoItem, COMPLETED'),
        ),
      );
    }
    writeTurn('final');
    this.#messages.push(...turnMessages);
    this.#turnRefs.push(turnBlob);
    const rec: TurnRecord = {
      requestId,
      messageId,
      prompt,
      promptBlob,
      messages: turnMessages,
      toolResults,
      turn: turnBlob,
      submitMs: submit,
      endMs: this.#ms,
    };
    this.turns.push(rec);
    this.snapshot(label('state snapshot'));
    return rec;
  }

  /**
   * A context compaction: the first turn's messages leave the root, kept in a
   * `ConversationSummaryArchive` (field 11) beside a `ConversationSummary`
   * (field 6) and a summary message (7141-2 sections 4.2, 4.3 and 7).
   */
  compact(): void {
    const dropped = this.turns[0].messages;
    const r = this.rng.fork('compaction');
    const text = sentence(r, 8, 14);
    const summaryMessage = this.store.json(
      { role: 'user', content: `<conversation_summary>\n${text}\n</conversation_summary>` },
      'summary message (compaction)',
    );
    this.#summary = this.store.proto([pb.str(1, text)], 'ConversationSummary (compaction)');
    this.#archives.push(
      this.store.proto(
        [...dropped.map((id) => pb.ref(1, id)), pb.str(2, text), pb.int(3, 2), pb.ref(4, summaryMessage)],
        'ConversationSummaryArchive (compaction)',
      ),
    );
    this.#messages = [
      this.system,
      this.context,
      summaryMessage,
      ...this.#messages.filter((id) => id !== this.system && id !== this.context && !dropped.includes(id)),
    ];
    this.#selfSummaryCount += 1;
    this.#tick(5_000);
    this.snapshot('state snapshot after compaction');
  }

  /** Agent CLI 1.x `meta` row 0 (7141-2 section 3.1). */
  meta1x(extra: Record<string, unknown> = {}): Record<string, unknown> {
    const m: Record<string, unknown> = {
      agentId: this.id,
      latestRootBlobId: this.root,
      name: this.title,
      mode: 'default',
      isRunEverything: false,
      createdAt: epochMs(this.createdMs),
    };
    if (this.turns.length > 1) m.lastUsedModel = MODEL;
    return { ...m, ...extra };
  }

  /** Agent CLI 1.x `meta.json` of the 2026-11 build (7141-2 section 2). */
  metaJson1x(): Record<string, unknown> {
    return {
      schemaVersion: 1,
      createdAtMs: epochMs(this.createdMs),
      updatedAtMs: epochMs(this.#ms),
      hasConversation: true,
      title: this.title,
      cwd: this.o.cwd,
    };
  }
}
