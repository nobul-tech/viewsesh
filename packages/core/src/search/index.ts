// RED compiling stub for RFC-0012 SearchIndex store, indexer lifecycle, and bounded read-only SearchEngine.

import type { LegMethodId, SearchFilters, SearchSnippet } from './query.ts';
import type { FusionRegistry, ModelManifestEntry, Reranker, SEARCH_RESULT_SCHEMA_VERSION, SemanticEmbedder } from './semantic.ts';

export * from './query.ts';
export * from './semantic.ts';

export const SEARCH_INDEX_APPLICATION_ID = 0x76737263;
export const SEARCH_INDEX_SCHEMA_VERSION = 1;

export type SearchIndexPaths = Readonly<{
  indexDir: string;
  dbPath: string;
  lockPath: string;
  refusedPath: string;
  cacheDirTagPath: string;
}>;
export type SearchStatement = Readonly<{ kind: string; params: Readonly<Record<string, unknown>> }>;
export type SearchLegStatus = Readonly<{
  leg: 'keyword' | 'semantic';
  state: 'complete' | 'pending' | 'unavailable' | 'timeout';
  methods: readonly LegMethodId[];
  reason?: string;
}>;
export type SearchResultItem = Readonly<{
  recordId: bigint;
  sessionId: bigint;
  versionId: bigint;
  rowHash: string;
  locatorKind: string;
  locator: string;
  harness: string;
  sessionNativeId: string;
  kind: string;
  role: string;
  tsRaw: string | null;
  tsUtc: string | null;
  tsPrecision: string;
  tsZoneSource: string;
  tsSource: string;
  group?: 1 | 2;
  place: number;
  labels: readonly Readonly<{ methodId: LegMethodId; text: string }>[];
  keywordPlace?: number;
  semanticPlace?: number;
  evidence: Readonly<Record<string, unknown>>;
  snippet: SearchSnippet;
  otherVersionCount: number;
  partial: boolean;
  approximate: boolean;
  moreLikeThisAvailable: boolean;
}>;
export type SearchResultModel = Readonly<{
  schemaVersion: typeof SEARCH_RESULT_SCHEMA_VERSION;
  order: 'relevance' | 'newest-first' | 'most-recently-added';
  scope: 'library' | 'session';
  fusionStrategyId?: string;
  rerankerId?: string | null;
  totalResults: number;
  offset: number;
  limit: number;
  incomplete: boolean;
  incompleteLegs: readonly ('keyword' | 'semantic')[];
  legs: readonly SearchLegStatus[];
  generation?: Readonly<{ id: bigint; state: string; examined: number; totalSearchable: number; coveragePercent: number }>;
  filters: SearchFilters;
  statements: readonly SearchStatement[];
  results: readonly SearchResultItem[];
}>;
export type SearchLogEntry = Readonly<{
  keywordCount: number;
  semanticCount: number;
  totalResults: number;
  keywordMs: number;
  semanticMs: number;
  totalMs: number;
  incomplete: boolean;
}>;
export type GenerationInfo = Readonly<{
  id: bigint;
  keyHash: string;
  modelRepo: string;
  modelCommit: string;
  files: string;
  state: 'building' | 'ready' | 'retired';
  mark: bigint;
  deletionMark: bigint;
  runtimeEpoch: number;
  floor: number;
  dims: number;
}>;
export type IndexedRecordMeta = Readonly<{
  id: bigint;
  versionId: bigint;
  locatorKind: string;
  locator: string;
  recordSha256: string | null;
  kind: string;
  role: string;
  meta: string;
}>;
export type IndexCatchUpOptions = Readonly<{
  libraryDbPath: string;
  embedder?: SemanticEmbedder;
  manifest?: ModelManifestEntry;
  resolveRecordText?: (record: IndexedRecordMeta) => string | null;
  batchMaxVectors?: number;
  batchMaxMs?: number;
  maxBatches?: number;
  nowMs?: () => number;
  onBindingReset?: (reason: string) => void;
}>;
export type IndexCatchUpResult = Readonly<{
  helpersUpdated: boolean;
  examined: number;
  embedded: number;
  batchesCommitted: number;
  paused: boolean;
  generationId: bigint | null;
  generationState: 'building' | 'ready' | 'retired' | null;
  bindingReset: boolean;
}>;
export type SearchQueryOptions = Readonly<{
  libraryDbPath: string;
  libraryRoot: string;
  query: string;
  semantic?: boolean;
  nearSpellings?: boolean;
  order?: 'relevance' | 'newest-first';
  sessionId?: bigint;
  offset?: number;
  limit?: number;
  timeoutMs?: number;
  chunkSize?: number;
  cataloguedFields?: ReadonlySet<string>;
  embedder?: SemanticEmbedder;
  manifest?: ModelManifestEntry;
  registry?: FusionRegistry;
  reranker?: Reranker;
  resolveRecordText?: (record: IndexedRecordMeta) => string | null;
  nowMs?: () => number;
  onSearchLog?: (entry: SearchLogEntry) => void;
  onQuerySql?: (sql: string, params: readonly unknown[]) => void;
}>;

