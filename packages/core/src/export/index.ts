import fs from 'node:fs/promises';
import path from 'node:path';
import { hashPath, type Platform } from '../paths/index.ts';
import * as hash from '../provenance/hash.ts';
import type { AppendCustodyInput, CustodyRuntimeContext, LibraryStore } from '../store/index.ts';
import * as render from './render.ts';
import { writeDeterministicZipStream, type ZipFileEntryInput } from './zip.ts';

export * from './render.ts';
export * from './zip.ts';

/** Supported RFC-0009 session export formats. */
export type ExportFormat = 'html' | 'markdown' | 'json';
/** Peak memory budget for streaming exports (512 MiB; REQ-SEC-260, EXP-5). */
export const EXPORT_PEAK_MEMORY_BUDGET_BYTES = 512 * 1024 * 1024;
/** Maximum byte length per embedded JSON data block in HTML session exports (64 MiB; REQ-EXP-005, REQ-EXP-216). */
export const EXPORT_HTML_DATA_BLOCK_MAX_BYTES = 64 * 1024 * 1024;
/** Valid export folder, file, and zip entry component grammar (REQ-SEC-250). */
export const EXPORT_NAME_COMPONENT_RE = /^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/;

type RO<T> = Readonly<T>;
type SArr = readonly string[];
type Loc = RO<Record<string, string | number>>;
type RecMap = RO<Record<string, unknown>>;
type OptStr = string | null;
type PV = Promise<void>;
type PB = Promise<boolean>;
/** Stored record input passed to session export writers. */
export type ExportRecordInput = RO<{ seq: number; locator: Loc; rowHash: string; recordSha256: OptStr; kind: string; role: string; model?: OptStr }> &
  RO<{ tsRaw: OptStr; tsUtc: OptStr; tsPrecision: string; tsZoneSource: string; tsSource: string; bytes: Uint8Array; contentText?: OptStr }> &
  RO<{ contentByteLength?: number; contentLineCount?: number; tabWidth?: number; markers?: SArr; canonicalRow?: RecMap }>;
/** Transcript shown-version input with optional derived parent links and RFC-0002 manifest metadata (REQ-EXP-205, REQ-EXP-206). */
export type ExportTranscriptInput = RO<{ identity: string; versionKey: { readonly file: string } | { readonly set: string }; versionIndex: number }> &
  RO<{ versionCount: number; parentLinks?: readonly RO<{ parentIdentity: string; spawnSeq: number }>[]; records: readonly ExportRecordInput[] }> &
  RO<{ adapter?: RO<{ name: string; version: string }>; limits?: RecMap; engine?: RO<{ sqlite: string }> | null }>;
/** Session export input describing one session's transcripts, manifest content metadata, and custody references. */
export type ExportSessionInput = RO<{ harness: string; nativeId: string; sessionContentRoot: string; title?: OptStr }> &
  RO<{ transcripts: readonly ExportTranscriptInput[]; custodyEntries?: readonly RecMap[] }> &
  RO<{
    manifestContent?: RO<{
      adapters?: readonly RO<{ name: string; version: string }>[];
      incomplete?: SArr;
      files?: readonly RO<{ hash: string; size: string }>[];
      sets?: readonly RO<{ hash: string; members: readonly (readonly [string, string])[] }>[];
      relations?: SArr;
      observations?: SArr;
    }>;
  }> &
  RO<{ custodyRows?: RO<{ acquisitions?: SArr; reparses?: SArr; occurrences?: SArr; recordAcquisitions?: SArr }> }>;
/** Injectable filesystem boundary for deterministic fault-injection and cross-platform export tests. */
export type ExportFsOps = RO<{ mkdir: (d: string, o?: RO<{ mode?: number }>) => PV; rename: (a: string, b: string) => PV; rm: (t: string) => PV }> &
  RO<{ writeStream: (f: string, chunks: Iterable<Uint8Array | string>, m?: number) => Promise<number>; exists: (t: string) => PB }> &
  RO<{ isDirectory: (t: string) => PB; chmod?: (t: string, m: number) => PV; modeOf?: (t: string) => Promise<number | null> }>;
type FailLog = RO<{ stage: string; errorCode: string; partialPathHashes: SArr }>;
/** Options for `exportSessions` (RFC-0009 REQ-EXP-203..226, REQ-SEC-250..256, REQ-SEC-258..265). */
export type ExportOptions = RO<{ format: ExportFormat; destinationDir: string; sessions: readonly ExportSessionInput[]; context: CustodyRuntimeContext }> &
  RO<{ exportTimeUtc?: string; zone?: string; tzdataVersion?: string; icuVersion?: string; fullRecords?: boolean; platform?: Platform }> &
  RO<{ zip64Threshold?: number; zip64EntryThreshold?: number; htmlDataBlockMaxBytes?: number; signal?: AbortSignal; fsOps?: ExportFsOps }> &
  RO<{ onNotice?: (m: string) => void; onFailureLog?: (e: FailLog) => void }>;
/** Single exported file entry recorded in results and `export` custody entries. */
export type ExportFileEntry = RO<{ k: number; name: string; sha256: string; size: number }>;
/** Per-session export output metadata. */
export type ExportSessionResult = RO<{ k: number; of: number; stem: string; harness: string; sessionFile: string; dataFile: string; custodyFile: string }> &
  RO<{ sessionContentRoot: string; exportContentRoot: string; exportCustodyRoot: string; custodySeq: number; custodyEntryHash: string }> &
  RO<{ files: readonly ExportFileEntry[] }>;
