// Virtualized session view, transcript ordering, timestamp/inversion checks, hash verification, provenance inspector, and raw byte window (F-UI-002, REQ-PTH-015).
import { useVirtualizer } from '@tanstack/react-virtual';
import { createElement as el, type ReactElement } from 'react';
import type { ContentRenderKind, ToolCallFields } from './content-ast.ts';
import { ContentRenderer } from './content-renderer.ts';
import * as rv from './render-value.ts';

export type TimestampPrecision = 'min' | 's' | 'ms' | 'us' | 'ns';
export type LinkMethod = 'id' | 'sidecar-id' | 'path-id' | 'position';
export type RecordTimestamp = Readonly<{ tsRaw: string | null; tsUtc: string | null; precision: TimestampPrecision | null }> &
  Readonly<{ timeSource: string | null; zoneSource: 'written' | 'none' | null; derivedMethod?: string }>;
export type RecordObservation = Readonly<{ id: string; kind: string; detail: string }>;
export type TranscriptParentLink = Readonly<{ parentIdentity: string; spawnSeq: number; method: LinkMethod }>;
export type SessionTranscript = Readonly<{ identity: string; parentLinks: readonly TranscriptParentLink[]; shownRecordSeqs: ReadonlySet<number> }>;
export type TranscriptVersion = Readonly<{ key: string; recordCount: number; firstAcquisitionUtc: string; extendsKeys: readonly string[] }> &
  Readonly<{ relationsSummary: string; occurrenceCount: number; custodianCount: number; copiedWhileLive?: boolean }>;
export type SessionViewState = Readonly<{ sessionMode: 'formatted' | 'raw'; recordModes: Readonly<Record<string, 'formatted' | 'raw'>> }> &
  Readonly<{ collapsedTranscripts: ReadonlySet<string>; openObservationId: string | null }>;
export type RawByteWindow = Readonly<{ text: string; hex: string; offset: number; length: number; totalBytes: number }> &
  Readonly<{ canonicalLabel?: string; table?: string; rowid?: string; fileHash?: string }>;
export type ProvenancePanelEntry = Readonly<{ field: string; fieldClass: rv.FieldClass; value: rv.RenderValue }>;
export type SessionRecord = Readonly<{ rowHash: string; manifestIndex: number; seq: number; transcriptIdentity: string }> &
  Readonly<{ recordHash: string; bytes: Uint8Array; sourceFileHash: string; sourceFileName: string; sourcePath: string }> &
  Readonly<{ locatorKind: 'line' | 'sqlite-row' | 'byte-range'; locator: string; byteOffset: number; sqliteTable?: string; sqliteRowid?: string }> &
  Readonly<{ kind: string; renderKind: ContentRenderKind; role: string; model: string | 'encrypted' | 'absent'; naturalKey?: string | null }> &
  Readonly<{ harnessVersion?: string | null; adapter: string; adapterVersion: string; runId: string; timestamp: RecordTimestamp }> &
  Readonly<{ uninterpretedPaths?: readonly string[]; observations?: readonly RecordObservation[]; fileDamaged?: boolean; copiedWhileLive?: boolean }> &
  Readonly<{ firstAcquisitionId?: string; laterAcquisitionLabel?: string; occurrences?: readonly string[]; sameHashRecordLocators?: readonly string[] }> &
  Readonly<{ versionKey?: string; cataloguedFields?: Readonly<Record<string, string>>; tabWidth?: number; toolCall?: ToolCallFields }> &
  Readonly<{ hiddenBytes?: number; hiddenLines?: number }>;
export type SessionViewProps = Readonly<{ transcripts: readonly SessionTranscript[]; records: readonly SessionRecord[] }> &
  Readonly<{ versions: readonly TranscriptVersion[]; displayZone?: string; state?: SessionViewState; viewportHeight?: number; estimatedRowHeight?: number }> &
  Readonly<{ onHashMismatch?: (m: Readonly<{ rowHash: string; storedHash: string; recomputedHash: string }>) => void }> &
  Readonly<{ onOpenObservation?: (id: string) => void; onToggleSubtree?: (id: string) => void }>;

