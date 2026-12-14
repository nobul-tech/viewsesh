import type * as R from '../ingest/router.ts';
import { hashBytes, splitLines } from '../provenance/hash.ts';

/** Semantic version of the Claude Code ingest adapter (REQ-ING-001, REQ-ING-021). */
export const CLAUDE_CODE_ADAPTER_VERSION = '0.1.0';
/** Semantic version of the non-blocking secret-like pattern list (REQ-PRV-012, REQ-PRV-056). */
export const SECRET_PATTERN_LIST_VERSION = '1.0.0';
const CC_T =
  'agent-name ai-title api-request api-request-blob api-request-route api-request-shape artifact-autoreact-ledger artifact-comment-monitor assistant ' +
  'atis-latch attachment continued-in cost-state custom-title data-flow-incomplete data-flow-records derived-from file-history-delta file-history-snapshot ' +
  'frame-link last-prompt mode permission-mode pr-link progress queue-operation session-owner system tools-used user';
/** Set of all 30 catalogued Claude Code JSONL record types from RFC-0003 and research 7141-1 (REQ-ING-001, REQ-ING-007). */
export const CLAUDE_CODE_TYPES: ReadonlySet<string> = new Set(CC_T.split(' '));
const KNOWN_TOP = new Set(
  'type uuid parentUuid logicalParentUuid timestamp sessionId agentId isSidechain version requestId requestRef message toolUseResult cwd gitBranch slug userType isMeta isCompactSummary isVisibleInTranscriptOnly compactMetadata subtype level content sourceToolAssistantUUID sourceToolUseID toolUseID parentToolUseID data hookInfos hookCount hookErrors preventedContinuation stopReason hasOutput attachment operation summary customTitle aiTitle agentName permissionMode mode prNumber prUrl prRepository lastPrompt messageId snapshot isSnapshotUpdate trackedFileBackups delta id base shapeHash shape tail hash statusCode elapsedMs accountUuid orgUuid continuedInSessionId sessions frames toolNames records costUSD totalCostUSD totalDurationMs totalApiDurationMs totalLinesAdded totalLinesRemoved modelUsage credential route active state reason entries comments leafUuid retryInMs retryAttempt maxRetries error cause durationMs origin taskId contentReplacementRecord'.split(
    ' ',
  ),
);
const CAT =
  'message.content;string|array;text;message-text,message.content[].name;string;tool;tool-name,message.content[].input;object;tool;tool-arguments,' +
  'message.content[].input.command;string;tool;command-line,message.content[].content;string|array;tool;tool-result,toolUseResult.stdout;string;tool;command-output,' +
  'cwd;string;harness;other;p,session-owner.accountUuid;string;harness;other;p,attachment.context.userEmail;string;none;other;p,api-request-route.credential;string;none;other;k';
/** Field catalog declaring search role, render role, tab width, key, and personal-data markers for Claude Code fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-SEC-102, REQ-SEC-108). */
export const CLAUDE_CODE_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = CAT.split(',').map((row) => {
  const [path, type, s, r, f] = row.split(';');
  const flag = f === 'p' ? { personal: true } : f === 'k' ? { key: true } : {};
  return { path, type, searchRole: s as R.SearchRole, renderRole: r as R.RenderRole, tabWidth: 8, ...flag };
});
/** Verification outcome for a single `api-request-blob` harness-native SHA-256 hash (REQ-ING-016, REQ-PRV-028). */
export type ApiBlobVerification = Readonly<{ lineNo: number; expectedHash: string; actualHash: string; status: 'verified' | 'failed' | 'not-applicable' }>;
type SU1 = Readonly<{ method: 'usage-last-of-group'; messageGroups: number; inputTokens: number; outputTokens: number }>;
/** Aggregated session token usage derived by `usage-last-of-group` across split Claude Code responses (REQ-PRV-038). */
export type SplitUsageTotal = SU1 & Readonly<{ cacheCreationInputTokens: number; cacheReadInputTokens: number }>;

