import type * as R from '../ingest/router.ts';
import type { SqliteColumnCell, SqliteTableDump } from '../ingest/sqlite-worker.ts';
import { hashBytes, hashCanonicalJson, splitLines, toHex } from '../provenance/hash.ts';
import { parseJsonObjectBounded, SECRET_PATTERN_LIST_VERSION, scanSecrets } from './claude-code.ts';

/** Semantic version of the Antigravity ingest adapter (REQ-ING-001, REQ-ING-021).
 * @pre None; immutable SemVer constant.
 * @post Exposes the exact SemVer 2.0.0 version string `'0.1.0'`.
 * @undefinedBehaviour None. */
export const ANTIGRAVITY_ADAPTER_VERSION = '0.1.0';

const CAT_TEXT = `step_index;integer;harness;other source;string;harness;other type;string;harness;other status;string;harness;other created_at;string;harness;other content;string;text;message-text thinking;string;text;message-text error;string;tool;tool-result tool_calls[].name;string;tool;tool-name tool_calls[].args;object;tool;tool-arguments tool_calls[].args.CommandLine;string;tool;command-line tool_calls[].args.Path;string;harness;other;p tool_calls[].args.AbsolutePath;string;harness;other;p tool_calls[].args.DirectoryPath;string;harness;other;p tool_calls[].args.Content;string;tool;tool-arguments tool_calls[].args.Target;string;tool;tool-arguments tool_calls[].args.Replacement;string;tool;tool-arguments tool_calls[].args.Overwrite;boolean|string;tool;tool-arguments tool_calls[].args.WaitMsBeforeAsync;integer|string;tool;tool-arguments tool_calls[].args.toolAction;string;tool;other tool_calls[].args.toolSummary;string;tool;other model;string;harness;other input_tokens;integer;harness;other output_tokens;integer;harness;other cache_read_tokens;integer;harness;other trajectory_meta.trajectory_id;string;harness;other trajectory_meta.cascade_id;string;harness;other trajectory_meta.trajectory_type;integer;harness;other trajectory_meta.source;integer;harness;other steps.idx;integer;harness;other steps.step_type;integer;harness;other steps.status;integer;harness;other steps.has_subtrajectory;integer;harness;other steps.metadata;blob;harness;other steps.metadata.1;message;harness;other steps.metadata.3;integer;harness;other steps.metadata.9;message;harness;other steps.metadata.12;string;harness;other steps.error_details;blob;tool;tool-result steps.permissions;blob;harness;other steps.task_details;blob;harness;other steps.render_info;blob;harness;other steps.step_payload;blob;harness;other steps.step_format;integer;harness;other gen_metadata.idx;integer;harness;other gen_metadata.data;blob;harness;other gen_metadata.size;integer;harness;other executor_metadata.idx;integer;harness;other executor_metadata.data;blob;harness;other parent_references.idx;integer;harness;other parent_references.data;blob;harness;other trajectory_metadata_blob.id;string;harness;other trajectory_metadata_blob.data;blob;harness;other battle_mode_infos.idx;integer;harness;other battle_mode_infos.data;blob;harness;other messages.sender;string;harness;other;p messages.recipient;string;harness;other;p workspace_uris;array;harness;other;p`;

/** Field catalog declaring search role, render role, tab width, and personal-data markers for Antigravity fields (REQ-ING-001, REQ-ING-037, REQ-ING-038, REQ-PRV-017, REQ-SEC-102, REQ-SEC-108).
 * @pre None; immutable catalog array built from research 7141-17 and 7141-3 field names (D7141-053).
 * @post Every entry provides `path`, `type`, `searchRole`, `renderRole`, `tabWidth` (8), and `personal` markers where applicable.
 * @undefinedBehaviour None. */
export const ANTIGRAVITY_FIELD_CATALOG: readonly R.FieldCatalogEntry[] = CAT_TEXT.split(' ').map((row) => {
  const [path, type, s, r, f] = row.split(';');
  return { path, type, searchRole: s as R.SearchRole, renderRole: r as R.RenderRole, tabWidth: 8, ...(f === 'p' ? { personal: true as const } : {}) };
});

