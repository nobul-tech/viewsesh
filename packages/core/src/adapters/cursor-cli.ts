import type * as R from '../ingest/router.ts';
import type { SqliteColumnCell, SqliteTableDump } from '../ingest/sqlite-worker.ts';
import { canonicalJson, hashBytes, hashCanonicalJson, SHA256_HEX_RE, splitLines, toHex } from '../provenance/hash.ts';
import { parseJsonObjectBounded, SECRET_PATTERN_LIST_VERSION, scanSecrets } from './claude-code.ts';

/** Semantic version of the Cursor CLI ingest adapter (REQ-ING-001, REQ-ING-041).
 * @pre None; immutable SemVer constant.
 * @post Exposes the exact SemVer 2.0.0 version string `'0.1.1'`: 0.1.1 reads an identity row's `createdAt` or `createdAtMs` from its own top-level field where 0.1.0 could read an empty key's nested one.
 * @undefinedBehaviour None. */
export const CURSOR_CLI_ADAPTER_VERSION = '0.1.1';

const CAT_TEXT =
  'meta.0.agentId;string;harness;other meta.0.latestRootBlobId;string;harness;other meta.0.name;string;text;other;p meta.0.mode;string;harness;other ' +
  'meta.0.isRunEverything;boolean;harness;other meta.0.createdAt;integer;harness;other meta.0.lastUsedModel;string;harness;other ' +
  'meta.0.blobEncryptionKey;string;none;other;k ItemTable.agentHost:sessionManifest.sessionId;string;harness;other ' +
  'ItemTable.agentHost:sessionManifest.origin;string;harness;other ItemTable.agentHost:sessionManifest.createdAtMs;integer;harness;other ' +
  'ItemTable.agentHost:sessionManifest.latestRootBlobIdHex;string;harness;other ItemTable.agentHost:turnModel.modelId;string;harness;other ' +
  'ItemTable.agentHost:listingProjection.title;string;text;other;p role;string;harness;other id;string;harness;other content;string|array;text;message-text ' +
  'content[].type;string;harness;other content[].text;string;text;message-text content[].toolName;string;tool;tool-name ' +
  'content[].toolCallId;string;tool;other content[].args;object;tool;tool-arguments content[].args.command;string;tool;command-line ' +
  'content[].args.path;string;harness;other;p content[].result;string;tool;tool-result content[].mimeType;string;harness;other ' +
  'content[].image;object;none;other message.content;array;text;message-text message.content[].text;string;text;message-text ' +
  'message.content[].name;string;tool;tool-name message.content[].id;string;tool;other message.content[].input;object;tool;tool-arguments ' +
  'message.content[].input.command;string;tool;command-line message.content[].input.path;string;harness;other;p ' +
  'providerOptions.cursor.requestId;string;harness;other providerOptions.cursor.modelName;string;harness;other ' +
  'providerOptions.cursor.modelProviderMessageId;string;harness;other providerOptions.cursor.highLevelToolCallResult;object;tool;tool-result ' +
  'state.previous_workspace_uris;array;harness;other;p state.read_paths;array;harness;other;p state.tracked_git_repo_branches;array;harness;other;p ' +
  'state.file_states_v2;object;harness;other;p state.agent_type;string;harness;other state.conversation_started_timestamp_ms;integer;harness;other ' +
  'state.conversation_started_time_zone;string;harness;other user_message.text;string;text;message-text;p user_message.message_id;string;harness;other ' +
  'user_message.started_at_ms;integer;harness;other step.assistant_message.text;string;text;message-text step.thinking_message.text;string;text;message-text ' +
  'step.tool_call.shell.command;string;tool;command-line step.tool_call.shell.working_directory;string;harness;other;p ' +
  'step.tool_call.shell.stdout;string;tool;command-output step.tool_call.shell.stderr;string;tool;command-output ' +
  'step.tool_call.edit.path;string;harness;other;p step.tool_call.edit.diff_string;string;tool;tool-result todo.content;string;text;other';

/** Field catalog declaring search role, render role, tab width, key, and personal-data markers for Cursor CLI fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-PRV-017, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array built from research 7141-2 and 7141-20 field names (D7141-053).
 * @post Every entry provides `path`, `type`, `searchRole`, `renderRole`, `tabWidth` (8), and `key`/`personal` markers where applicable.
 * @undefinedBehaviour None. */
export const CURSOR_CLI_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = CAT_TEXT.split(' ').map((row) => {
  const [path, type, s, r, f] = row.split(';');
  const flag = f === 'k' ? { key: true as const } : f === 'p' ? { personal: true as const } : {};
  return { path, type, searchRole: s as R.SearchRole, renderRole: r as R.RenderRole, tabWidth: 8, ...flag };
});

export type CursorCliSqliteDumpInput = Readonly<{ tables: readonly SqliteTableDump[]; sqliteVersion?: string }>;
export type CursorCliArtifactInput =
  | Readonly<{ kind: 'jsonl'; bytes: Uint8Array; relPath?: string }>
  | Readonly<{ kind: 'sqlite'; dump: CursorCliSqliteDumpInput }>;
export type CursorBlobVerification = Readonly<{
  table: string;
  key: string;
  expectedHash: string;
  actualHash: string;
  status: 'verified' | 'failed' | 'not-applicable';
}>;

