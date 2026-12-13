import type * as R from '../ingest/router.ts';
import { splitLines } from '../provenance/hash.ts';
import { parseJsonObjectBounded, SECRET_PATTERN_LIST_VERSION, scanSecrets } from './claude-code.ts';

/** Semantic version of the Codex CLI ingest adapter (REQ-ING-001, REQ-ING-021).
 * @pre None; immutable SemVer constant.
 * @post Exposes the exact SemVer 2.0.0 version string `'0.1.0'`.
 * @undefinedBehaviour None. */
export const CODEX_ADAPTER_VERSION = '0.1.0';

const ROLLOUT_TYPES =
  'session_meta dynamic_tools_updated response_item inter_agent_communication inter_agent_communication_metadata ' +
  'compacted turn_context token_usage_record world_state security_risk_score retained_context event_msg realtime_item';
const ROLLOUT_KIND_MAP: ReadonlyMap<string, string> = new Map(ROLLOUT_TYPES.split(' ').map((t) => [t, t.replaceAll('_', '-')]));
const KNOWN_TOP = new Set(['timestamp', 'ordinal', 'type', 'payload']);
const CANONICAL_ROLES = new Set<R.ParsedRecord['role']>(['user', 'assistant', 'tool', 'system', 'harness', 'none']);

const CAT_ROWS = [
  'timestamp;string;harness;other',
  'ordinal;integer;harness;other',
  'type;string;harness;other',
  'payload;object;harness;other',
  'payload.session_id;string;harness;other',
  'payload.id;string;harness;other',
  'payload.forked_from_id;string;harness;other',
  'payload.forked_from_ordinal_exclusive;integer;harness;other',
  'payload.parent_thread_id;string;harness;other',
  'payload.timestamp;string;harness;other',
  'payload.cwd;string;harness;other;p',
  'payload.originator;string;harness;other',
  'payload.cli_version;string;harness;other',
  'payload.source;string|object;harness;other',
  'payload.thread_source;string;harness;other',
  'payload.agent_nickname;string;harness;other',
  'payload.agent_role;string;harness;other',
  'payload.agent_path;string;harness;other',
  'payload.model_provider;string;harness;other',
  'payload.base_instructions;object|null;text;other',
  'payload.dynamic_tools;array;tool;other',
  'payload.memory_mode;string;harness;other',
  'payload.history_mode;string;harness;other',
  'payload.history_base;object;harness;other',
  'payload.account_scoped;boolean;harness;other',
  'payload.attached_thread;boolean;harness;other',
  'payload.creator_user_id;string;none;other;p',
  'payload.creator_account_id;string;none;other;p',
  'payload.runtime_workspace_roots;array;harness;other;p',
  'payload.selected_capability_roots;array;harness;other;p',
  'payload.subagent_history_start_ordinal;integer;harness;other',
  'payload.multi_agent_version;string;harness;other',
  'payload.context_window;integer;harness;other',
  'payload.git.commit_hash;string;harness;other',
  'payload.git.branch;string;harness;other;p',
  'payload.git.repository_url;string;harness;other;p',
  'payload.turn_id;string;harness;other',
  'payload.approval_policy;string;harness;other',
  'payload.permission_profile;object;harness;other',
  'payload.sandbox_policy;object;harness;other',
  'payload.model;string;harness;other',
  'payload.effort;string;harness;other',
  'payload.collaboration_mode;string;harness;other',
  'payload.type;string;harness;other',
  'payload.role;string;harness;other',
  'payload.content[].text;string;text;message-text',
  'payload.summary[].text;string;text;message-text',
  'payload.encrypted_content;string|null;none;other',
  'payload.name;string;tool;tool-name',
  'payload.arguments;string;tool;tool-arguments',
  'payload.call_id;string;tool;other',
  'payload.output;string;tool;tool-result',
  'payload.phase;string|null;harness;other',
  'payload.message;string;text;message-text',
  'payload.text;string;text;message-text',
  'payload.last_agent_message;string;text;message-text',
  'payload.info;object;harness;other',
  'payload.rate_limits;object|null;harness;other',
  'payload.replacement_history;array;text;other',
  'payload.window_number;integer;harness;other',
  'payload.latest_token_usage_record;object;harness;other',
  'payload.thread_id;string;harness;other',
  'payload.root_turn_id;string;harness;other',
  'payload.response_id;string;harness;other',
  'payload.usage;object;harness;other',
  'payload.turn_token_usage;object;harness;other',
  'payload.thread_token_usage;object;harness;other',
  'payload.author;string;harness;other',
  'payload.recipient;string;harness;other',
  'payload.other_recipients;array;harness;other',
  'payload.content;string|array;text;message-text',
  'payload.trigger_turn;boolean;harness;other',
  'payload.tools;array;tool;other',
  'payload.scores;object;harness;other',
  'payload.sampled_at;string;harness;other',
  'payload.full;boolean;harness;other',
  'payload.state;object;harness;other',
  'payload.questions;array;text;other',
  'payload.acceptance_order;integer;harness;other',
  'payload.realtime_session_id;string;harness;other',
  'payload.observed_at_ms;integer;harness;other',
];