export type AntigravitySqliteDumpInput = Readonly<{ tables: readonly SqliteTableDump[]; sqliteVersion?: string }>;
export type AntigravityArtifactInput =
  | Readonly<{ kind: 'jsonl'; bytes: Uint8Array; relPath?: string }>
  | Readonly<{ kind: 'sqlite'; dump: AntigravitySqliteDumpInput }>
  | Readonly<{ kind: 'preserved'; bytes: Uint8Array }>;

type Obj = Record<string, unknown>;
type TsFields = Pick<R.ParsedRecord, 'tsRaw' | 'tsUtc' | 'tsPrecision' | 'tsZoneSource' | 'tsSource'>;
type WireField = { no: number; wt: number; off: number; len: number; int: bigint | null; bytes: Uint8Array | null };
const DEFAULT_LIMITS: R.ParseLimits = { parseBytes: 4 * 1024 * 1024, jsonValues: 1_000_000, nesting: 256 };
const [UTF8_DEC, UTF8_LOOSE] = [new TextDecoder('utf-8', { fatal: true }), new TextDecoder('utf-8')];
const ISO_TS_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2})(?:\.(\d+))?)?([Zz]|[+-]\d{2}:\d{2})?$/;
const BRAIN_ID_RE = /(?:^|\/)brain\/([^/]+)\//;
const KNOWN_TOP = new Set(
  'step_index source type status created_at content thinking error tool_calls model input_tokens output_tokens cache_read_tokens'.split(' '),
);
const USAGE_INT_FIELDS: Readonly<Record<number, string>> = { 2: 'input_tokens', 3: 'output_tokens', 5: 'cache_read_tokens', 9: 'thinking_tokens' };
const NO_TS: TsFields = { tsRaw: null, tsUtc: null, tsPrecision: 'none', tsZoneSource: 'none', tsSource: 'none' };
const E_BASE = {
  kind: 'unparsed',
  role: 'none',
  naturalKey: null,
  ...NO_TS,
  harnessVersion: null,
  sessionId: null,
  agentId: null,
  isSidechain: false,
  parentUuid: null,
  logicalParentUuid: null,
  messageId: null,
  requestId: null,
  requestRef: null,
  model: null,
  usage: null,
  toolCalls: [],
  toolResults: [],
  uninterpreted: [],
  uninterpretedPaths: [],
} as const;

const emptyRec = (lineNo: number, byteOffset: number, recordSha256: string): R.ParsedRecord =>
  Object.assign({}, E_BASE, { lineNo, byteOffset, recordSha256, rawNumbers: Object.create(null) as Record<string, string>, data: null });
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const cmpByte = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const cell = (cells: readonly SqliteColumnCell[], name: string) => cells.find((c) => c.name === name);
const mapRoleName = (t: string | null, s: string | null): R.ParsedRecord['role'] =>
  t === 'GENERIC' ? 'tool' : s === 'MODEL' ? 'assistant' : s === 'USER_EXPLICIT' ? 'user' : s === 'SYSTEM' ? 'harness' : 'none';
const mapRoleCode = (t: bigint | null, s: bigint | null): R.ParsedRecord['role'] =>
  t === 132n ? 'tool' : s === 2n ? 'assistant' : s === 4n ? 'user' : s === 5n ? 'harness' : 'none';

function mkRes(patch: Partial<R.ParsedTranscriptResult>, counts: Record<string, number> = {}, total = 0): R.ParsedTranscriptResult {
  const base = { adapter: 'antigravity', adapterVersion: ANTIGRAVITY_ADAPTER_VERSION, harness: 'antigravity', identity: null, sessionNativeId: null };
  const empty = { mixedSessionIds: false, damaged: false, records: [], observations: [], links: [], timestampInversions: [] };
  return { ...base, ...empty, secrets: { patternListVersion: SECRET_PATTERN_LIST_VERSION, counts, total }, ...patch };
}

