// One synthetic Antigravity conversation and its two on-disk forms: the
// `conversations/<cascade_id>.db` SQLite set (as SQL text, built at test time)
// and the plain transcript lines of `transcript.jsonl` and
// `transcript_full.jsonl`. Structure from research 7141-17 sections 6.1 to 6.3
// and 8.6 (tables, columns, enum numbers, protobuf field numbers: facts); every
// value comes from the seed or the reserved values (fixtures/synthetic/README.md
// rules 3 and 4).

import { encode, sqlBlob, sqlText, type Field } from '../lib/protobuf.ts';
import type { Rng } from '../lib/rng.ts';
import { EPOCH_MS, fixturePath, fixtureUuid, MARKER, MARKER_KEY, sentence, words } from '../lib/values.ts';

/** Step types the CLI writes (7141-17 section 6.1). */
export const STEP_TYPE = {
  USER_INPUT: 14,
  PLANNER_RESPONSE: 15,
  ERROR_MESSAGE: 17,
  SYSTEM_MESSAGE: 101,
  GENERIC: 132,
} as const;
export type StepTypeName = keyof typeof STEP_TYPE;

/** Step status (7141-17 section 6.1). */
export const STATUS = { DONE: 3, ERROR: 7 } as const;
export type StatusName = keyof typeof STATUS;

/** Step source, `metadata` field 3 (7141-17 section 6.2). */
export const SOURCE = { MODEL: 2, USER_EXPLICIT: 4, SYSTEM: 5 } as const;
export type SourceName = keyof typeof SOURCE;

/** `trajectory_meta.trajectory_type` and `source` as the CLI writes them (7141-17 section 6.1). */
export const TRAJECTORY_TYPE = 4;
export const CLI_SOURCE = 17;

/** Synthetic model ids: the generator's, and the one transcript lines name. */
export const MODEL_ID = 'viewsesh-fixture-model';
export const MODEL_NAME = 'viewsesh-fixture-model-high';

/** Per-type payload fields of `step_payload` (7141-17 section 6.2, inferred there by count). */
const PAYLOAD_FIELD: Partial<Record<StepTypeName, number>> = {
  USER_INPUT: 19,
  PLANNER_RESPONSE: 20,
  GENERIC: 140,
};

export type ArgValue = string | number | boolean;

export interface ToolCall {
  name: string;
  /** PascalCase arguments, then `toolSummary` (7141-17 section 6.3). */
  args: Record<string, ArgValue>;
}

export interface Usage {
  input: number;
  output: number;
  cacheRead: number;
  thinking: number;
  responseId: string;
}

export interface Step {
  idx: number;
  turn: number;
  type: StepTypeName;
  status: StatusName;
  /** Unix seconds and nanoseconds of `metadata` field 1. */
  seconds: number;
  nanos: number;
  content?: string;
  error?: string;
  toolCalls?: ToolCall[];
  usage?: Usage;
  /** Non-standard metadata field 3 enum number for unknown-role fixtures (REQ-ING-007). */
  sourceCodeOverride?: number;
  /** Non-standard plain-transcript `source` name for unknown-role fixtures (REQ-ING-007). */
  sourceNameOverride?: string;
}

export type Tool = 'write_file' | 'run_command' | 'read_file' | 'edit_file';

/** One beat of a conversation script; each makes one step. */
export type Beat =
  | { kind: 'user' }
  | { kind: 'call'; tool: Tool }
  | { kind: 'result'; failed?: boolean }
  | { kind: 'reply' }
  | { kind: 'transient' }
  | { kind: 'resume' };

/**
 * The 7141-17 section 8.6 shape in one conversation of two turns: a tool call
 * and its result, a transient API error before the next model call, a failed
 * tool step, a reply; then a resumed turn (USER_INPUT, SYSTEM_MESSAGE), an
 * edit and a reply.
 */
export const FULL_SCRIPT: Beat[] = [
  { kind: 'user' },
  { kind: 'call', tool: 'write_file' },
  { kind: 'result' },
  { kind: 'transient' },
  { kind: 'call', tool: 'run_command' },
  { kind: 'result' },
  { kind: 'call', tool: 'read_file' },
  { kind: 'result', failed: true },
  { kind: 'reply' },
  { kind: 'user' },
  { kind: 'resume' },
  { kind: 'call', tool: 'edit_file' },
  { kind: 'result' },
  { kind: 'reply' },
];

