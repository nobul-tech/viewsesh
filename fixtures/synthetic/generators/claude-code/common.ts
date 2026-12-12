// Shared builders for the Claude Code fixture modules (research 7141-1
// sections 3 to 5 and 9.1; RFC-0003). Record key order follows the order
// Claude Code writes, learned from local transcripts by key names only
// (D7141-029); every value comes from the seed (fixtures/synthetic/README.md
// rules 3 and 4).

import { createHash } from 'node:crypto';

import { Rng } from '../lib/rng.ts';
import { fixturePath, fixtureUuid, isoAt } from '../lib/values.ts';

export type Rec = Record<string, unknown>;

/** Directory of the Claude Code fixture modules, for CaseSpec.generator. */
export const GENERATOR_DIR = 'fixtures/synthetic/generators/claude-code';
/** A version of the current era (api-request family from 2.1.301, attachments from 2.1.145). */
export const VERSION = '2.1.339';
/** A version of the progress era (progress records 2.1.45 to 2.1.84). */
export const VERSION_PROGRESS = '2.1.56';
/** A model id of the research vocabulary (7141-1 section 5.2). */
export const MODEL = 'claude-opus-5-5';
export const GIT_BRANCH = 'main';
/** RFC-0002 REQ-SEC-055: the default parse limit. */
export const PARSE_LIMIT = 4 * 1024 * 1024;

/**
 * `current`: 2.1.3xx key order (envelope after the body). `progress`: 2.1.5x
 * key order (envelope first), no record-level telemetry.
 */
export type Era = 'current' | 'progress';

export interface SessionOptions {
  /** Seed of every value: `claude-code/<case>`, or with a file label after it. */
  seed: string;
  /** Defaults to fixtureUuid(seed, 'session'). */
  sessionId?: string;
  /** Defaults to fixturePath('projects', 'demo'). Always under the fixture root: it is the G3 marker. */
  cwd?: string;
  era?: Era;
  /** Defaults to VERSION, or VERSION_PROGRESS in the progress era. */
  version?: string;
  /** A subagent file: isSidechain true and this agentId on every tree record. */
  agentId?: string;
  slug?: string;
  entrypoint?: string;
  /** Clock start, in ms after the fixed epoch 2000-01-01T00:00:00.000Z. */
  startMs?: number;
}

const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** n characters of [A-Za-z0-9] from the seed. */
export function base62(rng: Rng, n: number): string {
  let s = '';
  for (let i = 0; i < n; i++) s += BASE62[rng.int(BASE62.length)];
  return s;
}

/** Base64 of n seeded bytes (signatures, images). */
export function base64(rng: Rng, nBytes: number): string {
  return rng.bytes(nBytes).toString('base64');
}

/** SHA-256 hex of bytes or UTF-8 text. */
export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Code-point order, as Python sorts str keys (JavaScript's default sort compares UTF-16 units). */
function codePointCompare(a: string, b: string): number {
  const x = [...a].map((c) => c.codePointAt(0) as number);
  const y = [...b].map((c) => c.codePointAt(0) as number);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}

/**
 * Python's `json.dumps(v, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`
 * for the values a fixture uses: objects, arrays, strings, booleans, null and
 * safe integers. Floats are refused (Python writes `1.0` where JavaScript writes `1`).
 */
export function pyJsonDumps(v: unknown): string {
  if (v === null || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'string') {
    if (!v.isWellFormed()) throw new Error('pyJsonDumps: lone surrogate');
    return JSON.stringify(v);
  }
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) throw new Error(`pyJsonDumps: ${v} is not a safe integer`);
    return String(v);
  }
  if (Array.isArray(v)) return `[${v.map(pyJsonDumps).join(',')}]`;
  if (typeof v === 'object') {
    const o = v as Rec;
    const keys = Object.keys(o).sort(codePointCompare);
    return `{${keys.map((k) => `${JSON.stringify(k)}:${pyJsonDumps(o[k])}`).join(',')}}`;
  }
  throw new Error(`pyJsonDumps: unsupported ${typeof v}`);
}

/**
 * The `api-request-blob` hash rule (RFC-0003 REQ-ING-016; 7141-1 Verification
 * V4): SHA-256 of pyJsonDumps(message) in UTF-8, after a string
 * `message.content` is wrapped as one text block.
 */
export function blobHash(message: Rec): string {
  const m = typeof message.content === 'string' ? { ...message, content: [{ type: 'text', text: message.content }] } : message;
  return sha256(Buffer.from(pyJsonDumps(m), 'utf8'));
}

export interface UsageCounts {
  input: number;
  output: number;
  cacheCreate?: number;
  cacheRead?: number;
}