type Obj = Record<string, unknown>;
type TsFields = Pick<R.ParsedRecord, 'tsRaw' | 'tsUtc' | 'tsPrecision' | 'tsZoneSource' | 'tsSource'>;
type WireField = { no: number; wt: number; off: number; len: number; valOff: number; int: bigint | null; bytes: Uint8Array | null };
type WireRes = { fields: WireField[]; limitHit: boolean; truncatedOff: number | null; valid: boolean };
const DEFAULT_LIMITS: R.ParseLimits = { parseBytes: 4 * 1024 * 1024, jsonValues: 1_000_000, nesting: 256 };
const [UTF8_ENC, UTF8_DEC, UTF8_LOOSE] = [new TextEncoder(), new TextDecoder('utf-8', { fatal: true }), new TextDecoder('utf-8')];
const CANON_ROLES = new Set<R.ParsedRecord['role']>(['user', 'assistant', 'tool', 'system', 'harness', 'none']);
const KNOWN_MSG = new Set(['role', 'content', 'id', 'providerOptions']);
const KNOWN_META = new Set(['agentId', 'latestRootBlobId', 'name', 'mode', 'isRunEverything', 'createdAt', 'lastUsedModel', 'blobEncryptionKey']);
const STATE_KNOWN = new Set([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 21, 22, 26, 27, 31, 38, 39, 40, 46, 49]);
const UM_KNOWN = new Set([1, 2, 3, 4, 10, 11, 17, 18, 19, 25, 26, 27, 38, 1003, 1004]);
const TURN_KNOWN = new Set([1, 2, 3, 4, 5, 9, 10, 17]);
const ASST_KNOWN = new Set([1, 2, 3, 1000, 1001]);
const THINK_KNOWN = new Set([1, 2, 3, 4, 5, 1000, 1001]);
const TOOL_META_KNOWN = new Set([54, 57, 59, 60, 1005, 1006]);
const TODO_KNOWN = new Set([1, 2, 3, 4, 5, 6]);
const AGENT_TR_RE = /(?:^|\/)agent-transcripts\/([^/]+)\//;
const SUBAGENT_TR_RE = /(?:^|\/)subagents\/([^/]+)\.jsonl$/;
const TAG_RE =
  /^(?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday),\s+([A-Z][a-z]+)\s+(\d{1,2}),\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s+(AM|PM)\s+\(UTC([+-]\d{1,2})(?::(\d{2}))?\)$/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NO_TS: TsFields = { tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' };
const E1 = { kind: 'unparsed', role: 'none', naturalKey: null, ...NO_TS } as const;
const E2 = { harnessVersion: null, sessionId: null, agentId: null, isSidechain: false, parentUuid: null, logicalParentUuid: null, messageId: null } as const;
const E3 = { requestId: null, requestRef: null, model: null, usage: null, toolCalls: [], toolResults: [], uninterpreted: [], uninterpretedPaths: [] } as const;
const emptyRec = (lineNo: number, byteOffset: number, recordSha256: string): R.ParsedRecord =>
  Object.assign({}, E1, E2, E3, { lineNo, byteOffset, recordSha256, rawNumbers: Object.create(null) as Record<string, string>, data: null });
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const cell = (cells: readonly SqliteColumnCell[], name: string) => cells.find((c) => c.name === name);
const mapRole = (raw: string | null): R.ParsedRecord['role'] =>
  raw !== null && CANON_ROLES.has(raw as R.ParsedRecord['role']) ? (raw as R.ParsedRecord['role']) : 'none';
const hexToBytes = (hex: string): Uint8Array => Uint8Array.from({ length: hex.length >> 1 }, (_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));
const bytesToHex = (b: Uint8Array): string => toHex(b);
const isHexEven = (s: string): boolean => s.length > 0 && s.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(s);
const cmpUtf8 = (a: string, b: string): number => {
  const [ba, bb] = [UTF8_ENC.encode(a), UTF8_ENC.encode(b)];
  for (let i = 0, n = Math.min(ba.length, bb.length); i < n; i += 1) if (ba[i] !== bb[i]) return ba[i] - bb[i];
  return ba.length - bb.length;
};
const decodeUtf8 = (b: Uint8Array): string | null => {
  try {
    return UTF8_DEC.decode(b);
  } catch {
    return null;
  }
};
const cellBytes = (c: SqliteColumnCell | undefined): Uint8Array => {
  if (!c || c.t === 'null') return new Uint8Array();
  return c.t === 'text' || c.t === 'blob' ? hexToBytes(c.v) : UTF8_ENC.encode(c.v);
};
const addSecrets = (text: string, counts: Record<string, number>): number => {
  const rep = scanSecrets(text);
  for (const [k, n] of Object.entries(rep.counts)) counts[k] = (counts[k] ?? 0) + n;
  return rep.total;
};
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
function mkRes(patch: Partial<R.ParsedTranscriptResult>, counts: Record<string, number> = {}, total = 0): R.ParsedTranscriptResult {
  const base = { adapter: 'cursor-cli', adapterVersion: CURSOR_CLI_ADAPTER_VERSION, harness: 'cursor-cli', identity: null, sessionNativeId: null };
  const empty = { mixedSessionIds: false, damaged: false, records: [], observations: [], links: [], timestampInversions: [] };
  return { ...base, ...empty, secrets: { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts, total }, ...patch };
}
function formatEpochTs(raw: bigint, unit: 'ms' | 'µs'): TsFields {
  let [ms, sub] = unit === 'ms' ? [raw, 0n] : [raw / 1000n, raw % 1000n];
  if (sub < 0n) [ms, sub] = [ms - 1n, sub + 1000n];
  if (ms < -8_640_000_000_000_000n || ms > 8_640_000_000_000_000n) return NO_TS;
  const d = new Date(Number(ms));
  if (Number.isNaN(d.getTime())) return NO_TS;
  const tsUtc = unit === 'ms' ? d.toISOString() : d.toISOString().replace(/Z$/, `${sub.toString().padStart(3, '0')}Z`);
  return { tsRaw: raw.toString(), tsUtc, tsPrecision: unit, tsZoneSource: 'written', tsSource: 'recorded' };
}
function parseEpochRaw(rawNum: string | undefined, unit: 'ms' | 'µs'): TsFields {
  return rawNum !== undefined && /^-?\d+$/.test(rawNum) ? formatEpochTs(BigInt(rawNum), unit) : NO_TS;
}
function parseTagTs(text: string): TsFields {
  const s = text.indexOf('<timestamp>');
  const e = s >= 0 ? text.indexOf('</timestamp>', s + 11) : -1;
  if (s < 0 || e < 0) return NO_TS;
  const raw = text.slice(s + 11, e).trim();
  const m = TAG_RE.exec(raw);
  const mon = m ? MONTHS.indexOf(m[1]) : -1;
  if (!m || mon < 0) return NO_TS;
  const [day, yr, h12, min, ap, offH, offM] = [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), m[6], Number(m[7]), Number(m[8] ?? '0')];
  const h24 = (h12 % 12) + (ap === 'PM' ? 12 : 0);
  const offMin = offH < 0 ? offH * 60 - offM : offH * 60 + offM;
  const d = new Date(Date.UTC(yr, mon, day, h24, min) - offMin * 60_000);
  return Number.isNaN(d.getTime()) ? NO_TS : { tsRaw: raw, tsUtc: d.toISOString(), tsPrecision: 'min', tsZoneSource: 'written', tsSource: 'tag' };
}
function readWire(buf: Uint8Array, maxFields: number): WireRes {
  const fields: WireField[] = [];
  let i = 0;
  const varint = (): bigint | null => {
    let [v, shift] = [0n, 0n];
    while (i < buf.length && shift < 70n) {
      const b = buf[i++];
      v |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) return v;
      shift += 7n;
    }
    return null;
  };
  while (i < buf.length) {
    if (fields.length >= maxFields) return { fields, limitHit: true, truncatedOff: null, valid: false };
    const [start, tag] = [i, varint()];
    if (tag === null) return { fields, limitHit: false, truncatedOff: start, valid: false };
    const [no, wt] = [Number(tag >> 3n), Number(tag & 7n)];
    if (no < 1 || (wt !== 0 && wt !== 1 && wt !== 2 && wt !== 5)) return { fields, limitHit: false, truncatedOff: null, valid: false };
    if (wt === 0) {
      const v = varint();
      if (v === null) return { fields, limitHit: false, truncatedOff: start, valid: false };
      fields.push({ no, wt, off: start, len: i - start, valOff: i, int: v, bytes: null });
    } else {
      const lenBig = wt === 2 ? varint() : BigInt(wt === 1 ? 8 : 4);
      if (lenBig === null || lenBig < 0n || lenBig > BigInt(buf.length - i)) return { fields, limitHit: false, truncatedOff: start, valid: false };
      const [valOff, end] = [i, i + Number(lenBig)];
      fields.push({ no, wt, off: start, len: end - start, valOff, int: null, bytes: buf.subarray(valOff, end) });
      i = end;
    }
  }
  return { fields, limitHit: false, truncatedOff: null, valid: fields.length > 0 };
}