/** One turn: a tool call, its result and a reply. */
export const SHORT_SCRIPT: Beat[] = [{ kind: 'user' }, { kind: 'call', tool: 'run_command' }, { kind: 'result' }, { kind: 'reply' }];

export function sourceOf(type: StepTypeName): SourceName {
  if (type === 'USER_INPUT') return 'USER_EXPLICIT';
  if (type === 'PLANNER_RESPONSE' || type === 'GENERIC') return 'MODEL';
  return 'SYSTEM';
}

function toolArgs(rng: Rng, tool: Tool): Record<string, ArgValue> {
  const file = fixturePath('project', `${words(rng, 1)}.txt`);
  switch (tool) {
    case 'write_file':
      return { Path: file, Content: sentence(rng), Overwrite: false, toolSummary: words(rng, 3) };
    case 'run_command':
      return { CommandLine: `echo ${words(rng, 2)}`, WaitMsBeforeAsync: rng.range(1, 20) * 100, toolSummary: words(rng, 3) };
    case 'read_file':
      return { Path: file, toolSummary: words(rng, 3) };
    case 'edit_file':
      return { Path: file, Target: words(rng, 2), Replacement: words(rng, 2), toolSummary: words(rng, 3) };
  }
}

/** The steps of a script, timed from `startMs` after the fixed epoch. */
export function makeSteps(rng: Rng, script: Beat[], startMs: number): Step[] {
  const steps: Step[] = [];
  let seconds = Math.floor((EPOCH_MS + startMs) / 1000);
  let turn = -1;
  script.forEach((beat, idx) => {
    seconds += beat.kind === 'user' && turn >= 0 ? rng.range(600, 1800) : rng.range(1, 30);
    const base = { idx, nanos: rng.int(1_000_000_000) };
    if (beat.kind === 'user') {
      turn += 1;
      steps.push({ ...base, turn, seconds, type: 'USER_INPUT', status: 'DONE', content: sentence(rng) });
    } else if (beat.kind === 'call' || beat.kind === 'reply') {
      const usage: Usage = {
        input: rng.range(1000, 9000),
        output: rng.range(10, 900),
        cacheRead: rng.range(0, 8000),
        thinking: rng.range(0, 400),
        responseId: rng.hex(32),
      };
      const step: Step = { ...base, turn, seconds, type: 'PLANNER_RESPONSE', status: 'DONE', usage };
      if (beat.kind === 'call') step.toolCalls = [{ name: beat.tool, args: toolArgs(rng, beat.tool) }];
      else step.content = sentence(rng, 6, 16);
      steps.push(step);
    } else if (beat.kind === 'result') {
      const step: Step = { ...base, turn, seconds, type: 'GENERIC', status: beat.failed === true ? 'ERROR' : 'DONE' };
      if (beat.failed === true) step.error = sentence(rng);
      else step.content = sentence(rng);
      steps.push(step);
    } else if (beat.kind === 'transient') {
      steps.push({ ...base, turn, seconds, type: 'ERROR_MESSAGE', status: 'DONE', error: sentence(rng) });
    } else {
      steps.push({ ...base, turn, seconds, type: 'SYSTEM_MESSAGE', status: 'DONE', content: sentence(rng) });
    }
  });
  return steps;
}

/** RFC 3339 in UTC with seconds precision and `Z`, as `created_at` is written (7141-17 section 6.3). */
export function secondsIso(seconds: number): string {
  return `${new Date(seconds * 1000).toISOString().slice(0, 19)}Z`;
}

/**
 * One plain transcript line (7141-17 section 6.3). `typed` keeps tool
 * arguments with their JSON types (`transcript_full.jsonl`); otherwise every
 * argument is a string (`transcript.jsonl`). The marker key is the last key.
 */
export function transcriptLine(s: Step, typed: boolean): Record<string, unknown> {
  const line: Record<string, unknown> = {
    step_index: s.idx,
    source: s.sourceNameOverride ?? sourceOf(s.type),
    type: s.type,
    status: s.status,
    created_at: secondsIso(s.seconds),
  };
  if (s.content !== undefined) line.content = s.content;
  if (s.error !== undefined) line.error = s.error;
  if (s.toolCalls !== undefined) {
    line.tool_calls = s.toolCalls.map((c) => ({
      name: c.name,
      args: typed ? { ...c.args } : Object.fromEntries(Object.entries(c.args).map(([k, v]) => [k, String(v)])),
    }));
  }
  if (s.usage !== undefined) {
    line.model = MODEL_NAME;
    line.input_tokens = s.usage.input;
    line.output_tokens = s.usage.output;
    line.cache_read_tokens = s.usage.cacheRead;
  }
  line[MARKER_KEY] = MARKER;
  return line;
}

