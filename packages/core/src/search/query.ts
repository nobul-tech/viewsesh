// RFC-0012 query parsing, FTS5 literal escaping, base64 stripping, vocabulary helpers, and snippets.
type Ro<T> = Readonly<T>;
const M1 = { exact: 'search-exact-v1', variants: 'search-variants-v1', spelling: 'search-spelling-v1', nearSpelling: 'search-near-spelling-v1' } as const;
const M2 = { filter: 'search-filter-v1', semantic: 'search-semantic-v1', moreLikeThis: 'search-more-like-this-v1' } as const;
/** Versioned derived-value method IDs for RFC-0012 search legs, tiers, collapse, and fusion. @pre None. @post Canonical v1 IDs. @undefinedBehaviour None. */
export const SEARCH_METHOD_IDS = Object.freeze({ ...M1, ...M2, fusionRrf: 'search-fusion-rrf-v1', collapse: 'search-collapse-v1' } as const);
export type LegMethodId = (typeof SEARCH_METHOD_IDS)[keyof typeof SEARCH_METHOD_IDS];
export type FtsColumn = 'text' | 'tool' | 'harness';
export type FieldFilter = Ro<{ field: string; value: string; prefix: boolean }>;
export type SearchFilters = Ro<{ harness?: readonly string[]; session?: readonly string[]; kind?: readonly string[]; role?: readonly string[] }> &
  Ro<{ after?: string; before?: string; columns?: readonly FtsColumn[]; fields?: readonly FieldFilter[] }>;
export type ParsedQueryTerm = Ro<{ raw: string; normalized: string; phrase: boolean; prefix: boolean; negated: boolean }>;
type PQOk = Ro<{ ok: true; raw: string; terms: readonly ParsedQueryTerm[]; positiveGroups: readonly (readonly ParsedQueryTerm[])[] }> &
  Ro<{ positiveWords: readonly string[]; ftsMatch: string | null; filters: SearchFilters; filtersOnly: boolean }>;
export type ParsedSearchQuery = PQOk | Ro<{ ok: false; raw: string; reason: string }>;
export type FtsColumnsInput = Ro<{ text?: string; tool?: string; harness?: string; unparsedBytes?: Uint8Array }>;
export type FtsColumnsOutput = Ro<{ text: string; tool: string; harness: string }>;
export type SnippetRange = Ro<{ start: number; end: number }>;
export type SearchSnippet = Ro<{ text: string; ranges: readonly SnippetRange[]; truncatedStart: boolean; truncatedEnd: boolean }>;

const FTS_COLS = new Set<FtsColumn>(['text', 'tool', 'harness']);
const OPS = new Set(['harness', 'session', 'kind', 'role', 'after', 'before', 'in']);
const [TOK_RE, COMB_RE, B64_RE, UTF8_DEC] = [/[\p{L}\p{N}]/u, /\p{M}+/gu, /[A-Za-z0-9+/=_-]{256,}/g, new TextDecoder('utf-8', { fatal: false })];
const ftsQuote = (s: string): string => `"${s.replaceAll('"', '""')}"`;

/** Removes runs of 256+ consecutive base64/base64url characters in O(n) time (REQ-SRC-007). @pre `text` string. @post Strips 256+ runs. @undefinedBehaviour None. */
export const stripBase64Runs = (text: string): string => text.replace(B64_RE, ' ');
/** Builds RFC-0012 `record_fts` columns (`text`, `tool`, `harness`) stripping base64 runs and decoding unparsed UTF-8 (REQ-SRC-007, 131). @pre Valid input. @post Sanitized columns. @undefinedBehaviour None. */
export function prepareFtsColumns(input: FtsColumnsInput): FtsColumnsOutput {
  const unparsed = input.unparsedBytes ? UTF8_DEC.decode(input.unparsedBytes).replaceAll('\uFFFD', '') : '';
  const rawH = [input.harness ?? '', unparsed].filter(Boolean).join('\n\n');
  return { text: stripBase64Runs(input.text ?? ''), tool: stripBase64Runs(input.tool ?? ''), harness: stripBase64Runs(rawH) };
}
/** Accent-folds and lower-cases a term for T1 variant matching (REQ-SRC-003, 008). @pre `word` string. @post NFD-stripped lowercase. @undefinedBehaviour None. */
export const foldAccents = (word: string): string => word.normalize('NFD').replace(COMB_RE, '').toLowerCase();