type Obj = Record<string, unknown>;
type Frame = { o: boolean; t: Obj | unknown[]; seen: Set<string> | null; p: string; rp: string; k: string | null; i: number; s: number; st: string };
type Span = readonly [string, number, number];
/** Result of bounded iterative JSON object parsing (REQ-SEC-055, REQ-SEC-058, REQ-SEC-082, REQ-SEC-083). */
export type JsonParseOut =
  | { ok: true; value: Obj; dups: readonly { offset: number; length: number; key: string }[]; rawNumbers: Record<string, string>; spans: readonly Span[] }
  | { ok: false; kind: 'limit'; reason: 'nesting' | 'jsonValues' }
  | { ok: false; kind: 'syntax' };

const DEFAULT_LIMITS: R.ParseLimits = { parseBytes: 4 * 1024 * 1024, jsonValues: 1_000_000, nesting: 256 };
const [UTF8_ENC, UTF8_DEC] = [new TextEncoder(), new TextDecoder('utf-8', { fatal: true })];
const ISO_TS_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2})(?:\.(\d+))?)?([Zz]|[+-]\d{2}:\d{2})?$/;
const NUM_RE = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const SYNTAX: JsonParseOut = { ok: false, kind: 'syntax' };
const SECRET_PATTERNS: readonly (readonly [string, RegExp])[] = [
  ['anthropic-api-key', /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g],
  ['openai-api-key', /\bsk-(?:proj|svcacct)-[A-Za-z0-9_-]{20,}\b/g],
  ['github-token', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/g],
  ['aws-access-key-id', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['private-key-header', /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g],
  ['bearer-token', /\bBearer [A-Za-z0-9._~+/=-]{20,}\b/g],
];
const E1 = { kind: 'unparsed', role: 'none', naturalKey: null, tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' } as const;
const E2 = { harnessVersion: null, sessionId: null, agentId: null, isSidechain: false, parentUuid: null, logicalParentUuid: null, messageId: null } as const;
const E3 = { requestId: null, requestRef: null, model: null, usage: null, toolCalls: [], toolResults: [], uninterpreted: [], uninterpretedPaths: [] } as const;
const emptyRec = (lineNo: number, byteOffset: number, recordSha256: string): R.ParsedRecord =>
  Object.assign({}, E1, E2, E3, { lineNo, byteOffset, recordSha256, rawNumbers: Object.create(null) as Record<string, string>, data: null });
// A raw-number path escapes `\`, `.`, `[` and `]` inside each key with `\`, so no two values share one path (REQ-ING-008).
const escKey = (k: string): string => k.replace(/[\\.[\]]/g, '\\$&');
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const defineProp = (o: Obj, k: string, value: unknown) => Object.defineProperty(o, k, { value, enumerable: true, writable: true, configurable: true });
function tryOrNull<T>(fn: () => T): T | null {
  try {
    return fn();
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
function codePointCompare(a: string, b: string): number {
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    const [ca, cb] = [a.codePointAt(i) ?? 0, b.codePointAt(j) ?? 0];
    if (ca !== cb) return ca - cb;
    [i, j] = [i + (ca > 0xffff ? 2 : 1), j + (cb > 0xffff ? 2 : 1)];
  }
  return a.length - b.length;
}
function pickDominant(counts: Map<string, number>): string | null {
  let [best, bestN]: [string | null, number] = [null, 0];
  for (const [k, n] of counts) if (n > bestN || (n === bestN && best !== null && codePointCompare(k, best) < 0)) [best, bestN] = [k, n];
  return best;
}
function parseTimestamp(raw: string | null): Pick<R.ParsedRecord, 'tsRaw' | 'tsUtc' | 'tsPrecision' | 'tsZoneSource' | 'tsSource'> {
  if (raw === null) return { tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' };
  const m = ISO_TS_RE.exec(raw);
  const f = m?.[4];
  const tsPrecision: R.ParsedRecord['tsPrecision'] = !m ? 'none' : !m[3] ? 'min' : !f ? 's' : f.length <= 3 ? 'ms' : f.length <= 6 ? 'µs' : 'ns';
  const d = m?.[5] ? new Date(raw) : null;
  const ok = d !== null && !Number.isNaN(d.getTime());
  return { tsRaw: raw, tsUtc: ok ? d.toISOString() : null, tsPrecision, tsZoneSource: ok ? 'written' : 'none', tsSource: 'recorded' };
}
function pyJsonDumps(v: unknown): string | null {
  if (v === null || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'string') return v.isWellFormed() ? JSON.stringify(v) : null;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
  if (Array.isArray(v)) {
    const out = v.map(pyJsonDumps);
    return out.includes(null) ? null : '[' + out.join(',') + ']';
  }
  if (!isObj(v)) return null;
  const ks = Object.keys(v).sort(codePointCompare);
  const vals = ks.map((k) => pyJsonDumps(v[k]));
  return vals.includes(null) ? null : '{' + ks.map((k, i) => `${JSON.stringify(k)}:${vals[i]}`).join(',') + '}';
}

/** Parses a single JSON object string iteratively in linear time while enforcing nesting and value caps, null-prototype objects, raw numbers, and duplicate-key byte offsets (REQ-SEC-055, REQ-SEC-058, REQ-SEC-082, REQ-SEC-083, REQ-ING-022).
 * @pre `text` is a decoded UTF-8 JSON line; `lineOffset` is its non-negative file byte offset; `limits` specifies positive `nesting` and `jsonValues` caps.
 * @post Returns `{ ok: true, value, dups, rawNumbers, spans }` on valid JSON objects with O(n) UTF-8 byte offsets, or `{ ok: false, kind: 'limit' | 'syntax' }`. `rawNumbers` maps the path of each number `value` holds to its source text (REQ-ING-008): keys joined by `.` (a top-level key has no leading dot), array indexes as `[i]`, and `\`, `.`, `[` and `]` inside a key escaped with `\`; a repeated key keeps its last member, as `value` does.
 * @undefinedBehaviour Never throws or mutates `Object.prototype`; non-object JSON roots return `{ ok: false, kind: 'syntax' }`. */
export function parseJsonObjectBounded(text: string, lineOffset: number, limits: R.ParseLimits): JsonParseOut {
  const len = text.length;
  let [pos, values, hasRoot]: [number, number, boolean] = [0, 0, false];
  let root: unknown;
  const [stack, rawDups, spans]: [Frame[], [number, number, string][], Span[]] = [[], [], []];
  const rawNumbers: Record<string, string> = Object.create(null);
  const readStr = (): [string, number, number] | null => {
    const s = pos;
    for (pos += 1; pos < len; pos += 1) {
      const c = text.charCodeAt(pos);
      if (c === 34) {
        pos += 1;
        const v = tryOrNull(() => JSON.parse(text.slice(s, pos)) as string);
        return v === null ? null : [v, s, pos];
      }
      if (c === 92) pos += 1;
      else if (c < 32) return null;
    }
    return null;
  };
  // A repeated key replaces its earlier member, whose raw numbers leave with it; each replaced value is walked once.
  const forget = (v: unknown, rp: string): void => {
    if (typeof v === 'number') Reflect.deleteProperty(rawNumbers, rp);
    else if (Array.isArray(v)) v.forEach((x, i) => void forget(x, `${rp}[${i}]`));
    else if (isObj(v)) for (const k of Object.keys(v)) forget(v[k], `${rp}.${escKey(k)}`);
  };
  const attach = (val: unknown, start: number, end: number, rawNum?: string): readonly [string, string] => {
    const top = stack[stack.length - 1];
    if (!top) {
      [root, hasRoot] = [val, true];
      return ['', ''];
    }
    const p = top.o ? (top.p ? `${top.p}.${top.k ?? ''}` : (top.k ?? '')) : `${top.p}[${top.i}]`;
    const rp = top.o ? (stack.length > 1 ? `${top.rp}.${escKey(top.k ?? '')}` : escKey(top.k ?? '')) : `${top.rp}[${top.i}]`;
    if (top.o && Object.hasOwn(top.t, top.k ?? '')) forget((top.t as Obj)[top.k ?? ''], rp);
    if (rawNum !== undefined) rawNumbers[rp] = rawNum;
    if (top.o) {
      if (end > start) spans.push([p, start, end]);
      defineProp(top.t as Obj, top.k ?? '', val);
      [top.k, top.st] = [null, ','];
    } else {
      (top.t as unknown[]).push(val);
      [top.i, top.st] = [top.i + 1, ','];
    }
    return [p, rp];
  };
  while (true) {
    while (pos < len && (text.charCodeAt(pos) === 32 || text.charCodeAt(pos) === 9 || text.charCodeAt(pos) === 10 || text.charCodeAt(pos) === 13)) pos += 1;
    const top = stack[stack.length - 1];
    if (!top && hasRoot) {
      if (pos !== len || !isObj(root)) return SYNTAX;
      const u8 = rawDups.length > 0 ? utf8Offsets(text) : null;
      const dups = u8 ? rawDups.map(([a, b, key]) => ({ offset: lineOffset + u8[a], length: u8[b] - u8[a], key })) : [];
      return { ok: true, value: root, dups, rawNumbers, spans };
    }
    if (pos >= len) return SYNTAX;
    if (top) {
      const [c, closeCh] = [text.charCodeAt(pos), top.o ? 125 : 93];
      if ((top.st === 'k0' || top.st === 'v0' || top.st === ',') && c === closeCh) {
        pos += 1;
        const f = stack.pop();
        if (f?.p) spans.push([f.p, f.s, pos]);
        continue;
      }
      if (top.st === ',' || top.st === ':') {
        if (c !== (top.st === ',' ? 44 : 58)) return SYNTAX;
        [pos, top.st] = [pos + 1, top.st === ',' && top.o ? 'k' : 'v'];
        continue;
      }
      if (top.o && (top.st === 'k0' || top.st === 'k')) {
        if (c !== 34) return SYNTAX;
        const s = readStr();
        if (!s) return SYNTAX;
        if (top.seen?.has(s[0])) rawDups.push([s[1], s[2], s[0]]);
        else top.seen?.add(s[0]);
        [top.k, top.st] = [s[0], ':'];
        continue;
      }
    }
    values += 1;
    if (values > limits.jsonValues) return { ok: false, kind: 'limit', reason: 'jsonValues' };
    const c = text.charCodeAt(pos);
    const kw: readonly [string, unknown] | null = c === 116 ? ['true', true] : c === 102 ? ['false', false] : c === 110 ? ['null', null] : null;
    if (c === 123 || c === 91) {
      if (stack.length + 1 > limits.nesting) return { ok: false, kind: 'limit', reason: 'nesting' };
      const [s, o] = [pos, c === 123];
      const t = o ? (Object.create(null) as Obj) : ([] as unknown[]);
      pos += 1;
      const [p, rp] = attach(t, s, s);
      stack.push({ o, t, seen: o ? new Set() : null, p, rp, k: null, i: 0, s, st: o ? 'k0' : 'v0' });
    } else if (c === 34) {
      const s = readStr();
      if (!s) return SYNTAX;
      attach(s[0], s[1], s[2]);
    } else if (kw && text.startsWith(kw[0], pos)) {
      attach(kw[1], pos, pos + kw[0].length);
      pos += kw[0].length;
    } else if (c === 45 || (c >= 48 && c <= 57)) {
      NUM_RE.lastIndex = pos;
      const m = NUM_RE.exec(text);
      if (!m) return SYNTAX;
      attach(Number(m[0]), pos, pos + m[0].length, m[0]);
      pos += m[0].length;
    } else return SYNTAX;
  }
}

/** Scans raw text in linear time for non-blocking secret-like patterns and returns counts without secret values (REQ-PRV-012, REQ-PRV-056, REQ-PRV-057).
 * @pre `text` is a decoded UTF-8 string.
 * @post Returns a `SecretScanReport` with `SECRET_PATTERN_LIST_VERSION`, per-pattern counts, and `total` without matched token values.
 * @undefinedBehaviour None; operates purely on `text` in O(n) time with no side effects. */
export function scanSecrets(text: string): R.SecretScanReport {
  const counts: Record<string, number> = {};
  let total = 0;
  for (const [id, re] of SECRET_PATTERNS) {
    let n = 0;
    for (re.lastIndex = 0; re.exec(text) !== null; ) n += 1;
    if (n > 0) [counts[id], total] = [n, total + n];
  }
  return { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts, total };
}

/** Deterministically parses raw Claude Code JSONL bytes into one record per physical line, observations, links, timestamp inversions, and secret counts (REQ-ING-002, REQ-ING-006..014, REQ-ING-027, REQ-ING-028, REQ-ING-032, REQ-ING-033, REQ-PRV-013, REQ-PRV-014, REQ-PRV-016, REQ-PRV-019, REQ-PRV-059, REQ-PRV-060, REQ-PRV-062, REQ-PRV-074, REQ-PRV-092, REQ-SEC-055, REQ-SEC-058, REQ-SEC-077, REQ-SEC-082, REQ-SEC-083, REQ-SEC-100, REQ-SEC-103).
 * @pre `bytes` holds unmodified source file bytes; optional `limits` sets positive `parseBytes`, `jsonValues`, and `nesting` caps.
 * @post Produces one `ParsedRecord` per physical line in file order without mutating `bytes` or doing I/O, preserving raw numbers, null-prototype objects, and uninterpreted spans for unknown types or fields.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, hostile keys, deep nesting, or oversized lines; emits `unparsed` records and observations. */
export function parseClaudeCodeJsonl(bytes: Uint8Array, limits?: R.ParseLimits): R.ParsedTranscriptResult {
  const lim = limits ?? DEFAULT_LIMITS;
  const [records, observations, timestampInversions]: [R.ParsedRecord[], R.ParseObservation[], number[]] = [[], [], []];
  const [sessionCounts, agentCounts] = [new Map<string, number>(), new Map<string, number>()];
  const secretCounts: Record<string, number> = {};
  let [secretTotal, hasSidechain, damaged, prevTimedUtc]: [number, boolean, boolean, string | null] = [0, false, false, null];
  const obs = (kind: R.ParseObservation['kind'], lineNo: number, detail: Record<string, string | number>) => observations.push({ kind, lineNo, detail });

  for (const line of splitLines(bytes).lines) {
    const over = line.bytes.byteLength > lim.parseBytes;
    const decoded = over ? null : tryOrNull(() => UTF8_DEC.decode(line.bytes));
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
    const known = rawType !== null && CLAUDE_CODE_TYPES.has(rawType);
    const [kind, msg] = [known ? rawType : 'unknown', isObj(obj.message) ? obj.message : null];
    const [content, tc, tr]: [unknown, { id: string; name: string }[], { toolUseId: string; isError: boolean }[]] = [msg?.content ?? null, [], []];
    let allTr = Array.isArray(content) && content.length > 0;
    if (Array.isArray(content))
      for (const it of content) {
        if (isObj(it) && it.type === 'tool_use' && typeof it.id === 'string' && typeof it.name === 'string') tc.push({ id: it.id, name: it.name });
        if (isObj(it) && it.type === 'tool_result' && typeof it.tool_use_id === 'string') tr.push({ toolUseId: it.tool_use_id, isError: it.is_error === true });
        else allTr = false;
      }
    let role: R.ParsedRecord['role'] = known ? 'harness' : 'none';
    if (kind === 'assistant') role = 'assistant';
    else if (kind === 'user') role = allTr ? 'tool' : 'user';
    const [naturalKey, ts] = [!known ? null : (str(obj.uuid) ?? (kind === 'api-request' ? str(obj.id) : null)), parseTimestamp(str(obj.timestamp))];
    if (ts.tsUtc !== null) {
      if (prevTimedUtc !== null && ts.tsUtc < prevTimedUtc) timestampInversions.push(line.lineNo);
      prevTimedUtc = ts.tsUtc;
    }
    const [sessionId, agentId, isSidechain] = [str(obj.sessionId), str(obj.agentId), obj.isSidechain === true];
    if (sessionId) sessionCounts.set(sessionId, (sessionCounts.get(sessionId) ?? 0) + 1);
    if (agentId) agentCounts.set(agentId, (agentCounts.get(agentId) ?? 0) + 1);
    if (isSidechain) hasSidechain = true;
    const uSpans = known ? parsed.spans.filter(([p]) => !KNOWN_TOP.has(p.split('.')[0].split('[')[0])) : parsed.spans;
    const u8 = uSpans.length > 0 ? utf8Offsets(decoded) : null;
    const u = u8 ? uSpans.map(([, s, e]) => [String(u8[s]), String(u8[e] - u8[s])] as const) : [];
    const a = { kind, role, naturalKey, ...ts, harnessVersion: str(obj.version), sessionId, agentId, isSidechain };
    const b = { parentUuid: str(obj.parentUuid), logicalParentUuid: str(obj.logicalParentUuid), messageId: str(msg?.id), requestId: str(obj.requestId) };
    const c = { requestRef: str(obj.requestRef), model: str(msg?.model), usage: isObj(msg?.usage) ? msg.usage : null, toolCalls: tc, toolResults: tr };
    const d = { uninterpreted: u, uninterpretedPaths: uSpans.map(([p]) => p), rawNumbers: parsed.rawNumbers, data: obj };
    records.push(Object.assign(emptyRec(line.lineNo, line.byteOffset, line.sha256), a, b, c, d));
  }

  const [sessionNativeId, domAgent] = [pickDominant(sessionCounts), pickDominant(agentCounts)];
  const identity = sessionNativeId ? `claude-code:${sessionNativeId}:${hasSidechain ? (domAgent ?? 'sidechain') : 'main'}` : null;
  const [uuids, toolIds, reqIds, shapeHashes, blobHashes] = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
  for (const r of records) {
    if (r.naturalKey) (r.kind === 'api-request' ? reqIds : uuids).add(r.naturalKey);
    if (r.kind === 'api-request-shape' && typeof r.data?.shapeHash === 'string') shapeHashes.add(r.data.shapeHash);
    if (r.kind === 'api-request-blob' && typeof r.data?.hash === 'string') blobHashes.add(r.data.hash);
    for (const tc of r.toolCalls) toolIds.add(tc.id);
  }
  const links: R.DerivedLink[] = [];
  const add = (kind: string, from: string, to: string, resolved: boolean) => links.push({ kind, method: 'id', from, to, resolved });
  for (const r of records) {
    const [from, d] = [r.naturalKey ?? String(r.lineNo), r.data];
    if (r.parentUuid) add('parent', from, r.parentUuid, uuids.has(r.parentUuid));
    if (r.logicalParentUuid) add('logical-parent', from, r.logicalParentUuid, uuids.has(r.logicalParentUuid));
    for (const tr of r.toolResults) add('tool-result', from, tr.toolUseId, toolIds.has(tr.toolUseId));
    if (r.requestRef) add('request-ref', from, r.requestRef, reqIds.has(r.requestRef));
    if (!d) continue;
    const [srcAsst, cid] = [str(d.sourceToolAssistantUUID), r.kind === 'continued-in' ? str(d.continuedInSessionId) : null];
    if (srcAsst) add('source-tool-assistant', from, srcAsst, uuids.has(srcAsst));
    if (r.kind === 'api-request') {
      const [base, sh] = [str(d.base), str(d.shapeHash)];
      if (base) add('api-request-base', from, base, reqIds.has(base));
      if (sh) add('api-request-shape', from, sh, shapeHashes.has(sh));
      if (Array.isArray(d.tail)) for (const h of d.tail) if (typeof h === 'string') add('api-request-blob', from, h, blobHashes.has(h));
    }
    if (cid) add('continued-in', sessionNativeId ?? from, cid, cid === sessionNativeId);
    if (r.kind === 'derived-from' && Array.isArray(d.sessions))
      for (const s of d.sessions) if (isObj(s) && typeof s.id === 'string') add('derived-from', sessionNativeId ?? from, s.id, s.id === sessionNativeId);
    if (isObj(d.toolUseResult) && typeof d.toolUseResult.agentId === 'string') add('subagent', from, d.toolUseResult.agentId, false);
  }
  const secrets = { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts: secretCounts, total: secretTotal };
  const r1 = { adapter: 'claude-code', adapterVersion: CLAUDE_CODE_ADAPTER_VERSION, harness: 'claude-code', identity, sessionNativeId };
  return { ...r1, mixedSessionIds: sessionCounts.size > 1, damaged, records, observations, links, timestampInversions, secrets };
}

/** Verifies the harness-native SHA-256 hash of a Claude Code `api-request-blob` record using Python-compatible canonical JSON serialization (REQ-ING-016, REQ-PRV-028).
 * @pre `record` is a `ParsedRecord` produced by `parseClaudeCodeJsonl`.
 * @post Returns `'verified'` on match, `'failed'` on mismatch or malformed blob, or `'not-applicable'` for non-blob records.
 * @undefinedBehaviour Never mutates `record`; returns `'failed'` if a blob record lacks a valid `hash` or `message`. */
export function verifyClaudeApiBlobHash(record: R.ParsedRecord): ApiBlobVerification {
  if (record.kind !== 'api-request-blob') return { lineNo: record.lineNo, expectedHash: '', actualHash: '', status: 'not-applicable' };
  const [expectedHash, msg] = [str(record.data?.hash) ?? '', isObj(record.data?.message) ? record.data.message : null];
  const fail = (actualHash = ''): ApiBlobVerification => ({ lineNo: record.lineNo, expectedHash, actualHash, status: 'failed' });
  if (!expectedHash || !msg) return fail();
  const norm = Object.create(null) as Obj;
  for (const k of Object.keys(msg)) defineProp(norm, k, k === 'content' && typeof msg[k] === 'string' ? [{ type: 'text', text: msg[k] }] : msg[k]);
  const serialized = pyJsonDumps(norm);
  const actualHash = serialized !== null ? hashBytes(UTF8_ENC.encode(serialized)) : '';
  return actualHash && actualHash === expectedHash ? { lineNo: record.lineNo, expectedHash, actualHash, status: 'verified' } : fail(actualHash);
}

/** Computes deduplicated token usage across split Claude Code assistant responses using `usage-last-of-group` (REQ-PRV-038, REQ-ING-011).
 * @pre `records` is an ordered list of `ParsedRecord` entries from a Claude Code transcript.
 * @post Groups split assistant records sharing `messageId` and sums usage once per group from the final record in file order without mutating `records`.
 * @undefinedBehaviour Records without numeric usage counters contribute zero tokens and do not throw. */
export function computeSplitUsage(records: readonly R.ParsedRecord[]): SplitUsageTotal {
  const groups = new Map<string, Readonly<Obj>>();
  for (const r of records) if (r.kind === 'assistant' && r.messageId && r.usage) groups.set(r.messageId, r.usage);
  const sum = (k: string) => [...groups.values()].reduce((a, u) => a + num(u[k]), 0);
  const t1 = { method: 'usage-last-of-group' as const, messageGroups: groups.size, inputTokens: sum('input_tokens'), outputTokens: sum('output_tokens') };
  return { ...t1, cacheCreationInputTokens: sum('cache_creation_input_tokens'), cacheReadInputTokens: sum('cache_read_input_tokens') };
}

/** Declarative Claude Code `IngestAdapter` registration binding metadata, claim rules, field catalog, content signature matcher, and pure byte parser (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-037, REQ-ING-038, REQ-SEC-100, REQ-SEC-102, REQ-SEC-103, REQ-SEC-108).
 * @pre Passed to the ingest router via `IngestOptions.adapters` or invoked directly on raw transcript bytes.
 * @post Exposes immutable adapter metadata and deterministic, I/O-free JSONL matching and parsing.
 * @undefinedBehaviour None; delegates parsing to `parseClaudeCodeJsonl`. */
export const claudeCodeAdapter: R.IngestAdapter = {
  name: 'claude-code',
  version: CLAUDE_CODE_ADAPTER_VERSION,
  harness: 'claude-code',
  retention: '30 days default (configurable via cleanupPeriodDays)',
  claimRules: ['**/*.jsonl', '**/subagents/workflows/*/journal.jsonl', '**/subagents/**/*.meta.json', '**/tool-results/*.txt'],
  credentialNames: ['.credentials.json', 'credentials.json'],
  nativeHashes: ['api-request-blob.hash'],
  catalog: CLAUDE_CODE_FIELD_CATALOG,
  matchJsonlLine: (o) => typeof o.type === 'string' && CLAUDE_CODE_TYPES.has(o.type),
  parseBytes: parseClaudeCodeJsonl,
};