/** Verifies that a Cursor CLI blob key matches the SHA-256 of its raw value bytes (REQ-ING-017, REQ-PRV-028).
 * @pre `table` and `key` identify the SQLite key-value row; `valueBytes` holds its unmodified raw bytes.
 * @post Returns `'verified'`, `'failed'`, or `'not-applicable'` without mutating `valueBytes`.
 * @undefinedBehaviour None. */
export function verifyCursorBlobHash(table: string, key: string, valueBytes: Uint8Array): CursorBlobVerification {
  const expectedHash = table === 'blobs' ? key : table === 'cursorDiskKV' && key.startsWith('agentKv:blob:') ? key.slice(13) : '';
  if (!expectedHash) return { table, key, expectedHash: '', actualHash: '', status: 'not-applicable' };
  const actualHash = hashBytes(valueBytes);
  return { table, key, expectedHash, actualHash, status: SHA256_HEX_RE.test(expectedHash) && actualHash === expectedHash ? 'verified' : 'failed' };
}

/** Verifies every harness-native blob hash across a Cursor CLI 1.x or 2.x SQLite dump (REQ-ING-017, REQ-PRV-028).
 * @pre `dump` holds pre-extracted read-only SQLite tables from the isolated parse worker.
 * @post Returns one `CursorBlobVerification` entry per blob row in deterministic table/row order.
 * @undefinedBehaviour None. */
export function verifyCursorSqliteBlobs(dump: CursorCliSqliteDumpInput): CursorBlobVerification[] {
  const out: CursorBlobVerification[] = [];
  for (const tbl of [...dump.tables].sort((a, b) => cmpUtf8(a.name, b.name))) {
    if (tbl.name !== 'blobs' && tbl.name !== 'cursorDiskKV') continue;
    const [kCol, vCol] = tbl.name === 'blobs' ? ['id', 'data'] : ['key', 'value'];
    for (const row of tbl.rows) {
      const key = UTF8_LOOSE.decode(cellBytes(cell(row.cells, kCol)));
      const res = verifyCursorBlobHash(tbl.name, key, cellBytes(cell(row.cells, vCol)));
      if (res.status !== 'not-applicable') out.push(res);
    }
  }
  return out;
}