const isV = (w: string, i: number): boolean => 'aeiou'.includes(w[i]) || (w[i] === 'y' && i > 0 && !isV(w, i - 1));
const hasV = (w: string): boolean => [...w].some((_, i) => isV(w, i));
const vcCount = (w: string): number => [...w].reduce((m, _, i) => m + (i > 0 && isV(w, i - 1) && !isV(w, i) ? 1 : 0), 0);
const STEP2 = 'ational:ate tional:tion ization:ize ation:ate ator:ate iveness:ive fulness:ful ousness:ous ment: ness: able: ible:'.split(' ');
/** Deterministic English Porter-compatible stem over accent-folded ASCII letters (REQ-SRC-003, 008). @pre `word` string. @post Stemmed word. @undefinedBehaviour None. */
export function porterStem(word: string): string {
  let w = foldAccents(word);
  if (w.length < 3 || !/^[a-z]+$/.test(w)) return w;
  w = w.endsWith('sses') || w.endsWith('ies') ? w.slice(0, -2) : !w.endsWith('ss') && w.endsWith('s') ? w.slice(0, -1) : w;
  let s1b = false;
  if (w.endsWith('eed') && vcCount(w.slice(0, -3)) > 0) w = w.slice(0, -1);
  else if (w.endsWith('ed') && hasV(w.slice(0, -2))) [w, s1b] = [w.slice(0, -2), true];
  else if (w.endsWith('ing') && hasV(w.slice(0, -3))) [w, s1b] = [w.slice(0, -3), true];
  if (s1b) w = /(?:at|bl|iz)$/.test(w) ? `${w}e` : w.length >= 2 && w[w.length - 1] === w[w.length - 2] && !/[lsz]$/.test(w) ? w.slice(0, -1) : w;
  if (w.endsWith('y') && hasV(w.slice(0, -1))) w = `${w.slice(0, -1)}i`;
  const hit = STEP2.map((p) => p.split(':') as [string, string]).find(([suf]) => w.endsWith(suf) && vcCount(w.slice(0, -suf.length)) > 0);
  if (hit) w = `${w.slice(0, -hit[0].length)}${hit[1]}`;
  return w.endsWith('e') && vcCount(w.slice(0, -1)) > 1 ? w.slice(0, -1) : w;
}
/** Extracts unique 3-char trigrams for 4+ char digit-free terms (REQ-SRC-008). @pre `term` string. @post Unique trigrams or `[]`. @undefinedBehaviour None. */
export function extractTrigrams(term: string): string[] {
  const f = foldAccents(term);
  if (f.length < 4 || /\d/.test(f)) return [];
  const out = new Set<string>();
  for (let i = 0; i <= f.length - 3; i += 1) out.add(f.slice(i, i + 3));
  return [...out];
}
/** Computes Optimal String Alignment (Damerau-Levenshtein) distance with transpositions = 1 edit (REQ-SRC-004). @pre `a`, `b` strings. @post Distance >= 0. @undefinedBehaviour None. */
export function damerauLevenshtein(a: string, b: string): number {
  const [m, n] = [a.length, b.length];
  if (m === 0 || n === 0) return m + n;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      let best = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, dp[i - 2][j - 2] + 1);
      dp[i][j] = best;
    }
  }
  return dp[m][n];
}