/** Maximum byte length rendered per raw-panel window (1 MiB, REQ-UI-025). */
export const MAX_RAW_WINDOW_BYTES = 1024 * 1024;
const FIELD_SPEC =
  'source:computed locator:computed byte_offset:computed record_hash:computed row_hash:computed manifest_index:computed seq:computed kind:computed role:computed ts_utc:computed ts_precision:computed ts_zone_source:computed ts_source:computed adapter:computed adapter_version:computed run:computed uninterpreted:computed observations:computed natural_key:writer-asserted ts_raw:writer-asserted harness_version:writer-asserted model:writer-asserted first_acquisition:observed occurrences:observed';
/** Complete RFC-0002 "Record provenance fields" list with governing field classes (REQ-UI-022). */
export const RFC0002_RECORD_PROVENANCE_FIELDS: readonly Readonly<{ field: string; fieldClass: rv.FieldClass }>[] = Object.freeze(
  FIELD_SPEC.split(' ').map((e) => {
    const [field = '', cls = 'computed'] = e.split(':');
    return Object.freeze({ field, fieldClass: cls as rv.FieldClass });
  }),
);
const SHA_K = new Uint32Array(
  '428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5 d807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174 e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da 983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967 27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85 a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070 19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3 748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2'
    .split(' ')
    .map((x) => Number.parseInt(x, 16)),
);
const ENC = new TextEncoder();
const PREC_UNIT_NS: Record<TimestampPrecision, number> = { min: 60_000_000_000, s: 1_000_000_000, ms: 1_000_000, us: 1_000, ns: 1 };
const rvNode = (value: rv.RenderValue): ReactElement => el(rv.RenderValueNode, { value });
const span = (className: string, text: string, role?: string): ReactElement => el('span', { className, role }, text);
const cmpBytes = (a: string, b: string): number => {
  const [ba, bb] = [ENC.encode(a), ENC.encode(b)];
  for (let i = 0; i < Math.min(ba.length, bb.length); i += 1) if ((ba[i] ?? 0) !== (bb[i] ?? 0)) return (ba[i] ?? 0) - (bb[i] ?? 0);
  return ba.length - bb.length;
};

/** Computes FIPS 180-4 SHA-256 hex digest in pure TypeScript with zero Node/crypto imports (REQ-UI-040, PRV-4). @pre `bytes` is a `Uint8Array`. @post Returns lowercase 64-hex SHA-256 without mutating `bytes`. @undefinedBehaviour None. */
export function computeSha256Hex(bytes: Uint8Array): string {
  const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const [w, buf] = [new Uint32Array(64), new Uint8Array(padLen)];
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setBigUint64(padLen - 8, BigInt(bytes.length) * 8n, false);
  const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const [x15, x2] = [w[i - 15] ?? 0, w[i - 2] ?? 0];
      w[i] = ((w[i - 16] ?? 0) + (rotr(x15, 7) ^ rotr(x15, 18) ^ (x15 >>> 3)) + (w[i - 7] ?? 0) + (rotr(x2, 17) ^ rotr(x2, 19) ^ (x2 >>> 10))) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = [h[0] ?? 0, h[1] ?? 0, h[2] ?? 0, h[3] ?? 0, h[4] ?? 0, h[5] ?? 0, h[6] ?? 0, h[7] ?? 0];
    for (let i = 0; i < 64; i += 1) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + (SHA_K[i] ?? 0) + (w[i] ?? 0)) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      [hh, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
    }
    for (const [i, v] of [a, b, c, d, e, f, g, hh].entries()) h[i] = ((h[i] ?? 0) + v) >>> 0;
  }
  return Array.from(h, (v) => v.toString(16).padStart(8, '0')).join('');
}