/** Completed export set metadata including output path, optional zip hash, and committed custody sequence numbers. */
export type ExportResult = RO<{ format: ExportFormat; folderName: string; outputPath: string; isZip: boolean; zipSha256: OptStr; zipSize: number | null }> &
  RO<{ indexFile: OptStr; indexSha256: OptStr; permissions: 'owner-only' | 'not supported' | null; permissionsNotice: OptStr }> &
  RO<{ setAnchor: RO<{ seq: number; entryHash: string }>; sessions: readonly ExportSessionResult[] }> &
  RO<{ batchCustodySeq: number | null; batchCustodyEntryHash: OptStr }>;

const [UTF8, SCRIPT] = [new TextEncoder(), '/* viewsesh-export-viewer-v1 */'];
const enc = (s: string): Uint8Array => UTF8.encode(s);
const WIN_RESERVED = new Set('CON PRN AUX NUL COM1 COM2 COM3 COM4 COM5 COM6 COM7 COM8 COM9 LPT1 LPT2 LPT3 LPT4 LPT5 LPT6 LPT7 LPT8 LPT9'.split(' '));
const STYLE = 'body{font-family:system-ui,sans-serif;margin:2rem;line-height:1.5}pre,code{font-family:monospace;white-space:pre}';
const CSP_TAIL = "img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
const ZONE_D: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' };
const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const shaB64 = (s: string): string => Buffer.from(hash.hashBytes(enc(s)), 'hex').toString('base64');
const errCode = (e: unknown): string => (typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : 'EXPORT_FAILED');
const orElse = <T, R>(p: Promise<T>, fn: (v: T) => R, fb: R): Promise<R> => p.then(fn, () => fb);
const DEFAULT_FS: ExportFsOps = {
  mkdir: async (d, o) => void (await fs.mkdir(d, o)),
  writeStream: async (f, chunks, m) => {
    const h = await fs.open(f, 'wx', m);
    let n = 0;
    try {
      for (const ch of chunks) {
        const b = typeof ch === 'string' ? enc(ch) : ch;
        n += b.byteLength;
        for (let o = 0; o < b.byteLength; ) o += (await h.write(b, o, b.byteLength - o)).bytesWritten;
      }
      return n;
    } finally {
      await h.close();
    }
  },
  rename: async (a, b) => void (await fs.rename(a, b)),
  rm: async (t) => void (await fs.rm(t, { recursive: true, force: true, maxRetries: 5 })),
  exists: (t) => orElse(fs.access(t), () => true, false),
  isDirectory: (t) => orElse(fs.stat(t), (s) => s.isDirectory(), false),
  chmod: async (t, mode) => void (await fs.chmod(t, mode)),
  modeOf: (t) => orElse(fs.stat(t), (s) => s.mode & 0o777, null),
};
/** Validates a single export path segment against RFC-0009 grammar and rejects path traversal, NUL bytes, and Windows reserved names (REQ-SEC-250, EXP-6).
 * @pre `raw` is a candidate export path segment.
 * @post Returns `raw` unchanged iff it matches `EXPORT_NAME_COMPONENT_RE`, contains zero NUL/separators, and is not a Windows reserved device name.
 * @undefinedBehaviour Throws `RangeError` on any invalid, empty, escaping, or Windows-reserved segment. */
export function sanitizeExportSegment(raw: string): string {
  if (!EXPORT_NAME_COMPONENT_RE.test(raw) || raw === '.' || raw === '..' || raw.includes('\0') || WIN_RESERVED.has((raw.split('.')[0] ?? '').toUpperCase()))
    throw new RangeError(`Invalid export path segment: ${raw}`);
  return raw;
}
/** Formats an ISO-8601 UTC timestamp into the RFC-0009 export folder stamp `YYYYMMDDTHHMMSSZ` (REQ-EXP-204).
 * @pre `isoUtc` is a parseable UTC timestamp string.
 * @post Returns a 16-character UTC stamp matching `/^\d{8}T\d{6}Z$/`.
 * @undefinedBehaviour Throws `RangeError` when `isoUtc` is not a valid date string. */
export function formatUtcStamp(isoUtc: string): string {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) throw new RangeError(`Invalid UTC export time: ${isoUtc}`);
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}
/** Orders a session's transcripts in RFC-0009 "Transcript order" (depth-first roots, multi-parent resolution by spawning record, unreachable and cycles last; REQ-EXP-205).
 * @pre `transcripts` holds unique `identity` values for one session.
 * @post Returns a new ordered array containing every input transcript exactly once with ties broken deterministically by identity byte order.
 * @undefinedBehaviour None. */
export function orderTranscripts(transcripts: readonly ExportTranscriptInput[]): ExportTranscriptInput[] {
  const [byId, seqs] = [new Map(transcripts.map((t) => [t.identity, t])), new Map(transcripts.map((t) => [t.identity, new Set(t.records.map((r) => r.seq))]))];
  const kids = new Map<string, { s: number; c: ExportTranscriptInput }[]>();
  const [roots, seen, out] = [[] as ExportTranscriptInput[], new Set<string>(), [] as ExportTranscriptInput[]];
  for (const t of transcripts) {
    const links = (t.parentLinks ?? [])
      .filter((l) => byId.has(l.parentIdentity))
      .sort((a, b) => cmp(a.parentIdentity, b.parentIdentity) || a.spawnSeq - b.spawnSeq);
    const ch = links.find((l) => seqs.get(l.parentIdentity)?.has(l.spawnSeq));
    if (!links.length) roots.push(t);
    else if (ch) kids.set(ch.parentIdentity, [...(kids.get(ch.parentIdentity) ?? []), { s: ch.spawnSeq, c: t }]);
  }
  const walk = (t: ExportTranscriptInput): void => {
    if (seen.has(t.identity)) return;
    [seen.add(t.identity), out.push(t)];
    for (const x of (kids.get(t.identity) ?? []).sort((a, b) => a.s - b.s || cmp(a.c.identity, b.c.identity))) walk(x.c);
  };
  roots.sort((a, b) => cmp(a.identity, b.identity)).forEach(walk);
  return [...out, ...transcripts.filter((t) => !seen.has(t.identity)).sort((a, b) => cmp(a.identity, b.identity))];
}
/** Numbers sessions `1..K` by earliest parsed instant (none last, ties broken by session content root byte order) and generates sanitized stems (REQ-EXP-208, REQ-SEC-250).
 * @pre Every session has a valid lowercase harness name and 64-hex `sessionContentRoot`.
 * @post Returns ordered `{ k, of, stem, session }` descriptors whose stems match `<zero-padded-k>-<harness>-<12-hex-prefix>`.
 * @undefinedBehaviour Throws `RangeError` if a session's harness name or content root fails validation. */