function decodeUtf8OrNull(bytes: Uint8Array): string | null {
  try {
    return UTF8_DEC.decode(bytes);
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length >> 1);
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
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

function addSecrets(text: string, counts: Record<string, number>): number {
  const rep = scanSecrets(text);
  for (const [k, n] of Object.entries(rep.counts)) counts[k] = (counts[k] ?? 0) + n;
  return rep.total;
}

function parseIsoTimestamp(raw: string | null): TsFields {
  if (raw === null) return NO_TS;
  const m = ISO_TS_RE.exec(raw);
  const frac = m?.[4];
  const tsPrecision: R.ParsedRecord['tsPrecision'] = !m ? 'none' : !m[3] ? 'min' : !frac ? 's' : frac.length <= 3 ? 'ms' : frac.length <= 6 ? 'µs' : 'ns';
  const d = m?.[5] ? new Date(raw) : null;
  const ok = d !== null && !Number.isNaN(d.getTime());
  return { tsRaw: raw, tsUtc: ok ? d.toISOString() : null, tsPrecision, tsZoneSource: ok ? 'written' : 'none', tsSource: 'recorded' };
}

function formatProtoTimestamp(seconds: bigint, nanos: bigint): TsFields {
  if (nanos < 0n || nanos >= 1_000_000_000n || seconds < -8_640_000_000_000n || seconds > 8_640_000_000_000n) return NO_TS;
  const nStr = nanos.toString().padStart(9, '0');
  const d = new Date(Number(seconds) * 1000);
  if (Number.isNaN(d.getTime())) return NO_TS;
  return { tsRaw: `${seconds}.${nStr}`, tsUtc: `${d.toISOString().slice(0, 19)}.${nStr}Z`, tsPrecision: 'ns', tsZoneSource: 'written', tsSource: 'recorded' };
}

function readWireFields(buf: Uint8Array, maxFields: number): { fields: WireField[]; limitHit: boolean } {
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
    if (fields.length >= maxFields) return { fields, limitHit: true };
    const start = i;
    const tag = varint();
    if (tag === null) break;
    const [no, wt] = [Number(tag >> 3n), Number(tag & 7n)];
    if (no < 1) break;
    if (wt === 0) {
      const v = varint();
      if (v === null) break;
      fields.push({ no, wt, off: start, len: i - start, int: v, bytes: null });
    } else if (wt === 1 || wt === 5 || wt === 2) {
      const lenBig = wt === 2 ? varint() : BigInt(wt === 1 ? 8 : 4);
      if (lenBig === null || lenBig < 0n || lenBig > BigInt(buf.length - i)) break;
      const end = i + Number(lenBig);
      fields.push({ no, wt, off: start, len: end - start, int: null, bytes: buf.subarray(i, end) });
      i = end;
    } else break;
  }
  return { fields, limitHit: false };
}

function parseJsonl(bytes: Uint8Array, lim: R.ParseLimits, relPath?: string): R.ParsedTranscriptResult {
  const [records, observations, timestampInversions]: [R.ParsedRecord[], R.ParseObservation[], number[]] = [[], [], []];
  const secretCounts: Record<string, number> = {};
  let [secretTotal, damaged, prevUtc]: [number, boolean, string | null] = [0, false, null];
  const split = splitLines(bytes);
  const obs = (kind: R.ParseObservation['kind'], lineNo: number, detail: Record<string, string | number>) => observations.push({ kind, lineNo, detail });
  for (const line of split.lines) {
    const over = line.bytes.byteLength > lim.parseBytes;
    const decoded = over ? null : decodeUtf8OrNull(line.bytes);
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
    const ts = parseIsoTimestamp(str(obj.created_at));
    if (ts.tsUtc !== null) {
      if (prevUtc !== null && ts.tsUtc < prevUtc) timestampInversions.push(line.lineNo);
      prevUtc = ts.tsUtc;
    }
    const stepNum = typeof obj.step_index === 'number' ? obj.step_index : line.lineNo - 1;
    const toolCalls = Array.isArray(obj.tool_calls)
      ? obj.tool_calls.flatMap((tc, i) => (isObj(tc) && typeof tc.name === 'string' ? [{ id: `step-${stepNum}-${i}`, name: tc.name }] : []))
      : [];
    const hasTok = typeof obj.input_tokens === 'number' || typeof obj.output_tokens === 'number' || typeof obj.cache_read_tokens === 'number';
    const usage = hasTok
      ? Object.assign(Object.create(null) as Obj, {
          input_tokens: obj.input_tokens ?? 0,
          output_tokens: obj.output_tokens ?? 0,
          cache_read_tokens: obj.cache_read_tokens ?? 0,
        })
      : null;
    const uSpans = parsed.spans.filter(([p]) => !KNOWN_TOP.has(p.split('.')[0].split('[')[0]));
    const u8 = uSpans.length > 0 ? utf8Offsets(decoded) : null;
    const uninterpreted = u8 ? uSpans.map(([, s, e]) => [String(u8[s]), String(u8[e] - u8[s])] as const) : [];
    const a = { kind: 'step', role: mapRoleName(str(obj.type), str(obj.source)), naturalKey: null, ...ts, model: str(obj.model), usage, toolCalls };
    const b = { uninterpreted, uninterpretedPaths: uSpans.map(([p]) => p), rawNumbers: parsed.rawNumbers, data: obj };
    records.push(Object.assign(emptyRec(line.lineNo, line.byteOffset, line.sha256), a, b));
  }
  const identity = split.lines.length > 0 ? `antigravity:anon:${split.lines[0].sha256}` : null;
  const m = identity && relPath ? BRAIN_ID_RE.exec(relPath.replace(/\\/g, '/')) : null;
  const links: R.DerivedLink[] = identity && m?.[1] ? [{ kind: 'store', method: 'path-id', from: identity, to: `antigravity:${m[1]}`, resolved: false }] : [];
  return mkRes({ identity, damaged, records, observations, links, timestampInversions }, secretCounts, secretTotal);
}