/** One Claude Code session file's values: ids, clock and envelope. */
export class CcSession {
  readonly seed: string;
  readonly rng: Rng;
  readonly sessionId: string;
  readonly cwd: string;
  readonly era: Era;
  readonly version: string;
  readonly agentId: string | undefined;
  readonly slug: string | undefined;
  readonly entrypoint: string;
  #clock: number;
  #n = 0;

  constructor(o: SessionOptions) {
    this.seed = o.seed;
    this.rng = new Rng(o.seed);
    this.sessionId = o.sessionId ?? fixtureUuid(o.seed, 'session');
    this.cwd = o.cwd ?? fixturePath('projects', 'demo');
    this.era = o.era ?? 'current';
    this.version = o.version ?? (this.era === 'progress' ? VERSION_PROGRESS : VERSION);
    this.agentId = o.agentId;
    this.slug = o.slug;
    this.entrypoint = o.entrypoint ?? 'cli';
    this.#clock = o.startMs ?? 0;
  }

  /** A fixture UUID of this file: fixtureUuid(seed, label). */
  id(label: string): string {
    return fixtureUuid(this.seed, label);
  }

  /** A fresh UUID for the next record. */
  nextUuid(): string {
    this.#n += 1;
    return this.id(`record-${this.#n}`);
  }