export function orderAndStemSessions(sessions: readonly ExportSessionInput[]): RO<{ k: number; of: number; stem: string; session: ExportSessionInput }>[] {
  const earliest = (s: ExportSessionInput): string | null =>
    s.transcripts.flatMap((t) => t.records.map((r) => r.tsUtc).filter((v): v is string => v !== null)).sort(cmp)[0] ?? null;
  const sorted = [...sessions].sort((a, b) => {
    const [ta, tb] = [earliest(a), earliest(b)];
    return ta && !tb ? -1 : !ta && tb ? 1 : ta && tb && ta !== tb ? cmp(ta, tb) : cmp(a.sessionContentRoot, b.sessionContentRoot);
  });
  const pad = Math.max(4, String(sorted.length).length);
  return sorted.map((session, i) => {
    if (!hash.SHA256_HEX_RE.test(session.sessionContentRoot)) throw new RangeError(`Invalid sessionContentRoot: ${session.sessionContentRoot}`);
    const h = sanitizeExportSegment(session.harness.toLowerCase());
    const stem = sanitizeExportSegment(`${String(i + 1).padStart(pad, '0')}-${h}-${session.sessionContentRoot.slice(0, 12)}`);
    return { k: i + 1, of: sorted.length, stem, session };
  });
}
/** Builds the strict RFC-0001 REQ-EXP-007 Content-Security-Policy value for single-file HTML session exports (REQ-EXP-007, REQ-EXP-216).
 * @pre `scriptSha256Base64` and `styleSha256Base64` are base64 SHA-256 digests of the inline viewer script and stylesheet.
 * @post Returns the exact CSP locking `default-src 'none'`, hashed `script-src`/`style-src`, `data:` images/fonts, and `'none'` `base-uri`/`form-action`.
 * @undefinedBehaviour None. */
export const buildSessionHtmlCsp = (scriptSha256Base64: string, styleSha256Base64: string): string =>
  `default-src 'none'; script-src 'sha256-${scriptSha256Base64}'; style-src 'sha256-${styleSha256Base64}'; ${CSP_TAIL}`;
/** Builds the static script-free RFC-0009 REQ-SEC-256 Content-Security-Policy value for multi-session `index.html` (REQ-SEC-256).
 * @pre `styleSha256Base64` is the base64 SHA-256 digest of the inline stylesheet.
 * @post Returns the exact REQ-EXP-007 CSP omitting `script-src`.
 * @undefinedBehaviour None. */
export const buildIndexHtmlCsp = (styleSha256Base64: string): string => `default-src 'none'; style-src 'sha256-${styleSha256Base64}'; ${CSP_TAIL}`;

type C1 = {
  k: number;
  of: number;
  stem: string;
  s: ExportSessionInput;
  trs: ExportTranscriptInput[];
  fmt: ExportFormat;
  full: boolean;
  dataRel: string;
  htmlMax: number;
};
type Ctx = C1 & { utc: string; zone: string; tz: string; icu: string; ctx: CustodyRuntimeContext; anchor: { seq: number; entryHash: string }; seq: number };
const DEFAULT_LIMITS: RecMap = { parse_bytes: '4194304', json_values: '1000000', nesting: 256, rows_per_statement: '10000000', decompress_bytes: '4294967296' };
const fmtZone = (tsUtc: string, zone: string, precision: string): string => {
  try {
    const o: Intl.DateTimeFormatOptions =
      precision === 'min'
        ? { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: zone, hour12: false }
        : precision === 's'
          ? { ...ZONE_D, timeZone: zone, hour12: false }
          : { ...ZONE_D, timeZone: zone, fractionalSecondDigits: 3, hour12: false };
    return `${new Intl.DateTimeFormat('sv-SE', o).format(new Date(tsUtc)).replace(',', '.')} ${zone}`;
  } catch {
    return `${tsUtc} (${zone})`;
  }
};
const tryDecode = (dec: TextDecoder, b: Uint8Array): { utf8: string } | { base64: string } => {
  try {
    return { utf8: dec.decode(b) };
  } catch {
    return { base64: Buffer.from(b).toString('base64') };
  }
};
const locFmt = (l: Loc, w = (s: string) => s) => Array.from(Object.entries(l), (e) => `${w(e[0])} ${typeof e[1] === 'number' ? e[1] : w(e[1])}`).join(', ');
const locBounds = (trs: readonly ExportTranscriptInput[], f = trs.flatMap((t) => t.records)): [string, string] =>
  f.length ? [locFmt(f[0]?.locator ?? {}), locFmt(f.at(-1)?.locator ?? {})] : ['none', 'none'];