function parseJsonl(bytes: Uint8Array, lim: R.ParseLimits, relPath?: string): R.ParsedTranscriptResult {
  const [records, observations, secretCounts]: [R.ParsedRecord[], R.ParseObservation[], Record<string, number>] = [[], [], {}];
  let [secretTotal, damaged] = [0, false];
  const split = splitLines(bytes);
  const obs = (kind: R.ParseObservation['kind'], lineNo: number, detail: Record<string, string | number>) => observations.push({ kind, lineNo, detail });
  for (const line of split.lines) {
    const over = line.bytes.byteLength > lim.parseBytes;
    const decoded = over ? null : decodeUtf8(line.bytes);
    if (decoded !== null) secretTotal += addSecrets(decoded, secretCounts);
    const parsed = decoded !== null ? parseJsonObjectBounded(decoded, line.byteOffset, lim) : null;
    if (decoded === null || !parsed || !parsed.ok) {
      records.push(emptyRec(line.lineNo, line.byteOffset, line.sha256));
      if (over) obs('parse-limit', line.lineNo, { reason: 'parseBytes', bytes: line.bytes.byteLength, limit: lim.parseBytes });
      else if (parsed && !parsed.ok && parsed.kind === 'limit') obs('parse-limit', line.lineNo, { reason: parsed.reason, limit: lim[parsed.reason] });
      else damaged = true;
      continue;
    }
    for (const dup of parsed.dups) obs('duplicate-key', line.lineNo, dup);
    const obj = parsed.value;
    const msg = isObj(obj.message) ? obj.message : null;
    const toolCalls = Array.isArray(msg?.content)
      ? msg.content.flatMap((p) =>
          isObj(p) && p.type === 'tool_use' && typeof p.id === 'string' && typeof p.name === 'string' ? [{ id: p.id, name: p.name }] : [],
        )
      : [];
    const uSpans = parsed.spans.filter(([p]) => !KNOWN_MSG.has(p.split('.')[0].split('[')[0]) && p.split('.')[0] !== 'message');
    const u8 = uSpans.length > 0 ? utf8Offsets(decoded) : null;
    const uninterpreted = u8 ? uSpans.map(([, s, e]) => [String(u8[s]), String(u8[e] - u8[s])] as const) : [];
    const patch = {
      kind: 'message',
      role: mapRole(str(obj.role)),
      toolCalls,
      uninterpreted,
      uninterpretedPaths: uSpans.map(([p]) => p),
      rawNumbers: parsed.rawNumbers,
      data: obj,
    };
    records.push(Object.assign(emptyRec(line.lineNo, line.byteOffset, line.sha256), patch));
  }
  const identity = split.lines.length > 0 ? `cursor-cli:anon:${split.lines[0].sha256}` : null;
  const links: R.DerivedLink[] = [];
  if (identity && relPath) {
    const norm = relPath.replace(/\\/g, '/');
    const seen = new Set<string>();
    for (const m of [AGENT_TR_RE.exec(norm), SUBAGENT_TR_RE.exec(norm)]) {
      if (m?.[1] && !seen.has(m[1])) {
        seen.add(m[1]);
        links.push({ kind: 'store', method: 'path-id', from: identity, to: `cursor-cli:${m[1]}`, resolved: false });
      }
    }
  }
  return mkRes({ identity, damaged, records, observations, links }, secretCounts, secretTotal);
}