export function resolveSearchIndexPaths(_libraryRoot: string): SearchIndexPaths {
  return { indexDir: '', dbPath: '', lockPath: '', refusedPath: '', cacheDirTagPath: '' };
}

export class SearchIndex {
  static open(_libraryRoot: string, _options?: Readonly<{ readOnly?: boolean; onRefused?: (reason: string) => void }>): SearchIndex {
    return new SearchIndex();
  }
  get connectionSecurity(): {
    readonly trustedSchema: boolean;
    readonly foreignKeys: boolean;
    readonly secureDelete: boolean;
    readonly journalMode: string;
    readonly queryOnly: boolean;
  } {
    return { trustedSchema: true, foreignKeys: false, secureDelete: false, journalMode: '', queryOnly: false };
  }
  get isPaused(): boolean {
    return false;
  }
  pause(): void {}
  resume(): void {}
  close(): void {}
  getMeta(_key: string): string | null {
    return null;
  }
  getActiveGeneration(_runtimeEpoch?: number, _manifest?: ModelManifestEntry): GenerationInfo | null {
    return null;
  }
  listGenerations(): GenerationInfo[] {
    return [];
  }
  syncVocabularyHelpers(_libraryDbPath: string): { readonly termCount: number; readonly trigramCount: number; readonly maxRecordId: bigint } {
    return { termCount: 0, trigramCount: 0, maxRecordId: 0n };
  }
  reindex(_options: Readonly<{ libraryDbPath: string; manifest: ModelManifestEntry }>): GenerationInfo {
    return {
      id: 0n,
      keyHash: '',
      modelRepo: '',
      modelCommit: '',
      files: '[]',
      state: 'retired',
      mark: 0n,
      deletionMark: 0n,
      runtimeEpoch: 0,
      floor: 0,
      dims: 0,
    };
  }
  async catchUp(_options: IndexCatchUpOptions): Promise<IndexCatchUpResult> {
    return {
      helpersUpdated: false,
      examined: 0,
      embedded: 0,
      batchesCommitted: 0,
      paused: false,
      generationId: null,
      generationState: null,
      bindingReset: false,
    };
  }
  deleteRecords(
    _generationId: bigint,
    _recordIds: readonly bigint[],
    _newDeletionMark?: bigint,
  ): { readonly removedMapRows: number; readonly removedVectors: number } {
    return { removedMapRows: 0, removedVectors: 0 };
  }
  compact(): { readonly removedGenerations: number } {
    return { removedGenerations: 0 };
  }
  suggestCompletions(_prefix: string, _limit = 8): string[] {
    return [];
  }
  _queryHelpers(_words: readonly string[], _nearSpellings: boolean) {
    return { built: false, t1: new Map<string, string[]>(), t2: new Map<string, Array<{ term: string; edits: number; docs: number }>>() };
  }
}

export async function searchLibrary(_options: SearchQueryOptions): Promise<SearchResultModel> {
  return {
    schemaVersion: 1,
    order: 'relevance',
    scope: 'library',
    totalResults: 0,
    offset: 0,
    limit: 20,
    incomplete: false,
    incompleteLegs: [],
    legs: [],
    filters: {},
    statements: [],
    results: [],
  };
}