/** Orders session transcripts depth-first per RFC-0009 "Transcript order" (REQ-UI-076, 077). @pre `transcripts` holds a session's transcripts and parent links. @post Returns every transcript once in deterministic RFC-0009 order. @undefinedBehaviour None. */
export function orderSessionTranscripts(
  transcripts: readonly SessionTranscript[],
): readonly Readonly<{ transcript: SessionTranscript; depth: number; parentLink?: TranscriptParentLink }>[] {
  const byId = new Map(transcripts.map((t) => [t.identity, t]));
  const chosen = new Map<string, TranscriptParentLink>();
  const kidsMap = new Map<string, Array<{ transcript: SessionTranscript; link: TranscriptParentLink }>>();
  const roots: SessionTranscript[] = [];
  for (const t of transcripts) {
    const links = t.parentLinks.filter((l) => byId.has(l.parentIdentity)).sort((a, b) => cmpBytes(a.parentIdentity, b.parentIdentity));
    if (links.length === 0) roots.push(t);
    else {
      const valid = links.find((l) => byId.get(l.parentIdentity)?.shownRecordSeqs.has(l.spawnSeq));
      if (valid) {
        chosen.set(t.identity, valid);
        kidsMap.set(valid.parentIdentity, [...(kidsMap.get(valid.parentIdentity) ?? []), { transcript: t, link: valid }]);
      }
    }
  }
  const [out, seen] = [[] as Array<{ transcript: SessionTranscript; depth: number; parentLink?: TranscriptParentLink }>, new Set<string>()];
  const walk = (t: SessionTranscript, depth: number, parentLink?: TranscriptParentLink): void => {
    if (seen.has(t.identity)) return;
    seen.add(t.identity);
    out.push({ transcript: t, depth, parentLink });
    for (const k of (kidsMap.get(t.identity) ?? []).sort((a, b) => a.link.spawnSeq - b.link.spawnSeq || cmpBytes(a.transcript.identity, b.transcript.identity)))
      walk(k.transcript, depth + 1, k.link);
  };
  for (const r of roots.sort((a, b) => cmpBytes(a.identity, b.identity))) walk(r, 0);
  for (const rem of transcripts.filter((t) => !seen.has(t.identity)).sort((a, b) => cmpBytes(a.identity, b.identity)))
    out.push({ transcript: rem, depth: 0, parentLink: chosen.get(rem.identity) });
  return out;
}

/** Selects the default shown version (longest extends chain, else earliest first acquisition) without merging (REQ-UI-052, 086, 087). @pre `versions` lists versions of one transcript. @post Returns selected version, index, total, and `"version k of n"`. @undefinedBehaviour Empty `versions` returns `selected: null`. */
export function selectDefaultVersion(
  versions: readonly TranscriptVersion[],
): Readonly<{ selected: TranscriptVersion | null; index: number; total: number; label: string }> {
  if (versions.length === 0) return { selected: null, index: 0, total: 0, label: 'version 0 of 0' };
  const sorted = [...versions].sort((a, b) => cmpBytes(a.key, b.key));
  const extended = new Set(sorted.flatMap((v) => v.extendsKeys));
  const pool = sorted.filter((v) => !extended.has(v.key));
  const cmpEarliest = (a: TranscriptVersion, b: TranscriptVersion): number => cmpBytes(a.firstAcquisitionUtc, b.firstAcquisitionUtc) || cmpBytes(a.key, b.key);
  const chosen = (pool.length > 0 ? [...pool].sort(cmpEarliest) : [...sorted].sort((a, b) => b.recordCount - a.recordCount || cmpEarliest(a, b)))[0];
  const sel = chosen as TranscriptVersion;
  const index = sorted.findIndex((v) => v.key === sel.key) + 1;
  return { selected: sel, index, total: sorted.length, label: `version ${index} of ${sorted.length}` };
}