const timeFmt = (r: ExportRecordInput, z: string, w: (s: string) => string): string => {
  if (r.tsRaw === null && r.tsUtc === null) return 'none';
  const raw = r.tsRaw === null ? 'none' : w(r.tsRaw);
  return `${raw} (${w(r.tsPrecision)}, zone ${w(r.tsZoneSource)}, ${w(r.tsSource)})${r.tsUtc ? `; ${w(fmtZone(r.tsUtc, z, r.tsPrecision))}` : ''}`;
};
const precRank = (p: string): number => (p === 'min' ? 0 : p === 's' ? 1 : 2);
const quantTs = (ms: number, r: number): number => (r === 0 ? Math.floor(ms / 60000) : r === 1 ? Math.floor(ms / 1000) : ms);
function computeRecordMarkers(trs: readonly ExportTranscriptInput[]): Map<ExportRecordInput, readonly string[]> {
  const out = new Map<ExportRecordInput, readonly string[]>();
  for (const t of trs) {
    let prev: { ms: number; rank: number } | null = null;
    for (const r of t.records) {
      const m: string[] = [];
      const actual = hash.hashBytes(r.bytes);
      if (r.recordSha256 !== null && actual !== r.recordSha256) m.push(`hash-mismatch (stored ${r.recordSha256}, actual ${actual})`);
      if (r.kind === 'unparsed') m.push('unparsed');
      if (r.tsUtc !== null) {
        const ms = Date.parse(r.tsUtc);
        if (!Number.isNaN(ms)) {
          const rank = precRank(r.tsPrecision);
          if (prev !== null) {
            const coarse = Math.min(prev.rank, rank);
            if (quantTs(ms, coarse) < quantTs(prev.ms, coarse)) m.push('inversion');
          }
          prev = { ms, rank };
        }
      }
      for (const extra of r.markers ?? []) if (!m.includes(extra)) m.push(extra);
      out.set(r, m);
    }
  }
  return out;
}
function* jsonSeq(trs: readonly ExportTranscriptInput[], map: (r: ExportRecordInput) => unknown, nl: string): Generator<string> {
  let first = true;
  for (const t of trs)
    for (const r of t.records) {
      yield `${first ? nl : `,${nl}`}${render.escapeExportJson(map(r))}`;
      first = false;
    }
  if (!first && nl) yield nl;
}
function computeManifest(c: Ctx) {
  const [mc, cr, sArr] = [c.s.manifestContent, c.s.custodyRows, (x?: SArr) => [...(x ?? [])].sort(cmp)];
  const mTrs = [...c.trs].sort((a, b) => cmp(a.identity, b.identity));
  const trs = mTrs.map((t) => ({
    identity: t.identity,
    versions: [
      {
        key: t.versionKey,
        adapter: t.adapter ?? { name: c.s.harness, version: c.ctx.toolVersion },
        limits: t.limits ?? DEFAULT_LIMITS,
        engine: t.engine ?? null,
        records: t.records.map((r) => r.rowHash),
      },
    ],
  }));
  const adapters = [
    ...(mc?.adapters ??
      Array.from(new Map(trs.flatMap((t) => t.versions.map((v) => [`${v.adapter.name}@${v.adapter.version}`, v.adapter] as const))).values())),
  ].sort((a, b) => cmp(a.name, b.name) || cmp(a.version, b.version));
  const files = [...(mc?.files ?? [])].sort((a, b) => cmp(a.hash, b.hash));
  const sets = [...(mc?.sets ?? [])].sort((a, b) => cmp(a.hash, b.hash));
  const mC = {
    adapters,
    incomplete: sArr(mc?.incomplete),
    files,
    sets,
    transcripts: trs,
    relations: sArr(mc?.relations),
    observations: sArr(mc?.observations),
  };
  const mK1 = { anchor: { seq: c.anchor.seq, entry_hash: c.anchor.entryHash }, acquisitions: sArr(cr?.acquisitions), reparses: sArr(cr?.reparses) };
  const mK = { ...mK1, occurrences: sArr(cr?.occurrences), record_acquisitions: sArr(cr?.recordAcquisitions) };
  const [contentRoot, custodyRoot] = [hash.hashCanonicalJson(mC), hash.hashCanonicalJson(mK)];
  return { contentRoot, custodyRoot, manifest: { v: 1, scope: 'export', form: 'formatted', content: mC, custody: mK }, mTrs };
}
function* dataFileChunks(c: Ctx, contentRoot: string, custodyRoot: string, manifest: RecMap, mTrs: readonly ExportTranscriptInput[]): Generator<string> {
  const [ej, dec] = [render.escapeExportJson, new TextDecoder('utf-8', { fatal: true })];
  const shown = mTrs.map((t) => ({ transcript: t.identity, key: t.versionKey, k: t.versionIndex, n: t.versionCount }));
  const p1 = { version: c.ctx.toolVersion, build_hash: c.ctx.buildHash, exported: c.utc, zone: c.zone, tzdata: c.tz, icu: c.icu };
  const [prod, hex] = [{ ...p1, renderer: render.CONTENT_RENDERER_VERSION, format: c.fmt, full_records: c.full }, hash.toHex(enc(c.s.nativeId))];
  const nid = c.s.nativeId.isWellFormed() ? { hex, text: c.s.nativeId } : { hex };
  const sess = { k: c.k, of: c.of, harness: c.s.harness, native_id: nid, content_root: c.s.sessionContentRoot };
  const encArr = (xs: readonly unknown[]) => (xs.length ? `[\n${xs.map(ej).join(',\n')}\n]` : '[]');
  yield `{"format":"viewsesh-session-export","v":1,\n"statement":${ej(render.EXPORT_ATTESTATION_STATEMENT)},\n"producer":${ej(prod)},\n"session":${ej(sess)},\n"shown_versions":${encArr(shown)},\n"manifest":${ej(manifest)},\n"content_root":${ej(contentRoot)},"custody_root":${ej(custodyRoot)},\n"rows":[`;
  yield* jsonSeq(mTrs, (r) => r.canonicalRow ?? { v: 1, seq: r.seq, locator: r.locator, record: r.recordSha256, kind: r.kind, role: r.role }, '\n');
  yield `],\n"custody_entries":${encArr(c.s.custodyEntries ?? [])},\n"records":[`;
  yield* jsonSeq(mTrs, (r) => ({ row: r.rowHash, record: r.recordSha256, bytes: tryDecode(dec, r.bytes) }), '\n');
  yield ']}\n';
}
function* sessionChunks(c: Ctx, contentRoot: string, dataSha: string, manifest: RecMap): Generator<string> {
  const [eh, ej, cs, [firstLoc, lastLoc], recMks] = [
    render.escapeHtml,
    render.escapeExportJson,
    render.formatCodeSpan,
    locBounds(c.trs),
    computeRecordMarkers(c.trs),
  ];
  if (c.fmt === 'markdown') {
    const sf = (s: string) => s.replace(/[^A-Za-z0-9 ._:/()+-]/g, '_');
    yield `---\nformat: "viewsesh-markdown-export"\nmethod: "${render.MARKDOWN_EXPORT_METHOD}"\nrenderer: "${render.CONTENT_RENDERER_VERSION}"\nsession: "${c.k} of ${c.of}"\nharness: "${sf(c.s.harness)}"\nsession_content_root: "${c.s.sessionContentRoot}"\nexport_content_root: "${contentRoot}"\ncustody_anchor: "log seq ${c.anchor.seq} (before this export set)"\nexport_entry_seq: ${c.seq}\ndata_file: "${c.dataRel}"\ndata_file_sha256: "${dataSha}"\nviewsesh: "${sf(c.ctx.toolVersion)} (${sf(c.ctx.buildHash)})"\nexported: "${sf(c.utc)}"\nzone: "${sf(c.zone)}"\ntzdata: "${sf(c.tz)}"\nicu: "${sf(c.icu)}"\nfull_records: ${c.full}\n---\n\n# Session ${c.k} of ${c.of}: ${cs(c.s.harness)} ${cs(c.s.nativeId)}\n\n`;
    for (const [ti, t] of c.trs.entries()) {
      yield `## Transcript ${ti + 1} of ${c.trs.length}: ${cs(t.identity)}\n\nVersion ${t.versionIndex} of ${t.versionCount}; ${t.records.length} ${t.records.length === 1 ? 'record' : 'records'}.\n\n`;
      for (const r of t.records) {
        const [ct, rawTxt, mks] = [r.contentText ?? '', render.renderBytesWithMarkers(r.bytes).text, recMks.get(r) ?? []];
        const hidB = Math.max(0, r.bytes.byteLength - (ct ? (r.contentByteLength ?? enc(ct).byteLength) : 0));
        const hidL = Math.max(0, rawTxt.split('\n').length - (ct ? (r.contentLineCount ?? ct.split('\n').length) : 0));
        const mk = mks.length ? `\n- markers: ${mks.map(cs).join(', ')}` : '';
        const q = ct ? `\n${render.renderContentToMarkdownQuote(ct, { kind: r.kind, tabWidth: r.tabWidth })}` : '';
        const full = c.full || !ct ? `\n${render.formatFencedBlock(rawTxt, 'text', r.tabWidth)}\n` : '';
        yield `### ${r.seq}. ${cs(r.role)} · ${cs(r.kind)}\n\n- locator: ${locFmt(r.locator, cs)}\n- record hash: ${cs(r.recordSha256 ?? 'null')}\n- time as written (asserted by writer): ${timeFmt(r, c.zone, cs)}\n- model (asserted by writer): ${r.model ? cs(r.model) : 'absent'}${mk}\n${q}\n[not shown: ${hidB} bytes, ${hidL} ${hidL === 1 ? 'line' : 'lines'} of this record; full bytes in the data file]\n${full}\n`;
      }
    }
    yield `## About this export\n\n- session: session ${c.k} of ${c.of}\n- locator range: ${cs(firstLoc)} to ${cs(lastLoc)}\n- session content root: ${cs(c.s.sessionContentRoot)}\n- export content root: ${cs(contentRoot)}\n- custody anchor: log seq ${c.anchor.seq} (before this export set)\n- export entry seq: ${c.seq}\n- data file: ${cs(c.dataRel)} (SHA-256 ${cs(dataSha)})\n- viewsesh: ${cs(c.ctx.toolVersion)} (${cs(c.ctx.buildHash)})\n- exported: ${cs(c.utc)} (zone ${cs(c.zone)}, tzdata ${cs(c.tz)}, icu ${cs(c.icu)})\n- method (derived): ${render.MARKDOWN_EXPORT_METHOD}\n\n${render.EXPORT_ATTESTATION_STATEMENT}\n`;
    return;
  }
  const [csp, hc] = [buildSessionHtmlCsp(shaB64(SCRIPT), shaB64(STYLE)), (s: string) => `<code>${eh(s)}</code>`];
  yield `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>viewsesh export ${c.k} of ${c.of}</title><style>${STYLE}</style></head><body>\n<h1>Session ${c.k} of ${c.of}: ${eh(c.s.harness)} ${hc(c.s.nativeId)}</h1>\n`;
  for (const t of c.trs) {
    yield `<h2>Transcript: ${hc(t.identity)} (Version ${t.versionIndex} of ${t.versionCount})</h2>\n`;
    for (const r of t.records) {
      const [ct, rawTxt, mks] = [r.contentText ?? '', render.renderBytesWithMarkers(r.bytes).text, recMks.get(r) ?? []];
      const hidB = Math.max(0, r.bytes.byteLength - (ct ? (r.contentByteLength ?? enc(ct).byteLength) : 0));
      const hidL = Math.max(0, rawTxt.split('\n').length - (ct ? (r.contentLineCount ?? ct.split('\n').length) : 0));
      const b = render.renderContentToSafeHtml(ct || rawTxt, { kind: r.kind, tabWidth: r.tabWidth });
      const mkH = mks.length ? ` | markers: ${mks.map(hc).join(', ')}` : '';
      yield `<section><h3>${r.seq}. ${eh(r.role)} (${eh(r.kind)})</h3><p>locator: ${hc(locFmt(r.locator))} | record hash: ${hc(r.recordSha256 ?? 'null')} | time (asserted by writer): ${timeFmt(r, c.zone, hc)} | model (asserted by writer): ${r.model ? hc(r.model) : 'absent'}${mkH}</p>${b}<p>[not shown: ${hidB} bytes, ${hidL} ${hidL === 1 ? 'line' : 'lines'} of this record; full bytes in the data file]</p></section>\n`;
    }
  }
  yield `<footer><h2>About this export</h2><p>session ${c.k} of ${c.of} | locator range: ${hc(firstLoc)} to ${hc(lastLoc)} | export content root: <code>${contentRoot}</code> | session content root: <code>${c.s.sessionContentRoot}</code></p><p>custody anchor: log seq ${c.anchor.seq} (before this export set) | export entry seq: ${c.seq}</p><p>data file: ${hc(c.dataRel)} (SHA-256 <code>${dataSha}</code>)</p><p>viewsesh ${eh(c.ctx.toolVersion)} (${eh(c.ctx.buildHash)}) | ${eh(c.utc)} (zone ${eh(c.zone)}, tzdata ${eh(c.tz)}, icu ${eh(c.icu)})</p><p>${eh(render.EXPORT_ATTESTATION_STATEMENT)}</p></footer>\n`;
  const toRec = (trId: string, r: ExportRecordInput) => {
    const t = { ts_raw: r.tsRaw, ts_utc: r.tsUtc, ts_precision: r.tsPrecision, ts_zone_source: r.tsZoneSource, ts_source: r.tsSource };
    const p = { transcript: trId, seq: r.seq, locator: r.locator, model: r.model ?? null, markers: recMks.get(r) ?? [] };
    return { ...p, row: r.rowHash, record: r.recordSha256, kind: r.kind, role: r.role, ...t, bytes_base64: Buffer.from(r.bytes).toString('base64') };
  };
  let [blkIdx, blkBytes, blkCount] = [0, 0, 0];
  const openBlk = (idx: number) =>
    idx === 0
      ? `<script type="application/json" id="viewsesh-export-data-0">{"session":${ej({ harness: c.s.harness, native_id: c.s.nativeId })},"manifest":${ej(manifest)},"records":[`
      : `<script type="application/json" id="viewsesh-export-data-${idx}">{"records":[`;
  const hdr0 = openBlk(0);
  blkBytes = enc(hdr0).byteLength + 12;
  yield hdr0;
  for (const t of c.trs)
    for (const r of t.records) {
      const recStr = ej(toRec(t.identity, r));
      const recLen = enc(recStr).byteLength + (blkCount > 0 ? 1 : 0);
      if (blkCount > 0 && blkBytes + recLen > c.htmlMax) {
        yield ']}</script>\n';
        [blkIdx, blkCount] = [blkIdx + 1, 0];
        const hdr = openBlk(blkIdx);
        blkBytes = enc(hdr).byteLength + 12;
        yield hdr;
      }
      yield `${blkCount > 0 ? ',' : ''}${recStr}`;
      [blkBytes, blkCount] = [blkBytes + recLen, blkCount + 1];
    }
  yield `]}</script>\n<script>${SCRIPT}</script>\n</body></html>\n`;
}
function buildIndex(fmt: ExportFormat, items: readonly { res: ExportSessionResult; s: ExportSessionInput }[]): { name: string; content: string } {
  const [cs, eh] = [render.formatCodeSpan, render.escapeHtml];
  const rows = items.map(({ res, s }) => {
    const ts = s.transcripts.flatMap((t) => t.records.map((r) => r.tsUtc).filter((v): v is string => v !== null)).sort(cmp);
    const rng = ts.length ? { first: ts[0], last: ts.at(-1), method: 'min-max-parsed-ts' } : null;
    const r1 = { k: res.k, session_file: res.sessionFile, harness: s.harness, native_session_id: s.nativeId, transcript_count: s.transcripts.length };
    const r2 = { record_count: s.transcripts.reduce((a, t) => a + t.records.length, 0), time_range_derived: rng };
    return { ...r1, ...r2, session_content_root: res.sessionContentRoot, export_content_root: res.exportContentRoot, export_entry_seq: res.custodySeq };
  });
  const md = (r: (typeof rows)[number]) =>
    `- ${r.k}. ${cs(r.session_file)} | harness: ${cs(r.harness)} | native_id: ${cs(r.native_session_id)} | transcripts: ${r.transcript_count} | records: ${r.record_count} | time_range (derived: min-max-parsed-ts): ${r.time_range_derived ? `${cs(r.time_range_derived.first ?? '')}..${cs(r.time_range_derived.last ?? '')}` : 'none'} | session_root: ${cs(r.session_content_root)} | export_root: ${cs(r.export_content_root)} | seq: ${r.export_entry_seq}`;
  const li = (r: (typeof rows)[number]) =>
    `<li><a href="${r.session_file}">${eh(r.session_file)}</a> — ${eh(r.harness)} <code>${eh(r.native_session_id)}</code> (${r.transcript_count} transcripts, ${r.record_count} records, time_range derived: ${r.time_range_derived ? `<code>${eh(r.time_range_derived.first ?? '')}..${eh(r.time_range_derived.last ?? '')}</code> (min-max-parsed-ts)` : 'none'}, session_root: <code>${r.session_content_root}</code>, export_root: <code>${r.export_content_root}</code>, seq ${r.export_entry_seq})</li>`;
  if (fmt === 'json')
    return { name: 'index.json', content: `{"format":"viewsesh-export-index","v":1,"sessions":[\n${rows.map(render.escapeExportJson).join(',\n')}\n]}\n` };
  if (fmt === 'markdown') return { name: 'index.md', content: `# viewsesh export index\n\n${rows.map(md).join('\n')}\n` };
  const h = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${buildIndexHtmlCsp(shaB64(STYLE))}"><title>viewsesh export index</title><style>${STYLE}</style></head><body><h1>viewsesh export index</h1><ul>\n${rows.map(li).join('\n')}\n</ul></body></html>\n`;
  return { name: 'index.html', content: h };
}
/** Exports one or many sessions deterministically as HTML, Markdown, or JSON by streaming into `.partial` files inside `destinationDir`, committing all custody entries in one `LibraryStore` transaction, and renaming atomically only after commit (REQ-EXP-203..220, REQ-EXP-226, REQ-SEC-250..256, REQ-SEC-258..265).
 * @pre `store` is open with a valid custody chain; `options.destinationDir` is an existing directory; `options.sessions` is non-empty.
 * @post Streams deterministic session/data/custody/index files (and Zip64 archive when `K > 1`) in bounded memory (<512 MiB), stores zero rendered output in `viewsesh.db`, appends all `export` (and `export-batch`) entries in one transaction verified against the set anchor, and renames `.partial` outputs only after commit.
 * @undefinedBehaviour Rejects on invalid destination, exhausted `-2..-99` suffixes, cancellation, custody head drift, or I/O error; before commit removes `.partial` outputs leaving zero final files and zero custody entries; logs only hashed undeleted `.partial` paths (`D7141-134`) while reporting raw paths in the thrown user error. */