function parseSqliteDump(dump: CursorCliSqliteDumpInput, lim: R.ParseLimits): R.ParsedTranscriptResult {
  const [records, observations, links]: [R.ParsedRecord[], R.ParseObservation[], R.DerivedLink[]] = [[], [], []];
  const secretCounts: Record<string, number> = {};
  let [secretTotal, seq, damaged] = [0, 0, false];
  const sorted = [...dump.tables].sort((a, b) => cmpUtf8(a.name, b.name));
  const byName = new Map(sorted.map((t) => [t.name, t]));
  const is1x = byName.has('blobs') && byName.has('meta');
  const is2x = !is1x && byName.has('ItemTable') && byName.has('cursorDiskKV');
  const noId = (reason: string) => mkRes({ observations: [{ kind: 'no-identity', detail: { adapter: 'cursor-cli', reason } }] }, secretCounts, secretTotal);
  if (!is1x && !is2x) return noId('missing-required-table');
  const [kvTableName, hdrTableName] = is1x ? ['blobs', 'meta'] : ['cursorDiskKV', 'ItemTable'];
  const [hdrTbl, blobTbl] = [byName.get(hdrTableName), byName.get(kvTableName)];
  if (!hdrTbl || !blobTbl) return noId('missing-required-table');
  const idKey = is1x ? '0' : 'agentHost:sessionManifest';
  const idRows = hdrTbl.rows.filter((r) => decodeUtf8(cellBytes(cell(r.cells, 'key'))) === idKey);
  if (idRows.length !== 1) return noId(idRows.length === 0 ? 'missing-identity-row' : 'multiple-identity-rows');
  const rawIdBytes = cellBytes(cell(idRows[0].cells, 'value'));
  if (idRows[0].parseLimitReason || rawIdBytes.byteLength > lim.parseBytes) return noId('parse-limit');
  const idJsonText = is1x
    ? (() => {
        const h = decodeUtf8(rawIdBytes)?.trim() ?? '';
        return isHexEven(h) ? decodeUtf8(hexToBytes(h)) : null;
      })()
    : decodeUtf8(rawIdBytes);
  const idParsed = idJsonText !== null ? parseJsonObjectBounded(idJsonText, 0, lim) : null;
  const nativeId = idParsed?.ok ? str(idParsed.value[is1x ? 'agentId' : 'sessionId']) : null;
  if (!nativeId) return noId('empty-identity');

  // Pass 1: gather blob IDs, turn step refs, summary/archive refs, and snapshot message order for graph links
  const [blobIds, stepRefs, sumRefs, archRefs] = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
  const [mergedMsgs, seenMsgOcc]: [string[], Map<string, number>] = [[], new Map()];
  const [turnByReq, stepToolId, stepIsTool] = [new Map<string, string[]>(), new Map<string, string>(), new Set<string>()];
  const msgMeta = new Map<string, { reqId: string | null; toolCalls: string[] }>();
  for (const row of blobTbl.rows) {
    const [kCol, vCol] = is1x ? ['id', 'data'] : ['key', 'value'];
    const rawKey = UTF8_LOOSE.decode(cellBytes(cell(row.cells, kCol)));
    const bid = is1x ? rawKey : rawKey.startsWith('agentKv:blob:') ? rawKey.slice(13) : '';
    if (!bid) continue;
    blobIds.add(bid);
    if (row.parseLimitReason) continue;
    const vb = cellBytes(cell(row.cells, vCol));
    if (vb.byteLength > lim.parseBytes || (vb.length >= 3 && vb[0] === 0xff && vb[1] === 0xd8 && vb[2] === 0xff) || vb[0] === 0x7b) continue;
    const w = readWire(vb, lim.jsonValues);
    if (!w.valid) continue;
    const has = (no: number, wt?: number) => w.fields.some((f) => f.no === no && (wt === undefined || f.wt === wt));
    if (has(22, 2) || (has(26, 0) && has(27, 2))) {
      const snapOcc = new Map<string, number>();
      for (const f of w.fields) {
        if (f.no === 1 && f.wt === 2 && f.bytes?.length === 32) {
          const ref = bytesToHex(f.bytes);
          const occ = (snapOcc.get(ref) ?? 0) + 1;
          snapOcc.set(ref, occ);
          if (occ > (seenMsgOcc.get(ref) ?? 0)) {
            seenMsgOcc.set(ref, occ);
            mergedMsgs.push(ref);
          }
        } else if (f.no === 6 && f.wt === 2 && f.bytes?.length === 32) sumRefs.add(bytesToHex(f.bytes));
        else if ((f.no === 11 || f.no === 13) && f.wt === 2 && f.bytes?.length === 32) archRefs.add(bytesToHex(f.bytes));
      }
    } else if (w.fields.length === 1 && w.fields[0].no === 1 && w.fields[0].wt === 2 && w.fields[0].bytes) {
      const inner = readWire(w.fields[0].bytes, lim.jsonValues);
      if (inner.valid && inner.fields.some((f) => f.no === 1 && f.wt === 2 && f.bytes?.length === 32) && inner.fields.some((f) => f.no === 3 && f.wt === 2)) {
        const steps: string[] = [];
        let reqId = '';
        for (const f of inner.fields) {
          if (f.no === 2 && f.wt === 2 && f.bytes?.length === 32) {
            const sref = bytesToHex(f.bytes);
            stepRefs.add(sref);
            steps.push(sref);
          } else if (f.no === 3 && f.wt === 2 && f.bytes) reqId = decodeUtf8(f.bytes) ?? '';
        }
        if (reqId) turnByReq.set(reqId, steps);
      }
    }
  }

  const refPairs = new Set<string>();
  const addRefLink = (from: string, to: string) => {
    const k = `${from}\0${to}`;
    if (!refPairs.has(k)) {
      refPairs.add(k);
      links.push({ kind: 'blob-ref', method: 'id', from, to, resolved: blobIds.has(to) });
    }
  };
  const kvSet = new Set([kvTableName, hdrTableName]);
  for (const tbl of sorted) {
    const tableHex = toHex(tbl.name);
    const isKv = kvSet.has(tbl.name);
    for (const row of tbl.rows) {
      seq += 1;
      if (!isKv) {
        const canon = row.cells.map((c) => ({ name: toHex(c.name), t: c.t, v: c.v }));
        const [recordSha256, locator] = [hashCanonicalJson(canon), { table: tableHex, rowid: row.rowid } as Readonly<Record<string, string | number>>];
        const overCol = row.parseLimitReason ? (row.parseLimitColumn ?? '') : row.cells.find((c) => cellBytes(c).byteLength > lim.parseBytes)?.name;
        if (overCol !== undefined) {
          observations.push({
            kind: 'parse-limit',
            lineNo: seq,
            detail: { reason: row.parseLimitReason ?? 'parseBytes', table: tbl.name, column: overCol, rowid: row.rowid },
          });
          records.push(Object.assign(emptyRec(seq, 0, recordSha256), { locatorKind: 'sqlite-row' as const, locator }));
          continue;
        }
        const [uninterp, uPaths]: [[string, string][], string[]] = [[], []];
        for (let i = 0, pos = 1; i < canon.length; i += 1) {
          const cj = canonicalJson(canon[i]);
          uninterp.push([String(pos), String(cj.length)]);
          uPaths.push(`${tbl.name}.${row.cells[i].name}`);
          pos += cj.length + 1;
        }
        const patch = {
          locatorKind: 'sqlite-row' as const,
          locator,
          kind: 'unknown',
          role: 'none' as const,
          uninterpreted: uninterp,
          uninterpretedPaths: uPaths,
        };
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), patch));
        continue;
      }
      const [kCol, vCol] = tbl.name === 'blobs' ? ['id', 'data'] : ['key', 'value'];
      const keyBytes = cellBytes(cell(row.cells, kCol));
      const valBytes = cellBytes(cell(row.cells, vCol));
      const keyStr = UTF8_LOOSE.decode(keyBytes);
      const [recordSha256, locator] = [hashBytes(valBytes), { table: tableHex, key: bytesToHex(keyBytes) } as Readonly<Record<string, string | number>>];
      const emitLimit = (reason: string, column: string) => {
        observations.push({ kind: 'parse-limit', lineNo: seq, detail: { reason, table: tbl.name, column, key: keyStr } });
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), { locatorKind: 'sqlite-kv' as const, locator }));
      };
      if (row.parseLimitReason || valBytes.byteLength > lim.parseBytes) {
        emitLimit(row.parseLimitReason ?? 'parseBytes', row.parseLimitColumn ?? vCol);
        continue;
      }
      if (tbl.name === hdrTableName) {
        const [uninterp, uPaths]: [[string, string][], string[]] = [[], []];
        let [ts, model, data, rawNumbers]: [TsFields, string | null, Obj | null, Record<string, string>] = [
          NO_TS,
          null,
          null,
          Object.create(null) as Record<string, string>,
        ];
        const rawTxt = decodeUtf8(valBytes);
        const jsonTxt = is1x && keyStr === '0' && rawTxt && isHexEven(rawTxt.trim()) ? decodeUtf8(hexToBytes(rawTxt.trim())) : rawTxt;
        const parsed = jsonTxt !== null ? parseJsonObjectBounded(jsonTxt, 0, lim) : null;
        if (parsed && !parsed.ok && parsed.kind === 'limit') {
          emitLimit(parsed.reason, `${tbl.name}.${vCol}`);
          continue;
        }
        if (parsed?.ok && jsonTxt !== null) {
          for (const dup of parsed.dups) observations.push({ kind: 'duplicate-key', lineNo: seq, detail: dup });
          [data, rawNumbers] = [parsed.value, parsed.rawNumbers];
          if (is1x && keyStr === '0') {
            ts = parseEpochRaw(parsed.rawNumbers.createdAt, 'ms');
            model = str(parsed.value.lastUsedModel);
            if (Object.hasOwn(parsed.value, 'blobEncryptionKey') && str(parsed.value.blobEncryptionKey) !== null) {
              secretCounts['meta.0.blobEncryptionKey'] = (secretCounts['meta.0.blobEncryptionKey'] ?? 0) + 1;
              secretTotal += 1;
            }
            const uSpans = parsed.spans.filter(([p]) => !KNOWN_META.has(p.split('.')[0].split('[')[0]));
            if (uSpans.length > 0) {
              const u8 = utf8Offsets(jsonTxt);
              for (const [p, s, e] of uSpans) {
                uninterp.push([String(u8[s] * 2), String((u8[e] - u8[s]) * 2)]);
                uPaths.push(`meta.0.${p}`);
              }
            }
          } else if (is2x && keyStr === 'agentHost:sessionManifest') ts = parseEpochRaw(parsed.rawNumbers.createdAtMs, 'ms');
          else if (is2x && keyStr === 'agentHost:turnModel') model = str(parsed.value.modelId);
        }
        const patch = {
          locatorKind: 'sqlite-kv' as const,
          locator,
          kind: is1x ? 'meta' : 'item',
          role: 'harness' as const,
          ...ts,
          model,
          uninterpreted: uninterp,
          uninterpretedPaths: uPaths,
          rawNumbers,
          data,
        };
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), patch));
        continue;
      }
      const bid = is1x ? keyStr : keyStr.startsWith('agentKv:blob:') ? keyStr.slice(13) : null;
      const baseKv = { locatorKind: 'sqlite-kv' as const, locator, naturalKey: bid };
      // 1. JSON CoreMessage blob
      if (valBytes.length > 0 && valBytes[0] === 0x7b) {
        const txt = decodeUtf8(valBytes);
        const parsed = txt !== null ? parseJsonObjectBounded(txt, 0, lim) : null;
        if (parsed && !parsed.ok && parsed.kind === 'limit') {
          emitLimit(parsed.reason, `${tbl.name}.${vCol}`);
          continue;
        }
        if (txt !== null && parsed?.ok) {
          secretTotal += addSecrets(txt, secretCounts);
          for (const dup of parsed.dups) observations.push({ kind: 'duplicate-key', lineNo: seq, detail: dup });
          const obj = parsed.value;
          const role = mapRole(str(obj.role));
          const cOpts = isObj(obj.providerOptions) && isObj(obj.providerOptions.cursor) ? obj.providerOptions.cursor : null;
          const [reqId, tCalls, tRes]: [string | null, { id: string; name: string }[], { toolUseId: string; isError: boolean }[]] = [
            str(cOpts?.requestId),
            [],
            [],
          ];
          let [model, ts]: [string | null, TsFields] = [str(cOpts?.modelName), NO_TS];
          const hl = isObj(cOpts?.highLevelToolCallResult) ? cOpts.highLevelToolCallResult : null;
          const parts = Array.isArray(obj.content) ? obj.content : [];
          if (role === 'user' && typeof obj.content === 'string') ts = parseTagTs(obj.content);
          for (const p of parts) {
            if (!isObj(p)) continue;
            if (role === 'user' && p.type === 'text' && typeof p.text === 'string' && ts.tsUtc === null) ts = parseTagTs(p.text);
            if (p.type === 'reasoning' && isObj(p.providerOptions) && isObj(p.providerOptions.cursor)) model ??= str(p.providerOptions.cursor.modelName);
            if (p.type === 'tool-call' && typeof p.toolCallId === 'string' && typeof p.toolName === 'string')
              tCalls.push({ id: p.toolCallId, name: p.toolName });
            if (p.type === 'tool-result' && typeof p.toolCallId === 'string') tRes.push({ toolUseId: p.toolCallId, isError: hl?.isError === true });
          }
          if (bid) msgMeta.set(bid, { reqId, toolCalls: tCalls.map((x) => x.id) });
          const uSpans = parsed.spans.filter(([p]) => !KNOWN_MSG.has(p.split('.')[0].split('[')[0]));
          const u8 = uSpans.length > 0 ? utf8Offsets(txt) : null;
          const uninterpreted = u8 ? uSpans.map(([, s, e]) => [String(u8[s]), String(u8[e] - u8[s])] as const) : [];
          const patch = {
            kind: 'message',
            role,
            ...ts,
            messageId: str(obj.id),
            requestId: reqId,
            model,
            toolCalls: tCalls,
            toolResults: tRes,
            uninterpreted,
            uninterpretedPaths: uSpans.map(([p]) => p),
            rawNumbers: parsed.rawNumbers,
            data: obj,
          };
          records.push(Object.assign(emptyRec(seq, 0, recordSha256), baseKv, patch));
          continue;
        }
      }
      // 2. JPEG raw image
      if (valBytes.length >= 3 && valBytes[0] === 0xff && valBytes[1] === 0xd8 && valBytes[2] === 0xff) {
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), baseKv, { kind: 'raw', role: 'harness' as const }));
        continue;
      }
      // 3. Protobuf or raw text/binary
      const w = readWire(valBytes, lim.jsonValues);
      if (w.limitHit) {
        emitLimit('jsonValues', `${tbl.name}.${vCol}`);
        continue;
      }
      const [uninterp, uPaths]: [[string, string][], string[]] = [[], []];
      const addU = (off: number, len: number, p: string) => {
        uninterp.push([String(off), String(len)]);
        uPaths.push(p);
      };
      if (w.truncatedOff !== null && bid && stepRefs.has(bid)) {
        damaged = true;
        addU(w.truncatedOff, valBytes.length - w.truncatedOff, 'step.truncated');
        records.push(
          Object.assign(emptyRec(seq, 0, recordSha256), baseKv, {
            kind: 'step',
            role: 'harness' as const,
            uninterpreted: uninterp,
            uninterpretedPaths: uPaths,
            data: Object.assign(Object.create(null) as Obj, { truncated: true }),
          }),
        );
        continue;
      }
      if (!w.valid) {
        const txt = decodeUtf8(valBytes);
        if (txt !== null) secretTotal += addSecrets(txt, secretCounts);
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), baseKv, { kind: 'raw', role: 'harness' as const }));
        continue;
      }
      let nestedLimit = false;
      const subWire = (b: Uint8Array): WireRes => {
        const res = readWire(b, lim.jsonValues);
        if (res.limitHit) nestedLimit = true;
        return res;
      };
      const has = (no: number, wt?: number) => w.fields.some((f) => f.no === no && (wt === undefined || f.wt === wt));
      const isState = has(22, 2) || (has(26, 0) && has(27, 2));
      const isUm = !isState && has(1, 2) && has(2, 2) && w.fields.some((f) => f.no === 10 && f.wt === 2 && f.bytes?.length === 32);
      const isTodo = !isState && !isUm && has(1, 2) && has(2, 2) && has(3, 0) && has(4, 0) && has(5, 0);
      const single = w.fields.length === 1 && w.fields[0].wt === 2 && w.fields[0].bytes ? w.fields[0] : null;
      const singleBytes = single?.bytes ?? null;
      const innerSingle = single && singleBytes && (single.no === 1 || single.no === 2 || single.no === 3) ? subWire(singleBytes) : null;
      if (nestedLimit) {
        emitLimit('jsonValues', `${tbl.name}.${vCol}`);
        continue;
      }
      const isTurn = Boolean(
        single?.no === 1 &&
          innerSingle?.valid &&
          innerSingle.fields.some((f) => f.no === 1 && f.wt === 2 && f.bytes?.length === 32) &&
          innerSingle.fields.some((f) => f.no === 3 && f.wt === 2),
      );
      const isStep =
        !isState &&
        !isUm &&
        !isTodo &&
        !isTurn &&
        single !== null &&
        innerSingle !== null &&
        ((bid !== null && stepRefs.has(bid)) || (!sumRefs.has(bid ?? '') && innerSingle.valid));
      let [kind, ts, reqId, data]: [string, TsFields, string | null, Obj | null] = ['raw', NO_TS, null, null];
      if (isState) {
        kind = 'state';
        for (const f of w.fields) {
          if (!STATE_KNOWN.has(f.no)) addU(f.off, f.len, `state.${f.no}`);
          else if (bid && (f.no === 1 || f.no === 3 || f.no === 6 || f.no === 7 || f.no === 8 || f.no === 11 || f.no === 13) && f.bytes?.length === 32)
            addRefLink(bid, bytesToHex(f.bytes));
          else if (bid && f.no === 15 && f.bytes) {
            const valField = subWire(f.bytes).fields.find((x) => x.no === 2 && x.wt === 2 && x.bytes);
            if (valField?.bytes)
              for (const refF of subWire(valField.bytes).fields) if (refF.no === 1 && refF.bytes?.length === 32) addRefLink(bid, bytesToHex(refF.bytes));
          }
        }
      } else if (isUm) {
        kind = 'user-message';
        let [ms, us, textVal]: [bigint | null, bigint | null, string | null] = [null, null, null];
        for (const f of w.fields) {
          if (!UM_KNOWN.has(f.no)) addU(f.off, f.len, `user_message.${f.no}`);
          else if (f.no === 1 && f.bytes) {
            textVal = UTF8_LOOSE.decode(f.bytes);
            secretTotal += addSecrets(textVal, secretCounts);
          } else if (f.no === 25 && f.int !== null) ms = f.int;
          else if (f.no === 1003 && f.int !== null) us = f.int;
          else if (bid && (f.no === 10 || f.no === 18 || f.no === 19) && f.bytes?.length === 32) addRefLink(bid, bytesToHex(f.bytes));
          else if (bid && f.no === 3 && f.bytes && f.bytes.length > 0) {
            for (const sf of subWire(f.bytes).fields)
              if (sf.no === 1 && sf.bytes)
                for (const im of subWire(sf.bytes).fields) if (im.no === 1 && im.bytes?.length === 32) addRefLink(bid, bytesToHex(im.bytes));
          }
        }
        ts = us !== null ? formatEpochTs(us, 'µs') : ms !== null ? formatEpochTs(ms, 'ms') : NO_TS;
        data = Object.assign(Object.create(null) as Obj, { text: textVal });
      } else if (isTurn && single && innerSingle) {
        kind = 'turn';
        for (const f of innerSingle.fields) {
          if (!TURN_KNOWN.has(f.no)) addU(single.valOff + f.off, f.len, `turn.${f.no}`);
          else if (bid && (f.no === 1 || f.no === 2) && f.bytes?.length === 32) addRefLink(bid, bytesToHex(f.bytes));
          else if (f.no === 3 && f.bytes) reqId = decodeUtf8(f.bytes);
        }
      } else if (isTodo) {
        kind = 'todo';
        for (const f of w.fields) if (!TODO_KNOWN.has(f.no)) addU(f.off, f.len, `todo.${f.no}`);
      } else if (isStep && single && innerSingle) {
        kind = 'step';
        if (innerSingle.truncatedOff !== null) {
          damaged = true;
          addU(single.valOff + innerSingle.truncatedOff, valBytes.length - (single.valOff + innerSingle.truncatedOff), 'step.truncated');
        }
        let [ms, us]: [bigint | null, bigint | null] = [null, null];
        if (single.no === 1) {
          for (const f of innerSingle.fields) {
            if (!ASST_KNOWN.has(f.no)) addU(single.valOff + f.off, f.len, `step.assistant_message.${f.no}`);
            else if (f.no === 1 && f.bytes) secretTotal += addSecrets(UTF8_LOOSE.decode(f.bytes), secretCounts);
            else if (f.no === 2 && f.int !== null) ms = f.int;
            else if (f.no === 1000 && f.int !== null) us = f.int;
          }
        } else if (single.no === 3) {
          for (const f of innerSingle.fields) {
            if (!THINK_KNOWN.has(f.no)) addU(single.valOff + f.off, f.len, `step.thinking_message.${f.no}`);
            else if (f.no === 1 && f.bytes) secretTotal += addSecrets(UTF8_LOOSE.decode(f.bytes), secretCounts);
            else if (f.no === 3 && f.int !== null) ms = f.int;
            else if (f.no === 1000 && f.int !== null) us = f.int;
          }
        } else {
          if (bid) stepIsTool.add(bid);
          let callId: string | null = null;
          for (const f of innerSingle.fields) {
            if (f.no === 57 && f.bytes) callId = decodeUtf8(f.bytes);
            else if (f.no === 59 && f.int !== null) ms = f.int;
            else if (f.no === 1005 && f.int !== null) us = f.int;
            else if ((f.no === 1 || f.no === 8) && f.wt === 2 && f.bytes && callId === null) {
              const argsF = subWire(f.bytes).fields.find((x) => x.no === 1 && x.wt === 2 && x.bytes);
              const idNo = f.no === 1 ? 4 : 2;
              const idF = argsF?.bytes ? subWire(argsF.bytes).fields.find((x) => x.no === idNo && x.wt === 2 && x.bytes) : undefined;
              if (idF?.bytes) callId = decodeUtf8(idF.bytes);
            } else if (f.no > 53 && !TOOL_META_KNOWN.has(f.no)) addU(single.valOff + f.off, f.len, `step.tool_call.${f.no}`);
          }
          if (bid && callId) stepToolId.set(bid, callId);
        }
        ts = us !== null ? formatEpochTs(us, 'µs') : ms !== null ? formatEpochTs(ms, 'ms') : NO_TS;
      } else if (bid && archRefs.has(bid)) {
        for (const f of w.fields) if ((f.no === 1 || f.no === 4) && f.bytes?.length === 32) addRefLink(bid, bytesToHex(f.bytes));
      } else if (!sumRefs.has(bid ?? '')) {
        for (const f of w.fields) addU(f.off, f.len, `raw.${f.no}`);
      }
      if (nestedLimit) {
        emitLimit('jsonValues', `${tbl.name}.${vCol}`);
        continue;
      }
      const patch = { kind, role: 'harness' as const, ...ts, requestId: reqId, uninterpreted: uninterp, uninterpretedPaths: uPaths, data };
      records.push(Object.assign(emptyRec(seq, 0, recordSha256), baseKv, patch));
    }
  }

  // Derived tool-call to protobuf-step links per turn (id first, else position when counts match)
  const callsByReq = new Map<string, string[]>();
  let curReq: string | null = null;
  for (const mid of mergedMsgs) {
    const mm = msgMeta.get(mid);
    if (!mm) continue;
    if (mm.reqId) curReq = mm.reqId;
    if (curReq && mm.toolCalls.length > 0) callsByReq.set(curReq, [...(callsByReq.get(curReq) ?? []), ...mm.toolCalls]);
  }
  for (const [reqId, stepIds] of turnByReq) {
    const [toolSteps, calls] = [stepIds.filter((s) => stepIsTool.has(s)), callsByReq.get(reqId) ?? []];
    const [usedSteps, remCalls] = [new Set<string>(), [] as string[]];
    for (const cid of calls) {
      const hit = toolSteps.find((s) => !usedSteps.has(s) && stepToolId.get(s) === cid);
      if (hit) {
        usedSteps.add(hit);
        links.push({ kind: 'tool-step', method: 'id', from: cid, to: hit, resolved: true });
      } else remCalls.push(cid);
    }
    const remSteps = toolSteps.filter((s) => !usedSteps.has(s));
    if (remCalls.length > 0 && remCalls.length === remSteps.length) {
      for (let i = 0; i < remCalls.length; i += 1) links.push({ kind: 'tool-step', method: 'position', from: remCalls[i], to: remSteps[i], resolved: true });
    }
  }
  return mkRes({ identity: `cursor-cli:${nativeId}`, sessionNativeId: nativeId, damaged, records, observations, links }, secretCounts, secretTotal);
}