function decodeStepMeta(buf: Uint8Array, lim: R.ParseLimits, addU: (f: WireField, p: string) => void, secretCounts: Record<string, number>) {
  let [sourceCode, secretTotal, ts, usage]: [bigint | null, number, TsFields, Obj | null] = [null, 0, NO_TS, null];
  const parsed = readWireFields(buf, lim.jsonValues);
  let limitHit = parsed.limitHit;
  for (const f of parsed.fields) {
    if (f.no === 1 && f.wt === 2 && f.bytes) {
      const tf = readWireFields(f.bytes, lim.jsonValues);
      limitHit ||= tf.limitHit;
      let [sec, nan]: [bigint | null, bigint] = [null, 0n];
      for (const t of tf.fields) {
        if (t.no === 1 && t.wt === 0 && t.int !== null) sec = t.int;
        else if (t.no === 2 && t.wt === 0 && t.int !== null) nan = t.int;
        else addU(t, `steps.metadata.1.${t.no}`);
      }
      if (sec !== null) ts = formatProtoTimestamp(sec, nan);
    } else if (f.no === 3 && f.wt === 0 && f.int !== null) sourceCode = f.int;
    else if (f.no === 9 && f.wt === 2 && f.bytes) {
      const uf = readWireFields(f.bytes, lim.jsonValues);
      limitHit ||= uf.limitHit;
      const u = Object.create(null) as Obj;
      for (const x of uf.fields) {
        const key = USAGE_INT_FIELDS[x.no];
        if (key && x.int !== null) u[key] = Number(x.int);
        else if (x.no === 7 && x.bytes) u.response_id = UTF8_LOOSE.decode(x.bytes);
        else addU(x, `steps.metadata.9.${x.no}`);
      }
      usage = u;
    } else if (f.no === 12 && f.wt === 2 && f.bytes) secretTotal += addSecrets(UTF8_LOOSE.decode(f.bytes), secretCounts);
    else addU(f, `steps.metadata.${f.no}`);
  }
  return { ts, sourceCode, usage, secretTotal, limitHit };
}