function timestamp(seconds: number, nanos: number): Field[] {
  return [
    { no: 1, varint: seconds },
    { no: 2, varint: nanos },
  ];
}

/** `steps.metadata` (7141-17 section 6.2): created_at, source, usage on model calls, an execution id. */
function metadataFields(seed: string, s: Step): Field[] {
  const fields: Field[] = [
    { no: 1, message: timestamp(s.seconds, s.nanos) },
    { no: 3, varint: s.sourceCodeOverride ?? SOURCE[sourceOf(s.type)] },
  ];
  if (s.usage !== undefined) {
    fields.push({
      no: 9,
      message: [
        { no: 2, varint: s.usage.input },
        { no: 3, varint: s.usage.output },
        { no: 5, varint: s.usage.cacheRead },
        { no: 7, bytes: s.usage.responseId },
        { no: 9, varint: s.usage.thinking },
      ],
    });
  }
  fields.push({ no: 12, bytes: fixtureUuid(seed, `step-${s.idx}-execution`) });
  return fields;
}

/** The text a step shows: its content, else its error, else its tool's name. */
function visibleText(s: Step): string {
  return s.content ?? s.error ?? (s.toolCalls ?? []).map((c) => c.name).join(' ');
}

/** `steps.step_payload`: field 1 type, 4 status, 5 the metadata, then a per-type payload (7141-17 section 6.2). */
function payloadFields(seed: string, s: Step): Field[] {
  const fields: Field[] = [
    { no: 1, varint: STEP_TYPE[s.type] },
    { no: 4, varint: STATUS[s.status] },
    { no: 5, message: metadataFields(seed, s) },
  ];
  const per = PAYLOAD_FIELD[s.type];
  if (per !== undefined) fields.push({ no: per, message: [{ no: 1, bytes: visibleText(s) }] });
  return fields;
}

/** The DDL of 7141-17 section 6.1, statement by statement (schema facts). */
const DDL: { table: string; sql: string }[] = [
  {
    table: 'trajectory_meta',
    sql: 'CREATE TABLE `trajectory_meta` (`trajectory_id` text,`cascade_id` text,`trajectory_type` integer,`source` integer,PRIMARY KEY (`trajectory_id`))',
  },
  {
    table: 'steps',
    sql: 'CREATE TABLE `steps` (`idx` integer,`step_type` integer NOT NULL DEFAULT 0,`status` integer NOT NULL DEFAULT 0,`has_subtrajectory` numeric NOT NULL DEFAULT false,`metadata` blob,`error_details` blob,`permissions` blob,`task_details` blob,`render_info` blob,`step_payload` blob,`step_format` integer NOT NULL DEFAULT 0,PRIMARY KEY (`idx`))',
  },
  { table: 'gen_metadata', sql: 'CREATE TABLE `gen_metadata` (`idx` integer,`data` blob,`size` integer NOT NULL DEFAULT 0,PRIMARY KEY (`idx`))' },
  { table: 'executor_metadata', sql: 'CREATE TABLE `executor_metadata` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))' },
  { table: 'parent_references', sql: 'CREATE TABLE `parent_references` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))' },
  {
    table: 'trajectory_metadata_blob',
    sql: 'CREATE TABLE `trajectory_metadata_blob` (`id` text DEFAULT "main",`data` blob,PRIMARY KEY (`id`))',
  },
  { table: 'battle_mode_infos', sql: 'CREATE TABLE `battle_mode_infos` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))' },
  { table: 'steps', sql: 'CREATE INDEX `idx_steps_status` ON `steps`(`status`)' },
  { table: 'steps', sql: 'CREATE INDEX `idx_steps_step_type` ON `steps`(`step_type`)' },
];

export interface ExtraTable {
  /** A table no adapter knows (RFC-0003 test plan: a set with an extra table). */
  name: string;
  rows: { key: string; value: Buffer }[];
}

export interface SetOptions {
  /** Leave out the required `steps` table and its indexes (REQ-ING-005). */
  omitSteps?: boolean;
  extra?: ExtraTable;
  /** Override `trajectory_meta` rows (empty, blank cascade_id, or multiple rows; REQ-ING-024). */
  trajectoryMetaRows?: { trajectoryId: string; cascadeId: string }[];
}

