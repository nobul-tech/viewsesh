// RED compiling stub for RFC-0012 query parsing, FTS5 escaping, vocabulary helpers, and snippets.

export const SEARCH_METHOD_IDS = Object.freeze({
  exact: 'search-exact-v1',
  variants: 'search-variants-v1',
  spelling: 'search-spelling-v1',
  nearSpelling: 'search-near-spelling-v1',
  filter: 'search-filter-v1',
  semantic: 'search-semantic-v1',
  moreLikeThis: 'search-more-like-this-v1',
  fusionRrf: 'search-fusion-rrf-v1',
  collapse: 'search-collapse-v1',
} as const);

export type LegMethodId = (typeof SEARCH_METHOD_IDS)[keyof typeof SEARCH_METHOD_IDS];
export type FtsColumn = 'text' | 'tool' | 'harness';
export type FieldFilter = Readonly<{ field: string; value: string; prefix: boolean }>;
export type SearchFilters = Readonly<{
  harness?: readonly string[];
  session?: readonly string[];
  kind?: readonly string[];
  role?: readonly string[];
  after?: string;
  before?: string;
  columns?: readonly FtsColumn[];
  fields?: readonly FieldFilter[];
}>;
export type ParsedQueryTerm = Readonly<{ raw: string; normalized: string; phrase: boolean; prefix: boolean; negated: boolean }>;
export type ParsedSearchQuery =
  | Readonly<{
      ok: true;
      raw: string;
      terms: readonly ParsedQueryTerm[];
      positiveGroups: readonly (readonly ParsedQueryTerm[])[];
      positiveWords: readonly string[];
      ftsMatch: string | null;
      filters: SearchFilters;
      filtersOnly: boolean;
    }>
  | Readonly<{ ok: false; raw: string; reason: string }>;
export type FtsColumnsInput = Readonly<{ text?: string; tool?: string; harness?: string; unparsedBytes?: Uint8Array }>;
export type FtsColumnsOutput = Readonly<{ text: string; tool: string; harness: string }>;
export type SnippetRange = Readonly<{ start: number; end: number }>;
export type SearchSnippet = Readonly<{ text: string; ranges: readonly SnippetRange[]; truncatedStart: boolean; truncatedEnd: boolean }>;

export function stripBase64Runs(_text: string): string {
  return '';
}

export function prepareFtsColumns(_input: FtsColumnsInput): FtsColumnsOutput {
  return { text: '', tool: '', harness: '' };
}

export function foldAccents(_word: string): string {
  return '';
}

export function porterStem(_word: string): string {
  return '';
}

export function extractTrigrams(_term: string): string[] {
  return [];
}

export function damerauLevenshtein(_a: string, _b: string): number {
  return -1;
}

export function parseSearchQuery(raw: string, _cataloguedFields?: ReadonlySet<string>): ParsedSearchQuery {
  return { ok: false, raw, reason: '' };
}

export function buildFtsMatchFromTerms(
  _terms: readonly ParsedQueryTerm[],
  _expansions?: ReadonlyMap<string, readonly string[]>,
  _columns?: readonly FtsColumn[],
  _positiveGroups?: readonly (readonly ParsedQueryTerm[])[],
): string | null {
  return null;
}

export function buildSnippet(_text: string, _matchTerms: readonly string[], _maxChars = 200): SearchSnippet {
  return { text: '', ranges: [], truncatedStart: false, truncatedEnd: false };
}