function parseSqliteDump(dump: AntigravitySqliteDumpInput, lim: R.ParseLimits): R.ParsedTranscriptResult {
  const [records, observations, timestampInversions]: [R.ParsedRecord[], R.ParseObservation[], number[]] = [[], [], []];
  const secretCounts: Record<string, number> = {};
  let [secretTotal, seq, prevStepUtc]: [number, number, string | null] = [0, 0, null];
  const sorted = [...dump.tables].sort((a, b) => cmpByte(a.name, b.name));
  const byName = new Map(sorted.map((t) => [t.name, t]));
  const [metaTable, stepsTable] = [byName.get('trajectory_meta'), byName.get('steps')];
  const noId = (reason: string) => mkRes({ observations: [{ kind: 'no-identity', detail: { adapter: 'antigravity', reason } }] }, secretCounts, secretTotal);
  if (!metaTable || !stepsTable) return noId('missing-required-table');
  if (metaTable.rows.length !== 1) return noId(metaTable.rows.length === 0 ? 'missing-identity-row' : 'multiple-identity-rows');
  const cCell = cell(metaTable.rows[0].cells, 'cascade_id');
  const cascadeId = cCell?.t === 'text' ? decodeUtf8OrNull(hexToBytes(cCell.v)) : null;
  if (!cascadeId) return noId('empty-identity');
  for (const tbl of sorted) {
    const [tableHex, defaultKind] = [toHex(tbl.name), tbl.name.replaceAll('_', '-')];
    for (const row of tbl.rows) {
      seq += 1;
      const recordSha256 = hashCanonicalJson(row.cells.map((c) => ({ name: toHex(c.name), t: c.t, v: c.v })));
      const locator: Readonly<Record<string, string | number>> = { table: tableHex, rowid: row.rowid };
      for (const c of row.cells) if (c.t === 'text') secretTotal += addSecrets(UTF8_LOOSE.decode(hexToBytes(c.v)), secretCounts);
      if (row.parseLimitReason) {
        observations.push({ kind: 'parse-limit', lineNo: seq, detail: { reason: row.parseLimitReason, table: tbl.name, rowid: row.rowid } });
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), { locatorKind: 'sqlite-row' as const, locator }));
        continue;
      }
      const [uninterp, uPaths]: [[string, string][], string[]] = [[], []];
      const addU = (f: WireField, p: string) => {
        uninterp.push([String(f.off), String(f.len)]);
        uPaths.push(p);
      };
      if (tbl.name === 'steps') {
        const [idxC, typeC, metaC, payC, errC] = ['idx', 'step_type', 'metadata', 'step_payload', 'error_details'].map((n) => cell(row.cells, n));
        const idxStr = idxC?.t === 'int' ? idxC.v : row.rowid;
        const stepType = typeC?.t === 'int' ? BigInt(typeC.v) : null;
        let metaBytes = metaC?.t === 'blob' ? hexToBytes(metaC.v) : null;
        if (payC?.t === 'blob') {
          for (const f of readWireFields(hexToBytes(payC.v), lim.jsonValues).fields) {
            if (f.no === 5 && f.wt === 2 && f.bytes && metaBytes === null) metaBytes = f.bytes;
            else if (f.no !== 1 && f.no !== 4 && f.no !== 5) {
              addU(f, `steps.step_payload.${f.no}`);
              if (f.wt === 2 && f.bytes) secretTotal += addSecrets(UTF8_LOOSE.decode(f.bytes), secretCounts);
            }
          }
        }
        if (errC?.t === 'blob') {
          for (const f of readWireFields(hexToBytes(errC.v), lim.jsonValues).fields) {
            if ((f.no === 2 || f.no === 3) && f.wt === 2 && f.bytes) secretTotal += addSecrets(UTF8_LOOSE.decode(f.bytes), secretCounts);
            else addU(f, `steps.error_details.${f.no}`);
          }
        }
        const metaRes = metaBytes
          ? decodeStepMeta(metaBytes, lim, addU, secretCounts)
          : { ts: NO_TS, sourceCode: null, usage: null, secretTotal: 0, limitHit: false };
        secretTotal += metaRes.secretTotal;
        if (metaRes.limitHit) observations.push({ kind: 'parse-limit', lineNo: seq, detail: { reason: 'jsonValues', table: tbl.name, rowid: row.rowid } });
        if (metaRes.ts.tsUtc !== null) {
          if (prevStepUtc !== null && metaRes.ts.tsUtc < prevStepUtc) timestampInversions.push(seq);
          prevStepUtc = metaRes.ts.tsUtc;
        }
        const a = {
          locatorKind: 'sqlite-row' as const,
          locator,
          kind: 'step',
          role: mapRoleCode(stepType, metaRes.sourceCode),
          naturalKey: `${cascadeId}:${idxStr}`,
          ...metaRes.ts,
        };
        records.push(Object.assign(emptyRec(seq, 0, recordSha256), a, { usage: metaRes.usage, uninterpreted: uninterp, uninterpretedPaths: uPaths }));
      } else {
        for (const c of row.cells)
          if (c.t === 'blob') for (const f of readWireFields(hexToBytes(c.v), lim.jsonValues).fields) addU(f, `${tbl.name}.${c.name}.${f.no}`);
        records.push(
          Object.assign(emptyRec(seq, 0, recordSha256), {
            locatorKind: 'sqlite-row' as const,
            locator,
            kind: defaultKind,
            role: 'harness' as const,
            uninterpreted: uninterp,
            uninterpretedPaths: uPaths,
          }),
        );
      }
    }
  }
  return mkRes({ identity: `antigravity:${cascadeId}`, sessionNativeId: cascadeId, records, observations, timestampInversions }, secretCounts, secretTotal);
}