/** Formats written timestamp with precision/sources and display-zone instant capped to recorded precision (REQ-UI-020, 043, 082..084). @pre `ts` holds record timestamp fields. @post Returns `RenderValue` objects showing written time or `none`, display time without extra digits, and `derived()` when derived. @undefinedBehaviour Empty `displayZone` defaults to `'UTC'`. */
export function formatRecordTimestamp(ts: RecordTimestamp, displayZone = 'UTC'): Readonly<{ written: rv.RenderValue; display: rv.RenderValue | null }> {
  if (!ts.tsRaw && !ts.tsUtc) return { written: rv.computedValue('ts', 'none'), display: null };
  const written = rv.fieldValue(
    'ts_raw',
    `${ts.tsRaw ?? 'none'} (${ts.precision ?? 'unknown'}, ${ts.timeSource ?? 'unknown'}, zone: ${ts.zoneSource ?? 'none'})`,
    'writer-asserted',
  );
  if (!ts.tsUtc) return { written, display: null };
  const [prec, zone] = [ts.precision ?? 's', displayZone || 'UTC'];
  const d1: Intl.DateTimeFormatOptions = { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' };
  const parts = new Intl.DateTimeFormat('en-CA', { ...d1, hourCycle: 'h23', second: prec === 'min' ? undefined : '2-digit' }).formatToParts(new Date(ts.tsUtc));
  const p = (t: string): string => parts.find((x) => x.type === t)?.value ?? '00';
  const fd = prec === 'ms' ? 3 : prec === 'us' ? 6 : prec === 'ns' ? 9 : 0;
  const frac = fd > 0 ? `.${(/\.(\d{1,9})/.exec(ts.tsUtc)?.[1] ?? '').padEnd(fd, '0').slice(0, fd)}` : '';
  const txt = `${p('year')}-${p('month')}-${p('day')} ${p('hour')}:${p('minute')}${prec === 'min' ? '' : `:${p('second')}${frac}`} ${zone}`;
  return { written, display: ts.derivedMethod ? rv.derived(ts.derivedMethod, txt) : rv.computedValue('ts_utc', txt) };
}

/** Detects within-file timestamp inversions compared at coarser precision, never flagging untimed records (REQ-UI-021, 113). @pre `records` are in source order. @post Returns `rowHash` set of same-file inverted records. @undefinedBehaviour None. */
export function detectTimestampInversions(records: readonly Pick<SessionRecord, 'rowHash' | 'sourceFileHash' | 'timestamp'>[]): ReadonlySet<string> {
  const [prevByFile, inverted] = [new Map<string, { ns: bigint; prec: TimestampPrecision }>(), new Set<string>()];
  for (const r of records) {
    if (!r.timestamp.tsUtc || !r.timestamp.precision) continue;
    const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?)(?:\.(\d{1,9}))?Z$/i.exec(r.timestamp.tsUtc.trim());
    const baseMs = m ? Date.parse(`${(m[1] ?? '').length === 16 ? `${m[1]}:00` : m[1]}Z`) : Number.NaN;
    if (!Number.isFinite(baseMs)) continue;
    const ns = BigInt(baseMs) * 1_000_000n + BigInt((m?.[2] ?? '').padEnd(9, '0').slice(0, 9));
    const prev = prevByFile.get(r.sourceFileHash);
    if (
      prev &&
      ns / BigInt(Math.max(PREC_UNIT_NS[prev.prec], PREC_UNIT_NS[r.timestamp.precision])) <
        prev.ns / BigInt(Math.max(PREC_UNIT_NS[prev.prec], PREC_UNIT_NS[r.timestamp.precision]))
    )
      inverted.add(r.rowHash);
    prevByFile.set(r.sourceFileHash, { ns, prec: r.timestamp.precision });
  }
  return inverted;
}

/** Builds labelled observation markers worded strictly as observations (REQ-UI-041, 080, 081). @pre `record` is a `SessionRecord`. @post Returns markers for observations, `unparsed`, damaged file, uninterpreted paths, and live copy. @undefinedBehaviour None. */
export function buildRowObservationMarkers(record: SessionRecord): readonly Readonly<{ id: string; kind: string; label: string; text: string }>[] {
  const mk = (sfx: string, kind: string, label: string, text: string) => ({ id: `${record.rowHash}:${sfx}`, kind, label, text });
  return [
    ...(record.observations ?? []).map((o) => ({ id: o.id, kind: o.kind, label: `observation: ${o.kind}`, text: o.detail })),
    ...(record.kind === 'unparsed' ? [mk('unparsed', 'unparsed', 'unparsed', 'Observed unparsed source bytes at this locator.')] : []),
    ...(record.fileDamaged ? [mk('damaged', 'damaged-file', 'damaged file', 'Observed damaged parse flag on this source file.')] : []),
    ...((record.uninterpretedPaths?.length ?? 0) > 0
      ? [mk('uninterpreted', 'uninterpreted', 'uninterpreted paths', `Observed uninterpreted paths: ${(record.uninterpretedPaths ?? []).join(', ')}.`)]
      : []),
    ...(record.copiedWhileLive ? [mk('live-copy', 'live-copy', 'copied while live', 'Observed source changing during acquisition; kept last copy.')] : []),
  ];
}

