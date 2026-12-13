// Stub for RED-first TDD commit (REQ-BLD-043): replaced in GREEN commit.
import { createElement, type ReactElement } from 'react';
import type { ContentRenderKind, ToolCallFields } from './content-ast.ts';
import type { FieldClass, RenderValue } from './render-value.ts';

export type TimestampPrecision = 'min' | 's' | 'ms' | 'us' | 'ns';
export type LinkMethod = 'id' | 'sidecar-id' | 'path-id' | 'position';
export type RecordTimestamp = Readonly<{
  tsRaw: string | null;
  tsUtc: string | null;
  precision: TimestampPrecision | null;
  timeSource: string | null;
  zoneSource: 'written' | 'none' | null;
  derivedMethod?: string;
}>;
export type RecordObservation = Readonly<{ id: string; kind: string; detail: string }>;
export type SessionRecord = Readonly<{
  rowHash: string;
  manifestIndex: number;
  seq: number;
  transcriptIdentity: string;
  sourceFileHash: string;
  sourceFileName: string;
  sourcePath: string;
  locatorKind: 'line' | 'sqlite-row' | 'byte-range';
  locator: string;
  byteOffset: number;
  sqliteTable?: string;
  sqliteRowid?: string;
  recordHash: string;
  bytes: Uint8Array;
  kind: string;
  renderKind: ContentRenderKind;
  role: string;
  model: string | 'encrypted' | 'absent';
  naturalKey?: string | null;
  harnessVersion?: string | null;
  adapter: string;
  adapterVersion: string;
  runId: string;
  timestamp: RecordTimestamp;
  uninterpretedPaths?: readonly string[];
  observations?: readonly RecordObservation[];
  fileDamaged?: boolean;
  copiedWhileLive?: boolean;
  firstAcquisitionId?: string;
  laterAcquisitionLabel?: string;
  occurrences?: readonly string[];
  sameHashRecordLocators?: readonly string[];
  cataloguedFields?: Readonly<Record<string, string>>;
  tabWidth?: number;
  toolCall?: ToolCallFields;
  hiddenBytes?: number;
  hiddenLines?: number;
  versionKey?: string;
}>;
export type TranscriptParentLink = Readonly<{ parentIdentity: string; spawnSeq: number; method: LinkMethod }>;
export type SessionTranscript = Readonly<{
  identity: string;
  parentLinks: readonly TranscriptParentLink[];
  shownRecordSeqs: ReadonlySet<number>;
}>;
export type TranscriptVersion = Readonly<{
  key: string;
  recordCount: number;
  firstAcquisitionUtc: string;
  extendsKeys: readonly string[];
  relationsSummary: string;
  occurrenceCount: number;
  custodianCount: number;
  copiedWhileLive?: boolean;
}>;
export type SessionViewState = Readonly<{
  sessionMode: 'formatted' | 'raw';
  recordModes: Readonly<Record<string, 'formatted' | 'raw'>>;
  collapsedTranscripts: ReadonlySet<string>;
  openObservationId: string | null;
}>;
export type RawByteWindow = Readonly<{
  text: string;
  hex: string;
  offset: number;
  length: number;
  totalBytes: number;
  canonicalLabel?: string;
  table?: string;
  rowid?: string;
  fileHash?: string;
}>;
export type ProvenancePanelEntry = Readonly<{ field: string; fieldClass: FieldClass; value: RenderValue }>;

export const MAX_RAW_WINDOW_BYTES = 0;
export const RFC0002_RECORD_PROVENANCE_FIELDS: readonly Readonly<{ field: string; fieldClass: FieldClass }>[] = [];

export function computeSha256Hex(_bytes: Uint8Array): string {
  return '';
}
export function orderSessionTranscripts(
  _transcripts: readonly SessionTranscript[],
): readonly Readonly<{ transcript: SessionTranscript; depth: number; parentLink?: TranscriptParentLink }>[] {
  return [];
}
export function selectDefaultVersion(
  _versions: readonly TranscriptVersion[],
): Readonly<{ selected: TranscriptVersion | null; index: number; total: number; label: string }> {
  return { selected: null, index: 0, total: 0, label: '' };
}
export function formatRecordTimestamp(_ts: RecordTimestamp, _displayZone?: string): Readonly<{ written: RenderValue; display: RenderValue | null }> {
  return { written: { kind: 'field', fieldClass: 'writer-asserted', value: '' } as unknown as RenderValue, display: null };
}
export function detectTimestampInversions(_records: readonly Pick<SessionRecord, 'rowHash' | 'sourceFileHash' | 'timestamp'>[]): ReadonlySet<string> {
  return new Set();
}
export function buildRowObservationMarkers(_record: SessionRecord): readonly Readonly<{ id: string; kind: string; label: string; text: string }>[] {
  return [];
}
export function buildRecordProvenancePanel(_record: SessionRecord): readonly ProvenancePanelEntry[] {
  return [];
}
export function buildRawByteWindow(
  _bytes: Uint8Array,
  _options?: Readonly<{
    offset?: number;
    length?: number;
    locatorKind?: SessionRecord['locatorKind'];
    sqliteTable?: string;
    sqliteRowid?: string;
    sourceFileHash?: string;
  }>,
): RawByteWindow {
  return { text: '', hex: '', offset: 0, length: 0, totalBytes: 0 };
}
export function createSessionViewState(): {
  getState(): SessionViewState;
  toggleSessionMode(): SessionViewState;
  toggleRecordMode(rowHash: string): SessionViewState;
  toggleSubtree(identity: string): SessionViewState;
  openObservation(id: string | null): SessionViewState;
} {
  const empty: SessionViewState = { sessionMode: 'formatted', recordModes: {}, collapsedTranscripts: new Set(), openObservationId: null };
  return { getState: () => empty, toggleSessionMode: () => empty, toggleRecordMode: () => empty, toggleSubtree: () => empty, openObservation: () => empty };
}
export type SessionViewProps = Readonly<{
  transcripts: readonly SessionTranscript[];
  records: readonly SessionRecord[];
  versions: readonly TranscriptVersion[];
  displayZone?: string;
  state?: SessionViewState;
  viewportHeight?: number;
  estimatedRowHeight?: number;
  onHashMismatch?: (mismatch: Readonly<{ rowHash: string; storedHash: string; recomputedHash: string }>) => void;
  onOpenObservation?: (id: string) => void;
  onToggleSubtree?: (identity: string) => void;
}>;
export function SessionView(_props: SessionViewProps): ReactElement {
  return createElement('div', null, '');
}
