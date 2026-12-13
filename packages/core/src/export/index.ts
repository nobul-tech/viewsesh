import type { Platform } from '../paths/index.ts';
import type { CustodyRuntimeContext, LibraryStore } from '../store/index.ts';

export * from './render.ts';
export * from './zip.ts';

/** Supported RFC-0009 session export formats. */
export type ExportFormat = 'html' | 'markdown' | 'json';
/** Peak memory budget for streaming exports (RED stub). */
export const EXPORT_PEAK_MEMORY_BUDGET_BYTES = 0;
/** Maximum HTML JSON data block size (RED stub). */
export const EXPORT_HTML_DATA_BLOCK_MAX_BYTES = 0;
/** Valid export name component grammar (RED stub). */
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
/** Transcript shown-version input. */
export type ExportTranscriptInput = RO<{ identity: string; versionKey: { readonly file: string } | { readonly set: string }; versionIndex: number }> &
  RO<{ versionCount: number; parentLinks?: readonly RO<{ parentIdentity: string; spawnSeq: number }>[]; records: readonly ExportRecordInput[] }>;
/** Session export input. */
export type ExportSessionInput = RO<{ harness: string; nativeId: string; sessionContentRoot: string; title?: OptStr }> &
  RO<{ transcripts: readonly ExportTranscriptInput[]; custodyEntries?: readonly RecMap[] }> &
  RO<{ custodyRows?: RO<{ acquisitions?: SArr; reparses?: SArr; occurrences?: SArr; recordAcquisitions?: SArr }> }>;
/** Injectable filesystem boundary. */
export type ExportFsOps = RO<{ mkdir: (d: string, o?: RO<{ mode?: number }>) => PV; rename: (a: string, b: string) => PV; rm: (t: string) => PV }> &
  RO<{ writeStream: (f: string, chunks: Iterable<Uint8Array | string>, m?: number) => Promise<number>; exists: (t: string) => PB }> &
  RO<{ isDirectory: (t: string) => PB; chmod?: (t: string, m: number) => PV; modeOf?: (t: string) => Promise<number | null> }>;
/** Options for `exportSessions`. */
export type ExportOptions = RO<{ format: ExportFormat; destinationDir: string; sessions: readonly ExportSessionInput[]; context: CustodyRuntimeContext }> &
  RO<{ exportTimeUtc?: string; zone?: string; tzdataVersion?: string; icuVersion?: string; fullRecords?: boolean; platform?: Platform }> &
  RO<{ zip64Threshold?: number; zip64EntryThreshold?: number; htmlDataBlockMaxBytes?: number; signal?: AbortSignal; fsOps?: ExportFsOps }> &
  RO<{ onNotice?: (m: string) => void; onFailureLog?: (e: RO<{ stage: string; errorCode: string; partialPathHashes: SArr }>) => void }>;
/** Single exported file entry. */
export type ExportFileEntry = RO<{ k: number; name: string; sha256: string; size: number }>;
/** Per-session export result. */
export type ExportSessionResult = RO<{ k: number; of: number; stem: string; harness: string; sessionFile: string; dataFile: string; custodyFile: string }> &
  RO<{ sessionContentRoot: string; exportContentRoot: string; exportCustodyRoot: string; custodySeq: number; custodyEntryHash: string }> &
  RO<{ files: readonly ExportFileEntry[] }>;
/** Completed export set metadata. */
export type ExportResult = RO<{ format: ExportFormat; folderName: string; outputPath: string; isZip: boolean; zipSha256: OptStr; zipSize: number | null }> &
  RO<{ indexFile: OptStr; indexSha256: OptStr; permissions: 'owner-only' | 'not supported' | null; permissionsNotice: OptStr }> &
  RO<{ setAnchor: RO<{ seq: number; entryHash: string }>; sessions: readonly ExportSessionResult[] }> &
  RO<{ batchCustodySeq: number | null; batchCustodyEntryHash: OptStr }>;

/** Validates export path segment (RED stub).
 * @pre `raw` is a string.
 * @post Returns segment.
 * @undefinedBehaviour None. */
export const sanitizeExportSegment = (raw: string): string => raw;
/** Formats UTC stamp (RED stub).
 * @pre `isoUtc` is a string.
 * @post Returns stamp.
 * @undefinedBehaviour None. */
export const formatUtcStamp = (_isoUtc: string): string => '';
/** Orders transcripts (RED stub).
 * @pre `transcripts` is an array.
 * @post Returns ordered transcripts.
 * @undefinedBehaviour None. */
export const orderTranscripts = (_transcripts: readonly ExportTranscriptInput[]): ExportTranscriptInput[] => [];
/** Orders and stems sessions (RED stub).
 * @pre `sessions` is an array.
 * @post Returns stemmed sessions.
 * @undefinedBehaviour None. */
export const orderAndStemSessions = (
  _sessions: readonly ExportSessionInput[],
): RO<{ k: number; of: number; stem: string; session: ExportSessionInput }>[] => [];
/** Builds session HTML CSP (RED stub).
 * @pre Base64 hashes supplied.
 * @post Returns CSP.
 * @undefinedBehaviour None. */
export const buildSessionHtmlCsp = (_scriptSha256Base64: string, _styleSha256Base64: string): string => '';
/** Builds index HTML CSP (RED stub).
 * @pre Base64 hash supplied.
 * @post Returns CSP.
 * @undefinedBehaviour None. */
export const buildIndexHtmlCsp = (_styleSha256Base64: string): string => '';
/** Exports sessions (RED stub).
 * @pre Valid store and options.
 * @post Returns result.
 * @undefinedBehaviour None. */
export async function exportSessions(_store: LibraryStore, options: ExportOptions): Promise<ExportResult> {
  return {
    format: options.format,
    folderName: '',
    outputPath: '',
    isZip: false,
    zipSha256: null,
    zipSize: null,
    indexFile: null,
    indexSha256: null,
    permissions: null,
    permissionsNotice: null,
    setAnchor: { seq: 0, entryHash: '' },
    sessions: [],
    batchCustodySeq: null,
    batchCustodyEntryHash: null,
  };
}