type RawTok = { kind: 'or' } | { kind: 'term'; text: string; phrase: boolean; negated: boolean };
function tokenizeRawQuery(raw: string): RawTok[] {
  const s = [...raw].map((ch) => ([9, 10, 13].includes(ch.charCodeAt(0)) ? ' ' : ch.charCodeAt(0) >= 32 ? ch : '')).join('');
  const tokens: RawTok[] = [];
  for (let i = 0; i < s.length; ) {
    while (i < s.length && s[i] === ' ') i += 1;
    if (i >= s.length) break;
    if (s[i] === '|') {
      tokens.push({ kind: 'or' });
      i += 1;
      continue;
    }
    const negated = s[i] === '-' && i + 1 < s.length && s[i + 1] !== ' ';
    if (negated) i += 1;
    if (s[i] === '"') {
      const end = s.indexOf('"', ++i);
      const text = (end === -1 ? s.slice(i) : s.slice(i, end)).trim();
      i = end === -1 ? s.length : end + 1;
      if (text.length > 0) tokens.push({ kind: 'term', text, phrase: true, negated });
    } else {
      const start = i;
      while (i < s.length && s[i] !== ' ' && s[i] !== '|') i += 1;
      const word = s.slice(start, i);
      if (!negated && word === 'OR') tokens.push({ kind: 'or' });
      else if (word.length > 0) tokens.push({ kind: 'term', text: word, phrase: false, negated });
    }
  }
  return tokens;
}

type ExpMap = ReadonlyMap<string, readonly string[]>;
/** Builds a safe FTS5 `MATCH` bound parameter preserving OR-groups and expansions (REQ-SRC-002, REQ-SEC-457). @pre Valid `terms`. @post Safe `MATCH` or `null`. @undefinedBehaviour None. */
export function buildFtsMatchFromTerms(
  terms: readonly ParsedQueryTerm[],
  expansions?: ExpMap,
  columns?: readonly FtsColumn[],
  positiveGroups?: readonly (readonly ParsedQueryTerm[])[],
): string | null {
  const fmt = (t: ParsedQueryTerm): string => {
    const exp = !t.phrase && !t.prefix && !t.negated ? expansions?.get(t.normalized) : undefined;
    const lit = t.prefix ? `${ftsQuote(t.normalized)}*` : ftsQuote(t.normalized);
    return exp?.length ? (exp.length === 1 ? ftsQuote(exp[0]) : `(${exp.map(ftsQuote).join(' OR ')})`) : lit;
  };
  const rawGroups = positiveGroups?.length ? positiveGroups : [terms.filter((t) => !t.negated)];
  const nonEmpty = rawGroups.filter((g) => g.length > 0);
  if (nonEmpty.length === 0) return null;
  const orExpr = nonEmpty.map((g) => (g.length === 1 ? fmt(g[0]) : `(${g.map(fmt).join(' AND ')})`)).join(' OR ');
  const negExpr = terms
    .filter((t) => t.negated)
    .map((t) => ` NOT ${fmt(t)}`)
    .join('');
  return `${columns?.length ? `{${columns.join(' ')}} : ` : ''}${nonEmpty.length > 1 ? `(${orExpr})` : orExpr}${negExpr}`;
}