/** Deterministically parses a Cursor CLI artifact (plain transcript JSONL or isolated 1.x/2.x SQLite dump) without I/O or decryption (REQ-ING-002..020, REQ-ING-022..034, REQ-ING-041, REQ-PRV-012..019, REQ-SEC-055..109).
 * @pre `input` carries raw bytes or a pre-extracted read-only SQLite table dump from the isolated parse worker; optional `limits` sets parse caps.
 * @post Returns a deterministic `ParsedTranscriptResult` without mutating `input`, opening files, spawning processes, or decrypting payloads.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, corrupt protobuf, missing tables, or hostile limits; emits `unparsed` records or `no-identity` observations. */
export function parseCursorCliArtifact(input: CursorCliArtifactInput, limits?: R.ParseLimits): R.ParsedTranscriptResult {
  const lim = limits ?? DEFAULT_LIMITS;
  return input.kind === 'jsonl' ? parseJsonl(input.bytes, lim, input.relPath) : parseSqliteDump(input.dump, lim);
}

const CLAIM_RULES = [
  '**/store.db',
  '**/session.sqlite',
  '**/*.jsonl',
  'meta.json beside a store.db',
  'prompt_history.json beside a store.db',
  'meta.json beside a session.sqlite',
  'usage.json beside a session.sqlite',
];