/** Builds record provenance panel entries for all RFC-0002 Record provenance fields, derived same-hash links, and catalogued fields (REQ-UI-022). @pre `record` is a `SessionRecord`. @post Returns typed `RenderValue` entries for every RFC-0002 field and catalogued field. @undefinedBehaviour None. */
export function buildRecordProvenancePanel(r: SessionRecord): readonly ProvenancePanelEntry[] {
  const v1 = [`${r.sourceFileName} (${r.sourceFileHash})`, r.locator, String(r.byteOffset), r.recordHash, r.rowHash, String(r.manifestIndex), String(r.seq)];
  const v2 = [r.kind, r.role, r.timestamp.tsUtc ?? 'null', r.timestamp.precision ?? 'none', r.timestamp.zoneSource ?? 'none', r.timestamp.timeSource ?? 'none'];
  const v3 = [
    r.adapter,
    r.adapterVersion,
    r.runId,
    (r.uninterpretedPaths ?? []).join(', ') || 'none',
    (r.observations ?? []).map((o) => o.kind).join(', ') || 'none',
  ];
  const v4 = [
    r.naturalKey ?? 'none',
    r.timestamp.tsRaw ?? 'none',
    r.harnessVersion ?? 'null',
    r.model,
    r.firstAcquisitionId ?? 'unknown',
    (r.occurrences ?? []).join(', ') || 'none',
  ];
  const vals = [...v1, ...v2, ...v3, ...v4];
  const mkRow = (f: string, fc: rv.FieldClass, val: string): ProvenancePanelEntry => ({
    field: f,
    fieldClass: fc,
    value: fc === 'computed' ? rv.computedValue(f, val) : rv.fieldValue(f, val, fc),
  });
  const same =
    (r.sameHashRecordLocators?.length ?? 0) > 0
      ? [{ field: 'same_hash_records', fieldClass: 'computed' as const, value: rv.derived('id', (r.sameHashRecordLocators ?? []).join('; ')) }]
      : [];
  const cat = Object.entries(r.cataloguedFields ?? {}).map(([k, val]) => mkRow(k, 'writer-asserted', val));
  return [...RFC0002_RECORD_PROVENANCE_FIELDS.map(({ field, fieldClass }, i) => mkRow(field, fieldClass, vals[i] ?? '')), ...same, ...cat];
}

/** Slices a raw record byte window capped at 1 MiB into marked text and hex with sqlite-row metadata (REQ-UI-025, 085). @pre `bytes` is a `Uint8Array`. @post Returns text and hex for at most 1 MiB and labels `sqlite-row` as viewsesh's canonical form. @undefinedBehaviour Out-of-bounds offset/length clamp to valid bounds. */
export function buildRawByteWindow(
  bytes: Uint8Array,
  opt?: Readonly<{ offset?: number; length?: number; locatorKind?: SessionRecord['locatorKind'] }> &
    Readonly<{ sqliteTable?: string; sqliteRowid?: string; sourceFileHash?: string }>,
): RawByteWindow {
  const start = Math.max(0, Math.min(bytes.length, opt?.offset ?? 0));
  const slice = bytes.subarray(start, start + Math.max(0, Math.min(MAX_RAW_WINDOW_BYTES, opt?.length ?? MAX_RAW_WINDOW_BYTES, bytes.length - start)));
  const hex = Array.from(slice, (b) => b.toString(16).padStart(2, '0')).join(' ');
  const base = { text: rv.decodeRecordBytes(slice).text, hex, offset: start, length: slice.length, totalBytes: bytes.length };
  if (opt?.locatorKind !== 'sqlite-row') return base;
  const sq = { canonicalLabel: "viewsesh's canonical form of the row", table: opt.sqliteTable, rowid: opt.sqliteRowid, fileHash: opt.sourceFileHash };
  return { ...base, ...sq };
}

type ViewStateApi = Readonly<{ getState(): SessionViewState; toggleSessionMode(): SessionViewState; toggleRecordMode(rowHash: string): SessionViewState }> &
  Readonly<{ toggleSubtree(identity: string): SessionViewState; openObservation(id: string | null): SessionViewState }>;

