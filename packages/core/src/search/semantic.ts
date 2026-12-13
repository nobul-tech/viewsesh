// RED compiling stub for RFC-0012 modular semantic search, model verification, and RRF fusion.

import type { LegMethodId } from './query.ts';

export const SEARCH_RESULT_SCHEMA_VERSION = 1 as const;
export const SEARCH_FUSION_RRF_V1_ID = 'search-fusion-rrf-v1' as const;
export const DEFAULT_QUERY_TIMEOUT_MS = 2_000;
export const MAX_RECORD_TOKENIZE_BYTES = 1024 * 1024;
export const MAX_RECORD_WINDOWS = 64;
export const MAX_QUERY_TOKENS = 128;
export const MAX_SEMANTIC_RESULTS = 200;

export type SearchSettings = Readonly<{ semantic: boolean; nearSpellings: boolean; indexingPaused: boolean }>;
export const DEFAULT_SEARCH_SETTINGS: SearchSettings = Object.freeze({ semantic: false, nearSpellings: false, indexingPaused: false });

export type ModelFileSpec = Readonly<{ path: string; size: number; sha256: string }>;
export type ModelManifestEntry = Readonly<{
  modelRepo: string;
  modelCommit: string;
  licence: string;
  files: readonly ModelFileSpec[];
  tokenizerPath: string;
  quantization: string;
  dims: number;
  inputRule: string;
  chunkRule: string;
  queryTemplate: string;
  docTemplate: string;
  floor: number;
  int8Ranges: readonly (readonly [number, number])[];
  runtimeEpoch: number;
}>;
export type ModelVerificationResult =
  | Readonly<{ ok: true; checkedFiles: number; tokenizerSha256: string }>
  | Readonly<{ ok: false; reason: string; file?: string }>;

export interface SemanticEmbedder {
  readonly modelId: string;
  readonly dims: number;
  readonly runtime: string;
  readonly runtimeVersion: string;
  readonly tokenizerLib: string;
  readonly tokenizerLibVersion: string;
  readonly runtimeEpoch: number;
  readonly int8Ranges: readonly (readonly [number, number])[];
  tokenize(text: string): readonly number[];
  embedOne(text: string): Promise<Float32Array> | Float32Array;
}

export type CollapsedLegEntry = Readonly<{
  recordId: bigint;
  sessionId: bigint;
  versionId: bigint;
  rowHash: string;
  recordSha256: string | null;
  otherVersionCount: number;
  legRank: number;
  methods: readonly LegMethodId[];
  evidence: Readonly<Record<string, unknown>>;
  score: number;
  matchedTier?: 'T0' | 'T1' | 'T2' | 'T2p';
  partial?: boolean;
}>;
export type RawLegCandidate = Omit<CollapsedLegEntry, 'otherVersionCount' | 'legRank'> & Readonly<{ openVersionId?: bigint }>;
export type FusionLegLists = Readonly<{ keyword: readonly CollapsedLegEntry[]; semantic: readonly CollapsedLegEntry[] }>;
export type FusionOptions = Readonly<{ strategyId?: string }>;
export interface FusionStrategy {
  readonly id: string;
  fuse(groupRowHashes: readonly string[], lists: FusionLegLists, options: FusionOptions): string[];
}
export type ResultFuser = FusionStrategy;
export interface Reranker {
  readonly id: string | null;
  rerank(groupRowHashes: readonly string[], group: 1 | 2): string[];
}
export type FusedRecordPlacement = Readonly<{
  rowHash: string;
  group: 1 | 2;
  place: number;
  keywordEntry?: CollapsedLegEntry;
  semanticEntry?: CollapsedLegEntry;
}>;

export async function verifyModelBundle(_modelDir: string, _manifest: ModelManifestEntry): Promise<ModelVerificationResult> {
  return { ok: false, reason: 'stub' };
}

export function computeGenerationKey(_manifest: ModelManifestEntry): string {
  return '';
}

export function normalizeSemanticQuery(_query: string): string {
  return '';
}

export function truncateQueryTokens(
  _query: string,
  _tokenize: (text: string) => readonly number[],
  _maxTokens = MAX_QUERY_TOKENS,
): { readonly text: string; readonly truncated: boolean; readonly tokenCount: number } {
  return { text: '', truncated: false, tokenCount: 0 };
}

export function chunkRecordText(
  _text: string,
  _tokenize: (text: string) => readonly number[],
): { readonly windows: readonly string[]; readonly partial: boolean } {
  return { windows: [], partial: false };
}

export function quantizeInt8(_vec: Float32Array, _ranges: readonly (readonly [number, number])[]): Int8Array {
  return new Int8Array(0);
}

export function dequantizeScore(_query: Float32Array, _quantized: Int8Array, _ranges: readonly (readonly [number, number])[]): number {
  return 0;
}

export function toBinaryCode(_vec: Float32Array): Uint8Array {
  return new Uint8Array(0);
}

export function hammingDistance(_a: Uint8Array, _b: Uint8Array): number {
  return -1;
}

export function semanticCandidateCount(_vectorCount: number): number {
  return 0;
}

export function collapseAndDedupLeg(_candidates: readonly RawLegCandidate[], _cap?: number): CollapsedLegEntry[] {
  return [];
}

export const rrfV1Strategy: FusionStrategy = {
  id: SEARCH_FUSION_RRF_V1_ID,
  fuse: () => [],
};

export const identityReranker: Reranker = {
  id: null,
  rerank: () => [],
};

export class FusionRegistry {
  readonly buildStrategyId: string = SEARCH_FUSION_RRF_V1_ID;
  register(_strategy: FusionStrategy): void {}
  get(_id?: string): FusionStrategy {
    return rrfV1Strategy;
  }
  listIds(): string[] {
    return [];
  }
}

export function fuseSearchLegs(
  _lists: FusionLegLists,
  _options?: Readonly<{ registry?: FusionRegistry; strategyId?: string; reranker?: Reranker }>,
): FusedRecordPlacement[] {
  return [];
}