/** Parses untrusted query input into safe FTS5 `MATCH` syntax and typed filters (REQ-SRC-002, 100..102, 121..125, 136, REQ-SEC-457, 473). @pre Untrusted `raw`. @post Safe `MATCH` and filters or refusal. @undefinedBehaviour Never throws. */
export function parseSearchQuery(raw: string, cataloguedFields?: ReadonlySet<string>): ParsedSearchQuery {
  const lists: Record<'harness' | 'session' | 'kind' | 'role', string[]> = { harness: [], session: [], kind: [], role: [] };
  const [columns, fields, terms, groups]: [FtsColumn[], FieldFilter[], ParsedQueryTerm[], ParsedQueryTerm[][]] = [[], [], [], [[]]];
  let [after, before, pendingOr]: [string | undefined, string | undefined, boolean] = [undefined, undefined, false];
  const pushPos = (t: ParsedQueryTerm): void => {
    terms.push(t);
    const tail = groups[groups.length - 1];
    if (pendingOr && tail.length > 0) groups.push([t]);
    else tail.push(t);
    pendingOr = false;
  };
  for (const tok of tokenizeRawQuery(raw)) {
    if (tok.kind === 'or') {
      pendingOr = true;
      continue;
    }
    const c = !tok.phrase && !tok.negated ? tok.text.indexOf(':') : -1;
    if (c > 0 && c < tok.text.length - 1) {
      const [op, val, opLo] = [tok.text.slice(0, c), tok.text.slice(c + 1), tok.text.slice(0, c).toLowerCase()];
      if (OPS.has(opLo)) {
        if (opLo === 'harness' || opLo === 'session' || opLo === 'kind' || opLo === 'role') lists[opLo].push(val);
        else if (opLo === 'after') after = val;
        else if (opLo === 'before') before = val;
        else if (opLo === 'in' && FTS_COLS.has(val.toLowerCase() as FtsColumn)) columns.push(val.toLowerCase() as FtsColumn);
        else if (TOK_RE.test(tok.text)) pushPos({ raw: tok.text, normalized: tok.text, phrase: false, prefix: false, negated: false });
        continue;
      }
      if (cataloguedFields?.has(op)) {
        const prefix = val.endsWith('*') && val.length > 1;
        fields.push({ field: op, value: prefix ? val.slice(0, -1) : val, prefix });
        continue;
      }
    }
    const prefix = !tok.phrase && tok.text.endsWith('*') && tok.text.length > 1;
    const body = prefix ? tok.text.slice(0, -1) : tok.text;
    if (!TOK_RE.test(body)) continue;
    const term: ParsedQueryTerm = { raw: tok.text, normalized: body, phrase: tok.phrase, prefix, negated: tok.negated };
    if (term.negated) terms.push(term);
    else pushPos(term);
  }
  const [pos, filters]: [ParsedQueryTerm[], Record<string, unknown>] = [terms.filter((t) => !t.negated), {}];
  for (const k of ['harness', 'session', 'kind', 'role'] as const) if (lists[k].length) filters[k] = lists[k];
  if (after) filters.after = after;
  if (before) filters.before = before;
  if (columns.length) filters.columns = columns;
  if (fields.length) filters.fields = fields;
  if (pos.length === 0 && Object.keys(filters).length === 0) return { ok: false, raw, reason: 'Query needs a positive term or filter.' };
  const nonEmpty = groups.filter((g) => g.length > 0);
  const ftsMatch = pos.length > 0 ? buildFtsMatchFromTerms(terms, undefined, columns, nonEmpty) : null;
  const positiveWords = pos.filter((t) => !t.phrase && !t.prefix).map((t) => t.normalized);
  return { ok: true, raw, terms, positiveGroups: nonEmpty, positiveWords, ftsMatch, filters: filters as SearchFilters, filtersOnly: pos.length === 0 };
}

/** Extracts a bounded plain-text snippet (`<= maxChars`, default 200) around first match with ranges (REQ-SRC-011). @pre `maxChars >= 1`. @post Plain text <= cap. @undefinedBehaviour None. */
export function buildSnippet(text: string, matchTerms: readonly string[], maxChars = 200): SearchSnippet {
  const cap = Math.max(1, Math.floor(maxChars));
  if (text.length === 0) return { text: '', ranges: [], truncatedStart: false, truncatedEnd: false };
  const [lower, clean] = [text.toLowerCase(), [...new Set(matchTerms.map((t) => t.toLowerCase()).filter(Boolean))]];
  let first = -1;
  for (const t of clean) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (first === -1 || idx < first)) first = idx;
  }
  const start = first === -1 || text.length <= cap ? 0 : Math.max(0, Math.min(text.length - cap, first - Math.floor(cap / 3)));
  const end = Math.min(text.length, start + cap);
  const [slice, raw, ranges] = [text.slice(start, end), [] as SnippetRange[], [] as SnippetRange[]];
  const sLo = slice.toLowerCase();
  for (const t of clean) for (let p = sLo.indexOf(t); p !== -1; p = sLo.indexOf(t, p + t.length)) raw.push({ start: p, end: p + t.length });
  raw.sort((a, b) => a.start - b.start || b.end - a.end);
  for (const r of raw) if (!ranges.length || r.start >= ranges[ranges.length - 1].end) ranges.push(r);
  return { text: slice, ranges, truncatedStart: start > 0, truncatedEnd: end < text.length };
}