/** Creates an in-memory session-view state controller using zero browser storage APIs (REQ-UI-060, 076, 080, REQ-PTH-015). @pre None. @post Returns immutable transitions for mode toggles, subtree collapse, and observation selection. @undefinedBehaviour None. */
export function createSessionViewState(): ViewStateApi {
  let state: SessionViewState = { sessionMode: 'formatted', recordModes: {}, collapsedTranscripts: new Set(), openObservationId: null };
  const set = (next: SessionViewState): SessionViewState => {
    state = next;
    return state;
  };
  return {
    getState: () => state,
    toggleSessionMode: () => set({ ...state, sessionMode: state.sessionMode === 'formatted' ? 'raw' : 'formatted' }),
    toggleRecordMode: (id) =>
      set({ ...state, recordModes: { ...state.recordModes, [id]: (state.recordModes[id] ?? state.sessionMode) === 'formatted' ? 'raw' : 'formatted' } }),
    toggleSubtree: (identity) => {
      const next = new Set(state.collapsedTranscripts);
      if (next.has(identity)) next.delete(identity);
      else next.add(identity);
      return set({ ...state, collapsedTranscripts: next });
    },
    openObservation: (id) => set({ ...state, openObservationId: id }),
  };
}

type RenderItem =
  | Readonly<{ kind: 'subtree-toggle'; identity: string; depth: number; parentLink: TranscriptParentLink; collapsed: boolean; count: number }>
  | Readonly<{ kind: 'record'; record: SessionRecord; depth: number }>;

