// Codex CLI rollout lines and payloads, shaped after the openai/codex source
// (codex-rs history, protocol and rollout crates at commit
// 4355728bf549baeb399a9918fab58c5c27cb1f9e; research 7141-3 section 3).
// Field names and enum spellings are recorded here as facts; no source text
// or comment is copied (D7141-053, fixtures/synthetic/README.md rule 6).
// Every value is a reserved one (README rule 4).

import { jsonl } from '../lib/jsonl.ts';
import type { Rng } from '../lib/rng.ts';
import { FIXTURE_ROOT, MARKER, MARKER_KEY, epochMs, fixturePath, isoAt, sentence, words } from '../lib/values.ts';

/** The 13 `RolloutItem` variants as the rollout writes them (`type`, snake case). */
export const ROLLOUT_ITEM_TYPES: readonly string[] = [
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

/** The working directory every fixture session runs in; on session_meta and turn_context it is the G3 marker. */
export const CWD = fixturePath('project');
export const CLI_VERSION = '0.0.1-fixture';
export const MODEL = 'fixture-model';
export const ORIGINATOR = 'fixture-originator';
export const PROVIDER = 'fixture-provider';
/** Agent paths: the root agent and one spawned worker (`/root/<name>`). */
export const ROOT_AGENT = '/root';
export const WORKER_AGENT = '/root/fixture_worker';
/** One day in milliseconds, to date cases on different days after the fixed epoch. */
export const DAY_MS = 24 * 60 * 60 * 1000;

type Payload = Record<string, unknown>;
export type RolloutRecord = Record<string, unknown>;

function cwdMarked(payload: Payload): boolean {
  return typeof payload.cwd === 'string' && payload.cwd.startsWith(`${FIXTURE_ROOT}/`);
}

/**
 * One rollout line in the key order the writer serializes: `timestamp`,
 * `ordinal` (paginated histories only), then the flattened item (`type`,
 * `payload`). A line whose payload holds no `cwd` under the fixture root
 * carries the marker as a top-level `viewsesh_fixture` key (G3).
 */
export function line(ms: number, type: string, payload: Payload, ordinal?: number): RolloutRecord {
  if (!ROLLOUT_ITEM_TYPES.includes(type)) throw new Error(`line: ${type} is not a RolloutItem variant`);
  const out: RolloutRecord = { timestamp: isoAt(ms) };
  if (ordinal !== undefined) out.ordinal = ordinal;
  out.type = type;
  out.payload = payload;
  if (!cwdMarked(payload)) out[MARKER_KEY] = MARKER;
  return out;
}

/** A rollout file under construction: a clock and, for paginated histories, the next ordinal. */
export class Rollout {
  readonly lines: RolloutRecord[] = [];
  readonly startMs: number;
  #ms: number;
  #ordinal: number | undefined;

  /** `firstOrdinal` is set for paginated histories; legacy histories write no ordinal. */
  constructor(startMs: number, firstOrdinal?: number) {
    this.startMs = startMs;
    this.#ms = startMs;
    this.#ordinal = firstOrdinal;
  }

  /** The time of the last line, in ms after the fixed epoch. */
  get now(): number {
    return this.#ms;
  }

  /** Appends a line `stepMs` after the previous one (the first line sits at the start time). */
  add(type: string, payload: Payload, stepMs = 750): this {
    if (this.lines.length > 0) this.#ms += stepMs;
    const ordinal = this.#ordinal;
    if (this.#ordinal !== undefined) this.#ordinal += 1;
    this.lines.push(line(this.#ms, type, payload, ordinal));
    return this;
  }

  /** Appends an `event_msg` line; `event` holds the event's own `type`. */
  event(eventType: string, fields: Payload = {}, stepMs = 750): this {
    return this.add('event_msg', { type: eventType, ...fields }, stepMs);
  }

  /** Appends a `response_item` line. */
  item(payload: Payload, stepMs = 750): this {
    return this.add('response_item', payload, stepMs);
  }

  bytes(): Buffer {
    return jsonl(this.lines);
  }
}

/** `sessions/YYYY/MM/DD/rollout-YYYY-MM-DDTHH-MM-SS-<thread id>.jsonl` for a rollout started `ms` after the epoch (local time taken as UTC). */
export function rolloutPath(ms: number, threadId: string): string {
  const iso = isoAt(ms);
  const [y, m, d] = [iso.slice(0, 4), iso.slice(5, 7), iso.slice(8, 10)];
  const stamp = `${iso.slice(0, 10)}T${iso.slice(11, 19).replace(/:/g, '-')}`;
  return `sessions/${y}/${m}/${d}/rollout-${stamp}-${threadId}.jsonl`;
}

/** Unix seconds of a time `ms` after the fixed epoch (event `started_at`, `completed_at`). */
export function unixSeconds(ms: number): number {
  return Math.floor(epochMs(ms) / 1000);
}

// ------------------------------------------------------------ payloads

export interface MetaOptions {
  sessionId: string;
  id: string;
  ms: number;
  forkedFromId?: string;
  forkedFromOrdinalExclusive?: number;
  parentThreadId?: string;
  source?: unknown;
  threadSource?: string;
  agent?: { nickname: string; role: string; path: string };
  baseInstructions?: Payload | null;
  dynamicTools?: Payload[];
  historyMode?: 'legacy' | 'paginated';
  historyBase?: { threadId: string; endOrdinalExclusive: number; endByteOffset: number };
  creator?: { userId: string; accountId: string };
  git?: Payload;
}

/** A `session_meta` payload: `SessionMeta` fields in declaration order, then `git`. */
export function sessionMeta(o: MetaOptions): Payload {
  const p: Payload = {};
  if (o.creator !== undefined) {
    p.account_scoped = true;
    p.creator_user_id = o.creator.userId;
    p.creator_account_id = o.creator.accountId;
  }
  p.session_id = o.sessionId;
  p.id = o.id;
  if (o.forkedFromId !== undefined) p.forked_from_id = o.forkedFromId;
  if (o.forkedFromOrdinalExclusive !== undefined) p.forked_from_ordinal_exclusive = o.forkedFromOrdinalExclusive;
  if (o.parentThreadId !== undefined) p.parent_thread_id = o.parentThreadId;
  p.timestamp = isoAt(o.ms);
  p.cwd = CWD;
  p.originator = ORIGINATOR;
  p.cli_version = CLI_VERSION;
  p.source = o.source ?? 'cli';
  if (o.threadSource !== undefined) p.thread_source = o.threadSource;
  if (o.agent !== undefined) {
    p.agent_nickname = o.agent.nickname;
    p.agent_role = o.agent.role;
    p.agent_path = o.agent.path;
  }
  p.model_provider = PROVIDER;
  p.base_instructions = o.baseInstructions ?? null;
  if (o.dynamicTools !== undefined) p.dynamic_tools = o.dynamicTools;
  p.history_mode = o.historyMode ?? 'legacy';
  if (o.historyBase !== undefined) {
    p.history_base = {
      thread_id: o.historyBase.threadId,
      end_ordinal_exclusive: o.historyBase.endOrdinalExclusive,
      end_byte_offset: o.historyBase.endByteOffset,
    };
  }
  if (o.git !== undefined) p.git = o.git;
  return p;
}

/** A `turn_context` payload with the profile-only permissions and the legacy sandbox policy the writer adds. */
export function turnContext(turnId: string): Payload {
  return {
    turn_id: turnId,
    cwd: CWD,
    approval_policy: 'on-request',
    permission_profile: { type: 'disabled' },
    model: MODEL,
    effort: 'medium',
    sandbox_policy: { type: 'danger-full-access' },
  };
}

/** A dynamic tool spec (`DynamicToolSpec::Function`, camel-case fields). */
export function dynamicTool(rng: Rng): Payload {
  return {
    type: 'function',
    name: 'fixture_lookup',
    description: sentence(rng),
    inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    outputSchema: null,
  };
}

/** A `message` response item: input text for user, developer and system, output text for the assistant. */
export function message(role: 'user' | 'assistant' | 'developer' | 'system', text: string, phase?: string): Payload {
  const p: Payload = { type: 'message', role, content: [{ type: role === 'assistant' ? 'output_text' : 'input_text', text }] };
  if (phase !== undefined) p.phase = phase;
  return p;
}

/** A `reasoning` response item with a summary and no encrypted content. */
export function reasoning(text: string): Payload {
  return { type: 'reasoning', summary: [{ type: 'summary_text', text }], encrypted_content: null };
}

/** Token counts for `TokenUsage`, from the seed. */
export function tokenUsage(rng: Rng): Payload {
  const input = rng.range(100, 9000);
  const cached = rng.range(0, input);
  const output = rng.range(10, 900);
  const reasoningOut = rng.range(0, output);
  return {
    input_tokens: input,
    cached_input_tokens: cached,
    cache_write_input_tokens: 0,
    output_tokens: output,
    reasoning_output_tokens: reasoningOut,
    total_tokens: input + output,
  };
}

/** A `token_usage_record` payload for one response of a turn. */
export function tokenUsageRecord(rng: Rng, threadId: string, sessionId: string, turnId: string): Payload {
  return {
    thread_id: threadId,
    turn_id: turnId,
    session_id: sessionId,
    root_turn_id: turnId,
    response_id: `resp_${rng.hex(32)}`,
    model: MODEL,
    usage: tokenUsage(rng),
    turn_token_usage: tokenUsage(rng),
    thread_token_usage: tokenUsage(rng),
  };
}

/** Git facts of a session: a commit hash from the seed and reserved branch and URL. */
export function gitInfo(rng: Rng): Payload {
  return {
    commit_hash: rng.hex(40),
    branch: 'fixture-branch',
    repository_url: 'https://example.com/fixture-user/fixture-repo.git',
  };
}

/** Lorem text of n words. */
export function text(rng: Rng, n = 8): string {
  return words(rng, n);
}