export async function exportSessions(store: LibraryStore, options: ExportOptions): Promise<ExportResult> {
  const { format, destinationDir: dest, sessions, context } = options;
  const [fsOps, isWin] = [options.fsOps ?? DEFAULT_FS, (options.platform ?? process.platform) === 'win32'];
  const [utc, zone, tz] = [options.exportTimeUtc ?? new Date().toISOString(), options.zone ?? 'UTC', options.tzdataVersion ?? 'unknown'];
  const [stamp, icu, full] = [formatUtcStamp(utc), options.icuVersion ?? process.versions.icu ?? 'unknown', options.fullRecords ?? false];
  if (!sessions.length || !(await fsOps.isDirectory(dest))) throw new RangeError(`Invalid export sessions or destination directory: ${dest}`);
  const chain0 = store.verifyCustodyChain();
  if (!chain0.ok) throw new Error(`Custody chain invalid before export: ${chain0.error ?? 'unknown'}`);
  const [anchor, numbered] = [{ seq: chain0.headSeq, entryHash: chain0.headHash }, orderAndStemSessions(sessions)];
  const isZip = numbered.length > 1;
  let folderName = '';
  for (let n = 1; n <= 99 && !folderName; n += 1) {
    const c = n === 1 ? `viewsesh-export-${stamp}` : `viewsesh-export-${stamp}-${n}`;
    if (!(await Promise.all([c, `${c}.zip`, `${c}.partial`, `${c}.zip.partial`].map((p) => fsOps.exists(path.join(dest, p))))).some(Boolean))
      folderName = sanitizeExportSegment(c);
  }
  if (!folderName) throw new Error(`All export folder suffixes (1..99) already exist for stamp ${stamp}`);
  const [pDir, pZip] = [path.join(dest, `${folderName}.partial`), path.join(dest, `${folderName}.zip.partial`)];
  const [finalPath, partials] = [path.join(dest, isZip ? `${folderName}.zip` : folderName), isZip ? [pDir, pZip] : [pDir]];
  let [committed, stage, permissionsNotice]: [boolean, string, OptStr] = [false, 'init', null];
  let permissions: 'owner-only' | 'not supported' | null = isWin ? null : 'owner-only';
  const markNoPerm = (): void => {
    if (permissions === 'not supported') return;
    [permissions, permissionsNotice] = ['not supported', 'Destination filesystem did not enforce owner-only permissions; recorded as "not supported".'];
    options.onNotice?.(permissionsNotice);
  };
  const applyMode = async (target: string, mode: number): PV => {
    if (isWin) return;
    await fsOps.chmod?.(target, mode).catch((e: unknown) => {
      if (['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EROFS'].includes(errCode(e))) markNoPerm();
      else throw e;
    });
    if (((await fsOps.modeOf?.(target)) ?? 0) & 0o077) markNoPerm();
  };
  const checkHead = (): void => {
    if (options.signal?.aborted) throw new Error('Export cancelled');
    const cur = store.verifyCustodyChain();
    if (!cur.ok || cur.headSeq !== anchor.seq || cur.headHash !== anchor.entryHash) throw new Error('Custody log head changed during export');
  };
  try {
    stage = 'mkdir';
    for (const d of [pDir, path.join(pDir, 'data')]) {
      await fsOps.mkdir(d, isWin ? undefined : { mode: 0o700 });
      await applyMode(d, 0o700);
    }
    const [zipFiles, custIns, chain] = [[] as ZipFileEntryInput[], [] as AppendCustodyInput[], [] as { seq: number; entry_hash: string; prev_hash: string }[]];
    const emitStream = async (rel: string, chunks: Iterable<string>): Promise<{ sha256: string; size: number }> => {
      const fp = path.join(pDir, ...rel.split('/'));
      const size = await fsOps.writeStream(fp, chunks, isWin ? undefined : 0o600);
      await applyMode(fp, 0o600);
      if (isZip) zipFiles.push({ name: `${folderName}/${rel}`, filePath: fp });
      return { sha256: await hash.hashFileStream(fp), size };
    };
    const results: { res: ExportSessionResult; s: ExportSessionInput }[] = [];
    let [prevHash, nextSeq] = [anchor.entryHash, anchor.seq + 1];
    for (const { k, of: total, stem, session: s } of numbered) {
      stage = `session-${k}`;
      checkHead();
      const [trs, ext] = [orderTranscripts(s.transcripts), format === 'markdown' ? 'md' : format === 'html' ? 'html' : 'json'];
      const [sFile, dRel, cRel] = [`${stem}.${ext}`, format === 'json' ? `${stem}.json` : `data/${stem}.json`, `data/${stem}.custody.json`];
      for (const seg of [sFile, path.posix.basename(dRel), path.posix.basename(cRel)]) sanitizeExportSegment(seg);
      const ctx: Ctx = {
        k,
        of: total,
        stem,
        s,
        trs,
        fmt: format,
        full,
        utc,
        zone,
        tz,
        icu,
        ctx: context,
        anchor,
        seq: nextSeq,
        dataRel: dRel,
        htmlMax: options.htmlDataBlockMaxBytes ?? EXPORT_HTML_DATA_BLOCK_MAX_BYTES,
      };
      const [{ contentRoot, custodyRoot, manifest, mTrs }, files] = [computeManifest(ctx), [] as ExportFileEntry[]];
      const dataOut = await emitStream(dRel, dataFileChunks(ctx, contentRoot, custodyRoot, manifest, mTrs));
      if (format !== 'json') {
        const sOut = await emitStream(sFile, sessionChunks(ctx, contentRoot, dataOut.sha256, manifest));
        files.push({ k: 1, name: sFile, sha256: sOut.sha256, size: sOut.size });
      }
      files.push({ k: files.length + 1, name: dRel, sha256: dataOut.sha256, size: dataOut.size });
      const inputs = { session_content_root: s.sessionContentRoot, format };
      const cFiles = files.map((f) => ({ k: f.k, name: f.name, hash: f.sha256, first_page: null, last_page: null }));
      const o1 = { files: cFiles, format, export_content_root: contentRoot, export_custody_root: custodyRoot };
      const outputs = { ...o1, session_content_roots: [s.sessionContentRoot], page_count: null, permissions };
      const builtE = hash.buildCustodyEntry({ seq: nextSeq, utc, event: 'export', ...context, inputs, outputs, prevHash });
      await emitStream(cRel, [`${render.escapeExportJson({ entry: JSON.parse(builtE.entryJson), set_chain: [...chain] })}\n`]);
      custIns.push({ event: 'export', utc, context, inputs, outputs });
      chain.push({ seq: nextSeq, entry_hash: builtE.entryHash, prev_hash: prevHash });
      const sr1 = { k, of: total, stem, harness: s.harness, sessionFile: sFile, dataFile: dRel, custodyFile: cRel };
      const sr2 = { sessionContentRoot: s.sessionContentRoot, exportContentRoot: contentRoot, exportCustodyRoot: custodyRoot };
      results.push({ s, res: { ...sr1, ...sr2, custodySeq: nextSeq, custodyEntryHash: builtE.entryHash, files } });
      [prevHash, nextSeq] = [builtE.entryHash, nextSeq + 1];
    }
    let [indexFile, indexSha256, zipSha256, zipSize]: [OptStr, OptStr, OptStr, number | null] = [null, null, null, null];
    if (isZip) {
      stage = 'index-and-zip';
      const idx = buildIndex(format, results);
      [indexFile, indexSha256] = [idx.name, (await emitStream(idx.name, [idx.content])).sha256];
      const z1 = { exportFolderName: folderName, utcStamp: stamp, zip64Threshold: options.zip64Threshold, zip64EntryThreshold: options.zip64EntryThreshold };
      zipSize = await writeDeterministicZipStream(pZip, zipFiles, { ...z1, mode: isWin ? undefined : 0o600 });
      await applyMode(pZip, 0o600);
      zipSha256 = await hash.hashFileStream(pZip);
      const exps = results.map(({ res }) => ({ seq: res.custodySeq, entry_hash: res.custodyEntryHash }));
      const cont = { name: `${folderName}.zip`, hash: zipSha256, size: String(zipSize) };
      const bOut = { exports: exps, index: { name: indexFile, hash: indexSha256 }, container: cont };
      custIns.push({ event: 'export-batch', utc, context, inputs: { count: results.length, format }, outputs: bOut });
    }
    stage = 'commit';
    checkHead();
    const committedRows = store.appendCustodyBatch(custIns, anchor);
    [committed, stage] = [true, 'rename'];
    let postErrPath = isZip ? pZip : pDir;
    try {
      await fsOps.rename(isZip ? pZip : pDir, finalPath);
      postErrPath = pDir;
      if (isZip) await fsOps.rm(pDir);
    } catch (e) {
      throw new Error(`Post-commit finalize failed (partial left at ${postErrPath}): ${(e as Error).message}`);
    }
    const batchRow = isZip ? committedRows.at(-1) : undefined;
    const r1 = { format, folderName, outputPath: finalPath, isZip, zipSha256, zipSize, indexFile, indexSha256, permissions, permissionsNotice };
    const r2 = { setAnchor: anchor, sessions: results.map((x) => x.res), batchCustodySeq: batchRow?.seq ?? null };
    return { ...r1, ...r2, batchCustodyEntryHash: batchRow?.entryHash ?? null };
  } catch (err) {
    if (!committed) {
      const undeleted: string[] = [];
      for (const p of partials) if (await fsOps.exists(p)) await fsOps.rm(p).catch(() => undeleted.push(p));
      options.onFailureLog?.({ stage, errorCode: errCode(err), partialPathHashes: undeleted.map((p) => hashPath(p)) });
      if (undeleted.length > 0) throw new Error(`${(err as Error).message}; failed to delete partial path(s): ${undeleted.join(', ')}`);
    }
    throw err;
  }
}