function parsePreserved(bytes: Uint8Array): R.ParsedTranscriptResult {
  const sha = hashBytes(bytes);
  const rec = Object.assign(emptyRec(1, 0, sha), {
    locatorKind: 'byte-range' as const,
    locator: { start: '0', length: String(bytes.byteLength) },
    kind: 'preserved',
    role: 'none' as const,
  });
  return mkRes({
    identity: `preserved:${sha}`,
    sessionNativeId: 'preserved',
    records: [rec],
    observations: [{ kind: 'preserved', detail: { adapter: 'antigravity' } }],
  });
}

/** Deterministically parses an Antigravity artifact (plain transcript/overview JSONL, isolated SQLite dump, or opaque preserved `.pb`) without I/O or decryption (REQ-ING-002..035, REQ-PRV-012..019, REQ-SEC-055..105).
 * @pre `input` carries raw bytes or a pre-extracted read-only SQLite table dump from the isolated parse worker; optional `limits` sets parse caps.
 * @post Returns a deterministic `ParsedTranscriptResult` without mutating `input`, opening files, spawning processes, or decrypting `.pb` payloads.
 * @undefinedBehaviour Never throws on malformed UTF-8, invalid JSON, corrupt protobuf, missing tables, or hostile limits; emits `unparsed` records or `no-identity` observations. */
export function parseAntigravityArtifact(input: AntigravityArtifactInput, limits?: R.ParseLimits): R.ParsedTranscriptResult {
  const lim = limits ?? DEFAULT_LIMITS;
  return input.kind === 'jsonl'
    ? parseJsonl(input.bytes, lim, input.relPath)
    : input.kind === 'sqlite'
      ? parseSqliteDump(input.dump, lim)
      : parsePreserved(input.bytes);
}

const CLAIM_RULES =
  '**/conversations/*.db **/conversations_precompact/*.db **/conversations/*.pb **/implicit/*.pb **/*.jsonl **/brain/*/.system_generated/logs/overview.txt **/brain/*/.system_generated/messages/*.json **/brain/*/.system_generated/steps/*/output.txt **/brain/*/.system_generated/tasks/*.log **/brain/*/*.md **/brain/*/*.md.resolved* **/brain/*/*.md.metadata.json **/annotations/*.pbtxt'.split(
    ' ',
  );

/** Declarative Antigravity `IngestAdapter` registration binding metadata, claim rules, field catalog, signature matcher, and pure parsers (REQ-ING-001, REQ-ING-002, REQ-ING-018, REQ-ING-019, REQ-ING-035, REQ-ING-037, REQ-ING-038, REQ-SEC-100, REQ-SEC-102..105, REQ-SEC-108).
 * @pre Passed to the ingest router via `IngestOptions.adapters` (or used as a default adapter) or invoked directly on raw transcript bytes or SQLite dumps.
 * @post Exposes immutable adapter metadata, deterministic I/O-free JSONL and SQLite-dump parsing, and `.pb` preservation claim rules without decryption.
 * @undefinedBehaviour None; delegates parsing to `parseAntigravityArtifact`. */
export const antigravityAdapter: R.IngestAdapter = {
  name: 'antigravity',
  version: ANTIGRAVITY_ADAPTER_VERSION,
  harness: 'antigravity',
  retention: 'unknown',
  claimRules: CLAIM_RULES,
  credentialNames: ['.gemini/config/config.json', 'oauth_creds.json', 'mcp-oauth-tokens.json', 'a2a-oauth-tokens.json'],
  nativeHashes: [],
  catalog: ANTIGRAVITY_FIELD_CATALOG,
  matchJsonlLine: (o) =>
    Object.hasOwn(o, 'step_index') && Object.hasOwn(o, 'source') && Object.hasOwn(o, 'type') && Object.hasOwn(o, 'status') && Object.hasOwn(o, 'created_at'),
  parseBytes: (bytes, limits, relPath) => parseAntigravityArtifact({ kind: 'jsonl', bytes, relPath }, limits),
  parseSqliteDump: (dump, limits) => parseAntigravityArtifact({ kind: 'sqlite', dump }, limits),
};