/** Field catalog declaring search role, render role, tab width, and personal-data markers for Codex CLI rollout fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-PRV-017, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array built from `openai/codex` rollout field names (D7141-053).
 * @post Every entry provides `path`, `type`, `searchRole`, `renderRole`, `tabWidth` (8), and `personal` markers where applicable.
 * @undefinedBehaviour None. */
export const CODEX_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = CAT_ROWS.map((row) => {
  const [path, type, s, r, f] = row.split(';');
  const flag = f === 'p' ? { personal: true as const } : {};
  return { path, type, searchRole: s as R.SearchRole, renderRole: r as R.RenderRole, tabWidth: 8, ...flag };
});

type Obj = Record<string, unknown>;
const DEFAULT_LIMITS: R.ParseLimits = { parseBytes: 4 * 1024 * 1024, jsonValues: 1_000_000, nesting: 256 };
const UTF8_DEC = new TextDecoder('utf-8', { fatal: true });
const ISO_TS_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2})(?:\.(\d+))?)?([Zz]|[+-]\d{2}:\d{2})?$/;
const E1 = { kind: 'unparsed', role: 'none', naturalKey: null, tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' } as const;
const E2 = { harnessVersion: null, sessionId: null, agentId: null, isSidechain: false, parentUuid: null, logicalParentUuid: null, messageId: null } as const;
const E3 = { requestId: null, requestRef: null, model: null, usage: null, toolCalls: [], toolResults: [], uninterpreted: [], uninterpretedPaths: [] } as const;

const emptyRec = (lineNo: number, byteOffset: number, recordSha256: string): R.ParsedRecord =>
  Object.assign({}, E1, E2, E3, { lineNo, byteOffset, recordSha256, rawNumbers: Object.create(null) as Record<string, string>, data: null });
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

function decodeUtf8OrNull(bytes: Uint8Array): string | null {
  try {
    return UTF8_DEC.decode(bytes);
  } catch {
    return null;
  }
}

function utf8Offsets(s: string): Uint32Array {
  const off = new Uint32Array(s.length + 1);
  for (let i = 0, b = 0; i < s.length; ) {
    const c = s.charCodeAt(i);
    const step = c >= 0xd800 && c <= 0xdbff && i + 1 < s.length ? 2 : 1;
    b += step === 2 ? 4 : c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    off[i + 1] = b;
    if (step === 2) off[i + 2] = b;
    i += step;
  }
  return off;
}

function parseTimestamp(raw: string | null): Pick<R.ParsedRecord, 'tsRaw' | 'tsUtc' | 'tsPrecision' | 'tsZoneSource' | 'tsSource'> {
  if (raw === null) return { tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' };
  const m = ISO_TS_RE.exec(raw);
  const frac = m?.[4];
  const tsPrecision: R.ParsedRecord['tsPrecision'] = !m ? 'none' : !m[3] ? 'min' : !frac ? 's' : frac.length <= 3 ? 'ms' : frac.length <= 6 ? 'µs' : 'ns';
  const d = m?.[5] ? new Date(raw) : null;
  const ok = d !== null && !Number.isNaN(d.getTime());
  return { tsRaw: raw, tsUtc: ok ? d.toISOString() : null, tsPrecision, tsZoneSource: ok ? 'written' : 'none', tsSource: 'recorded' };
}

function resolveRole(known: boolean, kind: string, payload: Obj | null): R.ParsedRecord['role'] {
  if (!known) return 'none';
  if (kind !== 'response-item') return 'harness';
  const pType = str(payload?.type);
  if (pType === 'function_call_output') return 'tool';
  if (pType === 'message' || typeof payload?.role === 'string') {
    const rawRole = str(payload?.role);
    return rawRole !== null && CANONICAL_ROLES.has(rawRole as R.ParsedRecord['role']) ? (rawRole as R.ParsedRecord['role']) : 'none';
  }
  return 'harness';
}

function extractParentThreadId(payload: Obj | null): string | null {
  const direct = str(payload?.parent_thread_id);
  if (direct !== null) return direct;
  const src = isObj(payload?.source) ? payload.source : null;
  const sub = isObj(src?.subagent) ? src.subagent : null;
  const spawn = isObj(sub?.thread_spawn) ? sub.thread_spawn : null;
  return str(spawn?.parent_thread_id);
}

/** Deterministically parses raw Codex CLI rollout JSONL bytes into one record per physical line, observations, links, timestamp inversions, and non-blocking secret counts (REQ-ING-002, REQ-ING-006..014, REQ-ING-018, REQ-ING-027, REQ-ING-028, REQ-ING-033, REQ-PRV-012..016, REQ-PRV-019, REQ-PRV-056, REQ-PRV-057, REQ-PRV-059, REQ-PRV-060, REQ-PRV-062, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083, REQ-SEC-100, REQ-SEC-103..105).
 * @pre `bytes` holds unmodified source file bytes; optional `limits` specifies positive `parseBytes`, `jsonValues`, and `nesting` caps.
 * @post Produces one `ParsedRecord` per physical line in file order without mutating `bytes` or performing I/O, preserving raw numbers, null-prototype objects, unknown roles as `none`, and uninterpreted UTF-8 spans for unknown types or top-level keys.
 * @undefinedBehaviour Never throws on invalid UTF-8, malformed JSON, hostile keys, deep nesting, or oversized lines; emits `unparsed` records and observations. */
export function parseCodexJsonl(bytes: Uint8Array, limits?: R.ParseLimits): R.ParsedTranscriptResult {
  const lim = limits ?? DEFAULT_LIMITS;
  const [records, observations, timestampInversions]: [R.ParsedRecord[], R.ParseObservation[], number[]] = [[], [], []];
  const [sessionIds, secretCounts] = [new Set<string>(), {} as Record<string, number>];
  let [secretTotal, damaged, prevTimedUtc]: [number, boolean, string | null] = [0, false, null];
  let [threadId, sessionNativeId, forkedFromId, parentThreadId]: [string | null, string | null, string | null, string | null] = [null, null, null, null];
  const obs = (kind: R.ParseObservation['kind'], lineNo: number, detail: Record<string, string | number>) => observations.push({ kind, lineNo, detail });

  for (const line of splitLines(bytes).lines) {
    const over = line.bytes.byteLength > lim.parseBytes;
    const decoded = over ? null : decodeUtf8OrNull(line.bytes);
    if (decoded !== null)
      for (const [k, n] of Object.entries(scanSecrets(decoded).counts)) [secretCounts[k], secretTotal] = [(secretCounts[k] ?? 0) + n, secretTotal + n];
    const parsed = decoded !== null ? parseJsonObjectBounded(decoded, line.byteOffset, lim) : null;
    if (decoded === null || !parsed || !parsed.ok) {
      records.push(emptyRec(line.lineNo, line.byteOffset, line.sha256));
      if (over) obs('parse-limit', line.lineNo, { reason: 'parseBytes', bytes: line.bytes.byteLength, limit: lim.parseBytes });
      else if (parsed && !parsed.ok && parsed.kind === 'limit') obs('parse-limit', line.lineNo, { reason: parsed.reason, limit: lim[parsed.reason] });
      else damaged = true;
      continue;
    }
    for (const dup of parsed.dups) obs('duplicate-key', line.lineNo, dup);
    const [obj, rawType] = [parsed.value, str(parsed.value.type)];
    const mappedKind = rawType !== null ? ROLLOUT_KIND_MAP.get(rawType) : undefined;
    const [known, kind] = [mappedKind !== undefined, mappedKind ?? 'unknown'];
    const payload = isObj(obj.payload) ? obj.payload : null;
    const role = resolveRole(known, kind, payload);
    const naturalKey = kind === 'session-meta' ? str(payload?.id) : null;
    const harnessVersion = kind === 'session-meta' ? str(payload?.cli_version) : null;
    const ts = parseTimestamp(str(obj.timestamp));
    if (ts.tsUtc !== null) {
      if (prevTimedUtc !== null && ts.tsUtc < prevTimedUtc) timestampInversions.push(line.lineNo);
      prevTimedUtc = ts.tsUtc;
    }
    if (kind === 'session-meta' && threadId === null && naturalKey !== null) {
      threadId = naturalKey;
      sessionNativeId = str(payload?.session_id) ?? naturalKey;
      forkedFromId = str(payload?.forked_from_id);
      parentThreadId = extractParentThreadId(payload);
    }
    const recSessionId = str(payload?.session_id) ?? (kind === 'session-meta' ? naturalKey : null);
    if (recSessionId !== null) sessionIds.add(recSessionId);
    const pType = kind === 'response-item' ? str(payload?.type) : null;
    const callId = pType === 'function_call' || pType === 'function_call_output' ? str(payload?.call_id) : null;
    const callName = pType === 'function_call' ? str(payload?.name) : null;
    const toolCalls = callId !== null && callName !== null ? [{ id: callId, name: callName }] : [];
    const toolResults = pType === 'function_call_output' && callId !== null ? [{ toolUseId: callId, isError: false }] : [];
    const uSpans = known ? parsed.spans.filter(([p]) => !KNOWN_TOP.has(p.split('.')[0].split('[')[0])) : parsed.spans;
    const u8 = uSpans.length > 0 ? utf8Offsets(decoded) : null;
    const uninterpreted = u8 ? uSpans.map(([, s, e]) => [String(u8[s]), String(u8[e] - u8[s])] as const) : [];
    const a = { kind, role, naturalKey, ...ts, harnessVersion, sessionId: recSessionId, model: str(payload?.model) };
    const b = { usage: isObj(payload?.usage) ? payload.usage : null, toolCalls, toolResults, uninterpreted };
    const c = { uninterpretedPaths: uSpans.map(([p]) => p), rawNumbers: parsed.rawNumbers, data: obj };
    records.push(Object.assign(emptyRec(line.lineNo, line.byteOffset, line.sha256), a, b, c));
  }

  const identity = threadId !== null ? `codex:${threadId}` : null;
  const callIds = new Set<string>();
  for (const r of records) for (const tc of r.toolCalls) callIds.add(tc.id);
  const links: R.DerivedLink[] = [];
  if (identity !== null && forkedFromId !== null) links.push({ kind: 'fork', method: 'id', from: identity, to: `codex:${forkedFromId}`, resolved: false });
  if (identity !== null && parentThreadId !== null)
    links.push({ kind: 'child-thread', method: 'id', from: identity, to: `codex:${parentThreadId}`, resolved: false });
  for (const r of records)
    for (const tr of r.toolResults)
      links.push({ kind: 'tool-result', method: 'id', from: r.naturalKey ?? String(r.lineNo), to: tr.toolUseId, resolved: callIds.has(tr.toolUseId) });
  const secrets = { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts: secretCounts, total: secretTotal };
  const head = { adapter: 'codex', adapterVersion: CODEX_ADAPTER_VERSION, harness: 'codex', identity, sessionNativeId };
  return { ...head, mixedSessionIds: sessionIds.size > 1, damaged, records, observations, links, timestampInversions, secrets };
}

/** Declarative Codex CLI `IngestAdapter` registration binding metadata, claim rules, field catalog, content signature matcher, and pure byte parser (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-020, REQ-ING-036..038, REQ-SEC-100, REQ-SEC-102..105, REQ-SEC-108).
 * @pre Passed to the ingest router via `IngestOptions.adapters` (or used as a default adapter) or invoked directly on raw rollout bytes.
 * @post Exposes immutable adapter metadata, deterministic I/O-free JSONL matching/parsing, and `.jsonl.zst` preservation claim rules without decompression.
 * @undefinedBehaviour None; delegates JSONL parsing to `parseCodexJsonl`. */
export const codexAdapter: R.IngestAdapter = {
  name: 'codex',
  version: CODEX_ADAPTER_VERSION,
  harness: 'codex',
  retention: 'unknown',
  claimRules: ['**/*.jsonl', '**/rollout-*.jsonl.zst'],
  credentialNames: ['auth.json', '.auth.json'],
  nativeHashes: [],
  catalog: CODEX_FIELD_CATALOG,
  matchJsonlLine: (o) => Object.hasOwn(o, 'timestamp') && Object.hasOwn(o, 'payload') && typeof o.type === 'string' && ROLLOUT_KIND_MAP.has(o.type),
  parseBytes: parseCodexJsonl,
};