/** Virtualized session-view component over `@tanstack/react-virtual` rendering source-ordered rows, spawn-anchored collapsible subtrees, gutters, observations, and hostile content (REQ-UI-002, 019..023, 040, 041, 052, 053, 075..087, 100). @pre `props` describes one session's shown version. @post Renders selected-version source-ordered rows with SHA-256 verification, markers, open observation details, timestamps, and form labels. @undefinedBehaviour None. */
export function SessionView(props: SessionViewProps): ReactElement {
  const ordered = orderSessionTranscripts(props.transcripts);
  const versionInfo = selectDefaultVersion(props.versions);
  const ver = versionInfo.selected;
  const shownRecords = ver ? props.records.filter((r) => r.versionKey === undefined || r.versionKey === ver.key) : props.records;
  const inversions = detectTimestampInversions(shownRecords);
  const state = props.state ?? { sessionMode: 'formatted', recordModes: {}, collapsedTranscripts: new Set<string>(), openObservationId: null };
  const childrenByAnchor = new Map<string, (typeof ordered)[number][]>();
  for (const e of ordered) {
    if (e.depth > 0 && e.parentLink) {
      const key = `${e.parentLink.parentIdentity}#${e.parentLink.spawnSeq}`;
      childrenByAnchor.set(key, [...(childrenByAnchor.get(key) ?? []), e]);
    }
  }
  const items: RenderItem[] = [];
  const appendTree = (entry: (typeof ordered)[number]): void => {
    const [id, depth, pl] = [entry.transcript.identity, entry.depth, entry.parentLink];
    const recs = shownRecords.filter((r) => r.transcriptIdentity === id);
    const collapsed = depth > 0 && state.collapsedTranscripts.has(id);
    if (depth > 0 && pl) items.push({ kind: 'subtree-toggle', identity: id, depth, parentLink: pl, collapsed, count: recs.length });
    if (collapsed) return;
    for (const record of recs) {
      items.push({ kind: 'record', record, depth });
      for (const child of childrenByAnchor.get(`${id}#${record.seq}`) ?? []) appendTree(child);
    }
  };
  for (const entry of ordered) if (entry.depth === 0) appendTree(entry);
  const rect = { width: 1280, height: props.viewportHeight ?? 800 };
  const vOpts = { count: items.length, getScrollElement: () => null, estimateSize: () => props.estimatedRowHeight ?? 72, initialRect: rect };
  const virtualizer = useVirtualizer({ ...vOpts, observeElementRect: () => undefined, observeElementOffset: () => undefined });
  const indices = virtualizer.getVirtualItems().length > 0 ? virtualizer.getVirtualItems().map((v) => v.index) : items.map((_, i) => i);
  const cv = (n: string, v: string) => rvNode(rv.computedValue(n, v));
  const hNodes = [
    cv('version', versionInfo.label),
    ver ? cv('relations', ver.relationsSummary) : null,
    ver ? cv('counts', `${ver.occurrenceCount} occurrences, ${ver.custodianCount} custodians`) : null,
    ver?.copiedWhileLive ? span('vs-live-copy-badge', 'copied while live') : null,
    span('vs-class-legend', rv.CLASS_MARK_LEGEND),
  ];
  const header = el('header', { className: 'vs-chrome-header' }, ...hNodes);
  const rowNodes = indices.map((idx) => {
    const item = items[idx];
    if (!item) return null;
    if (item.kind === 'subtree-toggle') {
      const a1 = { key: `st-${item.identity}`, className: 'vs-subtree-toggle', 'data-subtree-id': item.identity, 'data-depth': String(item.depth) };
      const a2 = { 'aria-expanded': String(!item.collapsed), onClick: () => props.onToggleSubtree?.(item.identity) };
      const label = rv.derived(item.parentLink.method, `${item.identity} @ seq ${item.parentLink.spawnSeq} (${item.count} records)`);
      return el('button', { type: 'button', ...a1, ...a2 }, rvNode(label));
    }
    const { record: r, depth } = item;
    const recomputed = computeSha256Hex(r.bytes);
    const mismatch = recomputed !== r.recordHash;
    if (mismatch) props.onHashMismatch?.({ rowHash: r.rowHash, storedHash: r.recordHash, recomputedHash: recomputed });
    const form = state.recordModes[r.rowHash] ?? state.sessionMode;
    const [ts, markers] = [formatRecordTimestamp(r.timestamp, props.displayZone), buildRowObservationMarkers(r)];
    const openObs = state.openObservationId ? markers.find((m) => m.id === state.openObservationId) : undefined;
    const modelCls: rv.FieldClass = r.model === 'encrypted' || r.model === 'absent' ? 'computed' : 'writer-asserted';
    const rMeta = { key: `${r.rowHash}-${r.seq}`, role: 'listitem', className: 'vs-session-row', 'aria-posinset': idx + 1, 'aria-setsize': items.length };
    const mmMsg = mismatch ? rv.formatIntegrityIndicator('mismatch', { storedHash: r.recordHash, recomputedHash: recomputed }) : '';
    const obsBtn = (m: (typeof markers)[number]) => {
      const a1 = { key: m.id, className: 'vs-obs-marker', 'data-observation-id': m.id, 'aria-expanded': String(state.openObservationId === m.id) };
      return el('button', { type: 'button', ...a1, onClick: () => props.onOpenObservation?.(m.id) }, m.label);
    };
    const gA = [
      cv('file', r.sourceFileHash.slice(0, 12)),
      cv('locator', r.locator),
      cv('record-hash', r.recordHash.slice(0, 12)),
      cv('kind-role', `${r.kind}/${r.role}`),
    ];
    const gB = [rvNode(rv.fieldValue('model', r.model, modelCls)), rvNode(ts.written), ts.display ? rvNode(ts.display) : null];
    const gC = [
      inversions.has(r.rowHash) ? span('vs-inversion-marker', 'timestamp inversion') : null,
      r.laterAcquisitionLabel
        ? el('span', { className: 'vs-later-acq' }, rvNode(rv.fieldValue('later_acquisition', r.laterAcquisitionLabel, 'observed')))
        : null,
      mismatch ? span('vs-hash-mismatch', mmMsg, 'alert') : null,
      span('vs-row-form-label', form),
      ...markers.map(obsBtn),
      openObs ? el('div', { className: 'vs-observation-detail', role: 'region', 'data-open-observation': openObs.id }, cv('observation', openObs.text)) : null,
    ];
    const cBase = { bytes: r.bytes, kind: r.renderKind, mode: form, tabWidth: r.tabWidth, toolCall: r.toolCall };
    const cNode = el(ContentRenderer, { ...cBase, hiddenBytes: r.hiddenBytes, hiddenLines: r.hiddenLines });
    return el(
      'article',
      { ...rMeta, 'data-depth': String(depth), 'data-row-form': form },
      el('div', { className: 'vs-chrome-gutter' }, ...gA, ...gB, ...gC),
      el('div', { className: 'vs-content-column', lang: '' }, cNode),
    );
  });
  const secProps = { className: 'vs-session-view', 'aria-label': 'Session view', style: { overflow: 'clip' } };
  return el('section', secProps, header, el('div', { className: 'vs-session-rows', role: 'list' }, ...rowNodes));
}