/**
 * The SQL source of one `conversations/<cascade_id>.db` set: the pragmas the
 * CLI's files show (page size 32768, WAL, `user_version` 1), the DDL, and one
 * row per step, model call and turn.
 */
export function conversationSql(rng: Rng, seed: string, cascadeId: string, steps: Step[], opts: SetOptions = {}): string {
  const trajectoryId = fixtureUuid(seed, 'trajectory');
  const out: string[] = [
    '-- Synthetic Antigravity conversation set (viewsesh-synthetic-fixture), written by',
    '-- fixtures/synthetic/generators/antigravity.ts: never edit it by hand. It is built',
    '-- into the SQLite file named without .sql at test time (fixtures/synthetic/README.md',
    '-- rule 5). Tables and columns: research 7141-17 section 6.1. No value comes from a',
    '-- real session.',
    'PRAGMA page_size = 32768;',
    'PRAGMA journal_mode = WAL;',
    'PRAGMA user_version = 1;',
  ];
  for (const d of DDL) if (!(opts.omitSteps === true && d.table === 'steps')) out.push(`${d.sql};`);
  if (opts.extra !== undefined) {
    out.push(`CREATE TABLE \`${opts.extra.name}\` (\`key\` text,\`value\` blob,PRIMARY KEY (\`key\`));`);
  }
  const metaRows = opts.trajectoryMetaRows ?? [{ trajectoryId, cascadeId }];
  for (const m of metaRows) {
    out.push(`INSERT INTO \`trajectory_meta\` VALUES (${sqlText(m.trajectoryId)}, ${sqlText(m.cascadeId)}, ${TRAJECTORY_TYPE}, ${CLI_SOURCE});`);
  }
  if (opts.omitSteps !== true) {
    for (const s of steps) {
      const metadata = encode(metadataFields(seed, s));
      const errorDetails =
        s.status === 'ERROR'
          ? sqlBlob(
              encode([
                { no: 2, bytes: words(rng, 3) },
                { no: 3, bytes: s.error ?? words(rng, 4) },
              ]),
            )
          : 'NULL';
      const values = [
        s.idx,
        STEP_TYPE[s.type],
        STATUS[s.status],
        0,
        sqlBlob(metadata),
        errorDetails,
        'NULL',
        'NULL',
        'NULL',
        sqlBlob(encode(payloadFields(seed, s))),
        0,
      ];
      out.push(`INSERT INTO \`steps\` VALUES (${values.join(', ')});`);
    }
  }
  const turnIds = new Map<number, string>();
  for (const s of steps) if (!turnIds.has(s.turn)) turnIds.set(s.turn, fixtureUuid(seed, `turn-${s.turn}`));
  steps
    .filter((s) => s.type === 'PLANNER_RESPONSE')
    .forEach((s, i) => {
      const pair = (k: string, v: string): Field => ({
        no: 20,
        message: [
          { no: 1, bytes: k },
          { no: 2, bytes: v },
        ],
      });
      const data = encode([
        {
          no: 1,
          message: [
            { no: 19, bytes: MODEL_ID },
            pair('cascade_id', cascadeId),
            pair('trajectory_id', trajectoryId),
            pair('last_step_index', String(s.idx)),
            { no: 21, bytes: words(rng, 3) },
          ],
        },
        { no: 4, bytes: turnIds.get(s.turn) as string },
      ]);
      out.push(`INSERT INTO \`gen_metadata\` VALUES (${i}, ${sqlBlob(data)}, 0);`);
    });
  for (const turn of [...turnIds.keys()].sort((a, b) => a - b)) {
    const data = encode([{ no: 18, message: [{ no: 1, bytes: words(rng, 2) }] }]);
    out.push(`INSERT INTO \`executor_metadata\` VALUES (${turn}, ${sqlBlob(data)});`);
  }
  const first = steps[0];
  const blobData = encode([
    { no: 1, message: [{ no: 1, bytes: words(rng, 2) }] },
    { no: 2, message: timestamp(first.seconds, first.nanos) },
  ]);
  out.push(`INSERT INTO \`trajectory_metadata_blob\` VALUES ('main', ${sqlBlob(blobData)});`);
  if (opts.extra !== undefined) {
    for (const r of opts.extra.rows) {
      out.push(`INSERT INTO \`${opts.extra.name}\` VALUES (${sqlText(r.key)}, ${sqlBlob(r.value)});`);
    }
  }
  return `${out.join('\n')}\n`;
}