/** Declarative Cursor CLI `IngestAdapter` registration binding metadata, claim rules, field catalog, signature matcher, and pure parsers (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-037, REQ-ING-038, REQ-SEC-100..109).
 * @pre Passed to the ingest router via `IngestOptions.adapters` (or used as a default adapter) or invoked directly on raw transcript bytes or SQLite dumps.
 * @post Exposes immutable adapter metadata and deterministic I/O-free JSONL and SQLite-dump parsing.
 * @undefinedBehaviour None; delegates parsing to `parseCursorCliArtifact`. */
export const cursorCliAdapter: R.IngestAdapter = {
  name: 'cursor-cli',
  version: CURSOR_CLI_ADAPTER_VERSION,
  harness: 'cursor-cli',
  retention: 'unknown',
  claimRules: CLAIM_RULES,
  credentialNames: ['unified-install-secret', 'auth.json', 'state.vscdb'],
  nativeHashes: ['blobs.id', 'cursorDiskKV.agentKv:blob'],
  catalog: CURSOR_CLI_FIELD_CATALOG,
  matchJsonlLine: (o) => Object.keys(o).length === 2 && Object.hasOwn(o, 'role') && Object.hasOwn(o, 'message'),
  parseBytes: (bytes, limits, relPath) => parseCursorCliArtifact({ kind: 'jsonl', bytes, relPath }, limits),
  parseSqliteDump: (dump, limits) => parseCursorCliArtifact({ kind: 'sqlite', dump }, limits),
};