  /** The current time, ISO 8601 UTC with ms, then the clock moves on by `stepMs`. */
  now(stepMs = 1000): string {
    const t = isoAt(this.#clock);
    this.#clock += stepMs;
    return t;
  }

  /** The clock, in ms after the fixed epoch (read it to write a time out of order). */
  get clockMs(): number {
    return this.#clock;
  }

  msgId(): string {
    return `msg_01${base62(this.rng, 22)}`;
  }

  requestId(): string {
    return `req_011C${base62(this.rng, 20)}`;
  }

  toolUseId(): string {
    return `toolu_01${base62(this.rng, 22)}`;
  }

  /** A subagent id: 17 hex characters starting with `a` (7141-1 section 5.1). */
  agentHex(): string {
    return `a${this.rng.hex(16)}`;
  }

  hex64(): string {
    return this.rng.hex(64);
  }

  /**
   * Keys before the body. In the progress era the whole envelope comes first.
   * `system` and `progress` records never carry `agentId` (7141-1 section 5.1),
   * even in a subagent file: they pass `withAgentId: false`.
   */
  head(parentUuid: string | null, o: { logicalParentUuid?: string; promptId?: string; withAgentId?: boolean } = {}): Rec {
    const h: Rec = { parentUuid };
    if (o.logicalParentUuid !== undefined) h.logicalParentUuid = o.logicalParentUuid;
    h.isSidechain = this.agentId !== undefined;
    const agentId = o.withAgentId === false ? undefined : this.agentId;
    if (this.era === 'progress') {
      h.userType = 'external';
      h.cwd = this.cwd;
      h.sessionId = this.sessionId;
      h.version = this.version;
      h.gitBranch = GIT_BRANCH;
      if (agentId !== undefined) h.agentId = agentId;
      if (this.slug !== undefined) h.slug = this.slug;
      return h;
    }
    if (o.promptId !== undefined) h.promptId = o.promptId;
    if (agentId !== undefined) h.agentId = agentId;
    return h;
  }

  /** Keys after the body: the envelope in the current era, nothing in the progress era. */
  tail(): Rec {
    if (this.era === 'progress') return {};
    const t: Rec = {
      userType: 'external',
      entrypoint: this.entrypoint,
      cwd: this.cwd,
      sessionId: this.sessionId,
      version: this.version,
      gitBranch: GIT_BRANCH,
    };
    if (this.slug !== undefined) t.slug = this.slug;
    return t;
  }

  usage(n: UsageCounts): Rec {
    const create = n.cacheCreate ?? 0;
    if (this.era === 'progress') {
      return {
        input_tokens: n.input,
        cache_creation_input_tokens: create,
        cache_read_input_tokens: n.cacheRead ?? 0,
        cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: create },
        output_tokens: n.output,
        service_tier: 'standard',
        inference_geo: 'not_available',
      };
    }
    return {
      input_tokens: n.input,
      cache_creation_input_tokens: create,
      cache_read_input_tokens: n.cacheRead ?? 0,
      output_tokens: n.output,
      service_tier: 'standard',
      cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: create },
      inference_geo: 'global',
      speed: 'standard',
    };
  }

  /** A `user` record. `pre` goes between message and uuid, `post` after timestamp. */
  user(o: { parentUuid: string | null; content: unknown; uuid?: string; timestamp?: string; promptId?: string; pre?: Rec; post?: Rec }): Rec {
    return {
      ...this.head(o.parentUuid, { promptId: o.promptId }),
      type: 'user',
      message: { role: 'user', content: o.content },
      ...(o.pre ?? {}),
      uuid: o.uuid ?? this.nextUuid(),
      timestamp: o.timestamp ?? this.now(),
      ...(o.post ?? {}),
      ...this.tail(),
    };
  }

  /**
   * An `assistant` record holding one content block. `pre` goes before
   * requestId (thinkingDurationMs, wireToolInputs), `mid` between requestId
   * and type (requestRef, requestedModel), `post` after timestamp (effort).
   */
  assistant(o: {
    parentUuid: string | null;
    block: Rec;
    msgId: string;
    requestId: string;
    usage: Rec;
    stopReason?: string | null;
    stopSequence?: string | null;
    model?: string;
    uuid?: string;
    timestamp?: string;
    pre?: Rec;
    mid?: Rec;
    post?: Rec;
  }): Rec {
    const message: Rec =
      this.era === 'progress'
        ? {
            model: o.model ?? MODEL,
            id: o.msgId,
            type: 'message',
            role: 'assistant',
            content: [o.block],
            stop_reason: o.stopReason ?? null,
            stop_sequence: o.stopSequence ?? null,
            usage: o.usage,
          }
        : {
            model: o.model ?? MODEL,
            id: o.msgId,
            type: 'message',
            role: 'assistant',
            content: [o.block],
            container: null,
            stop_reason: o.stopReason ?? null,
            stop_sequence: o.stopSequence ?? null,
            stop_details: null,
            usage: o.usage,
          };
    return {
      ...this.head(o.parentUuid),
      message,
      ...(o.pre ?? {}),
      requestId: o.requestId,
      ...(o.mid ?? {}),
      type: 'assistant',
      uuid: o.uuid ?? this.nextUuid(),
      timestamp: o.timestamp ?? this.now(),
      ...(o.post ?? {}),
      ...this.tail(),
    };
  }

  /** An `attachment` record; `rendered` text becomes `rendered[{content}]` with its `renderedRole`. */
  attachment(o: {
    parentUuid: string | null;
    attachment: Rec;
    rendered?: string;
    renderedRole?: 'system' | 'user';
    uuid?: string;
    timestamp?: string;
    post?: Rec;
  }): Rec {
    const r: Rec = {
      ...this.head(o.parentUuid),
      attachment: o.attachment,
      type: 'attachment',
      uuid: o.uuid ?? this.nextUuid(),
      timestamp: o.timestamp ?? this.now(),
    };
    if (o.rendered !== undefined) {
      r.rendered = [{ content: o.rendered }];
      r.renderedRole = o.renderedRole ?? 'system';
    }
    return { ...r, ...(o.post ?? {}), ...this.tail() };
  }

  /** A `system` record: `fields` (content, level, isMeta, subtype payload) before timestamp, `post` after uuid. */
  system(o: { parentUuid: string | null; logicalParentUuid?: string; subtype: string; fields: Rec; uuid?: string; timestamp?: string; post?: Rec }): Rec {
    return {
      ...this.head(o.parentUuid, { logicalParentUuid: o.logicalParentUuid, withAgentId: false }),
      type: 'system',
      subtype: o.subtype,
      ...o.fields,
      timestamp: o.timestamp ?? this.now(),
      uuid: o.uuid ?? this.nextUuid(),
      ...(o.post ?? {}),
      ...this.tail(),
    };
  }

  /** A `progress` record (progress era): `data` with its `type`, the tool use ids, uuid, timestamp. */
  progress(o: { parentUuid: string | null; data: Rec; toolUseID: string; parentToolUseID: string; uuid?: string; timestamp?: string }): Rec {
    return {
      ...this.head(o.parentUuid, { withAgentId: false }),
      type: 'progress',
      data: o.data,
      toolUseID: o.toolUseID,
      parentToolUseID: o.parentToolUseID,
      uuid: o.uuid ?? this.nextUuid(),
      timestamp: o.timestamp ?? this.now(),
      ...this.tail(),
    };
  }
}

export function textBlock(text: string): Rec {
  return { type: 'text', text };
}

/** A thinking block as most are recorded: empty text, a base64 signature (7141-1 E20). */
export function thinkingBlock(signature: string, thinking = ''): Rec {
  return { type: 'thinking', thinking, signature };
}

export function toolUseBlock(id: string, name: string, input: Rec): Rec {
  return { type: 'tool_use', id, name, input, caller: { type: 'direct' } };
}

export function toolResultBlock(toolUseId: string, content: unknown, isError = false): Rec {
  return { tool_use_id: toolUseId, type: 'tool_result', content, is_error: isError };
}
